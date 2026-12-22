import * as THREE from 'three';
import { BiomeId } from '../types/game';
import { BIOME_THEMES } from '../data/constants';

export interface BiomeTexturePack {
  floor: THREE.CanvasTexture;
  floorNormal: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  road: THREE.CanvasTexture;
  roadNormal: THREE.CanvasTexture;
  elevatedTop: THREE.CanvasTexture;
  elevatedSide: THREE.CanvasTexture;
  elevatedNormal: THREE.CanvasTexture;
  bunkerTop: THREE.CanvasTexture;
  bunkerSide: THREE.CanvasTexture;
  bunkerNormal: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  ice: THREE.CanvasTexture;
  surroundGround: THREE.CanvasTexture;
  dispose: () => void;
}

export interface SharedTextures3D {
  steelPlate: THREE.CanvasTexture;
  steelBump?: THREE.CanvasTexture;
  steelNormal?: THREE.CanvasTexture;
  trackTread?: THREE.CanvasTexture;
  sideArmor?: THREE.CanvasTexture;
  woodCrate: THREE.CanvasTexture;
  steelCrate: THREE.CanvasTexture;
  explosiveBarrel: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  softGlow: THREE.CanvasTexture;
  smokePuff: THREE.CanvasTexture;
  ordnanceMap: THREE.CanvasTexture;
  ordnanceNormal: THREE.CanvasTexture;
  rubbleMap: THREE.CanvasTexture;
  rubbleNormal: THREE.CanvasTexture;
  shrapnelMap: THREE.CanvasTexture;
  trailStreakTex: THREE.CanvasTexture;
  sparkStreakTex: THREE.CanvasTexture;
  flameOrbTex: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  const n = parseInt(c.length === 3 ? c.split('').map((x) => x + x).join('') : c, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shiftHex(hex: string, delta: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r + delta)},${clamp(g + delta)},${clamp(b + delta)})`;
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${Math.round(r1 + (r2 - r1) * k)},${Math.round(g1 + (g2 - g1) * k)},${Math.round(b1 + (b2 - b1) * k)})`;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

