// ERP-ST • Thuật toán tính toán Xếp Pallet & Chất Container / Thùng Xe 3D (Pure Engine)
import type {
  BoxConfig,
  ContainerConfig,
  LoadingRulesConfig,
  MultiSkuItem,
  MultiSkuPackResult,
  PackPattern,
  PackingSimulationResult,
  PackingWarning,
  PalletConfig,
  PalletLayerResult,
  PlacedLayerBox,
  PlacedPallet,
  PlacedSkuBox,
} from './packing.types';

function gridPack(areaL: number, areaW: number, itemL: number, itemW: number, rotated: boolean, offsetX = 0, offsetY = 0): PlacedLayerBox[] {
  if (itemL <= 0 || itemW <= 0 || areaL < itemL || areaW < itemW) return [];
  const cols = Math.floor(areaL / itemL);
  const rows = Math.floor(areaW / itemW);
  const out: PlacedLayerBox[] = [];
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      out.push({
        x: offsetX + c * itemL,
        y: offsetY + r * itemW,
        l: itemL,
        w: itemW,
        rotated,
      });
    }
  }
  return out;
}

function splitPack(areaL: number, areaW: number, bL: number, bW: number): PlacedLayerBox[] {
  let best: PlacedLayerBox[] = [];
  // Split along X (length): left zone 0°, right zone 90°
  const maxCols0 = Math.floor(areaL / bL);
  for (let c = 0; c <= maxCols0; c++) {
    const usedX = c * bL;
    const z1 = gridPack(usedX, areaW, bL, bW, false, 0, 0);
    const z2 = gridPack(areaL - usedX, areaW, bW, bL, true, usedX, 0);
    if (z1.length + z2.length > best.length) best = [...z1, ...z2];
  }
  // Split along Y (width): bottom zone 0°, top zone 90°
  const maxRows0 = Math.floor(areaW / bW);
  for (let r = 0; r <= maxRows0; r++) {
    const usedY = r * bW;
    const z1 = gridPack(areaL, usedY, bL, bW, false, 0, 0);
    const z2 = gridPack(areaL, areaW - usedY, bW, bL, true, 0, usedY);
    if (z1.length + z2.length > best.length) best = [...z1, ...z2];
  }
  return best;
}

export function packBoxesOnPalletLayer(
  palletL: number,
  palletW: number,
  boxL: number,
  boxW: number,
  boxH: number,
  overhangMm: number,
  pattern: PackPattern,
  allowTilt: boolean,
): PalletLayerResult {
  const effL = Math.max(1, palletL + overhangMm * 2);
  const effW = Math.max(1, palletW + overhangMm * 2);

  // Candidate (l, w, h) tuples: upright always allowed; tilted allowed if allowTilt
  const dimCandidates: { l: number; w: number; h: number }[] = [{ l: boxL, w: boxW, h: boxH }];
  if (allowTilt) {
    dimCandidates.push({ l: boxL, w: boxH, h: boxW });
    dimCandidates.push({ l: boxW, w: boxH, h: boxL });
  }

  let bestResult: PalletLayerResult = {
    boxes: [],
    countPerLayer: 0,
    boxH,
    coveragePct: 0,
    usedL: 0,
    usedW: 0,
    effectivePattern: '0',
  };

  for (const dim of dimCandidates) {
    const tryPattern = (pat: '0' | '90' | 'split'): PlacedLayerBox[] => {
      if (pat === '0') return gridPack(effL, effW, dim.l, dim.w, false);
      if (pat === '90') return gridPack(effL, effW, dim.w, dim.l, true);
      return splitPack(effL, effW, dim.l, dim.w);
    };

    const patternsToTest: ('0' | '90' | 'split')[] =
      pattern === 'auto' ? ['0', '90', 'split'] : [pattern];

    for (const pat of patternsToTest) {
      const rawBoxes = tryPattern(pat);
      if (rawBoxes.length > bestResult.countPerLayer) {
        const maxX = rawBoxes.reduce((m, b) => Math.max(m, b.x + b.l), 0);
        const maxY = rawBoxes.reduce((m, b) => Math.max(m, b.y + b.w), 0);
        const offsetX = Math.max(0, (palletL - maxX) / 2);
        const offsetY = Math.max(0, (palletW - maxY) / 2);
        const centered = rawBoxes.map((b) => ({ ...b, x: b.x + offsetX, y: b.y + offsetY }));
        const totalBoxArea = centered.reduce((s, b) => s + b.l * b.w, 0);
        const palletArea = Math.max(1, palletL * palletW);
        bestResult = {
          boxes: centered,
          countPerLayer: centered.length,
          boxH: dim.h,
          coveragePct: Math.min(100, Math.round((totalBoxArea / palletArea) * 1000) / 10),
          usedL: maxX,
          usedW: maxY,
          effectivePattern: pat,
        };
      }
    }
  }

  return bestResult;
}

