import {
  AchievementDef,
  BiomeId,
  BossTrophyDef,
  BossTrophyId,
  CamoId,
  CamoPattern,
  ChassisType,
  CrosshairStyle,
  DailyContractDef,
  DecalId,
  Difficulty,
  DoctrineBranch,
  DoctrineDef,
  FieldUpgradeKind,
  HudCornerPosition,
  HudLayoutPreset,
  HudSettings,
  KeyBindings,
  MasteryMap,
  MutatorId,
  PassiveModuleId,
  PerkId,
  PhotoFilterId,
  PlayerConfig,
  ProjectileTrailId,
  SecondaryWeaponKind,
  SkinDef,
  SurvivalShopItemId,
  TopTurretId,
  TurretType,
  UpgradeKey,
  UserProfile,
  WeeklyChallengeDef,
} from '../types/game';

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 600;
export const TILE_SIZE = 32;
export const GRID_COLS = 30; // 30 * 32 = 960
export const GRID_ROWS = 18; // 18 * 32 = 576 (centered in 600 with 12px border)
export const VERSUS_GRID_COLS = 38; // 38 * 32 = 1216
export const VERSUS_GRID_ROWS = 24; // 24 * 32 = 768
export const MEGA_GRID_COLS = 50; // 50 * 32 = 1600
export const MEGA_GRID_ROWS = 32; // 32 * 32 = 1024
export const ARENA_OFFSET_Y = 12;

export interface CamoPaletteDef {
  name: string;
  base: string;
  dark: string;
  highlight: string;
  category: 'standard' | 'urban' | 'desert' | 'forest';
  pattern: CamoPattern;
  unlockText: string;
}

export const CAMO_PALETTES: Record<CamoId, CamoPaletteDef> = {
  olive: { name: 'Oliva Táctico', base: '#4B6B3C', dark: '#2E4424', highlight: '#769B5D', category: 'standard', pattern: 'solid', unlockText: 'Inicial' },
  arctic: { name: 'Ártico', base: '#9FB3C8', dark: '#5C7085', highlight: '#D9E4EE', category: 'standard', pattern: 'solid', unlockText: 'Inicial' },
  cobalt: { name: 'Cobalto', base: '#34669E', dark: '#1D3E66', highlight: '#6298D4', category: 'standard', pattern: 'solid', unlockText: 'Inicial' },
  graphite: { name: 'Grafito', base: '#475569', dark: '#283240', highlight: '#7A8B9E', category: 'standard', pattern: 'solid', unlockText: 'Inicial' },
  crimson: { name: 'Carmesí', base: '#9F1239', dark: '#4C0519', highlight: '#FB7185', category: 'standard', pattern: 'solid', unlockText: 'Inicial' },
  obsidian_red: { name: 'Obsidiana Roja', base: '#27272A', dark: '#09090B', highlight: '#EF4444', category: 'standard', pattern: 'solid', unlockText: 'Inicial' },
  urban_splinter: { name: 'Splinter Urbano', base: '#64748B', dark: '#2B3544', highlight: '#CBD5E1', category: 'urban', pattern: 'urban_splinter', unlockText: 'Completa 2 sectores' },
  urban_digital: { name: 'Digital Cíclope', base: '#475569', dark: '#1E293B', highlight: '#38BDF8', category: 'urban', pattern: 'urban_digital', unlockText: 'Logro Primera Sangre o 50 bajas' },
  desert_gold: { name: 'Oro de Duna', base: '#B45309', dark: '#78350F', highlight: '#FCD34D', category: 'desert', pattern: 'desert_dune', unlockText: 'Derrota 1 jefe Dreadnought' },
  desert_digital: { name: 'Digital Desierto', base: '#D97706', dark: '#78350F', highlight: '#FEF3C7', category: 'desert', pattern: 'desert_digital', unlockText: 'Completa 4 sectores' },
  jungle_tiger: { name: 'Tigre Selva', base: '#3F6212', dark: '#1A2E05', highlight: '#A3E635', category: 'forest', pattern: 'forest_tiger', unlockText: 'Logro Imparable o combo x6' },
  forest_m81: { name: 'Bosque M81', base: '#365314', dark: '#14331A', highlight: '#84CC16', category: 'forest', pattern: 'forest_m81', unlockText: 'Completa 3 sectores' },
};

export const ALL_CAMO_IDS = Object.keys(CAMO_PALETTES) as CamoId[];

export interface DecalDef {
  id: DecalId;
  name: string;
  shortLabel: string;
  desc: string;
  metalPrimary: string;
  metalHighlight: string;
  metalRim: string;
  glowColor: string;
  unlockText: string;
}

export const VICTORY_DECALS: DecalDef[] = [
  {
    id: 'none',
    name: 'Sin calcomanía',
    shortLabel: 'Ninguna',
    desc: 'Torreta limpia de fábrica sin emblemas metálicos.',
    metalPrimary: '#94A3B8',
    metalHighlight: '#E2E8F0',
    metalRim: '#475569',
    glowColor: '#94A3B8',
    unlockText: 'Inicial',
  },
  {
    id: 'victory_star',
    name: 'Estrella de Asedio',
    shortLabel: '★ Estrella',
    desc: 'Emblema metálico dorado de campaña y victoria.',
    metalPrimary: '#F59E0B',
    metalHighlight: '#FEF08A',
    metalRim: '#78350F',
    glowColor: '#FBBF24',
    unlockText: 'Completa 1 sector o Primera Sangre',
  },
  {
    id: 'lightning_badge',
    name: 'Rayos de Furia',
    shortLabel: '⚡ Rayo',
    desc: 'Insignia cromada cian de velocidad y ataque relámpago.',
    metalPrimary: '#06B6D4',
    metalHighlight: '#E0F2FE',
    metalRim: '#0E7490',
    glowColor: '#38BDF8',
    unlockText: 'Logro Saltador/Imparable o combo x8',
  },
  {
    id: 'skull_emblem',
    name: 'Cráneo de Hierro',
    shortLabel: '☠ Calavera',
    desc: 'Símbolo en acero pulido de cazador de jefes.',
    metalPrimary: '#CBD5E1',
    metalHighlight: '#FFFFFF',
    metalRim: '#334155',
    glowColor: '#F87171',
    unlockText: 'Derrota 1 jefe Dreadnought',
  },
  {
    id: 'iron_cross',
    name: 'Cruz de Bastión',
    shortLabel: '✚ Cruz',
    desc: 'Medalla de bronce y oro por defensa estelar.',
    metalPrimary: '#EA580C',
    metalHighlight: '#FED7AA',
    metalRim: '#431407',
    glowColor: '#FB923C',
    unlockText: 'Completa 5 sectores o Ángel Guardián',
  },
  {
    id: 'bastion_crest',
    name: 'Escudo del Bastión',
    shortLabel: '🛡 Escudo',
    desc: 'Insignia real platino-oro de la guardia acorazada.',
    metalPrimary: '#FACC15',
    metalHighlight: '#FFFFFF',
    metalRim: '#854D0E',
    glowColor: '#22D3EE',
    unlockText: '2 trofeos de jefe o Élite/Leyenda',
  },
];

export const ALL_DECAL_IDS: DecalId[] = VICTORY_DECALS.map((d) => d.id);

