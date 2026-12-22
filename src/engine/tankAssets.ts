import { ChassisType, TurretType } from '../types/game';

export type TankSpriteId =
  | 'hull_scout'
  | 'hull_assault'
  | 'hull_heavy'
  | 'turret_precision'
  | 'turret_rotary'
  | 'tracks_0'
  | 'tracks_1'
  | 'tracks_2'
  | 'muzzle_0'
  | 'muzzle_1'
  | 'muzzle_2';

export interface SpriteAnchorSpec {
  /** Normalized X (0..1) of turret ring center on hull */
  ringX: number;
  /** Normalized Y (0..1) of turret ring center on hull */
  ringY: number;
  /** Draw width & height in world units (before scale) */
  drawW: number;
  drawH: number;
}

export interface TurretAnchorSpec {
  /** Normalized X (0..1) of turret rotation pivot */
  pivotX: number;
  /** Normalized Y (0..1) of turret rotation pivot */
  pivotY: number;
  drawW: number;
  drawH: number;
}

export const HULL_SPECS: Record<ChassisType, SpriteAnchorSpec> = {
  scout: { ringX: 0.484, ringY: 0.581, drawW: 28, drawH: 41 },
  assault: { ringX: 0.493, ringY: 0.510, drawW: 30, drawH: 42 },
  heavy: { ringX: 0.493, ringY: 0.442, drawW: 34, drawH: 46 },
  engineer: { ringX: 0.493, ringY: 0.510, drawW: 30, drawH: 42 },
};

export const TURRET_SPRITE_SPECS: Record<TurretType, TurretAnchorSpec> = {
  precision: { pivotX: 0.492, pivotY: 0.779, drawW: 16, drawH: 40 },
  rotary: { pivotX: 0.491, pivotY: 0.766, drawW: 18, drawH: 38 },
  railgun: { pivotX: 0.492, pivotY: 0.779, drawW: 16, drawH: 40 },
  mortar: { pivotX: 0.491, pivotY: 0.766, drawW: 18, drawH: 38 },
  flamer: { pivotX: 0.491, pivotY: 0.766, drawW: 18, drawH: 38 },
  arc: { pivotX: 0.492, pivotY: 0.779, drawW: 16, drawH: 40 },
  laser: { pivotX: 0.492, pivotY: 0.779, drawW: 16, drawH: 40 },
};

const SPRITE_PATHS: Record<TankSpriteId, string> = {
  hull_scout: '/assets/tanks/hull_scout_yellow.png',
  hull_assault: '/assets/tanks/hull_assault_yellow.png',
  hull_heavy: '/assets/tanks/hull_heavy_yellow.png',
  turret_precision: '/assets/tanks/turret_angular_yellow.png',
  turret_rotary: '/assets/tanks/turret_round_yellow.png',
  tracks_0: '/assets/tanks/tracks_0.png',
  tracks_1: '/assets/tanks/tracks_1.png',
  tracks_2: '/assets/tanks/tracks_2.png',
  muzzle_0: '/assets/tanks/muzzle_0.png',
  muzzle_1: '/assets/tanks/muzzle_1.png',
  muzzle_2: '/assets/tanks/muzzle_2.png',
};

const images: Partial<Record<TankSpriteId, HTMLImageElement>> = {};
const loadedFlags: Partial<Record<TankSpriteId, boolean>> = {};
const recolorCache = new Map<string, HTMLCanvasElement>();
const loadListeners = new Set<() => void>();
let initStarted = false;

function notifyLoaded(): void {
  loadListeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore listener errors
    }
  });
}

export function initTankAssets(): void {
  if (initStarted || typeof Image === 'undefined') return;
  initStarted = true;

  (Object.keys(SPRITE_PATHS) as TankSpriteId[]).forEach((id) => {
    const img = new Image();
    img.onload = () => {
      loadedFlags[id] = true;
      notifyLoaded();
    };
    img.onerror = () => {
      loadedFlags[id] = false;
    };
    img.src = SPRITE_PATHS[id];
    images[id] = img;
  });
}

export function onTankAssetsLoaded(cb: () => void): () => void {
  initTankAssets();
  loadListeners.add(cb);
  return () => {
    loadListeners.delete(cb);
  };
}

export function areCoreTankSpritesReady(): boolean {
  initTankAssets();
  return Boolean(
    loadedFlags.hull_scout &&
      loadedFlags.hull_assault &&
      loadedFlags.hull_heavy &&
      loadedFlags.turret_precision &&
      loadedFlags.turret_rotary &&
      loadedFlags.tracks_0 &&
      loadedFlags.tracks_1 &&
      loadedFlags.tracks_2
  );
}

export function getRawTankSprite(id: TankSpriteId): HTMLImageElement | null {
  initTankAssets();
  if (!loadedFlags[id]) return null;
  return images[id] ?? null;
}

