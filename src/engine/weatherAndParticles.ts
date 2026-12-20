import { BiomeId, WeatherType } from '../types/game';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../data/constants';
import { getRawTankSprite } from './tankAssets';

export interface Crater {
  x: number;
  y: number;
  r: number;
}

export interface RubbleDecal {
  x: number;
  y: number;
  size: number;
  color: string;
  shade: string;
}

export interface TreadMark {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
}

export interface ShellCasing {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

export interface FloatingText {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  fontSize: number;
  isCritical: boolean;
}

export interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface Fireball {
  x: number;
  y: number;
  z: number;
  r: number;
  life: number;
  maxLife: number;
}

export type ExplosionVariant = 'fire' | 'shield' | 'steel';

export interface PixelExplosion {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  pixelSize: number;
  life: number;
  maxLife: number;
  delay: number;
  kind: 'impact' | 'tank' | 'boss';
  variant: ExplosionVariant;
  rot: 0 | 1 | 2 | 3;
}

export interface PixelEmber {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface Shrapnel {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface Smoke {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface RicochetSpark {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz?: number;
  color?: string;
  coreColor?: string;
  size?: number;
  drag?: number;
  life: number;
  maxLife: number;
}

export interface BlastFlare {
  x: number;
  y: number;
  z: number;
  radius: number;
  color: string;
  coreColor: string;
  life: number;
  maxLife: number;
}

export type MuzzlePower = 'rotary' | 'normal' | 'heavy' | 'boss';

export interface MuzzleFlash {
  x: number;
  y: number;
  z: number;
  angle: number;
  life: number;
  color: string;
  variant: 0 | 1 | 2;
  power?: MuzzlePower;
}

export interface MovementParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  life: number;
  maxLife: number;
  alpha: number;
  color: string;
  layer: 'ground' | 'air';
  glow?: boolean;
}

export interface CloudShadowLobe {
  ox: number;
  oy: number;
  rxScale: number;
  ryScale: number;
}

export interface CloudShadow {
  x: number;
  y: number;
  rx: number;
  ry: number;
  vx: number;
  vy: number;
  alpha: number;
  layer: 'high' | 'low';
  wobblePhase: number;
  lobes: CloudShadowLobe[];
}

export interface AmbientFauna {
  kind: 'bird' | 'gull' | 'firefly' | 'frost_sparkle' | 'ember';
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  size: number;
}

export interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

export interface RainSplash {
  x: number;
  y: number;
  life: number;
}

export interface SnowFlake {
  x: number;
  y: number;
  speedY: number;
  phase: number;
  size: number;
}

export interface FogMote {
  x: number;
  y: number;
  vx: number;
  w: number;
  h: number;
  alpha: number;
}

export interface SandGrain {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  len: number;
  color: string;
}

const EXPLOSION_PALETTES: Record<
  ExplosionVariant,
  { '0': string; '1': string; '2': string; '3': string; '4': string; '5': string }
> = {
  fire: {
    '0': '#090B10',
    '1': '#DC2626',
    '2': '#F97316',
    '3': '#FDE047',
    '4': '#FFFFFF',
    '5': '#475569',
  },
  shield: {
    '0': '#090B10',
    '1': '#0284C7',
    '2': '#38BDF8',
    '3': '#BAE6FD',
    '4': '#FFFFFF',
    '5': '#64748B',
  },
  steel: {
    '0': '#090B10',
    '1': '#B45309',
    '2': '#F59E0B',
    '3': '#FEF08A',
    '4': '#FFFFFF',
    '5': '#64748B',
  },
};

// 9x9 5-frame pixel-art projectile impact burst
const IMPACT_BURST_FRAMES: string[][] = [
  [
    '....0....',
    '...030...',
    '..03430..',
    '.0344430.',
    '034444430',
    '.0344430.',
    '..03430..',
    '...030...',
    '....0....',
  ],
  [
    '..0...0..',
    '.020.020.',
    '023303320',
    '.0344430.',
    '..04440..',
    '.0344430.',
    '023303320',
    '.020.020.',
    '..0...0..',
  ],
  [
    '.01...10.',
    '0120.0210',
    '123.0.321',
    '.0.555.0.',
    '..05550..',
    '.0.555.0.',
    '123.0.321',
    '0120.0210',
    '.01...10.',
  ],
  [
    '.1.....1.',
    '12.....21',
    '...555...',
    '..55.55..',
    '..5...5..',
    '..55.55..',
    '...555...',
    '12.....21',
    '.1.....1.',
  ],
  [
    '.........',
    '.5.....5.',
    '...5.5...',
    '.........',
    '..5...5..',
    '.........',
    '...5.5...',
    '.5.....5.',
    '.........',
  ],
];

// 13x13 6-frame 16-bit tank explosion sprite sequence
const TANK_EXPLOSION_FRAMES: string[][] = [
  [
    '.............',
    '.....000.....',
    '...0033300...',
    '..033444330..',
    '.03444444430.',
    '.03444444430.',
    '.03444444430.',
    '.03444444430.',
    '.03444444430.',
    '..033444330..',
    '...0033300...',
    '.....000.....',
    '.............',
  ],
  [
    '....00000....',
    '..002232200..',
    '.02233333220.',
    '.02334443320.',
    '0234444444320',
    '0234444444320',
    '0334444444330',
    '0234444444320',
    '0234444444320',
    '.02334443320.',
    '.02233333220.',
    '..002232200..',
    '....00000....',
  ],
  [
    '...000.000...',
    '.00122222100.',
    '0122333332210',
    '0123344433210',
    '0233443443320',
    '.02343334320.',
    '0233435343320',
    '.02343334320.',
    '0233443443320',
    '0123344433210',
    '0122333332210',
    '.00122222100.',
    '...000.000...',
  ],
  [
    '..010...010..',
    '01220...02210',
    '0232055502320',
    '.02155555120.',
    '..055535550..',
    '..055333550..',
    '..055535550..',
    '..055555550..',
    '..0555.5550..',
    '.02155555120.',
    '0232055502320',
    '01220...02210',
    '..010...010..',
  ],
  [
    '.01.......10.',
    '012..555..210',
    '.0..55555..0.',
    '...555.555...',
    '..555...555..',
    '.555..2..555.',
    '.55..212..55.',
    '.555..2..555.',
    '..555...555..',
    '...555.555...',
    '.0..55555..0.',
    '012..555..210',
    '.01.......10.',
  ],
  [
    '.............',
    '.1...5.5...1.',
    '....55.55....',
    '..55.....55..',
    '..5.......5..',
    '.5.........5.',
    '.............',
    '.5.........5.',
    '..5.......5..',
    '..55.....55..',
    '....55.55....',
    '.1...5.5...1.',
    '.............',
  ],
];

export class WeatherAndParticleSystem {
  public craters: Crater[] = [];
  public rubbleDecals: RubbleDecal[] = [];
  public treadMarks: TreadMark[] = [];
  public casings: ShellCasing[] = [];
  public floatingTexts: FloatingText[] = [];
  public shockwaves: Shockwave[] = [];
  public fireballs: Fireball[] = [];
  public pixelExplosions: PixelExplosion[] = [];
  public embers: PixelEmber[] = [];
  public shrapnel: Shrapnel[] = [];
  public smoke: Smoke[] = [];
  public sparks: RicochetSpark[] = [];
  public flashes: MuzzleFlash[] = [];
  public blastFlares: BlastFlare[] = [];
  public movementParticles: MovementParticle[] = [];

  private weather: WeatherType = 'clear';
  private biome: BiomeId = 'asphalt';
  private rainDrops: RainDrop[] = [];
  private rainSplashes: RainSplash[] = [];
  private snowFlakes: SnowFlake[] = [];
  private fogMotes: FogMote[] = [];
  private sandGrains: SandGrain[] = [];
  private cloudShadows: CloudShadow[] = [];
  private ambientFauna: AmbientFauna[] = [];
  private lightningTimer = 7;
  private lightningFlash = 0;
  private shroudCanvas: HTMLCanvasElement | null = null;
  private shroudCtx: CanvasRenderingContext2D | null = null;
  private elapsed = 0;
  private width = CANVAS_WIDTH;
  private height = CANVAS_HEIGHT;

