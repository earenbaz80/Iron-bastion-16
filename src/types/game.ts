export type GameMode =
  | '1p_campaign'
  | '2p_coop'
  | '4p_coop'
  | '4p_versus'
  | '4p_koth'
  | 'time_attack'
  | 'boss_rush'
  | 'survival'
  | 'daily_challenge'
  | 'conquest'
  | 'proving_grounds'
  | 'tutorial';

export type Difficulty = 'cadet' | 'veteran' | 'elite';

export type BiomeId =
  | 'asphalt'
  | 'desert'
  | 'highway'
  | 'forest'
  | 'foundry'
  | 'citadel'
  | 'coast'
  | 'glacier'
  | 'volcano';

export type WeatherType = 'clear' | 'rain' | 'acid_rain' | 'snow' | 'fog' | 'heavy_fog' | 'sandstorm' | 'ash';

export type ChassisType = 'scout' | 'heavy' | 'assault' | 'engineer';

export type TurretType = 'precision' | 'rotary' | 'railgun' | 'mortar' | 'flamer' | 'arc' | 'laser';

export type EnemyTier =
  | 'grunt'
  | 'sniper'
  | 'gatling'
  | 'heavy'
  | 'mortar'
  | 'kamikaze'
  | 'turret_bunker'
  | 'medic'
  | 'shield_bearer'
  | 'repair_drone';

export type FieldUpgradeKind = 'repair' | 'shield' | 'overcharge' | 'airstrike';

export type TopTurretId = 'none' | 'autocannon' | 'rocket_single' | 'rocket_double';

export type PassiveModuleId =
  | 'none'
  | 'recycler'
  | 'shock_boots'
  | 'cryo_core'
  | 'flank_optics'
  | 'escort_drone';

export type JukeboxTrack = 'auto' | 'menu' | 'combat' | 'boss';

export interface LoginStreakState {
  streak: number;
  lastDateKey: string;
  claimedDateKey: string;
}

export type MutatorId =
  | 'explosive_ammo'
  | 'low_gravity'
  | 'zero_armor'
  | 'turbo_frenzy'
  | 'dynamic_storms'
  | 'vampiric_combat'
  | 'ricochet_mayhem'
  | 'elite_swarm';

export type SectorObjectiveKind =
  | 'exterminate'
  | 'capture_zone'
  | 'destroy_cores'
  | 'escort_convoy'
  | 'conquest_bases'
  | 'fob_siege';

export type BiomeHazardKind =
  | 'magma_vent'
  | 'plasma_arc'
  | 'sand_gust'
  | 'toxic_puddle'
  | 'crumble_pad'
  | 'tidal_surge'
  | 'frost_vent';

export type PerkId =
  | 'heavy_shells'
  | 'rapid_reload'
  | 'vampire_hull'
  | 'overdrive_z'
  | 'chrono_radar'
  | 'bounty_hunter'
  | 'reactive_plating'
  | 'chain_spark'
  | 'cluster_shells'
  | 'shield_siphon'
  | 'pyro_trails'
  | 'kinetic_bastion';

export type DailyContractMetric =
  | 'kills'
  | 'flank_crits'
  | 'sectors'
  | 'boss_kills'
  | 'jumps'
  | 'objectives';

export interface DailyContractDef {
  id: string;
  metric: DailyContractMetric;
  title: string;
  desc: string;
  target: number;
  rewardScrap: number;
}

export interface DailyContractState {
  dateKey: string;
  progress: Record<string, number>;
  claimed: string[];
}

export interface WeeklyChallengeDef {
  id: string;
  metric: DailyContractMetric | 'barrels';
  title: string;
  desc: string;
  target: number;
  rewardScrap: number;
}

export interface WeeklyChallengeState {
  weekKey: string;
  progress: Record<string, number>;
  claimed: string[];
}

export type ProjectileTrailId =
  | 'standard'
  | 'plasma'
  | 'solar'
  | 'crimson'
  | 'emerald'
  | 'magma'
  | 'void_neon';

export interface MatchMedal {
  id: string;
  label: string;
  desc: string;
  accent: 'amber' | 'sky' | 'emerald' | 'rose' | 'violet';
}

export type CrosshairStyle = 'tactical' | 'dot' | 'chevron' | 'ring';

