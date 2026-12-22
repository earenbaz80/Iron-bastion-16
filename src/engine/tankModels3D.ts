import * as THREE from 'three';
import { VICTORY_DECALS } from '../data/constants';
import { CamoPattern, ChassisType, DecalId, EnemyTier, TopTurretId, TurretType } from '../types/game';
import { SharedTextures3D } from './textures3D';

export interface BossWeakpointNode3D {
  zone: 'rear' | 'left' | 'right';
  group: THREE.Group;
  core: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  flaps: THREE.Mesh[];
  halo: THREE.Mesh;
}

export interface TankModelParts {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  turretGroup: THREE.Group;
  barrelGroup: THREE.Group;
  muzzleGlow: THREE.Mesh;
  rwsGroup?: THREE.Group;
  rwsMuzzleGlow?: THREE.Mesh;
  enemyPods?: THREE.Group[];
  enemyPodFlashes?: THREE.Mesh[];
  headlightCones?: THREE.Mesh[];
  headlightMat?: THREE.MeshBasicMaterial;
  headlightLensMat?: THREE.MeshStandardMaterial;
  primaryMat: THREE.MeshStandardMaterial;
  secondaryMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  glowMat: THREE.MeshStandardMaterial;
  shieldSphere: THREE.Mesh;
  deflectorRing: THREE.Mesh;
  frontShieldArc?: THREE.Mesh;
  rotorGroup?: THREE.Group;
  turboFlames: THREE.Mesh[];
  hpBarGroup: THREE.Group;
  hpFill: THREE.Mesh;
  shieldFill: THREE.Mesh;
  hpFillMat: THREE.MeshBasicMaterial;
  prestigeRing?: THREE.Mesh;
  statusRingsGroup?: THREE.Group;
  reloadSegments?: THREE.Mesh[];
  abilitySegments?: THREE.Mesh[];
  reloadOnMat?: THREE.MeshBasicMaterial;
  abilityOnMat?: THREE.MeshBasicMaterial;
  ringDimMat?: THREE.MeshBasicMaterial;
  contactShadow: THREE.Mesh;
  weakpointGroup?: THREE.Group;
  weakpointCore?: THREE.Mesh;
  weakpointMat?: THREE.MeshStandardMaterial;
  weakpointFlaps?: THREE.Mesh[];
  bossWeakpoints?: BossWeakpointNode3D[];
  bossPhaseRing?: THREE.Mesh;
  bossPhaseRingOuter?: THREE.Mesh;
  bossPhaseFlames?: THREE.Mesh[];
  baseScale: number;
  isBoss: boolean;
  isDrone: boolean;
}

export interface TankVisualSpec3D {
  chassis: ChassisType;
  turret: TurretType;
  topTurret?: TopTurretId;
  camoPattern?: CamoPattern;
  decal?: DecalId;
  primary: string;
  secondary: string;
  accent: string;
  glow: string;
  isPlayer: boolean;
  isWingman?: boolean;
  enemyTier?: EnemyTier | 'boss';
  badgeColor?: string;
}

// Helper: extruded beveled side-profile centered on Z=0, facing +X
function makeSideExtrude(
  pts: [number, number][],
  depth: number,
  bevelSize = 0.02,
  bevelThickness = 0.02,
  bevelSegments = 2
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

// Helper: extruded beveled top-down plan silhouette (facing +X, extruded upward along +Y, bottom at Y=0)
function makePlanExtrude(
  pts: [number, number][],
  height: number,
  bevelSize = 0.024,
  bevelThickness = 0.022,
  bevelSegments = 2
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 6,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// Tall angled heavy caterpillar track loop matching the reference silhouette (high front drive sprocket!)
function makeHeavyTrackGeo(len: number, h: number, width: number): THREE.ExtrudeGeometry {
  const half = len * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-half + 0.14, 0.0);
  shape.lineTo(half - 0.18, 0.0);
  shape.lineTo(half, h * 0.62);
  shape.lineTo(half - 0.08, h);
  shape.lineTo(-half + 0.1, h * 0.96);
  shape.lineTo(-half, h * 0.54);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -width * 0.5);
  geo.computeVertexNormals();
  return geo;
}

// Curved arched olive front fender wrapping smoothly over the front track sprocket
function makeArchedFenderGeo(width: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.46, 0.34);
  shape.lineTo(0.24, 0.34);
  shape.quadraticCurveTo(0.46, 0.34, 0.56, 0.21);
  shape.lineTo(0.51, 0.17);
  shape.quadraticCurveTo(0.42, 0.29, 0.22, 0.29);
  shape.lineTo(-0.46, 0.29);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -width * 0.5);
  geo.computeVertexNormals();
  return geo;
}

// Helper: Lathe barrel oriented along +X starting at X=0
function makeBarrelLathe(profile: [number, number][], segments = 28): THREE.LatheGeometry {
  const pts = profile.map(([r, x]) => new THREE.Vector2(Math.max(0.002, r), x));
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.rotateZ(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// Cached procedural decals for G15 and N54 enemy tanks (created once, never disposed per instance)
const decalTexCache: {
  g15?: THREE.CanvasTexture;
  n54?: THREE.CanvasTexture;
  grille?: THREE.CanvasTexture;
  podChevron?: THREE.CanvasTexture;
  headlightBeam?: THREE.CanvasTexture;
} = {};

function getStencilDecalTex(label: 'G15' | 'N54'): THREE.CanvasTexture {
  const key = label === 'G15' ? 'g15' : 'n54';
  const existing = decalTexCache[key];
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
  ctx.font = '900 96px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 68);
  // Subtle weathered diagonal scuff lines for industrial painted stencil feel
  ctx.globalCompositeOperation = 'destination-out';
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(42, 24);
  ctx.lineTo(74, 108);
  ctx.moveTo(166, 18);
  ctx.lineTo(192, 96);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  decalTexCache[key] = tex;
  return tex;
}

function getMeshGrilleTex(): THREE.CanvasTexture {
  if (decalTexCache.grille) return decalTexCache.grille;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0d1014';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#3f4752';
  ctx.lineWidth = 3;
  for (let i = -64; i < 192; i += 10) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 64, 64);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 64, 0);
    ctx.lineTo(i, 64);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  decalTexCache.grille = tex;
  return tex;
}

function getPodChevronTex(): THREE.CanvasTexture {
  if (decalTexCache.podChevron) return decalTexCache.podChevron;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 64);
  ctx.fillStyle = 'rgba(241, 245, 249, 0.9)';
  ctx.beginPath();
  ctx.moveTo(12, 10);
  ctx.lineTo(62, 10);
  ctx.lineTo(44, 54);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(74, 10);
  ctx.lineTo(116, 10);
  ctx.lineTo(116, 54);
  ctx.lineTo(56, 54);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  decalTexCache.podChevron = tex;
  return tex;
}

function getHeadlightBeamTex(): THREE.CanvasTexture {
  if (decalTexCache.headlightBeam) return decalTexCache.headlightBeam;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  // Y=0 (top of UV on cone) is tip at lens; Y=height is far end of cone
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.55)');
  grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.16)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  decalTexCache.headlightBeam = tex;
  return tex;
}

// Cached procedural camo armor textures (created once per combo, never disposed per instance)
const camoTexCache = new Map<string, THREE.CanvasTexture>();