export function isCamoUnlocked(
  profile: Pick<UserProfile, 'stats' | 'unlockedAchievements' | 'bossTrophies'>,
  camoId: CamoId
): boolean {
  const stats = profile.stats;
  const ach = profile.unlockedAchievements ?? [];
  const trophies = profile.bossTrophies ?? [];
  switch (camoId) {
    case 'urban_splinter':
      return stats.sectorsCleared >= 2;
    case 'urban_digital':
      return ach.includes('first_blood') || stats.totalKills >= 50;
    case 'desert_gold':
      return stats.bossesDefeated >= 1 || trophies.length >= 1;
    case 'desert_digital':
      return stats.sectorsCleared >= 4;
    case 'jungle_tiger':
      return ach.includes('unstoppable') || ach.includes('scrap_hunter') || stats.bestCombo >= 6;
    case 'forest_m81':
      return stats.sectorsCleared >= 3 || ach.includes('tactical_jumper');
    default:
      return true;
  }
}

export function isDecalUnlocked(
  profile: Pick<UserProfile, 'stats' | 'unlockedAchievements' | 'bossTrophies'>,
  decalId: DecalId
): boolean {
  const stats = profile.stats;
  const ach = profile.unlockedAchievements ?? [];
  const trophies = profile.bossTrophies ?? [];
  switch (decalId) {
    case 'none':
      return true;
    case 'victory_star':
      return stats.sectorsCleared >= 1 || ach.includes('first_blood');
    case 'lightning_badge':
      return (
        ach.includes('tactical_jumper') ||
        ach.includes('unstoppable') ||
        stats.bestCombo >= 8
      );
    case 'skull_emblem':
      return stats.bossesDefeated >= 1 || trophies.length >= 1;
    case 'iron_cross':
      return stats.sectorsCleared >= 5 || ach.includes('guardian_angel');
    case 'bastion_crest':
      return (
        ach.includes('elite_champion') ||
        ach.includes('bastion_legend') ||
        trophies.length >= 2
      );
    default:
      return false;
  }
}

export interface ProjectileTrailDef {
  id: ProjectileTrailId;
  name: string;
  color: string;
  glow: string;
}

export const PROJECTILE_TRAILS: ProjectileTrailDef[] = [
  { id: 'standard', name: 'Estándar', color: '', glow: '' },
  { id: 'plasma', name: 'Plasma Cian', color: '#38BDF8', glow: 'rgba(56,189,248,0.45)' },
  { id: 'solar', name: 'Fuego Solar', color: '#FACC15', glow: 'rgba(250,204,21,0.45)' },
  { id: 'crimson', name: 'Carmesí', color: '#FB7185', glow: 'rgba(251,113,133,0.45)' },
  { id: 'emerald', name: 'Esmeralda', color: '#34D399', glow: 'rgba(52,211,153,0.45)' },
  { id: 'magma', name: 'Magma Ígneo', color: '#F97316', glow: 'rgba(249,115,22,0.52)' },
  { id: 'void_neon', name: 'Vacío Neón', color: '#A855F7', glow: 'rgba(168,85,247,0.52)' },
];

export const CHASSIS_SPECS: Record<
  ChassisType,
  {
    name: string;
    role: string;
    hp: number;
    speed: number;
    jumpForce: number;
    radius: number;
    desc: string;
    abilityName: string;
    abilityDesc: string;
    abilityCooldown: number;
  }
> = {
  scout: {
    name: 'Scout',
    role: 'Reconocimiento',
    hp: 85,
    speed: 142,
    jumpForce: 335,
    radius: 12,
    desc: 'Máxima movilidad y salto alto para cruzar abismos.',
    abilityName: 'Dash Táctico',
    abilityDesc: 'Impulso direccional veloz con breve invulnerabilidad.',
    abilityCooldown: 3.4,
  },
  assault: {
    name: 'Assault',
    role: 'Asalto Versátil',
    hp: 115,
    speed: 116,
    jumpForce: 300,
    radius: 13,
    desc: 'Equilibrio táctico entre blindaje, salto y velocidad.',
    abilityName: 'Mina Proximidad',
    abilityDesc: 'Planta una mina de plasma que detona en área al contacto.',
    abilityCooldown: 5.5,
  },
  heavy: {
    name: 'Heavy',
    role: 'Fortaleza Blindada',
    hp: 165,
    speed: 96,
    jumpForce: 268,
    radius: 15,
    desc: 'Blindaje pesado capaz de absorber fuego sostenido.',
    abilityName: 'Escudo Deflector',
    abilityDesc: 'Aura reflectante de 3.5s que devuelve proyectiles enemigos.',
    abilityCooldown: 9.0,
  },
  engineer: {
    name: 'Ingeniero',
    role: 'Soporte Táctico',
    hp: 105,
    speed: 118,
    jumpForce: 300,
    radius: 13,
    desc: 'Despliega una torreta automática aliada que cubre tu flanco.',
    abilityName: 'Torreta Aliada',
    abilityDesc: 'Instala una torreta autónoma que dispara a hostiles por 12s.',
    abilityCooldown: 10.5,
  },
};

export const TURRET_SPECS: Record<
  TurretType,
  {
    name: string;
    damage: number;
    fireRate: number; // shots/sec
    projSpeed: number;
    projRadius: number;
    spread: number;
    desc: string;
  }
> = {
  precision: {
    name: 'Precisión',
    damage: 34,
    fireRate: 1.9,
    projSpeed: 460,
    projRadius: 4,
    spread: 0.015,
    desc: 'Cañón largo de alta velocidad y gran impacto por disparo.',
  },
  rotary: {
    name: 'Rotativa',
    damage: 14,
    fireRate: 6.2,
    projSpeed: 375,
    projRadius: 3,
    spread: 0.085,
    desc: 'Cadencia rápida en abanico para suprimir oleadas enemigas.',
  },
  railgun: {
    name: 'Railgun Láser',
    damage: 44,
    fireRate: 1.05,
    projSpeed: 740,
    projRadius: 4,
    spread: 0.004,
    desc: 'Haz electromagnético perforante que atraviesa hasta 3 objetivos.',
  },
  mortar: {
    name: 'Mortero Asedio',
    damage: 56,
    fireRate: 0.78,
    projSpeed: 235,
    projRadius: 6,
    spread: 0.04,
    desc: 'Proyectil parabólico que sobrevuela búnkeres y detona en área.',
  },
  flamer: {
    name: 'Lanzallamas',
    damage: 11,
    fireRate: 9.5,
    projSpeed: 245,
    projRadius: 5,
    spread: 0.24,
    desc: 'Chorro térmico de corto alcance que calcina grupos cercanos.',
  },
  arc: {
    name: 'Arco Eléctrico',
    damage: 24,
    fireRate: 2.35,
    projSpeed: 410,
    projRadius: 4,
    spread: 0.05,
    desc: 'Descarga voltaica que salta en cadena hasta 3 enemigos cercanos.',
  },
  laser: {
    name: 'Láser Continuo',
    damage: 13,
    fireRate: 7.5,
    projSpeed: 900,
    projRadius: 4,
    spread: 0,
    desc: 'Haz térmico ininterrumpido que calienta el objetivo (+50% daño sostenido) y perfora muros.',
  },
};

