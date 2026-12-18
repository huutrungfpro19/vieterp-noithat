'use client';
// ERP-ST • Three.js 3D Viewport cho Mô phỏng Container / Pallet / Multi-SKU
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type {
  BoxConfig,
  CameraViewPreset,
  ContainerConfig,
  PackingSimulationResult,
  PalletConfig,
  PlacedSkuBox,
} from './packing.types';
import { buildInterlockLayer } from './packingEngine';

interface Props {
  mode: 'container' | 'pallet' | 'multisku';
  cameraPreset: CameraViewPreset;
  cameraTrigger: number;
  container: ContainerConfig;
  pallet: PalletConfig;
  box: BoxConfig;
  sim: PackingSimulationResult;
  visiblePallets: number;
  visibleLayers: number;
  skuBoxes: PlacedSkuBox[];
  visibleSkuCount: number;
  height?: number;
  overlayTitle?: string;
  overlaySubtitle?: string;
}

const SCALE = 0.001; // 1000mm = 1m in Three.js world space

export default function Packing3DViewport({
  mode,
  cameraPreset,
  cameraTrigger,
  container,
  pallet,
  box,
  sim,
  visiblePallets,
  visibleLayers,
  skuBoxes,
  visibleSkuCount,
  height = 430,
  overlayTitle,
  overlaySubtitle,
}: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const contentGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const width = Math.max(240, host.clientWidth);
    const h = Math.max(240, host.clientHeight || height);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f172a');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / h, 0.05, 100);
    camera.position.set(7.5, 5.2, 8.5);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, h);
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.495;
    controlsRef.current = controls;

    // Studio Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambient);
    const dir1 = new THREE.DirectionalLight(0xffffff, 0.9);
    dir1.position.set(8, 14, 10);
    scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0x38bdf8, 0.35);
    dir2.position.set(-8, 6, -10);
    scene.add(dir2);

    // Dark studio grid
    const grid = new THREE.GridHelper(28, 28, 0x334155, 0x1e293b);
    grid.position.y = -0.002;
    scene.add(grid);

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);
    contentGroupRef.current = contentGroup;

    let rafId = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(240, Math.floor(entry.contentRect.width));
        const ch = Math.max(240, Math.floor(entry.contentRect.height));
        camera.aspect = w / ch;
        camera.updateProjectionMatrix();
        renderer.setSize(w, ch);
      }
    });
    ro.observe(host);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [height]);

  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const cL = container.lengthMm * SCALE;
    const cW = container.widthMm * SCALE;
    const cH = container.heightMm * SCALE;
    const pL = pallet.lengthMm * SCALE;
    const pH = Math.max(0.8, sim.totalPalletHeightMm * SCALE);

    if (mode === 'pallet') {
      const targetY = pH * 0.45;
      controls.target.set(0, targetY, 0);
      const dist = Math.max(pL, pH) * 2.1;
      if (cameraPreset === 'top') {
        camera.position.set(0.01, dist * 1.15, 0.01);
      } else if (cameraPreset === 'side') {
        camera.position.set(0, targetY, dist);
      } else if (cameraPreset === 'rear') {
        camera.position.set(dist, targetY, 0);
      } else {
        camera.position.set(dist * 0.85, targetY + dist * 0.55, dist * 0.85);
      }
    } else {
      const targetY = cH * 0.42;
      controls.target.set(0, targetY, 0);
      const span = Math.max(cL, cW, cH);
      if (cameraPreset === 'top') {
        camera.position.set(0, span * 1.12, 0.01);
      } else if (cameraPreset === 'side') {
        camera.position.set(0, targetY, span * 0.98);
      } else if (cameraPreset === 'rear') {
        camera.position.set(cL * 0.5 + span * 0.46, targetY + 0.3, 0);
      } else {
        camera.position.set(cL * 0.52, cH * 1.7, span * 0.78);
      }
    }
    controls.update();
  }, [mode, cameraPreset, cameraTrigger, container.lengthMm, container.widthMm, container.heightMm, pallet.lengthMm, sim.totalPalletHeightMm]);

  useEffect(() => {
    const group = contentGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
    }

    const addBoxWithEdge = (
      wX: number,
      hY: number,
      dZ: number,
      cx: number,
      cy: number,
      cz: number,
      colorHex: number,
      edgeHex = 0x0f172a,
      opacity = 1,
    ) => {
      const geo = new THREE.BoxGeometry(Math.max(0.01, wX), Math.max(0.01, hY), Math.max(0.01, dZ));
      const mat = new THREE.MeshLambertMaterial({
        color: colorHex,
        transparent: opacity < 1,
        opacity,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cx, cy, cz);
      const edges = new THREE.EdgesGeometry(geo);
      const line = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: edgeHex, transparent: true, opacity: 0.5 }),
      );
      mesh.add(line);
      group.add(mesh);
    };

    const drawContainerShell = () => {
      const L = container.lengthMm * SCALE;
      const W = container.widthMm * SCALE;
      const H = container.heightMm * SCALE;
      const doorH = container.doorHeightMm * SCALE;

      // Dark metallic floor
      const floorGeo = new THREE.BoxGeometry(L, 0.02, W);
      const floorMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.position.set(0, -0.01, 0);
      group.add(floor);

      // Semi-transparent container body + crisp wireframe
      const shellGeo = new THREE.BoxGeometry(L, H, W);
      const shellMat = new THREE.MeshBasicMaterial({
        color: 0x64748b,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
      });
      const shell = new THREE.Mesh(shellGeo, shellMat);
      shell.position.set(0, H / 2, 0);
      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(shellGeo),
        new THREE.LineBasicMaterial({ color: 0x94a3b8 }),
      );
      shell.add(wire);
      group.add(shell);

      // Red Rear Door Frame at +L/2
      const frameMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      const postThick = 0.045;
      const leftPost = new THREE.Mesh(new THREE.BoxGeometry(postThick, doorH, postThick), frameMat);
      leftPost.position.set(L / 2, doorH / 2, -W / 2);
      const rightPost = new THREE.Mesh(new THREE.BoxGeometry(postThick, doorH, postThick), frameMat);
      rightPost.position.set(L / 2, doorH / 2, W / 2);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(postThick, postThick, W + postThick), frameMat);
      topBar.position.set(L / 2, doorH, 0);
      group.add(leftPost, rightPost, topBar);
    };

    if (mode === 'container') {
      drawContainerShell();
      const cL = container.lengthMm * SCALE;
      const cW = container.widthMm * SCALE;
      const palH = pallet.heightMm * SCALE;
      const cargoH = sim.cargoHeightMm * SCALE;
      const palList = sim.pallets.slice(0, Math.max(0, visiblePallets));

      for (const p of palList) {
        const pL = p.l * SCALE;
        const pW = p.w * SCALE;
        const cx = -cL / 2 + p.x * SCALE + pL / 2;
        const cz = -cW / 2 + p.y * SCALE + pW / 2;
        const baseY = p.z * SCALE;

        // Wooden pallet base
        addBoxWithEdge(pL, palH, pW, cx, baseY + palH / 2, cz, 0xf59e0b, 0x78350f);

        // Cargo block with cyan/emerald contrast matching reference
        if (cargoH > 0 && sim.layersPerPallet > 0) {
          const singleLayerH = (sim.layer.boxH || box.heightMm) * SCALE;
          const baseColor = p.rotated ? 0x34d399 : 0x38bdf8;
          const altColor = p.rotated ? 0x10b981 : 0x0ea5e9;
          for (let li = 0; li < sim.layersPerPallet; li++) {
            addBoxWithEdge(
              Math.max(0.05, pL - 0.02),
              singleLayerH - 0.004,
              Math.max(0.05, pW - 0.02),
              cx,
              baseY + palH + li * singleLayerH + singleLayerH / 2,
              cz,
              li % 2 === 0 ? baseColor : altColor,
              0x0f172a,
            );
          }
        }
      }
    } else if (mode === 'pallet') {
      const pL = pallet.lengthMm * SCALE;
      const pW = pallet.widthMm * SCALE;
      const pH = pallet.heightMm * SCALE;

      addBoxWithEdge(pL, pH * 0.45, pW, 0, pH * 0.775, 0, 0xf59e0b, 0x78350f);
      for (const rz of [-pW * 0.4, 0, pW * 0.4]) {
        addBoxWithEdge(pL, pH * 0.55, pW * 0.12, 0, pH * 0.275, rz, 0xd97706, 0x78350f);
      }

      const layerColors = [0x38bdf8, 0x818cf8, 0x34d399, 0x60a5fa];
      const maxL = Math.min(visibleLayers, sim.layersPerPallet);
      const bH = (sim.layer.boxH || box.heightMm) * SCALE;

      for (let li = 0; li < maxL; li++) {
        const layerBoxes = buildInterlockLayer(
          sim.layer.boxes,
          pallet.lengthMm,
          pallet.widthMm,
          li,
          box.interlock,
        );
        const col = layerColors[li % layerColors.length];
        for (const b of layerBoxes) {
          const bL = b.l * SCALE;
          const bW = b.w * SCALE;
          const cx = -pL / 2 + b.x * SCALE + bL / 2;
          const cz = -pW / 2 + b.y * SCALE + bW / 2;
          const cy = pH + li * bH + bH / 2;
          addBoxWithEdge(bL - 0.004, bH - 0.004, bW - 0.004, cx, cy, cz, col, 0x0f172a);
        }
      }
    } else if (mode === 'multisku') {
      drawContainerShell();
      const cL = container.lengthMm * SCALE;
      const cW = container.widthMm * SCALE;
      const groupColor: Record<1 | 2 | 3, number> = {
        1: 0x38bdf8,
        2: 0x34d399,
        3: 0xf59e0b,
      };
      const slice = skuBoxes.slice(0, Math.max(0, visibleSkuCount));
      for (const b of slice) {
        const bL = b.l * SCALE;
        const bW = b.w * SCALE;
        const bH = b.h * SCALE;
        const cx = -cL / 2 + b.x * SCALE + bL / 2;
        const cz = -cW / 2 + b.y * SCALE + bW / 2;
        const cy = b.z * SCALE + bH / 2;
        addBoxWithEdge(bL - 0.005, bH - 0.005, bW - 0.005, cx, cy, cz, groupColor[b.priorityGroup], 0x0f172a);
      }
    }
  }, [mode, container, pallet, box, sim, visiblePallets, visibleLayers, skuBoxes, visibleSkuCount]);

  return (
    <div style={{ position: 'relative', width: '100%', height, borderRadius: 12, overflow: 'hidden', border: '1px solid #1e293b', background: '#0f172a' }}>
      <div ref={hostRef} style={{ width: '100%', height: '100%' }} />
      {overlayTitle && (
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 12,
            padding: '7px 11px',
            borderRadius: 8,
            background: 'rgba(15, 23, 42, 0.82)',
            border: '1px solid rgba(148, 163, 184, 0.25)',
            color: '#f8fafc',
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700 }}>{overlayTitle}</div>
          {overlaySubtitle && <div style={{ fontSize: 11, color: '#94a3b8' }}>{overlaySubtitle}</div>}
        </div>
      )}
      <div
        style={{
          position: 'absolute',
          bottom: 10,
          left: 12,
          padding: '4px 10px',
          borderRadius: 6,
          background: 'rgba(15, 23, 42, 0.78)',
          color: '#cbd5e1',
          fontSize: 11,
          pointerEvents: 'none',
        }}
      >
        Kéo chuột để xoay • Cuộn để phóng to/nhỏ • Chuột phải để di chuyển
      </div>
    </div>
  );
}