function getCamoArmorTex(
  pattern: CamoPattern,
  primary: string,
  secondary: string,
  highlight: string
): THREE.CanvasTexture {
  const key = `${pattern}_${primary}_${secondary}_${highlight}`;
  const existing = camoTexCache.get(key);
  if (existing) return existing;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, size, size);

  if (pattern === 'urban_splinter') {
    const shards: [number[], string][] = [
      [[0, 0, 120, 0, 62, 118, 0, 82], secondary],
      [[120, 0, 256, 0, 210, 92, 92, 68], highlight],
      [[62, 118, 178, 86, 206, 198, 88, 184], secondary],
      [[0, 134, 96, 114, 72, 256, 0, 256], highlight],
      [[172, 148, 256, 120, 256, 256, 150, 256], secondary],
      [[112, 18, 168, 72, 94, 108], '#1E293B'],
      [[20, 192, 118, 212, 68, 256], '#1E293B'],
    ];
    for (const [pts, col] of shards) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'urban_digital' || pattern === 'desert_digital') {
    const cell = 16;
    const cols = size / cell;
    for (let gy = 0; gy < cols; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const h = Math.abs(Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453) % 1;
        if (h < 0.28) {
          ctx.fillStyle = secondary;
          ctx.fillRect(gx * cell, gy * cell, cell, cell);
        } else if (h > 0.72) {
          ctx.fillStyle = highlight;
          ctx.fillRect(gx * cell, gy * cell, cell, cell);
        } else if (h > 0.52 && h < 0.6) {
          ctx.fillStyle = pattern === 'urban_digital' ? '#0F172A' : '#451A03';
          ctx.fillRect(gx * cell, gy * cell, cell, cell);
        }
      }
    }
  } else if (pattern === 'desert_dune') {
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 22;
    for (let y = -16; y <= size + 32; y += 52) {
      ctx.beginPath();
      for (let x = 0; x <= size; x += 8) {
        const wy = y + Math.sin((x / size) * Math.PI * 2) * 14;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = highlight;
    ctx.lineWidth = 10;
    for (let y = 12; y <= size + 32; y += 52) {
      ctx.beginPath();
      for (let x = 0; x <= size; x += 8) {
        const wy = y + Math.cos((x / size) * Math.PI * 2) * 12;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
  } else if (pattern === 'forest_tiger') {
    ctx.fillStyle = secondary;
    for (let i = -2; i < 8; i++) {
      ctx.beginPath();
      const base = i * 38;
      ctx.moveTo(0, base);
      ctx.bezierCurveTo(75, base - 16, 155, base + 22, size, base - 6);
      ctx.lineTo(size, base + 12);
      ctx.bezierCurveTo(165, base + 34, 80, base + 4, 0, base + 18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = highlight;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 6;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      const base = i * 54 + 20;
      ctx.moveTo(0, base);
      ctx.bezierCurveTo(90, base + 14, 170, base - 14, size, base + 8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (pattern === 'forest_m81') {
    const blobs: [number, number, number, number, string][] = [
      [54, 48, 56, 34, secondary],
      [196, 62, 62, 38, '#1C1917'],
      [126, 134, 68, 42, highlight],
      [42, 198, 52, 36, '#1C1917'],
      [212, 192, 58, 38, secondary],
      [128, 22, 42, 22, '#57534E'],
      [168, 228, 44, 24, highlight],
    ];
    for (const [cx, cy, rx, ry, col] of blobs) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, (cx + cy) * 0.01, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle steel panel seams & rivets overlay so armored volume reads crisply
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, size - 4, size - 4);
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const rpos of [14, size / 2 - 14, size / 2 + 14, size - 14]) {
    ctx.beginPath();
    ctx.arc(rpos, 12, 2, 0, Math.PI * 2);
    ctx.arc(rpos, size - 12, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  camoTexCache.set(key, tex);
  return tex;
}

const victoryDecalTexCache = new Map<DecalId, THREE.CanvasTexture>();

function getVictoryDecalTex(decalId: DecalId): THREE.CanvasTexture | null {
  if (decalId === 'none') return null;
  const existing = victoryDecalTexCache.get(decalId);
  if (existing) return existing;
  const def = VICTORY_DECALS.find((d) => d.id === decalId);
  if (!def) return null;

  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  // Heavy beveled metallic medallion backing
  const rimGrad = ctx.createLinearGradient(0, 0, size, size);
  rimGrad.addColorStop(0, def.metalHighlight);
  rimGrad.addColorStop(0.5, def.metalRim);
  rimGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.fill();

  // Inner dark recessed plate for high contrast metallic pop
  const bgGrad = ctx.createRadialGradient(cx - 24, cy - 28, 12, cx, cy, 98);
  bgGrad.addColorStop(0, '#334155');
  bgGrad.addColorStop(1, '#090D16');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 96, 0, Math.PI * 2);
  ctx.fill();

  // Corner mounting rivets
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    ctx.fillStyle = def.metalHighlight;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * 104, cy + Math.sin(ang) * 104, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shiny metallic emblem silhouette
  const metalGrad = ctx.createLinearGradient(cx - 72, cy - 72, cx + 72, cy + 72);
  metalGrad.addColorStop(0, '#FFFFFF');
  metalGrad.addColorStop(0.28, def.metalHighlight);
  metalGrad.addColorStop(0.62, def.metalPrimary);
  metalGrad.addColorStop(1, def.metalRim);

  ctx.save();
  ctx.shadowColor = def.glowColor;
  ctx.shadowBlur = 16;
  ctx.fillStyle = metalGrad;
  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 5;

  if (decalId === 'victory_star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? 78 : 34;
      const x = cx + Math.cos(ang) * r;
      const y = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (decalId === 'lightning_badge') {
    ctx.beginPath();
    ctx.moveTo(cx + 18, cy - 82);
    ctx.lineTo(cx - 48, cy + 8);
    ctx.lineTo(cx + 2, cy + 8);
    ctx.lineTo(cx - 22, cy + 82);
    ctx.lineTo(cx + 50, cy - 12);
    ctx.lineTo(cx - 2, cy - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (decalId === 'iron_cross') {
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy - 78);
    ctx.lineTo(cx + 26, cy - 78);
    ctx.lineTo(cx + 18, cy - 18);
    ctx.lineTo(cx + 78, cy - 26);
    ctx.lineTo(cx + 78, cy + 26);
    ctx.lineTo(cx + 18, cy + 18);
    ctx.lineTo(cx + 26, cy + 78);
    ctx.lineTo(cx - 26, cy + 78);
    ctx.lineTo(cx - 18, cy + 18);
    ctx.lineTo(cx - 78, cy + 26);
    ctx.lineTo(cx - 78, cy - 26);
    ctx.lineTo(cx - 18, cy - 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (decalId === 'skull_emblem') {
    ctx.beginPath();
    ctx.arc(cx, cy - 14, 52, Math.PI * 0.8, Math.PI * 0.2, false);
    ctx.lineTo(cx + 32, cy + 44);
    ctx.lineTo(cx + 26, cy + 72);
    ctx.lineTo(cx - 26, cy + 72);
    ctx.lineTo(cx - 32, cy + 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#090D16';
    ctx.beginPath();
    ctx.ellipse(cx - 21, cy - 8, 13, 15, -0.15, 0, Math.PI * 2);
    ctx.ellipse(cx + 21, cy - 8, 13, 15, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, cy + 8);
    ctx.lineTo(cx - 9, cy + 28);
    ctx.lineTo(cx + 9, cy + 28);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 14, cy + 50, 4, 18);
    ctx.fillRect(cx - 2, cy + 50, 4, 18);
    ctx.fillRect(cx + 10, cy + 50, 4, 18);
  } else if (decalId === 'bastion_crest') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 78);
    ctx.lineTo(cx + 66, cy - 48);
    ctx.lineTo(cx + 56, cy + 26);
    ctx.lineTo(cx, cy + 80);
    ctx.lineTo(cx - 56, cy + 26);
    ctx.lineTo(cx - 66, cy - 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = def.glowColor;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 48);
    ctx.lineTo(cx, cy + 48);
    ctx.moveTo(cx - 32, cy - 8);
    ctx.lineTo(cx + 32, cy - 8);
    ctx.stroke();
  }
  ctx.restore();

  // Diagonal glossy metallic sheen across upper half
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, 0, size, size * 0.7);
  sheen.addColorStop(0, 'rgba(255,255,255,0.42)');
  sheen.addColorStop(0.32, 'rgba(255,255,255,0.08)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  victoryDecalTexCache.set(decalId, tex);
  return tex;
}

function makeHeadlightBeamGeo(): THREE.BufferGeometry {
  // Cone tip at (0,0,0), wide base at (+1,0,0) with radius 1.0
  const g = new THREE.ConeGeometry(1, 1, 14, 1, true);
  g.translate(0, -0.5, 0);
  g.rotateZ(Math.PI / 2);
  return g;
}

// Cached sculpted beveled geometries (created once, never disposed per instance)
const geoCache = {
  unitBox: new THREE.BoxGeometry(1, 1, 1),
  unitCyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 24),
  unitCone: new THREE.ConeGeometry(0.5, 1, 18),
  unitSphere: new THREE.SphereGeometry(0.5, 24, 18),
  shieldSphere: new THREE.SphereGeometry(0.95, 18, 14),
  ringFlat: new THREE.RingGeometry(0.68, 0.8, 28),
  shadowPlane: new THREE.PlaneGeometry(1, 1),
  frontShieldArc: new THREE.CylinderGeometry(0.92, 0.92, 0.48, 18, 1, true, -0.85, 1.7),
  headlightBeam: makeHeadlightBeamGeo(),

  // Tall angled caterpillar tracks matching the photo
  trackStd: makeHeavyTrackGeo(1.06, 0.34, 0.17),
  trackHeavy: makeHeavyTrackGeo(1.18, 0.38, 0.21),
  trackScout: makeHeavyTrackGeo(0.96, 0.3, 0.14),

  // Sweeping arched front mudguard fenders
  archedFender: makeArchedFenderGeo(0.22),

  // Chunky high-profile lower hull core with sloped front belly & rear engine bay
  hullCore: makeSideExtrude(
    [
      [-0.48, 0.12],
      [0.34, 0.12],
      [0.54, 0.26],
      [0.32, 0.46],
      [-0.46, 0.48],
      [-0.54, 0.32],
    ],
    0.58,
    0.025,
    0.03
  ),

  // Steeply sloped front olive glacis armor plate
  glacisDeck: makeSideExtrude(
    [
      [-0.08, 0.42],
      [0.24, 0.43],
      [0.48, 0.23],
      [0.42, 0.19],
      [0.16, 0.36],
      [-0.08, 0.36],
    ],
    0.48,
    0.018,
    0.022
  ),

  // Rear angled olive sponson shelf above tracks
  rearShelf: makeSideExtrude(
    [
      [-0.5, 0.33],
      [-0.08, 0.33],
      [-0.04, 0.46],
      [-0.46, 0.46],
    ],
    0.84,
    0.016,
    0.018
  ),

  // Compact faceted octagonal main turret matching the reference silhouette
  mainTurretOct: makePlanExtrude(
    [
      [0.24, -0.14],
      [0.24, 0.14],
      [0.08, 0.27],
      [-0.2, 0.26],
      [-0.31, 0.15],
      [-0.31, -0.15],
      [-0.2, -0.26],
      [0.08, -0.27],
    ],
    0.2,
    0.034,
    0.032
  ),

  // Iconic top-mounted Remote Weapon Station (RWS) secondary sub-turret pod
  rwsPod: makeSideExtrude(
    [
      [-0.28, 0.0],
      [0.18, 0.0],
      [0.22, 0.11],
      [0.13, 0.24],
      [-0.18, 0.26],
      [-0.29, 0.16],
    ],
    0.23,
    0.026,
    0.026
  ),

  // Turret bearing ring & stepped cupola hatch
  turretCollar: new THREE.CylinderGeometry(0.25, 0.28, 0.09, 28),
  cupolaRing: new THREE.CylinderGeometry(0.115, 0.135, 0.05, 24),
  mantletCyl: (() => {
    const g = new THREE.CylinderGeometry(0.095, 0.095, 0.26, 14);
    g.rotateX(Math.PI / 2);
    return g;
  })(),

  // Large front drive sprocket drum & recessed silver-rimmed road wheels
  sprocketDrum: (() => {
    const g = new THREE.CylinderGeometry(0.145, 0.145, 0.19, 14);
    g.rotateX(Math.PI / 2);
    return g;
  })(),
  roadWheelOuter: (() => {
    const g = new THREE.CylinderGeometry(0.095, 0.095, 0.185, 12);
    g.rotateX(Math.PI / 2);
    return g;
  })(),
  roadWheelRim: (() => {
    const g = new THREE.CylinderGeometry(0.064, 0.064, 0.2, 12);
    g.rotateX(Math.PI / 2);
    return g;
  })(),
  sideCanister: (() => {
    const g = new THREE.CylinderGeometry(0.044, 0.044, 0.26, 10);
    g.rotateZ(Math.PI / 2);
    return g;
  })(),

  // Multi-part copper-collar + steel barrel + bronze muzzle tip (matches the photo!)
  copperSleeve: makeBarrelLathe([
    [0.088, 0.0],
    [0.088, 0.11],
    [0.066, 0.14],
    [0.062, 0.2],
    [0.04, 0.2],
    [0.002, 0.18],
  ]),
  steelBarrelTube: makeBarrelLathe([
    [0.049, 0.17],
    [0.048, 0.44],
    [0.042, 0.46],
    [0.002, 0.46],
  ]),
  bronzeMuzzleTip: makeBarrelLathe([
    [0.056, 0.43],
    [0.06, 0.56],
    [0.046, 0.58],
    [0.025, 0.57],
    [0.002, 0.52],
  ]),

  // RWS secondary heavy autocannon (thick stepped steel + bold bronze muzzle shroud)
  rwsSteelTube: makeBarrelLathe([
    [0.054, 0.0],
    [0.054, 0.14],
    [0.042, 0.17],
    [0.042, 0.3],
    [0.002, 0.3],
  ]),
  rwsBronzeMuzzle: makeBarrelLathe([
    [0.054, 0.27],
    [0.058, 0.44],
    [0.044, 0.46],
    [0.024, 0.45],
    [0.002, 0.4],
  ]),

  // Alternate weapon tubes for other turret loadouts
  mortarBarrel: makeBarrelLathe([
    [0.125, 0.0],
    [0.122, 0.16],
    [0.105, 0.19],
    [0.102, 0.34],
    [0.122, 0.38],
    [0.122, 0.46],
    [0.072, 0.46],
    [0.002, 0.42],
  ]),
  flamerBarrel: makeBarrelLathe([
    [0.072, 0.0],
    [0.066, 0.24],
    [0.052, 0.34],
    [0.088, 0.44],
    [0.09, 0.5],
    [0.05, 0.5],
    [0.002, 0.46],
  ]),
  rotaryShroud: makeBarrelLathe([
    [0.09, 0.0],
    [0.096, 0.08],
    [0.086, 0.24],
    [0.096, 0.28],
    [0.088, 0.34],
    [0.002, 0.34],
  ]),

  // Boss dreadnought angled shoulder sponson
  bossSponson: makePlanExtrude(
    [
      [0.34, -0.07],
      [0.34, 0.07],
      [0.16, 0.15],
      [-0.26, 0.15],
      [-0.34, 0.06],
      [-0.34, -0.06],
      [-0.26, -0.15],
      [0.16, -0.15],
    ],
    0.2,
    0.022,
    0.022
  ),

  // Armored sloped dozer/ramming plow for boss & kamikaze
  ramPlow: makeSideExtrude(
    [
      [-0.08, 0.06],
      [0.24, 0.04],
      [0.32, 0.18],
      [0.08, 0.34],
      [-0.08, 0.3],
    ],
    1.16,
    0.02,
    0.02
  ),

  // Fortified octagonal pillbox bunker base (stationary turret_bunker)
  bunkerOctBase: new THREE.CylinderGeometry(0.54, 0.66, 0.42, 8),

  // Low-slung wedge casemate hull (sniper tank destroyer)
  sniperCasemate: makeSideExtrude(
    [
      [-0.44, 0.38],
      [0.36, 0.38],
      [0.2, 0.62],
      [-0.36, 0.62],
    ],
    0.66,
    0.024,
    0.024
  ),

  // G15 Burnt Orange / Charcoal reference tank geometries
  g15HullCore: makeSideExtrude(
    [
      [-0.54, 0.14],
      [0.44, 0.14],
      [0.54, 0.28],
      [0.42, 0.44],
      [-0.48, 0.45],
      [-0.56, 0.3],
    ],
    0.62,
    0.024,
    0.026
  ),
  g15TrackLoop: makeHeavyTrackGeo(1.08, 0.34, 0.2),
  g15SideSkirt: makeSideExtrude(
    [
      [-0.42, 0.14],
      [0.3, 0.14],
      [0.38, 0.33],
      [0.14, 0.37],
      [-0.22, 0.37],
      [-0.46, 0.27],
    ],
    0.06,
    0.014,
    0.014
  ),
  g15TurretBody: makePlanExtrude(
    [
      [0.28, -0.16],
      [0.28, 0.16],
      [0.06, 0.28],
      [-0.26, 0.26],
      [-0.36, 0.14],
      [-0.36, -0.14],
      [-0.26, -0.26],
      [0.06, -0.28],
    ],
    0.25,
    0.026,
    0.028
  ),
  g15MissilePod: makeSideExtrude(
    [
      [-0.26, -0.09],
      [0.22, -0.09],
      [0.26, 0.0],
      [0.22, 0.09],
      [-0.26, 0.09],
      [-0.3, 0.0],
    ],
    0.16,
    0.016,
    0.016
  ),
  hexCyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),

  // N54 Crimson / Charcoal reference tank geometries
  n54HullCenter: makeSideExtrude(
    [
      [-0.54, 0.14],
      [0.44, 0.14],
      [0.52, 0.31],
      [0.26, 0.44],
      [-0.5, 0.46],
      [-0.58, 0.3],
    ],
    0.58,
    0.022,
    0.024
  ),
  n54Sponson: makeSideExtrude(
    [
      [-0.56, 0.22],
      [0.54, 0.16],
      [0.6, 0.28],
      [0.48, 0.42],
      [-0.48, 0.46],
      [-0.58, 0.36],
    ],
    0.25,
    0.022,
    0.022
  ),
  n54SideArmorFront: makeSideExtrude(
    [
      [-0.08, 0.14],
      [0.34, 0.14],
      [0.36, 0.34],
      [-0.02, 0.36],
    ],
    0.06,
    0.012,
    0.012
  ),
  n54SideArmorMid: makeSideExtrude(
    [
      [-0.34, 0.15],
      [0.02, 0.15],
      [0.04, 0.37],
      [-0.36, 0.38],
    ],
    0.06,
    0.012,
    0.012
  ),
  n54TurretCheek: makeSideExtrude(
    [
      [-0.34, -0.02],
      [0.18, -0.02],
      [0.3, 0.18],
      [0.12, 0.34],
      [-0.24, 0.34],
      [-0.4, 0.18],
    ],
    0.24,
    0.022,
    0.022
  ),
  n54RocketPod: makeSideExtrude(
    [
      [-0.24, -0.11],
      [0.2, -0.11],
      [0.24, -0.05],
      [0.24, 0.05],
      [0.2, 0.11],
      [-0.24, 0.11],
      [-0.28, 0.05],
      [-0.28, -0.05],
    ],
    0.34,
    0.018,
    0.018
  ),
  n54HydroTube: new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.24, 0.0),
      new THREE.Vector3(-0.14, 0.38, 0.06),
      new THREE.Vector3(-0.18, 0.44, 0.14),
    ]),
    10,
    0.018,
    6,
    false
  ),

  // Beveled Convoy 6x6 armored cab
  convoyHull: makeSideExtrude(
    [
      [-0.86, 0.2],
      [0.86, 0.2],
      [0.92, 0.44],
      [0.7, 0.58],
      [0.44, 0.84],
      [-0.78, 0.86],
      [-0.9, 0.64],
    ],
    0.8,
    0.03,
    0.035
  ),

  // Swept delta strike fighter jet fuselage & wings
  jetBody: makeSideExtrude(
    [
      [-1.08, -0.08],
      [0.4, -0.11],
      [1.12, -0.01],
      [0.54, 0.16],
      [0.2, 0.19],
      [-0.1, 0.1],
      [-0.96, 0.14],
    ],
    0.34,
    0.035,
    0.04
  ),
  jetWings: makePlanExtrude(
    [
      [0.46, -0.1],
      [0.46, 0.1],
      [-0.42, 1.24],
      [-0.7, 1.2],
      [-0.58, 0.24],
      [-0.92, 0.56],
      [-1.08, 0.52],
      [-0.96, -0.52],
      [-0.92, -0.56],
      [-0.58, -0.24],
      [-0.7, -1.2],
      [-0.42, -1.24],
    ],
    0.06,
    0.014,
    0.014
  ),
  chopperBody: makeSideExtrude(
    [
      [-0.88, -0.02],
      [-0.4, -0.18],
      [0.42, -0.18],
      [0.84, -0.02],
      [0.54, 0.18],
      [0.12, 0.24],
      [-0.44, 0.18],
    ],
    0.42,
    0.045,
    0.05
  ),
};

geoCache.ringFlat.rotateX(-Math.PI / 2);
geoCache.shadowPlane.rotateX(-Math.PI / 2);
geoCache.frontShieldArc.rotateY(Math.PI / 2);

function makeBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(geoCache.unitBox, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  return m;
}

function makeCyl(
  r: number,
  len: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rotZ = Math.PI / 2,
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(geoCache.unitCyl, mat);
  m.scale.set(r * 2, len, r * 2);
  m.position.set(x, y, z);
  m.rotation.z = rotZ;
  m.castShadow = castShadow;
  return m;
}

export function buildTankModel3D(
  spec: TankVisualSpec3D,
  sharedTex: SharedTextures3D
): TankModelParts {
  const isBoss = spec.enemyTier === 'boss';
  const isDrone = spec.enemyTier === 'repair_drone';
  const isShieldBearer = spec.enemyTier === 'shield_bearer';
  const isBunker = spec.enemyTier === 'turret_bunker';
  const isKamikaze = spec.enemyTier === 'kamikaze';
  const isSniper = spec.enemyTier === 'sniper';
  const isGatling = spec.enemyTier === 'gatling';
  const isMortar = spec.enemyTier === 'mortar';
  const isMedic = spec.enemyTier === 'medic';
  const isHeavy = spec.chassis === 'heavy' || spec.enemyTier === 'heavy' || isBoss;
  const isScout = spec.chassis === 'scout' || isKamikaze;
  const isG15 = !spec.isPlayer && !spec.isWingman && (!spec.enemyTier || spec.enemyTier === 'grunt');
  const isN54 =
    !spec.isPlayer &&
    !spec.isWingman &&
    (spec.enemyTier === 'heavy' || spec.enemyTier === 'gatling' || spec.enemyTier === 'mortar');

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const turretGroup = new THREE.Group();
  const barrelGroup = new THREE.Group();
  root.add(bodyGroup);
  bodyGroup.add(turretGroup);
  turretGroup.add(barrelGroup);

  // Materials tuned to match the weathered olive/gunmetal/copper reference tank while respecting real camo patterns & enemy faction colors
  const useCamoTex = Boolean(spec.camoPattern && spec.camoPattern !== 'solid');
  const camoMap = useCamoTex
    ? getCamoArmorTex(spec.camoPattern!, spec.primary, spec.secondary, spec.accent)
    : null;
  const primaryMat = new THREE.MeshStandardMaterial({
    color: camoMap ? new THREE.Color(0xffffff) : new THREE.Color(spec.primary),
    roughness: useCamoTex ? 0.42 : 0.38,
    metalness: useCamoTex ? 0.52 : 0.62,
    map: camoMap ?? sharedTex.steelPlate,
    normalMap: sharedTex.steelNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    bumpMap: sharedTex.steelNormal ? undefined : sharedTex.steelBump,
    bumpScale: 0.032,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: camoMap ? new THREE.Color(0xdbe2ea) : new THREE.Color(spec.secondary),
    roughness: 0.46,
    metalness: 0.56,
    map: camoMap ?? sharedTex.sideArmor ?? sharedTex.steelPlate,
    normalMap: sharedTex.steelNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    bumpMap: sharedTex.steelNormal ? undefined : sharedTex.steelBump,
    bumpScale: 0.028,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.accent),
    roughness: 0.3,
    metalness: 0.74,
    normalMap: sharedTex.steelNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    bumpMap: sharedTex.steelNormal ? undefined : sharedTex.steelBump,
    bumpScale: 0.018,
  });
  // Warm weathered copper-bronze collar & muzzle accents
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc9732a,
    roughness: 0.28,
    metalness: 0.78,
    normalMap: sharedTex.steelNormal,
    normalScale: new THREE.Vector2(0.4, 0.4),
    bumpMap: sharedTex.steelNormal ? undefined : sharedTex.steelBump,
    bumpScale: 0.016,
  });
  const bronzeMuzzleMat = new THREE.MeshStandardMaterial({
    color: 0x8f562e,
    roughness: 0.34,
    metalness: 0.82,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x525a62,
    roughness: 0.4,
    metalness: 0.72,
    map: sharedTex.sideArmor ?? sharedTex.steelPlate,
    normalMap: sharedTex.steelNormal,
    normalScale: new THREE.Vector2(0.6, 0.6),
    bumpMap: sharedTex.steelNormal ? undefined : sharedTex.steelBump,
    bumpScale: 0.024,
  });
  const trackMat = new THREE.MeshStandardMaterial({
    color: 0x1e242c,
    roughness: 0.88,
    metalness: 0.28,
    map: sharedTex.trackTread,
    bumpMap: sharedTex.trackTread,
    bumpScale: 0.045,
  });
  const steelDarkMat = new THREE.MeshStandardMaterial({
    color: 0x2c3440,
    roughness: 0.36,
    metalness: 0.86,
  });
  const silverRimMat = new THREE.MeshStandardMaterial({
    color: 0x9aa4ae,
    roughness: 0.32,
    metalness: 0.82,
  });
  const opticGlassMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xcbd5e1,
    emissiveIntensity: 0.55,
    roughness: 0.14,
    metalness: 0.4,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.glow),
    emissive: new THREE.Color(spec.glow),
    emissiveIntensity: 1.85,
    roughness: 0.2,
    metalness: 0.1,
  });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
  });

  // Track extra per-model materials for clean disposal
  const extraMats: THREE.Material[] = [
    copperMat,
    bronzeMuzzleMat,
    gunmetalMat,
    trackMat,
    steelDarkMat,
    silverRimMat,
    opticGlassMat,
    flameMat,
  ];
  root.userData.extraMats = extraMats;
  const extraGeos: THREE.BufferGeometry[] = [];
  root.userData.extraGeos = extraGeos;

  // Ground contact shadow decal
  const shadowMat = new THREE.MeshBasicMaterial({
    map: sharedTex.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: isDrone ? 0.48 : 0.78,
  });
  const contactShadow = new THREE.Mesh(geoCache.shadowPlane, shadowMat);
  const baseScale = isBoss
    ? 1.82
    : isHeavy
      ? 1.18
      : isBunker
        ? 1.12
        : isKamikaze
          ? 0.88
          : isScout
            ? 0.94
            : isDrone
              ? 0.88
              : 1.03;
  contactShadow.scale.set(1.66 * baseScale, 1, 1.48 * baseScale);
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  const turboFlames: THREE.Mesh[] = [];
  let rotorGroup: THREE.Group | undefined;
  let rwsGroupRef: THREE.Group | undefined;
  let rwsMuzzleGlow: THREE.Mesh | undefined;
  const enemyPods: THREE.Group[] = [];
  const enemyPodFlashes: THREE.Mesh[] = [];
  let frontShieldArc: THREE.Mesh | undefined;
  let prestigeRing: THREE.Mesh | undefined;
  let weakpointGroup: THREE.Group | undefined;
  let weakpointCore: THREE.Mesh | undefined;
  let weakpointMat: THREE.MeshStandardMaterial | undefined;
  let weakpointFlaps: THREE.Mesh[] | undefined;
  let bossWeakpoints: BossWeakpointNode3D[] | undefined;
  let bossPhaseRing: THREE.Mesh | undefined;
  let bossPhaseRingOuter: THREE.Mesh | undefined;
  let bossPhaseFlames: THREE.Mesh[] | undefined;

  if (isDrone) {
    // Sleek armored quad-rotor tactical repair drone with ducted rings & glowing underslung lens
    const core = new THREE.Mesh(geoCache.unitSphere, primaryMat);
    core.scale.set(0.84, 0.34, 0.72);
    core.position.y = 0.3;
    core.castShadow = true;
    bodyGroup.add(core);

    const shroud = new THREE.Mesh(geoCache.turretCollar, gunmetalMat);
    shroud.scale.set(1.38, 0.96, 1.38);
    shroud.position.y = 0.28;
    bodyGroup.add(shroud);

    const topCross = makeBox(0.38, 0.04, 0.11, glowMat, 0, 0.47, 0, false, false);
    const topCross2 = makeBox(0.11, 0.04, 0.38, glowMat, 0, 0.47, 0, false, false);
    bodyGroup.add(topCross, topCross2);

    const emitter = new THREE.Mesh(geoCache.unitSphere, glowMat);
    emitter.scale.set(0.28, 0.2, 0.28);
    emitter.position.set(0.34, 0.27, 0);
    bodyGroup.add(emitter);

    const tailFin = makeBox(0.28, 0.22, 0.05, accentMat, -0.44, 0.36, 0);
    tailFin.rotation.z = -0.35;
    bodyGroup.add(tailFin);

    rotorGroup = new THREE.Group();
    rotorGroup.position.y = 0.44;
    for (const [rx, rz] of [
      [0.42, 0.39],
      [0.42, -0.39],
      [-0.42, 0.39],
      [-0.42, -0.39],
    ]) {
      const arm = makeCyl(0.036, 0.5, steelDarkMat, rx * 0.5, -0.1, rz * 0.5, Math.PI / 2);
      arm.rotation.y = -Math.atan2(rz, rx);
      bodyGroup.add(arm);
      const duct = new THREE.Mesh(geoCache.ringFlat, copperMat);
      duct.scale.set(0.3, 1, 0.3);
      duct.position.set(rx, -0.02, rz);
      bodyGroup.add(duct);
      rotorGroup.add(makeBox(0.4, 0.022, 0.062, accentMat, rx, 0.01, rz, false, false));
      rotorGroup.add(makeBox(0.062, 0.022, 0.4, accentMat, rx, 0.01, rz, false, false));
    }
    bodyGroup.add(rotorGroup);
  } else if (isBunker) {
    // Fortified stationary octagonal armored defense pillbox (unmistakable non-mobile silhouette!)
    const base = new THREE.Mesh(geoCache.bunkerOctBase, gunmetalMat);
    base.position.y = 0.21;
    base.castShadow = true;
    base.receiveShadow = true;
    bodyGroup.add(base);

    const baseRim = new THREE.Mesh(geoCache.turretCollar, steelDarkMat);
    baseRim.scale.set(2.35, 0.85, 2.35);
    baseRim.position.y = 0.4;
    bodyGroup.add(baseRim);

    // 4 heavy concrete/steel sloped corner buttresses anchoring the bunker
    for (const ang of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
      const butt = makeBox(0.26, 0.36, 0.2, primaryMat, Math.cos(ang) * 0.54, 0.16, Math.sin(ang) * 0.54);
      butt.rotation.y = -ang;
      butt.rotation.z = -0.3;
      bodyGroup.add(butt);
    }

    // Armored rotating cupola turret
    turretGroup.position.set(0, 0.43, 0);
    const dome = new THREE.Mesh(geoCache.mainTurretOct, primaryMat);
    dome.scale.set(1.22, 1.38, 1.28);
    dome.castShadow = true;
    dome.receiveShadow = true;
    turretGroup.add(dome);

    // Slit armor visor + glowing danger beacon
    turretGroup.add(makeBox(0.06, 0.08, 0.42, glowMat, 0.3, 0.17, 0, false, false));
    turretGroup.add(makeCyl(0.08, 0.12, copperMat, -0.1, 0.36, 0, 0));
    turretGroup.add(makeCyl(0.055, 0.09, glowMat, -0.1, 0.44, 0, 0, false));

    barrelGroup.position.set(0.3, 0.16, 0);
    for (const bz of [-0.11, 0.11]) {
      barrelGroup.add(makeCyl(0.05, 0.62, steelDarkMat, 0.3, 0, bz));
      barrelGroup.add(makeCyl(0.068, 0.12, bronzeMuzzleMat, 0.56, 0, bz));
    }
  } else if (isG15) {
    // ===== G15: Burnt Orange & Matte Charcoal Assault Tank with Twin Flanking Red-Tipped Missile Pods & Hex Slotted Cannon =====
    const charcoalMat = new THREE.MeshStandardMaterial({
      color: 0x22262b,
      roughness: 0.68,
      metalness: 0.34,
      map: sharedTex.sideArmor ?? sharedTex.steelPlate,
      bumpMap: sharedTex.steelBump,
      bumpScale: 0.025,
    });
    const redWarheadMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.45,
      roughness: 0.24,
      metalness: 0.4,
    });
    const grilleMat = new THREE.MeshStandardMaterial({
      map: getMeshGrilleTex(),
      roughness: 0.72,
      metalness: 0.42,
    });
    const g15DecalMat = new THREE.MeshBasicMaterial({
      map: getStencilDecalTex('G15'),
      transparent: true,
      depthWrite: false,
    });
    const podChevronMat = new THREE.MeshBasicMaterial({
      map: getPodChevronTex(),
      transparent: true,
      depthWrite: false,
    });
    extraMats.push(charcoalMat, redWarheadMat, grilleMat, g15DecalMat, podChevronMat);

    // 1. Wide ribbed black tracks + orange road wheels + bolted matte charcoal side skirts
    for (const side of [-1, 1]) {
      const tz = side * 0.43;
      const track = new THREE.Mesh(geoCache.g15TrackLoop, trackMat);
      track.position.set(0, 0, tz);
      track.castShadow = true;
      track.receiveShadow = true;
      bodyGroup.add(track);

      // Front drive sprocket & rear idler in burnt orange
      for (const [wx, rScale] of [
        [0.37, 1.38],
        [-0.37, 1.24],
      ]) {
        const drum = new THREE.Mesh(geoCache.sprocketDrum, charcoalMat);
        drum.scale.set(rScale * 0.76, rScale * 0.76, 1.05);
        drum.position.set(wx, 0.175, tz);
        bodyGroup.add(drum);
        const hub = new THREE.Mesh(geoCache.roadWheelRim, primaryMat);
        hub.scale.set(rScale * 1.15, rScale * 1.15, 1.14);
        hub.position.set(wx, 0.175, tz);
        bodyGroup.add(hub);
      }

      // 3 intermediate orange road wheels with recessed hubs
      for (const wx of [-0.18, 0.0, 0.18]) {
        const rim = new THREE.Mesh(geoCache.roadWheelOuter, charcoalMat);
        rim.position.set(wx, 0.105, tz);
        bodyGroup.add(rim);
        const orangeFace = new THREE.Mesh(geoCache.roadWheelRim, primaryMat);
        orangeFace.scale.set(1.22, 1.22, 1.08);
        orangeFace.position.set(wx, 0.105, tz);
        bodyGroup.add(orangeFace);
      }

      // Slanted bolt-on matte charcoal side skirt armor plate
      const skirt = new THREE.Mesh(geoCache.g15SideSkirt, charcoalMat);
      skirt.position.set(0, 0.02, side * 0.555);
      skirt.castShadow = true;
      skirt.receiveShadow = true;
      bodyGroup.add(skirt);

      // Corner rivets on side skirt
      for (const [rx, ry] of [
        [-0.34, 0.2],
        [-0.18, 0.34],
        [0.14, 0.34],
        [0.27, 0.19],
      ]) {
        bodyGroup.add(makeBox(0.028, 0.028, 0.025, silverRimMat, rx, ry, side * 0.59, false, false));
      }

      // White G15 stencil decal on side skirt
      const skirtDecal = new THREE.Mesh(geoCache.shadowPlane, g15DecalMat);
      skirtDecal.scale.set(0.26, 1, 0.12);
      skirtDecal.rotation.x = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      skirtDecal.rotation.z = side > 0 ? 0 : Math.PI;
      skirtDecal.position.set(0.18, 0.25, side * 0.602);
      bodyGroup.add(skirtDecal);

      // Side steel grab rail
      bodyGroup.add(makeCyl(0.011, 0.24, charcoalMat, -0.22, 0.44, side * 0.48));
    }

    // 2. Low-slung beveled burnt orange hull + front charcoal radiator mesh + deck armor tiles
    const hull = new THREE.Mesh(geoCache.g15HullCore, primaryMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    bodyGroup.add(hull);

    // Front recessed radiator grille bumper
    bodyGroup.add(makeBox(0.09, 0.16, 0.52, charcoalMat, 0.52, 0.26, 0));
    bodyGroup.add(makeBox(0.025, 0.11, 0.44, grilleMat, 0.562, 0.25, 0, false, false));
    // Front black armored lip with rivets
    bodyGroup.add(makeBox(0.07, 0.055, 0.54, charcoalMat, 0.545, 0.34, 0));
    for (const rz of [-0.21, 0, 0.21]) {
      bodyGroup.add(makeBox(0.02, 0.022, 0.022, silverRimMat, 0.585, 0.34, rz, false, false));
    }

    // Left front fender white sensor lamp
    bodyGroup.add(makeBox(0.14, 0.05, 0.14, charcoalMat, 0.32, 0.45, 0.26));
    bodyGroup.add(makeCyl(0.045, 0.028, opticGlassMat, 0.34, 0.495, 0.26, 0, false));
    // Black rear deck intake louvers
    for (const lx of [-0.14, -0.28]) {
      for (const lz of [-0.22, -0.06, 0.1]) {
        bodyGroup.add(makeBox(0.1, 0.032, 0.11, charcoalMat, lx, 0.468, lz));
      }
    }

    // Rear exhaust pipes + turbo flame cones
    for (const side of [-1, 1]) {
      bodyGroup.add(makeCyl(0.042, 0.16, charcoalMat, -0.56, 0.34, side * 0.22));
      const flame = new THREE.Mesh(geoCache.unitCone, flameMat);
      flame.scale.set(0.085, 0.34, 0.085);
      flame.rotation.z = Math.PI / 2;
      flame.position.set(-0.7, 0.34, side * 0.22);
      flame.visible = false;
      bodyGroup.add(flame);
      turboFlames.push(flame);
    }

    // 3. Angular burnt orange G15 turret + twin flanking black cheek missile pods + top hex optical scope
    turretGroup.position.set(-0.04, 0.45, 0);
    const turretCollar = new THREE.Mesh(geoCache.turretCollar, charcoalMat);
    turretCollar.scale.set(1.12, 0.72, 1.12);
    turretCollar.position.y = 0.01;
    turretGroup.add(turretCollar);

    const tBody = new THREE.Mesh(geoCache.g15TurretBody, primaryMat);
    tBody.position.y = 0.03;
    tBody.castShadow = true;
    tBody.receiveShadow = true;
    turretGroup.add(tBody);

    // Side recessed vent slits + white G15 stencil on turret cheeks
    for (const side of [-1, 1]) {
      for (const ox of [-0.14, -0.22]) {
        turretGroup.add(makeBox(0.038, 0.11, 0.04, charcoalMat, ox, 0.16, side * 0.285));
      }
      const cheekDecal = new THREE.Mesh(geoCache.shadowPlane, g15DecalMat);
      cheekDecal.scale.set(0.18, 1, 0.088);
      cheekDecal.rotation.x = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      cheekDecal.rotation.z = side > 0 ? 0 : Math.PI;
      cheekDecal.position.set(0.08, 0.17, side * 0.305);
      turretGroup.add(cheekDecal);

      // Flanking angled matte black cheek missile pod with 2 crimson spherical-tipped warheads!
      const podGroup = new THREE.Group();
      podGroup.position.set(-0.08, 0.28, side * 0.39);
      podGroup.rotation.z = 0.26;
      const podBody = new THREE.Mesh(geoCache.g15MissilePod, charcoalMat);
      podBody.castShadow = true;
      podBody.receiveShadow = true;
      podGroup.add(podBody);
      // Heavy ribbed collar band around missile pod
      podGroup.add(makeBox(0.08, 0.205, 0.195, steelDarkMat, -0.02, 0, 0));
      podGroup.add(makeBox(0.08, 0.205, 0.195, steelDarkMat, 0.14, 0, 0));
      // Twin stacked crimson spherical-tipped missile warheads peeking out front!
      for (const wy of [-0.042, 0.042]) {
        const warhead = new THREE.Mesh(geoCache.unitSphere, redWarheadMat);
        warhead.scale.set(0.105, 0.072, 0.072);
        warhead.position.set(0.245, wy, 0);
        podGroup.add(warhead);
      }
      // Subtle white chevron emblem on outer rear pod face
      const chev = new THREE.Mesh(geoCache.shadowPlane, podChevronMat);
      chev.scale.set(0.14, 1, 0.068);
      chev.rotation.x = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      chev.rotation.z = side > 0 ? 0 : Math.PI;
      chev.position.set(-0.14, 0.04, side * 0.102);
      podGroup.add(chev);
      // Mount bracket into turret cheek
      podGroup.add(makeBox(0.16, 0.1, 0.14, steelDarkMat, -0.04, -0.07, -side * 0.1));
      // Additive missile launch flash orb at front of G15 cheek pod
      const podFlashMat = new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      extraMats.push(podFlashMat);
      const podFlash = new THREE.Mesh(geoCache.unitSphere, podFlashMat);
      podFlash.scale.setScalar(0.24);
      podFlash.position.set(0.32, 0, 0);
      podFlash.visible = false;
      podGroup.add(podFlash);
      enemyPods.push(podGroup);
      enemyPodFlashes.push(podFlash);
      turretGroup.add(podGroup);

      // Rear steel grab handle along turret flank
      turretGroup.add(makeCyl(0.011, 0.2, charcoalMat, -0.22, 0.14, side * 0.315));
    }

    // Rear cylindrical red-tipped drum pack
    turretGroup.add(makeCyl(0.075, 0.22, charcoalMat, -0.39, 0.14, 0, Math.PI / 2));
    turretGroup.add(makeCyl(0.056, 0.25, redWarheadMat, -0.39, 0.14, 0, Math.PI / 2));

    // Compact top-mounted hexagonal orange-and-charcoal optical scope / laser rangefinder
    const scopeGroup = new THREE.Group();
    scopeGroup.position.set(-0.04, 0.32, 0);
    scopeGroup.add(makeCyl(0.125, 0.09, charcoalMat, 0, 0.025, 0, 0));
    scopeGroup.add(makeCyl(0.024, 0.11, charcoalMat, 0, 0.11, 0, 0));
    const scopeTube = new THREE.Mesh(geoCache.hexCyl, primaryMat);
    scopeTube.scale.set(0.13, 0.34, 0.13);
    scopeTube.rotation.z = Math.PI / 2;
    scopeTube.position.set(0.02, 0.175, 0);
    scopeTube.castShadow = true;
    scopeGroup.add(scopeTube);
    const scopeBand = new THREE.Mesh(geoCache.hexCyl, charcoalMat);
    scopeBand.scale.set(0.145, 0.09, 0.145);
    scopeBand.rotation.z = Math.PI / 2;
    scopeBand.position.set(0.04, 0.175, 0);
    scopeGroup.add(scopeBand);
    scopeGroup.add(makeBox(0.02, 0.068, 0.068, glowMat, 0.195, 0.175, 0, false, false));
    turretGroup.add(scopeGroup);

    // 4. Chunky G15 boxy orange-and-black sleeved hexagonal cannon with perforated slotted muzzle brake!
    barrelGroup.position.set(0.24, 0.155, 0);
    // Slatted black dorsal armor ribs straddling orange mantlet base
    const mantletBase = makeBox(0.26, 0.19, 0.22, primaryMat, 0.09, 0.015, 0);
    barrelGroup.add(mantletBase);
    for (const rx of [0.02, 0.095, 0.17]) {
      barrelGroup.add(makeBox(0.048, 0.065, 0.19, charcoalMat, rx, 0.11, 0));
    }
    // Mid thick charcoal hexagonal sleeve
    const midHex = new THREE.Mesh(geoCache.hexCyl, charcoalMat);
    midHex.scale.set(0.145, 0.26, 0.145);
    midHex.rotation.z = Math.PI / 2;
    midHex.position.set(0.32, 0, 0);
    midHex.castShadow = true;
    barrelGroup.add(midHex);
    // Bright orange armored barrel collar sleeve
    const orangeSleeve = new THREE.Mesh(geoCache.hexCyl, primaryMat);
    orangeSleeve.scale.set(0.168, 0.17, 0.168);
    orangeSleeve.rotation.z = Math.PI / 2;
    orangeSleeve.position.set(0.49, 0, 0);
    orangeSleeve.castShadow = true;
    barrelGroup.add(orangeSleeve);
    barrelGroup.add(makeBox(0.08, 0.175, 0.032, charcoalMat, 0.49, 0, 0.072));
    barrelGroup.add(makeBox(0.08, 0.175, 0.032, charcoalMat, 0.49, 0, -0.072));
    // Heavy perforated slotted muzzle brake
    const brakeBase = new THREE.Mesh(geoCache.hexCyl, charcoalMat);
    brakeBase.scale.set(0.13, 0.1, 0.13);
    brakeBase.rotation.z = Math.PI / 2;
    brakeBase.position.set(0.62, 0, 0);
    barrelGroup.add(brakeBase);
    const brakeFront = new THREE.Mesh(geoCache.hexCyl, steelDarkMat);
    brakeFront.scale.set(0.155, 0.14, 0.155);
    brakeFront.rotation.z = Math.PI / 2;
    brakeFront.position.set(0.72, 0, 0);
    brakeFront.castShadow = true;
    barrelGroup.add(brakeFront);
    // Glowing recessed bore tip
    barrelGroup.add(makeCyl(0.044, 0.03, glowMat, 0.79, 0, 0, Math.PI / 2, false));
  } else if (isN54) {
    // ===== N54: Crimson Red & Matte Charcoal Heavy Split-Cheek Siege Tank with Dual 8-Tube Brass Rocket Pods =====
    const charcoalMat = new THREE.MeshStandardMaterial({
      color: 0x22262b,
      roughness: 0.68,
      metalness: 0.34,
      map: sharedTex.sideArmor ?? sharedTex.steelPlate,
      bumpMap: sharedTex.steelBump,
      bumpScale: 0.026,
    });
    const brassWarheadMat = new THREE.MeshStandardMaterial({
      color: 0xd99b26,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.72,
    });
    const copperPipeMat = new THREE.MeshStandardMaterial({
      color: 0xc26d27,
      roughness: 0.34,
      metalness: 0.7,
    });
    const n54DecalMat = new THREE.MeshBasicMaterial({
      map: getStencilDecalTex('N54'),
      transparent: true,
      depthWrite: false,
    });
    extraMats.push(charcoalMat, brassWarheadMat, copperPipeMat, n54DecalMat);

    // 1. Wide boxy charcoal front sponsons with crimson slat vents, red road wheels, bolt-on crimson skirts & twin headlights
    const nScaleX = isHeavy ? 1.06 : isMortar ? 1.02 : 0.98;
    const nScaleZ = isHeavy ? 1.08 : isMortar ? 1.04 : 0.98;
    const tz = 0.44 * nScaleZ;

    for (const side of [-1, 1]) {
      const track = new THREE.Mesh(geoCache.g15TrackLoop, trackMat);
      track.scale.set(nScaleX, 1.02, 1.08);
      track.position.set(0, 0, side * tz);
      track.castShadow = true;
      track.receiveShadow = true;
      bodyGroup.add(track);

      // 4 crimson road wheels with dark bolted hubs
      for (const wx of [-0.29, -0.1, 0.09, 0.28]) {
        const wheel = new THREE.Mesh(geoCache.roadWheelOuter, charcoalMat);
        wheel.position.set(wx * nScaleX, 0.115, side * tz);
        bodyGroup.add(wheel);
        const redRim = new THREE.Mesh(geoCache.roadWheelRim, primaryMat);
        redRim.scale.set(1.36, 1.36, 1.1);
        redRim.position.set(wx * nScaleX, 0.115, side * tz);
        bodyGroup.add(redRim);
      }

      // Massive beveled matte charcoal armored track sponson
      const sponson = new THREE.Mesh(geoCache.n54Sponson, charcoalMat);
      sponson.scale.set(nScaleX, 1.0, 1.0);
      sponson.position.set(0, 0.04, side * tz);
      sponson.castShadow = true;
      sponson.receiveShadow = true;
      bodyGroup.add(sponson);

      // Crimson vertical-slat front air intake grille inside each charcoal sponson
      bodyGroup.add(makeBox(0.04, 0.12, 0.19, primaryMat, 0.56 * nScaleX, 0.29, side * tz));
      for (const sz of [-0.065, -0.022, 0.022, 0.065]) {
        bodyGroup.add(makeBox(0.05, 0.105, 0.015, charcoalMat, 0.568 * nScaleX, 0.29, side * tz + sz));
      }

      // Two bolt-on crimson side skirt armor panels per flank
      const fPanel = new THREE.Mesh(geoCache.n54SideArmorFront, primaryMat);
      fPanel.position.set(0.06 * nScaleX, 0.03, side * (tz + 0.145));
      fPanel.castShadow = true;
      bodyGroup.add(fPanel);
      const mPanel = new THREE.Mesh(geoCache.n54SideArmorMid, primaryMat);
      mPanel.position.set(-0.08 * nScaleX, 0.03, side * (tz + 0.145));
      mPanel.castShadow = true;
      bodyGroup.add(mPanel);

      // White N54 stencil decal on crimson side skirt
      const skirtDecal = new THREE.Mesh(geoCache.shadowPlane, n54DecalMat);
      skirtDecal.scale.set(0.24, 1, 0.11);
      skirtDecal.rotation.x = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      skirtDecal.rotation.z = side > 0 ? 0 : Math.PI;
      skirtDecal.position.set(-0.2, 0.29, side * (tz + 0.188));
      bodyGroup.add(skirtDecal);

      // Rivets along side armor corners
      for (const [rx, ry] of [
        [0.02, 0.2],
        [0.34, 0.2],
        [-0.36, 0.22],
        [-0.08, 0.36],
      ]) {
        bodyGroup.add(makeBox(0.025, 0.025, 0.025, silverRimMat, rx * nScaleX, ry, side * (tz + 0.18), false, false));
      }

      // Rear twin vertical bumper/antenna blocks
      bodyGroup.add(makeCyl(0.03, 0.12, charcoalMat, -0.53 * nScaleX, 0.5, side * 0.24 * nScaleZ, 0));
      bodyGroup.add(makeBox(0.04, 0.07, 0.07, steelDarkMat, -0.53 * nScaleX, 0.57, side * 0.24 * nScaleZ));
    }

    // Twin round white headlights perched on right front sponson
    for (const lz of [-0.07, 0.06]) {
      bodyGroup.add(makeCyl(0.042, 0.045, charcoalMat, 0.33 * nScaleX, 0.46, tz * 0.96 + lz, Math.PI / 2));
      bodyGroup.add(makeCyl(0.032, 0.02, opticGlassMat, 0.355 * nScaleX, 0.46, tz * 0.96 + lz, Math.PI / 2, false));
    }

    // Center crimson hull core + recessed front vent louver + red louvered deck radiator
    const hull = new THREE.Mesh(geoCache.n54HullCenter, primaryMat);
    hull.scale.set(nScaleX, 1.0, nScaleZ);
    hull.castShadow = true;
    hull.receiveShadow = true;
    bodyGroup.add(hull);
    bodyGroup.add(makeBox(0.14, 0.045, 0.2, charcoalMat, 0.42 * nScaleX, 0.35, 0));
    bodyGroup.add(makeBox(0.22, 0.055, 0.16, primaryMat, -0.1 * nScaleX, 0.48, tz * 0.85));

    // Rear exhaust pipes + turbo flame cones
    for (const side of [-1, 1]) {
      bodyGroup.add(makeCyl(0.046, 0.16, charcoalMat, -0.55 * nScaleX, 0.34, side * 0.22 * nScaleZ));
      const flame = new THREE.Mesh(geoCache.unitCone, flameMat);
      flame.scale.set(0.09, 0.36, 0.09);
      flame.rotation.z = Math.PI / 2;
      flame.position.set(-0.7 * nScaleX, 0.34, side * 0.22 * nScaleZ);
      flame.visible = false;
      bodyGroup.add(flame);
      turboFlames.push(flame);
    }

    // 2. Deep chamfered split-cheek crimson N54 turret + steel side grab rails + black vent slots
    turretGroup.position.set(-0.04, 0.44, 0);
    const tBase = new THREE.Mesh(geoCache.turretCollar, charcoalMat);
    tBase.scale.set(1.22, 0.85, 1.22);
    tBase.position.y = 0.02;
    turretGroup.add(tBase);

    // Central dark steel spine housing split between left and right crimson cheeks
    turretGroup.add(makeBox(0.56, 0.3, 0.28, charcoalMat, -0.06, 0.19, 0));
    turretGroup.add(makeBox(0.18, 0.38, 0.18, primaryMat, -0.1, 0.26, 0));

    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(geoCache.n54TurretCheek, primaryMat);
      cheek.position.set(0, 0.02, side * 0.23);
      cheek.castShadow = true;
      cheek.receiveShadow = true;
      turretGroup.add(cheek);

      // Black twin vertical side cooling slits on turret cheek
      for (const sx of [-0.04, 0.05]) {
        turretGroup.add(makeBox(0.04, 0.13, 0.035, charcoalMat, sx, 0.18, side * 0.362));
      }
      // Side steel grab bar
      turretGroup.add(makeCyl(0.012, 0.24, charcoalMat, -0.2, 0.18, side * 0.385));

      // White N54 stencil decal on upper angled turret cheek
      const cheekDecal = new THREE.Mesh(geoCache.shadowPlane, n54DecalMat);
      cheekDecal.scale.set(0.19, 1, 0.095);
      cheekDecal.rotation.x = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      cheekDecal.rotation.z = side > 0 ? 0 : Math.PI;
      cheekDecal.position.set(-0.08, 0.31, side * 0.355);
      turretGroup.add(cheekDecal);

      // 3. Dual overhead twin-bay crimson rocket launcher pods with 4x2 brass warheads + copper hydraulic tubes!
      const podGroup = new THREE.Group();
      podGroup.position.set(-0.08, 0.56, side * 0.3);
      podGroup.rotation.z = isMortar ? 0.38 : 0.14;
      const pod = new THREE.Mesh(geoCache.n54RocketPod, primaryMat);
      pod.castShadow = true;
      pod.receiveShadow = true;
      podGroup.add(pod);
      // Dark recessed front warhead bay face
      podGroup.add(makeBox(0.03, 0.175, 0.295, charcoalMat, 0.228, 0, 0));
      // 4x2 array of gleaming brass/amber-tipped rocket warheads peeking out!
      for (const rowY of [-0.038, 0.038]) {
        for (const colZ of [-0.112, -0.044, 0.044, 0.112]) {
          const tip = new THREE.Mesh(geoCache.unitSphere, brassWarheadMat);
          tip.scale.set(0.068, 0.046, 0.046);
          tip.position.set(0.242, rowY, colZ);
          podGroup.add(tip);
        }
      }
      // Vertical divider between twin rocket bays
      podGroup.add(makeBox(0.05, 0.2, 0.024, primaryMat, 0.226, 0, 0));
      // Mounting pylon strut to turret roof
      podGroup.add(makeBox(0.22, 0.14, 0.16, charcoalMat, -0.04, -0.14, 0));
      // Additive launch flash orb at front of N54 overhead 8-tube rocket bay
      const n54FlashMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      extraMats.push(n54FlashMat);
      const n54Flash = new THREE.Mesh(geoCache.unitSphere, n54FlashMat);
      n54Flash.scale.setScalar(0.32);
      n54Flash.position.set(0.32, 0, 0);
      n54Flash.visible = false;
      podGroup.add(n54Flash);
      enemyPods.push(podGroup);
      enemyPodFlashes.push(n54Flash);
      turretGroup.add(podGroup);

      // Twin curved copper hydraulic feed hoses
      const hydro = new THREE.Mesh(geoCache.n54HydroTube, copperPipeMat);
      hydro.scale.set(1, 1, side);
      hydro.position.set(-0.02, 0.14, side * 0.08);
      turretGroup.add(hydro);
    }

    // 4. Massive stubby hexagonal gatling / siege cannon barrel framed in heavy charcoal collars
    barrelGroup.position.set(0.22, 0.19, 0);
    const barrelVisual = new THREE.Group();
    if (isMortar) barrelVisual.rotation.z = 0.22;
    barrelGroup.add(barrelVisual);
    const gunHousing = makeBox(0.22, 0.24, 0.26, charcoalMat, 0.06, 0, 0);
    barrelVisual.add(gunHousing);
    const hexMain = new THREE.Mesh(geoCache.hexCyl, charcoalMat);
    hexMain.scale.set(0.22, 0.44, 0.22);
    hexMain.rotation.z = Math.PI / 2;
    hexMain.position.set(0.28, 0, 0);
    hexMain.castShadow = true;
    barrelVisual.add(hexMain);
    const hexCollar = new THREE.Mesh(geoCache.hexCyl, steelDarkMat);
    hexCollar.scale.set(0.26, 0.1, 0.26);
    hexCollar.rotation.z = Math.PI / 2;
    hexCollar.position.set(0.45, 0, 0);
    hexCollar.castShadow = true;
    barrelVisual.add(hexCollar);
    // Glowing recessed inner barrel bore
    const bore = new THREE.Mesh(geoCache.hexCyl, glowMat);
    bore.scale.set(0.11, 0.04, 0.11);
    bore.rotation.z = Math.PI / 2;
    bore.position.set(0.505, 0, 0);
    barrelVisual.add(bore);
  } else {
    const hullScaleX = isBoss ? 1.24 : isHeavy ? 1.14 : isScout ? 0.9 : isMortar ? 1.06 : 1.0;
    const hullScaleZ = isBoss ? 1.28 : isHeavy ? 1.18 : isScout ? 0.88 : isShieldBearer ? 1.16 : 1.0;
    const trackZ = 0.4 * hullScaleZ;

    const trackGeo = isHeavy
      ? geoCache.trackHeavy
      : isScout
        ? geoCache.trackScout
        : geoCache.trackStd;

    // 1. Tall exposed caterpillar tracks + large front drive sprocket + 4 silver-rimmed road wheels + curved arched fenders
    for (const side of [-1, 1]) {
      const tz = side * trackZ;
      const trackMesh = new THREE.Mesh(trackGeo, trackMat);
      trackMesh.position.set(0, 0, tz);
      trackMesh.castShadow = true;
      trackMesh.receiveShadow = true;
      bodyGroup.add(trackMesh);

      // Prominent front drive sprocket drum
      const sprocket = new THREE.Mesh(geoCache.sprocketDrum, steelDarkMat);
      sprocket.position.set(0.37 * hullScaleX, 0.19, tz);
      bodyGroup.add(sprocket);
      const sprocketRim = new THREE.Mesh(geoCache.roadWheelRim, silverRimMat);
      sprocketRim.scale.set(1.45, 1.45, 1.08);
      sprocketRim.position.set(0.37 * hullScaleX, 0.19, tz);
      bodyGroup.add(sprocketRim);

      // Rear idler drum
      const idler = new THREE.Mesh(geoCache.sprocketDrum, steelDarkMat);
      idler.scale.set(0.86, 0.86, 0.98);
      idler.position.set(-0.38 * hullScaleX, 0.18, tz);
      bodyGroup.add(idler);

      // 4 distinct road wheels with bright steel/silver rims
      for (const wx of [-0.26, -0.09, 0.08, 0.25]) {
        const w = new THREE.Mesh(geoCache.roadWheelOuter, trackMat);
        w.position.set(wx * hullScaleX, 0.105, tz);
        bodyGroup.add(w);
        const rim = new THREE.Mesh(geoCache.roadWheelRim, silverRimMat);
        rim.position.set(wx * hullScaleX, 0.105, tz);
        bodyGroup.add(rim);
      }

      // Thick pocketed weathered gunmetal side armor skirt panel (matches the reference photo!)
      const sideSkirt = makeBox(0.76 * hullScaleX, 0.22, 0.09, gunmetalMat, -0.02, 0.26, side * (trackZ + 0.07));
      bodyGroup.add(sideSkirt);

      // Arched curved primary-color front mudguard fender
      const fender = new THREE.Mesh(geoCache.archedFender, primaryMat);
      fender.scale.set(hullScaleX, 1.02, isHeavy ? 1.15 : 1.0);
      fender.position.set(0, 0.04, tz);
      fender.castShadow = true;
      fender.receiveShadow = true;
      bodyGroup.add(fender);

      // Corner armored headlight pod perched atop front fender
      const pod = makeBox(0.11, 0.075, 0.1, gunmetalMat, 0.28 * hullScaleX, 0.415, tz);
      bodyGroup.add(pod);
      const lens = makeBox(0.03, 0.045, 0.068, glowMat, 0.34 * hullScaleX, 0.415, tz, false, false);
      bodyGroup.add(lens);

      // Strapped cylindrical tow/tool canister on rear sloped flank
      const canister = new THREE.Mesh(geoCache.sideCanister, steelDarkMat);
      canister.position.set(-0.22 * hullScaleX, 0.44, side * (0.43 * hullScaleZ));
      canister.rotation.x = side * 0.2;
      bodyGroup.add(canister);

      // Extra ERA reactive armor strips for heavy / boss tanks
      if (isHeavy) {
        bodyGroup.add(
          makeBox(0.58 * hullScaleX, 0.09, 0.05, copperMat, 0, 0.29, side * (trackZ + 0.13))
        );
      }
    }

    // 2. Chunky lower chassis core + steeply sloped primary glacis + rear shelf + rear ammo bustle
    const hull = new THREE.Mesh(geoCache.hullCore, gunmetalMat);
    hull.scale.set(hullScaleX, 1.0, hullScaleZ);
    hull.castShadow = true;
    hull.receiveShadow = true;
    bodyGroup.add(hull);

    // Steeply sloped front glacis deck in primary camo color
    const glacis = new THREE.Mesh(geoCache.glacisDeck, primaryMat);
    glacis.scale.set(hullScaleX, 1.0, hullScaleZ);
    glacis.castShadow = true;
    glacis.receiveShadow = true;
    bodyGroup.add(glacis);

    // Copper-trimmed raised hatch / intake louver centered on the sloped front glacis
    const hatchBase = makeBox(0.18, 0.05, 0.24, steelDarkMat, 0.28 * hullScaleX, 0.37, 0);
    hatchBase.rotation.z = -0.68;
    bodyGroup.add(hatchBase);
    const hatchTrim = makeBox(0.11, 0.025, 0.18, copperMat, 0.22 * hullScaleX, 0.425, 0);
    hatchTrim.rotation.z = -0.68;
    bodyGroup.add(hatchTrim);

    // Rear angled primary-color sponson shelf & dark-grey bustle box
    const rearShelf = new THREE.Mesh(geoCache.rearShelf, primaryMat);
    rearShelf.scale.set(hullScaleX, 1.0, hullScaleZ);
    rearShelf.castShadow = true;
    rearShelf.receiveShadow = true;
    bodyGroup.add(rearShelf);

    const bustleBox = makeBox(0.24 * hullScaleX, 0.22, 0.56 * hullScaleZ, gunmetalMat, -0.4 * hullScaleX, 0.55, 0);
    bodyGroup.add(bustleBox);

    // Exhaust pipes + turbo flame cones at rear
    const exX = -0.53 * hullScaleX;
    for (const side of [-1, 1]) {
      bodyGroup.add(makeCyl(0.044, 0.18, steelDarkMat, exX, 0.36, side * 0.22 * hullScaleZ, Math.PI / 2));
      const flame = new THREE.Mesh(geoCache.unitCone, flameMat);
      flame.scale.set(0.09, 0.36, 0.09);
      flame.rotation.z = Math.PI / 2;
      flame.position.set(exX - 0.15, 0.36, side * 0.22 * hullScaleZ);
      flame.visible = false;
      bodyGroup.add(flame);
      turboFlames.push(flame);
    }

    // Boss dreadnought extra heavy ramming plow, shoulder missile pods, reactor vents, and 3 weakpoint nodes
    if (isBoss) {
      bossWeakpoints = [];
      bossPhaseFlames = [];

      // Massive angled armored ramming dozer plow across front hull
      const plow = new THREE.Mesh(geoCache.ramPlow, steelDarkMat);
      plow.scale.set(0.95, 1.05, 1.24 * hullScaleZ / 1.16);
      plow.position.set(0.58 * hullScaleX, 0.02, 0);
      plow.castShadow = true;
      plow.receiveShadow = true;
      bodyGroup.add(plow);
      for (const tx of [-0.36, -0.18, 0, 0.18, 0.36]) {
        bodyGroup.add(makeBox(0.14, 0.16, 0.06, copperMat, 0.72 * hullScaleX, 0.14, tx * hullScaleZ));
      }

      for (const side of [-1, 1]) {
        const sponson = new THREE.Mesh(geoCache.bossSponson, accentMat);
        sponson.scale.set(1.22, 1.18, 1.18);
        sponson.position.set(0.08, 0.38, side * (0.5 * hullScaleZ));
        sponson.castShadow = true;
        bodyGroup.add(sponson);

        // Armored side twin missile launcher racks flanking the chassis
        const pod = makeBox(0.36, 0.24, 0.22, gunmetalMat, -0.16, 0.62, side * (0.48 * hullScaleZ));
        bodyGroup.add(pod);
        bodyGroup.add(makeBox(0.04, 0.16, 0.16, glowMat, 0.02, 0.62, side * (0.48 * hullScaleZ), false, false));

        // Twin tall heavy reactor exhaust stacks
        bodyGroup.add(makeCyl(0.072, 0.56, steelDarkMat, -0.4, 0.72, side * 0.32, 0));
        bodyGroup.add(makeCyl(0.095, 0.09, copperMat, -0.4, 0.98, side * 0.32, 0));

        const crownGlow = makeBox(0.42, 0.05, 0.08, glowMat, 0.16, 0.62, side * (0.5 * hullScaleZ), false, false);
        bodyGroup.add(crownGlow);

        const stackFlameMat = flameMat.clone();
        const stackFlame = new THREE.Mesh(geoCache.unitCone, stackFlameMat);
        stackFlame.scale.set(0.12, 0.52, 0.12);
        stackFlame.position.set(-0.4, 1.15, side * 0.32);
        stackFlame.visible = false;
        bodyGroup.add(stackFlame);
        bossPhaseFlames.push(stackFlame);

        const sideGroup = new THREE.Group();
        sideGroup.position.set(0.08, 0.52, side * (0.58 * hullScaleZ));
        const sideMat = new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xf97316,
          emissiveIntensity: 0.42,
          roughness: 0.16,
          metalness: 0.28,
        });
        const sideCore = new THREE.Mesh(geoCache.unitSphere, sideMat);
        sideCore.scale.set(0.24, 0.18, 0.18);
        sideGroup.add(sideCore);

        const sideCowl = makeBox(0.34, 0.16, 0.07, steelDarkMat, 0, 0.02, side * 0.09);
        sideGroup.add(sideCowl);

        const sideHaloMat = new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const sideHalo = new THREE.Mesh(geoCache.ringFlat, sideHaloMat);
        sideHalo.scale.set(0.34, 1, 0.34);
        sideHalo.position.set(0, 0.06, side * 0.05);
        sideHalo.visible = false;
        sideGroup.add(sideHalo);

        bodyGroup.add(sideGroup);
        bossWeakpoints.push({
          zone: side < 0 ? 'left' : 'right',
          group: sideGroup,
          core: sideCore,
          mat: sideMat,
          flaps: [sideCowl],
          halo: sideHalo,
        });
      }

      weakpointGroup = new THREE.Group();
      weakpointGroup.position.set(-0.56 * hullScaleX, 0.5, 0);
      weakpointMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xec4899,
        emissiveIntensity: 0.55,
        roughness: 0.16,
        metalness: 0.2,
      });
      weakpointCore = new THREE.Mesh(geoCache.unitSphere, weakpointMat);
      weakpointCore.scale.set(0.26, 0.24, 0.34);
      weakpointGroup.add(weakpointCore);

      weakpointFlaps = [];
      for (const side of [-1, 1]) {
        const flap = makeBox(0.14, 0.22, 0.18, steelDarkMat, -0.11, 0.02, side * 0.14);
        weakpointGroup.add(flap);
        weakpointFlaps.push(flap);
      }
      const rearHaloMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const rearHalo = new THREE.Mesh(geoCache.ringFlat, rearHaloMat);
      rearHalo.scale.set(0.46, 1, 0.46);
      rearHalo.position.set(-0.08, 0.06, 0);
      rearHalo.visible = false;
      weakpointGroup.add(rearHalo);

      bodyGroup.add(weakpointGroup);
      bossWeakpoints.push({
        zone: 'rear',
        group: weakpointGroup,
        core: weakpointCore,
        mat: weakpointMat,
        flaps: weakpointFlaps,
        halo: rearHalo,
      });

      const bossRingMat = new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      bossPhaseRing = new THREE.Mesh(geoCache.ringFlat, bossRingMat);
      bossPhaseRing.scale.set(1.36, 1, 1.36);
      bossPhaseRing.position.y = 0.05;
      bossPhaseRing.visible = false;
      bodyGroup.add(bossPhaseRing);

      const bossOuterMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      bossPhaseRingOuter = new THREE.Mesh(geoCache.ringFlat, bossOuterMat);
      bossPhaseRingOuter.scale.set(1.62, 1, 1.62);
      bossPhaseRingOuter.position.y = 0.07;
      bossPhaseRingOuter.visible = false;
      bodyGroup.add(bossPhaseRingOuter);
    }

    // 3. Distinct Turret & Role Silhouettes per Enemy Tier (Players keep the iconic compact octagonal turret!)
    turretGroup.position.set(-0.02, 0.48, 0);

    if (isKamikaze) {
      // Unmistakable high-speed mine-runner / kamikaze rammer with pulsing unstable plasma core & spiky front wedge!
      const wedge = new THREE.Mesh(geoCache.ramPlow, accentMat);
      wedge.scale.set(0.75, 0.88, 0.82);
      wedge.position.set(0.46, -0.44, 0);
      turretGroup.add(wedge);

      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf97316,
        emissiveIntensity: 2.4,
        roughness: 0.15,
        metalness: 0.1,
      });
      extraMats.push(coreMat);
      const bombCore = new THREE.Mesh(geoCache.unitSphere, coreMat);
      bombCore.scale.set(0.56, 0.42, 0.52);
      bombCore.position.set(-0.02, 0.18, 0);
      turretGroup.add(bombCore);
      for (const ang of [0, Math.PI / 2]) {
        const strap = makeBox(0.6, 0.08, 0.1, steelDarkMat, -0.02, 0.18, 0);
        strap.rotation.y = ang;
        turretGroup.add(strap);
      }
      // Twin exposed rear sprint thrusters
      for (const side of [-1, 1]) {
        turretGroup.add(makeCyl(0.08, 0.36, steelDarkMat, -0.44, 0.06, side * 0.24, Math.PI / 2));
        turretGroup.add(makeCyl(0.055, 0.06, glowMat, -0.62, 0.06, side * 0.24, Math.PI / 2, false));
      }
    } else if (isSniper) {
      // Sleek low-slung armored casemate tank destroyer with glowing thermal optics & rotating rangefinder radar mast
      const casemate = new THREE.Mesh(geoCache.sniperCasemate, primaryMat);
      casemate.position.set(-0.04, -0.34, 0);
      casemate.castShadow = true;
      casemate.receiveShadow = true;
      turretGroup.add(casemate);
      turretGroup.add(makeBox(0.28, 0.09, 0.12, gunmetalMat, 0.18, 0.26, 0.22));
      turretGroup.add(makeBox(0.04, 0.06, 0.09, glowMat, 0.33, 0.26, 0.22, false, false));
      turretGroup.add(makeBox(0.18, 0.06, 0.44, copperMat, -0.24, 0.28, 0));
      // Rotating radar mast on rear casemate roof
      const mast = makeCyl(0.02, 0.42, steelDarkMat, -0.16, 0.48, -0.22);
      turretGroup.add(mast);
      const dish = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.1, 8, 1, true), copperMat);
      dish.position.set(-0.16, 0.72, -0.22);
      dish.rotation.x = Math.PI * 0.4;
      turretGroup.add(dish);
    } else if (isMedic) {
      // Armored field support / repair APC with tall med-bay roof & glowing emerald cross beacon
      const medBay = makeBox(0.76, 0.38, 0.68, primaryMat, -0.06, 0.16, 0);
      turretGroup.add(medBay);
      turretGroup.add(makeBox(0.32, 0.04, 0.11, glowMat, -0.06, 0.365, 0, false, false));
      turretGroup.add(makeBox(0.11, 0.04, 0.32, glowMat, -0.06, 0.365, 0, false, false));
      for (const side of [-1, 1]) {
        turretGroup.add(makeBox(0.22, 0.07, 0.03, glowMat, -0.06, 0.2, side * 0.355, false, false));
        turretGroup.add(makeBox(0.07, 0.22, 0.03, glowMat, -0.06, 0.2, side * 0.355, false, false));
      }
      turretGroup.add(makeCyl(0.012, 0.56, silverRimMat, -0.34, 0.5, -0.24, 0, false));
    } else {
      const collar = new THREE.Mesh(geoCache.turretCollar, steelDarkMat);
      collar.scale.setScalar(isBoss ? 1.32 : isHeavy ? 1.16 : isScout ? 0.9 : 1.0);
      collar.position.y = 0.0;
      turretGroup.add(collar);

      const turretMesh = new THREE.Mesh(geoCache.mainTurretOct, primaryMat);
      turretMesh.scale.set(
        isBoss ? 1.32 : isHeavy ? 1.14 : isScout ? 0.9 : 1.0,
        isBoss ? 1.28 : isHeavy ? 1.12 : isMortar ? 1.2 : 1.0,
        isBoss ? 1.3 : isHeavy ? 1.14 : isGatling ? 1.24 : isScout ? 0.9 : 1.0
      );
      turretMesh.position.y = 0.02;
      turretMesh.castShadow = true;
      turretMesh.receiveShadow = true;
      turretGroup.add(turretMesh);

      // Distinct cheek armor / ammo drums / sensor pods / energy shields
      for (const side of [-1, 1]) {
        const zOff = side * (isBoss ? 0.365 : isHeavy ? 0.31 : isGatling ? 0.34 : isScout ? 0.24 : 0.27);
        if (isGatling) {
          // Oversized external rotary ammo drums + multi-barrel cluster housing
          turretGroup.add(makeCyl(0.115, 0.22, copperMat, -0.04, 0.12, zOff, Math.PI / 2));
          turretGroup.add(makeBox(0.22, 0.16, 0.08, gunmetalMat, 0.12, 0.14, zOff));
        } else if (isShieldBearer) {
          // Heavy front energy projector pylons + glowing deflector fins
          turretGroup.add(makeBox(0.28, 0.22, 0.12, steelDarkMat, 0.18, 0.14, zOff));
          turretGroup.add(makeBox(0.07, 0.16, 0.08, glowMat, 0.34, 0.14, zOff, false, false));
          const wing = makeBox(0.04, 0.28, 0.36, glowMat, 0.38, 0.14, zOff + side * 0.18, false, false);
          wing.rotation.y = side * 0.35;
          turretGroup.add(wing);
        } else if (isMortar) {
          // Open armored side blast shields + angled secondary mortar tubes
          turretGroup.add(makeBox(0.42, 0.22, 0.06, gunmetalMat, -0.04, 0.2, zOff));
          const mortarTube = makeCyl(0.08, 0.38, copperMat, -0.12, 0.32, zOff * 0.7);
          mortarTube.rotation.z = 0.55;
          turretGroup.add(mortarTube);
        } else {
          // Copper-framed rectangular armored spotlight / optical viewer boxes on BOTH cheeks
          const frame = makeBox(0.145, 0.125, 0.05, copperMat, -0.02, 0.125, zOff);
          frame.rotation.x = side * 0.22;
          turretGroup.add(frame);
          const lens = makeBox(0.1, 0.085, 0.024, opticGlassMat, -0.02, 0.125, zOff + side * 0.022, false, false);
          lens.rotation.x = side * 0.22;
          turretGroup.add(lens);
        }
      }

      // Enemy grunt/heavy distinct rear armored visor stripe
      if (!spec.isPlayer && !spec.isWingman && spec.enemyTier) {
        turretGroup.add(makeBox(0.04, 0.055, 0.34, glowMat, isBoss ? 0.31 : 0.24, 0.18, 0, false, false));
      }

      // Turret roof stepped hatch ring
      const hatchRing = new THREE.Mesh(geoCache.cupolaRing, gunmetalMat);
      hatchRing.position.set(0, isBoss ? 0.31 : 0.26, 0);
      turretGroup.add(hatchRing);

      // Player/wingman tactical ID beacon stripe subtly integrated on rear roof
      if (spec.badgeColor) {
        const badgeMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(spec.badgeColor),
          emissive: new THREE.Color(spec.badgeColor),
          emissiveIntensity: 0.95,
          roughness: 0.25,
          metalness: 0.2,
        });
        extraMats.push(badgeMat);
        turretGroup.add(makeBox(0.08, 0.032, 0.26, badgeMat, -0.22, 0.255, 0, false, false));
      }

      // Large shiny metallic victory decal emblem mounted exclusively on the turret
      if (spec.isPlayer && spec.decal && spec.decal !== 'none') {
        const decalTex = getVictoryDecalTex(spec.decal);
        const decalDef = VICTORY_DECALS.find((d) => d.id === spec.decal);
        if (decalTex && decalDef) {
          const emblemRimMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(decalDef.metalPrimary),
            metalness: 0.92,
            roughness: 0.16,
            emissive: new THREE.Color(decalDef.glowColor),
            emissiveIntensity: 0.24,
          });
          const emblemFaceMat = new THREE.MeshStandardMaterial({
            map: decalTex,
            transparent: true,
            metalness: 0.88,
            roughness: 0.15,
            emissive: new THREE.Color(decalDef.glowColor),
            emissiveIntensity: 0.18,
          });
          extraMats.push(emblemRimMat, emblemFaceMat);

          const hasRws = (spec.topTurret ?? 'none') !== 'none';
          const roofScale = isHeavy ? 1.12 : isScout ? 0.92 : 1.0;

          // 1. Large metallic medallion prominently on the turret roof (shifted onto rear bustle if RWS equipped)
          const roofMedallion = new THREE.Group();
          const discGeo = new THREE.CylinderGeometry(hasRws ? 0.16 : 0.23, hasRws ? 0.175 : 0.245, 0.032, 24);
          extraGeos.push(discGeo);
          const rimDisc = new THREE.Mesh(discGeo, emblemRimMat);
          roofMedallion.add(rimDisc);

          const faceGeo = new THREE.CircleGeometry(hasRws ? 0.155 : 0.22, 24);
          extraGeos.push(faceGeo);
          const faceMesh = new THREE.Mesh(faceGeo, emblemFaceMat);
          faceMesh.rotation.x = -Math.PI / 2;
          faceMesh.rotation.z = -Math.PI / 2;
          faceMesh.position.y = 0.0175;
          roofMedallion.add(faceMesh);

          roofMedallion.scale.setScalar(roofScale);
          if (hasRws) {
            roofMedallion.position.set(-0.28, 0.245, 0);
            roofMedallion.rotation.z = 0.28;
          } else {
            roofMedallion.position.set(-0.02, 0.288, 0);
          }
          turretGroup.add(roofMedallion);

          // 2. Matching shiny metallic badges on both upper turret side flanks
          for (const side of [-1, 1]) {
            const sideGeo = new THREE.CircleGeometry(0.145 * roofScale, 20);
            extraGeos.push(sideGeo);
            const sideBadge = new THREE.Mesh(sideGeo, emblemFaceMat);
            const zFlank = side * (isHeavy ? 0.355 : isScout ? 0.275 : 0.315);
            sideBadge.position.set(-0.14, 0.14, zFlank);
            sideBadge.rotation.y = side > 0 ? 0 : Math.PI;
            sideBadge.rotation.x = side * -0.18;
            turretGroup.add(sideBadge);
          }
        }
      }
    }

    // 4. OPTIONAL COMPACT TOP TURRET UPGRADE (not mounted by default; bosses keep a menacing twin RWS)
    const activeTopTurret: TopTurretId = isBoss
      ? spec.topTurret && spec.topTurret !== 'none'
        ? spec.topTurret
        : 'autocannon'
      : spec.topTurret ?? 'none';

    if (isKamikaze || isSniper || isMedic || isMortar) {
      // No top turret on specialized enemy chassis silhouettes
      turretGroup.add(makeCyl(0.008, 0.22, steelDarkMat, -0.2, 0.34, -0.18, 0, false));
    } else if (activeTopTurret === 'none') {
      // Clean factory roof: only a short low-profile rear whip antenna stub
      turretGroup.add(makeCyl(0.008, 0.24, steelDarkMat, -0.18, 0.36, -0.16, 0, false));
    } else {
      const rwsGroup = new THREE.Group();
      rwsGroup.position.set(-0.04, isBoss ? 0.31 : 0.26, 0);
      const rwsPodScale = isBoss ? 0.88 : isHeavy ? 0.7 : isScout ? 0.56 : 0.62;

      // Low-profile swivel pedestal mast (much tighter & sleeker than before)
      rwsGroup.add(makeCyl(0.036 * rwsPodScale / 0.62, 0.085, silverRimMat, 0, 0.042, 0));
      rwsGroup.add(makeCyl(0.068 * rwsPodScale / 0.62, 0.032, steelDarkMat, 0, 0.016, 0));

      const mountY = 0.082;

      if (activeTopTurret === 'autocannon') {
        const rwsPod = new THREE.Mesh(geoCache.rwsPod, gunmetalMat);
        rwsPod.scale.setScalar(rwsPodScale);
        rwsPod.position.set(0, mountY, 0);
        rwsPod.castShadow = true;
        rwsPod.receiveShadow = true;
        rwsGroup.add(rwsPod);

        // Compact copper side sensor pod
        rwsGroup.add(
          makeBox(0.09 * rwsPodScale, 0.08 * rwsPodScale, 0.04 * rwsPodScale, opticGlassMat, 0.06 * rwsPodScale, mountY + 0.14 * rwsPodScale, 0.125 * rwsPodScale, false, false)
        );
        // Short thin whip antenna
        rwsGroup.add(makeCyl(0.007, 0.22, steelDarkMat, -0.08 * rwsPodScale, mountY + 0.26 * rwsPodScale + 0.08, 0, 0, false));

        const rwsBarrelOffsets = isBoss ? [-0.075, 0.075] : [0];
        for (const bz of rwsBarrelOffsets) {
          const sTube = new THREE.Mesh(geoCache.rwsSteelTube, steelDarkMat);
          sTube.scale.setScalar(rwsPodScale);
          sTube.position.set(0.16 * rwsPodScale, mountY + 0.125 * rwsPodScale, bz);
          sTube.castShadow = true;
          rwsGroup.add(sTube);

          const sMuzzle = new THREE.Mesh(geoCache.rwsBronzeMuzzle, copperMat);
          sMuzzle.scale.setScalar(rwsPodScale);
          sMuzzle.position.set(0.16 * rwsPodScale, mountY + 0.125 * rwsPodScale, bz);
          sMuzzle.castShadow = true;
          rwsGroup.add(sMuzzle);
        }
      } else {
        // Single or Double Compact Armored Rocket Launcher Pod
        const warheadMat = new THREE.MeshStandardMaterial({
          color: 0xea580c,
          emissive: 0x9a3412,
          emissiveIntensity: 0.45,
          roughness: 0.34,
          metalness: 0.45,
        });
        extraMats.push(warheadMat);

        const isDouble = activeTopTurret === 'rocket_double';
        const podScale = isHeavy ? 1.12 : isScout ? 0.88 : 1.0;
        const tubeZOffsets = isDouble ? [-0.078 * podScale, 0.078 * podScale] : [0];

        // Compact swivel elevation yoke
        rwsGroup.add(makeBox(0.12 * podScale, 0.075 * podScale, (isDouble ? 0.24 : 0.11) * podScale, steelDarkMat, 0, mountY + 0.028 * podScale, 0));

        // Central optical laser designator between twin tubes (or atop single tube)
        const optY = isDouble ? mountY + 0.095 * podScale : mountY + 0.155 * podScale;
        const optZ = isDouble ? 0 : 0.068 * podScale;
        rwsGroup.add(makeBox(0.12 * podScale, 0.052 * podScale, 0.056 * podScale, gunmetalMat, 0.02 * podScale, optY, optZ));
        rwsGroup.add(makeBox(0.022 * podScale, 0.032 * podScale, 0.038 * podScale, glowMat, 0.082 * podScale, optY, optZ, false, false));

        for (const tz of tubeZOffsets) {
          const tubeCenterY = mountY + 0.095 * podScale;
          // Armored rectangular rocket casing
          const casing = makeBox(0.32 * podScale, 0.095 * podScale, 0.1 * podScale, gunmetalMat, 0.01 * podScale, tubeCenterY, tz);
          casing.rotation.z = 0.08;
          rwsGroup.add(casing);

          // Copper retaining collar near muzzle
          const collarBand = makeBox(0.05 * podScale, 0.106 * podScale, 0.112 * podScale, copperMat, 0.13 * podScale, tubeCenterY + 0.01 * podScale, tz);
          collarBand.rotation.z = 0.08;
          rwsGroup.add(collarBand);

          // Rear vent cap
          const rearCap = makeBox(0.038 * podScale, 0.082 * podScale, 0.086 * podScale, steelDarkMat, -0.155 * podScale, tubeCenterY - 0.014 * podScale, tz);
          rearCap.rotation.z = 0.08;
          rwsGroup.add(rearCap);

          // Visible recessed rocket warhead cone peeking out front muzzle
          const warhead = new THREE.Mesh(geoCache.unitCone, warheadMat);
          warhead.scale.set(0.062 * podScale, 0.105 * podScale, 0.062 * podScale);
          warhead.rotation.z = -Math.PI / 2 + 0.08;
          warhead.position.set(0.185 * podScale, tubeCenterY + 0.015 * podScale, tz);
          rwsGroup.add(warhead);
        }

        // Subtle rear stub antenna
        rwsGroup.add(makeCyl(0.006, 0.18, steelDarkMat, -0.12 * podScale, mountY + 0.21 * podScale, -0.06 * podScale, 0, false));
      }

      // Additive muzzle flash orb perched at the tip of the RWS barrel / rocket pod
      const rwsFlashMat = new THREE.MeshBasicMaterial({
        color: activeTopTurret === 'autocannon' ? 0xfef08a : 0xfb923c,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      extraMats.push(rwsFlashMat);
      rwsMuzzleGlow = new THREE.Mesh(geoCache.unitSphere, rwsFlashMat);
      rwsMuzzleGlow.scale.setScalar(activeTopTurret === 'autocannon' ? 0.2 : 0.28);
      rwsMuzzleGlow.position.set(activeTopTurret === 'autocannon' ? 0.44 * rwsPodScale + 0.14 : 0.28, mountY + 0.11, 0);
      rwsMuzzleGlow.visible = false;
      rwsGroup.add(rwsMuzzleGlow);

      rwsGroupRef = rwsGroup;
      turretGroup.add(rwsGroup);
    }

    // 5. Primary Weapon Barrel Group (recoil along -X!) with signature copper collar + bronze muzzle tip + enemy boss/sniper barrels
    barrelGroup.position.set(isBoss ? 0.34 : isHeavy ? 0.27 : isScout ? 0.21 : 0.24, isBoss ? 0.15 : 0.125, 0);
    if (!isKamikaze && !isMedic) {
      const mantlet = new THREE.Mesh(geoCache.mantletCyl, steelDarkMat);
      mantlet.scale.set(isBoss ? 1.38 : isHeavy ? 1.1 : 0.92, isBoss ? 1.3 : isHeavy ? 1.1 : 0.92, isBoss ? 1.48 : isHeavy ? 1.1 : 0.9);
      mantlet.castShadow = true;
      barrelGroup.add(mantlet);
    }

    if (isKamikaze || isMedic) {
      // No main tank barrel for kamikaze rammers or repair APCs
    } else if (isBoss) {
      // Twin massive side-by-side dreadnought siege cannons
      for (const bz of [-0.145, 0.145]) {
        const sleeve = new THREE.Mesh(geoCache.copperSleeve, copperMat);
        sleeve.scale.set(1.22, 1.24, 1.24);
        sleeve.position.set(0, 0, bz);
        barrelGroup.add(sleeve);
        const tube = new THREE.Mesh(geoCache.steelBarrelTube, steelDarkMat);
        tube.scale.set(1.32, 1.25, 1.25);
        tube.position.set(0, 0, bz);
        barrelGroup.add(tube);
        const tip = new THREE.Mesh(geoCache.bronzeMuzzleTip, bronzeMuzzleMat);
        tip.scale.set(1.28, 1.32, 1.32);
        tip.position.set(0.06, 0, bz);
        barrelGroup.add(tip);
      }
    } else if (isSniper) {
      // Extra-long fluted sniper rail barrel with bright glowing muzzle tip
      const sleeve = new THREE.Mesh(geoCache.copperSleeve, copperMat);
      sleeve.scale.set(1.25, 0.92, 0.92);
      barrelGroup.add(sleeve);
      barrelGroup.add(makeCyl(0.04, 0.88, steelDarkMat, 0.52, 0, 0));
      barrelGroup.add(makeCyl(0.056, 0.14, bronzeMuzzleMat, 0.94, 0, 0));
      barrelGroup.add(makeBox(0.76, 0.024, 0.022, glowMat, 0.48, 0.055, 0, false, false));
    } else switch (spec.turret) {
      case 'rotary': {
        const shroud = new THREE.Mesh(geoCache.rotaryShroud, copperMat);
        shroud.castShadow = true;
        barrelGroup.add(shroud);
        for (const [oy, oz] of [
          [0.036, -0.05],
          [0.036, 0.05],
          [-0.04, 0],
        ]) {
          barrelGroup.add(makeCyl(0.025, 0.56, steelDarkMat, 0.3, oy, oz));
        }
        barrelGroup.add(makeCyl(0.086, 0.055, bronzeMuzzleMat, 0.54, 0, 0));
        break;
      }
      case 'railgun': {
        const sleeve = new THREE.Mesh(geoCache.copperSleeve, copperMat);
        barrelGroup.add(sleeve);
        for (const side of [-1, 1]) {
          barrelGroup.add(makeBox(0.7, 0.052, 0.048, steelDarkMat, 0.42, 0, side * 0.068));
          barrelGroup.add(makeBox(0.56, 0.024, 0.022, glowMat, 0.46, 0, side * 0.038, false, false));
        }
        break;
      }
      case 'mortar': {
        const tube = new THREE.Mesh(geoCache.mortarBarrel, copperMat);
        tube.rotation.z = 0.22;
        tube.position.set(0.02, 0.02, 0);
        tube.castShadow = true;
        barrelGroup.add(tube);
        break;
      }
      case 'flamer': {
        const tube = new THREE.Mesh(geoCache.flamerBarrel, steelDarkMat);
        tube.castShadow = true;
        barrelGroup.add(tube);
        barrelGroup.add(makeCyl(0.055, 0.28, copperMat, 0.14, -0.02, 0.14));
        break;
      }
      case 'arc': {
        for (const side of [-1, 1]) {
          barrelGroup.add(makeCyl(0.026, 0.52, steelDarkMat, 0.26, 0, side * 0.084));
        }
        for (const ox of [0.16, 0.32]) {
          const coilRing = new THREE.Mesh(geoCache.turretCollar, glowMat);
          coilRing.rotation.z = Math.PI / 2;
          coilRing.scale.set(0.36, 0.48, 0.36);
          coilRing.position.set(ox, 0, 0);
          barrelGroup.add(coilRing);
        }
        const orb = new THREE.Mesh(geoCache.unitSphere, glowMat);
        orb.scale.setScalar(0.14);
        orb.position.set(0.52, 0, 0);
        barrelGroup.add(orb);
        break;
      }
      case 'laser': {
        const shroud = new THREE.Mesh(geoCache.copperSleeve, copperMat);
        barrelGroup.add(shroud);
        barrelGroup.add(makeCyl(0.048, 0.56, steelDarkMat, 0.32, 0, 0));
        barrelGroup.add(makeCyl(0.032, 0.5, glowMat, 0.36, 0, 0, Math.PI / 2, false));
        break;
      }
      case 'precision':
      default: {
        // Exact three-part barrel from the user's photo: copper sleeve -> gunmetal steel tube -> bronze muzzle tip!
        const sleeve = new THREE.Mesh(geoCache.copperSleeve, copperMat);
        sleeve.castShadow = true;
        barrelGroup.add(sleeve);
        const tube = new THREE.Mesh(geoCache.steelBarrelTube, steelDarkMat);
        tube.castShadow = true;
        barrelGroup.add(tube);
        const tip = new THREE.Mesh(geoCache.bronzeMuzzleTip, bronzeMuzzleMat);
        tip.castShadow = true;
        barrelGroup.add(tip);
        break;
      }
    }

    // Shield Bearer curved cyan front energy barrier
    if (isShieldBearer) {
      const fMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      frontShieldArc = new THREE.Mesh(geoCache.frontShieldArc, fMat);
      frontShieldArc.position.set(0.06, 0.38, 0);
      bodyGroup.add(frontShieldArc);
    }
  }

  // Muzzle flash orb (hidden unless just fired)
  const muzzleMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.95,
  });
  const muzzleGlow = new THREE.Mesh(geoCache.unitSphere, muzzleMat);
  muzzleGlow.scale.set(0.3, 0.3, 0.3);
  muzzleGlow.position.set(isG15 ? 0.88 : isN54 ? 0.62 : 0.68, 0, 0);
  muzzleGlow.visible = false;
  barrelGroup.add(muzzleGlow);

  // Energy Shield dome sphere
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    wireframe: true,
    depthWrite: false,
  });
  const shieldSphere = new THREE.Mesh(geoCache.shieldSphere, shieldMat);
  shieldSphere.position.y = 0.5;
  shieldSphere.visible = false;
  bodyGroup.add(shieldSphere);

  // Deflector ground pulse ring
  const defMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const deflectorRing = new THREE.Mesh(geoCache.ringFlat, defMat);
  deflectorRing.position.y = 0.08;
  deflectorRing.visible = false;
  bodyGroup.add(deflectorRing);

  // Tank Headlights & Volumetric Beam Cones (warm tactical beams for allies, crimson-amber for enemies)
  const headlightCones: THREE.Mesh[] = [];
  let headlightMat: THREE.MeshBasicMaterial | undefined;
  let headlightLensMat: THREE.MeshStandardMaterial | undefined;
  if (!isDrone) {
    const isAllied = Boolean(spec.isPlayer || spec.isWingman);
    const beamHex = isAllied ? 0xfff3c4 : isBoss ? 0xfb7185 : 0xfba979;
    const lensHex = isAllied ? 0xfef9c3 : 0xfca5a5;
    headlightMat = new THREE.MeshBasicMaterial({
      map: getHeadlightBeamTex(),
      color: beamHex,
      transparent: true,
      opacity: isAllied ? 0.16 : 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    headlightLensMat = new THREE.MeshStandardMaterial({
      color: lensHex,
      emissive: beamHex,
      emissiveIntensity: 2.2,
      roughness: 0.18,
      metalness: 0.1,
    });

    if (isBunker) {
      // Bunker turret mounted sweeping spotlight
      const housing = makeBox(0.14, 0.11, 0.14, gunmetalMat, 0.28, 0.34, 0.22);
      turretGroup.add(housing);
      const lens = makeBox(0.03, 0.08, 0.1, headlightLensMat, 0.36, 0.34, 0.22, false, false);
      turretGroup.add(lens);
      const cone = new THREE.Mesh(geoCache.headlightBeam, headlightMat);
      cone.position.set(0.37, 0.34, 0.22);
      cone.scale.set(3.2, 0.34, 0.72);
      cone.rotation.z = -0.14;
      cone.renderOrder = 6;
      turretGroup.add(cone);
      headlightCones.push(cone);
    } else {
      const hullFrontX = isG15 ? 0.44 : isN54 ? 0.46 : isHeavy ? 0.42 : isScout ? 0.36 : 0.4;
      const lampY = isG15 ? 0.36 : isN54 ? 0.43 : 0.38;
      const lampZOffsets = isG15 ? [-0.26, 0.26] : isN54 ? [-0.34, 0.34] : [-0.27, 0.27];
      const beamLen = isAllied ? 3.9 : isBoss ? 4.4 : 2.95;
      const beamRadiusZ = isAllied ? 0.84 : isBoss ? 1.02 : 0.68;

      for (const lz of lampZOffsets) {
        const housing = makeBox(0.09, 0.07, 0.09, gunmetalMat, hullFrontX, lampY, lz);
        bodyGroup.add(housing);
        const lens = makeBox(0.025, 0.05, 0.065, headlightLensMat, hullFrontX + 0.05, lampY, lz, false, false);
        bodyGroup.add(lens);

        const cone = new THREE.Mesh(geoCache.headlightBeam, headlightMat);
        cone.position.set(hullFrontX + 0.06, lampY, lz);
        cone.scale.set(beamLen, 0.28, beamRadiusZ);
        cone.rotation.z = -0.095;
        cone.renderOrder = 6;
        bodyGroup.add(cone);
        headlightCones.push(cone);
      }
    }
  }

  // Prestige golden ring for veteran player tanks
  if (spec.isPlayer) {
    const pMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    prestigeRing = new THREE.Mesh(geoCache.ringFlat, pMat);
    prestigeRing.scale.set(1.08, 1, 1.08);
    prestigeRing.position.y = 0.04;
    prestigeRing.visible = false;
    bodyGroup.add(prestigeRing);
  }

  // Overhead crisp billboarded HP + Shield bar (sits tightly above roof or compact top upgrade!)
  const hasTopUpgrade = (spec.topTurret ?? 'none') !== 'none';
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(
    0,
    isBoss ? 2.18 : isDrone ? 0.96 : isN54 ? 1.54 * baseScale : (hasTopUpgrade ? 1.46 : 1.24) * baseScale,
    0
  );
  const bgMat = new THREE.MeshBasicMaterial({ color: 0x090d16, transparent: true, opacity: 0.84, side: THREE.DoubleSide });
  const bg = new THREE.Mesh(geoCache.shadowPlane, bgMat);
  bg.rotation.x = Math.PI / 2;
  bg.scale.set(isBoss ? 1.5 : 0.92, 1, 0.13);
  hpBarGroup.add(bg);

  const hpFillMat = new THREE.MeshBasicMaterial({
    color: spec.isPlayer ? 0x22c55e : spec.isWingman ? 0x38bdf8 : 0xef4444,
    side: THREE.DoubleSide,
  });
  const hpFill = new THREE.Mesh(geoCache.shadowPlane, hpFillMat);
  hpFill.rotation.x = Math.PI / 2;
  hpFill.scale.set(isBoss ? 1.42 : 0.86, 1, 0.075);
  hpFill.position.z = 0.008;
  hpBarGroup.add(hpFill);

  const shieldFillMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
  const shieldFill = new THREE.Mesh(geoCache.shadowPlane, shieldFillMat);
  shieldFill.rotation.x = Math.PI / 2;
  shieldFill.scale.set(isBoss ? 1.42 : 0.86, 1, 0.032);
  shieldFill.position.set(0, -0.05, 0.01);
  hpBarGroup.add(shieldFill);
  root.add(hpBarGroup);

  // Tactical 3D reload / charge & ability rings around player tanks
  let statusRingsGroup: THREE.Group | undefined;
  let reloadSegments: THREE.Mesh[] | undefined;
  let abilitySegments: THREE.Mesh[] | undefined;
  let reloadOnMat: THREE.MeshBasicMaterial | undefined;
  let abilityOnMat: THREE.MeshBasicMaterial | undefined;
  let ringDimMat: THREE.MeshBasicMaterial | undefined;
  if (spec.isPlayer) {
    statusRingsGroup = new THREE.Group();
    statusRingsGroup.position.y = 0.045;
    statusRingsGroup.visible = false;
    reloadSegments = [];
    abilitySegments = [];
    reloadOnMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    abilityOnMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    ringDimMat = new THREE.MeshBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const segCount = 12;
    const outerR = baseScale * 0.96;
    const innerR = baseScale * 0.82;
    for (let i = 0; i < segCount; i++) {
      const ang = -Math.PI / 2 + (i / segCount) * Math.PI * 2;
      const rSeg = new THREE.Mesh(geoCache.unitBox, reloadOnMat);
      rSeg.scale.set(0.06, 0.02, 0.24);
      rSeg.position.set(Math.cos(ang) * outerR, 0, Math.sin(ang) * outerR);
      rSeg.rotation.y = -ang;
      statusRingsGroup.add(rSeg);
      reloadSegments.push(rSeg);

      const aSeg = new THREE.Mesh(geoCache.unitBox, abilityOnMat);
      aSeg.scale.set(0.05, 0.02, 0.19);
      aSeg.position.set(Math.cos(ang) * innerR, 0, Math.sin(ang) * innerR);
      aSeg.rotation.y = -ang;
      statusRingsGroup.add(aSeg);
      abilitySegments.push(aSeg);
    }
    root.add(statusRingsGroup);
  }

  bodyGroup.scale.setScalar(baseScale);

  return {
    root,
    bodyGroup,
    turretGroup,
    barrelGroup,
    muzzleGlow,
    rwsGroup: rwsGroupRef,
    rwsMuzzleGlow,
    enemyPods: enemyPods.length > 0 ? enemyPods : undefined,
    enemyPodFlashes: enemyPodFlashes.length > 0 ? enemyPodFlashes : undefined,
    headlightCones: headlightCones.length > 0 ? headlightCones : undefined,
    headlightMat,
    headlightLensMat,
    primaryMat,
    secondaryMat,
    accentMat,
    glowMat,
    shieldSphere,
    deflectorRing,
    frontShieldArc,
    rotorGroup,
    turboFlames,
    hpBarGroup,
    hpFill,
    shieldFill,
    hpFillMat,
    prestigeRing,
    statusRingsGroup,
    reloadSegments,
    abilitySegments,
    reloadOnMat,
    abilityOnMat,
    ringDimMat,
    contactShadow,
    weakpointGroup,
    weakpointCore,
    weakpointMat,
    weakpointFlaps,
    bossWeakpoints,
    bossPhaseRing,
    bossPhaseRingOuter,
    bossPhaseFlames,
    baseScale,
    isBoss,
    isDrone,
  };
}

export function buildConvoyModel3D(): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.36, metalness: 0.62 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42, metalness: 0.48 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9, metalness: 0.1 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x22d3ee,
    emissiveIntensity: 2,
    roughness: 0.2,
  });

  const body = new THREE.Mesh(geoCache.convoyHull, hullMat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  g.add(makeBox(1.68, 0.1, 0.86, trimMat, -0.04, 0.26, 0));
  const visor = makeBox(0.08, 0.18, 0.64, beaconMat, 0.64, 0.68, 0, false, false);
  visor.rotation.z = 0.62;
  g.add(visor);
  g.add(makeCyl(0.11, 0.12, beaconMat, -0.1, 0.96, 0, 0, false));
  for (const wx of [-0.58, 0.04, 0.62]) {
    for (const side of [-1, 1]) {
      const wheel = new THREE.Mesh(geoCache.roadWheelOuter, wheelMat);
      wheel.scale.set(1.9, 1.9, 1.0);
      wheel.position.set(wx, 0.18, side * 0.46);
      g.add(wheel);
    }
  }
  return g;
}

