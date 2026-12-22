import { CAMO_PALETTES, SKINS, VICTORY_DECALS } from '../data/constants';
import { BossTrophyId, CamoId, ChassisType, DecalId, EnemyTier, SkinId, TurretType } from '../types/game';
import { computeProjectedShadow } from './gameLogic';
import {
  areCoreTankSpritesReady,
  getRawTankSprite,
  getTintedTankSprite,
  HULL_SPECS,
  SpriteTintPalette,
  TURRET_SPRITE_SPECS,
} from './tankAssets';

export interface HullDamageScar {
  rx: number;
  ry: number;
  size: number;
  kind: 'scorch' | 'dent';
}

export interface TankVisualSpec {
  chassis: ChassisType;
  turret: TurretType;
  camo: CamoId;
  skin: SkinId;
  decal?: DecalId;
  isEnemy?: boolean;
  enemyTier?: EnemyTier | 'boss';
  bossVariant?: BossTrophyId;
}

interface ResolvedPalette {
  key: string;
  deep: string;
  secondary: string;
  primary: string;
  highlight: string;
  accent: string;
  trim: string;
  glow: string;
  pattern: SpriteTintPalette['pattern'];
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 255) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export function resolveTankPalette(spec: TankVisualSpec): ResolvedPalette {
  if (spec.isEnemy) {
    switch (spec.enemyTier) {
      case 'sniper':
        return {
          key: 'enemy_sniper',
          deep: '#2E1065',
          secondary: '#4C1D95',
          primary: '#7E22CE',
          highlight: '#C084FC',
          accent: '#E879F9',
          trim: '#FAF5FF',
          glow: '#E879F9',
          pattern: 'stealth',
        };
      case 'gatling':
        return {
          key: 'enemy_gatling',
          deep: '#1F1A1B',
          secondary: '#25292F',
          primary: '#C83028',
          highlight: '#EF4444',
          accent: '#D97706',
          trim: '#F8FAFC',
          glow: '#F59E0B',
          pattern: 'stripes',
        };
      case 'heavy':
        return {
          key: 'enemy_heavy',
          deep: '#1C1E22',
          secondary: '#23262B',
          primary: '#C83028',
          highlight: '#F87171',
          accent: '#D97706',
          trim: '#F8FAFC',
          glow: '#EF4444',
          pattern: 'solid',
        };
      case 'mortar':
        return {
          key: 'enemy_mortar',
          deep: '#27270A',
          secondary: '#524614',
          primary: '#A16207',
          highlight: '#FACC15',
          accent: '#FB923C',
          trim: '#FEF08A',
          glow: '#FB923C',
          pattern: 'camo',
        };
      case 'kamikaze':
        return {
          key: 'enemy_kamikaze',
          deep: '#4C0519',
          secondary: '#881337',
          primary: '#F43F5E',
          highlight: '#FDA4AF',
          accent: '#FDE047',
          trim: '#FFFFFF',
          glow: '#F43F5E',
          pattern: 'stripes',
        };
      case 'turret_bunker':
        return {
          key: 'enemy_turret_bunker',
          deep: '#1E293B',
          secondary: '#334155',
          primary: '#64748B',
          highlight: '#CBD5E1',
          accent: '#EF4444',
          trim: '#F8FAFC',
          glow: '#EF4444',
          pattern: 'grid',
        };
      case 'shield_bearer':
        return {
          key: 'enemy_shield_bearer',
          deep: '#083344',
          secondary: '#155E75',
          primary: '#0284C7',
          highlight: '#38BDF8',
          accent: '#67E8F9',
          trim: '#E0F2FE',
          glow: '#22D3EE',
          pattern: 'stripes',
        };
      case 'repair_drone':
        return {
          key: 'enemy_repair_drone',
          deep: '#14532D',
          secondary: '#166534',
          primary: '#22C55E',
          highlight: '#86EFAC',
          accent: '#BEF264',
          trim: '#F7FEE7',
          glow: '#4ADE80',
          pattern: 'grid',
        };
      case 'boss':
        switch (spec.bossVariant) {
          case 'dreadnought_mk6':
            return {
              key: 'enemy_boss_mk6',
              deep: '#2E1A05',
              secondary: '#78350F',
              primary: '#B45309',
              highlight: '#FBBF24',
              accent: '#FDE047',
              trim: '#FEF9C3',
              glow: '#FDE047',
              pattern: 'camo',
            };
          case 'dreadnought_mk9':
            return {
              key: 'enemy_boss_mk9',
              deep: '#1C0A06',
              secondary: '#431407',
              primary: '#9A3412',
              highlight: '#FB923C',
              accent: '#FACC15',
              trim: '#FED7AA',
              glow: '#FB923C',
              pattern: 'stripes',
            };
          case 'dreadnought_mk12':
            return {
              key: 'enemy_boss_mk12',
              deep: '#0F172A',
              secondary: '#1E1B4B',
              primary: '#3730A3',
              highlight: '#60A5FA',
              accent: '#38BDF8',
              trim: '#E0F2FE',
              glow: '#38BDF8',
              pattern: 'grid',
            };
          default:
            return {
              key: 'enemy_boss_mk3',
              deep: '#250505',
              secondary: '#5E0E14',
              primary: '#9F1239',
              highlight: '#FB7185',
              accent: '#F59E0B',
              trim: '#FEF08A',
              glow: '#F59E0B',
              pattern: 'royal',
            };
        }
      default:
        return {
          key: 'enemy_grunt',
          deep: '#1B1E23',
          secondary: '#22262B',
          primary: '#D96B27',
          highlight: '#FB923C',
          accent: '#EF4444',
          trim: '#F8FAFC',
          glow: '#EF4444',
          pattern: 'solid',
        };
    }
  }

  const skinDef = SKINS.find((s) => s.id === spec.skin) ?? SKINS[0];
  if (spec.skin === 'standard') {
    const camo = CAMO_PALETTES[spec.camo] ?? CAMO_PALETTES.olive;
    return {
      key: `camo_${spec.camo}`,
      deep: shadeHex(camo.dark, 0.72),
      secondary: camo.dark,
      primary: camo.base,
      highlight: camo.highlight,
      accent: camo.highlight,
      trim: '#E2E8F0',
      glow: '#F59E0B',
      pattern: camo.pattern ?? 'solid',
    };
  }
  return {
    key: `skin_${spec.skin}`,
    deep: shadeHex(skinDef.secondary, 0.72),
    secondary: skinDef.secondary,
    primary: skinDef.primary,
    highlight: shadeHex(skinDef.primary, 1.28),
    accent: skinDef.accent,
    trim: skinDef.trim,
    glow: skinDef.accent,
    pattern: skinDef.pattern,
  };
}

