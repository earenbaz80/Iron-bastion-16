import {
  COMMANDER_DOCTRINES,
  DAILY_CONTRACT_POOL,
  DIFFICULTY_META,
  MASTERY_THRESHOLDS,
  MUTATORS,
  RUN_PERKS,
  WEEKLY_CHALLENGE_POOL,
} from '../data/constants';
import {
  ArenaEventKind,
  BiomeHazardKind,
  BiomeId,
  BossTrophyId,
  DailyContractDef,
  Difficulty,
  DoctrineId,
  DoctrineRanks,
  EnemyTier,
  GameMode,
  LoginStreakState,
  MatchMedal,
  MutatorId,
  PerkId,
  PlayerMatchReport,
  SectorObjectiveKind,
  UserProfile,
  WeatherType,
  WeeklyChallengeDef,
} from '../types/game';

export interface WeatherGameplayEffects {
  label: string;
  handlingNote: string;
  traction: number;
  turnRateMult: number;
  speedMult: number;
  windX: number;
  windY: number;
  visibilityRadius: number;
  shroudAlpha: number;
  aiSightRange: number;
}

export const WEATHER_EFFECTS: Record<WeatherType, WeatherGameplayEffects> = {
  clear: {
    label: 'Despejado',
    handlingNote: 'Tracción nominal · Visibilidad total',
    traction: 1.0,
    turnRateMult: 1.0,
    speedMult: 1.0,
    windX: 0,
    windY: 0,
    visibilityRadius: 9999,
    shroudAlpha: 0,
    aiSightRange: 580,
  },
  rain: {
    label: 'Lluvia Intensa',
    handlingNote: 'Suelo resbaladizo · Visibilidad media',
    traction: 0.34,
    turnRateMult: 0.78,
    speedMult: 1.02,
    windX: -10,
    windY: 12,
    visibilityRadius: 340,
    shroudAlpha: 0.34,
    aiSightRange: 470,
  },
  snow: {
    label: 'Ventisca',
    handlingNote: 'Derrape en nieve · Visibilidad reducida',
    traction: 0.24,
    turnRateMult: 0.72,
    speedMult: 0.94,
    windX: 14,
    windY: 6,
    visibilityRadius: 300,
    shroudAlpha: 0.42,
    aiSightRange: 430,
  },
  fog: {
    label: 'Niebla Ligera',
    handlingNote: 'Bruma táctica · Alcance visual medio',
    traction: 0.85,
    turnRateMult: 0.94,
    speedMult: 0.97,
    windX: 0,
    windY: 0,
    visibilityRadius: 275,
    shroudAlpha: 0.48,
    aiSightRange: 410,
  },
  heavy_fog: {
    label: 'Niebla Densa',
    handlingNote: 'Visibilidad muy reducida · Combate cercano',
    traction: 0.72,
    turnRateMult: 0.9,
    speedMult: 0.94,
    windX: 0,
    windY: 0,
    visibilityRadius: 195,
    shroudAlpha: 0.76,
    aiSightRange: 300,
  },
  sandstorm: {
    label: 'Tormenta Arena',
    handlingNote: 'Viento cruzado · Arena suelta · Baja visibilidad',
    traction: 0.46,
    turnRateMult: 0.82,
    speedMult: 0.88,
    windX: 28,
    windY: 9,
    visibilityRadius: 220,
    shroudAlpha: 0.66,
    aiSightRange: 330,
  },
  acid_rain: {
    label: 'Lluvia Ácida',
    handlingNote: 'Suelo corrosivo resbaladizo · Niebla tóxica',
    traction: 0.4,
    turnRateMult: 0.8,
    speedMult: 0.96,
    windX: -12,
    windY: 14,
    visibilityRadius: 290,
    shroudAlpha: 0.44,
    aiSightRange: 420,
  },
  ash: {
    label: 'Lluvia de Ceniza',
    handlingNote: 'Ceniza volcánica en suspensión · Bruma térmica',
    traction: 0.72,
    turnRateMult: 0.9,
    speedMult: 0.95,
    windX: 8,
    windY: 4,
    visibilityRadius: 260,
    shroudAlpha: 0.46,
    aiSightRange: 390,
  },
};

export function getWeatherGameplayEffects(weather: WeatherType): WeatherGameplayEffects {
  return WEATHER_EFFECTS[weather] ?? WEATHER_EFFECTS.clear;
}

export function computeWeatherVelocity(params: {
  currentVx: number;
  currentVy: number;
  moveX: number;
  moveY: number;
  baseSpeed: number;
  grounded: boolean;
  weather: WeatherType;
  dt: number;
}): { vx: number; vy: number } {
  const fx = getWeatherGameplayEffects(params.weather);
  const isMoving = Math.hypot(params.moveX, params.moveY) > 0.05;
  const windFactor = !params.grounded ? 0.9 : isMoving ? 0.45 : 0;
  const desiredVx = params.moveX * params.baseSpeed * fx.speedMult + fx.windX * windFactor;
  const desiredVy = params.moveY * params.baseSpeed * fx.speedMult + fx.windY * windFactor;

  if (fx.traction >= 0.99 && windFactor === 0) {
    return { vx: desiredVx, vy: desiredVy };
  }
  if (fx.traction >= 0.99) {
    return { vx: desiredVx, vy: desiredVy };
  }

  const blend = 1 - Math.exp(-(3.6 + fx.traction * 18) * Math.max(0, params.dt));
  return {
    vx: params.currentVx + (desiredVx - params.currentVx) * blend,
    vy: params.currentVy + (desiredVy - params.currentVy) * blend,
  };
}

export function normalizeAngle(a: number): number {
  let res = a;
  while (res > Math.PI) res -= Math.PI * 2;
  while (res < -Math.PI) res += Math.PI * 2;
  return res;
}

export function lerpAngle(from: number, to: number, t: number): number {
  const diff = normalizeAngle(to - from);
  return from + diff * Math.min(1, t);
}

export function computeKeyboardTurretAngle(
  currentAngle: number,
  aimLeft: boolean,
  aimRight: boolean,
  dt: number
): number | null {
  const turnSpeed = 3.2 * dt;
  if (aimLeft && !aimRight) {
    return currentAngle - turnSpeed;
  }
  if (aimRight && !aimLeft) {
    return currentAngle + turnSpeed;
  }
  return null;
}