export interface FieldShopItemDef {
  id: FieldUpgradeKind;
  name: string;
  desc: string;
  cost: number;
  accent: string;
}

export const FIELD_SHOP_ITEMS: FieldShopItemDef[] = [
  {
    id: 'repair',
    name: 'Reparación de Campo',
    desc: 'Reanima caídos y restaura +65% HP del escuadrón.',
    cost: 40,
    accent: 'emerald',
  },
  {
    id: 'shield',
    name: 'Placa Reactiva',
    desc: '+35 escudo máximo para la incursión actual.',
    cost: 55,
    accent: 'sky',
  },
  {
    id: 'overcharge',
    name: 'Sobrecarga Táctica',
    desc: '+15% daño de armamento y habilidad lista.',
    cost: 70,
    accent: 'amber',
  },
  {
    id: 'airstrike',
    name: 'Apoyo Aéreo Express',
    desc: 'Recarga el Ataque Aéreo y otorga turbo temporal.',
    cost: 45,
    accent: 'rose',
  },
];

export interface TopTurretDef {
  id: TopTurretId;
  name: string;
  shortLabel: string;
  desc: string;
  cost: number;
}

export const TOP_TURRET_SPECS: TopTurretDef[] = [
  {
    id: 'none',
    name: 'Sin torreta superior',
    shortLabel: 'Estándar',
    desc: 'Perfil limpio de fábrica con escotilla y antena corta.',
    cost: 0,
  },
  {
    id: 'autocannon',
    name: 'RWS Compacta',
    shortLabel: 'Ametralladora',
    desc: 'Torreta remota pequeña de perfil bajo con cañón automático y óptica.',
    cost: 120,
  },
  {
    id: 'rocket_single',
    name: 'Lanzacohetes Simple',
    shortLabel: '1 Tubo',
    desc: 'Módulo superior ligero con un tubo lanzacohetes blindado.',
    cost: 180,
  },
  {
    id: 'rocket_double',
    name: 'Lanzacohetes Doble',
    shortLabel: '2 Tubos',
    desc: 'Afuste superior doble con dos tubos lanzacohetes paralelos y mira láser.',
    cost: 280,
  },
];

export interface PassiveModuleDef {
  id: PassiveModuleId;
  name: string;
  shortLabel: string;
  desc: string;
  accent: 'slate' | 'amber' | 'sky' | 'cyan' | 'emerald';
}

export const PASSIVE_MODULES: PassiveModuleDef[] = [
  {
    id: 'none',
    name: 'Estándar',
    shortLabel: 'Base',
    desc: 'Sin módulo pasivo instalado.',
    accent: 'slate',
  },
  {
    id: 'recycler',
    name: 'Núcleo Reciclador',
    shortLabel: '+40% Chatarra',
    desc: 'Recupera +40% de chatarra extra de enemigos y jefes.',
    accent: 'amber',
  },
  {
    id: 'shock_boots',
    name: 'Botas Magnéticas',
    shortLabel: 'Onda al caer',
    desc: 'Aterrizar tras un salto Z libera una onda expansiva dañina.',
    accent: 'sky',
  },
  {
    id: 'cryo_core',
    name: 'Núcleo Criogénico',
    shortLabel: 'Ralentiza 35%',
    desc: 'Tus disparos reducen la velocidad enemiga un 35% por 2.4s.',
    accent: 'cyan',
  },
  {
    id: 'flank_optics',
    name: 'Óptica de Flanqueo',
    shortLabel: 'Crít. x1.85',
    desc: 'Potencia el daño crítico trasero a x1.85 y lateral a x1.45.',
    accent: 'emerald',
  },
  {
    id: 'escort_drone',
    name: 'Dron Escolta',
    shortLabel: 'Fuego Orbital',
    desc: 'Un dron autónomo orbita tu tanque y dispara ráfagas a enemigos cercanos.',
    accent: 'sky',
  },
];

export interface MutatorDef {
  id: MutatorId;
  name: string;
  desc: string;
  rewardPct: number;
  accent: 'amber' | 'sky' | 'rose' | 'emerald';
}

export const MUTATORS: MutatorDef[] = [
  {
    id: 'explosive_ammo',
    name: 'Munición Explosiva',
    desc: 'Los disparos causan mini-explosiones y +20% daño global.',
    rewardPct: 20,
    accent: 'amber',
  },
  {
    id: 'low_gravity',
    name: 'Gravedad Baja',
    desc: 'Saltos Z más altos y prolongados para maniobras aéreas.',
    rewardPct: 15,
    accent: 'sky',
  },
  {
    id: 'zero_armor',
    name: 'Blindaje Cero',
    desc: 'Sin escudos, pero cada baja enemiga restaura +8 HP.',
    rewardPct: 35,
    accent: 'rose',
  },
  {
    id: 'turbo_frenzy',
    name: 'Frenesí Turbo',
    desc: 'Todos los tanques son +25% más rápidos y disparan más rápido.',
    rewardPct: 25,
    accent: 'emerald',
  },
  {
    id: 'dynamic_storms',
    name: 'Tormenta Dinámica',
    desc: 'El clima cambia en mitad del sector con ráfagas y truenos.',
    rewardPct: 25,
    accent: 'sky',
  },
  {
    id: 'vampiric_combat',
    name: 'Blindaje Vampiro',
    desc: 'Cada baja restaura +10 HP/escudo, pero el enemigo pega +25%.',
    rewardPct: 20,
    accent: 'rose',
  },
  {
    id: 'ricochet_mayhem',
    name: 'Rebote Letal',
    desc: '+2 rebotes extra en tus disparos y +20% de daño tras rebotar.',
    rewardPct: 15,
    accent: 'amber',
  },
  {
    id: 'elite_swarm',
    name: 'Enjambre Élite',
    desc: '+35% enemigos por sector y ventana de racha extendida +1.5s.',
    rewardPct: 35,
    accent: 'emerald',
  },
];

export interface RunPerkDef {
  id: PerkId;
  name: string;
  shortLabel: string;
  desc: string;
  accent: 'amber' | 'sky' | 'emerald' | 'rose' | 'cyan';
}