export interface CrosshairConfig {
  style: CrosshairStyle;
  color: string;
}

export type SecondaryWeaponKind = 'missile' | 'emp' | 'mines' | 'napalm' | 'rail_salvo' | 'cryo_nova';

export type SquadRole = 'vanguard' | 'flanker' | 'suppressor' | 'support';

export type WingmanOrder = 'follow' | 'attack' | 'defend';

export type ArenaEventKind =
  | 'none'
  | 'meteor_shower'
  | 'fire_storm'
  | 'blackout'
  | 'overcharge_storm'
  | 'electric_fog'
  | 'artillery_barrage'
  | 'lightning_storm'
  | 'cataclysmic_ion_storm'
  | 'solar_emp_flare';

export type SurvivalShopItemId = 'repair' | 'shield' | 'ammo' | 'firepower' | 'wingman_heal';

export type PhotoFilterId = 'none' | 'crt_16bit' | 'noir' | 'night_vision' | 'thermal' | 'sepia';

export interface PhotoModeOptions {
  zoom: number;
  panX: number;
  panY: number;
  yaw?: number;
  pitch?: number;
  fov?: number;
  filter: PhotoFilterId;
  showGrid: boolean;
}

export type DoctrineBranch = 'armor' | 'firepower' | 'engineering';

export type DoctrineId =
  | 'armor_plating'
  | 'emergency_repair'
  | 'siege_breach'
  | 'munitions_expert'
  | 'scrap_logistics'
  | 'drone_overclock';

export interface DoctrineDef {
  id: DoctrineId;
  branch: DoctrineBranch;
  name: string;
  desc: string;
  maxRank: number;
  bonusPerRankLabel: string;
}

export type DoctrineRanks = Partial<Record<DoctrineId, number>>;

export interface MasteryMap {
  chassis: Record<ChassisType, number>;
  turrets: Record<TurretType, number>;
}

export interface LoadoutPreset {
  name: string;
  chassis: ChassisType;
  turret: TurretType;
  topTurret?: TopTurretId;
  passiveModule: PassiveModuleId;
  camo: CamoId;
  skin: SkinId;
  decal?: DecalId;
}

export interface PlayerMatchReport {
  id: number;
  callsign: string;
  kills: number;
  revives: number;
  shotsFired: number;
  shotsHit: number;
  flankCrits: number;
  rearCrits: number;
  damageDealt: number;
  damageTaken: number;
  isMvp: boolean;
}

export interface MatchSummary {
  players: PlayerMatchReport[];
  mvpIndex: number;
  objectivesDone: number;
  bossesDefeated: number;
  medals?: MatchMedal[];
  barrelsDetonated?: number;
  heatmapSamples?: { x: number; y: number; kind: 'move' | 'kill' | 'damage' }[];
  mapWidth?: number;
  mapHeight?: number;
  detailedStats?: {
    shotsFired: number;
    shotsHit: number;
    flankCrits: number;
    rearCrits: number;
    damageDealt: number;
    damageTaken: number;
  };
}

export interface MatchHistoryEntry {
  id: string;
  playedAt: string;
  mode: GameMode;
  difficulty: Difficulty;
  score: number;
  sector: number;
  kills: number;
  scrapEarned: number;
  mapWidth: number;
  mapHeight: number;
  heatmapSamples: { x: number; y: number; kind: 'move' | 'kill' | 'damage' }[];
  detailedStats: {
    shotsFired: number;
    shotsHit: number;
    flankCrits: number;
    rearCrits: number;
    damageDealt: number;
    damageTaken: number;
  };
}

export type CamoId =
  | 'olive'
  | 'arctic'
  | 'cobalt'
  | 'graphite'
  | 'crimson'
  | 'desert_gold'
  | 'obsidian_red'
  | 'jungle_tiger'
  | 'urban_splinter'
  | 'urban_digital'
  | 'desert_digital'
  | 'forest_m81';

export type CamoPattern =
  | 'solid'
  | 'urban_splinter'
  | 'urban_digital'
  | 'desert_dune'
  | 'desert_digital'
  | 'forest_tiger'
  | 'forest_m81';

export type DecalId =
  | 'none'
  | 'victory_star'
  | 'skull_emblem'
  | 'lightning_badge'
  | 'iron_cross'
  | 'bastion_crest';