let shadowScratchCanvas: HTMLCanvasElement | null = null;
let shadowScratchCtx: CanvasRenderingContext2D | null = null;
const SHADOW_SCRATCH_SIZE = 160;
const SHADOW_SCRATCH_HALF = SHADOW_SCRATCH_SIZE / 2;

function getShadowScratchContext(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} | null {
  if (typeof document === 'undefined') return null;
  if (!shadowScratchCanvas) {
    shadowScratchCanvas = document.createElement('canvas');
    shadowScratchCanvas.width = SHADOW_SCRATCH_SIZE;
    shadowScratchCanvas.height = SHADOW_SCRATCH_SIZE;
    shadowScratchCtx = shadowScratchCanvas.getContext('2d');
  }
  if (!shadowScratchCtx) return null;
  return { canvas: shadowScratchCanvas, ctx: shadowScratchCtx };
}

function stampProjectedSilhouette(
  targetCtx: CanvasRenderingContext2D,
  scratchCanvas: HTMLCanvasElement,
  groundX: number,
  groundY: number,
  proj: ReturnType<typeof computeProjectedShadow>,
  dimFactor: number
): void {
  const prevSmooth = targetCtx.imageSmoothingEnabled;
  targetCtx.imageSmoothingEnabled = false;

  // Outer 16-bit penumbra step slightly further along the sun cast ray
  const penX = Math.round(groundX + proj.offsetX + proj.dirX * 2) - SHADOW_SCRATCH_HALF;
  const penY = Math.round(groundY + proj.offsetY + proj.dirY * 2) - SHADOW_SCRATCH_HALF;
  targetCtx.save();
  targetCtx.globalAlpha = proj.penumbraAlpha * dimFactor;
  targetCtx.drawImage(scratchCanvas, penX, penY);

  // Crisp inner umbra core
  const umbX = Math.round(groundX + proj.offsetX) - SHADOW_SCRATCH_HALF;
  const umbY = Math.round(groundY + proj.offsetY) - SHADOW_SCRATCH_HALF;
  targetCtx.globalAlpha = proj.umbraAlpha * dimFactor;
  targetCtx.drawImage(scratchCanvas, umbX, umbY);
  targetCtx.restore();

  targetCtx.imageSmoothingEnabled = prevSmooth;
}

/**
 * Renders a Z-projected 16-bit ground cast shadow for a tank (hull, tracks,
 * rotating turret dome, and cannon barrel) along the arena sunlight vector.
 */