export function rotateAvoidAbyssVector(
  moveX: number,
  moveY: number,
  strafeDir: number
): { moveX: number; moveY: number } {
  const dir = strafeDir >= 0 ? 1 : -1;
  return {
    moveX: -moveY * dir,
    moveY: moveX * dir,
  };
}

export function getDifficultyEnemyScaling(
  difficulty: Difficulty,
  waveScale: number
): {
  hpScale: number;
  dmgScale: number;
  speedScale: number;
  fireRateScale: number;
  projSpeedScale: number;
} {
  const diff = DIFFICULTY_META[difficulty];
  const wave = Math.max(1, waveScale);
  const hpGrowth = difficulty === 'cadet' ? 0.12 : difficulty === 'elite' ? 0.21 : 0.16;
  const dmgGrowth = difficulty === 'cadet' ? 0.08 : difficulty === 'elite' ? 0.15 : 0.12;
  return {
    hpScale: diff.hpMult * (1 + (wave - 1) * hpGrowth),
    dmgScale: diff.dmgMult * (1 + (wave - 1) * dmgGrowth),
    speedScale: diff.speedMult * (1 + Math.min(0.28, (wave - 1) * 0.03)),
    fireRateScale: diff.fireRateMult * (1 + Math.min(0.35, (wave - 1) * 0.035)),
    projSpeedScale: diff.projSpeedMult * (1 + Math.min(0.22, (wave - 1) * 0.02)),
  };
}

export function pickEnemyTierForRoll(
  difficulty: Difficulty,
  waveScale: number,
  roll: number
): EnemyTier {
  const r = Math.max(0, Math.min(0.9999, roll));
  if (difficulty === 'cadet') {
    if (waveScale <= 1) {
      return r < 0.3 ? 'gatling' : 'grunt';
    }
    if (r < 0.14) return 'sniper';
    if (r < 0.4) return 'gatling';
    if (waveScale >= 3 && r < 0.52) return 'heavy';
    if (r >= 0.52 && r < 0.64) return 'kamikaze';
    if (waveScale >= 3 && r >= 0.64 && r < 0.74) return 'mortar';
    if (waveScale >= 3 && r >= 0.74 && r < 0.82) return 'shield_bearer';
    if (waveScale >= 3 && r >= 0.82 && r < 0.88) return 'repair_drone';
    return 'grunt';
  }

  if (difficulty === 'elite') {
    if (waveScale <= 1) {
      if (r < 0.2) return 'sniper';
      if (r < 0.44) return 'gatling';
      if (r < 0.6) return 'heavy';
      if (r < 0.72) return 'kamikaze';
      if (r < 0.8) return 'mortar';
      if (r < 0.9) return 'shield_bearer';
      if (r < 0.96) return 'repair_drone';
      return 'grunt';
    }
    if (r < 0.2) return 'sniper';
    if (r < 0.38) return 'gatling';
    if (r < 0.54) return 'heavy';
    if (r < 0.65) return 'kamikaze';
    if (r < 0.74) return 'mortar';
    if (r < 0.84) return 'shield_bearer';
    if (r < 0.91) return 'repair_drone';
    if (r < 0.95) return 'turret_bunker';
    if (r < 0.985) return 'medic';
    return 'grunt';
  }

  // Veteran
  if (waveScale >= 2 && r < 0.16) return 'sniper';
  if (r < 0.36) return 'gatling';
  if (waveScale >= 2 && r < 0.52) return 'heavy';
  if (waveScale >= 2 && r < 0.63) return 'kamikaze';
  if (waveScale >= 2 && r < 0.72) return 'mortar';
  if (waveScale >= 2 && r < 0.83) return 'shield_bearer';
  if (waveScale >= 2 && r < 0.91) return 'repair_drone';
  if (waveScale >= 3 && r < 0.95) return 'turret_bunker';
  if (waveScale >= 2 && r < 0.98) return 'medic';
  return 'grunt';
}

export function calculateStreakMultiplier(combo: number, mode: GameMode): number {
  const maxMult = mode === 'time_attack' ? 10 : 8;
  return Math.min(maxMult, Math.max(1, combo));
}

export interface StreakTierInfo {
  tier: 0 | 1 | 2 | 3 | 4;
  label: string;
  bonusLabel: string;
  scrapBonusPct: number;
  fireRateBoost: number;
  accent: 'sky' | 'amber' | 'orange' | 'emerald';
}

export function getStreakTierInfo(combo: number, _mode?: GameMode): StreakTierInfo {
  if (combo >= 12) {
    return {
      tier: 4,
      label: 'LEYENDA',
      bonusLabel: '+50% CH · +18% CAD',
      scrapBonusPct: 50,
      fireRateBoost: 1.18,
      accent: 'emerald',
    };
  }
  if (combo >= 8) {
    return {
      tier: 3,
      label: 'DEVASTADOR',
      bonusLabel: '+35% CH · +14% CAD',
      scrapBonusPct: 35,
      fireRateBoost: 1.14,
      accent: 'orange',
    };
  }
  if (combo >= 5) {
    return {
      tier: 2,
      label: 'IMPARABLE',
      bonusLabel: '+20% CH · +10% CAD',
      scrapBonusPct: 20,
      fireRateBoost: 1.1,
      accent: 'amber',
    };
  }
  if (combo >= 3) {
    return {
      tier: 1,
      label: 'EN RACHA',
      bonusLabel: '+10% CH · +5% CAD',
      scrapBonusPct: 10,
      fireRateBoost: 1.05,
      accent: 'sky',
    };
  }
  return {
    tier: 0,
    label: '',
    bonusLabel: '',
    scrapBonusPct: 0,
    fireRateBoost: 1,
    accent: 'sky',
  };
}

export function calculateKillPoints(
  enemyTier: EnemyTier | 'boss',
  combo: number,
  mode: GameMode,
  difficulty: Difficulty = 'veteran'
): { points: number; multiplier: number } {
  const diffMult = DIFFICULTY_META[difficulty].scoreMult;
  const multiplier = calculateStreakMultiplier(combo, mode);
  if (enemyTier === 'boss') {
    const bossMult = Math.min(8, Math.max(1, combo));
    return {
      points: Math.round(1200 * bossMult * diffMult),
      multiplier: bossMult,
    };
  }
  const basePts =
    enemyTier === 'heavy' || enemyTier === 'turret_bunker'
      ? 250
      : enemyTier === 'shield_bearer'
        ? 230
        : enemyTier === 'mortar'
          ? 210
          : enemyTier === 'medic'
            ? 190
            : enemyTier === 'repair_drone'
              ? 180
              : enemyTier === 'sniper' || enemyTier === 'kamikaze'
                ? 160
                : 120;
  return {
    points: Math.round(basePts * multiplier * diffMult),
    multiplier,
  };
}