export type SkinId =
  | 'standard'
  | 'dune_camo'
  | 'scarlet_fury'
  | 'obsidian_stealth'
  | 'cyber_neon'
  | 'golden_ace';

export type UpgradeKey = 'armor' | 'thruster' | 'cannon' | 'ricochet' | 'shieldMagnet';

export type ControlScheme = 'keyboard_mouse' | 'keyboard_only' | 'gamepad';

export type AchievementId =
  | 'first_blood'
  | 'scrap_hunter'
  | 'unstoppable'
  | 'untouchable'
  | 'guardian_angel'
  | 'giant_slayer'
  | 'chief_engineer'
  | 'tactical_jumper'
  | 'elite_champion'
  | 'bastion_legend';

export interface KeyBindings {
  up: string;
  down: string;
  left: string;
  right: string;
  shoot: string;
  jump: string;
  aimLeft: string;
  aimRight: string;
}

export interface PlayerUpgrades {
  armor: number; // 1..5
  thruster: number; // 1..5
  cannon: number; // 1..5
  ricochet: number; // 1..5
  shieldMagnet: number; // 1..5
}

export interface PlayerConfig {
  id: number; // 0..3 (P1..P4)
  callsign: string;
  chassis: ChassisType;
  turret: TurretType;
  topTurret?: TopTurretId;
  camo: CamoId;
  skin: SkinId;
  trail?: ProjectileTrailId;
  passiveModule?: PassiveModuleId;
  decal?: DecalId;
  presets?: (LoadoutPreset | null)[];
  controlScheme: ControlScheme;
  gamepadIndex: number; // 0..3
  bindings: KeyBindings;
  upgrades: PlayerUpgrades;
}

export interface CareerStats {
  totalKills: number;
  bossesDefeated: number;
  sectorsCleared: number;
  revivesPerformed: number;
  jumpsInCombat: number;
  bestScore: number;
  highestSector: number;
  bestCombo: number;
  gamesPlayed: number;
}

export type BossTrophyId =
  | 'dreadnought_mk3'
  | 'dreadnought_mk6'
  | 'dreadnought_mk9'
  | 'dreadnought_mk12';

export interface BossTrophyDef {
  id: BossTrophyId;
  codeName: string;
  title: string;
  minSector: number;
  defaultBiome: BiomeId;
  accentColor: string;
  encounterSummary: string;
  armamentNote: string;
}

export interface BossTrophyRecord {
  id: BossTrophyId;
  bossName: string;
  sector: number;
  biome: BiomeId;
  difficulty: Difficulty;
  obtainedAt: string;
  defeatCount: number;
}

export interface SquadMembership {
  id: string;
  name: string;
  tag: string;
  inviteCode: string;
  emblemColor: string;
}

export interface SquadMember {
  memberId: string;
  callsign: string;
  role?: 'leader' | 'member';
  isSelf?: boolean;
  contributedScore: number;
  contributedKills: number;
  runsCount: number;
  joinedAt: string;
}

export interface SquadDetails {
  id: string;
  name: string;
  tag: string;
  inviteCode?: string;
  emblemColor: string;
  motto: string;
  isLeader?: boolean;
  leaderMemberId?: string;
  leaderCallsign: string;
  memberCount: number;
  members?: SquadMember[];
  totalScore: number;
  totalKills: number;
  totalRuns: number;
  rank?: number;
  createdAt: string;
}

export type HudCornerPosition = 'top_left' | 'top_right' | 'bottom_left' | 'bottom_right';
export type HudLayoutPreset = 'standard' | 'swapped' | 'bottom_corners' | 'minimal' | 'custom';

export interface HudSettings {
  opacity: number; // 0.25..1.0
  layout: HudLayoutPreset;
  radarPosition: HudCornerPosition;
  killFeedPosition: HudCornerPosition;
  showRadar: boolean;
  showKillFeed: boolean;
  showSquadStrip: boolean;
  compactTopBar: boolean;
  touchScale?: number; // 0.75..1.3
  touchOpacity?: number; // 0.35..1.0
  touchLeftHanded?: boolean;
}

export type Quality3D = 'low' | 'medium' | 'high';
export type CameraPreset3D = 'tactical' | 'dynamic' | 'close' | 'aerial';