export interface SpriteTintPalette {
  key: string;
  deep: string;
  secondary: string;
  primary: string;
  highlight: string;
  accent: string;
  trim: string;
  pattern:
    | 'solid'
    | 'camo'
    | 'stripes'
    | 'stealth'
    | 'grid'
    | 'royal'
    | 'urban_splinter'
    | 'urban_digital'
    | 'desert_dune'
    | 'desert_digital'
    | 'forest_tiger'
    | 'forest_m81';
  flashHit?: boolean;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function sampleFourStopRamp(
  ramp: [[number, number, number], [number, number, number], [number, number, number], [number, number, number]],
  t: number
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < 0.34) {
    const k = clamped / 0.34;
    return [lerp(ramp[0][0], ramp[1][0], k), lerp(ramp[0][1], ramp[1][1], k), lerp(ramp[0][2], ramp[1][2], k)];
  }
  if (clamped < 0.72) {
    const k = (clamped - 0.34) / 0.38;
    return [lerp(ramp[1][0], ramp[2][0], k), lerp(ramp[1][1], ramp[2][1], k), lerp(ramp[1][2], ramp[2][2], k)];
  }
  const k = (clamped - 0.72) / 0.28;
  return [lerp(ramp[2][0], ramp[3][0], k), lerp(ramp[2][1], ramp[3][1], k), lerp(ramp[2][2], ramp[3][2], k)];
}

/**
 * Returns an offscreen canvas with the yellow-master sprite recolored cleanly
 * to the player's camo/skin/enemy palette while preserving crisp outlines,
 * white stencil markings, steel tracks, and specular highlights.
 */
