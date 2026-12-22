import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CAMO_PALETTES } from '../data/constants';
import { resolveTankPalette } from '../engine/pixelSprites';
import { buildTankModel3D, disposeTankModel3D, TankModelParts } from '../engine/tankModels3D';
import { createSharedTextures3D, SharedTextures3D } from '../engine/textures3D';
import { CamoId, ChassisType, DecalId, SkinId, TopTurretId, TurretType } from '../types/game';
import { TankPreviewCanvas } from './TankPreviewCanvas';

interface TankPreview3DProps {
  chassis: ChassisType;
  turret: TurretType;
  topTurret?: TopTurretId;
  camo: CamoId;
  skin: SkinId;
  decal?: DecalId;
  badgeColor?: string;
  width?: number;
  height?: number;
  responsive?: boolean;
  hangarStage?: boolean;
  fullBleed?: boolean;
  interactive?: boolean;
  autoRotate?: boolean;
  prestigeLevel?: number;
}

export function TankPreview3D({
  chassis,
  turret,
  topTurret = 'none',
  camo,
  skin,
  decal = 'none',
  badgeColor,
  width = 224,
  height = 160,
  responsive = false,
  hangarStage = false,
  fullBleed = false,
  interactive = true,
  autoRotate = true,
  prestigeLevel = 0,
}: TankPreview3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback2D, setFallback2D] = useState(false);

  const specRef = useRef({ chassis, turret, topTurret, camo, skin, decal, badgeColor, prestigeLevel });
  specRef.current = { chassis, turret, topTurret, camo, skin, decal, badgeColor, prestigeLevel };

  const orbitRef = useRef({
    yaw: 0.62,
    pitch: hangarStage ? 0.34 : 0.42,
    distance: hangarStage ? 2.96 : 3.16,
    dragging: false,
    lastX: 0,
    lastY: 0,
    autoPauseUntil: 0,
  });

  const rebuildFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Probe software WebGL once cleanly
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!probeGl) {
        setFallback2D(true);
        return;
      }
      const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
      const param = dbg ? dbg.UNMASKED_RENDERER_WEBGL : probeGl.RENDERER;
      const rendererStr = String(probeGl.getParameter(param) || '');
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|subzero|virtualbox|mesa/i.test(rendererStr);
      probeGl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      setFallback2D(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setFallback2D(true);
      return;
    }

    const initW = Math.max(160, responsive ? container.clientWidth || width : width);
    const initH = Math.max(120, responsive ? container.clientHeight || height : height);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(initW, initH, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(hangarStage ? 0x06252f : 0x090d16);
    scene.fog = new THREE.FogExp2(hangarStage ? 0x072c38 : 0x090d16, hangarStage ? 0.055 : 0.055);

    const camera = new THREE.PerspectiveCamera(hangarStage ? 36 : 36, initW / initH, 0.2, 40);

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new RoomEnvironment();
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    envScene.dispose();

    const sharedTex: SharedTextures3D = createSharedTextures3D(renderer.capabilities.getMaxAnisotropy());

    // Studio key, cyan fill, and warm rim lighting to make the tank gleam like the reference hangar
    const keyLight = new THREE.DirectionalLight(hangarStage ? 0xe0f9ff : 0xfff1d6, hangarStage ? 2.7 : 2.55);
    keyLight.position.set(3.2, 5.2, 3.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    const d = 2.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const hemi = new THREE.HemisphereLight(hangarStage ? 0x67e8f9 : 0x7dd3fc, hangarStage ? 0x083344 : 0x1e293b, hangarStage ? 1.35 : 1.05);
    scene.add(hemi);

    const rimLight = new THREE.DirectionalLight(hangarStage ? 0x22d3ee : 0xf59e0b, hangarStage ? 1.65 : 1.2);
    rimLight.position.set(-3.5, 2.4, -3.0);
    scene.add(rimLight);

    // Hangar turntable pedestal + optional architectural cyan-lit gantry pillars
    const pedestalGroup = new THREE.Group();
    const padGeo = new THREE.CylinderGeometry(1.22, 1.38, 0.14, 32);
    const padMat = new THREE.MeshStandardMaterial({
      map: sharedTex.steelPlate,
      color: hangarStage ? 0x133845 : 0x1e293b,
      roughness: 0.42,
      metalness: 0.68,
    });
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.y = -0.07;
    padMesh.receiveShadow = true;
    pedestalGroup.add(padMesh);

    const trimGeo = new THREE.TorusGeometry(1.26, 0.028, 8, 40);
    trimGeo.rotateX(Math.PI / 2);
    const trimMat = new THREE.MeshStandardMaterial({
      color: hangarStage ? 0x22d3ee : 0xf59e0b,
      emissive: hangarStage ? 0x06b6d4 : 0xd97706,
      emissiveIntensity: hangarStage ? 1.35 : 0.95,
      roughness: 0.22,
      metalness: 0.72,
    });
    const trimMesh = new THREE.Mesh(trimGeo, trimMat);
    trimMesh.position.y = -0.01;
    pedestalGroup.add(trimMesh);

    const extraDisposables: { dispose: () => void }[] = [];
    if (hangarStage) {
      const outerRingGeo = new THREE.TorusGeometry(1.68, 0.016, 6, 48);
      outerRingGeo.rotateX(Math.PI / 2);
      const outerRingMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.38,
      });
      const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
      outerRing.position.y = -0.13;
      pedestalGroup.add(outerRing);
      extraDisposables.push(outerRingGeo, outerRingMat);

      const pillarGeo = new THREE.BoxGeometry(0.18, 2.2, 0.18);
      const beaconGeo = new THREE.BoxGeometry(0.2, 0.08, 0.2);
      const pillarMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.55,
        metalness: 0.7,
      });
      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      extraDisposables.push(pillarGeo, beaconGeo, pillarMat, beaconMat);
      for (let i = 0; i < 4; i++) {
        const ang = (Math.PI * 2 * i) / 4 + Math.PI / 4;
        const px = Math.cos(ang) * 2.25;
        const pz = Math.sin(ang) * 2.25;
        const pil = new THREE.Mesh(pillarGeo, pillarMat);
        pil.position.set(px, 0.96, pz);
        pil.castShadow = !isSoftwareGl;
        pedestalGroup.add(pil);
        const bc = new THREE.Mesh(beaconGeo, beaconMat);
        bc.position.set(px, 2.08, pz);
        pedestalGroup.add(bc);
      }
    }

    const floorGeo = new THREE.PlaneGeometry(24, 24);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: hangarStage ? 0x06202a : 0x0b101b,
      roughness: hangarStage ? 0.58 : 0.85,
      metalness: hangarStage ? 0.35 : 0.15,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.14;
    floorMesh.receiveShadow = true;
    pedestalGroup.add(floorMesh);
    scene.add(pedestalGroup);

    let currentModel: TankModelParts | null = null;
    const rebuildModel = () => {
      if (currentModel) {
        scene.remove(currentModel.root);
        disposeTankModel3D(currentModel);
        currentModel = null;
      }
      const s = specRef.current;
      const pal = resolveTankPalette({
        chassis: s.chassis,
        turret: s.turret,
        camo: s.camo,
        skin: s.skin,
        isEnemy: false,
      });
      const camoPattern =
        s.skin === 'standard' ? CAMO_PALETTES[s.camo]?.pattern ?? 'solid' : 'solid';
      const built = buildTankModel3D(
        {
          chassis: s.chassis,
          turret: s.turret,
          topTurret: s.topTurret,
          camoPattern,
          decal: s.decal,
          primary: pal.primary,
          secondary: pal.secondary,
          accent: pal.accent,
          glow: pal.glow,
          isPlayer: true,
          badgeColor: s.badgeColor,
        },
        sharedTex
      );
      built.hpBarGroup.visible = false;
      built.shieldSphere.visible = false;
      built.deflectorRing.visible = false;
      if (built.prestigeRing) built.prestigeRing.visible = s.prestigeLevel > 0;
      if (built.statusRingsGroup) built.statusRingsGroup.visible = false;
      built.root.position.y = 0.01;
      scene.add(built.root);
      currentModel = built;
    };

    rebuildModel();
    rebuildFnRef.current = rebuildModel;

    let ro: ResizeObserver | null = null;
    if (responsive && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const w = Math.max(160, Math.round(entry.contentRect.width));
          const h = Math.max(120, Math.round(entry.contentRect.height));
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        }
      });
      ro.observe(container);
    }

    let disposed = false;
    let rafId = 0;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (fn: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        timerId = setTimeout(fn, 85);
        return;
      }
      gl.flush();
      const deadline = performance.now() + 85;
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED && performance.now() < deadline) {
          timerId = setTimeout(poll, 6);
        } else {
          gl.deleteSync(sync);
          timerId = setTimeout(fn, 85);
        }
      };
      timerId = setTimeout(poll, 6);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const orb = orbitRef.current;
      if (autoRotate && !orb.dragging && now > orb.autoPauseUntil) {
        orb.yaw += dt * 0.38;
      }

      if (currentModel) {
        currentModel.turretGroup.rotation.y = Math.sin(elapsed * 1.1) * 0.36;
      }

      const radius = orb.distance;
      const cosP = Math.cos(orb.pitch);
      camera.position.set(
        Math.cos(orb.yaw) * cosP * radius,
        Math.sin(orb.pitch) * radius + 0.52,
        Math.sin(orb.yaw) * cosP * radius
      );
      camera.lookAt(0, 0.52, 0);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      rebuildFnRef.current = null;
      ro?.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
      if (currentModel) {
        scene.remove(currentModel.root);
        disposeTankModel3D(currentModel);
      }
      for (const dItem of extraDisposables) dItem.dispose();
      padGeo.dispose();
      padMat.dispose();
      trimGeo.dispose();
      trimMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      sharedTex.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [width, height, autoRotate, responsive, hangarStage]);

  useEffect(() => {
    rebuildFnRef.current?.();
  }, [chassis, turret, topTurret, camo, skin, decal, badgeColor, prestigeLevel]);

  if (fallback2D) {
    return (
      <TankPreviewCanvas
        chassis={chassis}
        turret={turret}
        camo={camo}
        skin={skin}
        decal={decal}
        badgeColor={badgeColor}
        width={width}
        height={height}
        scale={width >= 190 ? 3.1 : 2.3}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      style={fullBleed ? { width: '100%', height: '100%' } : responsive ? { width: '100%', height } : { width, height }}
      onPointerDown={(e) => {
        if (!interactive) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        orbitRef.current.dragging = true;
        orbitRef.current.lastX = e.clientX;
        orbitRef.current.lastY = e.clientY;
      }}
      onPointerMove={(e) => {
        const orb = orbitRef.current;
        if (!interactive || !orb.dragging) return;
        const dx = e.clientX - orb.lastX;
        const dy = e.clientY - orb.lastY;
        orb.lastX = e.clientX;
        orb.lastY = e.clientY;
        orb.yaw += dx * 0.012;
        orb.pitch = Math.max(0.22, Math.min(1.18, orb.pitch + dy * 0.008));
      }}
      onPointerUp={(e) => {
        if (!orbitRef.current.dragging) return;
        orbitRef.current.dragging = false;
        orbitRef.current.autoPauseUntil = performance.now() + 1800;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }}
      onPointerCancel={() => {
        orbitRef.current.dragging = false;
        orbitRef.current.autoPauseUntil = performance.now() + 1200;
      }}
      onWheel={(e) => {
        if (!interactive) return;
        e.preventDefault();
        orbitRef.current.distance = Math.max(
          1.95,
          Math.min(3.55, orbitRef.current.distance + (e.deltaY > 0 ? 0.14 : -0.14))
        );
      }}
      className={`relative overflow-hidden select-none touch-none ${
        fullBleed
          ? 'bg-[#06252f]'
          : 'border border-cyan-400/50 bg-[#06252f] shadow-[0_0_20px_rgba(6,182,212,0.18)]'
      } ${
        interactive ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
    >
      {interactive && !fullBleed && (
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 bg-[#041d26]/90 border border-cyan-400/50 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-cyan-200">
          3D · Arrastra 360°
        </span>
      )}
    </div>
  );
}