export interface UserProfile {
  syncCode: string | null;
  lastSyncedAt: string | null;
  memberId?: string;
  squad?: SquadMembership | null;
  scrap: number;
  unlockedSkins: SkinId[];
  unlockedAchievements: AchievementId[];
  bossTrophies: BossTrophyRecord[];
  stats: CareerStats;
  players: PlayerConfig[];
  crtEnabled: boolean;
  postFxEnabled?: boolean;
  graphics3DQuality?: Quality3D;
  camera3DPreset?: CameraPreset3D;
  laserSight3D?: boolean;
  ambientAudioEnabled?: boolean;
  colorblindMode?: boolean;
  autoAimEnabled?: boolean;
  hapticsEnabled?: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  masterVolume?: number; // 0..1
  musicVolume?: number; // 0..1
  sfxVolume?: number; // 0..1
  jukeboxTrack?: JukeboxTrack;
  hudSettings?: HudSettings;
  dailyContracts?: DailyContractState;
  weeklyChallenges?: WeeklyChallengeState;
  loginStreak?: LoginStreakState;
  crosshair?: CrosshairConfig;
  secondaryWeapon?: SecondaryWeaponKind;
  unlockedTopTurrets?: TopTurretId[];
  soloWingmanEnabled?: boolean;
  mastery?: MasteryMap;
  prestigeLevel?: number;
  doctrines?: DoctrineRanks;
  tutorialCompleted?: boolean;
  matchHistory?: MatchHistoryEntry[];
}

export interface LeaderboardEntry {
  id: string;
  callsign: string;
  squadTag?: string | null;
  squadName?: string | null;
  mode: Exclude<GameMode, 'proving_grounds' | 'tutorial'>;
  difficulty: Difficulty;
  score: number;
  sector: number;
  kills: number;
  players: number;
  dateKey?: string | null;
  createdAt: string;
}

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  rewardSkin?: SkinId;
}

export interface SkinDef {
  id: SkinId;
  name: string;
  unlockText: string;
  requiredAchievement: AchievementId | null;
  primary: string;
  secondary: string;
  accent: string;
  trim: string;
  pattern: 'solid' | 'camo' | 'stripes' | 'stealth' | 'grid' | 'royal';
}

export type AirStrikeCraftId =
  | 'jet_camo'
  | 'a10_green'
  | 'bomber_black'
  | 'heli_gray'
  | 'jet_stealth'
  | 'bomber_camo'
  | 'prop_desert'
  | 'plane_blue'
  | 'biplane_yellow'
  | 'heli_sand';

export type KillFeedWeapon =
  | 'precision'
  | 'rotary'
  | 'railgun'
  | 'mortar'
  | 'flamer'
  | 'ricochet'
  | 'boss_cannon'
  | 'airstrike'
  | 'electric'
  | 'mine'
  | 'kamikaze'
  | 'barrel'
  | 'abyss'
  | 'turret'
  | 'arc'
  | 'storm'
  | 'missile'
  | 'emp'
  | 'laser'
  | 'napalm'
  | 'rail_salvo'
  | 'cryo_nova';

export interface KillFeedEntry {
  id: number;
  killerName: string;
  killerColor: string;
  victimName: string;
  victimColor: string;
  weapon: KillFeedWeapon;
  isBossKill: boolean;
  isDowned?: boolean;
  remainingSeconds: number;
}

export type RadarBlipKind = 'self' | 'ally' | 'enemy' | 'boss' | 'sniper' | 'rival' | 'turret';

export interface RadarBlip {
  id: number;
  kind: RadarBlipKind;
  x: number;
  y: number;
  angle: number;
  color: string;
  downed?: boolean;
}

export type RadarBaseKind =
  | 'allied_base'
  | 'bunker_base'
  | 'portal'
  | 'target_base'
  | 'conquest_enemy'
  | 'conquest_neutral'
  | 'conquest_allied';

export interface RadarBaseMarker {
  kind: RadarBaseKind;
  x: number;
  y: number;
  active?: boolean;
  nearby?: boolean;
  label?: string;
  progress?: number;
}

export interface RadarSnapshot {
  mapWidth: number;
  mapHeight: number;
  orientation: 'landscape' | 'portrait';
  bunkers: { x: number; y: number }[];
  roads?: { x: number; y: number }[];
  camView?: { x: number; y: number; w: number; h: number };
  bases: RadarBaseMarker[];
  units: RadarBlip[];
}

