'use client';
// ERP-ST • 09. Mô Phỏng Xếp Pallet & Chất Container / Thùng Xe 3D (Three.js + CSS Grid + React)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Camera,
  ClipboardCopy,
  Container,
  FolderKanban,
  Layers,
  Package,
  Plus,
  Printer,
  RotateCcw,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BOX_PRESETS,
  CONTAINER_PRESETS,
  PALLET_PRESETS,
  type BoxConfig,
  type BoxPreset,
  type CameraViewPreset,
  type ContainerConfig,
  type LoadingRulesConfig,
  type MultiSkuItem,
  type PackPattern,
  type PackingBomDb,
  type PackingPart,
  type PackingTabKey,
  type PalletConfig,
  type PalletOrientationRule,
} from './packing.types';
import { calculatePalletAndContainer, packBoxesOnPalletLayer, packMultiSku3D } from './packingEngine';
import { MOCK_MULTI_SKU_ITEMS, MOCK_PACKING_BOM_DB } from './packingMockData';
import { packingApiService } from './packingApiService';
import Packing3DViewport from './Packing3DViewport';
import Packing2DFloorPlan from './Packing2DFloorPlan';
import Packing2DPalletTop from './Packing2DPalletTop';
import { loadWmsDb, saveWmsDb } from '@/features/wms/wmsApiService';
import { MOCK_WMS_DB } from '@/features/wms/wmsMockData';
import type { InventoryBalance, WmsDb } from '@/features/wms/wms.types';