/** Smooth organic blotch/cloud noise for natural non-square surface breakup */
function addOrganicMottling(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  colorA: string,
  colorB: string,
  count: number,
  minR: number,
  maxR: number,
  alpha: number
): void {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = minR + rand() * (maxR - minR);
    const col = rand() > 0.5 ? colorA : colorB;
    const [cr, cg, cb] = hexToRgb(col);
    const a = (0.3 + rand() * 0.7) * alpha;
    // Wrap drawing across edges for seamless tiling
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const cx = x + ox;
        const cy = y + oy;
        if (cx + r < 0 || cx - r > size || cy + r < 0 || cy - r > size) continue;
        const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
        grad.addColorStop(0, `rgba(${cr},${cg},${cb},${a.toFixed(3)})`);
        grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function addFineGrain(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  alpha = 0.06,
  specks = 3600
): void {
  for (let i = 0; i < specks; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 2.2;
    const bright = rand() > 0.5;
    ctx.fillStyle = bright
      ? `rgba(255,255,255,${(rand() * alpha).toFixed(3)})`
      : `rgba(0,0,0,${(rand() * alpha * 1.15).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Generate a tangent-space normal map canvas from a grayscale height canvas using Sobel filter */
function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.4): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const sCtx = heightCanvas.getContext('2d')!;
  const src = sCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const oCtx = outCanvas.getContext('2d')!;
  const outImg = oCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx / len * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy / len * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz / len * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  oCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

export function createBiomeTexturePack(
  biome: BiomeId,
  maxAnisotropy: number
): BiomeTexturePack {
  const theme = BIOME_THEMES[biome];
  const aniso = Math.min(16, Math.max(1, maxAnisotropy));
  const seedBase = biome.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17);
  const rand = seededRandom(seedBase);
  const size = 512;

  // 1. Seamless High-Res Floor Albedo + Height/Bump + Roughness
  const [floorC, fCtx] = makeCanvas(size);
  const [bumpC, bCtx] = makeCanvas(size);
  const [roughC, rgCtx] = makeCanvas(size);

  fCtx.fillStyle = theme.floorA;
  fCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rgCtx.fillStyle = biome === 'glacier' ? '#707070' : biome === 'citadel' ? '#9c9c9c' : '#d2d2d2';
  rgCtx.fillRect(0, 0, size, size);

  if (biome === 'asphalt' || biome === 'citadel' || biome === 'foundry') {
    // Seamless weathered industrial concrete / tactical tarmac (NO heavy black tile grid!)
    const blended = mixHex(theme.floorA, theme.floorB, 0.5);
    fCtx.fillStyle = blended;
    fCtx.fillRect(0, 0, size, size);

    addOrganicMottling(fCtx, size, rand, shiftHex(theme.floorA, 14), shiftHex(theme.floorB, -14), 60, 26, 95, 0.28);
    addOrganicMottling(bCtx, size, rand, '#a4a4a4', '#5c5c5c', 45, 20, 80, 0.26);
    addOrganicMottling(rgCtx, size, rand, '#e2e2e2', '#7d7d7d', 36, 28, 92, 0.34);

    // Subtle hairline aggregate cracks & expansion seams (low contrast, natural)
    for (let i = 0; i < 14; i++) {
      let cx = rand() * size;
      let cy = rand() * size;
      const darkCrack = 'rgba(0,0,0,0.18)';
      fCtx.strokeStyle = darkCrack;
      fCtx.lineWidth = 1.2 + rand() * 1.4;
      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 2.2;
      fCtx.beginPath();
      bCtx.beginPath();
      fCtx.moveTo(cx, cy);
      bCtx.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += (rand() - 0.5) * 65;
        cy += (rand() - 0.5) * 65;
        fCtx.lineTo(cx, cy);
        bCtx.lineTo(cx, cy);
      }
      fCtx.stroke();
      bCtx.stroke();
    }

    // Very subtle poured-concrete construction joints (faint, spaced wide)
    const step = 256;
    fCtx.strokeStyle = 'rgba(0,0,0,0.11)';
    fCtx.lineWidth = 2;
    bCtx.strokeStyle = '#585858';
    bCtx.lineWidth = 2.5;
    for (let pos = 0; pos < size; pos += step) {
      fCtx.beginPath(); fCtx.moveTo(pos, 0); fCtx.lineTo(pos, size); fCtx.stroke();
      fCtx.beginPath(); fCtx.moveTo(0, pos); fCtx.lineTo(size, pos); fCtx.stroke();
      bCtx.beginPath(); bCtx.moveTo(pos, 0); bCtx.lineTo(pos, size); bCtx.stroke();
      bCtx.beginPath(); bCtx.moveTo(0, pos); bCtx.lineTo(size, pos); bCtx.stroke();
    }

    if (biome === 'citadel') {
      fCtx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
      fCtx.lineWidth = 2.2;
      fCtx.beginPath();
      fCtx.moveTo(0, 256); fCtx.lineTo(size, 256);
      fCtx.moveTo(256, 0); fCtx.lineTo(256, size);
      fCtx.stroke();
      rgCtx.strokeStyle = '#383838';
      rgCtx.lineWidth = 5;
      rgCtx.stroke();
      // Sleek inlaid stone plate corner bevels & subtle energy conduit dots
      for (const [cx, cy] of [[128, 128], [384, 128], [128, 384], [384, 384]]) {
        fCtx.strokeStyle = 'rgba(186, 230, 253, 0.11)';
        fCtx.lineWidth = 1.5;
        fCtx.strokeRect(cx - 56, cy - 56, 112, 112);
        bCtx.strokeStyle = '#626262';
        bCtx.lineWidth = 2;
        bCtx.strokeRect(cx - 56, cy - 56, 112, 112);
      }
    }
    if (biome === 'foundry') {
      addOrganicMottling(fCtx, size, rand, '#ea580c', '#7c2d12', 18, 18, 62, 0.11);
      // Scorched slag splatters & rusted iron grate plates
      for (let i = 0; i < 6; i++) {
        const gx = Math.floor(rand() * 3) * 160 + 48;
        const gy = Math.floor(rand() * 3) * 160 + 48;
        fCtx.fillStyle = 'rgba(38, 22, 16, 0.34)';
        fCtx.fillRect(gx, gy, 44, 44);
        fCtx.strokeStyle = 'rgba(251, 146, 60, 0.18)';
        fCtx.lineWidth = 1.5;
        for (let r = 6; r < 40; r += 8) {
          fCtx.beginPath();
          fCtx.moveTo(gx + 3, gy + r);
          fCtx.lineTo(gx + 41, gy + r);
          fCtx.stroke();
        }
        bCtx.fillStyle = '#404040';
        bCtx.fillRect(gx, gy, 44, 44);
        rgCtx.fillStyle = '#666666';
        rgCtx.fillRect(gx, gy, 44, 44);
      }
    }
    // Weathered oil/wear stains & damp specular rain-puddle patches (strong light reflection!)
    for (let i = 0; i < (biome === 'asphalt' ? 10 : 6); i++) {
      const px = rand() * size;
      const py = rand() * size;
      const pr = 18 + rand() * 36;
      const puddleGrad = rgCtx.createRadialGradient(px, py, pr * 0.12, px, py, pr);
      puddleGrad.addColorStop(0, '#2c2c2c');
      puddleGrad.addColorStop(0.65, '#4c4c4c');
      puddleGrad.addColorStop(1, 'rgba(180,180,180,0)');
      rgCtx.fillStyle = puddleGrad;
      rgCtx.beginPath();
      rgCtx.ellipse(px, py, pr * (0.8 + rand() * 0.5), pr * (0.6 + rand() * 0.4), rand() * Math.PI, 0, Math.PI * 2);
      rgCtx.fill();

      const stainGrad = fCtx.createRadialGradient(px, py, pr * 0.1, px, py, pr);
      stainGrad.addColorStop(0, 'rgba(8, 12, 18, 0.22)');
      stainGrad.addColorStop(1, 'rgba(8, 12, 18, 0)');
      fCtx.fillStyle = stainGrad;
      fCtx.beginPath();
      fCtx.arc(px, py, pr, 0, Math.PI * 2);
      fCtx.fill();
    }
    // Scattered concrete aggregate pebbles & micro-rivets along joints
    for (let i = 0; i < 85; i++) {
      const gx = rand() * size;
      const gy = rand() * size;
      const gr = 1 + rand() * 2.1;
      fCtx.fillStyle = rand() > 0.5 ? 'rgba(226,232,240,0.16)' : 'rgba(15,23,42,0.28)';
      fCtx.beginPath();
      fCtx.arc(gx, gy, gr, 0, Math.PI * 2);
      fCtx.fill();
      bCtx.fillStyle = rand() > 0.5 ? '#b4b4b4' : '#585858';
      bCtx.beginPath();
      bCtx.arc(gx, gy, gr * 1.1, 0, Math.PI * 2);
      bCtx.fill();
    }
  } else if (biome === 'desert' || biome === 'highway' || biome === 'coast') {
    const blended = mixHex(theme.floorA, theme.floorB, 0.5);
    fCtx.fillStyle = blended;
    fCtx.fillRect(0, 0, size, size);

    addOrganicMottling(fCtx, size, rand, shiftHex(theme.floorA, 18), shiftHex(theme.floorB, -18), 54, 30, 110, 0.32);

    // Sculpted wind-carved sand ripples (seamless periodic wave)
    for (let y = 0; y < size; y += 18) {
      const wavePhase = (y / size) * Math.PI * 2;
      fCtx.strokeStyle = biome === 'coast' ? 'rgba(255,250,235,0.12)' : 'rgba(255,222,165,0.1)';
      fCtx.lineWidth = 4;
      bCtx.strokeStyle = '#b4b4b4';
      bCtx.lineWidth = 5;
      fCtx.beginPath();
      bCtx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const yy = y + Math.sin((x / size) * Math.PI * 4 + wavePhase) * 6;
        if (x === 0) { fCtx.moveTo(x, yy); bCtx.moveTo(x, yy); }
        else { fCtx.lineTo(x, yy); bCtx.lineTo(x, yy); }
      }
      fCtx.stroke();
      bCtx.stroke();
    }

    // Small natural pebbles, wind-blown grit & subtle specular sand-quartz/wet-shoreline glint
    for (let i = 0; i < 210; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const rx = 1.6 + rand() * 4.8;
      const ry = 1.2 + rand() * 3.4;
      fCtx.fillStyle = rand() > 0.5 ? shiftHex(theme.floorDetail, 18) : shiftHex(theme.floorDetail, -24);
      fCtx.beginPath();
      fCtx.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      fCtx.fill();
      bCtx.fillStyle = '#cfcfcf';
      bCtx.beginPath();
      bCtx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      bCtx.fill();
    }
    if (biome === 'coast') {
      // Damp tidal sheen patches so sunlight & storm flashes shimmer across the sand
      addOrganicMottling(rgCtx, size, rand, '#3c3c3c', '#8e8e8e', 26, 26, 92, 0.45);
      for (let i = 0; i < 18; i++) {
        fCtx.fillStyle = 'rgba(255,248,220,0.22)';
        fCtx.beginPath();
        fCtx.ellipse(rand() * size, rand() * size, 2.2 + rand() * 2.5, 1.4 + rand() * 1.8, rand() * Math.PI, 0, Math.PI * 2);
        fCtx.fill();
      }
    } else {
      // Cracked dry mud / sandstone strata hints for desert & highway
      for (let i = 0; i < 12; i++) {
        const sx = rand() * size;
        const sy = rand() * size;
        fCtx.strokeStyle = 'rgba(110, 72, 34, 0.2)';
        fCtx.lineWidth = 1.4;
        bCtx.strokeStyle = '#505050';
        bCtx.lineWidth = 2.0;
        fCtx.beginPath();
        bCtx.beginPath();
        fCtx.moveTo(sx, sy);
        bCtx.moveTo(sx, sy);
        let cx = sx;
        let cy = sy;
        for (let s = 0; s < 4; s++) {
          cx += (rand() - 0.5) * 44;
          cy += (rand() - 0.5) * 28;
          fCtx.lineTo(cx, cy);
          bCtx.lineTo(cx, cy);
        }
        fCtx.stroke();
        bCtx.stroke();
      }
      addOrganicMottling(rgCtx, size, rand, '#f0f0f0', '#9a9a9a', 22, 24, 80, 0.25);
    }
  } else if (biome === 'forest') {
    const blended = mixHex(theme.floorA, theme.floorB, 0.45);
    fCtx.fillStyle = blended;
    fCtx.fillRect(0, 0, size, size);
    addOrganicMottling(fCtx, size, rand, '#4a7c32', '#26441c', 75, 22, 85, 0.34);
    addOrganicMottling(fCtx, size, rand, '#5c4b32', '#3a5f26', 24, 18, 60, 0.16);
    addOrganicMottling(bCtx, size, rand, '#b0b0b0', '#585858', 55, 18, 64, 0.3);

    // Fine directional grass blades & subtle wildflower flecks
    for (let i = 0; i < 950; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 5 + rand() * 9;
      fCtx.strokeStyle = rand() > 0.25 ? 'rgba(128, 198, 56, 0.26)' : 'rgba(65, 118, 36, 0.3)';
      fCtx.lineWidth = 1.1;
      fCtx.beginPath();
      fCtx.moveTo(x, y);
      fCtx.quadraticCurveTo(x + (rand() - 0.5) * 4, y - len * 0.5, x + (rand() - 0.5) * 7, y - len);
      fCtx.stroke();
    }
    for (let i = 0; i < 42; i++) {
      fCtx.fillStyle =
        rand() > 0.65
          ? 'rgba(250, 204, 21, 0.42)'
          : rand() > 0.35
            ? 'rgba(241, 245, 249, 0.38)'
            : 'rgba(180, 83, 9, 0.35)'; // autumn fallen leaf flecks
      fCtx.beginPath();
      fCtx.arc(rand() * size, rand() * size, 1.5 + rand() * 1.6, 0, Math.PI * 2);
      fCtx.fill();
    }
    // Damp moss & shallow forest rain sheen patches
    addOrganicMottling(rgCtx, size, rand, '#4a4a4a', '#b8b8b8', 22, 22, 74, 0.34);
    for (let i = 0; i < 48; i++) {
      const mx = rand() * size;
      const my = rand() * size;
      fCtx.fillStyle = 'rgba(148, 163, 184, 0.28)';
      fCtx.beginPath();
      fCtx.ellipse(mx, my, 2 + rand() * 4, 1.5 + rand() * 3, rand() * Math.PI, 0, Math.PI * 2);
      fCtx.fill();
      bCtx.fillStyle = '#c6c6c6';
      bCtx.beginPath();
      bCtx.arc(mx, my, 2.8, 0, Math.PI * 2);
      bCtx.fill();
    }
  } else if (biome === 'glacier') {
    fCtx.fillStyle = mixHex(theme.floorA, theme.floorB, 0.55);
    fCtx.fillRect(0, 0, size, size);
    addOrganicMottling(fCtx, size, rand, '#ffffff', '#9ec5e3', 55, 28, 110, 0.36);
    addOrganicMottling(bCtx, size, rand, '#c2c2c2', '#646464', 42, 22, 90, 0.3);
    addOrganicMottling(rgCtx, size, rand, '#c8c8c8', '#383838', 36, 20, 75, 0.4);

    // Subtle crystalline ice fractures
    for (let i = 0; i < 16; i++) {
      let cx = rand() * size;
      let cy = rand() * size;
      fCtx.strokeStyle = 'rgba(255,255,255,0.45)';
      fCtx.lineWidth = 1.2;
      fCtx.beginPath();
      fCtx.moveTo(cx, cy);
      for (let s = 0; s < 4; s++) {
        cx += (rand() - 0.5) * 80;
        cy += (rand() - 0.5) * 80;
        fCtx.lineTo(cx, cy);
      }
      fCtx.stroke();
    }
    for (let i = 0; i < 420; i++) {
      fCtx.fillStyle = 'rgba(255,255,255,0.68)';
      fCtx.fillRect(rand() * size, rand() * size, 2, 2);
    }
  } else {
    // Volcano: organic fractured basalt with glowing cooling magma seams
    fCtx.fillStyle = theme.floorA;
    fCtx.fillRect(0, 0, size, size);
    addOrganicMottling(fCtx, size, rand, shiftHex(theme.floorB, 14), shiftHex(theme.floorA, -10), 65, 22, 85, 0.35);
    addOrganicMottling(bCtx, size, rand, '#b8b8b8', '#484848', 50, 18, 70, 0.34);

    for (let i = 0; i < 18; i++) {
      let cx = rand() * size;
      let cy = rand() * size;
      fCtx.beginPath();
      bCtx.beginPath();
      rgCtx.beginPath();
      fCtx.moveTo(cx, cy);
      bCtx.moveTo(cx, cy);
      rgCtx.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += (rand() - 0.5) * 74;
        cy += (rand() - 0.5) * 74;
        fCtx.lineTo(cx, cy);
        bCtx.lineTo(cx, cy);
        rgCtx.lineTo(cx, cy);
      }
      fCtx.strokeStyle = 'rgba(234, 88, 12, 0.44)';
      fCtx.lineWidth = 5;
      fCtx.stroke();
      fCtx.strokeStyle = 'rgba(254, 240, 138, 0.62)';
      fCtx.lineWidth = 1.4;
      fCtx.stroke();
      bCtx.strokeStyle = '#1f1f1f';
      bCtx.lineWidth = 7;
      bCtx.stroke();
      rgCtx.strokeStyle = '#383838'; // glossy molten slag crevices
      rgCtx.lineWidth = 6;
      rgCtx.stroke();
    }
    // Scorched obsidian shards catching directional light
    addOrganicMottling(rgCtx, size, rand, '#454545', '#d0d0d0', 28, 18, 66, 0.38);
  }

  addFineGrain(fCtx, size, rand, 0.055, 4200);
  addFineGrain(bCtx, size, rand, 0.12, 3200);

  // 2. Road texture (smooth worn asphalt / packed dirt track, zero ugly side stripes)
  const [roadC, rCtx] = makeCanvas(size);
  const [roadBC, rbCtx] = makeCanvas(size);
  const roadBase = biome === 'forest' ? '#5e4b34' : biome === 'desert' || biome === 'highway' ? '#4a453f' : '#252b34';
  rCtx.fillStyle = roadBase;
  rCtx.fillRect(0, 0, size, size);
  rbCtx.fillStyle = '#808080';
  rbCtx.fillRect(0, 0, size, size);
  addOrganicMottling(rCtx, size, rand, shiftHex(roadBase, 14), shiftHex(roadBase, -12), 45, 22, 85, 0.3);
  addFineGrain(rCtx, size, rand, 0.08, 4500);
  addFineGrain(rbCtx, size, rand, 0.15, 3600);

  // Subtle tire wear sheen bands
  const wearGrad = rCtx.createLinearGradient(0, 0, 0, size);
  wearGrad.addColorStop(0, 'rgba(0,0,0,0.18)');
  wearGrad.addColorStop(0.18, 'rgba(255,255,255,0.05)');
  wearGrad.addColorStop(0.5, 'rgba(0,0,0,0.05)');
  wearGrad.addColorStop(0.82, 'rgba(255,255,255,0.05)');
  wearGrad.addColorStop(1, 'rgba(0,0,0,0.18)');
  rCtx.fillStyle = wearGrad;
  rCtx.fillRect(0, 0, size, size);

  // 3. Elevated Top & Side (sculpted architectural stone / composite cliff plateau)
  const [elTopC, etCtx] = makeCanvas(512);
  const [elBC, ebCtx] = makeCanvas(512);
  etCtx.fillStyle = theme.elevatedTop;
  etCtx.fillRect(0, 0, 512, 512);
  ebCtx.fillStyle = '#808080';
  ebCtx.fillRect(0, 0, 512, 512);
  addOrganicMottling(etCtx, 512, rand, shiftHex(theme.elevatedTop, 18), shiftHex(theme.elevatedTop, -18), 55, 24, 96, 0.28);
  addOrganicMottling(ebCtx, 512, rand, '#a8a8a8', '#565656', 45, 20, 82, 0.26);
  // Subtle chamfer rim sheen (no heavy black box outline)
  etCtx.strokeStyle = 'rgba(255,255,255,0.14)';
  etCtx.lineWidth = 6;
  etCtx.strokeRect(10, 10, 492, 492);
  etCtx.strokeStyle = 'rgba(0,0,0,0.16)';
  etCtx.lineWidth = 3;
  etCtx.strokeRect(4, 4, 504, 504);
  addFineGrain(etCtx, 512, rand, 0.06, 3200);
  addFineGrain(ebCtx, 512, rand, 0.12, 2600);

  const [elSideC, esCtx] = makeCanvas(512);
  const sGrad = esCtx.createLinearGradient(0, 0, 0, 512);
  sGrad.addColorStop(0, shiftHex(theme.elevatedSide, 22));
  sGrad.addColorStop(0.18, theme.elevatedSide);
  sGrad.addColorStop(0.75, shiftHex(theme.elevatedSide, -18));
  sGrad.addColorStop(1, shiftHex(theme.elevatedSide, -46));
  esCtx.fillStyle = sGrad;
  esCtx.fillRect(0, 0, 512, 512);
  addOrganicMottling(esCtx, 512, rand, shiftHex(theme.elevatedSide, 16), shiftHex(theme.elevatedSide, -24), 48, 20, 75, 0.28);
  for (let y = 64; y < 512; y += 96) {
    esCtx.fillStyle = 'rgba(0,0,0,0.18)';
    esCtx.fillRect(0, y, 512, 6);
    esCtx.fillStyle = 'rgba(255,255,255,0.08)';
    esCtx.fillRect(0, y + 6, 512, 3);
  }
  addFineGrain(esCtx, 512, rand, 0.075, 3200);

  // 4. Bunker Top & Side (high-res cast fortified concrete / brushed armor with natural ground AO)
  const [bkTopC, btCtx] = makeCanvas(512);
  const [bkBC, bbCtx] = makeCanvas(512);
  btCtx.fillStyle = theme.bunkerTop;
  btCtx.fillRect(0, 0, 512, 512);
  bbCtx.fillStyle = '#808080';
  bbCtx.fillRect(0, 0, 512, 512);
  const btGrad = btCtx.createRadialGradient(256, 256, 40, 256, 256, 360);
  btGrad.addColorStop(0, 'rgba(255,255,255,0.11)');
  btGrad.addColorStop(1, 'rgba(0,0,0,0.22)');
  btCtx.fillStyle = btGrad;
  btCtx.fillRect(0, 0, 512, 512);
  addOrganicMottling(btCtx, 512, rand, shiftHex(theme.bunkerTop, 16), shiftHex(theme.bunkerTop, -20), 42, 22, 85, 0.26);
  btCtx.strokeStyle = 'rgba(255,255,255,0.14)';
  btCtx.lineWidth = 6;
  btCtx.strokeRect(20, 20, 472, 472);
  btCtx.strokeStyle = 'rgba(0,0,0,0.24)';
  btCtx.lineWidth = 3;
  btCtx.strokeRect(42, 42, 428, 428);
  bbCtx.strokeStyle = '#505050';
  bbCtx.lineWidth = 5;
  bbCtx.strokeRect(42, 42, 428, 428);
  // Subtle recessed roof vents
  btCtx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let i = 0; i < 4; i++) {
    btCtx.fillRect(190, 170 + i * 16, 132, 7);
    bbCtx.fillStyle = '#3c3c3c';
    bbCtx.fillRect(190, 170 + i * 16, 132, 7);
  }
  addFineGrain(btCtx, 512, rand, 0.06, 3000);
  addFineGrain(bbCtx, 512, rand, 0.12, 2600);

  const [bkSideC, bsCtx] = makeCanvas(512);
  const bsGrad = bsCtx.createLinearGradient(0, 0, 0, 512);
  bsGrad.addColorStop(0, shiftHex(theme.bunkerTop, 10));
  bsGrad.addColorStop(0.16, theme.bunkerSide);
  bsGrad.addColorStop(0.76, shiftHex(theme.bunkerSide, -20));
  bsGrad.addColorStop(1, shiftHex(theme.bunkerSide, -54)); // Strong bottom contact grime AO
  bsCtx.fillStyle = bsGrad;
  bsCtx.fillRect(0, 0, 512, 512);
  addOrganicMottling(bsCtx, 512, rand, shiftHex(theme.bunkerSide, 16), shiftHex(theme.bunkerSide, -24), 48, 22, 85, 0.25);
  // Architectural panel seams (clean & restrained, not thick cartoon boxes)
  bsCtx.strokeStyle = 'rgba(0,0,0,0.26)';
  bsCtx.lineWidth = 4;
  bsCtx.strokeRect(12, 16, 488, 228);
  bsCtx.strokeRect(12, 264, 488, 232);
  bsCtx.strokeStyle = 'rgba(255,255,255,0.1)';
  bsCtx.lineWidth = 2;
  bsCtx.beginPath();
  bsCtx.moveTo(16, 20); bsCtx.lineTo(496, 20);
  bsCtx.moveTo(16, 268); bsCtx.lineTo(496, 268);
  bsCtx.stroke();
  // Subtle micro-bolts
  bsCtx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let rx = 44; rx <= 468; rx += 84) {
    for (const ry of [42, 218, 290, 466]) {
      bsCtx.beginPath();
      bsCtx.arc(rx, ry, 3.5, 0, Math.PI * 2);
      bsCtx.fill();
    }
  }
  addFineGrain(bsCtx, 512, rand, 0.065, 3200);

  // 5. Water / Magma texture (512px rich organic caustics)
  const [waterC, wCtx] = makeCanvas(512);
  const isLava = biome === 'foundry' || biome === 'volcano';
  wCtx.fillStyle = isLava ? '#7f1d1d' : biome === 'coast' ? '#0369a1' : '#0c4a6e';
  wCtx.fillRect(0, 0, 512, 512);
  if (isLava) {
    addOrganicMottling(wCtx, 512, rand, '#ea580c', '#450a0a', 55, 22, 95, 0.55);
    addOrganicMottling(wCtx, 512, rand, '#fde047', '#f97316', 32, 10, 42, 0.36);
  } else {
    addOrganicMottling(wCtx, 512, rand, '#0ea5e9', '#082f49', 60, 26, 105, 0.42);
    addOrganicMottling(wCtx, 512, rand, '#bae6fd', '#38bdf8', 36, 12, 48, 0.18);
  }

  // 6. Ice texture (256px faceted translucent frost)
  const [iceC, iCtx] = makeCanvas(256);
  iCtx.fillStyle = '#bae6fd';
  iCtx.fillRect(0, 0, 256, 256);
  addOrganicMottling(iCtx, 256, rand, '#ffffff', '#7dd3fc', 36, 18, 64, 0.38);
  for (let i = 0; i < 12; i++) {
    iCtx.strokeStyle = 'rgba(255,255,255,0.62)';
    iCtx.lineWidth = 1.6;
    iCtx.beginPath();
    let cx = rand() * 256;
    let cy = rand() * 256;
    iCtx.moveTo(cx, cy);
    for (let s = 0; s < 3; s++) {
      cx += (rand() - 0.5) * 85;
      cy += (rand() - 0.5) * 85;
      iCtx.lineTo(cx, cy);
    }
    iCtx.stroke();
  }

  // 7. Surrounding Horizon Terrain (smooth low-contrast organic blend, zero visible square grid)
  const [surC, surCtx] = makeCanvas(512);
  const surBase =
    biome === 'volcano'
      ? '#1b1110'
      : biome === 'glacier'
        ? '#8faac4'
        : biome === 'forest'
          ? '#243a20'
          : biome === 'desert' || biome === 'highway'
            ? '#7c5f40'
            : biome === 'coast'
              ? '#0b4462'
              : '#15202e';
  surCtx.fillStyle = surBase;
  surCtx.fillRect(0, 0, 512, 512);
  addOrganicMottling(surCtx, 512, rand, shiftHex(surBase, 16), shiftHex(surBase, -14), 64, 42, 130, 0.35);
  addFineGrain(surCtx, 512, rand, 0.05, 3200);

  const floorNormalC = heightToNormalCanvas(bumpC, 2.9);
  const roadNormalC = heightToNormalCanvas(roadBC, 2.3);
  const elevNormalC = heightToNormalCanvas(ebCtx.canvas, 2.6);
  const bunkerNormalC = heightToNormalCanvas(bbCtx.canvas, 2.7);

  const floor = configureTexture(floorC, true, aniso);
  const floorNormal = configureTexture(floorNormalC, false, aniso);
  const floorRoughness = configureTexture(roughC, false, aniso);
  const floorBump = configureTexture(bumpC, false, aniso);
  const road = configureTexture(roadC, true, aniso);
  const roadNormal = configureTexture(roadNormalC, false, aniso);
  const elevatedTop = configureTexture(elTopC, true, aniso);
  const elevatedSide = configureTexture(elSideC, true, aniso);
  const elevatedNormal = configureTexture(elevNormalC, false, aniso);
  const bunkerTop = configureTexture(bkTopC, true, aniso);
  const bunkerSide = configureTexture(bkSideC, true, aniso);
  const bunkerNormal = configureTexture(bunkerNormalC, false, aniso);
  const water = configureTexture(waterC, true, aniso);
  const ice = configureTexture(iceC, true, aniso);
  const surroundGround = configureTexture(surC, true, aniso, 16, 16);

  return {
    floor,
    floorNormal,
    floorRoughness,
    floorBump,
    road,
    roadNormal,
    elevatedTop,
    elevatedSide,
    elevatedNormal,
    bunkerTop,
    bunkerSide,
    bunkerNormal,
    water,
    ice,
    surroundGround,
    dispose: () => {
      floor.dispose();
      floorNormal.dispose();
      floorRoughness.dispose();
      floorBump.dispose();
      road.dispose();
      roadNormal.dispose();
      elevatedTop.dispose();
      elevatedSide.dispose();
      elevatedNormal.dispose();
      bunkerTop.dispose();
      bunkerSide.dispose();
      bunkerNormal.dispose();
      water.dispose();
      ice.dispose();
      surroundGround.dispose();
    },
  };
}

export function createSharedTextures3D(maxAnisotropy: number): SharedTextures3D {
  const aniso = Math.min(16, Math.max(1, maxAnisotropy));
  const rand = seededRandom(9001);

  // High-res brushed armor steel for tanks/bridges (512px)
  const [stC, stCtx] = makeCanvas(512);
  stCtx.fillStyle = '#9aa8b8';
  stCtx.fillRect(0, 0, 512, 512);
  addOrganicMottling(stCtx, 512, rand, '#b8c4d2', '#708090', 38, 28, 95, 0.25);
  for (let i = 0; i < 650; i++) {
    stCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.065)';
    stCtx.fillRect(0, rand() * 512, 512, 1 + rand() * 2);
  }
  stCtx.strokeStyle = 'rgba(0,0,0,0.22)';
  stCtx.lineWidth = 4;
  stCtx.strokeRect(12, 12, 488, 488);
  stCtx.strokeStyle = 'rgba(255,255,255,0.16)';
  stCtx.lineWidth = 2;
  stCtx.strokeRect(16, 16, 480, 480);
  stCtx.fillStyle = 'rgba(15,23,42,0.38)';
  for (const [rx, ry] of [
    [36, 36], [476, 36], [36, 476], [476, 476],
    [36, 246], [476, 246], [36, 266], [476, 266],
  ]) {
    stCtx.beginPath();
    stCtx.arc(rx, ry, 5, 0, Math.PI * 2);
    stCtx.fill();
  }

  // Armor Height/Bump + Normal Map (512px)
  const [sbC, sbCtx] = makeCanvas(512);
  sbCtx.fillStyle = '#808080';
  sbCtx.fillRect(0, 0, 512, 512);
  sbCtx.strokeStyle = '#3c3c3c';
  sbCtx.lineWidth = 6;
  sbCtx.strokeRect(12, 12, 488, 488);
  sbCtx.beginPath();
  sbCtx.moveTo(0, 256);
  sbCtx.lineTo(512, 256);
  sbCtx.stroke();
  sbCtx.fillStyle = '#d8d8d8';
  for (const [rx, ry] of [
    [36, 36], [476, 36], [36, 476], [476, 476],
    [36, 246], [476, 246], [36, 266], [476, 266],
  ]) {
    sbCtx.beginPath();
    sbCtx.arc(rx, ry, 6.5, 0, Math.PI * 2);
    sbCtx.fill();
  }
  addFineGrain(sbCtx, 512, rand, 0.1, 2200);
  const steelNormalC = heightToNormalCanvas(sbC, 2.0);

  // Heavy tank caterpillar track tread texture (256px)
  const [trC, trCtx] = makeCanvas(256);
  trCtx.fillStyle = '#181c24';
  trCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    trCtx.fillStyle = '#2d3545';
    trCtx.fillRect(x + 4, 12, 20, 96);
    trCtx.fillRect(x + 4, 148, 20, 96);
    trCtx.fillStyle = '#64748b';
    trCtx.fillRect(x + 8, 16, 12, 8);
    trCtx.fillRect(x + 8, 232, 12, 8);
    trCtx.fillStyle = '#0f172a';
    trCtx.fillRect(x + 26, 0, 6, 256);
  }
  addFineGrain(trCtx, 256, rand, 0.08, 1000);

  // Weathered gunmetal side hull armor (512px)
  const [saC, saCtx] = makeCanvas(512);
  const saGrad = saCtx.createLinearGradient(0, 0, 0, 512);
  saGrad.addColorStop(0, '#626d78');
  saGrad.addColorStop(0.5, '#48525c');
  saGrad.addColorStop(1, '#293038');
  saCtx.fillStyle = saGrad;
  saCtx.fillRect(0, 0, 512, 512);
  for (const [px, pw] of [[32, 124], [192, 128], [356, 124]]) {
    saCtx.fillStyle = 'rgba(0,0,0,0.34)';
    saCtx.fillRect(px, 56, pw, 396);
    saCtx.fillStyle = '#384049';
    saCtx.fillRect(px + 10, 68, pw - 20, 372);
    saCtx.strokeStyle = 'rgba(203,213,225,0.28)';
    saCtx.lineWidth = 4;
    saCtx.strokeRect(px + 4, 60, pw - 8, 388);
    saCtx.fillStyle = 'rgba(255,255,255,0.08)';
    saCtx.fillRect(px + 22, 120, pw - 44, 16);
    saCtx.fillRect(px + 22, 368, pw - 44, 16);
    saCtx.fillStyle = 'rgba(226,232,240,0.38)';
    for (const [rx, ry] of [[px + 22, 86], [px + pw - 22, 86], [px + 22, 420], [px + pw - 22, 420]]) {
      saCtx.beginPath();
      saCtx.arc(rx, ry, 5, 0, Math.PI * 2);
      saCtx.fill();
    }
  }
  addFineGrain(saCtx, 512, rand, 0.08, 3200);

  // Rich Wood Crate (256px)
  const [wcC, wcCtx] = makeCanvas(256);
  wcCtx.fillStyle = '#8b4513';
  wcCtx.fillRect(0, 0, 256, 256);
  // Horizontal planks with wood grain variation
  for (let y = 0; y < 256; y += 42) {
    wcCtx.fillStyle = y % 84 === 0 ? '#9c5221' : '#7f3e12';
    wcCtx.fillRect(0, y, 256, 40);
    wcCtx.fillStyle = 'rgba(42,18,4,0.42)';
    wcCtx.fillRect(0, y + 40, 256, 2);
  }
  addOrganicMottling(wcCtx, 256, rand, '#b86b35', '#52260a', 24, 16, 48, 0.25);
  wcCtx.strokeStyle = '#4e270b';
  wcCtx.lineWidth = 22;
  wcCtx.strokeRect(11, 11, 234, 234);
  wcCtx.lineWidth = 14;
  wcCtx.beginPath();
  wcCtx.moveTo(22, 22);
  wcCtx.lineTo(234, 234);
  wcCtx.stroke();
  wcCtx.strokeStyle = 'rgba(255,214,165,0.22)';
  wcCtx.lineWidth = 3;
  wcCtx.strokeRect(22, 22, 212, 212);
  addFineGrain(wcCtx, 256, rand, 0.07, 1600);

  // Industrial Steel Supply Crate (256px)
  const [scC, scCtx] = makeCanvas(256);
  const scGrad = scCtx.createLinearGradient(0, 0, 256, 256);
  scGrad.addColorStop(0, '#64748b');
  scGrad.addColorStop(0.5, '#475569');
  scGrad.addColorStop(1, '#334155');
  scCtx.fillStyle = scGrad;
  scCtx.fillRect(0, 0, 256, 256);
  scCtx.strokeStyle = '#1e293b';
  scCtx.lineWidth = 18;
  scCtx.strokeRect(9, 9, 238, 238);
  scCtx.strokeStyle = 'rgba(226,232,240,0.25)';
  scCtx.lineWidth = 3;
  scCtx.strokeRect(22, 22, 212, 212);
  scCtx.fillStyle = '#f59e0b';
  scCtx.fillRect(36, 112, 184, 32);
  scCtx.fillStyle = '#0f172a';
  for (let x = 36; x < 220; x += 36) {
    scCtx.beginPath();
    scCtx.moveTo(x, 112); scCtx.lineTo(x + 18, 112);
    scCtx.lineTo(x + 8, 144); scCtx.lineTo(x - 10, 144);
    scCtx.closePath(); scCtx.fill();
  }
  addFineGrain(scCtx, 256, rand, 0.07, 1400);

  // Weathered Explosive Fuel Barrel (256px)
  const [ebC, ebCtx] = makeCanvas(256);
  const ebGrad = ebCtx.createLinearGradient(0, 0, 0, 256);
  ebGrad.addColorStop(0, '#dc2626');
  ebGrad.addColorStop(0.5, '#b91c1c');
  ebGrad.addColorStop(1, '#7f1d1d');
  ebCtx.fillStyle = ebGrad;
  ebCtx.fillRect(0, 0, 256, 256);
  ebCtx.fillStyle = '#facc15';
  ebCtx.fillRect(0, 92, 256, 68);
  ebCtx.fillStyle = '#18181b';
  for (let x = -24; x < 280; x += 48) {
    ebCtx.beginPath();
    ebCtx.moveTo(x, 92);
    ebCtx.lineTo(x + 24, 92);
    ebCtx.lineTo(x + 8, 160);
    ebCtx.lineTo(x - 16, 160);
    ebCtx.closePath();
    ebCtx.fill();
  }
  addFineGrain(ebCtx, 256, rand, 0.08, 1200);

  // Soft Contact Shadow decal
  const [shC, shCtx] = makeCanvas(128);
  const shGrad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.68)');
  shGrad.addColorStop(0.52, 'rgba(0,0,0,0.3)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);

  // Soft additive glow sprite
  const [glC, glCtx] = makeCanvas(128);
  const glGrad = glCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
  glGrad.addColorStop(0, 'rgba(255,255,255,1)');
  glGrad.addColorStop(0.28, 'rgba(255,255,255,0.52)');
  glGrad.addColorStop(0.65, 'rgba(255,255,255,0.14)');
  glGrad.addColorStop(1, 'rgba(255,255,255,0)');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 128, 128);

  // Organic multi-lobed volumetric smoke puff sprite (128px)
  const [smC, smCtx] = makeCanvas(128);
  const lobes: [number, number, number][] = [
    [64, 64, 42],
    [46, 56, 28],
    [82, 58, 30],
    [56, 78, 28],
    [76, 74, 24],
    [60, 44, 24],
  ];
  for (const [lx, ly, lr] of lobes) {
    const g = smCtx.createRadialGradient(lx, ly, lr * 0.1, lx, ly, lr);
    g.addColorStop(0, 'rgba(235,235,238,0.52)');
    g.addColorStop(0.55, 'rgba(155,160,168,0.28)');
    g.addColorStop(1, 'rgba(70,74,82,0)');
    smCtx.fillStyle = g;
    smCtx.beginPath();
    smCtx.arc(lx, ly, lr, 0, Math.PI * 2);
    smCtx.fill();
  }

  // Ordnance machined steel + hazard striping + panel seams + rivets + matching normal map (256px)
  const [ordC, ordCtx] = makeCanvas(256);
  const [ordHC, ordHCtx] = makeCanvas(256);
  const ordGrad = ordCtx.createLinearGradient(0, 0, 0, 256);
  ordGrad.addColorStop(0, '#d8e2ec');
  ordGrad.addColorStop(0.5, '#94a3b8');
  ordGrad.addColorStop(1, '#475569');
  ordCtx.fillStyle = ordGrad;
  ordCtx.fillRect(0, 0, 256, 256);
  ordHCtx.fillStyle = '#808080';
  ordHCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    ordCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)';
    ordCtx.fillRect(0, rand() * 256, 256, 1.5);
  }
  // Circumferential lock rings & caution chevron band
  for (const bandY of [42, 128, 198]) {
    ordCtx.fillStyle = 'rgba(15,23,42,0.5)';
    ordCtx.fillRect(0, bandY, 256, 5);
    ordCtx.fillStyle = 'rgba(248,250,252,0.3)';
    ordCtx.fillRect(0, bandY + 5, 256, 2);
    ordHCtx.fillStyle = '#404040';
    ordHCtx.fillRect(0, bandY, 256, 6);
  }
  ordCtx.fillStyle = '#facc15';
  ordCtx.fillRect(0, 74, 256, 26);
  ordCtx.fillStyle = '#18181b';
  for (let x = -32; x < 288; x += 32) {
    ordCtx.beginPath();
    ordCtx.moveTo(x, 74);
    ordCtx.lineTo(x + 16, 74);
    ordCtx.lineTo(x + 4, 100);
    ordCtx.lineTo(x - 12, 100);
    ordCtx.closePath();
    ordCtx.fill();
  }
  // Stenciled inspection rivets
  for (let rx = 16; rx < 256; rx += 32) {
    for (const ry of [58, 114, 184]) {
      ordCtx.fillStyle = 'rgba(15,23,42,0.55)';
      ordCtx.beginPath();
      ordCtx.arc(rx, ry, 3, 0, Math.PI * 2);
      ordCtx.fill();
      ordHCtx.fillStyle = '#d4d4d4';
      ordHCtx.beginPath();
      ordHCtx.arc(rx, ry, 3.5, 0, Math.PI * 2);
      ordHCtx.fill();
    }
  }
  addFineGrain(ordHCtx, 256, rand, 0.08, 900);
  const ordnanceNormalC = heightToNormalCanvas(ordHC, 2.2);

  // Fractured Rubble / Cracked Masonry + Soot & Mineral Relief (256px)
  const [rbC, rbCtx] = makeCanvas(256);
  const [rbHC, rbHCtx] = makeCanvas(256);
  rbCtx.fillStyle = '#b4bcc6';
  rbCtx.fillRect(0, 0, 256, 256);
  rbHCtx.fillStyle = '#828282';
  rbHCtx.fillRect(0, 0, 256, 256);
  addOrganicMottling(rbCtx, 256, rand, '#d6dde6', '#6b7280', 46, 16, 56, 0.34);
  addOrganicMottling(rbHCtx, 256, rand, '#bababa', '#4e4e4e', 38, 14, 52, 0.36);
  // Jagged fracture seams & scorched edges
  for (let i = 0; i < 18; i++) {
    let cx = rand() * 256;
    let cy = rand() * 256;
    rbCtx.strokeStyle = i % 3 === 0 ? 'rgba(15,23,42,0.48)' : 'rgba(30,41,59,0.34)';
    rbCtx.lineWidth = 1.6 + rand() * 1.8;
    rbHCtx.strokeStyle = '#242424';
    rbHCtx.lineWidth = 2.6;
    rbCtx.beginPath();
    rbHCtx.beginPath();
    rbCtx.moveTo(cx, cy);
    rbHCtx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (rand() - 0.5) * 58;
      cy += (rand() - 0.5) * 58;
      rbCtx.lineTo(cx, cy);
      rbHCtx.lineTo(cx, cy);
    }
    rbCtx.stroke();
    rbHCtx.stroke();
  }
  // Mineral aggregate grit
  for (let i = 0; i < 120; i++) {
    const gx = rand() * 256;
    const gy = rand() * 256;
    const gr = 1 + rand() * 2.5;
    rbCtx.fillStyle = rand() > 0.5 ? 'rgba(241,245,249,0.28)' : 'rgba(15,23,42,0.32)';
    rbCtx.beginPath();
    rbCtx.arc(gx, gy, gr, 0, Math.PI * 2);
    rbCtx.fill();
    rbHCtx.fillStyle = rand() > 0.5 ? '#cbcbcb' : '#4a4a4a';
    rbHCtx.beginPath();
    rbHCtx.arc(gx, gy, gr, 0, Math.PI * 2);
    rbHCtx.fill();
  }
  addFineGrain(rbCtx, 256, rand, 0.08, 1800);
  const rubbleNormalC = heightToNormalCanvas(rbHC, 2.6);

  // Sheared Armor Shrapnel Plate texture (256px): chipped paint, scorched edges, weld seams, rivets
  const [spC, spCtx] = makeCanvas(256);
  const spGrad = spCtx.createLinearGradient(0, 0, 256, 256);
  spGrad.addColorStop(0, '#cbd5e1');
  spGrad.addColorStop(0.55, '#94a3b8');
  spGrad.addColorStop(1, '#475569');
  spCtx.fillStyle = spGrad;
  spCtx.fillRect(0, 0, 256, 256);
  addOrganicMottling(spCtx, 256, rand, '#e2e8f0', '#1e293b', 28, 16, 54, 0.3);
  // Scorch marks near edges
  const scorchG = spCtx.createRadialGradient(128, 128, 46, 128, 128, 150);
  scorchG.addColorStop(0, 'rgba(0,0,0,0)');
  scorchG.addColorStop(0.75, 'rgba(15,23,42,0.28)');
  scorchG.addColorStop(1, 'rgba(9,11,16,0.68)');
  spCtx.fillStyle = scorchG;
  spCtx.fillRect(0, 0, 256, 256);
  // Metallic scratches & weld ridge
  for (let i = 0; i < 36; i++) {
    const sx = rand() * 256;
    const sy = rand() * 256;
    const ang = rand() * Math.PI;
    const len = 14 + rand() * 44;
    spCtx.strokeStyle = rand() > 0.45 ? 'rgba(255,255,255,0.34)' : 'rgba(15,23,42,0.4)';
    spCtx.lineWidth = 1.2 + rand() * 1.4;
    spCtx.beginPath();
    spCtx.moveTo(sx, sy);
    spCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    spCtx.stroke();
  }
  spCtx.strokeStyle = 'rgba(15,23,42,0.45)';
  spCtx.lineWidth = 5;
  spCtx.strokeRect(18, 18, 220, 220);
  for (const [rx, ry] of [[34, 34], [222, 34], [34, 222], [222, 222], [128, 34], [128, 222]]) {
    spCtx.fillStyle = '#0f172a';
    spCtx.beginPath();
    spCtx.arc(rx, ry, 5, 0, Math.PI * 2);
    spCtx.fill();
    spCtx.fillStyle = '#e2e8f0';
    spCtx.beginPath();
    spCtx.arc(rx - 1, ry - 1, 2.2, 0, Math.PI * 2);
    spCtx.fill();
  }

  // Tapered Aerodynamic Projectile Trail Sprite (256x64, +X is nose/front, -X is wispy tail)
  const trCanvas = document.createElement('canvas');
  trCanvas.width = 256;
  trCanvas.height = 64;
  const trSpriteCtx = trCanvas.getContext('2d')!;
  trSpriteCtx.clearRect(0, 0, 256, 64);
  const trLenG = trSpriteCtx.createLinearGradient(0, 32, 256, 32);
  trLenG.addColorStop(0.0, 'rgba(255,255,255,0)');
  trLenG.addColorStop(0.32, 'rgba(255,255,255,0.28)');
  trLenG.addColorStop(0.74, 'rgba(255,255,255,0.85)');
  trLenG.addColorStop(0.94, 'rgba(255,255,255,1.0)');
  trLenG.addColorStop(1.0, 'rgba(255,255,255,0)');
  trSpriteCtx.fillStyle = trLenG;
  trSpriteCtx.fillRect(0, 0, 256, 64);
  trSpriteCtx.globalCompositeOperation = 'destination-in';
  const trRadG = trSpriteCtx.createRadialGradient(204, 32, 2, 168, 32, 132);
  trRadG.addColorStop(0, 'rgba(255,255,255,1)');
  trRadG.addColorStop(0.45, 'rgba(255,255,255,0.72)');
  trRadG.addColorStop(1, 'rgba(255,255,255,0)');
  trSpriteCtx.fillStyle = trRadG;
  trSpriteCtx.beginPath();
  trSpriteCtx.ellipse(140, 32, 135, 28, 0, 0, Math.PI * 2);
  trSpriteCtx.fill();
  trSpriteCtx.globalCompositeOperation = 'source-over';
  // Hot narrow plasma spine down center
  const coreG = trSpriteCtx.createLinearGradient(54, 32, 246, 32);
  coreG.addColorStop(0, 'rgba(255,255,255,0)');
  coreG.addColorStop(0.75, 'rgba(255,255,255,0.92)');
  coreG.addColorStop(1, 'rgba(255,255,255,0)');
  trSpriteCtx.fillStyle = coreG;
  trSpriteCtx.beginPath();
  trSpriteCtx.ellipse(172, 32, 82, 8, 0, 0, Math.PI * 2);
  trSpriteCtx.fill();

  // Comet Spark Streak Sprite (128x64, +X is hot comet tip)
  const spkCanvas = document.createElement('canvas');
  spkCanvas.width = 128;
  spkCanvas.height = 64;
  const spkCtx = spkCanvas.getContext('2d')!;
  spkCtx.clearRect(0, 0, 128, 64);
  const spkG = spkCtx.createLinearGradient(6, 32, 126, 32);
  spkG.addColorStop(0, 'rgba(255,255,255,0)');
  spkG.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  spkG.addColorStop(0.88, 'rgba(255,255,255,1.0)');
  spkG.addColorStop(1, 'rgba(255,255,255,0)');
  spkCtx.fillStyle = spkG;
  spkCtx.beginPath();
  spkCtx.moveTo(4, 32);
  spkCtx.quadraticCurveTo(92, 12, 124, 32);
  spkCtx.quadraticCurveTo(92, 52, 4, 32);
  spkCtx.closePath();
  spkCtx.fill();
  const spkHead = spkCtx.createRadialGradient(104, 32, 1, 104, 32, 18);
  spkHead.addColorStop(0, 'rgba(255,255,255,1)');
  spkHead.addColorStop(0.4, 'rgba(255,255,255,0.8)');
  spkHead.addColorStop(1, 'rgba(255,255,255,0)');
  spkCtx.fillStyle = spkHead;
  spkCtx.beginPath();
  spkCtx.arc(104, 32, 18, 0, Math.PI * 2);
  spkCtx.fill();

  // Multi-tongue Combustion Flame Orb Sprite (128x128)
  const [flC, flCtx] = makeCanvas(128);
  flCtx.clearRect(0, 0, 128, 128);
  for (let t = 0; t < 7; t++) {
    const ang = (Math.PI * 2 * t) / 7 + 0.2;
    const tx = 64 + Math.cos(ang) * 22;
    const ty = 64 + Math.sin(ang) * 22;
    const fg = flCtx.createRadialGradient(tx, ty, 3, tx, ty, 36);
    fg.addColorStop(0, 'rgba(255,244,180,0.88)');
    fg.addColorStop(0.45, 'rgba(249,115,22,0.7)');
    fg.addColorStop(0.85, 'rgba(185,28,28,0.28)');
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    flCtx.fillStyle = fg;
    flCtx.beginPath();
    flCtx.arc(tx, ty, 36, 0, Math.PI * 2);
    flCtx.fill();
  }
  const fCore = flCtx.createRadialGradient(64, 64, 2, 64, 64, 42);
  fCore.addColorStop(0, 'rgba(255,255,245,1)');
  fCore.addColorStop(0.32, 'rgba(254,240,138,0.95)');
  fCore.addColorStop(0.7, 'rgba(234,88,12,0.45)');
  fCore.addColorStop(1, 'rgba(0,0,0,0)');
  flCtx.fillStyle = fCore;
  flCtx.beginPath();
  flCtx.arc(64, 64, 42, 0, Math.PI * 2);
  flCtx.fill();

  const steelPlate = configureTexture(stC, true, aniso);
  const steelBump = configureTexture(sbC, false, aniso);
  const steelNormal = configureTexture(steelNormalC, false, aniso);
  const trackTread = configureTexture(trC, true, aniso, 2, 1);
  const sideArmor = configureTexture(saC, true, aniso);
  const woodCrate = configureTexture(wcC, true, aniso);
  const steelCrate = configureTexture(scC, true, aniso);
  const explosiveBarrel = configureTexture(ebC, true, aniso);
  const ordnanceMap = configureTexture(ordC, true, aniso);
  const ordnanceNormal = configureTexture(ordnanceNormalC, false, aniso);
  const rubbleMap = configureTexture(rbC, true, aniso);
  const rubbleNormal = configureTexture(rubbleNormalC, false, aniso);
  const shrapnelMap = configureTexture(spC, true, aniso);

  const contactShadow = new THREE.CanvasTexture(shC);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  const softGlow = new THREE.CanvasTexture(glC);
  softGlow.colorSpace = THREE.SRGBColorSpace;
  const smokePuff = new THREE.CanvasTexture(smC);
  smokePuff.colorSpace = THREE.SRGBColorSpace;
  const trailStreakTex = new THREE.CanvasTexture(trCanvas);
  trailStreakTex.colorSpace = THREE.SRGBColorSpace;
  const sparkStreakTex = new THREE.CanvasTexture(spkCanvas);
  sparkStreakTex.colorSpace = THREE.SRGBColorSpace;
  const flameOrbTex = new THREE.CanvasTexture(flC);
  flameOrbTex.colorSpace = THREE.SRGBColorSpace;

  return {
    steelPlate,
    steelBump,
    steelNormal,
    trackTread,
    sideArmor,
    woodCrate,
    steelCrate,
    explosiveBarrel,
    contactShadow,
    softGlow,
    smokePuff,
    ordnanceMap,
    ordnanceNormal,
    rubbleMap,
    rubbleNormal,
    shrapnelMap,
    trailStreakTex,
    sparkStreakTex,
    flameOrbTex,
    dispose: () => {
      steelPlate.dispose();
      steelBump.dispose();
      steelNormal.dispose();
      trackTread.dispose();
      sideArmor.dispose();
      woodCrate.dispose();
      steelCrate.dispose();
      explosiveBarrel.dispose();
      contactShadow.dispose();
      softGlow.dispose();
      smokePuff.dispose();
      ordnanceMap.dispose();
      ordnanceNormal.dispose();
      rubbleMap.dispose();
      rubbleNormal.dispose();
      shrapnelMap.dispose();
      trailStreakTex.dispose();
      sparkStreakTex.dispose();
      flameOrbTex.dispose();
    },
  };
}
