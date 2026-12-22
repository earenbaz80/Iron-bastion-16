import { describe, expect, it } from 'vitest';
import {
  CHASSIS_SPECS,
  COMMANDER_DOCTRINES,
  createDefaultProfile,
  PASSIVE_MODULES,
  PHOTO_FILTERS,
  SECONDARY_WEAPONS,
  TURRET_SPECS,
} from '../src/data/constants';
import {
  BOSS_ATTACK_PROFILES,
  BOSS_RUSH_STAGES,
  buildRadarSnapshot,
  calculateKillPoints,
  calculateStreakMultiplier,
  canPrestige,
  computeDoctrineModifiers,
  computeDoctrinePointsSpent,
  computeDoctrinePointsTotal,
  computeKeyboardTurretAngle,
  computeLoginStreak,
  computeMatchMedals,
  computeMatchMvp,
  computeMutatorMultipliers,
  computeOffscreenIndicator,
  computeProjectedShadow,
  computeShrinkingZoneRadius,
  computeWeatherVelocity,
  extractRadarBunkerGeometry,
  generateDailyContracts,
  generateWeeklyChallenges,
  getArenaEventLabel,
  getBiomeHazardConfig,
  getCurrentWeekKey,
  getDailyChallengeConfig,
  getDifficultyEnemyScaling,
  getMasteryRank,
  getPrestigeRankTitle,
  getStreakRewardScrap,
  getTodayDateKey,
  getWeatherGameplayEffects,
  lerpAngle,
  normalizeAngle,
  pickArenaEvent,
  pickEnemyTierForRoll,
  pickSectorObjective,
  resolveDamageApplication,
  resolveDirectionalHit,
  resolveProjectilePalette,
  resolveVersusMatchResult,
  rollRunPerkChoices,
  rotateAvoidAbyssVector,
} from '../src/engine/gameLogic';
import { WeatherAndParticleSystem } from '../src/engine/weatherAndParticles';
import { soundEngine } from '../src/audio/soundEngine';