export function drawTankCastShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  clearanceZ: number,
  bodyAngle: number,
  turretAngle: number,
  recoil: number,
  spec: TankVisualSpec,
  options?: {
    scale?: number;
    downed?: boolean;
    dimFactor?: number;
  }
): void {
  const dimFactor = options?.dimFactor ?? 1;
  if (dimFactor <= 0.02) return;

  const scale = options?.scale ?? 1;
  const hullSpec = HULL_SPECS[spec.chassis];
  const turretSpec = TURRET_SPRITE_SPECS[spec.turret];
  const baseHeight =
    (spec.chassis === 'heavy' ? 12 : spec.chassis === 'scout' ? 8 : 10) * scale;

  const proj = computeProjectedShadow({
    z: clearanceZ,
    baseHeight,
    footprintLength: hullSpec.drawH * scale,
  });

  const px = Math.round(x);
  const py = Math.round(y);
  const scratch = getShadowScratchContext();

  // Extrusion length along light vector grows with Z so elevated hulls cast longer silhouettes
  const extrudeDist = Math.min(20, proj.effectiveHeight * 0.24);
  const bodyTheta = bodyAngle + Math.PI / 2;

  const drawSilhouetteGeometry = (sCtx: CanvasRenderingContext2D, cx: number, cy: number) => {
    sCtx.fillStyle = '#04060A';

    // Stepped hull extrusion along light direction for 16-bit volume & Z-length
    const slices = Math.min(4, Math.max(2, proj.stepCount - 1));
    for (let i = 0; i < slices; i++) {
      const t = slices === 1 ? 0 : i / (slices - 1) - 0.5;
      const sx = cx + proj.dirX * extrudeDist * t;
      const sy = cy + proj.dirY * extrudeDist * t;

      sCtx.save();
      sCtx.translate(sx, sy);
      sCtx.scale(scale * proj.scale, scale * proj.scale);
      sCtx.rotate(bodyTheta);
      // Hull + track width footprint
      const w = Math.round(hullSpec.drawW * 0.96);
      const h = Math.round(hullSpec.drawH * 0.9);
      sCtx.fillRect(-Math.round(w / 2), -Math.round(h / 2), w, h);
      sCtx.restore();
    }

    if (!options?.downed) {
      const localRingX = (hullSpec.ringX - 0.5) * hullSpec.drawW * scale * proj.scale;
      const localRingY = (hullSpec.ringY - 0.5) * hullSpec.drawH * scale * proj.scale;
      const cosB = Math.cos(bodyTheta);
      const sinB = Math.sin(bodyTheta);
      const ringOffsetX = localRingX * cosB - localRingY * sinB;
      const ringOffsetY = localRingX * sinB + localRingY * cosB;

      // Turret cupola & cannon barrel sit higher than hull, so shift further along light ray
      const turretLead = Math.min(10, 2.5 * scale + clearanceZ * 0.08);
      const tx = cx + ringOffsetX + proj.dirX * turretLead;
      const ty = cy + ringOffsetY + proj.dirY * turretLead;

      sCtx.save();
      sCtx.translate(tx, ty);
      sCtx.scale(scale * proj.scale, scale * proj.scale);
      sCtx.rotate(turretAngle + Math.PI / 2);

      const domeR = Math.round(turretSpec.drawW * 0.48);
      sCtx.beginPath();
      sCtx.arc(0, recoil * 0.5, domeR, 0, Math.PI * 2);
      sCtx.fill();

      // Projected gun barrel shadow
      const barrelLen = Math.max(
        10,
        Math.round(
          turretSpec.drawH * (spec.turret === 'railgun' ? 0.74 : spec.turret === 'mortar' ? 0.5 : 0.66) -
            recoil * 0.7
        )
      );
      const barrelW =
        spec.turret === 'rotary' ? 6 : spec.turret === 'mortar' ? 8 : spec.turret === 'railgun' ? 5 : 4;
      sCtx.fillRect(-Math.round(barrelW / 2), -barrelLen, barrelW, barrelLen);
      sCtx.restore();
    }
  };

  if (!scratch) {
    ctx.save();
    ctx.globalAlpha = proj.umbraAlpha * dimFactor;
    drawSilhouetteGeometry(ctx, px + proj.offsetX, py + proj.offsetY);
    ctx.restore();
    return;
  }

  const { canvas, ctx: sCtx } = scratch;
  sCtx.clearRect(0, 0, SHADOW_SCRATCH_SIZE, SHADOW_SCRATCH_SIZE);
  sCtx.save();
  drawSilhouetteGeometry(sCtx, SHADOW_SCRATCH_HALF, SHADOW_SCRATCH_HALF);
  sCtx.restore();

  stampProjectedSilhouette(ctx, canvas, px, py, proj, dimFactor);
}

/**
 * Renders a Z-projected 16-bit ground cast shadow for Dreadnought bosses,
 * including side sponson cannons, heavy armored hull, and siege turret barrel.
 */