export function resolveDamageApplication(params: {
  hp: number;
  shield: number;
  amount: number;
}): {
  nextHp: number;
  nextShield: number;
  shieldAbsorbed: number;
  hullDamage: number;
  destroyed: boolean;
} {
  const raw = Math.max(0, Math.round(params.amount));
  const shieldAbsorbed = params.shield > 0 ? Math.min(params.shield, raw) : 0;
  const nextShield = params.shield - shieldAbsorbed;
  const hullDamage = raw - shieldAbsorbed;
  const unClampedHp = params.hp - hullDamage;
  const destroyed = unClampedHp <= 0;
  return {
    nextHp: Math.max(0, unClampedHp),
    nextShield,
    shieldAbsorbed,
    hullDamage,
    destroyed,
  };
}

export function resolveVersusMatchResult(params: {
  winnerIsBot: boolean;
  winnerKills: number;
  p1Kills: number;
  winnerCallsign?: string;
  champIndex: number;
}): {
  victory: boolean;
  score: number;
  kills: number;
  winnerCallsign: string;
} {
  const isHumanWin = !params.winnerIsBot;
  return {
    victory: isHumanWin,
    score: isHumanWin ? params.winnerKills * 500 + 1500 : params.p1Kills * 500,
    kills: isHumanWin ? params.winnerKills : params.p1Kills,
    winnerCallsign: params.winnerCallsign ?? `P${params.champIndex + 1}`,
  };
}

export interface ProjectedShadowParams {
  /** Clearance height above the supporting ground plane (Z >= 0) */
  z: number;
  /** Intrinsic structural height of the entity above its base (e.g. hull height) */
  baseHeight?: number;
  /** Base length/diameter of the caster footprint on the ground */
  footprintLength?: number;
  /** Normalized or unnormalized light cast direction X (default upper-left sun -> +X) */
  lightDirX?: number;
  /** Normalized or unnormalized light cast direction Y (default upper-left sun -> +Y) */
  lightDirY?: number;
  /** Cast slope multiplier controlling how strongly Z shifts & stretches shadows */
  sunSlope?: number;
}

export interface ProjectedShadowResult {
  effectiveHeight: number;
  dirX: number;
  dirY: number;
  offsetX: number;
  offsetY: number;
  castLength: number;
  castAngle: number;
  scale: number;
  umbraAlpha: number;
  penumbraAlpha: number;
  stepCount: number;
}

export function computeProjectedShadow(params: ProjectedShadowParams): ProjectedShadowResult {
  const clearanceZ = Math.max(0, params.z);
  const baseHeight = Math.max(0, params.baseHeight ?? 10);
  const footprintLength = Math.max(2, params.footprintLength ?? 12);
  const effectiveHeight = clearanceZ + baseHeight;

  const rawDx = params.lightDirX ?? 0.62;
  const rawDy = params.lightDirY ?? 0.78;
  const len = Math.hypot(rawDx, rawDy) || 1;
  const dirX = rawDx / len;
  const dirY = rawDy / len;

  const slope = Math.max(0.1, params.sunSlope ?? 0.56);
  // Offset moves the projected shadow center down-right along the sun ray proportionally to Z
  const rayShift = (clearanceZ * 0.85 + baseHeight * 0.55) * slope;
  const offsetX = dirX * rayShift;
  const offsetY = dirY * rayShift;

  // Cast shadow length elongates monotonically as Z increases
  const castLength = footprintLength + effectiveHeight * slope * 0.58;

  // Lateral scale tightens slightly at high altitude while opacity softens cleanly
  const scale = Math.max(0.54, 1 - clearanceZ / 165);
  const umbraAlpha = Math.max(0.16, 0.42 - clearanceZ * 0.0025);
  const penumbraAlpha = Math.max(0.07, 0.2 - clearanceZ * 0.0012);
  const stepCount = Math.min(6, Math.max(2, Math.round(2 + (effectiveHeight * slope) / 11)));

  return {
    effectiveHeight,
    dirX,
    dirY,
    offsetX,
    offsetY,
    castLength,
    castAngle: Math.atan2(dirY, dirX),
    scale,
    umbraAlpha,
    penumbraAlpha,
    stepCount,
  };
}

export interface RadarBunkerCluster {
  x: number;
  y: number;
  worldX: number;
  worldY: number;
  size: number;
}

export interface RadarBunkerGeometry {
  tiles: { x: number; y: number }[];
  clusterCentroids: RadarBunkerCluster[];
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.max(0, Math.min(1, value));
}

export function extractRadarBunkerGeometry(params: {
  tiles: string[][];
  cols: number;
  rows: number;
  tileSize: number;
  offsetX: number;
  offsetY: number;
  mapWidth: number;
  mapHeight: number;
}): RadarBunkerGeometry {
  const { tiles, cols, rows, tileSize, offsetX, offsetY, mapWidth, mapHeight } = params;
  const safeW = Math.max(1, mapWidth);
  const safeH = Math.max(1, mapHeight);
  const interiorTiles: { x: number; y: number }[] = [];
  const visited = new Set<string>();
  const clusterCentroids: RadarBunkerCluster[] = [];

  for (let r = 1; r < rows - 1; r++) {
    const row = tiles[r];
    if (!row) continue;
    for (let c = 1; c < cols - 1; c++) {
      if (row[c] !== 'bunker') continue;
      const wx = offsetX + c * tileSize + tileSize / 2;
      const wy = offsetY + r * tileSize + tileSize / 2;
      interiorTiles.push({
        x: clampUnit(wx / safeW),
        y: clampUnit(wy / safeH),
      });

      const key = `${r},${c}`;
      if (visited.has(key)) continue;

      // 4-connected BFS to group adjacent bunker blocks into fortified tactical bases
      const queue: [number, number][] = [[r, c]];
      visited.add(key);
      let sumX = 0;
      let sumY = 0;
      let count = 0;

      while (queue.length > 0) {
        const [cr, cc] = queue.shift()!;
        const cwx = offsetX + cc * tileSize + tileSize / 2;
        const cwy = offsetY + cr * tileSize + tileSize / 2;
        sumX += cwx;
        sumY += cwy;
        count++;

        const neighbors: [number, number][] = [
          [cr - 1, cc],
          [cr + 1, cc],
          [cr, cc - 1],
          [cr, cc + 1],
        ];
        for (const [nr, nc] of neighbors) {
          if (nr <= 0 || nr >= rows - 1 || nc <= 0 || nc >= cols - 1) continue;
          if (tiles[nr]?.[nc] !== 'bunker') continue;
          const nKey = `${nr},${nc}`;
          if (visited.has(nKey)) continue;
          visited.add(nKey);
          queue.push([nr, nc]);
        }
      }

      if (count >= 2) {
        const worldX = sumX / count;
        const worldY = sumY / count;
        clusterCentroids.push({
          x: clampUnit(worldX / safeW),
          y: clampUnit(worldY / safeH),
          worldX,
          worldY,
          size: count,
        });
      }
    }
  }

  return { tiles: interiorTiles, clusterCentroids };
}

