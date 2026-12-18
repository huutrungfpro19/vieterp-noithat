'use client';
// ERP-ST • 03. Sơ đồ kho 3D (Three.js Digital Twin & Thiết kế bố cục)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Box, Eye, PencilRuler, Plus, RotateCw, Save, Search, Trash2 } from 'lucide-react';
import {
  ZONE_KIND_COLOR,
  ZONE_KIND_LABEL,
  type InventoryBalance,
  type Warehouse,
  type WarehouseZone3D,
  type ZoneKind,
} from './wms.types';
import { wmsUid } from './wmsApiService';

interface Props {
  warehouses: Warehouse[];
  zones: WarehouseZone3D[];
  balances: InventoryBalance[];
  initialWarehouseId?: string;
  initialHighlightSku?: string;
  onSaveZones: (warehouseId: string, nextZones: WarehouseZone3D[]) => void;
  toast: (msg: string, type?: 'success' | 'error') => void;
}

const fillHex = (pct: number) => (pct < 60 ? '#059669' : pct < 85 ? '#d97706' : '#dc2626');

export default function Warehouse3DViewer({
  warehouses,
  zones,
  balances,
  initialWarehouseId,
  initialHighlightSku,
  onSaveZones,
  toast,
}: Props) {
  const [whId, setWhId] = useState(initialWarehouseId || warehouses[0]?.id || 'wh_main');
  const [mode, setMode] = useState<'view' | 'design'>('view');
  const [colorMode, setColorMode] = useState<'fill' | 'kind'>('fill');
  const [skuSearch, setSkuSearch] = useState(initialHighlightSku || '');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [localZones, setLocalZones] = useState<WarehouseZone3D[]>([]);
  const [webglError, setWebglError] = useState(false);

  const mountRef = useRef<HTMLDivElement>(null);
  const meshZoneMapRef = useRef<Map<THREE.Object3D, string>>(new Map());

  useEffect(() => {
    if (initialWarehouseId) setWhId(initialWarehouseId);
  }, [initialWarehouseId]);

  useEffect(() => {
    if (initialHighlightSku !== undefined) setSkuSearch(initialHighlightSku);
  }, [initialHighlightSku]);

  useEffect(() => {
    setLocalZones(zones.filter((z) => z.warehouseId === whId));
    setSelectedId(null);
  }, [zones, whId]);

  const whBalances = useMemo(() => balances.filter((b) => b.warehouseId === whId), [balances, whId]);

  const matchedBins = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    if (!q) return new Set<string>();
    return new Set(
      whBalances
        .filter((b) => `${b.sku} ${b.name} ${b.binCode} ${b.lotCode}`.toLowerCase().includes(q))
        .map((b) => b.binCode),
    );
  }, [whBalances, skuSearch]);

  const selectedZone = localZones.find((z) => z.id === selectedId) ?? null;

  // Build & render Three.js scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setWebglError(true);
      return;
    }
    setWebglError(false);

    const width = container.clientWidth || 800;
    const height = 470;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f1f5f9');

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);
    camera.position.set(16, 15, 19);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;

    scene.add(new THREE.AmbientLight('#ffffff', 0.75));
    const dirLight = new THREE.DirectionalLight('#ffffff', 0.8);
    dirLight.position.set(12, 24, 14);
    dirLight.castShadow = true;
    scene.add(dirLight);

    // Floor & Grid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 24),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.9 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    scene.add(new THREE.GridHelper(34, 34, '#94a3b8', '#cbd5e1'));

    const map = new Map<THREE.Object3D, string>();
    const pickables: THREE.Object3D[] = [];

    for (const z of localZones) {
      const isHighlighted = matchedBins.has(z.binCode);
      const isSelected = z.id === selectedId;
      const baseColor = colorMode === 'fill' ? fillHex(z.fillPct) : ZONE_KIND_COLOR[z.kind];

      const group = new THREE.Group();
      group.position.set(z.x, 0, z.z);
      group.rotation.y = (z.rotationDeg * Math.PI) / 180;

      const bodyGeo = new THREE.BoxGeometry(z.length, z.height, z.width);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: isHighlighted ? '#454CF2' : baseColor,
        transparent: true,
        opacity: isSelected || isHighlighted ? 0.95 : 0.82,
        emissive: isHighlighted ? new THREE.Color('#454CF2') : isSelected ? new THREE.Color('#0f172a') : new THREE.Color('#000000'),
        emissiveIntensity: isHighlighted ? 0.35 : isSelected ? 0.18 : 0,
      });
      const mesh = new THREE.Mesh(bodyGeo, bodyMat);
      mesh.position.y = z.height / 2;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);

      // Shelf level divider lines
      if (z.levels > 1) {
        for (let lv = 1; lv < z.levels; lv++) {
          const y = (z.height / z.levels) * lv;
          const shelf = new THREE.Mesh(
            new THREE.BoxGeometry(z.length + 0.04, 0.05, z.width + 0.04),
            new THREE.MeshBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.4 }),
          );
          shelf.position.y = y;
          group.add(shelf);
        }
      }

      // Wireframe border when selected or matched
      if (isSelected || isHighlighted) {
        const wire = new THREE.LineSegments(
          new THREE.EdgesGeometry(bodyGeo),
          new THREE.LineBasicMaterial({ color: isHighlighted ? '#facc15' : '#0f172a' }),
        );
        wire.position.y = z.height / 2;
        group.add(wire);
      }

      scene.add(group);
      map.set(mesh, z.id);
      pickables.push(mesh);
    }
    meshZoneMapRef.current = map;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits[0]) {
        const zid = meshZoneMapRef.current.get(hits[0].object);
        if (zid) setSelectedId(zid);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.dispose();
      renderer.dispose();
    };
  }, [localZones, colorMode, matchedBins, selectedId]);

  const addZone = (kind: ZoneKind) => {
    const idx = localZones.length + 1;
    const prefix = kind === 'PALLET_RACK' ? 'A' : kind === 'MDF_ZONE' ? 'MDF' : kind === 'QC_ZONE' ? 'KCS' : kind === 'PAINT_CABINET' ? 'SON' : kind === 'PACKING' ? 'PACK' : 'DOCK';
    const created: WarehouseZone3D = {
      id: wmsUid('z'),
      warehouseId: whId,
      binCode: `${prefix}-${String(idx).padStart(2, '0')}`,
      name: `${ZONE_KIND_LABEL[kind]} ${idx}`,
      kind,
      x: ((idx * 3) % 14) - 7,
      z: ((idx * 2) % 10) - 5,
      length: kind === 'MDF_ZONE' ? 5.0 : 4.0,
      width: 2.5,
      height: kind === 'PALLET_RACK' ? 4.0 : kind === 'MDF_ZONE' ? 3.0 : 1.4,
      levels: kind === 'PALLET_RACK' || kind === 'MDF_ZONE' ? 3 : 1,
      rotationDeg: 0,
      fillPct: 35,
    };
    setLocalZones((prev) => [...prev, created]);
    setSelectedId(created.id);
    toast(`Đã thêm ${ZONE_KIND_LABEL[kind]} (${created.binCode})`);
  };

  const patchSelected = (patch: Partial<WarehouseZone3D>) => {
    if (!selectedZone) return;
    setLocalZones((prev) => prev.map((z) => (z.id === selectedZone.id ? { ...z, ...patch } : z)));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Top Toolbar */}
      <div className="panel" style={{ padding: '12px 16px', display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: '#454CF218', color: '#454CF2', display: 'grid', placeItems: 'center' }}>
            <Box size={18} />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>03. Sơ đồ kho 3D (Digital Twin &amp; Thiết kế bố cục)</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Xoay / Zoom / Pan 3D • Tìm nhanh SKU • Thiết kế &amp; lưu bố cục riêng theo kho</div>
          </div>
        </div>

        <div className="toolbar">
          <select className="select" value={whId} onChange={(e) => setWhId(e.target.value)}>
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.code} • {w.name}</option>)}
          </select>
          <div style={{ position: 'relative' }}>
            <input
              className="input"
              style={{ width: 210, paddingLeft: 28 }}
              placeholder="Tìm nhanh SKU / Bin..."
              value={skuSearch}
              onChange={(e) => setSkuSearch(e.target.value)}
            />
            <Search size={13} style={{ position: 'absolute', left: 9, top: 11, color: '#94a3b8' }} />
          </div>
          <select className="select" value={colorMode} onChange={(e) => setColorMode(e.target.value as 'fill' | 'kind')}>
            <option value="fill">Màu theo Mức lấp đầy (%)</option>
            <option value="kind">Màu theo Loại khu chức năng</option>
          </select>
          <div style={{ display: 'inline-flex', border: '1px solid var(--border-color)', borderRadius: 8, overflow: 'hidden' }}>
            <button type="button" className="btn btn-sm" style={{ borderRadius: 0, background: mode === 'view' ? '#454CF2' : '#fff', color: mode === 'view' ? '#fff' : 'var(--text-secondary)' }} onClick={() => setMode('view')}>
              <Eye size={13} /> Xem &amp; Định vị
            </button>
            <button type="button" className="btn btn-sm" style={{ borderRadius: 0, background: mode === 'design' ? '#454CF2' : '#fff', color: mode === 'design' ? '#fff' : 'var(--text-secondary)' }} onClick={() => setMode('design')}>
              <PencilRuler size={13} /> Thiết kế bố cục
            </button>
          </div>
        </div>
      </div>

      {/* Main 3D Canvas + Right Inspector */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.8fr) minmax(290px, 1fr)', gap: 14, alignItems: 'start' }}>
        <div className="panel" style={{ padding: 12 }}>
          {webglError ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
              Trình duyệt không hỗ trợ WebGL — đang hiển thị danh sách Bin 3D bên cạnh.
            </div>
          ) : (
            <div ref={mountRef} style={{ width: '100%', height: 470, borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border-color)' }} />
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 10, fontSize: 12, alignItems: 'center' }}>
            {colorMode === 'fill' ? (
              <>
                <span className="badge" style={{ background: '#ecfdf5', color: '#059669' }}>● &lt;60% Trống nhiều</span>
                <span className="badge" style={{ background: '#fffbeb', color: '#d97706' }}>● 60–84% Trung bình</span>
                <span className="badge" style={{ background: '#fef2f2', color: '#dc2626' }}>● ≥85% Gần đầy</span>
              </>
            ) : (
              (Object.keys(ZONE_KIND_LABEL) as ZoneKind[]).map((k) => (
                <span key={k} className="badge" style={{ background: `${ZONE_KIND_COLOR[k]}18`, color: ZONE_KIND_COLOR[k] }}>
                  ● {ZONE_KIND_LABEL[k]}
                </span>
              ))
            )}
            {matchedBins.size > 0 && (
              <span className="badge badge-info" style={{ marginLeft: 'auto' }}>
                Đang highlight {matchedBins.size} Bin khớp &quot;{skuSearch}&quot;
              </span>
            )}
          </div>
        </div>

        {/* Right Panel: Inspector or Layout Designer */}
        <div className="panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mode === 'design' ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <b style={{ fontSize: 14 }}>Thiết kế bố cục ({localZones.length} khu)</b>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => { onSaveZones(whId, localZones); toast('Đã lưu bố cục 3D cho kho'); }}>
                  <Save size={13} /> Lưu bố cục
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {(Object.keys(ZONE_KIND_LABEL) as ZoneKind[]).map((k) => (
                  <button key={k} type="button" className="btn btn-secondary btn-sm" style={{ justifyContent: 'flex-start' }} onClick={() => addZone(k)}>
                    <Plus size={12} /> {ZONE_KIND_LABEL[k]}
                  </button>
                ))}
              </div>
              {selectedZone ? (
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b style={{ fontSize: 13 }}>Đang chọn: {selectedZone.binCode}</b>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => patchSelected({ rotationDeg: (selectedZone.rotationDeg + 90) % 360 })}><RotateCw size={12} /> 90°</button>
                      <button type="button" className="btn btn-secondary btn-sm" style={{ color: '#dc2626' }} onClick={() => { setLocalZones((p) => p.filter((z) => z.id !== selectedZone.id)); setSelectedId(null); }}><Trash2 size={12} /></button>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div className="field"><label>Mã Bin</label><input className="input" value={selectedZone.binCode} onChange={(e) => patchSelected({ binCode: e.target.value.toUpperCase() })} /></div>
                    <div className="field"><label>% Lấp đầy</label><input className="input" type="number" min={0} max={100} value={selectedZone.fillPct} onChange={(e) => patchSelected({ fillPct: Number(e.target.value) })} /></div>
                    <div className="field" style={{ gridColumn: '1 / -1' }}><label>Tên khu / kệ</label><input className="input" value={selectedZone.name} onChange={(e) => patchSelected({ name: e.target.value })} /></div>
                    <div className="field"><label>Tọa độ X</label><input className="input" type="number" step={0.5} value={selectedZone.x} onChange={(e) => patchSelected({ x: Number(e.target.value) })} /></div>
                    <div className="field"><label>Tọa độ Z</label><input className="input" type="number" step={0.5} value={selectedZone.z} onChange={(e) => patchSelected({ z: Number(e.target.value) })} /></div>
                    <div className="field"><label>Dài (m)</label><input className="input" type="number" step={0.5} min={1} value={selectedZone.length} onChange={(e) => patchSelected({ length: Number(e.target.value) })} /></div>
                    <div className="field"><label>Rộng (m)</label><input className="input" type="number" step={0.5} min={1} value={selectedZone.width} onChange={(e) => patchSelected({ width: Number(e.target.value) })} /></div>
                    <div className="field"><label>Cao (m)</label><input className="input" type="number" step={0.2} min={0.5} value={selectedZone.height} onChange={(e) => patchSelected({ height: Number(e.target.value) })} /></div>
                    <div className="field"><label>Số tầng</label><input className="input" type="number" min={1} max={6} value={selectedZone.levels} onChange={(e) => patchSelected({ levels: Number(e.target.value) })} /></div>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Bấm vào 1 khối trong mô hình 3D để chỉnh sửa kích thước/tọa độ.</div>
              )}
            </>
          ) : (
            <>
              <b style={{ fontSize: 14 }}>Xem &amp; Định vị Bin 3D</b>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {localZones.map((z) => (
                  <button key={z.id} type="button" onClick={() => setSelectedId(z.id)} className="badge" style={{ cursor: 'pointer', border: selectedId === z.id ? '1.5px solid #0f172a' : '1px solid var(--border-color)', background: matchedBins.has(z.binCode) ? '#eef2ff' : '#fff', color: '#0f172a' }}>
                    {z.binCode} ({z.fillPct}%)
                  </button>
                ))}
              </div>
              {selectedZone ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid var(--border-color)', paddingTop: 10 }}>
                  <div style={{ fontWeight: 700 }}>{selectedZone.binCode} • {selectedZone.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{ZONE_KIND_LABEL[selectedZone.kind]} • {selectedZone.levels} tầng • Lấp đầy {selectedZone.fillPct}%</div>
                  {whBalances.filter((b) => b.binCode === selectedZone.binCode).map((b) => (
                    <div key={b.id} style={{ padding: 8, border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 12.5 }}>
                      <div style={{ fontWeight: 600 }}>{b.sku} • {b.name}</div>
                      <div style={{ color: 'var(--text-muted)' }}>Lô: {b.lotCode} • Tồn: <b>{b.onHand}</b> {b.unit} (Khả dụng {b.onHand - b.reserved})</div>
                    </div>
                  ))}
                  {whBalances.filter((b) => b.binCode === selectedZone.binCode).length === 0 && (
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Chưa có vật tư nào tại Bin này.</div>
                  )}
                </div>
              ) : (
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>Click trực tiếp vào kệ/khu trong mô hình 3D hoặc chọn mã Bin ở trên để xem vật tư.</div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