export function drawBossCastShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  clearanceZ: number,
  bodyAngle: number,
  turretAngle: number,
  recoil: number,
  options?: {
    scale?: number;
    bossVariant?: BossTrophyId;
    dimFactor?: number;
  }
): void {
  const dimFactor = options?.dimFactor ?? 1;
  if (dimFactor <= 0.02) return;

  const variant = options?.bossVariant ?? 'dreadnought_mk3';
  const scale = options?.scale ?? 1.72;
  const sponsonScale = scale / 1.72;
  const hullSpec = HULL_SPECS.heavy;
  const turretType: TurretType = variant === 'dreadnought_mk9' ? 'rotary' : 'precision';
  const turretSpec = TURRET_SPRITE_SPECS[turretType];

  const proj = computeProjectedShadow({
    z: clearanceZ,
    baseHeight: 16 * sponsonScale,
    footprintLength: hullSpec.drawH * scale,
  });

  const px = Math.round(x);
  const py = Math.round(y);
  const scratch = getShadowScratchContext();
  const extrudeDist = Math.min(22, proj.effectiveHeight * 0.24);
  const bodyTheta = bodyAngle + Math.PI / 2;

  const drawBossSilhouette = (sCtx: CanvasRenderingContext2D, cx: number, cy: number) => {
    sCtx.fillStyle = '#04060A';

    // Sponson side cannons attached to boss chassis
    sCtx.save();
    sCtx.translate(cx, cy);
    sCtx.scale(sponsonScale * proj.scale, sponsonScale * proj.scale);
    sCtx.rotate(bodyAngle);
    sCtx.fillRect(6, -32, 18, 5);
    sCtx.fillRect(6, 27, 18, 5);
    sCtx.restore();

    const slices = Math.min(4, Math.max(2, proj.stepCount - 1));
    for (let i = 0; i < slices; i++) {
      const t = slices === 1 ? 0 : i / (slices - 1) - 0.5;
      const sx = cx + proj.dirX * extrudeDist * t;
      const sy = cy + proj.dirY * extrudeDist * t;
      sCtx.save();
      sCtx.translate(sx, sy);
      sCtx.scale(scale * proj.scale, scale * proj.scale);
      sCtx.rotate(bodyTheta);
      const w = Math.round(hullSpec.drawW * 0.98);
      const h = Math.round(hullSpec.drawH * 0.92);
      sCtx.fillRect(-Math.round(w / 2), -Math.round(h / 2), w, h);
      sCtx.restore();
    }

    const localRingX = (hullSpec.ringX - 0.5) * hullSpec.drawW * scale * proj.scale;
    const localRingY = (hullSpec.ringY - 0.5) * hullSpec.drawH * scale * proj.scale;
    const cosB = Math.cos(bodyTheta);
    const sinB = Math.sin(bodyTheta);
    const ringOffsetX = localRingX * cosB - localRingY * sinB;
    const ringOffsetY = localRingX * sinB + localRingY * cosB;

    const turretLead = Math.min(12, 4 * sponsonScale + clearanceZ * 0.08);
    sCtx.save();
    sCtx.translate(
      cx + ringOffsetX + proj.dirX * turretLead,
      cy + ringOffsetY + proj.dirY * turretLead
    );
    sCtx.scale(scale * proj.scale, scale * proj.scale);
    sCtx.rotate(turretAngle + Math.PI / 2);

    const domeR = Math.round(turretSpec.drawW * 0.48);
    sCtx.beginPath();
    sCtx.arc(0, recoil * 0.5, domeR, 0, Math.PI * 2);
    sCtx.fill();

    const barrelLen = Math.max(14, Math.round(turretSpec.drawH * 0.68 - recoil * 0.7));
    const barrelW = turretType === 'rotary' ? 6 : 4;
    sCtx.fillRect(-Math.round(barrelW / 2), -barrelLen, barrelW, barrelLen);
    sCtx.restore();
  };

  if (!scratch) {
    ctx.save();
    ctx.globalAlpha = proj.umbraAlpha * dimFactor;
    drawBossSilhouette(ctx, px + proj.offsetX, py + proj.offsetY);
    ctx.restore();
    return;
  }

  const { canvas, ctx: sCtx } = scratch;
  sCtx.clearRect(0, 0, SHADOW_SCRATCH_SIZE, SHADOW_SCRATCH_SIZE);
  sCtx.save();
  drawBossSilhouette(sCtx, SHADOW_SCRATCH_HALF, SHADOW_SCRATCH_HALF);
  sCtx.restore();

  stampProjectedSilhouette(ctx, canvas, px, py, proj, dimFactor);
}