export function buildRadarSnapshot(params: {
  mapWidth: number;
  mapHeight: number;
  orientation: 'landscape' | 'portrait';
  bunkerGeometry: RadarBunkerGeometry;
  portal: { x: number; y: number; active: boolean } | null;
  playerSpawns: { x: number; y: number }[];
  targets?: { x: number; y: number; alive: boolean }[];
  convoy?: { x: number; y: number; alive: boolean } | null;
  conquestBases?: {
    label: string;
    x: number;
    y: number;
    owner: 'enemy' | 'neutral' | 'allied';
    progress: number;
  }[];
  roads?: { x: number; y: number }[];
  camView?: { x: number; y: number; w: number; h: number };
  tanks: {
    id: number;
    isPlayer: boolean;
    isWingman?: boolean;
    alive: boolean;
    dying?: boolean;
    downed: boolean;
    x: number;
    y: number;
    turretAngle: number;
    enemyTier?: EnemyTier | 'boss';
  }[];
  mode: GameMode;
  playerColors: readonly string[];
  nearbyRadiusPx?: number;
}) {
  const safeW = Math.max(1, params.mapWidth);
  const safeH = Math.max(1, params.mapHeight);
  const nearbyRadius = Math.max(80, params.nearbyRadiusPx ?? 340);

  const focusTank =
    params.tanks.find((t) => t.isPlayer && t.id === 0 && (t.alive || t.downed)) ??
    params.tanks.find((t) => t.isPlayer && (t.alive || t.downed)) ??
    null;

  const isNearby = (wx: number, wy: number): boolean => {
    if (!focusTank) return false;
    return Math.hypot(wx - focusTank.x, wy - focusTank.y) <= nearbyRadius;
  };

  const bases: import('../types/game').RadarBaseMarker[] = [];

  const isVs = params.mode === '4p_versus' || params.mode === '4p_koth';
  if (params.playerSpawns.length > 0 && !isVs) {
    let sx = 0;
    let sy = 0;
    for (const sp of params.playerSpawns) {
      sx += sp.x;
      sy += sp.y;
    }
    const baseWx = sx / params.playerSpawns.length;
    const baseWy = sy / params.playerSpawns.length;
    bases.push({
      kind: 'allied_base',
      x: clampUnit(baseWx / safeW),
      y: clampUnit(baseWy / safeH),
      active: true,
      nearby: isNearby(baseWx, baseWy),
    });
  }

  for (const cluster of params.bunkerGeometry.clusterCentroids) {
    bases.push({
      kind: 'bunker_base',
      x: cluster.x,
      y: cluster.y,
      nearby: isNearby(cluster.worldX, cluster.worldY),
    });
  }

  if (params.portal) {
    bases.push({
      kind: 'portal',
      x: clampUnit(params.portal.x / safeW),
      y: clampUnit(params.portal.y / safeH),
      active: params.portal.active,
      nearby: isNearby(params.portal.x, params.portal.y),
    });
  }

  if (params.targets) {
    for (const tg of params.targets) {
      if (!tg.alive) continue;
      bases.push({
        kind: 'target_base',
        x: clampUnit(tg.x / safeW),
        y: clampUnit(tg.y / safeH),
        active: true,
        nearby: isNearby(tg.x, tg.y),
      });
    }
  }

  if (params.convoy && params.convoy.alive) {
    bases.push({
      kind: 'allied_base',
      x: clampUnit(params.convoy.x / safeW),
      y: clampUnit(params.convoy.y / safeH),
      active: true,
      nearby: isNearby(params.convoy.x, params.convoy.y),
    });
  }

  if (params.conquestBases) {
    for (const cb of params.conquestBases) {
      bases.push({
        kind:
          cb.owner === 'allied'
            ? 'conquest_allied'
            : cb.owner === 'neutral'
              ? 'conquest_neutral'
              : 'conquest_enemy',
        x: clampUnit(cb.x / safeW),
        y: clampUnit(cb.y / safeH),
        active: cb.owner === 'allied',
        nearby: isNearby(cb.x, cb.y),
        label: cb.label,
        progress: cb.progress,
      });
    }
  }

  const units: import('../types/game').RadarBlip[] = [];
  for (const t of params.tanks) {
    if (!t.alive && !t.downed) continue;
    if (t.dying) continue;

    if (t.isPlayer || t.isWingman) {
      const color = t.isWingman ? '#38BDF8' : (params.playerColors[t.id % params.playerColors.length] ?? '#34D399');
      const kind =
        t.isWingman ? 'ally' : t.id === 0 ? 'self' : isVs ? 'rival' : 'ally';
      units.push({
        id: t.id,
        kind,
        x: clampUnit(t.x / safeW),
        y: clampUnit(t.y / safeH),
        angle: t.turretAngle,
        color,
        downed: t.downed,
      });
    } else {
      const kind =
        t.enemyTier === 'boss'
          ? 'boss'
          : t.enemyTier === 'sniper'
            ? 'sniper'
            : t.enemyTier === 'turret_bunker' || t.enemyTier === 'mortar'
              ? 'turret'
              : 'enemy';
      const color =
        kind === 'boss'
          ? '#F97316'
          : kind === 'sniper'
            ? '#E879F9'
            : kind === 'turret'
              ? '#FACC15'
              : t.enemyTier === 'medic'
                ? '#34D399'
                : '#EF4444';
      units.push({
        id: t.id,
        kind,
        x: clampUnit(t.x / safeW),
        y: clampUnit(t.y / safeH),
        angle: t.turretAngle,
        color,
      });
    }
  }

  return {
    mapWidth: safeW,
    mapHeight: safeH,
    orientation: params.orientation,
    bunkers: params.bunkerGeometry.tiles,
    roads: params.roads,
    camView: params.camView,
    bases,
    units,
  };
}