  public setDimensions(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  public transformOrientation(
    targetOrientation: 'landscape' | 'portrait',
    newWidth: number,
    newHeight: number,
    prevWidth?: number,
    prevHeight?: number
  ): void {
    const toPortrait = targetOrientation === 'portrait';
    const prevW = prevWidth ?? this.width;
    const prevH = prevHeight ?? this.height;
    const mapPt = (x: number, y: number) =>
      toPortrait ? { x: y, y: prevW - x } : { x: prevH - y, y: x };
    const mapVec = (vx: number, vy: number) =>
      toPortrait ? { vx: vy, vy: -vx } : { vx: -vy, vy: vx };
    const deltaAngle = toPortrait ? -Math.PI / 2 : Math.PI / 2;

    for (const c of this.craters) Object.assign(c, mapPt(c.x, c.y));
    for (const rb of this.rubbleDecals) Object.assign(rb, mapPt(rb.x, rb.y));
    for (const tm of this.treadMarks) {
      Object.assign(tm, mapPt(tm.x, tm.y));
      tm.angle += deltaAngle;
    }
    for (const cs of this.casings) {
      Object.assign(cs, mapPt(cs.x, cs.y), mapVec(cs.vx, cs.vy));
    }
    for (const ft of this.floatingTexts) {
      Object.assign(ft, mapPt(ft.x, ft.y), mapVec(ft.vx, ft.vy));
    }
    for (const sw of this.shockwaves) Object.assign(sw, mapPt(sw.x, sw.y));
    for (const fb of this.fireballs) Object.assign(fb, mapPt(fb.x, fb.y));
    for (const pe of this.pixelExplosions) {
      Object.assign(pe, mapPt(pe.x, pe.y), mapVec(pe.vx, pe.vy));
    }
    for (const em of this.embers) {
      Object.assign(em, mapPt(em.x, em.y), mapVec(em.vx, em.vy));
    }
    for (const sh of this.shrapnel) {
      Object.assign(sh, mapPt(sh.x, sh.y), mapVec(sh.vx, sh.vy));
    }
    for (const sm of this.smoke) {
      Object.assign(sm, mapPt(sm.x, sm.y), mapVec(sm.vx, sm.vy));
    }
    for (const sp of this.sparks) {
      Object.assign(sp, mapPt(sp.x, sp.y), mapVec(sp.vx, sp.vy));
    }
    for (const fl of this.flashes) {
      Object.assign(fl, mapPt(fl.x, fl.y));
      fl.angle += deltaAngle;
    }
    for (const bf of this.blastFlares) {
      Object.assign(bf, mapPt(bf.x, bf.y));
    }
    for (const mp of this.movementParticles) {
      Object.assign(mp, mapPt(mp.x, mp.y), mapVec(mp.vx, mp.vy));
    }

    this.width = newWidth;
    this.height = newHeight;
    for (const d of this.rainDrops) {
      d.x = Math.random() * newWidth;
      d.y = Math.random() * newHeight;
    }
    for (const fl of this.snowFlakes) {
      fl.x = Math.random() * newWidth;
      fl.y = Math.random() * newHeight;
    }
    for (const m of this.fogMotes) {
      m.x = Math.random() * newWidth;
      m.y = Math.random() * newHeight;
    }
    for (const cs of this.cloudShadows) {
      Object.assign(cs, mapPt(cs.x, cs.y), mapVec(cs.vx, cs.vy));
    }
    for (const af of this.ambientFauna) {
      Object.assign(af, mapPt(af.x, af.y), mapVec(af.vx, af.vy));
    }
    for (const sg of this.sandGrains) {
      sg.x = Math.random() * newWidth;
      sg.y = Math.random() * newHeight;
    }
  }

  public reset(
    weather: WeatherType,
    width = this.width,
    height = this.height,
    biome: BiomeId = this.biome
  ): void {
    this.width = width;
    this.height = height;
    this.biome = biome;
    this.craters = [];
    this.rubbleDecals = [];
    this.treadMarks = [];
    this.casings = [];
    this.floatingTexts = [];
    this.shockwaves = [];
    this.fireballs = [];
    this.pixelExplosions = [];
    this.embers = [];
    this.shrapnel = [];
    this.smoke = [];
    this.sparks = [];
    this.flashes = [];
    this.blastFlares = [];
    this.movementParticles = [];
    this.weather = weather;
    this.rainDrops = [];
    this.rainSplashes = [];
    this.snowFlakes = [];
    this.fogMotes = [];
    this.sandGrains = [];
    this.cloudShadows = [];
    this.ambientFauna = [];
    this.lightningTimer = 6 + Math.random() * 8;
    this.lightningFlash = 0;

    // Drifting multi-lobe ground cloud shadows tuned by weather & biome
    const isLarge = this.width > 1100;
    const isStorm = weather === 'rain' || weather === 'heavy_fog';
    const isSand = weather === 'sandstorm';
    const isSnow = weather === 'snow';
    const shadowCount = isLarge
      ? isStorm
        ? 14
        : isSand
          ? 12
          : 11
      : isStorm
        ? 9
        : 7;
    const baseVx = isSand ? 56 : isStorm ? 30 : isSnow ? 20 : 14;
    const baseVy = isSand ? 9 : isStorm ? 11 : isSnow ? 8 : 5;
    for (let i = 0; i < shadowCount; i++) {
      const layer: 'high' | 'low' = i % 3 === 0 ? 'high' : 'low';
      const speedMult = layer === 'high' ? 1.38 : 0.92;
      const sizeBase = isStorm ? 92 : isSand ? 84 : 74;
      const rx = (sizeBase + Math.random() * 78) * (layer === 'high' ? 1.15 : 0.95);
      const ry = (sizeBase * 0.52 + Math.random() * 38) * (layer === 'high' ? 1.05 : 0.95);
      const lobeCount = 2 + Math.floor(Math.random() * 3);
      const lobes: CloudShadowLobe[] = [];
      for (let l = 0; l < lobeCount; l++) {
        lobes.push({
          ox: (Math.random() - 0.5) * 0.95,
          oy: (Math.random() - 0.5) * 0.65,
          rxScale: 0.48 + Math.random() * 0.34,
          ryScale: 0.46 + Math.random() * 0.34,
        });
      }
      const alphaBase =
        weather === 'clear'
          ? 0.085
          : isStorm
            ? 0.135
            : isSand
              ? 0.115
              : isSnow
                ? 0.1
                : 0.075;
      this.cloudShadows.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        rx,
        ry,
        vx: (baseVx + Math.random() * 14) * speedMult,
        vy: (baseVy + Math.random() * 7) * speedMult,
        alpha: (alphaBase + Math.random() * 0.05) * (layer === 'high' ? 0.72 : 1),
        layer,
        wobblePhase: Math.random() * Math.PI * 2,
        lobes,
      });
    }

    // Ambient biome fauna (seagulls, soaring birds, fireflies, frost glints, foundry embers)
    const scaleFactor = this.width > 1100 ? 1.65 : 1;
    if (biome === 'coast') {
      const gullCount = Math.round(7 * scaleFactor);
      for (let i = 0; i < gullCount; i++) {
        this.ambientFauna.push({
          kind: 'gull',
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: 26 + Math.random() * 18,
          vy: -8 + Math.random() * 16,
          phase: Math.random() * Math.PI * 2,
          size: 3,
        });
      }
    } else if (biome === 'forest') {
      const ffCount = Math.round(22 * scaleFactor);
      for (let i = 0; i < ffCount; i++) {
        this.ambientFauna.push({
          kind: i % 5 === 0 ? 'bird' : 'firefly',
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: i % 5 === 0 ? 28 + Math.random() * 16 : -10 + Math.random() * 20,
          vy: i % 5 === 0 ? -6 + Math.random() * 12 : -10 + Math.random() * 20,
          phase: Math.random() * Math.PI * 2,
          size: i % 5 === 0 ? 3 : 2,
        });
      }
    } else if (biome === 'glacier' || biome === 'citadel') {
      const glintCount = Math.round(18 * scaleFactor);
      for (let i = 0; i < glintCount; i++) {
        this.ambientFauna.push({
          kind: 'frost_sparkle',
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: 10 + Math.random() * 14,
          vy: 14 + Math.random() * 14,
          phase: Math.random() * Math.PI * 2,
          size: 2,
        });
      }
    } else if (biome === 'foundry' || biome === 'volcano') {
      const emberCount = Math.round((biome === 'volcano' ? 28 : 20) * scaleFactor);
      for (let i = 0; i < emberCount; i++) {
        this.ambientFauna.push({
          kind: 'ember',
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: -8 + Math.random() * 16,
          vy: -(16 + Math.random() * 22),
          phase: Math.random() * Math.PI * 2,
          size: 2,
        });
      }
    } else {
      const birdCount = Math.round(5 * scaleFactor);
      for (let i = 0; i < birdCount; i++) {
        this.ambientFauna.push({
          kind: 'bird',
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: 24 + Math.random() * 18,
          vy: -7 + Math.random() * 14,
          phase: Math.random() * Math.PI * 2,
          size: 3,
        });
      }
    }