export const RUN_PERKS: RunPerkDef[] = [
  {
    id: 'heavy_shells',
    name: 'Proyectil Perforante',
    shortLabel: '+20% Daño',
    desc: 'Todos tus disparos infligen +20% de daño y empujan más fuerte.',
    accent: 'amber',
  },
  {
    id: 'rapid_reload',
    name: 'Cargador Automático',
    shortLabel: '+18% Cadencia',
    desc: 'Aumenta tu cadencia de fuego un 18% durante el resto de la partida.',
    accent: 'sky',
  },
  {
    id: 'vampire_hull',
    name: 'Sifón de Blindaje',
    shortLabel: '+10 HP/baja',
    desc: 'Repara +10 HP automáticamente con cada enemigo destruido.',
    accent: 'emerald',
  },
  {
    id: 'overdrive_z',
    name: 'Turbina Z-Jump',
    shortLabel: '+12% Vel · Salto',
    desc: '+12% de velocidad de movimiento y recarga de salto Z más rápida.',
    accent: 'cyan',
  },
  {
    id: 'chrono_radar',
    name: 'Mira Táctica',
    shortLabel: '+25% Críticos',
    desc: 'Los impactos por flanco y retaguardia hacen +25% de daño extra.',
    accent: 'rose',
  },
  {
    id: 'bounty_hunter',
    name: 'Contrato de Botín',
    shortLabel: '+30% Chatarra',
    desc: 'Incrementa en +30% toda la chatarra y puntuación de bajas.',
    accent: 'amber',
  },
  {
    id: 'reactive_plating',
    name: 'Placa Reactiva',
    shortLabel: '-18% Daño rec.',
    desc: 'Reduce el daño enemigo recibido en un 18% y restaura +25 escudo.',
    accent: 'sky',
  },
  {
    id: 'chain_spark',
    name: 'Arco Tesla',
    shortLabel: 'Daño en área',
    desc: 'Cada impacto salta a enemigos cercanos causando daño eléctrico extra.',
    accent: 'cyan',
  },
  {
    id: 'cluster_shells',
    name: 'Metralla Explosiva',
    shortLabel: 'Fragmentos',
    desc: 'Al destruir un enemigo libera una onda de metralla que hiere a hostiles cercanos.',
    accent: 'amber',
  },
  {
    id: 'shield_siphon',
    name: 'Sifón de Escudo',
    shortLabel: '+12 Escudo/baja',
    desc: 'Cada baja enemiga recarga +12 puntos de escudo al instante.',
    accent: 'sky',
  },
  {
    id: 'pyro_trails',
    name: 'Ignición de Impacto',
    shortLabel: '+22% vs Heridos',
    desc: 'Inflige +22% de daño extra a enemigos bajo 55% de vida o ralentizados.',
    accent: 'rose',
  },
  {
    id: 'kinetic_bastion',
    name: 'Bastión Cinético',
    shortLabel: '+20% en Salto Z',
    desc: 'Aumenta tu daño en +20% mientras estás en el aire o justo tras saltar en Eje Z.',
    accent: 'emerald',
  },
];

export const DAILY_CONTRACT_POOL: DailyContractDef[] = [
  {
    id: 'kill_20',
    metric: 'kills',
    title: 'Limpieza de Sector',
    desc: 'Destruye 20 tanques enemigos.',
    target: 20,
    rewardScrap: 45,
  },
  {
    id: 'flank_8',
    metric: 'flank_crits',
    title: 'Maestro del Flanqueo',
    desc: 'Consigue 8 críticos por flanco o retaguardia.',
    target: 8,
    rewardScrap: 55,
  },
  {
    id: 'sectors_3',
    metric: 'sectors',
    title: 'Avance Imparable',
    desc: 'Supera 3 sectores en Campaña o Co-op.',
    target: 3,
    rewardScrap: 60,
  },
  {
    id: 'boss_1',
    metric: 'boss_kills',
    title: 'Cazador de Colosos',
    desc: 'Derrota a 1 Acorazado Jefe (MK-3 a MK-12).',
    target: 1,
    rewardScrap: 75,
  },
  {
    id: 'jumps_12',
    metric: 'jumps',
    title: 'Asalto Vertical',
    desc: 'Realiza 12 saltos tácticos Z en combate.',
    target: 12,
    rewardScrap: 40,
  },
  {
    id: 'objectives_2',
    metric: 'objectives',
    title: 'Ingeniero de Campo',
    desc: 'Completa 2 objetivos de captura o núcleos.',
    target: 2,
    rewardScrap: 65,
  },
];

export const UPGRADE_META: Record<
  UpgradeKey,
  { name: string; desc: string; costs: number[] }
> = {
  armor: {
    name: 'Blindaje',
    desc: '+22 HP máx. por nivel',
    costs: [0, 35, 75, 130, 210],
  },
  thruster: {
    name: 'Propulsor / Salto',
    desc: '+6% velocidad y +7% impulso Z',
    costs: [0, 35, 75, 130, 210],
  },
  cannon: {
    name: 'Cañón',
    desc: '+16% daño y +10% cadencia',
    costs: [0, 45, 95, 160, 250],
  },
  ricochet: {
    name: 'Rebote',
    desc: '+1 rebote en muros y +15% daño tras rebote',
    costs: [0, 40, 85, 145, 230],
  },
  shieldMagnet: {
    name: 'Escudo / Imán',
    desc: '+18 escudo regenerable y mayor radio de atracción',
    costs: [0, 40, 85, 145, 230],
  },
};

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_blood',
    title: 'Primera Sangre',
    description: 'Destruye tu primer tanque enemigo en combate.',
    rewardSkin: 'dune_camo',
  },
  {
    id: 'scrap_hunter',
    title: 'Cazador de Chatarra',
    description: 'Acumula 50 enemigos destruidos en tu carrera.',
  },
  {
    id: 'unstoppable',
    title: 'Imparable',
    description: 'Alcanza un combo de x6 bajas seguidas sin interrupción.',
    rewardSkin: 'scarlet_fury',
  },
  {
    id: 'untouchable',
    title: 'Intocable',
    description: 'Completa un sector de campaña sin recibir daño.',
    rewardSkin: 'obsidian_stealth',
  },
  {
    id: 'guardian_angel',
    title: 'Ángel Guardián',
    description: 'Reanima a un tanque aliado caído en Co-op Local.',
  },
  {
    id: 'giant_slayer',
    title: 'Matagigantes',
    description: 'Derrota a un Acorazado Jefe en el sector 3 o superior.',
    rewardSkin: 'cyber_neon',
  },
  {
    id: 'chief_engineer',
    title: 'Ingeniero Jefe',
    description: 'Mejora cualquier subsistema del garaje hasta el nivel 5.',
  },
  {
    id: 'tactical_jumper',
    title: 'Saltador Táctico',
    description: 'Realiza 25 saltos tácticos en partidas reales.',
  },
  {
    id: 'elite_champion',
    title: 'Campeón de Élite',
    description: 'Supera el Sector 3 jugando en dificultad Élite.',
    rewardSkin: 'golden_ace',
  },
  {
    id: 'bastion_legend',
    title: 'Leyenda del Bastión',
    description: 'Supera los 15.000 puntos en una sola incursión.',
  },
];