export type HitZone = 'front' | 'flank' | 'rear';

export function resolveDirectionalHit(params: {
  hitVx: number;
  hitVy: number;
  targetBodyAngle: number;
  flankOptics?: boolean;
}): { zone: HitZone; multiplier: number } {
  const speed = Math.hypot(params.hitVx, params.hitVy);
  if (speed < 0.001) {
    return { zone: 'front', multiplier: 1 };
  }
  const dirX = params.hitVx / speed;
  const dirY = params.hitVy / speed;
  const fwdX = Math.cos(params.targetBodyAngle);
  const fwdY = Math.sin(params.targetBodyAngle);
  // Dot > 0 means projectile travels in the same direction as target faces -> rear hit
  const dot = dirX * fwdX + dirY * fwdY;
  if (dot > 0.45) {
    return { zone: 'rear', multiplier: params.flankOptics ? 1.85 : 1.5 };
  }
  if (dot >= -0.45) {
    return { zone: 'flank', multiplier: params.flankOptics ? 1.45 : 1.25 };
  }
  return { zone: 'front', multiplier: 1 };
}

export interface MutatorMultipliers {
  scoreMult: number;
  scrapMult: number;
  gravityMult: number;
  speedMult: number;
  fireRateMult: number;
  dmgMult: number;
  enemyDmgMult: number;
  enemyCountMult: number;
  extraBounces: number;
  bounceBonusMult: number;
  comboTimerBonus: number;
  zeroArmor: boolean;
  explosiveAmmo: boolean;
  dynamicStorms: boolean;
  vampiricCombat: boolean;
  ricochetMayhem: boolean;
  eliteSwarm: boolean;
  bonusPct: number;
}

export function computeMutatorMultipliers(mutators: readonly MutatorId[] = []): MutatorMultipliers {
  const active = new Set<MutatorId>(mutators);
  let bonusPct = 0;
  for (const m of MUTATORS) {
    if (active.has(m.id)) bonusPct += m.rewardPct;
  }
  const rewardMult = 1 + bonusPct / 100;
  const vampiricCombat = active.has('vampiric_combat');
  const ricochetMayhem = active.has('ricochet_mayhem');
  const eliteSwarm = active.has('elite_swarm');
  return {
    scoreMult: rewardMult,
    scrapMult: rewardMult,
    gravityMult: active.has('low_gravity') ? 0.56 : 1,
    speedMult: active.has('turbo_frenzy') ? 1.25 : 1,
    fireRateMult: active.has('turbo_frenzy') ? 1.25 : 1,
    dmgMult: active.has('explosive_ammo') ? 1.2 : 1,
    enemyDmgMult: vampiricCombat ? 1.25 : 1,
    enemyCountMult: eliteSwarm ? 1.35 : 1,
    extraBounces: ricochetMayhem ? 2 : 0,
    bounceBonusMult: ricochetMayhem ? 1.35 : 1.15,
    comboTimerBonus: eliteSwarm ? 1.5 : 0,
    zeroArmor: active.has('zero_armor'),
    explosiveAmmo: active.has('explosive_ammo'),
    dynamicStorms: active.has('dynamic_storms'),
    vampiricCombat,
    ricochetMayhem,
    eliteSwarm,
    bonusPct,
  };
}

export function computeOffscreenIndicator(params: {
  targetX: number;
  targetY: number;
  viewX: number;
  viewY: number;
  viewW: number;
  viewH: number;
  margin?: number;
}): { x: number; y: number; angle: number; dist: number; offscreen: boolean } {
  const margin = params.margin ?? 20;
  const cx = params.viewX + params.viewW / 2;
  const cy = params.viewY + params.viewH / 2;
  const dx = params.targetX - cx;
  const dy = params.targetY - cy;
  const angle = Math.atan2(dy, dx);
  const dist = Math.hypot(dx, dy);

  const minX = params.viewX + margin;
  const maxX = params.viewX + params.viewW - margin;
  const minY = params.viewY + margin;
  const maxY = params.viewY + params.viewH - margin;
  const offscreen =
    params.targetX < minX ||
    params.targetX > maxX ||
    params.targetY < minY ||
    params.targetY > maxY;

  if (!offscreen) {
    return { x: params.targetX, y: params.targetY, angle, dist, offscreen: false };
  }

  const halfW = Math.max(10, params.viewW / 2 - margin);
  const halfH = Math.max(10, params.viewH / 2 - margin);
  const scaleX = Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : Infinity;
  const scaleY = Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : Infinity;
  const scale = Math.min(scaleX, scaleY);
  return {
    x: cx + dx * scale,
    y: cy + dy * scale,
    angle,
    dist,
    offscreen: true,
  };
}

export interface BossAttackProfile {
  specialKind: 'mine_barrage' | 'mortar_rain' | 'spiral_ring' | 'sweep_laser';
  label: string;
  cooldownSec: number;
  enragedCooldownSec: number;
  accentColor: string;
}

export const BOSS_ATTACK_PROFILES: Record<BossTrophyId, BossAttackProfile> = {
  dreadnought_mk3: {
    specialKind: 'mine_barrage',
    label: 'BARRERA DE MINAS',
    cooldownSec: 7.2,
    enragedCooldownSec: 5.0,
    accentColor: '#F59E0B',
  },
  dreadnought_mk6: {
    specialKind: 'mortar_rain',
    label: 'LLUVIA DE MORTEROS',
    cooldownSec: 6.8,
    enragedCooldownSec: 4.8,
    accentColor: '#FDE047',
  },
  dreadnought_mk9: {
    specialKind: 'spiral_ring',
    label: 'ESPIRAL DE ASEDIO',
    cooldownSec: 6.2,
    enragedCooldownSec: 4.2,
    accentColor: '#FB923C',
  },
  dreadnought_mk12: {
    specialKind: 'sweep_laser',
    label: 'LÁSER DE BARRIDO',
    cooldownSec: 7.6,
    enragedCooldownSec: 5.4,
    accentColor: '#38BDF8',
  },
};