export default function PackingModule({
  toast,
}: {
  toast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [activeTab, setActiveTab] = useState<PackingTabKey>('container');
  const [cameraPreset, setCameraPreset] = useState<CameraViewPreset>('perspective');
  const [cameraTrigger, setCameraTrigger] = useState(0);

  const [container, setContainer] = useState<ContainerConfig>(() => ({
    presetId: CONTAINER_PRESETS[2].id, // 40ft HC
    name: CONTAINER_PRESETS[2].name,
    lengthMm: CONTAINER_PRESETS[2].lengthMm,
    widthMm: CONTAINER_PRESETS[2].widthMm,
    heightMm: CONTAINER_PRESETS[2].heightMm,
    doorHeightMm: CONTAINER_PRESETS[2].doorHeightMm,
    maxPayloadKg: CONTAINER_PRESETS[2].maxPayloadKg,
  }));

  const [pallet, setPallet] = useState<PalletConfig>(() => ({
    presetId: PALLET_PRESETS[0].id,
    name: PALLET_PRESETS[0].name,
    lengthMm: PALLET_PRESETS[0].lengthMm,
    widthMm: PALLET_PRESETS[0].widthMm,
    heightMm: PALLET_PRESETS[0].heightMm,
    weightKg: PALLET_PRESETS[0].weightKg,
    maxHeightMode: 'auto',
    manualMaxHeightMm: 1800,
  }));

  const [box, setBox] = useState<BoxConfig>(() => ({
    presetId: BOX_PRESETS[0].id,
    name: BOX_PRESETS[0].name,
    lengthMm: BOX_PRESETS[0].lengthMm,
    widthMm: BOX_PRESETS[0].widthMm,
    heightMm: BOX_PRESETS[0].heightMm,
    weightKg: BOX_PRESETS[0].weightKg,
    packPattern: 'auto',
    overhangMm: 0,
    interlock: true,
    allowTilt: false,
  }));

  const [customBoxPresets, setCustomBoxPresets] = useState<BoxPreset[]>([]);
  const [newBoxOpen, setNewBoxOpen] = useState(false);
  const [newBoxName, setNewBoxName] = useState('');

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('erpx_custom_box_presets_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as BoxPreset[];
        if (Array.isArray(parsed)) setCustomBoxPresets(parsed);
      }
    } catch {
      // ignore storage error
    }
  }, []);

  const allBoxPresets = useMemo(() => [...BOX_PRESETS, ...customBoxPresets], [customBoxPresets]);

  const saveCustomBoxPreset = () => {
    const trimmed = newBoxName.trim();
    if (!trimmed) {
      toast('Vui lòng nhập tên chi tiết xếp kiện mới', 'error');
      return;
    }
    const created: BoxPreset = {
      id: `b_custom_${Date.now()}`,
      name: `${trimmed} (${box.lengthMm}×${box.widthMm}×${box.heightMm})`,
      lengthMm: box.lengthMm,
      widthMm: box.widthMm,
      heightMm: box.heightMm,
      weightKg: box.weightKg,
    };
    const next = [...customBoxPresets, created];
    setCustomBoxPresets(next);
    try {
      window.localStorage.setItem('erpx_custom_box_presets_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
    setBox((prev) => ({ ...prev, presetId: created.id, name: created.name }));
    setNewBoxName('');
    setNewBoxOpen(false);
    toast(`Đã lưu mẫu kiện "${created.name}"`);
  };

  const deleteCustomBoxPreset = (id: string) => {
    const next = customBoxPresets.filter((x) => x.id !== id);
    setCustomBoxPresets(next);
    try {
      window.localStorage.setItem('erpx_custom_box_presets_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
    setBox((prev) => ({ ...prev, presetId: 'custom' }));
    toast('Đã xóa mẫu kiện tùy chỉnh');
  };

  const [rules, setRules] = useState<LoadingRulesConfig>({
    palletOrientation: 'auto',
    forkliftGapMm: 20,
    allowDoubleStack: true,
  });

  const sim = useMemo(
    () => calculatePalletAndContainer(container, pallet, box, rules),
    [container, pallet, box, rules],
  );

  const [visiblePallets, setVisiblePallets] = useState<number>(sim.actualPallets);
  const [visibleLayers, setVisibleLayers] = useState<number>(Math.max(1, sim.layersPerPallet));

  useEffect(() => {
    setVisiblePallets(sim.actualPallets);
  }, [sim.actualPallets]);

  useEffect(() => {
    setVisibleLayers(Math.max(1, sim.layersPerPallet));
  }, [sim.layersPerPallet]);

  const [skuItems, setSkuItems] = useState<MultiSkuItem[]>(MOCK_MULTI_SKU_ITEMS);
  const skuResult = useMemo(() => packMultiSku3D(container, skuItems), [container, skuItems]);
  const [visibleSkuCount, setVisibleSkuCount] = useState<number>(skuResult.totalPlaced);

  useEffect(() => {
    setVisibleSkuCount(skuResult.totalPlaced);
  }, [skuResult.totalPlaced]);

  const [bomDb, setBomDb] = useState<PackingBomDb>(MOCK_PACKING_BOM_DB);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(MOCK_PACKING_BOM_DB.projects[0]?.id ?? '');
  const [selectedProductId, setSelectedProductId] = useState<string>(MOCK_PACKING_BOM_DB.products[0]?.id ?? '');
  const [newProjectName, setNewProjectName] = useState('');
  const [newProductName, setNewProductName] = useState('');
  const [newProductQty, setNewProductQty] = useState(20);
  const [newPartName, setNewPartName] = useState('');
  const [newPartL, setNewPartL] = useState(600);
  const [newPartW, setNewPartW] = useState(400);
  const [newPartH, setNewPartH] = useState(300);
  const [newPartKg, setNewPartKg] = useState(15);
  const [newPartQty, setNewPartQty] = useState(1);
  const [newPartGroup, setNewPartGroup] = useState<1 | 2 | 3>(1);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    packingApiService.loadBomDb().then((loaded) => {
      setBomDb(loaded);
      if (loaded.projects.length > 0) {
        setSelectedProjectId(loaded.projects[0].id);
        const firstPrd = loaded.products.find((p) => p.projectId === loaded.projects[0].id);
        if (firstPrd) setSelectedProductId(firstPrd.id);
      }
    }).catch(() => undefined);
  }, []);

  const updateBom = (fn: (prev: PackingBomDb) => PackingBomDb) => {
    setBomDb((prev) => {
      const next = fn(prev);
      void packingApiService.saveBomDb(next);
      return next;
    });
  };

  const projectProducts = useMemo(
    () => bomDb.products.filter((p) => p.projectId === selectedProjectId),
    [bomDb.products, selectedProjectId],
  );

  const productParts = useMemo(
    () => bomDb.parts.filter((pt) => pt.productId === selectedProductId),
    [bomDb.parts, selectedProductId],
  );

  const [wmsDb, setWmsDb] = useState<WmsDb>(MOCK_WMS_DB);

  const refreshWmsFromStorage = () => {
    loadWmsDb()
      .then((db) => setWmsDb(db))
      .catch(() => undefined);
  };

  useEffect(() => {
    refreshWmsFromStorage();
  }, []);

  const selectedProject = useMemo(
    () => bomDb.projects.find((p) => p.id === selectedProjectId) ?? null,
    [bomDb.projects, selectedProjectId],
  );

  const projectWarehouses = useMemo(
    () => wmsDb.warehouses.filter((w) => w.group === 'PROJECT' || w.group === 'MAIN'),
    [wmsDb.warehouses],
  );

  const activeProjectWarehouseId = useMemo(() => {
    if (selectedProject?.warehouseId) return selectedProject.warehouseId;
    if (selectedProject?.projectCode) {
      const match = wmsDb.warehouses.find((w) => w.projectCode === selectedProject.projectCode);
      if (match) return match.id;
    }
    return wmsDb.warehouses.find((w) => w.group === 'PROJECT')?.id ?? '';
  }, [selectedProject, wmsDb.warehouses]);

  const projectFinishedGoods = useMemo(
    () =>
      wmsDb.balances.filter(
        (b) => b.warehouseId === activeProjectWarehouseId && b.category === 'PRODUCT' && b.onHand > 0,
      ),
    [wmsDb.balances, activeProjectWarehouseId],
  );

  const updateWmsBalanceDim = (balId: string, patch: Partial<Pick<InventoryBalance, 'lengthMm' | 'widthMm' | 'heightMm' | 'weightKg'>>) => {
    setWmsDb((prev) => {
      const next: WmsDb = {
        ...prev,
        balances: prev.balances.map((b) => (b.id === balId ? { ...b, ...patch } : b)),
      };
      void saveWmsDb(next);
      return next;
    });
  };

  const pushWmsItemToPalletTab = (bal: InventoryBalance) => {
    const l = bal.lengthMm ?? 600;
    const w = bal.widthMm ?? 400;
    const h = bal.heightMm ?? 350;
    const kg = bal.weightKg ?? 18;
    setBox((prev) => ({
      ...prev,
      presetId: 'custom',
      name: `${bal.sku} • ${bal.name}`,
      lengthMm: l,
      widthMm: w,
      heightMm: h,
      weightKg: kg,
    }));
    setActiveTab('pallet');
    toast(`Đã lấy kích thước "${bal.name}" (${l}×${w}×${h}mm) từ Kho Thành phẩm sang Xếp Pallet 3D`);
  };

  const addWmsItemToProductParts = async (bal: InventoryBalance) => {
    if (!selectedProductId) {
      toast('Vui lòng chọn hoặc tạo Sản phẩm thuộc dự án trước', 'error');
      return;
    }
    const created = await packingApiService.createPart({
      productId: selectedProductId,
      name: `${bal.sku} • ${bal.name}`,
      lengthMm: bal.lengthMm ?? 600,
      widthMm: bal.widthMm ?? 400,
      heightMm: bal.heightMm ?? 350,
      weightKg: bal.weightKg ?? 18,
      qtyPerProduct: 1,
      priorityGroup: 1,
      allowTilt: false,
    });
    updateBom((d) => ({ ...d, parts: [...d.parts, created] }));
    toast(`Đã lấy "${bal.name}" từ Kho Thành phẩm vào danh sách chi tiết`);
  };

  const pushWarehouseGoodsToMultiSku = () => {
    if (projectFinishedGoods.length === 0) {
      toast('Kho thành phẩm của dự án này hiện chưa có thành phẩm tồn kho', 'error');
      return;
    }
    const mapped: MultiSkuItem[] = projectFinishedGoods.map((bal, idx) => ({
      id: `wms_${bal.id}_${idx}`,
      name: `${bal.sku} • ${bal.name}`,
      lengthMm: bal.lengthMm ?? 600,
      widthMm: bal.widthMm ?? 400,
      heightMm: bal.heightMm ?? 350,
      weightKg: bal.weightKg ?? 18,
      quantity: Math.max(1, bal.onHand),
      priorityGroup: idx === 0 ? 1 : idx === 1 ? 2 : 3,
      allowTilt: false,
    }));
    setSkuItems(mapped);
    setActiveTab('multisku');
    toast(`Đã đẩy ${mapped.length} thành phẩm từ Kho Dự án sang Multi-SKU 3D`);
  };

  const estimatePartPallets = (part: PackingPart, totalQty: number) => {
    const lyr = packBoxesOnPalletLayer(
      pallet.lengthMm,
      pallet.widthMm,
      part.lengthMm,
      part.widthMm,
      part.heightMm,
      box.overhangMm,
      'auto',
      part.allowTilt,
    );
    const maxH = pallet.maxHeightMode === 'manual' ? Math.min(pallet.manualMaxHeightMm, container.doorHeightMm) : container.doorHeightMm;
    const layers = lyr.boxH > 0 ? Math.floor(Math.max(0, maxH - pallet.heightMm) / lyr.boxH) : 0;
    const perPallet = lyr.countPerLayer * layers;
    const palletsNeeded = perPallet > 0 ? Math.ceil(totalQty / perPallet) : 0;
    return { perPallet, palletsNeeded };
  };

  const selectCamera = (preset: CameraViewPreset) => {
    setCameraPreset(preset);
    setCameraTrigger((n) => n + 1);
  };

  const copyReport = async () => {
    const lines = [
      `=== BÁO CÁO MÔ PHỎNG XẾP PALLET & CONTAINER 3D (ERP-ST) ===`,
      `Xe / Container: ${container.name} (${container.lengthMm}×${container.widthMm}×${container.heightMm}mm, Cửa ${container.doorHeightMm}mm, Tải ${container.maxPayloadKg.toLocaleString('vi-VN')}kg)`,
      `Pallet: ${pallet.name} (${pallet.lengthMm}×${pallet.widthMm}×${pallet.heightMm}mm, Vỏ ${pallet.weightKg}kg)`,
      `Kiện hàng: ${box.name} (${box.lengthMm}×${box.widthMm}×${box.heightMm}mm, ${box.weightKg}kg)`,
      `--- KẾT QUẢ ---`,
      `• Tổng Pallet xếp được: ${sim.actualPallets} pallet (${sim.tiers} tầng × ${sim.floorPositions} vị trí sàn)`,
      `• Tổng số thùng: ${sim.totalBoxes.toLocaleString('vi-VN')} thùng (${sim.boxesPerPallet} thùng/pallet × ${sim.layersPerPallet} lớp)`,
      `• Chiều cao 1 pallet: ${sim.totalPalletHeightMm}mm (Hở cửa: ${sim.clearanceToDoorMm}mm)`,
      `• Lấp đầy thể tích: ${sim.usedVolumeM3} / ${sim.containerVolumeM3} m³ (${sim.volumePct}%)`,
      `• Trọng lượng tổng: ${sim.totalWeightKg.toLocaleString('vi-VN')} / ${container.maxPayloadKg.toLocaleString('vi-VN')} kg (${sim.payloadPct}%)`,
      `• Diện tích sàn & LDM: ${sim.floorAreaM2} m² • ${sim.ldm} LDM`,
      `• Trọng tâm CoG lệch: X=${sim.cogOffsetXPct}%, Y=${sim.cogOffsetYPct}%`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast('Đã sao chép báo cáo thông số xếp hàng');
    } catch {
      toast('Không thể sao chép vào clipboard', 'error');
    }
  };

  const pushPartToPalletTab = (part: PackingPart) => {
    setBox((prev) => ({
      ...prev,
      presetId: 'custom',
      name: part.name,
      lengthMm: part.lengthMm,
      widthMm: part.widthMm,
      heightMm: part.heightMm,
      weightKg: part.weightKg,
      allowTilt: part.allowTilt,
    }));
    setActiveTab('pallet');
    toast(`Đã đẩy "${part.name}" sang Tab Xếp Pallet 3D`);
  };

  const pushPartsToMultiSku = (partsToPush: { part: PackingPart; qty: number }[], label: string) => {
    if (partsToPush.length === 0) {
      toast('Không có chi tiết đóng gói nào để đẩy', 'error');
      return;
    }
    const mapped: MultiSkuItem[] = partsToPush.map(({ part, qty }, idx) => ({
      id: `bom_${part.id}_${idx}`,
      name: part.name,
      lengthMm: part.lengthMm,
      widthMm: part.widthMm,
      heightMm: part.heightMm,
      weightKg: part.weightKg,
      quantity: Math.max(1, qty),
      priorityGroup: part.priorityGroup,
      allowTilt: part.allowTilt,
    }));
    setSkuItems(mapped);
    setActiveTab('multisku');
    toast(`Đã đẩy ${mapped.length} loại kiện (${label}) sang Tab Multi-SKU 3D`);
  };

  const handleAddProject = async () => {
    if (!newProjectName.trim()) return toast('Nhập tên dự án mới', 'error');
    const created = await packingApiService.createProject({
      name: newProjectName.trim(),
      code: `DA-${String(bomDb.projects.length + 1).padStart(3, '0')}`,
      status: 'ACTIVE',
    });
    updateBom((d) => ({ ...d, projects: [created, ...d.projects] }));
    setSelectedProjectId(created.id);
    setNewProjectName('');
    toast(`Đã tạo dự án "${created.name}"`);
  };

  const handleAddProduct = async () => {
    if (!selectedProjectId || !newProductName.trim()) return toast('Chọn dự án và nhập tên sản phẩm', 'error');
    const created = await packingApiService.createProduct({
      projectId: selectedProjectId,
      name: newProductName.trim(),
      sku: `SP-${String(bomDb.products.length + 1).padStart(3, '0')}`,
      exportQty: Math.max(1, newProductQty),
    });
    updateBom((d) => ({ ...d, products: [...d.products, created] }));
    setSelectedProductId(created.id);
    setNewProductName('');
    toast(`Đã thêm sản phẩm "${created.name}"`);
  };

  const handleAddPart = async () => {
    if (!selectedProductId || !newPartName.trim()) return toast('Chọn sản phẩm và nhập tên chi tiết', 'error');
    const created = await packingApiService.createPart({
      productId: selectedProductId,
      name: newPartName.trim(),
      lengthMm: Math.max(50, newPartL),
      widthMm: Math.max(50, newPartW),
      heightMm: Math.max(50, newPartH),
      weightKg: Math.max(0.1, newPartKg),
      qtyPerProduct: Math.max(1, newPartQty),
      priorityGroup: newPartGroup,
      allowTilt: false,
    });
    updateBom((d) => ({ ...d, parts: [...d.parts, created] }));
    setNewPartName('');
    toast(`Đã thêm chi tiết "${created.name}"`);
  };

  const exportBomJson = () => {
    const blob = new Blob([JSON.stringify(bomDb, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `erpst-packing-bom-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Đã xuất file JSON backup BOM đóng kiện');
  };

  const importBomJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PackingBomDb;
        if (!Array.isArray(parsed.projects) || !Array.isArray(parsed.products) || !Array.isArray(parsed.parts)) {
          toast('File JSON không đúng cấu trúc 3 bảng BOM', 'error');
          return;
        }
        updateBom(() => parsed);
        if (parsed.projects[0]) setSelectedProjectId(parsed.projects[0].id);
        toast(`Đã nhập ${parsed.projects.length} dự án từ JSON`);
      } catch {
        toast('Không đọc được file JSON', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const isContainerPreset = CONTAINER_PRESETS.find((p) => p.id === container.presetId)?.category !== 'truck';
  const patternLabel =
    sim.layer.effectivePattern === 'split'
      ? 'Kết hợp xoay (Split)'
      : sim.layer.effectivePattern === '90'
        ? 'Xoay 90°'
        : 'Chuẩn 0°';

  const lblStyle: React.CSSProperties = { fontSize: 11, color: '#64748b', display: 'flex', flexDirection: 'column', gap: 3 };
  const inpStyle: React.CSSProperties = { height: 32, fontSize: 12, padding: '0 8px' };
  const badgeStyle = (bg: string, color: string): React.CSSProperties => ({
    padding: '2px 8px',
    borderRadius: 99,
    fontSize: 11,
    fontWeight: 700,
    background: bg,
    color,
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <style>{`
        .pack-shell {
          display: grid;
          grid-template-columns: 315px minmax(0, 1fr);
          gap: 16px;
          align-items: start;
        }
        .pack-aside {
          position: sticky;
          top: 12px;
          max-height: calc(100vh - 96px);
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding-right: 2px;
        }
        .pack-aside > .panel {
          flex-shrink: 0;
        }
        .pack-kpi-row {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }
        .pack-split-2 {
          display: grid;
          grid-template-columns: minmax(0, 1.6fr) minmax(300px, 1fr);
          gap: 14px;
          align-items: stretch;
        }
        .pack-bom-top {
          display: grid;
          grid-template-columns: minmax(260px, 1fr) minmax(0, 2fr);
          gap: 14px;
          align-items: start;
        }
        @media (max-width: 1100px) {
          .pack-shell { grid-template-columns: 1fr; }
          .pack-aside { position: static; max-height: none; overflow-y: visible; }
          .pack-kpi-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .pack-split-2, .pack-bom-top { grid-template-columns: 1fr; }
        }
        @media print {
          .pack-no-print { display: none !important; }
          .pack-shell { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* Dark Top Header matching reference */}
      <div
        style={{
          background: '#0f172a',
          color: '#f8fafc',
          borderRadius: 12,
          padding: '12px 18px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: '#f59e0b', color: '#0f172a', display: 'grid', placeItems: 'center' }}>
            <Container size={20} />
          </div>
          <div>
            <div style={{ fontSize: 15.5, fontWeight: 800 }}>09. Mô Phỏng Xếp Pallet &amp; Chất Container / Thùng Xe 3D</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>Tính toán tối ưu số lượng thùng trên pallet và sơ đồ chất xe / container 3D</div>
          </div>
        </div>
        <div className="pack-no-print" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: '#1e293b', color: '#e2e8f0', border: '1px solid #334155' }}
            onClick={copyReport}
          >
            <ClipboardCopy size={14} /> Sao chép thông số
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: '#f59e0b', color: '#0f172a', fontWeight: 700, border: '1px solid #d97706' }}
            onClick={() => window.print()}
          >
            <Printer size={14} /> In phiếu xếp hàng
          </button>
        </div>
      </div>

      {/* Main 2-Column Shell */}
      <div className="pack-shell">
        {/* Left Sticky Config Column */}
        <aside className="pack-aside pack-no-print">
          {/* 1. Container / Thùng xe */}
          <div className="panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12.5, fontWeight: 800, color: '#1e293b' }}>1. Container / Thùng Xe</span>
              <span style={badgeStyle('#eef2ff', '#454CF2')}>{isContainerPreset ? 'Container' : 'Xe tải'}</span>
            </div>
            <label style={lblStyle}>
              Chọn loại phương tiện
              <select
                className="select"
                style={inpStyle}
                value={container.presetId}
                onChange={(e) => {
                  const p = CONTAINER_PRESETS.find((x) => x.id === e.target.value);
                  if (p) {
                    setContainer({
                      presetId: p.id,
                      name: p.name,
                      lengthMm: p.lengthMm,
                      widthMm: p.widthMm,
                      heightMm: p.heightMm,
                      doorHeightMm: p.doorHeightMm,
                      maxPayloadKg: p.maxPayloadKg,
                    });
                  }
                }}
              >
                <optgroup label="Container Tiêu Chuẩn">
                  {CONTAINER_PRESETS.filter((c) => c.category === 'container').map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({(c.lengthMm / 1000).toFixed(2)}×{(c.widthMm / 1000).toFixed(2)}×{(c.heightMm / 1000).toFixed(2)}m)</option>
                  ))}
                </optgroup>
                <optgroup label="Xe Tải Việt Nam">
                  {CONTAINER_PRESETS.filter((c) => c.category === 'truck').map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({(c.lengthMm / 1000).toFixed(2)}×{(c.widthMm / 1000).toFixed(2)}×{(c.heightMm / 1000).toFixed(2)}m)</option>
                  ))}
                </optgroup>
              </select>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={lblStyle}>
                Dài lọt lòng (mm)
                <input className="input" style={inpStyle} type="number" min={500} value={container.lengthMm} onChange={(e) => setContainer((c) => ({ ...c, presetId: 'custom', lengthMm: Math.max(100, Number(e.target.value)) }))} />
              </label>
              <label style={lblStyle}>
                Rộng lọt lòng (mm)
                <input className="input" style={inpStyle} type="number" min={500} value={container.widthMm} onChange={(e) => setContainer((c) => ({ ...c, presetId: 'custom', widthMm: Math.max(100, Number(e.target.value)) }))} />
              </label>
              <label style={lblStyle}>
                Cao lọt lòng (mm)
                <input className="input" style={inpStyle} type="number" min={500} value={container.heightMm} onChange={(e) => setContainer((c) => ({ ...c, presetId: 'custom', heightMm: Math.max(100, Number(e.target.value)) }))} />
              </label>
              <label style={lblStyle}>
                Cao cửa sau (mm)
                <input className="input" style={inpStyle} type="number" min={500} value={container.doorHeightMm} onChange={(e) => setContainer((c) => ({ ...c, doorHeightMm: Math.max(100, Number(e.target.value)) }))} />
              </label>
            </div>
            <label style={lblStyle}>
              Tải trọng tối đa cho phép (kg)
              <input className="input" style={inpStyle} type="number" min={100} value={container.maxPayloadKg} onChange={(e) => setContainer((c) => ({ ...c, maxPayloadKg: Math.max(100, Number(e.target.value)) }))} />
            </label>
          </div>

          {/* 2. Thông số Pallet */}
          <div className="panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: '#1e293b' }}>2. Thông Số Pallet</span>
            <label style={lblStyle}>
              Chuẩn Pallet
              <select
                className="select"
                style={inpStyle}
                value={pallet.presetId}
                onChange={(e) => {
                  const p = PALLET_PRESETS.find((x) => x.id === e.target.value);
                  if (p) {
                    setPallet((prev) => ({
                      ...prev,
                      presetId: p.id,
                      name: p.name,
                      lengthMm: p.lengthMm,
                      widthMm: p.widthMm,
                      heightMm: p.heightMm,
                      weightKg: p.weightKg,
                    }));
                  }
                }}
              >
                {PALLET_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={lblStyle}>
                Dài pallet (mm)
                <input className="input" style={inpStyle} type="number" min={200} value={pallet.lengthMm} onChange={(e) => setPallet((p) => ({ ...p, presetId: 'custom', lengthMm: Math.max(100, Number(e.target.value)) }))} />
              </label>
              <label style={lblStyle}>
                Rộng pallet (mm)
                <input className="input" style={inpStyle} type="number" min={200} value={pallet.widthMm} onChange={(e) => setPallet((p) => ({ ...p, presetId: 'custom', widthMm: Math.max(100, Number(e.target.value)) }))} />
              </label>
              <label style={lblStyle}>
                Cao đế pallet (mm)
                <input className="input" style={inpStyle} type="number" min={50} value={pallet.heightMm} onChange={(e) => setPallet((p) => ({ ...p, heightMm: Math.max(50, Number(e.target.value)) }))} />
              </label>
              <label style={lblStyle}>
                Nặng vỏ pallet (kg)
                <input className="input" style={inpStyle} type="number" min={0} value={pallet.weightKg} onChange={(e) => setPallet((p) => ({ ...p, weightKg: Math.max(0, Number(e.target.value)) }))} />
              </label>
            </div>
            <label style={lblStyle}>
              Chiều cao chất hàng tối đa
              <select
                className="select"
                style={inpStyle}
                value={pallet.maxHeightMode}
                onChange={(e) => setPallet((p) => ({ ...p, maxHeightMode: e.target.value as 'auto' | 'manual' }))}
              >
                <option value="auto">Tự động theo cửa xe ({container.doorHeightMm}mm)</option>
                <option value="manual">Nhập thủ công (mm)</option>
              </select>
            </label>
            {pallet.maxHeightMode === 'manual' && (
              <label style={lblStyle}>
                Chiều cao tối đa 1 pallet (mm)
                <input className="input" style={inpStyle} type="number" min={300} value={pallet.manualMaxHeightMm} onChange={(e) => setPallet((p) => ({ ...p, manualMaxHeightMm: Math.max(200, Number(e.target.value)) }))} />
              </label>
            )}
          </div>

          {/* 3. Kiện / Thùng hàng */}
          <div className="panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12.5, fontWeight: 800, color: '#1e293b' }}>3. Kiện / Thùng Hàng</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                onClick={() => setNewBoxOpen((v) => !v)}
              >
                <Plus size={12} /> Thêm mới
              </button>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <select
                className="select"
                style={{ ...inpStyle, flex: 1 }}
                value={box.presetId}
                onChange={(e) => {
                  const b = allBoxPresets.find((x) => x.id === e.target.value);
                  if (b) {
                    setBox((prev) => ({
                      ...prev,
                      presetId: b.id,
                      name: b.name,
                      lengthMm: b.lengthMm,
                      widthMm: b.widthMm,
                      heightMm: b.heightMm,
                      weightKg: b.weightKg,
                    }));
                  }
                }}
              >
                {allBoxPresets.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
                {box.presetId === 'custom' && <option value="custom">{box.name} (Tùy chỉnh)</option>}
              </select>
              {customBoxPresets.some((x) => x.id === box.presetId) && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ height: 32, padding: '0 8px', color: '#dc2626' }}
                  title="Xóa mẫu kiện này"
                  onClick={() => deleteCustomBoxPreset(box.presetId)}
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
            {newBoxOpen && (
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', padding: 8, borderRadius: 8, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                <input
                  className="input"
                  style={{ height: 28, fontSize: 11.5, flex: 1 }}
                  placeholder="Tên kiện mới (dùng D×R×C×kg bên dưới)..."
                  value={newBoxName}
                  onChange={(e) => setNewBoxName(e.target.value)}
                />
                <button type="button" className="btn btn-primary btn-sm" style={{ height: 28, fontSize: 11 }} onClick={saveCustomBoxPreset}>
                  Lưu mẫu
                </button>
              </div>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={lblStyle}>
                Dài thùng (mm)
                <input className="input" style={inpStyle} type="number" min={50} value={box.lengthMm} onChange={(e) => setBox((b) => ({ ...b, presetId: 'custom', lengthMm: Math.max(20, Number(e.target.value)) }))} />
              </label>
              <label style={lblStyle}>
                Rộng thùng (mm)
                <input className="input" style={inpStyle} type="number" min={50} value={box.widthMm} onChange={(e) => setBox((b) => ({ ...b, presetId: 'custom', widthMm: Math.max(20, Number(e.target.value)) }))} />
              </label>
              <label style={lblStyle}>
                Cao thùng (mm)
                <input className="input" style={inpStyle} type="number" min={50} value={box.heightMm} onChange={(e) => setBox((b) => ({ ...b, presetId: 'custom', heightMm: Math.max(20, Number(e.target.value)) }))} />
              </label>
              <label style={lblStyle}>
                Nặng (kg)
                <input className="input" style={inpStyle} type="number" min={0.1} step={0.5} value={box.weightKg} onChange={(e) => setBox((b) => ({ ...b, weightKg: Math.max(0.1, Number(e.target.value)) }))} />
              </label>
              <label style={lblStyle}>
                Kiểu xếp lớp
                <select className="select" style={inpStyle} value={box.packPattern} onChange={(e) => setBox((b) => ({ ...b, packPattern: e.target.value as PackPattern }))}>
                  <option value="auto">Tự động tối ưu</option>
                  <option value="split">Kết hợp xoay (Split)</option>
                  <option value="0">Cố định 0°</option>
                  <option value="90">Cố định 90°</option>
                </select>
              </label>
              <label style={lblStyle}>
                Nhô mép (mm)
                <input className="input" style={inpStyle} type="number" min={0} max={150} value={box.overhangMm} onChange={(e) => setBox((b) => ({ ...b, overhangMm: Math.max(0, Number(e.target.value)) }))} />
              </label>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#334155', cursor: 'pointer' }}>
              <input type="checkbox" checked={box.interlock} onChange={(e) => setBox((b) => ({ ...b, interlock: e.target.checked }))} />
              <span>Đảo chiều lớp chẵn/lẻ (Khóa khối)</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#334155', cursor: 'pointer' }}>
              <input type="checkbox" checked={box.allowTilt} onChange={(e) => setBox((b) => ({ ...b, allowTilt: e.target.checked }))} />
              <span>Cho phép xoay đứng/nghiêng thùng</span>
            </label>
          </div>

          {/* 4. Quy tắc chất lên xe/cont */}
          <div className="panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: '#1e293b' }}>4. Quy Tắc Chất Lên Xe/Cont</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label style={lblStyle}>
                Hướng đặt pallet
                <select className="select" style={inpStyle} value={rules.palletOrientation} onChange={(e) => setRules((r) => ({ ...r, palletOrientation: e.target.value as PalletOrientationRule }))}>
                  <option value="auto">Tự động tối ưu</option>
                  <option value="mixed">Hỗn hợp dọc + ngang</option>
                  <option value="0">Cố định 0°</option>
                  <option value="90">Cố định 90°</option>
                </select>
              </label>
              <label style={lblStyle}>
                Khe xe nâng (mm)
                <input className="input" style={inpStyle} type="number" min={0} max={200} value={rules.forkliftGapMm} onChange={(e) => setRules((r) => ({ ...r, forkliftGapMm: Math.max(0, Number(e.target.value)) }))} />
              </label>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#334155', cursor: 'pointer' }}>
              <input type="checkbox" checked={rules.allowDoubleStack} onChange={(e) => setRules((r) => ({ ...r, allowDoubleStack: e.target.checked }))} />
              <span>Cho phép chồng 2 tầng pallet (nếu đủ cao)</span>
            </label>
          </div>
        </aside>

        {/* Right Main Area */}
        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Automatic Warnings */}
          {sim.warnings.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {sim.warnings.map((w, idx) => (
                <div
                  key={`${w.level}-${w.message}-${idx}`}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    background: w.level === 'error' ? '#fef2f2' : w.level === 'warning' ? '#fffbeb' : '#f0f9ff',
                    border: `1px solid ${w.level === 'error' ? '#fecaca' : w.level === 'warning' ? '#fde68a' : '#bae6fd'}`,
                    color: w.level === 'error' ? '#991b1b' : w.level === 'warning' ? '#92400e' : '#075985',
                  }}
                >
                  <AlertTriangle size={14} />
                  <span>{w.message}</span>
                </div>
              ))}
            </div>
          )}

          {/* 4 KPI Cards in 1 row */}
          <div className="pack-kpi-row">
            <div className="kpi-card">
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>TỔNG PALLET XẾP ĐƯỢC</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
                <span style={{ fontSize: 26, fontWeight: 800, color: '#454CF2' }}>{sim.actualPallets}</span>
                <span style={{ fontSize: 12.5, color: '#64748b' }}>pallet</span>
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                {sim.tiers} tầng × {sim.floorPositions} vị trí • Cao {sim.totalPalletHeightMm} mm
              </div>
            </div>

            <div className="kpi-card">
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>TỔNG SỐ THÙNG HÀNG</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
                <span style={{ fontSize: 26, fontWeight: 800, color: '#059669' }}>{sim.totalBoxes.toLocaleString('vi-VN')}</span>
                <span style={{ fontSize: 12.5, color: '#64748b' }}>thùng</span>
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                {sim.boxesPerPallet} thùng/pallet ({sim.layersPerPallet} lớp × {sim.layer.countPerLayer})
              </div>
            </div>

            <div className="kpi-card">
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>TỶ LỆ LẤP ĐẦY THỂ TÍCH</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
                <span style={{ fontSize: 26, fontWeight: 800, color: '#d97706' }}>{sim.volumePct}%</span>
                <span style={{ fontSize: 12, color: '#64748b' }}>{sim.usedVolumeM3} / {sim.containerVolumeM3} m³</span>
              </div>
              <div style={{ height: 5, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden', marginTop: 6 }}>
                <div style={{ width: `${Math.min(100, sim.volumePct)}%`, height: '100%', background: '#f59e0b' }} />
              </div>
            </div>

            <div className="kpi-card">
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>TỔNG TRỌNG LƯỢNG HÀNG</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
                <span style={{ fontSize: 24, fontWeight: 800, color: sim.weightLimited ? '#dc2626' : '#0f172a' }}>
                  {sim.totalWeightKg.toLocaleString('vi-VN')}
                </span>
                <span style={{ fontSize: 12, color: '#64748b' }}>/ {container.maxPayloadKg.toLocaleString('vi-VN')} kg</span>
              </div>
              <div style={{ height: 5, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden', marginTop: 6 }}>
                <div style={{ width: `${Math.min(100, sim.payloadPct)}%`, height: '100%', background: sim.weightLimited ? '#dc2626' : '#454CF2' }} />
              </div>
            </div>
          </div>

          {/* Main Tabs + Camera Bar */}
          <div className="panel" style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, borderBottom: '1px solid var(--border-color)', paddingBottom: 8 }}>
              {[
                { key: 'container', label: 'Mô Hình Container / Thùng Xe (3D & 2D)', icon: <Container size={14} /> },
                { key: 'pallet', label: 'Cách Xếp Hàng Trên Mỗi Pallet', icon: <Layers size={14} /> },
                { key: 'multisku', label: 'Nhiều Loại Hàng (Multi-SKU)', icon: <Package size={14} /> },
                { key: 'bom', label: 'Quản Lý Dự Án & Chi Tiết (BOM)', icon: <FolderKanban size={14} /> },
              ].map((t) => {
                const active = activeTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setActiveTab(t.key as PackingTabKey)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      borderBottom: active ? '2px solid #454CF2' : '2px solid transparent',
                      padding: '4px 2px 8px',
                      marginBottom: -9,
                      fontSize: 13,
                      fontWeight: active ? 700 : 600,
                      color: active ? '#454CF2' : '#475569',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      cursor: 'pointer',
                    }}
                  >
                    {t.icon} {t.label}
                  </button>
                );
              })}
            </div>

            {activeTab !== 'bom' && (
              <div className="pack-no-print" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11.5, color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: 4, marginRight: 4 }}>
                  <Camera size={13} /> Góc nhìn:
                </span>
                {(
                  [
                    ['perspective', '3D Phối cảnh'],
                    ['top', 'Từ trên'],
                    ['side', 'Mặt bên'],
                    ['rear', 'Cửa sau'],
                  ] as [CameraViewPreset, string][]
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => selectCamera(k)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 6,
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                      background: cameraPreset === k ? '#eef2ff' : '#ffffff',
                      color: cameraPreset === k ? '#454CF2' : '#475569',
                      border: `1px solid ${cameraPreset === k ? '#c7d2fe' : '#e2e8f0'}`,
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}

            {/* TAB 1: CONTAINER / TRUCK (Side-by-side 3D + 2D matching screenshot!) */}
            {activeTab === 'container' && (
              <div className="pack-split-2">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
                  <Packing3DViewport
                    mode="container"
                    cameraPreset={cameraPreset}
                    cameraTrigger={cameraTrigger}
                    container={container}
                    pallet={pallet}
                    box={box}
                    sim={sim}
                    visiblePallets={visiblePallets}
                    visibleLayers={visibleLayers}
                    skuBoxes={skuResult.placed}
                    visibleSkuCount={visibleSkuCount}
                    height={410}
                    overlayTitle={container.name}
                    overlaySubtitle={`${container.lengthMm} × ${container.widthMm} × ${container.heightMm} mm (Cửa cao ${container.doorHeightMm} mm)`}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 10px', borderRadius: 8, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#334155', whiteSpace: 'nowrap' }}>
                      Thứ tự chất hàng: <b style={{ color: '#454CF2' }}>{visiblePallets} / {sim.actualPallets}</b> pallet
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, sim.actualPallets)}
                      value={visiblePallets}
                      onChange={(e) => setVisiblePallets(Number(e.target.value))}
                      style={{ flex: 1, accentColor: '#454CF2' }}
                    />
                  </div>
                </div>

                {/* Right 2D Floor Plan & Metrics Card */}
                <div style={{ border: '1px solid var(--border-color)', borderRadius: 12, padding: 14, background: '#ffffff', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', color: '#334155' }}>SƠ ĐỒ MẶT BẰNG SÀN (2D)</span>
                    <span style={badgeStyle('#eef2ff', '#454CF2')}>{patternLabel}</span>
                  </div>
                  <Packing2DFloorPlan container={container} sim={sim} visiblePallets={visiblePallets} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 12.5, borderTop: '1px solid var(--border-color)', paddingTop: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ color: '#64748b' }}>Chiều cao 1 pallet hàng:</span>
                      <b>{sim.totalPalletHeightMm} mm <span style={{ color: '#059669' }}>(dư {sim.clearanceToDoorMm} mm cửa)</span></b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ color: '#64748b' }}>Diện tích sàn / LDM:</span>
                      <b style={{ color: '#454CF2' }}>{sim.floorAreaM2} m² ({sim.ldm} LDM)</b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ color: '#64748b' }}>Khoảng trống dư (Cuối / Hông):</span>
                      <b>{sim.tailGapMm} / {sim.sideGapMm} mm</b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ color: '#64748b' }}>Trọng tâm tải (CoG):</span>
                      <b style={{ color: Math.abs(sim.cogOffsetXPct) > 15 || Math.abs(sim.cogOffsetYPct) > 15 ? '#d97706' : '#059669' }}>
                        {Math.abs(sim.cogOffsetXPct) <= 15 && Math.abs(sim.cogOffsetYPct) <= 15
                          ? 'Cân bằng tốt'
                          : `Lệch ${sim.cogOffsetXPct}% / ${sim.cogOffsetYPct}%`}
                      </b>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ color: '#64748b' }}>So sánh xếp rời (không pallet):</span>
                      <b>{sim.looseLoadBoxes.toLocaleString('vi-VN')} thùng</b>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: PALLET DETAIL (Side-by-side 3D + 2D) */}
            {activeTab === 'pallet' && (
              <div className="pack-split-2">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
                  <Packing3DViewport
                    mode="pallet"
                    cameraPreset={cameraPreset}
                    cameraTrigger={cameraTrigger}
                    container={container}
                    pallet={pallet}
                    box={box}
                    sim={sim}
                    visiblePallets={visiblePallets}
                    visibleLayers={visibleLayers}
                    skuBoxes={skuResult.placed}
                    visibleSkuCount={visibleSkuCount}
                    height={390}
                    overlayTitle={`Pallet ${pallet.lengthMm} × ${pallet.widthMm} mm`}
                    overlaySubtitle={`Lớp ${visibleLayers}/${Math.max(1, sim.layersPerPallet)} • ${sim.layer.countPerLayer} thùng/lớp`}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 10px', borderRadius: 8, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#334155', whiteSpace: 'nowrap' }}>
                      Xem từng lớp: <b style={{ color: '#454CF2' }}>{visibleLayers} / {Math.max(1, sim.layersPerPallet)}</b>
                    </span>
                    <input
                      type="range"
                      min={1}
                      max={Math.max(1, sim.layersPerPallet)}
                      value={Math.min(visibleLayers, Math.max(1, sim.layersPerPallet))}
                      onChange={(e) => setVisibleLayers(Number(e.target.value))}
                      style={{ flex: 1, accentColor: '#454CF2' }}
                    />
                  </div>
                </div>

                <div style={{ border: '1px solid var(--border-color)', borderRadius: 12, padding: 14, background: '#ffffff', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1e293b' }}>Bản vẽ 2D Mặt trên (Lớp {visibleLayers})</div>
                  <Packing2DPalletTop pallet={pallet} box={box} layer={sim.layer} layerNumber={visibleLayers} />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
                    <div style={{ padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                      <div style={{ color: '#64748b' }}>Thùng / Lớp × Số lớp</div>
                      <b style={{ fontSize: 13 }}>{sim.layer.countPerLayer} × {sim.layersPerPallet} = {sim.boxesPerPallet} thùng</b>
                    </div>
                    <div style={{ padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                      <div style={{ color: '#64748b' }}>Phủ mặt Pallet</div>
                      <b style={{ fontSize: 13, color: '#454CF2' }}>{sim.layer.coveragePct}%</b>
                    </div>
                    <div style={{ padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                      <div style={{ color: '#64748b' }}>Tổng cao 1 Pallet</div>
                      <b style={{ fontSize: 13 }}>{sim.totalPalletHeightMm} mm</b>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{sim.cargoHeightMm} hàng + {pallet.heightMm} đế</div>
                    </div>
                    <div style={{ padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                      <div style={{ color: '#64748b' }}>Nặng 1 Pallet / Cửa xe</div>
                      <b style={{ fontSize: 13 }}>{sim.singlePalletWeightKg} kg</b>
                      <div style={{ fontSize: 11, color: '#64748b' }}>Trần/Cửa: {container.doorHeightMm} mm</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: MULTI-SKU 3D */}
            {activeTab === 'multisku' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 12 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
                    <b>Màu nhóm ưu tiên:</b>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><span style={{ width: 11, height: 11, borderRadius: 3, background: '#38bdf8' }} /> Nhóm 1 (Sâu nhất)</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><span style={{ width: 11, height: 11, borderRadius: 3, background: '#34d399' }} /> Nhóm 2 (Giữa)</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><span style={{ width: 11, height: 11, borderRadius: 3, background: '#f59e0b' }} /> Nhóm 3 (Gần cửa)</span>
                  </div>
                  <div style={{ display: 'flex', gap: 14 }}>
                    <span>Đã xếp: <b style={{ color: '#059669' }}>{skuResult.totalPlaced}/{skuResult.totalRequested}</b> kiện</span>
                    <span>Thể tích: <b style={{ color: '#454CF2' }}>{skuResult.totalVolumeM3} m³ ({skuResult.fillPct}%)</b></span>
                    <span>Tổng nặng: <b>{skuResult.totalWeightKg.toLocaleString('vi-VN')} kg</b></span>
                  </div>
                </div>

                <Packing3DViewport
                  mode="multisku"
                  cameraPreset={cameraPreset}
                  cameraTrigger={cameraTrigger}
                  container={container}
                  pallet={pallet}
                  box={box}
                  sim={sim}
                  visiblePallets={visiblePallets}
                  visibleLayers={visibleLayers}
                  skuBoxes={skuResult.placed}
                  visibleSkuCount={visibleSkuCount}
                  height={370}
                  overlayTitle={`Multi-SKU 3D • ${container.name}`}
                  overlaySubtitle={`Đã xếp ${skuResult.totalPlaced}/${skuResult.totalRequested} kiện (${skuResult.fillPct}% thể tích)`}
                />

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 10px', borderRadius: 8, background: '#f8fafc', border: '1px solid var(--border-color)' }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#334155', whiteSpace: 'nowrap' }}>
                    Thứ tự xếp từng kiện: <b style={{ color: '#454CF2' }}>{visibleSkuCount} / {skuResult.totalPlaced}</b>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, skuResult.totalPlaced)}
                    value={visibleSkuCount}
                    onChange={(e) => setVisibleSkuCount(Number(e.target.value))}
                    style={{ flex: 1, accentColor: '#454CF2' }}
                  />
                </div>

                {skuResult.unplaced.length > 0 && (
                  <div style={{ padding: 10, borderRadius: 8, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 12, color: '#92400e' }}>
                    <b>Kiện chưa xếp được ({skuResult.unplaced.reduce((s, u) => s + u.unplacedQty, 0)} kiện):</b>
                    {skuResult.unplaced.map((u) => (
                      <div key={u.item.id}>• {u.item.name}: thiếu chỗ cho {u.unplacedQty} kiện ({u.reason})</div>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <b style={{ fontSize: 13 }}>Danh sách nhiều loại kiện hàng (Multi-SKU)</b>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSkuItems(MOCK_MULTI_SKU_ITEMS)}>
                      <RotateCcw size={13} /> Nạp mẫu
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        setSkuItems((prev) => [
                          ...prev,
                          {
                            id: `sku_${Date.now()}`,
                            name: `Kiện hàng #${prev.length + 1}`,
                            lengthMm: 600,
                            widthMm: 400,
                            heightMm: 350,
                            weightKg: 15,
                            quantity: 10,
                            priorityGroup: 2,
                            allowTilt: false,
                          },
                        ])
                      }
                    >
                      <Plus size={13} /> Thêm loại hàng
                    </button>
                  </div>
                </div>

                <div className="table-wrap" style={{ border: '1px solid var(--border-color)', borderRadius: 8, overflowX: 'auto' }}>
                  <table className="erp-table" style={{ minWidth: 780 }}>
                    <thead>
                      <tr>
                        <th>Tên kiện hàng</th>
                        <th style={{ width: 82 }}>Dài (mm)</th>
                        <th style={{ width: 82 }}>Rộng (mm)</th>
                        <th style={{ width: 82 }}>Cao (mm)</th>
                        <th style={{ width: 76 }}>Nặng (kg)</th>
                        <th style={{ width: 72 }}>SL</th>
                        <th style={{ width: 125 }}>Nhóm ưu tiên</th>
                        <th style={{ width: 65, textAlign: 'center' }}>Nghiêng</th>
                        <th style={{ width: 46 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {skuItems.map((it) => (
                        <tr key={it.id}>
                          <td><input className="input" style={{ height: 30, fontSize: 12, width: '100%', minWidth: 160 }} value={it.name} onChange={(e) => setSkuItems((p) => p.map((x) => (x.id === it.id ? { ...x, name: e.target.value } : x)))} /></td>
                          <td><input className="input" style={{ height: 30, fontSize: 12, width: 72 }} type="number" min={50} value={it.lengthMm} onChange={(e) => setSkuItems((p) => p.map((x) => (x.id === it.id ? { ...x, lengthMm: Math.max(20, Number(e.target.value)) } : x)))} /></td>
                          <td><input className="input" style={{ height: 30, fontSize: 12, width: 72 }} type="number" min={50} value={it.widthMm} onChange={(e) => setSkuItems((p) => p.map((x) => (x.id === it.id ? { ...x, widthMm: Math.max(20, Number(e.target.value)) } : x)))} /></td>
                          <td><input className="input" style={{ height: 30, fontSize: 12, width: 72 }} type="number" min={50} value={it.heightMm} onChange={(e) => setSkuItems((p) => p.map((x) => (x.id === it.id ? { ...x, heightMm: Math.max(20, Number(e.target.value)) } : x)))} /></td>
                          <td><input className="input" style={{ height: 30, fontSize: 12, width: 66 }} type="number" min={0.1} step={0.5} value={it.weightKg} onChange={(e) => setSkuItems((p) => p.map((x) => (x.id === it.id ? { ...x, weightKg: Math.max(0.1, Number(e.target.value)) } : x)))} /></td>
                          <td><input className="input" style={{ height: 30, fontSize: 12, width: 62 }} type="number" min={1} value={it.quantity} onChange={(e) => setSkuItems((p) => p.map((x) => (x.id === it.id ? { ...x, quantity: Math.max(1, Number(e.target.value)) } : x)))} /></td>
                          <td>
                            <select className="select" style={{ height: 30, fontSize: 12 }} value={it.priorityGroup} onChange={(e) => setSkuItems((p) => p.map((x) => (x.id === it.id ? { ...x, priorityGroup: Number(e.target.value) as 1 | 2 | 3 } : x)))}>
                              <option value={1}>1 - Sâu nhất</option>
                              <option value={2}>2 - Giữa</option>
                              <option value={3}>3 - Gần cửa</option>
                            </select>
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <input type="checkbox" checked={it.allowTilt} onChange={(e) => setSkuItems((p) => p.map((x) => (x.id === it.id ? { ...x, allowTilt: e.target.checked } : x)))} />
                          </td>
                          <td>
                            <button type="button" className="btn btn-secondary btn-sm" style={{ color: '#dc2626' }} onClick={() => setSkuItems((p) => p.filter((x) => x.id !== it.id))}>
                              <Trash2 size={12} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 4: 3-TIER BOM PROJECT MANAGEMENT */}
            {activeTab === 'bom' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>Quản lý Dự án → Sản phẩm → Chi tiết đóng gói (NocoBase 3 tầng)</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>Tự động ước tính số chi tiết/pallet và đẩy trực tiếp sang mô phỏng 3D</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={exportBomJson}>
                      <ClipboardCopy size={13} /> Xuất JSON
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileInputRef.current?.click()}>
                      <Upload size={13} /> Nhập JSON
                    </button>
                    <input ref={fileInputRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={importBomJson} />
                  </div>
                </div>

                <div className="pack-bom-top">
                  {/* Tier 1: Projects */}
                  <div style={{ border: '1px solid var(--border-color)', borderRadius: 10, padding: 12, background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', color: '#454CF2' }}>1. Dự án ({bomDb.projects.length})</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input className="input" style={{ height: 30, fontSize: 12, flex: 1 }} placeholder="Tên dự án mới..." value={newProjectName} onChange={(e) => setNewProjectName(e.target.value)} />
                      <button type="button" className="btn btn-primary btn-sm" onClick={handleAddProject}><Plus size={13} /></button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
                      {bomDb.projects.map((prj) => {
                        const active = prj.id === selectedProjectId;
                        return (
                          <div
                            key={prj.id}
                            onClick={() => {
                              setSelectedProjectId(prj.id);
                              const firstP = bomDb.products.find((p) => p.projectId === prj.id);
                              setSelectedProductId(firstP?.id ?? '');
                            }}
                            style={{
                              padding: 10,
                              borderRadius: 8,
                              cursor: 'pointer',
                              border: `1px solid ${active ? '#454CF2' : 'var(--border-color)'}`,
                              background: active ? '#eef2ff' : '#ffffff',
                            }}
                          >
                            <div style={{ fontSize: 12.5, fontWeight: 700 }}>{prj.name}</div>
                            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>{prj.code} • {prj.createdAt}</div>
                          </div>
                        );
                      })}
                    </div>
                    {selectedProjectId && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ width: '100%' }}
                        onClick={() => {
                          const list: { part: PackingPart; qty: number }[] = [];
                          for (const prd of projectProducts) {
                            for (const pt of bomDb.parts.filter((x) => x.productId === prd.id)) {
                              list.push({ part: pt, qty: pt.qtyPerProduct * prd.exportQty });
                            }
                          }
                          pushPartsToMultiSku(list, 'Cả Dự án');
                        }}
                      >
                        <Send size={13} /> Đẩy cả Dự án → Multi-SKU 3D
                      </button>
                    )}
                  </div>

                  {/* Tier 2: Products */}
                  <div style={{ border: '1px solid var(--border-color)', borderRadius: 10, padding: 12, background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', color: '#059669' }}>2. Sản phẩm thuộc dự án ({projectProducts.length})</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input className="input" style={{ height: 30, fontSize: 12, width: 165 }} placeholder="Tên sản phẩm..." value={newProductName} onChange={(e) => setNewProductName(e.target.value)} />
                        <input className="input" style={{ height: 30, fontSize: 12, width: 70 }} type="number" min={1} title="SL bộ xuất" value={newProductQty} onChange={(e) => setNewProductQty(Math.max(1, Number(e.target.value)))} />
                        <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddProduct}><Plus size={13} /> Thêm SP</button>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 8 }}>
                      {projectProducts.map((prd) => {
                        const active = prd.id === selectedProductId;
                        const partsOfPrd = bomDb.parts.filter((pt) => pt.productId === prd.id);
                        return (
                          <div
                            key={prd.id}
                            onClick={() => setSelectedProductId(prd.id)}
                            style={{
                              padding: 10,
                              borderRadius: 8,
                              cursor: 'pointer',
                              border: `1px solid ${active ? '#059669' : 'var(--border-color)'}`,
                              background: active ? '#ecfdf5' : '#ffffff',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                            }}
                          >
                            <div>
                              <div style={{ fontSize: 12.5, fontWeight: 700 }}>{prd.name}</div>
                              <div style={{ fontSize: 11, color: '#64748b' }}>SKU: {prd.sku} • SL xuất: <b>{prd.exportQty}</b> bộ ({partsOfPrd.length} chi tiết)</div>
                            </div>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                pushPartsToMultiSku(
                                  partsOfPrd.map((pt) => ({ part: pt, qty: pt.qtyPerProduct * prd.exportQty })),
                                  prd.name,
                                );
                              }}
                            >
                              <Send size={12} /> Multi-SKU
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Kho Thành Phẩm của Dự án (WMS) */}
                <div style={{ border: '1px solid #c7d2fe', borderRadius: 10, padding: 12, background: '#f5f7ff', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', color: '#454CF2' }}>
                        Kho Thành Phẩm của Dự án (lấy kích thước trực tiếp từ Phân hệ Kho WMS)
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>
                        Chọn Kho Dự án tương ứng để lấy kích thước D×R×C và số lượng thành phẩm tồn kho xếp lên Pallet 3D
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                      <select
                        className="select"
                        style={{ height: 30, fontSize: 12, minWidth: 230 }}
                        value={activeProjectWarehouseId}
                        onChange={(e) => {
                          const whId = e.target.value;
                          if (!selectedProjectId) return;
                          updateBom((d) => ({
                            ...d,
                            projects: d.projects.map((p) => (p.id === selectedProjectId ? { ...p, warehouseId: whId } : p)),
                          }));
                        }}
                      >
                        {projectWarehouses.map((w) => (
                          <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
                        ))}
                      </select>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => { refreshWmsFromStorage(); toast('Đã đồng bộ tồn kho từ Phân hệ Kho WMS'); }}>
                        <RotateCcw size={12} /> Đồng bộ Kho
                      </button>
                      <button type="button" className="btn btn-primary btn-sm" onClick={pushWarehouseGoodsToMultiSku}>
                        <Send size={12} /> Đẩy Tồn kho Dự án → Multi-SKU 3D
                      </button>
                    </div>
                  </div>

                  <div className="table-wrap" style={{ border: '1px solid var(--border-color)', borderRadius: 8, overflowX: 'auto', background: '#ffffff' }}>
                    <table className="erp-table" style={{ minWidth: 860 }}>
                      <thead>
                        <tr>
                          <th>SKU</th>
                          <th>Thành phẩm trong Kho Dự án</th>
                          <th>Bin</th>
                          <th>Tồn kho</th>
                          <th style={{ width: 74 }}>Dài (mm)</th>
                          <th style={{ width: 74 }}>Rộng (mm)</th>
                          <th style={{ width: 74 }}>Cao (mm)</th>
                          <th style={{ width: 68 }}>Nặng (kg)</th>
                          <th>Ước tính Pallet</th>
                          <th>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {projectFinishedGoods.map((bal) => {
                          const l = bal.lengthMm ?? 600;
                          const w = bal.widthMm ?? 400;
                          const h = bal.heightMm ?? 350;
                          const kg = bal.weightKg ?? 18;
                          const est = estimatePartPallets(
                            {
                              id: bal.id,
                              productId: selectedProductId,
                              name: bal.name,
                              lengthMm: l,
                              widthMm: w,
                              heightMm: h,
                              weightKg: kg,
                              qtyPerProduct: 1,
                              priorityGroup: 1,
                              allowTilt: false,
                            },
                            bal.onHand,
                          );
                          return (
                            <tr key={bal.id}>
                              <td className="mono" style={{ fontWeight: 700, color: '#454CF2' }}>{bal.sku}</td>
                              <td style={{ fontWeight: 600 }}>{bal.name}</td>
                              <td className="mono">{bal.binCode}</td>
                              <td><b style={{ color: '#059669' }}>{bal.onHand}</b> {bal.unit}</td>
                              <td><input className="input" style={{ height: 28, fontSize: 12, width: 66 }} type="number" min={50} value={l} onChange={(e) => updateWmsBalanceDim(bal.id, { lengthMm: Math.max(20, Number(e.target.value)) })} /></td>
                              <td><input className="input" style={{ height: 28, fontSize: 12, width: 66 }} type="number" min={50} value={w} onChange={(e) => updateWmsBalanceDim(bal.id, { widthMm: Math.max(20, Number(e.target.value)) })} /></td>
                              <td><input className="input" style={{ height: 28, fontSize: 12, width: 66 }} type="number" min={50} value={h} onChange={(e) => updateWmsBalanceDim(bal.id, { heightMm: Math.max(20, Number(e.target.value)) })} /></td>
                              <td><input className="input" style={{ height: 28, fontSize: 12, width: 58 }} type="number" min={0.1} step={0.5} value={kg} onChange={(e) => updateWmsBalanceDim(bal.id, { weightKg: Math.max(0.1, Number(e.target.value)) })} /></td>
                              <td>
                                {est.perPallet > 0 ? (
                                  <span><b>{est.palletsNeeded}</b> pallet <span style={{ fontSize: 11, color: '#64748b' }}>({est.perPallet}/pallet)</span></span>
                                ) : (
                                  <span style={{ color: '#dc2626', fontSize: 12 }}>Quá khổ pallet</span>
                                )}
                              </td>
                              <td style={{ whiteSpace: 'nowrap' }}>
                                <button type="button" className="btn btn-primary btn-sm" onClick={() => pushWmsItemToPalletTab(bal)}>
                                  <Layers size={12} /> Xếp Pallet 3D
                                </button>{' '}
                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => addWmsItemToProductParts(bal)}>
                                  <Plus size={12} /> Vào DS
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                        {projectFinishedGoods.length === 0 && (
                          <tr>
                            <td colSpan={10} style={{ textAlign: 'center', fontSize: 12, color: '#64748b', padding: 14 }}>
                              Kho đã chọn chưa có thành phẩm (`category: PRODUCT`) tồn kho. Hãy nhập thành phẩm vào Kho Dự án hoặc chọn kho khác.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Tier 3: Packaging Parts */}
                <div style={{ border: '1px solid var(--border-color)', borderRadius: 10, padding: 12, background: '#ffffff', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', color: '#1d4ed8' }}>3. Chi tiết đóng gói của sản phẩm ({productParts.length})</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                      <input className="input" style={{ height: 30, fontSize: 12, width: 155 }} placeholder="Tên chi tiết..." value={newPartName} onChange={(e) => setNewPartName(e.target.value)} />
                      <input className="input" style={{ height: 30, fontSize: 12, width: 64 }} type="number" placeholder="Dài" value={newPartL} onChange={(e) => setNewPartL(Number(e.target.value))} />
                      <input className="input" style={{ height: 30, fontSize: 12, width: 64 }} type="number" placeholder="Rộng" value={newPartW} onChange={(e) => setNewPartW(Number(e.target.value))} />
                      <input className="input" style={{ height: 30, fontSize: 12, width: 64 }} type="number" placeholder="Cao" value={newPartH} onChange={(e) => setNewPartH(Number(e.target.value))} />
                      <input className="input" style={{ height: 30, fontSize: 12, width: 58 }} type="number" placeholder="kg" value={newPartKg} onChange={(e) => setNewPartKg(Number(e.target.value))} />
                      <input className="input" style={{ height: 30, fontSize: 12, width: 54 }} type="number" min={1} title="SL/bộ" value={newPartQty} onChange={(e) => setNewPartQty(Number(e.target.value))} />
                      <select className="select" style={{ height: 30, fontSize: 12 }} value={newPartGroup} onChange={(e) => setNewPartGroup(Number(e.target.value) as 1 | 2 | 3)}>
                        <option value={1}>Nhóm 1</option>
                        <option value={2}>Nhóm 2</option>
                        <option value={3}>Nhóm 3</option>
                      </select>
                      <button type="button" className="btn btn-primary btn-sm" onClick={handleAddPart}><Plus size={13} /> Thêm chi tiết</button>
                    </div>
                  </div>

                  <div className="table-wrap" style={{ border: '1px solid var(--border-color)', borderRadius: 8, overflowX: 'auto' }}>
                    <table className="erp-table">
                      <thead>
                        <tr>
                          <th>Chi tiết đóng gói</th>
                          <th>D × R × C (mm)</th>
                          <th>Nặng</th>
                          <th>SL/bộ</th>
                          <th>Tổng kiện xuất</th>
                          <th>Ước tính Pallet</th>
                          <th>Nhóm</th>
                          <th>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {productParts.map((pt) => {
                          const parentPrd = bomDb.products.find((p) => p.id === pt.productId);
                          const totalQty = pt.qtyPerProduct * (parentPrd?.exportQty ?? 1);
                          const est = estimatePartPallets(pt, totalQty);
                          return (
                            <tr key={pt.id}>
                              <td style={{ fontWeight: 600 }}>{pt.name}</td>
                              <td className="mono">{pt.lengthMm}×{pt.widthMm}×{pt.heightMm}</td>
                              <td>{pt.weightKg} kg</td>
                              <td>{pt.qtyPerProduct}</td>
                              <td style={{ fontWeight: 700, color: '#454CF2' }}>{totalQty} kiện</td>
                              <td>
                                {est.perPallet > 0 ? (
                                  <span><b>{est.palletsNeeded}</b> pallet <span style={{ fontSize: 11, color: '#64748b' }}>({est.perPallet}/pallet)</span></span>
                                ) : (
                                  <span style={{ color: '#dc2626', fontSize: 12 }}>Quá khổ pallet</span>
                                )}
                              </td>
                              <td>Nhóm {pt.priorityGroup}</td>
                              <td>
                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => pushPartToPalletTab(pt)}>
                                  <Layers size={12} /> Xếp Pallet 3D
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                        {productParts.length === 0 && (
                          <tr><td colSpan={8} style={{ textAlign: 'center', fontSize: 12, color: '#64748b', padding: 16 }}>Chưa có chi tiết nào cho sản phẩm đang chọn.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