    if (weather === 'rain') {
      for (let i = 0; i < 130; i++) {
        this.rainDrops.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          len: 9 + Math.random() * 9,
          speed: 470 + Math.random() * 170,
        });
      }
    } else if (weather === 'snow') {
      for (let i = 0; i < 95; i++) {
        this.snowFlakes.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          speedY: 36 + Math.random() * 34,
          phase: Math.random() * Math.PI * 2,
          size: Math.random() < 0.35 ? 3 : 2,
        });
      }
    } else if (weather === 'fog') {
      for (let i = 0; i < 24; i++) {
        this.fogMotes.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: 10 + Math.random() * 16,
          w: 52 + Math.random() * 88,
          h: 10 + Math.random() * 14,
          alpha: 0.05 + Math.random() * 0.055,
        });
      }
    } else if (weather === 'heavy_fog') {
      for (let i = 0; i < 58; i++) {
        this.fogMotes.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: 14 + Math.random() * 24,
          w: 84 + Math.random() * 135,
          h: 16 + Math.random() * 22,
          alpha: 0.08 + Math.random() * 0.09,
        });
      }
    } else if (weather === 'sandstorm') {
      const sandPalette = ['#FDE68A', '#F59E0B', '#D97706', '#FCD34D'];
      for (let i = 0; i < 125; i++) {
        this.sandGrains.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          speedX: 340 + Math.random() * 240,
          speedY: 65 + Math.random() * 90,
          len: 5 + Math.random() * 9,
          color: sandPalette[Math.floor(Math.random() * sandPalette.length)],
        });
      }
      for (let i = 0; i < 34; i++) {
        this.fogMotes.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          vx: 135 + Math.random() * 110,
          w: 75 + Math.random() * 120,
          h: 8 + Math.random() * 14,
          alpha: 0.06 + Math.random() * 0.08,
        });
      }
    }
  }

  public spawnTreadMark(x: number, y: number, angle: number): void {
    if (this.treadMarks.length > 220) this.treadMarks.shift();
    this.treadMarks.push({ x, y, angle, life: 5.5, maxLife: 5.5 });
  }

  public addCrater(x: number, y: number, big = false, customR?: number): void {
    const r = customR ?? (big ? 28 : 16);
    if (this.craters.length >= 140) this.craters.shift();
    this.craters.push({ x, y, r });
  }

  public isPointInCrater(x: number, y: number): boolean {
    for (let i = 0; i < this.craters.length; i++) {
      const c = this.craters[i];
      const dx = x - c.x;
      const dy = y - c.y;
      const effR = c.r * 0.9;
      if (dx * dx + dy * dy <= effR * effR) return true;
    }
    return false;
  }

  public addWallRubble(cx: number, cy: number, baseColor = '#64748B'): void {
    const count = 8;
    for (let i = 0; i < count; i++) {
      if (this.rubbleDecals.length >= 260) this.rubbleDecals.shift();
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
      const dist = 3 + Math.random() * 14;
      this.rubbleDecals.push({
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist,
        size: 3 + Math.floor(Math.random() * 4),
        color: i % 3 === 0 ? '#475569' : i % 3 === 1 ? baseColor : '#334155',
        shade: '#0F172A',
      });
    }
    this.addCrater(cx, cy, false, 18);
  }

  private pushMovementParticle(p: MovementParticle): void {
    if (this.movementParticles.length >= 260) {
      this.movementParticles.shift();
    }
    this.movementParticles.push(p);
  }

  public spawnExhaustTrail(
    x: number,
    y: number,
    z: number,
    bodyAngle: number,
    radius: number,
    turbo: boolean,
    idle = false
  ): void {
    const backX = -Math.cos(bodyAngle);
    const backY = -Math.sin(bodyAngle);
    const sideX = -backY;
    const sideY = backX;
    const sideSign = Math.random() < 0.5 ? -1 : 1;
    const latOffset = sideSign * (radius * 0.34);

    const px = x + backX * (radius + 1) + sideX * latOffset + (Math.random() - 0.5) * 2;
    const py = y + backY * (radius + 1) + sideY * latOffset + (Math.random() - 0.5) * 2;
    const spd = idle ? 6 + Math.random() * 6 : 16 + Math.random() * 14;
    const life = idle ? 0.36 + Math.random() * 0.14 : 0.32 + Math.random() * 0.18;

    const palette = turbo
      ? ['#38BDF8', '#7DD3FC', '#FDE047']
      : ['#475569', '#64748B', '#334155'];

    this.pushMovementParticle({
      x: px,
      y: py,
      z: z + 5,
      vx: backX * spd + (Math.random() - 0.5) * 8,
      vy: backY * spd + (Math.random() - 0.5) * 8,
      vz: turbo ? 22 : idle ? 16 : 18 + Math.random() * 8,
      size: idle ? 2 : Math.random() < 0.45 ? 3 : 2,
      life,
      maxLife: life,
      alpha: turbo ? 0.56 : idle ? 0.22 : 0.36,
      color: palette[Math.floor(Math.random() * palette.length)],
      layer: 'air',
      glow: turbo,
    });
  }

  public spawnBiomeDust(
    x: number,
    y: number,
    z: number,
    bodyAngle: number,
    radius: number,
    biome: BiomeId
  ): void {
    const backX = -Math.cos(bodyAngle);
    const backY = -Math.sin(bodyAngle);
    const sideX = -backY;
    const sideY = backX;

    // Kick up subtle pixel dust / sparks from both rear treads
    for (const side of [-1, 1]) {
      if (Math.random() < 0.25) continue;
      const treadOffset = side * (radius * 0.68);
      const px = x + backX * (radius * 0.72) + sideX * treadOffset + (Math.random() - 0.5) * 2;
      const py = y + backY * (radius * 0.72) + sideY * treadOffset + (Math.random() - 0.5) * 2;

      if (biome === 'desert' || biome === 'highway') {
        const colors =
          biome === 'highway'
            ? ['#D9BA8C', '#C4A06E', '#64748B']
            : ['#E6C280', '#D4A359', '#F3D9A4'];
        const life = 0.36 + Math.random() * 0.2;
        this.pushMovementParticle({
          x: px,
          y: py,
          z: z + 1,
          vx: backX * (14 + Math.random() * 14) + sideX * side * 8 + (Math.random() - 0.5) * 8,
          vy: backY * (14 + Math.random() * 14) + sideY * side * 8 + (Math.random() - 0.5) * 8,
          vz: 12 + Math.random() * 14,
          size: Math.random() < 0.45 ? 3 : 2,
          life,
          maxLife: life,
          alpha: 0.42,
          color: colors[Math.floor(Math.random() * colors.length)],
          layer: 'ground',
        });
      } else if (biome === 'forest') {
        const colors = ['#78B848', '#528730', '#A68859'];
        const life = 0.34 + Math.random() * 0.18;
        this.pushMovementParticle({
          x: px,
          y: py,
          z: z + 1,
          vx: backX * (13 + Math.random() * 13) + sideX * side * 8 + (Math.random() - 0.5) * 8,
          vy: backY * (13 + Math.random() * 13) + sideY * side * 8 + (Math.random() - 0.5) * 8,
          vz: 11 + Math.random() * 14,
          size: Math.random() < 0.4 ? 3 : 2,
          life,
          maxLife: life,
          alpha: 0.44,
          color: colors[Math.floor(Math.random() * colors.length)],
          layer: 'ground',
        });
      } else if (biome === 'foundry' || biome === 'volcano') {
        const isSpark = Math.random() < (biome === 'volcano' ? 0.72 : 0.62);
        const colors = isSpark ? ['#FB923C', '#FACC15', '#FDE047'] : ['#78716C', '#57534E'];
        const life = isSpark ? 0.22 + Math.random() * 0.16 : 0.3 + Math.random() * 0.14;
        const kick = isSpark ? 26 + Math.random() * 24 : 12 + Math.random() * 10;
        this.pushMovementParticle({
          x: px,
          y: py,
          z: z + 1,
          vx: backX * kick + sideX * side * (isSpark ? 14 : 6) + (Math.random() - 0.5) * 12,
          vy: backY * kick + sideY * side * (isSpark ? 14 : 6) + (Math.random() - 0.5) * 12,
          vz: isSpark ? 24 + Math.random() * 18 : 8 + Math.random() * 8,
          size: isSpark ? (Math.random() < 0.3 ? 2 : 1) : 2,
          life,
          maxLife: life,
          alpha: isSpark ? 0.82 : 0.36,
          color: colors[Math.floor(Math.random() * colors.length)],
          layer: 'ground',
          glow: isSpark,
        });
      } else if (biome === 'coast') {
        const colors = ['#E6D2AA', '#C8A977', '#BAE6FD'];
        const life = 0.34 + Math.random() * 0.18;
        this.pushMovementParticle({
          x: px,
          y: py,
          z: z + 1,
          vx: backX * (14 + Math.random() * 14) + sideX * side * 8,
          vy: backY * (14 + Math.random() * 14) + sideY * side * 8,
          vz: 12 + Math.random() * 12,
          size: Math.random() < 0.4 ? 3 : 2,
          life,
          maxLife: life,
          alpha: 0.44,
          color: colors[Math.floor(Math.random() * colors.length)],
          layer: 'ground',
        });
      } else if (biome === 'glacier' || biome === 'citadel') {
        const isFrost = biome === 'glacier' || Math.random() < 0.55;
        const colors =
          biome === 'glacier'
            ? ['#F8FAFC', '#BAE6FD', '#7DD3FC']
            : isFrost
              ? ['#BAE6FD', '#7DD3FC', '#E0F2FE']
              : ['#64748B', '#475569'];
        const life = 0.28 + Math.random() * 0.18;
        this.pushMovementParticle({
          x: px,
          y: py,
          z: z + 1,
          vx: backX * (15 + Math.random() * 14) + sideX * side * 9,
          vy: backY * (15 + Math.random() * 14) + sideY * side * 9,
          vz: 12 + Math.random() * 12,
          size: Math.random() < 0.4 ? 2 : 1,
          life,
          maxLife: life,
          alpha: isFrost ? 0.54 : 0.34,
          color: colors[Math.floor(Math.random() * colors.length)],
          layer: 'ground',
          glow: isFrost,
        });
      } else {
        // Asphalt road grit & subtle tire dust
        const colors = ['#94A3B8', '#CBD5E1', '#64748B'];
        const life = 0.26 + Math.random() * 0.16;
        this.pushMovementParticle({
          x: px,
          y: py,
          z: z + 1,
          vx: backX * (12 + Math.random() * 12) + sideX * side * 7,
          vy: backY * (12 + Math.random() * 12) + sideY * side * 7,
          vz: 8 + Math.random() * 10,
          size: Math.random() < 0.45 ? 2 : 1,
          life,
          maxLife: life,
          alpha: 0.34,
          color: colors[Math.floor(Math.random() * colors.length)],
          layer: 'ground',
        });
      }
    }
  }

  public spawnLandingDust(x: number, y: number, z: number, biome: BiomeId): void {
    const palette =
      biome === 'desert'
        ? ['#E6C280', '#D4A359', '#F3D9A4']
        : biome === 'highway'
          ? ['#D9BA8C', '#C4A06E', '#94A3B8']
          : biome === 'coast'
            ? ['#E6D2AA', '#BAE6FD', '#C8A977']
            : biome === 'glacier'
              ? ['#F8FAFC', '#BAE6FD', '#7DD3FC']
              : biome === 'forest'
                ? ['#78B848', '#528730', '#A68859']
                : biome === 'foundry' || biome === 'volcano'
                  ? ['#FB923C', '#FACC15', '#78716C']
                  : biome === 'citadel'
                    ? ['#BAE6FD', '#7DD3FC', '#64748B']
                    : ['#94A3B8', '#CBD5E1', '#64748B'];

    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.4;
      const spd = 22 + Math.random() * 18;
      const life = 0.32 + Math.random() * 0.14;
      const color = palette[Math.floor(Math.random() * palette.length)];
      this.pushMovementParticle({
        x: x + Math.cos(a) * 8,
        y: y + Math.sin(a) * 8,
        z: z + 1,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 14 + Math.random() * 10,
        size: biome === 'desert' || biome === 'highway' || biome === 'coast' ? 3 : 2,
        life,
        maxLife: life,
        alpha: biome === 'foundry' || biome === 'volcano' ? 0.68 : 0.45,
        color,
        layer: 'ground',
        glow: (biome === 'foundry' || biome === 'volcano') && color !== '#78716C',
      });
    }
  }

  public spawnShellCasing(x: number, y: number, z: number, turretAngle: number): void {
    const ejectAngle = turretAngle + Math.PI / 2 + (Math.random() - 0.5) * 0.5;
    const spd = 45 + Math.random() * 35;
    this.casings.push({
      x,
      y,
      z: z + 4,
      vx: Math.cos(ejectAngle) * spd,
      vy: Math.sin(ejectAngle) * spd,
      vz: 95 + Math.random() * 45,
      life: 1.4,
    });
  }

  public spawnFloatingText(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string,
    options?: {
      fontSize?: number;
      isCritical?: boolean;
      duration?: number;
      vx?: number;
      vy?: number;
      vz?: number;
    }
  ): void {
    const isCritical = options?.isCritical ?? false;
    const duration = options?.duration ?? (isCritical ? 1.05 : 0.9);
    const fontSize = options?.fontSize ?? (isCritical ? 10 : 8);
    this.floatingTexts.push({
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 4,
      z: z + 14,
      vx: options?.vx ?? (Math.random() - 0.5) * 26,
      vy: options?.vy ?? (Math.random() - 0.5) * 8,
      vz: options?.vz ?? (isCritical ? 58 : 46),
      text,
      color,
      life: duration,
      maxLife: duration,
      fontSize,
      isCritical,
    });
  }

  private pushSpark(spark: RicochetSpark): void {
    if (this.sparks.length >= 260) this.sparks.shift();
    this.sparks.push(spark);
  }

  private pushSmoke(sm: Smoke): void {
    if (this.smoke.length >= 140) this.smoke.shift();
    this.smoke.push(sm);
  }

  private pushBlastFlare(flare: BlastFlare): void {
    if (this.blastFlares.length >= 40) this.blastFlares.shift();
    this.blastFlares.push(flare);
  }

  public spawnShotTracer(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    color: string
  ): void {
    const life = 0.08 + Math.random() * 0.05;
    this.pushSpark({
      x: x + (Math.random() - 0.5) * 2,
      y: y + (Math.random() - 0.5) * 2,
      z: Math.max(2, z),
      vx: -vx * 0.08 + (Math.random() - 0.5) * 24,
      vy: -vy * 0.08 + (Math.random() - 0.5) * 24,
      color,
      coreColor: '#FEF9C3',
      size: 1,
      drag: 0.25,
      life,
      maxLife: life,
    });
  }

  public spawnMuzzleFlash(
    x: number,
    y: number,
    z: number,
    angle: number,
    color = '#FDE047',
    power: MuzzlePower = 'normal'
  ): void {
    const variant = (Math.floor(Math.random() * 3) as 0 | 1 | 2);
    this.flashes.push({ x, y, z, angle, life: 0.09, color, variant, power });

    // Primary barrel muzzle smoke puff
    this.pushSmoke({
      x,
      y,
      z,
      vx: Math.cos(angle) * (power === 'heavy' || power === 'boss' ? 42 : 30),
      vy: Math.sin(angle) * (power === 'heavy' || power === 'boss' ? 42 : 30),
      vz: 16,
      r: power === 'boss' ? 6 : power === 'heavy' ? 5 : 3.5,
      life: 0.28,
      maxLife: 0.28,
      color: '#94A3B8',
    });

    // Dual perpendicular muzzle brake vents for heavy & boss cannons
    if (power === 'heavy' || power === 'boss') {
      for (const side of [-1, 1]) {
        const ventAng = angle + side * (Math.PI * 0.48);
        this.pushSmoke({
          x,
          y,
          z,
          vx: Math.cos(ventAng) * 44,
          vy: Math.sin(ventAng) * 44,
          vz: 14,
          r: power === 'boss' ? 5 : 4,
          life: 0.24,
          maxLife: 0.24,
          color: '#CBD5E1',
        });
      }
      if (this.shockwaves.length < 40) {
        this.shockwaves.push({
          x,
          y,
          r: 2,
          maxR: power === 'boss' ? 22 : 14,
          life: 0.14,
          maxLife: 0.14,
          color,
        });
      }
    }

    // 16-bit directional cannon spark cone
    const sparkCount =
      power === 'boss' ? 11 : power === 'heavy' ? 8 : power === 'rotary' ? 4 : 6;
    const cone = power === 'boss' ? 0.55 : 0.36;
    const sparkPalette = ['#FFFFFF', '#FEF08A', color, '#FB923C'];
    for (let i = 0; i < sparkCount; i++) {
      const a = angle + (Math.random() - 0.5) * cone * 2;
      const spd = (power === 'boss' ? 185 : 145) + Math.random() * 125;
      const life = 0.09 + Math.random() * 0.09;
      this.pushSpark({
        x,
        y,
        z: Math.max(2, z),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 20 + Math.random() * 45,
        color: sparkPalette[i % sparkPalette.length],
        coreColor: '#FFFFFF',
        size: power === 'boss' || i % 3 === 0 ? 2 : 1,
        drag: 0.08,
        life,
        maxLife: life,
      });
    }
  }

  public spawnRicochet(x: number, y: number, z: number, nx: number, ny: number): void {
    for (let i = 0; i < 10; i++) {
      const baseAngle = Math.atan2(ny, nx);
      const a = baseAngle + (Math.random() - 0.5) * 1.4;
      const spd = 95 + Math.random() * 130;
      this.sparks.push({
        x,
        y,
        z,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.2 + Math.random() * 0.14,
        maxLife: 0.34,
      });
    }
  }

  public spawnImpactDebris(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    materialColor: string,
    count = 8
  ): void {
    const baseAngle = Math.atan2(ny, nx);
    for (let i = 0; i < count; i++) {
      const a = baseAngle + (Math.random() - 0.5) * 1.6;
      const spd = 65 + Math.random() * 115;
      this.shrapnel.push({
        x,
        y,
        z: Math.max(2, z),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 75 + Math.random() * 95,
        color: materialColor,
        size: 2 + Math.floor(Math.random() * 2),
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  public spawnProjectileImpact(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    variant: ExplosionVariant = 'fire'
  ): void {
    if (this.pixelExplosions.length > 90) this.pixelExplosions.shift();
    const rot = (Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3);
    this.pixelExplosions.push({
      x,
      y,
      z: Math.max(2, z),
      vx: nx * 12,
      vy: ny * 12,
      vz: 14,
      pixelSize: 2,
      life: 0.24,
      maxLife: 0.24,
      delay: 0,
      kind: 'impact',
      variant,
      rot,
    });

    const emberPalette =
      variant === 'shield'
        ? ['#FFFFFF', '#BAE6FD', '#38BDF8', '#0284C7']
        : variant === 'steel'
          ? ['#FFFFFF', '#FEF08A', '#F59E0B', '#CBD5E1']
          : ['#FFFFFF', '#FDE047', '#FB923C', '#EF4444'];

    const baseAngle = Math.atan2(ny, nx);
    const emberCount = variant === 'shield' ? 8 : 6;
    for (let i = 0; i < emberCount; i++) {
      if (this.embers.length >= 220) this.embers.shift();
      const a = baseAngle + (Math.random() - 0.5) * 1.9;
      const spd = 75 + Math.random() * 110;
      const life = 0.2 + Math.random() * 0.16;
      this.embers.push({
        x,
        y,
        z: Math.max(2, z),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 45 + Math.random() * 75,
        color: emberPalette[i % emberPalette.length],
        size: Math.random() < 0.35 ? 3 : 2,
        life,
        maxLife: life,
      });
    }

    // Crisp directional impact spark streaks
    const streakCount = variant === 'shield' ? 6 : 5;
    for (let i = 0; i < streakCount; i++) {
      const a = baseAngle + (Math.random() - 0.5) * 1.8;
      const spd = 115 + Math.random() * 115;
      const life = 0.14 + Math.random() * 0.1;
      this.pushSpark({
        x,
        y,
        z: Math.max(2, z),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 35 + Math.random() * 65,
        color: emberPalette[i % emberPalette.length],
        coreColor: '#FFFFFF',
        size: 2,
        drag: 0.12,
        life,
        maxLife: life,
      });
    }

    if (variant === 'fire') {
      this.pushBlastFlare({
        x,
        y,
        z: Math.max(2, z),
        radius: 9,
        color: '#FB923C',
        coreColor: '#FFFFFF',
        life: 0.11,
        maxLife: 0.11,
      });
    }

    // Crisp micro pixel smoke puff
    this.pushSmoke({
      x: x + nx * 2,
      y: y + ny * 2,
      z: Math.max(2, z),
      vx: nx * 18 + (Math.random() - 0.5) * 14,
      vy: ny * 18 + (Math.random() - 0.5) * 14,
      vz: 20 + Math.random() * 12,
      r: 3,
      life: 0.26,
      maxLife: 0.26,
      color: variant === 'shield' ? '#38BDF8' : '#64748B',
    });
  }

  public spawnTankExplosion(
    x: number,
    y: number,
    z: number,
    colors: string[],
    big = false
  ): void {
    this.addCrater(x, y, big);

    this.shockwaves.push({
      x,
      y,
      r: 4,
      maxR: big ? 78 : 44,
      life: big ? 0.46 : 0.32,
      maxLife: big ? 0.46 : 0.32,
      color: '#FDE047',
    });
    if (big) {
      this.shockwaves.push({
        x,
        y,
        r: 2,
        maxR: 108,
        life: 0.6,
        maxLife: 0.6,
        color: '#F97316',
      });
    }

    // Primary retro pixel-art sprite explosion
    this.pixelExplosions.push({
      x,
      y,
      z: z + 4,
      vx: 0,
      vy: 0,
      vz: 14,
      pixelSize: big ? 4 : 3,
      life: big ? 0.58 : 0.46,
      maxLife: big ? 0.58 : 0.46,
      delay: 0,
      kind: big ? 'boss' : 'tank',
      variant: 'fire',
      rot: (Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3),
    });

    // Staggered secondary pixel-art blasts for authentic 16-bit multi-burst destruction
    const secondaryCount = big ? 6 : 2;
    for (let i = 0; i < secondaryCount; i++) {
      const a = (Math.PI * 2 * i) / secondaryCount + (Math.random() - 0.5) * 0.6;
      const dist = (big ? 16 : 9) + Math.random() * (big ? 20 : 8);
      const duration = big ? 0.42 + Math.random() * 0.1 : 0.34 + Math.random() * 0.08;
      this.pixelExplosions.push({
        x: x + Math.cos(a) * dist,
        y: y + Math.sin(a) * dist,
        z: z + 4 + Math.random() * 10,
        vx: Math.cos(a) * 14,
        vy: Math.sin(a) * 14,
        vz: 18 + Math.random() * 12,
        pixelSize: big ? 3 : 2,
        life: duration,
        maxLife: duration,
        delay: 0.06 + i * (big ? 0.055 : 0.075),
        kind: 'tank',
        variant: i % 3 === 1 ? 'steel' : 'fire',
        rot: (Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3),
      });
    }

    // Glowing retro pixel embers
    const emberPalette = ['#FFFFFF', '#FDE047', '#FB923C', '#EF4444'];
    const emberCount = big ? 28 : 14;
    for (let i = 0; i < emberCount; i++) {
      if (this.embers.length >= 220) this.embers.shift();
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * (big ? 190 : 125);
      const life = 0.34 + Math.random() * (big ? 0.36 : 0.24);
      this.embers.push({
        x,
        y,
        z: z + 6,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 85 + Math.random() * (big ? 160 : 110),
        color: emberPalette[i % emberPalette.length],
        size: big ? (Math.random() < 0.4 ? 4 : 3) : Math.random() < 0.4 ? 3 : 2,
        life,
        maxLife: life,
      });
    }

    // 16-bit Pixel Cross-Star Blast Flare on explosion ignition
    this.pushBlastFlare({
      x,
      y,
      z: z + 6,
      radius: big ? 28 : 17,
      color: big ? '#FB923C' : '#FDE047',
      coreColor: '#FFFFFF',
      life: big ? 0.24 : 0.17,
      maxLife: big ? 0.24 : 0.17,
    });

    // High-velocity streaking pixel sparks bursting outward in 360°
    const blastSparkCount = big ? 22 : 12;
    for (let i = 0; i < blastSparkCount; i++) {
      const a = (Math.PI * 2 * i) / blastSparkCount + (Math.random() - 0.5) * 0.25;
      const spd = 120 + Math.random() * (big ? 210 : 145);
      const life = 0.18 + Math.random() * (big ? 0.2 : 0.14);
      this.pushSpark({
        x,
        y,
        z: z + 6,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 45 + Math.random() * (big ? 110 : 75),
        color: emberPalette[i % emberPalette.length],
        coreColor: '#FFFFFF',
        size: big ? 3 : 2,
        drag: 0.16,
        life,
        maxLife: life,
      });
    }

    const shrapnelCount = big ? 28 : 16;
    for (let i = 0; i < shrapnelCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * (big ? 210 : 150);
      this.shrapnel.push({
        x,
        y,
        z: z + 6,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 115 + Math.random() * (big ? 200 : 140),
        color: colors[i % colors.length],
        size: big ? 4 : 3,
        life: 0.65 + Math.random() * 0.45,
        maxLife: 1.1,
      });
    }

    const smokeCount = big ? 16 : 8;
    for (let i = 0; i < smokeCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 16 + Math.random() * 44;
      this.pushSmoke({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        z: z + 4,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 24 + Math.random() * 32,
        r: (big ? 9 : 6) + Math.random() * 4,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
        color: i % 2 === 0 ? '#334155' : '#1E293B',
      });
    }
  }

  public spawnSmokePuff(x: number, y: number, z: number, color = '#475569'): void {
    this.smoke.push({
      x: x + (Math.random() - 0.5) * 4,
      y: y + (Math.random() - 0.5) * 4,
      z,
      vx: (Math.random() - 0.5) * 16,
      vy: (Math.random() - 0.5) * 16,
      vz: 20 + Math.random() * 14,
      r: 4,
      life: 0.4,
      maxLife: 0.4,
      color,
    });
  }

  public spawnLeafBurst(
    x: number,
    y: number,
    z: number,
    biome: BiomeId,
    count = 6,
    dirX = 0,
    dirY = 0
  ): void {
    const palette =
      biome === 'glacier'
        ? ['#E2E8F0', '#BAE6FD', '#FFFFFF', '#64748B']
        : biome === 'coast'
          ? ['#4ADE80', '#22C55E', '#BEF264', '#15803D']
          : biome === 'desert' || biome === 'highway'
            ? ['#A3E635', '#71853A', '#D9B675', '#4D5C25']
            : ['#22C55E', '#86EFAC', '#16A34A', '#4ADE80'];
    const baseCount = Math.max(1, Math.min(18, count));
    for (let i = 0; i < baseCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 22 + Math.random() * 54;
      const life = 0.45 + Math.random() * 0.45;
      this.movementParticles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 8,
        z: z + 4 + Math.random() * 8,
        vx: Math.cos(a) * spd + dirX * 36,
        vy: Math.sin(a) * spd + dirY * 36,
        vz: 38 + Math.random() * 55,
        size: Math.random() < 0.35 ? 3 : 2,
        life,
        maxLife: life,
        alpha: 0.95,
        color: palette[i % palette.length],
        layer: 'air',
      });
    }
  }

  public spawnWaterRipple(x: number, y: number, z = 0, count = 6): void {
    this.shockwaves.push({
      x,
      y,
      r: 4,
      maxR: 26,
      life: 0.45,
      maxLife: 0.45,
      color: '#BAE6FD',
    });
    const splashCount = Math.max(2, Math.min(12, count));
    for (let i = 0; i < splashCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 28 + Math.random() * 52;
      const life = 0.28 + Math.random() * 0.22;
      this.movementParticles.push({
        x: x + (Math.random() - 0.5) * 4,
        y: y + (Math.random() - 0.5) * 4,
        z: Math.max(0, z) + 2,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        vz: 55 + Math.random() * 68,
        size: Math.random() < 0.4 ? 3 : 2,
        life,
        maxLife: life,
        alpha: 0.9,
        color: i % 2 === 0 ? '#E0F2FE' : '#7DD3FC',
        layer: 'air',
      });
    }
  }



  public update(dt: number, isSolidGroundFn: (wx: number, wy: number) => boolean): void {
    this.elapsed += dt;

    for (let i = this.treadMarks.length - 1; i >= 0; i--) {
      this.treadMarks[i].life -= dt;
      if (this.treadMarks[i].life <= 0) this.treadMarks.splice(i, 1);
    }

    for (let i = this.casings.length - 1; i >= 0; i--) {
      const c = this.casings[i];
      c.life -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vz -= 520 * dt;
      c.z += c.vz * dt;
      if (c.z <= 0) {
        c.z = 0;
        c.vz = Math.abs(c.vz) * 0.45;
        c.vx *= 0.6;
        c.vy *= 0.6;
      }
      if (c.life <= 0) this.casings.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.x += ft.vx * dt;
      ft.y += ft.vy * dt;
      ft.vx *= Math.pow(0.18, dt);
      ft.vy *= Math.pow(0.18, dt);
      ft.z += ft.vz * dt;
      ft.vz = Math.max(10, ft.vz - 46 * dt);
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].life -= dt;
      if (this.flashes[i].life <= 0) this.flashes.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      const t = 1 - Math.max(0, s.life) / s.maxLife;
      s.r = s.maxR * t;
      if (s.life <= 0) this.shockwaves.splice(i, 1);
    }

    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const f = this.fireballs[i];
      f.life -= dt;
      f.z += 18 * dt;
      if (f.life <= 0) this.fireballs.splice(i, 1);
    }

    for (let i = this.pixelExplosions.length - 1; i >= 0; i--) {
      const pe = this.pixelExplosions[i];
      if (pe.delay > 0) {
        pe.delay -= dt;
        continue;
      }
      pe.life -= dt;
      pe.x += pe.vx * dt;
      pe.y += pe.vy * dt;
      pe.z += pe.vz * dt;
      pe.vx *= Math.pow(0.2, dt);
      pe.vy *= Math.pow(0.2, dt);
      if (pe.life <= 0) this.pixelExplosions.splice(i, 1);
    }

    for (let i = this.embers.length - 1; i >= 0; i--) {
      const em = this.embers[i];
      em.life -= dt;
      em.x += em.vx * dt;
      em.y += em.vy * dt;
      em.vz -= 380 * dt;
      em.z += em.vz * dt;
      if (em.z < 0) {
        em.z = 0;
        em.vz = Math.abs(em.vz) * 0.35;
        em.vx *= 0.6;
        em.vy *= 0.6;
      }
      if (em.life <= 0) this.embers.splice(i, 1);
    }

    for (let i = this.shrapnel.length - 1; i >= 0; i--) {
      const p = this.shrapnel[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vz -= 480 * dt;
      p.z += p.vz * dt;
      if (p.z <= 0) {
        p.z = 0;
        p.vz = Math.abs(p.vz) * 0.45;
        p.vx *= 0.68;
        p.vy *= 0.68;
      }
      if (p.life <= 0) this.shrapnel.splice(i, 1);
    }

    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const sm = this.smoke[i];
      sm.life -= dt;
      sm.x += sm.vx * dt;
      sm.y += sm.vy * dt;
      sm.z += sm.vz * dt;
      sm.r += 5 * dt;
      if (sm.life <= 0) this.smoke.splice(i, 1);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      if (sp.drag) {
        const damp = Math.pow(sp.drag, dt);
        sp.vx *= damp;
        sp.vy *= damp;
      }
      if (sp.vz !== undefined) {
        sp.vz -= 260 * dt;
        sp.z += sp.vz * dt;
        if (sp.z < 1) {
          sp.z = 1;
          sp.vz = Math.abs(sp.vz) * 0.3;
        }
      }
      if (sp.life <= 0) this.sparks.splice(i, 1);
    }

    for (let i = this.blastFlares.length - 1; i >= 0; i--) {
      const bf = this.blastFlares[i];
      bf.life -= dt;
      if (bf.life <= 0) this.blastFlares.splice(i, 1);
    }

    for (let i = this.movementParticles.length - 1; i >= 0; i--) {
      const mp = this.movementParticles[i];
      mp.life -= dt;
      mp.x += mp.vx * dt;
      mp.y += mp.vy * dt;
      mp.vx *= Math.pow(0.14, dt);
      mp.vy *= Math.pow(0.14, dt);
      mp.z += mp.vz * dt;
      if (mp.layer === 'ground') {
        mp.vz -= 42 * dt;
        if (mp.z < 0) {
          mp.z = 0;
          mp.vz = 0;
        }
      }
      if (mp.life <= 0) this.movementParticles.splice(i, 1);
    }

    // Weather simulation
    if (this.weather === 'rain') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 0.22;
        this.lightningTimer = 7 + Math.random() * 10;
      }
      if (this.lightningFlash > 0) {
        this.lightningFlash = Math.max(0, this.lightningFlash - dt);
      }
      for (const d of this.rainDrops) {
        d.x -= d.speed * 0.28 * dt;
        d.y += d.speed * dt;
        if (d.y > this.height) {
          const sx = Math.random() * this.width;
          const sy = Math.random() * Math.max(24, this.height - 24) + 12;
          if (Math.random() < 0.38 && isSolidGroundFn(sx, sy)) {
            this.rainSplashes.push({
              x: Math.round(sx),
              y: Math.round(sy),
              life: 0.14,
            });
          }
          d.y = -10;
          d.x = Math.random() * (this.width + 120);
        }
        if (d.x < -20) d.x += this.width + 40;
      }
      for (let i = this.rainSplashes.length - 1; i >= 0; i--) {
        this.rainSplashes[i].life -= dt;
        if (this.rainSplashes[i].life <= 0) this.rainSplashes.splice(i, 1);
      }
    } else if (this.weather === 'snow') {
      for (const fl of this.snowFlakes) {
        fl.y += fl.speedY * dt;
        fl.x += (Math.sin(this.elapsed * 2 + fl.phase) * 24 + 18) * dt;
        if (fl.y > this.height) {
          fl.y = -4;
          fl.x = Math.random() * this.width;
        }
        if (fl.x > this.width + 8) fl.x -= this.width + 16;
      }
    } else if (this.weather === 'fog' || this.weather === 'heavy_fog') {
      for (const m of this.fogMotes) {
        m.x += m.vx * dt;
        if (m.x > this.width + 20) m.x = -m.w - 10;
      }
    } else if (this.weather === 'sandstorm') {
      const gust = 0.85 + 0.25 * Math.sin(this.elapsed * 0.9);
      for (const sg of this.sandGrains) {
        sg.x += sg.speedX * gust * dt;
        sg.y += sg.speedY * dt;
        if (sg.x > this.width + 16) {
          sg.x = -16;
          sg.y = Math.random() * this.height;
        }
        if (sg.y > this.height + 8) {
          sg.y = -8;
        }
      }
      for (const m of this.fogMotes) {
        m.x += m.vx * gust * dt;
        if (m.x > this.width + 24) m.x = -m.w - 12;
      }
    }

    // Cloud shadows drifting gently over the terrain with organic altitude morphing
    const gustFactor = this.weather === 'sandstorm' ? 1.2 + Math.sin(this.elapsed * 1.4) * 0.2 : 1;
    for (const cs of this.cloudShadows) {
      const wave = Math.sin(this.elapsed * 0.45 + cs.wobblePhase);
      cs.x += cs.vx * gustFactor * dt;
      cs.y += (cs.vy + wave * 2.5) * dt;
      if (cs.x - cs.rx * 1.6 > this.width + 60) cs.x = -cs.rx * 1.4 - 40;
      if (cs.y - cs.ry * 1.6 > this.height + 60) cs.y = -cs.ry * 1.4 - 40;
      if (cs.y + cs.ry * 1.6 < -60) cs.y = this.height + cs.ry * 1.4 + 40;
    }

    // Living ambient fauna (flocks, fireflies, frost glints, embers)
    for (const af of this.ambientFauna) {
      if (af.kind === 'firefly') {
        af.x += (af.vx + Math.sin(this.elapsed * 1.8 + af.phase) * 14) * dt;
        af.y += (af.vy + Math.cos(this.elapsed * 1.5 + af.phase) * 12) * dt;
      } else {
        af.x += af.vx * dt;
        af.y += af.vy * dt;
      }
      if (af.x > this.width + 24) af.x = -24;
      if (af.x < -24) af.x = this.width + 24;
      if (af.y > this.height + 24) af.y = -24;
      if (af.y < -24) af.y = this.height + 24;
    }
  }

  public renderCloudShadows(
    ctx: CanvasRenderingContext2D,
    viewX = 0,
    viewY = 0,
    viewW = this.width,
    viewH = this.height
  ): void {
    const tintRgb =
      this.weather === 'sandstorm'
        ? '66, 38, 12'
        : this.biome === 'foundry' || this.biome === 'volcano'
          ? '24, 10, 12'
          : this.biome === 'glacier' || this.weather === 'snow'
            ? '12, 24, 48'
            : '6, 14, 28';
    const hasSunBreak = this.weather === 'clear' || this.biome === 'coast';

    for (const cs of this.cloudShadows) {
      const boundRx = cs.rx * 1.7;
      const boundRy = cs.ry * 1.7;
      if (
        cs.x + boundRx < viewX ||
        cs.x - boundRx > viewX + viewW ||
        cs.y + boundRy < viewY ||
        cs.y - boundRy > viewY + viewH
      ) {
        continue;
      }

      const breathe = 1 + Math.sin(this.elapsed * 0.65 + cs.wobblePhase) * 0.045;
      const cx = Math.round(cs.x);
      const cy = Math.round(cs.y);
      const rx = cs.rx * breathe;
      const ry = cs.ry * breathe;

      ctx.save();
      // Outer penumbra silhouette
      ctx.fillStyle = `rgba(${tintRgb}, ${cs.alpha * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 1.14, ry * 1.14, 0.14, 0, Math.PI * 2);
      for (const lobe of cs.lobes) {
        const lx = cx + lobe.ox * rx;
        const ly = cy + lobe.oy * ry;
        ctx.moveTo(lx + rx * lobe.rxScale * 1.1, ly);
        ctx.ellipse(lx, ly, rx * lobe.rxScale * 1.1, ry * lobe.ryScale * 1.1, 0.1, 0, Math.PI * 2);
      }
      ctx.fill();

      // Core cloud shadow bank
      ctx.fillStyle = `rgba(${tintRgb}, ${cs.alpha})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0.14, 0, Math.PI * 2);
      for (const lobe of cs.lobes) {
        const lx = cx + lobe.ox * rx;
        const ly = cy + lobe.oy * ry;
        ctx.moveTo(lx + rx * lobe.rxScale, ly);
        ctx.ellipse(lx, ly, rx * lobe.rxScale, ry * lobe.ryScale, 0.1, 0, Math.PI * 2);
      }
      ctx.fill();

      // Subtle darker inner cloud core for layered volumetric depth
      ctx.fillStyle = `rgba(${tintRgb}, ${cs.alpha * 0.42})`;
      ctx.beginPath();
      ctx.ellipse(
        cx - Math.round(rx * 0.08),
        cy + Math.round(ry * 0.08),
        rx * 0.56,
        ry * 0.52,
        0.12,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Soft warm sunlit rim contrast near trailing edge on clear/coastal skies
      if (hasSunBreak && cs.layer === 'low') {
        ctx.fillStyle =
          this.biome === 'desert' || this.biome === 'highway'
            ? 'rgba(254, 240, 138, 0.032)'
            : 'rgba(224, 242, 254, 0.032)';
        ctx.beginPath();
        ctx.ellipse(
          cx - Math.round(rx * 0.52),
          cy - Math.round(ry * 0.48),
          rx * 0.46,
          ry * 0.3,
          -0.25,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
    }
  }

  public renderAmbientFauna(ctx: CanvasRenderingContext2D): void {
    for (const af of this.ambientFauna) {
      const fx = Math.round(af.x);
      const fy = Math.round(af.y);
      if (af.kind === 'gull' || af.kind === 'bird') {
        const flap = Math.round(Math.sin(this.elapsed * 7.5 + af.phase) * 2);
        // Subtle ground shadow below bird
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.fillRect(fx + 10, fy + 26, 6, 3);
        // 16-bit flapping V-wing bird silhouette
        ctx.fillStyle = af.kind === 'gull' ? '#F8FAFC' : '#334155';
        ctx.fillRect(fx - 4, fy - flap, 3, 2);
        ctx.fillRect(fx - 1, fy, 3, 2);
        ctx.fillRect(fx + 2, fy - flap, 3, 2);
        if (af.kind === 'gull') {
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(fx, fy + 1, 2, 1);
        }
      } else if (af.kind === 'firefly') {
        const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(this.elapsed * 4.2 + af.phase));
        ctx.fillStyle = `rgba(190, 242, 100, ${pulse * 0.32})`;
        ctx.fillRect(fx - 2, fy - 2, 6, 6);
        ctx.fillStyle = `rgba(250, 255, 160, ${pulse})`;
        ctx.fillRect(fx, fy, 2, 2);
      } else if (af.kind === 'frost_sparkle') {
        const glint = 0.25 + 0.6 * Math.abs(Math.sin(this.elapsed * 3.4 + af.phase));
        ctx.fillStyle = `rgba(224, 242, 254, ${glint})`;
        ctx.fillRect(fx, fy, 2, 2);
      } else if (af.kind === 'ember') {
        const glow = 0.4 + 0.55 * Math.abs(Math.sin(this.elapsed * 5.1 + af.phase));
        ctx.fillStyle = `rgba(251, 146, 60, ${glow})`;
        ctx.fillRect(fx, fy, 2, 2);
      }
    }
  }

  public renderGroundDecals(ctx: CanvasRenderingContext2D, biome: BiomeId): void {
    // Tread marks
    for (const tm of this.treadMarks) {
      const alpha = Math.max(0, (tm.life / tm.maxLife) * 0.28);
      ctx.save();
      ctx.translate(Math.round(tm.x), Math.round(tm.y));
      ctx.rotate(tm.angle);
      ctx.fillStyle = `rgba(7, 9, 13, ${alpha})`;
      ctx.fillRect(-2, -10, 4, 3);
      ctx.fillRect(-2, 7, 4, 3);
      ctx.restore();
    }

    // Biome movement dust & tread sparks (underneath tanks)
    for (const mp of this.movementParticles) {
      if (mp.layer !== 'ground') continue;
      const t = Math.max(0, mp.life / mp.maxLife);
      const alpha = mp.alpha * t * (2 - t);
      if (alpha <= 0.02) continue;
      const mx = Math.round(mp.x);
      const my = Math.round(mp.y - mp.z * 0.75);
      ctx.save();
      if (mp.glow) {
        ctx.globalAlpha = alpha * 0.35;
        ctx.fillStyle = mp.color;
        ctx.fillRect(mx - 1, my - 1, mp.size + 2, mp.size + 2);
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = mp.color;
      ctx.fillRect(mx, my, mp.size, mp.size);
      ctx.restore();
    }

    // Permanent soot craters (tactical slowdown terrain)
    const craterDark =
      biome === 'desert' || biome === 'highway'
        ? '#3B2816'
        : biome === 'forest'
          ? '#241A10'
          : '#090C12';
    const craterMid =
      biome === 'desert' || biome === 'highway'
        ? '#523820'
        : biome === 'forest'
          ? '#3A2B1B'
          : '#161C26';
    const craterRim =
      biome === 'desert' || biome === 'highway'
        ? '#926B41'
        : biome === 'forest'
          ? '#57442E'
          : '#334155';
    for (const c of this.craters) {
      const cx = Math.round(c.x);
      const cy = Math.round(c.y);
      const r = Math.round(c.r);
      const ry = Math.round(r * 0.72);
      // Soft outer soot halo
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = craterDark;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r + 5, ry + 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Raised jagged blast rim highlight
      ctx.fillStyle = craterRim;
      ctx.fillRect(cx - r - 2, cy - ry - 1, r * 2 + 4, ry * 2 + 2);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
      ctx.fillRect(cx - r, cy - ry - 1, r * 2, 1);
      // Outer scorched depression
      ctx.fillStyle = craterMid;
      ctx.fillRect(cx - r, cy - ry + 1, r * 2, ry * 2 - 2);
      // Deep inner scorched cavity
      ctx.fillStyle = craterDark;
      ctx.fillRect(
        cx - Math.round(r * 0.68),
        cy - Math.round(r * 0.46),
        Math.round(r * 1.36),
        Math.round(r * 0.92)
      );
      // Asymmetric radial scorch streaks + blast pebbles
      ctx.fillRect(cx - r - 5, cy - 1, 5, 2);
      ctx.fillRect(cx + r, cy - 1, 5, 2);
      ctx.fillRect(cx - 1, cy - ry - 4, 2, 4);
      ctx.fillRect(cx - 1, cy + ry, 2, 4);
      ctx.fillStyle = craterRim;
      ctx.fillRect(cx - r + 2, cy + ry - 2, 2, 2);
      ctx.fillRect(cx + r - 4, cy - ry + 1, 2, 2);
      ctx.fillStyle = 'rgba(251, 146, 60, 0.28)';
      ctx.fillRect(cx - 2, cy - 1, 4, 2);
    }

    // Permanent shattered masonry rubble from collapsed bunkers
    for (const rb of this.rubbleDecals) {
      const rx = Math.round(rb.x);
      const ry = Math.round(rb.y);
      ctx.fillStyle = rb.shade;
      ctx.fillRect(rx + 1, ry + 1, rb.size, rb.size);
      ctx.fillStyle = rb.color;
      ctx.fillRect(rx, ry, rb.size, rb.size);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
      ctx.fillRect(rx, ry, Math.max(1, rb.size - 1), 1);
    }
  }

  public renderParticles(ctx: CanvasRenderingContext2D): void {
    // Brass shell casings
    for (const c of this.casings) {
      const cx = Math.round(c.x);
      const cy = Math.round(c.y - c.z * 0.78);
      ctx.fillStyle = '#090B10';
      ctx.fillRect(cx - 1, cy - 1, 4, 3);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(cx, cy, 2, 1);
    }

    // Stepped pixel-art Shockwaves
    for (const s of this.shockwaves) {
      const alpha = Math.max(0, s.life / s.maxLife);
      if (alpha <= 0.04) continue;
      const sx = Math.round(s.x);
      const sy = Math.round(s.y);
      const r = Math.max(3, Math.round(s.r));
      const stepCount = Math.max(12, Math.round((r * 2 * Math.PI) / 4));
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = s.color;
      for (let k = 0; k < stepCount; k++) {
        const ang = (Math.PI * 2 * k) / stepCount;
        const px = Math.round((sx + Math.cos(ang) * r) / 2) * 2;
        const py = Math.round((sy + Math.sin(ang) * r) / 2) * 2;
        ctx.fillRect(px - 1, py - 1, 2, 2);
      }
      ctx.restore();
    }

    // Subtle fading pixel-art exhaust trails
    for (const mp of this.movementParticles) {
      if (mp.layer !== 'air') continue;
      const t = Math.max(0, mp.life / mp.maxLife);
      const alpha = mp.alpha * t;
      if (alpha <= 0.02) continue;
      const mx = Math.round(mp.x);
      const my = Math.round(mp.y - mp.z * 0.78);
      const grow = 1 - t > 0.5 ? 1 : 0;
      const s = mp.size + grow;
      ctx.save();
      if (mp.glow) {
        ctx.globalAlpha = alpha * 0.35;
        ctx.fillStyle = mp.color;
        ctx.fillRect(mx - 1, my - 1, s + 2, s + 2);
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = mp.color;
      ctx.fillRect(mx, my, s, s);
      ctx.restore();
    }

    // Stepped pixel-art Smoke puffs with 16-bit highlight rim
    for (const sm of this.smoke) {
      const alpha = Math.max(0, (sm.life / sm.maxLife) * 0.78);
      const sx = Math.round(sm.x);
      const sy = Math.round(sm.y - sm.z * 0.78);
      const r = Math.max(2, Math.round(sm.r));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#090B10';
      ctx.fillRect(sx - r - 1, sy - Math.round(r * 0.7) - 1, r * 2 + 2, Math.round(r * 1.4) + 2);
      ctx.fillStyle = sm.color;
      ctx.fillRect(sx - r, sy - Math.round(r * 0.7), r * 2, Math.round(r * 1.4));
      ctx.fillRect(sx - Math.round(r * 0.7), sy - r, Math.round(r * 1.4), r * 2);
      if (r >= 4) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
        ctx.fillRect(sx - Math.round(r * 0.55), sy - Math.round(r * 0.65), Math.max(2, Math.round(r * 0.6)), 2);
      }
      ctx.restore();
    }

    // Legacy Fireballs (if any)
    for (const f of this.fireballs) {
      const t = Math.max(0, f.life / f.maxLife);
      const fx = Math.round(f.x);
      const fy = Math.round(f.y - f.z * 0.78);
      const r = Math.max(2, Math.round(f.r * (0.4 + t * 0.6)));
      ctx.fillStyle = 'rgba(249, 115, 22, 0.25)';
      ctx.fillRect(fx - r - 4, fy - r - 4, (r + 4) * 2, (r + 4) * 2);
      ctx.fillStyle = '#1A0B0E';
      ctx.fillRect(fx - r - 1, fy - r - 1, r * 2 + 2, r * 2 + 2);
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(fx - r, fy - r, r * 2, r * 2);
      const ir = Math.max(1, Math.round(r * 0.55));
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(fx - ir, fy - ir, ir * 2, ir * 2);
    }

    // Multi-frame 16-bit Pixel-Art Explosion Animations (Tank Destruction & Projectile Impacts)
    for (const pe of this.pixelExplosions) {
      if (pe.delay > 0) continue;
      const progress = Math.min(0.999, Math.max(0, 1 - pe.life / pe.maxLife));
      const frames = pe.kind === 'impact' ? IMPACT_BURST_FRAMES : TANK_EXPLOSION_FRAMES;
      const frameIdx = Math.min(frames.length - 1, Math.floor(progress * frames.length));
      const matrix = frames[frameIdx];
      const palette = EXPLOSION_PALETTES[pe.variant];
      const rows = matrix.length;
      const cols = matrix[0].length;
      const ps = pe.pixelSize;
      const halfW = (cols * ps) / 2;
      const halfH = (rows * ps) / 2;
      const cx = Math.round(pe.x);
      const cy = Math.round(pe.y - pe.z * 0.78);

      // Subtle retro glow backdrop during early peak frames
      if (frameIdx <= 2) {
        ctx.save();
        ctx.globalAlpha = frameIdx === 0 ? 0.34 : 0.2;
        ctx.fillStyle = palette['3'];
        const gr = Math.round(halfW + ps * 2);
        ctx.fillRect(cx - gr, cy - gr, gr * 2, gr * 2);
        ctx.restore();
      }

      for (let r = 0; r < rows; r++) {
        const line = matrix[r];
        for (let c = 0; c < cols; c++) {
          const ch = line[c];
          if (ch === '.') continue;
          const color = palette[ch as keyof typeof palette];
          if (!color) continue;

          // Discrete 90-degree symmetry rotation so pixels stay crisp on grid
          let rc = c;
          let rr = r;
          if (pe.rot === 1) {
            rc = rows - 1 - r;
            rr = c;
          } else if (pe.rot === 2) {
            rc = cols - 1 - c;
            rr = rows - 1 - r;
          } else if (pe.rot === 3) {
            rc = r;
            rr = cols - 1 - c;
          }

          ctx.fillStyle = color;
          ctx.fillRect(Math.round(cx - halfW + rc * ps), Math.round(cy - halfH + rr * ps), ps, ps);
        }
      }
    }

    // Glowing retro pixel embers
    for (const em of this.embers) {
      const alpha = Math.max(0, em.life / em.maxLife);
      const ex = Math.round(em.x);
      const ey = Math.round(em.y - em.z * 0.78);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#090B10';
      ctx.fillRect(ex - 1, ey - 1, em.size + 2, em.size + 2);
      ctx.fillStyle = em.color;
      ctx.fillRect(ex, ey, em.size, em.size);
      ctx.restore();
    }

    // Shrapnel
    for (const p of this.shrapnel) {
      const px = Math.round(p.x);
      const py = Math.round(p.y - p.z * 0.78);
      ctx.fillStyle = '#090B10';
      ctx.fillRect(px - 1, py - 1, p.size + 2, p.size + 2);
      ctx.fillStyle = p.color;
      ctx.fillRect(px, py, p.size, p.size);
    }

    // Velocity-streaked 16-bit Pixel Sparks (Gunshot cones, impact sprays, explosion streaks, tracers)
    for (const sp of this.sparks) {
      const ratio = Math.max(0, sp.life / Math.max(0.01, sp.maxLife));
      const sx = Math.round(sp.x);
      const sy = Math.round(sp.y - sp.z * 0.78);
      const tx = Math.round(sp.x - sp.vx * 0.018);
      const ty = Math.round(sp.y - sp.z * 0.78 - sp.vy * 0.018);
      const mx = Math.round((sx + tx) * 0.5);
      const my = Math.round((sy + ty) * 0.5);
      const sz = sp.size ?? 2;
      const sparkColor = sp.color ?? '#38BDF8';
      const coreColor = sp.coreColor ?? '#E0F2FE';

      ctx.save();
      ctx.globalAlpha = Math.min(1, ratio * 1.25);
      ctx.fillStyle = sparkColor;
      ctx.fillRect(tx, ty, sz, sz);
      ctx.fillRect(mx, my, sz, sz);
      ctx.fillStyle = coreColor;
      ctx.fillRect(sx, sy, sz, sz);
      ctx.restore();
    }

    // 16-bit Cross-Star Pixel Blast Flares
    for (const bf of this.blastFlares) {
      const progress = Math.min(1, Math.max(0, 1 - bf.life / bf.maxLife));
      const expand = progress < 0.3 ? progress / 0.3 : 1 - (progress - 0.3) / 0.7;
      const arm = Math.max(2, Math.round(bf.radius * Math.max(0.15, expand)));
      const bx = Math.round(bf.x);
      const by = Math.round(bf.y - bf.z * 0.78);
      const thickness = arm > 14 ? 3 : 2;
      const halfT = Math.floor(thickness / 2);

      ctx.save();
      ctx.globalAlpha = Math.min(1, (1 - progress * 0.65) * 0.95);
      ctx.fillStyle = bf.color;
      ctx.fillRect(bx - arm, by - halfT, arm * 2, thickness);
      ctx.fillRect(bx - halfT, by - arm, thickness, arm * 2);
      const diag = Math.max(2, Math.round(arm * 0.45));
      ctx.fillRect(bx - diag, by - diag, diag * 2, diag * 2);
      ctx.fillStyle = bf.coreColor;
      const coreArm = Math.max(1, Math.round(arm * 0.5));
      ctx.fillRect(bx - coreArm, by, coreArm * 2, 1);
      ctx.fillRect(bx, by - coreArm, 1, coreArm * 2);
      ctx.fillRect(bx - 1, by - 1, 3, 3);
      ctx.restore();
    }

    // Muzzle flashes (crisp 16-bit pixel rendering)
    for (const fl of this.flashes) {
      const fx = Math.round(fl.x);
      const fy = Math.round(fl.y - fl.z * 0.78);
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(fl.angle);
      const scaleMult = fl.power === 'boss' ? 1.45 : fl.power === 'heavy' ? 1.2 : 1;
      const muzzleId = fl.variant === 0 ? 'muzzle_0' : fl.variant === 1 ? 'muzzle_1' : 'muzzle_2';
      const muzzleImg = getRawTankSprite(muzzleId);
      if (muzzleImg) {
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = Math.min(1, fl.life / 0.06);
        const w = Math.round(18 * scaleMult);
        const h = Math.round((muzzleImg.naturalHeight / Math.max(1, muzzleImg.naturalWidth)) * w);
        ctx.drawImage(muzzleImg, -2, -Math.round(h / 2), w, h);
        // Crisp 16-bit white-hot muzzle spike
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, -1, Math.round(8 * scaleMult), 2);
      } else {
        const w = Math.round(11 * scaleMult);
        const h = Math.round(8 * scaleMult);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
        ctx.fillRect(-2, -Math.round(h * 0.75), w + 4, Math.round(h * 1.5));
        ctx.fillStyle = fl.color;
        ctx.fillRect(0, -Math.round(h / 2), w, h);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, -1, Math.round(w * 0.6), 2);
      }
      ctx.restore();
    }

    // Floating 16-bit Retro Combat Text (Damage / Crate Break / Score / Dodge Popups)
    for (const ft of this.floatingTexts) {
      const progress = Math.min(1, Math.max(0, 1 - ft.life / ft.maxLife));
      let alpha = 1;
      if (progress < 0.08) {
        alpha = progress / 0.08;
      } else if (progress > 0.55) {
        const fade = (progress - 0.55) / 0.45;
        alpha = (1 - fade) * (1 - fade);
      }
      if (alpha <= 0.01) continue;

      let scale = 1;
      if (progress < 0.16) {
        const p = progress / 0.16;
        scale = 1 + (ft.isCritical ? 0.42 : 0.28) * Math.pow(1 - p, 2);
      } else if (progress > 0.65) {
        scale = 1 - ((progress - 0.65) / 0.35) * 0.1;
      }

      const tx = Math.round(ft.x);
      const ty = Math.round(ft.y - ft.z * 0.78);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(tx, ty);
      ctx.scale(scale, scale);
      ctx.font = `${ft.fontSize}px "Press Start 2P", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Crisp 16-bit pixel outline & drop shadow
      ctx.fillStyle = '#07090D';
      ctx.fillText(ft.text, -1, 0);
      ctx.fillText(ft.text, 1, 0);
      ctx.fillText(ft.text, 0, -1);
      ctx.fillText(ft.text, 0, 1);
      ctx.fillText(ft.text, 1, 2);

      // Brief white impact flash on critical hits
      ctx.fillStyle = ft.isCritical && progress < 0.07 ? '#FFFFFF' : ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
  }

  public renderVisibilityShroud(
    ctx: CanvasRenderingContext2D,
    anchors: { x: number; y: number; radius: number }[],
    shroudAlpha: number,
    portal?: { x: number; y: number; active: boolean } | null
  ): void {
    if (this.weather === 'clear' || shroudAlpha <= 0.01) return;
    if (typeof document === 'undefined') return;

    if (!this.shroudCanvas) {
      this.shroudCanvas = document.createElement('canvas');
      this.shroudCtx = this.shroudCanvas.getContext('2d');
    }
    if (!this.shroudCanvas || !this.shroudCtx) return;

    if (this.shroudCanvas.width !== this.width || this.shroudCanvas.height !== this.height) {
      this.shroudCanvas.width = this.width;
      this.shroudCanvas.height = this.height;
    }

    const sctx = this.shroudCtx;
    const pulse = 1 + Math.sin(this.elapsed * 0.7) * 0.06;
    const effectiveAlpha = Math.min(
      0.82,
      Math.max(0.08, shroudAlpha * pulse - this.lightningFlash * 1.4)
    );

    sctx.save();
    sctx.globalCompositeOperation = 'source-over';
    sctx.clearRect(0, 0, this.width, this.height);

    if (this.weather === 'sandstorm') {
      sctx.fillStyle = `rgba(92, 54, 18, ${effectiveAlpha})`;
    } else if (this.weather === 'heavy_fog') {
      sctx.fillStyle = `rgba(24, 34, 48, ${effectiveAlpha})`;
    } else if (this.weather === 'fog') {
      sctx.fillStyle = `rgba(30, 41, 59, ${effectiveAlpha})`;
    } else if (this.weather === 'snow') {
      sctx.fillStyle = `rgba(30, 41, 59, ${effectiveAlpha})`;
    } else {
      sctx.fillStyle = `rgba(9, 17, 33, ${effectiveAlpha})`;
    }
    sctx.fillRect(0, 0, this.width, this.height);

    // Cut crisp atmospheric vision circles around players & active portal
    sctx.globalCompositeOperation = 'destination-out';
    for (const anchor of anchors) {
      const r = Math.max(80, anchor.radius);
      const grad = sctx.createRadialGradient(anchor.x, anchor.y, r * 0.28, anchor.x, anchor.y, r);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.6, 'rgba(0,0,0,0.78)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = grad;
      sctx.beginPath();
      sctx.arc(anchor.x, anchor.y, r, 0, Math.PI * 2);
      sctx.fill();
    }

    if (portal?.active) {
      const pr = 92;
      const pGrad = sctx.createRadialGradient(portal.x, portal.y, 12, portal.x, portal.y, pr);
      pGrad.addColorStop(0, 'rgba(0,0,0,0.88)');
      pGrad.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = pGrad;
      sctx.beginPath();
      sctx.arc(portal.x, portal.y, pr, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.restore();

    ctx.drawImage(this.shroudCanvas, 0, 0);
  }

  public renderWeather(ctx: CanvasRenderingContext2D): void {
    if (this.weather === 'clear') return;

    if (this.weather === 'rain') {
      if (this.lightningFlash > 0) {
        ctx.fillStyle = `rgba(224, 242, 254, ${Math.min(0.2, this.lightningFlash * 0.9)})`;
        ctx.fillRect(0, 0, this.width, this.height);
      }
      ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
      for (const sp of this.rainSplashes) {
        const sx = Math.round(sp.x);
        const sy = Math.round(sp.y);
        ctx.fillRect(sx - 2, sy, 2, 1);
        ctx.fillRect(sx + 1, sy - 1, 2, 1);
      }

      ctx.fillStyle = 'rgba(147, 197, 253, 0.58)';
      for (const d of this.rainDrops) {
        const x0 = Math.round(d.x);
        const y0 = Math.round(d.y);
        for (let k = 0; k < 4; k++) {
          ctx.fillRect(x0 - k, y0 + k * 2, 2, 2);
        }
      }
    } else if (this.weather === 'snow') {
      ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
      for (const fl of this.snowFlakes) {
        ctx.fillRect(Math.round(fl.x), Math.round(fl.y), fl.size, fl.size);
      }
    } else if (this.weather === 'fog' || this.weather === 'heavy_fog') {
      const edgeAlpha = this.weather === 'heavy_fog' ? 0.2 : 0.08;
      ctx.fillStyle = `rgba(203, 213, 225, ${edgeAlpha})`;
      ctx.fillRect(0, 0, this.width, 48);
      ctx.fillRect(0, this.height - 48, this.width, 48);
      ctx.fillRect(0, 48, 56, this.height - 96);
      ctx.fillRect(this.width - 56, 48, 56, this.height - 96);

      for (const m of this.fogMotes) {
        ctx.fillStyle = `rgba(226, 232, 240, ${m.alpha})`;
        ctx.fillRect(Math.round(m.x), Math.round(m.y), Math.round(m.w), Math.round(m.h));
      }
    } else if (this.weather === 'sandstorm') {
      ctx.fillStyle = 'rgba(217, 119, 6, 0.08)';
      ctx.fillRect(0, 0, this.width, this.height);

      for (const m of this.fogMotes) {
        ctx.fillStyle = `rgba(245, 158, 11, ${m.alpha})`;
        ctx.fillRect(Math.round(m.x), Math.round(m.y), Math.round(m.w), Math.round(m.h));
      }
      for (const sg of this.sandGrains) {
        ctx.fillStyle = sg.color;
        ctx.globalAlpha = 0.65;
        ctx.fillRect(Math.round(sg.x), Math.round(sg.y), Math.round(sg.len), 2);
      }
      ctx.globalAlpha = 1;
    }
  }
}