export const BOSS_TROPHY_CATALOG: BossTrophyDef[] = [
  {
    id: 'dreadnought_mk3',
    codeName: 'ACORAZADO MK-3',
    title: 'Centinela de Hierro',
    minSector: 3,
    defaultBiome: 'foundry',
    accentColor: '#F59E0B',
    encounterSummary:
      'Primer bastión acorazado de vanguardia. Despliega fuego de supresión desde sus flancos mientras avanza sobre puentes y plataformas elevadas.',
    armamentNote: 'Cañón de asedio principal + barbetas laterales gemelas',
  },
  {
    id: 'dreadnought_mk6',
    codeName: 'ACORAZADO MK-6',
    title: 'Escorpión de Duna',
    minSector: 6,
    defaultBiome: 'desert',
    accentColor: '#FDE047',
    encounterSummary:
      'Fortaleza pesada adaptada a tormentas áridas y terreno abierto. Presiona el centro de la arena con proyectiles de alto calibre y escolta blindada.',
    armamentNote: 'Blindaje solar reforzado + munición con rebote táctico',
  },
  {
    id: 'dreadnought_mk9',
    codeName: 'ACORAZADO MK-9',
    title: 'Coloso de Fundición',
    minSector: 9,
    defaultBiome: 'foundry',
    accentColor: '#FB923C',
    encounterSummary:
      'Unidad superpesada forjada en los sectores industriales profundos. Exige saltos precisos en eje Z para evitar ráfagas cruzadas junto a abismos.',
    armamentNote: 'Reactor térmico expuesto + cadencia de asedio acelerada',
  },
  {
    id: 'dreadnought_mk12',
    codeName: 'ACORAZADO MK-12',
    title: 'Bastión de Ciudadela',
    minSector: 12,
    defaultBiome: 'citadel',
    accentColor: '#38BDF8',
    encounterSummary:
      'Máxima máquina de guerra de la Ciudadela. Combina casco hiperblindado, velocidad sostenida y descargas letales en sectores avanzados.',
    armamentNote: 'Núcleo de plasma azulado + casco imperial reactivo',
  },
];

export function resolveBossTrophyId(sector: number): BossTrophyId {
  if (sector >= 12) return 'dreadnought_mk12';
  if (sector >= 9) return 'dreadnought_mk9';
  if (sector >= 6) return 'dreadnought_mk6';
  return 'dreadnought_mk3';
}

export const SKINS: SkinDef[] = [
  {
    id: 'standard',
    name: 'Estándar',
    unlockText: 'Disponible desde el inicio',
    requiredAchievement: null,
    primary: '#4B6B3C',
    secondary: '#2E4424',
    accent: '#94A3B8',
    trim: '#E2E8F0',
    pattern: 'solid',
  },
  {
    id: 'dune_camo',
    name: 'Camuflaje Duna',
    unlockText: 'Logro: Primera Sangre',
    requiredAchievement: 'first_blood',
    primary: '#C89D5C',
    secondary: '#876032',
    accent: '#E8CC92',
    trim: '#3D2B17',
    pattern: 'camo',
  },
  {
    id: 'scarlet_fury',
    name: 'Furia Escarlata',
    unlockText: 'Logro: Imparable (Combo x6)',
    requiredAchievement: 'unstoppable',
    primary: '#B91C1C',
    secondary: '#5E0E14',
    accent: '#F59E0B',
    trim: '#FEF08A',
    pattern: 'stripes',
  },
  {
    id: 'obsidian_stealth',
    name: 'Sigilo Obsidiana',
    unlockText: 'Logro: Intocable',
    requiredAchievement: 'untouchable',
    primary: '#1E2430',
    secondary: '#0E1218',
    accent: '#38BDF8',
    trim: '#94A3B8',
    pattern: 'stealth',
  },
  {
    id: 'cyber_neon',
    name: 'Neón Cibernético',
    unlockText: 'Logro: Matagigantes',
    requiredAchievement: 'giant_slayer',
    primary: '#1E1B4B',
    secondary: '#0F172A',
    accent: '#22D3EE',
    trim: '#F472B6',
    pattern: 'grid',
  },
  {
    id: 'golden_ace',
    name: 'As Dorado',
    unlockText: 'Logro: Campeón de Élite',
    requiredAchievement: 'elite_champion',
    primary: '#D97706',
    secondary: '#78350F',
    accent: '#FDE047',
    trim: '#FFFFFF',
    pattern: 'royal',
  },
];

export const DEFAULT_BINDINGS: KeyBindings[] = [
  {
    up: 'KeyW',
    down: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    shoot: 'KeyF',
    jump: 'Space',
    aimLeft: 'KeyQ',
    aimRight: 'KeyE',
  },
  {
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    shoot: 'Enter',
    jump: 'ShiftRight',
    aimLeft: 'Comma',
    aimRight: 'Period',
  },
  {
    up: 'KeyI',
    down: 'KeyK',
    left: 'KeyJ',
    right: 'KeyL',
    shoot: 'KeyH',
    jump: 'KeyU',
    aimLeft: 'KeyY',
    aimRight: 'KeyO',
  },
  {
    up: 'Numpad8',
    down: 'Numpad5',
    left: 'Numpad4',
    right: 'Numpad6',
    shoot: 'Numpad0',
    jump: 'NumpadAdd',
    aimLeft: 'Numpad7',
    aimRight: 'Numpad9',
  },
];

export const PLAYER_COLORS = ['#F59E0B', '#38BDF8', '#10B981', '#F43F5E'];

export function createDefaultPlayers(): PlayerConfig[] {
  const defaultCamos: CamoId[] = ['olive', 'cobalt', 'arctic', 'graphite'];
  const defaultChassis: ChassisType[] = ['assault', 'scout', 'heavy', 'assault'];
  return [0, 1, 2, 3].map((idx) => ({
    id: idx,
    callsign: `PILOTO-${idx + 1}`,
    chassis: defaultChassis[idx],
    turret: idx % 2 === 0 ? 'precision' : 'rotary',
    camo: defaultCamos[idx],
    skin: 'standard',
    passiveModule: 'none',
    controlScheme: idx === 0 ? 'keyboard_mouse' : 'keyboard_only',
    gamepadIndex: idx,
    bindings: { ...DEFAULT_BINDINGS[idx] },
    upgrades: {
      armor: 1,
      thruster: 1,
      cannon: 1,
      ricochet: 1,
      shieldMagnet: 1,
    },
  }));
}