function drawSpriteTank(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  pz: number,
  bodyAngle: number,
  turretAngle: number,
  treadFrame: number,
  recoil: number,
  spec: TankVisualSpec,
  pal: ResolvedPalette,
  options?: {
    scale?: number;
    playerBadgeColor?: string;
    shieldRatio?: number;
    deflectorActive?: boolean;
    kamikazeWarning?: boolean;
    damageScars?: HullDamageScar[];
    flashHit?: boolean;
    downed?: boolean;
    turbo?: boolean;
    timeSec?: number;
    skipShadow?: boolean;
    shadowDim?: number;
  }
): boolean {
  if (!areCoreTankSpritesReady()) return false;

  const hullId =
    spec.chassis === 'scout' ? 'hull_scout' : spec.chassis === 'heavy' ? 'hull_heavy' : 'hull_assault';
  const turretId =
    spec.turret === 'precision' || spec.turret === 'railgun' || spec.turret === 'laser'
      ? 'turret_precision'
      : 'turret_rotary';
  const frameIdx = ((Math.floor(treadFrame) % 3) + 3) % 3;
  const trackId = frameIdx === 0 ? 'tracks_0' : frameIdx === 1 ? 'tracks_1' : 'tracks_2';

  const tintPal: SpriteTintPalette = {
    key: pal.key,
    deep: pal.deep,
    secondary: pal.secondary,
    primary: pal.primary,
    highlight: pal.highlight,
    accent: pal.accent,
    trim: pal.trim,
    pattern: pal.pattern,
    flashHit: options?.flashHit,
  };

  const hullCanvas = getTintedTankSprite(hullId, tintPal);
  const turretCanvas = getTintedTankSprite(turretId, tintPal);
  const trackImg = getRawTankSprite(trackId);
  if (!hullCanvas || !turretCanvas || !trackImg) return false;

  const scale = options?.scale ?? 1;
  const hullSpec = HULL_SPECS[spec.chassis];
  const turretSpec = TURRET_SPRITE_SPECS[spec.turret];

  // 1. Z-projected cast shadow on ground plane (unless caller renders ground shadow pass separately)
  if (!options?.skipShadow) {
    drawTankCastShadow(ctx, px, py, pz, bodyAngle, turretAngle, recoil, spec, {
      scale,
      downed: options?.downed,
      dimFactor: options?.shadowDim,
    });
  }

  const drawY = Math.round(py - pz * 0.78);
  ctx.save();
  ctx.translate(px, drawY);
  ctx.scale(scale, scale);

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;

  // 2. Hull + 3-frame animated tracks (rotated +90 deg so sprite UP maps to +X)
  const bodyTheta = bodyAngle + Math.PI / 2;
  ctx.save();
  ctx.rotate(bodyTheta);

  // Grounded contact ambient occlusion shadow beneath hull for crisp 3D depth
  if (!options?.flashHit) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 2, hullSpec.drawW * 0.58, hullSpec.drawH * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw animated tracks tucked symmetrically on left & right flanks
  const trackW = Math.round(hullSpec.drawW * 0.26);
  const trackH = Math.round(hullSpec.drawH * 0.96);
  const trackOffsetX = Math.round(hullSpec.drawW * 0.5) + 1;
  ctx.drawImage(trackImg, -trackOffsetX, -Math.round(trackH / 2), trackW, trackH);
  ctx.drawImage(trackImg, trackOffsetX - trackW, -Math.round(trackH / 2), trackW, trackH);

  // Smooth glowing dual ion turbo thruster plumes behind hull
  if (options?.turbo) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flameLen = 9 + Math.sin((options.timeSec ?? 0) * 42) * 3;
    for (const fx of [-5, 5]) {
      const grad = ctx.createLinearGradient(
        fx,
        hullSpec.drawH * 0.44,
        fx,
        hullSpec.drawH * 0.44 + flameLen
      );
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.35, '#38BDF8');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(fx, hullSpec.drawH * 0.44 + flameLen * 0.45, 3.2, flameLen * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Draw recolored hull sprite
  ctx.drawImage(
    hullCanvas,
    -hullSpec.drawW / 2,
    -hullSpec.drawH / 2,
    hullSpec.drawW,
    hullSpec.drawH
  );

  // Progressive hull damage scars & dents welded onto chassis plate
  if (options?.damageScars && options.damageScars.length > 0 && !options?.flashHit) {
    for (const scar of options.damageScars) {
      const sx = Math.round(scar.rx * hullSpec.drawW * 0.34);
      const sy = Math.round(scar.ry * hullSpec.drawH * 0.34);
      const sz = Math.max(2, Math.round(scar.size));
      ctx.fillStyle = scar.kind === 'scorch' ? 'rgba(9, 11, 16, 0.85)' : '#1E293B';
      ctx.fillRect(sx - Math.floor(sz / 2), sy - Math.floor(sz / 2), sz + 1, sz);
      ctx.fillStyle = scar.kind === 'scorch' ? '#7C2D12' : '#94A3B8';
      ctx.fillRect(sx - Math.floor(sz / 2) + 1, sy - Math.floor(sz / 2), Math.max(1, sz - 1), 1);
    }
  }

  // Flashing volatile core for Kamikaze rush units
  if (options?.kamikazeWarning && !options?.downed) {
    const pulseOn = Math.floor((options.timeSec ?? 0) * 14) % 2 === 0;
    ctx.fillStyle = pulseOn ? '#EF4444' : '#FDE047';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-2, -2, 4, 4);
  }

  ctx.restore();

  // Compute exact world-space center of the hull's circular turret ring
  const localRingX = (hullSpec.ringX - 0.5) * hullSpec.drawW;
  const localRingY = (hullSpec.ringY - 0.5) * hullSpec.drawH;
  const cosB = Math.cos(bodyTheta);
  const sinB = Math.sin(bodyTheta);
  const ringOffsetX = localRingX * cosB - localRingY * sinB;
  const ringOffsetY = localRingX * sinB + localRingY * cosB;

  // 3. Independent Rotating Turret anchored inside the hull ring
  if (!options?.downed) {
    ctx.save();
    ctx.translate(ringOffsetX, ringOffsetY);
    ctx.rotate(turretAngle + Math.PI / 2);

    const pivX = turretSpec.pivotX * turretSpec.drawW;
    const pivY = turretSpec.pivotY * turretSpec.drawH;

    // Subtle shadow underneath turret dome
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.arc(1, 2 + recoil, turretSpec.drawW * 0.42, 0, Math.PI * 2);
    ctx.fill();

    // Weapon-specific muzzle & barrel accents
    if (spec.turret === 'rotary' && !options?.flashHit) {
      ctx.fillStyle = '#090B10';
      ctx.fillRect(-3.5, -pivY - 1 + recoil, 7, 5);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-2.5, -pivY + recoil, 2, 3);
      ctx.fillRect(0.5, -pivY + recoil, 2, 3);
    }

    ctx.drawImage(
      turretCanvas,
      -pivX,
      -pivY + recoil,
      turretSpec.drawW,
      turretSpec.drawH
    );

    // Subtle directional metallic specular glint on turret dome for HD-2D sheen
    if (!options?.flashHit) {
      const domeR = turretSpec.drawW * 0.34;
      const specGrad = ctx.createRadialGradient(-domeR * 0.35, -domeR * 0.35 + recoil, 0.5, 0, recoil, domeR);
      specGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
      specGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.04)');
      specGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = specGrad;
      ctx.beginPath();
      ctx.arc(0, recoil, domeR, 0, Math.PI * 2);
      ctx.fill();
    }

    if (spec.turret === 'railgun' && !options?.flashHit) {
      // Twin magnetic rails + glowing cyan accelerator core
      ctx.fillStyle = '#082F49';
      ctx.fillRect(-4, -pivY - 5 + recoil, 8, 16);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-3, -pivY - 4 + recoil, 2, 15);
      ctx.fillRect(1, -pivY - 4 + recoil, 2, 15);
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(-1, -pivY - 2 + recoil, 2, 12);
    } else if (spec.turret === 'mortar' && !options?.flashHit) {
      // Heavy siege mortar barrel collar & brass breech ring
      ctx.fillStyle = '#090B10';
      ctx.fillRect(-5, -pivY + 4 + recoil, 10, 12);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-4, -pivY + 5 + recoil, 8, 10);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-4.5, -pivY + 4 + recoil, 9, 3);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(-3, -pivY + 5 + recoil, 6, 2);
    } else if (spec.turret === 'flamer' && !options?.flashHit) {
      // Wide-bore thermal igniter nozzle + pressurized fuel canister
      ctx.fillStyle = '#090B10';
      ctx.fillRect(-5, -pivY + 1 + recoil, 10, 11);
      ctx.fillStyle = '#7C2D12';
      ctx.fillRect(-4, -pivY + 2 + recoil, 8, 9);
      ctx.fillStyle = '#F97316';
      ctx.fillRect(-4.5, -pivY + 1 + recoil, 9, 3);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(-2.5, -pivY + 1 + recoil, 5, 2);
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(4, -2 + recoil, 3, 7);
      ctx.fillStyle = '#FDBA74';
      ctx.fillRect(5, -1 + recoil, 1, 5);
    } else if (spec.turret === 'arc' && !options?.flashHit) {
      // Twin voltaic Tesla prongs + violet/cyan plasma arc core
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-4.5, -pivY - 3 + recoil, 9, 13);
      ctx.fillStyle = '#8B5CF6';
      ctx.fillRect(-3.5, -pivY - 2 + recoil, 2, 11);
      ctx.fillRect(1.5, -pivY - 2 + recoil, 2, 11);
      ctx.fillStyle = '#67E8F9';
      ctx.fillRect(-1.5, -pivY - 3 + recoil, 3, 4);
      ctx.fillRect(-1, -pivY + 3 + recoil, 2, 5);
    } else if (spec.turret === 'laser' && !options?.flashHit) {
      // Thermal prism housing + crimson/magenta emitter lens & cooling fins
      ctx.fillStyle = '#090B10';
      ctx.fillRect(-4.5, -pivY - 4 + recoil, 9, 15);
      ctx.fillStyle = '#4C0519';
      ctx.fillRect(-3.5, -pivY - 3 + recoil, 7, 13);
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(-3, -pivY - 2 + recoil, 1.5, 11);
      ctx.fillRect(1.5, -pivY - 2 + recoil, 1.5, 11);
      ctx.fillStyle = '#FFE4E6';
      ctx.fillRect(-1.5, -pivY - 4 + recoil, 3, 5);
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(-1, -pivY + 2 + recoil, 2, 6);
    }

    if (spec.enemyTier === 'medic' && !options?.flashHit) {
      // Emerald repair cross badge on enemy Medic turret roof
      ctx.fillStyle = '#064E3B';
      ctx.fillRect(-4, -4 + recoil, 8, 8);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(-1, -3 + recoil, 2, 6);
      ctx.fillRect(-3, -1 + recoil, 6, 2);
    }

    if (spec.chassis === 'engineer' && !options?.flashHit) {
      // Amber/cyan diagnostic beacon strip for the Engineer support chassis
      ctx.fillStyle = '#090B10';
      ctx.fillRect(-5, 3 + recoil, 10, 3);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-4, 4 + recoil, 4, 1);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(1, 4 + recoil, 3, 1);
    }

    // Large metallic victory emblem badge on turret dome
    if (spec.decal && spec.decal !== 'none' && !options?.flashHit) {
      const def = VICTORY_DECALS.find((d) => d.id === spec.decal);
      if (def) {
        const ey = recoil;
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, ey, 6.2, 0, Math.PI * 2);
        ctx.fillStyle = def.metalRim;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#090D16';
        ctx.stroke();

        const mGrad = ctx.createLinearGradient(-4, ey - 4, 4, ey + 4);
        mGrad.addColorStop(0, def.metalHighlight);
        mGrad.addColorStop(0.5, def.metalPrimary);
        mGrad.addColorStop(1, def.metalRim);
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        if (spec.decal === 'victory_star') {
          for (let i = 0; i < 10; i++) {
            const ang = -Math.PI / 2 + (i * Math.PI) / 5;
            const r = i % 2 === 0 ? 4.8 : 2.1;
            const sx = Math.cos(ang) * r;
            const sy = ey + Math.sin(ang) * r;
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.closePath();
          ctx.fill();
        } else if (spec.decal === 'lightning_badge') {
          ctx.moveTo(1.2, ey - 4.6);
          ctx.lineTo(-2.8, ey + 0.5);
          ctx.lineTo(0.2, ey + 0.5);
          ctx.lineTo(-1.2, ey + 4.8);
          ctx.lineTo(2.8, ey - 0.6);
          ctx.lineTo(-0.2, ey - 0.6);
          ctx.closePath();
          ctx.fill();
        } else if (spec.decal === 'iron_cross') {
          ctx.fillRect(-1.4, ey - 4.4, 2.8, 8.8);
          ctx.fillRect(-4.4, ey - 1.4, 8.8, 2.8);
        } else if (spec.decal === 'skull_emblem') {
          ctx.arc(0, ey - 0.8, 3.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(-2.0, ey + 1.4, 4.0, 2.2);
          ctx.fillStyle = '#090D16';
          ctx.fillRect(-1.9, ey - 1.4, 1.3, 1.3);
          ctx.fillRect(0.6, ey - 1.4, 1.3, 1.3);
        } else if (spec.decal === 'bastion_crest') {
          ctx.moveTo(0, ey - 4.5);
          ctx.lineTo(3.8, ey - 2.8);
          ctx.lineTo(3.2, ey + 1.6);
          ctx.lineTo(0, ey + 4.6);
          ctx.lineTo(-3.2, ey + 1.6);
          ctx.lineTo(-3.8, ey - 2.8);
          ctx.closePath();
          ctx.fill();
        }
        // Subtle metallic specular glint dot
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath();
        ctx.arc(-2.1, ey - 2.1, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Optional Player Identification LED dot on turret cupola
    if (options?.playerBadgeColor && !options?.flashHit) {
      const badgeY = spec.decal && spec.decal !== 'none' ? 5.6 + recoil : -2 + recoil;
      ctx.fillStyle = '#07090D';
      ctx.fillRect(-2, badgeY, 4, 4);
      ctx.fillStyle = options.playerBadgeColor;
      ctx.fillRect(-1.5, badgeY + 0.5, 3, 3);
    }

    ctx.restore();
  } else {
    // Downed smoking wreck + pulsing distress beacon
    ctx.fillStyle = '#090B10';
    ctx.fillRect(-6, -6, 12, 12);
    ctx.fillStyle = '#450A0A';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-4, -1, 8, 2);
    ctx.fillRect(-1, -4, 2, 8);
  }

  ctx.imageSmoothingEnabled = prevSmooth;

  // 4. Luminous Multi-Layer Energy Shield Ring
  if (options?.shieldRatio && options.shieldRatio > 0) {
    const t = options.timeSec ?? 0;
    const ratio = Math.min(1, options.shieldRatio);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const shGrad = ctx.createRadialGradient(0, 0, 13, 0, 0, 23);
    shGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    shGrad.addColorStop(0.75, 'rgba(56, 189, 248, 0.14)');
    shGrad.addColorStop(1, 'rgba(56, 189, 248, 0.28)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.arc(0, 0, 21, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();

    // Rotating bright glint arc on outer shield rim
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 21, t * 2.4, t * 2.4 + 0.55);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Heavy Chassis Deflector Shield Aura
  if (options?.deflectorActive) {
    const t = options.timeSec ?? 0;
    ctx.save();
    ctx.fillStyle = 'rgba(192, 132, 252, 0.14)';
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = Math.floor(t * 16) % 2 === 0 ? '#E879F9' : '#38BDF8';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 4]);
    ctx.lineDashOffset = -t * 36;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  return true;
}

/**
 * Draws a 16-bit tank using the modular tank sprite-sheet assets (hull, 3-frame animated
 * tracks, rotating turret) with dynamic camo/skin/enemy tinting and pixel fallback.
 */
export function drawPixelTank(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  z: number,
  bodyAngle: number,
  turretAngle: number,
  treadFrame: number,
  recoil: number,
  spec: TankVisualSpec,
  options?: {
    scale?: number;
    playerBadgeColor?: string;
    shieldRatio?: number;
    deflectorActive?: boolean;
    kamikazeWarning?: boolean;
    damageScars?: HullDamageScar[];
    flashHit?: boolean;
    downed?: boolean;
    turbo?: boolean;
    timeSec?: number;
    skipShadow?: boolean;
    shadowDim?: number;
  }
): void {
  const px = Math.round(x);
  const py = Math.round(y);
  const pz = Math.round(z);
  const pal = resolveTankPalette(spec);

  if (drawSpriteTank(ctx, px, py, pz, bodyAngle, turretAngle, treadFrame, recoil, spec, pal, options)) {
    return;
  }

  // Brief fallback before PNG sprites finish decoding
  const scale = options?.scale ?? 1;
  if (!options?.skipShadow) {
    drawTankCastShadow(ctx, px, py, pz, bodyAngle, turretAngle, recoil, spec, {
      scale,
      downed: options?.downed,
      dimFactor: options?.shadowDim,
    });
  }
  const hit = Boolean(options?.flashHit);
  const drawY = Math.round(py - pz * 0.78);
  ctx.save();
  ctx.translate(px, drawY);
  ctx.scale(scale, scale);
  ctx.rotate(bodyAngle);
  ctx.fillStyle = '#07090D';
  ctx.fillRect(-13, -11, 26, 22);
  ctx.fillStyle = hit ? '#FFFFFF' : pal.primary;
  ctx.fillRect(-11, -9, 22, 18);
  ctx.restore();
}

/**
 * Dreadnought Boss rendered with the heavy armored hull & siege turret sprite assets
 * at 1.72x scale plus side sponson barrels and reactor glow.
 */
export function drawBossDreadnought(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  z: number,
  bodyAngle: number,
  turretAngle: number,
  treadFrame: number,
  recoil: number,
  flashHit: boolean,
  options?: {
    scale?: number;
    bossVariant?: BossTrophyId;
    silhouette?: boolean;
    skipShadow?: boolean;
    shadowDim?: number;
  }
): void {
  const variant = options?.bossVariant ?? 'dreadnought_mk3';
  const bossSpec: TankVisualSpec = {
    chassis: 'heavy',
    turret: variant === 'dreadnought_mk9' ? 'rotary' : 'precision',
    camo: 'graphite',
    skin: 'standard',
    isEnemy: true,
    enemyTier: 'boss',
    bossVariant: variant,
  };
  const px = Math.round(x);
  const py = Math.round(y);
  const pz = Math.round(z);
  const scale = options?.scale ?? 1.72;
  const isSilhouette = Boolean(options?.silhouette);
  const pal: ResolvedPalette = isSilhouette
    ? {
        key: 'boss_silhouette',
        deep: '#0B1018',
        secondary: '#111827',
        primary: '#182232',
        highlight: '#273549',
        accent: '#334155',
        trim: '#475569',
        glow: '#334155',
        pattern: 'solid',
      }
    : resolveTankPalette(bossSpec);

  if (!options?.skipShadow) {
    drawBossCastShadow(ctx, px, py, pz, bodyAngle, turretAngle, recoil, {
      scale,
      bossVariant: variant,
      dimFactor: options?.shadowDim,
    });
  }

  if (areCoreTankSpritesReady()) {
    const drawY = Math.round(py - pz * 0.78);
    const sponsonScale = scale / 1.72;
    // Side sponson cannons & reactor vents attached to boss hull
    ctx.save();
    ctx.translate(px, drawY);
    ctx.scale(sponsonScale, sponsonScale);
    ctx.rotate(bodyAngle);
    if (!flashHit) {
      ctx.fillStyle = '#07090D';
      ctx.fillRect(6, -32, 18, 5);
      ctx.fillRect(6, 27, 18, 5);
      ctx.fillStyle = isSilhouette ? '#1E293B' : '#CBD5E1';
      ctx.fillRect(8, -31, 14, 3);
      ctx.fillRect(8, 28, 14, 3);
    }
    ctx.restore();

    if (
      drawSpriteTank(ctx, px, py, pz, bodyAngle, turretAngle, treadFrame, recoil, bossSpec, pal, {
        scale,
        flashHit,
        skipShadow: true,
      })
    ) {
      return;
    }
  }

  // Brief procedural fallback while assets decode
  const drawY = Math.round(py - pz * 0.78);
  const fallbackScale = scale / 1.72;
  ctx.save();
  ctx.translate(px, drawY);
  ctx.scale(fallbackScale, fallbackScale);
  ctx.rotate(bodyAngle);
  ctx.fillStyle = '#07090D';
  ctx.fillRect(-28, -26, 56, 52);
  ctx.fillStyle = flashHit ? '#FFFFFF' : pal.primary;
  ctx.fillRect(-24, -22, 48, 44);
  ctx.restore();
}