export function buildInterlockLayer(
  boxes: PlacedLayerBox[],
  palletL: number,
  palletW: number,
  layerIndexZeroBased: number,
  interlock: boolean,
): PlacedLayerBox[] {
  if (!interlock || layerIndexZeroBased % 2 === 0) return boxes;
  // Mirror both X and Y around pallet center for odd layers to lock seams
  return boxes.map((b) => ({
    ...b,
    x: Math.max(0, palletL - (b.x + b.l)),
    y: Math.max(0, palletW - (b.y + b.w)),
    rotated: !b.rotated,
  }));
}

interface FloorLayoutCandidate {
  slots: { x: number; y: number; l: number; w: number; rotated: boolean }[];
}

function packPalletsOnFloor(
  contL: number,
  contW: number,
  palL: number,
  palW: number,
  gapMm: number,
  rule: LoadingRulesConfig['palletOrientation'],
): FloorLayoutCandidate {
  const stepGrid = (l: number, w: number, rotated: boolean, startX = 0, startY = 0, maxL = contL, maxW = contW) => {
    const out: FloorLayoutCandidate['slots'] = [];
    let x = startX;
    while (x + l <= maxL + 0.01) {
      let y = startY;
      while (y + w <= maxW + 0.01) {
        out.push({ x, y, l, w, rotated });
        y += w + gapMm;
      }
      x += l + gapMm;
    }
    return out;
  };

  const try0 = () => stepGrid(palL, palW, false);
  const try90 = () => stepGrid(palW, palL, true);
  const tryMixed = (): FloorLayoutCandidate['slots'] => {
    let best: FloorLayoutCandidate['slots'] = [];
    // Vary columns of 0° along X, fill remainder with 90°
    let colCount = 0;
    while (colCount * (palL + gapMm) <= contL + 0.01) {
      const usedX = colCount === 0 ? 0 : colCount * palL + (colCount - 1) * gapMm;
      const z1 = colCount === 0 ? [] : stepGrid(palL, palW, false, 0, 0, usedX, contW);
      const startX2 = colCount === 0 ? 0 : usedX + gapMm;
      const z2 = stepGrid(palW, palL, true, startX2, 0, contL, contW);
      if (z1.length + z2.length > best.length) best = [...z1, ...z2];
      colCount++;
    }
    // Also try columns of 90° first, then 0°
    let colCount90 = 0;
    while (colCount90 * (palW + gapMm) <= contL + 0.01) {
      const usedX = colCount90 === 0 ? 0 : colCount90 * palW + (colCount90 - 1) * gapMm;
      const z1 = colCount90 === 0 ? [] : stepGrid(palW, palL, true, 0, 0, usedX, contW);
      const startX2 = colCount90 === 0 ? 0 : usedX + gapMm;
      const z2 = stepGrid(palL, palW, false, startX2, 0, contL, contW);
      if (z1.length + z2.length > best.length) best = [...z1, ...z2];
      colCount90++;
    }
    return best;
  };

  if (rule === '0') return { slots: try0() };
  if (rule === '90') return { slots: try90() };
  if (rule === 'mixed') return { slots: tryMixed() };

  // auto: pick highest floor count
  const candidates = [try0(), try90(), tryMixed()];
  candidates.sort((a, b) => b.length - a.length);
  return { slots: candidates[0] };
}