export interface BiomeHazardConfig {
  kind: BiomeHazardKind;
  label: string;
  color: string;
  glowColor: string;
  radius: number;
  cycleSec: number;
  telegraphSec: number;
  activeSec: number;
  damage: number;
  slowMult: number;
  windPushX: number;
  windPushY: number;
}

export function getBiomeHazardConfig(biome: BiomeId): BiomeHazardConfig {
  switch (biome) {
    case 'foundry':
      return {
        kind: 'magma_vent',
        label: 'Fuga de Magma',
        color: '#EA580C',
        glowColor: '#FDE047',
        radius: 42,
        cycleSec: 6.2,
        telegraphSec: 1.5,
        activeSec: 2.0,
        damage: 24,
        slowMult: 0.78,
        windPushX: 0,
        windPushY: 0,
      };
    case 'volcano':
      return {
        kind: 'magma_vent',
        label: 'Erupción Volcánica',
        color: '#DC2626',
        glowColor: '#FDBA74',
        radius: 48,
        cycleSec: 5.4,
        telegraphSec: 1.35,
        activeSec: 2.2,
        damage: 28,
        slowMult: 0.72,
        windPushX: 0,
        windPushY: 0,
      };
    case 'volcano':
      return {
        kind: 'magma_vent',
        label: 'Erupción Volcánica',
        color: '#DC2626',
        glowColor: '#FDBA74',
        radius: 48,
        cycleSec: 5.4,
        telegraphSec: 1.35,
        activeSec: 2.2,
        damage: 28,
        slowMult: 0.72,
        windPushX: 0,
        windPushY: 0,
      };
    case 'citadel':
      return {
        kind: 'plasma_arc',
        label: 'Descarga de Plasma',
        color: '#38BDF8',
        glowColor: '#E0F2FE',
        radius: 44,
        cycleSec: 5.8,
        telegraphSec: 1.35,
        activeSec: 1.6,
        damage: 22,
        slowMult: 0.7,
        windPushX: 0,
        windPushY: 0,
      };
    case 'desert':
    case 'highway':
      return {
        kind: 'sand_gust',
        label: 'Ráfaga de Arena',
        color: '#D97706',
        glowColor: '#FCD34D',
        radius: 56,
        cycleSec: 7.0,
        telegraphSec: 1.4,
        activeSec: 2.8,
        damage: 6,
        slowMult: 0.82,
        windPushX: 140,
        windPushY: -30,
      };
    case 'forest':
      return {
        kind: 'toxic_puddle',
        label: 'Esporas Corrosivas',
        color: '#22C55E',
        glowColor: '#86EFAC',
        radius: 46,
        cycleSec: 6.8,
        telegraphSec: 1.4,
        activeSec: 2.6,
        damage: 14,
        slowMult: 0.65,
        windPushX: 0,
        windPushY: 0,
      };
    case 'coast':
      return {
        kind: 'tidal_surge',
        label: 'Oleada Costera',
        color: '#06B6D4',
        glowColor: '#67E8F9',
        radius: 50,
        cycleSec: 6.8,
        telegraphSec: 1.5,
        activeSec: 2.2,
        damage: 12,
        slowMult: 0.72,
        windPushX: -120,
        windPushY: 45,
      };
    case 'glacier':
      return {
        kind: 'frost_vent',
        label: 'Géiser Glacial',
        color: '#38BDF8',
        glowColor: '#E0F2FE',
        radius: 44,
        cycleSec: 6.4,
        telegraphSec: 1.45,
        activeSec: 2.1,
        damage: 16,
        slowMult: 0.56,
        windPushX: 0,
        windPushY: 0,
      };
    case 'asphalt':
    default:
      return {
        kind: 'crumble_pad',
        label: 'Arco Eléctrico Urbano',
        color: '#F59E0B',
        glowColor: '#FEF08A',
        radius: 40,
        cycleSec: 6.4,
        telegraphSec: 1.5,
        activeSec: 1.7,
        damage: 18,
        slowMult: 0.8,
        windPushX: 0,
        windPushY: 0,
      };
  }
}

export function pickSectorObjective(
  mode: GameMode,
  sector: number,
  isBossSector: boolean
): SectorObjectiveKind {
  if (mode === 'conquest') {
    return 'conquest_bases';
  }
  if (
    isBossSector ||
    mode === 'boss_rush' ||
    mode === '4p_versus' ||
    mode === '4p_koth' ||
    mode === 'time_attack' ||
    mode === 'survival' ||
    mode === 'proving_grounds' ||
    mode === 'tutorial'
  ) {
    return 'exterminate';
  }
  if (sector <= 1) return 'exterminate';
  const nonBossIndex = sector - Math.floor(sector / 3) - 1;
  if (nonBossIndex % 3 === 0) return 'escort_convoy';
  const nonEscortRank = nonBossIndex - Math.floor(nonBossIndex / 3) - 1;
  const subMod = nonEscortRank % 3;
  if (subMod === 0) return 'capture_zone';
  if (subMod === 1) return 'destroy_cores';
  return 'fob_siege';
}