export function getTintedTankSprite(
  id: TankSpriteId,
  pal: SpriteTintPalette
): HTMLCanvasElement | null {
  const img = getRawTankSprite(id);
  if (!img || typeof document === 'undefined') return null;

  const cacheKey = `${id}::${pal.key}::${pal.flashHit ? 'hit' : 'std'}`;
  const cached = recolorCache.get(cacheKey);
  if (cached) return cached;

  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  if (pal.flashHit) {
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 32) {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    recolorCache.set(cacheKey, off);
    return off;
  }

  const deepRgb = hexToRgb(pal.deep);
  const secRgb = hexToRgb(pal.secondary);
  const priRgb = hexToRgb(pal.primary);
  const hiRgb = hexToRgb(pal.highlight);
  const accRgb = hexToRgb(pal.accent);
  const trimRgb = hexToRgb(pal.trim);
  const ramp: [[number, number, number], [number, number, number], [number, number, number], [number, number, number]] = [
    deepRgb,
    secRgb,
    priRgb,
    hiRgb,
  ];

  const isHull = id.startsWith('hull_');

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const a = data[idx + 3];
      if (a < 24) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Preserve dark outlines, dark turret well, and white markings
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      // Yellow-gold painted metal signature: R & G significantly higher than B
      const warmth = Math.min(r, g) - b;
      // Ignore pure dark pixels (< 48) and near-neutral gray/white pixels
      if (warmth <= 14 || maxC < 52 || (maxC - minC < 22 && lum > 0.72)) {
        continue;
      }

      const armorWeight = Math.max(0, Math.min(1, (warmth - 14) / 34));
      // Normalize yellow armor luminance (~0.24 shadow .. 0.88 highlight)
      const shadeT = Math.max(0, Math.min(1, (lum - 0.24) / 0.62));
      let [nr, ng, nb] = sampleFourStopRamp(ramp, shadeT);

      // Apply tactical skin & real camo patterns strictly on armor surfaces
      const isCamoPattern =
        pal.pattern === 'urban_splinter' ||
        pal.pattern === 'urban_digital' ||
        pal.pattern === 'desert_dune' ||
        pal.pattern === 'desert_digital' ||
        pal.pattern === 'forest_tiger' ||
        pal.pattern === 'forest_m81';
      if ((isHull || isCamoPattern) && armorWeight > 0.55) {
        const nx = x / w;
        const ny = y / h;
        if (pal.pattern === 'camo') {
          const wave = Math.sin(nx * 14 + ny * 9) + Math.cos(nx * 7 - ny * 13);
          if (wave > 0.65) {
            nr = lerp(nr, accRgb[0], 0.55);
            ng = lerp(ng, accRgb[1], 0.55);
            nb = lerp(nb, accRgb[2], 0.55);
          } else if (wave < -0.75) {
            nr = lerp(nr, deepRgb[0], 0.6);
            ng = lerp(ng, deepRgb[1], 0.6);
            nb = lerp(nb, deepRgb[2], 0.6);
          }
        } else if (pal.pattern === 'urban_splinter') {
          const shardA = (nx * 4.2 + ny * 2.1) % 1;
          const shardB = (nx * 1.9 - ny * 4.7 + 10) % 1;
          if (shardA + shardB < 0.72) {
            nr = lerp(nr, deepRgb[0], 0.78);
            ng = lerp(ng, deepRgb[1], 0.78);
            nb = lerp(nb, deepRgb[2], 0.78);
          } else if (shardA > 0.68 && shardB > 0.42) {
            nr = lerp(nr, hiRgb[0], 0.72);
            ng = lerp(ng, hiRgb[1], 0.72);
            nb = lerp(nb, hiRgb[2], 0.72);
          }
        } else if (pal.pattern === 'urban_digital' || pal.pattern === 'desert_digital') {
          const cellX = Math.floor(x / 5);
          const cellY = Math.floor(y / 5);
          const hash = Math.abs(Math.sin(cellX * 12.9898 + cellY * 78.233) * 43758.5453) % 1;
          if (hash < 0.28) {
            nr = lerp(nr, deepRgb[0], 0.78);
            ng = lerp(ng, deepRgb[1], 0.78);
            nb = lerp(nb, deepRgb[2], 0.78);
          } else if (hash > 0.72) {
            nr = lerp(nr, hiRgb[0], 0.72);
            ng = lerp(ng, hiRgb[1], 0.72);
            nb = lerp(nb, hiRgb[2], 0.72);
          }
        } else if (pal.pattern === 'desert_dune') {
          const ridge = Math.sin(ny * 20 + Math.sin(nx * 10) * 1.4);
          if (ridge > 0.42) {
            nr = lerp(nr, hiRgb[0], 0.68);
            ng = lerp(ng, hiRgb[1], 0.68);
            nb = lerp(nb, hiRgb[2], 0.68);
          } else if (ridge < -0.42) {
            nr = lerp(nr, secRgb[0], 0.72);
            ng = lerp(ng, secRgb[1], 0.72);
            nb = lerp(nb, secRgb[2], 0.72);
          }
        } else if (pal.pattern === 'forest_tiger') {
          const stripe = Math.sin((ny * 24 + nx * 10) + Math.sin(nx * 16) * 1.15);
          if (stripe > 0.55) {
            nr = lerp(nr, deepRgb[0], 0.85);
            ng = lerp(ng, deepRgb[1], 0.85);
            nb = lerp(nb, deepRgb[2], 0.85);
          } else if (stripe < -0.62) {
            nr = lerp(nr, hiRgb[0], 0.55);
            ng = lerp(ng, hiRgb[1], 0.55);
            nb = lerp(nb, hiRgb[2], 0.55);
          }
        } else if (pal.pattern === 'forest_m81') {
          const b1 = Math.sin(nx * 13 + ny * 7) + Math.cos(nx * 6 - ny * 11);
          const b2 = Math.cos(nx * 9 + ny * 14);
          if (b1 > 0.72) {
            nr = lerp(nr, deepRgb[0], 0.82);
            ng = lerp(ng, deepRgb[1], 0.82);
            nb = lerp(nb, deepRgb[2], 0.82);
          } else if (b2 > 0.58) {
            nr = lerp(nr, hiRgb[0], 0.62);
            ng = lerp(ng, hiRgb[1], 0.62);
            nb = lerp(nb, hiRgb[2], 0.62);
          } else if (b1 < -0.78) {
            nr = lerp(nr, secRgb[0], 0.75);
            ng = lerp(ng, secRgb[1], 0.75);
            nb = lerp(nb, secRgb[2], 0.75);
          }
        } else if (pal.pattern === 'stripes') {
          // Twin racing stripes along sides
          if ((nx > 0.22 && nx < 0.29) || (nx > 0.71 && nx < 0.78)) {
            nr = lerp(nr, accRgb[0], 0.78);
            ng = lerp(ng, accRgb[1], 0.78);
            nb = lerp(nb, accRgb[2], 0.78);
          }
        } else if (pal.pattern === 'stealth') {
          if (ny < 0.16 && (nx < 0.35 || nx > 0.65)) {
            nr = lerp(nr, accRgb[0], 0.62);
            ng = lerp(ng, accRgb[1], 0.62);
            nb = lerp(nb, accRgb[2], 0.62);
          }
        } else if (pal.pattern === 'grid') {
          if (x % 16 <= 1 || y % 16 <= 1) {
            nr = lerp(nr, accRgb[0], 0.68);
            ng = lerp(ng, accRgb[1], 0.68);
            nb = lerp(nb, accRgb[2], 0.68);
          }
        } else if (pal.pattern === 'royal') {
          if (nx < 0.20 || nx > 0.80) {
            nr = lerp(nr, trimRgb[0], 0.45);
            ng = lerp(ng, trimRgb[1], 0.45);
            nb = lerp(nb, trimRgb[2], 0.45);
          }
        }
      }

      data[idx] = Math.round(lerp(r, nr, armorWeight));
      data[idx + 1] = Math.round(lerp(g, ng, armorWeight));
      data[idx + 2] = Math.round(lerp(b, nb, armorWeight));
    }
  }

  ctx.putImageData(imgData, 0, 0);
  recolorCache.set(cacheKey, off);
  return off;
}