export function calculatePalletAndContainer(
  container: ContainerConfig,
  pallet: PalletConfig,
  box: BoxConfig,
  rules: LoadingRulesConfig,
): PackingSimulationResult {
  const warnings: PackingWarning[] = [];

  const effPalletL = pallet.lengthMm + box.overhangMm * 2;
  const effPalletW = pallet.widthMm + box.overhangMm * 2;
  const minBoxFoot = Math.min(box.lengthMm, box.widthMm);
  const maxBoxFoot = Math.max(box.lengthMm, box.widthMm);
  if (minBoxFoot > Math.max(effPalletL, effPalletW) || (maxBoxFoot > Math.max(effPalletL, effPalletW) && !box.allowTilt)) {
    warnings.push({
      level: 'error',
      message: `Kiện hàng (${box.lengthMm}×${box.widthMm}mm) quá khổ so với pallet (${pallet.lengthMm}×${pallet.widthMm}mm). Hãy tăng kích thước pallet hoặc bật cho phép nhô mép.`,
    });
  }

  const layer = packBoxesOnPalletLayer(
    pallet.lengthMm,
    pallet.widthMm,
    box.lengthMm,
    box.widthMm,
    box.heightMm,
    box.overhangMm,
    box.packPattern,
    box.allowTilt,
  );

  const effectiveMaxHeightMm =
    pallet.maxHeightMode === 'manual' && pallet.manualMaxHeightMm > 0
      ? Math.min(pallet.manualMaxHeightMm, container.doorHeightMm)
      : container.doorHeightMm;

  const availableCargoH = Math.max(0, effectiveMaxHeightMm - pallet.heightMm);
  const layersPerPallet = layer.boxH > 0 ? Math.floor(availableCargoH / layer.boxH) : 0;
  const cargoHeightMm = layersPerPallet * layer.boxH;
  const totalPalletHeightMm = pallet.heightMm + cargoHeightMm;
  const clearanceToDoorMm = container.doorHeightMm - totalPalletHeightMm;

  if (totalPalletHeightMm > container.doorHeightMm) {
    warnings.push({
      level: 'error',
      message: `Chiều cao 1 pallet (${totalPalletHeightMm}mm) vượt quá chiều cao cửa sau (${container.doorHeightMm}mm).`,
    });
  } else if (layersPerPallet === 0 && layer.countPerLayer > 0) {
    warnings.push({
      level: 'error',
      message: `Chiều cao thùng (${layer.boxH}mm) + đế pallet (${pallet.heightMm}mm) vượt quá giới hạn chiều cao (${effectiveMaxHeightMm}mm).`,
    });
  }

  const boxesPerPallet = layer.countPerLayer * layersPerPallet;
  const singlePalletWeightKg = Math.round((pallet.weightKg + boxesPerPallet * box.weightKg) * 10) / 10;

  const floor = packPalletsOnFloor(
    container.lengthMm,
    container.widthMm,
    pallet.lengthMm,
    pallet.widthMm,
    rules.forkliftGapMm,
    rules.palletOrientation,
  );

  // Sort floor slots from deepest (x small) to rear door (x large), left to right
  const sortedSlots = [...floor.slots].sort((a, b) => a.x - b.x || a.y - b.y);
  const floorPositions = sortedSlots.length;

  let tiers: 1 | 2 = 1;
  if (rules.allowDoubleStack) {
    if (totalPalletHeightMm > 0 && totalPalletHeightMm * 2 <= container.heightMm && totalPalletHeightMm <= container.doorHeightMm) {
      tiers = 2;
    } else {
      warnings.push({
        level: 'warning',
        message: `Không đủ chiều cao để chồng 2 tầng pallet (2 × ${totalPalletHeightMm}mm = ${totalPalletHeightMm * 2}mm > trần ${container.heightMm}mm).`,
      });
    }
  }

  const theoreticalPallets = floorPositions * tiers;
  let actualPallets = theoreticalPallets;
  let weightLimited = false;

  if (singlePalletWeightKg > 0 && theoreticalPallets * singlePalletWeightKg > container.maxPayloadKg) {
    actualPallets = Math.floor(container.maxPayloadKg / singlePalletWeightKg);
    weightLimited = true;
    warnings.push({
      level: 'warning',
      message: `Giới hạn tải trọng xe/cont (${container.maxPayloadKg.toLocaleString('vi-VN')} kg): Chỉ chở tối đa ${actualPallets}/${theoreticalPallets} pallet.`,
    });
  }

  const pallets: PlacedPallet[] = [];
  // Build loading order: fill deep-to-door; if 2 tiers, place tier 1 then tier 2 per floor slot so forklift loads progressively
  let count = 0;
  for (const slot of sortedSlots) {
    if (count >= actualPallets) break;
    count++;
    pallets.push({
      index: count,
      x: slot.x,
      y: slot.y,
      z: 0,
      l: slot.l,
      w: slot.w,
      tier: 1,
      rotated: slot.rotated,
    });
    if (tiers === 2 && count < actualPallets) {
      count++;
      pallets.push({
        index: count,
        x: slot.x,
        y: slot.y,
        z: totalPalletHeightMm,
        l: slot.l,
        w: slot.w,
        tier: 2,
        rotated: slot.rotated,
      });
    }
  }

  const totalBoxes = actualPallets * boxesPerPallet;
  const totalWeightKg = Math.round(actualPallets * singlePalletWeightKg * 10) / 10;
  const payloadPct = container.maxPayloadKg > 0 ? Math.round((totalWeightKg / container.maxPayloadKg) * 1000) / 10 : 0;

  const containerVolumeM3 =
    Math.round(((container.lengthMm * container.widthMm * container.heightMm) / 1e9) * 100) / 100;
  const singleBoxVolM3 = (box.lengthMm * box.widthMm * box.heightMm) / 1e9;
  const usedVolumeM3 = Math.round(totalBoxes * singleBoxVolM3 * 100) / 100;
  const volumePct = containerVolumeM3 > 0 ? Math.round((usedVolumeM3 / containerVolumeM3) * 1000) / 10 : 0;

  const activeFloorSlots = sortedSlots.slice(0, Math.min(floorPositions, actualPallets));
  const maxUsedX = activeFloorSlots.reduce((m, s) => Math.max(m, s.x + s.l), 0);
  const maxUsedY = activeFloorSlots.reduce((m, s) => Math.max(m, s.y + s.w), 0);
  const tailGapMm = Math.max(0, Math.round(container.lengthMm - maxUsedX));
  const sideGapMm = Math.max(0, Math.round(container.widthMm - maxUsedY));

  const floorAreaM2 = Math.round((activeFloorSlots.reduce((s, p) => s + p.l * p.w, 0) / 1e6) * 100) / 100;
  const ldm = Math.round((floorAreaM2 / (container.widthMm / 1000)) * 100) / 100;

  // Center of Gravity (CoG)
  let cogXMm = container.lengthMm / 2;
  let cogYMm = container.widthMm / 2;
  if (pallets.length > 0) {
    cogXMm = pallets.reduce((s, p) => s + (p.x + p.l / 2), 0) / pallets.length;
    cogYMm = pallets.reduce((s, p) => s + (p.y + p.w / 2), 0) / pallets.length;
  }
  const cogOffsetXPct = Math.round(((cogXMm - container.lengthMm / 2) / (container.lengthMm / 2)) * 1000) / 10;
  const cogOffsetYPct = Math.round(((cogYMm - container.widthMm / 2) / (container.widthMm / 2)) * 1000) / 10;

  if (pallets.length > 0 && (Math.abs(cogOffsetXPct) > 15 || Math.abs(cogOffsetYPct) > 15)) {
    warnings.push({
      level: 'info',
      message: `Trọng tâm tải (CoG) lệch ${cogOffsetXPct > 0 ? '+' : ''}${cogOffsetXPct}% theo chiều dọc, ${cogOffsetYPct > 0 ? '+' : ''}${cogOffsetYPct}% theo chiều ngang. Nên phân bổ lại để cân bằng trục xe.`,
    });
  }

  // Loose-load comparison (without pallets, upright vs rotated)
  const loose0 =
    Math.floor(container.lengthMm / box.lengthMm) *
    Math.floor(container.widthMm / box.widthMm) *
    Math.floor(container.heightMm / box.heightMm);
  const loose90 =
    Math.floor(container.lengthMm / box.widthMm) *
    Math.floor(container.widthMm / box.lengthMm) *
    Math.floor(container.heightMm / box.heightMm);
  const looseLoadBoxes = Math.max(loose0, loose90);

  return {
    layer,
    layersPerPallet,
    boxesPerPallet,
    cargoHeightMm,
    totalPalletHeightMm,
    effectiveMaxHeightMm,
    clearanceToDoorMm,
    singlePalletWeightKg,
    tiers,
    floorPositions,
    theoreticalPallets,
    actualPallets,
    weightLimited,
    pallets,
    totalBoxes,
    totalWeightKg,
    payloadPct,
    usedVolumeM3,
    containerVolumeM3,
    volumePct,
    floorAreaM2,
    ldm,
    tailGapMm,
    sideGapMm,
    cogXMm: Math.round(cogXMm),
    cogYMm: Math.round(cogYMm),
    cogOffsetXPct,
    cogOffsetYPct,
    looseLoadBoxes,
    warnings,
  };
}