export function buildAirStrikeModel3D(color: string, isChopper: boolean): { root: THREE.Group; rotor?: THREE.Group } {
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.32, metalness: 0.68 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.75, roughness: 0.12, metalness: 0.85 });

  let rotor: THREE.Group | undefined;
  if (isChopper) {
    const body = new THREE.Mesh(geoCache.chopperBody, bodyMat);
    body.castShadow = true;
    root.add(body);
    root.add(makeCyl(0.075, 1.12, darkMat, -1.16, 0.06, 0));
    const canopy = new THREE.Mesh(geoCache.unitSphere, glassMat);
    canopy.scale.set(0.55, 0.28, 0.34);
    canopy.position.set(0.54, 0.04, 0);
    root.add(canopy);
    root.add(makeBox(0.38, 0.07, 1.42, darkMat, 0.02, -0.08, 0));
    rotor = new THREE.Group();
    rotor.position.set(0.05, 0.32, 0);
    rotor.add(makeBox(2.7, 0.03, 0.14, darkMat, 0, 0, 0, false, false));
    rotor.add(makeBox(0.14, 0.03, 2.7, darkMat, 0, 0, 0, false, false));
    root.add(rotor);
  } else {
    const fuselage = new THREE.Mesh(geoCache.jetBody, bodyMat);
    fuselage.castShadow = true;
    root.add(fuselage);
    const wings = new THREE.Mesh(geoCache.jetWings, bodyMat);
    wings.position.set(0.05, -0.03, 0);
    wings.castShadow = true;
    root.add(wings);
    const fin = makeBox(0.36, 0.44, 0.06, darkMat, -0.84, 0.24, 0);
    fin.rotation.z = -0.35;
    root.add(fin);
    const canopy = new THREE.Mesh(geoCache.unitSphere, glassMat);
    canopy.scale.set(0.62, 0.18, 0.26);
    canopy.position.set(0.38, 0.14, 0);
    root.add(canopy);
  }
  return { root, rotor };
}