export type BossSpecialKind = 'mine_barrage' | 'mortar_rain' | 'spiral_ring' | 'sweep_laser' | 'shock_slam' | 'rocket_barrage';
export type BossWeakpointZone = 'rear' | 'left' | 'right';

export interface DamageIndicator {
  id: number;
  angle: number; // world-space angle from player toward attacker (radians)
  intensity: number; // 0.35..1
  ttl: number;
  maxTtl: number;
  shield: boolean;
}

export interface HitmarkerSnapshot {
  id: number;
  kind: 'hit' | 'crit' | 'kill';
  ttl: number;
  maxTtl: number;
}

export interface RadioTransmission {
  id: number;
  speaker: string;
  text: string;
  tone: 'info' | 'warn' | 'alert' | 'success';
  channel?: string;
  ttl: number;
  maxTtl: number;
}

export interface GameHudSnapshot {
  sector: number;
  biome: BiomeId;
  weather: WeatherType;
  score: number;
  combo: number;
  streakMultiplier: number;
  comboTimer: number;
  comboMaxTimer: number;
  timeRemaining: number | null;
  totalKills: number;
  enemiesRemaining: number;
  portalActive: boolean;
  isBossSector: boolean;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossShield?: number;
  bossMaxShield?: number;
  bossPhase?: 1 | 2 | 3;
  bossWeakpointExposed?: boolean;
  bossTelegraphLabel?: string | null;
  versusRound: number;
  versusWins: number[];
  kothScores?: number[];
  elapsedSeconds: number;
  airStrikeReady: boolean;
  airStrikeCooldown: number;
  airStrikeMaxCooldown: number;
  airStrikeActive: boolean;
  airStrikeCraftId: AirStrikeCraftId;
  airStrikeCraftName: string;
  killFeed: KillFeedEntry[];
  damageIndicators?: DamageIndicator[];
  hitmarker?: HitmarkerSnapshot | null;
  radioComms?: RadioTransmission | null;
  isNightSector?: boolean;
  radar?: RadarSnapshot;
  players: {
    id: number;
    callsign: string;
    hp: number;
    maxHp: number;
    shield: number;
    maxShield: number;
    downed: boolean;
    reviveProgress: number;
    alive: boolean;
    z: number;
    turboTimer: number;
    kills: number;
    abilityName?: string;
    abilityReady?: boolean;
    abilityCooldown?: number;
    abilityMaxCooldown?: number;
    abilityActive?: boolean;
    overchargeStacks?: number;
    chargeShotSupported?: boolean;
    chargeShotReady?: boolean;
    chargeShotCooldown?: number;
    chargeShotMaxCooldown?: number;
  }[];
  sessionScrapEarned: number;
  sectorKills: number;
  damageTakenInSector: number;
  activeMutators?: MutatorId[];
  activePerks?: PerkId[];
  bossRushStage?: number;
  survivalWave?: number;
  stormRadius?: number;
  secondaryAmmo?: number;
  secondaryMaxAmmo?: number;
  secondaryKind?: SecondaryWeaponKind;
  activeEvent?: {
    kind: ArenaEventKind;
    label: string;
    remainingSec: number;
  } | null;
  cataclysmState?: {
    label: string;
    intensity: number;
    remainingSec: number;
  } | null;
  wingmanAlive?: boolean;
  wingmanOrder?: WingmanOrder;
  convoy?: {
    hp: number;
    maxHp: number;
    progress: number;
    escorted: boolean;
    alive: boolean;
    reached: boolean;
  } | null;
  conquestBases?: {
    id: string;
    label: string;
    owner: 'enemy' | 'neutral' | 'allied';
    progress: number;
  }[];
  fobSiege?: {
    hp: number;
    maxHp: number;
    remainingSec: number;
    wavesSpawned: number;
    underAttack: boolean;
  } | null;
  objective?: {
    kind: SectorObjectiveKind;
    label: string;
    progress: number;
    total: number;
    done: boolean;
  };
  tutorialProgress?: {
    playerX: number;
    playerY: number;
    playerZ: number;
    maxJumpZ: number;
    onElevated: boolean;
    targetsRemaining: number;
    targetsTotal: number;
    flankCrits?: number;
    secondaryUsed?: number;
    portalReached: boolean;
  };
}