// 3D Extreme-Point Multi-SKU Packer
export function packMultiSku3D(container: ContainerConfig, items: MultiSkuItem[]): MultiSkuPackResult {
  // Expand items & sort by priorityGroup ASC (1=deepest), then volume DESC
  const sortedItems = [...items].sort((a, b) => {
    if (a.priorityGroup !== b.priorityGroup) return a.priorityGroup - b.priorityGroup;
    return b.lengthMm * b.widthMm * b.heightMm - a.lengthMm * a.widthMm * a.heightMm;
  });

  const placed: PlacedSkuBox[] = [];
  const unplaced: MultiSkuPackResult['unplaced'] = [];
  let extremePoints: { x: number; y: number; z: number }[] = [{ x: 0, y: 0, z: 0 }];
  let currentWeight = 0;

  const overlaps = (ax: number, ay: number, az: number, al: number, aw: number, ah: number, b: PlacedSkuBox) => {
    const eps = 0.5;
    return (
      ax < b.x + b.l - eps &&
      ax + al > b.x + eps &&
      ay < b.y + b.w - eps &&
      ay + aw > b.y + eps &&
      az < b.z + b.h - eps &&
      az + ah > b.z + eps
    );
  };

  let totalRequested = 0;

  for (const item of sortedItems) {
    totalRequested += item.quantity;
    const orientations: [number, number, number][] = [
      [item.lengthMm, item.widthMm, item.heightMm],
      [item.widthMm, item.lengthMm, item.heightMm],
    ];
    if (item.allowTilt) {
      orientations.push(
        [item.lengthMm, item.heightMm, item.widthMm],
        [item.heightMm, item.lengthMm, item.widthMm],
        [item.widthMm, item.heightMm, item.lengthMm],
        [item.heightMm, item.widthMm, item.lengthMm],
      );
    }

    let placedForThisItem = 0;
    let failReason = 'Không còn không gian phù hợp';

    for (let q = 0; q < item.quantity; q++) {
      if (currentWeight + item.weightKg > container.maxPayloadKg) {
        failReason = `Vượt tải trọng tối đa (${container.maxPayloadKg.toLocaleString('vi-VN')} kg)`;
        break;
      }

      // Sort extreme points: deepest X first, then Z (bottom up), then Y
      extremePoints.sort((p1, p2) => p1.x - p2.x || p1.z - p2.z || p1.y - p2.y);

      let chosen: { x: number; y: number; z: number; l: number; w: number; h: number } | null = null;

      for (const pt of extremePoints) {
        for (const [l, w, h] of orientations) {
          if (pt.x + l > container.lengthMm + 0.5) continue;
          if (pt.y + w > container.widthMm + 0.5) continue;
          if (pt.z + h > container.heightMm + 0.5) continue;

          let hits = false;
          for (const b of placed) {
            if (overlaps(pt.x, pt.y, pt.z, l, w, h, b)) {
              hits = true;
              break;
            }
          }
          if (!hits) {
            chosen = { x: pt.x, y: pt.y, z: pt.z, l, w, h };
            break;
          }
        }
        if (chosen) break;
      }

      if (!chosen) {
        failReason = 'Không đủ thể tích / kích thước lọt lòng';
        break;
      }

      placed.push({
        id: `sku_${placed.length + 1}`,
        itemId: item.id,
        name: item.name,
        priorityGroup: item.priorityGroup,
        ...chosen,
        weightKg: item.weightKg,
      });
      currentWeight += item.weightKg;
      placedForThisItem++;

      // Add new extreme points
      extremePoints.push(
        { x: chosen.x + chosen.l, y: chosen.y, z: chosen.z },
        { x: chosen.x, y: chosen.y + chosen.w, z: chosen.z },
        { x: chosen.x, y: chosen.y, z: chosen.z + chosen.h },
      );

      // Deduplicate & prune points outside bounds
      const seen = new Set<string>();
      extremePoints = extremePoints.filter((p) => {
        if (p.x >= container.lengthMm || p.y >= container.widthMm || p.z >= container.heightMm) return false;
        const k = `${Math.round(p.x)}_${Math.round(p.y)}_${Math.round(p.z)}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }

    if (placedForThisItem < item.quantity) {
      unplaced.push({
        item,
        unplacedQty: item.quantity - placedForThisItem,
        reason: failReason,
      });
    }
  }

  const contVolM3 = (container.lengthMm * container.widthMm * container.heightMm) / 1e9;
  const totalVolumeM3 =
    Math.round((placed.reduce((s, b) => s + (b.l * b.w * b.h) / 1e9, 0)) * 100) / 100;
  const fillPct = contVolM3 > 0 ? Math.round((totalVolumeM3 / contVolM3) * 1000) / 10 : 0;

  return {
    placed,
    unplaced,
    totalRequested,
    totalPlaced: placed.length,
    totalVolumeM3,
    fillPct,
    totalWeightKg: Math.round(currentWeight * 10) / 10,
  };
}