export function generateMemberId(): string {
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const bytes = new Uint8Array(12);
    globalThis.crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    return `M-${hex}`;
  }
  return `M-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

export const DEFAULT_HUD_SETTINGS: HudSettings = {
  opacity: 0.9,
  layout: 'standard',
  radarPosition: 'top_left',
  killFeedPosition: 'top_right',
  showRadar: true,
  showKillFeed: true,
  showSquadStrip: true,
  compactTopBar: false,
  touchScale: 1,
  touchOpacity: 0.9,
  touchLeftHanded: false,
};

export const HUD_LAYOUT_PRESETS: Record<
  Exclude<HudLayoutPreset, 'custom'>,
  {
    label: string;
    desc: string;
    radarPosition: HudCornerPosition;
    killFeedPosition: HudCornerPosition;
    showRadar: boolean;
    showKillFeed: boolean;
    showSquadStrip: boolean;
    compactTopBar: boolean;
  }
> = {
  standard: {
    label: 'Estándar',
    desc: 'Radar sup. izquierda, bajas sup. derecha y barra de escuadrón abajo.',
    radarPosition: 'top_left',
    killFeedPosition: 'top_right',
    showRadar: true,
    showKillFeed: true,
    showSquadStrip: true,
    compactTopBar: false,
  },
  swapped: {
    label: 'Invertido',
    desc: 'Radar sup. derecha y registro de bajas sup. izquierda.',
    radarPosition: 'top_right',
    killFeedPosition: 'top_left',
    showRadar: true,
    showKillFeed: true,
    showSquadStrip: true,
    compactTopBar: false,
  },
  bottom_corners: {
    label: 'Esquinas Inferiores',
    desc: 'Despeja la parte superior moviendo radar y bajas a las esquinas bajas.',
    radarPosition: 'bottom_left',
    killFeedPosition: 'bottom_right',
    showRadar: true,
    showKillFeed: true,
    showSquadStrip: true,
    compactTopBar: false,
  },
  minimal: {
    label: 'Minimalista',
    desc: 'Maximiza el campo de batalla con barra compacta y sin barra inferior.',
    radarPosition: 'top_left',
    killFeedPosition: 'top_right',
    showRadar: true,
    showKillFeed: false,
    showSquadStrip: false,
    compactTopBar: true,
  },
};

const HUD_OPACITY_CLASS_MAP: Record<number, string> = {
  25: 'opacity-25',
  30: 'opacity-30',
  35: 'opacity-35',
  40: 'opacity-40',
  45: 'opacity-45',
  50: 'opacity-50',
  55: 'opacity-55',
  60: 'opacity-60',
  65: 'opacity-65',
  70: 'opacity-70',
  75: 'opacity-75',
  80: 'opacity-80',
  85: 'opacity-85',
  90: 'opacity-90',
  95: 'opacity-95',
  100: 'opacity-100',
};

export function resolveHudOpacityClass(opacity?: number): string {
  const safe = typeof opacity === 'number' && Number.isFinite(opacity) ? opacity : DEFAULT_HUD_SETTINGS.opacity;
  const clamped = Math.max(0.25, Math.min(1, safe));
  const step = Math.round((clamped * 100) / 5) * 5;
  return HUD_OPACITY_CLASS_MAP[step] ?? 'opacity-90';
}

export function createDefaultProfile(): UserProfile {
  return {
    syncCode: null,
    lastSyncedAt: null,
    memberId: generateMemberId(),
    squad: null,
    scrap: 120,
    unlockedSkins: ['standard'],
    unlockedAchievements: [],
    bossTrophies: [],
    stats: {
      totalKills: 0,
      bossesDefeated: 0,
      sectorsCleared: 0,
      revivesPerformed: 0,
      jumpsInCombat: 0,
      bestScore: 0,
      highestSector: 1,
      bestCombo: 0,
      gamesPlayed: 0,
    },
    players: createDefaultPlayers(),
    crtEnabled: false,
    postFxEnabled: true,
    graphics3DQuality: 'high',
    camera3DPreset: 'tactical',
    laserSight3D: true,
    ambientAudioEnabled: true,
    autoAimEnabled: false,
    hapticsEnabled: true,
    musicEnabled: true,
    sfxEnabled: true,
    masterVolume: 0.85,
    musicVolume: 0.75,
    sfxVolume: 0.85,
    crosshair: { style: 'tactical', color: '#FACC15' },
    secondaryWeapon: 'missile',
    unlockedTopTurrets: ['none'],
    soloWingmanEnabled: false,
    mastery: createDefaultMastery(),
    prestigeLevel: 0,
    doctrines: {},
    hudSettings: { ...DEFAULT_HUD_SETTINGS },
    tutorialCompleted: false,
  };
}

export function createDefaultMastery(): MasteryMap {
  return {
    chassis: { scout: 0, assault: 0, heavy: 0, engineer: 0 },
    turrets: { precision: 0, rotary: 0, railgun: 0, mortar: 0, flamer: 0, arc: 0, laser: 0 },
  };
}

export const MASTERY_THRESHOLDS = [0, 8, 20, 40, 75] as const;

export const CROSSHAIR_STYLES: { id: CrosshairStyle; label: string }[] = [
  { id: 'tactical', label: 'Cruz Táctica' },
  { id: 'dot', label: 'Punto Preciso' },
  { id: 'chevron', label: 'Chevron Asalto' },
  { id: 'ring', label: 'Anillo Láser' },
];

export const CROSSHAIR_COLORS: { id: string; label: string; hex: string }[] = [
  { id: 'amber', label: 'Ámbar', hex: '#FACC15' },
  { id: 'cyan', label: 'Cian', hex: '#38BDF8' },
  { id: 'emerald', label: 'Esmeralda', hex: '#34D399' },
  { id: 'rose', label: 'Carmesí', hex: '#FB7185' },
  { id: 'white', label: 'Blanco', hex: '#F8FAFC' },
];

export const SECONDARY_WEAPONS: Record<
  SecondaryWeaponKind,
  { id: SecondaryWeaponKind; name: string; desc: string; maxAmmo: number }
> = {
  missile: {
    id: 'missile',
    name: 'Misil Teledirigido',
    desc: 'Persigue al enemigo más cercano y detona en área por 75 DMG.',
    maxAmmo: 3,
  },
  emp: {
    id: 'emp',
    name: 'Granada PEM',
    desc: 'Pulso electromagnético de 110px que daña, ralentiza enemigos y apaga barreras.',
    maxAmmo: 3,
  },
  mines: {
    id: 'mines',
    name: 'Minas Antitanque',
    desc: 'Despliega 2 minas de proximidad pesadas que perforan blindaje y abren cráteres.',
    maxAmmo: 3,
  },
  napalm: {
    id: 'napalm',
    name: 'Barrera de Napalm',
    desc: 'Despliega un charco incendiario durante 6s que calcina enemigos dentro del área.',
    maxAmmo: 3,
  },
  rail_salvo: {
    id: 'rail_salvo',
    name: 'Salva Orbital',
    desc: 'Dispara 3 haces electromagnéticos perforantes en abanico que atraviesan búnkeres y aturden.',
    maxAmmo: 3,
  },
  cryo_nova: {
    id: 'cryo_nova',
    name: 'Nova Criogénica',
    desc: 'Onda gélida de 150px que congela proyectiles, ralentiza al 55% y vuelve frágil el blindaje.',
    maxAmmo: 3,
  },
};

export interface ChassisTurretSynergy {
  name: string;
  bonusLabel: string;
  dmgMult: number;
  fireRateMult: number;
  speedMult: number;
}

export function getChassisTurretSynergy(
  chassis: ChassisType,
  turret: TurretType
): ChassisTurretSynergy | null {
  if (chassis === 'scout' && turret === 'railgun') {
    return { name: 'Acecho Magnético', bonusLabel: '+12% Daño · +6% Vel', dmgMult: 1.12, fireRateMult: 1, speedMult: 1.06 };
  }
  if (chassis === 'heavy' && turret === 'mortar') {
    return { name: 'Batería de Asedio', bonusLabel: '+15% Daño · +8% Cad', dmgMult: 1.15, fireRateMult: 1.08, speedMult: 1 };
  }
  if (chassis === 'assault' && turret === 'rotary') {
    return { name: 'Tormenta de Fuego', bonusLabel: '+14% Cadencia', dmgMult: 1, fireRateMult: 1.14, speedMult: 1 };
  }
  if (chassis === 'engineer' && turret === 'arc') {
    return { name: 'Matriz Voltaica', bonusLabel: '+12% Daño · +8% Cad', dmgMult: 1.12, fireRateMult: 1.08, speedMult: 1 };
  }
  if (chassis === 'scout' && turret === 'flamer') {
    return { name: 'Corsario Ígneo', bonusLabel: '+10% Vel · +12% Cad', dmgMult: 1, fireRateMult: 1.12, speedMult: 1.1 };
  }
  if (chassis === 'heavy' && turret === 'laser') {
    return { name: 'Fortaleza Solar', bonusLabel: '+12% Daño', dmgMult: 1.12, fireRateMult: 1, speedMult: 1 };
  }
  return null;
}

export const DOCTRINE_BRANCH_META: Record<
  DoctrineBranch,
  { label: string; subtitle: string; accent: 'emerald' | 'amber' | 'sky' }
> = {
  armor: {
    label: 'Blindaje y Supervivencia',
    subtitle: 'Resistencia del casco y recuperación en campo',
    accent: 'emerald',
  },
  firepower: {
    label: 'Potencia y Demolición',
    subtitle: 'Daño a jefes, brechas en muros y arsenal secundario',
    accent: 'amber',
  },
  engineering: {
    label: 'Ingeniería y Logística',
    subtitle: 'Economía de chatarra, recargas y unidades autónomas',
    accent: 'sky',
  },
};

export const COMMANDER_DOCTRINES: DoctrineDef[] = [
  {
    id: 'armor_plating',
    branch: 'armor',
    name: 'Coraza Compuesta',
    desc: 'Refuerza la estructura principal del tanque y los generadores de escudo.',
    maxRank: 3,
    bonusPerRankLabel: '+18 HP y +10 Escudo máx./rango',
  },
  {
    id: 'emergency_repair',
    branch: 'armor',
    name: 'Protocolo Fénix',
    desc: 'Acelera la regeneración de escudo y potencia las reparaciones en combate.',
    maxRank: 3,
    bonusPerRankLabel: '+15% curación y +25% regen. escudo/rango',
  },
  {
    id: 'siege_breach',
    branch: 'firepower',
    name: 'Artillería de Brecha',
    desc: 'Aumenta el daño contra acorazados jefes y acelera la demolición de muros.',
    maxRank: 3,
    bonusPerRankLabel: '+12% daño a jefes y +35% daño a muros/rango',
  },
  {
    id: 'munitions_expert',
    branch: 'firepower',
    name: 'Reserva Táctica',
    desc: 'Amplía la capacidad del armamento secundario [E] y el daño crítico.',
    maxRank: 3,
    bonusPerRankLabel: '+1 carga máx. [E] (Nv1) y +10% daño crítico/rango',
  },
  {
    id: 'scrap_logistics',
    branch: 'engineering',
    name: 'Logística de Chatarra',
    desc: 'Extrae más chatarra tras cada baja y reduce el enfriamiento de habilidades.',
    maxRank: 3,
    bonusPerRankLabel: '+15% chatarra y -8% recarga habilidad/rango',
  },
  {
    id: 'drone_overclock',
    branch: 'engineering',
    name: 'Enlace Autónomo',
    desc: 'Potencia el daño y cadencia del Escolta IA, Dron orbital y Torreta Aliada.',
    maxRank: 3,
    bonusPerRankLabel: '+18% daño y cadencia de aliados IA/rango',
  },
];

export const PHOTO_FILTERS: {
  id: PhotoFilterId;
  label: string;
  desc: string;
}[] = [
  { id: 'none', label: 'Original', desc: 'Imagen limpia del campo de batalla' },
  { id: 'crt_16bit', label: '16-Bit CRT', desc: 'Scanlines retro con brillo fosforado' },
  { id: 'noir', label: 'Noir Táctico', desc: 'Alto contraste monocromo de archivo' },
  { id: 'night_vision', label: 'Visión Nocturna', desc: 'Fósforo verde militar con grano' },
  { id: 'thermal', label: 'Cámara Térmica', desc: 'Mapa de calor infrarrojo táctico' },
  { id: 'sepia', label: 'Archivo Dorado', desc: 'Revelado bélico clásico en tono sepia' },
];

export interface SurvivalShopItemDef {
  id: SurvivalShopItemId;
  name: string;
  desc: string;
  cost: number;
  accent: 'emerald' | 'sky' | 'amber' | 'rose' | 'violet';
}

export const SURVIVAL_SHOP_ITEMS: SurvivalShopItemDef[] = [
  {
    id: 'repair',
    name: 'Reparación Total',
    desc: 'Restaura +70% HP al jugador y escolta IA.',
    cost: 40,
    accent: 'emerald',
  },
  {
    id: 'shield',
    name: 'Célula de Escudo',
    desc: '+35 escudo máximo y recarga completa.',
    cost: 50,
    accent: 'sky',
  },
  {
    id: 'ammo',
    name: 'Carga Secundaria',
    desc: 'Recarga al máximo tus misiles/granadas PEM y ataque aéreo.',
    cost: 35,
    accent: 'violet',
  },
  {
    id: 'firepower',
    name: 'Sobrecarga de Cañón',
    desc: '+15% daño de armamento para la partida.',
    cost: 65,
    accent: 'amber',
  },
  {
    id: 'wingman_heal',
    name: 'Refuerzo de Escolta',
    desc: 'Despliega o repara al máximo tu tanque escolta IA.',
    cost: 45,
    accent: 'rose',
  },
];

export const BIOME_THEMES: Record<
  BiomeId,
  {
    name: string;
    floorA: string;
    floorB: string;
    floorDetail: string;
    elevatedTop: string;
    elevatedSide: string;
    bunkerTop: string;
    bunkerSide: string;
    abyssBg: string;
    abyssGlow: string;
    bridgeColor: string;
    platformColor: string;
    crateColor: string;
  }
> = {
  asphalt: {
    name: 'Asfalto',
    floorA: '#1E242E',
    floorB: '#232A36',
    floorDetail: '#2E3746',
    elevatedTop: '#364152',
    elevatedSide: '#181E27',
    bunkerTop: '#475569',
    bunkerSide: '#242D3B',
    abyssBg: '#06080C',
    abyssGlow: '#0E141F',
    bridgeColor: '#64748B',
    platformColor: '#475569',
    crateColor: '#B45309',
  },
  desert: {
    name: 'Desierto',
    floorA: '#6E5032',
    floorB: '#7A5938',
    floorDetail: '#8F6B46',
    elevatedTop: '#9E774E',
    elevatedSide: '#4F3720',
    bunkerTop: '#B08960',
    bunkerSide: '#61452A',
    abyssBg: '#1C110A',
    abyssGlow: '#332013',
    bridgeColor: '#926239',
    platformColor: '#7C5A3C',
    crateColor: '#CA8A04',
  },
  highway: {
    name: 'Carretera Desértica',
    floorA: '#8D6F4B',
    floorB: '#977852',
    floorDetail: '#6C5336',
    elevatedTop: '#8C929B',
    elevatedSide: '#444A52',
    bunkerTop: '#6B7480',
    bunkerSide: '#333942',
    abyssBg: '#1E140B',
    abyssGlow: '#3A6B78',
    bridgeColor: '#8B6D4B',
    platformColor: '#64748B',
    crateColor: '#D97706',
  },
  forest: {
    name: 'Sendero del Bosque',
    floorA: '#3A6627',
    floorB: '#43732E',
    floorDetail: '#8C734B',
    elevatedTop: '#579137',
    elevatedSide: '#5E3E23',
    bunkerTop: '#2D6125',
    bunkerSide: '#173614',
    abyssBg: '#0D1910',
    abyssGlow: '#1C3623',
    bridgeColor: '#8B6239',
    platformColor: '#658046',
    crateColor: '#B45309',
  },
  foundry: {
    name: 'Fundición',
    floorA: '#221C1E',
    floorB: '#2B2225',
    floorDetail: '#3E2D31',
    elevatedTop: '#47363B',
    elevatedSide: '#1A1315',
    bunkerTop: '#574248',
    bunkerSide: '#2B1F23',
    abyssBg: '#2A0904',
    abyssGlow: '#EA580C',
    bridgeColor: '#78716C',
    platformColor: '#57534E',
    crateColor: '#D97706',
  },
  citadel: {
    name: 'Ciudadela',
    floorA: '#171C2D',
    floorB: '#1C2236',
    floorDetail: '#2B3554',
    elevatedTop: '#313E63',
    elevatedSide: '#0F1424',
    bunkerTop: '#425280',
    bunkerSide: '#1F2742',
    abyssBg: '#050712',
    abyssGlow: '#4338CA',
    bridgeColor: '#4F46E5',
    platformColor: '#6366F1',
    crateColor: '#0284C7',
  },
  coast: {
    name: 'Costa Naval',
    floorA: '#C8A977',
    floorB: '#D4B684',
    floorDetail: '#A6895B',
    elevatedTop: '#7B8794',
    elevatedSide: '#475569',
    bunkerTop: '#64748B',
    bunkerSide: '#334155',
    abyssBg: '#0B4F6C',
    abyssGlow: '#22D3EE',
    bridgeColor: '#926239',
    platformColor: '#64748B',
    crateColor: '#D97706',
  },
  glacier: {
    name: 'Glaciar Alpino',
    floorA: '#CBD8E6',
    floorB: '#DCE6F0',
    floorDetail: '#94ACC2',
    elevatedTop: '#8BA2B8',
    elevatedSide: '#4C647B',
    bunkerTop: '#5E7791',
    bunkerSide: '#2C4157',
    abyssBg: '#082F49',
    abyssGlow: '#67E8F9',
    bridgeColor: '#64748B',
    platformColor: '#7DD3FC',
    crateColor: '#0284C7',
  },
  volcano: {
    name: 'Caldera Volcánica',
    floorA: '#1E1416',
    floorB: '#281A1C',
    floorDetail: '#3E2220',
    elevatedTop: '#4A2B28',
    elevatedSide: '#190D0C',
    bunkerTop: '#3B2829',
    bunkerSide: '#1C1011',
    abyssBg: '#2A0502',
    abyssGlow: '#F97316',
    bridgeColor: '#57534E',
    platformColor: '#44403C',
    crateColor: '#EA580C',
  },
};

export interface DifficultyMeta {
  name: string;
  hpMult: number;
  dmgMult: number;
  densityMult: number;
  speedMult: number;
  fireRateMult: number;
  projSpeedMult: number;
  turretTurnRate: number;
  aimLeadFactor: number;
  dodgeChance: number;
  tacticalJumpChance: number;
  scoreMult: number;
  scrapMult: number;
  badgeText: string;
  desc: string;
}

export const DIFFICULTY_META: Record<Difficulty, DifficultyMeta> = {
  cadet: {
    name: 'Cadete',
    hpMult: 0.78,
    dmgMult: 0.75,
    densityMult: 0.85,
    speedMult: 0.88,
    fireRateMult: 0.82,
    projSpeedMult: 0.85,
    turretTurnRate: 4.4,
    aimLeadFactor: 0,
    dodgeChance: 0.08,
    tacticalJumpChance: 0.04,
    scoreMult: 0.85,
    scrapMult: 0.9,
    badgeText: 'HP 0.78x · IA Básica · x0.85 Pts',
    desc: 'Enemigos más lentos, sin tiro predictivo y mayor apoyo de reparación.',
  },
  veteran: {
    name: 'Veterano',
    hpMult: 1.08,
    dmgMult: 1.08,
    densityMult: 1.05,
    speedMult: 1.04,
    fireRateMult: 1.06,
    projSpeedMult: 1.04,
    turretTurnRate: 7.2,
    aimLeadFactor: 0.55,
    dodgeChance: 0.42,
    tacticalJumpChance: 0.15,
    scoreMult: 1.15,
    scrapMult: 1.1,
    badgeText: 'HP 1.08x · IA Táctica Avanzada · x1.15 Pts',
    desc: 'Experiencia táctica desafiante con mayor agresividad y precisión enemiga.',
  },
  elite: {
    name: 'Élite',
    hpMult: 1.42,
    dmgMult: 1.38,
    densityMult: 1.3,
    speedMult: 1.22,
    fireRateMult: 1.32,
    projSpeedMult: 1.24,
    turretTurnRate: 10.5,
    aimLeadFactor: 0.88,
    dodgeChance: 0.8,
    tacticalJumpChance: 0.28,
    scoreMult: 1.55,
    scrapMult: 1.45,
    badgeText: 'HP 1.42x · IA Letal + Evasión Z · x1.55 Pts',
    desc: 'Combate extremo: tiro predictivo letal, evasión en salto Z, jefes furiosos y recompensas máximas.',
  },
};

export const MODE_LABELS: Record<string, string> = {
  '1p_campaign': '1P Campaña',
  '2p_coop': '2P Co-op Local',
  '4p_coop': '4P Co-op Local',
  '4p_versus': '4P Arena Versus',
  '4p_koth': '4P Rey de la Colina',
  time_attack: 'Time Attack',
  boss_rush: 'Boss Rush',
  survival: 'Supervivencia',
  daily_challenge: 'Desafío Diario',
  conquest: 'Conquista Abierta',
  proving_grounds: 'Campo de Pruebas',
  tutorial: 'Entrenamiento Z-Jump',
};

export const WEEKLY_CHALLENGE_POOL: WeeklyChallengeDef[] = [
  {
    id: 'wk_kills_80',
    metric: 'kills',
    title: 'Aniquilador Semanal',
    desc: 'Destruye 80 tanques enemigos en cualquier modo.',
    target: 80,
    rewardScrap: 180,
  },
  {
    id: 'wk_boss_4',
    metric: 'boss_kills',
    title: 'Cazador de Acorazados',
    desc: 'Derrota 4 jefes acorazados esta semana.',
    target: 4,
    rewardScrap: 220,
  },
  {
    id: 'wk_flank_25',
    metric: 'flank_crits',
    title: 'Estratega de Flanco',
    desc: 'Consigue 25 críticos por flanco o retaguardia.',
    target: 25,
    rewardScrap: 190,
  },
  {
    id: 'wk_barrels_15',
    metric: 'barrels',
    title: 'Piromanía Táctica',
    desc: 'Detona 15 barriles explosivos en la arena.',
    target: 15,
    rewardScrap: 160,
  },
];

export function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'NUM ' + code.slice(6);
  const map: Record<string, string> = {
    Space: 'ESPACIO',
    Enter: 'ENTER',
    ShiftLeft: 'SHIFT IZQ',
    ShiftRight: 'SHIFT DER',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Comma: ',',
    Period: '.',
    Slash: '/',
    Backslash: '\\',
    ControlLeft: 'CTRL IZQ',
    ControlRight: 'CTRL DER',
  };
  return map[code] ?? code.toUpperCase();
}
