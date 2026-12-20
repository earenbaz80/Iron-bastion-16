import { AirStrikeCraftId } from '../types/game';

export interface AirStrikeSpec {
  id: AirStrikeCraftId;
  name: string;
  crop: { x: number; y: number; w: number; h: number };
  drawW: number;
  drawH: number;
  speed: number;
  salvoCount: number;
  salvoSpacing: number;
  bombDamage: number;
  blastRadius: number;
  isHelicopter: boolean;
  accentColor: string;
}

export const AIR_STRIKE_SHEET_PATH = '/assets/aistudio/19e2f3db848b37052530be0a41e8734c_f3cb7cd0.jpg';

/**
 * Exact aircraft coordinates extracted from the user's "PLANE BOX 2" sprite sheet (700x1146, all nose-up).
 * Fleet order alternates jets, heavy bombers, gunships, prop bombers, and attack helicopters.
 */
export const AIR_STRIKE_FLEET: AirStrikeSpec[] = [
  {
    id: 'jet_camo',
    name: 'Caza Camuflado',
    crop: { x: 78, y: 60, w: 114, h: 196 },
    drawW: 54,
    drawH: 88,
    speed: 440,
    salvoCount: 4,
    salvoSpacing: 46,
    bombDamage: 88,
    blastRadius: 68,
    isHelicopter: false,
    accentColor: '#F59E0B',
  },
  {
    id: 'a10_green',
    name: 'Cañonero A-10',
    crop: { x: 318, y: 571, w: 248, h: 190 },
    drawW: 94,
    drawH: 74,
    speed: 350,
    salvoCount: 5,
    salvoSpacing: 38,
    bombDamage: 74,
    blastRadius: 64,
    isHelicopter: false,
    accentColor: '#84CC16',
  },
  {
    id: 'bomber_black',
    name: 'Bombardero Pesado',
    crop: { x: 194, y: 303, w: 302, h: 190 },
    drawW: 118,
    drawH: 76,
    speed: 295,
    salvoCount: 6,
    salvoSpacing: 42,
    bombDamage: 92,
    blastRadius: 76,
    isHelicopter: false,
    accentColor: '#EF4444',
  },
  {
    id: 'heli_gray',
    name: 'Helicóptero Acero',
    crop: { x: 52, y: 721, w: 112, h: 214 },
    drawW: 48,
    drawH: 92,
    speed: 255,
    salvoCount: 5,
    salvoSpacing: 34,
    bombDamage: 70,
    blastRadius: 62,
    isHelicopter: true,
    accentColor: '#38BDF8',
  },
  {
    id: 'jet_stealth',
    name: 'Interceptor Furtivo',
    crop: { x: 502, y: 108, w: 114, h: 187 },
    drawW: 54,
    drawH: 86,
    speed: 475,
    salvoCount: 3,
    salvoSpacing: 52,
    bombDamage: 112,
    blastRadius: 74,
    isHelicopter: false,
    accentColor: '#F43F5E',
  },
  {
    id: 'bomber_camo',
    name: 'Bombardero Táctico',
    crop: { x: 36, y: 316, w: 196, h: 176 },
    drawW: 84,
    drawH: 76,
    speed: 335,
    salvoCount: 5,
    salvoSpacing: 44,
    bombDamage: 82,
    blastRadius: 70,
    isHelicopter: false,
    accentColor: '#EAB308',
  },
  {
    id: 'prop_desert',
    name: 'Bimotor Duna',
    crop: { x: 429, y: 379, w: 237, h: 186 },
    drawW: 96,
    drawH: 76,
    speed: 315,
    salvoCount: 5,
    salvoSpacing: 40,
    bombDamage: 78,
    blastRadius: 68,
    isHelicopter: false,
    accentColor: '#FB923C',
  },
  {
    id: 'plane_blue',
    name: 'Escuadrón Cobalto',
    crop: { x: 120, y: 515, w: 226, h: 171 },
    drawW: 92,
    drawH: 70,
    speed: 375,
    salvoCount: 4,
    salvoSpacing: 44,
    bombDamage: 85,
    blastRadius: 68,
    isHelicopter: false,
    accentColor: '#60A5FA',
  },
  {
    id: 'heli_sand',
    name: 'Helicóptero Escorpión',
    crop: { x: 502, y: 721, w: 134, h: 222 },
    drawW: 54,
    drawH: 92,
    speed: 260,
    salvoCount: 5,
    salvoSpacing: 36,
    bombDamage: 72,
    blastRadius: 64,
    isHelicopter: true,
    accentColor: '#FBBF24',
  },
  {
    id: 'biplane_yellow',
    name: 'Biplano Asalto',
    crop: { x: 238, y: 84, w: 218, h: 178 },
    drawW: 88,
    drawH: 72,
    speed: 300,
    salvoCount: 4,
    salvoSpacing: 42,
    bombDamage: 84,
    blastRadius: 68,
    isHelicopter: false,
    accentColor: '#FDE047',
  },
];

let sheetImg: HTMLImageElement | null = null;
let loadStarted = false;
let sheetReady = false;

const spriteCache = new Map<AirStrikeCraftId, HTMLCanvasElement>();
const shadowCache = new Map<AirStrikeCraftId, HTMLCanvasElement>();

function isBackgroundOrShadowPixel(r: number, g: number, b: number): boolean {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  // Matches the neutral olive-gray slate backdrop & baked drop-shadow while stopping on dark outlines (< 54)
  return maxC > 54 && maxC - minC < 30;
}

/**
 * Extracts a clean transparent aircraft sprite using border BFS flood-fill + largest-component isolation
 * so neutral backgrounds, baked drop shadows, and adjacent crop-corner wingtips are cleanly stripped.
 */