export function rollRunPerkChoices(
  activePerks: readonly PerkId[] = [],
  rng: () => number = Math.random
): PerkId[] {
  const activeSet = new Set(activePerks);
  const available = RUN_PERKS.map((p) => p.id).filter((id) => !activeSet.has(id));
  const pool = available.length >= 3 ? [...available] : RUN_PERKS.map((p) => p.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateDailyContracts(dateKey: string): DailyContractDef[] {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const pool = [...DAILY_CONTRACT_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

export function computeMatchMvp(reports: readonly Omit<PlayerMatchReport, 'isMvp'>[]): {
  mvpIndex: number;
  players: PlayerMatchReport[];
} {
  if (reports.length === 0) {
    return { mvpIndex: -1, players: [] };
  }
  let bestIdx = 0;
  let bestScore = -Infinity;
  reports.forEach((r, idx) => {
    const rating =
      r.kills * 120 +
      r.revives * 160 +
      r.flankCrits * 35 +
      r.rearCrits * 55 +
      r.damageDealt * 0.4 -
      r.damageTaken * 0.08;
    if (rating > bestScore) {
      bestScore = rating;
      bestIdx = idx;
    }
  });
  return {
    mvpIndex: bestIdx,
    players: reports.map((r, idx) => ({ ...r, isMvp: idx === bestIdx })),
  };
}

export function resolveProjectilePalette(
  colorblindMode: boolean,
  isEnemy: boolean,
  isCharged: boolean
): { core: string; fill: string; outline: string } {
  if (isCharged) {
    return colorblindMode
      ? { core: '#FFFFFF', fill: '#38BDF8', outline: '#0C4A6E' }
      : { core: '#FFFFFF', fill: '#38BDF8', outline: '#0284C7' };
  }
  if (colorblindMode) {
    return isEnemy
      ? { core: '#FDF4FF', fill: '#F472B6', outline: '#4A044E' }
      : { core: '#FEFCE8', fill: '#38BDF8', outline: '#082F49' };
  }
  return isEnemy
    ? { core: '#FEF08A', fill: '#FB7185', outline: '#4C0519' }
    : { core: '#FFFFFF', fill: '#FDE047', outline: '#451A03' };
}

export const BOSS_RUSH_STAGES: { sector: number; biome: BiomeId; trophyId: BossTrophyId; label: string }[] = [
  { sector: 3, biome: 'asphalt', trophyId: 'dreadnought_mk3', label: 'ACORAZADO MK-3' },
  { sector: 6, biome: 'desert', trophyId: 'dreadnought_mk6', label: 'ACORAZADO MK-6' },
  { sector: 9, biome: 'foundry', trophyId: 'dreadnought_mk9', label: 'ACORAZADO MK-9' },
  { sector: 12, biome: 'citadel', trophyId: 'dreadnought_mk12', label: 'ACORAZADO MK-12' },
];

function getPreviousDateKey(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return '';
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] - 1));
  return getTodayDateKey(dt);
}

export function computeLoginStreak(
  prev: LoginStreakState | undefined,
  todayKey: string
): LoginStreakState {
  if (!prev || !prev.lastDateKey) {
    return { streak: 1, lastDateKey: todayKey, claimedDateKey: '' };
  }
  if (prev.lastDateKey === todayKey) {
    return {
      streak: Math.max(1, prev.streak || 1),
      lastDateKey: todayKey,
      claimedDateKey: prev.claimedDateKey || '',
    };
  }
  const prevDay = getPreviousDateKey(todayKey);
  const nextStreak = prev.lastDateKey === prevDay ? Math.max(1, prev.streak || 1) + 1 : 1;
  return {
    streak: nextStreak,
    lastDateKey: todayKey,
    claimedDateKey: prev.claimedDateKey || '',
  };
}

export function getStreakRewardScrap(streak: number): number {
  const clamped = Math.max(1, Math.min(7, Math.floor(streak || 1)));
  return 25 + clamped * 10;
}

export function getCurrentWeekKey(date: Date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((tmp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function generateWeeklyChallenges(weekKey: string): WeeklyChallengeDef[] {
  let seed = 0;
  for (let i = 0; i < weekKey.length; i++) {
    seed = (seed * 37 + weekKey.charCodeAt(i)) >>> 0;
  }
  const pool = [...WEEKLY_CHALLENGE_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 2);
}

export function computeDateSeed(dateKey: string): number {
  let seed = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    seed ^= dateKey.charCodeAt(i);
    seed = Math.imul(seed, 16777619) >>> 0;
  }
  return seed;
}

export function getDailyChallengeConfig(dateKey: string): {
  seed: number;
  biome: BiomeId;
  mutators: MutatorId[];
  bonusScrap: number;
} {
  const seed = computeDateSeed(dateKey);
  const biomes: BiomeId[] = [
    'asphalt',
    'desert',
    'highway',
    'forest',
    'foundry',
    'citadel',
    'coast',
    'glacier',
    'volcano',
  ];
  const allMutators: MutatorId[] = ['explosive_ammo', 'low_gravity', 'zero_armor', 'turbo_frenzy'];
  const biome = biomes[seed % biomes.length];
  const mutA = allMutators[(seed >>> 4) % allMutators.length];
  return {
    seed,
    biome,
    mutators: [mutA],
    bonusScrap: 90,
  };
}

export function computeShrinkingZoneRadius(
  elapsedSec: number,
  maxRadius: number,
  minRadius = 110,
  graceSec = 18,
  shrinkDurationSec = 42
): number {
  if (elapsedSec <= graceSec) return maxRadius;
  const t = Math.min(1, (elapsedSec - graceSec) / Math.max(1, shrinkDurationSec));
  return Math.round(maxRadius + (minRadius - maxRadius) * t);
}

export function computeMatchMedals(params: {
  players: readonly PlayerMatchReport[];
  bossesDefeated: number;
  objectivesDone: number;
  barrelsDetonated: number;
  bestCombo: number;
  victory: boolean;
}): MatchMedal[] {
  const medals: MatchMedal[] = [];
  const totalKills = params.players.reduce((s, p) => s + p.kills, 0);
  const totalCrits = params.players.reduce((s, p) => s + p.flankCrits + p.rearCrits, 0);
  const totalRevives = params.players.reduce((s, p) => s + p.revives, 0);
  const totalTaken = params.players.reduce((s, p) => s + p.damageTaken, 0);

  if (params.victory && totalTaken === 0 && totalKills >= 3) {
    medals.push({
      id: 'untouchable',
      label: 'Intocable',
      desc: 'Victoria sin recibir daño.',
      accent: 'sky',
    });
  }
  if (totalCrits >= 5) {
    medals.push({
      id: 'flank_surgeon',
      label: 'Cirujano de Flanco',
      desc: '5+ críticos por flanco o retaguardia.',
      accent: 'amber',
    });
  }
  if (params.bossesDefeated >= 1) {
    medals.push({
      id: 'boss_hunter',
      label: 'Cazador de Acorazados',
      desc: `${params.bossesDefeated} jefe${params.bossesDefeated > 1 ? 's' : ''} abatido${params.bossesDefeated > 1 ? 's' : ''}.`,
      accent: 'rose',
    });
  }
  if (params.barrelsDetonated >= 2) {
    medals.push({
      id: 'demolition',
      label: 'Demolición',
      desc: `${params.barrelsDetonated} barriles detonados en cadena.`,
      accent: 'amber',
    });
  }
  if (params.bestCombo >= 5) {
    medals.push({
      id: 'steel_streak',
      label: 'Racha de Acero',
      desc: `Combo máximo x${params.bestCombo}.`,
      accent: 'violet',
    });
  }
  if (totalRevives >= 1) {
    medals.push({
      id: 'lifesaver',
      label: 'Ángel de Escuadrón',
      desc: `${totalRevives} rescate${totalRevives > 1 ? 's' : ''} completado${totalRevives > 1 ? 's' : ''}.`,
      accent: 'emerald',
    });
  }
  if (params.objectivesDone >= 1) {
    medals.push({
      id: 'tactician',
      label: 'Táctico de Sector',
      desc: `${params.objectivesDone} objetivo${params.objectivesDone > 1 ? 's' : ''} asegurado${params.objectivesDone > 1 ? 's' : ''}.`,
      accent: 'sky',
    });
  }
  return medals.slice(0, 4);
}

export function getMasteryRank(xp: number): {
  level: number;
  xp: number;
  nextThreshold: number | null;
  progressPct: number;
} {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  let level = 1;
  for (let i = 1; i < MASTERY_THRESHOLDS.length; i++) {
    if (safeXp >= MASTERY_THRESHOLDS[i]) {
      level = i + 1;
    }
  }
  const nextThreshold = level < MASTERY_THRESHOLDS.length ? MASTERY_THRESHOLDS[level] : null;
  const prevThreshold = MASTERY_THRESHOLDS[level - 1] ?? 0;
  const progressPct =
    nextThreshold === null
      ? 100
      : Math.min(
          100,
          Math.round(((safeXp - prevThreshold) / Math.max(1, nextThreshold - prevThreshold)) * 100)
        );
  return { level, xp: safeXp, nextThreshold, progressPct };
}

export function canPrestige(profile: UserProfile): boolean {
  const p1 = profile.players[0];
  if (!p1) return false;
  const upSum =
    p1.upgrades.armor +
    p1.upgrades.thruster +
    p1.upgrades.cannon +
    p1.upgrades.ricochet +
    p1.upgrades.shieldMagnet;
  return upSum >= 25;
}

export function getPrestigeRankTitle(prestigeLevel: number): string {
  if (prestigeLevel <= 0) return 'Sin Prestigio';
  if (prestigeLevel === 1) return 'As Dorado I';
  if (prestigeLevel === 2) return 'Comandante Áureo II';
  if (prestigeLevel === 3) return 'Mariscal de Acero III';
  return `Leyenda Bastión ★${prestigeLevel}`;
}

export function pickArenaEvent(
  sector: number,
  rng: () => number = Math.random
): ArenaEventKind {
  const pool: ArenaEventKind[] = [
    'meteor_shower',
    'fire_storm',
    'blackout',
    'overcharge_storm',
    'electric_fog',
    'artillery_barrage',
    'lightning_storm',
  ];
  const idx = Math.floor(rng() * pool.length + Math.max(0, sector)) % pool.length;
  return pool[idx];
}

export function getArenaEventLabel(kind: ArenaEventKind): string {
  switch (kind) {
    case 'meteor_shower':
      return 'Lluvia de Meteoros';
    case 'fire_storm':
      return 'Tormenta de Fuego';
    case 'blackout':
      return 'Apagón Táctico';
    case 'overcharge_storm':
      return 'Tormenta de Sobrecarga';
    case 'electric_fog':
      return 'Niebla Eléctrica';
    case 'artillery_barrage':
      return 'Bombardeo de Artillería';
    case 'lightning_storm':
      return 'Tormenta de Rayos';
    default:
      return '';
  }
}

export function computeDoctrinePointsTotal(
  profile: Pick<UserProfile, 'prestigeLevel' | 'unlockedAchievements' | 'bossTrophies'>
): number {
  const prestigePts = Math.max(0, profile.prestigeLevel ?? 0) * 3;
  const achievementPts = profile.unlockedAchievements?.length ?? 0;
  const trophyPts = profile.bossTrophies?.length ?? 0;
  return prestigePts + achievementPts + trophyPts;
}

export function computeDoctrinePointsSpent(doctrines?: DoctrineRanks): number {
  if (!doctrines) return 0;
  let total = 0;
  for (const def of COMMANDER_DOCTRINES) {
    const rank = Math.max(0, Math.min(def.maxRank, Math.floor(doctrines[def.id] ?? 0)));
    total += rank;
  }
  return total;
}

export interface DoctrineModifiers {
  bonusHp: number;
  bonusShield: number;
  healMult: number;
  shieldRegenMult: number;
  bossDmgMult: number;
  wallDmgMult: number;
  extraSecondaryAmmo: number;
  critMultBonus: number;
  scrapMult: number;
  abilityCooldownMult: number;
  aiAllyMult: number;
  totalRanks: number;
}

export function computeDoctrineModifiers(doctrines?: DoctrineRanks): DoctrineModifiers {
  const rankOf = (id: DoctrineId) => Math.max(0, Math.min(3, Math.floor(doctrines?.[id] ?? 0)));
  const rArmor = rankOf('armor_plating');
  const rRepair = rankOf('emergency_repair');
  const rSiege = rankOf('siege_breach');
  const rMunitions = rankOf('munitions_expert');
  const rScrap = rankOf('scrap_logistics');
  const rDrone = rankOf('drone_overclock');
  const totalRanks = rArmor + rRepair + rSiege + rMunitions + rScrap + rDrone;

  return {
    bonusHp: rArmor * 18,
    bonusShield: rArmor * 10,
    healMult: 1 + rRepair * 0.15,
    shieldRegenMult: 1 + rRepair * 0.25,
    bossDmgMult: 1 + rSiege * 0.12,
    wallDmgMult: 1 + rSiege * 0.35,
    extraSecondaryAmmo: rMunitions >= 1 ? 1 : 0,
    critMultBonus: rMunitions * 0.1,
    scrapMult: 1 + rScrap * 0.15,
    abilityCooldownMult: Math.max(0.7, 1 - rScrap * 0.08),
    aiAllyMult: 1 + rDrone * 0.18,
    totalRanks,
  };
}