export function disposeTankModel3D(model: TankModelParts): void {
  model.primaryMat.dispose();
  model.secondaryMat.dispose();
  model.accentMat.dispose();
  model.glowMat.dispose();
  const extraMats = model.root.userData.extraMats as THREE.Material[] | undefined;
  if (extraMats) {
    for (const m of extraMats) m.dispose();
  }
  const extraGeos = model.root.userData.extraGeos as THREE.BufferGeometry[] | undefined;
  if (extraGeos) {
    for (const g of extraGeos) g.dispose();
  }
  (model.shieldSphere.material as THREE.Material).dispose();
  (model.deflectorRing.material as THREE.Material).dispose();
  (model.muzzleGlow.material as THREE.Material).dispose();
  (model.contactShadow.material as THREE.Material).dispose();
  model.hpFillMat.dispose();
  if (model.frontShieldArc) (model.frontShieldArc.material as THREE.Material).dispose();
  if (model.prestigeRing) (model.prestigeRing.material as THREE.Material).dispose();
  if (model.bossPhaseRing) (model.bossPhaseRing.material as THREE.Material).dispose();
  if (model.bossPhaseRingOuter) (model.bossPhaseRingOuter.material as THREE.Material).dispose();
  model.bossPhaseFlames?.forEach((f) => (f.material as THREE.Material).dispose());
  if (model.bossWeakpoints) {
    for (const wp of model.bossWeakpoints) {
      wp.mat.dispose();
      (wp.halo.material as THREE.Material).dispose();
    }
  } else {
    model.weakpointMat?.dispose();
  }
  model.reloadOnMat?.dispose();
  model.abilityOnMat?.dispose();
  model.ringDimMat?.dispose();
  model.headlightMat?.dispose();
  model.headlightLensMat?.dispose();
}