function extractAircraftCanvas(
  img: HTMLImageElement,
  crop: { x: number; y: number; w: number; h: number }
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;

  const work = document.createElement('canvas');
  work.width = crop.w;
  work.height = crop.h;
  const wCtx = work.getContext('2d');
  if (!wCtx) return null;

  wCtx.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h);
  const imgData = wCtx.getImageData(0, 0, crop.w, crop.h);
  const data = imgData.data;
  const total = crop.w * crop.h;

  // 1. Border flood-fill to mark neutral background & soft shadow
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (idx: number) => {
    if (isBg[idx]) return;
    const off = idx * 4;
    if (isBackgroundOrShadowPixel(data[off], data[off + 1], data[off + 2])) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < crop.w; x++) {
    trySeed(x);
    trySeed((crop.h - 1) * crop.w + x);
  }
  for (let y = 0; y < crop.h; y++) {
    trySeed(y * crop.w);
    trySeed(y * crop.w + (crop.w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const cx = idx % crop.w;
    const cy = (idx - cx) / crop.w;

    if (cx > 0) trySeed(idx - 1);
    if (cx < crop.w - 1) trySeed(idx + 1);
    if (cy > 0) trySeed(idx - crop.w);
    if (cy < crop.h - 1) trySeed(idx + crop.w);
  }

  // 2. Keep only the largest 4-connected opaque component (eliminates neighbor crop corners)
  const visited = new Uint8Array(total);
  let bestPixels: number[] = [];

  for (let i = 0; i < total; i++) {
    if (isBg[i] || visited[i]) continue;
    const comp: number[] = [];
    let qh = 0;
    let qt = 0;
    visited[i] = 1;
    queue[qt++] = i;

    while (qh < qt) {
      const idx = queue[qh++];
      comp.push(idx);
      const cx = idx % crop.w;
      const cy = (idx - cx) / crop.w;

      if (cx > 0) {
        const n = idx - 1;
        if (!isBg[n] && !visited[n]) {
          visited[n] = 1;
          queue[qt++] = n;
        }
      }
      if (cx < crop.w - 1) {
        const n = idx + 1;
        if (!isBg[n] && !visited[n]) {
          visited[n] = 1;
          queue[qt++] = n;
        }
      }
      if (cy > 0) {
        const n = idx - crop.w;
        if (!isBg[n] && !visited[n]) {
          visited[n] = 1;
          queue[qt++] = n;
        }
      }
      if (cy < crop.h - 1) {
        const n = idx + crop.w;
        if (!isBg[n] && !visited[n]) {
          visited[n] = 1;
          queue[qt++] = n;
        }
      }
    }

    if (comp.length > bestPixels.length) {
      bestPixels = comp;
    }
  }

  if (bestPixels.length === 0) return null;

  const keepMask = new Uint8Array(total);
  let minX = crop.w;
  let maxX = 0;
  let minY = crop.h;
  let maxY = 0;

  for (const idx of bestPixels) {
    keepMask[idx] = 1;
    const cx = idx % crop.w;
    const cy = (idx - cx) / crop.w;
    if (cx < minX) minX = cx;
    if (cx > maxX) maxX = cx;
    if (cy < minY) minY = cy;
    if (cy > maxY) maxY = cy;
  }

  for (let i = 0; i < total; i++) {
    const off = i * 4;
    if (!keepMask[i]) {
      data[off + 3] = 0;
    } else {
      data[off + 3] = 255;
    }
  }

  wCtx.putImageData(imgData, 0, 0);

  // 3. Trim tightly to aircraft bounding box so rotation pivot matches true center
  const tw = Math.max(1, maxX - minX + 1);
  const th = Math.max(1, maxY - minY + 1);
  const trimmed = document.createElement('canvas');
  trimmed.width = tw;
  trimmed.height = th;
  const tCtx = trimmed.getContext('2d');
  if (!tCtx) return work;
  tCtx.drawImage(work, minX, minY, tw, th, 0, 0, tw, th);
  return trimmed;
}

function buildShadowCanvas(sprite: HTMLCanvasElement): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const off = document.createElement('canvas');
  off.width = sprite.width;
  off.height = sprite.height;
  const ctx = off.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(sprite, 0, 0);
  const imgData = ctx.getImageData(0, 0, off.width, off.height);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 20) {
      data[i] = 6;
      data[i + 1] = 9;
      data[i + 2] = 14;
      data[i + 3] = 255;
    } else {
      data[i + 3] = 0;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return off;
}

export function initAirstrikeAssets(): void {
  if (loadStarted || typeof Image === 'undefined') return;
  loadStarted = true;
  const img = new Image();
  img.onload = () => {
    sheetImg = img;
    sheetReady = true;
    for (const spec of AIR_STRIKE_FLEET) {
      const extracted = extractAircraftCanvas(img, spec.crop);
      if (extracted) {
        spriteCache.set(spec.id, extracted);
        const shadow = buildShadowCanvas(extracted);
        if (shadow) shadowCache.set(spec.id, shadow);
      }
    }
  };
  img.onerror = () => {
    sheetReady = false;
  };
  img.src = AIR_STRIKE_SHEET_PATH;
}

export function getAirstrikeSprite(id: AirStrikeCraftId): HTMLCanvasElement | null {
  initAirstrikeAssets();
  if (!sheetReady || !sheetImg) return null;
  return spriteCache.get(id) ?? null;
}

export function getAirstrikeShadow(id: AirStrikeCraftId): HTMLCanvasElement | null {
  initAirstrikeAssets();
  if (!sheetReady || !sheetImg) return null;
  return shadowCache.get(id) ?? null;
}