describe('Engine math, AI & scoring logic', () => {
  it('normalizes angles within [-PI, PI] and interpolates shortest arc', () => {
    expect(normalizeAngle(Math.PI * 3)).toBeCloseTo(Math.PI, 5);
    expect(normalizeAngle(-Math.PI * 3)).toBeCloseTo(-Math.PI, 5);

    const lerped = lerpAngle(Math.PI - 0.1, -Math.PI + 0.1, 0.5);
    expect(Math.abs(normalizeAngle(lerped))).toBeCloseTo(Math.PI, 5);
  });

  it('rotates keyboard-only turret proportionally to dt across framerates', () => {
    const start = 0;
    // Simulate 1 second at 60Hz vs 144Hz
    let angle60 = start;
    for (let i = 0; i < 60; i++) {
      angle60 = computeKeyboardTurretAngle(angle60, false, true, 1 / 60) ?? angle60;
    }
    let angle144 = start;
    for (let i = 0; i < 144; i++) {
      angle144 = computeKeyboardTurretAngle(angle144, false, true, 1 / 144) ?? angle144;
    }
    expect(angle60).toBeCloseTo(3.2, 5);
    expect(angle144).toBeCloseTo(3.2, 5);
    expect(computeKeyboardTurretAngle(1.0, false, false, 1 / 60)).toBeNull();
    expect(computeKeyboardTurretAngle(1.0, true, true, 1 / 60)).toBeNull();
  });

  it('rotates AI abyss-avoidance vector cleanly by 90 degrees without collapsing', () => {
    const rightVec = { moveX: 1, moveY: 0 };
    const ccw = rotateAvoidAbyssVector(rightVec.moveX, rightVec.moveY, 1);
    expect(ccw.moveX).toBeCloseTo(0, 6);
    expect(ccw.moveY).toBeCloseTo(1, 6);

    const cw = rotateAvoidAbyssVector(rightVec.moveX, rightVec.moveY, -1);
    expect(cw.moveX).toBeCloseTo(0, 6);
    expect(cw.moveY).toBeCloseTo(-1, 6);

    const diag = rotateAvoidAbyssVector(0.6, 0.8, 1);
    expect(Math.hypot(diag.moveX, diag.moveY)).toBeCloseTo(1, 6);
  });

  it('computes streak multipliers and kill scores per mode', () => {
    expect(calculateStreakMultiplier(0, '1p_campaign')).toBe(1);
    expect(calculateStreakMultiplier(12, '1p_campaign')).toBe(8);
    expect(calculateStreakMultiplier(12, 'time_attack')).toBe(10);

    expect(calculateKillPoints('grunt', 3, '1p_campaign')).toEqual({
      points: 414,
      multiplier: 3,
    });
    expect(calculateKillPoints('heavy', 10, 'time_attack')).toEqual({
      points: 2875,
      multiplier: 10,
    });
    expect(calculateKillPoints('boss', 5, '1p_campaign')).toEqual({
      points: 6900,
      multiplier: 5,
    });
  });

  it('absorbs shield damage before reducing hull HP', () => {
    expect(resolveDamageApplication({ hp: 100, shield: 30, amount: 20 })).toEqual({
      nextHp: 100,
      nextShield: 10,
      shieldAbsorbed: 20,
      hullDamage: 0,
      destroyed: false,
    });

    expect(resolveDamageApplication({ hp: 100, shield: 15, amount: 40 })).toEqual({
      nextHp: 75,
      nextShield: 0,
      shieldAbsorbed: 15,
      hullDamage: 25,
      destroyed: false,
    });

    expect(resolveDamageApplication({ hp: 20, shield: 0, amount: 35 })).toEqual({
      nextHp: 0,
      nextShield: 0,
      shieldAbsorbed: 0,
      hullDamage: 35,
      destroyed: true,
    });
  });

  it('does not attribute 4P Versus bot wins as human victories', () => {
    const botWin = resolveVersusMatchResult({
      winnerIsBot: true,
      winnerKills: 7,
      p1Kills: 2,
      winnerCallsign: 'BOT-3',
      champIndex: 2,
    });
    expect(botWin).toEqual({
      victory: false,
      score: 1000,
      kills: 2,
      winnerCallsign: 'BOT-3',
    });

    const humanWin = resolveVersusMatchResult({
      winnerIsBot: false,
      winnerKills: 5,
      p1Kills: 5,
      winnerCallsign: 'PILOTO-1',
      champIndex: 0,
    });
    expect(humanWin).toEqual({
      victory: true,
      score: 4000,
      kills: 5,
      winnerCallsign: 'PILOTO-1',
    });
  });

  it('scales enemy stats, tier composition, and kill score rewards by difficulty', () => {
    const cadetW1 = getDifficultyEnemyScaling('cadet', 1);
    const vetW1 = getDifficultyEnemyScaling('veteran', 1);
    const eliteW1 = getDifficultyEnemyScaling('elite', 1);
    const eliteW4 = getDifficultyEnemyScaling('elite', 4);

    expect(cadetW1.hpScale).toBeLessThan(vetW1.hpScale);
    expect(eliteW1.hpScale).toBeGreaterThan(vetW1.hpScale);
    expect(eliteW1.fireRateScale).toBeGreaterThan(cadetW1.fireRateScale);
    expect(eliteW4.dmgScale).toBeGreaterThan(eliteW1.dmgScale);

    // Cadet sector 1 keeps sniper/heavy out of early rolls
    expect(pickEnemyTierForRoll('cadet', 1, 0.1)).toBe('gatling');
    expect(pickEnemyTierForRoll('cadet', 1, 0.8)).toBe('grunt');

    // Elite deploys specialized tiers right from sector 1
    expect(pickEnemyTierForRoll('elite', 1, 0.1)).toBe('sniper');
    expect(pickEnemyTierForRoll('elite', 1, 0.55)).toBe('heavy');

    // Score rewards scale appropriately by difficulty
    const vetPts = calculateKillPoints('heavy', 2, '1p_campaign', 'veteran');
    const elitePts = calculateKillPoints('heavy', 2, '1p_campaign', 'elite');
    const cadetPts = calculateKillPoints('heavy', 2, '1p_campaign', 'cadet');
    expect(vetPts.points).toBe(575);
    expect(elitePts.points).toBe(775);
    expect(cadetPts.points).toBe(425);
  });

  it('reduces visibility in heavy fog/sandstorm and alters tank traction and wind drift', () => {
    const clear = getWeatherGameplayEffects('clear');
    const rain = getWeatherGameplayEffects('rain');
    const heavyFog = getWeatherGameplayEffects('heavy_fog');
    const sandstorm = getWeatherGameplayEffects('sandstorm');

    expect(clear.shroudAlpha).toBe(0);
    expect(heavyFog.visibilityRadius).toBeLessThan(rain.visibilityRadius);
    expect(heavyFog.aiSightRange).toBeLessThan(clear.aiSightRange);
    expect(sandstorm.aiSightRange).toBeLessThan(clear.aiSightRange);
    expect(sandstorm.speedMult).toBeLessThan(1);

    // Clear weather stops immediately when input drops to zero
    const clearStop = computeWeatherVelocity({
      currentVx: 140,
      currentVy: 0,
      moveX: 0,
      moveY: 0,
      baseSpeed: 140,
      grounded: true,
      weather: 'clear',
      dt: 1 / 60,
    });
    expect(clearStop.vx).toBe(0);

    // Rain & snow retain slide momentum instead of snapping to zero
    const rainSlide = computeWeatherVelocity({
      currentVx: 140,
      currentVy: 0,
      moveX: 0,
      moveY: 0,
      baseSpeed: 140,
      grounded: true,
      weather: 'rain',
      dt: 1 / 60,
    });
    expect(rainSlide.vx).toBeGreaterThan(90);
    expect(rainSlide.vx).toBeLessThan(140);

    // Sandstorm crosswind nudges moving or airborne tanks eastward
    const sandDrift = computeWeatherVelocity({
      currentVx: 0,
      currentVy: 100,
      moveX: 0,
      moveY: 1,
      baseSpeed: 140,
      grounded: false,
      weather: 'sandstorm',
      dt: 0.5,
    });
    expect(sandDrift.vx).toBeGreaterThan(10);
  });

  it('spawns, updates, and decays 16-bit gunshot and explosion particles cleanly', () => {
    const fx = new WeatherAndParticleSystem();
    fx.reset('clear', 960, 640);

    // Tank shot spawns muzzle flash, smoke vents, shockwave (heavy), and forward directional sparks
    fx.spawnMuzzleFlash(200, 300, 8, 0, '#FDE047', 'heavy');
    expect(fx.flashes.length).toBe(1);
    expect(fx.sparks.length).toBeGreaterThanOrEqual(8);
    expect(fx.smoke.length).toBe(3);
    expect(fx.shockwaves.length).toBe(1);

    // Projectile tracer spark
    fx.spawnShotTracer(220, 300, 8, 300, 0, '#38BDF8');
    expect(fx.sparks.length).toBeGreaterThanOrEqual(9);

    // Tank explosion spawns pixel explosion, blast cross-flare, embers, shrapnel, sparks, shockwave, smoke
    fx.spawnTankExplosion(400, 320, 4, ['#EF4444', '#FACC15'], true);
    expect(fx.blastFlares.length).toBeGreaterThanOrEqual(1);
    expect(fx.pixelExplosions.length).toBeGreaterThanOrEqual(4);
    expect(fx.embers.length).toBeGreaterThanOrEqual(20);
    expect(fx.shrapnel.length).toBeGreaterThanOrEqual(20);
    expect(fx.shockwaves.length).toBeGreaterThanOrEqual(3);

    // Advance simulation until short-lived flashes, blast flares, and sparks decay
    for (let step = 0; step < 60; step++) {
      fx.update(0.05, () => true);
    }
    expect(fx.flashes.length).toBe(0);
    expect(fx.blastFlares.length).toBe(0);
    expect(fx.sparks.length).toBe(0);
  });

  it('computes Z-axis projected shadow length, ground offset, scale, and alpha attenuation', () => {
    const grounded = computeProjectedShadow({ z: 0, baseHeight: 10, footprintLength: 42 });
    const midJump = computeProjectedShadow({ z: 25, baseHeight: 10, footprintLength: 42 });
    const highJump = computeProjectedShadow({ z: 60, baseHeight: 10, footprintLength: 42 });

    // Light comes from upper-left so cast offsets push toward +X, +Y
    expect(grounded.offsetX).toBeGreaterThan(0);
    expect(grounded.offsetY).toBeGreaterThan(0);
    expect(grounded.scale).toBe(1);

    // Increasing Z monotonically lengthens the shadow and shifts it across the floor
    expect(midJump.castLength).toBeGreaterThan(grounded.castLength);
    expect(highJump.castLength).toBeGreaterThan(midJump.castLength);
    expect(midJump.offsetX).toBeGreaterThan(grounded.offsetX);
    expect(highJump.offsetX).toBeGreaterThan(midJump.offsetX);
    expect(highJump.offsetY).toBeGreaterThan(midJump.offsetY);

    // Altitude contracts lateral footprint slightly and softens opacity without vanishing
    expect(highJump.scale).toBeLessThan(grounded.scale);
    expect(highJump.umbraAlpha).toBeLessThan(grounded.umbraAlpha);
    expect(highJump.umbraAlpha).toBeGreaterThanOrEqual(0.16);
    expect(highJump.penumbraAlpha).toBeLessThan(highJump.umbraAlpha);

    // Projectiles at elevated Z cast noticeably longer streaks than low-flying bolts
    const lowBolt = computeProjectedShadow({ z: 6, baseHeight: 2, footprintLength: 8 });
    const highBolt = computeProjectedShadow({ z: 36, baseHeight: 2, footprintLength: 8 });
    expect(highBolt.castLength).toBeGreaterThan(lowBolt.castLength + 8);
    expect(highBolt.offsetY).toBeGreaterThan(lowBolt.offsetY);

    // Negative Z clamps cleanly without negative cast lengths
    const belowZero = computeProjectedShadow({ z: -12, baseHeight: 8, footprintLength: 10 });
    expect(belowZero.castLength).toBeGreaterThan(10);
    expect(belowZero.scale).toBe(1);
  });

  it('extracts interior bunker clusters and builds real-time radar snapshots with nearby base flags', () => {
    // 6x5 grid with perimeter bunkers (must be ignored) and one 2-tile interior bunker base + 1 solo block
    const tiles = [
      ['bunker', 'bunker', 'bunker', 'bunker', 'bunker', 'bunker'],
      ['bunker', 'floor', 'bunker', 'bunker', 'floor', 'bunker'],
      ['bunker', 'floor', 'floor', 'floor', 'floor', 'bunker'],
      ['bunker', 'floor', 'floor', 'floor', 'bunker', 'bunker'],
      ['bunker', 'bunker', 'bunker', 'bunker', 'bunker', 'bunker'],
    ];
    const geom = extractRadarBunkerGeometry({
      tiles,
      cols: 6,
      rows: 5,
      tileSize: 100,
      offsetX: 0,
      offsetY: 0,
      mapWidth: 600,
      mapHeight: 500,
    });

    // Only the 3 interior bunker tiles should appear (2 clustered + 1 single block)
    expect(geom.tiles).toHaveLength(3);
    // Only the 2-tile connected formation becomes a tactical bunker_base centroid
    expect(geom.clusterCentroids).toHaveLength(1);
    expect(geom.clusterCentroids[0].size).toBe(2);
    expect(geom.clusterCentroids[0].worldX).toBeCloseTo(300, 3);
    expect(geom.clusterCentroids[0].worldY).toBeCloseTo(150, 3);

    const coopRadar = buildRadarSnapshot({
      mapWidth: 600,
      mapHeight: 500,
      orientation: 'landscape',
      bunkerGeometry: geom,
      portal: { x: 520, y: 420, active: true },
      playerSpawns: [{ x: 100, y: 150 }],
      targets: [
        { x: 150, y: 200, alive: true },
        { x: 400, y: 400, alive: false },
      ],
      tanks: [
        { id: 0, isPlayer: true, alive: true, downed: false, x: 120, y: 150, turretAngle: 0 },
        { id: 1, isPlayer: true, alive: false, downed: true, x: 180, y: 200, turretAngle: 1 },
        { id: 10, isPlayer: false, alive: true, downed: false, x: 480, y: 300, turretAngle: Math.PI, enemyTier: 'boss' },
        { id: 11, isPlayer: false, alive: true, downed: false, x: 450, y: 120, turretAngle: 0, enemyTier: 'sniper' },
        { id: 12, isPlayer: false, alive: false, dying: true, downed: false, x: 300, y: 300, turretAngle: 0, enemyTier: 'grunt' },
      ],
      mode: '2p_coop',
      playerColors: ['#34D399', '#38BDF8', '#FBBF24', '#F472B6'],
      nearbyRadiusPx: 250,
    });

    // Units exclude dead/dying enemies, classify self, downed ally, boss, sniper
    expect(coopRadar.units.map((u) => u.kind)).toEqual(['self', 'ally', 'boss', 'sniper']);
    expect(coopRadar.units[1].downed).toBe(true);

    // Bases: allied_base (near: 20px away), bunker_base (near: 180px away), portal (far: >480px), 1 alive target_base (near)
    const alliedBase = coopRadar.bases.find((b) => b.kind === 'allied_base');
    const bunkerBase = coopRadar.bases.find((b) => b.kind === 'bunker_base');
    const portalBase = coopRadar.bases.find((b) => b.kind === 'portal');
    const targetBases = coopRadar.bases.filter((b) => b.kind === 'target_base');

    expect(alliedBase?.nearby).toBe(true);
    expect(bunkerBase?.nearby).toBe(true);
    expect(portalBase?.active).toBe(true);
    expect(portalBase?.nearby).toBe(false);
    expect(targetBases).toHaveLength(1);
    expect(targetBases[0].nearby).toBe(true);

    // 4P Versus omits shared allied_base and labels other players as rivals
    const versusRadar = buildRadarSnapshot({
      mapWidth: 600,
      mapHeight: 500,
      orientation: 'portrait',
      bunkerGeometry: geom,
      portal: null,
      playerSpawns: [{ x: 100, y: 100 }],
      tanks: [
        { id: 0, isPlayer: true, alive: true, downed: false, x: 100, y: 100, turretAngle: 0 },
        { id: 1, isPlayer: true, alive: true, downed: false, x: 500, y: 400, turretAngle: 0 },
      ],
      mode: '4p_versus',
      playerColors: ['#34D399', '#38BDF8'],
    });
    expect(versusRadar.orientation).toBe('portrait');
    expect(versusRadar.bases.some((b) => b.kind === 'allied_base')).toBe(false);
    expect(versusRadar.units.map((u) => u.kind)).toEqual(['self', 'rival']);
  });

  it('rolls, scores, and maps mortar, kamikaze, and turret_bunker units onto radar', () => {
    // Roll tiers across Veteran wave 3 and Elite wave 2
    expect(pickEnemyTierForRoll('veteran', 3, 0.58)).toBe('kamikaze');
    expect(pickEnemyTierForRoll('veteran', 3, 0.68)).toBe('mortar');
    expect(pickEnemyTierForRoll('veteran', 3, 0.93)).toBe('turret_bunker');
    expect(pickEnemyTierForRoll('elite', 2, 0.94)).toBe('turret_bunker');

    // Kill points for new tiers
    expect(calculateKillPoints('kamikaze', 2, '1p_campaign', 'veteran').points).toBe(368);
    expect(calculateKillPoints('mortar', 2, '1p_campaign', 'veteran').points).toBe(483);
    expect(calculateKillPoints('turret_bunker', 2, '1p_campaign', 'veteran').points).toBe(575);

    // Radar classifies mortar and turret_bunker as 'turret'
    const radar = buildRadarSnapshot({
      mapWidth: 600,
      mapHeight: 500,
      orientation: 'landscape',
      bunkerGeometry: { tiles: [], clusterCentroids: [] },
      portal: null,
      playerSpawns: [{ x: 80, y: 80 }],
      tanks: [
        { id: 0, isPlayer: true, alive: true, downed: false, x: 80, y: 80, turretAngle: 0 },
        { id: 20, isPlayer: false, alive: true, downed: false, x: 240, y: 120, turretAngle: 0, enemyTier: 'mortar' },
        { id: 21, isPlayer: false, alive: true, downed: false, x: 360, y: 240, turretAngle: 0, enemyTier: 'turret_bunker' },
        { id: 22, isPlayer: false, alive: true, downed: false, x: 420, y: 280, turretAngle: 0, enemyTier: 'kamikaze' },
      ],
      mode: '1p_campaign',
      playerColors: ['#F59E0B'],
    });

    expect(radar.units.map((u) => u.kind)).toEqual(['self', 'turret', 'turret', 'enemy']);
  });

  it('resolves directional front, flank, and rear critical hits with optional flank optics', () => {
    // Target faces east (angle = 0)
    // Incoming shot heading east (same direction) => rear hit
    expect(resolveDirectionalHit({ hitVx: 200, hitVy: 0, targetBodyAngle: 0 })).toEqual({
      zone: 'rear',
      multiplier: 1.5,
    });
    expect(
      resolveDirectionalHit({ hitVx: 200, hitVy: 0, targetBodyAngle: 0, flankOptics: true })
    ).toEqual({
      zone: 'rear',
      multiplier: 1.85,
    });

    // Incoming shot heading south (perpendicular) => flank hit
    expect(resolveDirectionalHit({ hitVx: 0, hitVy: 200, targetBodyAngle: 0 })).toEqual({
      zone: 'flank',
      multiplier: 1.25,
    });
    expect(
      resolveDirectionalHit({ hitVx: 0, hitVy: 200, targetBodyAngle: 0, flankOptics: true })
    ).toEqual({
      zone: 'flank',
      multiplier: 1.45,
    });

    // Incoming shot heading west (head-on) => front hit
    expect(resolveDirectionalHit({ hitVx: -200, hitVy: 0, targetBodyAngle: 0 })).toEqual({
      zone: 'front',
      multiplier: 1,
    });

    // Zero velocity safely defaults to front hit
    expect(resolveDirectionalHit({ hitVx: 0, hitVy: 0, targetBodyAngle: 0 })).toEqual({
      zone: 'front',
      multiplier: 1,
    });
  });

  it('computes stacked mutator multipliers and gameplay flags accurately', () => {
    const none = computeMutatorMultipliers([]);
    expect(none.bonusPct).toBe(0);
    expect(none.scoreMult).toBe(1);
    expect(none.scrapMult).toBe(1);
    expect(none.gravityMult).toBe(1);
    expect(none.zeroArmor).toBe(false);
    expect(none.explosiveAmmo).toBe(false);

    const all = computeMutatorMultipliers([
      'explosive_ammo',
      'low_gravity',
      'zero_armor',
      'turbo_frenzy',
    ]);
    expect(all.bonusPct).toBe(95);
    expect(all.scoreMult).toBeCloseTo(1.95, 5);
    expect(all.scrapMult).toBeCloseTo(1.95, 5);
    expect(all.gravityMult).toBeCloseTo(0.56, 5);
    expect(all.speedMult).toBe(1.25);
    expect(all.fireRateMult).toBe(1.25);
    expect(all.dmgMult).toBe(1.2);
    expect(all.zeroArmor).toBe(true);
    expect(all.explosiveAmmo).toBe(true);
  });

  it('clamps off-screen threat indicators to camera bounds while leaving on-screen targets untouched', () => {
    const inside = computeOffscreenIndicator({
      targetX: 400,
      targetY: 250,
      viewX: 0,
      viewY: 0,
      viewW: 800,
      viewH: 500,
      margin: 20,
    });
    expect(inside.offscreen).toBe(false);
    expect(inside.x).toBe(400);
    expect(inside.y).toBe(250);

    const farRight = computeOffscreenIndicator({
      targetX: 1400,
      targetY: 250,
      viewX: 0,
      viewY: 0,
      viewW: 800,
      viewH: 500,
      margin: 20,
    });
    expect(farRight.offscreen).toBe(true);
    expect(farRight.x).toBeCloseTo(780, 3);
    expect(farRight.y).toBeCloseTo(250, 3);
    expect(farRight.angle).toBeCloseTo(0, 5);

    const farTopLeft = computeOffscreenIndicator({
      targetX: -500,
      targetY: -400,
      viewX: 0,
      viewY: 0,
      viewW: 800,
      viewH: 500,
      margin: 20,
    });
    expect(farTopLeft.offscreen).toBe(true);
    expect(farTopLeft.x).toBeGreaterThanOrEqual(20);
    expect(farTopLeft.y).toBeGreaterThanOrEqual(20);
  });

  it('defines distinct unique special attack profiles for MK-3 through MK-12 bosses', () => {
    const profiles = [
      BOSS_ATTACK_PROFILES.dreadnought_mk3,
      BOSS_ATTACK_PROFILES.dreadnought_mk6,
      BOSS_ATTACK_PROFILES.dreadnought_mk9,
      BOSS_ATTACK_PROFILES.dreadnought_mk12,
    ];
    const kinds = profiles.map((p) => p.specialKind);
    expect(new Set(kinds).size).toBe(4);
    expect(kinds).toEqual(['mine_barrage', 'mortar_rain', 'spiral_ring', 'sweep_laser']);
    for (const p of profiles) {
      expect(p.enragedCooldownSec).toBeLessThan(p.cooldownSec);
      expect(p.label.length).toBeGreaterThan(0);
    }
  });

  it('provides unique biome hazard configs and rotates non-boss sector objectives', () => {
    expect(getBiomeHazardConfig('foundry').kind).toBe('magma_vent');
    expect(getBiomeHazardConfig('citadel').kind).toBe('plasma_arc');
    expect(getBiomeHazardConfig('desert').kind).toBe('sand_gust');
    expect(getBiomeHazardConfig('forest').kind).toBe('toxic_puddle');
    expect(getBiomeHazardConfig('asphalt').kind).toBe('crumble_pad');

    expect(pickSectorObjective('1p_campaign', 1, false)).toBe('exterminate');
    expect(pickSectorObjective('1p_campaign', 2, false)).toBe('capture_zone');
    expect(pickSectorObjective('1p_campaign', 4, false)).toBe('destroy_cores');
    expect(pickSectorObjective('1p_campaign', 3, true)).toBe('exterminate');
    expect(pickSectorObjective('boss_rush', 2, true)).toBe('exterminate');
  });

  it('rolls 3 distinct run perks, deterministic daily contracts, MVP, colorblind palettes, and Boss Rush stages', () => {
    const perks = rollRunPerkChoices(['heavy_shells', 'rapid_reload'], () => 0.1);
    expect(perks).toHaveLength(3);
    expect(new Set(perks).size).toBe(3);
    expect(perks).not.toContain('heavy_shells');
    expect(perks).not.toContain('rapid_reload');

    const dateKey = getTodayDateKey(new Date('2026-12-19T12:00:00Z'));
    expect(dateKey).toBe('2026-12-19');
    const c1 = generateDailyContracts(dateKey);
    const c2 = generateDailyContracts(dateKey);
    expect(c1).toHaveLength(3);
    expect(c1.map((c) => c.id)).toEqual(c2.map((c) => c.id));

    const mvp = computeMatchMvp([
      { id: 0, callsign: 'P1', kills: 4, revives: 0, shotsFired: 10, shotsHit: 6, flankCrits: 1, rearCrits: 0, damageDealt: 300, damageTaken: 100 },
      { id: 1, callsign: 'P2', kills: 7, revives: 2, shotsFired: 12, shotsHit: 9, flankCrits: 3, rearCrits: 2, damageDealt: 640, damageTaken: 40 },
    ]);
    expect(mvp.mvpIndex).toBe(1);
    expect(mvp.players[1].isMvp).toBe(true);
    expect(mvp.players[0].isMvp).toBe(false);

    expect(resolveProjectilePalette(true, true, false).fill).toBe('#F472B6');
    expect(resolveProjectilePalette(true, false, false).fill).toBe('#38BDF8');
    expect(BOSS_RUSH_STAGES.map((s) => s.trophyId)).toEqual([
      'dreadnought_mk3',
      'dreadnought_mk6',
      'dreadnought_mk9',
      'dreadnought_mk12',
    ]);
  });

  it('tracks daily login streak, reward scrap caps, 4p_koth mode, and new equipment specs', () => {
    const day1 = computeLoginStreak(undefined, '2026-12-18');
    expect(day1.streak).toBe(1);
    const sameDay = computeLoginStreak({ ...day1, claimedDateKey: '2026-12-18' }, '2026-12-18');
    expect(sameDay.streak).toBe(1);
    expect(sameDay.claimedDateKey).toBe('2026-12-18');
    const day2 = computeLoginStreak(sameDay, '2026-12-19');
    expect(day2.streak).toBe(2);
    const reset = computeLoginStreak(day2, '2026-12-25');
    expect(reset.streak).toBe(1);

    expect(getStreakRewardScrap(1)).toBe(35);
    expect(getStreakRewardScrap(7)).toBe(95);
    expect(getStreakRewardScrap(20)).toBe(95);

    expect(CHASSIS_SPECS.engineer.abilityName).toBe('Torreta Aliada');
    expect(TURRET_SPECS.flamer.fireRate).toBeGreaterThan(TURRET_SPECS.rotary.fireRate);
    expect(PASSIVE_MODULES.some((m) => m.id === 'escort_drone')).toBe(true);
    expect(pickSectorObjective('4p_koth', 2, false)).toBe('exterminate');
  });

  it('computes weekly challenges, daily challenge seeds, shrinking storm radius, medals, medic enemy, and survival objective', () => {
    const wk = getCurrentWeekKey(new Date('2026-12-19T12:00:00Z'));
    expect(wk).toMatch(/^\d{4}-W\d{2}$/);
    const w1 = generateWeeklyChallenges(wk);
    const w2 = generateWeeklyChallenges(wk);
    expect(w1).toHaveLength(2);
    expect(w1.map((x) => x.id)).toEqual(w2.map((x) => x.id));

    const dCfgA = getDailyChallengeConfig('2026-12-19');
    const dCfgB = getDailyChallengeConfig('2026-12-19');
    expect(dCfgA).toEqual(dCfgB);
    expect(dCfgA.mutators.length).toBeGreaterThan(0);
    expect(dCfgA.bonusScrap).toBeGreaterThan(0);

    expect(computeShrinkingZoneRadius(5, 600, 110, 18, 42)).toBe(600);
    expect(computeShrinkingZoneRadius(39, 600, 110, 18, 42)).toBe(355);
    expect(computeShrinkingZoneRadius(90, 600, 110, 18, 42)).toBe(110);

    const medals = computeMatchMedals({
      players: [
        {
          id: 0,
          callsign: 'P1',
          kills: 6,
          revives: 1,
          shotsFired: 12,
          shotsHit: 10,
          flankCrits: 3,
          rearCrits: 3,
          damageDealt: 520,
          damageTaken: 0,
          isMvp: true,
        },
      ],
      bossesDefeated: 1,
      objectivesDone: 1,
      barrelsDetonated: 3,
      bestCombo: 6,
      victory: true,
    });
    expect(medals.length).toBeGreaterThan(0);
    expect(medals.length).toBeLessThanOrEqual(4);
    expect(medals.some((m) => m.id === 'untouchable')).toBe(true);
    expect(medals.some((m) => m.id === 'flank_surgeon')).toBe(true);

    expect(calculateKillPoints('medic', 1, '1p_campaign').points).toBeGreaterThan(100);
    expect(pickSectorObjective('survival', 4, false)).toBe('exterminate');
    expect(TURRET_SPECS.arc.damage).toBeGreaterThan(0);
  });

  it('computes mastery ranks, prestige eligibility/titles, arena events, and wingman radar blips', () => {
    expect(getMasteryRank(0)).toEqual({ level: 1, xp: 0, nextThreshold: 8, progressPct: 0 });
    expect(getMasteryRank(8).level).toBe(2);
    expect(getMasteryRank(75)).toEqual({ level: 5, xp: 75, nextThreshold: null, progressPct: 100 });

    const prof = createDefaultProfile();
    expect(canPrestige(prof)).toBe(false);
    prof.players[0].upgrades = {
      armor: 5,
      thruster: 5,
      cannon: 5,
      ricochet: 5,
      shieldMagnet: 5,
    };
    expect(canPrestige(prof)).toBe(true);
    expect(getPrestigeRankTitle(0)).toBe('Sin Prestigio');
    expect(getPrestigeRankTitle(1)).toBe('As Dorado I');
    expect(getPrestigeRankTitle(4)).toContain('4');

    const ev = pickArenaEvent(2, () => 0.1);
    expect(['meteor_shower', 'blackout', 'overcharge_storm']).toContain(ev);
    expect(getArenaEventLabel(ev).length).toBeGreaterThan(0);

    const radarWithWingman = buildRadarSnapshot({
      mapWidth: 600,
      mapHeight: 500,
      orientation: 'landscape',
      bunkerGeometry: { tiles: [], clusterCentroids: [] },
      portal: null,
      playerSpawns: [{ x: 80, y: 80 }],
      tanks: [
        { id: 0, isPlayer: true, alive: true, downed: false, x: 80, y: 80, turretAngle: 0 },
        {
          id: 99,
          isPlayer: false,
          isWingman: true,
          alive: true,
          downed: false,
          x: 130,
          y: 120,
          turretAngle: 0,
        },
      ],
      mode: '1p_campaign',
      playerColors: ['#F59E0B'],
    });
    expect(radarWithWingman.units.map((u) => u.kind)).toEqual(['self', 'ally']);
  });

  it('supports escort_convoy objective rotation, convoy radar marker, Commander Doctrines, laser, mines, and photo filters', () => {
    expect(pickSectorObjective('1p_campaign', 5, false)).toBe('escort_convoy');
    expect(pickSectorObjective('1p_campaign', 10, false)).toBe('escort_convoy');

    const radarWithConvoy = buildRadarSnapshot({
      mapWidth: 800,
      mapHeight: 600,
      orientation: 'landscape',
      bunkerGeometry: { tiles: [], clusterCentroids: [] },
      portal: null,
      playerSpawns: [{ x: 80, y: 80 }],
      convoy: { x: 400, y: 300, alive: true },
      tanks: [
        { id: 0, isPlayer: true, alive: true, downed: false, x: 80, y: 80, turretAngle: 0 },
      ],
      mode: '1p_campaign',
      playerColors: ['#F59E0B'],
    });
    expect(radarWithConvoy.bases.filter((b) => b.kind === 'allied_base')).toHaveLength(2);

    const prof = createDefaultProfile();
    prof.prestigeLevel = 2; // 6 pts
    prof.unlockedAchievements = ['first_blood', 'giant_slayer']; // +2 pts
    prof.bossTrophies = [
      {
        id: 'dreadnought_mk3',
        bossName: 'MK-3',
        sector: 3,
        biome: 'asphalt',
        difficulty: 'veteran',
        obtainedAt: '2026-12-19T00:00:00Z',
        defeatCount: 1,
      },
    ]; // +1 pt => total 9 pts
    expect(computeDoctrinePointsTotal(prof)).toBe(9);

    const ranks = {
      armor_plating: 2,
      siege_breach: 3,
      munitions_expert: 1,
      scrap_logistics: 2,
    };
    expect(computeDoctrinePointsSpent(ranks)).toBe(8);
    const mods = computeDoctrineModifiers(ranks);
    expect(mods.bonusHp).toBe(36);
    expect(mods.bonusShield).toBe(20);
    expect(mods.bossDmgMult).toBeCloseTo(1.36, 5);
    expect(mods.wallDmgMult).toBeCloseTo(2.05, 5);
    expect(mods.extraSecondaryAmmo).toBe(1);
    expect(mods.scrapMult).toBeCloseTo(1.3, 5);
    expect(mods.abilityCooldownMult).toBeCloseTo(0.84, 5);

    expect(COMMANDER_DOCTRINES).toHaveLength(6);
    expect(TURRET_SPECS.laser.damage).toBeGreaterThan(0);
    expect(SECONDARY_WEAPONS.mines.maxAmmo).toBe(3);
    expect(PHOTO_FILTERS.map((f) => f.id)).toEqual([
      'none',
      'crt_16bit',
      'noir',
      'night_vision',
      'thermal',
      'sepia',
    ]);
  });

  it('supports Open Conquest mode, coast & glacier biome hazards, and expanded tactical radar fields', () => {
    expect(pickSectorObjective('conquest', 1, false)).toBe('conquest_bases');
    expect(getBiomeHazardConfig('coast').kind).toBe('tidal_surge');
    expect(getBiomeHazardConfig('glacier').kind).toBe('frost_vent');

    const radar = buildRadarSnapshot({
      mapWidth: 1600,
      mapHeight: 1024,
      orientation: 'landscape',
      bunkerGeometry: { tiles: [], clusterCentroids: [] },
      portal: { x: 1480, y: 500, active: false },
      playerSpawns: [{ x: 160, y: 512 }],
      conquestBases: [
        { label: 'Base Alfa', x: 600, y: 200, owner: 'allied', progress: 100 },
        { label: 'Base Bravo', x: 900, y: 780, owner: 'neutral', progress: 40 },
        { label: 'Base Charlie', x: 1350, y: 450, owner: 'enemy', progress: 0 },
      ],
      roads: [
        { x: 0.25, y: 0.5 },
        { x: 0.5, y: 0.5 },
      ],
      camView: { x: 0.1, y: 0.15, w: 0.55, h: 0.55 },
      tanks: [
        { id: 0, isPlayer: true, alive: true, downed: false, x: 590, y: 210, turretAngle: 0 },
      ],
      mode: 'conquest',
      playerColors: ['#F59E0B'],
    });

    expect(radar.roads).toHaveLength(2);
    expect(radar.camView).toEqual({ x: 0.1, y: 0.15, w: 0.55, h: 0.55 });
    expect(radar.bases.some((b) => b.kind === 'conquest_allied' && b.label === 'Base Alfa')).toBe(true);
    expect(radar.bases.some((b) => b.kind === 'conquest_neutral' && b.label === 'Base Bravo')).toBe(true);
    expect(radar.bases.some((b) => b.kind === 'conquest_enemy' && b.label === 'Base Charlie')).toBe(true);
  });

  it('spawns water ripple shockwaves and interactive biome leaf bursts cleanly', () => {
    const fx = new WeatherAndParticleSystem();
    fx.reset('rain', 1600, 1024, 'coast');

    fx.spawnWaterRipple(240, 640, 0, 8);
    expect(fx.shockwaves.length).toBeGreaterThanOrEqual(1);
    expect(fx.movementParticles.length).toBeGreaterThanOrEqual(8);

    fx.spawnLeafBurst(420, 320, 10, 'forest', 6, 1, 0);
    expect(fx.movementParticles.length).toBeGreaterThanOrEqual(14);

    // Confirm cloud shadows drift cleanly without NaN during simulation
    fx.update(0.1, () => true);
    expect(fx.movementParticles.length).toBeGreaterThan(0);
  });

  it('supports fire_storm arena event and safe tactical voice radio callouts without browser speechSynthesis', () => {
    expect(getArenaEventLabel('fire_storm')).toBe('Tormenta de Fuego');
    expect(pickArenaEvent(1, () => 0.01)).toBe('fire_storm');
    expect(() => {
      soundEngine.speakTacticalCallout('Alerta de prueba', 'high');
      soundEngine.stopTacticalVoice();
    }).not.toThrow();
  });

  it('rotates fob_siege into campaign and coop objectives cleanly', () => {
    expect(pickSectorObjective('1p_campaign', 7, false)).toBe('fob_siege');
    expect(pickSectorObjective('2p_coop', 13, false)).toBe('fob_siege');
    expect(pickSectorObjective('1p_campaign', 9, true)).toBe('exterminate');
  });
});



