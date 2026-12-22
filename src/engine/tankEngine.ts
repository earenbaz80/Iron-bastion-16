import { RadioVoiceRole, soundEngine } from '../audio/soundEngine';
import {
  CAMO_PALETTES,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CHASSIS_SPECS,
  DIFFICULTY_META,
  getChassisTurretSynergy,
  PLAYER_COLORS,
  PROJECTILE_TRAILS,
  resolveBossTrophyId,
  TILE_SIZE,
  TURRET_SPECS,
} from '../data/constants';
import {
  AchievementId,
  AirStrikeCraftId,
  ArenaEventKind,
  BiomeId,
  BossSpecialKind,
  BossTrophyId,
  BossWeakpointZone,
  ChassisType,
  CrosshairConfig,
  DailyContractMetric,
  DamageIndicator,
  Difficulty,
  DoctrineRanks,
  EnemyTier,
  FieldUpgradeKind,
  GameHudSnapshot,
  GameMode,
  HitmarkerSnapshot,
  KillFeedEntry,
  KillFeedWeapon,
  MatchSummary,
  MutatorId,
  PassiveModuleId,
  PerkId,
  PhotoFilterId,
  PlayerConfig,
  RadioTransmission,
  SecondaryWeaponKind,
  SectorObjectiveKind,
  SquadRole,
  SurvivalShopItemId,
  TurretType,
  WeatherType,
  WingmanOrder,
} from '../types/game';
import {
  AIR_STRIKE_FLEET,
  AirStrikeSpec,
  getAirstrikeShadow,
  getAirstrikeSprite,
  initAirstrikeAssets,
} from './airstrikeAssets';
import {
  ArenaOrientation,
  BUNKER_MAX_HP,
  CollapsibleBridge,
  generateSectorMap,
  MovingPlatform,
  refreshStaticSectorCanvas,
  renderSectorTiles,
  SectorMap,
  transposeSectorMap,
} from './levelGenerator';
import {
  drawBossCastShadow,
  drawBossDreadnought,
  drawPixelTank,
  drawTankCastShadow,
  HullDamageScar,
  resolveTankPalette,
} from './pixelSprites';
import { PostProcessor } from './postProcessor';
import { WeatherAndParticleSystem } from './weatherAndParticles';
import type { Render3DEffectEvent, Render3DSnapshot } from './tank3DRenderer';
import {
  BOSS_ATTACK_PROFILES,
  BOSS_RUSH_STAGES,
  BiomeHazardConfig,
  buildRadarSnapshot,
  calculateKillPoints,
  calculateStreakMultiplier,
  computeDoctrineModifiers,
  computeKeyboardTurretAngle,
  DoctrineModifiers,
  computeMatchMedals,
  computeMatchMvp,
  computeMutatorMultipliers,
  computeOffscreenIndicator,
  computeProjectedShadow,
  computeShrinkingZoneRadius,
  computeWeatherVelocity,
  extractRadarBunkerGeometry,
  getArenaEventLabel,
  getBiomeHazardConfig,
  getDailyChallengeConfig,
  getDifficultyEnemyScaling,
  getStreakTierInfo,
  getTodayDateKey,
  getWeatherGameplayEffects,
  lerpAngle,
  MutatorMultipliers,
  normalizeAngle,
  pickArenaEvent,
  pickEnemyTierForRoll,
  pickSectorObjective,
  RadarBunkerGeometry,
  resolveDirectionalHit,
  resolveProjectilePalette,
  resolveVersusMatchResult,
  rotateAvoidAbyssVector,
} from './gameLogic';
import { hapticsEngine } from '../utils/haptics';

export interface TankEntity {
  id: number;
  isPlayer: boolean;
  isBot?: boolean;
  isWingman?: boolean;
  callsign: string;
  config?: PlayerConfig;
  enemyTier?: EnemyTier | 'boss';
  bossVariant?: BossTrophyId;
  bossEnraged?: boolean;
  bossPhase?: 1 | 2 | 3;
  bossPhase3?: boolean;
  bossWeakpointExposedTimer?: number;
  bossWpFlashRear?: number;
  bossWpFlashLeft?: number;
  bossWpFlashRight?: number;
  bossSpecialStep?: number;
  bossSpecialTelegraph?: {
    kind: BossSpecialKind;
    timer: number;
    maxTimer: number;
    angle: number;
    sweepArc?: number;
    sweepDir?: 1 | -1;
    radius?: number;
    count?: number;
    targets?: { x: number; y: number; r: number }[];
    label: string;
  } | null;
  cryoTimer?: number;
  squadRole?: SquadRole;
  enemyPodCooldown?: number;
  enemyPodTelegraph?: number;
  enemyPodRecoil?: number;
  enemyPodTargets?: { x: number; y: number; r: number }[];
  chassis: ChassisType;
  turret: TurretType;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
  bodyAngle: number;
  turretAngle: number;
  treadFrame: number;
  recoil: number;
  radius: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  shieldDelay: number;
  speed: number;
  jumpForce: number;
  damage: number;
  fireRate: number;
  projSpeed: number;
  projRadius: number;
  spread: number;
  maxBounces: number;
  magnetRadius: number;
  fireCooldown: number;
  flashTimer: number;
  turboTimer: number;
  abilityCooldown: number;
  abilityMaxCooldown: number;
  deflectorTimer: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  overchargeStacks: number;
  passiveModule?: PassiveModuleId;
  chargeTime?: number;
  chargeReadyPlayed?: boolean;
  chargeShotCooldown?: number;
  chargeShotMaxCooldown?: number;
  prevWantsShoot?: boolean;
  topTurretCooldown?: number;
  topTurretAngle?: number;
  topTurretRecoil?: number;
  readyFlashTimer?: number;
  slowTimer?: number;
  bossSpecialTimer?: number;
  bossLaserTelegraph?: number;
  bossLaserActive?: number;
  bossLaserStartAngle?: number;
  bossLaserSweepDir?: 1 | -1;
  bossLaserHitCooldown?: number;
  sniperLockTargetId?: number | null;
  damageScars: HullDamageScar[];
  downed: boolean;
  reviveProgress: number;
  alive: boolean;
  falling: boolean;
  lastSafeX: number;
  lastSafeY: number;
  kills: number;
  aiTimer: number;
  aiBurstCount: number;
  aiStrafeDir: number;
  smokeTimer: number;
  wasGrounded: boolean;
  dying?: boolean;
  laserHeat?: number;
  laserTickCooldown?: number;
  patrolRouteIdx?: number;
  patrolWpIdx?: number;
  isPatrolConvoy?: boolean;
  smokeCooldown?: number;
  smokeUsesLeft?: number;
}

export interface Projectile {
  id: number;
  ownerId: number;
  fromPlayer: boolean;
  weapon: KillFeedWeapon;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  bouncesLeft: number;
  bouncedOnce: boolean;
  color: string;
  life: number;
  isHighEnergy?: boolean;
  isCharged?: boolean;
  pierceLeft?: number;
  hitIds?: Set<number>;
  isMortar?: boolean;
  vz?: number;
  targetX?: number;
  targetY?: number;
  blastRadius?: number;
  dodgedBy?: Set<number>;
  trailColor?: string;
  isHoming?: boolean;
}

export interface GroundMine {
  id: number;
  ownerId: number;
  fromPlayer: boolean;
  x: number;
  y: number;
  armTimer: number;
  life: number;
  radius: number;
  damage: number;
  isHeavyAT?: boolean;
}

export interface PickupItem {
  id: number;
  kind: 'scrap' | 'repair' | 'turbo' | 'armor';
  x: number;
  y: number;
  z: number;
  vz: number;
  value: number;
  life: number;
  isPowerUp?: boolean;
}

interface AirStrikeDropTarget {
  tx: number;
  ty: number;
  triggerProgress: number;
  dropped: boolean;
}

interface ActiveAirStrike {
  id: number;
  callerId: number;
  spec: AirStrikeSpec;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  x: number;
  y: number;
  z: number;
  angle: number;
  progress: number;
  totalDist: number;
  rotorAngle: number;
  contrailTimer: number;
  drops: AirStrikeDropTarget[];
}

interface AirStrikeOrdnance {
  id: number;
  callerId: number;
  x: number;
  y: number;
  z: number;
  startX: number;
  startY: number;
  startZ: number;
  tx: number;
  ty: number;
  elapsed: number;
  duration: number;
  damage: number;
  blastRadius: number;
  accentColor: string;
  big: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: GameHudSnapshot) => void;
  onSectorClear: (info: {
    sector: number;
    score: number;
    scrapEarned: number;
    damageTakenInSector: number;
    isBossSector: boolean;
  }) => void;
  onGameOver: (info: {
    victory: boolean;
    score: number;
    sector: number;
    kills: number;
    scrapEarned: number;
    bestCombo?: number;
    winnerCallsign?: string;
    matchSummary?: MatchSummary;
  }) => void;
  onUnlockAchievement: (id: AchievementId) => void;
  onScrapCollected: (amount: number) => void;
  onCareerIncrement: (delta: Partial<{
    totalKills: number;
    bossesDefeated: number;
    sectorsCleared: number;
    revivesPerformed: number;
    jumpsInCombat: number;
  }>) => void;
  onContractProgress?: (metric: DailyContractMetric, delta: number) => void;
  onWeeklyProgress?: (metric: DailyContractMetric | 'barrels', delta: number) => void;
  onBossDefeated?: (info: {
    trophyId: BossTrophyId;
    bossName: string;
    sector: number;
    biome: BiomeId;
    difficulty: Difficulty;
  }) => void;
  onMasteryKill?: (chassis: ChassisType, turret: TurretType) => void;
  onSurvivalShopOpen?: (wave: number) => void;
  onTogglePause?: () => void;
}

const GRAVITY = 880;
const ELEVATED_Z = 16;
export const PORTRAIT_ARENA_W = CANVAS_HEIGHT; // 600
export const PORTRAIT_ARENA_H = CANVAS_WIDTH; // 960

export interface TouchInputState {
  moveX: number;
  moveY: number;
  aimAngle: number | null;
  shoot: boolean;
}

export class TankGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private mode: GameMode;
  private difficulty: Difficulty;
  private playerConfigs: PlayerConfig[];
  private versusBots: boolean[];
  private callbacks: EngineCallbacks;

  private map!: SectorMap;
  private particles = new WeatherAndParticleSystem();
  private tanks: TankEntity[] = [];
  private projectiles: Projectile[] = [];
  private mines: GroundMine[] = [];
  private pickups: PickupItem[] = [];

  private nextEntityId = 100;
  private sector = 1;
  private score = 0;
  private combo = 0;
  private maxSessionCombo = 0;
  private comboTimer = 0;
  private comboMaxTimer = 4.2;
  private sessionScrapEarned = 0;
  private damageTakenInSector = 0;
  private sectorKills = 0;
  private totalSessionKills = 0;
  private elapsedSeconds = 0;
  private timeAttackRemaining = 90;
  private timeAttackSpawnTimer = 0;
  private timeAttackWave = 1;
  private lastCountdownWhole = 10;
  private versusRound = 1;
  private versusWins = [0, 0, 0, 0];
  private roundResetTimer = 0;
  private paused = false;
  private ended = false;
  private render2DEnabled = true;
  private rafId = 0;
  private lastTime = 0;
  private hudTimer = 0;
  private powerUpSpawnTimer = 6.5;
  private hitStopTimer = 0;
  private viewportMode: ArenaOrientation = 'landscape';
  private postProcessor = new PostProcessor();
  private postFxEnabled = true;
  private autoAimEnabled = false;
  private autoAimTargets = new Map<
    number,
    { x: number; y: number; z: number; angle: number; hasLos: boolean }
  >();
  private camZoom = 1.44;
  private camSrcX = 0;
  private camSrcY = 0;
  private camSrcW = CANVAS_WIDTH;
  private camSrcH = CANVAS_HEIGHT;
  private bossBulletTime: {
    boss: TankEntity;
    timer: number;
    duration: number;
    sparkTimer: number;
    attackerId: number | null;
    weapon: KillFeedWeapon;
    dirX: number;
    dirY: number;
  } | null = null;

  // Input state
  private keysDown = new Set<string>();
  private mousePos = { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 };
  private mouseDown = false;
  private prevGamepadJump = [false, false, false, false];
  private prevGamepadAbility = [false, false, false, false];
  private touchInput: TouchInputState = {
    moveX: 0,
    moveY: 0,
    aimAngle: null,
    shoot: false,
  };
  private touchJumpQueued = false;
  private touchAbilityQueued = false;

  // Air strike & kill feed state
  private airStrikeCooldown = 0;
  private airStrikeMaxCooldown = 20;
  private airStrikeQueueIdx = 0;
  private activeAirStrikes: ActiveAirStrike[] = [];
  private airStrikeOrdnance: AirStrikeOrdnance[] = [];
  private prevAirStrikeKey = false;
  private prevAbilityKey = false;
  private prevChargeShotKey = false;
  private prevGamepadAirStrike = false;
  private prevGamepadChargeShot = false;
  private prevAirStrikeCooldown = 0;
  private activeMutators: MutatorId[] = [];
  private mutatorMults: MutatorMultipliers = computeMutatorMultipliers([]);
  private ambientAccentTimer = 5.5;
  private dynamicWeatherTimer = 24;
  private distantThunderTimer = 9;
  private colorblindMode = false;
  private activePerks: PerkId[] = [];
  private bossRushStage = 0;
  private objectivesDone = 0;
  private sessionBossesDefeated = 0;
  public heatmapSamples: { x: number; y: number; kind: 'move' | 'kill' | 'damage' }[] = [];
  private heatmapTimer = 0;
  private biomeHazards: {
    id: number;
    x: number;
    y: number;
    config: BiomeHazardConfig;
    phaseTimer: number;
    hitCooldown: number;
  }[] = [];
  private sectorObjective: {
    kind: SectorObjectiveKind;
    label: string;
    done: boolean;
    zoneX: number;
    zoneY: number;
    zoneRadius: number;
    captureProgress: number;
    cores: { id: number; x: number; y: number; hp: number; maxHp: number; alive: boolean; flash: number }[];
  } = {
    kind: 'exterminate',
    label: 'Eliminar hostiles',
    done: true,
    zoneX: 0,
    zoneY: 0,
    zoneRadius: 68,
    captureProgress: 0,
    cores: [],
  };
  private alliedTurrets: {
    id: number;
    ownerId: number;
    x: number;
    y: number;
    angle: number;
    life: number;
    maxLife: number;
    fireCooldown: number;
    damage: number;
    color: string;
  }[] = [];
  private supplyPods: {
    id: number;
    x: number;
    y: number;
    z: number;
    vz: number;
    landed: boolean;
    life: number;
    kind: 'scrap' | 'repair' | 'armor' | 'turbo';
  }[] = [];
  private supplyPodTimer = 16;
  private droneFireCooldowns = new Map<number, number>();
  private kothScores: number[] = [0, 0, 0, 0];
  private kothRespawnTimers = new Map<number, number>();
  private kothOwnerId: number | null = null;
  private kothContested = false;
  private barrels: {
    id: number;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    alive: boolean;
    flash: number;
  }[] = [];
  private energyGates: {
    id: number;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    cycleSec: number;
    activeSec: number;
    phase: number;
    hitCooldown: number;
  }[] = [];
  private arcBeams: {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    color: string;
    ttl: number;
    maxTtl: number;
  }[] = [];
  private medicHealTimers = new Map<number, number>();
  private barrelsDetonated = 0;
  private survivalWave = 1;
  private stormElapsed = 0;
  private stormTickCooldown = 0;
  private stormRadius = 0;
  private isVersusMode(): boolean {
    return this.mode === '4p_versus' || this.mode === '4p_koth';
  }
  private isAlliedTeam(t: TankEntity): boolean {
    return t.isPlayer || Boolean(t.isWingman);
  }
  private playerMatchStats = new Map<
    number,
    {
      shotsFired: number;
      shotsHit: number;
      flankCrits: number;
      rearCrits: number;
      damageDealt: number;
      damageTaken: number;
      revives: number;
    }
  >();
  private killFeed: KillFeedEntry[] = [];
  private damageIndicators: DamageIndicator[] = [];
  private nextDmgIndicatorId = 1;
  private hitmarker: HitmarkerSnapshot | null = null;
  private nextHitmarkerId = 1;
  private cachedRadarGeometry: RadarBunkerGeometry | null = null;
  private forcedBiome?: BiomeId;
  private tutorialMaxZ = 0;
  private tutorialPortalReached = false;
  private tutorialFlankCrits = 0;
  private tutorialSecondaryUsed = 0;
  private crosshair: CrosshairConfig = { style: 'tactical', color: '#FACC15' };
  private secondaryWeapon: SecondaryWeaponKind = 'missile';
  private secondaryAmmo = 2;
  private secondaryMaxAmmo = 3;
  private secondaryReloadTimer = 0;
  private prevSecondaryKey = false;
  private prevGamepadSecondary = false;
  private prevGamepadPause = false;
  private soloWingmanEnabled = false;
  private prestigeLevel = 0;
  private empDisableTimer = 0;
  private empWaves: { x: number; y: number; r: number; maxR: number; ttl: number; maxTtl: number }[] = [];
  private cryoWaves: { x: number; y: number; r: number; maxR: number; ttl: number; maxTtl: number }[] = [];
  private activeEvent: { kind: ArenaEventKind; label: string; remaining: number } | null = null;
  private eventCooldown = 18;
  private meteorWarnings: { x: number; y: number; timer: number; maxTimer: number }[] = [];
  private meteorSpawnTimer = 0;
  private artilleryWarnings: { x: number; y: number; timer: number; maxTimer: number }[] = [];
  private artillerySpawnTimer = 0;
  private enemyRocketWarnings: { x: number; y: number; r: number; timer: number; maxTimer: number; color: string }[] = [];
  private lightningWarnings: { x: number; y: number; timer: number; maxTimer: number }[] = [];
  private lightningSpawnTimer = 0;
  private skyLightningBolts: {
    x: number;
    y: number;
    points: { x: number; y: number }[];
    branch?: { x: number; y: number }[];
    ttl: number;
    maxTtl: number;
  }[] = [];
  private electricFogTimer = 0;
  private lowHpAlarmTimer = 0;
  private droneRepairTimers = new Map<number, number>();
  private wingmanOrder: WingmanOrder = 'follow';
  private napalmZones: {
    x: number;
    y: number;
    r: number;
    ttl: number;
    maxTtl: number;
    tickTimer: number;
    ownerId: number;
  }[] = [];
  private bossPhaseWaves: {
    x: number;
    y: number;
    r: number;
    maxR: number;
    color: string;
    ttl: number;
    maxTtl: number;
  }[] = [];
  private doctrineRanks: DoctrineRanks = {};
  private doctrineMods: DoctrineModifiers = computeDoctrineModifiers({});
  private activeLaserBeams: {
    ownerId: number;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    heat: number;
    color: string;
  }[] = [];
  private convoy: {
    active: boolean;
    x: number;
    y: number;
    angle: number;
    hp: number;
    maxHp: number;
    flash: number;
    alive: boolean;
    extracted: boolean;
    failed: boolean;
    waypoints: { x: number; y: number }[];
    waypointIdx: number;
    extractX: number;
    extractY: number;
    escorted: boolean;
  } | null = null;
  private fobSiege: {
    active: boolean;
    x: number;
    y: number;
    radius: number;
    hp: number;
    maxHp: number;
    remainingSec: number;
    spawnTimer: number;
    wavesSpawned: number;
    flash: number;
    underAttackTimer: number;
  } | null = null;
  private smokeScreens: {
    id: number;
    x: number;
    y: number;
    r: number;
    ttl: number;
    maxTtl: number;
  }[] = [];
  private wallDebris: {
    id: number;
    x: number;
    y: number;
    angle: number;
    scale: number;
    kind: 'concrete' | 'rebar';
  }[] = [];
  private conquestBases: {
    id: string;
    label: string;
    x: number;
    y: number;
    radius: number;
    owner: 'enemy' | 'neutral' | 'allied';
    progress: number;
    healCooldown: number;
  }[] = [];
  private effects3DQueue: Render3DEffectEvent[] = [];
  private radioComms: RadioTransmission | null = null;
  private nextRadioId = 1;
  private lowShieldVoiceCooldown = 0;

  constructor(
    canvas: HTMLCanvasElement,
    options: {
      mode: GameMode;
      difficulty: Difficulty;
      players: PlayerConfig[];
      versusBots?: boolean[];
      postFxEnabled?: boolean;
      autoAimEnabled?: boolean;
      colorblindMode?: boolean;
      mutators?: MutatorId[];
      initialOrientation?: ArenaOrientation;
      initialSector?: number;
      initialBiome?: BiomeId | 'auto';
      crosshair?: CrosshairConfig;
      secondaryWeapon?: SecondaryWeaponKind;
      soloWingmanEnabled?: boolean;
      prestigeLevel?: number;
      doctrines?: DoctrineRanks;
      callbacks: EngineCallbacks;
    }
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context unavailable');
    this.ctx = context;
    this.mode = options.mode;
    this.difficulty = options.difficulty;
    this.playerConfigs = options.players;
    this.versusBots = options.versusBots ?? [false, false, true, true];
    this.postFxEnabled = options.postFxEnabled ?? true;
    this.autoAimEnabled = options.autoAimEnabled ?? false;
    this.colorblindMode = options.colorblindMode ?? false;
    this.activeMutators = options.mutators ? [...options.mutators] : [];
    this.mutatorMults = computeMutatorMultipliers(this.activeMutators);
    this.viewportMode = options.initialOrientation ?? 'landscape';
    this.forcedBiome =
      options.initialBiome && options.initialBiome !== 'auto' ? options.initialBiome : undefined;
    this.crosshair = options.crosshair ?? { style: 'tactical', color: '#FACC15' };
    this.secondaryWeapon = options.secondaryWeapon ?? 'missile';
    this.soloWingmanEnabled = Boolean(options.soloWingmanEnabled);
    this.prestigeLevel = Math.max(0, options.prestigeLevel ?? 0);
    this.doctrineRanks = options.doctrines ? { ...options.doctrines } : {};
    this.doctrineMods = computeDoctrineModifiers(this.doctrineRanks);
    this.secondaryMaxAmmo = 3 + this.doctrineMods.extraSecondaryAmmo;
    this.callbacks = options.callbacks;

    initAirstrikeAssets();
    this.attachInputListeners();
    const startSec =
      options.mode === 'boss_rush'
        ? BOSS_RUSH_STAGES[0].sector
        : options.mode === '1p_campaign' || options.mode === '2p_coop' || options.mode === '4p_coop'
          ? Math.max(1, Math.floor(options.initialSector ?? 1))
          : 1;
    this.loadSector(startSec, true);
  }

  private resetHeldInputs(): void {
    this.keysDown.clear();
    this.mouseDown = false;
    this.touchInput.shoot = false;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.paused || this.ended) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    this.keysDown.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.mouseDown && (e.buttons & 1) === 0) {
      this.mouseDown = false;
    }
    if (!this.render2DEnabled) return;
    const rect = this.canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    this.mousePos.x = this.camSrcX + nx * this.camSrcW;
    this.mousePos.y = this.camSrcY + ny * this.camSrcH;
  };

  private onWindowMouseMove = (e: MouseEvent) => {
    if (this.mouseDown && (e.buttons & 1) === 0) {
      this.mouseDown = false;
    }
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.paused || this.ended) {
      this.mouseDown = false;
      return;
    }
    if (e.button === 0) {
      if ((e.buttons & 1) === 0) {
        this.mouseDown = false;
        return;
      }
      const active = document.activeElement as HTMLElement | null;
      if (active && active !== this.canvas) {
        active.blur?.();
      }
      this.mouseDown = true;
      soundEngine.unlock();
    } else if (e.button === 2) {
      e.preventDefault();
      if ((e.buttons & 1) === 0) {
        this.mouseDown = false;
      }
      const active = document.activeElement as HTMLElement | null;
      if (active && active !== this.canvas) {
        active.blur?.();
      }
      if (this.render2DEnabled) {
        this.onMouseMove(e);
      }
      soundEngine.unlock();
      this.triggerSecondaryWeapon(0);
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0 || (e.buttons & 1) === 0) {
      this.mouseDown = false;
    }
  };

  private onPointerCancel = () => {
    this.mouseDown = false;
    this.touchInput.shoot = false;
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    this.mouseDown = false;
  };

  private onWindowBlur = () => {
    this.resetHeldInputs();
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.resetHeldInputs();
    }
  };

  private onFullscreenChange = () => {
    this.resetHeldInputs();
  };

  private onDocumentMouseLeave = () => {
    this.mouseDown = false;
  };

  private attachInputListeners(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('mousemove', this.onWindowMouseMove, { passive: true });
    window.addEventListener('pointermove', this.onWindowMouseMove, { passive: true });
    window.addEventListener('mouseup', this.onMouseUp, true);
    window.addEventListener('pointerup', this.onMouseUp, true);
    window.addEventListener('pointercancel', this.onPointerCancel, true);
    window.addEventListener('dragend', this.onPointerCancel, true);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('fullscreenchange', this.onFullscreenChange);
    document.documentElement.addEventListener('mouseleave', this.onDocumentMouseLeave);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    hapticsEngine.stopAll();
    soundEngine.stopAmbientAndTread();
    soundEngine.stopTacticalVoice();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('mousemove', this.onWindowMouseMove);
    window.removeEventListener('pointermove', this.onWindowMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp, true);
    window.removeEventListener('pointerup', this.onMouseUp, true);
    window.removeEventListener('pointercancel', this.onPointerCancel, true);
    window.removeEventListener('dragend', this.onPointerCancel, true);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
    document.documentElement.removeEventListener('mouseleave', this.onDocumentMouseLeave);
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    this.resetHeldInputs();
    if (paused) {
      hapticsEngine.stopAll();
      soundEngine.stopAmbientAndTread();
      soundEngine.stopTacticalVoice();
    } else {
      this.lastTime = performance.now();
    }
  }

  public setPostFxEnabled(enabled: boolean): void {
    this.postFxEnabled = enabled;
  }

  public setRender2DEnabled(enabled: boolean): void {
    this.render2DEnabled = enabled;
    if (enabled && this.map) {
      this.render();
    }
  }

  public setAutoAimEnabled(enabled: boolean): void {
    this.autoAimEnabled = enabled;
    if (!enabled) {
      this.autoAimTargets.clear();
    }
  }

  public setColorblindMode(enabled: boolean): void {
    this.colorblindMode = enabled;
  }

  public setCrosshairConfig(cfg: CrosshairConfig): void {
    this.crosshair = cfg;
  }

  public triggerSecondaryWeapon(playerIdx = 0): boolean {
    if (this.paused || this.ended || !this.map) return false;
    if (this.secondaryAmmo <= 0) return false;
    const caster =
      this.tanks.find((t) => t.isPlayer && t.id === playerIdx && t.alive && !t.downed && !t.dying) ??
      this.tanks.find((t) => t.isPlayer && !t.isBot && t.alive && !t.downed && !t.dying);
    if (!caster) return false;

    this.secondaryAmmo = Math.max(0, this.secondaryAmmo - 1);
    this.tutorialSecondaryUsed++;
    const munitionsRank = Math.max(0, Math.min(3, Math.floor(this.doctrineRanks.munitions_expert ?? 0)));
    const secondaryDmgMult = 1 + munitionsRank * 0.12;

    if (this.secondaryWeapon === 'missile') {
      const mx = caster.x + Math.cos(caster.turretAngle) * 18;
      const my = caster.y + Math.sin(caster.turretAngle) * 18;
      this.projectiles.push({
        id: this.nextEntityId++,
        ownerId: caster.id,
        fromPlayer: true,
        weapon: 'missile',
        x: mx,
        y: my,
        z: caster.z + 7,
        vx: Math.cos(caster.turretAngle) * 295,
        vy: Math.sin(caster.turretAngle) * 295,
        radius: 5.5,
        damage: Math.max(65, Math.round((caster.damage * 2.2 + 32) * secondaryDmgMult)),
        bouncesLeft: 0,
        bouncedOnce: false,
        color: '#F43F5E',
        life: 3.4,
        isHighEnergy: true,
        isHoming: true,
        blastRadius: 68,
        trailColor: '#FB7185',
      });
      soundEngine.playShot('plasma');
      this.particles.spawnMuzzleFlash(mx, my, caster.z + 7, caster.turretAngle, '#F43F5E', 'heavy');
      this.particles.spawnFloatingText(caster.x, caster.y, caster.z + 22, '¡MISIL!', '#FB7185', {
        fontSize: 9,
        isCritical: true,
        duration: 0.85,
      });
    } else if (this.secondaryWeapon === 'mines') {
      const backAng = caster.bodyAngle + Math.PI;
      const perp = caster.bodyAngle + Math.PI / 2;
      const baseDmg = Math.round((88 + caster.damage * 0.95) * secondaryDmgMult);
      for (const lat of [-12, 12]) {
        const owned = this.mines.filter((m) => m.ownerId === caster.id);
        if (owned.length >= 6) {
          const idx = this.mines.findIndex((m) => m.ownerId === caster.id);
          if (idx !== -1) this.mines.splice(idx, 1);
        }
        const rawX = caster.x + Math.cos(backAng) * 14 + Math.cos(perp) * lat;
        const rawY = caster.y + Math.sin(backAng) * 14 + Math.sin(perp) * lat;
        const mx = Math.max(40, Math.min(this.map.width - 40, rawX));
        const my = Math.max(40, Math.min(this.map.height - 40, rawY));
        this.mines.push({
          id: this.nextEntityId++,
          ownerId: caster.id,
          fromPlayer: true,
          x: mx,
          y: my,
          armTimer: 0.35,
          life: 36,
          radius: 76,
          damage: baseDmg,
          isHeavyAT: true,
        });
      }
      soundEngine.playMineDrop();
      this.particles.spawnFloatingText(caster.x, caster.y, caster.z + 22, '¡MINAS AT!', '#FACC15', {
        fontSize: 9,
        isCritical: true,
        duration: 0.95,
      });
    } else if (this.secondaryWeapon === 'napalm') {
      const dist = 115;
      const nx = Math.max(52, Math.min(this.map.width - 52, caster.x + Math.cos(caster.turretAngle) * dist));
      const ny = Math.max(52, Math.min(this.map.height - 52, caster.y + Math.sin(caster.turretAngle) * dist));
      this.napalmZones.push({
        x: nx,
        y: ny,
        r: 72,
        ttl: 6.2,
        maxTtl: 6.2,
        tickTimer: 0.05,
        ownerId: caster.id,
      });
      this.detonateExplosion(nx, ny, 48, Math.round(28 * secondaryDmgMult), caster.id, 'napalm', false);
      this.particles.spawnFloatingText(nx, ny, 20, '¡NAPALM!', '#F97316', {
        fontSize: 10,
        isCritical: true,
        duration: 1.0,
      });
    } else if (this.secondaryWeapon === 'rail_salvo') {
      const fanAngles = [-0.13, 0, 0.13];
      const baseDmg = Math.max(44, Math.round((caster.damage * 1.45 + 22) * secondaryDmgMult));
      for (const offset of fanAngles) {
        const ang = caster.turretAngle + offset;
        const sx = caster.x + Math.cos(ang) * 19;
        const sy = caster.y + Math.sin(ang) * 19;
        this.projectiles.push({
          id: this.nextEntityId++,
          ownerId: caster.id,
          fromPlayer: true,
          weapon: 'rail_salvo',
          x: sx,
          y: sy,
          z: caster.z + 7,
          vx: Math.cos(ang) * 495,
          vy: Math.sin(ang) * 495,
          radius: 4.5,
          damage: baseDmg,
          bouncesLeft: 1,
          bouncedOnce: false,
          color: '#38BDF8',
          life: 1.9,
          isHighEnergy: true,
          isCharged: true,
          pierceLeft: 3,
          hitIds: new Set([caster.id]),
          trailColor: '#67E8F9',
        });
      }
      soundEngine.playShot('plasma');
      this.postProcessor.triggerShot(true, true, caster.turretAngle, { isHeavy: true, distanceFactor: 1.1 });
      this.particles.spawnMuzzleFlash(
        caster.x + Math.cos(caster.turretAngle) * 20,
        caster.y + Math.sin(caster.turretAngle) * 20,
        caster.z + 7,
        caster.turretAngle,
        '#38BDF8',
        'heavy'
      );
      this.particles.spawnFloatingText(caster.x, caster.y, caster.z + 24, '¡SALVA ORBITAL!', '#38BDF8', {
        fontSize: 10,
        isCritical: true,
        duration: 0.95,
      });
    } else if (this.secondaryWeapon === 'cryo_nova') {
      const cryoRadius = 158;
      this.cryoWaves.push({
        x: caster.x,
        y: caster.y,
        r: 18,
        maxR: cryoRadius,
        ttl: 0.48,
        maxTtl: 0.48,
      });
      soundEngine.playZap();
      this.postProcessor.triggerImpact('heavy', 0, -1);
      this.particles.spawnFloatingText(caster.x, caster.y, caster.z + 24, '¡NOVA CRIOGÉNICA!', '#67E8F9', {
        fontSize: 10,
        isCritical: true,
        duration: 1.05,
      });
      this.particles.spawnImpactDebris(caster.x, caster.y, caster.z + 8, 0, -1, '#BAE6FD', 14);
      for (const t of this.tanks) {
        if (!t.alive || t.downed || t.dying || t.id === caster.id) continue;
        if (!this.isVersusMode() && this.isAlliedTeam(t)) continue;
        if (Math.hypot(t.x - caster.x, t.y - caster.y) <= cryoRadius + t.radius) {
          t.cryoTimer = Math.max(t.cryoTimer ?? 0, 5.0);
          t.slowTimer = Math.max(t.slowTimer ?? 0, 5.0);
          this.applyDamage(
            t,
            Math.round(30 * secondaryDmgMult),
            caster.id,
            t.x - caster.x,
            t.y - caster.y,
            false,
            'cryo_nova',
            true
          );
          this.particles.spawnImpactDebris(t.x, t.y, t.z + 8, 0, -1, '#67E8F9', 6);
        }
      }
      if (this.mode === 'tutorial' || this.mode === 'proving_grounds') {
        for (const tg of this.map.targets) {
          if (!tg.alive) continue;
          if (Math.hypot(tg.x - caster.x, tg.y - caster.y) <= cryoRadius + 16) {
            tg.hp -= Math.round(36 * secondaryDmgMult);
            this.particles.spawnFloatingText(tg.x, tg.y, 12, '-36 CRIO', '#67E8F9', { fontSize: 9 });
            if (tg.hp <= 0) {
              tg.alive = false;
              tg.respawnTimer = 3.0;
              this.particles.spawnTankExplosion(tg.x, tg.y, 4, ['#67E8F9', '#FFFFFF'], false);
            }
          }
        }
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        if (!pr.fromPlayer && !pr.isMortar && Math.hypot(pr.x - caster.x, pr.y - caster.y) <= cryoRadius) {
          this.particles.spawnImpactDebris(pr.x, pr.y, pr.z, 0, -1, '#BAE6FD', 4);
          this.projectiles.splice(i, 1);
        }
      }
    } else {
      const empRadius = 138;
      this.empDisableTimer = Math.max(this.empDisableTimer, 6.5);
      this.empWaves.push({
        x: caster.x,
        y: caster.y,
        r: 16,
        maxR: empRadius,
        ttl: 0.42,
        maxTtl: 0.42,
      });
      soundEngine.playZap();
      this.postProcessor.triggerImpact('heavy', 0, -1);
      this.particles.spawnFloatingText(caster.x, caster.y, caster.z + 24, '¡PULSO PEM!', '#22D3EE', {
        fontSize: 10,
        isCritical: true,
        duration: 1.0,
      });
      for (const t of this.tanks) {
        if (!t.alive || t.downed || t.dying || t.id === caster.id) continue;
        if (!this.isVersusMode() && this.isAlliedTeam(t)) continue;
        if (Math.hypot(t.x - caster.x, t.y - caster.y) <= empRadius + t.radius) {
          t.shield = Math.max(0, t.shield - 45);
          t.slowTimer = Math.max(t.slowTimer ?? 0, 4.0);
          this.applyDamage(
            t,
            Math.round(34 * secondaryDmgMult),
            caster.id,
            t.x - caster.x,
            t.y - caster.y,
            false,
            'emp',
            true
          );
          this.arcBeams.push({
            x1: caster.x,
            y1: caster.y - caster.z * 0.72,
            x2: t.x,
            y2: t.y - t.z * 0.72,
            color: '#22D3EE',
            ttl: 0.28,
            maxTtl: 0.28,
          });
        }
      }
      if (this.mode === 'tutorial' || this.mode === 'proving_grounds') {
        for (const tg of this.map.targets) {
          if (!tg.alive) continue;
          if (Math.hypot(tg.x - caster.x, tg.y - caster.y) <= empRadius + 16) {
            tg.hp -= Math.round(40 * secondaryDmgMult);
            this.particles.spawnFloatingText(tg.x, tg.y, 12, '-40 PEM', '#22D3EE', { fontSize: 9 });
            if (tg.hp <= 0) {
              tg.alive = false;
              tg.respawnTimer = 3.0;
              this.particles.spawnTankExplosion(tg.x, tg.y, 4, ['#22D3EE', '#FFFFFF'], false);
            }
          }
        }
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        if (!pr.fromPlayer && !pr.isMortar && Math.hypot(pr.x - caster.x, pr.y - caster.y) <= empRadius) {
          this.particles.spawnImpactDebris(pr.x, pr.y, pr.z, 0, -1, '#22D3EE', 3);
          this.projectiles.splice(i, 1);
        }
      }
    }
    this.emitHudSnapshot();
    return true;
  }

  public purchaseSurvivalShopItem(itemId: SurvivalShopItemId): boolean {
    if (!this.map || this.ended) return false;
    const players = this.tanks.filter((t) => t.isPlayer);
    if (players.length === 0) return false;

    if (itemId === 'repair') {
      for (const t of players) {
        if (!t.alive) {
          t.alive = true;
          t.downed = false;
          t.hp = Math.round(t.maxHp * 0.65);
        } else {
          t.downed = false;
          t.hp = Math.min(t.maxHp, t.hp + Math.round(t.maxHp * 0.65));
        }
        t.shield = Math.min(t.maxShield, t.shield + 25);
      }
    } else if (itemId === 'shield') {
      for (const t of players) {
        t.maxShield += 50;
        t.shield = t.maxShield;
      }
    } else if (itemId === 'ammo') {
      this.secondaryAmmo = this.secondaryMaxAmmo;
      this.airStrikeCooldown = 0;
    } else if (itemId === 'firepower') {
      for (const t of players) {
        t.damage = Math.max(t.damage + 2, Math.round(t.damage * 1.18));
        t.fireRate = Number((t.fireRate * 1.1).toFixed(2));
      }
    } else if (itemId === 'wingman_heal') {
      const existing = this.tanks.find((t) => t.isWingman);
      if (existing) {
        existing.alive = true;
        existing.dying = false;
        existing.maxHp += 35;
        existing.hp = existing.maxHp;
      } else {
        this.spawnWingmanTank();
      }
    }
    soundEngine.playUpgrade();
    this.emitHudSnapshot();
    return true;
  }

  public resumeFromSurvivalShop(): void {
    if (this.ended || this.mode !== 'survival') return;
    this.paused = false;
    this.lastTime = performance.now();
    this.spawnSectorEnemies();
    this.spawnArenaBarrelsAndGates();
    this.emitHudSnapshot();
  }

  public applyPerk(perkId: PerkId): void {
    if (!this.activePerks.includes(perkId)) {
      this.activePerks.push(perkId);
    }
    if (perkId === 'reactive_plating') {
      for (const t of this.tanks) {
        if (t.isPlayer && t.alive) {
          t.maxShield = Math.max(t.maxShield, 25);
          t.shield = Math.min(t.maxShield, t.shield + 25);
        }
      }
    }
    this.emitHudSnapshot();
  }

  private hasPerk(perkId: PerkId): boolean {
    return this.activePerks.includes(perkId);
  }

  public setWingmanOrder(order: WingmanOrder): void {
    this.wingmanOrder = order;
    const wm = this.tanks.find((t) => t.isWingman && t.alive && !t.dying);
    if (wm) {
      const label = order === 'attack' ? '¡A LA CARGA!' : order === 'defend' ? '¡CUBRIENDO!' : '¡SIGUIENDO!';
      const color = order === 'attack' ? '#FB7185' : order === 'defend' ? '#34D399' : '#38BDF8';
      this.particles.spawnFloatingText(wm.x, wm.y, wm.z + 22, label, color, {
        fontSize: 8,
        duration: 0.9,
      });
      const ackText =
        order === 'attack'
          ? 'Escolta pasando a fuego libre. Avanzando, cambio.'
          : order === 'defend'
            ? 'Escolta cubriendo tu flanco. Posición asegurada, cambio.'
            : 'Escolta en formación contigo, líder. Cambio.';
      this.triggerRadioCallout('ESCOLTA · VANGUARDIA', ackText, 'info', ackText, 'normal', 'wingman');
    }
    this.emitHudSnapshot();
  }

  private getOrCreateMatchStats(playerId: number) {
    let s = this.playerMatchStats.get(playerId);
    if (!s) {
      s = {
        shotsFired: 0,
        shotsHit: 0,
        flankCrits: 0,
        rearCrits: 0,
        damageDealt: 0,
        damageTaken: 0,
        revives: 0,
      };
      this.playerMatchStats.set(playerId, s);
    }
    return s;
  }

  private buildMatchSummary(victory = false): MatchSummary {
    const reports = this.tanks
      .filter((t) => t.isPlayer)
      .sort((a, b) => a.id - b.id)
      .map((t) => {
        const s = this.getOrCreateMatchStats(t.id);
        return {
          id: t.id,
          callsign: t.callsign,
          kills: t.kills,
          revives: s.revives,
          shotsFired: s.shotsFired,
          shotsHit: s.shotsHit,
          flankCrits: s.flankCrits,
          rearCrits: s.rearCrits,
          damageDealt: Math.round(s.damageDealt),
          damageTaken: Math.round(s.damageTaken),
        };
      });
    const { mvpIndex, players } = computeMatchMvp(reports);
    const medals = computeMatchMedals({
      players,
      bossesDefeated: this.sessionBossesDefeated,
      objectivesDone: this.objectivesDone,
      barrelsDetonated: this.barrelsDetonated,
      bestCombo: this.maxSessionCombo,
      victory,
    });
    let totalShotsFired = 0;
    let totalShotsHit = 0;
    let totalFlankCrits = 0;
    let totalRearCrits = 0;
    let totalDamageDealt = 0;
    let totalDamageTaken = 0;
    for (const s of this.playerMatchStats.values()) {
      totalShotsFired += s.shotsFired;
      totalShotsHit += s.shotsHit;
      totalFlankCrits += s.flankCrits;
      totalRearCrits += s.rearCrits;
      totalDamageDealt += s.damageDealt;
      totalDamageTaken += s.damageTaken;
    }
    return {
      players,
      mvpIndex,
      objectivesDone: this.objectivesDone,
      bossesDefeated: this.sessionBossesDefeated,
      barrelsDetonated: this.barrelsDetonated,
      medals,
      heatmapSamples: [...this.heatmapSamples],
      mapWidth: this.map.width,
      mapHeight: this.map.height,
      detailedStats: {
        shotsFired: totalShotsFired,
        shotsHit: totalShotsHit,
        flankCrits: totalFlankCrits,
        rearCrits: totalRearCrits,
        damageDealt: Math.round(totalDamageDealt),
        damageTaken: Math.round(totalDamageTaken),
      },
    };
  }

  private spawnBiomeHazardsAndObjective(): void {
    this.biomeHazards = [];
    this.conquestBases = [];
    const hazardCfg = getBiomeHazardConfig(this.map.biome as BiomeId);
    const isMegaSector = this.map.width > 1100 || this.map.height > 1100;
    if (this.mode !== 'tutorial' && this.mode !== 'proving_grounds') {
      const targetCount =
        this.mode === 'boss_rush'
          ? 3
          : (isMegaSector ? 5 : 3) + (this.sector >= 4 ? 1 : 0);
      const minDist = 115;
      for (let attempt = 0; attempt < 110 && this.biomeHazards.length < targetCount; attempt++) {
        const cx = 110 + Math.random() * Math.max(120, this.map.width - 220);
        const cy = 95 + Math.random() * Math.max(120, this.map.height - 190);
        if (this.collidesStatic(cx, cy, 24, 0) || !this.isSolidTileAt(cx, cy)) continue;
        const nearSpawn = this.map.playerSpawns.some((sp) => Math.hypot(sp.x - cx, sp.y - cy) < 110);
        if (nearSpawn) continue;
        const nearOther = this.biomeHazards.some((h) => Math.hypot(h.x - cx, h.y - cy) < minDist);
        if (nearOther) continue;
        this.biomeHazards.push({
          id: this.nextEntityId++,
          x: cx,
          y: cy,
          config: hazardCfg,
          phaseTimer: (attempt * 1.45) % hazardCfg.cycleSec,
          hitCooldown: 0,
        });
      }
    }

    this.convoy = null;
    this.fobSiege = null;
    const isBossSector = this.mode === 'boss_rush' || (this.mode !== 'time_attack' && this.mode !== 'conquest' && this.sector % 3 === 0);
    const objKind = pickSectorObjective(this.mode, this.sector, isBossSector);
    if (objKind === 'conquest_bases') {
      const mapCaptureBases = (this.map.bases ?? []).filter((b) => b.kind === 'capture');
      const fallbackBases =
        mapCaptureBases.length > 0
          ? mapCaptureBases
          : [
              { id: 'base_alfa', label: 'Base Alfa', x: this.map.width * 0.45, y: this.map.height * 0.28, radius: 74, kind: 'capture' as const },
              { id: 'base_bravo', label: 'Base Bravo', x: this.map.width * 0.54, y: this.map.height * 0.72, radius: 74, kind: 'capture' as const },
              { id: 'base_charlie', label: 'Base Charlie', x: this.map.width * 0.78, y: this.map.height * 0.48, radius: 74, kind: 'capture' as const },
            ];
      this.conquestBases = fallbackBases.map((b) => ({
        id: b.id,
        label: b.label,
        x: b.x,
        y: b.y,
        radius: Math.max(66, b.radius),
        owner: 'enemy',
        progress: 0,
        healCooldown: 0,
      }));
      this.sectorObjective = {
        kind: 'conquest_bases',
        label: 'Conquistar Bases',
        done: false,
        zoneX: 0,
        zoneY: 0,
        zoneRadius: 68,
        captureProgress: 0,
        cores: [],
      };
    } else if (objKind === 'capture_zone') {
      const zx = this.viewportMode === 'portrait' ? this.map.width * 0.5 : this.map.width * 0.58;
      const zy = this.viewportMode === 'portrait' ? this.map.height * 0.44 : this.map.height * 0.5;
      this.sectorObjective = {
        kind: 'capture_zone',
        label: 'Capturar Baliza',
        done: false,
        zoneX: zx,
        zoneY: zy,
        zoneRadius: 68,
        captureProgress: 0,
        cores: [],
      };
    } else if (objKind === 'destroy_cores') {
      const coreCount = this.sector >= 5 ? 3 : 2;
      const cores: { id: number; x: number; y: number; hp: number; maxHp: number; alive: boolean; flash: number }[] = [];
      const slots = this.viewportMode === 'portrait'
        ? [
            { x: this.map.width * 0.3, y: this.map.height * 0.35 },
            { x: this.map.width * 0.7, y: this.map.height * 0.35 },
            { x: this.map.width * 0.5, y: this.map.height * 0.24 },
          ]
        : [
            { x: this.map.width * 0.62, y: this.map.height * 0.28 },
            { x: this.map.width * 0.62, y: this.map.height * 0.72 },
            { x: this.map.width * 0.76, y: this.map.height * 0.5 },
          ];
      for (let i = 0; i < coreCount; i++) {
        const s = slots[i % slots.length];
        const maxHp = Math.round(130 + this.sector * 25);
        cores.push({
          id: this.nextEntityId++,
          x: s.x,
          y: s.y,
          hp: maxHp,
          maxHp,
          alive: true,
          flash: 0,
        });
      }
      this.sectorObjective = {
        kind: 'destroy_cores',
        label: 'Destruir Núcleos',
        done: false,
        zoneX: 0,
        zoneY: 0,
        zoneRadius: 68,
        captureProgress: 0,
        cores,
      };
    } else if (objKind === 'escort_convoy') {
      const rawPoints =
        this.viewportMode === 'portrait'
          ? [
              { x: this.map.width * 0.5, y: this.map.height - 135 },
              { x: this.map.width * 0.34, y: this.map.height * 0.64 },
              { x: this.map.width * 0.66, y: this.map.height * 0.36 },
              { x: this.map.width * 0.5, y: 120 },
            ]
          : [
              { x: 140, y: this.map.height * 0.5 },
              { x: this.map.width * 0.38, y: this.map.height * 0.32 },
              { x: this.map.width * 0.64, y: this.map.height * 0.68 },
              { x: this.map.width - 125, y: this.map.height * 0.5 },
            ];
      const safePoints = rawPoints.map((pt) => this.findClearFloorNear(pt.x, pt.y));
      const startPt = safePoints[0];
      const extractPt = safePoints[safePoints.length - 1];
      const convoyHp = Math.round(280 + this.sector * 35);
      this.convoy = {
        active: true,
        x: startPt.x,
        y: startPt.y,
        angle: Math.atan2(safePoints[1].y - startPt.y, safePoints[1].x - startPt.x),
        hp: convoyHp,
        maxHp: convoyHp,
        flash: 0,
        alive: true,
        extracted: false,
        failed: false,
        waypoints: safePoints.slice(1),
        waypointIdx: 0,
        extractX: extractPt.x,
        extractY: extractPt.y,
        escorted: false,
      };
      this.sectorObjective = {
        kind: 'escort_convoy',
        label: 'Escoltar Convoy',
        done: false,
        zoneX: extractPt.x,
        zoneY: extractPt.y,
        zoneRadius: 42,
        captureProgress: 0,
        cores: [],
      };
    } else if (objKind === 'fob_siege') {
      const mapFob = (this.map.bases ?? []).find((b) => b.kind === 'fob');
      const fallbackSp = this.map.playerSpawns[0] ?? {
        x: this.viewportMode === 'portrait' ? this.map.width * 0.5 : 135,
        y: this.viewportMode === 'portrait' ? this.map.height - 135 : this.map.height * 0.5,
      };
      const fobPos = mapFob ? { x: mapFob.x, y: mapFob.y } : this.findClearFloorNear(fallbackSp.x + 28, fallbackSp.y);
      const fobHp = Math.round(340 + this.sector * 45);
      this.fobSiege = {
        active: true,
        x: fobPos.x,
        y: fobPos.y,
        radius: 92,
        hp: fobHp,
        maxHp: fobHp,
        remainingSec: 44,
        spawnTimer: 7.5,
        wavesSpawned: 1,
        flash: 0,
        underAttackTimer: 0,
      };
      const turretPos = this.findClearFloorNear(fobPos.x + 24, fobPos.y - 18);
      this.alliedTurrets.push({
        id: this.nextEntityId++,
        ownerId: 0,
        x: turretPos.x,
        y: turretPos.y,
        angle: this.viewportMode === 'portrait' ? -Math.PI / 2 : 0,
        life: 62,
        maxLife: 62,
        fireCooldown: 0.4,
        damage: 14,
        color: '#38BDF8',
      });
      this.sectorObjective = {
        kind: 'fob_siege',
        label: 'Defender Base Aliada',
        done: false,
        zoneX: fobPos.x,
        zoneY: fobPos.y,
        zoneRadius: 92,
        captureProgress: 0,
        cores: [],
      };
      this.triggerRadioCallout(
        'ALERTA · ASEDIO',
        'FOB aliada bajo ataque. Mantén el perímetro y repele las oleadas.',
        'alert',
        'Atención unidades, base avanzada bajo asedio enemigo. Mantengan el perímetro, cambio.',
        'high',
        'alert'
      );
    } else {
      this.sectorObjective = {
        kind: 'exterminate',
        label: isBossSector ? 'Derrotar Acorazado' : 'Eliminar Hostiles',
        done: true,
        zoneX: 0,
        zoneY: 0,
        zoneRadius: 68,
        captureProgress: 0,
        cores: [],
      };
    }
  }

  private findClearFloorNear(targetX: number, targetY: number): { x: number; y: number } {
    if (!this.collidesStatic(targetX, targetY, 16, 0) && this.getSupportHeight(targetX, targetY, 0).safe) {
      return { x: targetX, y: targetY };
    }
    let best = { x: targetX, y: targetY };
    let bestDist = Infinity;
    for (let r = 2; r < this.map.rows - 2; r++) {
      for (let c = 2; c < this.map.cols - 2; c++) {
        if (this.map.tiles[r]?.[c] !== 'floor') continue;
        const wx = this.map.offsetX + c * TILE_SIZE + TILE_SIZE / 2;
        const wy = this.map.offsetY + r * TILE_SIZE + TILE_SIZE / 2;
        const d = Math.hypot(wx - targetX, wy - targetY);
        if (d < bestDist) {
          bestDist = d;
          best = { x: wx, y: wy };
        }
      }
    }
    return best;
  }

  public setViewportMode(mode: ArenaOrientation): void {
    const orientationChanged = this.viewportMode !== mode;
    this.viewportMode = mode;

    if (this.map && this.map.orientation !== mode) {
      const oldW = this.map.width;
      const oldH = this.map.height;
      this.map = transposeSectorMap(this.map, mode);
      const toPortrait = mode === 'portrait';
      const mapPt = (x: number, y: number) =>
        toPortrait ? { x: y, y: oldW - x } : { x: oldH - y, y: x };
      const mapVec = (vx: number, vy: number) =>
        toPortrait ? { vx: vy, vy: -vx } : { vx: -vy, vy: vx };
      const deltaAngle = toPortrait ? -Math.PI / 2 : Math.PI / 2;

      for (const tank of this.tanks) {
        const pos = mapPt(tank.x, tank.y);
        const safe = mapPt(tank.lastSafeX, tank.lastSafeY);
        const vel = mapVec(tank.vx, tank.vy);
        tank.x = pos.x;
        tank.y = pos.y;
        tank.lastSafeX = safe.x;
        tank.lastSafeY = safe.y;
        tank.vx = vel.vx;
        tank.vy = vel.vy;
        tank.bodyAngle = normalizeAngle(tank.bodyAngle + deltaAngle);
        tank.turretAngle = normalizeAngle(tank.turretAngle + deltaAngle);
      }
      for (const p of this.projectiles) {
        const pos = mapPt(p.x, p.y);
        const vel = mapVec(p.vx, p.vy);
        p.x = pos.x;
        p.y = pos.y;
        p.vx = vel.vx;
        p.vy = vel.vy;
        if (typeof p.targetX === 'number' && typeof p.targetY === 'number') {
          const tg = mapPt(p.targetX, p.targetY);
          p.targetX = tg.x;
          p.targetY = tg.y;
        }
      }
      for (const m of this.mines) {
        const pos = mapPt(m.x, m.y);
        m.x = pos.x;
        m.y = pos.y;
      }
      for (const pk of this.pickups) {
        const pos = mapPt(pk.x, pk.y);
        pk.x = pos.x;
        pk.y = pos.y;
      }
      for (const strike of this.activeAirStrikes) {
        const cur = mapPt(strike.x, strike.y);
        const st = mapPt(strike.startX, strike.startY);
        const en = mapPt(strike.endX, strike.endY);
        strike.x = cur.x;
        strike.y = cur.y;
        strike.startX = st.x;
        strike.startY = st.y;
        strike.endX = en.x;
        strike.endY = en.y;
        strike.angle = normalizeAngle(strike.angle + deltaAngle);
        for (const d of strike.drops) {
          const dp = mapPt(d.tx, d.ty);
          d.tx = dp.x;
          d.ty = dp.y;
        }
      }
      for (const ord of this.airStrikeOrdnance) {
        const cur = mapPt(ord.x, ord.y);
        const st = mapPt(ord.startX, ord.startY);
        const tg = mapPt(ord.tx, ord.ty);
        ord.x = cur.x;
        ord.y = cur.y;
        ord.startX = st.x;
        ord.startY = st.y;
        ord.tx = tg.x;
        ord.ty = tg.y;
      }
      if (this.convoy) {
        const cPos = mapPt(this.convoy.x, this.convoy.y);
        const ePos = mapPt(this.convoy.extractX, this.convoy.extractY);
        this.convoy.x = cPos.x;
        this.convoy.y = cPos.y;
        this.convoy.extractX = ePos.x;
        this.convoy.extractY = ePos.y;
        this.convoy.angle = normalizeAngle(this.convoy.angle + deltaAngle);
        this.convoy.waypoints = this.convoy.waypoints.map((wp) => mapPt(wp.x, wp.y));
        this.sectorObjective.zoneX = ePos.x;
        this.sectorObjective.zoneY = ePos.y;
      }
      for (const b of this.conquestBases) {
        const pos = mapPt(b.x, b.y);
        b.x = pos.x;
        b.y = pos.y;
      }
      if (this.fobSiege) {
        const fp = mapPt(this.fobSiege.x, this.fobSiege.y);
        this.fobSiege.x = fp.x;
        this.fobSiege.y = fp.y;
        this.sectorObjective.zoneX = fp.x;
        this.sectorObjective.zoneY = fp.y;
      }
      for (const sm of this.smokeScreens) {
        const sp = mapPt(sm.x, sm.y);
        sm.x = sp.x;
        sm.y = sp.y;
      }
      for (const wd of this.wallDebris) {
        const wp = mapPt(wd.x, wd.y);
        wd.x = wp.x;
        wd.y = wp.y;
        wd.angle = normalizeAngle(wd.angle + deltaAngle);
      }
      this.particles.transformOrientation(mode, this.map.width, this.map.height, oldW, oldH);
      this.refreshRadarGeometry();
    }

    const worldW = this.map?.width ?? (mode === 'portrait' ? PORTRAIT_ARENA_W : CANVAS_WIDTH);
    const worldH = this.map?.height ?? (mode === 'portrait' ? PORTRAIT_ARENA_H : CANVAS_HEIGHT);
    const viewW = mode === 'portrait' ? PORTRAIT_ARENA_W : CANVAS_WIDTH;
    const viewH = mode === 'portrait' ? PORTRAIT_ARENA_H : CANVAS_HEIGHT;
    this.postProcessor.setDimensions(worldW, worldH);
    if (this.canvas.width !== viewW) this.canvas.width = viewW;
    if (this.canvas.height !== viewH) this.canvas.height = viewH;
    this.updateCamera(0, true);
    if (orientationChanged) {
      if (this.render2DEnabled) {
        this.render();
      }
      if (this.map) {
        this.emitHudSnapshot();
      }
    }
  }

  public setTouchInput(input: TouchInputState): void {
    this.touchInput.moveX = input.moveX;
    this.touchInput.moveY = input.moveY;
    this.touchInput.aimAngle = input.aimAngle;
    this.touchInput.shoot = input.shoot;
  }

  public triggerTouchJump(): void {
    this.touchJumpQueued = true;
  }

  public triggerTouchAbility(): void {
    this.touchAbilityQueued = true;
  }

  public triggerChargeShot(playerIdx = 0): boolean {
    if (this.ended || this.paused) return false;
    const tank = this.tanks.find((t) => t.isPlayer && !t.isBot && t.id === playerIdx);
    if (!tank || !tank.alive || tank.downed || tank.falling || tank.dying) return false;
    const supportsCharge = tank.turret === 'precision' || tank.turret === 'railgun';
    if (!supportsCharge) return false;
    if ((tank.chargeShotCooldown ?? 0) > 0) return false;
    if (tank.bossLaserActive && tank.bossLaserActive > 0) return false;

    const cd = tank.turret === 'railgun' ? 3.8 : 3.0;
    tank.chargeShotCooldown = cd;
    tank.chargeShotMaxCooldown = cd;
    tank.chargeTime = 0;
    tank.chargeReadyPlayed = false;
    this.fireTankWeapon(tank, true);
    this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 24, '¡POTENCIA!', '#22D3EE', {
      fontSize: 8,
      duration: 0.75,
    });
    return true;
  }

  public purchaseFieldUpgrade(kind: FieldUpgradeKind): boolean {
    if (!this.map || this.ended) return false;
    const players = this.tanks.filter((t) => t.isPlayer);
    if (players.length === 0) return false;

    if (kind === 'repair') {
      for (const t of players) {
        if (!t.alive) {
          t.alive = true;
          t.downed = false;
          t.hp = Math.round(t.maxHp * 0.65);
        } else {
          t.downed = false;
          t.reviveProgress = 0;
          t.hp = Math.min(t.maxHp, t.hp + Math.round(t.maxHp * 0.65));
        }
        t.shield = t.maxShield;
        t.damageScars = t.damageScars.slice(0, 2);
      }
    } else if (kind === 'shield') {
      for (const t of players) {
        t.maxShield += 35;
        t.shield = t.maxShield;
      }
    } else if (kind === 'overcharge') {
      for (const t of players) {
        t.overchargeStacks += 1;
        t.damage = Math.max(t.damage + 2, Math.round(t.damage * 1.15));
        t.abilityCooldown = 0;
      }
    } else if (kind === 'airstrike') {
      this.airStrikeCooldown = 0;
      for (const t of players) {
        t.turboTimer = Math.max(t.turboTimer, 10);
      }
    }

    soundEngine.playUpgrade();
    this.emitHudSnapshot();
    return true;
  }

  public triggerAirStrike(): boolean {
    if (this.paused || this.ended || !this.map) return false;
    if (this.airStrikeCooldown > 0) return false;

    const caller =
      this.tanks.find((t) => t.isPlayer && !t.isBot && t.alive && !t.downed) ??
      this.tanks.find((t) => t.isPlayer && t.alive && !t.downed);
    if (!caller) return false;

    const spec = AIR_STRIKE_FLEET[this.airStrikeQueueIdx % AIR_STRIKE_FLEET.length];
    this.airStrikeQueueIdx = (this.airStrikeQueueIdx + 1) % AIR_STRIKE_FLEET.length;

    // Pick best target zone: densest enemy cluster, boss, or proving-grounds targets/crates
    const hostiles: { x: number; y: number; weight: number }[] = [];
    for (const t of this.tanks) {
      if (!t.alive || t.downed || t.dying || t.id === caller.id) continue;
      if (!this.isVersusMode() && this.isAlliedTeam(t)) continue;
      hostiles.push({
        x: t.x,
        y: t.y,
        weight: t.enemyTier === 'boss' ? 2.6 : 1.0,
      });
    }
    if ((this.mode === 'proving_grounds' || this.mode === 'tutorial') && hostiles.length === 0) {
      for (const tg of this.map.targets) {
        if (tg.alive) hostiles.push({ x: tg.x, y: tg.y, weight: 1.4 });
      }
      if (hostiles.length === 0) {
        for (const cr of this.map.crates) {
          if (cr.alive) hostiles.push({ x: cr.x, y: cr.y, weight: 0.8 });
        }
      }
    }

    let targetX = caller.x + Math.cos(caller.turretAngle) * 185;
    let targetY = caller.y + Math.sin(caller.turretAngle) * 185;

    if (hostiles.length > 0) {
      let bestScore = -1;
      let bestCenter = hostiles[0];
      for (const cand of hostiles) {
        let clusterScore = 0;
        let wx = 0;
        let wy = 0;
        let wSum = 0;
        for (const other of hostiles) {
          const dist = Math.hypot(other.x - cand.x, other.y - cand.y);
          if (dist <= 155) {
            const w = other.weight * (1 - dist / 200);
            clusterScore += w;
            wx += other.x * w;
            wy += other.y * w;
            wSum += w;
          }
        }
        if (clusterScore > bestScore) {
          bestScore = clusterScore;
          bestCenter = {
            x: wx / Math.max(0.001, wSum),
            y: wy / Math.max(0.001, wSum),
            weight: clusterScore,
          };
        }
      }
      targetX = bestCenter.x;
      targetY = bestCenter.y;
    }

    const margin = 70;
    targetX = Math.max(margin, Math.min(this.map.width - margin, targetX));
    targetY = Math.max(margin, Math.min(this.map.height - margin, targetY));

    // Approach vector loosely aligned from caller side across enemy zone
    let flightAngle = Math.atan2(targetY - caller.y, targetX - caller.x);
    if (Math.hypot(targetX - caller.x, targetY - caller.y) < 30) {
      flightAngle = caller.turretAngle;
    }
    flightAngle += (Math.random() - 0.5) * 0.42;

    const dirX = Math.cos(flightAngle);
    const dirY = Math.sin(flightAngle);
    const halfSpan = Math.hypot(this.map.width, this.map.height) * 0.56 + 130;
    const startX = targetX - dirX * halfSpan;
    const startY = targetY - dirY * halfSpan;
    const endX = targetX + dirX * halfSpan;
    const endY = targetY + dirY * halfSpan;
    const totalDist = Math.max(1, halfSpan * 2);

    const drops: AirStrikeDropTarget[] = [];
    const perpX = -dirY;
    const perpY = dirX;
    for (let i = 0; i < spec.salvoCount; i++) {
      const offsetIdx = i - (spec.salvoCount - 1) / 2;
      const along = offsetIdx * spec.salvoSpacing;
      const lat = (i % 2 === 0 ? 1 : -1) * (spec.isHelicopter ? 14 : 10) + (Math.random() - 0.5) * 10;
      const tx = Math.max(36, Math.min(this.map.width - 36, targetX + dirX * along + perpX * lat));
      const ty = Math.max(36, Math.min(this.map.height - 36, targetY + dirY * along + perpY * lat));
      // Release ordnance just before crossing target so bomb arcs cleanly onto the reticle
      const releaseAlong = along - 52;
      const triggerProgress = Math.max(0.08, Math.min(0.9, 0.5 + releaseAlong / totalDist));
      drops.push({ tx, ty, triggerProgress, dropped: false });
    }

    this.activeAirStrikes.push({
      id: this.nextEntityId++,
      callerId: caller.id,
      spec,
      startX,
      startY,
      endX,
      endY,
      x: startX,
      y: startY,
      z: spec.isHelicopter ? 112 : 138,
      angle: flightAngle,
      progress: 0,
      totalDist,
      rotorAngle: 0,
      contrailTimer: 0,
      drops,
    });

    this.airStrikeCooldown = this.airStrikeMaxCooldown;
    soundEngine.playAirStrike(spec.isHelicopter);
    hapticsEngine.trigger('light_hit', this.getGamepadIdx(caller));
    this.triggerRadioCallout(
      'APOYO AÉREO',
      `${spec.name} en carrera de ataque sobre el sector.`,
      'info',
      `Vector fijado. ${spec.name} en aproximación final, peligro cercano. Cambio.`,
      'normal',
      'pilot'
    );
    this.particles.spawnFloatingText(
      caller.x,
      caller.y,
      caller.z + 22,
      `ATAQUE: ${spec.name.toUpperCase()}`,
      spec.accentColor,
      { fontSize: 8, isCritical: true, duration: 1.25 }
    );
    this.emitHudSnapshot();
    return true;
  }

  private getGamepadIdx(tank: TankEntity): number | null {
    if (!tank.isPlayer || tank.isBot) return null;
    if (tank.config?.controlScheme === 'gamepad') {
      return tank.config.gamepadIndex;
    }
    return tank.id === 0 ? null : -1;
  }

  public start(): void {
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(0.05, Math.max(0, rawDt));

      if (!this.ended && navigator.getGamepads) {
        const gpsLoop = navigator.getGamepads();
        const pauseGpNow = Array.from(gpsLoop).some((g) => Boolean(g?.connected && g.buttons[9]?.pressed));
        if (pauseGpNow && !this.prevGamepadPause) {
          this.callbacks.onTogglePause?.();
        }
        this.prevGamepadPause = pauseGpNow;
      }

      if (!this.paused && !this.ended) {
        this.update(dt);
      }
      if (this.render2DEnabled) {
        this.render();
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public advanceNextSector(): void {
    this.loadSector(this.sector + 1, false);
  }

  private getActivePlayerCount(): number {
    if (
      this.mode === '1p_campaign' ||
      this.mode === 'conquest' ||
      this.mode === 'time_attack' ||
      this.mode === 'survival' ||
      this.mode === 'daily_challenge' ||
      this.mode === 'proving_grounds' ||
      this.mode === 'tutorial'
    ) {
      return 1;
    }
    if (this.mode === '2p_coop') return 2;
    return 4;
  }

  private refreshRadarGeometry(): RadarBunkerGeometry {
    this.cachedRadarGeometry = extractRadarBunkerGeometry({
      tiles: this.map.tiles,
      cols: this.map.cols,
      rows: this.map.rows,
      tileSize: TILE_SIZE,
      offsetX: this.map.offsetX,
      offsetY: this.map.offsetY,
      mapWidth: this.map.width,
      mapHeight: this.map.height,
    });
    return this.cachedRadarGeometry;
  }

  private loadSector(sectorNum: number, resetPlayers: boolean): void {
    if (resetPlayers) {
      this.bossRushStage = 0;
      this.activePerks = [];
      this.objectivesDone = 0;
      this.sessionBossesDefeated = 0;
      this.playerMatchStats.clear();
      this.killFeed = [];
      this.damageIndicators = [];
      this.hitmarker = null;
      this.combo = 0;
      this.maxSessionCombo = 0;
      this.comboTimer = 0;
      this.tutorialMaxZ = 0;
      this.tutorialPortalReached = false;
      this.tutorialFlankCrits = 0;
      this.tutorialSecondaryUsed = 0;
      this.barrelsDetonated = 0;
      this.survivalWave = 1;
      this.secondaryMaxAmmo = 3 + this.doctrineMods.extraSecondaryAmmo;
      this.secondaryAmmo = this.mode === 'tutorial' ? 3 : 2 + this.doctrineMods.extraSecondaryAmmo;
    } else {
      this.secondaryAmmo = Math.min(this.secondaryMaxAmmo, this.secondaryAmmo + 1);
    }
    this.activeLaserBeams = [];
    this.secondaryReloadTimer = 0;
    this.empDisableTimer = 0;
    this.empWaves = [];
    this.cryoWaves = [];
    this.activeEvent = null;
    this.eventCooldown = 16 + Math.random() * 6;
    this.meteorWarnings = [];
    this.meteorSpawnTimer = 0;
    this.artilleryWarnings = [];
    this.artillerySpawnTimer = 0;
    this.enemyRocketWarnings = [];
    this.lightningWarnings = [];
    this.lightningSpawnTimer = 0;
    this.skyLightningBolts = [];
    this.electricFogTimer = 0;
    this.droneRepairTimers.clear();
    this.napalmZones = [];
    this.bossPhaseWaves = [];
    this.radioComms = null;
    this.lowShieldVoiceCooldown = 0;
    const rushStage =
      this.mode === 'boss_rush'
        ? BOSS_RUSH_STAGES[Math.min(this.bossRushStage, BOSS_RUSH_STAGES.length - 1)]
        : null;
    this.sector = rushStage ? rushStage.sector : sectorNum;
    const dailyCfg =
      this.mode === 'daily_challenge' ? getDailyChallengeConfig(getTodayDateKey()) : null;
    const effectiveBiome = rushStage
      ? rushStage.biome
      : dailyCfg
        ? dailyCfg.biome
        : this.forcedBiome;
    this.map = generateSectorMap(this.sector, this.mode, this.viewportMode, effectiveBiome);
    this.refreshRadarGeometry();
    const viewW = this.viewportMode === 'portrait' ? PORTRAIT_ARENA_W : CANVAS_WIDTH;
    const viewH = this.viewportMode === 'portrait' ? PORTRAIT_ARENA_H : CANVAS_HEIGHT;
    this.postProcessor.setDimensions(this.map.width, this.map.height);
    if (this.canvas.width !== viewW) this.canvas.width = viewW;
    if (this.canvas.height !== viewH) this.canvas.height = viewH;
    this.particles.reset(
      this.map.weather,
      this.map.width,
      this.map.height,
      this.map.biome as BiomeId
    );
    this.particles.populateTerrainDetails(
      this.map.width,
      this.map.height,
      this.map.biome as BiomeId,
      (wx, wy, radius) => {
        const isRuin = radius > 16;
        const offsets: [number, number][] = isRuin
          ? [
              [0, 0],
              [radius, 0],
              [-radius, 0],
              [0, radius],
              [0, -radius],
            ]
          : [[0, 0]];
        for (const [ox, oy] of offsets) {
          const col = Math.floor((wx + ox - this.map.offsetX) / TILE_SIZE);
          const row = Math.floor((wy + oy - this.map.offsetY) / TILE_SIZE);
          if (row < 0 || row >= this.map.rows || col < 0 || col >= this.map.cols) return false;
          const tile = this.map.tiles[row][col];
          if (isRuin) {
            if (tile !== 'floor') return false;
          } else {
            if (tile !== 'floor' && tile !== 'ice') return false;
          }
        }
        if (isRuin) {
          for (const sp of this.map.playerSpawns) {
            if (Math.hypot(sp.x - wx, sp.y - wy) < 68) return false;
          }
        }
        return true;
      }
    );
    this.postProcessor.reset();
    if (this.mode !== 'proving_grounds') {
      soundEngine.playBiomeTransition(this.map.biome);
    }
    this.bossBulletTime = null;
    this.autoAimTargets.clear();
    this.projectiles = [];
    this.mines = [];
    this.pickups = [];
    this.activeAirStrikes = [];
    this.airStrikeOrdnance = [];
    this.alliedTurrets = [];
    this.supplyPods = [];
    this.smokeScreens = [];
    this.wallDebris = [];
    this.supplyPodTimer = 15;
    this.droneFireCooldowns.clear();
    this.arcBeams = [];
    this.medicHealTimers.clear();
    this.stormElapsed = 0;
    this.stormTickCooldown = 0;
    this.stormRadius = Math.round(Math.hypot(this.map.width, this.map.height) * 0.56);
    if (resetPlayers) {
      this.kothScores = [0, 0, 0, 0];
      this.kothRespawnTimers.clear();
      this.kothOwnerId = null;
      this.kothContested = false;
    }
    this.spawnBiomeHazardsAndObjective();
    this.spawnArenaBarrelsAndGates();
    this.comboMaxTimer = (this.mode === 'time_attack' ? 5.0 : 4.2) + this.mutatorMults.comboTimerBonus;
    this.ambientAccentTimer = 4.5 + Math.random() * 5.0;
    this.dynamicWeatherTimer = this.mutatorMults.dynamicStorms ? 18 + Math.random() * 10 : 48 + Math.random() * 20;
    this.distantThunderTimer = 7 + Math.random() * 7;
    if (this.mode === 'time_attack') {
      this.timeAttackRemaining = 90;
      this.timeAttackSpawnTimer = 1.0;
      this.timeAttackWave = 1;
      this.lastCountdownWhole = 10;
      this.combo = 0;
      this.comboTimer = 0;
    }
    this.airStrikeMaxCooldown =
      this.mode === 'proving_grounds' || this.mode === 'tutorial' ? 5 : 20;
    this.airStrikeCooldown = resetPlayers ? 0 : Math.min(this.airStrikeCooldown, 4);
    this.damageTakenInSector = 0;
    this.sectorKills = 0;
    this.roundResetTimer = 0;

    const count = this.getActivePlayerCount();
    const existingPlayers = this.tanks.filter((t) => t.isPlayer);
    this.tanks = [];

    for (let i = 0; i < count; i++) {
      const cfg = this.playerConfigs[i];
      const spawn = this.map.playerSpawns[i % this.map.playerSpawns.length];
      const isBot = this.isVersusMode() && Boolean(this.versusBots[i]);
      const prev = !resetPlayers ? existingPlayers.find((p) => p.id === i) : undefined;
      const tank = this.createPlayerTank(i, cfg, spawn.x, spawn.y, isBot, prev);
      this.tanks.push(tank);
    }

    if (
      this.soloWingmanEnabled &&
      count === 1 &&
      !this.isVersusMode() &&
      this.mode !== 'tutorial' &&
      this.mode !== 'proving_grounds'
    ) {
      this.spawnWingmanTank();
    }

    if (
      !this.isVersusMode() &&
      this.mode !== 'proving_grounds' &&
      this.mode !== 'tutorial'
    ) {
      this.spawnSectorEnemies();
    }

    // Seed initial dynamic power-ups at random valid locations within the sector
    this.powerUpSpawnTimer = this.isVersusMode() ? 5.5 : 7.5;
    const initialPowerUps =
      this.mode === 'proving_grounds' ? 3 : this.mode === 'tutorial' ? 0 : 2;
    for (let p = 0; p < initialPowerUps; p++) {
      this.spawnDynamicPowerUp(false);
    }

    this.updateCamera(0, true);
    this.updateMusicIntensity();
    if (this.mode !== 'proving_grounds') {
      if (this.isNightSector()) {
        this.triggerRadioCallout(
          'MANDO · NOCTURNO',
          `Sector ${this.sector} bajo oscuridad táctica. Faros de combate encendidos.`,
          'info',
          `Aquí Mando. Sector ${this.sector} en operación nocturna, faros tácticos activos. Cambio.`,
          'high',
          'command'
        );
      } else if (resetPlayers || this.sector % 3 === 0) {
        this.triggerRadioCallout(
          'MANDO · TÁCTICO',
          `Sector ${this.sector} despejado para avance. Sistemas blindados listos.`,
          'info',
          `Aquí Mando. Sector ${this.sector} en línea, armas libres para el avance. Cambio.`,
          'normal',
          'command'
        );
      }
    }
    this.emitHudSnapshot();
  }

  private isNightSector(): boolean {
    if (!this.map) return false;
    const darkBiome =
      this.map.biome === 'asphalt' ||
      this.map.biome === 'citadel' ||
      this.map.biome === 'foundry' ||
      this.map.biome === 'volcano';
    return darkBiome || this.sector % 2 === 0 || this.activeEvent?.kind === 'blackout';
  }

  private inferRadioVoiceRole(speaker: string): RadioVoiceRole {
    if (/LOGÍSTICA|APOYO|EXTRACCIÓN|VUELO/i.test(speaker)) return 'pilot';
    if (/ESCOLTA|OPERACIONES|ALIADO/i.test(speaker)) return 'wingman';
    if (/ALERTA|DIAGNÓSTICO|CLIMA|RADAR|CRÍTICO|ASEDIO|JEFES/i.test(speaker)) return 'alert';
    return 'command';
  }

  private getRadioChannelCode(role: RadioVoiceRole): string {
    switch (role) {
      case 'pilot':
        return 'UHF-4 · AÉREO';
      case 'wingman':
        return 'INT-2 · ESCUADRA';
      case 'alert':
        return 'EMG-9 · PRIORIDAD';
      default:
        return 'VHF-1 · MANDO';
    }
  }

  private triggerRadioCallout(
    speaker: string,
    text: string,
    tone: RadioTransmission['tone'],
    spokenLine?: string,
    priority: 'normal' | 'high' = 'normal',
    role?: RadioVoiceRole
  ): void {
    const resolvedRole = role ?? this.inferRadioVoiceRole(speaker);
    const ttl = priority === 'high' ? 4.4 : 3.6;
    this.radioComms = {
      id: this.nextRadioId++,
      speaker,
      text,
      tone,
      channel: this.getRadioChannelCode(resolvedRole),
      ttl,
      maxTtl: ttl,
    };
    soundEngine.speakTacticalCallout(spokenLine ?? text, priority, resolvedRole);
  }

  private spawnWingmanTank(): void {
    const p1 = this.tanks.find((t) => t.isPlayer);
    const baseSpawn = p1
      ? { x: p1.x + 28, y: p1.y + 34 }
      : (this.map.playerSpawns[0] ?? { x: 100, y: 200 });
    const wx = Math.max(48, Math.min(this.map.width - 48, baseSpawn.x));
    const wy = Math.max(48, Math.min(this.map.height - 48, baseSpawn.y));
    const safeX = this.collidesStatic(wx, wy, 13, 0) ? (p1?.x ?? wx) : wx;
    const safeY = this.collidesStatic(wx, wy, 13, 0) ? (p1?.y ?? wy) : wy;
    const maxHp = Math.round((165 + this.sector * 14) * this.doctrineMods.aiAllyMult);
    this.tanks.push({
      id: this.nextEntityId++,
      isPlayer: false,
      isBot: true,
      isWingman: true,
      callsign: 'ESCOLTA-IA',
      config: {
        id: 99,
        callsign: 'ESCOLTA-IA',
        chassis: 'assault',
        turret: 'rotary',
        camo: 'cobalt',
        skin: 'cyber_neon',
        trail: 'plasma',
        passiveModule: 'none',
        controlScheme: 'keyboard_mouse',
        gamepadIndex: 0,
        bindings: this.playerConfigs[0]?.bindings ?? {
          up: 'KeyW',
          down: 'KeyS',
          left: 'KeyA',
          right: 'KeyD',
          jump: 'Space',
          shoot: 'KeyF',
          aimLeft: 'KeyQ',
          aimRight: 'KeyE',
        },
        upgrades: { armor: 2, thruster: 2, cannon: 2, ricochet: 0, shieldMagnet: 1 },
      },
      chassis: 'assault',
      turret: 'rotary',
      x: safeX,
      y: safeY,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      grounded: true,
      bodyAngle: this.viewportMode === 'portrait' ? -Math.PI / 2 : 0,
      turretAngle: this.viewportMode === 'portrait' ? -Math.PI / 2 : 0,
      treadFrame: 0,
      recoil: 0,
      radius: 13,
      hp: maxHp,
      maxHp,
      shield: 40,
      maxShield: 40,
      shieldDelay: 0,
      speed: 118,
      jumpForce: 280,
      damage: Math.round((13 + Math.floor(this.sector * 1.5)) * this.doctrineMods.aiAllyMult),
      fireRate: 3.1,
      projSpeed: 340,
      projRadius: 3.5,
      spread: 0.06,
      maxBounces: 0,
      magnetRadius: 0,
      fireCooldown: 0.5,
      flashTimer: 0,
      turboTimer: 0,
      abilityCooldown: 0,
      abilityMaxCooldown: 0,
      deflectorTimer: 0,
      dashTimer: 0,
      dashDirX: 0,
      dashDirY: 0,
      overchargeStacks: 0,
      damageScars: [],
      downed: false,
      reviveProgress: 0,
      alive: true,
      falling: false,
      lastSafeX: safeX,
      lastSafeY: safeY,
      kills: 0,
      aiTimer: 0,
      aiBurstCount: 0,
      aiStrafeDir: 1,
      smokeTimer: 0,
      wasGrounded: true,
    });
  }

  private updateCamera(dt: number, instant = false): void {
    if (!this.map) return;
    const humanPlayers = this.tanks.filter((t) => t.isPlayer && !t.isBot && t.alive);
    const targets = humanPlayers.length > 0 ? humanPlayers : this.tanks.filter((t) => t.isPlayer && t.alive);

    const viewW = this.viewportMode === 'portrait' ? PORTRAIT_ARENA_W : CANVAS_WIDTH;
    const viewH = this.viewportMode === 'portrait' ? PORTRAIT_ARENA_H : CANVAS_HEIGHT;
    const isMega = this.map.width > 1100 || this.map.height > 1100;
    const minZoom = Math.max(
      viewW / Math.max(1, this.map.width),
      viewH / Math.max(1, this.map.height)
    );
    const maxZoom = isMega ? 1.24 : 1.44;
    let targetZoom = isMega ? 1.15 : maxZoom;
    let focusX = this.map.width / 2;
    let focusY = this.map.height / 2;

    if (this.bossBulletTime && !instant) {
      const boss = this.bossBulletTime.boss;
      if (targets.length > 0) {
        let sumX = 0;
        let sumY = 0;
        for (const t of targets) {
          sumX += t.x;
          sumY += t.y;
        }
        const px = sumX / targets.length;
        const py = sumY / targets.length;
        focusX = boss.x * 0.72 + px * 0.28;
        focusY = boss.y * 0.72 + py * 0.28;
      } else {
        focusX = boss.x;
        focusY = boss.y;
      }
      targetZoom = isMega ? 1.32 : 1.5;
    } else if (targets.length === 1) {
      focusX = targets[0].x;
      focusY = targets[0].y;
    } else if (targets.length > 1) {
      let minX = targets[0].x;
      let maxX = targets[0].x;
      let minY = targets[0].y;
      let maxY = targets[0].y;
      let sumX = 0;
      let sumY = 0;
      for (const t of targets) {
        if (t.x < minX) minX = t.x;
        if (t.x > maxX) maxX = t.x;
        if (t.y < minY) minY = t.y;
        if (t.y > maxY) maxY = t.y;
        sumX += t.x;
        sumY += t.y;
      }
      focusX = sumX / targets.length;
      focusY = sumY / targets.length;
      const fitZoomX = viewW / Math.max(1, maxX - minX + 240);
      const fitZoomY = viewH / Math.max(1, maxY - minY + 240);
      targetZoom = Math.max(minZoom, Math.min(maxZoom, fitZoomX, fitZoomY));
    }

    const lerpAmt = instant ? 1 : 1 - Math.exp(-7.5 * Math.max(0.001, dt));
    this.camZoom += (targetZoom - this.camZoom) * lerpAmt;
    this.camSrcW = Math.min(this.map.width, viewW / Math.max(0.05, this.camZoom));
    this.camSrcH = Math.min(this.map.height, viewH / Math.max(0.05, this.camZoom));

    const maxSrcX = Math.max(0, this.map.width - this.camSrcW);
    const maxSrcY = Math.max(0, this.map.height - this.camSrcH);
    const targetSrcX = Math.max(0, Math.min(maxSrcX, focusX - this.camSrcW / 2));
    const targetSrcY = Math.max(0, Math.min(maxSrcY, focusY - this.camSrcH / 2));

    if (instant) {
      this.camSrcX = targetSrcX;
      this.camSrcY = targetSrcY;
    } else {
      this.camSrcX += (targetSrcX - this.camSrcX) * lerpAmt;
      this.camSrcY += (targetSrcY - this.camSrcY) * lerpAmt;
      this.camSrcX = Math.max(0, Math.min(maxSrcX, this.camSrcX));
      this.camSrcY = Math.max(0, Math.min(maxSrcY, this.camSrcY));
    }
  }

  private createPlayerTank(
    index: number,
    cfg: PlayerConfig,
    x: number,
    y: number,
    isBot: boolean,
    prev?: TankEntity
  ): TankEntity {
    const ch = CHASSIS_SPECS[cfg.chassis];
    const tu = TURRET_SPECS[cfg.turret];
    const up = cfg.upgrades;

    const synergy = getChassisTurretSynergy(cfg.chassis, cfg.turret);
    const baseMaxHp = Math.round(ch.hp + (up.armor - 1) * 22) + this.doctrineMods.bonusHp;
    const maxHp = prev ? Math.max(baseMaxHp, prev.maxHp) : baseMaxHp;
    const speed = ch.speed * (1 + (up.thruster - 1) * 0.06) * this.mutatorMults.speedMult * (synergy?.speedMult ?? 1);
    const jumpForce = ch.jumpForce * (1 + (up.thruster - 1) * 0.07);
    const overchargeStacks = prev?.overchargeStacks ?? 0;
    const baseDamage = Math.round(
      tu.damage * (1 + (up.cannon - 1) * 0.16) * this.mutatorMults.dmgMult * (synergy?.dmgMult ?? 1)
    );
    const damage = Math.round(baseDamage * Math.pow(1.15, overchargeStacks));
    const fireRate = tu.fireRate * (1 + (up.cannon - 1) * 0.1) * this.mutatorMults.fireRateMult * (synergy?.fireRateMult ?? 1);
    const baseMaxShield = this.mutatorMults.zeroArmor
      ? 0
      : (up.shieldMagnet - 1) * 22 + this.doctrineMods.bonusShield;
    const maxShield = this.mutatorMults.zeroArmor ? 0 : prev ? Math.max(baseMaxShield, prev.maxShield) : baseMaxShield;
    const magnetRadius = 38 + (up.shieldMagnet - 1) * 28;
    const passiveModule: PassiveModuleId = cfg.passiveModule ?? 'none';

    return {
      id: index,
      isPlayer: true,
      isBot,
      callsign: isBot ? `BOT-${index + 1}` : cfg.callsign,
      config: cfg,
      chassis: cfg.chassis,
      turret: cfg.turret,
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      grounded: true,
      bodyAngle: this.viewportMode === 'portrait' ? -Math.PI / 2 : 0,
      turretAngle: this.viewportMode === 'portrait' ? -Math.PI / 2 : 0,
      treadFrame: 0,
      recoil: 0,
      radius: ch.radius,
      hp: prev ? Math.min(maxHp, Math.max(Math.round(maxHp * 0.45), prev.hp + 25)) : maxHp,
      maxHp,
      shield: maxShield,
      maxShield,
      shieldDelay: 0,
      speed,
      jumpForce,
      damage,
      fireRate,
      projSpeed: tu.projSpeed,
      projRadius: tu.projRadius,
      spread: tu.spread,
      maxBounces: up.ricochet + this.mutatorMults.extraBounces,
      magnetRadius,
      fireCooldown: 0,
      flashTimer: 0,
      turboTimer: 0,
      abilityCooldown: 0,
      abilityMaxCooldown: Number((ch.abilityCooldown * this.doctrineMods.abilityCooldownMult).toFixed(2)),
      deflectorTimer: 0,
      dashTimer: 0,
      dashDirX: 0,
      dashDirY: 0,
      overchargeStacks,
      passiveModule,
      chargeTime: 0,
      chargeReadyPlayed: false,
      prevWantsShoot: false,
      readyFlashTimer: 0,
      slowTimer: 0,
      damageScars: [],
      downed: false,
      reviveProgress: 0,
      alive: true,
      falling: false,
      lastSafeX: x,
      lastSafeY: y,
      kills: prev?.kills ?? 0,
      aiTimer: 0,
      aiBurstCount: 0,
      aiStrafeDir: index % 2 === 0 ? 1 : -1,
      smokeTimer: 0,
      wasGrounded: true,
    };
  }

  private spawnSectorEnemies(): void {
    const diff = DIFFICULTY_META[this.difficulty];
    const waveScale =
      this.mode === 'time_attack'
        ? this.timeAttackWave
        : this.mode === 'survival'
          ? this.survivalWave
          : this.sector;
    const isBossSector =
      this.mode === 'boss_rush' ||
      (this.mode === 'survival'
        ? this.survivalWave % 5 === 0
        : this.mode !== 'time_attack' && this.sector % 3 === 0);
    const scaling = getDifficultyEnemyScaling(this.difficulty, waveScale);
    const coopPlayers = this.getActivePlayerCount();
    const coopMult = coopPlayers > 1 ? 1 + (coopPlayers - 1) * 0.35 : 1;

    const spawns = [...this.map.enemySpawns].sort(() => Math.random() - 0.5);

    if (isBossSector) {
      const farRightSpawns = spawns.filter((sp) =>
        this.viewportMode === 'portrait' ? sp.y <= this.map.height * 0.48 : sp.x >= this.map.width * 0.52
      );
      const bossSpawn =
        farRightSpawns[0] ??
        spawns[0] ??
        (this.viewportMode === 'portrait'
          ? { x: this.map.width * 0.5, y: this.map.height * 0.28 }
          : { x: this.map.width * 0.72, y: this.map.height * 0.5 });
      const enemyFacing = this.viewportMode === 'portrait' ? Math.PI / 2 : Math.PI;
      const bossVariant = resolveBossTrophyId(this.sector);
      this.tanks.push({
        id: this.nextEntityId++,
        isPlayer: false,
        callsign: `ACORAZADO MK-${this.sector}`,
        enemyTier: 'boss',
        bossVariant,
        bossEnraged: false,
        bossPhase: 1,
        bossWeakpointExposedTimer: 0,
        bossWpFlashRear: 0,
        bossWpFlashLeft: 0,
        bossWpFlashRight: 0,
        bossSpecialStep: 0,
        bossSpecialTelegraph: null,
        squadRole: 'vanguard',
        chassis: 'heavy',
        turret: bossVariant === 'dreadnought_mk9' ? 'rotary' : 'precision',
        x: bossSpawn.x,
        y: bossSpawn.y,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        grounded: true,
        bodyAngle: enemyFacing,
        turretAngle: enemyFacing,
        treadFrame: 0,
        recoil: 0,
        radius: 26,
        hp: Math.round(520 * scaling.hpScale * coopMult),
        maxHp: Math.round(520 * scaling.hpScale * coopMult),
        shield: 0,
        maxShield: 0,
        shieldDelay: 0,
        speed: Math.round((54 + Math.min(24, this.sector * 2.2)) * scaling.speedScale * this.mutatorMults.speedMult),
        jumpForce: 265,
        damage: Math.round(24 * scaling.dmgScale * this.mutatorMults.dmgMult),
        fireRate: Number((1.5 * scaling.fireRateScale * this.mutatorMults.fireRateMult).toFixed(2)),
        projSpeed: Math.round(310 * scaling.projSpeedScale),
        projRadius: 5,
        spread: this.difficulty === 'elite' ? 0.035 : 0.05,
        maxBounces: this.difficulty === 'cadet' ? 0 : 1,
        magnetRadius: 0,
        fireCooldown: 1.1,
        flashTimer: 0,
        turboTimer: 0,
        abilityCooldown: 0,
        abilityMaxCooldown: 0,
        deflectorTimer: 0,
        dashTimer: 0,
        dashDirX: 0,
        dashDirY: 0,
        overchargeStacks: 0,
        bossSpecialTimer: BOSS_ATTACK_PROFILES[bossVariant].cooldownSec * 0.65,
        bossLaserTelegraph: 0,
        bossLaserActive: 0,
        bossLaserStartAngle: enemyFacing,
        bossLaserSweepDir: 1,
        bossLaserHitCooldown: 0,
        slowTimer: 0,
        damageScars: [],
        downed: false,
        reviveProgress: 0,
        alive: true,
        falling: false,
        lastSafeX: bossSpawn.x,
        lastSafeY: bossSpawn.y,
        kills: 0,
        aiTimer: 0,
        aiBurstCount: 0,
        aiStrafeDir: 1,
        smokeTimer: 0,
        wasGrounded: true,
      });
      this.triggerRadioCallout(
        'ALERTA · JEFES',
        `¡Acorazado MK-${this.sector} detectado en el sector!`,
        'alert',
        `Contacto blindado pesado. Acorazado enemigo en el sector, fuego a discreción, cambio.`,
        'high',
        'alert'
      );
    }

    const baseEnemies =
      this.mode === 'boss_rush'
        ? 0
        : this.mode === 'time_attack'
          ? Math.round(4 * diff.densityMult)
          : this.mode === 'conquest'
            ? Math.round((6 + this.sector * 1.15) * diff.densityMult * coopMult)
            : this.mode === 'survival'
              ? Math.min(12, Math.round((3 + this.survivalWave * 0.95) * diff.densityMult * coopMult))
              : isBossSector
                ? this.difficulty === 'elite'
                  ? 3
                  : 2
                : Math.round((3 + this.sector * 1.4) * diff.densityMult * coopMult);
    const enemyCount =
      this.mode === 'boss_rush'
        ? 0
        : Math.min(spawns.length, Math.max(2, Math.round(baseEnemies * this.mutatorMults.enemyCountMult)));

    const spawnOffset = isBossSector ? 1 : 0;
    for (let i = 0; i < enemyCount; i++) {
      const sp = spawns[(i + spawnOffset) % spawns.length];
      if (!sp) continue;
      const tier = pickEnemyTierForRoll(this.difficulty, waveScale, Math.random());
      const spawned = this.spawnEnemyTank(sp.x, sp.y, tier, scaling, i % 2 === 0 ? 1 : -1);
      // Assign road patrols & 1 dynamic supply convoy on mega-sectors with patrolRoutes
      const routes = this.map.patrolRoutes ?? [];
      if (routes.length > 0 && tier !== 'turret_bunker') {
        if (i === enemyCount - 1) {
          const rIdx = 0;
          const wp0 = routes[rIdx].waypoints[0];
          if (wp0) {
            spawned.x = wp0.x;
            spawned.y = wp0.y;
            spawned.lastSafeX = wp0.x;
            spawned.lastSafeY = wp0.y;
          }
          spawned.chassis = 'heavy';
          spawned.callsign = 'CONVOY SUMINISTRO';
          spawned.hp = Math.round(spawned.hp * 1.45);
          spawned.maxHp = spawned.hp;
          spawned.isPatrolConvoy = true;
          spawned.patrolRouteIdx = rIdx;
          spawned.patrolWpIdx = 1 % routes[rIdx].waypoints.length;
        } else if (i % 3 === 0) {
          const rIdx = (i / 3) % routes.length;
          spawned.patrolRouteIdx = rIdx;
          spawned.patrolWpIdx = 0;
        }
      }
    }

    // Conquest mode: ensure each capture base has fortified defenders
    if (this.mode === 'conquest') {
      for (const base of this.conquestBases) {
        const offsets = [
          { dx: 34, dy: -26, tier: 'turret_bunker' as EnemyTier },
          { dx: -32, dy: 28, tier: 'grunt' as EnemyTier },
        ];
        for (const off of offsets) {
          const gx = Math.max(48, Math.min(this.map.width - 48, base.x + off.dx));
          const gy = Math.max(48, Math.min(this.map.height - 48, base.y + off.dy));
          const safe = this.findClearFloorNear(gx, gy);
          this.spawnEnemyTank(safe.x, safe.y, off.tier, scaling, 1);
        }
      }
    }
  }

  private spawnEnemyTank(
    x: number,
    y: number,
    tier: EnemyTier,
    scaling: {
      hpScale: number;
      dmgScale: number;
      speedScale: number;
      fireRateScale: number;
      projSpeedScale: number;
    },
    strafeDir: number
  ): TankEntity {
    const baseHp =
      tier === 'heavy'
        ? 115
        : tier === 'turret_bunker'
          ? 145
          : tier === 'shield_bearer'
            ? 125
            : tier === 'mortar'
              ? 68
              : tier === 'kamikaze'
                ? 48
                : tier === 'sniper'
                  ? 56
                  : tier === 'gatling'
                    ? 72
                    : tier === 'medic'
                      ? 62
                      : tier === 'repair_drone'
                        ? 46
                        : 64;
    const spd =
      tier === 'turret_bunker'
        ? 0
        : tier === 'kamikaze'
          ? 132
          : tier === 'repair_drone'
            ? 118
            : tier === 'heavy'
              ? 66
              : tier === 'shield_bearer'
                ? 72
                : tier === 'mortar'
                  ? 60
                  : tier === 'sniper'
                    ? 76
                    : tier === 'gatling'
                      ? 94
                      : tier === 'medic'
                        ? 86
                        : 84;
    const dmg =
      tier === 'kamikaze'
        ? 40
        : tier === 'mortar'
          ? 34
          : tier === 'sniper'
            ? 24
            : tier === 'turret_bunker'
              ? 20
              : tier === 'heavy'
                ? 19
                : tier === 'shield_bearer'
                  ? 18
                  : tier === 'gatling'
                    ? 10
                    : tier === 'medic'
                      ? 12
                      : tier === 'repair_drone'
                        ? 0
                        : 15;
    const baseFireRate =
      tier === 'gatling'
        ? 3.4
        : tier === 'turret_bunker'
          ? 1.35
          : tier === 'mortar'
            ? 0.56
            : tier === 'sniper'
              ? 0.65
              : tier === 'kamikaze'
                ? 0.4
                : tier === 'shield_bearer'
                  ? 0.88
                  : tier === 'medic'
                    ? 0.9
                    : tier === 'repair_drone'
                      ? 0.1
                      : 1.05;
    const baseProjSpeed =
      tier === 'sniper' ? 400 : tier === 'mortar' ? 215 : tier === 'turret_bunker' ? 320 : 275;
    const enemyCallsign =
      tier === 'turret_bunker'
        ? 'TORRETA'
        : tier === 'kamikaze'
          ? 'KAMIKAZE'
          : tier === 'mortar'
            ? 'MORTERO'
            : tier === 'medic'
              ? 'MÉDICO'
              : tier === 'shield_bearer'
                ? 'ESCUDO'
                : tier === 'repair_drone'
                  ? 'DRON REP'
                  : tier.toUpperCase();

    const squadRole: SquadRole =
      tier === 'medic' || tier === 'repair_drone'
        ? 'support'
        : tier === 'sniper' || tier === 'mortar' || tier === 'gatling'
          ? 'suppressor'
          : tier === 'kamikaze' || (tier === 'grunt' && strafeDir > 0)
            ? 'flanker'
            : 'vanguard';

    const entity: TankEntity = {
      id: this.nextEntityId++,
      isPlayer: false,
      callsign: enemyCallsign,
      enemyTier: tier,
      squadRole,
      chassis:
        tier === 'heavy' || tier === 'turret_bunker' || tier === 'shield_bearer'
          ? 'heavy'
          : tier === 'sniper' || tier === 'kamikaze' || tier === 'repair_drone'
            ? 'scout'
            : 'assault',
      turret:
        tier === 'mortar'
          ? 'mortar'
          : tier === 'gatling' || tier === 'kamikaze'
            ? 'rotary'
            : 'precision',
      x,
      y,
      z: tier === 'repair_drone' ? 18 : 0,
      vx: 0,
      vy: 0,
      vz: 0,
      grounded: tier !== 'repair_drone',
      bodyAngle: this.viewportMode === 'portrait' ? Math.PI / 2 : Math.PI,
      turretAngle: this.viewportMode === 'portrait' ? Math.PI / 2 : Math.PI,
      treadFrame: 0,
      recoil: 0,
      radius:
        tier === 'heavy' || tier === 'turret_bunker' || tier === 'shield_bearer'
          ? 15
          : tier === 'kamikaze' || tier === 'repair_drone'
            ? 11
            : 13,
      hp: Math.round(baseHp * scaling.hpScale),
      maxHp: Math.round(baseHp * scaling.hpScale),
      shield: tier === 'shield_bearer' ? Math.round(40 * scaling.hpScale) : 0,
      maxShield: tier === 'shield_bearer' ? Math.round(40 * scaling.hpScale) : 0,
      shieldDelay: 0,
      speed: Math.round(spd * scaling.speedScale * this.mutatorMults.speedMult),
      jumpForce: 270,
      damage: Math.round(dmg * scaling.dmgScale * this.mutatorMults.dmgMult * this.mutatorMults.enemyDmgMult),
      fireRate: Number((baseFireRate * scaling.fireRateScale * this.mutatorMults.fireRateMult).toFixed(2)),
      projSpeed: Math.round(baseProjSpeed * scaling.projSpeedScale),
      projRadius: tier === 'heavy' || tier === 'mortar' ? 5 : 3,
      spread:
        tier === 'gatling'
          ? this.difficulty === 'elite'
            ? 0.1
            : 0.14
          : this.difficulty === 'elite'
            ? 0.015
            : 0.03,
      maxBounces: tier === 'sniper' || (this.difficulty === 'elite' && tier === 'heavy') ? 1 : 0,
      magnetRadius: 0,
      fireCooldown:
        this.difficulty === 'elite'
          ? 0.35 + Math.random() * 0.65
          : 0.55 + Math.random() * 0.95,
      flashTimer: 0,
      turboTimer: 0,
      abilityCooldown: 0,
      abilityMaxCooldown: 0,
      deflectorTimer: 0,
      dashTimer: 0,
      dashDirX: 0,
      dashDirY: 0,
      overchargeStacks: 0,
      damageScars: [],
      downed: false,
      reviveProgress: 0,
      alive: true,
      falling: false,
      lastSafeX: x,
      lastSafeY: y,
      kills: 0,
      aiTimer: Math.random() * 2,
      aiBurstCount: 0,
      aiStrafeDir: strafeDir,
      smokeTimer: 0,
      smokeCooldown: 0,
      smokeUsesLeft:
        tier !== 'turret_bunker' && tier !== 'kamikaze' && tier !== 'repair_drone' && this.sector >= 2
          ? 1
          : 0,
      wasGrounded: true,
    };
    this.tanks.push(entity);
    return entity;
  }

  private updateMusicIntensity(): void {
    const hasBoss = this.tanks.some(
      (t) => !t.isPlayer && !t.isWingman && t.alive && t.enemyTier === 'boss'
    );
    if (hasBoss) {
      soundEngine.setMusicState('boss');
      return;
    }
    const lowHp = this.tanks.some(
      (t) => t.isPlayer && t.alive && !t.downed && t.hp / t.maxHp <= 0.35
    );
    soundEngine.setMusicState(lowHp ? 'low_hp' : 'combat');
  }

  private update(realDt: number): void {
    this.postProcessor.update(realDt);
    this.updateCamera(realDt, false);

    let timeScale = 1;
    if (this.bossBulletTime) {
      const bt = this.bossBulletTime;
      bt.timer -= realDt;
      bt.sparkTimer -= realDt;
      const progress = 1 - Math.max(0, bt.timer) / bt.duration;
      timeScale = 0.2 + 0.12 * progress;
      this.postProcessor.setBulletTime(Math.max(0.25, 1 - progress * 0.45));

      if (bt.sparkTimer <= 0) {
        bt.sparkTimer = 0.11;
        bt.boss.flashTimer = 0.06;
        bt.boss.turretAngle += (Math.random() - 0.5) * 0.35;
        this.particles.spawnImpactDebris(
          bt.boss.x + (Math.random() - 0.5) * 26,
          bt.boss.y + (Math.random() - 0.5) * 22,
          bt.boss.z + 10 + Math.random() * 10,
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 2,
          '#FACC15',
          5
        );
        this.particles.spawnSmokePuff(
          bt.boss.x + (Math.random() - 0.5) * 20,
          bt.boss.y + (Math.random() - 0.5) * 16,
          bt.boss.z + 14
        );
        this.postProcessor.triggerImpact('light', Math.random() - 0.5, Math.random() - 0.5);
      }

      if (bt.timer <= 0) {
        this.bossBulletTime = null;
        this.postProcessor.setBulletTime(0);
        this.finalizeBossDestruction(bt.boss, bt.attackerId, bt.dirX, bt.dirY, bt.weapon);
        timeScale = 1;
      }
    }

    const dt = realDt * timeScale;
    this.elapsedSeconds += dt;

    if (this.killFeed.length > 0) {
      let expired = false;
      for (let i = this.killFeed.length - 1; i >= 0; i--) {
        this.killFeed[i].remainingSeconds -= realDt;
        if (this.killFeed[i].remainingSeconds <= 0) {
          this.killFeed.splice(i, 1);
          expired = true;
        }
      }
      if (expired) {
        this.emitHudSnapshot();
      }
    }

    if (this.damageIndicators.length > 0) {
      let dmgChanged = false;
      for (let i = this.damageIndicators.length - 1; i >= 0; i--) {
        this.damageIndicators[i].ttl -= realDt;
        if (this.damageIndicators[i].ttl <= 0) {
          this.damageIndicators.splice(i, 1);
        }
        dmgChanged = true;
      }
      if (dmgChanged) {
        this.emitHudSnapshot();
      }
    }

    if (this.hitmarker) {
      this.hitmarker.ttl -= realDt;
      if (this.hitmarker.ttl <= 0) {
        this.hitmarker = null;
      }
      this.emitHudSnapshot();
    }

    if (this.lowShieldVoiceCooldown > 0) {
      this.lowShieldVoiceCooldown = Math.max(0, this.lowShieldVoiceCooldown - realDt);
    }

    if (this.radioComms) {
      this.radioComms.ttl -= realDt;
      if (this.radioComms.ttl <= 0) {
        this.radioComms = null;
        this.emitHudSnapshot();
      }
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= realDt;
      return;
    }

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Time Attack clock + dynamic wave reinforcements
    if (this.mode === 'time_attack') {
      this.timeAttackRemaining = Math.max(0, this.timeAttackRemaining - dt);
      const wholeSec = Math.ceil(this.timeAttackRemaining);
      if (wholeSec < this.lastCountdownWhole && wholeSec >= 1 && wholeSec <= 10) {
        this.lastCountdownWhole = wholeSec;
        soundEngine.playCountdownTick(wholeSec <= 3);
      }

      const activeEnemies = this.tanks.filter((t) => !t.isPlayer && !t.isWingman && t.alive).length;
      const diff = DIFFICULTY_META[this.difficulty];
      const maxCap = this.difficulty === 'elite' ? 9 : this.difficulty === 'cadet' ? 6 : 7;
      const targetEnemies = Math.min(
        maxCap,
        Math.round((4 + Math.floor(this.totalSessionKills / 6)) * diff.densityMult)
      );
      if (activeEnemies < targetEnemies && this.map.enemySpawns.length > 0 && this.timeAttackRemaining > 0.5) {
        this.timeAttackSpawnTimer -= dt;
        if (this.timeAttackSpawnTimer <= 0) {
          const baseDelay = this.difficulty === 'elite' ? 0.85 : this.difficulty === 'cadet' ? 1.2 : 1.05;
          this.timeAttackSpawnTimer = Math.max(0.38, baseDelay - this.timeAttackWave * 0.08);
          const p1 = this.tanks.find((t) => t.isPlayer && t.alive);
          const farSpawns = p1
            ? this.map.enemySpawns.filter((sp) => Math.hypot(sp.x - p1.x, sp.y - p1.y) >= 185)
            : this.map.enemySpawns;
          const pool = farSpawns.length > 0 ? farSpawns : this.map.enemySpawns;
          const spot = pool[Math.floor(Math.random() * pool.length)];
          if (spot) {
            const tier = pickEnemyTierForRoll(this.difficulty, this.timeAttackWave, Math.random());
            const scaling = getDifficultyEnemyScaling(this.difficulty, this.timeAttackWave);
            this.spawnEnemyTank(
              spot.x,
              spot.y,
              tier,
              scaling,
              Math.random() < 0.5 ? 1 : -1
            );
            this.particles.spawnImpactDebris(spot.x, spot.y, 4, 0, -1, '#F87171', 7);
          }
        }
      }
    }

    // Air strike recharge + ready chime + keyboard (R) / gamepad (LB) trigger
    if (this.airStrikeCooldown > 0) {
      this.airStrikeCooldown = Math.max(0, this.airStrikeCooldown - dt);
    }
    if (this.prevAirStrikeCooldown > 0 && this.airStrikeCooldown === 0 && !this.ended) {
      soundEngine.playReadyChime('airstrike');
      const p1 = this.tanks.find((t) => t.isPlayer && !t.isBot && t.alive && !t.downed);
      if (p1) {
        p1.readyFlashTimer = 0.85;
        this.particles.spawnFloatingText(p1.x, p1.y, p1.z + 24, 'AÉREO LISTO', '#FBBF24', {
          fontSize: 8,
          duration: 1.0,
        });
      }
    }
    this.prevAirStrikeCooldown = this.airStrikeCooldown;
    const airKeyNow = this.keysDown.has('KeyR');
    if (airKeyNow && !this.prevAirStrikeKey) {
      this.triggerAirStrike();
    }
    this.prevAirStrikeKey = airKeyNow;

    // Secondary Weapon (KeyE or Gamepad LT) + tutorial refill
    const secKeyNow = this.keysDown.has('KeyE');
    if (secKeyNow && !this.prevSecondaryKey) {
      this.triggerSecondaryWeapon(0);
    }
    this.prevSecondaryKey = secKeyNow;

    // Dedicated High-Power Shot (KeyQ or Gamepad RT)
    const chargeKeyNow = this.keysDown.has('KeyQ');
    if (chargeKeyNow && !this.prevChargeShotKey) {
      this.triggerChargeShot(0);
    }
    this.prevChargeShotKey = chargeKeyNow;

    if (this.mode === 'tutorial' && this.secondaryAmmo === 0) {
      this.secondaryReloadTimer += dt;
      if (this.secondaryReloadTimer >= 2.2) {
        this.secondaryReloadTimer = 0;
        this.secondaryAmmo = 2;
      }
    }

    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    const lbNow = Array.from(gps).some((g) => Boolean(g?.connected && g.buttons[4]?.pressed));
    if (lbNow && !this.prevGamepadAirStrike) {
      this.triggerAirStrike();
    }
    this.prevGamepadAirStrike = lbNow;

    const ltNow = Array.from(gps).some((g) => {
      const btn = g?.connected ? g.buttons[6] : undefined;
      return Boolean(btn?.pressed && (btn.value ?? 1) > 0.35);
    });
    if (ltNow && !this.prevGamepadSecondary) {
      this.triggerSecondaryWeapon(0);
    }
    this.prevGamepadSecondary = ltNow;

    const rtNow = Array.from(gps).some((g) => {
      const btn = g?.connected ? g.buttons[7] : undefined;
      return Boolean(btn?.pressed && (btn.value ?? 1) > 0.35);
    });
    if (rtNow && !this.prevGamepadChargeShot) {
      this.triggerChargeShot(0);
    }
    this.prevGamepadChargeShot = rtNow;

    this.updateAirStrikes(dt);

    // Moving platforms
    for (const mp of this.map.movingPlatforms) {
      const prevX = mp.x;
      const prevY = mp.y;
      const dist = Math.hypot(mp.endX - mp.startX, mp.endY - mp.startY);
      if (dist > 0) {
        mp.progress += ((mp.speed * dt) / dist) * mp.dir;
        if (mp.progress >= 1) {
          mp.progress = 1;
          mp.dir = -1;
        } else if (mp.progress <= 0) {
          mp.progress = 0;
          mp.dir = 1;
        }
        mp.x = mp.startX + (mp.endX - mp.startX) * mp.progress;
        mp.y = mp.startY + (mp.endY - mp.startY) * mp.progress;
      }
      mp.vx = (mp.x - prevX) / Math.max(0.0001, dt);
      mp.vy = (mp.y - prevY) / Math.max(0.0001, dt);
    }

    // Collapsible bridges
    for (const br of this.map.bridges) {
      if (br.state === 'cracking') {
        br.timer -= dt;
        if (br.timer <= 0) {
          br.state = 'fallen';
          br.timer = 4.5;
          this.particles.spawnImpactDebris(br.x + 16, br.y + 16, 0, 0, -1, '#64748B', 6);
        }
      } else if (br.state === 'fallen') {
        br.timer -= dt;
        if (br.timer <= 0) {
          br.state = 'intact';
        }
      }
    }

    // Proving Grounds auto-respawning targets & crates
    if (this.mode === 'proving_grounds') {
      for (const tg of this.map.targets) {
        if (!tg.alive) {
          tg.respawnTimer -= dt;
          if (tg.respawnTimer <= 0) {
            tg.alive = true;
            tg.hp = tg.maxHp;
            this.particles.spawnImpactDebris(tg.x, tg.y, 4, 0, -1, '#FFFFFF', 6);
          }
        }
      }
      for (const cr of this.map.crates) {
        if (!cr.alive && cr.respawnable) {
          cr.respawnTimer = (cr.respawnTimer ?? 0) - dt;
          if (cr.respawnTimer <= 0) {
            cr.alive = true;
            cr.hp = cr.maxHp;
          }
        }
      }
    }

    // Dynamic Map Power-Up Spawner (Health Packs, Speed Boosts, Armor Upgrades)
    if (this.mode !== 'tutorial') {
      this.powerUpSpawnTimer -= dt;
      if (this.powerUpSpawnTimer <= 0) {
        const isFourPlayer = this.mode === '4p_coop' || this.isVersusMode();
        const maxActivePowerUps = isFourPlayer ? 4 : 3;
        const activePowerUps = this.pickups.filter((pk) => pk.kind !== 'scrap').length;
        if (activePowerUps < maxActivePowerUps) {
          this.spawnDynamicPowerUp(true);
        }
        const basePowerUpInterval =
          this.mode === 'time_attack' ? 5.0 : isFourPlayer ? 5.5 : 7.5;
        const diffIntervalMult =
          this.difficulty === 'cadet' ? 0.85 : this.difficulty === 'elite' ? 1.18 : 1.0;
        this.powerUpSpawnTimer = basePowerUpInterval * diffIntervalMult + Math.random() * 3.5;
      }
    }

    // Update Tanks
    this.autoAimTargets.clear();
    this.activeLaserBeams = [];
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const tank of this.tanks) {
      if (!tank.alive) continue;
      if (tank.flashTimer > 0) tank.flashTimer -= tank.dying ? realDt : dt;
      if (tank.recoil > 0) tank.recoil = Math.max(0, tank.recoil - dt * 24);
      if (tank.turboTimer > 0) tank.turboTimer = Math.max(0, tank.turboTimer - dt);
      if (tank.readyFlashTimer && tank.readyFlashTimer > 0) {
        tank.readyFlashTimer = Math.max(0, tank.readyFlashTimer - dt);
      }
      if (tank.slowTimer && tank.slowTimer > 0) {
        tank.slowTimer = Math.max(0, tank.slowTimer - dt);
      }
      if (tank.cryoTimer && tank.cryoTimer > 0) {
        tank.cryoTimer = Math.max(0, tank.cryoTimer - dt);
      }
      if (tank.bossWeakpointExposedTimer && tank.bossWeakpointExposedTimer > 0) {
        tank.bossWeakpointExposedTimer = Math.max(0, tank.bossWeakpointExposedTimer - dt);
      }
      if (tank.bossWpFlashRear && tank.bossWpFlashRear > 0) {
        tank.bossWpFlashRear = Math.max(0, tank.bossWpFlashRear - dt);
      }
      if (tank.bossWpFlashLeft && tank.bossWpFlashLeft > 0) {
        tank.bossWpFlashLeft = Math.max(0, tank.bossWpFlashLeft - dt);
      }
      if (tank.bossWpFlashRight && tank.bossWpFlashRight > 0) {
        tank.bossWpFlashRight = Math.max(0, tank.bossWpFlashRight - dt);
      }
      const prevAbilCd = tank.abilityCooldown;
      if (tank.abilityCooldown > 0) tank.abilityCooldown = Math.max(0, tank.abilityCooldown - dt);
      if (
        tank.isPlayer &&
        !tank.isBot &&
        tank.alive &&
        !tank.downed &&
        prevAbilCd > 0 &&
        tank.abilityCooldown === 0
      ) {
        tank.readyFlashTimer = 0.78;
        soundEngine.playReadyChime('ability');
        this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 20, '¡HABILIDAD LISTA!', '#34D399', {
          fontSize: 8,
          duration: 0.9,
        });
      }
      if (tank.deflectorTimer > 0) tank.deflectorTimer = Math.max(0, tank.deflectorTimer - dt);
      if (tank.dashTimer > 0) tank.dashTimer = Math.max(0, tank.dashTimer - dt);
      if (tank.fireCooldown > 0) tank.fireCooldown -= dt;
      if ((tank.chargeShotCooldown ?? 0) > 0) {
        const prevCd = tank.chargeShotCooldown ?? 0;
        tank.chargeShotCooldown = Math.max(0, prevCd - dt);
        if (prevCd > 0 && tank.chargeShotCooldown === 0 && tank.isPlayer && !tank.isBot && !this.ended) {
          soundEngine.playChargeShot('ready');
        }
      }

      if (tank.dying) {
        continue;
      }

      if (tank.downed) {
        tank.smokeTimer -= dt;
        if (tank.smokeTimer <= 0) {
          tank.smokeTimer = 0.25;
          this.particles.spawnSmokePuff(tank.x, tank.y, tank.z + 6);
        }
        continue;
      }

      // Shield regen
      if (tank.maxShield > 0 && tank.shield < tank.maxShield) {
        if (tank.shieldDelay > 0) {
          tank.shieldDelay -= dt;
        } else {
          const regenRate = 9 * (tank.isPlayer ? this.doctrineMods.shieldRegenMult : 1);
          tank.shield = Math.min(tank.maxShield, tank.shield + regenRate * dt);
        }
      }

      if (tank.falling) {
        tank.vz -= GRAVITY * dt;
        tank.z += tank.vz * dt;
        if (tank.z < -40) {
          tank.falling = false;
          tank.z = 12;
          tank.vz = 0;
          tank.x = tank.lastSafeX;
          tank.y = tank.lastSafeY;
          if (this.mode === 'tutorial') {
            tank.hp = tank.maxHp;
            this.particles.spawnFloatingText(
              tank.x,
              tank.y,
              tank.z + 16,
              'SEGURO · REPOSICIONADO',
              '#38BDF8',
              { fontSize: 8, duration: 1.1 }
            );
          } else {
            this.applyDamage(tank, Math.round(tank.maxHp * 0.35), null, 0, 1, false, 'abyss');
          }
        }
        continue;
      }

      // Control / AI
      let moveX = 0;
      let moveY = 0;
      let wantsJump = false;
      let wantsShoot = false;
      let wantsAbility = false;
      let aimAngle: number | null = null;

      if (tank.isPlayer && !tank.isBot && tank.config) {
        const inp = this.readPlayerInput(tank, tank.config, gamepads, dt);
        moveX = inp.moveX;
        moveY = inp.moveY;
        wantsJump = inp.jump;
        wantsShoot = inp.shoot;
        wantsAbility = inp.ability;
        aimAngle = inp.aimAngle;
      } else {
        const ai = this.computeTankAI(tank, dt);
        moveX = ai.moveX;
        moveY = ai.moveY;
        wantsJump = ai.jump;
        wantsShoot = ai.shoot;
        aimAngle = ai.aimAngle;
      }

      if (wantsAbility && tank.abilityCooldown <= 0) {
        this.activateTankAbility(tank, moveX, moveY);
      }

      const weatherFx = getWeatherGameplayEffects(this.map.weather);
      const len = Math.hypot(moveX, moveY);
      if (tank.dashTimer > 0) {
        moveX = tank.dashDirX;
        moveY = tank.dashDirY;
        tank.treadFrame += dt * 42;
        if (Math.random() < 0.75) {
          this.particles.spawnImpactDebris(
            tank.x,
            tank.y,
            tank.z + 4,
            -tank.dashDirX,
            -tank.dashDirY,
            '#38BDF8',
            2
          );
        }
      } else if (len > 0.05) {
        moveX /= Math.max(1, len);
        moveY /= Math.max(1, len);
        const targetBodyAngle = Math.atan2(moveY, moveX);
        tank.bodyAngle = lerpAngle(tank.bodyAngle, targetBodyAngle, 10 * weatherFx.turnRateMult * dt);
        const prevStep = Math.floor(tank.treadFrame / 2);
        tank.treadFrame += (len * tank.speed * dt) / 5;
        if (tank.grounded && Math.floor(tank.treadFrame / 2) !== prevStep) {
          this.particles.spawnTreadMark(tank.x, tank.y, tank.bodyAngle);
        }
      }

      if (tank.isPlayer && !tank.isBot && this.autoAimEnabled) {
        const lock = this.findAutoAimTarget(tank);
        if (lock) {
          this.autoAimTargets.set(tank.id, lock);
          tank.turretAngle = lerpAngle(tank.turretAngle, lock.angle, Math.min(1, 20 * dt));
        } else if (aimAngle !== null) {
          tank.turretAngle = aimAngle;
        } else if (len > 0.1) {
          tank.turretAngle = lerpAngle(tank.turretAngle, tank.bodyAngle, 10 * dt);
        }
      } else if (aimAngle !== null) {
        tank.turretAngle = aimAngle;
      } else if (len > 0.1) {
        tank.turretAngle = lerpAngle(tank.turretAngle, tank.bodyAngle, 10 * dt);
      }

      const cryoMult =
        tank.cryoTimer && tank.cryoTimer > 0
          ? 0.45
          : tank.slowTimer && tank.slowTimer > 0
            ? 0.65
            : 1;
      const inCrater = tank.grounded && tank.z <= 2 && this.particles.isPointInCrater(tank.x, tank.y);
      const craterMult = inCrater ? 0.88 : 1;
      const tileCol = Math.floor((tank.x - this.map.offsetX) / TILE_SIZE);
      const tileRow = Math.floor((tank.y - this.map.offsetY) / TILE_SIZE);
      const underTile = this.map.tiles[tileRow]?.[tileCol];
      const roadBoost = tank.grounded && underTile === 'road' ? 1.1 : underTile === 'ice' ? 1.05 : 1;
      const speedMult = (tank.dashTimer > 0 ? 2.85 : tank.turboTimer > 0 ? 1.28 : 1) * cryoMult * craterMult * roadBoost;
      const effectiveTractionWeather: WeatherType =
        underTile === 'ice' && this.map.weather === 'clear' ? 'snow' : this.map.weather;
      const weatherVel = computeWeatherVelocity({
        currentVx: tank.vx,
        currentVy: tank.vy,
        moveX,
        moveY,
        baseSpeed: tank.speed * speedMult,
        grounded: tank.grounded,
        weather: effectiveTractionWeather,
        dt,
      });
      tank.vx = weatherVel.vx;
      tank.vy = weatherVel.vy;

      // Move X & Y with bunker/crate collision
      if (tank.speed > 0 || tank.dashTimer > 0) {
        this.moveTankWithCollisions(tank, dt);
      }

      if (tank.smokeCooldown && tank.smokeCooldown > 0) {
        tank.smokeCooldown = Math.max(0, tank.smokeCooldown - dt);
      }

      // Kamikaze contact self-detonation (also detonates against FOB perimeter core during sieges)
      if (!tank.isPlayer && tank.enemyTier === 'kamikaze') {
        const hitFob =
          this.fobSiege &&
          this.fobSiege.active &&
          !this.sectorObjective.done &&
          Math.hypot(this.fobSiege.x - tank.x, this.fobSiege.y - tank.y) <= 26 + tank.radius;
        const proximityVictim = this.tanks.find(
          (other) =>
            other.isPlayer &&
            other.alive &&
            !other.downed &&
            !other.falling &&
            Math.abs(other.z - tank.z) < 20 &&
            Math.hypot(other.x - tank.x, other.y - tank.y) <= other.radius + tank.radius + 7
        );
        if (proximityVictim || hitFob) {
          tank.alive = false;
          this.sectorKills++;
          this.totalSessionKills++;
          this.detonateExplosion(tank.x, tank.y, 64, tank.damage, tank.id, 'kamikaze', true);
          this.pushKillFeed(tank, tank.id, 'kamikaze', false);
          this.emitHudSnapshot();
          continue;
        }
      }

      // Progressive hull damage smoke & ember sparks + exhaust trails
      const hpRatio = tank.hp / Math.max(1, tank.maxHp);
      tank.smokeTimer -= dt;
      if (tank.smokeTimer <= 0) {
        if (hpRatio <= 0.25) {
          tank.smokeTimer = 0.06;
          this.particles.spawnSmokePuff(
            tank.x + (Math.random() - 0.5) * 10,
            tank.y + (Math.random() - 0.5) * 10,
            tank.z + 8,
            'rgba(15, 23, 42, 0.72)'
          );
          if (Math.random() < 0.55) {
            this.particles.spawnImpactDebris(tank.x, tank.y, tank.z + 8, 0, -1, '#FB923C', 1);
          }
        } else if (hpRatio <= 0.5) {
          tank.smokeTimer = 0.085;
          this.particles.spawnSmokePuff(
            tank.x + (Math.random() - 0.5) * 8,
            tank.y + (Math.random() - 0.5) * 8,
            tank.z + 7,
            'rgba(51, 65, 85, 0.55)'
          );
        } else if (len > 0.08) {
          tank.smokeTimer = tank.turboTimer > 0 ? 0.055 : 0.085;
          this.particles.spawnExhaustTrail(
            tank.x,
            tank.y,
            tank.z,
            tank.bodyAngle,
            tank.radius,
            tank.turboTimer > 0,
            false
          );
          if (tank.grounded) {
            this.particles.spawnBiomeDust(
              tank.x,
              tank.y,
              tank.z,
              tank.bodyAngle,
              tank.radius,
              this.map.biome
            );
          }
        } else {
          tank.smokeTimer = 0.28;
          if (tank.grounded) {
            this.particles.spawnExhaustTrail(
              tank.x,
              tank.y,
              tank.z,
              tank.bodyAngle,
              tank.radius,
              tank.turboTimer > 0,
              true
            );
          }
        }
      }

      // Floor / Platform / Abyss Z physics
      const support = this.getSupportHeight(tank.x, tank.y, tank.z);
      if (wantsJump && tank.grounded) {
        tank.vz = tank.jumpForce;
        tank.grounded = false;
        soundEngine.playJump();
        if (tank.isPlayer && !tank.isBot) {
          hapticsEngine.trigger('jump', this.getGamepadIdx(tank));
          if (this.mode !== 'proving_grounds' && this.mode !== 'tutorial') {
            this.callbacks.onCareerIncrement({ jumpsInCombat: 1 });
            this.callbacks.onContractProgress?.('jumps', 1);
          }
        }
      }

      if (this.mode === 'tutorial' && tank.isPlayer && tank.z > this.tutorialMaxZ) {
        this.tutorialMaxZ = tank.z;
      }

      const effGravity = GRAVITY * this.mutatorMults.gravityMult;
      if (tank.enemyTier === 'repair_drone') {
        tank.z = 18 + Math.sin(this.elapsedSeconds * 4.2 + tank.id) * 3;
        tank.vz = 0;
        tank.grounded = false;
      } else if (!tank.grounded || tank.z > support.floorZ) {
        tank.grounded = false;
        tank.vz -= effGravity * dt;
        tank.z += tank.vz * dt;
        if (support.hasFloor && tank.z <= support.floorZ && tank.vz <= 0) {
          tank.z = support.floorZ;
          tank.vz = 0;
          if (!tank.wasGrounded) {
            soundEngine.playLand();
            this.postProcessor.triggerLanding();
            this.particles.spawnLandingDust(tank.x, tank.y, tank.z, this.map.biome);
            if (tank.isPlayer && !tank.isBot) {
              hapticsEngine.trigger('land', this.getGamepadIdx(tank));
            }
            if (tank.isPlayer && tank.passiveModule === 'shock_boots') {
              this.particles.spawnImpactDebris(tank.x, tank.y, tank.z + 4, 0, -1, '#38BDF8', 12);
              this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 18, 'ONDA Z', '#38BDF8', {
                fontSize: 8,
                duration: 0.65,
              });
              for (const enemy of this.tanks) {
                if (!enemy.alive || enemy.downed || enemy.dying) continue;
                if (!this.isVersusMode() && enemy.isPlayer) continue;
                if (enemy.id === tank.id) continue;
                const d = Math.hypot(enemy.x - tank.x, enemy.y - tank.y);
                if (d <= 68 + enemy.radius) {
                  const nx = (enemy.x - tank.x) / Math.max(1, d);
                  const ny = (enemy.y - tank.y) / Math.max(1, d);
                  enemy.vx += nx * 160;
                  enemy.vy += ny * 160;
                  this.applyDamage(enemy, 26, tank.id, nx, ny, false, 'precision', true);
                }
              }
            }
          }
          tank.grounded = true;
        } else if (!support.hasFloor && tank.z <= 0) {
          tank.falling = true;
          tank.grounded = false;
          tank.vz = -40;
          const col = Math.floor((tank.x - this.map.offsetX) / TILE_SIZE);
          const row = Math.floor((tank.y - this.map.offsetY) / TILE_SIZE);
          if (this.map.tiles[row]?.[col] === 'water') {
            this.particles.spawnWaterRipple(tank.x, tank.y, 0, 12);
          }
          soundEngine.playExplosion(false);
          this.postProcessor.triggerImpact('heavy', 0, 1);
          if (tank.isPlayer && !tank.isBot) {
            hapticsEngine.trigger('heavy_impact', this.getGamepadIdx(tank));
          }
        }
      } else {
        tank.z = support.floorZ;
        tank.grounded = true;
        if (support.platform) {
          const platX = tank.x + support.platform.vx * dt;
          if (!this.collidesStatic(platX, tank.y, tank.radius, tank.z)) {
            tank.x = platX;
          }
          const platY = tank.y + support.platform.vy * dt;
          if (!this.collidesStatic(tank.x, platY, tank.radius, tank.z)) {
            tank.y = platY;
          }
        }
        if (support.bridge && support.bridge.state === 'intact') {
          support.bridge.state = 'cracking';
          support.bridge.timer = 0.85;
        }
        if (support.safe) {
          tank.lastSafeX = tank.x;
          tank.lastSafeY = tank.y;
        }
      }
      tank.wasGrounded = tank.grounded;

      // Jump pads
      if (tank.grounded && tank.z <= 4) {
        for (const jp of this.map.jumpPads) {
          if (Math.hypot(tank.x - jp.x, tank.y - jp.y) < 16) {
            tank.vz = jp.boost;
            tank.grounded = false;
            tank.z = 5;
            soundEngine.playJump();
            if (tank.isPlayer && !tank.isBot) {
              hapticsEngine.trigger('jump', this.getGamepadIdx(tank));
            }
            this.particles.spawnImpactDebris(jp.x, jp.y, 2, 0, -1, '#2DD4BF', 6);
            break;
          }
        }
      }

      // Cyclic Electric Hazard Grids
      if (tank.grounded && tank.z < 8) {
        for (const eg of this.map.electricGrids) {
          const cycle = (this.elapsedSeconds + eg.phaseOffset) % 4.5;
          if (cycle >= 3.0 && Math.hypot(tank.x - eg.x, tank.y - eg.y) < 16) {
            if (tank.flashTimer <= 0) {
              this.applyDamage(tank, 14, null, tank.x - eg.x, tank.y - eg.y, false, 'electric');
              tank.flashTimer = 0.42;
              soundEngine.playZap();
              this.postProcessor.triggerImpact('heavy', tank.x - eg.x, tank.y - eg.y);
              if (tank.isPlayer && !tank.isBot) {
                hapticsEngine.trigger('heavy_impact', this.getGamepadIdx(tank));
              }
              this.particles.spawnRicochet(tank.x, tank.y, tank.z + 6, 0, -1);
              this.enqueue3DEffect({
                kind: 'electric_spark',
                x: tank.x,
                y: tank.y,
                z: tank.z + 8,
                radius: tank.radius,
                color: '#FACC15',
              });
            }
          }
        }
      }

      // Unique Boss Special Attacks (MK-3, MK-6, MK-9, MK-12)
      if (!tank.isPlayer && tank.enemyTier === 'boss' && !tank.dying) {
        this.updateBossSpecialAttack(tank, dt);
      }

      // Shooting (continuous fire while aiming; suppress normal fire during laser/slam telegraphs)
      const isTelegraphBusy = Boolean(
        tank.bossLaserActive && tank.bossLaserActive > 0
      ) || Boolean(
        tank.bossSpecialTelegraph &&
        (tank.bossSpecialTelegraph.kind === 'sweep_laser' || tank.bossSpecialTelegraph.kind === 'shock_slam')
      );
      const isContinuousLaser = tank.turret === 'laser' && tank.enemyTier !== 'boss';
      if (isContinuousLaser) {
        if (wantsShoot && !isTelegraphBusy) {
          this.emitContinuousLaserBeam(tank, dt);
        } else {
          tank.laserHeat = Math.max(0, (tank.laserHeat ?? 0) - dt * 1.45);
          tank.laserTickCooldown = 0;
        }
      } else if (wantsShoot && tank.fireCooldown <= 0 && !isTelegraphBusy) {
        this.fireTankWeapon(tank, false);
      }
      tank.prevWantsShoot = wantsShoot;

      // Optional compact top turret upgrade: automatic targeting & firing against nearest hostile
      if (
        tank.isPlayer &&
        !tank.dying &&
        !tank.downed &&
        tank.alive &&
        tank.config?.topTurret &&
        tank.config.topTurret !== 'none'
      ) {
        this.updateTopTurretCombat(tank, dt);
      }

      // G15 & N54 real enemy missile pod salvos (smoke trails + ground impact warnings!)
      if (
        !tank.isPlayer &&
        !tank.isWingman &&
        tank.alive &&
        !tank.dying &&
        (tank.enemyTier === 'grunt' ||
          tank.enemyTier === 'heavy' ||
          tank.enemyTier === 'gatling' ||
          tank.enemyTier === 'mortar')
      ) {
        this.updateEnemyRocketPods(tank, dt);
      }
    }

    // Decay active enemy rocket pod warning rings
    for (let i = this.enemyRocketWarnings.length - 1; i >= 0; i--) {
      this.enemyRocketWarnings[i].timer -= dt;
      if (this.enemyRocketWarnings[i].timer <= 0) {
        this.enemyRocketWarnings.splice(i, 1);
      }
    }

    // Co-op Rescue / Revive Logic
    if (this.mode === '2p_coop' || this.mode === '4p_coop') {
      const downedPlayers = this.tanks.filter((t) => t.isPlayer && t.downed);
      const activePlayers = this.tanks.filter((t) => t.isPlayer && t.alive && !t.downed);
      for (const dp of downedPlayers) {
        const rescuer = activePlayers.find((ap) => Math.hypot(ap.x - dp.x, ap.y - dp.y) < 42);
        if (rescuer) {
          dp.reviveProgress += dt / 1.8;
          if (dp.reviveProgress >= 1) {
            dp.downed = false;
            dp.reviveProgress = 0;
            dp.hp = Math.round(dp.maxHp * 0.5);
            soundEngine.playRevive();
            hapticsEngine.trigger('revive', this.getGamepadIdx(rescuer));
            this.particles.spawnImpactDebris(dp.x, dp.y, 6, 0, -1, '#10B981', 10);
            if (rescuer.isPlayer) {
              this.getOrCreateMatchStats(rescuer.id).revives++;
            }
            this.callbacks.onCareerIncrement({ revivesPerformed: 1 });
            this.callbacks.onUnlockAchievement('guardian_angel');
          }
        } else {
          dp.reviveProgress = Math.max(0, dp.reviveProgress - dt * 0.4);
        }
      }
    }

    // Pickups + Magnet (supports floor & elevated plateaus)
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      const support = this.getSupportHeight(pk.x, pk.y, pk.z);
      const restZ = support.hasFloor ? support.floorZ : 0;
      if (pk.z > restZ || pk.vz !== 0) {
        pk.vz -= GRAVITY * 0.8 * dt;
        pk.z += pk.vz * dt;
        if (pk.z <= restZ) {
          pk.z = restZ;
          pk.vz = 0;
        }
      }

      let collected = false;
      for (const tank of this.tanks) {
        if (!tank.isPlayer || !tank.alive || tank.downed) continue;
        const d = Math.hypot(tank.x - pk.x, tank.y - pk.y);
        if (d < tank.magnetRadius && Math.abs(tank.z - pk.z) < 24) {
          const pull = 240 * dt;
          const ang = Math.atan2(tank.y - pk.y, tank.x - pk.x);
          pk.x += Math.cos(ang) * pull;
          pk.y += Math.sin(ang) * pull;
        }
        if (d < tank.radius + 12 && Math.abs(tank.z - pk.z) < 24) {
          this.collectPickup(tank, pk);
          collected = true;
          break;
        }
      }
      if (collected || pk.life <= 0) {
        this.pickups.splice(i, 1);
      }
    }

    // Proximity Mines
    this.updateMines(dt);

    // Deployed Allied Auto-Turrets (Engineer ability)
    for (let i = this.alliedTurrets.length - 1; i >= 0; i--) {
      const tr = this.alliedTurrets[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.particles.spawnSmokePuff(tr.x, tr.y, 8);
        this.alliedTurrets.splice(i, 1);
        continue;
      }
      if (tr.fireCooldown > 0) tr.fireCooldown -= dt;
      let target: TankEntity | null = null;
      let bestDist = 290;
      for (const e of this.tanks) {
        if (!e.alive || e.downed || e.dying || e.id === tr.ownerId) continue;
        if (!this.isVersusMode() && this.isAlliedTeam(e)) continue;
        const d = Math.hypot(e.x - tr.x, e.y - tr.y);
        if (d < bestDist) {
          bestDist = d;
          target = e;
        }
      }
      if (target) {
        tr.angle = Math.atan2(target.y - tr.y, target.x - tr.x);
        if (tr.fireCooldown <= 0) {
          tr.fireCooldown = 0.48;
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerId: tr.ownerId,
            fromPlayer: true,
            weapon: 'turret',
            x: tr.x + Math.cos(tr.angle) * 14,
            y: tr.y + Math.sin(tr.angle) * 14,
            z: 8,
            vx: Math.cos(tr.angle) * 410,
            vy: Math.sin(tr.angle) * 410,
            radius: 3.5,
            damage: tr.damage,
            bouncesLeft: 0,
            bouncedOnce: false,
            color: tr.color,
            life: 1.0,
            isHighEnergy: false,
          });
          soundEngine.playShot('rotary');
          this.particles.spawnMuzzleFlash(
            tr.x + Math.cos(tr.angle) * 16,
            tr.y + Math.sin(tr.angle) * 16,
            8,
            tr.angle,
            tr.color,
            'rotary'
          );
        }
      } else {
        tr.angle += dt * 0.9;
      }
    }

    // Escort Drones (passiveModule === 'escort_drone')
    for (const tank of this.tanks) {
      if (!tank.isPlayer || !tank.alive || tank.downed || tank.dying) continue;
      if (tank.passiveModule !== 'escort_drone') continue;
      const cd = Math.max(0, (this.droneFireCooldowns.get(tank.id) ?? 0) - dt);
      this.droneFireCooldowns.set(tank.id, cd);
      if (cd > 0) continue;
      const orbitA = this.elapsedSeconds * 2.2 + tank.id * 1.4;
      const dx = tank.x + Math.cos(orbitA) * 32;
      const dy = tank.y + Math.sin(orbitA) * 26;
      let target: TankEntity | null = null;
      let bestDist = 260;
      for (const e of this.tanks) {
        if (!e.alive || e.downed || e.dying || e.id === tank.id) continue;
        if (!this.isVersusMode() && this.isAlliedTeam(e)) continue;
        const d = Math.hypot(e.x - dx, e.y - dy);
        if (d < bestDist) {
          bestDist = d;
          target = e;
        }
      }
      if (target) {
        this.droneFireCooldowns.set(tank.id, 0.92);
        const ang = Math.atan2(target.y - dy, target.x - dx);
        this.projectiles.push({
          id: this.nextEntityId++,
          ownerId: tank.id,
          fromPlayer: true,
          weapon: 'turret',
          x: dx,
          y: dy,
          z: tank.z + 18,
          vx: Math.cos(ang) * 380,
          vy: Math.sin(ang) * 380,
          radius: 3,
          damage: Math.max(10, Math.round(tank.damage * 0.48 * this.doctrineMods.aiAllyMult)),
          bouncesLeft: 0,
          bouncedOnce: false,
          color: '#38BDF8',
          life: 0.9,
          isHighEnergy: true,
        });
      }
    }

    // Mid-sector Parachute Supply Pods
    if (this.mode !== 'tutorial' && this.mode !== 'proving_grounds') {
      this.supplyPodTimer -= dt;
      if (this.supplyPodTimer <= 0 && this.supplyPods.length < 2) {
        this.supplyPodTimer = 19 + Math.random() * 6;
        const px = 110 + Math.random() * Math.max(100, this.map.width - 220);
        const py = 110 + Math.random() * Math.max(100, this.map.height - 220);
        const kinds: ('scrap' | 'repair' | 'armor' | 'turbo')[] = ['scrap', 'repair', 'armor', 'turbo'];
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        if (!this.collidesStatic(px, py, 16, 0)) {
          this.supplyPods.push({
            id: this.nextEntityId++,
            x: px,
            y: py,
            z: 170,
            vz: -46,
            landed: false,
            life: 24,
            kind,
          });
          soundEngine.playReadyChime('airstrike');
          this.triggerRadioCallout(
            'LOGÍSTICA AÉREA',
            'Cápsula de suministros lanzada en paracaídas.',
            'info',
            'Transporte aéreo sobre la zona, cápsula de suministros en descenso. Cambio.',
            'normal',
            'pilot'
          );
          this.particles.spawnFloatingText(px, py, 12, 'SUMINISTRO EN CAMINO', '#38BDF8', {
            fontSize: 8,
            duration: 1.4,
          });
        }
      }
      for (let i = this.supplyPods.length - 1; i >= 0; i--) {
        const pod = this.supplyPods[i];
        if (!pod.landed) {
          pod.z = Math.max(0, pod.z + pod.vz * dt);
          if (pod.z <= 0) {
            pod.landed = true;
            this.particles.spawnImpactDebris(pod.x, pod.y, 4, 0, -1, '#FACC15', 8);
            soundEngine.playPickup('armor');
          }
        } else {
          pod.life -= dt;
          let claimed = false;
          for (const t of this.tanks) {
            if (!t.isPlayer || !t.alive || t.downed || t.dying) continue;
            if (Math.hypot(t.x - pod.x, t.y - pod.y) <= t.radius + 18) {
              const value = pod.kind === 'scrap' ? 45 : pod.kind === 'repair' ? 65 : 22;
              this.collectPickup(t, {
                id: pod.id,
                kind: pod.kind,
                x: pod.x,
                y: pod.y,
                z: 0,
                value,
                life: 1,
                vz: 0,
              });
              claimed = true;
              break;
            }
          }
          if (claimed || pod.life <= 0) {
            this.supplyPods.splice(i, 1);
          }
        }
      }
    }

    // Biome Hazards & Sector Objective updates
    for (const h of this.biomeHazards) {
      h.phaseTimer = (h.phaseTimer + dt) % h.config.cycleSec;
      if (h.hitCooldown > 0) h.hitCooldown = Math.max(0, h.hitCooldown - dt);
      const telegraphStart = h.config.cycleSec - h.config.telegraphSec - h.config.activeSec;
      const activeStart = h.config.cycleSec - h.config.activeSec;
      const isActive = h.phaseTimer >= activeStart;
      if (isActive) {
        for (const t of this.tanks) {
          if (!t.alive || t.downed || t.dying || t.falling) continue;
          // Z-jumping lifts tanks cleanly above ground hazards!
          if (t.z > 8) continue;
          const dist = Math.hypot(t.x - h.x, t.y - h.y);
          if (dist <= h.config.radius + t.radius * 0.6) {
            if (h.config.windPushX !== 0 || h.config.windPushY !== 0) {
              const nx = t.x + h.config.windPushX * dt;
              const ny = t.y + h.config.windPushY * dt;
              if (!this.collidesStatic(nx, ny, t.radius, t.z)) {
                t.x = nx;
                t.y = ny;
              }
            }
            if (h.config.slowMult < 1) {
              t.slowTimer = Math.max(t.slowTimer ?? 0, 0.35);
            }
            if (h.hitCooldown <= 0 && h.config.damage > 0) {
              const dmg = t.isPlayer ? h.config.damage : Math.round(h.config.damage * 0.5);
              this.applyDamage(t, dmg, null, t.x - h.x, t.y - h.y, false, 'electric');
              h.hitCooldown = 0.85;
            }
          }
        }
      } else if (h.phaseTimer >= telegraphStart && Math.random() < 0.08) {
        this.particles.spawnImpactDebris(h.x, h.y, 2, 0, -1, h.config.glowColor, 1);
      }
    }

    if (this.sectorObjective.kind === 'conquest_bases' && this.conquestBases.length > 0) {
      let stateChanged = false;
      for (const base of this.conquestBases) {
        if (base.healCooldown > 0) base.healCooldown = Math.max(0, base.healCooldown - dt);
        const playersInBase = this.tanks.filter(
          (t) =>
            t.isPlayer &&
            t.alive &&
            !t.downed &&
            Math.hypot(t.x - base.x, t.y - base.y) <= base.radius
        );
        const enemiesInBase = this.tanks.filter(
          (t) =>
            !t.isPlayer &&
            !t.isWingman &&
            t.alive &&
            !t.dying &&
            Math.hypot(t.x - base.x, t.y - base.y) <= base.radius + 18
        );
        if (base.owner !== 'allied' && playersInBase.length > 0 && enemiesInBase.length === 0) {
          const prevProg = base.progress;
          base.progress = Math.min(100, base.progress + (28 + (playersInBase.length - 1) * 12) * dt);
          if (base.owner === 'enemy' && base.progress >= 50) {
            base.owner = 'neutral';
            stateChanged = true;
          }
          if (base.progress >= 100) {
            base.owner = 'allied';
            stateChanged = true;
            this.score += 350;
            this.callbacks.onContractProgress?.('objectives', 1);
            soundEngine.playAchievement();
            this.triggerRadioCallout(
              'OPERACIONES',
              `${base.label} asegurada. Suministro aliado activo.`,
              'success',
              `Copiado, ${base.label} asegurada bajo control aliado. Cambio.`,
              'high',
              'wingman'
            );
            this.particles.spawnFloatingText(
              base.x,
              base.y,
              26,
              `${base.label.toUpperCase()} CAPTURADA +350`,
              '#34D399',
              { fontSize: 10, isCritical: true, duration: 1.6 }
            );
            this.pickups.push({
              id: this.nextEntityId++,
              kind: 'repair',
              x: base.x + 14,
              y: base.y,
              z: 10,
              vz: 140,
              value: 38,
              life: 24,
              isPowerUp: true,
            });
          } else if (Math.floor(prevProg / 15) !== Math.floor(base.progress / 15)) {
            stateChanged = true;
          }
        } else if (base.owner === 'allied' && playersInBase.length > 0) {
          for (const pl of playersInBase) {
            pl.hp = Math.min(pl.maxHp, pl.hp + 10 * dt);
            if (pl.maxShield > 0) {
              pl.shield = Math.min(pl.maxShield, pl.shield + 6 * dt);
            }
          }
        }
      }
      const allCaptured = this.conquestBases.every((b) => b.owner === 'allied');
      if (allCaptured && !this.sectorObjective.done) {
        this.sectorObjective.done = true;
        this.objectivesDone++;
        stateChanged = true;
      }
      if (stateChanged) {
        this.emitHudSnapshot();
      }
    }

    if (!this.sectorObjective.done && this.sectorObjective.kind === 'capture_zone') {
      const playersInZone = this.tanks.filter(
        (t) =>
          t.isPlayer &&
          t.alive &&
          !t.downed &&
          Math.hypot(t.x - this.sectorObjective.zoneX, t.y - this.sectorObjective.zoneY) <=
            this.sectorObjective.zoneRadius
      ).length;
      if (playersInZone > 0) {
        this.sectorObjective.captureProgress = Math.min(
          100,
          this.sectorObjective.captureProgress + (12 + (playersInZone - 1) * 7) * dt
        );
        if (this.sectorObjective.captureProgress >= 100) {
          this.sectorObjective.done = true;
          this.objectivesDone++;
          this.score += 350;
          soundEngine.playAchievement();
          this.callbacks.onContractProgress?.('objectives', 1);
          this.particles.spawnFloatingText(
            this.sectorObjective.zoneX,
            this.sectorObjective.zoneY,
            24,
            'BALIZA CAPTURADA +350',
            '#34D399',
            { fontSize: 10, isCritical: true, duration: 1.5 }
          );
          this.emitHudSnapshot();
        }
      }
    }
    for (const c of this.sectorObjective.cores) {
      if (c.flash > 0) c.flash = Math.max(0, c.flash - dt);
    }

    // Escort Convoy update
    if (this.convoy && this.convoy.alive && !this.convoy.extracted) {
      const cv = this.convoy;
      if (cv.flash > 0) cv.flash = Math.max(0, cv.flash - dt);
      const escortingPlayers = this.tanks.filter(
        (t) => t.isPlayer && t.alive && !t.downed && Math.hypot(t.x - cv.x, t.y - cv.y) <= 145
      );
      cv.escorted = escortingPlayers.length > 0;
      if (cv.escorted && cv.hp < cv.maxHp) {
        cv.hp = Math.min(cv.maxHp, cv.hp + 4.5 * dt);
      }

      const wp = cv.waypoints[cv.waypointIdx] ?? { x: cv.extractX, y: cv.extractY };
      const dx = wp.x - cv.x;
      const dy = wp.y - cv.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 18) {
        if (cv.waypointIdx + 1 < cv.waypoints.length) {
          cv.waypointIdx++;
        } else {
          cv.extracted = true;
          cv.active = false;
          this.sectorObjective.done = true;
          this.objectivesDone++;
          this.score += 500;
          const scrapBonus = Math.round(30 * this.doctrineMods.scrapMult);
          this.sessionScrapEarned += scrapBonus;
          this.callbacks.onScrapCollected(scrapBonus);
          this.callbacks.onContractProgress?.('objectives', 1);
          soundEngine.playAchievement();
          this.particles.spawnFloatingText(
            cv.x,
            cv.y,
            26,
            `¡CONVOY A SALVO! +500 / +${scrapBonus} CH.`,
            '#34D399',
            { fontSize: 10, isCritical: true, duration: 1.8 }
          );
          this.emitHudSnapshot();
        }
      } else {
        const moveSpd = cv.escorted ? 50 : 22;
        const targetAng = Math.atan2(dy, dx);
        cv.angle = lerpAngle(cv.angle, targetAng, 4.5 * dt);
        const stepX = (dx / dist) * moveSpd * dt;
        const stepY = (dy / dist) * moveSpd * dt;
        const nx = cv.x + stepX;
        const ny = cv.y + stepY;
        if (!this.collidesStatic(nx, cv.y, 15, 0)) {
          cv.x = nx;
        } else {
          // Gently breach interior bunkers blocking convoy path or slide around
          const col = Math.floor((nx - this.map.offsetX) / TILE_SIZE);
          const row = Math.floor((cv.y - this.map.offsetY) / TILE_SIZE);
          if (this.map.tiles[row]?.[col] === 'bunker') {
            this.damageBunkerAtCell(col, row, 180 * dt, true);
          }
        }
        if (!this.collidesStatic(cv.x, ny, 15, 0)) {
          cv.y = ny;
        } else {
          const col = Math.floor((cv.x - this.map.offsetX) / TILE_SIZE);
          const row = Math.floor((ny - this.map.offsetY) / TILE_SIZE);
          if (this.map.tiles[row]?.[col] === 'bunker') {
            this.damageBunkerAtCell(col, row, 180 * dt, true);
          }
        }
        if (Math.random() < 0.28) {
          this.particles.spawnTreadMark(cv.x, cv.y, cv.angle);
        }
      }
    }

    // FOB Siege Defense update
    if (this.fobSiege && this.fobSiege.active) {
      const fob = this.fobSiege;
      if (fob.flash > 0) fob.flash = Math.max(0, fob.flash - dt);
      if (fob.underAttackTimer > 0) fob.underAttackTimer = Math.max(0, fob.underAttackTimer - dt);

      const defendersInZone = this.tanks.filter(
        (t) => t.isPlayer && t.alive && !t.downed && Math.hypot(t.x - fob.x, t.y - fob.y) <= fob.radius
      );
      if (defendersInZone.length > 0 && fob.hp < fob.maxHp) {
        fob.hp = Math.min(fob.maxHp, fob.hp + (4.5 + (defendersInZone.length - 1) * 2) * dt);
      }

      if (!this.sectorObjective.done) {
        fob.remainingSec = Math.max(0, fob.remainingSec - dt);
        fob.spawnTimer -= dt;
        if (fob.spawnTimer <= 0 && fob.remainingSec > 3.5) {
          fob.spawnTimer = 9.8;
          fob.wavesSpawned++;
          const scaling = getDifficultyEnemyScaling(this.difficulty, this.sector);
          const farSpawns = [...this.map.enemySpawns]
            .sort((a, b) => Math.hypot(b.x - fob.x, b.y - fob.y) - Math.hypot(a.x - fob.x, a.y - fob.y))
            .slice(0, 4);
          const waveSize = Math.min(3, 2 + (this.sector >= 8 ? 1 : 0));
          for (let w = 0; w < waveSize; w++) {
            const sp = farSpawns[w % Math.max(1, farSpawns.length)];
            if (!sp) continue;
            const tier = w === 0 && fob.wavesSpawned % 2 === 0
              ? 'medic'
              : pickEnemyTierForRoll(this.difficulty, this.sector, Math.random());
            this.spawnEnemyTank(sp.x, sp.y, tier, scaling, w % 2 === 0 ? 1 : -1);
            this.particles.spawnImpactDebris(sp.x, sp.y, 10, 0, -1, '#FB7185', 6);
          }
          this.triggerRadioCallout(
            'RADAR · ASEDIO',
            `Oleada de asalto #${fob.wavesSpawned} aproximándose a la base aliada.`,
            'warn',
            `Radar alerta, nueva columna hostil aproximándose a la base, cambio.`,
            'normal',
            'alert'
          );
          this.emitHudSnapshot();
        }
        if (fob.remainingSec <= 0) {
          this.sectorObjective.done = true;
          this.objectivesDone++;
          this.score += 450;
          const scrapBonus = Math.round(35 * this.doctrineMods.scrapMult);
          this.sessionScrapEarned += scrapBonus;
          this.callbacks.onScrapCollected(scrapBonus);
          this.callbacks.onContractProgress?.('objectives', 1);
          soundEngine.playAchievement();
          this.triggerRadioCallout(
            'MANDO · FOB',
            `Asedio contenido. Elimina a los rezagados para abrir extracción.`,
            'success',
            `Aquí Mando, asedio repelido. Base aliada asegurada, eliminen rezagados. Cambio.`,
            'high',
            'command'
          );
          this.particles.spawnFloatingText(
            fob.x,
            fob.y,
            28,
            `¡BASE ASEGURADA! +450 / +${scrapBonus} CH.`,
            '#34D399',
            { fontSize: 10, isCritical: true, duration: 1.8 }
          );
          this.emitHudSnapshot();
        }
      }
    }

    // Tactical enemy smoke screens decay & subtle particle wisps
    for (let i = this.smokeScreens.length - 1; i >= 0; i--) {
      const sm = this.smokeScreens[i];
      sm.ttl -= dt;
      if (sm.ttl <= 0) {
        this.smokeScreens.splice(i, 1);
      } else if (Math.random() < 0.35) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.random() * sm.r * 0.55;
        this.particles.spawnSmokePuff(
          sm.x + Math.cos(ang) * dist,
          sm.y + Math.sin(ang) * dist,
          8 + Math.random() * 10,
          'rgba(148, 163, 184, 0.42)'
        );
      }
    }

    // Projectiles & Interactive Environment
    this.updateArenaLiveSystems(dt);
    this.updateProjectiles(dt);
    this.updateVegetation(dt);

    this.heatmapTimer += dt;
    if (this.heatmapTimer >= 0.75) {
      this.heatmapTimer = 0;
      const p1 = this.tanks.find((t) => t.isPlayer && t.alive);
      if (p1) {
        this.heatmapSamples.push({ x: p1.x, y: p1.y, kind: 'move' });
        if (this.heatmapSamples.length > 250) this.heatmapSamples.shift();
      }
    }

    // Particles & Weather
    this.particles.update(dt, (wx, wy) => this.isSolidTileAt(wx, wy));

    // Biome Ambient Audio & Dynamic Tank Tread Rumble
    const p1Audio =
      this.tanks.find((t) => t.isPlayer && !t.isBot && t.alive && !t.downed) ??
      this.tanks.find((t) => t.isPlayer && t.alive);
    const speedRatio =
      p1Audio && p1Audio.grounded
        ? Math.min(1, Math.hypot(p1Audio.vx, p1Audio.vy) / Math.max(1, p1Audio.speed))
        : 0;
    soundEngine.updateAmbientAndMovementAudio(
      this.map.biome,
      speedRatio,
      !this.paused && !this.ended,
      this.map.weather
    );
    if (!this.paused && !this.ended) {
      this.ambientAccentTimer -= dt;
      if (this.ambientAccentTimer <= 0) {
        soundEngine.playBiomeWeatherAccent(this.map.biome, this.map.weather);
        const stormy =
          this.map.weather === 'rain' ||
          this.map.weather === 'acid_rain' ||
          this.map.weather === 'sandstorm' ||
          this.map.weather === 'heavy_fog';
        this.ambientAccentTimer = (stormy ? 4.5 : 8.5) + Math.random() * (stormy ? 4.5 : 6.5);
      }
      if (
        this.map.weather === 'rain' ||
        this.map.weather === 'acid_rain' ||
        this.map.weather === 'sandstorm' ||
        this.map.weather === 'heavy_fog'
      ) {
        this.distantThunderTimer -= dt;
        if (this.distantThunderTimer <= 0) {
          soundEngine.playDistantThunder();
          this.distantThunderTimer = (this.mutatorMults.dynamicStorms ? 6.5 : 11.5) + Math.random() * 8.0;
        }
      }
      if (this.mutatorMults.dynamicStorms && this.mode !== 'proving_grounds' && this.mode !== 'tutorial') {
        this.dynamicWeatherTimer -= dt;
        if (this.dynamicWeatherTimer <= 0) {
          const pool: WeatherType[] =
            this.map.biome === 'volcano' || this.map.biome === 'foundry'
              ? ['ash', 'heavy_fog', 'clear', 'rain']
              : this.map.biome === 'glacier'
                ? ['snow', 'heavy_fog', 'clear']
                : this.map.biome === 'desert' || this.map.biome === 'highway'
                  ? ['sandstorm', 'clear', 'heavy_fog']
                  : ['rain', 'acid_rain', 'heavy_fog', 'clear', 'fog'];
          const choices = pool.filter((w) => w !== this.map.weather);
          const next = choices[Math.floor(Math.random() * choices.length)] ?? 'rain';
          this.map.weather = next;
          this.particles.setWeather(next);
          const labelMap: Record<WeatherType, string> = {
            clear: 'CIELO DESPEJADO',
            rain: 'TORMENTA EN CURSO',
            acid_rain: 'LLUVIA ÁCIDA',
            snow: 'VENTISCA ÁRTICA',
            fog: 'NIEBLA DENSA',
            heavy_fog: 'NIEBLA CERRADA',
            sandstorm: 'TORMENTA DE ARENA',
            ash: 'LLUVIA DE CENIZA',
          };
          this.triggerRadioCallout(
            'METEO · TÁCTICO',
            `Cambio climático: ${labelMap[next]}.`,
            next === 'clear' ? 'info' : 'warn',
            `Informe meteorológico: ${labelMap[next]} sobre el sector. Cambio.`,
            'normal',
            'command'
          );
          if (next === 'rain' || next === 'acid_rain' || next === 'sandstorm') {
            soundEngine.playDistantThunder();
          }
          this.dynamicWeatherTimer = 18 + Math.random() * 11;
        }
      }
    }

    // Check Portal / Sector Clear / Game Over
    this.evaluateSectorFlow(dt);

    this.hudTimer += realDt;
    const hudInterval =
      this.mode === 'time_attack' || this.mode === 'tutorial' ? 0.05 : 0.08;
    if (this.hudTimer >= hudInterval) {
      this.hudTimer = 0;
      this.emitHudSnapshot();
    }
  }

  private readPlayerInput(
    tank: TankEntity,
    cfg: PlayerConfig,
    gamepads: (Gamepad | null)[],
    dt: number
  ): {
    moveX: number;
    moveY: number;
    jump: boolean;
    shoot: boolean;
    ability: boolean;
    aimAngle: number | null;
  } {
    const useTouch = tank.id === 0;
    const tJump = useTouch && this.touchJumpQueued;
    const tAbility = useTouch && this.touchAbilityQueued;
    if (useTouch) {
      this.touchJumpQueued = false;
      this.touchAbilityQueued = false;
    }

    const kbAbilityNow =
      tank.id === 0 && (this.keysDown.has('ShiftLeft') || this.keysDown.has('KeyC'));
    const kbAbilityEdge = tank.id === 0 && kbAbilityNow && !this.prevAbilityKey;
    if (tank.id === 0) {
      this.prevAbilityKey = kbAbilityNow;
    }

    const tActive =
      useTouch &&
      (Math.abs(this.touchInput.moveX) > 0.05 ||
        Math.abs(this.touchInput.moveY) > 0.05 ||
        this.touchInput.aimAngle !== null ||
        this.touchInput.shoot);

    if (cfg.controlScheme === 'gamepad') {
      const gp = gamepads[cfg.gamepadIndex];
      if (!gp) {
        if (tActive || tJump || tAbility || kbAbilityEdge) {
          return {
            moveX: this.touchInput.moveX,
            moveY: this.touchInput.moveY,
            jump: tJump,
            shoot: this.touchInput.shoot,
            ability: tAbility || kbAbilityEdge,
            aimAngle: this.touchInput.aimAngle,
          };
        }
        return { moveX: 0, moveY: 0, jump: false, shoot: false, ability: false, aimAngle: null };
      }
      const dz = 0.16;
      const rawLx = gp.axes[0] ?? 0;
      const rawLy = gp.axes[1] ?? 0;
      const leftMag = Math.hypot(rawLx, rawLy);
      let mx = 0;
      let my = 0;
      if (leftMag > dz) {
        const scaled = Math.min(1, (leftMag - dz) / (1 - dz));
        const curve = scaled * (0.45 + 0.55 * scaled);
        mx = (rawLx / leftMag) * curve;
        my = (rawLy / leftMag) * curve;
      }
      if (gp.buttons[12]?.pressed) my = -1;
      if (gp.buttons[13]?.pressed) my = 1;
      if (gp.buttons[14]?.pressed) mx = -1;
      if (gp.buttons[15]?.pressed) mx = 1;

      const rx = gp.axes[2] ?? 0;
      const ry = gp.axes[3] ?? 0;
      const rightMag = Math.hypot(rx, ry);
      const aimAngle = rightMag > 0.2 ? lerpAngle(tank.turretAngle, Math.atan2(ry, rx), Math.min(1, 22 * dt)) : null;
      const rtBtn = gp.buttons[7];
      const shoot = Boolean(
        (rtBtn?.pressed && (rtBtn.value ?? 1) > 0.35) || gp.buttons[0]?.pressed
      );
      const jumpNow = Boolean(gp.buttons[1]?.pressed || gp.buttons[5]?.pressed || gp.buttons[3]?.pressed);
      const jump = (jumpNow && !this.prevGamepadJump[cfg.id]) || tJump;
      this.prevGamepadJump[cfg.id] = jumpNow;

      const abilityNow = Boolean(gp.buttons[2]?.pressed);
      const gpAbilityEdge = abilityNow && !this.prevGamepadAbility[cfg.id];
      this.prevGamepadAbility[cfg.id] = abilityNow;

      return {
        moveX: Math.hypot(mx, my) > 0.04 ? mx : useTouch ? this.touchInput.moveX : 0,
        moveY: Math.hypot(mx, my) > 0.04 ? my : useTouch ? this.touchInput.moveY : 0,
        jump,
        shoot: shoot || (useTouch && this.touchInput.shoot),
        ability: gpAbilityEdge || tAbility || kbAbilityEdge,
        aimAngle: aimAngle ?? (useTouch ? this.touchInput.aimAngle : null),
      };
    }

    const b = cfg.bindings;
    const kbMx = (this.keysDown.has(b.right) ? 1 : 0) - (this.keysDown.has(b.left) ? 1 : 0);
    const kbMy = (this.keysDown.has(b.down) ? 1 : 0) - (this.keysDown.has(b.up) ? 1 : 0);
    const mx = kbMx !== 0 ? kbMx : useTouch ? this.touchInput.moveX : 0;
    const my = kbMy !== 0 ? kbMy : useTouch ? this.touchInput.moveY : 0;
    const jump = this.keysDown.has(b.jump) || tJump;

    if (useTouch && (this.touchInput.aimAngle !== null || this.touchInput.shoot)) {
      return {
        moveX: mx,
        moveY: my,
        jump,
        shoot: this.touchInput.shoot || this.mouseDown || this.keysDown.has(b.shoot),
        ability: tAbility || kbAbilityEdge,
        aimAngle: this.touchInput.aimAngle,
      };
    }

    if (cfg.controlScheme === 'keyboard_mouse') {
      const aimAngle = Math.atan2(this.mousePos.y - tank.y, this.mousePos.x - tank.x);
      const shoot = this.mouseDown || this.keysDown.has(b.shoot);
      return { moveX: mx, moveY: my, jump, shoot, ability: kbAbilityEdge, aimAngle };
    }

    // Keyboard only
    const aimAngle = computeKeyboardTurretAngle(
      tank.turretAngle,
      this.keysDown.has(b.aimLeft),
      this.keysDown.has(b.aimRight),
      dt
    );
    const shoot = this.keysDown.has(b.shoot);
    return { moveX: mx, moveY: my, jump, shoot, ability: kbAbilityEdge, aimAngle };
  }

  private activateTankAbility(tank: TankEntity, moveX: number, moveY: number): void {
    tank.abilityCooldown = tank.abilityMaxCooldown > 0 ? tank.abilityMaxCooldown : 5;
    if (tank.chassis === 'scout') {
      const mag = Math.hypot(moveX, moveY);
      const dirX = mag > 0.1 ? moveX / mag : Math.cos(tank.bodyAngle);
      const dirY = mag > 0.1 ? moveY / mag : Math.sin(tank.bodyAngle);
      tank.dashDirX = dirX;
      tank.dashDirY = dirY;
      tank.dashTimer = 0.22;
      soundEngine.playJump();
      hapticsEngine.trigger('jump', this.getGamepadIdx(tank));
      this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 16, 'DASH', '#38BDF8', {
        fontSize: 8,
        duration: 0.7,
      });
    } else if (tank.chassis === 'assault') {
      const ownedMines = this.mines.filter((m) => m.ownerId === tank.id);
      if (ownedMines.length >= 3) {
        const idx = this.mines.findIndex((m) => m.ownerId === tank.id);
        if (idx !== -1) this.mines.splice(idx, 1);
      }
      this.mines.push({
        id: this.nextEntityId++,
        ownerId: tank.id,
        fromPlayer: tank.isPlayer,
        x: tank.x,
        y: tank.y,
        armTimer: 0.45,
        life: 24,
        radius: 68,
        damage: Math.round(tank.damage * 1.45 + 26),
      });
      soundEngine.playPickup('armor');
      hapticsEngine.trigger('light_hit', this.getGamepadIdx(tank));
      this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 16, 'MINA ACTIVA', '#FACC15', {
        fontSize: 8,
        duration: 0.85,
      });
    } else if (tank.chassis === 'engineer') {
      const owned = this.alliedTurrets.filter((tr) => tr.ownerId === tank.id);
      if (owned.length >= 2) {
        const idx = this.alliedTurrets.findIndex((tr) => tr.ownerId === tank.id);
        if (idx !== -1) this.alliedTurrets.splice(idx, 1);
      }
      const deployX = tank.x + Math.cos(tank.turretAngle) * 26;
      const deployY = tank.y + Math.sin(tank.turretAngle) * 26;
      const tx = this.collidesStatic(deployX, deployY, 10, 0) ? tank.x : deployX;
      const ty = this.collidesStatic(deployX, deployY, 10, 0) ? tank.y : deployY;
      const allyMult = this.doctrineMods.aiAllyMult;
      const turretLife = Number((12 * allyMult).toFixed(1));
      this.alliedTurrets.push({
        id: this.nextEntityId++,
        ownerId: tank.id,
        x: tx,
        y: ty,
        angle: tank.turretAngle,
        life: turretLife,
        maxLife: turretLife,
        fireCooldown: 0.25,
        damage: Math.max(12, Math.round(tank.damage * 0.6 * allyMult)),
        color: PLAYER_COLORS[tank.id % PLAYER_COLORS.length],
      });
      soundEngine.playPickup('armor');
      hapticsEngine.trigger('light_hit', this.getGamepadIdx(tank));
      this.particles.spawnFloatingText(tx, ty, 18, 'TORRETA ACTIVA', '#38BDF8', {
        fontSize: 8,
        duration: 0.9,
      });
    } else {
      tank.deflectorTimer = 3.5;
      soundEngine.playZap();
      hapticsEngine.trigger('revive', this.getGamepadIdx(tank));
      this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 18, 'DEFLECTOR', '#E879F9', {
        fontSize: 8,
        isCritical: true,
        duration: 1.0,
      });
    }
    this.emitHudSnapshot();
  }

  private resolveBossWeakpointHit(
    boss: TankEntity,
    hitVx: number,
    hitVy: number,
    impactX?: number,
    impactY?: number
  ): { zone: BossWeakpointZone; isExposedHit: boolean; multiplier: number } | null {
    if (boss.enemyTier !== 'boss') return null;
    const phase = boss.bossPhase ?? (boss.bossPhase3 ? 3 : boss.bossEnraged ? 2 : 1);
    const exposedWindow = (boss.bossWeakpointExposedTimer ?? 0) > 0;
    const fwdX = Math.cos(boss.bodyAngle);
    const fwdY = Math.sin(boss.bodyAngle);
    const rightX = -fwdY;
    const rightY = fwdX;

    let zone: BossWeakpointZone = 'rear';
    let isRearArc = false;
    const speed = Math.hypot(hitVx, hitVy);
    const nvx = speed > 0.001 ? hitVx / speed : fwdX;
    const nvy = speed > 0.001 ? hitVy / speed : fwdY;
    const fwdDot = nvx * fwdX + nvy * fwdY;

    if (fwdDot > 0.36) {
      zone = 'rear';
      isRearArc = true;
    } else if (impactX !== undefined && impactY !== undefined) {
      const ox = impactX - boss.x;
      const oy = impactY - boss.y;
      const sideCoord = ox * rightX + oy * rightY;
      const backCoord = ox * fwdX + oy * fwdY;
      if (backCoord < -boss.radius * 0.35) {
        zone = 'rear';
        isRearArc = true;
      } else {
        zone = sideCoord < 0 ? 'left' : 'right';
      }
    } else {
      const sideDot = -nvx * rightX + -nvy * rightY;
      zone = sideDot < 0 ? 'left' : 'right';
    }

    const nodeExposed =
      zone === 'rear'
        ? exposedWindow || phase >= 3 || isRearArc
        : exposedWindow || phase >= 2;

    if (zone === 'rear') {
      boss.bossWpFlashRear = Math.max(boss.bossWpFlashRear ?? 0, nodeExposed ? 0.68 : 0.28);
    } else if (zone === 'left') {
      boss.bossWpFlashLeft = Math.max(boss.bossWpFlashLeft ?? 0, nodeExposed ? 0.68 : 0.24);
    } else {
      boss.bossWpFlashRight = Math.max(boss.bossWpFlashRight ?? 0, nodeExposed ? 0.68 : 0.24);
    }

    const multiplier =
      zone === 'rear'
        ? exposedWindow || phase >= 3
          ? 1.65
          : 1.32
        : nodeExposed
          ? 1.48
          : 1.0;

    return {
      zone,
      isExposedHit: nodeExposed && multiplier > 1.05,
      multiplier,
    };
  }

  private getBossTelegraphLabel(kind: BossSpecialKind): string {
    switch (kind) {
      case 'mine_barrage':
        return '⚠ CAMPO DE MINAS';
      case 'mortar_rain':
        return '⚠ LLUVIA DE MORTEROS';
      case 'spiral_ring':
        return '⚠ ESPIRAL DE ASEDIO';
      case 'shock_slam':
        return '⚠ ONDA SÍSMICA';
      case 'sweep_laser':
        return '⚠ LÁSER DE BARRIDO';
      case 'rocket_barrage':
        return '⚠ SALVA DE COHETES';
    }
  }

  private pickBossSpecialKind(boss: TankEntity, signature: BossSpecialKind): BossSpecialKind {
    const phase = boss.bossPhase ?? (boss.bossPhase3 ? 3 : boss.bossEnraged ? 2 : 1);
    const step = boss.bossSpecialStep ?? 0;
    boss.bossSpecialStep = step + 1;
    if (phase === 1) return step % 2 === 1 ? 'rocket_barrage' : signature;
    if (phase === 2) {
      return step % 3 === 0 ? signature : step % 3 === 1 ? 'rocket_barrage' : 'shock_slam';
    }
    // Phase 3 rotates dynamically across signature + sweeping rocket barrage + seismic slam + heavy barrage/laser
    const cycle: BossSpecialKind[] = [
      signature,
      'rocket_barrage',
      'shock_slam',
      signature === 'sweep_laser' ? 'spiral_ring' : 'sweep_laser',
      'mortar_rain',
    ];
    return cycle[step % cycle.length];
  }

  private updateBossSpecialAttack(boss: TankEntity, dt: number): void {
    const variant = boss.bossVariant ?? resolveBossTrophyId(this.sector);
    const profile = BOSS_ATTACK_PROFILES[variant];
    const phase = boss.bossPhase ?? (boss.bossPhase3 ? 3 : boss.bossEnraged ? 2 : 1);

    // 1. Active Sweeping Laser Beam
    if (boss.bossLaserActive && boss.bossLaserActive > 0) {
      boss.bossLaserActive = Math.max(0, boss.bossLaserActive - dt);
      const sweepDir = boss.bossLaserSweepDir ?? 1;
      const sweepSpeed = phase === 3 ? 1.24 : phase === 2 ? 1.06 : 0.85;
      boss.turretAngle = normalizeAngle(boss.turretAngle + sweepDir * sweepSpeed * dt);
      if (boss.bossLaserHitCooldown && boss.bossLaserHitCooldown > 0) {
        boss.bossLaserHitCooldown -= dt;
      }
      if ((boss.bossLaserHitCooldown ?? 0) <= 0) {
        const bx = boss.x;
        const by = boss.y;
        const lx = Math.cos(boss.turretAngle);
        const ly = Math.sin(boss.turretAngle);
        for (const t of this.tanks) {
          if (!t.isPlayer || !t.alive || t.downed || t.falling) continue;
          if (t.dashTimer > 0 || t.z >= 22) continue;
          const vx = t.x - bx;
          const vy = t.y - by;
          const proj = vx * lx + vy * ly;
          if (proj < 20 || proj > 440) continue;
          const perp = Math.abs(vx * -ly + vy * lx);
          if (perp <= t.radius + 10) {
            boss.bossLaserHitCooldown = 0.25;
            this.applyDamage(
              t,
              Math.round(boss.damage * (phase === 3 ? 0.82 : 0.72)),
              boss.id,
              lx,
              ly,
              true,
              'railgun',
              true
            );
            this.particles.spawnImpactDebris(t.x, t.y, t.z + 8, lx, ly, '#38BDF8', 7);
          }
        }
      }
      if (boss.bossLaserActive === 0) {
        boss.bossWeakpointExposedTimer = 4.5;
        this.particles.spawnFloatingText(boss.x, boss.y, boss.z + 34, '¡NÚCLEOS EXPUESTOS!', '#FACC15', {
          fontSize: 9,
          isCritical: true,
          duration: 1.25,
        });
      }
      return;
    }

    // 2. Active Unified 3D Special Attack Telegraph Window
    if (boss.bossSpecialTelegraph) {
      const tg = boss.bossSpecialTelegraph;
      tg.timer = Math.max(0, tg.timer - dt);
      if (tg.kind === 'shock_slam' || tg.kind === 'sweep_laser') {
        boss.vx *= 0.72;
        boss.vy *= 0.72;
      }
      if (tg.kind === 'spiral_ring') {
        tg.angle = normalizeAngle(tg.angle + dt * (phase === 3 ? 0.9 : 0.5));
      }
      if (tg.timer > 0) return;

      // Telegraph complete -> unleash telegraphed attack!
      boss.bossSpecialTelegraph = null;
      boss.bossLaserTelegraph = 0;

      if (tg.kind === 'mine_barrage' && tg.targets) {
        for (const mPos of tg.targets) {
          this.mines.push({
            id: this.nextEntityId++,
            ownerId: boss.id,
            fromPlayer: false,
            x: mPos.x,
            y: mPos.y,
            armTimer: 0.55,
            life: 16,
            radius: 58,
            damage: Math.round(boss.damage * 1.12),
          });
          this.particles.spawnImpactDebris(mPos.x, mPos.y, 4, 0, -1, '#F59E0B', 5);
        }
        soundEngine.playPickup('armor');
        boss.bossWeakpointExposedTimer = 3.8;
      } else if (tg.kind === 'mortar_rain' && tg.targets) {
        const mortarG = GRAVITY * 0.72 * this.mutatorMults.gravityMult;
        const startZ = boss.z + 20;
        for (let i = 0; i < tg.targets.length; i++) {
          const pos = tg.targets[i];
          const flightT = 0.85 + i * 0.11;
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerId: boss.id,
            fromPlayer: false,
            weapon: 'mortar',
            x: boss.x,
            y: boss.y,
            z: startZ,
            vx: (pos.x - boss.x) / flightT,
            vy: (pos.y - boss.y) / flightT,
            vz: (0.5 * mortarG * flightT * flightT - startZ) / flightT,
            targetX: pos.x,
            targetY: pos.y,
            blastRadius: pos.r,
            radius: 6.5,
            damage: Math.round(boss.damage * 1.18),
            bouncesLeft: 0,
            bouncedOnce: false,
            color: '#FDE047',
            life: flightT + 0.45,
            isMortar: true,
            isHighEnergy: true,
          });
        }
        boss.recoil = Math.max(boss.recoil, 4.2);
        soundEngine.playShot('boss');
        boss.bossWeakpointExposedTimer = 3.9;
      } else if (tg.kind === 'rocket_barrage' && tg.targets) {
        const rocketG = GRAVITY * 0.62 * this.mutatorMults.gravityMult;
        const startZ = boss.z + 24;
        for (let i = 0; i < tg.targets.length; i++) {
          const pos = tg.targets[i];
          const sideSign = i % 2 === 0 ? -1 : 1;
          const ox = Math.cos(boss.turretAngle + (Math.PI / 2) * sideSign) * 18;
          const oy = Math.sin(boss.turretAngle + (Math.PI / 2) * sideSign) * 18;
          const flightT = 0.68 + i * 0.085;
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerId: boss.id,
            fromPlayer: false,
            weapon: 'mortar',
            x: boss.x + ox,
            y: boss.y + oy,
            z: startZ,
            vx: (pos.x - (boss.x + ox)) / flightT,
            vy: (pos.y - (boss.y + oy)) / flightT,
            vz: (0.5 * rocketG * flightT * flightT - startZ) / flightT,
            targetX: pos.x,
            targetY: pos.y,
            blastRadius: pos.r,
            radius: 5.5,
            damage: Math.round(boss.damage * 0.96),
            bouncesLeft: 0,
            bouncedOnce: false,
            color: i % 2 === 0 ? '#F43F5E' : '#FB923C',
            trailColor: '#FDBA74',
            life: flightT + 0.4,
            isMortar: true,
            isHighEnergy: true,
          });
        }
        boss.recoil = Math.max(boss.recoil, 4.6);
        soundEngine.playRocketLaunch();
        this.postProcessor.triggerImpact('heavy', 0, 1);
        boss.bossWeakpointExposedTimer = 4.2;
      } else if (tg.kind === 'spiral_ring') {
        const count = tg.count ?? 10;
        const waves = phase >= 2 ? 2 : 1;
        for (let w = 0; w < waves; w++) {
          const offset = w * (Math.PI / count);
          for (let i = 0; i < count; i++) {
            const ang = tg.angle + offset + (Math.PI * 2 * i) / count;
            this.spawnProjectile(
              boss,
              boss.x + Math.cos(ang) * (28 + w * 14),
              boss.y + Math.sin(ang) * (28 + w * 14),
              boss.z + 8,
              ang,
              w === 0 ? '#FB923C' : '#F43F5E',
              true
            );
          }
        }
        boss.recoil = Math.max(boss.recoil, 4.5);
        soundEngine.playShot('plasma');
        this.postProcessor.triggerImpact('heavy', 0, 1);
        boss.bossWeakpointExposedTimer = 3.9;
      } else if (tg.kind === 'shock_slam') {
        const slamR = tg.radius ?? 165;
        this.bossPhaseWaves.push({
          x: boss.x,
          y: boss.y,
          r: 22,
          maxR: slamR,
          color: '#F97316',
          ttl: 0.65,
          maxTtl: 0.65,
        });
        this.particles.spawnImpactDebris(boss.x, boss.y, 10, 0, -1, '#F97316', 14);
        this.enqueue3DEffect({
          kind: 'rubble',
          x: boss.x,
          y: boss.y,
          z: 8,
          radius: 42,
          color: '#F97316',
          rubbleMat: 'tank',
          big: true,
        });
        soundEngine.playExplosion(true);
        this.postProcessor.triggerImpact('explosion', 0, 1);
        for (const t of this.tanks) {
          if (!t.isPlayer || !t.alive || t.downed || t.falling) continue;
          if (t.dashTimer > 0 || t.z >= 18) continue;
          const dist = Math.hypot(t.x - boss.x, t.y - boss.y);
          if (dist <= slamR + t.radius) {
            const ang = Math.atan2(t.y - boss.y, t.x - boss.x);
            t.vx += Math.cos(ang) * 240;
            t.vy += Math.sin(ang) * 240;
            this.applyDamage(
              t,
              Math.round(boss.damage * (phase === 3 ? 1.15 : 0.95)),
              boss.id,
              Math.cos(ang),
              Math.sin(ang),
              true,
              'boss_cannon',
              true
            );
          }
        }
        boss.bossWeakpointExposedTimer = 4.5;
      } else {
        // sweep_laser
        boss.bossLaserStartAngle = tg.angle;
        boss.turretAngle = tg.angle;
        boss.bossLaserSweepDir = tg.sweepDir ?? 1;
        boss.bossLaserActive = phase === 3 ? 1.7 : phase === 2 ? 1.5 : 1.25;
        boss.bossLaserHitCooldown = 0;
        soundEngine.playLaserCannon(true, 1.25);
        this.postProcessor.triggerImpact('heavy', Math.cos(boss.turretAngle), Math.sin(boss.turretAngle));
      }
      return;
    }

    // 3. Cooldown countdown & Start next Telegraphed Boss Special
    boss.bossSpecialTimer = (boss.bossSpecialTimer ?? profile.cooldownSec) - dt;
    if (boss.bossSpecialTimer > 0) return;

    const cdMult =
      (this.difficulty === 'cadet' ? 1.32 : this.difficulty === 'elite' ? 0.8 : 1.0) *
      (phase === 3 ? 0.78 : 1.0);
    boss.bossSpecialTimer = (boss.bossEnraged ? profile.enragedCooldownSec : profile.cooldownSec) * cdMult;

    const kind = this.pickBossSpecialKind(boss, profile.specialKind as BossSpecialKind);
    const label = this.getBossTelegraphLabel(kind);

    this.particles.spawnFloatingText(boss.x, boss.y, boss.z + 34, label, profile.accentColor, {
      fontSize: 9,
      isCritical: true,
      duration: 1.15,
      vz: 24,
    });
    soundEngine.playChargeShot('ready');

    if (kind === 'mine_barrage') {
      const count = phase === 3 ? 6 : phase === 2 ? 4 : 3;
      const targets: { x: number; y: number; r: number }[] = [];
      for (let i = 0; i < count; i++) {
        const ang = boss.bodyAngle + (Math.PI * 2 * i) / count;
        const dist = 62 + (i % 2) * 20;
        targets.push({
          x: Math.max(40, Math.min(this.map.width - 40, boss.x + Math.cos(ang) * dist)),
          y: Math.max(40, Math.min(this.map.height - 40, boss.y + Math.sin(ang) * dist)),
          r: 44,
        });
      }
      boss.bossSpecialTelegraph = {
        kind,
        timer: 0.85,
        maxTimer: 0.85,
        angle: boss.bodyAngle,
        targets,
        label,
      };
    } else if (kind === 'mortar_rain') {
      const playerTargets = this.tanks.filter((t) => t.isPlayer && t.alive && !t.downed);
      const shots = phase === 3 ? 6 : phase === 2 ? 4 : 3;
      const targets: { x: number; y: number; r: number }[] = [];
      for (let i = 0; i < shots; i++) {
        const tg = playerTargets[i % Math.max(1, playerTargets.length)];
        const jitterX = (Math.random() - 0.5) * 95;
        const jitterY = (Math.random() - 0.5) * 95;
        targets.push({
          x: Math.max(
            42,
            Math.min(this.map.width - 42, (tg ? tg.x + tg.vx * 0.45 : boss.x + Math.cos(boss.turretAngle) * 180) + jitterX)
          ),
          y: Math.max(
            42,
            Math.min(this.map.height - 42, (tg ? tg.y + tg.vy * 0.45 : boss.y + Math.sin(boss.turretAngle) * 180) + jitterY)
          ),
          r: phase === 3 ? 58 : 52,
        });
      }
      boss.bossSpecialTelegraph = {
        kind,
        timer: 0.95,
        maxTimer: 0.95,
        angle: boss.turretAngle,
        targets,
        label,
      };
    } else if (kind === 'spiral_ring') {
      const count = phase === 3 ? 14 : phase === 2 ? 11 : 9;
      boss.bossSpecialTelegraph = {
        kind,
        timer: 0.9,
        maxTimer: 0.9,
        angle: boss.turretAngle,
        count,
        label,
      };
    } else if (kind === 'shock_slam') {
      const radius = phase === 3 ? 185 : 155;
      boss.bossSpecialTelegraph = {
        kind,
        timer: 0.95,
        maxTimer: 0.95,
        angle: boss.bodyAngle,
        radius,
        label,
      };
    } else if (kind === 'rocket_barrage') {
      const playerTargets = this.tanks.filter((t) => t.isPlayer && t.alive && !t.downed);
      const primary = playerTargets[0];
      const baseX = primary ? primary.x + primary.vx * 0.42 : boss.x + Math.cos(boss.turretAngle) * 190;
      const baseY = primary ? primary.y + primary.vy * 0.42 : boss.y + Math.sin(boss.turretAngle) * 190;
      const sweepAng = boss.turretAngle + Math.PI * 0.5;
      const count = phase === 3 ? 9 : phase === 2 ? 7 : 5;
      const targets: { x: number; y: number; r: number }[] = [];
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) * 0.5) * 44;
        const depthJitter = ((i % 2 === 0 ? 1 : -1) * 26);
        targets.push({
          x: Math.max(44, Math.min(this.map.width - 44, baseX + Math.cos(sweepAng) * offset + Math.cos(boss.turretAngle) * depthJitter)),
          y: Math.max(44, Math.min(this.map.height - 44, baseY + Math.sin(sweepAng) * offset + Math.sin(boss.turretAngle) * depthJitter)),
          r: 42,
        });
      }
      boss.bossSpecialTelegraph = {
        kind,
        timer: 0.92,
        maxTimer: 0.92,
        angle: boss.turretAngle,
        targets,
        label,
      };
    } else {
      // sweep_laser
      const sweepDir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
      const sweepArc = phase === 3 ? 1.55 : phase === 2 ? 1.3 : 1.05;
      const startAng = normalizeAngle(boss.turretAngle - sweepDir * sweepArc * 0.5);
      boss.bossLaserStartAngle = startAng;
      boss.turretAngle = startAng;
      boss.bossLaserSweepDir = sweepDir;
      boss.bossLaserTelegraph = 1.0;
      boss.bossSpecialTelegraph = {
        kind: 'sweep_laser',
        timer: 1.0,
        maxTimer: 1.0,
        angle: startAng,
        sweepArc,
        sweepDir,
        label,
      };
    }
  }

  private computeTankAI(
    tank: TankEntity,
    dt: number
  ): { moveX: number; moveY: number; jump: boolean; shoot: boolean; aimAngle: number | null } {
    const targets = this.tanks.filter((t) => {
      if (!t.alive || t.downed || t.id === tank.id) return false;
      if (this.isVersusMode()) return true;
      if (tank.isWingman) return !this.isAlliedTeam(t);
      return this.isAlliedTeam(t);
    });
    if (targets.length === 0) {
      if (tank.isWingman) {
        const p1 = this.tanks.find((t) => t.isPlayer && t.alive);
        if (p1) {
          const distP1 = Math.hypot(p1.x - tank.x, p1.y - tank.y);
          if (distP1 > 95) {
            const ang = Math.atan2(p1.y - tank.y, p1.x - tank.x);
            return { moveX: Math.cos(ang), moveY: Math.sin(ang), jump: false, shoot: false, aimAngle: ang };
          }
        }
      }
      return { moveX: 0, moveY: 0, jump: false, shoot: false, aimAngle: null };
    }

    let nearest: { x: number; y: number; z: number; vx: number; vy: number; downed?: boolean; id: number } = targets[0];
    let bestDist = Infinity;
    for (const tg of targets) {
      const d = Math.hypot(tg.x - tank.x, tg.y - tank.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = tg;
      }
    }
    if (tank.isWingman && this.wingmanOrder !== 'attack') {
      const p1 = this.tanks.find((t) => t.isPlayer && !t.isBot && t.alive && !t.downed);
      if (p1) {
        const distFromP1 = Math.hypot(tank.x - p1.x, tank.y - p1.y);
        const maxLeash = this.wingmanOrder === 'defend' ? 88 : 165;
        if (distFromP1 > maxLeash) {
          const ang = Math.atan2(p1.y - tank.y, p1.x - tank.x);
          const aimAng = Math.atan2(nearest.y - tank.y, nearest.x - tank.x);
          const hasLosQuick = this.hasClearLineOfSight(tank.x, tank.y, tank.z + 6, nearest.x, nearest.y, nearest.z + 6);
          return {
            moveX: Math.cos(ang),
            moveY: Math.sin(ang),
            jump: false,
            shoot: hasLosQuick && bestDist < 280,
            aimAngle: lerpAngle(tank.turretAngle, aimAng, 8 * dt),
          };
        }
      }
    }
    if (!tank.isPlayer && !tank.isWingman && this.convoy && this.convoy.alive && !this.convoy.extracted) {
      const dc = Math.hypot(this.convoy.x - tank.x, this.convoy.y - tank.y);
      if (dc < bestDist * 0.9) {
        bestDist = dc;
        nearest = {
          id: -999,
          x: this.convoy.x,
          y: this.convoy.y,
          z: 0,
          vx: 0,
          vy: 0,
        };
      }
    }
    if (
      !tank.isPlayer &&
      !tank.isWingman &&
      tank.enemyTier !== 'repair_drone' &&
      this.fobSiege &&
      this.fobSiege.active &&
      !this.sectorObjective.done
    ) {
      const df = Math.hypot(this.fobSiege.x - tank.x, this.fobSiege.y - tank.y);
      if (df < bestDist * 0.95 || (tank.id % 3 === 0 && df < 520)) {
        bestDist = df;
        nearest = {
          id: -998,
          x: this.fobSiege.x,
          y: this.fobSiege.y,
          z: 0,
          vx: 0,
          vy: 0,
        };
      }
    }

    const diff = DIFFICULTY_META[this.difficulty];
    const isEnemyUnit = !tank.isPlayer && !tank.isWingman;
    const dx = nearest.x - tank.x;
    const dy = nearest.y - tank.y;
    const rawAngle = Math.atan2(dy, dx);

    // Predictive lead aiming scaled by difficulty & tier
    let aimTargetAngle = rawAngle;
    const leadStrength = isEnemyUnit
      ? Math.min(1, diff.aimLeadFactor * (tank.enemyTier === 'sniper' || tank.enemyTier === 'boss' ? 1.15 : 1))
      : 0.5;
    if (leadStrength > 0.01 && bestDist > 36) {
      const flightTime = Math.min(0.55, bestDist / Math.max(140, tank.projSpeed));
      const predX = nearest.x + nearest.vx * flightTime * leadStrength;
      const predY = nearest.y + nearest.vy * flightTime * leadStrength;
      if (!this.isProjectileWall(predX, predY, nearest.z + 6)) {
        aimTargetAngle = Math.atan2(predY - tank.y, predX - tank.x);
      }
    }

    tank.aiTimer += dt;
    if (tank.aiTimer > (this.difficulty === 'elite' ? 1.55 : 2.2)) {
      tank.aiTimer = 0;
      tank.aiStrafeDir = Math.random() < 0.5 ? 1 : -1;
    }

    const hasLos = this.hasClearLineOfSight(
      tank.x,
      tank.y,
      tank.z + 6,
      nearest.x,
      nearest.y,
      nearest.z + 6
    );

    const weatherFx = getWeatherGameplayEffects(this.map.weather);
    const effectiveSightRange =
      tank.enemyTier === 'boss' || tank.enemyTier === 'mortar'
        ? Math.max(weatherFx.aiSightRange, 430)
        : weatherFx.aiSightRange;

    const preferredDist =
      tank.enemyTier === 'kamikaze'
        ? 0
        : tank.enemyTier === 'mortar'
          ? 275
          : tank.enemyTier === 'sniper'
            ? 305
            : tank.enemyTier === 'boss'
              ? 205
              : 175;
    let moveX = 0;
    let moveY = 0;

    const patrolRoutes = this.map.patrolRoutes ?? [];
    const patrolRoute =
      isEnemyUnit && tank.patrolRouteIdx !== undefined ? patrolRoutes[tank.patrolRouteIdx] : undefined;

    const protectedMedic =
      isEnemyUnit &&
      tank.squadRole !== 'support' &&
      tank.enemyTier !== 'turret_bunker' &&
      tank.enemyTier !== 'kamikaze' &&
      tank.enemyTier !== 'boss' &&
      nearest.id > -900
        ? this.tanks.find(
            (m) =>
              !this.isAlliedTeam(m) &&
              m.alive &&
              !m.dying &&
              m.id !== tank.id &&
              (m.enemyTier === 'medic' || m.enemyTier === 'repair_drone') &&
              Math.hypot(m.x - tank.x, m.y - tank.y) <= 230 &&
              Math.hypot(m.x - nearest.x, m.y - nearest.y) <= 290
          )
        : undefined;

    if (tank.enemyTier === 'turret_bunker' || tank.speed <= 0) {
      moveX = 0;
      moveY = 0;
    } else if (tank.enemyTier === 'repair_drone') {
      // Orbit nearest damaged enemy ally to provide continuous aerial repairs
      const injured = this.tanks
        .filter((e) => !this.isAlliedTeam(e) && e.alive && !e.dying && e.id !== tank.id && e.hp < e.maxHp)
        .sort((a, b) => Math.hypot(a.x - tank.x, a.y - tank.y) - Math.hypot(b.x - tank.x, b.y - tank.y))[0];
      const escort =
        injured ??
        this.tanks
          .filter((e) => !this.isAlliedTeam(e) && e.alive && !e.dying && e.id !== tank.id)
          .sort((a, b) => Math.hypot(a.x - tank.x, a.y - tank.y) - Math.hypot(b.x - tank.x, b.y - tank.y))[0];
      if (escort) {
        const dEsc = Math.hypot(escort.x - tank.x, escort.y - tank.y);
        const orbitAngle = Math.atan2(tank.y - escort.y, tank.x - escort.x) + 1.45 * dt * tank.aiStrafeDir;
        const desiredR = 46;
        const tx = escort.x + Math.cos(orbitAngle) * desiredR;
        const ty = escort.y + Math.sin(orbitAngle) * desiredR;
        if (dEsc > 26) {
          const ang = Math.atan2(ty - tank.y, tx - tank.x);
          moveX = Math.cos(ang);
          moveY = Math.sin(ang);
        }
      } else {
        const perp = rawAngle + (Math.PI / 2) * tank.aiStrafeDir;
        moveX = Math.cos(perp) * 0.65;
        moveY = Math.sin(perp) * 0.65;
      }
    } else if (tank.enemyTier === 'kamikaze') {
      // Rush relentlessly toward nearest target
      moveX = Math.cos(rawAngle);
      moveY = Math.sin(rawAngle);
    } else if (protectedMedic) {
      // Escort & bodyguard positioning between allied medic/drone and player threat
      const shieldAngle = Math.atan2(nearest.y - protectedMedic.y, nearest.x - protectedMedic.x);
      const guardX = protectedMedic.x + Math.cos(shieldAngle) * 44;
      const guardY = protectedMedic.y + Math.sin(shieldAngle) * 44;
      const gd = Math.hypot(guardX - tank.x, guardY - tank.y);
      if (gd > 14) {
        const dirG = Math.atan2(guardY - tank.y, guardX - tank.x);
        moveX = Math.cos(dirG);
        moveY = Math.sin(dirG);
      } else {
        const perp = shieldAngle + (Math.PI / 2) * tank.aiStrafeDir;
        moveX = Math.cos(perp) * 0.5;
        moveY = Math.sin(perp) * 0.5;
      }
    } else if (patrolRoute && patrolRoute.waypoints.length > 0 && bestDist > effectiveSightRange * 1.1) {
      // Cruise along mega-sector patrol roads until spotting an allied unit
      const wpIdx = tank.patrolWpIdx ?? 0;
      const wp = patrolRoute.waypoints[wpIdx % patrolRoute.waypoints.length];
      const distWp = Math.hypot(wp.x - tank.x, wp.y - tank.y);
      if (distWp < 32) {
        tank.patrolWpIdx = (wpIdx + 1) % patrolRoute.waypoints.length;
      }
      const nextWp = patrolRoute.waypoints[(tank.patrolWpIdx ?? 0) % patrolRoute.waypoints.length];
      const wpAngle = Math.atan2(nextWp.y - tank.y, nextWp.x - tank.x);
      moveX = Math.cos(wpAngle) * 0.85;
      moveY = Math.sin(wpAngle) * 0.85;
    } else if (bestDist > effectiveSightRange) {
      // Advance into reduced visibility until acquiring target range
      moveX = Math.cos(rawAngle);
      moveY = Math.sin(rawAngle);
    } else if (!hasLos && tank.enemyTier !== 'boss' && tank.enemyTier !== 'mortar') {
      // Flank laterally around bunkers to regain clear line of sight
      const flank = rawAngle + (Math.PI / 2.4) * tank.aiStrafeDir;
      moveX = Math.cos(flank);
      moveY = Math.sin(flank);
    } else if (isEnemyUnit && tank.squadRole === 'flanker' && bestDist > 88) {
      // Coordinated Squad Pincer Flanking: steer around player turret blind spot
      const targetTurret = 'turretAngle' in nearest ? (nearest as TankEntity).turretAngle : rawAngle + Math.PI;
      const flankSide = tank.id % 2 === 0 ? 1 : -1;
      const flankAngle = targetTurret + flankSide * 2.28;
      const orbitDist = Math.max(88, preferredDist * 0.82);
      const goalX = nearest.x + Math.cos(flankAngle) * orbitDist;
      const goalY = nearest.y + Math.sin(flankAngle) * orbitDist;
      const dirToFlank = Math.atan2(goalY - tank.y, goalX - tank.x);
      moveX = Math.cos(dirToFlank);
      moveY = Math.sin(dirToFlank);
    } else if (isEnemyUnit && tank.squadRole === 'suppressor') {
      const supDist = preferredDist + 36;
      if (bestDist > supDist + 28) {
        moveX = Math.cos(rawAngle) * 0.85;
        moveY = Math.sin(rawAngle) * 0.85;
      } else if (bestDist < supDist - 30) {
        moveX = -Math.cos(rawAngle);
        moveY = -Math.sin(rawAngle);
      } else {
        const perp = rawAngle + (Math.PI / 2) * tank.aiStrafeDir;
        moveX = Math.cos(perp) * 0.72;
        moveY = Math.sin(perp) * 0.72;
      }
    } else if (bestDist > preferredDist + 35) {
      moveX = Math.cos(rawAngle);
      moveY = Math.sin(rawAngle);
    } else if (bestDist < preferredDist - 40) {
      moveX = -Math.cos(rawAngle);
      moveY = -Math.sin(rawAngle);
    } else {
      const perp = rawAngle + (Math.PI / 2) * tank.aiStrafeDir;
      moveX = Math.cos(perp) * 0.9;
      moveY = Math.sin(perp) * 0.9;
    }

    // Squad Spacing & Hazard Avoidance: prevent enemies clumping and steer around burning napalm
    if (isEnemyUnit && tank.speed > 0 && tank.enemyTier !== 'turret_bunker') {
      for (const ally of this.tanks) {
        if (ally.id === tank.id || !ally.alive || ally.dying || this.isAlliedTeam(ally)) continue;
        const adx = tank.x - ally.x;
        const ady = tank.y - ally.y;
        const ad = Math.hypot(adx, ady);
        const minSpace = tank.radius + ally.radius + 18;
        if (ad > 0.5 && ad < minSpace) {
          const push = (minSpace - ad) / minSpace;
          moveX += (adx / ad) * push * 0.85;
          moveY += (ady / ad) * push * 0.85;
        }
      }
      for (const nz of this.napalmZones) {
        const ndx = tank.x - nz.x;
        const ndy = tank.y - nz.y;
        const nd = Math.hypot(ndx, ndy);
        if (nd > 0.5 && nd < nz.r + 22) {
          moveX += (ndx / nd) * 1.15;
          moveY += (ndy / nd) * 1.15;
        }
      }
    }

    let jump = false;

    // Incoming projectile evasion (Veteran / Elite, skipped by stationary turret & kamikaze rushers)
    if (
      isEnemyUnit &&
      diff.dodgeChance > 0 &&
      tank.speed > 0 &&
      tank.enemyTier !== 'kamikaze'
    ) {
      for (const proj of this.projectiles) {
        if (!proj.fromPlayer) continue;
        // Evade incoming player mortar/rocket landing rings!
        if (proj.isMortar && proj.targetX !== undefined && proj.targetY !== undefined) {
          const mdx = tank.x - proj.targetX;
          const mdy = tank.y - proj.targetY;
          const md = Math.hypot(mdx, mdy);
          const safeR = (proj.blastRadius ?? 48) + tank.radius + 14;
          if (md > 0.5 && md < safeR) {
            moveX = mdx / md;
            moveY = mdy / md;
            break;
          }
          continue;
        }
        const rx = tank.x - proj.x;
        const ry = tank.y - proj.y;
        const projDist = Math.hypot(rx, ry);
        if (projDist > 125 || projDist < 8) continue;
        const speedMag = Math.hypot(proj.vx, proj.vy);
        if (speedMag < 10) continue;
        const dot = (rx * proj.vx + ry * proj.vy) / (projDist * speedMag);
        if (dot > 0.88) {
          if (Math.random() < diff.dodgeChance) {
            const evadeAngle = Math.atan2(proj.vy, proj.vx) + (Math.PI / 2) * tank.aiStrafeDir;
            moveX = Math.cos(evadeAngle);
            moveY = Math.sin(evadeAngle);
          }
          if (
            tank.grounded &&
            proj.z < 12 &&
            tank.enemyTier !== 'heavy' &&
            Math.random() < diff.tacticalJumpChance * 0.45
          ) {
            jump = true;
          }
          break;
        }
      }
    }

    // Avoid abyss directly ahead or jump over only if landing on solid ground
    if (tank.speed > 0 && Math.hypot(moveX, moveY) > 0.05) {
      const lookX = tank.x + moveX * 26;
      const lookY = tank.y + moveY * 26;
      const aheadSupport = this.getSupportHeight(lookX, lookY, tank.z);
      if (!aheadSupport.hasFloor) {
        const airSpan = Math.max(38, tank.speed * ((2 * tank.jumpForce) / GRAVITY) * 0.9);
        const landSupport = this.getSupportHeight(
          tank.x + moveX * airSpan,
          tank.y + moveY * airSpan,
          tank.z
        );
        if (
          tank.grounded &&
          landSupport.hasFloor &&
          Math.random() < (isEnemyUnit ? diff.tacticalJumpChance * 0.5 : 0.08)
        ) {
          jump = true;
        } else {
          const rotated = rotateAvoidAbyssVector(moveX, moveY, tank.aiStrafeDir);
          moveX = rotated.moveX;
          moveY = rotated.moveY;
        }
      }
    }

    const turnSpeed = isEnemyUnit
      ? diff.turretTurnRate *
        (tank.enemyTier === 'sniper' || tank.enemyTier === 'boss' || tank.enemyTier === 'turret_bunker'
          ? 1.2
          : 1)
      : 7.5;
    const aimAngle = lerpAngle(tank.turretAngle, aimTargetAngle, turnSpeed * dt);
    const aimTol = this.difficulty === 'elite' ? 0.22 : 0.26;
    const canFireOverOrAround =
      hasLos || tank.maxBounces > 0 || tank.enemyTier === 'boss' || tank.turret === 'mortar';
    if (tank.enemyTier === 'sniper') {
      tank.sniperLockTargetId =
        hasLos && bestDist < effectiveSightRange && !nearest.downed ? nearest.id : null;
    }

    const shoot =
      tank.enemyTier !== 'kamikaze' &&
      tank.enemyTier !== 'repair_drone' &&
      bestDist < effectiveSightRange &&
      canFireOverOrAround &&
      Math.abs(normalizeAngle(aimAngle - aimTargetAngle)) < aimTol;
    return { moveX, moveY, jump, shoot, aimAngle };
  }

  private hasClearLineOfSight(
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number
  ): boolean {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.floor(dist / 14));
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const sx = x1 + (x2 - x1) * t;
      const sy = y1 + (y2 - y1) * t;
      const sz = z1 + (z2 - z1) * t;
      if (this.isProjectileWall(sx, sy, sz)) {
        return false;
      }
    }
    return true;
  }

  private findAutoAimTarget(
    tank: TankEntity
  ): { x: number; y: number; z: number; angle: number; hasLos: boolean } | null {
    const candidates: { x: number; y: number; z: number; vx: number; vy: number }[] = [];

    for (const t of this.tanks) {
      if (!t.alive || t.downed || t.falling || t.dying || t.id === tank.id) continue;
      if (!this.isVersusMode() && this.isAlliedTeam(t)) continue;
      // Tactical enemy smoke conceals units inside from auto-aim lock-on
      const maskedBySmoke =
        !this.isAlliedTeam(t) &&
        this.smokeScreens.some((sm) => Math.hypot(t.x - sm.x, t.y - sm.y) <= sm.r);
      if (maskedBySmoke) continue;
      candidates.push({ x: t.x, y: t.y, z: t.z, vx: t.vx, vy: t.vy });
    }

    if (this.mode === 'proving_grounds' || this.mode === 'tutorial') {
      for (const tg of this.map.targets) {
        if (tg.alive) {
          candidates.push({ x: tg.x, y: tg.y, z: 0, vx: 0, vy: 0 });
        }
      }
    }

    if (candidates.length === 0) return null;

    let best:
      | { x: number; y: number; z: number; angle: number; hasLos: boolean; score: number }
      | null = null;

    const weatherFx = getWeatherGameplayEffects(this.map.weather);
    const maxLockDist =
      this.map.weather === 'clear' ? 820 : Math.min(820, weatherFx.aiSightRange + 150);

    for (const cand of candidates) {
      const dist = Math.hypot(cand.x - tank.x, cand.y - tank.y);
      if (dist > maxLockDist) continue;

      const hasLos = this.hasClearLineOfSight(
        tank.x,
        tank.y,
        tank.z + 6,
        cand.x,
        cand.y,
        cand.z + 6
      );
      const rawAngle = Math.atan2(cand.y - tank.y, cand.x - tank.x);
      const angleDiff = Math.abs(normalizeAngle(rawAngle - tank.turretAngle));
      const score = dist + (hasLos ? 0 : 420) + angleDiff * 24;

      if (!best || score < best.score) {
        const flightTime = Math.min(0.48, dist / Math.max(120, tank.projSpeed));
        const predX = cand.x + cand.vx * flightTime * 0.7;
        const predY = cand.y + cand.vy * flightTime * 0.7;
        const canLead = !this.isProjectileWall(predX, predY, cand.z + 6);
        const aimAngle = Math.atan2(
          (canLead ? predY : cand.y) - tank.y,
          (canLead ? predX : cand.x) - tank.x
        );
        best = { x: cand.x, y: cand.y, z: cand.z, angle: aimAngle, hasLos, score };
      }
    }

    return best
      ? { x: best.x, y: best.y, z: best.z, angle: best.angle, hasLos: best.hasLos }
      : null;
  }

  private moveTankWithCollisions(tank: TankEntity, dt: number): void {
    const nextX = tank.x + tank.vx * dt;
    if (!this.collidesStatic(nextX, tank.y, tank.radius, tank.z)) {
      tank.x = nextX;
    }
    const nextY = tank.y + tank.vy * dt;
    if (!this.collidesStatic(tank.x, nextY, tank.radius, tank.z)) {
      tank.y = nextY;
    }
    const pad = this.map.openBorders ? tank.radius + 4 : TILE_SIZE + tank.radius;
    tank.x = Math.max(
      this.map.offsetX + pad,
      Math.min(this.map.offsetX + this.map.cols * TILE_SIZE - pad, tank.x)
    );
    tank.y = Math.max(
      this.map.offsetY + pad,
      Math.min(this.map.offsetY + this.map.rows * TILE_SIZE - pad, tank.y)
    );
  }

  private collidesStatic(x: number, y: number, r: number, z: number): boolean {
    const minC = Math.floor((x - r - this.map.offsetX) / TILE_SIZE);
    const maxC = Math.floor((x + r - this.map.offsetX) / TILE_SIZE);
    const minR = Math.floor((y - r - this.map.offsetY) / TILE_SIZE);
    const maxR = Math.floor((y + r - this.map.offsetY) / TILE_SIZE);

    for (let row = minR; row <= maxR; row++) {
      for (let col = minC; col <= maxC; col++) {
        if (row < 0 || row >= this.map.rows || col < 0 || col >= this.map.cols) return true;
        const t = this.map.tiles[row][col];
        if (t === 'bunker') return true;
        if (t === 'elevated' && z < ELEVATED_Z - 4) return true;
        if (t === 'water' && z < 10) {
          const hasBridge = this.map.bridges.some(
            (br) => br.col === col && br.row === row && br.state !== 'fallen'
          );
          if (!hasBridge) return true;
        }
      }
    }

    for (const cr of this.map.crates) {
      if (!cr.alive) continue;
      if (Math.abs(x - cr.x) < r + 11 && Math.abs(y - cr.y) < r + 11 && z < 14) {
        return true;
      }
    }
    return false;
  }

  private getSupportHeight(
    x: number,
    y: number,
    currentZ: number
  ): {
    hasFloor: boolean;
    floorZ: number;
    safe: boolean;
    platform?: MovingPlatform;
    bridge?: CollapsibleBridge;
  } {
    for (const mp of this.map.movingPlatforms) {
      if (Math.abs(x - mp.x) <= mp.w / 2 + 4 && Math.abs(y - mp.y) <= mp.h / 2 + 4) {
        return { hasFloor: true, floorZ: 4, safe: false, platform: mp };
      }
    }

    const col = Math.floor((x - this.map.offsetX) / TILE_SIZE);
    const row = Math.floor((y - this.map.offsetY) / TILE_SIZE);
    if (row < 0 || row >= this.map.rows || col < 0 || col >= this.map.cols) {
      return { hasFloor: false, floorZ: 0, safe: false };
    }

    for (const br of this.map.bridges) {
      if (br.col === col && br.row === row && br.state !== 'fallen') {
        return { hasFloor: true, floorZ: 2, safe: false, bridge: br };
      }
    }

    const tile = this.map.tiles[row][col];
    if (tile === 'abyss') {
      return { hasFloor: false, floorZ: 0, safe: false };
    }
    if (tile === 'elevated') {
      return {
        hasFloor: true,
        floorZ: currentZ >= ELEVATED_Z - 5 ? ELEVATED_Z : 0,
        safe: currentZ >= ELEVATED_Z - 5,
      };
    }
    return { hasFloor: true, floorZ: 0, safe: true };
  }

  private isSolidTileAt(wx: number, wy: number): boolean {
    const col = Math.floor((wx - this.map.offsetX) / TILE_SIZE);
    const row = Math.floor((wy - this.map.offsetY) / TILE_SIZE);
    if (row < 0 || row >= this.map.rows || col < 0 || col >= this.map.cols) return false;
    const tile = this.map.tiles[row][col];
    return tile !== 'abyss' && tile !== 'water';
  }

  private getCameraProximityFactor(wx: number, wy: number): number {
    const cx = this.camSrcX + this.camSrcW / 2;
    const cy = this.camSrcY + this.camSrcH / 2;
    const maxDist = Math.max(180, Math.hypot(this.camSrcW, this.camSrcH) * 0.65);
    const dist = Math.hypot(wx - cx, wy - cy);
    return Math.max(0.2, Math.min(1, 1 - dist / maxDist));
  }

  private fireTankWeapon(tank: TankEntity, charged = false): void {
    const turboMult = tank.turboTimer > 0 ? 1.45 : 1;
    const rapidPerk = tank.isPlayer && this.hasPerk('rapid_reload') ? 1.18 : 1;
    const cryoFireMult = tank.cryoTimer && tank.cryoTimer > 0 ? 0.55 : 1;
    const streakFireBoost =
      tank.isPlayer && this.combo >= 3 ? getStreakTierInfo(this.combo, this.mode).fireRateBoost : 1;
    tank.fireCooldown =
      (charged ? 1.25 : 1) / (tank.fireRate * turboMult * rapidPerk * cryoFireMult * streakFireBoost);
    if (tank.isPlayer && !tank.isBot) {
      this.getOrCreateMatchStats(tank.id).shotsFired++;
    }
    tank.recoil =
      charged
        ? 8
        : tank.turret === 'precision' || tank.turret === 'railgun' || tank.turret === 'mortar'
          ? 5
          : 3;

    const projDist = tank.enemyTier === 'boss' ? 30 : 17;
    const flashDist = tank.enemyTier === 'boss' ? 46 : 27;
    const mx = tank.x + Math.cos(tank.turretAngle) * projDist;
    const my = tank.y + Math.sin(tank.turretAngle) * projDist;
    const fx = tank.x + Math.cos(tank.turretAngle) * flashDist;
    const fy = tank.y + Math.sin(tank.turretAngle) * flashDist;
    const projZ = tank.z + 6;

    if (tank.enemyTier === 'boss') {
      soundEngine.playShot('boss');
      this.postProcessor.triggerShot(true, true, tank.turretAngle, {
        isHeavy: true,
        distanceFactor: this.getCameraProximityFactor(tank.x, tank.y),
      });
      hapticsEngine.trigger('shot_boss', null);
      this.particles.spawnMuzzleFlash(fx, fy, projZ, tank.turretAngle, '#FB923C', 'boss');
      tank.aiBurstCount++;
      const spreadCount = tank.aiBurstCount % 3 === 0 ? 5 : 3;
      const arc = spreadCount === 5 ? 0.55 : 0.24;
      for (let i = 0; i < spreadCount; i++) {
        const offset = (i / (spreadCount - 1) - 0.5) * arc;
        this.spawnProjectile(tank, mx, my, projZ, tank.turretAngle + offset, '#F97316', true);
      }
      return;
    }

    const isRailgun = tank.turret === 'railgun';
    const isMortar = tank.turret === 'mortar';
    const isHeavyCannon =
      charged ||
      tank.chassis === 'heavy' ||
      tank.enemyTier === 'heavy' ||
      isRailgun ||
      isMortar ||
      (tank.turret === 'precision' && tank.damage >= 30);
    const isLaserWeapon =
      charged ||
      isRailgun ||
      tank.enemyTier === 'sniper' ||
      (tank.isPlayer &&
        tank.turret === 'precision' &&
        (tank.config?.skin === 'cyber_neon' || (tank.config?.upgrades?.cannon ?? 1) >= 4));
    const isHighEnergyShot = isLaserWeapon || isHeavyCannon;

    if (charged) {
      soundEngine.playChargeShot('release');
    } else if (isLaserWeapon) {
      const heavyLaser = isHeavyCannon || (tank.config?.upgrades?.cannon ?? 1) >= 5;
      soundEngine.playShot(heavyLaser ? 'plasma' : 'laser');
    } else {
      soundEngine.playShot(tank.turret === 'rotary' ? 'rotary' : 'precision');
    }

    if (tank.isPlayer && !tank.isBot) {
      this.postProcessor.triggerShot(charged, tank.turret !== 'rotary', tank.turretAngle, {
        isHeavy: isHeavyCannon,
        distanceFactor: charged ? 1.25 : 1,
      });
      hapticsEngine.trigger(
        charged ? 'heavy_impact' : tank.turret === 'rotary' ? 'shot_rotary' : 'shot_precision',
        this.getGamepadIdx(tank)
      );
    } else if (isHeavyCannon || tank.enemyTier === 'sniper') {
      const proximity = this.getCameraProximityFactor(tank.x, tank.y);
      if (proximity > 0.2) {
        this.postProcessor.triggerShot(false, true, tank.turretAngle, {
          isHeavy: isHeavyCannon,
          distanceFactor: proximity * 0.72,
        });
      }
    }
    const isFlamer = tank.turret === 'flamer';
    const isArc = tank.turret === 'arc';
    const flashColor = charged
      ? '#67E8F9'
      : isArc
        ? '#A78BFA'
        : isFlamer
          ? '#F97316'
          : isRailgun
            ? '#22D3EE'
            : isMortar
              ? '#FB923C'
              : tank.enemyTier === 'sniper'
                ? '#E879F9'
                : tank.isPlayer
                  ? '#FDE047'
                  : '#FB923C';
    const muzzlePower = isHeavyCannon
      ? 'heavy'
      : tank.turret === 'rotary' || isFlamer
        ? 'rotary'
        : 'normal';
    this.particles.spawnMuzzleFlash(fx, fy, projZ, tank.turretAngle, flashColor, muzzlePower);
    if (!isRailgun && !charged && !isFlamer && !isArc) {
      this.particles.spawnShellCasing(tank.x, tank.y, tank.z + 4, tank.turretAngle);
    }

    const angle = tank.turretAngle + (charged ? 0 : (Math.random() - 0.5) * tank.spread);
    const projColor = charged
      ? '#67E8F9'
      : isArc
        ? '#A78BFA'
        : isFlamer
          ? '#FB923C'
          : isRailgun
            ? '#22D3EE'
            : isMortar
              ? '#F97316'
              : tank.isPlayer
                ? PLAYER_COLORS[tank.id % PLAYER_COLORS.length]
                : tank.enemyTier === 'sniper'
                  ? '#E879F9'
                  : '#F87171';
    this.spawnProjectile(tank, mx, my, projZ, angle, projColor, isHighEnergyShot || isArc, charged);
  }

  private updateEnemyRocketPods(tank: TankEntity, dt: number): void {
    tank.enemyPodRecoil = Math.max(0, (tank.enemyPodRecoil ?? 0) - dt * 3.6);
    const isN54 =
      tank.enemyTier === 'heavy' ||
      tank.enemyTier === 'gatling' ||
      tank.enemyTier === 'mortar';
    const isG15 = tank.enemyTier === 'grunt';
    if (!isN54 && !isG15) return;

    // Telegraph phase: wait for warning ring countdown before firing arcing rockets!
    if (tank.enemyPodTelegraph && tank.enemyPodTelegraph > 0) {
      tank.enemyPodTelegraph -= dt;
      if (tank.enemyPodTelegraph <= 0 && tank.enemyPodTargets && tank.enemyPodTargets.length > 0) {
        const g = GRAVITY * 0.64 * this.mutatorMults.gravityMult;
        const startZ = tank.z + (isN54 ? 22 : 16);
        const podColor = isN54 ? '#F59E0B' : '#EF4444';
        for (let i = 0; i < tank.enemyPodTargets.length; i++) {
          const tgt = tank.enemyPodTargets[i];
          const sideSign = i % 2 === 0 ? -1 : 1;
          const ox = Math.cos(tank.turretAngle + (Math.PI / 2) * sideSign) * (isN54 ? 10 : 12);
          const oy = Math.sin(tank.turretAngle + (Math.PI / 2) * sideSign) * (isN54 ? 10 : 12);
          const flightT = 0.72 + i * 0.1;
          this.projectiles.push({
            id: this.nextEntityId++,
            ownerId: tank.id,
            fromPlayer: false,
            weapon: 'mortar',
            x: tank.x + ox,
            y: tank.y + oy,
            z: startZ,
            vx: (tgt.x - (tank.x + ox)) / flightT,
            vy: (tgt.y - (tank.y + oy)) / flightT,
            vz: (0.5 * g * flightT * flightT - startZ) / flightT,
            targetX: tgt.x,
            targetY: tgt.y,
            blastRadius: tgt.r,
            radius: isN54 ? 4.4 : 3.8,
            damage: Math.round(tank.damage * (isN54 ? 0.92 : 0.78)),
            bouncesLeft: 0,
            bouncedOnce: false,
            color: podColor,
            trailColor: '#FDBA74',
            life: flightT + 0.35,
            isMortar: true,
            isHighEnergy: true,
          });
        }
        tank.recoil = Math.max(tank.recoil, 2.8);
        tank.enemyPodRecoil = 1.0;
        soundEngine.playRocketLaunch();
        tank.enemyPodTargets = undefined;
      }
      return;
    }

    if (tank.enemyPodCooldown === undefined) {
      tank.enemyPodCooldown = (isN54 ? 4.2 : 5.6) + Math.random() * 3.2;
    }
    tank.enemyPodCooldown -= dt;
    if (tank.enemyPodCooldown > 0) return;

    const target = this.tanks.find((t) => this.isAlliedTeam(t) && t.alive && !t.downed && !t.dying);
    if (!target) return;
    const dist = Math.hypot(target.x - tank.x, target.y - tank.y);
    if (dist < 75 || dist > (isN54 ? 430 : 350)) {
      tank.enemyPodCooldown = 1.4;
      return;
    }

    // Queue telegraphed ground warning circles & fire shortly after
    const cdScale = this.difficulty === 'cadet' ? 1.35 : this.difficulty === 'elite' ? 0.78 : 1.0;
    tank.enemyPodCooldown = (isN54 ? 6.8 : 8.4) * cdScale + Math.random() * 2.2;
    const count = isN54 ? (tank.enemyTier === 'heavy' ? 4 : 3) : 2;
    const telegraphDur = 0.85;
    const targets: { x: number; y: number; r: number }[] = [];
    const perp = Math.atan2(target.y - tank.y, target.x - tank.x) + Math.PI * 0.5;
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) * 0.5) * (isN54 ? 40 : 34);
      const tx = Math.max(
        40,
        Math.min(this.map.width - 40, target.x + target.vx * 0.5 + Math.cos(perp) * spread + (Math.random() - 0.5) * 18)
      );
      const ty = Math.max(
        40,
        Math.min(this.map.height - 40, target.y + target.vy * 0.5 + Math.sin(perp) * spread + (Math.random() - 0.5) * 18)
      );
      const r = isN54 ? 36 : 30;
      targets.push({ x: tx, y: ty, r });
      this.enemyRocketWarnings.push({
        x: tx,
        y: ty,
        r,
        timer: telegraphDur + 0.65,
        maxTimer: telegraphDur + 0.65,
        color: isN54 ? '#F59E0B' : '#EF4444',
      });
    }
    tank.enemyPodTargets = targets;
    tank.enemyPodTelegraph = telegraphDur;
  }

  private updateTopTurretCombat(tank: TankEntity, dt: number): void {
    const tt = tank.config?.topTurret;
    if (!tt || tt === 'none') return;
    tank.topTurretCooldown = Math.max(0, (tank.topTurretCooldown ?? 0) - dt);
    tank.topTurretRecoil = Math.max(0, (tank.topTurretRecoil ?? 0) - dt * 4.8);
    if (tank.topTurretCooldown > 0) return;

    const maxRange = tt === 'autocannon' ? 340 : tt === 'rocket_double' ? 430 : 410;
    let bestEnemy: TankEntity | null = null;
    let bestDist = maxRange;
    for (const cand of this.tanks) {
      if (this.isAlliedTeam(cand) || !cand.alive || cand.dying) continue;
      const d = Math.hypot(cand.x - tank.x, cand.y - tank.y);
      if (d < bestDist) {
        bestDist = d;
        bestEnemy = cand;
      }
    }
    if (!bestEnemy) return;

    const aimAng = Math.atan2(bestEnemy.y - tank.y, bestEnemy.x - tank.x);
    tank.topTurretAngle = aimAng;
    tank.topTurretRecoil = 1.0;
    const startZ = tank.z + 18;

    if (tt === 'autocannon') {
      tank.topTurretCooldown = 0.36;
      const mx = tank.x + Math.cos(aimAng) * (tank.radius * 0.72);
      const my = tank.y + Math.sin(aimAng) * (tank.radius * 0.72);
      this.projectiles.push({
        id: this.nextEntityId++,
        ownerId: tank.id,
        fromPlayer: true,
        weapon: 'rotary',
        x: mx,
        y: my,
        z: startZ,
        vx: Math.cos(aimAng) * 580,
        vy: Math.sin(aimAng) * 580,
        radius: 3.5,
        damage: 14,
        bouncesLeft: 0,
        bouncedOnce: false,
        color: '#FDE047',
        life: 0.75,
        trailColor: '#FACC15',
      });
      soundEngine.playShot('rotary');
    } else {
      const isDouble = tt === 'rocket_double';
      tank.topTurretCooldown = isDouble ? 2.05 : 1.65;
      const offsets = isDouble ? [-8, 8] : [0];
      const perpX = -Math.sin(aimAng);
      const perpY = Math.cos(aimAng);
      for (const off of offsets) {
        const spread = isDouble ? (off < 0 ? -0.06 : 0.06) : 0;
        const shotAng = aimAng + spread;
        this.projectiles.push({
          id: this.nextEntityId++,
          ownerId: tank.id,
          fromPlayer: true,
          weapon: 'missile',
          x: tank.x + Math.cos(aimAng) * (tank.radius * 0.65) + perpX * off,
          y: tank.y + Math.sin(aimAng) * (tank.radius * 0.65) + perpY * off,
          z: startZ + 2,
          vx: Math.cos(shotAng) * 340,
          vy: Math.sin(shotAng) * 340,
          radius: 5.5,
          damage: isDouble ? 42 : 52,
          blastRadius: isDouble ? 48 : 54,
          bouncesLeft: 0,
          bouncedOnce: false,
          color: '#FB923C',
          life: 2.1,
          isHighEnergy: true,
          isHoming: true,
          trailColor: '#F97316',
        });
      }
      soundEngine.playRocketLaunch(isDouble);
    }
  }

  private spawnProjectile(
    tank: TankEntity,
    x: number,
    y: number,
    z: number,
    angle: number,
    color: string,
    isHighEnergy = false,
    isCharged = false
  ): void {
    const weapon: KillFeedWeapon =
      tank.enemyTier === 'boss'
        ? 'boss_cannon'
        : tank.turret === 'railgun' || isCharged
          ? 'railgun'
          : tank.turret === 'mortar'
            ? 'mortar'
            : tank.turret === 'flamer'
              ? 'flamer'
              : tank.turret === 'arc'
                ? 'arc'
                : tank.turret === 'rotary'
                  ? 'rotary'
                  : 'precision';
    const trailDef = tank.isPlayer
      ? PROJECTILE_TRAILS.find((tr) => tr.id === (tank.config?.trail ?? 'standard'))
      : undefined;
    const trailColor = trailDef && trailDef.id !== 'standard' ? trailDef.color : undefined;

    if (tank.turret === 'mortar' && tank.enemyTier !== 'boss') {
      let targetDist = 205;
      if (tank.isPlayer && !tank.isBot && tank.config?.controlScheme === 'keyboard_mouse') {
        targetDist = Math.max(75, Math.min(340, Math.hypot(this.mousePos.x - x, this.mousePos.y - y)));
      } else if (!tank.isPlayer && !tank.isWingman) {
        const nearest = this.tanks
          .filter((t) => this.isAlliedTeam(t) && t.alive && !t.downed)
          .sort((a, b) => Math.hypot(a.x - tank.x, a.y - tank.y) - Math.hypot(b.x - tank.x, b.y - tank.y))[0];
        if (nearest) {
          targetDist = Math.max(70, Math.min(335, Math.hypot(nearest.x - x, nearest.y - y)));
        }
      }
      const tx = Math.max(36, Math.min(this.map.width - 36, x + Math.cos(angle) * targetDist));
      const ty = Math.max(36, Math.min(this.map.height - 36, y + Math.sin(angle) * targetDist));
      const actualDist = Math.max(40, Math.hypot(tx - x, ty - y));
      const flightT = Math.max(0.42, Math.min(1.3, actualDist / Math.max(120, tank.projSpeed)));
      const mortarG = GRAVITY * 0.72 * this.mutatorMults.gravityMult;
      const startZ = z + 4;
      const vz = (0.5 * mortarG * flightT * flightT - startZ) / flightT;
      this.projectiles.push({
        id: this.nextEntityId++,
        ownerId: tank.id,
        fromPlayer: this.isAlliedTeam(tank),
        weapon: 'mortar',
        x,
        y,
        z: startZ,
        vx: (tx - x) / flightT,
        vy: (ty - y) / flightT,
        vz,
        targetX: tx,
        targetY: ty,
        blastRadius: this.isAlliedTeam(tank) ? 62 : 50,
        radius: 6,
        damage: tank.damage,
        bouncesLeft: 0,
        bouncedOnce: false,
        color,
        life: flightT + 0.5,
        isMortar: true,
        isHighEnergy: true,
      });
      return;
    }

    const heavyPerk = tank.isPlayer && this.hasPerk('heavy_shells') ? 1.2 : 1;
    const isFlamer = tank.turret === 'flamer' && tank.enemyTier !== 'boss';
    const dmgMult = (isCharged ? 2.15 : 1) * heavyPerk;
    const speedMult = isCharged ? 1.32 : 1;
    const isPiercing = tank.turret === 'railgun' || isCharged || isFlamer;
    this.projectiles.push({
      id: this.nextEntityId++,
      ownerId: tank.id,
      fromPlayer: this.isAlliedTeam(tank),
      weapon,
      x,
      y,
      z,
      vx: Math.cos(angle) * tank.projSpeed * speedMult,
      vy: Math.sin(angle) * tank.projSpeed * speedMult,
      radius: isFlamer ? 7 : isCharged ? tank.projRadius + 2 : tank.projRadius,
      damage: Math.round(tank.damage * dmgMult),
      bouncesLeft: isFlamer
        ? 0
        : tank.turret === 'railgun'
          ? Math.max(0, tank.maxBounces - 1)
          : tank.maxBounces,
      bouncedOnce: false,
      color,
      life: isFlamer ? 0.44 : isPiercing ? 1.7 : 3.4,
      isHighEnergy: isHighEnergy || isCharged || isFlamer,
      isCharged,
      pierceLeft: isFlamer ? 2 : isCharged ? 4 : tank.turret === 'railgun' ? 3 : undefined,
      hitIds: isPiercing ? new Set<number>() : undefined,
      trailColor,
    });
  }

  private emitContinuousLaserBeam(tank: TankEntity, dt: number): void {
    const turboMult = tank.turboTimer > 0 ? 1.45 : 1;
    const rapidPerk = tank.isPlayer && this.hasPerk('rapid_reload') ? 1.18 : 1;
    tank.laserHeat = Math.min(1, (tank.laserHeat ?? 0) + dt * 0.65);
    tank.laserTickCooldown = (tank.laserTickCooldown ?? 0) - dt;
    const heat = tank.laserHeat;

    const muzzleDist = 20;
    const sx = tank.x + Math.cos(tank.turretAngle) * muzzleDist;
    const sy = tank.y + Math.sin(tank.turretAngle) * muzzleDist;
    const dx = Math.cos(tank.turretAngle);
    const dy = Math.sin(tank.turretAngle);
    const maxLen = 365;

    let hitWallDist = maxLen;
    let wallCell: { col: number; row: number } | null = null;
    for (let dist = 8; dist <= maxLen; dist += 8) {
      const rx = sx + dx * dist;
      const ry = sy + dy * dist;
      if (this.isProjectileWall(rx, ry, tank.z + 6)) {
        hitWallDist = dist;
        wallCell = {
          col: Math.floor((rx - this.map.offsetX) / TILE_SIZE),
          row: Math.floor((ry - this.map.offsetY) / TILE_SIZE),
        };
        break;
      }
    }

    let bestDist = hitWallDist;
    let hitKind: 'wall' | 'tank' | 'crate' | 'barrel' | 'core' | 'target' | 'none' =
      wallCell ? 'wall' : 'none';
    let hitTank: TankEntity | null = null;
    let hitCrate: SectorMap['crates'][number] | null = null;
    let hitBarrel: (typeof this.barrels)[number] | null = null;
    let hitCore: (typeof this.sectorObjective.cores)[number] | null = null;
    let hitDummy: SectorMap['targets'][number] | null = null;

    const checkRayHit = (px: number, py: number, rad: number): number | null => {
      const vx = px - sx;
      const vy = py - sy;
      const proj = vx * dx + vy * dy;
      if (proj < 0 || proj > bestDist) return null;
      const perp = Math.abs(vx * -dy + vy * dx);
      return perp <= rad ? proj : null;
    };

    for (const other of this.tanks) {
      if (!other.alive || other.downed || other.falling || other.dying || other.id === tank.id) continue;
      if (!this.isVersusMode() && this.isAlliedTeam(other) === this.isAlliedTeam(tank)) continue;
      const d = checkRayHit(other.x, other.y, other.radius + 5);
      if (d !== null) {
        bestDist = d;
        hitKind = 'tank';
        hitTank = other;
      }
    }

    if (tank.isPlayer && !this.sectorObjective.done && this.sectorObjective.kind === 'destroy_cores') {
      for (const core of this.sectorObjective.cores) {
        if (!core.alive) continue;
        const d = checkRayHit(core.x, core.y, 19);
        if (d !== null) {
          bestDist = d;
          hitKind = 'core';
          hitCore = core;
        }
      }
    }

    for (const b of this.barrels) {
      if (!b.alive) continue;
      const d = checkRayHit(b.x, b.y, 14);
      if (d !== null) {
        bestDist = d;
        hitKind = 'barrel';
        hitBarrel = b;
      }
    }

    for (const cr of this.map.crates) {
      if (!cr.alive) continue;
      const d = checkRayHit(cr.x, cr.y, 14);
      if (d !== null) {
        bestDist = d;
        hitKind = 'crate';
        hitCrate = cr;
      }
    }

    for (const tg of this.map.targets) {
      if (!tg.alive) continue;
      const d = checkRayHit(tg.x, tg.y, 14);
      if (d !== null) {
        bestDist = d;
        hitKind = 'target';
        hitDummy = tg;
      }
    }

    const endX = sx + dx * bestDist;
    const endY = sy + dy * bestDist;
    this.activeLaserBeams.push({
      ownerId: tank.id,
      x1: sx,
      y1: sy - tank.z * 0.72,
      x2: endX,
      y2: endY - tank.z * 0.72,
      heat,
      color: heat >= 0.7 ? '#F43F5E' : '#FB7185',
    });

    if (tank.laserTickCooldown <= 0) {
      tank.laserTickCooldown = 0.11 / (turboMult * rapidPerk);
      soundEngine.playLaserTick(heat);
      const heavyPerk = tank.isPlayer && this.hasPerk('heavy_shells') ? 1.2 : 1;
      const tickDmg = Math.max(4, Math.round(tank.damage * (1 + heat * 0.55) * heavyPerk));

      if (tank.isPlayer && !tank.isBot) {
        this.getOrCreateMatchStats(tank.id).shotsFired++;
      }

      if (hitKind === 'tank' && hitTank) {
        if (tank.isPlayer && !tank.isBot) {
          this.getOrCreateMatchStats(tank.id).shotsHit++;
        }
        const dirHit = resolveDirectionalHit({
          hitVx: dx,
          hitVy: dy,
          targetBodyAngle: hitTank.bodyAngle,
          flankOptics: Boolean(tank.isPlayer && tank.passiveModule === 'flank_optics'),
        });
        const wpLaser =
          hitTank.enemyTier === 'boss'
            ? this.resolveBossWeakpointHit(hitTank, dx, dy, endX, endY)
            : null;
        const critScale =
          (dirHit.zone !== 'front' ? dirHit.multiplier + this.doctrineMods.critMultBonus : 1) *
          (wpLaser?.isExposedHit ? wpLaser.multiplier : 1);
        this.applyDamage(
          hitTank,
          Math.max(4, Math.round(tickDmg * critScale)),
          tank.id,
          dx,
          dy,
          dirHit.zone !== 'front' || Boolean(wpLaser?.isExposedHit),
          'laser',
          true
        );
        if (tank.isPlayer && tank.passiveModule === 'cryo_core' && !hitTank.isPlayer) {
          hitTank.slowTimer = Math.max(hitTank.slowTimer ?? 0, 1.5);
        }
      } else if (hitKind === 'core' && hitCore) {
        hitCore.hp = Math.max(0, hitCore.hp - tickDmg);
        hitCore.flash = 0.1;
        if (hitCore.hp <= 0) {
          hitCore.alive = false;
          soundEngine.playExplosion(true);
          this.score += 200;
          this.particles.spawnTankExplosion(hitCore.x, hitCore.y, 4, ['#38BDF8', '#FDE047', '#FFFFFF'], true);
          if (this.sectorObjective.cores.every((c) => !c.alive)) {
            this.sectorObjective.done = true;
            this.objectivesDone++;
            this.callbacks.onContractProgress?.('objectives', 1);
            soundEngine.playAchievement();
            this.emitHudSnapshot();
          }
        }
      } else if (hitKind === 'barrel' && hitBarrel) {
        hitBarrel.hp -= tickDmg;
        hitBarrel.flash = 0.1;
        if (hitBarrel.hp <= 0) {
          this.detonateBarrel(hitBarrel, tank.id);
        }
      } else if (hitKind === 'crate' && hitCrate) {
        hitCrate.hp -= tickDmg;
        if (hitCrate.hp <= 0) {
          this.destroyCrate(hitCrate, tank.id, tank.isPlayer);
        }
      } else if (hitKind === 'target' && hitDummy) {
        hitDummy.hp -= tickDmg;
        this.particles.spawnFloatingText(hitDummy.x, hitDummy.y, 12, `-${tickDmg}`, '#FB7185', { fontSize: 8 });
        if (hitDummy.hp <= 0) {
          hitDummy.alive = false;
          hitDummy.respawnTimer = 3.0;
          this.particles.spawnTankExplosion(hitDummy.x, hitDummy.y, 4, ['#F43F5E', '#FFFFFF'], false);
        }
      } else if (hitKind === 'wall' && wallCell) {
        this.damageBunkerAtCell(wallCell.col, wallCell.row, Math.max(8, Math.round(tickDmg * 0.9)), tank.isPlayer);
      }

      if (hitKind !== 'none') {
        this.particles.spawnImpactDebris(endX, endY, tank.z + 6, -dx, -dy, '#FDA4AF', 2);
      }
    }
  }

  private damageConvoy(damage: number): void {
    if (!this.convoy || !this.convoy.alive || this.convoy.extracted) return;
    this.convoy.hp = Math.max(0, this.convoy.hp - damage);
    this.convoy.flash = 0.15;
    soundEngine.playHit(false);
    this.particles.spawnFloatingText(
      this.convoy.x,
      this.convoy.y,
      16,
      `-${damage}`,
      '#FB7185',
      { fontSize: 8, duration: 0.7 }
    );
    if (this.convoy.hp <= 0) {
      this.convoy.alive = false;
      this.convoy.failed = true;
      this.convoy.active = false;
      this.sectorObjective.done = true;
      soundEngine.playExplosion(true);
      this.particles.spawnTankExplosion(
        this.convoy.x,
        this.convoy.y,
        4,
        ['#FB7185', '#F97316', '#94A3B8'],
        true
      );
      this.particles.spawnFloatingText(
        this.convoy.x,
        this.convoy.y,
        24,
        'CONVOY DESTRUIDO · ELIMINA HOSTILES',
        '#FB7185',
        { fontSize: 9, isCritical: true, duration: 1.8 }
      );
      this.emitHudSnapshot();
    }
  }

  private damageFobSiege(damage: number): void {
    if (!this.fobSiege || !this.fobSiege.active || this.sectorObjective.done) return;
    this.fobSiege.hp = Math.max(0, this.fobSiege.hp - damage);
    this.fobSiege.flash = 0.16;
    this.fobSiege.underAttackTimer = 2.6;
    this.particles.spawnFloatingText(
      this.fobSiege.x,
      this.fobSiege.y,
      20,
      `-${damage}`,
      '#FB7185',
      { fontSize: 8 }
    );
    if (this.fobSiege.hp <= 0) {
      this.fobSiege.active = false;
      this.ended = true;
      soundEngine.playExplosion(true);
      this.particles.spawnTankExplosion(
        this.fobSiege.x,
        this.fobSiege.y,
        6,
        ['#FB7185', '#F97316', '#94A3B8'],
        true
      );
      this.triggerRadioCallout(
        'MANDO · CRÍTICO',
        'Base aliada destruida. Misión fallida.',
        'alert',
        'Mando a todas las unidades, la base avanzada ha caído. Retirada inmediata.',
        'high',
        'alert'
      );
      this.emitHudSnapshot();
      this.callbacks.onGameOver({
        victory: false,
        score: this.score,
        sector: this.sector,
        kills: this.totalSessionKills,
        scrapEarned: this.sessionScrapEarned,
        bestCombo: this.maxSessionCombo,
        matchSummary: this.buildMatchSummary(),
      });
    }
  }

  private pushWallDebris(cx: number, cy: number, count: number, allowRebar: boolean): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 3 + Math.random() * (TILE_SIZE * 0.42);
      const kind: 'concrete' | 'rebar' =
        allowRebar && i % 2 === 1 ? 'rebar' : 'concrete';
      this.wallDebris.push({
        id: this.nextEntityId++,
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist,
        angle: Math.random() * Math.PI * 2,
        scale: kind === 'rebar' ? 0.75 + Math.random() * 0.35 : 0.7 + Math.random() * 0.55,
        kind,
      });
      if (this.wallDebris.length > 96) {
        this.wallDebris.shift();
      }
    }
  }

  private damageBunkerAtCell(c: number, r: number, damage: number, fromPlayer = false): boolean {
    if (r <= 0 || r >= this.map.rows - 1 || c <= 0 || c >= this.map.cols - 1) {
      return false;
    }
    if (this.map.tiles[r]?.[c] !== 'bunker') return false;
    if (!this.map.bunkerHp) this.map.bunkerHp = {};
    const key = `${c},${r}`;
    const curHp = this.map.bunkerHp[key] ?? BUNKER_MAX_HP;
    const effDmg = fromPlayer ? Math.round(damage * this.doctrineMods.wallDmgMult) : damage;
    const nextHp = curHp - effDmg;
    const cx = this.map.offsetX + c * TILE_SIZE + TILE_SIZE / 2;
    const cy = this.map.offsetY + r * TILE_SIZE + TILE_SIZE / 2;
    if (nextHp > 0) {
      this.map.bunkerHp[key] = nextHp;
      const stage1Cut = BUNKER_MAX_HP * 0.66;
      const stage2Cut = BUNKER_MAX_HP * 0.33;
      if (curHp >= stage1Cut && nextHp < stage1Cut) {
        this.pushWallDebris(cx, cy, 1, false);
        refreshStaticSectorCanvas(this.map);
      } else if (curHp >= stage2Cut && nextHp < stage2Cut) {
        this.pushWallDebris(cx, cy, 2, true);
        refreshStaticSectorCanvas(this.map);
      }
      this.particles.spawnImpactDebris(cx, cy, 8, 0, -1, '#94A3B8', 5);
      this.enqueue3DEffect({
        kind: 'rubble',
        x: cx,
        y: cy,
        z: 10,
        radius: 14,
        color: '#94A3B8',
        rubbleMat: 'bunker_chip',
      });
      return false;
    }
    this.map.tiles[r][c] = 'floor';
    delete this.map.bunkerHp[key];
    refreshStaticSectorCanvas(this.map);
    this.refreshRadarGeometry();
    soundEngine.playCrateBreak();
    this.particles.addWallRubble(cx, cy);
    this.pushWallDebris(cx, cy, 3, true);
    this.particles.spawnImpactDebris(cx, cy, 8, 0, -1, '#CBD5E1', 12);
    this.enqueue3DEffect({
      kind: 'rubble',
      x: cx,
      y: cy,
      z: 12,
      radius: 26,
      color: '#CBD5E1',
      rubbleMat: 'bunker',
    });
    this.particles.spawnFloatingText(cx, cy, 18, '+20 BRECHA', '#38BDF8', {
      fontSize: 8,
      duration: 0.9,
    });
    this.score += 20;
    return true;
  }

  private damageBunkerArea(wx: number, wy: number, radius: number, damage: number, fromPlayer = false): void {
    const minC = Math.max(1, Math.floor((wx - radius - this.map.offsetX) / TILE_SIZE));
    const maxC = Math.min(this.map.cols - 2, Math.floor((wx + radius - this.map.offsetX) / TILE_SIZE));
    const minR = Math.max(1, Math.floor((wy - radius - this.map.offsetY) / TILE_SIZE));
    const maxR = Math.min(this.map.rows - 2, Math.floor((wy + radius - this.map.offsetY) / TILE_SIZE));
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        if (this.map.tiles[r]?.[c] !== 'bunker') continue;
        const cx = this.map.offsetX + c * TILE_SIZE + TILE_SIZE / 2;
        const cy = this.map.offsetY + r * TILE_SIZE + TILE_SIZE / 2;
        if (Math.hypot(cx - wx, cy - wy) <= radius + TILE_SIZE * 0.45) {
          this.damageBunkerAtCell(c, r, damage, fromPlayer);
        }
      }
    }
  }

  private detonateExplosion(
    x: number,
    y: number,
    radius: number,
    damage: number,
    callerId: number | null,
    weapon: KillFeedWeapon,
    harmfulToAll = false
  ): void {
    soundEngine.playExplosion(radius >= 70);
    this.postProcessor.triggerImpact(radius >= 70 ? 'explosion' : 'heavy', 0, 1);
    this.enqueue3DEffect({
      kind: 'explosion',
      x,
      y,
      z: 4,
      radius,
      color: weapon === 'mine' ? '#38BDF8' : weapon === 'napalm' ? '#F97316' : '#FACC15',
      big: radius >= 68,
      crater: radius >= 48,
    });
    hapticsEngine.trigger('tank_explosion', null);
    this.particles.spawnTankExplosion(
      x,
      y,
      4,
      weapon === 'mine'
        ? ['#38BDF8', '#FACC15', '#E0F2FE', '#475569']
        : weapon === 'napalm'
          ? ['#F97316', '#FDE047', '#EF4444', '#7C2D12']
          : ['#EF4444', '#F97316', '#FDE047', '#475569'],
      radius >= 68
    );
    if (radius >= 48) {
      this.particles.addCrater(x, y, radius >= 68, Math.min(24, Math.max(11, Math.round(radius * 0.28))));
      this.particles.spawnImpactDebris(x, y, 8, 0, -1, '#FDE047', radius >= 68 ? 11 : 6);
      this.particles.spawnSmokePuff(x, y, 10);
    }
    this.disturbVegetation(x, y, 0, 0, Math.max(85, radius * 1.65), 1.35, true);
    const expCol = Math.floor((x - this.map.offsetX) / TILE_SIZE);
    const expRow = Math.floor((y - this.map.offsetY) / TILE_SIZE);
    if (this.map.tiles[expRow]?.[expCol] === 'water') {
      this.particles.spawnWaterRipple(x, y, 0, 10);
    }

    const caller = callerId !== null ? this.tanks.find((t) => t.id === callerId) : undefined;
    for (const tank of this.tanks) {
      if (!tank.alive || tank.downed || tank.dying) continue;
      if (!harmfulToAll) {
        if (!this.isVersusMode() && caller && caller.isPlayer === tank.isPlayer) continue;
        if (this.isVersusMode() && tank.id === callerId) continue;
      }
      const dist = Math.hypot(tank.x - x, tank.y - y);
      if (dist <= radius + tank.radius) {
        const falloff = dist <= radius * 0.45 ? 1 : 0.72;
        const wpBlast =
          tank.enemyTier === 'boss'
            ? this.resolveBossWeakpointHit(tank, tank.x - x, tank.y - y, x, y)
            : null;
        const dmg = Math.max(10, Math.round(damage * falloff * (wpBlast?.isExposedHit ? wpBlast.multiplier : 1)));
        this.applyDamage(tank, dmg, callerId, tank.x - x, tank.y - y, true, weapon, true);
      }
    }

    for (const cr of this.map.crates) {
      if (!cr.alive) continue;
      if (Math.hypot(cr.x - x, cr.y - y) <= radius + 10) {
        cr.hp -= damage;
        if (cr.hp <= 0) {
          this.destroyCrate(cr, callerId, true);
        }
      }
    }

    for (const tg of this.map.targets) {
      if (!tg.alive) continue;
      if (Math.hypot(tg.x - x, tg.y - y) <= radius + 12) {
        tg.hp -= damage;
        this.particles.spawnFloatingText(tg.x, tg.y, 12, `-${damage}!`, '#FB923C', {
          fontSize: 9,
          isCritical: true,
        });
        if (tg.hp <= 0) {
          tg.alive = false;
          tg.respawnTimer = 3.0;
          this.particles.spawnFloatingText(tg.x, tg.y, 18, '+100', '#34D399', {
            fontSize: 9,
            isCritical: true,
          });
          this.particles.spawnTankExplosion(tg.x, tg.y, 4, ['#EF4444', '#FFFFFF', '#94A3B8'], false);
        }
      }
    }

    this.damageBunkerArea(x, y, radius * 0.9, Math.max(30, Math.round(damage * 0.95)), Boolean(caller?.isPlayer));
    if (this.convoy && this.convoy.alive && !this.convoy.extracted && (harmfulToAll || !caller?.isPlayer)) {
      if (Math.hypot(this.convoy.x - x, this.convoy.y - y) <= radius + 16) {
        this.damageConvoy(Math.max(10, Math.round(damage * 0.55)));
      }
    }
    if (this.fobSiege && this.fobSiege.active && !this.sectorObjective.done && (harmfulToAll || !caller?.isPlayer)) {
      if (Math.hypot(this.fobSiege.x - x, this.fobSiege.y - y) <= radius + 22) {
        this.damageFobSiege(Math.max(12, Math.round(damage * 0.55)));
      }
    }
  }

  private destroyCrate(
    cr: SectorMap['crates'][number],
    attackerId: number | null,
    awardPlayerPts: boolean
  ): void {
    if (!cr.alive) return;
    cr.alive = false;
    cr.respawnTimer = 4.0;
    if (cr.kind === 'explosive') {
      const attacker = attackerId !== null ? this.tanks.find((t) => t.id === attackerId) : undefined;
      if (attacker?.isPlayer || awardPlayerPts) {
        this.score += 55;
      }
      this.particles.spawnFloatingText(cr.x, cr.y, 18, '¡BARRIL!', '#F97316', {
        fontSize: 9,
        isCritical: true,
        duration: 1.0,
      });
      this.detonateExplosion(cr.x, cr.y, 82, 54, attackerId, 'barrel', true);
      return;
    }

    soundEngine.playCrateBreak();
    const cratePts = cr.kind === 'steel' ? 40 : 25;
    if (awardPlayerPts) {
      this.score += cratePts;
    }
    this.particles.spawnFloatingText(cr.x, cr.y, 16, `+${cratePts}`, '#34D399', {
      fontSize: 9,
      isCritical: true,
      duration: 1.05,
    });
    this.particles.spawnImpactDebris(
      cr.x,
      cr.y,
      6,
      0,
      -1,
      cr.kind === 'steel' ? '#CBD5E1' : '#F59E0B',
      12
    );
    this.enqueue3DEffect({
      kind: 'rubble',
      x: cr.x,
      y: cr.y,
      z: 8,
      radius: 20,
      color: cr.kind === 'steel' ? '#CBD5E1' : '#F59E0B',
      rubbleMat: cr.kind === 'steel' ? 'steel_crate' : 'wood_crate',
    });
    this.spawnCrateDrop(cr.x, cr.y);
  }

  private updateMines(dt: number): void {
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const m = this.mines[i];
      m.life -= dt;
      if (m.life <= 0) {
        this.mines.splice(i, 1);
        continue;
      }
      if (m.armTimer > 0) {
        m.armTimer -= dt;
        continue;
      }
      const triggeredBy = this.tanks.find((t) => {
        if (!t.alive || t.downed || t.falling || t.dying) return false;
        if (t.z > 14) return false;
        if (!this.isVersusMode() && this.isAlliedTeam(t) === m.fromPlayer) return false;
        if (this.isVersusMode() && t.id === m.ownerId) return false;
        return Math.hypot(t.x - m.x, t.y - m.y) <= t.radius + 12;
      });
      if (triggeredBy) {
        this.mines.splice(i, 1);
        this.detonateExplosion(m.x, m.y, m.radius, m.damage, m.ownerId, 'mine', false);
      }
    }
  }

  private disturbVegetation(
    wx: number,
    wy: number,
    dirX: number,
    dirY: number,
    radius: number,
    strength = 1,
    radialBlast = false
  ): void {
    const props = this.map.props;
    if (!props || props.length === 0) return;
    const radSq = radius * radius;
    for (const prop of props) {
      if (prop.kind !== 'bush' && prop.kind !== 'reed' && prop.kind !== 'tree_sway') continue;
      const dx = prop.x - wx;
      const dy = prop.y - wy;
      const distSq = dx * dx + dy * dy;
      if (distSq > radSq) continue;
      const dist = Math.max(1, Math.sqrt(distSq));
      const falloff = 1 - dist / radius;
      const pushMag = (prop.kind === 'tree_sway' ? 58 : 88) * strength * falloff;
      const px = radialBlast ? dx / dist : dirX * 0.72 + (dx / dist) * 0.48;
      const py = radialBlast ? dy / dist : dirY * 0.72 + (dy / dist) * 0.48;
      prop.velX = (prop.velX ?? 0) + px * pushMag;
      prop.velY = (prop.velY ?? 0) + py * pushMag;
      prop.rustle = Math.min(1, (prop.rustle ?? 0) + Math.min(0.95, falloff * strength));

      if ((prop.burstCooldown ?? 0) <= 0 && falloff > 0.28) {
        const count = prop.kind === 'tree_sway' ? 5 : 3;
        this.particles.spawnLeafBurst(
          prop.x,
          prop.y - (prop.kind === 'tree_sway' ? 8 : 2),
          prop.kind === 'tree_sway' ? 12 : 4,
          this.map.biome,
          radialBlast ? count + 2 : count,
          px,
          py
        );
        prop.burstCooldown = radialBlast ? 0.35 : 0.42;
      }
    }
  }

  private updateVegetation(dt: number): void {
    const props = this.map.props;
    if (!props || props.length === 0) return;
    const stiffness = 62;
    const damping = 5.4;

    for (const prop of props) {
      if (prop.kind !== 'bush' && prop.kind !== 'reed' && prop.kind !== 'tree_sway') continue;
      if ((prop.burstCooldown ?? 0) > 0) {
        prop.burstCooldown = Math.max(0, (prop.burstCooldown ?? 0) - dt);
      }

      const bx = prop.bendX ?? 0;
      const by = prop.bendY ?? 0;
      let vx = prop.velX ?? 0;
      let vy = prop.velY ?? 0;
      let rustle = prop.rustle ?? 0;

      // Damped harmonic spring pulls foliage back to neutral
      vx += (-bx * stiffness - vx * damping) * dt;
      vy += (-by * stiffness - vy * damping) * dt;
      let nbx = bx + vx * dt;
      let nby = by + vy * dt;

      // Clamp max bend so trees/bushes never detach from their trunks
      const maxBend = prop.kind === 'tree_sway' ? 9 : 11;
      const mag = Math.hypot(nbx, nby);
      if (mag > maxBend) {
        nbx = (nbx / mag) * maxBend;
        nby = (nby / mag) * maxBend;
      }
      if (Math.abs(nbx) < 0.03 && Math.abs(vx) < 0.1) {
        nbx = 0;
        vx = 0;
      }
      if (Math.abs(nby) < 0.03 && Math.abs(vy) < 0.1) {
        nby = 0;
        vy = 0;
      }
      rustle = Math.max(0, rustle - dt * 1.9);

      prop.bendX = nbx;
      prop.bendY = nby;
      prop.velX = vx;
      prop.velY = vy;
      prop.rustle = rustle;
    }

    // Tanks brushing through or past vegetation
    for (const tank of this.tanks) {
      if (!tank.alive || tank.falling || tank.dying) continue;
      const speed = Math.hypot(tank.vx, tank.vy);
      if (speed < 18) continue;
      const nx = tank.vx / speed;
      const ny = tank.vy / speed;
      this.disturbVegetation(
        tank.x,
        tank.y,
        nx,
        ny,
        tank.radius + 20,
        Math.min(0.65, (speed / 220) * dt * 14),
        false
      );
    }

    // Low-flying projectiles whipping foliage as they pass
    for (const p of this.projectiles) {
      if (p.z > 22) continue;
      const speed = Math.hypot(p.vx, p.vy);
      if (speed < 10) continue;
      this.disturbVegetation(
        p.x,
        p.y,
        p.vx / speed,
        p.vy / speed,
        24,
        Math.min(0.32, dt * 12),
        false
      );
    }
  }



  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.isMortar) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vz = (p.vz ?? 0) - GRAVITY * 0.72 * this.mutatorMults.gravityMult * dt;
        p.z += p.vz * dt;
        if (Math.random() < Math.min(0.75, dt * 32)) {
          this.particles.spawnSmokePuff(p.x, p.y, Math.max(4, p.z), 'rgba(251, 146, 60, 0.5)');
        }
        if (p.z <= 0 && p.vz <= 0) {
          this.projectiles.splice(i, 1);
          this.detonateExplosion(
            p.x,
            p.y,
            p.blastRadius ?? 58,
            p.damage,
            p.ownerId,
            'mortar',
            false
          );
        }
        continue;
      }

      if (p.isHoming) {
        let bestTarget: { x: number; y: number } | null = null;
        let bestDist = 460;
        for (const t of this.tanks) {
          if (!t.alive || t.downed || t.dying || t.id === p.ownerId) continue;
          if (!this.isVersusMode() && this.isAlliedTeam(t) === p.fromPlayer) continue;
          const d = Math.hypot(t.x - p.x, t.y - p.y);
          if (d < bestDist) {
            bestDist = d;
            bestTarget = { x: t.x, y: t.y };
          }
        }
        if (!bestTarget && (this.mode === 'tutorial' || this.mode === 'proving_grounds')) {
          for (const tg of this.map.targets) {
            if (!tg.alive) continue;
            const d = Math.hypot(tg.x - p.x, tg.y - p.y);
            if (d < bestDist) {
              bestDist = d;
              bestTarget = { x: tg.x, y: tg.y };
            }
          }
        }
        if (bestTarget) {
          const curAng = Math.atan2(p.vy, p.vx);
          const wantAng = Math.atan2(bestTarget.y - p.y, bestTarget.x - p.x);
          const nextAng = lerpAngle(curAng, wantAng, 5.4 * dt);
          const spd = Math.hypot(p.vx, p.vy) || 295;
          p.vx = Math.cos(nextAng) * spd;
          p.vy = Math.sin(nextAng) * spd;
        }
      }

      const nextX = p.x + p.vx * dt;
      const nextY = p.y + p.vy * dt;
      if (Math.random() < Math.min(0.6, dt * 28)) {
        this.particles.spawnShotTracer(p.x, p.y, p.z, p.vx, p.vy, p.color);
      }
      if (
        this.map.openBorders &&
        (nextX < this.map.offsetX ||
          nextX >= this.map.offsetX + this.map.cols * TILE_SIZE ||
          nextY < this.map.offsetY ||
          nextY >= this.map.offsetY + this.map.rows * TILE_SIZE)
      ) {
        this.projectiles.splice(i, 1);
        continue;
      }
      let hitWall = false;
      let hitNormalX = 0;
      let hitNormalY = 0;
      let hitCellX: { col: number; row: number } | null = null;
      let hitCellY: { col: number; row: number } | null = null;

      // Check tile wall/bunker collision
      if (this.isProjectileWall(nextX, p.y, p.z)) {
        hitWall = true;
        hitNormalX = -Math.sign(p.vx);
        hitCellX = {
          col: Math.floor((nextX - this.map.offsetX) / TILE_SIZE),
          row: Math.floor((p.y - this.map.offsetY) / TILE_SIZE),
        };
        p.vx = -p.vx;
      } else {
        p.x = nextX;
      }

      if (this.isProjectileWall(p.x, nextY, p.z)) {
        hitWall = true;
        hitNormalY = -Math.sign(p.vy);
        hitCellY = {
          col: Math.floor((p.x - this.map.offsetX) / TILE_SIZE),
          row: Math.floor((nextY - this.map.offsetY) / TILE_SIZE),
        };
        p.vy = -p.vy;
      } else {
        p.y = nextY;
      }

      if (hitWall) {
        const wallDamage = p.weapon === 'railgun' ? 45 : Math.max(10, Math.round(p.damage * 0.7));
        if (hitCellX) this.damageBunkerAtCell(hitCellX.col, hitCellX.row, wallDamage, p.fromPlayer);
        if (hitCellY && (!hitCellX || hitCellY.col !== hitCellX.col || hitCellY.row !== hitCellX.row)) {
          this.damageBunkerAtCell(hitCellY.col, hitCellY.row, wallDamage, p.fromPlayer);
        }
        if (p.isHoming) {
          this.detonateExplosion(p.x, p.y, p.blastRadius ?? 68, p.damage, p.ownerId, 'missile', false);
          this.projectiles.splice(i, 1);
          continue;
        }
        if (p.bouncesLeft > 0) {
          p.bouncesLeft--;
          p.bouncedOnce = true;
          soundEngine.playRicochet();
          this.postProcessor.triggerImpact('light', hitNormalX, hitNormalY);
          if (p.fromPlayer) {
            const owner = this.tanks.find((t) => t.id === p.ownerId);
            if (owner && !owner.isBot) {
              hapticsEngine.trigger('ricochet', this.getGamepadIdx(owner));
            }
          }
          this.particles.spawnRicochet(p.x, p.y, p.z, hitNormalX, hitNormalY);
          this.particles.spawnProjectileImpact(p.x, p.y, p.z, hitNormalX, hitNormalY, 'steel');
          this.enqueue3DEffect({
            kind: 'ricochet',
            x: p.x,
            y: p.y,
            z: p.z,
            radius: 10,
            color: p.color || '#FEF08A',
            dirX: hitNormalX,
            dirY: hitNormalY,
            big: Boolean(p.isCharged || p.damage >= 28),
          });
        } else {
          if (p.damage >= 26) {
            const prox = this.getCameraProximityFactor(p.x, p.y);
            if (prox > 0.35) {
              this.postProcessor.triggerImpact('light', hitNormalX, hitNormalY);
            }
          }
          this.particles.spawnImpactDebris(p.x, p.y, p.z, hitNormalX, hitNormalY, '#94A3B8', 5);
          this.particles.spawnProjectileImpact(p.x, p.y, p.z, hitNormalX, hitNormalY, 'steel');
          this.enqueue3DEffect({
            kind: 'ricochet',
            x: p.x,
            y: p.y,
            z: p.z,
            radius: 6,
            color: '#FDBA74',
            dirX: hitNormalX,
            dirY: hitNormalY,
          });
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Check crates & explosive barrels
      let destroyedProj = false;
      for (const cr of this.map.crates) {
        if (!cr.alive) continue;
        if (p.hitIds && p.hitIds.has(10000 + cr.id)) continue;
        if (Math.abs(p.x - cr.x) < 12 + p.radius && Math.abs(p.y - cr.y) < 12 + p.radius && p.z < 18) {
          if (p.hitIds) p.hitIds.add(10000 + cr.id);
          cr.hp -= p.damage;
          this.particles.spawnFloatingText(
            cr.x,
            cr.y,
            10,
            `-${p.damage}`,
            cr.kind === 'steel' ? '#CBD5E1' : '#FCD34D',
            { fontSize: 8 }
          );
          this.particles.spawnImpactDebris(
            p.x,
            p.y,
            p.z,
            -Math.sign(p.vx),
            -Math.sign(p.vy),
            cr.kind === 'steel' ? '#94A3B8' : '#D97706',
            6
          );
          this.particles.spawnProjectileImpact(
            p.x,
            p.y,
            p.z,
            -Math.sign(p.vx),
            -Math.sign(p.vy),
            cr.kind === 'steel' ? 'steel' : 'fire'
          );
          if (cr.hp <= 0) {
            this.postProcessor.triggerImpact('medium', p.vx, p.vy);
            if (p.fromPlayer) {
              const owner = this.tanks.find((t) => t.id === p.ownerId);
              if (owner && !owner.isBot) {
                hapticsEngine.trigger('light_hit', this.getGamepadIdx(owner));
              }
            }
            this.destroyCrate(cr, p.ownerId, p.fromPlayer);
          }
          if (p.pierceLeft && p.pierceLeft > 1) {
            p.pierceLeft--;
          } else {
            destroyedProj = true;
            break;
          }
        }
      }
      if (destroyedProj) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Explosive arena barrels
      let hitBarrel = false;
      for (const b of this.barrels) {
        if (!b.alive) continue;
        if (Math.hypot(p.x - b.x, p.y - b.y) < 13 + p.radius && p.z < 20) {
          b.hp -= p.damage;
          b.flash = 0.12;
          this.particles.spawnImpactDebris(p.x, p.y, p.z, -Math.sign(p.vx), -Math.sign(p.vy), '#F97316', 5);
          if (b.hp <= 0) {
            this.detonateBarrel(b, p.ownerId);
          }
          if (!(p.pierceLeft && p.pierceLeft > 1)) {
            destroyedProj = true;
          }
          hitBarrel = true;
          break;
        }
      }
      if (hitBarrel && destroyedProj) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Proving Grounds / Tutorial Target Dummies
      for (const tg of this.map.targets) {
        if (!tg.alive) continue;
        if (p.hitIds && p.hitIds.has(20000 + tg.id)) continue;
        if (Math.hypot(p.x - tg.x, p.y - tg.y) < 13 + p.radius) {
          if (p.hitIds) p.hitIds.add(20000 + tg.id);
          if (p.isHoming) {
            this.detonateExplosion(p.x, p.y, p.blastRadius ?? 68, p.damage, p.ownerId, 'missile', false);
            destroyedProj = true;
            break;
          }
          const dirTarget = resolveDirectionalHit({
            hitVx: p.vx,
            hitVy: p.vy,
            targetBodyAngle: Math.PI,
          });
          const tutorialFlank = this.mode === 'tutorial' && (dirTarget.zone !== 'front' || p.bouncedOnce);
          if (tutorialFlank) {
            this.tutorialFlankCrits++;
            soundEngine.playFlankCrit(dirTarget.zone === 'rear');
            this.particles.spawnFloatingText(tg.x, tg.y, 18, '¡FLANCO!', '#FACC15', {
              fontSize: 9,
              isCritical: true,
              duration: 0.9,
            });
          }
          tg.hp -= p.damage;
          this.particles.spawnFloatingText(
            tg.x,
            tg.y,
            10,
            `-${p.damage}`,
            p.bouncedOnce || tutorialFlank ? '#FB923C' : '#FDE047',
            { fontSize: p.bouncedOnce ? 9 : 8, isCritical: p.bouncedOnce || tutorialFlank }
          );
          this.particles.spawnImpactDebris(p.x, p.y, p.z, -Math.sign(p.vx), -Math.sign(p.vy), '#EF4444', 5);
          this.particles.spawnProjectileImpact(p.x, p.y, p.z, -Math.sign(p.vx), -Math.sign(p.vy), 'fire');
          if (tg.hp <= 0) {
            tg.alive = false;
            tg.respawnTimer = 3.0;
            soundEngine.playExplosion(false);
            this.postProcessor.triggerImpact('explosion', p.vx, p.vy);
            hapticsEngine.trigger('tank_explosion', null);
            this.particles.spawnFloatingText(tg.x, tg.y, 16, '+100', '#34D399', {
              fontSize: 9,
              isCritical: true,
            });
            this.particles.spawnTankExplosion(tg.x, tg.y, 4, ['#EF4444', '#FFFFFF', '#94A3B8'], false);
          } else {
            if (p.isHighEnergy || p.bouncedOnce || p.damage >= 28) {
              soundEngine.playHighEnergyImpact(
                p.isHighEnergy || p.bouncedOnce ? 'plasma_crit' : 'kinetic_heavy',
                0.75
              );
            } else {
              soundEngine.playHit(false);
            }
            this.postProcessor.triggerImpact('light', p.vx, p.vy);
          }
          if (p.pierceLeft && p.pierceLeft > 1) {
            p.pierceLeft--;
          } else {
            destroyedProj = true;
            break;
          }
        }
      }
      if (destroyedProj) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Objective core hits
      if (p.fromPlayer && !this.sectorObjective.done && this.sectorObjective.kind === 'destroy_cores') {
        let hitCore = false;
        for (const core of this.sectorObjective.cores) {
          if (!core.alive) continue;
          if (Math.hypot(p.x - core.x, p.y - core.y) < 18 + p.radius) {
            core.hp = Math.max(0, core.hp - p.damage);
            core.flash = 0.14;
            soundEngine.playHit(true);
            this.particles.spawnImpactDebris(core.x, core.y, 8, -Math.sign(p.vx), -Math.sign(p.vy), '#38BDF8', 5);
            if (core.hp <= 0) {
              core.alive = false;
              soundEngine.playExplosion(true);
              this.score += 200;
              this.particles.spawnTankExplosion(core.x, core.y, 4, ['#38BDF8', '#FDE047', '#FFFFFF'], true);
              this.particles.spawnFloatingText(core.x, core.y, 20, 'NÚCLEO DESTRUIDO +200', '#38BDF8', {
                fontSize: 9,
                isCritical: true,
                duration: 1.2,
              });
              if (this.sectorObjective.cores.every((c) => !c.alive)) {
                this.sectorObjective.done = true;
                this.objectivesDone++;
                this.callbacks.onContractProgress?.('objectives', 1);
                soundEngine.playAchievement();
                this.emitHudSnapshot();
              }
            }
            if (!(p.pierceLeft && p.pierceLeft > 1)) {
              destroyedProj = true;
            }
            hitCore = true;
            break;
          }
        }
        if (hitCore && destroyedProj) {
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      // Tank hits (respecting Z height + Heavy Deflector Shield + Scout Dash i-frames!)
      for (const tank of this.tanks) {
        if (!tank.alive || tank.downed || tank.falling || tank.dying) continue;
        if (tank.id === p.ownerId) continue;
        if (!this.isVersusMode() && p.fromPlayer === this.isAlliedTeam(tank)) continue;
        if (p.hitIds && p.hitIds.has(tank.id)) continue;

        const d = Math.hypot(p.x - tank.x, p.y - tank.y);
        if (d < tank.radius + p.radius) {
          if (p.isHoming) {
            this.detonateExplosion(p.x, p.y, p.blastRadius ?? 68, p.damage, p.ownerId, 'missile', false);
            destroyedProj = true;
            break;
          }
          // Scout Dash brief invulnerability
          if (tank.dashTimer > 0) {
            continue;
          }
          // Heavy Deflector Shield reflects projectile back toward shooter!
          if (tank.deflectorTimer > 0 && p.weapon !== 'boss_cannon') {
            p.ownerId = tank.id;
            p.fromPlayer = this.isAlliedTeam(tank);
            p.vx = -p.vx * 1.15;
            p.vy = -p.vy * 1.15;
            p.x += Math.sign(p.vx) * 6;
            p.y += Math.sign(p.vy) * 6;
            p.bouncedOnce = true;
            p.color = '#E879F9';
            p.hitIds = new Set([tank.id]);
            soundEngine.playRicochet();
            this.particles.spawnRicochet(tank.x, tank.y, tank.z + 8, Math.sign(p.vx), Math.sign(p.vy));
            this.enqueue3DEffect({
              kind: 'ricochet',
              x: tank.x,
              y: tank.y,
              z: tank.z + 10,
              radius: tank.radius,
              color: '#E879F9',
              dirX: Math.sign(p.vx),
              dirY: Math.sign(p.vy),
              big: true,
            });
            this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 18, 'REFLEJO', '#E879F9', {
              fontSize: 8,
            });
            break;
          }

          // Z-axis dodge check: jumping lifts tank above low projectiles!
          if (Math.abs(p.z - (tank.z + 6)) > 11) {
            if (tank.isPlayer && (!p.dodgedBy || !p.dodgedBy.has(tank.id))) {
              if (!p.dodgedBy) p.dodgedBy = new Set();
              p.dodgedBy.add(tank.id);
              this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 8, 'ESQUIVA Z', '#38BDF8');
              this.enqueue3DEffect({
                kind: 'dmg_text',
                x: tank.x,
                y: tank.y,
                z: tank.z + 20,
                radius: tank.radius,
                color: '#38BDF8',
                text: 'ESQUIVA Z',
              });
            }
            continue;
          }
          if (p.hitIds) p.hitIds.add(tank.id);
          const ownerTank = this.tanks.find((t) => t.id === p.ownerId);
          const hasFlankOptics = Boolean(ownerTank?.isPlayer && ownerTank.passiveModule === 'flank_optics');
          const dirHit =
            !tank.isPlayer || this.isVersusMode()
              ? resolveDirectionalHit({
                  hitVx: p.vx,
                  hitVy: p.vy,
                  targetBodyAngle: tank.bodyAngle,
                  flankOptics: hasFlankOptics,
                })
              : { zone: 'front' as const, multiplier: 1 };
          const chronoBoost =
            ownerTank?.isPlayer && this.hasPerk('chrono_radar') && dirHit.zone !== 'front' ? 1.25 : 1;
          const doctrineCritMult =
            ownerTank?.isPlayer && dirHit.zone !== 'front' ? dirHit.multiplier + this.doctrineMods.critMultBonus : dirHit.multiplier;
          const bounceMult = p.bouncedOnce
            ? ownerTank?.isPlayer
              ? this.mutatorMults.bounceBonusMult
              : 1.15
            : 1;
          const shieldFrontBlocked =
            !tank.isPlayer &&
            tank.enemyTier === 'shield_bearer' &&
            dirHit.zone === 'front' &&
            !p.isCharged &&
            !p.isMortar &&
            p.z <= tank.z + 12;
          const shieldMitigation = shieldFrontBlocked ? 0.28 : 1;
          const pyroBoost =
            ownerTank?.isPlayer &&
            this.hasPerk('pyro_trails') &&
            !this.isAlliedTeam(tank) &&
            (tank.hp / Math.max(1, tank.maxHp) <= 0.55 || (tank.slowTimer ?? 0) > 0)
              ? 1.22
              : 1;
          const kineticBoost =
            ownerTank?.isPlayer && this.hasPerk('kinetic_bastion') && ownerTank.z > 4 ? 1.2 : 1;
          const cryoBrittleBoost = (tank.cryoTimer ?? 0) > 0 ? 1.25 : 1;
          const bossWpHit =
            tank.enemyTier === 'boss' && !shieldFrontBlocked
              ? this.resolveBossWeakpointHit(tank, p.vx, p.vy, p.x, p.y)
              : null;
          const bossWeakpointExposed = Boolean(bossWpHit?.isExposedHit);
          const bossWeakpointBoost = bossWpHit ? bossWpHit.multiplier : 1;
          const finalDamage = Math.max(
            1,
            Math.round(
              p.damage *
                bounceMult *
                doctrineCritMult *
                chronoBoost *
                shieldMitigation *
                pyroBoost *
                kineticBoost *
                cryoBrittleBoost *
                bossWeakpointBoost
            )
          );
          if (shieldFrontBlocked) {
            soundEngine.playShieldDeflect();
            this.particles.spawnImpactDebris(tank.x, tank.y, tank.z + 8, -p.vx, -p.vy, '#22D3EE', 6);
            this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 20, 'ESCUDO', '#67E8F9', {
              fontSize: 7,
              duration: 0.5,
            });
            this.enqueue3DEffect({
              kind: 'dmg_text',
              x: tank.x,
              y: tank.y,
              z: tank.z + 22,
              radius: tank.radius,
              color: '#67E8F9',
              text: 'ESCUDO',
            });
          } else if (bossWeakpointExposed && bossWpHit) {
            const wpLabel =
              bossWpHit.zone === 'rear'
                ? '¡REACTOR CRÍTICO!'
                : bossWpHit.zone === 'left'
                  ? '¡NÚCLEO IZQ.!'
                  : '¡NÚCLEO DER.!';
            this.enqueue3DEffect({
              kind: 'electric_spark',
              x: p.x,
              y: p.y,
              z: tank.z + 12,
              radius: tank.radius,
              color: '#FACC15',
            });
            this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 28, wpLabel, '#FACC15', {
              fontSize: 9,
              isCritical: true,
              duration: 0.85,
            });
          }
          if (p.weapon === 'rail_salvo') {
            tank.slowTimer = Math.max(tank.slowTimer ?? 0, 1.8);
            this.enqueue3DEffect({
              kind: 'electric_spark',
              x: tank.x,
              y: tank.y,
              z: tank.z + 10,
              radius: tank.radius,
              color: '#38BDF8',
            });
          }
          const isFlankCrit = !shieldFrontBlocked && (dirHit.zone === 'rear' || dirHit.zone === 'flank' || bossWeakpointExposed);
          const hitShield = tank.shield > 0;
          const hitWeapon: KillFeedWeapon = p.bouncedOnce ? 'ricochet' : p.weapon;
          if (ownerTank?.isPlayer && !ownerTank.isBot) {
            const st = this.getOrCreateMatchStats(ownerTank.id);
            st.shotsHit++;
            if (dirHit.zone === 'rear') st.rearCrits++;
            else if (dirHit.zone === 'flank') st.flankCrits++;
            if (isFlankCrit && this.mode !== 'proving_grounds' && this.mode !== 'tutorial') {
              this.callbacks.onContractProgress?.('flank_crits', 1);
            }
          }
          this.applyDamage(
            tank,
            finalDamage,
            p.ownerId,
            p.vx,
            p.vy,
            p.bouncedOnce || isFlankCrit,
            hitWeapon,
            Boolean(p.isHighEnergy || p.isCharged || isFlankCrit)
          );

          if (dirHit.zone === 'rear') {
            soundEngine.playFlankCrit(true);
            const critText = `¡CRIT x${(dirHit.multiplier * chronoBoost).toFixed(2).replace(/\.00$/, '')}!`;
            this.particles.spawnFloatingText(
              tank.x,
              tank.y,
              tank.z + 20,
              critText,
              '#FACC15',
              { fontSize: 9, isCritical: true, duration: 0.9 }
            );
            this.enqueue3DEffect({
              kind: 'dmg_text',
              x: tank.x,
              y: tank.y,
              z: tank.z + 26,
              radius: tank.radius,
              color: '#FACC15',
              text: critText,
              crit: true,
            });
          } else if (dirHit.zone === 'flank') {
            soundEngine.playFlankCrit(false);
            this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 18, 'FLANCO!', '#FB923C', {
              fontSize: 8,
              duration: 0.7,
            });
            this.enqueue3DEffect({
              kind: 'dmg_text',
              x: tank.x,
              y: tank.y,
              z: tank.z + 24,
              radius: tank.radius,
              color: '#FB923C',
              text: '¡FLANCO!',
              crit: true,
            });
          }

          // Cryo Core passive module slows hit enemies
          if (ownerTank?.isPlayer && ownerTank.passiveModule === 'cryo_core' && !tank.isPlayer) {
            tank.slowTimer = 2.4;
          }

          // Chain Spark perk arcs lightning to nearby hostiles
          if (ownerTank?.isPlayer && this.hasPerk('chain_spark') && !this.isAlliedTeam(tank)) {
            const nearby = this.tanks
              .filter(
                (o) =>
                  o.id !== tank.id &&
                  !this.isAlliedTeam(o) &&
                  o.alive &&
                  !o.dying &&
                  Math.hypot(o.x - tank.x, o.y - tank.y) <= 105
              )
              .slice(0, 2);
            for (const o of nearby) {
              this.applyDamage(o, Math.max(6, Math.round(finalDamage * 0.35)), p.ownerId, o.x - tank.x, o.y - tank.y, false, 'electric', true);
              this.particles.spawnImpactDebris(o.x, o.y, o.z + 8, 0, -1, '#38BDF8', 4);
              this.enqueue3DEffect({
                kind: 'electric_spark',
                x: o.x,
                y: o.y,
                z: o.z + 10,
                radius: o.radius,
                color: '#38BDF8',
              });
            }
          }

          // Arc electric turret chains lightning beams to up to 3 nearby hostiles
          if (p.weapon === 'arc') {
            const chainTargets = this.tanks
              .filter(
                (o) =>
                  o.id !== tank.id &&
                  o.id !== p.ownerId &&
                  o.alive &&
                  !o.downed &&
                  !o.dying &&
                  (this.isVersusMode() || this.isAlliedTeam(o) !== p.fromPlayer) &&
                  Math.hypot(o.x - tank.x, o.y - tank.y) <= 135
              )
              .sort((a, b) => Math.hypot(a.x - tank.x, a.y - tank.y) - Math.hypot(b.x - tank.x, b.y - tank.y))
              .slice(0, 3);
            let prevX = tank.x;
            let prevY = tank.y - tank.z * 0.72;
            for (const o of chainTargets) {
              const ox = o.x;
              const oy = o.y - o.z * 0.72;
              this.arcBeams.push({
                x1: prevX,
                y1: prevY,
                x2: ox,
                y2: oy,
                color: '#A78BFA',
                ttl: 0.22,
                maxTtl: 0.22,
              });
              this.applyDamage(
                o,
                Math.max(8, Math.round(finalDamage * 0.65)),
                p.ownerId,
                ox - prevX,
                oy - prevY,
                false,
                'arc',
                true
              );
              this.particles.spawnImpactDebris(o.x, o.y, o.z + 8, 0, -1, '#C4B5FD', 4);
              prevX = ox;
              prevY = oy;
            }
          }

          // Explosive Ammo mutator adds compact splash blast on hit
          if (this.mutatorMults.explosiveAmmo && !p.isMortar) {
            this.particles.spawnTankExplosion(p.x, p.y, 1, ['#F97316', '#FDE047'], false);
            for (const other of this.tanks) {
              if (other.id === tank.id || other.id === p.ownerId || !other.alive || other.downed || other.dying) {
                continue;
              }
              if (!this.isVersusMode() && other.isPlayer === p.fromPlayer) continue;
              if (Math.hypot(other.x - p.x, other.y - p.y) <= 36 + other.radius) {
                this.applyDamage(
                  other,
                  Math.max(4, Math.round(finalDamage * 0.32)),
                  p.ownerId,
                  other.x - p.x,
                  other.y - p.y,
                  false,
                  hitWeapon,
                  false
                );
              }
            }
          }

          this.particles.spawnImpactDebris(
            p.x,
            p.y,
            p.z,
            -Math.sign(p.vx),
            -Math.sign(p.vy),
            dirHit.zone === 'rear' ? '#FACC15' : hitShield ? '#38BDF8' : '#FACC15',
            dirHit.zone === 'rear' ? 9 : 6
          );
          this.particles.spawnProjectileImpact(
            p.x,
            p.y,
            p.z,
            -Math.sign(p.vx),
            -Math.sign(p.vy),
            hitShield ? 'shield' : 'fire'
          );
          if (p.pierceLeft && p.pierceLeft > 1) {
            p.pierceLeft--;
          } else {
            destroyedProj = true;
            break;
          }
        }
      }

      // Enemy projectiles hitting Escort Convoy
      if (!destroyedProj && !p.fromPlayer && this.convoy && this.convoy.alive && !this.convoy.extracted) {
        if (Math.hypot(p.x - this.convoy.x, p.y - this.convoy.y) <= 18 + p.radius) {
          this.damageConvoy(Math.max(6, Math.round(p.damage * 0.72)));
          this.particles.spawnImpactDebris(p.x, p.y, p.z, -Math.sign(p.vx), -Math.sign(p.vy), '#FACC15', 4);
          destroyedProj = true;
        }
      }

      // Enemy projectiles hitting Allied FOB Siege Core
      if (!destroyedProj && !p.fromPlayer && this.fobSiege && this.fobSiege.active && !this.sectorObjective.done) {
        if (Math.hypot(p.x - this.fobSiege.x, p.y - this.fobSiege.y) <= 22 + p.radius) {
          this.damageFobSiege(Math.max(8, Math.round(p.damage * 0.75)));
          this.particles.spawnImpactDebris(p.x, p.y, p.z, -Math.sign(p.vx), -Math.sign(p.vy), '#FB7185', 5);
          destroyedProj = true;
        }
      }

      if (destroyedProj) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private isProjectileWall(x: number, y: number, z: number): boolean {
    const col = Math.floor((x - this.map.offsetX) / TILE_SIZE);
    const row = Math.floor((y - this.map.offsetY) / TILE_SIZE);
    if (row < 0 || row >= this.map.rows || col < 0 || col >= this.map.cols) return true;
    const tile = this.map.tiles[row][col];
    if (tile === 'bunker') return true;
    if (tile === 'elevated' && z < ELEVATED_Z) return true;
    return false;
  }

  private spawnCrateDrop(x: number, y: number): void {
    const roll = Math.random();
    const kind: PickupItem['kind'] =
      roll < 0.45 ? 'scrap' : roll < 0.68 ? 'repair' : roll < 0.86 ? 'turbo' : 'armor';
    this.pickups.push({
      id: this.nextEntityId++,
      kind,
      x,
      y,
      z: 8,
      vz: 140,
      value: kind === 'scrap' ? 12 : kind === 'armor' ? 20 : 32,
      life: 18,
      isPowerUp: kind !== 'scrap',
    });
  }

  private spawnDynamicPowerUp(withDropEffect: boolean): void {
    const candidates: { x: number; y: number; elevated: boolean }[] = [];

    for (let r = 2; r < this.map.rows - 2; r++) {
      for (let c = 2; c < this.map.cols - 2; c++) {
        const tile = this.map.tiles[r][c];
        if (tile !== 'floor' && tile !== 'elevated') continue;
        const wx = this.map.offsetX + c * TILE_SIZE + TILE_SIZE / 2;
        const wy = this.map.offsetY + r * TILE_SIZE + TILE_SIZE / 2;

        if (this.map.portal && Math.hypot(wx - this.map.portal.x, wy - this.map.portal.y) < 34) continue;
        if (this.map.jumpPads.some((jp) => jp.col === c && jp.row === r)) continue;
        if (this.map.electricGrids.some((eg) => eg.col === c && eg.row === r)) continue;
        if (this.map.crates.some((cr) => cr.alive && Math.hypot(wx - cr.x, wy - cr.y) < 26)) continue;
        if (this.pickups.some((pk) => Math.hypot(wx - pk.x, wy - pk.y) < 42)) continue;
        if (this.tanks.some((t) => t.alive && Math.hypot(wx - t.x, wy - t.y) < 48)) continue;

        candidates.push({ x: wx, y: wy, elevated: tile === 'elevated' });
      }
    }

    if (candidates.length === 0) return;
    const spot = candidates[Math.floor(Math.random() * candidates.length)];

    // Weighted selection: slightly favor Health when any player is injured
    const anyInjured = this.tanks.some(
      (t) => t.isPlayer && t.alive && !t.downed && t.hp < t.maxHp * 0.65
    );
    const repairWeight = this.difficulty === 'cadet' ? 0.56 : 0.46;
    const roll = Math.random();
    const kind: 'repair' | 'turbo' | 'armor' = anyInjured
      ? roll < repairWeight
        ? 'repair'
        : roll < repairWeight + 0.27
          ? 'turbo'
          : 'armor'
      : roll < (this.difficulty === 'cadet' ? 0.44 : 0.36)
        ? 'repair'
        : roll < 0.68
          ? 'turbo'
          : 'armor';

    const baseZ = spot.elevated ? ELEVATED_Z : 0;
    const value = kind === 'repair' ? 38 : kind === 'armor' ? 20 : 30;

    this.pickups.push({
      id: this.nextEntityId++,
      kind,
      x: spot.x,
      y: spot.y,
      z: withDropEffect ? baseZ + 28 : baseZ,
      vz: withDropEffect ? 80 : 0,
      value,
      life: 24,
      isPowerUp: true,
    });

    if (withDropEffect) {
      const fxColor = kind === 'repair' ? '#10B981' : kind === 'turbo' ? '#38BDF8' : '#F59E0B';
      this.particles.spawnImpactDebris(spot.x, spot.y, baseZ + 4, 0, -1, fxColor, 7);
    }
  }

  private collectPickup(tank: TankEntity, pk: PickupItem): void {
    soundEngine.playPickup(pk.kind);
    if (tank.isPlayer && !tank.isBot) {
      hapticsEngine.trigger('pickup', this.getGamepadIdx(tank));
    }
    if (pk.kind === 'scrap') {
      if (this.mode !== 'proving_grounds') {
        this.sessionScrapEarned += pk.value;
        this.callbacks.onScrapCollected(pk.value);
      }
      this.score += 50;
      this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 8, `+${pk.value} CHATARRA`, '#FBBF24');
    } else if (pk.kind === 'repair') {
      const baseHeal = Math.max(pk.value, Math.round(tank.maxHp * 0.32));
      const healed = tank.isPlayer ? Math.round(baseHeal * this.doctrineMods.healMult) : baseHeal;
      tank.hp = Math.min(tank.maxHp, tank.hp + healed);
      this.score += 35;
      this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 8, `+${healed} HP`, '#34D399');
      this.particles.spawnImpactDebris(tank.x, tank.y, tank.z + 6, 0, -1, '#34D399', 6);
    } else if (pk.kind === 'armor') {
      tank.maxHp += pk.value;
      tank.hp = Math.min(tank.maxHp, tank.hp + pk.value);
      tank.maxShield += 25;
      tank.shield = Math.min(tank.maxShield, tank.shield + 25);
      this.score += 65;
      this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 10, `+${pk.value} BLINDAJE`, '#F59E0B');
      this.particles.spawnImpactDebris(tank.x, tank.y, tank.z + 6, 0, -1, '#F59E0B', 8);
    } else {
      tank.turboTimer = 8.0;
      this.score += 35;
      this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 8, 'TURBO x1.4', '#38BDF8');
      this.particles.spawnImpactDebris(tank.x, tank.y, tank.z + 6, 0, -1, '#38BDF8', 6);
    }
  }

  private applyDamage(
    tank: TankEntity,
    amount: number,
    attackerId: number | null,
    dirX = 0,
    dirY = 0,
    bouncedCrit = false,
    weapon: KillFeedWeapon = 'precision',
    highEnergy = false
  ): void {
    if (tank.dying) return;
    if (this.mode === 'tutorial' && tank.isPlayer) return;
    tank.flashTimer = 0.12;
    tank.shieldDelay = 4.5;

    if (tank.isPlayer && amount > 0) {
      this.heatmapSamples.push({ x: tank.x, y: tank.y, kind: 'damage' });
      if (this.heatmapSamples.length > 250) this.heatmapSamples.shift();
    }

    let effAmount = amount;
    if (attackerId !== null) {
      const attackerTank = this.tanks.find((t) => t.id === attackerId);
      if (attackerTank?.isPlayer && tank.enemyTier === 'boss') {
        effAmount = Math.round(effAmount * this.doctrineMods.bossDmgMult);
      }
      if (attackerTank?.isPlayer && !tank.isPlayer) {
        this.getOrCreateMatchStats(attackerTank.id).damageDealt += effAmount;
      }
    }
    amount = effAmount;
    let remaining =
      tank.isPlayer && this.hasPerk('reactive_plating') ? Math.max(1, Math.round(amount * 0.82)) : amount;
    const isPlasmaEnergy =
      highEnergy ||
      bouncedCrit ||
      weapon === 'boss_cannon' ||
      weapon === 'airstrike' ||
      weapon === 'ricochet';
    const isBaseHeavy = amount >= 28;
    if (isPlasmaEnergy || isBaseHeavy) {
      this.particles.spawnImpactDebris(
        tank.x,
        tank.y,
        tank.z + 8,
        dirX || 0,
        dirY || -1,
        tank.shield > 0 ? '#38BDF8' : isPlasmaEnergy ? '#FDE047' : '#FB923C',
        isPlasmaEnergy ? 7 : 4
      );
    }

    if (tank.shield > 0) {
      const absorbed = Math.min(tank.shield, remaining);
      tank.shield -= absorbed;
      remaining -= absorbed;
      if (remaining > 0 || isBaseHeavy || isPlasmaEnergy) {
        soundEngine.playHighEnergyImpact('shield_overload');
      } else {
        soundEngine.playHit(true);
      }
    } else if (isPlasmaEnergy || (!tank.isPlayer && isBaseHeavy)) {
      soundEngine.playHighEnergyImpact('plasma_crit');
    } else if (isBaseHeavy || (tank.isPlayer && remaining >= 20)) {
      soundEngine.playHighEnergyImpact('kinetic_heavy');
    } else {
      soundEngine.playHit(false);
    }

    if (tank.isPlayer && remaining > 0) {
      this.damageTakenInSector += remaining;
      this.getOrCreateMatchStats(tank.id).damageTaken += remaining;
    }

    // Record directional damage indicator arc toward attacker for human player HUD
    if (tank.isPlayer && !tank.isBot && amount > 0) {
      let hitAngle: number | null = null;
      if (attackerId !== null) {
        const atk = this.tanks.find((t) => t.id === attackerId);
        if (atk && (atk.x !== tank.x || atk.y !== tank.y)) {
          hitAngle = Math.atan2(atk.y - tank.y, atk.x - tank.x);
        }
      }
      if (hitAngle === null && (dirX !== 0 || dirY !== 0)) {
        hitAngle = Math.atan2(-dirY, -dirX);
      }
      if (hitAngle !== null) {
        const maxTtl = 0.78;
        const intensity = Math.max(0.45, Math.min(1, amount / 32));
        this.damageIndicators.push({
          id: this.nextDmgIndicatorId++,
          angle: hitAngle,
          intensity,
          ttl: maxTtl,
          maxTtl,
          shield: remaining === 0,
        });
        if (this.damageIndicators.length > 6) {
          this.damageIndicators.shift();
        }
      }
    }

    const isHeavyHit = amount >= 28 || (tank.isPlayer && remaining >= 20);
    const isCritical = !tank.isPlayer && (bouncedCrit || amount >= 28);

    if (amount > 0) {
      const dmgColor =
        remaining === 0
          ? '#38BDF8'
          : tank.isPlayer
            ? '#FB7185'
            : isCritical
              ? '#FB923C'
              : '#FDE047';
      const dmgTxt = isCritical ? `-${amount}!` : `-${amount}`;
      this.particles.spawnFloatingText(
        tank.x,
        tank.y,
        tank.z + 10,
        dmgTxt,
        dmgColor,
        {
          fontSize: isCritical || isHeavyHit ? 10 : 8,
          isCritical: isCritical || (tank.isPlayer && isHeavyHit),
        }
      );
      this.enqueue3DEffect({
        kind: 'dmg_text',
        x: tank.x,
        y: tank.y,
        z: tank.z + 16,
        radius: tank.radius,
        color: dmgColor,
        text: dmgTxt,
        crit: isCritical || (tank.isPlayer && isHeavyHit),
      });
    }

    tank.hp -= remaining;
    if (remaining > 0 && tank.hp > 0 && tank.damageScars.length < 8) {
      tank.damageScars.push({
        rx: (Math.random() - 0.5) * 1.35,
        ry: (Math.random() - 0.5) * 1.35,
        size: remaining >= 24 ? 4 : 3,
        kind:
          remaining >= 24 || weapon === 'barrel' || weapon === 'mortar' || weapon === 'mine'
            ? 'scorch'
            : 'dent',
      });
    }
    const isPlayerCritical =
      tank.isPlayer &&
      remaining > 0 &&
      (isHeavyHit || bouncedCrit || tank.hp <= 0 || tank.hp / Math.max(1, tank.maxHp) <= 0.28);

    // Trigger crisp tactical crosshair hitmarker when human player lands a hit, crit, or kill
    if (!tank.isPlayer && !tank.isWingman && attackerId !== null && amount > 0) {
      const atkTank = this.tanks.find((t) => t.id === attackerId);
      if (atkTank?.isPlayer && !atkTank.isBot) {
        const hmKind: 'hit' | 'crit' | 'kill' =
          tank.hp <= 0 ? 'kill' : isCritical ? 'crit' : 'hit';
        const hmDur = hmKind === 'kill' ? 0.34 : hmKind === 'crit' ? 0.26 : 0.18;
        this.hitmarker = {
          id: this.nextHitmarkerId++,
          kind: hmKind,
          ttl: hmDur,
          maxTtl: hmDur,
        };
        soundEngine.playHitmarkerTick(hmKind);
      }
    }

    if (tank.hp > 0) {
      if (
        !tank.isPlayer &&
        !tank.isWingman &&
        tank.enemyTier !== 'boss' &&
        (tank.smokeUsesLeft ?? 0) > 0 &&
        (tank.smokeCooldown ?? 0) <= 0 &&
        tank.hp / Math.max(1, tank.maxHp) <= 0.58
      ) {
        tank.smokeUsesLeft = (tank.smokeUsesLeft ?? 1) - 1;
        tank.smokeCooldown = 12;
        this.smokeScreens.push({
          id: this.nextEntityId++,
          x: tank.x,
          y: tank.y,
          r: 62,
          ttl: 7.5,
          maxTtl: 7.5,
        });
        for (let s = 0; s < 5; s++) {
          this.particles.spawnSmokePuff(
            tank.x + (Math.random() - 0.5) * 26,
            tank.y + (Math.random() - 0.5) * 26,
            8 + Math.random() * 8,
            'rgba(148, 163, 184, 0.72)'
          );
        }
        this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 22, 'HUMO TÁCTICO', '#CBD5E1', {
          fontSize: 8,
          duration: 0.9,
        });
      }
      this.enqueue3DEffect({
        kind: 'hit',
        x: tank.x,
        y: tank.y,
        z: tank.z,
        radius: tank.radius,
        color: isHeavyHit ? '#FACC15' : '#FFFFFF',
      });
      if (tank.isPlayer) {
        this.postProcessor.triggerImpact(isHeavyHit ? 'heavy' : 'medium', dirX, dirY);
        if (isPlayerCritical) {
          this.postProcessor.triggerWhiteFlash(0.68, 0.2);
        }
        if (!tank.isBot) {
          hapticsEngine.trigger(isHeavyHit ? 'heavy_impact' : 'light_hit', this.getGamepadIdx(tank));
        }
        this.updateMusicIntensity();
      } else {
        this.postProcessor.triggerImpact(isHeavyHit ? 'heavy' : 'light', dirX, dirY);
        if (
          tank.enemyTier === 'boss' &&
          !tank.bossEnraged &&
          tank.hp <= tank.maxHp * 0.65
        ) {
          tank.bossEnraged = true;
          tank.bossPhase = 2;
          tank.bossWeakpointExposedTimer = 4.6;
          tank.maxShield = Math.max(tank.maxShield, this.difficulty === 'cadet' ? 95 : 150);
          tank.shield = tank.maxShield;
          tank.fireRate = Number((tank.fireRate * (this.difficulty === 'elite' ? 1.28 : 1.16)).toFixed(2));
          tank.speed = Math.round(tank.speed * 1.15);
          soundEngine.playZap();
          this.postProcessor.triggerImpact('explosion', 0, 1);
          this.bossPhaseWaves.push({
            x: tank.x,
            y: tank.y,
            r: 20,
            maxR: 185,
            color: '#F97316',
            ttl: 0.65,
            maxTtl: 0.65,
          });
          this.particles.spawnFloatingText(
            tank.x,
            tank.y,
            tank.z + 28,
            '¡FASE II: ESCUDO Y NÚCLEO EXPUESTO!',
            '#F97316',
            { fontSize: 11, isCritical: true, duration: 1.7, vz: 32 }
          );
          if (this.difficulty !== 'cadet') {
            const scaling = getDifficultyEnemyScaling(this.difficulty, this.sector);
            for (let s = 0; s < 2; s++) {
              const ang = tank.bodyAngle + (s === 0 ? 1.2 : -1.2);
              const sx = Math.max(54, Math.min(this.map.width - 54, tank.x + Math.cos(ang) * 58));
              const sy = Math.max(54, Math.min(this.map.height - 54, tank.y + Math.sin(ang) * 58));
              if (!this.collidesStatic(sx, sy, 14, 0)) {
                const reinforceTier = s === 0 ? 'gatling' : 'shield_bearer';
                this.spawnEnemyTank(sx, sy, reinforceTier, scaling, s === 0 ? 1 : -1);
                this.particles.spawnImpactDebris(sx, sy, 8, 0, -1, '#F97316', 7);
              }
            }
          }
        } else if (
          tank.enemyTier === 'boss' &&
          tank.bossEnraged &&
          !tank.bossPhase3 &&
          tank.hp <= tank.maxHp * 0.34
        ) {
          tank.bossPhase3 = true;
          tank.bossPhase = 3;
          tank.bossWeakpointExposedTimer = 5.2;
          tank.fireRate = Number((tank.fireRate * 1.22).toFixed(2));
          soundEngine.playExplosion(true);
          this.postProcessor.triggerImpact('explosion', 0, 1);
          this.bossPhaseWaves.push({
            x: tank.x,
            y: tank.y,
            r: 22,
            maxR: 230,
            color: '#EF4444',
            ttl: 0.78,
            maxTtl: 0.78,
          });
          this.particles.spawnFloatingText(
            tank.x,
            tank.y,
            tank.z + 32,
            '¡FASE III: FURIA CRÍTICA!',
            '#EF4444',
            { fontSize: 12, isCritical: true, duration: 1.9, vz: 36 }
          );
          for (let i = 0; i < 4; i++) {
            const ang = (Math.PI * 2 * i) / 4 + Math.PI / 4;
            const ax = Math.max(58, Math.min(this.map.width - 58, tank.x + Math.cos(ang) * 115));
            const ay = Math.max(58, Math.min(this.map.height - 58, tank.y + Math.sin(ang) * 115));
            this.artilleryWarnings.push({ x: ax, y: ay, timer: 1.35, maxTimer: 1.35 });
          }
          soundEngine.playArtilleryWhistle();
        }
        if (attackerId !== null) {
          const attacker = this.tanks.find((t) => t.id === attackerId);
          if (attacker?.isPlayer && !attacker.isBot && isHeavyHit) {
            hapticsEngine.trigger('light_hit', this.getGamepadIdx(attacker));
          }
        }
      }
      return;
    }

    tank.hp = 0;
    const isBoss = tank.enemyTier === 'boss';
    if (isBoss) {
      tank.dying = true;
      tank.flashTimer = 0.16;
      soundEngine.playHighEnergyImpact('plasma_crit', 1.15);
      this.postProcessor.triggerImpact('heavy', dirX, dirY);
      hapticsEngine.trigger('heavy_impact', null);
      this.particles.spawnImpactDebris(tank.x, tank.y, tank.z + 12, dirX, dirY, '#FACC15', 10);
      this.bossBulletTime = {
        boss: tank,
        timer: 1.0,
        duration: 1.0,
        sparkTimer: 0.08,
        attackerId,
        weapon,
        dirX,
        dirY,
      };
      this.postProcessor.setBulletTime(1);
      this.emitHudSnapshot();
      return;
    }

    const pal = resolveTankPalette({
      chassis: tank.chassis,
      turret: tank.turret,
      camo: tank.config?.camo ?? 'olive',
      skin: tank.config?.skin ?? 'standard',
      isEnemy: !tank.isPlayer,
      enemyTier: tank.enemyTier,
    });

    const isHeavyEnemyKill = !tank.isPlayer && !tank.isWingman && tank.enemyTier === 'heavy';
    soundEngine.playExplosion(isHeavyEnemyKill);
    this.hitStopTimer = isHeavyEnemyKill ? 0.088 : 0.032;
    this.postProcessor.triggerImpact('explosion', dirX, dirY);
    if (isHeavyEnemyKill) {
      this.postProcessor.triggerWhiteFlash(0.42, 0.14);
    }
    this.enqueue3DEffect({
      kind: 'explosion',
      x: tank.x,
      y: tank.y,
      z: tank.z,
      radius: isHeavyEnemyKill ? 74 : 56,
      color: pal.accent,
      big: isHeavyEnemyKill,
      crater: true,
    });
    this.enqueue3DEffect({
      kind: 'rubble',
      x: tank.x,
      y: tank.y,
      z: tank.z,
      radius: 36,
      color: pal.primary,
      rubbleMat: 'tank',
      colors: [pal.primary, pal.secondary, pal.accent],
      dirX,
      dirY,
    });
    if (tank.enemyTier !== 'repair_drone') {
      this.enqueue3DEffect({
        kind: 'wreck',
        x: tank.x,
        y: tank.y,
        z: tank.z,
        radius: tank.radius,
        color: pal.primary,
        big: false,
        angle: tank.bodyAngle,
        chassis: tank.chassis,
        turret: tank.turret,
        enemyTier: !tank.isPlayer && !tank.isWingman ? tank.enemyTier : undefined,
        colors: [pal.primary, pal.secondary, pal.accent],
      });
    }
    if (isPlayerCritical || tank.isPlayer) {
      this.postProcessor.triggerWhiteFlash(0.74, 0.24);
    }
    hapticsEngine.trigger('tank_explosion', null);
    this.particles.spawnTankExplosion(
      tank.x,
      tank.y,
      tank.z,
      [pal.primary, pal.secondary, pal.accent, '#475569'],
      false
    );

    if (tank.isPlayer && (this.mode === '2p_coop' || this.mode === '4p_coop')) {
      const hasStandingAlly = this.tanks.some(
        (t) => t.isPlayer && t.id !== tank.id && t.alive && !t.downed
      );
      if (hasStandingAlly) {
        tank.downed = true;
        tank.reviveProgress = 0;
        this.pushKillFeed(tank, attackerId, weapon, true);
        this.emitHudSnapshot();
        return;
      }
    }

    tank.alive = false;
    this.pushKillFeed(tank, attackerId, weapon, false);
    this.emitHudSnapshot();

    if (!tank.isPlayer && !tank.isWingman) {
      this.heatmapSamples.push({ x: tank.x, y: tank.y, kind: 'kill' });
      if (this.heatmapSamples.length > 250) this.heatmapSamples.shift();
    }

    if (tank.isWingman) {
      this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 18, 'ESCOLTA CAÍDO', '#38BDF8', {
        fontSize: 9,
        duration: 1.2,
      });
      return;
    }

    if (!tank.isPlayer) {
      this.sectorKills++;
      this.totalSessionKills++;
      this.airStrikeCooldown = Math.max(0, this.airStrikeCooldown - 2.0);
      this.combo++;
      this.maxSessionCombo = Math.max(this.maxSessionCombo, this.combo);
      this.comboTimer = this.comboMaxTimer;
      const streakActor = attackerId !== null ? this.tanks.find((t) => t.id === attackerId) : undefined;
      this.handleKillstreakMilestone(streakActor);

      const { points: rawPts, multiplier: streakMult } = calculateKillPoints(
        tank.enemyTier ?? 'grunt',
        this.combo,
        this.mode,
        this.difficulty
      );
      const pts = Math.round(rawPts * this.mutatorMults.scoreMult);
      this.score += pts;
      this.particles.spawnFloatingText(
        tank.x,
        tank.y,
        tank.z + 20,
        streakMult >= 2 ? `+${pts} (x${streakMult})` : `+${pts}`,
        streakMult >= 4 ? '#34D399' : '#FACC15',
        {
          fontSize: streakMult >= 3 ? 10 : 9,
          isCritical: streakMult >= 3,
          duration: 1.15,
          vz: 54,
        }
      );

      if (this.mode === 'time_attack' && this.totalSessionKills % 10 === 0) {
        this.timeAttackWave++;
        const p1 = this.tanks.find((t) => t.isPlayer && t.alive);
        if (p1) {
          this.particles.spawnFloatingText(
            p1.x,
            p1.y,
            p1.z + 26,
            `OLEADA ${this.timeAttackWave}!`,
            '#38BDF8',
            { fontSize: 11, isCritical: true, duration: 1.4, vz: 36 }
          );
        }
      }

      const killer = attackerId !== null ? this.tanks.find((t) => t.id === attackerId) : undefined;
      if (killer && killer.isPlayer && killer.alive && !killer.downed) {
        const healAmt =
          (this.mutatorMults.zeroArmor ? 8 : 0) +
          (this.mutatorMults.vampiricCombat ? 10 : 0) +
          (this.hasPerk('vampire_hull') ? 10 : 0);
        if (healAmt > 0) {
          killer.hp = Math.min(killer.maxHp, killer.hp + healAmt);
        }
        if (this.mutatorMults.vampiricCombat && killer.maxShield > 0) {
          killer.shield = Math.min(killer.maxShield, killer.shield + 10);
        }
        if (this.hasPerk('shield_siphon') && killer.maxShield > 0) {
          killer.shield = Math.min(killer.maxShield, killer.shield + 12);
        }
        if (this.hasPerk('cluster_shells')) {
          const nearby = this.tanks.filter(
            (o) =>
              o.id !== tank.id &&
              !this.isAlliedTeam(o) &&
              o.alive &&
              !o.dying &&
              Math.hypot(o.x - tank.x, o.y - tank.y) <= 84
          );
          if (nearby.length > 0) {
            this.particles.spawnImpactDebris(tank.x, tank.y, tank.z + 8, 0, -1, '#F97316', 8);
            for (const o of nearby) {
              this.applyDamage(o, 22, killer.id, o.x - tank.x, o.y - tank.y, false, 'missile', false);
            }
          }
        }
      }
      if (killer && killer.isPlayer && !killer.isBot && this.mode !== 'proving_grounds' && this.mode !== 'tutorial') {
        this.callbacks.onMasteryKill?.(killer.chassis, killer.turret);
      }
      const recyclerMult =
        (killer?.isPlayer && killer.passiveModule === 'recycler' ? 1.4 : 1) *
        (this.hasPerk('bounty_hunter') ? 1.3 : 1) *
        this.doctrineMods.scrapMult;
      const scrapBase = 10 + Math.floor(Math.random() * 8);
      if (this.mode !== 'proving_grounds' && this.mode !== 'tutorial') {
        this.callbacks.onContractProgress?.('kills', 1);
      }
      const streakScrapMult = 1 + getStreakTierInfo(this.combo, this.mode).scrapBonusPct / 100;
      const scrapDrop = Math.max(
        5,
        Math.round(
          scrapBase *
            DIFFICULTY_META[this.difficulty].scrapMult *
            this.mutatorMults.scrapMult *
            recyclerMult *
            streakScrapMult
        )
      );
      this.pickups.push({
        id: this.nextEntityId++,
        kind: 'scrap',
        x: tank.x,
        y: tank.y,
        z: 10,
        vz: 160,
        value: scrapDrop,
        life: 18,
      });

      if (tank.isPatrolConvoy) {
        this.pickups.push({
          id: this.nextEntityId++,
          kind: 'repair',
          x: tank.x + 12,
          y: tank.y - 6,
          z: 12,
          vz: 180,
          value: 40,
          life: 24,
          isPowerUp: true,
        });
        this.particles.spawnFloatingText(tank.x, tank.y, tank.z + 28, 'CONVOY INTERCEPTADO', '#34D399', {
          fontSize: 10,
          isCritical: true,
          duration: 1.5,
        });
      }

      if (killer) {
        killer.kills++;
      }

      if (!tank.isPlayer && tank.enemyTier === 'kamikaze') {
        this.detonateExplosion(tank.x, tank.y, 52, Math.round(tank.damage * 0.7), attackerId, 'kamikaze', true);
      }

      if (this.mode !== 'proving_grounds') {
        this.callbacks.onCareerIncrement({
          totalKills: 1,
          bossesDefeated: 0,
        });
        this.callbacks.onUnlockAchievement('first_blood');
        if (this.combo >= 6) this.callbacks.onUnlockAchievement('unstoppable');
        if (this.score >= 15000) this.callbacks.onUnlockAchievement('bastion_legend');
      }
      this.updateMusicIntensity();
    } else if (attackerId !== null && this.isVersusMode()) {
      const killer = this.tanks.find((t) => t.id === attackerId);
      if (killer) killer.kills++;
    }
  }

  private finalizeBossDestruction(
    tank: TankEntity,
    attackerId: number | null,
    dirX: number,
    dirY: number,
    weapon: KillFeedWeapon = 'precision'
  ): void {
    tank.dying = false;
    tank.alive = false;

    const pal = resolveTankPalette({
      chassis: tank.chassis,
      turret: tank.turret,
      camo: tank.config?.camo ?? 'olive',
      skin: tank.config?.skin ?? 'standard',
      isEnemy: true,
      enemyTier: 'boss',
    });

    soundEngine.playExplosion(true);
    this.hitStopTimer = 0.08;
    this.postProcessor.triggerImpact('boss', dirX, dirY);
    this.enqueue3DEffect({
      kind: 'explosion',
      x: tank.x,
      y: tank.y,
      z: tank.z,
      radius: 105,
      color: pal.accent,
      big: true,
      crater: true,
    });
    this.enqueue3DEffect({
      kind: 'rubble',
      x: tank.x,
      y: tank.y,
      z: tank.z,
      radius: 68,
      color: pal.primary,
      rubbleMat: 'boss',
      colors: [pal.primary, pal.secondary, pal.accent],
      dirX,
      dirY,
    });
    this.enqueue3DEffect({
      kind: 'wreck',
      x: tank.x,
      y: tank.y,
      z: tank.z,
      radius: tank.radius,
      color: pal.primary,
      big: true,
      angle: tank.bodyAngle,
      chassis: tank.chassis,
      turret: tank.turret,
      enemyTier: 'boss',
      colors: [pal.primary, pal.secondary, pal.accent],
    });
    this.postProcessor.triggerWhiteFlash(0.92, 0.34);
    hapticsEngine.trigger('boss_explosion', null);
    this.particles.spawnTankExplosion(
      tank.x,
      tank.y,
      tank.z,
      [pal.primary, pal.secondary, pal.accent, '#475569'],
      true
    );

    this.sectorKills++;
    this.totalSessionKills++;
    this.airStrikeCooldown = Math.max(0, this.airStrikeCooldown - 4.0);
    this.combo++;
    this.maxSessionCombo = Math.max(this.maxSessionCombo, this.combo);
    this.comboTimer = this.comboMaxTimer;
    const bossStreakActor = attackerId !== null ? this.tanks.find((t) => t.id === attackerId) : undefined;
    this.handleKillstreakMilestone(bossStreakActor);

    const { points: rawBossPts } = calculateKillPoints('boss', this.combo, this.mode, this.difficulty);
    const pts = Math.round(rawBossPts * this.mutatorMults.scoreMult);
    this.score += pts;
    this.particles.spawnFloatingText(
      tank.x,
      tank.y,
      tank.z + 20,
      `+${pts}`,
      '#FACC15',
      {
        fontSize: 11,
        isCritical: true,
        duration: 1.25,
        vz: 58,
      }
    );

    const bossKiller = attackerId !== null ? this.tanks.find((t) => t.id === attackerId) : undefined;
    const bossRecycler = bossKiller?.isPlayer && bossKiller.passiveModule === 'recycler' ? 1.4 : 1;
    this.pickups.push({
      id: this.nextEntityId++,
      kind: 'scrap',
      x: tank.x,
      y: tank.y,
      z: 10,
      vz: 160,
      value: Math.round(65 * DIFFICULTY_META[this.difficulty].scrapMult * this.mutatorMults.scrapMult * bossRecycler),
      life: 18,
    });

    if (attackerId !== null) {
      const killer = this.tanks.find((t) => t.id === attackerId);
      if (killer) {
        killer.kills++;
        if (killer.isPlayer && !killer.isBot && this.mode !== 'proving_grounds' && this.mode !== 'tutorial') {
          this.callbacks.onMasteryKill?.(killer.chassis, killer.turret);
        }
      }
    }

    if (this.mode !== 'proving_grounds') {
      this.sessionBossesDefeated++;
      this.callbacks.onCareerIncrement({
        totalKills: 1,
        bossesDefeated: 1,
      });
      this.callbacks.onContractProgress?.('boss_kills', 1);
      this.callbacks.onContractProgress?.('kills', 1);
      this.callbacks.onBossDefeated?.({
        trophyId: tank.bossVariant ?? resolveBossTrophyId(this.sector),
        bossName: tank.callsign,
        sector: this.sector,
        biome: this.map.biome as BiomeId,
        difficulty: this.difficulty,
      });
      this.callbacks.onUnlockAchievement('first_blood');
      if (this.combo >= 6) this.callbacks.onUnlockAchievement('unstoppable');
      this.callbacks.onUnlockAchievement('giant_slayer');
      if (this.score >= 15000) this.callbacks.onUnlockAchievement('bastion_legend');
    }
    this.pushKillFeed(tank, attackerId, weapon, false);
    this.updateMusicIntensity();
    this.emitHudSnapshot();
  }

  private evaluateSectorFlow(dt: number): void {
    if (this.mode === 'proving_grounds') return;

    if (this.mode === 'tutorial') {
      const targetsLeft = this.map.targets.filter((tg) => tg.alive).length;
      if (this.map.portal && targetsLeft === 0 && !this.map.portal.active) {
        this.map.portal.active = true;
        soundEngine.playPortal();
        this.particles.spawnFloatingText(
          this.map.portal.x,
          this.map.portal.y,
          16,
          'PORTAL ACTIVO',
          '#34D399',
          { fontSize: 10, isCritical: true, duration: 1.5 }
        );
      }
      if (this.map.portal?.active && !this.tutorialPortalReached) {
        const entered = this.tanks.some(
          (t) =>
            t.isPlayer &&
            t.alive &&
            Math.hypot(t.x - this.map.portal!.x, t.y - this.map.portal!.y) < 24
        );
        if (entered) {
          this.tutorialPortalReached = true;
          this.paused = true;
          soundEngine.playLevelComplete();
          this.emitHudSnapshot();
          this.callbacks.onSectorClear({
            sector: 1,
            score: this.score,
            scrapEarned: 0,
            damageTakenInSector: 0,
            isBossSector: false,
          });
        }
      }
      return;
    }

    if (this.mode === '4p_koth') {
      // Respawn fallen players after 2.2s
      for (const t of this.tanks) {
        if (!t.isPlayer) continue;
        if (!t.alive) {
          const left = (this.kothRespawnTimers.get(t.id) ?? 2.2) - dt;
          if (left <= 0) {
            this.kothRespawnTimers.delete(t.id);
            const sp = this.map.playerSpawns[t.id % this.map.playerSpawns.length];
            t.alive = true;
            t.dying = false;
            t.downed = false;
            t.falling = false;
            t.hp = t.maxHp;
            t.shield = t.maxShield;
            t.x = sp.x;
            t.y = sp.y;
            t.z = 12;
            t.vz = 0;
            this.particles.spawnImpactDebris(sp.x, sp.y, 10, 0, -1, '#38BDF8', 8);
          } else {
            this.kothRespawnTimers.set(t.id, left);
          }
        }
      }
      // Central hill control scoring
      const hillX = this.map.width / 2;
      const hillY = this.map.height / 2;
      const hillR = 78;
      const contenders = this.tanks.filter(
        (t) => t.isPlayer && t.alive && !t.downed && Math.hypot(t.x - hillX, t.y - hillY) <= hillR
      );
      if (contenders.length === 1) {
        const owner = contenders[0];
        this.kothOwnerId = owner.id;
        this.kothContested = false;
        this.kothScores[owner.id] = Math.min(100, (this.kothScores[owner.id] ?? 0) + 12.5 * dt);
        if (this.kothScores[owner.id] >= 100) {
          this.ended = true;
          const outcome = resolveVersusMatchResult({
            winnerIsBot: Boolean(owner.isBot),
            winnerKills: owner.kills,
            p1Kills: this.tanks.find((t) => t.id === 0)?.kills ?? 0,
            winnerCallsign: owner.callsign,
            champIndex: owner.id,
          });
          soundEngine.playAchievement();
          this.emitHudSnapshot();
          this.callbacks.onGameOver({
            victory: outcome.victory,
            score: outcome.score,
            sector: 1,
            kills: outcome.kills,
            scrapEarned: this.sessionScrapEarned,
            bestCombo: this.maxSessionCombo,
            winnerCallsign: outcome.winnerCallsign,
            matchSummary: this.buildMatchSummary(),
          });
        }
      } else if (contenders.length > 1) {
        this.kothContested = true;
      } else {
        this.kothOwnerId = null;
        this.kothContested = false;
      }
      return;
    }

    if (this.mode === '4p_versus') {
      const alivePlayers = this.tanks.filter((t) => t.isPlayer && t.alive);
      if (alivePlayers.length <= 1) {
        if (this.roundResetTimer === 0) {
          this.roundResetTimer = 2.0;
          if (alivePlayers.length === 1) {
            this.versusWins[alivePlayers[0].id]++;
          }
        } else {
          this.roundResetTimer -= dt;
          if (this.roundResetTimer <= 0) {
            const champ = this.versusWins.findIndex((w) => w >= 3);
            if (champ !== -1) {
              this.ended = true;
              const winnerTank = this.tanks.find((t) => t.id === champ);
              const p1Tank = this.tanks.find((t) => t.id === 0);
              const outcome = resolveVersusMatchResult({
                winnerIsBot: Boolean(winnerTank?.isBot),
                winnerKills: winnerTank?.kills ?? 0,
                p1Kills: p1Tank?.kills ?? 0,
                winnerCallsign: winnerTank?.callsign,
                champIndex: champ,
              });
              this.callbacks.onGameOver({
                victory: outcome.victory,
                score: outcome.score,
                sector: this.versusRound,
                kills: outcome.kills,
                scrapEarned: this.sessionScrapEarned,
                bestCombo: this.maxSessionCombo,
                winnerCallsign: outcome.winnerCallsign,
                matchSummary: this.buildMatchSummary(),
              });
            } else {
              this.versusRound++;
              this.loadSector(this.versusRound, true);
            }
          }
        }
      }
      return;
    }

    // Time Attack flow
    if (this.mode === 'time_attack') {
      const anyAlivePlayer = this.tanks.some((t) => t.isPlayer && t.alive && !t.downed);
      if (!anyAlivePlayer) {
        this.ended = true;
        this.emitHudSnapshot();
        this.callbacks.onGameOver({
          victory: false,
          score: this.score,
          sector: this.timeAttackWave,
          kills: this.totalSessionKills,
          scrapEarned: this.sessionScrapEarned,
          bestCombo: this.maxSessionCombo,
          matchSummary: this.buildMatchSummary(),
        });
        return;
      }
      if (this.timeAttackRemaining <= 0) {
        this.ended = true;
        soundEngine.playAchievement();
        if (this.score >= 15000) {
          this.callbacks.onUnlockAchievement('bastion_legend');
        }
        this.emitHudSnapshot();
        this.callbacks.onGameOver({
          victory: true,
          score: this.score,
          sector: this.timeAttackWave,
          kills: this.totalSessionKills,
          scrapEarned: this.sessionScrapEarned,
          bestCombo: this.maxSessionCombo,
          winnerCallsign: this.playerConfigs[0]?.callsign || 'PILOTO-1',
          matchSummary: this.buildMatchSummary(),
        });
      }
      return;
    }

    // Campaign / Co-op / Boss Rush
    const anyAlivePlayer = this.tanks.some((t) => t.isPlayer && t.alive && !t.downed);
    if (!anyAlivePlayer) {
      this.ended = true;
      this.callbacks.onGameOver({
        victory: false,
        score: this.score,
        sector: this.sector,
        kills: this.totalSessionKills,
        scrapEarned: this.sessionScrapEarned,
        bestCombo: this.maxSessionCombo,
        matchSummary: this.buildMatchSummary(),
      });
      return;
    }

    const enemiesLeft = this.tanks.filter((t) => !t.isPlayer && !t.isWingman && t.alive).length;
    if (this.mode === 'boss_rush') {
      if (enemiesLeft === 0 && !this.bossBulletTime) {
        if (this.bossRushStage + 1 >= BOSS_RUSH_STAGES.length) {
          this.ended = true;
          soundEngine.playAchievement();
          this.score += 2500;
          this.callbacks.onCareerIncrement({ sectorsCleared: 1 });
          this.callbacks.onUnlockAchievement('elite_champion');
          this.callbacks.onUnlockAchievement('bastion_legend');
          this.emitHudSnapshot();
          this.callbacks.onGameOver({
            victory: true,
            score: this.score,
            sector: this.sector,
            kills: this.totalSessionKills,
            scrapEarned: this.sessionScrapEarned,
            bestCombo: this.maxSessionCombo,
            winnerCallsign: this.playerConfigs[0]?.callsign || 'PILOTO-1',
            matchSummary: this.buildMatchSummary(true),
          });
          return;
        }
        this.paused = true;
        this.bossRushStage++;
        const bonus = Math.round(900 * DIFFICULTY_META[this.difficulty].scoreMult);
        this.score += bonus;
        this.callbacks.onCareerIncrement({ sectorsCleared: 1 });
        this.callbacks.onSectorClear({
          sector: this.sector,
          score: this.score,
          scrapEarned: this.sessionScrapEarned,
          damageTakenInSector: this.damageTakenInSector,
          isBossSector: true,
        });
      }
      return;
    }

    // Infinite Survival wave escalation (boss every 5th wave + shop every 2nd wave)
    if (this.mode === 'survival') {
      if (enemiesLeft === 0 && !this.bossBulletTime) {
        const completedWave = this.survivalWave;
        const clearedBossWave = completedWave % 5 === 0;
        this.survivalWave++;
        this.sector = this.survivalWave;
        this.secondaryAmmo = Math.min(this.secondaryMaxAmmo, this.secondaryAmmo + (clearedBossWave ? 2 : 1));
        const p1 = this.tanks.find((t) => t.isPlayer && t.alive);
        if (p1) {
          p1.hp = Math.min(p1.maxHp, p1.hp + (clearedBossWave ? 42 : 28));
          p1.shield = Math.min(p1.maxShield, p1.shield + (clearedBossWave ? 32 : 22));
        }
        const waveBonus = 180 + this.survivalWave * 45;
        this.score += waveBonus;
        soundEngine.playPortal();
        this.particles.spawnFloatingText(
          this.map.width / 2,
          this.map.height / 2,
          28,
          this.survivalWave % 5 === 0
            ? `OLEADA ${this.survivalWave} · ¡ACORAZADO!`
            : `OLEADA ${this.survivalWave} +${waveBonus}`,
          this.survivalWave % 5 === 0 ? '#F43F5E' : '#38BDF8',
          { fontSize: 12, isCritical: true, duration: 1.8 }
        );
        if (completedWave % 2 === 0 && this.callbacks.onSurvivalShopOpen) {
          this.paused = true;
          this.emitHudSnapshot();
          this.callbacks.onSurvivalShopOpen(this.survivalWave);
          return;
        }
        this.spawnSectorEnemies();
        this.spawnArenaBarrelsAndGates();
        this.emitHudSnapshot();
      }
      return;
    }

    const objectiveMet = this.sectorObjective.done;
    const readyToOpenPortal =
      this.mode === 'conquest'
        ? objectiveMet
        : enemiesLeft === 0 && objectiveMet;
    if (this.map.portal && readyToOpenPortal && !this.map.portal.active) {
      this.map.portal.active = true;
      soundEngine.playPortal();
      this.triggerRadioCallout(
        'EXTRACCIÓN',
        'Portal táctico abierto. Avanza hacia la extracción.',
        'success',
        'Aquí equipo de extracción, portal táctico abierto. Procedan al punto de salida, cambio.',
        'high',
        'pilot'
      );
      this.particles.spawnFloatingText(
        this.map.portal.x,
        this.map.portal.y,
        20,
        'PORTAL ACTIVO',
        '#34D399',
        { fontSize: 10, isCritical: true, duration: 1.4 }
      );
    }

    if (this.map.portal?.active) {
      const entered = this.tanks.some(
        (t) =>
          t.isPlayer &&
          t.alive &&
          !t.downed &&
          Math.hypot(t.x - this.map.portal!.x, t.y - this.map.portal!.y) < 22
      );
      if (entered) {
        this.paused = true;
        soundEngine.playPortal();
        const rawBonus = 400 + this.sector * 150 + (this.damageTakenInSector === 0 ? 500 : 0);
        const bonus = Math.round(rawBonus * DIFFICULTY_META[this.difficulty].scoreMult);
        this.score += bonus;
        this.callbacks.onCareerIncrement({ sectorsCleared: 1 });
        this.callbacks.onContractProgress?.('sectors', 1);
        if (this.damageTakenInSector === 0) {
          this.callbacks.onUnlockAchievement('untouchable');
        }
        if (this.difficulty === 'elite' && this.sector >= 3) {
          this.callbacks.onUnlockAchievement('elite_champion');
        }
        if (this.score >= 15000) {
          this.callbacks.onUnlockAchievement('bastion_legend');
        }
        this.callbacks.onSectorClear({
          sector: this.sector,
          score: this.score,
          scrapEarned: this.sessionScrapEarned,
          damageTakenInSector: this.damageTakenInSector,
          isBossSector: this.sector % 3 === 0,
        });
      }
    }
  }

  private render(): void {
    const ctx = this.postProcessor.getSceneContext();
    ctx.imageSmoothingEnabled = false;
    ctx.save();

    // 1. Arena Tiles, Platforms, Hazards, Portal, Crates (camera-culled for 60 FPS mega-sectors)
    const viewBounds = {
      x: this.camSrcX,
      y: this.camSrcY,
      w: this.camSrcW,
      h: this.camSrcH,
    };
    renderSectorTiles(ctx, this.map, this.elapsedSeconds, viewBounds);

    // 2. Persistent Tread Marks, Soot Craters, Advanced Ruins & Z-reactive Vegetation
    this.particles.renderGroundDecals(ctx, this.map.biome, this.tanks);
    // 2.0 Persistent physical fractured masonry slabs & twisted rebar from destroyed wall sections
    for (const wd of this.wallDebris) {
      ctx.save();
      ctx.translate(Math.round(wd.x), Math.round(wd.y));
      ctx.rotate(wd.angle);
      ctx.scale(wd.scale, wd.scale);
      // Soft scorch / contact shadow
      ctx.fillStyle = 'rgba(4, 6, 10, 0.42)';
      ctx.beginPath();
      ctx.ellipse(1, 2, 7.5, 5.2, 0.1, 0, Math.PI * 2);
      ctx.fill();
      if (wd.kind === 'rebar') {
        // Shattered polygonal concrete chunk
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.moveTo(-6, -3);
        ctx.lineTo(3, -4);
        ctx.lineTo(6, 1);
        ctx.lineTo(1, 4);
        ctx.lineTo(-5, 3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(-5, -2.2);
        ctx.lineTo(2.5, -3.1);
        ctx.lineTo(5, 0.8);
        ctx.lineTo(0.8, 3);
        ctx.lineTo(-4.2, 2.2);
        ctx.closePath();
        ctx.fill();
        // Exposed twisted rusted steel rebar rods
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-8, -1.5);
        ctx.lineTo(7, -0.4);
        ctx.moveTo(-6, 1.8);
        ctx.lineTo(8, 0.6);
        ctx.stroke();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-7, -1.8);
        ctx.lineTo(5, -0.9);
        ctx.stroke();
      } else {
        // Fractured multi-edge masonry slab with crack seam & rim highlight
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.moveTo(-6, -4);
        ctx.lineTo(2, -5);
        ctx.lineTo(6, -1);
        ctx.lineTo(4, 4);
        ctx.lineTo(-4, 3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#64748B';
        ctx.beginPath();
        ctx.moveTo(-4.8, -3.2);
        ctx.lineTo(1.6, -4);
        ctx.lineTo(4.8, -0.8);
        ctx.lineTo(3, 2.8);
        ctx.lineTo(-3.2, 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-4.5, -3);
        ctx.lineTo(1.5, -3.8);
        ctx.stroke();
        ctx.strokeStyle = '#0F172A';
        ctx.beginPath();
        ctx.moveTo(-1, -3);
        ctx.lineTo(1, 0);
        ctx.lineTo(0, 2.5);
        ctx.stroke();
      }
      ctx.restore();
    }
    this.particles.renderCloudShadows(
      ctx,
      this.camSrcX,
      this.camSrcY,
      this.camSrcW,
      this.camSrcH
    );

    // 2.1 Biome Hazards
    for (const h of this.biomeHazards) {
      const telegraphStart = h.config.cycleSec - h.config.telegraphSec - h.config.activeSec;
      const activeStart = h.config.cycleSec - h.config.activeSec;
      const isActive = h.phaseTimer >= activeStart;
      const isTelegraph = !isActive && h.phaseTimer >= telegraphStart;
      ctx.save();
      if (isActive) {
        const pulse = 0.85 + Math.sin(this.elapsedSeconds * 16 + h.id) * 0.15;
        ctx.fillStyle = h.config.color;
        ctx.globalAlpha = 0.36 * pulse;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.config.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = h.config.glowColor;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else if (isTelegraph) {
        const prog = (h.phaseTimer - telegraphStart) / Math.max(0.1, h.config.telegraphSec);
        ctx.strokeStyle = h.config.glowColor;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.config.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = h.config.color;
        ctx.globalAlpha = 0.18 + prog * 0.2;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.config.radius * prog, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = h.config.color;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.config.radius * 0.45, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2.2 Sector Objectives (Conquest Bases / Capture Zone / Energy Cores)
    if (this.sectorObjective.kind === 'conquest_bases') {
      for (const base of this.conquestBases) {
        const isAllied = base.owner === 'allied';
        const isNeutral = base.owner === 'neutral';
        const baseColor = isAllied ? '#34D399' : isNeutral ? '#FBBF24' : '#EF4444';
        const fillTint = isAllied
          ? 'rgba(52, 211, 153, 0.15)'
          : isNeutral
            ? 'rgba(251, 191, 36, 0.13)'
            : 'rgba(239, 68, 68, 0.12)';
        ctx.save();
        ctx.fillStyle = fillTint;
        ctx.beginPath();
        ctx.arc(base.x, base.y, base.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        if (!isAllied && base.progress > 0) {
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(
            base.x,
            base.y,
            base.radius - 5,
            -Math.PI / 2,
            -Math.PI / 2 + (base.progress / 100) * Math.PI * 2
          );
          ctx.stroke();
        }
        // Central command beacon pole
        ctx.fillStyle = '#090C11';
        ctx.fillRect(Math.round(base.x - 5), Math.round(base.y - 5), 10, 10);
        ctx.fillStyle = baseColor;
        ctx.fillRect(Math.round(base.x - 3), Math.round(base.y - 3), 6, 6);
        ctx.fillStyle = isAllied ? '#6EE7B7' : isNeutral ? '#FEF08A' : '#FCA5A5';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          isAllied
            ? `${base.label.toUpperCase()} · ALIADA`
            : `${base.label.toUpperCase()} ${Math.round(base.progress)}%`,
          base.x,
          base.y - base.radius - 7
        );
        ctx.restore();
      }
    } else if (this.sectorObjective.kind === 'capture_zone') {
      const { zoneX, zoneY, zoneRadius, captureProgress, done } = this.sectorObjective;
      ctx.save();
      ctx.fillStyle = done ? 'rgba(52, 211, 153, 0.14)' : 'rgba(56, 189, 248, 0.12)';
      ctx.beginPath();
      ctx.arc(zoneX, zoneY, zoneRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = done ? '#34D399' : '#38BDF8';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!done && captureProgress > 0) {
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(
          zoneX,
          zoneY,
          zoneRadius - 5,
          -Math.PI / 2,
          -Math.PI / 2 + (captureProgress / 100) * Math.PI * 2
        );
        ctx.stroke();
      }
      ctx.fillStyle = done ? '#34D399' : '#BAE6FD';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(done ? 'CAPTURADA' : `BALIZA ${Math.round(captureProgress)}%`, zoneX, zoneY - zoneRadius - 6);
      ctx.restore();
    } else if (this.sectorObjective.kind === 'destroy_cores') {
      for (const core of this.sectorObjective.cores) {
        if (!core.alive) continue;
        const pulse = 0.8 + Math.sin(this.elapsedSeconds * 7 + core.id) * 0.2;
        ctx.save();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
        ctx.beginPath();
        ctx.arc(core.x, core.y, 24 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(Math.round(core.x - 14), Math.round(core.y - 14), 28, 28);
        ctx.fillStyle = core.flash > 0 ? '#FFFFFF' : '#38BDF8';
        ctx.fillRect(Math.round(core.x - 10), Math.round(core.y - 10), 20, 20);
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(Math.round(core.x - 4), Math.round(core.y - 4), 8, 8);
        // Core HP bar
        const pct = Math.max(0, core.hp / Math.max(1, core.maxHp));
        ctx.fillStyle = '#090B10';
        ctx.fillRect(Math.round(core.x - 18), Math.round(core.y - 24), 36, 5);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(Math.round(core.x - 17), Math.round(core.y - 23), Math.round(34 * pct), 3);
        ctx.restore();
      }
    } else if (this.sectorObjective.kind === 'escort_convoy' && this.convoy) {
      const cv = this.convoy;
      ctx.save();
      // Extraction beacon pad & route dashed line
      ctx.strokeStyle = cv.extracted ? '#34D399' : 'rgba(52, 211, 153, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      if (cv.alive && !cv.extracted) {
        ctx.beginPath();
        ctx.moveTo(cv.x, cv.y);
        for (let wi = cv.waypointIdx; wi < cv.waypoints.length; wi++) {
          ctx.lineTo(cv.waypoints[wi].x, cv.waypoints[wi].y);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.fillStyle = cv.extracted ? 'rgba(52, 211, 153, 0.25)' : 'rgba(16, 185, 129, 0.14)';
      ctx.beginPath();
      ctx.arc(cv.extractX, cv.extractY, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#6EE7B7';
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('EXTRACCIÓN', cv.extractX, cv.extractY - 38);

      // Armored Convoy APC Carrier
      if (cv.alive && !cv.extracted) {
        ctx.strokeStyle = cv.escorted ? 'rgba(56, 189, 248, 0.55)' : 'rgba(251, 191, 36, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(cv.x, cv.y, 145, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.save();
        ctx.translate(Math.round(cv.x), Math.round(cv.y));
        ctx.rotate(cv.angle);
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.fillRect(-18, -12, 38, 28);
        ctx.fillStyle = '#090B10';
        ctx.fillRect(-19, -14, 38, 28);
        // Heavy treads
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(-17, -13, 34, 5);
        ctx.fillRect(-17, 8, 34, 5);
        // Armored hull
        ctx.fillStyle = cv.flash > 0 ? '#FFFFFF' : '#0EA5E9';
        ctx.fillRect(-16, -9, 32, 18);
        ctx.fillStyle = cv.flash > 0 ? '#E0F2FE' : '#0369A1';
        ctx.fillRect(-12, -6, 22, 12);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(10, -4, 4, 8);
        // Beacon LED
        ctx.fillStyle = Math.floor(this.elapsedSeconds * 6) % 2 === 0 ? '#34D399' : '#FFFFFF';
        ctx.fillRect(-4, -3, 6, 6);
        ctx.restore();

        // Convoy HP bar
        const pct = Math.max(0, cv.hp / Math.max(1, cv.maxHp));
        ctx.fillStyle = '#090B10';
        ctx.fillRect(Math.round(cv.x - 20), Math.round(cv.y - 25), 40, 5);
        ctx.fillStyle = cv.escorted ? '#34D399' : '#FBBF24';
        ctx.fillRect(Math.round(cv.x - 19), Math.round(cv.y - 24), Math.round(38 * pct), 3);
      }
      ctx.restore();
    } else if (this.sectorObjective.kind === 'fob_siege' && this.fobSiege) {
      const fob = this.fobSiege;
      const done = this.sectorObjective.done;
      const underFire = fob.underAttackTimer > 0;
      const color = done ? '#34D399' : underFire ? '#FB7185' : '#38BDF8';
      ctx.save();
      ctx.fillStyle = done
        ? 'rgba(52, 211, 153, 0.14)'
        : underFire
          ? 'rgba(251, 113, 133, 0.16)'
          : 'rgba(56, 189, 248, 0.12)';
      ctx.beginPath();
      ctx.arc(fob.x, fob.y, fob.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      // Command Bastion Bunker Icon
      ctx.fillStyle = '#090C11';
      ctx.fillRect(Math.round(fob.x - 16), Math.round(fob.y - 16), 32, 32);
      ctx.fillStyle = fob.flash > 0 ? '#FFFFFF' : '#1E293B';
      ctx.fillRect(Math.round(fob.x - 13), Math.round(fob.y - 13), 26, 26);
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(fob.x - 6), Math.round(fob.y - 6), 12, 12);
      // HP bar + Siege timer
      const pct = Math.max(0, fob.hp / Math.max(1, fob.maxHp));
      ctx.fillStyle = '#090B10';
      ctx.fillRect(Math.round(fob.x - 24), Math.round(fob.y - 26), 48, 5);
      ctx.fillStyle = pct > 0.45 ? color : '#EF4444';
      ctx.fillRect(Math.round(fob.x - 23), Math.round(fob.y - 25), Math.round(46 * pct), 3);
      ctx.fillStyle = color;
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        done ? 'FOB SEGURA' : `FOB ${Math.ceil(fob.remainingSec)}s`,
        fob.x,
        fob.y - fob.radius - 7
      );
      ctx.restore();
    }

    // 2.2b King of the Hill Control Ring
    if (this.mode === '4p_koth') {
      const hillX = this.map.width / 2;
      const hillY = this.map.height / 2;
      const hillR = 78;
      const ringColor = this.kothContested
        ? '#FACC15'
        : this.kothOwnerId !== null
          ? PLAYER_COLORS[this.kothOwnerId % PLAYER_COLORS.length]
          : '#38BDF8';
      ctx.save();
      ctx.fillStyle = this.kothContested ? 'rgba(250, 204, 21, 0.16)' : 'rgba(56, 189, 248, 0.10)';
      ctx.beginPath();
      ctx.arc(hillX, hillY, hillR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (this.kothOwnerId !== null) {
        const pct = Math.min(1, (this.kothScores[this.kothOwnerId] ?? 0) / 100);
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(hillX, hillY, hillR - 6, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = ringColor;
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        this.kothContested
          ? '¡COLINA EN DISPUTA!'
          : this.kothOwnerId !== null
            ? `P${this.kothOwnerId + 1} ${Math.round(this.kothScores[this.kothOwnerId] ?? 0)}%`
            : 'COLINA DE CONTROL',
        hillX,
        hillY - hillR - 8
      );
      ctx.restore();
    }

    // 2.2c Deployed Allied Auto-Turrets & Supply Pods
    for (const tr of this.alliedTurrets) {
      const tx = Math.round(tr.x);
      const ty = Math.round(tr.y);
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.arc(tx, ty + 3, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(tx - 10, ty - 10, 20, 20);
      ctx.fillStyle = tr.color;
      ctx.fillRect(tx - 7, ty - 7, 14, 14);
      ctx.translate(tx, ty);
      ctx.rotate(tr.angle);
      ctx.fillStyle = '#090B10';
      ctx.fillRect(0, -3, 16, 6);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(1, -2, 14, 4);
      ctx.restore();
      const pct = Math.max(0, tr.life / Math.max(1, tr.maxLife));
      ctx.fillStyle = '#090B10';
      ctx.fillRect(tx - 10, ty - 16, 20, 3);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(tx - 9, ty - 15, Math.round(18 * pct), 1.5);
    }

    for (const pod of this.supplyPods) {
      const px = Math.round(pod.x);
      const groundY = Math.round(pod.y);
      const py = Math.round(pod.y - pod.z * 0.78);
      const accent =
        pod.kind === 'scrap'
          ? '#FBBF24'
          : pod.kind === 'repair'
            ? '#34D399'
            : pod.kind === 'armor'
              ? '#F59E0B'
              : '#38BDF8';
      ctx.save();
      if (!pod.landed) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(px, groundY, Math.max(10, 26 - pod.z * 0.08), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        // Parachute canopy + cords
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px - 12, py - 24);
        ctx.lineTo(px - 6, py - 8);
        ctx.moveTo(px + 12, py - 24);
        ctx.lineTo(px + 6, py - 8);
        ctx.stroke();
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.arc(px, py - 24, 15, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(px, py - 24, 6, Math.PI, 0);
        ctx.fill();
      }
      ctx.fillStyle = '#090B10';
      ctx.fillRect(px - 11, py - 11, 22, 22);
      ctx.fillStyle = '#334155';
      ctx.fillRect(px - 9, py - 9, 18, 18);
      ctx.fillStyle = accent;
      ctx.fillRect(px - 5, py - 5, 10, 10);
      ctx.restore();
    }

    // 2.2d Explosive Barrels, Energy Gates & Shrinking Storm Zone
    this.renderArenaLiveSystems(ctx);

    // 2a. Deployed Proximity Mines & Mortar Target Zones
    for (const m of this.mines) {
      const mx = Math.round(m.x);
      const my = Math.round(m.y);
      const armed = m.armTimer <= 0;
      const blink = armed && Math.floor(this.elapsedSeconds * 8 + m.id) % 2 === 0;
      if (m.isHeavyAT) {
        ctx.fillStyle = '#090B10';
        ctx.fillRect(mx - 8, my - 8, 16, 16);
        ctx.fillStyle = '#78350F';
        ctx.fillRect(mx - 7, my - 7, 14, 14);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(mx - 5, my - 5, 10, 10);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(mx - 3, my - 3, 6, 6);
        ctx.fillStyle = blink ? '#F43F5E' : armed ? '#FACC15' : '#94A3B8';
        ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
      } else {
        ctx.fillStyle = '#090B10';
        ctx.fillRect(mx - 6, my - 6, 12, 12);
        ctx.fillStyle = '#334155';
        ctx.fillRect(mx - 5, my - 5, 10, 10);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(mx - 3, my - 3, 6, 6);
        ctx.fillStyle = blink ? '#EF4444' : armed ? '#FACC15' : '#64748B';
        ctx.fillRect(mx - 1, my - 1, 2, 2);
      }
    }

    for (const p of this.projectiles) {
      if (!p.isMortar || typeof p.targetX !== 'number' || typeof p.targetY !== 'number') continue;
      const rx = Math.round(p.targetX);
      const ry = Math.round(p.targetY);
      const rad = Math.round(p.blastRadius ?? 56);
      const pulse = Math.floor(this.elapsedSeconds * 12) % 2 === 0;
      ctx.save();
      ctx.strokeStyle = pulse ? 'rgba(249, 115, 22, 0.72)' : 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(rx, ry, rad * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#FB923C';
      ctx.fillRect(rx - 3, ry - 1, 6, 2);
      ctx.fillRect(rx - 1, ry - 3, 2, 6);
      ctx.restore();
    }

    // 2b. Tactical Air Strike Target Reticles on ground
    this.renderAirStrikeGroundReticles(ctx);

    // 3. Pickups & Dynamic Power-Ups
    for (const pk of this.pickups) {
      // Blink warning right before expiring
      if (pk.life < 3.2 && Math.floor(pk.life * 8) % 2 === 0) continue;

      const px = Math.round(pk.x);
      const bob = Math.sin(this.elapsedSeconds * 5 + pk.id) * 2;
      const py = Math.round(pk.y - pk.z * 0.78 + bob);
      const groundY = Math.round(pk.y - Math.max(0, pk.z - 6) * 0.25);

      // Ground shadow / pulsing beacon for map power-ups
      if (pk.kind !== 'scrap') {
        const pulse = 0.22 + 0.14 * Math.sin(this.elapsedSeconds * 6 + pk.id);
        const auraColor =
          pk.kind === 'repair'
            ? `rgba(16, 185, 129, ${pulse})`
            : pk.kind === 'armor'
              ? `rgba(245, 158, 11, ${pulse})`
              : `rgba(56, 189, 248, ${pulse})`;
        ctx.fillStyle = auraColor;
        ctx.fillRect(px - 10, groundY - 5, 20, 10);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(px - 5, groundY + 2, 10, 4);
      }

      if (pk.kind === 'scrap') {
        ctx.fillStyle = '#090B10';
        ctx.fillRect(px - 6, py - 6, 12, 12);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(px - 5, py - 5, 10, 10);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(px - 2, py - 2, 4, 4);
      } else if (pk.kind === 'repair') {
        // Health Pack Crate (white medkit with emerald trim & red/green cross)
        ctx.fillStyle = '#090B10';
        ctx.fillRect(px - 8, py - 8, 16, 16);
        ctx.fillStyle = '#059669';
        ctx.fillRect(px - 7, py - 7, 14, 14);
        ctx.fillStyle = '#ECFDF5';
        ctx.fillRect(px - 5, py - 5, 10, 10);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(px - 3, py - 1, 6, 2);
        ctx.fillRect(px - 1, py - 3, 2, 6);
      } else if (pk.kind === 'armor') {
        // Armor Upgrade Plate (steel-cobalt badge with golden chevron shield)
        ctx.fillStyle = '#090B10';
        ctx.fillRect(px - 8, py - 8, 16, 16);
        ctx.fillStyle = '#1E3A8A';
        ctx.fillRect(px - 7, py - 7, 14, 14);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(px - 5, py - 5, 10, 10);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(px - 3, py - 3, 6, 3);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(px - 2, py + 1, 4, 3);
      } else {
        // Speed Boost Canister (electric cyan thruster chevron)
        ctx.fillStyle = '#090B10';
        ctx.fillRect(px - 8, py - 8, 16, 16);
        ctx.fillStyle = '#0284C7';
        ctx.fillRect(px - 7, py - 7, 14, 14);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(px - 5, py - 5, 10, 10);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(px - 2, py - 4, 4, 2);
        ctx.fillRect(px - 4, py - 2, 8, 2);
        ctx.fillRect(px - 1, py + 1, 2, 3);
      }
    }

    // 4. Sniper laser telegraphs
    for (const t of this.tanks) {
      if (!t.isPlayer && t.alive && t.enemyTier === 'sniper' && t.fireCooldown < 0.45) {
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(Math.round(t.x), Math.round(t.y - t.z * 0.75));
        ctx.lineTo(
          Math.round(t.x + Math.cos(t.turretAngle) * 260),
          Math.round(t.y - t.z * 0.75 + Math.sin(t.turretAngle) * 260)
        );
        ctx.stroke();
      }
    }

    // 4b. Z-axis projected cast ground shadows (rendered beneath all tanks & projectiles)
    const sortedTanks = [...this.tanks]
      .filter((t) => t.alive)
      .sort((a, b) => a.y + a.z - (b.y + b.z));

    for (const tank of sortedTanks) {
      if (tank.falling && tank.z < -16) continue;
      const support = this.getSupportHeight(tank.x, tank.y, tank.z);
      const groundY = support.hasFloor ? tank.y - support.floorZ * 0.78 : tank.y;
      const clearanceZ = support.hasFloor
        ? Math.max(0, tank.z - support.floorZ)
        : Math.max(0, tank.z) + 20;
      const fallFade = tank.z < 0 ? Math.max(0, 1 + tank.z / 16) : 1;
      const dimFactor = (support.hasFloor ? 1 : 0.34) * fallFade;

      if (tank.enemyTier === 'boss') {
        drawBossCastShadow(
          ctx,
          tank.x,
          groundY,
          clearanceZ,
          tank.bodyAngle,
          tank.turretAngle,
          tank.recoil,
          { bossVariant: tank.bossVariant, dimFactor }
        );
      } else {
        drawTankCastShadow(
          ctx,
          tank.x,
          groundY,
          clearanceZ,
          tank.bodyAngle,
          tank.turretAngle,
          tank.recoil,
          {
            chassis: tank.chassis,
            turret: tank.turret,
            camo: tank.config?.camo ?? 'olive',
            skin: tank.config?.skin ?? 'standard',
            isEnemy: !tank.isPlayer,
            enemyTier: tank.enemyTier,
          },
          {
            scale: 1.08,
            downed: tank.downed,
            dimFactor,
          }
        );
      }
    }

    for (const p of this.projectiles) {
      const support = this.getSupportHeight(p.x, p.y, p.z);
      const groundY = support.hasFloor ? p.y - support.floorZ * 0.78 : p.y;
      const clearanceZ = support.hasFloor
        ? Math.max(0, p.z - support.floorZ)
        : Math.max(0, p.z) + 20;
      const dimFactor = support.hasFloor ? 1 : 0.32;
      const r = p.radius;
      const proj = computeProjectedShadow({
        z: clearanceZ,
        baseHeight: 2,
        footprintLength: r * 2 + 2,
      });

      const sx = Math.round(p.x + proj.offsetX);
      const sy = Math.round(groundY + proj.offsetY);
      const castLen = Math.max(r * 2 + 2, Math.round(proj.castLength));
      const umbraLen = Math.max(r * 2, Math.round(castLen * 0.68));
      const thickness = Math.max(2, Math.round(r * 1.45 * proj.scale));

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(proj.castAngle);
      ctx.fillStyle = '#04060A';

      // Soft outer penumbra streak along sun ray
      ctx.globalAlpha = proj.penumbraAlpha * dimFactor;
      ctx.fillRect(
        -Math.round(castLen * 0.5),
        -Math.round((thickness + 1) * 0.5),
        castLen,
        thickness + 1
      );

      // Crisp inner umbra core
      ctx.globalAlpha = proj.umbraAlpha * dimFactor;
      ctx.fillRect(
        -Math.round(umbraLen * 0.5),
        -Math.round(thickness * 0.5),
        umbraLen,
        thickness
      );
      ctx.restore();
    }

    // 5. Tanks sorted by Y + Z for clean top-down depth
    for (const tank of sortedTanks) {
      if (tank.enemyTier === 'boss') {
        const bossOverloadFlash =
          tank.flashTimer > 0 || (Boolean(tank.dying) && Math.floor(performance.now() / 55) % 2 === 0);
        drawBossDreadnought(
          ctx,
          tank.x,
          tank.y,
          tank.z,
          tank.bodyAngle,
          tank.turretAngle,
          tank.treadFrame,
          tank.recoil,
          bossOverloadFlash,
          { bossVariant: tank.bossVariant, skipShadow: true }
        );
      } else {
        drawPixelTank(
          ctx,
          tank.x,
          tank.y,
          tank.z,
          tank.bodyAngle,
          tank.turretAngle,
          tank.treadFrame,
          tank.recoil,
          {
            chassis: tank.chassis,
            turret: tank.turret,
            camo: tank.config?.camo ?? 'olive',
            skin: tank.config?.skin ?? 'standard',
            decal: tank.isPlayer ? tank.config?.decal ?? 'none' : 'none',
            isEnemy: !tank.isPlayer && !tank.isWingman,
            enemyTier: tank.enemyTier,
          },
          {
            scale: 1.08,
            playerBadgeColor: tank.isPlayer
              ? PLAYER_COLORS[tank.id % PLAYER_COLORS.length]
              : tank.isWingman
                ? '#38BDF8'
                : undefined,
            shieldRatio: tank.maxShield > 0 ? tank.shield / tank.maxShield : 0,
            deflectorActive: tank.deflectorTimer > 0,
            kamikazeWarning: !tank.isPlayer && !tank.isWingman && tank.enemyTier === 'kamikaze',
            damageScars: tank.damageScars,
            flashHit: tank.flashTimer > 0,
            downed: tank.downed,
            turbo: tank.turboTimer > 0,
            timeSec: this.elapsedSeconds,
            skipShadow: true,
          }
        );
      }

      // Directional glowing cyan front energy shield on Shield Bearer enemies
      if (!tank.isPlayer && tank.enemyTier === 'shield_bearer' && tank.alive && !tank.dying) {
        const px = Math.round(tank.x);
        const py = Math.round(tank.y - tank.z * 0.75);
        const r = tank.radius + 7;
        ctx.save();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(px, py, r, tank.bodyAngle - 0.9, tank.bodyAngle + 0.9);
        ctx.stroke();
        ctx.strokeStyle = '#67E8F9';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px, py, r, tank.bodyAngle - 0.85, tank.bodyAngle + 0.85);
        ctx.stroke();
        ctx.restore();
      }

      // Twin spinning rotor aura on airborne Repair Drones
      if (!tank.isPlayer && tank.enemyTier === 'repair_drone' && tank.alive && !tank.dying) {
        const px = Math.round(tank.x);
        const py = Math.round(tank.y - tank.z * 0.75);
        const spin = this.elapsedSeconds * 18 + tank.id;
        ctx.save();
        ctx.strokeStyle = 'rgba(134, 239, 172, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, tank.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(247, 254, 231, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px + Math.cos(spin) * 14, py + Math.sin(spin) * 14);
        ctx.lineTo(px - Math.cos(spin) * 14, py - Math.sin(spin) * 14);
        ctx.moveTo(px + Math.cos(spin + Math.PI / 2) * 14, py + Math.sin(spin + Math.PI / 2) * 14);
        ctx.lineTo(px - Math.cos(spin + Math.PI / 2) * 14, py - Math.sin(spin + Math.PI / 2) * 14);
        ctx.stroke();
        ctx.restore();
      }

      // Prestige golden aura border on P1 / player tanks
      if (tank.isPlayer && this.prestigeLevel > 0 && !tank.downed) {
        const px = Math.round(tank.x);
        const py = Math.round(tank.y - tank.z * 0.75);
        const rad = tank.radius + 7;
        ctx.save();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(px - rad - 1, py - 1, 3, 2);
        ctx.fillRect(px + rad - 2, py - 1, 3, 2);
        ctx.restore();
      }

      // Charge-shot arc gauge, Cryo slow ring & Ready flash ring
      if (tank.slowTimer && tank.slowTimer > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.78)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(Math.round(tank.x), Math.round(tank.y - tank.z * 0.75), tank.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (tank.readyFlashTimer && tank.readyFlashTimer > 0) {
        const p = 1 - tank.readyFlashTimer / 0.85;
        ctx.save();
        ctx.strokeStyle = `rgba(52, 211, 153, ${Math.max(0, 1 - p)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(Math.round(tank.x), Math.round(tank.y - tank.z * 0.75), tank.radius + 6 + p * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (tank.chargeTime && tank.chargeTime > 0.14) {
        const pct = Math.min(1, tank.chargeTime / 0.82);
        ctx.save();
        ctx.strokeStyle = pct >= 1 ? '#67E8F9' : '#FACC15';
        ctx.lineWidth = pct >= 1 ? 3 : 2;
        ctx.beginPath();
        ctx.arc(
          Math.round(tank.x),
          Math.round(tank.y - tank.z * 0.75),
          tank.radius + 8,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * pct
        );
        ctx.stroke();
        ctx.restore();
      }

      // World-space miniature HP bar / Downed rescue ring
      const bx = Math.round(tank.x);
      const by = Math.round(tank.y - tank.z * 0.75 - (tank.enemyTier === 'boss' ? 32 : 20));
      if (tank.downed) {
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(Math.round(tank.x), Math.round(tank.y), 24, 0, Math.PI * 2);
        ctx.stroke();
        if (tank.reviveProgress > 0) {
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(
            Math.round(tank.x),
            Math.round(tank.y),
            24,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * tank.reviveProgress
          );
          ctx.stroke();
        }
        ctx.fillStyle = '#FCA5A5';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('RESCATE', bx, by);
      } else if (tank.isWingman) {
        ctx.fillStyle = '#090B10';
        ctx.fillRect(bx - 13, by, 26, 4);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(bx - 12, by + 1, Math.round(24 * (tank.hp / Math.max(1, tank.maxHp))), 2);
        ctx.fillStyle = '#7DD3FC';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('IA', bx, by - 3);
      } else if (!tank.isPlayer && tank.enemyTier !== 'boss' && tank.hp < tank.maxHp) {
        ctx.fillStyle = '#090B10';
        ctx.fillRect(bx - 13, by, 26, 4);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(bx - 12, by + 1, Math.round(24 * (tank.hp / tank.maxHp)), 2);
      } else if (tank.isPlayer) {
        ctx.fillStyle = this.prestigeLevel > 0 ? '#FACC15' : PLAYER_COLORS[tank.id % PLAYER_COLORS.length];
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(this.prestigeLevel > 0 ? `★P${tank.id + 1}` : `P${tank.id + 1}`, bx, by);
      }

      // Orbiting Escort Drone visual
      if (tank.isPlayer && tank.alive && !tank.downed && tank.passiveModule === 'escort_drone') {
        const orbitA = this.elapsedSeconds * 2.2 + tank.id * 1.4;
        const dx = Math.round(tank.x + Math.cos(orbitA) * 32);
        const dy = Math.round(tank.y + Math.sin(orbitA) * 26 - (tank.z + 18) * 0.75);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(dx, Math.round(tank.y + Math.sin(orbitA) * 26 + 2), 6, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(dx - 6, dy - 6, 12, 12);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(dx - 4, dy - 4, 8, 8);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(dx - 1.5, dy - 1.5, 3, 3);
      }
    }

    // 5b. Auto-Aim Pixel Lock-On Reticle
    if (this.autoAimEnabled && this.autoAimTargets.size > 0) {
      const pulse = Math.sin(this.elapsedSeconds * 11) > 0 ? 15 : 13;
      const arm = 5;
      for (const [playerId, lock] of this.autoAimTargets) {
        const pt = this.tanks.find((t) => t.id === playerId && t.alive && !t.downed);
        if (!pt) continue;
        const tx = Math.round(lock.x);
        const ty = Math.round(lock.y - lock.z * 0.75);
        const px = Math.round(pt.x + Math.cos(pt.turretAngle) * 18);
        const py = Math.round(pt.y - pt.z * 0.75 + Math.sin(pt.turretAngle) * 18);

        ctx.save();
        ctx.strokeStyle = lock.hasLos ? 'rgba(250, 204, 21, 0.24)' : 'rgba(56, 189, 248, 0.16)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);

        const reticleColor = lock.hasLos ? '#FACC15' : '#38BDF8';
        // Dark outline brackets
        ctx.fillStyle = '#05070A';
        ctx.fillRect(tx - pulse - 1, ty - pulse - 1, arm + 2, 3);
        ctx.fillRect(tx - pulse - 1, ty - pulse - 1, 3, arm + 2);
        ctx.fillRect(tx + pulse - arm - 1, ty - pulse - 1, arm + 2, 3);
        ctx.fillRect(tx + pulse - 2, ty - pulse - 1, 3, arm + 2);
        ctx.fillRect(tx - pulse - 1, ty + pulse - 2, arm + 2, 3);
        ctx.fillRect(tx - pulse - 1, ty + pulse - arm - 1, 3, arm + 2);
        ctx.fillRect(tx + pulse - arm - 1, ty + pulse - 2, arm + 2, 3);
        ctx.fillRect(tx + pulse - 2, ty + pulse - arm - 1, 3, arm + 2);

        // Bright pixel lock brackets
        ctx.fillStyle = reticleColor;
        ctx.fillRect(tx - pulse, ty - pulse, arm, 2);
        ctx.fillRect(tx - pulse, ty - pulse, 2, arm);
        ctx.fillRect(tx + pulse - arm, ty - pulse, arm, 2);
        ctx.fillRect(tx + pulse - 1, ty - pulse, 2, arm);
        ctx.fillRect(tx - pulse, ty + pulse - 1, arm, 2);
        ctx.fillRect(tx - pulse, ty + pulse - arm, 2, arm);
        ctx.fillRect(tx + pulse - arm, ty + pulse - 1, arm, 2);
        ctx.fillRect(tx + pulse - 1, ty + pulse - arm, 2, arm);
        ctx.restore();
      }
    }

    // 6. Projectiles (crisp pixel bolts, piercing cyan railgun beams & lobbed mortar shells)
    for (const beam of this.activeLaserBeams) {
      ctx.save();
      const outerW = 7 + beam.heat * 5;
      const midW = 3.5 + beam.heat * 2.5;
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.36)';
      ctx.lineWidth = outerW;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();

      ctx.strokeStyle = beam.color;
      ctx.lineWidth = midW;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();

      ctx.strokeStyle = '#FFF1F2';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();

      // Beam impact flare
      ctx.fillStyle = '#FFF1F2';
      ctx.beginPath();
      ctx.arc(beam.x2, beam.y2, 3.5 + beam.heat * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const p of this.projectiles) {
      const px = Math.round(p.x);
      const py = Math.round(p.y - p.z * 0.78);
      const r = p.radius;
      const boltColor = p.bouncedOnce ? '#38BDF8' : p.color;
      const speed = Math.hypot(p.vx, p.vy) || 1;
      const dx = p.vx / speed;
      const dy = p.vy / speed;
      const ang = Math.atan2(dy, dx);

      if (p.weapon === 'railgun' || p.weapon === 'rail_salvo') {
        ctx.save();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.32)';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px - dx * 26, py - dy * 26);
        ctx.lineTo(px + dx * 6, py + dy * 6);
        ctx.stroke();

        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px - dx * 20, py - dy * 20);
        ctx.lineTo(px + dx * 7, py + dy * 7);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px - dx * 14, py - dy * 14);
        ctx.lineTo(px + dx * 8, py + dy * 8);
        ctx.stroke();

        // Ionized shock rings + sharp tungsten flechette tip
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
        ctx.lineWidth = 1.4;
        for (const ox of [-9, -3]) {
          ctx.beginPath();
          ctx.ellipse(ox, 0, 1.5, r * 1.15, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-4, -2.5);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4, 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        continue;
      }

      if (p.weapon === 'missile' || p.weapon === 'napalm' || p.isHoming) {
        const sc = Math.max(1.0, r * 0.24);
        // Contrail gradient behind rocket
        ctx.save();
        const trailHex = p.trailColor || (p.weapon === 'napalm' ? '#F97316' : '#FDE047');
        const tx = px - dx * 22 * sc;
        const ty = py - dy * 22 * sc;
        const tGrad = ctx.createLinearGradient(tx, ty, px, py);
        tGrad.addColorStop(0, 'rgba(203, 213, 225, 0)');
        tGrad.addColorStop(0.65, 'rgba(226, 232, 240, 0.45)');
        tGrad.addColorStop(1, trailHex);
        ctx.strokeStyle = tGrad;
        ctx.lineWidth = 3.2 * sc;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px - dx * 6 * sc, py - dy * 6 * sc);
        ctx.stroke();

        // Detailed composite rocket sprite (delta tail fins, brushed hull, hazard band, warhead cone, thruster plume)
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.scale(sc, sc);

        // Flickering exhaust flame plume
        const flicker = 0.8 + Math.sin(this.elapsedSeconds * 48 + p.id) * 0.25;
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.moveTo(-7, -2.4);
        ctx.lineTo(-7 - 8.5 * flicker, 0);
        ctx.lineTo(-7, 2.4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.moveTo(-7, -1.2);
        ctx.lineTo(-7 - 4.8 * flicker, 0);
        ctx.lineTo(-7, 1.2);
        ctx.closePath();
        ctx.fill();

        // Dark crisp outer silhouette
        ctx.fillStyle = '#090B10';
        ctx.beginPath();
        ctx.moveTo(-8, -5.5);
        ctx.lineTo(-2, -3.6);
        ctx.lineTo(5.5, -3.6);
        ctx.lineTo(11, 0);
        ctx.lineTo(5.5, 3.6);
        ctx.lineTo(-2, 3.6);
        ctx.lineTo(-8, 5.5);
        ctx.lineTo(-6.5, 0);
        ctx.closePath();
        ctx.fill();

        // Swept tail fins
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(-7, -4.6);
        ctx.lineTo(-3, -2.5);
        ctx.lineTo(-6.2, -1.8);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-7, 4.6);
        ctx.lineTo(-3, 2.5);
        ctx.lineTo(-6.2, 1.8);
        ctx.closePath();
        ctx.fill();

        // Metallic brushed fuselage + yellow hazard ring
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(-6, -2.3, 10.5, 4.6);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(1, -2.3, 2, 4.6);

        // Painted ogive warhead cone
        ctx.fillStyle = boltColor;
        ctx.beginPath();
        ctx.moveTo(4.2, -2.5);
        ctx.lineTo(10, 0);
        ctx.lineTo(4.2, 2.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(-4, -1.5, 7, 1);
        ctx.restore();
        continue;
      }

      if (p.isMortar) {
        const sc = Math.max(1.0, (r + Math.min(4, p.z * 0.04)) * 0.24);
        // Ground contact shadow beneath arcing artillery shell
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
        ctx.beginPath();
        ctx.ellipse(Math.round(p.x), Math.round(p.y), Math.max(3, r * 0.85), Math.max(2, r * 0.55), 0, 0, Math.PI * 2);
        ctx.fill();

        // Rotate mortar shell along flight direction + pitch hint from vz
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.scale(sc, sc);

        // Outer crisp rim
        ctx.fillStyle = '#090B10';
        ctx.beginPath();
        ctx.ellipse(0, 0, 7.5, 4.8, 0, 0, Math.PI * 2);
        ctx.fill();
        // Cruciform tail fins
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.moveTo(-8, -4.8);
        ctx.lineTo(-3.5, -2.6);
        ctx.lineTo(-3.5, 2.6);
        ctx.lineTo(-8, 4.8);
        ctx.closePath();
        ctx.fill();
        // Teardrop casing
        ctx.fillStyle = p.fromPlayer ? '#94A3B8' : '#57534E';
        ctx.beginPath();
        ctx.ellipse(0.6, 0, 6.2, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        // Glowing driving band + hot tracer core
        ctx.fillStyle = '#EA580C';
        ctx.fillRect(1.5, -3.3, 2, 6.6);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(-5.8, -1.5, 2.5, 3);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(-2, -2, 4, 1.2);
        ctx.restore();
        continue;
      }

      if (p.weapon === 'flamer') {
        const fr = Math.round(r + (0.44 - Math.max(0, Math.min(0.44, p.life))) * 14);
        ctx.save();
        ctx.globalAlpha = Math.max(0.28, Math.min(0.95, p.life / 0.44));
        const flGrad = ctx.createRadialGradient(px, py, 1, px, py, fr * 1.25);
        flGrad.addColorStop(0, '#FEF9C3');
        flGrad.addColorStop(0.38, '#FACC15');
        flGrad.addColorStop(0.72, '#EA580C');
        flGrad.addColorStop(1, 'rgba(124, 45, 18, 0)');
        ctx.fillStyle = flGrad;
        ctx.beginPath();
        ctx.arc(px, py, fr * 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      const cbPal = resolveProjectilePalette(this.colorblindMode, !p.fromPlayer, Boolean(p.isCharged));
      const drawBoltColor = this.colorblindMode ? cbPal.fill : boltColor;

      // Smooth HD glowing tracer contrail & machined AP tracer shell
      const trailHex = p.trailColor || drawBoltColor;
      const trailLen = p.trailColor ? 22 : p.isCharged ? 24 : 15;
      const tx = px - dx * trailLen;
      const ty = py - dy * trailLen;

      ctx.save();
      const tailGrad = ctx.createLinearGradient(tx, ty, px, py);
      tailGrad.addColorStop(0, 'rgba(0,0,0,0)');
      tailGrad.addColorStop(1, trailHex);
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = Math.max(2, r * 1.35);
      ctx.lineCap = 'round';
      ctx.globalAlpha = p.trailColor ? 0.8 : 0.65;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(px, py);
      ctx.stroke();

      // Soft bloom halo around bolt
      const haloR = r * 2.8;
      const haloGrad = ctx.createRadialGradient(px, py, 0.5, px, py, haloR);
      haloGrad.addColorStop(0, drawBoltColor);
      haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(px, py, haloR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (this.colorblindMode && !p.fromPlayer) {
        // Distinct diamond silhouette for enemy projectiles in colorblind mode
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = cbPal.outline;
        ctx.fillRect(-r - 2, -r - 2, (r + 2) * 2, (r + 2) * 2);
        ctx.fillStyle = cbPal.fill;
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.fillStyle = cbPal.core;
        ctx.fillRect(-1.5, -1.5, 3, 3);
        ctx.restore();
      } else {
        // Oriented tapered AP shell silhouette with dark crisp rim, collar band & incandescent nose
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        const len = Math.max(r * 1.8, p.isCharged ? r * 2.6 : r * 1.9);
        ctx.fillStyle = this.colorblindMode ? cbPal.outline : '#07090D';
        ctx.beginPath();
        ctx.moveTo(-len * 0.65, -r - 1);
        ctx.lineTo(len * 0.2, -r - 0.8);
        ctx.lineTo(len * 0.92, 0);
        ctx.lineTo(len * 0.2, r + 0.8);
        ctx.lineTo(-len * 0.65, r + 1);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = drawBoltColor;
        ctx.beginPath();
        ctx.moveTo(-len * 0.55, -r * 0.85);
        ctx.lineTo(len * 0.16, -r * 0.8);
        ctx.lineTo(len * 0.78, 0);
        ctx.lineTo(len * 0.16, r * 0.8);
        ctx.lineTo(-len * 0.55, r * 0.85);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = this.colorblindMode ? cbPal.core : '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(len * 0.18, 0, len * 0.34, Math.max(1, r * 0.45), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 6b. Directional Tank Headlights & Environmental Ambient Glows
    this.renderAtmosphereLights(ctx);

    // 7. Visibility Shroud (Weather or Blackout Arena Event), Particles, Fauna & Dynamic Weather
    const weatherFx = getWeatherGameplayEffects(this.map.weather);
    const isBlackout = this.activeEvent?.kind === 'blackout';
    const shroudAlpha = isBlackout ? Math.max(0.76, weatherFx.shroudAlpha) : weatherFx.shroudAlpha;
    if (shroudAlpha > 0) {
      const visionAnchors: { x: number; y: number; radius: number }[] = [];
      for (const t of this.tanks) {
        if (!t.alive || t.dying) continue;
        if (!t.isPlayer || t.isBot) continue;
        const baseR =
          (isBlackout ? 135 : weatherFx.visibilityRadius) +
          (t.z > 4 ? 22 : 0) +
          (t.turboTimer > 0 ? 25 : 0);
        visionAnchors.push({
          x: t.x,
          y: t.y - t.z * 0.75,
          radius: t.downed ? Math.max(95, Math.round(baseR * 0.65)) : baseR,
        });
      }
      if (visionAnchors.length > 0) {
        this.particles.renderVisibilityShroud(
          ctx,
          visionAnchors,
          shroudAlpha,
          this.map.portal
        );
      }
    }
    for (const sm of this.smokeScreens) {
      const alpha = Math.min(1, sm.ttl / 1.4) * 0.62;
      ctx.save();
      ctx.globalAlpha = alpha;
      const grad = ctx.createRadialGradient(sm.x, sm.y, 4, sm.x, sm.y, sm.r);
      grad.addColorStop(0, 'rgba(203, 213, 225, 0.85)');
      grad.addColorStop(0.55, 'rgba(100, 116, 139, 0.62)');
      grad.addColorStop(1, 'rgba(51, 65, 85, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    this.particles.renderParticles(ctx);
    this.particles.renderAmbientFauna(ctx);
    this.particles.renderWeather(ctx);

    // 7b. High-Altitude Air Strike Aircraft, Shadows & Falling Ordnance
    this.renderAirStrikes(ctx);

    // 7c. Sniper Telegraph Lasers, MK-12 Boss Sweep Beam & Offscreen Threat Chevrons
    for (const tank of this.tanks) {
      if (!tank.alive || tank.dying) continue;
      if (!tank.isPlayer && tank.enemyTier === 'sniper' && tank.sniperLockTargetId != null) {
        const tgt = this.tanks.find((pl) => pl.id === tank.sniperLockTargetId && pl.alive && !pl.downed);
        if (tgt) {
          ctx.save();
          ctx.strokeStyle = 'rgba(232, 121, 249, 0.42)';
          ctx.lineWidth = 1;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(tank.x, tank.y - tank.z * 0.75);
          ctx.lineTo(tgt.x, tgt.y - tgt.z * 0.75);
          ctx.stroke();
          ctx.restore();
        }
      }
      if (!tank.isPlayer && tank.enemyTier === 'boss') {
        const isTelegraph = Boolean(tank.bossLaserTelegraph && tank.bossLaserTelegraph > 0);
        const isLive = Boolean(tank.bossLaserActive && tank.bossLaserActive > 0);
        if (isTelegraph || isLive) {
          const ex = tank.x + Math.cos(tank.turretAngle) * 440;
          const ey = tank.y + Math.sin(tank.turretAngle) * 440;
          ctx.save();
          if (isTelegraph) {
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
            ctx.lineWidth = 3;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.moveTo(tank.x, tank.y - 6);
            ctx.lineTo(ex, ey - 6);
            ctx.stroke();
          } else {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.lineWidth = 18;
            ctx.beginPath();
            ctx.moveTo(tank.x, tank.y - 6);
            ctx.lineTo(ex, ey - 6);
            ctx.stroke();
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(tank.x, tank.y - 6);
            ctx.lineTo(ex, ey - 6);
            ctx.stroke();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(tank.x, tank.y - 6);
            ctx.lineTo(ex, ey - 6);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }

    // Directional edge indicators for off-screen bosses, snipers, mortars, conquest bases & hostiles
    const threatPoints: { x: number; y: number; color: string; label: string; priority: number }[] = [];
    const viewCx = this.camSrcX + this.camSrcW / 2;
    const viewCy = this.camSrcY + this.camSrcH / 2;
    const isMegaMap = this.map.width > this.camSrcW + 64 || this.map.height > this.camSrcH + 64;

    for (const t of this.tanks) {
      if (t.isPlayer || t.isWingman || !t.alive || t.dying) continue;
      if (t.enemyTier === 'boss') {
        threatPoints.push({ x: t.x, y: t.y, color: '#F59E0B', label: 'JEFE', priority: 0 });
      } else if (t.enemyTier === 'sniper' && t.sniperLockTargetId != null) {
        threatPoints.push({ x: t.x, y: t.y, color: '#E879F9', label: '!', priority: 1 });
      }
    }
    for (const p of this.projectiles) {
      if (p.isMortar && !p.fromPlayer && p.targetX != null && p.targetY != null) {
        threatPoints.push({ x: p.targetX, y: p.targetY, color: '#FB923C', label: '▲', priority: 1 });
      }
    }
    for (const aw of this.artilleryWarnings) {
      threatPoints.push({ x: aw.x, y: aw.y, color: '#EF4444', label: 'ART', priority: 1 });
    }
    if (isMegaMap) {
      if (this.map.portal?.active) {
        threatPoints.push({
          x: this.map.portal.x,
          y: this.map.portal.y,
          color: '#38BDF8',
          label: 'PORTAL',
          priority: 2,
        });
      }
      for (const b of this.conquestBases) {
        if (b.owner !== 'allied') {
          threatPoints.push({
            x: b.x,
            y: b.y,
            color: b.owner === 'enemy' ? '#FB7185' : '#FACC15',
            label: b.label.slice(0, 1),
            priority: 2,
          });
        }
      }
      const offscreenEnemies = this.tanks
        .filter((t) => !t.isPlayer && !t.isWingman && t.alive && !t.dying && t.enemyTier !== 'boss')
        .sort((a, b) => Math.hypot(a.x - viewCx, a.y - viewCy) - Math.hypot(b.x - viewCx, b.y - viewCy))
        .slice(0, 3);
      for (const e of offscreenEnemies) {
        threatPoints.push({
          x: e.x,
          y: e.y,
          color: e.enemyTier === 'shield_bearer' ? '#22D3EE' : '#F43F5E',
          label: '',
          priority: 3,
        });
      }
    }

    const pulseOn = Math.floor(this.elapsedSeconds * 10) % 2 === 0;
    for (const tp of threatPoints) {
      const ind = computeOffscreenIndicator({
        targetX: tp.x,
        targetY: tp.y,
        viewX: this.camSrcX,
        viewY: this.camSrcY,
        viewW: this.camSrcW,
        viewH: this.camSrcH,
        margin: 24,
      });
      if (!ind.offscreen) continue;
      const isBoss = tp.priority === 0;
      const distMeters = Math.round(Math.hypot(tp.x - viewCx, tp.y - viewCy) / 16);
      ctx.save();
      ctx.translate(Math.round(ind.x), Math.round(ind.y));
      ctx.save();
      ctx.rotate(ind.angle);
      const sz = isBoss ? 12 : tp.priority === 3 ? 8 : 10;
      ctx.fillStyle = '#090C12';
      ctx.beginPath();
      ctx.moveTo(sz, 0);
      ctx.lineTo(-sz * 0.65, -sz * 0.72);
      ctx.lineTo(-sz * 0.65, sz * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = isBoss && pulseOn ? '#FFFFFF' : tp.color;
      ctx.beginPath();
      ctx.moveTo(sz - 2, 0);
      ctx.lineTo(-sz * 0.5, -sz * 0.5);
      ctx.lineTo(-sz * 0.5, sz * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (tp.label || (isMegaMap && tp.priority <= 2)) {
        const tag = tp.label ? (isMegaMap ? `${tp.label} ${distMeters}m` : tp.label) : `${distMeters}m`;
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(7, 10, 16, 0.85)';
        const tw = ctx.measureText(tag).width + 6;
        const ly = ind.y > this.camSrcY + this.camSrcH - 36 ? -15 : 15;
        ctx.fillRect(-tw / 2, ly - 5, tw, 11);
        ctx.fillStyle = tp.color;
        ctx.fillText(tag, 0, ly);
      }
      ctx.restore();
    }

    // 7d. Customizable Tactical Aim Crosshair for Mouse Control
    const p1Mouse = this.tanks.find(
      (t) => t.isPlayer && !t.isBot && t.alive && t.config?.controlScheme === 'keyboard_mouse'
    );
    if (p1Mouse && !this.paused && !this.ended) {
      this.renderCustomCrosshair(ctx, Math.round(this.mousePos.x), Math.round(this.mousePos.y));
    }

    ctx.restore();

    // 8. Post-Processing Layer (Color Grading, Chromatic Aberration, Trauma Screen Shake)
    let lowHpRatio = 1;
    for (const t of this.tanks) {
      if (t.isPlayer && !t.isBot && t.alive && !t.downed) {
        lowHpRatio = Math.min(lowHpRatio, t.hp / Math.max(1, t.maxHp));
      }
    }
    this.ctx.imageSmoothingEnabled = false;
    this.postProcessor.composite(this.ctx, this.map.biome, {
      enabled: this.postFxEnabled,
      lowHpRatio,
      camera: {
        srcX: this.camSrcX,
        srcY: this.camSrcY,
        srcW: this.camSrcW,
        srcH: this.camSrcH,
        dstW: this.canvas.width,
        dstH: this.canvas.height,
      },
    });
  }

  private handleKillstreakMilestone(killer?: TankEntity): void {
    const target =
      killer && killer.isPlayer && killer.alive && !killer.downed
        ? killer
        : this.tanks.find((t) => t.isPlayer && t.alive && !t.downed);
    if (!target) return;

    const isMilestone =
      this.combo === 3 || this.combo === 5 || this.combo === 8 || this.combo === 12;
    if (this.combo >= 2) {
      soundEngine.playComboStreakCue(this.combo, isMilestone);
    }

    if (this.combo === 3) {
      if (target.maxShield > 0) {
        target.shield = Math.min(target.maxShield, target.shield + 10);
      } else {
        target.hp = Math.min(target.maxHp, target.hp + 6);
      }
      this.particles.spawnFloatingText(
        target.x,
        target.y,
        target.z + 26,
        '¡EN RACHA x3! +CADENCIA',
        '#38BDF8',
        { fontSize: 9.5, isCritical: true, duration: 1.35, vz: 32 }
      );
    } else if (this.combo === 5) {
      if (target.maxShield > 0) {
        target.shield = Math.min(target.maxShield, target.shield + 20);
      }
      target.turboTimer = Math.max(target.turboTimer, 3.0);
      this.particles.spawnFloatingText(
        target.x,
        target.y,
        target.z + 28,
        '¡IMPARABLE x5! ESCUDO + TURBO',
        '#FACC15',
        { fontSize: 10, isCritical: true, duration: 1.5, vz: 34 }
      );
      soundEngine.playReadyChime('ability');
    } else if (this.combo === 8) {
      this.secondaryAmmo = Math.min(this.secondaryMaxAmmo, this.secondaryAmmo + 1);
      if (this.mode !== 'proving_grounds' && this.mode !== 'tutorial') {
        this.sessionScrapEarned += 25;
        this.callbacks.onScrapCollected(25);
      }
      this.particles.spawnFloatingText(
        target.x,
        target.y,
        target.z + 28,
        '¡DEVASTADOR x8! +1 SEC · +25 CH.',
        '#FB923C',
        { fontSize: 10.5, isCritical: true, duration: 1.6, vz: 36 }
      );
      soundEngine.playReadyChime('ability');
    } else if (this.combo === 12) {
      this.airStrikeCooldown = Math.max(0, this.airStrikeCooldown - 10);
      if (this.airStrikeCooldown <= 0.1) this.airStrikeCooldown = 0;
      this.particles.spawnFloatingText(
        target.x,
        target.y,
        target.z + 30,
        this.airStrikeCooldown === 0 ? '¡LEYENDA x12! AÉREO LISTO' : '¡LEYENDA x12! -10s AÉREO',
        '#34D399',
        { fontSize: 11, isCritical: true, duration: 1.8, vz: 38 }
      );
      soundEngine.playReadyChime('airstrike');
    }
  }

  private renderAtmosphereLights(ctx: CanvasRenderingContext2D): void {
    const isLowVis =
      this.map.weather !== 'clear' ||
      this.activeEvent?.kind === 'blackout' ||
      this.map.biome === 'asphalt' ||
      this.map.biome === 'foundry' ||
      this.map.biome === 'volcano' ||
      this.map.biome === 'citadel';
    const beamIntensity = isLowVis ? 0.28 : 0.14;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Tank directional dual headlights & dynamic muzzle flash illumination
    for (const tank of this.tanks) {
      if (!tank.alive || tank.dying || tank.downed) continue;
      if (!tank.isPlayer && tank.enemyTier === 'turret_bunker') continue;
      const hx = tank.x;
      const hy = tank.y - tank.z * 0.75;
      const ang = tank.turretAngle;
      const len = tank.isPlayer ? 142 : 104;
      const spread = tank.isPlayer ? 36 : 26;
      const tint = tank.isPlayer
        ? '254, 249, 195'
        : tank.enemyTier === 'boss'
          ? '251, 146, 60'
          : '248, 113, 113';

      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(ang);
      const grad = ctx.createLinearGradient(8, 0, len, 0);
      grad.addColorStop(0, `rgba(${tint}, ${beamIntensity})`);
      grad.addColorStop(1, `rgba(${tint}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(8, -5);
      ctx.lineTo(len, -spread);
      ctx.lineTo(len, spread);
      ctx.lineTo(8, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Dynamic muzzle flash light bloom when firing
      if (tank.recoil > 0.85) {
        const mx = hx + Math.cos(ang) * 20;
        const my = hy + Math.sin(ang) * 20;
        const mAlpha = Math.min(0.45, (tank.recoil / 4) * 0.36);
        const mGrad = ctx.createRadialGradient(mx, my, 2, mx, my, 46);
        mGrad.addColorStop(0, `rgba(255, 250, 205, ${mAlpha})`);
        mGrad.addColorStop(0.45, `rgba(245, 158, 11, ${(mAlpha * 0.55).toFixed(3)})`);
        mGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.arc(mx, my, 46, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Environmental light sources: streetlamps, glacier crystals, conquest bases, active portal
    const drawRadialHalo = (x: number, y: number, r: number, rgb: string, alpha: number) => {
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, `rgba(${rgb}, ${alpha})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    for (const prop of this.map.props ?? []) {
      if (prop.kind === 'lamp') {
        drawRadialHalo(prop.x, prop.y - 6, 48, '253, 224, 71', isLowVis ? 0.24 : 0.14);
      } else if (prop.kind === 'crystal') {
        drawRadialHalo(prop.x, prop.y - 4, 44, '56, 189, 248', 0.2);
      } else if (prop.kind === 'lighthouse') {
        drawRadialHalo(prop.x, prop.y - 10, 64, '254, 240, 138', 0.22);
      }
    }
    for (const base of this.conquestBases) {
      const rgb =
        base.owner === 'allied' ? '52, 211, 153' : base.owner === 'neutral' ? '251, 191, 36' : '239, 68, 68';
      drawRadialHalo(base.x, base.y, 58, rgb, 0.16);
    }
    if (this.map.portal?.active) {
      drawRadialHalo(this.map.portal.x, this.map.portal.y, 56, '52, 211, 153', 0.28);
    }
    for (const b of this.barrels) {
      if (!b.alive) continue;
      drawRadialHalo(b.x, b.y, 28, '249, 115, 22', 0.16);
    }

    // Real-time ground illumination under live napalm fire zones
    const flicker = 0.85 + Math.sin(this.elapsedSeconds * 18) * 0.15;
    for (const nz of this.napalmZones) {
      drawRadialHalo(nz.x, nz.y, nz.r * 1.45, '249, 115, 22', 0.24 * flicker);
    }

    // Pulsing tactical glow under armed mines
    const minePulse = 0.5 + 0.5 * Math.sin(this.elapsedSeconds * 9);
    for (const m of this.mines) {
      drawRadialHalo(m.x, m.y, 18, '239, 68, 68', 0.14 + minePulse * 0.12);
    }

    // Dynamic moving colored light pools beneath projectiles (capped for crisp 60 FPS)
    const maxLitProjs = Math.min(28, this.projectiles.length);
    for (let i = 0; i < maxLitProjs; i++) {
      const p = this.projectiles[i];
      const px = p.x;
      const py = p.y - p.z * 0.45;
      const rgb = p.weapon === 'railgun'
        ? '56, 189, 248'
        : p.weapon === 'flamer'
          ? '249, 115, 22'
          : p.isCharged
            ? '250, 204, 21'
            : p.fromPlayer
              ? '125, 211, 252'
              : '248, 113, 113';
      drawRadialHalo(px, py, p.isCharged ? 34 : 20, rgb, p.isCharged ? 0.2 : 0.11);
    }

    // Electric ground flash under active sky lightning strikes
    for (const bolt of this.skyLightningBolts) {
      const t = Math.max(0, bolt.ttl / Math.max(0.01, bolt.maxTtl));
      drawRadialHalo(bolt.x, bolt.y, 92, '186, 230, 253', 0.58 * t);
    }

    ctx.restore();
  }

  private updateAirStrikes(dt: number): void {
    for (let i = this.activeAirStrikes.length - 1; i >= 0; i--) {
      const s = this.activeAirStrikes[i];
      s.progress += (s.spec.speed * dt) / s.totalDist;
      s.x = s.startX + (s.endX - s.startX) * s.progress;
      s.y = s.startY + (s.endY - s.startY) * s.progress;
      if (s.spec.isHelicopter) {
        s.rotorAngle += dt * 26;
      }

      s.contrailTimer -= dt;
      if (s.contrailTimer <= 0 && !s.spec.isHelicopter) {
        s.contrailTimer = 0.03;
        const backX = -Math.cos(s.angle);
        const backY = -Math.sin(s.angle);
        const perpX = -backY;
        const perpY = backX;
        const wingSpan = s.spec.drawW * 0.42;
        for (const side of [-1, 1]) {
          this.particles.spawnSmokePuff(
            s.x + backX * 16 + perpX * wingSpan * side,
            s.y + backY * 16 + perpY * wingSpan * side,
            s.z - 6,
            'rgba(226, 232, 240, 0.55)'
          );
        }
      }

      for (const d of s.drops) {
        if (!d.dropped && s.progress >= d.triggerProgress) {
          d.dropped = true;
          const isBig = s.spec.id === 'bomber_black' || s.spec.id === 'jet_stealth';
          this.airStrikeOrdnance.push({
            id: this.nextEntityId++,
            callerId: s.callerId,
            x: s.x,
            y: s.y,
            z: s.z - 10,
            startX: s.x,
            startY: s.y,
            startZ: s.z - 10,
            tx: d.tx,
            ty: d.ty,
            elapsed: 0,
            duration: 0.44,
            damage: s.spec.bombDamage,
            blastRadius: s.spec.blastRadius,
            accentColor: s.spec.accentColor,
            big: isBig,
          });
        }
      }

      if (s.progress >= 1.05) {
        this.activeAirStrikes.splice(i, 1);
      }
    }

    for (let i = this.airStrikeOrdnance.length - 1; i >= 0; i--) {
      const ord = this.airStrikeOrdnance[i];
      ord.elapsed += dt;
      const t = Math.min(1, ord.elapsed / ord.duration);
      // Smooth ballistic curve to target
      ord.x = ord.startX + (ord.tx - ord.startX) * t;
      ord.y = ord.startY + (ord.ty - ord.startY) * t;
      ord.z = ord.startZ * (1 - t * t);

      if (t >= 1) {
        this.detonateAirStrikeOrdnance(ord);
        this.airStrikeOrdnance.splice(i, 1);
      }
    }
  }

  private detonateAirStrikeOrdnance(ord: AirStrikeOrdnance): void {
    soundEngine.playExplosion(ord.big);
    this.postProcessor.triggerImpact(ord.big ? 'boss' : 'explosion', 0, 1);
    hapticsEngine.trigger(ord.big ? 'heavy_impact' : 'tank_explosion', null);
    this.particles.spawnTankExplosion(
      ord.tx,
      ord.ty,
      2,
      [ord.accentColor, '#FACC15', '#FB923C', '#475569'],
      ord.big
    );

    // Damage hostiles in blast radius (never harm allies in co-op/campaign)
    for (const tank of this.tanks) {
      if (!tank.alive || tank.downed || tank.dying) continue;
      if (!this.isVersusMode() && this.isAlliedTeam(tank)) continue;
      if (this.isVersusMode() && tank.id === ord.callerId) continue;

      const dist = Math.hypot(tank.x - ord.tx, tank.y - ord.ty);
      if (dist <= ord.blastRadius + tank.radius) {
        const falloff = dist < ord.blastRadius * 0.45 ? 1 : 0.72;
        const dmg = Math.max(12, Math.round(ord.damage * falloff));
        this.applyDamage(
          tank,
          dmg,
          ord.callerId,
          tank.x - ord.tx,
          tank.y - ord.ty,
          true,
          'airstrike',
          true
        );
      }
    }

    // Break nearby crates / explosive barrels
    for (const cr of this.map.crates) {
      if (!cr.alive) continue;
      if (Math.hypot(cr.x - ord.tx, cr.y - ord.ty) <= ord.blastRadius * 0.85) {
        cr.hp -= ord.damage;
        if (cr.hp <= 0) {
          this.destroyCrate(cr, ord.callerId, true);
        }
      }
    }

    // Damage interior bunkers in blast radius
    this.damageBunkerArea(ord.tx, ord.ty, ord.blastRadius * 0.8, Math.round(ord.damage * 0.85));

    // Proving grounds target dummies
    for (const tg of this.map.targets) {
      if (!tg.alive) continue;
      if (Math.hypot(tg.x - ord.tx, tg.y - ord.ty) <= ord.blastRadius) {
        tg.hp -= ord.damage;
        this.particles.spawnFloatingText(tg.x, tg.y, 12, `-${ord.damage}!`, '#FB923C', {
          fontSize: 10,
          isCritical: true,
        });
        if (tg.hp <= 0) {
          tg.alive = false;
          tg.respawnTimer = 3.0;
          this.particles.spawnFloatingText(tg.x, tg.y, 18, '+100', '#34D399', {
            fontSize: 9,
            isCritical: true,
          });
          this.particles.spawnTankExplosion(tg.x, tg.y, 4, ['#EF4444', '#FFFFFF', '#94A3B8'], false);
        }
      }
    }
  }

  private renderAirStrikeGroundReticles(ctx: CanvasRenderingContext2D): void {
    const drawReticle = (x: number, y: number, color: string, shrinkT: number) => {
      const blink = Math.floor(this.elapsedSeconds * 14) % 2 === 0;
      const rx = Math.round(x);
      const ry = Math.round(y);
      const r = Math.round(18 - shrinkT * 8);

      ctx.save();
      ctx.globalAlpha = blink ? 0.78 : 0.45;
      ctx.fillStyle = color;
      // Crisp 4-corner bracket reticle + center dot
      ctx.fillRect(rx - r, ry - r, 5, 2);
      ctx.fillRect(rx - r, ry - r, 2, 5);
      ctx.fillRect(rx + r - 5, ry - r, 5, 2);
      ctx.fillRect(rx + r - 2, ry - r, 2, 5);
      ctx.fillRect(rx - r, ry + r - 2, 5, 2);
      ctx.fillRect(rx - r, ry + r - 5, 2, 5);
      ctx.fillRect(rx + r - 5, ry + r - 2, 5, 2);
      ctx.fillRect(rx + r - 2, ry + r - 5, 2, 5);

      ctx.globalAlpha = blink ? 0.3 : 0.16;
      ctx.fillRect(rx - r + 4, ry - r + 4, (r - 4) * 2, (r - 4) * 2);

      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(rx - 1, ry - 1, 2, 2);
      ctx.restore();
    };

    for (const strike of this.activeAirStrikes) {
      for (const d of strike.drops) {
        if (!d.dropped) {
          drawReticle(d.tx, d.ty, strike.spec.accentColor, 0.1);
        }
      }
    }
    for (const ord of this.airStrikeOrdnance) {
      const t = Math.min(1, ord.elapsed / Math.max(0.01, ord.duration));
      drawReticle(ord.tx, ord.ty, ord.accentColor, t);
    }
  }

  private renderAirStrikes(ctx: CanvasRenderingContext2D): void {
    // 1. Falling missiles / bombs along Z-axis
    for (const ord of this.airStrikeOrdnance) {
      const ox = Math.round(ord.x);
      const oy = Math.round(ord.y - ord.z * 0.78);
      const sy = Math.round(ord.y);

      // Ground shadow under falling ordnance
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(ox - 3, sy - 1, 6, 3);

      // Ordnance silhouette & glowing tail flame
      ctx.fillStyle = '#090B10';
      ctx.fillRect(ox - 3, oy - 5, 6, 10);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(ox - 2, oy - 3, 4, 6);
      ctx.fillStyle = ord.accentColor;
      ctx.fillRect(ox - 1, oy + 2, 2, 3);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(ox - 1, oy - 7, 2, 3);
    }

    // 2. High-altitude aircraft shadows + sprites
    for (const strike of this.activeAirStrikes) {
      const sprite = getAirstrikeSprite(strike.spec.id);
      const shadow = getAirstrikeShadow(strike.spec.id);
      const rot = strike.angle + Math.PI / 2;
      const ax = Math.round(strike.x);
      const ay = Math.round(strike.y - strike.z * 0.48);

      // Ground shadow offset to reinforce high-altitude flight height
      const shX = Math.round(strike.x + 36);
      const shY = Math.round(strike.y + 42);
      ctx.save();
      ctx.translate(shX, shY);
      ctx.rotate(rot);
      ctx.globalAlpha = 0.34;
      if (shadow) {
        ctx.drawImage(
          shadow,
          -Math.round(strike.spec.drawW / 2),
          -Math.round(strike.spec.drawH / 2),
          strike.spec.drawW,
          strike.spec.drawH
        );
      } else {
        ctx.fillStyle = '#06090E';
        ctx.fillRect(-16, -24, 32, 48);
      }
      ctx.restore();

      // Aircraft sprite
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(rot);
      if (sprite) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(
          sprite,
          -Math.round(strike.spec.drawW / 2),
          -Math.round(strike.spec.drawH / 2),
          strike.spec.drawW,
          strike.spec.drawH
        );
        ctx.imageSmoothingEnabled = false;
      } else {
        ctx.fillStyle = '#090B10';
        ctx.fillRect(-6, -24, 12, 48);
        ctx.fillRect(-26, -4, 52, 12);
        ctx.fillStyle = strike.spec.accentColor;
        ctx.fillRect(-4, -22, 8, 44);
        ctx.fillRect(-24, -2, 48, 8);
      }

      // Animated pixel rotor blades on attack helicopters
      if (strike.spec.isHelicopter) {
        ctx.save();
        ctx.translate(0, -10);
        ctx.rotate(strike.rotorAngle);
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fillRect(-34, -2, 68, 4);
        ctx.fillRect(-2, -34, 4, 68);
        ctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
        ctx.fillRect(-33, -1, 66, 2);
        ctx.fillRect(-1, -33, 2, 66);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  private pushKillFeed(
    victim: TankEntity,
    attackerId: number | null,
    weapon: KillFeedWeapon,
    isDowned = false
  ): void {
    const attacker = attackerId !== null ? this.tanks.find((t) => t.id === attackerId) : undefined;
    let killerName = 'PELIGRO';
    let killerColor = '#94A3B8';

    if (weapon === 'abyss') {
      killerName = 'ABISMO';
      killerColor = '#94A3B8';
    } else if (weapon === 'electric') {
      killerName = 'RED ELÉCTRICA';
      killerColor = '#38BDF8';
    } else if (weapon === 'storm') {
      killerName = 'TORMENTA';
      killerColor = '#C084FC';
    } else if (weapon === 'barrel') {
      killerName = 'BARRIL';
      killerColor = '#F97316';
    } else if (attacker) {
      killerName = attacker.callsign;
      killerColor = attacker.isPlayer
        ? PLAYER_COLORS[attacker.id % PLAYER_COLORS.length]
        : attacker.enemyTier === 'boss'
          ? '#EF4444'
          : '#FB7185';
    }

    const victimColor = victim.isPlayer
      ? PLAYER_COLORS[victim.id % PLAYER_COLORS.length]
      : victim.enemyTier === 'boss'
        ? '#FACC15'
        : '#E2E8F0';

    const entry: KillFeedEntry = {
      id: this.nextEntityId++,
      killerName,
      killerColor,
      victimName: victim.callsign,
      victimColor,
      weapon,
      isBossKill: victim.enemyTier === 'boss',
      isDowned,
      remainingSeconds: 5.5,
    };

    this.killFeed = [entry, ...this.killFeed].slice(0, 4);
  }

  private emitHudSnapshot(): void {
    const boss = this.tanks.find((t) => !t.isPlayer && !t.isWingman && t.alive && t.enemyTier === 'boss');
    const enemiesRemaining = this.tanks.filter((t) => !t.isPlayer && !t.isWingman && t.alive).length;
    const nextCraft = AIR_STRIKE_FLEET[this.airStrikeQueueIdx % AIR_STRIKE_FLEET.length];
    const streakMultiplier = calculateStreakMultiplier(this.combo, this.mode);
    const wingmanTank = this.tanks.find((t) => t.isWingman);
    this.callbacks.onHudUpdate({
      sector: this.mode === 'time_attack' ? this.timeAttackWave : this.sector,
      biome: this.map.biome as BiomeId,
      weather: this.map.weather as WeatherType,
      score: this.score,
      combo: this.combo,
      streakMultiplier,
      comboTimer: Number(this.comboTimer.toFixed(2)),
      comboMaxTimer: this.comboMaxTimer,
      timeRemaining:
        this.mode === 'time_attack' ? Number(this.timeAttackRemaining.toFixed(1)) : null,
      totalKills: this.totalSessionKills,
      enemiesRemaining,
      portalActive: Boolean(this.map.portal?.active),
      isBossSector: Boolean(boss),
      bossName: boss ? boss.callsign : null,
      bossHp: boss ? (boss.dying ? 0 : boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      bossShield: boss ? boss.shield : 0,
      bossMaxShield: boss ? boss.maxShield : 0,
      bossPhase: boss ? (boss.bossPhase ?? (boss.bossPhase3 ? 3 : boss.bossEnraged ? 2 : 1)) : undefined,
      bossWeakpointExposed: boss ? (boss.bossWeakpointExposedTimer ?? 0) > 0 : false,
      bossTelegraphLabel: boss?.bossSpecialTelegraph ? boss.bossSpecialTelegraph.label : null,
      versusRound: this.versusRound,
      versusWins: [...this.versusWins],
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      airStrikeReady: this.airStrikeCooldown <= 0,
      airStrikeCooldown: Math.max(0, Number(this.airStrikeCooldown.toFixed(1))),
      airStrikeMaxCooldown: this.airStrikeMaxCooldown,
      airStrikeActive: this.activeAirStrikes.length > 0 || this.airStrikeOrdnance.length > 0,
      airStrikeCraftId: nextCraft.id as AirStrikeCraftId,
      airStrikeCraftName: nextCraft.name,
      secondaryAmmo: this.secondaryAmmo,
      secondaryMaxAmmo: this.secondaryMaxAmmo,
      secondaryKind: this.secondaryWeapon,
      activeEvent: this.activeEvent
        ? {
            kind: this.activeEvent.kind,
            label: this.activeEvent.label,
            remainingSec: Number(this.activeEvent.remaining.toFixed(1)),
          }
        : null,
      wingmanAlive: wingmanTank ? wingmanTank.alive && !wingmanTank.dying : false,
      wingmanOrder: this.wingmanOrder,
      killFeed: this.killFeed.map((e) => ({ ...e })),
      damageIndicators: this.damageIndicators.map((d) => ({ ...d })),
      hitmarker: this.hitmarker ? { ...this.hitmarker } : null,
      radioComms: this.radioComms ? { ...this.radioComms } : null,
      isNightSector: this.isNightSector(),
      players: this.tanks
        .filter((t) => t.isPlayer)
        .map((t) => ({
          id: t.id,
          callsign: t.callsign,
          hp: t.hp,
          maxHp: t.maxHp,
          shield: Math.round(t.shield),
          maxShield: t.maxShield,
          downed: t.downed,
          reviveProgress: t.reviveProgress,
          alive: t.alive,
          z: Math.round(t.z),
          turboTimer: t.turboTimer,
          kills: t.kills,
          abilityName: CHASSIS_SPECS[t.chassis].abilityName,
          abilityReady: t.abilityCooldown <= 0,
          abilityCooldown: Math.max(0, Number(t.abilityCooldown.toFixed(1))),
          abilityMaxCooldown: t.abilityMaxCooldown,
          abilityActive: t.deflectorTimer > 0 || t.dashTimer > 0,
          overchargeStacks: t.overchargeStacks,
          chargeShotSupported:
            t.isPlayer && !t.isBot && (t.turret === 'precision' || t.turret === 'railgun'),
          chargeShotReady: (t.chargeShotCooldown ?? 0) <= 0,
          chargeShotCooldown: Math.max(0, Number((t.chargeShotCooldown ?? 0).toFixed(1))),
          chargeShotMaxCooldown: t.chargeShotMaxCooldown ?? (t.turret === 'railgun' ? 3.8 : 3.0),
        })),
      sessionScrapEarned: this.sessionScrapEarned,
      sectorKills: this.sectorKills,
      damageTakenInSector: this.damageTakenInSector,
      activeMutators: [...this.activeMutators],
      activePerks: [...this.activePerks],
      bossRushStage: this.mode === 'boss_rush' ? this.bossRushStage + 1 : undefined,
      survivalWave: this.mode === 'survival' ? this.survivalWave : undefined,
      stormRadius: this.isVersusMode() ? Math.round(this.stormRadius) : undefined,
      kothScores: this.mode === '4p_koth' ? this.kothScores.map((s) => Math.round(s)) : undefined,
      objective:
        this.mode === 'proving_grounds' || this.mode === 'tutorial' || this.isVersusMode()
          ? undefined
          : this.sectorObjective.kind === 'conquest_bases'
            ? {
                kind: 'conquest_bases',
                label: this.sectorObjective.label,
                progress: this.conquestBases.filter((b) => b.owner === 'allied').length,
                total: Math.max(1, this.conquestBases.length),
                done: this.sectorObjective.done,
              }
            : this.sectorObjective.kind === 'capture_zone'
              ? {
                  kind: 'capture_zone',
                  label: this.sectorObjective.label,
                  progress: Math.round(this.sectorObjective.captureProgress),
                  total: 100,
                  done: this.sectorObjective.done,
                }
              : this.sectorObjective.kind === 'destroy_cores'
                ? {
                    kind: 'destroy_cores',
                    label: this.sectorObjective.label,
                    progress: this.sectorObjective.cores.filter((c) => !c.alive).length,
                    total: this.sectorObjective.cores.length,
                    done: this.sectorObjective.done,
                  }
                : this.sectorObjective.kind === 'escort_convoy' && this.convoy
                  ? {
                      kind: 'escort_convoy',
                      label: this.sectorObjective.label,
                      progress: Math.round(
                        Math.max(
                          0,
                          100 -
                            (Math.hypot(this.convoy.extractX - this.convoy.x, this.convoy.extractY - this.convoy.y) /
                              Math.max(1, this.map.width * 0.72)) *
                              100
                        )
                      ),
                      total: 100,
                      done: this.sectorObjective.done,
                    }
                  : this.sectorObjective.kind === 'fob_siege' && this.fobSiege
                    ? {
                        kind: 'fob_siege',
                        label: this.sectorObjective.label,
                        progress: Math.round(Math.max(0, 44 - this.fobSiege.remainingSec)),
                        total: 44,
                        done: this.sectorObjective.done,
                      }
                  : {
                      kind: 'exterminate',
                      label: this.sectorObjective.label,
                      progress: Math.max(0, this.sectorKills),
                      total: Math.max(1, this.sectorKills + enemiesRemaining),
                      done: enemiesRemaining === 0,
                    },
      fobSiege:
        this.fobSiege && this.fobSiege.active
          ? {
              hp: Math.round(this.fobSiege.hp),
              maxHp: Math.round(this.fobSiege.maxHp),
              remainingSec: Math.max(0, Math.ceil(this.fobSiege.remainingSec)),
              wavesSpawned: this.fobSiege.wavesSpawned,
              underAttack: this.fobSiege.underAttackTimer > 0,
            }
          : null,
      conquestBases:
        this.conquestBases.length > 0
          ? this.conquestBases.map((b) => ({
              id: b.id,
              label: b.label,
              owner: b.owner,
              progress: Math.round(b.progress),
            }))
          : undefined,
      convoy:
        this.convoy && (this.convoy.alive || this.convoy.extracted || this.convoy.failed)
          ? {
              hp: Math.round(this.convoy.hp),
              maxHp: Math.round(this.convoy.maxHp),
              progress: Math.min(
                100,
                Math.max(
                  0,
                  Math.round(
                    this.convoy.extracted
                      ? 100
                      : 100 -
                          (Math.hypot(this.convoy.extractX - this.convoy.x, this.convoy.extractY - this.convoy.y) /
                            Math.max(1, this.map.width * 0.72)) *
                            100
                  )
                )
              ),
              escorted: this.convoy.escorted,
              alive: this.convoy.alive,
              reached: this.convoy.extracted,
            }
          : undefined,
      tutorialProgress:
        this.mode === 'tutorial'
          ? (() => {
              const p1 = this.tanks.find((t) => t.isPlayer);
              const p1Support = p1 ? this.getSupportHeight(p1.x, p1.y, p1.z) : null;
              return p1
                ? {
                    playerX: Math.round(p1.x),
                    playerY: Math.round(p1.y),
                    playerZ: Math.round(p1.z),
                    maxJumpZ: Math.round(this.tutorialMaxZ),
                    onElevated: Boolean(p1Support && p1Support.floorZ >= ELEVATED_Z - 2 && p1.grounded),
                    targetsRemaining: this.map.targets.filter((tg) => tg.alive).length,
                    targetsTotal: this.map.targets.length,
                    portalReached: this.tutorialPortalReached,
                    flankCrits: this.tutorialFlankCrits,
                    secondaryUsed: this.tutorialSecondaryUsed,
                  }
                : undefined;
            })()
          : undefined,
      radar: buildRadarSnapshot({
        mapWidth: this.map.width,
        mapHeight: this.map.height,
        orientation: this.map.orientation,
        bunkerGeometry: this.cachedRadarGeometry ?? this.refreshRadarGeometry(),
        portal: this.map.portal,
        playerSpawns: this.map.playerSpawns,
        targets:
          this.sectorObjective.kind === 'destroy_cores'
            ? this.sectorObjective.cores.map((c) => ({ x: c.x, y: c.y, alive: c.alive }))
            : this.sectorObjective.kind === 'capture_zone' && !this.sectorObjective.done
              ? [{ x: this.sectorObjective.zoneX, y: this.sectorObjective.zoneY, alive: true }]
              : this.sectorObjective.kind === 'escort_convoy' && this.convoy && !this.convoy.extracted && !this.convoy.failed
                ? [{ x: this.convoy.extractX, y: this.convoy.extractY, alive: true }]
                : this.map.targets,
        convoy:
          this.convoy && this.convoy.alive && !this.convoy.extracted
            ? { x: this.convoy.x, y: this.convoy.y, alive: true }
            : null,
        conquestBases: this.conquestBases,
        roads: this.map.roadTiles,
        camView: {
          x: this.camSrcX / Math.max(1, this.map.width),
          y: this.camSrcY / Math.max(1, this.map.height),
          w: this.camSrcW / Math.max(1, this.map.width),
          h: this.camSrcH / Math.max(1, this.map.height),
        },
        tanks: this.tanks,
        mode: this.mode,
        playerColors: PLAYER_COLORS,
      }),
    });
  }

  private spawnArenaBarrelsAndGates(): void {
    this.barrels = [];
    this.energyGates = [];
    if (this.mode === 'tutorial' || this.mode === 'proving_grounds') return;

    const targetBarrels = this.isVersusMode() ? 5 : this.map.width > 1100 ? 6 : 4;
    for (let attempt = 0; attempt < 90 && this.barrels.length < targetBarrels; attempt++) {
      const bx = 95 + Math.random() * Math.max(100, this.map.width - 190);
      const by = 85 + Math.random() * Math.max(100, this.map.height - 170);
      if (this.collidesStatic(bx, by, 18, 0)) continue;
      if (this.map.playerSpawns.some((sp) => Math.hypot(sp.x - bx, sp.y - by) < 95)) continue;
      if (this.barrels.some((b) => Math.hypot(b.x - bx, b.y - by) < 58)) continue;
      this.barrels.push({
        id: this.nextEntityId++,
        x: bx,
        y: by,
        hp: 20,
        maxHp: 20,
        alive: true,
        flash: 0,
      });
    }

    const gateCount = this.isVersusMode() ? 1 : 2;
    for (let i = 0; i < gateCount; i++) {
      const horizontal = i % 2 === 0;
      const cx = this.map.width * (gateCount === 1 ? 0.5 : i === 0 ? 0.34 : 0.66);
      const cy = this.map.height * (gateCount === 1 ? 0.32 : i === 0 ? 0.5 : 0.5);
      const half = 54;
      this.energyGates.push({
        id: this.nextEntityId++,
        x1: horizontal ? cx - half : cx,
        y1: horizontal ? cy : cy - half,
        x2: horizontal ? cx + half : cx,
        y2: horizontal ? cy : cy + half,
        cycleSec: 5.5,
        activeSec: 2.0,
        phase: i * 2.4,
        hitCooldown: 0,
      });
    }
  }

  private detonateBarrel(
    barrel: { id: number; x: number; y: number; alive: boolean },
    ownerId: number | null
  ): void {
    if (!barrel.alive) return;
    barrel.alive = false;
    this.barrelsDetonated++;
    this.callbacks.onWeeklyProgress?.('barrels', 1);
    soundEngine.playExplosion(true);
    this.postProcessor.triggerImpact('explosion', 0, -1);
    this.enqueue3DEffect({
      kind: 'explosion',
      x: barrel.x,
      y: barrel.y,
      z: 4,
      radius: 82,
      color: '#F97316',
      big: true,
      crater: true,
    });
    this.enqueue3DEffect({
      kind: 'rubble',
      x: barrel.x,
      y: barrel.y,
      z: 8,
      radius: 36,
      color: '#EF4444',
      rubbleMat: 'barrel',
    });
    this.particles.spawnTankExplosion(barrel.x, barrel.y, 4, ['#F97316', '#FACC15', '#EF4444'], true);
    this.disturbVegetation(barrel.x, barrel.y, 0, 0, 128, 1.6, true);
    this.particles.spawnFloatingText(barrel.x, barrel.y, 18, '¡BOOM!', '#F97316', {
      fontSize: 10,
      isCritical: true,
      duration: 0.9,
    });
    this.damageBunkerArea(barrel.x, barrel.y, 72, 65);
    const blastR = 82;
    for (const t of this.tanks) {
      if (!t.alive || t.downed || t.dying) continue;
      const d = Math.hypot(t.x - barrel.x, t.y - barrel.y);
      if (d <= blastR + t.radius) {
        const dmg = t.isPlayer && !this.isVersusMode() ? 22 : 68;
        this.applyDamage(t, dmg, ownerId, t.x - barrel.x, t.y - barrel.y, true, 'barrel', true);
      }
    }
    for (const other of this.barrels) {
      if (!other.alive || other.id === barrel.id) continue;
      if (Math.hypot(other.x - barrel.x, other.y - barrel.y) <= 78) {
        this.detonateBarrel(other, ownerId);
      }
    }
  }

  private pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq <= 0.001) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  private renderCustomCrosshair(ctx: CanvasRenderingContext2D, mx: number, my: number): void {
    const color = this.crosshair.color || '#FACC15';
    const style = this.crosshair.style || 'tactical';
    ctx.save();
    ctx.translate(mx, my);
    if (style === 'dot') {
      ctx.strokeStyle = '#05070A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillRect(-2, -2, 4, 4);
    } else if (style === 'chevron') {
      ctx.strokeStyle = '#05070A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-8, 6);
      ctx.lineTo(0, -4);
      ctx.lineTo(8, 6);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-8, 6);
      ctx.lineTo(0, -4);
      ctx.lineTo(8, 6);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-1, -1, 2, 2);
    } else if (style === 'ring') {
      ctx.strokeStyle = '#05070A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillRect(-13, -1, 5, 2);
      ctx.fillRect(8, -1, 5, 2);
      ctx.fillRect(-1, -13, 2, 5);
      ctx.fillRect(-1, 8, 2, 5);
    } else {
      ctx.fillStyle = '#05070A';
      ctx.fillRect(-10, -2, 7, 4);
      ctx.fillRect(3, -2, 7, 4);
      ctx.fillRect(-2, -10, 4, 7);
      ctx.fillRect(-2, 3, 4, 7);
      ctx.fillStyle = color;
      ctx.fillRect(-9, -1, 5, 2);
      ctx.fillRect(4, -1, 5, 2);
      ctx.fillRect(-1, -9, 2, 5);
      ctx.fillRect(-1, 4, 2, 5);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-1, -1, 2, 2);
    }
    ctx.restore();
  }

  private updateArenaLiveSystems(dt: number): void {
    if (this.empDisableTimer > 0) {
      this.empDisableTimer = Math.max(0, this.empDisableTimer - dt);
    }
    for (let i = this.empWaves.length - 1; i >= 0; i--) {
      const w = this.empWaves[i];
      w.ttl -= dt;
      const p = 1 - Math.max(0, w.ttl) / Math.max(0.01, w.maxTtl);
      w.r = 16 + (w.maxR - 16) * p;
      if (w.ttl <= 0) {
        this.empWaves.splice(i, 1);
      }
    }
    for (let i = this.cryoWaves.length - 1; i >= 0; i--) {
      const w = this.cryoWaves[i];
      w.ttl -= dt;
      const p = 1 - Math.max(0, w.ttl) / Math.max(0.01, w.maxTtl);
      w.r = 18 + (w.maxR - 18) * p;
      if (w.ttl <= 0) {
        this.cryoWaves.splice(i, 1);
      }
    }
    for (let i = this.arcBeams.length - 1; i >= 0; i--) {
      this.arcBeams[i].ttl -= dt;
      if (this.arcBeams[i].ttl <= 0) {
        this.arcBeams.splice(i, 1);
      }
    }
    for (const b of this.barrels) {
      if (b.flash > 0) b.flash = Math.max(0, b.flash - dt);
    }

    // Mid-sector Random Dynamic Events (Meteor Shower, Blackout, Overcharge Storm)
    if (
      this.mode !== 'tutorial' &&
      this.mode !== 'proving_grounds' &&
      (this.sector >= 2 || this.mode === 'survival' || this.mode === 'daily_challenge' || this.mode === 'boss_rush')
    ) {
      if (this.activeEvent) {
        this.activeEvent.remaining -= dt;
        if (this.activeEvent.kind === 'meteor_shower') {
          this.meteorSpawnTimer -= dt;
          if (this.meteorSpawnTimer <= 0) {
            this.meteorSpawnTimer = 0.9;
            const mx = 75 + Math.random() * Math.max(80, this.map.width - 150);
            const my = 75 + Math.random() * Math.max(80, this.map.height - 150);
            this.meteorWarnings.push({ x: mx, y: my, timer: 1.15, maxTimer: 1.15 });
          }
        } else if (this.activeEvent.kind === 'artillery_barrage') {
          this.artillerySpawnTimer -= dt;
          if (this.artillerySpawnTimer <= 0) {
            this.artillerySpawnTimer = 1.1;
            const targetPlayer = this.tanks.find((t) => t.isPlayer && t.alive && !t.downed);
            const baseX = targetPlayer
              ? targetPlayer.x + (Math.random() - 0.5) * 260
              : 90 + Math.random() * Math.max(80, this.map.width - 180);
            const baseY = targetPlayer
              ? targetPlayer.y + (Math.random() - 0.5) * 220
              : 90 + Math.random() * Math.max(80, this.map.height - 180);
            const ax = Math.max(60, Math.min(this.map.width - 60, baseX));
            const ay = Math.max(60, Math.min(this.map.height - 60, baseY));
            this.artilleryWarnings.push({ x: ax, y: ay, timer: 1.45, maxTimer: 1.45 });
            soundEngine.playArtilleryWhistle();
          }
        } else if (this.activeEvent.kind === 'lightning_storm') {
          this.lightningSpawnTimer -= dt;
          if (this.lightningSpawnTimer <= 0) {
            this.lightningSpawnTimer = 1.15;
            const targetPlayer = this.tanks.find((t) => t.isPlayer && t.alive && !t.downed);
            const lx = targetPlayer
              ? targetPlayer.x + (Math.random() - 0.5) * 310
              : 80 + Math.random() * Math.max(80, this.map.width - 160);
            const ly = targetPlayer
              ? targetPlayer.y + (Math.random() - 0.5) * 260
              : 80 + Math.random() * Math.max(80, this.map.height - 160);
            const clampedX = Math.max(50, Math.min(this.map.width - 50, lx));
            const clampedY = Math.max(50, Math.min(this.map.height - 50, ly));
            this.lightningWarnings.push({ x: clampedX, y: clampedY, timer: 1.0, maxTimer: 1.0 });
          }
        } else if (this.activeEvent.kind === 'electric_fog') {
          this.electricFogTimer -= dt;
          if (this.electricFogTimer <= 0) {
            this.electricFogTimer = 1.35;
            const candidates = this.tanks.filter((t) => t.alive && !t.downed && !t.dying && t.z <= 8);
            if (candidates.length > 0) {
              const victim = candidates[Math.floor(Math.random() * candidates.length)];
              this.applyDamage(victim, this.isAlliedTeam(victim) ? 10 : 16, null, 0, -1, false, 'electric', true);
              this.arcBeams.push({
                x1: victim.x + (Math.random() - 0.5) * 28,
                y1: Math.max(0, victim.y - 90),
                x2: victim.x,
                y2: victim.y - victim.z * 0.72,
                color: '#818CF8',
                ttl: 0.28,
                maxTtl: 0.28,
              });
              soundEngine.playZap();
              this.enqueue3DEffect({
                kind: 'electric_spark',
                x: victim.x,
                y: victim.y,
                z: victim.z + 10,
                radius: victim.radius,
                color: '#818CF8',
                big: true,
              });
            }
          }
        } else if (this.activeEvent.kind === 'overcharge_storm') {
          for (const t of this.tanks) {
            if (this.isAlliedTeam(t) && t.alive && !t.downed) {
              t.turboTimer = Math.max(t.turboTimer, 0.25);
            }
          }
        } else if (this.activeEvent.kind === 'fire_storm') {
          this.meteorSpawnTimer -= dt;
          if (this.meteorSpawnTimer <= 0) {
            this.meteorSpawnTimer = 0.95;
            const mx = 80 + Math.random() * Math.max(80, this.map.width - 160);
            const my = 80 + Math.random() * Math.max(80, this.map.height - 160);
            this.meteorWarnings.push({ x: mx, y: my, timer: 1.05, maxTimer: 1.05 });
          }
        }
        if (this.activeEvent.remaining <= 0) {
          this.activeEvent = null;
          this.eventCooldown = 21 + Math.random() * 6;
          this.emitHudSnapshot();
        }
      } else {
        this.eventCooldown -= dt;
        if (this.eventCooldown <= 0) {
          const kind = pickArenaEvent(this.sector, Math.random);
          const label = getArenaEventLabel(kind);
          this.activeEvent = {
            kind,
            label,
            remaining: kind === 'blackout' ? 7.5 : kind === 'electric_fog' ? 9.0 : 8.5,
          };
          this.meteorSpawnTimer = 0.25;
          this.artillerySpawnTimer = 0.3;
          this.lightningSpawnTimer = 0.2;
          this.electricFogTimer = 0.85;
          soundEngine.playReadyChime('airstrike');
          soundEngine.playRadioCommsBeep();
          this.triggerRadioCallout(
            'CLIMA · ALERTA',
            `Evento activo: ${label}`,
            kind === 'overcharge_storm' ? 'success' : 'warn',
            `Atención unidades, alerta táctica: ${label}. Cambio.`,
            'high',
            'alert'
          );
          const targetPlayer = this.tanks.find((t) => t.isPlayer && t.alive);
          if (targetPlayer) {
            this.particles.spawnFloatingText(
              targetPlayer.x,
              targetPlayer.y,
              targetPlayer.z + 36,
              `[COMMS MANDO]: ${label}`,
              '#38BDF8',
              { fontSize: 11, isCritical: true, duration: 2.2, vz: 30 }
            );
            this.particles.spawnFloatingText(
              targetPlayer.x,
              targetPlayer.y,
              targetPlayer.z + 24,
              `¡EVENTO: ${label}!`,
              '#F59E0B',
              { fontSize: 9, isCritical: true, duration: 1.4 }
            );
          }
          this.emitHudSnapshot();
        }
      }
    }

    for (let i = this.meteorWarnings.length - 1; i >= 0; i--) {
      const mw = this.meteorWarnings[i];
      mw.timer -= dt;
      if (mw.timer <= 0) {
        this.meteorWarnings.splice(i, 1);
        this.detonateExplosion(mw.x, mw.y, 48, 34, null, 'mortar', true);
        if (this.activeEvent?.kind === 'fire_storm') {
          this.napalmZones.push({
            x: mw.x,
            y: mw.y,
            r: 44,
            ttl: 6.5,
            maxTtl: 6.5,
            tickTimer: 0.2,
            ownerId: -1,
          });
        }
      }
    }

    for (let i = this.lightningWarnings.length - 1; i >= 0; i--) {
      const lw = this.lightningWarnings[i];
      lw.timer -= dt;
      if (lw.timer <= 0) {
        this.lightningWarnings.splice(i, 1);
        this.detonateExplosion(lw.x, lw.y, 54, 32, null, 'electric', true);
        soundEngine.playLightningStrike();
        this.postProcessor.triggerImpact('heavy');
        this.postProcessor.triggerWhiteFlash(0.24, 0.14);
        this.particles.spawnImpactDebris(lw.x, lw.y, 10, 0, -1, '#38BDF8', 12);
        this.enqueue3DEffect({
          kind: 'electric_spark',
          x: lw.x,
          y: lw.y,
          z: 10,
          radius: 36,
          color: '#38BDF8',
          big: true,
        });

        // Generate dramatic forked sky-to-ground lightning bolt
        const topY = Math.max(0, lw.y - 290);
        const pts: { x: number; y: number }[] = [{ x: lw.x + (Math.random() - 0.5) * 44, y: topY }];
        const segs = 7;
        for (let s = 1; s < segs; s++) {
          const frac = s / segs;
          pts.push({
            x: lw.x + (Math.random() - 0.5) * (54 * (1 - frac * 0.5)),
            y: topY + (lw.y - topY) * frac,
          });
        }
        pts.push({ x: lw.x, y: lw.y });
        const forkStart = pts[Math.floor(pts.length * 0.4)];
        const branch: { x: number; y: number }[] = [
          forkStart,
          { x: forkStart.x + (Math.random() < 0.5 ? -36 : 36), y: forkStart.y + 42 },
          { x: forkStart.x + (Math.random() < 0.5 ? -58 : 58), y: forkStart.y + 84 },
        ];
        this.skyLightningBolts.push({
          x: lw.x,
          y: lw.y,
          points: pts,
          branch,
          ttl: 0.28,
          maxTtl: 0.28,
        });
      }
    }

    for (let i = this.skyLightningBolts.length - 1; i >= 0; i--) {
      this.skyLightningBolts[i].ttl -= dt;
      if (this.skyLightningBolts[i].ttl <= 0) {
        this.skyLightningBolts.splice(i, 1);
      }
    }

    for (let i = this.artilleryWarnings.length - 1; i >= 0; i--) {
      const aw = this.artilleryWarnings[i];
      aw.timer -= dt;
      if (aw.timer <= 0) {
        this.artilleryWarnings.splice(i, 1);
        this.detonateExplosion(aw.x, aw.y, 62, 42, null, 'mortar', true);
      }
    }

    // Low-health tactical audio warning when P1 drops to <= 30% HP
    const p1AlarmTarget = this.tanks.find((t) => t.isPlayer && !t.isBot);
    if (
      p1AlarmTarget &&
      p1AlarmTarget.alive &&
      !p1AlarmTarget.downed &&
      !p1AlarmTarget.dying &&
      !this.paused &&
      !this.ended &&
      p1AlarmTarget.hp / Math.max(1, p1AlarmTarget.maxHp) <= 0.3
    ) {
      this.lowHpAlarmTimer -= dt;
      if (this.lowHpAlarmTimer <= 0) {
        this.lowHpAlarmTimer = 1.6;
        soundEngine.playLowHealthAlarm();
        if (this.lowShieldVoiceCooldown <= 0) {
          this.lowShieldVoiceCooldown = 14;
          this.triggerRadioCallout(
            'DIAGNÓSTICO',
            'Blindaje crítico. Busca cobertura o reparaciones.',
            'alert',
            'Alerta interna, blindaje crítico. Busque cobertura inmediata.',
            'high',
            'alert'
          );
        }
      }
    } else {
      this.lowHpAlarmTimer = 0.25;
    }

    // Cyclic laser/energy barrier gates (dodgeable with Z jump, disabled by EMP)
    for (const g of this.energyGates) {
      g.phase = (g.phase + dt) % g.cycleSec;
      if (g.hitCooldown > 0) g.hitCooldown = Math.max(0, g.hitCooldown - dt);
      if (this.empDisableTimer > 0) continue;
      const isActive = g.phase >= g.cycleSec - g.activeSec;
      if (!isActive || g.hitCooldown > 0) continue;
      for (const t of this.tanks) {
        if (!t.alive || t.downed || t.dying || t.z > 8) continue;
        if (this.pointToSegmentDist(t.x, t.y, g.x1, g.y1, g.x2, g.y2) <= t.radius + 5) {
          this.applyDamage(t, this.isAlliedTeam(t) ? 14 : 18, null, 0, -1, false, 'electric', true);
          g.hitCooldown = 0.65;
          break;
        }
      }
    }

    // Medic enemy periodic healing pulse
    for (const m of this.tanks) {
      if (m.isPlayer || m.isWingman || !m.alive || m.dying || m.enemyTier !== 'medic') continue;
      const timer = (this.medicHealTimers.get(m.id) ?? 1.8) - dt;
      if (timer <= 0) {
        this.medicHealTimers.set(m.id, 3.2);
        const injured = this.tanks
          .filter(
            (e) =>
              !this.isAlliedTeam(e) &&
              e.alive &&
              !e.dying &&
              e.id !== m.id &&
              e.hp < e.maxHp &&
              Math.hypot(e.x - m.x, e.y - m.y) <= 165
          )
          .slice(0, 2);
        for (const e of injured) {
          const heal = Math.min(22, e.maxHp - e.hp);
          e.hp += heal;
          this.arcBeams.push({
            x1: m.x,
            y1: m.y - m.z * 0.72,
            x2: e.x,
            y2: e.y - e.z * 0.72,
            color: '#34D399',
            ttl: 0.4,
            maxTtl: 0.4,
          });
          this.particles.spawnFloatingText(e.x, e.y, e.z + 18, `+${heal}`, '#34D399', {
            fontSize: 8,
            duration: 0.75,
          });
        }
      } else {
        this.medicHealTimers.set(m.id, timer);
      }
    }

    // Repair Drone continuous green repair tether beams (+12 HP/s)
    for (const d of this.tanks) {
      if (d.isPlayer || d.isWingman || !d.alive || d.dying || d.enemyTier !== 'repair_drone') continue;
      const dtTimer = (this.droneRepairTimers.get(d.id) ?? 0.5) - dt;
      const target = this.tanks
        .filter(
          (e) =>
            !this.isAlliedTeam(e) &&
            e.alive &&
            !e.dying &&
            e.id !== d.id &&
            e.hp < e.maxHp &&
            Math.hypot(e.x - d.x, e.y - d.y) <= 135
        )
        .sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0];
      if (target && dtTimer <= 0) {
        this.droneRepairTimers.set(d.id, 0.5);
        const heal = Math.min(6, target.maxHp - target.hp);
        target.hp += heal;
        this.arcBeams.push({
          x1: d.x,
          y1: d.y - d.z * 0.72,
          x2: target.x,
          y2: target.y - target.z * 0.72,
          color: '#4ADE80',
          ttl: 0.52,
          maxTtl: 0.52,
        });
      } else {
        this.droneRepairTimers.set(d.id, Math.max(0, dtTimer));
      }
    }

    // Shrinking Storm Zone in 4P Versus & King of the Hill
    if (this.isVersusMode()) {
      this.stormElapsed += dt;
      const maxR = Math.hypot(this.map.width, this.map.height) * 0.56;
      this.stormRadius = computeShrinkingZoneRadius(this.stormElapsed, maxR, 110, 18, 42);
      this.stormTickCooldown -= dt;
      if (this.stormTickCooldown <= 0) {
        this.stormTickCooldown = 0.9;
        const cx = this.map.width / 2;
        const cy = this.map.height / 2;
        for (const t of this.tanks) {
          if (!t.alive || t.downed || t.dying) continue;
          if (Math.hypot(t.x - cx, t.y - cy) > this.stormRadius) {
            this.applyDamage(t, 8, null, cx - t.x, cy - t.y, false, 'storm', true);
          }
        }
      }
    }
    // Cataclysmic Weather & Solar EMP Flares
    if (this.elapsedSeconds > 25 && Math.random() < 0.0018 && !this.activeEvent) {
      const kinds: ArenaEventKind[] = ['cataclysmic_ion_storm', 'solar_emp_flare', 'lightning_storm', 'overcharge_storm'];
      const chosen = kinds[Math.floor(Math.random() * kinds.length)];
      const labels: Record<ArenaEventKind, string> = {
        none: '',
        meteor_shower: 'LLUVIA DE METEORITOS',
        blackout: 'APAGÓN TÁCTICO',
        overcharge_storm: 'TORMENTA DE SOBRECARGA',
        electric_fog: 'NIEBLA ELÉCTRICA',
        artillery_barrage: 'BARRERA DE ARTILLERÍA',
        lightning_storm: 'TORMENTA ELÉCTRICA',
        fire_storm: 'TORMENTA DE FUEGO',
        cataclysmic_ion_storm: '⚠ TORMENTA DE IONES CATACLÍSMICA',
        solar_emp_flare: '⚠ BENGALA SOLAR EMP',
      };
      this.activeEvent = {
        kind: chosen,
        label: labels[chosen],
        remaining: 24,
      };
      soundEngine.playTacticalVoiceComms('boss_alert');
      this.triggerRadioCallout(
        'MANDO · ALERTA',
        labels[chosen],
        'alert',
        `Alerta climática prioritaria: ${labels[chosen].replace(/⚠\s*/g, '')}. Cambio.`,
        'high',
        'alert'
      );
      this.particles.spawnFloatingText(
        this.map.width / 2,
        this.map.height / 2,
        45,
        labels[chosen],
        '#F43F5E',
        { fontSize: 13, isCritical: true, duration: 2.2, vz: 35 }
      );
    }

    if (this.activeEvent && (this.activeEvent.kind === 'cataclysmic_ion_storm' || this.activeEvent.kind === 'solar_emp_flare')) {
      this.stormTickCooldown = (this.stormTickCooldown ?? 0.9) - dt;
      if (this.stormTickCooldown <= 0) {
        this.stormTickCooldown = 1.1;
        const isEmp = this.activeEvent.kind === 'solar_emp_flare';
        for (const t of this.tanks) {
          if (!t.alive || t.downed || t.dying) continue;
          if (isEmp) {
            t.abilityCooldown = Math.max(t.abilityCooldown, 1.8);
            this.particles.spawnImpactDebris(t.x, t.y, t.z + 8, 0, -1, '#38BDF8', 6);
          } else {
            this.applyDamage(t, t.isPlayer && !this.isVersusMode() ? 5 : 14, null, 0, -1, false, 'storm', true);
          }
        }
      }
    }
    for (let i = this.napalmZones.length - 1; i >= 0; i--) {
      const nz = this.napalmZones[i];
      nz.ttl -= dt;
      nz.tickTimer -= dt;
      if (nz.tickTimer <= 0) {
        nz.tickTimer = 0.45;
        for (const t of this.tanks) {
          const isEnvFire = nz.ownerId === -1;
          if (!t.alive || t.downed || t.dying || t.z > 10) continue;
          if (!isEnvFire && this.isAlliedTeam(t)) continue;
          if (Math.hypot(t.x - nz.x, t.y - nz.y) <= nz.r + t.radius * 0.6) {
            const dmg = isEnvFire && this.isAlliedTeam(t) ? 7 : 16;
            this.applyDamage(t, dmg, isEnvFire ? null : nz.ownerId, 0, -1, false, 'napalm', false);
            this.particles.spawnImpactDebris(t.x, t.y, t.z + 6, 0, -1, '#FB923C', 3);
          }
        }
        this.particles.spawnSmokePuff(
          nz.x + (Math.random() - 0.5) * nz.r * 0.9,
          nz.y + (Math.random() - 0.5) * nz.r * 0.9,
          6
        );
      }
      if (nz.ttl <= 0) {
        this.napalmZones.splice(i, 1);
      }
    }

    // Expanding Boss phase shockwave rings
    for (let i = this.bossPhaseWaves.length - 1; i >= 0; i--) {
      const bw = this.bossPhaseWaves[i];
      bw.ttl -= dt;
      const prog = 1 - Math.max(0, bw.ttl) / Math.max(0.01, bw.maxTtl);
      bw.r = bw.maxR * prog;
      if (bw.ttl <= 0) {
        this.bossPhaseWaves.splice(i, 1);
      }
    }
  }

  private renderArenaLiveSystems(ctx: CanvasRenderingContext2D): void {
    // Burning Napalm zones
    for (const nz of this.napalmZones) {
      const alpha = Math.min(1, nz.ttl / 1.2);
      const pulse = 0.85 + Math.sin(this.elapsedSeconds * 11 + nz.x) * 0.15;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = `rgba(234, 88, 12, ${0.28 * pulse})`;
      ctx.beginPath();
      ctx.arc(nz.x, nz.y, nz.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(250, 204, 21, ${0.24 * pulse})`;
      ctx.beginPath();
      ctx.arc(nz.x, nz.y, nz.r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(nz.x, nz.y, nz.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Boss phase transition shockwave rings
    for (const bw of this.bossPhaseWaves) {
      const alpha = Math.max(0, bw.ttl / Math.max(0.01, bw.maxTtl));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = bw.color;
      ctx.lineWidth = 7 * alpha + 2;
      ctx.beginPath();
      ctx.arc(bw.x, bw.y, bw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Meteor Shower telegraphs
    for (const mw of this.meteorWarnings) {
      const prog = 1 - Math.max(0, mw.timer) / Math.max(0.01, mw.maxTimer);
      ctx.save();
      ctx.fillStyle = `rgba(249, 115, 22, ${0.15 + prog * 0.25})`;
      ctx.beginPath();
      ctx.arc(mw.x, mw.y, 48 * prog, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(mw.x, mw.y, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Lightning Storm telegraphs (cyan electrical rings)
    for (const lw of this.lightningWarnings) {
      const prog = 1 - Math.max(0, lw.timer) / Math.max(0.01, lw.maxTimer);
      ctx.save();
      ctx.fillStyle = `rgba(56, 189, 248, ${0.16 + prog * 0.32})`;
      ctx.beginPath();
      ctx.arc(lw.x, lw.y, 54 * prog, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(lw.x, lw.y, 54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lw.x - 12, lw.y);
      ctx.lineTo(lw.x + 12, lw.y);
      ctx.moveTo(lw.x, lw.y - 12);
      ctx.lineTo(lw.x, lw.y + 12);
      ctx.stroke();
      ctx.restore();
    }
    for (const aw of this.artilleryWarnings) {
      const prog = 1 - Math.max(0, aw.timer) / Math.max(0.01, aw.maxTimer);
      ctx.save();
      ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + prog * 0.28})`;
      ctx.beginPath();
      ctx.arc(aw.x, aw.y, 62 * prog, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(aw.x, aw.y, 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(254, 202, 202, 0.85)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(aw.x - 10, aw.y);
      ctx.lineTo(aw.x + 10, aw.y);
      ctx.moveTo(aw.x, aw.y - 10);
      ctx.lineTo(aw.x, aw.y + 10);
      ctx.stroke();
      ctx.restore();
    }

    // Electric Fog atmospheric mist overlay
    if (this.activeEvent?.kind === 'electric_fog') {
      const pulse = 0.12 + 0.05 * Math.sin(this.elapsedSeconds * 5);
      ctx.save();
      ctx.fillStyle = `rgba(67, 56, 202, ${pulse})`;
      ctx.fillRect(0, 0, this.map.width, this.map.height);
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.16)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const yBand = ((this.elapsedSeconds * 42 + i * (this.map.height / 4)) % this.map.height);
        ctx.beginPath();
        ctx.moveTo(0, yBand);
        ctx.lineTo(this.map.width, yBand + Math.sin(this.elapsedSeconds * 2 + i) * 18);
        ctx.stroke();
      }
      ctx.restore();
    }

    // EMP & Cryo pulse shockwaves
    for (const w of this.empWaves) {
      const alpha = Math.max(0, w.ttl / Math.max(0.01, w.maxTtl));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const w of this.cryoWaves) {
      const alpha = Math.max(0, w.ttl / Math.max(0.01, w.maxTtl));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Energy Gates (disabled briefly when EMP active)
    const empDisabled = this.empDisableTimer > 0;
    for (const g of this.energyGates) {
      const telegraphStart = g.cycleSec - g.activeSec - 1.2;
      const isActive = !empDisabled && g.phase >= g.cycleSec - g.activeSec;
      const isTelegraph = !empDisabled && !isActive && g.phase >= telegraphStart;
      ctx.save();
      if (isActive) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(g.x1, g.y1);
        ctx.lineTo(g.x2, g.y2);
        ctx.stroke();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(g.x1, g.y1);
        ctx.lineTo(g.x2, g.y2);
        ctx.stroke();
      } else if (isTelegraph) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(g.x1, g.y1);
        ctx.lineTo(g.x2, g.y2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = '#090B10';
      ctx.fillRect(Math.round(g.x1 - 6), Math.round(g.y1 - 6), 12, 12);
      ctx.fillRect(Math.round(g.x2 - 6), Math.round(g.y2 - 6), 12, 12);
      ctx.fillStyle = empDisabled ? '#22D3EE' : isActive ? '#38BDF8' : isTelegraph ? '#FACC15' : '#475569';
      ctx.fillRect(Math.round(g.x1 - 3), Math.round(g.y1 - 3), 6, 6);
      ctx.fillRect(Math.round(g.x2 - 3), Math.round(g.y2 - 3), 6, 6);
      ctx.restore();
    }

    // Explosive Barrels
    for (const b of this.barrels) {
      if (!b.alive) continue;
      const bx = Math.round(b.x);
      const by = Math.round(b.y);
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(bx, by + 6, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090B10';
      ctx.fillRect(bx - 10, by - 11, 20, 22);
      ctx.fillStyle = b.flash > 0 ? '#FFFFFF' : '#DC2626';
      ctx.fillRect(bx - 8, by - 9, 16, 18);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(bx - 8, by - 2, 16, 5);
      ctx.fillStyle = '#991B1B';
      ctx.fillRect(bx - 6, by - 10, 12, 2);
      ctx.fillRect(bx - 6, by + 7, 12, 2);
      ctx.restore();
    }

    // Arc / Medic Tether Beams
    for (const beam of this.arcBeams) {
      const alpha = Math.max(0, beam.ttl / Math.max(0.01, beam.maxTtl));
      const mx = (beam.x1 + beam.x2) * 0.5 + (Math.random() - 0.5) * 14;
      const my = (beam.y1 + beam.y2) * 0.5 + (Math.random() - 0.5) * 14;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = beam.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(mx, my);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(mx, my);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Forked Sky Lightning Bolts (multi-layered bloom stroke + incandescent white core)
    for (const bolt of this.skyLightningBolts) {
      const alpha = Math.max(0, bolt.ttl / Math.max(0.01, bolt.maxTtl));
      const strokePath = (pts: { x: number; y: number }[], width: number, color: string) => {
        if (pts.length < 2) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.stroke();
      };
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha * 0.55;
      strokePath(bolt.points, 12, '#0284C7');
      ctx.globalAlpha = alpha * 0.85;
      strokePath(bolt.points, 5, '#38BDF8');
      ctx.globalAlpha = alpha;
      strokePath(bolt.points, 2, '#FFFFFF');
      if (bolt.branch) {
        ctx.globalAlpha = alpha * 0.65;
        strokePath(bolt.branch, 4, '#38BDF8');
        strokePath(bolt.branch, 1.5, '#E0F2FE');
      }
      ctx.restore();
    }

    // Shrinking Storm Zone in Versus / King of the Hill
    if (this.isVersusMode() && this.stormRadius > 0) {
      const cx = this.map.width / 2;
      const cy = this.map.height / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(168, 85, 247, 0.18)';
      ctx.beginPath();
      ctx.rect(0, 0, this.map.width, this.map.height);
      ctx.arc(cx, cy, this.stormRadius, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, this.stormRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  public renderPhotoModeFrame(
    targetCanvas: HTMLCanvasElement,
    options: {
      zoom: number;
      panX: number;
      panY: number;
      filter: PhotoFilterId;
      showGrid: boolean;
    }
  ): void {
    if (!this.map) return;
    const src = this.postProcessor.getSceneCanvas();
    const w = this.map.width;
    const h = this.map.height;
    if (targetCanvas.width !== w) targetCanvas.width = w;
    if (targetCanvas.height !== h) targetCanvas.height = h;
    const tCtx = targetCanvas.getContext('2d');
    if (!tCtx) return;

    const zoom = Math.max(1, Math.min(3, options.zoom || 1));
    const sw = Math.max(64, w / zoom);
    const sh = Math.max(64, h / zoom);
    const baseCenterX = this.camSrcX + this.camSrcW * 0.5;
    const baseCenterY = this.camSrcY + this.camSrcH * 0.5;
    const maxPanX = Math.max(0, (w - sw) * 0.5);
    const maxPanY = Math.max(0, (h - sh) * 0.5);
    const cx = Math.max(sw * 0.5, Math.min(w - sw * 0.5, baseCenterX + (options.panX || 0) * maxPanX));
    const cy = Math.max(sh * 0.5, Math.min(h - sh * 0.5, baseCenterY + (options.panY || 0) * maxPanY));
    const sx = Math.max(0, Math.min(w - sw, cx - sw * 0.5));
    const sy = Math.max(0, Math.min(h - sh, cy - sh * 0.5));

    tCtx.save();
    tCtx.imageSmoothingEnabled = false;
    tCtx.clearRect(0, 0, w, h);
    tCtx.drawImage(src, sx, sy, sw, sh, 0, 0, w, h);

    if (options.filter !== 'none') {
      if (options.filter === 'noir' || options.filter === 'night_vision' || options.filter === 'thermal' || options.filter === 'sepia') {
        const img = tCtx.getImageData(0, 0, w, h);
        const data = img.data;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (options.filter === 'noir') {
            const c = Math.max(0, Math.min(255, (lum - 128) * 1.25 + 128));
            data[i] = c;
            data[i + 1] = c;
            data[i + 2] = c;
          } else if (options.filter === 'night_vision') {
            data[i] = Math.min(255, lum * 0.18);
            data[i + 1] = Math.min(255, lum * 1.22 + 12);
            data[i + 2] = Math.min(255, lum * 0.35);
          } else if (options.filter === 'sepia') {
            data[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
            data[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
            data[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
          } else {
            // Thermal FLIR heat palette
            const t = lum / 255;
            if (t < 0.28) {
              const k = t / 0.28;
              data[i] = Math.round(14 + k * 60);
              data[i + 1] = Math.round(10 + k * 14);
              data[i + 2] = Math.round(58 + k * 120);
            } else if (t < 0.62) {
              const k = (t - 0.28) / 0.34;
              data[i] = Math.round(74 + k * 175);
              data[i + 1] = Math.round(24 + k * 75);
              data[i + 2] = Math.round(178 - k * 130);
            } else {
              const k = (t - 0.62) / 0.38;
              data[i] = 255;
              data[i + 1] = Math.round(99 + k * 156);
              data[i + 2] = Math.round(48 + k * 207);
            }
          }
        }
        tCtx.putImageData(img, 0, 0);
      }

      if (options.filter === 'crt_16bit' || options.filter === 'night_vision') {
        tCtx.fillStyle = options.filter === 'night_vision' ? 'rgba(6, 78, 59, 0.26)' : 'rgba(2, 6, 23, 0.28)';
        for (let y = 0; y < h; y += 3) {
          tCtx.fillRect(0, y, w, 1);
        }
      }
    }

    // Subtle photographic vignette
    const grad = tCtx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.max(w, h) * 0.68);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(2,4,8,0.56)');
    tCtx.fillStyle = grad;
    tCtx.fillRect(0, 0, w, h);

    if (options.showGrid) {
      tCtx.strokeStyle = 'rgba(248, 250, 252, 0.28)';
      tCtx.lineWidth = 1;
      tCtx.beginPath();
      tCtx.moveTo(w / 3, 0);
      tCtx.lineTo(w / 3, h);
      tCtx.moveTo((w * 2) / 3, 0);
      tCtx.lineTo((w * 2) / 3, h);
      tCtx.moveTo(0, h / 3);
      tCtx.lineTo(w, h / 3);
      tCtx.moveTo(0, (h * 2) / 3);
      tCtx.lineTo(w, (h * 2) / 3);
      tCtx.stroke();
    }
    tCtx.restore();
  }

  private enqueue3DEffect(evt: Render3DEffectEvent): void {
    if (this.effects3DQueue.length >= 128) {
      this.effects3DQueue.shift();
    }
    this.effects3DQueue.push(evt);
  }

  public drainEffects3D(): Render3DEffectEvent[] {
    if (this.effects3DQueue.length === 0) return [];
    const out = this.effects3DQueue;
    this.effects3DQueue = [];
    return out;
  }

  public setMouseWorldPos(wx: number, wy: number): void {
    this.mousePos.x = wx;
    this.mousePos.y = wy;
  }

  public cycleWeather(nextWeather?: WeatherType): void {
    const order: WeatherType[] = ['clear', 'snow', 'acid_rain', 'ash', 'rain', 'sandstorm', 'heavy_fog', 'fog'];
    const cur = this.map.weather;
    const next = nextWeather ?? order[(order.indexOf(cur) + 1) % order.length];
    this.map.weather = next;
    this.particles.setWeather(next);
  }

  public getRender3DSnapshot(): Render3DSnapshot {
    return {
      elapsedSeconds: this.elapsedSeconds,
      prestigeLevel: this.prestigeLevel,
      camCenterX: this.camSrcX + this.camSrcW * 0.5,
      camCenterY: this.camSrcY + this.camSrcH * 0.5,
      map: this.map,
      tanks: this.tanks.map((tank) => {
        const pal = resolveTankPalette({
          chassis: tank.chassis,
          turret: tank.turret,
          camo: tank.config?.camo ?? 'olive',
          skin: tank.config?.skin ?? 'standard',
          isEnemy: !tank.isPlayer && !tank.isWingman,
          enemyTier: tank.enemyTier,
          bossVariant: tank.bossVariant,
        });
        return {
          id: tank.id,
          isPlayer: tank.isPlayer,
          isWingman: tank.isWingman,
          enemyTier: tank.enemyTier,
          chassis: tank.chassis,
          turret: tank.turret,
          topTurret: tank.config?.topTurret ?? 'none',
          camoPattern:
            tank.isPlayer && (tank.config?.skin ?? 'standard') === 'standard'
              ? CAMO_PALETTES[tank.config?.camo ?? 'olive']?.pattern ?? 'solid'
              : 'solid',
          decal: tank.isPlayer ? tank.config?.decal ?? 'none' : 'none',
          x: tank.x,
          y: tank.y,
          z: tank.z,
          vx: tank.vx,
          vy: tank.vy,
          vz: tank.vz,
          grounded: tank.grounded,
          bodyAngle: tank.bodyAngle,
          turretAngle: tank.turretAngle,
          topTurretAngle: tank.topTurretAngle,
          topTurretRecoil: tank.topTurretRecoil ?? 0,
          enemyPodRecoil: tank.enemyPodRecoil ?? 0,
          recoil: tank.recoil,
          radius: tank.radius,
          hp: tank.hp,
          maxHp: tank.maxHp,
          shield: tank.shield,
          maxShield: tank.maxShield,
          alive: tank.alive,
          downed: tank.downed,
          dying: tank.dying,
          flashTimer: tank.flashTimer,
          turboTimer: tank.turboTimer,
          deflectorTimer: tank.deflectorTimer,
          bossEnraged: tank.bossEnraged,
          bossPhase: tank.bossPhase ?? (tank.bossPhase3 ? 3 : tank.bossEnraged ? 2 : 1),
          bossPhase3: tank.bossPhase3,
          bossWeakpointExposed: (tank.bossWeakpointExposedTimer ?? 0) > 0,
          bossWpFlashRear: tank.bossWpFlashRear ?? 0,
          bossWpFlashLeft: tank.bossWpFlashLeft ?? 0,
          bossWpFlashRight: tank.bossWpFlashRight ?? 0,
          bossSpecialTelegraph: tank.bossSpecialTelegraph
            ? {
                kind: tank.bossSpecialTelegraph.kind,
                progress:
                  1 -
                  tank.bossSpecialTelegraph.timer /
                    Math.max(0.01, tank.bossSpecialTelegraph.maxTimer),
                angle: tank.bossSpecialTelegraph.angle,
                sweepArc: tank.bossSpecialTelegraph.sweepArc,
                sweepDir: tank.bossSpecialTelegraph.sweepDir,
                radius: tank.bossSpecialTelegraph.radius,
                count: tank.bossSpecialTelegraph.count,
                targets: tank.bossSpecialTelegraph.targets,
              }
            : null,
          cryoTimer: tank.cryoTimer,
          bossLaserTelegraph: tank.bossLaserTelegraph,
          bossLaserActive: tank.bossLaserActive,
          bossLaserStartAngle: tank.bossLaserStartAngle,
          primaryColor: pal.primary,
          secondaryColor: pal.secondary,
          accentColor: pal.accent,
          glowColor: pal.glow,
          badgeColor: tank.isPlayer
            ? PLAYER_COLORS[tank.id % PLAYER_COLORS.length]
            : tank.isWingman
              ? '#38BDF8'
              : undefined,
          fireCooldown: tank.fireCooldown,
          fireRate: tank.fireRate,
          chargeRatio: tank.chargeTime && tank.chargeTime > 0.08 ? Math.min(1, tank.chargeTime / 0.82) : 0,
          abilityRatio:
            tank.abilityMaxCooldown > 0
              ? Math.max(0, Math.min(1, 1 - tank.abilityCooldown / tank.abilityMaxCooldown))
              : 1,
          abilityReady: tank.abilityCooldown <= 0,
        };
      }),
      projectiles: this.projectiles.map((p) => ({
        id: p.id,
        fromPlayer: p.fromPlayer,
        weapon: p.weapon,
        x: p.x,
        y: p.y,
        z: p.z,
        vx: p.vx,
        vy: p.vy,
        vz: p.vz,
        radius: p.radius,
        color: p.color,
        trailColor: p.trailColor,
        isMortar: p.isMortar,
        isCharged: p.isCharged,
        isHoming: p.isHoming,
        bouncedOnce: p.bouncedOnce,
      })),
      mines: this.mines.map((m) => ({
        id: m.id,
        fromPlayer: m.fromPlayer,
        x: m.x,
        y: m.y,
        armTimer: m.armTimer,
        isHeavyAT: m.isHeavyAT,
      })),
      pickups: this.pickups.map((pk) => ({
        id: pk.id,
        kind: pk.kind,
        x: pk.x,
        y: pk.y,
        z: pk.z,
      })),
      barrels: this.barrels.map((b) => ({
        id: b.id,
        x: b.x,
        y: b.y,
        alive: b.alive,
        flash: b.flash,
      })),
      supplyPods: this.supplyPods.map((sp) => ({
        id: sp.id,
        kind: sp.kind,
        x: sp.x,
        y: sp.y,
        z: sp.z,
        landed: sp.landed,
        life: sp.life,
      })),
      isNightSector: this.isNightSector(),
      airStrikes: this.activeAirStrikes.map((a) => ({
        id: a.id,
        x: a.x,
        y: a.y,
        z: a.z,
        angle: a.angle,
        rotorAngle: a.rotorAngle,
        color: a.spec.accentColor,
        isChopper: a.spec.isHelicopter,
      })),
      laserBeams: this.activeLaserBeams.map((l) => ({
        x1: l.x1,
        y1: l.y1,
        x2: l.x2,
        y2: l.y2,
        color: l.color,
        heat: l.heat,
      })),
      arcBeams: this.arcBeams.map((a) => ({
        x1: a.x1,
        y1: a.y1,
        x2: a.x2,
        y2: a.y2,
        color: a.color,
        ttl: a.ttl,
        maxTtl: a.maxTtl,
      })),
      napalmZones: this.napalmZones.map((nz) => ({
        x: nz.x,
        y: nz.y,
        r: nz.r,
        ttl: nz.ttl,
        maxTtl: nz.maxTtl,
      })),
      empWaves: this.empWaves.map((ew) => ({
        x: ew.x,
        y: ew.y,
        r: ew.r,
        maxR: ew.maxR,
        ttl: ew.ttl,
        maxTtl: ew.maxTtl,
      })),
      cryoWaves: this.cryoWaves.map((cw) => ({
        x: cw.x,
        y: cw.y,
        r: cw.r,
        maxR: cw.maxR,
        ttl: cw.ttl,
        maxTtl: cw.maxTtl,
      })),
      bossPhaseWaves: this.bossPhaseWaves.map((bw) => ({
        x: bw.x,
        y: bw.y,
        r: bw.r,
        maxR: bw.maxR,
        color: bw.color,
        ttl: bw.ttl,
        maxTtl: bw.maxTtl,
      })),
      meteorWarnings: this.meteorWarnings.map((mw) => ({
        x: mw.x,
        y: mw.y,
        timer: mw.timer,
        maxTimer: mw.maxTimer,
      })),
      artilleryWarnings: this.artilleryWarnings.map((aw) => ({
        x: aw.x,
        y: aw.y,
        timer: aw.timer,
        maxTimer: aw.maxTimer,
      })),
      rocketWarnings: this.enemyRocketWarnings.map((rw) => ({
        x: rw.x,
        y: rw.y,
        r: rw.r,
        timer: rw.timer,
        maxTimer: rw.maxTimer,
        color: rw.color,
      })),
      lightningWarnings: this.lightningWarnings.map((lw) => ({
        x: lw.x,
        y: lw.y,
        timer: lw.timer,
        maxTimer: lw.maxTimer,
      })),
      skyLightningBolts: this.skyLightningBolts.map((b) => ({
        x: b.x,
        y: b.y,
        points: b.points,
        ttl: b.ttl,
        maxTtl: b.maxTtl,
      })),
      conquestBases: this.conquestBases.map((b) => ({
        id: b.id,
        x: b.x,
        y: b.y,
        radius: b.radius,
        owner: b.owner,
        progress: b.progress,
      })),
      convoy: this.convoy
        ? {
            active: this.convoy.active,
            x: this.convoy.x,
            y: this.convoy.y,
            angle: this.convoy.angle,
            hp: this.convoy.hp,
            maxHp: this.convoy.maxHp,
            alive: this.convoy.alive,
            extractX: this.convoy.extractX,
            extractY: this.convoy.extractY,
          }
        : null,
      activeEvent: this.activeEvent ? { ...this.activeEvent } : null,
      cataclysmState:
        this.activeEvent && (this.activeEvent.kind === 'cataclysmic_ion_storm' || this.activeEvent.kind === 'solar_emp_flare')
          ? {
              label: this.activeEvent.label,
              intensity: 0.85,
              remainingSec: Math.ceil(this.activeEvent.remaining),
            }
          : null,
      biomeHazards: this.biomeHazards.map((h) => ({
        x: h.x,
        y: h.y,
        radius: h.config.radius,
        kind: h.config.kind,
      })),
      smokeScreens: this.smokeScreens.map((sm) => ({
        id: sm.id,
        x: sm.x,
        y: sm.y,
        r: sm.r,
        ttl: sm.ttl,
        maxTtl: sm.maxTtl,
      })),
      wallDebris: this.wallDebris.map((wd) => ({ ...wd })),
      advancedRuins: this.particles.advancedRuins.map((r) => ({ ...r })),
      fobSiege: this.fobSiege
        ? {
            active: this.fobSiege.active,
            x: this.fobSiege.x,
            y: this.fobSiege.y,
            radius: this.fobSiege.radius,
            hp: this.fobSiege.hp,
            maxHp: this.fobSiege.maxHp,
            underAttack: this.fobSiege.underAttackTimer > 0,
            done: this.sectorObjective.done,
          }
        : null,
    };
  }
}
