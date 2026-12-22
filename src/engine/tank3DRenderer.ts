import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  ArenaEventKind,
  BiomeHazardKind,
  BiomeId,
  BossSpecialKind,
  CameraPreset3D,
  CamoPattern,
  ChassisType,
  DecalId,
  EnemyTier,
  KillFeedWeapon,
  PhotoModeOptions,
  Quality3D,
  TopTurretId,
  TurretType,
} from '../types/game';
import { BIOME_THEMES, TILE_SIZE } from '../data/constants';
import { SectorMap } from './levelGenerator';
import {
  BiomeTexturePack,
  createBiomeTexturePack,
  createSharedTextures3D,
  SharedTextures3D,
} from './textures3D';
import {
  buildAirStrikeModel3D,
  buildConvoyModel3D,
  buildTankModel3D,
  disposeTankModel3D,
  TankModelParts,
} from './tankModels3D';

export interface Renderer3DOptions {
  quality?: Quality3D;
  cameraPreset?: CameraPreset3D;
  laserSight?: boolean;
}

export interface Render3DTankSnapshot {
  id: number;
  isPlayer: boolean;
  isWingman?: boolean;
  enemyTier?: EnemyTier | 'boss';
  chassis: ChassisType;
  turret: TurretType;
  topTurret?: TopTurretId;
  camoPattern?: CamoPattern;
  decal?: DecalId;
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  grounded?: boolean;
  bodyAngle: number;
  turretAngle: number;
  topTurretAngle?: number;
  topTurretRecoil?: number;
  enemyPodRecoil?: number;
  recoil: number;
  radius: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  alive: boolean;
  downed: boolean;
  dying?: boolean;
  flashTimer: number;
  turboTimer: number;
  deflectorTimer: number;
  bossEnraged?: boolean;
  bossPhase?: 1 | 2 | 3;
  bossPhase3?: boolean;
  bossWeakpointExposed?: boolean;
  bossWpFlashRear?: number;
  bossWpFlashLeft?: number;
  bossWpFlashRight?: number;
  bossSpecialTelegraph?: {
    kind: BossSpecialKind;
    progress: number;
    angle: number;
    sweepArc?: number;
    sweepDir?: 1 | -1;
    radius?: number;
    count?: number;
    targets?: { x: number; y: number; r: number }[];
  } | null;
  cryoTimer?: number;
  bossLaserTelegraph?: number;
  bossLaserActive?: number;
  bossLaserStartAngle?: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  glowColor: string;
  badgeColor?: string;
  fireCooldown?: number;
  fireRate?: number;
  chargeRatio?: number;
  abilityRatio?: number;
  abilityReady?: boolean;
}

export type RubbleMaterialKind =
  | 'bunker'
  | 'bunker_chip'
  | 'wood_crate'
  | 'steel_crate'
  | 'barrel'
  | 'tank'
  | 'boss';

export interface Render3DEffectEvent {
  kind: 'explosion' | 'hit' | 'muzzle' | 'rubble' | 'dmg_text' | 'wreck' | 'ricochet' | 'electric_spark';
  x: number;
  y: number;
  z: number;
  radius: number;
  color: string;
  big?: boolean;
  crater?: boolean;
  rubbleMat?: RubbleMaterialKind;
  colors?: string[];
  dirX?: number;
  dirY?: number;
  text?: string;
  crit?: boolean;
  angle?: number;
  chassis?: ChassisType;
  turret?: TurretType;
  enemyTier?: EnemyTier | 'boss';
}

export interface Render3DSnapshot {
  elapsedSeconds: number;
  prestigeLevel: number;
  camCenterX: number;
  camCenterY: number;
  map: SectorMap;
  tanks: Render3DTankSnapshot[];
  projectiles: {
    id: number;
    fromPlayer: boolean;
    weapon: KillFeedWeapon;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz?: number;
    radius: number;
    color: string;
    trailColor?: string;
    isMortar?: boolean;
    isCharged?: boolean;
    isHoming?: boolean;
    bouncedOnce?: boolean;
  }[];
  mines: { id: number; fromPlayer: boolean; x: number; y: number; armTimer: number; isHeavyAT?: boolean }[];
  pickups: { id: number; kind: 'scrap' | 'repair' | 'turbo' | 'armor'; x: number; y: number; z: number }[];
  barrels: { id: number; x: number; y: number; alive: boolean; flash: number }[];
  supplyPods?: { id: number; kind: 'scrap' | 'repair' | 'armor' | 'turbo'; x: number; y: number; z: number; landed: boolean; life: number }[];
  isNightSector?: boolean;
  airStrikes: { id: number; x: number; y: number; z: number; angle: number; rotorAngle: number; color: string; isChopper: boolean }[];
  laserBeams: { x1: number; y1: number; x2: number; y2: number; color: string; heat: number }[];
  arcBeams: { x1: number; y1: number; x2: number; y2: number; color: string; ttl: number; maxTtl: number }[];
  napalmZones: { x: number; y: number; r: number; ttl: number; maxTtl: number }[];
  empWaves: { x: number; y: number; r: number; maxR: number; ttl: number; maxTtl: number }[];
  cryoWaves?: { x: number; y: number; r: number; maxR: number; ttl: number; maxTtl: number }[];
  bossPhaseWaves: { x: number; y: number; r: number; maxR: number; color: string; ttl: number; maxTtl: number }[];
  meteorWarnings: { x: number; y: number; timer: number; maxTimer: number }[];
  artilleryWarnings: { x: number; y: number; timer: number; maxTimer: number }[];
  rocketWarnings?: { x: number; y: number; r: number; timer: number; maxTimer: number; color: string }[];
  lightningWarnings: { x: number; y: number; timer: number; maxTimer: number }[];
  skyLightningBolts: { x: number; y: number; points: { x: number; y: number }[]; ttl: number; maxTtl: number }[];
  conquestBases: { id: string; x: number; y: number; radius: number; owner: 'enemy' | 'neutral' | 'allied'; progress: number }[];
  convoy: { active: boolean; x: number; y: number; angle: number; hp: number; maxHp: number; alive: boolean; extractX: number; extractY: number } | null;
  activeEvent: { kind: ArenaEventKind; label: string; remaining: number } | null;
  cataclysmState?: {
    label: string;
    intensity: number;
    remainingSec: number;
  } | null;
  biomeHazards?: { x: number; y: number; radius: number; kind: BiomeHazardKind }[];
  smokeScreens?: { id: number; x: number; y: number; r: number; ttl: number; maxTtl: number }[];
  wallDebris?: { id: number; x: number; y: number; angle: number; scale: number; kind: 'concrete' | 'rebar' }[];
  advancedRuins?: {
    id: number;
    x: number;
    y: number;
    width: number;
    height: number;
    angle: number;
    style: number;
    seed: number;
  }[];
  fobSiege?: {
    active: boolean;
    x: number;
    y: number;
    radius: number;
    hp: number;
    maxHp: number;
    underAttack: boolean;
    done: boolean;
  } | null;
}

interface BiomeAtmosphere {
  bg: number;
  fog: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
}

const BIOME_ATMOS: Record<BiomeId, BiomeAtmosphere> = {
  asphalt: {
    bg: 0x0f172a,
    fog: 0x162032,
    fogDensity: 0.011,
    sunColor: 0xfff0d6,
    sunIntensity: 2.3,
    hemiSky: 0x7aa2d4,
    hemiGround: 0x1e2530,
    hemiIntensity: 1.05,
    rimColor: 0x38bdf8,
    rimIntensity: 0.85,
  },
  desert: {
    bg: 0xd9a773,
    fog: 0xc99664,
    fogDensity: 0.012,
    sunColor: 0xffefd2,
    sunIntensity: 2.75,
    hemiSky: 0xffe4c4,
    hemiGround: 0x6b4728,
    hemiIntensity: 1.15,
    rimColor: 0xfb923c,
    rimIntensity: 0.65,
  },
  highway: {
    bg: 0x9ab3c7,
    fog: 0xc49c74,
    fogDensity: 0.011,
    sunColor: 0xfff3d8,
    sunIntensity: 2.6,
    hemiSky: 0xd9e8f5,
    hemiGround: 0x6d5034,
    hemiIntensity: 1.1,
    rimColor: 0xfbbf24,
    rimIntensity: 0.6,
  },
  forest: {
    bg: 0x2d4a35,
    fog: 0x2f4d36,
    fogDensity: 0.012,
    sunColor: 0xfff6dc,
    sunIntensity: 2.35,
    hemiSky: 0xa7d4b2,
    hemiGround: 0x2c3b20,
    hemiIntensity: 1.15,
    rimColor: 0x86efac,
    rimIntensity: 0.6,
  },
  foundry: {
    bg: 0x24100d,
    fog: 0x33140e,
    fogDensity: 0.013,
    sunColor: 0xffb380,
    sunIntensity: 2.15,
    hemiSky: 0x7c3e2f,
    hemiGround: 0x2e0f09,
    hemiIntensity: 0.95,
    rimColor: 0xf97316,
    rimIntensity: 1.2,
  },
  citadel: {
    bg: 0x0b1026,
    fog: 0x111a3b,
    fogDensity: 0.0115,
    sunColor: 0xdde9ff,
    sunIntensity: 2.1,
    hemiSky: 0x60a5fa,
    hemiGround: 0x13172e,
    hemiIntensity: 1.0,
    rimColor: 0x818cf8,
    rimIntensity: 1.15,
  },
  coast: {
    bg: 0x5ba3c6,
    fog: 0x72b6d6,
    fogDensity: 0.0095,
    sunColor: 0xfff7e6,
    sunIntensity: 2.75,
    hemiSky: 0xbae6fd,
    hemiGround: 0x155e75,
    hemiIntensity: 1.2,
    rimColor: 0x22d3ee,
    rimIntensity: 0.7,
  },
  glacier: {
    bg: 0x9fc4de,
    fog: 0xb7d5ea,
    fogDensity: 0.011,
    sunColor: 0xf5faff,
    sunIntensity: 2.55,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x475f78,
    hemiIntensity: 1.28,
    rimColor: 0x7dd3fc,
    rimIntensity: 0.85,
  },
  volcano: {
    bg: 0x1f0906,
    fog: 0x3b130c,
    fogDensity: 0.0135,
    sunColor: 0xffa466,
    sunIntensity: 2.25,
    hemiSky: 0x8c2d19,
    hemiGround: 0x2b0a05,
    hemiIntensity: 0.95,
    rimColor: 0xf97316,
    rimIntensity: 1.35,
  },
};

const WORLD_SCALE = 1 / TILE_SIZE; // 1 tile = 1.0 3D world unit

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale0: number;
  scale1: number;
  gravity: number;
  spin: number;
  kind: 'fire' | 'smoke' | 'debris' | 'ring';
}

interface ActiveBlastLight {
  light: THREE.PointLight;
  life: number;
  maxLife: number;
  peakIntensity: number;
}

const MAX_RUBBLE_SHARDS = 420;
const MAX_PROJ_TRAILS = 320;
const MAX_WEATHER_PARTICLES = 640;
const MAX_WEATHER_VOLUMES = 54;
const MAX_WEATHER_SPLASHES = 96;
const MAX_SMOKE_PUFFS = 320;
const MAX_ADV_SPARKS = 440;
const MAX_EMBERS = 220;
const MAX_DEBRIS = 220;
const MAX_SHOCKWAVES = 36;
const MAX_WAKE_TANKS = 24;
const DMG_SPRITE_POOL_SIZE = 24;

// Lightweight single-pass combat post-FX shader (chromatic aberration, warm/electric flash, dynamic vignette)
const COMBAT_FX_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uChroma: { value: 0 },
    uFlash: { value: 0 },
    uFlashColor: { value: new THREE.Color(1.0, 0.72, 0.35) },
    uVignette: { value: 0.18 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uChroma;
    uniform float uFlash;
    uniform vec3 uFlashColor;
    uniform float uVignette;
    varying vec2 vUv;
    void main() {
      vec2 centered = vUv - 0.5;
      float dist2 = dot(centered, centered);
      vec3 col;
      if (uChroma > 0.0004) {
        vec2 offset = centered * (uChroma * (0.6 + dist2 * 2.2));
        float r = texture2D(tDiffuse, vUv + offset).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - offset).b;
        col = vec3(r, g, b);
      } else {
        col = texture2D(tDiffuse, vUv).rgb;
      }
      // Subtle warm/electric impact flash wash
      col = mix(col, col + uFlashColor * 0.42, clamp(uFlash, 0.0, 1.0));
      // Subtle combat-reactive vignette framing
      float vig = 1.0 - dist2 * (uVignette * 2.1);
      col *= clamp(vig, 0.45, 1.0);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

interface RubbleShard {
  active: boolean;
  settled: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  wx: number;
  wy: number;
  wz: number;
  sx: number;
  sy: number;
  sz: number;
  bounce: number;
  life: number;
  maxLife: number;
}

const MAX_SHRAPNEL = 140;

interface TrailParticle3D {
  active: boolean;
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  len: number;
  width: number;
  life: number;
  maxLife: number;
}

interface WeatherParticle3D {
  ox: number;
  oy: number;
  oz: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  speedMul: number;
  sizeMul: number;
}

interface WeatherVolumePuff3D {
  ox: number;
  oy: number;
  oz: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  phase: number;
  speedMul: number;
}

interface WeatherSplash3D {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale0: number;
  scale1: number;
  flat: boolean;
}

interface TankWakeProxy {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  speed: number;
  dirX: number;
  dirZ: number;
  radius: number;
  turbo: boolean;
  airborne: boolean;
}

interface SmokePuff3D {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale0: number;
  scale1: number;
  angle: number;
  spin: number;
}

interface AdvancedSpark3D {
  active: boolean;
  kind: 'ricochet' | 'electric';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  drag: number;
  bounce: number;
  life: number;
  maxLife: number;
  width: number;
  jitterPhase: number;
}

interface EmberParticle3D {
  active: boolean;
  kind: 'fireball' | 'ember' | 'muzzle' | 'glow';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  drag: number;
  life: number;
  maxLife: number;
  scale0: number;
  scale1: number;
  r0: number;
  g0: number;
  b0: number;
  r1: number;
  g1: number;
  b1: number;
  intensity: number;
}

interface DebrisParticle3D {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  wx: number;
  wy: number;
  wz: number;
  scale: number;
  life: number;
  maxLife: number;
  hot: boolean;
  tintHex?: number;
  smokeTrail?: boolean;
}

interface ShockwaveRing3D {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  life: number;
  maxLife: number;
  scale0: number;
  scale1: number;
  peakOpacity: number;
}

interface ShrapnelPlate3D {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  wx: number;
  wy: number;
  wz: number;
  sx: number;
  sy: number;
  sz: number;
  life: number;
  maxLife: number;
  hot: boolean;
  tintHex: number;
}

interface ProjMeshEntry {
  group: THREE.Group;
  kind: string;
  spinner?: THREE.Object3D;
  flame?: THREE.Mesh;
  mats: THREE.Material[];
}

interface TankWreck3D {
  parts: TankModelParts;
  extras: THREE.Group;
  x: number;
  z: number;
  life: number;
  maxLife: number;
  smokeAcc: number;
}

interface FloatingDmgSprite3D {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  active: boolean;
  x: number;
  y: number;
  z: number;
  vy: number;
  life: number;
  maxLife: number;
  baseW: number;
  baseH: number;
  crit: boolean;
}

export class Tank3DRenderer {
  private container: HTMLElement;
  private getSnapshot: () => Render3DSnapshot | null;
  private drainEffects: () => Render3DEffectEvent[];

  private quality: Quality3D = 'high';
  private cameraPreset: CameraPreset3D = 'tactical';
  private laserSightEnabled = true;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private sharedTex: SharedTextures3D;
  private biomeTex: BiomeTexturePack | null = null;

  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private ambientFlash = 0;

  private staticGroup = new THREE.Group();
  private craterGroup = new THREE.Group();
  private wreckGroup = new THREE.Group();
  private dynamicGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private overlayGroup = new THREE.Group();

  private currentSectorKey = '';
  private currentBiome: BiomeId | null = null;

  private tankModels = new Map<number, { key: string; parts: TankModelParts }>();
  private crateMeshes = new Map<number, THREE.Mesh>();
  private barrelMeshes = new Map<
    number,
    { group: THREE.Group; bodyMat: THREE.MeshStandardMaterial; ledMat: THREE.MeshBasicMaterial }
  >();
  private supplyPodMeshes = new Map<
    number,
    {
      group: THREE.Group;
      podBody: THREE.Group;
      canopy: THREE.Group;
      ring: THREE.Mesh;
      ringMat: THREE.MeshBasicMaterial;
      beaconMat: THREE.MeshStandardMaterial;
    }
  >();
  private wallDebrisMeshes = new Map<number, THREE.Group>();
  private syncedRuinMeshes = new Map<number, THREE.Group>();
  private smokeScreenMeshes = new Map<
    number,
    { group: THREE.Group; puffs: THREE.Mesh[]; mat: THREE.MeshStandardMaterial }
  >();
  private fobSiegeGroup: {
    group: THREE.Group;
    ringMat: THREE.MeshBasicMaterial;
    beaconMat: THREE.MeshStandardMaterial;
    ring: THREE.Mesh;
    shieldDome: THREE.Mesh;
    domeMat: THREE.MeshBasicMaterial;
  } | null = null;
  private mineMeshes = new Map<number, THREE.Group>();
  private pickupMeshes = new Map<number, THREE.Group>();
  private projMeshes = new Map<number, ProjMeshEntry>();
  private airStrikeModels = new Map<number, { root: THREE.Group; rotor?: THREE.Group }>();
  private targetMeshes = new Map<number, THREE.Group>();
  private bridgeMeshes = new Map<number, { group: THREE.Group; deckMat: THREE.MeshStandardMaterial; beaconMat: THREE.MeshStandardMaterial; prevState: string }>();
  private platformMeshes = new Map<number, THREE.Mesh>();
  private electricMeshes = new Map<number, THREE.Mesh>();
  private hazardRings: { mesh: THREE.Mesh; kind: string; phase: number }[] = [];
  private jumpPadRings: { mesh: THREE.Mesh; baseY: number; phase: number }[] = [];
  private bunkerMeshMap = new Map<string, THREE.Mesh>();
  private waterMesh: THREE.Mesh | null = null;
  private waterShaderUniforms: { uTime: { value: number } } | null = null;
  private vegetationShaderUniforms: { uTime: { value: number } } | null = null;
  private prevTankRecoil = new Map<number, number>();
  private prevTankAirState = new Map<number, { grounded: boolean; peakZ: number }>();
  private portalGroup: THREE.Group | null = null;
  private convoyGroup: THREE.Group | null = null;
  private convoyExtractRing: THREE.Mesh | null = null;
  private baseRings = new Map<
    string,
    {
      group: THREE.Group;
      ring: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      beaconMat: THREE.MeshStandardMaterial;
      dish: THREE.Object3D;
    }
  >();
  private propSwayList: { obj: THREE.Object3D; phase: number; mode: 'sway' | 'spin' }[] = [];
  private lampPositions: THREE.Vector3[] = [];

  // Real-time GPU Post-Processing (EffectComposer + UnrealBloomPass + CombatFxShader + OutputPass)
  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private combatFxPass: ShaderPass | null = null;
  private outputPass: OutputPass | null = null;
  private baseBloomStrength = 0.48;
  private bloomPulse = 0;
  private flashColorHex = 0xff9f43;

  // Pooled moving projectile lights + muzzle flash lights + player aura + spotlight + biome lamps + transient blast lights
  private projLights: THREE.PointLight[] = [];
  private muzzleLights: { light: THREE.PointLight; life: number }[] = [];
  private lampLights: THREE.PointLight[] = [];
  private playerLight: THREE.PointLight;
  private headlightSpot: THREE.SpotLight;
  private blastLights: ActiveBlastLight[] = [];
  private isDarkBiome = false;

  // Zero-allocation pooled transient FX (beams, rings, discs, orbs, sweep sectors)
  private tempFxMeshes: THREE.Object3D[] = [];
  private fxBeamPool: THREE.Mesh[] = [];
  private fxBeamCursor = 0;
  private fxRingPool: THREE.Mesh[] = [];
  private fxRingCursor = 0;
  private fxDiscPool: THREE.Mesh[] = [];
  private fxDiscCursor = 0;
  private fxOrbPool: THREE.Mesh[] = [];
  private fxOrbCursor = 0;
  private fxSectorPool: { mesh: THREE.Mesh; geo: THREE.BufferGeometry; posAttr: THREE.BufferAttribute }[] = [];
  private fxSectorCursor = 0;
  private particles: Particle3D[] = [];
  private projShadowMeshes = new Map<number, THREE.Mesh>();

  // 3D Laser Sight
  private laserSightBeam: THREE.Mesh;
  private laserSightDot: THREE.Mesh;

  // Single-draw-call pooled 3D projectile trails
  private trailInst: THREE.InstancedMesh;
  private trailMat: THREE.MeshBasicMaterial;
  private trailPool: TrailParticle3D[] = [];
  private trailCursor = 0;

  // Multi-layer volumetric 3D weather system (precipitation/ash + mist clouds + tank wake/splashes)
  private weatherInst: THREE.InstancedMesh;
  private weatherMat: THREE.MeshBasicMaterial;
  private weatherPool: WeatherParticle3D[] = [];
  private weatherVolumeInst: THREE.InstancedMesh;
  private weatherVolumeMat: THREE.MeshBasicMaterial;
  private weatherVolumePool: WeatherVolumePuff3D[] = [];
  private weatherCloudTex: THREE.CanvasTexture;
  private weatherQuadGeo = new THREE.PlaneGeometry(1, 1);
  private weatherSplashInst: THREE.InstancedMesh;
  private weatherSplashMat: THREE.MeshBasicMaterial;
  private weatherSplashPool: WeatherSplash3D[] = [];
  private weatherSplashCursor = 0;
  private weatherSplashTex: THREE.CanvasTexture;
  private wakeTankProxies: TankWakeProxy[] = [];
  private weatherModeActive = '';
  private prevWeatherCamX = 0;
  private prevWeatherCamZ = 0;
  private hasWeatherCamAnchor = false;

  // Advanced instanced 3D smoke trails + additive ricochet & extreme-weather electrical sparks
  private smokeInst: THREE.InstancedMesh;
  private smokeMat: THREE.MeshBasicMaterial;
  private smokeTex: THREE.CanvasTexture;
  private smokePool: SmokePuff3D[] = [];
  private smokeCursor = 0;
  private tankSmokeTimers = new Map<number, number>();

  private sparkInst: THREE.InstancedMesh;
  private sparkMat: THREE.MeshBasicMaterial;
  private sparkPool: AdvancedSpark3D[] = [];
  private sparkCursor = 0;
  private weatherStaticTimer = 0;

  // Zero-allocation additive fireball/ember glow pool, instanced tumbling shrapnel debris, & pooled shockwave rings
  private emberInst: THREE.InstancedMesh;
  private emberMat: THREE.MeshBasicMaterial;
  private emberTex: THREE.CanvasTexture;
  private emberPool: EmberParticle3D[] = [];
  private emberCursor = 0;

  private debrisInst: THREE.InstancedMesh;
  private debrisMat: THREE.MeshStandardMaterial;
  private debrisPool: DebrisParticle3D[] = [];
  private debrisCursor = 0;

  private shrapnelInst: THREE.InstancedMesh;
  private shrapnelMat: THREE.MeshStandardMaterial;
  private shrapnelPool: ShrapnelPlate3D[] = [];
  private shrapnelCursor = 0;

  private shockwavePool: ShockwaveRing3D[] = [];
  private shockwaveCursor = 0;
  private muzzleBurstTimers = new Map<number, number>();
  private rwsBurstTimers = new Map<number, number>();
  private enemyPodBurstTimers = new Map<number, number>();

  // Smoking Tank Wrecks
  private wrecks: TankWreck3D[] = [];

  // 3D Floating Damage & Crit Sprites
  private dmgSprites: FloatingDmgSprite3D[] = [];
  private dmgTexCache = new Map<string, THREE.CanvasTexture>();

  // Physics-based instanced 3D voxel rubble & shard pool (single draw call!)
  private rubbleInst: THREE.InstancedMesh;
  private rubbleMat: THREE.MeshStandardMaterial;
  private rubbleShards: RubbleShard[] = [];
  private rubbleCursor = 0;
  private rubbleDirty = false;
  private _euler = new THREE.Euler();

  // Reusable shared geometries (higher segments & sculpted bevels — no blocky primitives)
  private unitBox = new THREE.BoxGeometry(1, 1, 1);
  private unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 24);
  private unitSphere = new THREE.SphereGeometry(0.5, 20, 16);
  private unitPlane = new THREE.PlaneGeometry(1, 1);
  private flatRingGeo = new THREE.RingGeometry(0.84, 1.0, 40);
  private craterRimGeo = new THREE.TorusGeometry(0.92, 0.13, 10, 24);
  private boltGeo = new THREE.BoxGeometry(1, 0.14, 0.14);
  private torusCoilGeo = new THREE.TorusGeometry(0.15, 0.024, 8, 18);
  private plumeConeGeo: THREE.BufferGeometry = (() => {
    const g = new THREE.ConeGeometry(0.12, 0.44, 12, 1, true);
    // Cone points +Y by default; rotate so base is at +X (nozzle) and tip points -X (exhaust trail)
    g.rotateZ(Math.PI / 2);
    g.translate(-0.22, 0, 0);
    return g;
  })();
  private missileBodyGeo: THREE.BufferGeometry = (() => {
    const pts = [
      new THREE.Vector2(0.055, -0.32),
      new THREE.Vector2(0.078, -0.26),
      new THREE.Vector2(0.088, -0.18),
      new THREE.Vector2(0.088, 0.18),
      new THREE.Vector2(0.082, 0.22),
      new THREE.Vector2(0.0, 0.22),
    ];
    const g = new THREE.LatheGeometry(pts, 14);
    g.rotateZ(-Math.PI / 2); // Orient axis along +X
    g.computeVertexNormals();
    return g;
  })();
  private missileNoseGeo: THREE.BufferGeometry = (() => {
    const pts = [
      new THREE.Vector2(0.088, 0.0),
      new THREE.Vector2(0.08, 0.07),
      new THREE.Vector2(0.058, 0.15),
      new THREE.Vector2(0.028, 0.22),
      new THREE.Vector2(0.0, 0.26),
    ];
    const g = new THREE.LatheGeometry(pts, 14);
    g.rotateZ(-Math.PI / 2);
    g.translate(0.21, 0, 0);
    g.computeVertexNormals();
    return g;
  })();
  private finBladeGeo: THREE.BufferGeometry = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.14, 0.0);
    sh.lineTo(0.06, 0.0);
    sh.lineTo(-0.04, 0.12);
    sh.lineTo(-0.15, 0.12);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 1,
    });
    g.translate(0, 0, -0.008);
    g.computeVertexNormals();
    return g;
  })();
  private mortarShellGeo: THREE.BufferGeometry = (() => {
    const pts = [
      new THREE.Vector2(0.0, -0.24),
      new THREE.Vector2(0.045, -0.22),
      new THREE.Vector2(0.062, -0.14),
      new THREE.Vector2(0.115, -0.02),
      new THREE.Vector2(0.122, 0.08),
      new THREE.Vector2(0.098, 0.18),
      new THREE.Vector2(0.052, 0.26),
      new THREE.Vector2(0.0, 0.3),
    ];
    const g = new THREE.LatheGeometry(pts, 16);
    g.rotateZ(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  })();
  private apShellGeo: THREE.BufferGeometry = (() => {
    const pts = [
      new THREE.Vector2(0.0, -0.22),
      new THREE.Vector2(0.062, -0.22),
      new THREE.Vector2(0.072, -0.06),
      new THREE.Vector2(0.072, 0.06),
      new THREE.Vector2(0.052, 0.18),
      new THREE.Vector2(0.0, 0.29),
    ];
    const g = new THREE.LatheGeometry(pts, 12);
    g.rotateZ(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  })();
  private flechetteGeo: THREE.BufferGeometry = (() => {
    const pts = [
      new THREE.Vector2(0.0, -0.36),
      new THREE.Vector2(0.036, -0.34),
      new THREE.Vector2(0.052, -0.14),
      new THREE.Vector2(0.042, 0.12),
      new THREE.Vector2(0.022, 0.3),
      new THREE.Vector2(0.0, 0.42),
    ];
    const g = new THREE.LatheGeometry(pts, 10);
    g.rotateZ(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  })();
  private shrapnelPlateGeo: THREE.BufferGeometry = (() => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.46, -0.24);
    sh.lineTo(0.18, -0.32);
    sh.lineTo(0.48, -0.04);
    sh.lineTo(0.32, 0.32);
    sh.lineTo(-0.22, 0.28);
    sh.lineTo(-0.42, 0.06);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 1,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -0.04, 0);
    // Subtle warpage bend on armor shard
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      pos.setY(i, vy + vx * vx * 0.22 - vz * 0.12);
    }
    g.computeVertexNormals();
    return g;
  })();
  private rockChunkGeo: THREE.BufferGeometry = (() => {
    const g = new THREE.DodecahedronGeometry(0.52, 0);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = 0.84 + 0.28 * Math.abs(Math.sin(vx * 7.3 + vy * 11.1 + vz * 5.7));
      pos.setXYZ(i, vx * n, vy * n * 0.72, vz * n);
    }
    g.computeVertexNormals();
    return g;
  })();
  private chamferCrateGeo: THREE.BufferGeometry = (() => {
    const s = 0.44;
    const r = 0.08;
    const sh = new THREE.Shape();
    sh.moveTo(-s + r, -s);
    sh.lineTo(s - r, -s);
    sh.quadraticCurveTo(s, -s, s, -s + r);
    sh.lineTo(s, s - r);
    sh.quadraticCurveTo(s, s, s - r, s);
    sh.lineTo(-s + r, s);
    sh.quadraticCurveTo(-s, s, -s, s - r);
    sh.lineTo(-s, -s + r);
    sh.quadraticCurveTo(-s, -s, -s + r, -s);
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.84,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
      curveSegments: 6,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -0.42, 0);
    g.computeVertexNormals();
    return g;
  })();
  private chamferBunkerGeo: THREE.BufferGeometry = (() => {
    const s = 0.44;
    const r = 0.14;
    const sh = new THREE.Shape();
    sh.moveTo(-s + r, -s);
    sh.lineTo(s - r, -s);
    sh.quadraticCurveTo(s, -s, s, -s + r);
    sh.lineTo(s, s - r);
    sh.quadraticCurveTo(s, s, s - r, s);
    sh.lineTo(-s + r, s);
    sh.quadraticCurveTo(-s, s, -s, s - r);
    sh.lineTo(-s, -s + r);
    sh.quadraticCurveTo(-s, -s, -s + r, -s);
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.88,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.055,
      bevelSegments: 3,
      curveSegments: 8,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.08, 0);
    g.computeVertexNormals();
    return g;
  })();
  private chamferElevGeo: THREE.BufferGeometry = (() => {
    const s = 0.475;
    const r = 0.095;
    const sh = new THREE.Shape();
    sh.moveTo(-s + r, -s);
    sh.lineTo(s - r, -s);
    sh.quadraticCurveTo(s, -s, s, -s + r);
    sh.lineTo(s, s - r);
    sh.quadraticCurveTo(s, s, s - r, s);
    sh.lineTo(-s + r, s);
    sh.quadraticCurveTo(-s, s, -s, s - r);
    sh.lineTo(-s, -s + r);
    sh.quadraticCurveTo(-s, -s, -s + r, -s);
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.055,
      bevelSize: 0.032,
      bevelSegments: 3,
      curveSegments: 6,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -0.36, 0);
    g.computeVertexNormals();
    return g;
  })();

  // Camera state & zero-GC scratch objects
  private camPos = new THREE.Vector3(16, 17, 26);
  private camTarget = new THREE.Vector3(16, 0, 12);
  private camInitialized = false;
  private shakeIntensity = 0; // quadratic trauma (0..1)
  private shakeTime = 0;
  private recoilKickX = 0;
  private recoilKickZ = 0;
  private zoomImpulse = 0;
  private lastTime = performance.now();
  private disposed = false;
  private rafId: number | null = null;
  private timerId: ReturnType<typeof setTimeout> | null = null;
  private isSoftwareGl = false;

  private _vecA = new THREE.Vector3();
  private _vecB = new THREE.Vector3();
  private _vecC = new THREE.Vector3();
  private _vecD = new THREE.Vector3();
  private _xAxis = new THREE.Vector3(1, 0, 0);
  private _quat = new THREE.Quaternion();
  private _quatB = new THREE.Quaternion();
  private _mat4 = new THREE.Matrix4();
  private _color = new THREE.Color();
  private _colorB = new THREE.Color();
  private _colorC = new THREE.Color();
  private _raycaster = new THREE.Raycaster();
  private _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private _ndc = new THREE.Vector2();
  private _hitPoint = new THREE.Vector3();
  private _resizeObserver: ResizeObserver;

  private baseSunIntensity = 2.3;
  private baseSunColor = 0xfff0d6;
  private baseHemiIntensity = 1.05;
  private baseHemiSky = 0x7aa2d4;
  private baseFogDensity = 0.011;
  private baseFogColor = 0x162032;
  private baseRimColor = 0x38bdf8;
  private ambientLightningTimer = 5.5;

  constructor(
    container: HTMLElement,
    getSnapshot: () => Render3DSnapshot | null,
    drainEffects: () => Render3DEffectEvent[],
    options?: Renderer3DOptions
  ) {
    this.container = container;
    this.getSnapshot = getSnapshot;
    this.drainEffects = drainEffects;
    this.quality = options?.quality ?? 'high';
    this.cameraPreset = options?.cameraPreset ?? 'tactical';
    this.laserSightEnabled = options?.laserSight ?? true;

    this.flatRingGeo.rotateX(-Math.PI / 2);
    this.craterRimGeo.rotateX(Math.PI / 2);
    this.unitPlane.rotateX(-Math.PI / 2);

    // Detect software WebGL rasterizers (cap DPR/AA/shadowMap only on software GL)
    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (probeGl) {
      const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
      const param = dbg ? dbg.UNMASKED_RENDERER_WEBGL : probeGl.RENDERER;
      const rendererStr = String(probeGl.getParameter(param) || '');
      this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|subzero|virtualbox|mesa/i.test(rendererStr);
      const loseExt = probeGl.getExtension('WEBGL_lose_context');
      loseExt?.loseContext();
    }

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : this.quality === 'low' ? 1 : this.quality === 'medium' ? Math.min(dpr, 1.5) : Math.min(dpr, 2)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    const enableShadows = !this.isSoftwareGl && this.quality !== 'low';
    this.renderer.shadowMap.enabled = enableShadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f172a);
    this.scene.fog = new THREE.FogExp2(0x162032, 0.011);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 220);

    // Studio RoomEnvironment IBL on every device
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();
    const envScene = new RoomEnvironment();
    this.envRT = this.pmremGenerator.fromScene(envScene, 0.04);
    this.scene.environment = this.envRT.texture;
    envScene.dispose();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.sharedTex = createSharedTextures3D(maxAniso);

    // Key sun light with crisp high-res camera-following shadow frustum
    const smSize = this.quality === 'high' ? 2048 : 1024;
    this.sunLight = new THREE.DirectionalLight(0xfff0d6, 2.45);
    this.sunLight.position.set(22, 34, 18);
    this.sunLight.castShadow = enableShadows;
    this.sunLight.shadow.mapSize.set(smSize, smSize);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 95;
    const d = 22;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.hemiLight = new THREE.HemisphereLight(0x7aa2d4, 0x1e2530, 1.05);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    this.rimLight.position.set(-20, 16, -24);
    this.scene.add(this.rimLight);

    this.scene.add(this.staticGroup);
    this.scene.add(this.craterGroup);
    this.scene.add(this.wreckGroup);
    this.scene.add(this.dynamicGroup);
    this.scene.add(this.fxGroup);
    this.scene.add(this.overlayGroup);

    // Player tank dynamic tactical headlamp / local fill light + SpotLight beam
    this.playerLight = new THREE.PointLight(0xfff1c2, 0, 14, 1.6);
    this.playerLight.position.set(0, -50, 0);
    this.scene.add(this.playerLight);

    this.headlightSpot = new THREE.SpotLight(0xfff4d2, 0, 26, Math.PI * 0.24, 0.58, 1.35);
    this.headlightSpot.position.set(0, -50, 0);
    this.scene.add(this.headlightSpot);
    this.scene.add(this.headlightSpot.target);

    // Lean dynamic PointLight budget
    for (let i = 0; i < 2; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 8.5, 1.85);
      l.position.set(0, -50, 0);
      this.scene.add(l);
      this.projLights.push(l);
    }

    for (let i = 0; i < 1; i++) {
      const l = new THREE.PointLight(0xfde047, 0, 9.5, 1.8);
      l.position.set(0, -50, 0);
      this.scene.add(l);
      this.muzzleLights.push({ light: l, life: 0 });
    }

    for (let i = 0; i < 3; i++) {
      const l = new THREE.PointLight(0xfbbf24, 0, 13.5, 1.6);
      l.position.set(0, -50, 0);
      this.scene.add(l);
      this.lampLights.push(l);
    }

    for (let i = 0; i < 1; i++) {
      const l = new THREE.PointLight(0xff8c42, 0, 18, 1.5);
      l.position.set(0, -50, 0);
      this.scene.add(l);
      this.blastLights.push({ light: l, life: 0, maxLife: 0.4, peakIntensity: 12 });
    }

    // Single-draw-call physics-based sculpted 3D rubble chunk InstancedMesh (textured fractured stone/armor)
    this.rubbleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.sharedTex.rubbleMap,
      normalMap: this.sharedTex.rubbleNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.78,
      metalness: 0.14,
    });
    this.rubbleInst = new THREE.InstancedMesh(this.rockChunkGeo, this.rubbleMat, MAX_RUBBLE_SHARDS);
    this.rubbleInst.castShadow = enableShadows;
    this.rubbleInst.receiveShadow = true;
    this.rubbleInst.frustumCulled = false;
    this._mat4.makeScale(0, 0, 0);
    this._color.setHex(0xffffff);
    for (let i = 0; i < MAX_RUBBLE_SHARDS; i++) {
      this.rubbleInst.setMatrixAt(i, this._mat4);
      this.rubbleInst.setColorAt(i, this._color);
      this.rubbleShards.push({
        active: false,
        settled: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        wx: 0,
        wy: 0,
        wz: 0,
        sx: 0.2,
        sy: 0.2,
        sz: 0.2,
        bounce: 0.4,
        life: 0,
        maxLife: 14,
      });
    }
    this.rubbleInst.instanceMatrix.needsUpdate = true;
    if (this.rubbleInst.instanceColor) this.rubbleInst.instanceColor.needsUpdate = true;
    this.scene.add(this.rubbleInst);

    // Single-draw-call pooled painted sprite 3D projectile trails
    this.trailMat = new THREE.MeshBasicMaterial({
      map: this.sharedTex.trailStreakTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    this.trailInst = new THREE.InstancedMesh(this.weatherQuadGeo, this.trailMat, MAX_PROJ_TRAILS);
    this.trailInst.frustumCulled = false;
    this.trailInst.renderOrder = 5;
    this._mat4.makeScale(0, 0, 0);
    for (let i = 0; i < MAX_PROJ_TRAILS; i++) {
      this.trailInst.setMatrixAt(i, this._mat4);
      this.trailInst.setColorAt(i, this._color);
      this.trailPool.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        dx: 1,
        dy: 0,
        dz: 0,
        len: 0.4,
        width: 0.14,
        life: 0,
        maxLife: 0.2,
      });
    }
    this.trailInst.instanceMatrix.needsUpdate = true;
    if (this.trailInst.instanceColor) this.trailInst.instanceColor.needsUpdate = true;
    this.scene.add(this.trailInst);

    // Multi-layer volumetric 3D weather precipitation / ash / embers + mist clouds + tread wake/splashes
    this.weatherCloudTex = this.createWeatherCloudTexture();
    this.weatherSplashTex = this.createWeatherSplashTexture();

    this.weatherMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.weatherInst = new THREE.InstancedMesh(this.unitBox, this.weatherMat, MAX_WEATHER_PARTICLES);
    this.weatherInst.frustumCulled = false;
    this.weatherInst.visible = false;
    this._mat4.makeScale(0, 0, 0);
    this._color.setHex(0xffffff);
    for (let i = 0; i < MAX_WEATHER_PARTICLES; i++) {
      this.weatherInst.setMatrixAt(i, this._mat4);
      this.weatherInst.setColorAt(i, this._color);
      this.weatherPool.push({
        ox: (Math.random() - 0.5) * 36,
        oy: Math.random() * 14,
        oz: (Math.random() - 0.5) * 36,
        vx: 0,
        vy: 0,
        vz: 0,
        phase: Math.random() * Math.PI * 2,
        speedMul: 0.72 + Math.random() * 0.58,
        sizeMul: 0.68 + Math.random() * 0.7,
      });
    }
    this.weatherInst.instanceMatrix.needsUpdate = true;
    if (this.weatherInst.instanceColor) this.weatherInst.instanceColor.needsUpdate = true;
    this.scene.add(this.weatherInst);

    this.weatherVolumeMat = new THREE.MeshBasicMaterial({
      map: this.weatherCloudTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    this.weatherVolumeInst = new THREE.InstancedMesh(this.weatherQuadGeo, this.weatherVolumeMat, MAX_WEATHER_VOLUMES);
    this.weatherVolumeInst.frustumCulled = false;
    this.weatherVolumeInst.visible = false;
    this.weatherVolumeInst.renderOrder = 4;
    for (let i = 0; i < MAX_WEATHER_VOLUMES; i++) {
      this.weatherVolumeInst.setMatrixAt(i, this._mat4);
      this.weatherVolumeInst.setColorAt(i, this._color);
      this.weatherVolumePool.push({
        ox: (Math.random() - 0.5) * 36,
        oy: 0.9 + Math.random() * 4.4,
        oz: (Math.random() - 0.5) * 36,
        vx: 0,
        vy: 0,
        vz: 0,
        scale: 3.4 + Math.random() * 3.8,
        phase: Math.random() * Math.PI * 2,
        speedMul: 0.65 + Math.random() * 0.7,
      });
    }
    this.weatherVolumeInst.instanceMatrix.needsUpdate = true;
    if (this.weatherVolumeInst.instanceColor) this.weatherVolumeInst.instanceColor.needsUpdate = true;
    this.scene.add(this.weatherVolumeInst);

    // Advanced instanced 3D smoke trail pool (tank exhaust, damage smoke, wrecks, explosions)
    this.smokeTex = this.createSmokePuffTexture();
    this.smokeMat = new THREE.MeshBasicMaterial({
      map: this.smokeTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    this.smokeInst = new THREE.InstancedMesh(this.weatherQuadGeo, this.smokeMat, MAX_SMOKE_PUFFS);
    this.smokeInst.frustumCulled = false;
    this.smokeInst.renderOrder = 5;
    for (let i = 0; i < MAX_SMOKE_PUFFS; i++) {
      this.smokeInst.setMatrixAt(i, this._mat4);
      this.smokeInst.setColorAt(i, this._color);
      this.smokePool.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale0: 0.25,
        scale1: 1.0,
        angle: 0,
        spin: 0,
      });
    }
    this.smokeInst.instanceMatrix.needsUpdate = true;
    if (this.smokeInst.instanceColor) this.smokeInst.instanceColor.needsUpdate = true;
    this.scene.add(this.smokeInst);

    // Advanced instanced 3D additive comet spark sprite pool (ricochet bounces + extreme weather electric arcs)
    this.sparkMat = new THREE.MeshBasicMaterial({
      map: this.sharedTex.sparkStreakTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    this.sparkInst = new THREE.InstancedMesh(this.weatherQuadGeo, this.sparkMat, MAX_ADV_SPARKS);
    this.sparkInst.frustumCulled = false;
    this.sparkInst.renderOrder = 6;
    for (let i = 0; i < MAX_ADV_SPARKS; i++) {
      this.sparkInst.setMatrixAt(i, this._mat4);
      this.sparkInst.setColorAt(i, this._color);
      this.sparkPool.push({
        active: false,
        kind: 'ricochet',
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 19,
        drag: 0.85,
        bounce: 0.5,
        life: 0,
        maxLife: 0.4,
        width: 0.04,
        jitterPhase: 0,
      });
    }
    this.sparkInst.instanceMatrix.needsUpdate = true;
    if (this.sparkInst.instanceColor) this.sparkInst.instanceColor.needsUpdate = true;
    this.scene.add(this.sparkInst);

    // Zero-allocation additive glowing fireball / ember / muzzle burst pool
    this.emberTex = this.createGlowOrbTexture();
    this.emberMat = new THREE.MeshBasicMaterial({
      map: this.emberTex,
      color: 0xffffff,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.emberInst = new THREE.InstancedMesh(this.weatherQuadGeo, this.emberMat, MAX_EMBERS);
    this.emberInst.frustumCulled = false;
    this.emberInst.renderOrder = 7;
    this._mat4.makeScale(0, 0, 0);
    this._color.setHex(0x000000);
    for (let i = 0; i < MAX_EMBERS; i++) {
      this.emberInst.setMatrixAt(i, this._mat4);
      this.emberInst.setColorAt(i, this._color);
      this.emberPool.push({
        active: false,
        kind: 'ember',
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        gravity: 0,
        drag: 1.2,
        life: 0,
        maxLife: 0.4,
        scale0: 0.4,
        scale1: 1.2,
        r0: 1,
        g0: 0.9,
        b0: 0.5,
        r1: 1,
        g1: 0.25,
        b1: 0.05,
        intensity: 1.6,
      });
    }
    this.emberInst.instanceMatrix.needsUpdate = true;
    if (this.emberInst.instanceColor) this.emberInst.instanceColor.needsUpdate = true;
    this.scene.add(this.emberInst);

    // Zero-allocation instanced tumbling sculpted shrapnel debris pool (textured rock/armor chunks)
    this.debrisMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.sharedTex.rubbleMap,
      normalMap: this.sharedTex.rubbleNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.48,
      metalness: 0.58,
    });
    this.debrisInst = new THREE.InstancedMesh(this.rockChunkGeo, this.debrisMat, MAX_DEBRIS);
    this.debrisInst.frustumCulled = false;
    this.debrisInst.castShadow = false;
    this.debrisInst.receiveShadow = false;
    for (let i = 0; i < MAX_DEBRIS; i++) {
      this.debrisInst.setMatrixAt(i, this._mat4);
      this.debrisInst.setColorAt(i, this._color);
      this.debrisPool.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        wx: 0,
        wy: 0,
        wz: 0,
        scale: 0.12,
        life: 0,
        maxLife: 0.6,
        hot: false,
        tintHex: 0x384048,
        smokeTrail: false,
      });
    }
    this.debrisInst.instanceMatrix.needsUpdate = true;
    if (this.debrisInst.instanceColor) this.debrisInst.instanceColor.needsUpdate = true;
    this.scene.add(this.debrisInst);

    // Zero-allocation instanced sheared twisted armor-plate & plank shrapnel pool
    this.shrapnelMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.sharedTex.shrapnelMap,
      normalMap: this.sharedTex.steelNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.36,
      metalness: 0.76,
      side: THREE.DoubleSide,
    });
    this.shrapnelInst = new THREE.InstancedMesh(this.shrapnelPlateGeo, this.shrapnelMat, MAX_SHRAPNEL);
    this.shrapnelInst.frustumCulled = false;
    this.shrapnelInst.castShadow = enableShadows;
    this.shrapnelInst.receiveShadow = true;
    for (let i = 0; i < MAX_SHRAPNEL; i++) {
      this.shrapnelInst.setMatrixAt(i, this._mat4);
      this.shrapnelInst.setColorAt(i, this._color);
      this.shrapnelPool.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        wx: 0,
        wy: 0,
        wz: 0,
        sx: 0.3,
        sy: 0.3,
        sz: 0.3,
        life: 0,
        maxLife: 3.5,
        hot: false,
        tintHex: 0x64748b,
      });
    }
    this.shrapnelInst.instanceMatrix.needsUpdate = true;
    if (this.shrapnelInst.instanceColor) this.shrapnelInst.instanceColor.needsUpdate = true;
    this.scene.add(this.shrapnelInst);

    // Pre-allocated additive expanding shockwave ring pool (zero allocations per explosion)
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(this.flatRingGeo, mat);
      // flatRingGeo is already rotated flat onto the XZ ground plane!
      mesh.visible = false;
      mesh.renderOrder = 4;
      this.fxGroup.add(mesh);
      this.shockwavePool.push({
        mesh,
        mat,
        active: false,
        life: 0,
        maxLife: 0.4,
        scale0: 0.25,
        scale1: 2.0,
        peakOpacity: 0.85,
      });
    }

    this.weatherSplashMat = new THREE.MeshBasicMaterial({
      map: this.weatherSplashTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.weatherSplashInst = new THREE.InstancedMesh(this.unitPlane, this.weatherSplashMat, MAX_WEATHER_SPLASHES);
    this.weatherSplashInst.frustumCulled = false;
    this.weatherSplashInst.visible = false;
    this.weatherSplashInst.renderOrder = 3;
    for (let i = 0; i < MAX_WEATHER_SPLASHES; i++) {
      this.weatherSplashInst.setMatrixAt(i, this._mat4);
      this.weatherSplashInst.setColorAt(i, this._color);
      this.weatherSplashPool.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.45,
        scale0: 0.25,
        scale1: 0.85,
        flat: true,
      });
    }
    this.weatherSplashInst.instanceMatrix.needsUpdate = true;
    if (this.weatherSplashInst.instanceColor) this.weatherSplashInst.instanceColor.needsUpdate = true;
    this.scene.add(this.weatherSplashInst);

    for (let i = 0; i < MAX_WAKE_TANKS; i++) {
      this.wakeTankProxies.push({
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vz: 0,
        speed: 0,
        dirX: 1,
        dirZ: 0,
        radius: 0.75,
        turbo: false,
        airborne: false,
      });
    }

    // 3D Tactical Laser Sight (beam + hit point dot)
    this.laserSightBeam = new THREE.Mesh(
      this.unitBox,
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );
    this.laserSightBeam.visible = false;
    this.overlayGroup.add(this.laserSightBeam);

    this.laserSightDot = new THREE.Mesh(
      this.unitSphere,
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    this.laserSightDot.scale.setScalar(0.18);
    this.laserSightDot.visible = false;
    this.overlayGroup.add(this.laserSightDot);

    // Pooled 3D floating damage & crit marker sprites
    for (let i = 0; i < DMG_SPRITE_POOL_SIZE; i++) {
      const mat = new THREE.SpriteMaterial({
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 15;
      this.overlayGroup.add(sprite);
      this.dmgSprites.push({
        sprite,
        mat,
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vy: 0,
        life: 0,
        maxLife: 0.85,
        baseW: 1.5,
        baseH: 0.55,
        crit: false,
      });
    }

    // Setup GPU HDR Bloom EffectComposer (disabled automatically on software GL or low quality)
    this.syncPostProcessing(width, height);

    // Pre-warm shaders once on real GPUs to prevent first-frame hitching
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this._resizeObserver = new ResizeObserver(() => this.handleResize());
    this._resizeObserver.observe(this.container);

    this.scheduleNextFrame();
  }

  private syncPostProcessing(width: number, height: number): void {
    const wantComposer = !this.isSoftwareGl && this.quality !== 'low';
    if (!wantComposer) {
      if (this.composer) {
        this.bloomPass?.dispose();
        this.combatFxPass?.dispose();
        this.outputPass?.dispose();
        this.composer.dispose();
        this.composer = null;
        this.renderPass = null;
        this.bloomPass = null;
        this.combatFxPass = null;
        this.outputPass = null;
      }
      return;
    }

    if (!this.composer) {
      const composer = new EffectComposer(this.renderer);
      composer.setPixelRatio(this.renderer.getPixelRatio());
      composer.setSize(width, height);
      const renderPass = new RenderPass(this.scene, this.camera);
      const bloomScale = this.quality === 'high' ? 0.5 : 0.25;
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width * bloomScale)), Math.max(1, Math.floor(height * bloomScale))),
        this.quality === 'high' ? 0.48 : 0.32,
        0.42,
        this.quality === 'high' ? 0.82 : 0.85
      );
      const combatFxPass = new ShaderPass(COMBAT_FX_SHADER);
      const outputPass = new OutputPass();
      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(combatFxPass);
      composer.addPass(outputPass);
      this.composer = composer;
      this.renderPass = renderPass;
      this.bloomPass = bloomPass;
      this.combatFxPass = combatFxPass;
      this.outputPass = outputPass;
    }
    this.baseBloomStrength = this.quality === 'high' ? 0.48 : 0.32;
    if (this.bloomPass) {
      this.bloomPass.strength = this.baseBloomStrength;
      this.bloomPass.radius = 0.42;
      this.bloomPass.threshold = this.quality === 'high' ? 0.82 : 0.85;
    }
  }

  public setOptions(opts: Renderer3DOptions): void {
    if (this.disposed) return;
    if (opts.cameraPreset) {
      this.cameraPreset = opts.cameraPreset;
    }
    if (typeof opts.laserSight === 'boolean') {
      this.laserSightEnabled = opts.laserSight;
      if (!opts.laserSight) {
        this.laserSightBeam.visible = false;
        this.laserSightDot.visible = false;
      }
    }
    if (opts.quality && opts.quality !== this.quality) {
      this.quality = opts.quality;
      const dpr = window.devicePixelRatio || 1;
      const targetPr = this.isSoftwareGl
        ? 1
        : this.quality === 'low'
          ? 1
          : this.quality === 'medium'
            ? Math.min(dpr, 1.5)
            : Math.min(dpr, 2);
      this.renderer.setPixelRatio(targetPr);
      const enableShadows = !this.isSoftwareGl && this.quality !== 'low';
      this.renderer.shadowMap.enabled = enableShadows;
      this.sunLight.castShadow = enableShadows;
      this.rubbleInst.castShadow = enableShadows;
      const smSize = this.quality === 'high' ? 2048 : 1024;
      if (this.sunLight.shadow.mapSize.width !== smSize) {
        this.sunLight.shadow.mapSize.set(smSize, smSize);
        if (this.sunLight.shadow.map) {
          this.sunLight.shadow.map.dispose();
          this.sunLight.shadow.map = null;
        }
      }
      const w = Math.max(1, this.container.clientWidth);
      const h = Math.max(1, this.container.clientHeight);
      this.syncPostProcessing(w, h);
      this.handleResize();
    }
  }

  public handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      const bloomScale = this.quality === 'high' ? 0.5 : 0.25;
      this.bloomPass.resolution.set(Math.max(1, Math.floor(width * bloomScale)), Math.max(1, Math.floor(height * bloomScale)));
    }
  }

  public screenToWorld2D(clientX: number, clientY: number): { x: number; y: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this._ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this._ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this._raycaster.setFromCamera(this._ndc, this.camera);
    const hit = this._raycaster.ray.intersectPlane(this._groundPlane, this._hitPoint);
    if (!hit) return null;
    return {
      x: this._hitPoint.x / WORLD_SCALE,
      y: this._hitPoint.z / WORLD_SCALE,
    };
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.rafId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(fn: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (!sync) {
      this.timerId = setTimeout(fn, 80);
      return;
    }
    gl.flush();
    const deadline = performance.now() + 80;
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED && performance.now() < deadline) {
        this.timerId = setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.timerId = setTimeout(fn, 80);
      }
    };
    this.timerId = setTimeout(poll, 5);
  }

  private clearGroup(group: THREE.Group, disposeGeo = false): void {
    while (group.children.length > 0) {
      const child = group.children.pop()!;
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (disposeGeo && m.geometry && !this.isSharedGeo(m.geometry)) {
            m.geometry.dispose();
          }
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else if (m.material && (m.material as THREE.Material).dispose) {
            m.material.dispose();
          }
        }
      });
    }
  }

  private isSharedGeo(geo: THREE.BufferGeometry): boolean {
    return (
      geo === this.unitBox ||
      geo === this.unitCyl ||
      geo === this.unitSphere ||
      geo === this.unitPlane ||
      geo === this.weatherQuadGeo ||
      geo === this.flatRingGeo ||
      geo === this.craterRimGeo ||
      geo === this.boltGeo ||
      geo === this.torusCoilGeo ||
      geo === this.plumeConeGeo ||
      geo === this.missileBodyGeo ||
      geo === this.missileNoseGeo ||
      geo === this.finBladeGeo ||
      geo === this.mortarShellGeo ||
      geo === this.apShellGeo ||
      geo === this.flechetteGeo ||
      geo === this.shrapnelPlateGeo ||
      geo === this.rockChunkGeo ||
      geo === this.chamferCrateGeo ||
      geo === this.chamferBunkerGeo ||
      geo === this.chamferElevGeo
    );
  }

  private disposeProjEntry(entry: ProjMeshEntry): void {
    this.dynamicGroup.remove(entry.group);
    for (const mat of entry.mats) {
      mat.dispose();
    }
  }

  private buildProjectileModel3D(pr: Render3DSnapshot['projectiles'][number]): ProjMeshEntry {
    const group = new THREE.Group();
    const mats: THREE.Material[] = [];
    const baseHex = pr.bouncedOnce ? '#38BDF8' : pr.color || '#FACC15';
    const accentColor = new THREE.Color(baseHex);

    if (pr.weapon === 'missile' || pr.weapon === 'napalm' || pr.isHoming) {
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xdbe4ee,
        map: this.sharedTex.ordnanceMap,
        normalMap: this.sharedTex.ordnanceNormal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughness: 0.34,
        metalness: 0.72,
      });
      const noseMat = new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 0.65,
        roughness: 0.32,
        metalness: 0.42,
      });
      const finMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.45,
        metalness: 0.78,
      });
      const plumeMat = new THREE.MeshBasicMaterial({
        color: pr.weapon === 'napalm' ? 0xf97316 : 0xfde047,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      });
      mats.push(bodyMat, noseMat, finMat, plumeMat);

      const body = new THREE.Mesh(this.missileBodyGeo, bodyMat);
      group.add(body);

      const nose = new THREE.Mesh(this.missileNoseGeo, noseMat);
      group.add(nose);

      // 4 cruciform swept tail fins
      for (let f = 0; f < 4; f++) {
        const fin = new THREE.Mesh(this.finBladeGeo, finMat);
        fin.position.set(-0.2, 0, 0);
        fin.rotation.x = (f * Math.PI) / 2;
        group.add(fin);
      }

      // Glowing exhaust nozzle + pulsing flame cone
      const nozzle = new THREE.Mesh(this.unitSphere, plumeMat);
      nozzle.position.set(-0.33, 0, 0);
      nozzle.scale.setScalar(0.11);
      group.add(nozzle);

      const flame = new THREE.Mesh(this.plumeConeGeo, plumeMat);
      flame.position.set(-0.32, 0, 0);
      group.add(flame);

      return { group, kind: 'missile', flame, mats };
    }

    if (pr.isMortar || pr.weapon === 'mortar') {
      const shellMat = new THREE.MeshStandardMaterial({
        color: pr.fromPlayer ? 0x94a3b8 : 0x57534e,
        map: this.sharedTex.ordnanceMap,
        normalMap: this.sharedTex.ordnanceNormal,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughness: 0.42,
        metalness: 0.68,
      });
      const bandMat = new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: 1.35,
        roughness: 0.3,
        metalness: 0.5,
      });
      const finMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.48,
        metalness: 0.8,
      });
      const tracerMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.95,
        toneMapped: false,
      });
      mats.push(shellMat, bandMat, finMat, tracerMat);

      const shell = new THREE.Mesh(this.mortarShellGeo, shellMat);
      group.add(shell);

      const band = new THREE.Mesh(this.torusCoilGeo, bandMat);
      band.rotation.y = Math.PI / 2;
      band.position.set(0.08, 0, 0);
      band.scale.set(0.82, 0.82, 0.9);
      group.add(band);

      for (let f = 0; f < 4; f++) {
        const fin = new THREE.Mesh(this.finBladeGeo, finMat);
        fin.position.set(-0.18, 0, 0);
        fin.scale.setScalar(0.82);
        fin.rotation.x = (f * Math.PI) / 2;
        group.add(fin);
      }

      const tracer = new THREE.Mesh(this.unitSphere, tracerMat);
      tracer.position.set(-0.24, 0, 0);
      tracer.scale.setScalar(0.11);
      group.add(tracer);

      return { group, kind: 'mortar', mats };
    }

    if (pr.weapon === 'railgun' || pr.weapon === 'rail_salvo') {
      const dartMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: accentColor,
        emissiveIntensity: 2.0,
        roughness: 0.2,
        metalness: 0.88,
      });
      const ringMat = new THREE.MeshBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const auraMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      });
      mats.push(dartMat, ringMat, auraMat);

      const dart = new THREE.Mesh(this.flechetteGeo, dartMat);
      group.add(dart);

      const spinner = new THREE.Group();
      for (let r = 0; r < 3; r++) {
        const coil = new THREE.Mesh(this.torusCoilGeo, ringMat);
        coil.rotation.y = Math.PI / 2;
        coil.rotation.x = r * 0.45;
        coil.position.set(-0.22 + r * 0.17, 0, 0);
        coil.scale.setScalar(0.65 - r * 0.08);
        spinner.add(coil);
      }
      group.add(spinner);

      const aura = new THREE.Mesh(this.plumeConeGeo, auraMat);
      aura.position.set(-0.18, 0, 0);
      aura.scale.set(1.25, 0.72, 0.72);
      group.add(aura);

      return { group, kind: 'rail', spinner, mats };
    }

    if (pr.weapon === 'flamer') {
      const flameMat = new THREE.MeshBasicMaterial({
        map: this.sharedTex.flameOrbTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      mats.push(flameMat, coreMat);

      const spinner = new THREE.Group();
      for (let k = 0; k < 3; k++) {
        const card = new THREE.Mesh(this.weatherQuadGeo, flameMat);
        card.rotation.y = (k * Math.PI) / 3;
        card.rotation.x = k * 0.45;
        card.scale.setScalar(0.46);
        spinner.add(card);
      }
      const core = new THREE.Mesh(this.unitSphere, coreMat);
      core.scale.setScalar(0.18);
      spinner.add(core);
      group.add(spinner);

      return { group, kind: 'flamer', spinner, mats };
    }

    // Standard AP / Rotary / Charged / Cryo / Boss Cannon Shell (sculpted metallic shell + tracer + optional energy gyro)
    const apMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      map: this.sharedTex.ordnanceMap,
      normalMap: this.sharedTex.ordnanceNormal,
      emissive: accentColor,
      emissiveIntensity: pr.isCharged ? 1.55 : 0.75,
      roughness: 0.28,
      metalness: 0.78,
    });
    const tracerMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    mats.push(apMat, tracerMat);

    const ap = new THREE.Mesh(this.apShellGeo, apMat);
    group.add(ap);

    const tracerTail = new THREE.Mesh(this.plumeConeGeo, tracerMat);
    tracerTail.position.set(-0.2, 0, 0);
    tracerTail.scale.set(pr.isCharged ? 1.05 : 0.68, 0.56, 0.56);
    group.add(tracerTail);

    let spinner: THREE.Group | undefined;
    if (pr.isCharged || pr.weapon === 'cryo_nova' || pr.weapon === 'emp') {
      spinner = new THREE.Group();
      const ringA = new THREE.Mesh(this.torusCoilGeo, tracerMat);
      ringA.rotation.set(0.45, Math.PI / 2, 0);
      ringA.scale.setScalar(0.76);
      spinner.add(ringA);
      const ringB = new THREE.Mesh(this.torusCoilGeo, tracerMat);
      ringB.rotation.set(-0.45, Math.PI / 2, 0);
      ringB.scale.setScalar(0.76);
      spinner.add(ringB);
      group.add(spinner);

      const haloMat = new THREE.MeshBasicMaterial({
        map: this.sharedTex.softGlow,
        color: accentColor,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      });
      mats.push(haloMat);
      const halo = new THREE.Mesh(this.weatherQuadGeo, haloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.scale.setScalar(0.45);
      group.add(halo);
    }

    return { group, kind: pr.isCharged ? 'charged' : 'shell', spinner, flame: tracerTail, mats };
  }

  private clearWrecks(): void {
    while (this.wrecks.length > 0) {
      const w = this.wrecks.pop()!;
      this.wreckGroup.remove(w.parts.root);
      this.wreckGroup.remove(w.extras);
      w.extras.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mm = c as THREE.Mesh;
          if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
          if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
          else mm.material.dispose();
        }
      });
      disposeTankModel3D(w.parts);
    }
  }

  private resetTrailsAndDamagePopups(): void {
    this._mat4.makeScale(0, 0, 0);
    for (const [, entry] of this.projMeshes) {
      this.disposeProjEntry(entry);
    }
    this.projMeshes.clear();
    for (let i = 0; i < MAX_PROJ_TRAILS; i++) {
      this.trailPool[i].active = false;
      this.trailInst.setMatrixAt(i, this._mat4);
    }
    this.trailInst.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < MAX_SMOKE_PUFFS; i++) {
      this.smokePool[i].active = false;
      this.smokeInst.setMatrixAt(i, this._mat4);
    }
    this.smokeInst.instanceMatrix.needsUpdate = true;
    this.smokeCursor = 0;
    this.tankSmokeTimers.clear();
    for (let i = 0; i < MAX_ADV_SPARKS; i++) {
      this.sparkPool[i].active = false;
      this.sparkInst.setMatrixAt(i, this._mat4);
    }
    this.sparkInst.instanceMatrix.needsUpdate = true;
    this.sparkCursor = 0;
    for (let i = 0; i < MAX_EMBERS; i++) {
      this.emberPool[i].active = false;
      this.emberInst.setMatrixAt(i, this._mat4);
    }
    this.emberInst.instanceMatrix.needsUpdate = true;
    this.emberCursor = 0;
    for (let i = 0; i < MAX_DEBRIS; i++) {
      this.debrisPool[i].active = false;
      this.debrisInst.setMatrixAt(i, this._mat4);
    }
    this.debrisInst.instanceMatrix.needsUpdate = true;
    this.debrisCursor = 0;
    for (let i = 0; i < MAX_SHRAPNEL; i++) {
      this.shrapnelPool[i].active = false;
      this.shrapnelInst.setMatrixAt(i, this._mat4);
    }
    this.shrapnelInst.instanceMatrix.needsUpdate = true;
    this.shrapnelCursor = 0;
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      this.shockwavePool[i].active = false;
      this.shockwavePool[i].mesh.visible = false;
    }
    this.shockwaveCursor = 0;
    this.muzzleBurstTimers.clear();
    this.rwsBurstTimers.clear();
    this.enemyPodBurstTimers.clear();
    this.shakeIntensity = 0;
    this.recoilKickX = 0;
    this.recoilKickZ = 0;
    for (const sp of this.dmgSprites) {
      sp.active = false;
      sp.sprite.visible = false;
    }
  }

  private rebuildSector(
    map: SectorMap,
    biomeHazards?: { x: number; y: number; radius: number; kind: BiomeHazardKind }[]
  ): void {
    const key = `${map.sector}_${map.biome}_${map.cols}x${map.rows}_${map.offsetX}_${map.offsetY}`;
    if (key === this.currentSectorKey) return;
    this.currentSectorKey = key;

    this.clearGroup(this.staticGroup, true);
    this.clearGroup(this.craterGroup, true);
    this.clearWrecks();
    this.resetRubble3D();
    this.resetTrailsAndDamagePopups();
    this.bunkerMeshMap.clear();
    this.bridgeMeshes.clear();
    this.platformMeshes.clear();
    this.electricMeshes.clear();
    this.hazardRings = [];
    this.jumpPadRings = [];
    this.targetMeshes.clear();
    this.baseRings.clear();
    this.propSwayList = [];
    this.lampPositions = [];
    this.waterMesh = null;
    this.waterShaderUniforms = null;
    this.vegetationShaderUniforms = null;
    this.prevTankRecoil.clear();
    this.prevTankAirState.clear();
    this.portalGroup = null;
    if (this.convoyExtractRing) {
      this.convoyExtractRing = null;
    }

    // Clear stale crates/barrels/supplyPods/mines/pickups
    this.crateMeshes.forEach((m) => this.dynamicGroup.remove(m));
    this.crateMeshes.clear();
    this.barrelMeshes.forEach((bEntry) => {
      this.dynamicGroup.remove(bEntry.group);
      bEntry.group.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mm = c as THREE.Mesh;
          if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
          if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
          else mm.material.dispose();
        }
      });
    });
    this.barrelMeshes.clear();
    this.supplyPodMeshes.forEach((spEntry) => {
      this.dynamicGroup.remove(spEntry.group);
      spEntry.group.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mm = c as THREE.Mesh;
          if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
          if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
          else mm.material.dispose();
        }
      });
    });
    this.supplyPodMeshes.clear();
    this.wallDebrisMeshes.forEach((g) => {
      this.dynamicGroup.remove(g);
      g.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mm = c as THREE.Mesh;
          if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
          if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
          else mm.material.dispose();
        }
      });
    });
    this.wallDebrisMeshes.clear();
    this.syncedRuinMeshes.forEach((g) => {
      this.dynamicGroup.remove(g);
      g.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mm = c as THREE.Mesh;
          if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
          if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
          else mm.material.dispose();
        }
      });
    });
    this.syncedRuinMeshes.clear();
    this.smokeScreenMeshes.forEach((entry) => {
      this.dynamicGroup.remove(entry.group);
      entry.mat.dispose();
    });
    this.smokeScreenMeshes.clear();
    if (this.fobSiegeGroup) {
      this.dynamicGroup.remove(this.fobSiegeGroup.group);
      this.fobSiegeGroup.group.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mm = c as THREE.Mesh;
          if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
          if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
          else mm.material.dispose();
        }
      });
      this.fobSiegeGroup = null;
    }
    this.projShadowMeshes.forEach((m) => {
      this.dynamicGroup.remove(m);
      (m.material as THREE.Material).dispose();
    });
    this.projShadowMeshes.clear();

    // Update biome textures & atmosphere
    if (this.currentBiome !== map.biome || !this.biomeTex) {
      this.biomeTex?.dispose();
      this.biomeTex = createBiomeTexturePack(map.biome, this.renderer.capabilities.getMaxAnisotropy());
      this.currentBiome = map.biome;
    }
    const atmos = BIOME_ATMOS[map.biome];
    this.scene.background = new THREE.Color(atmos.bg);
    this.scene.fog = new THREE.FogExp2(atmos.fog, atmos.fogDensity);
    this.baseFogDensity = atmos.fogDensity;
    this.baseFogColor = atmos.fog;
    this.sunLight.color.setHex(atmos.sunColor);
    this.baseSunColor = atmos.sunColor;
    this.baseSunIntensity = atmos.sunIntensity;
    this.sunLight.intensity = atmos.sunIntensity;
    this.hemiLight.color.setHex(atmos.hemiSky);
    this.baseHemiSky = atmos.hemiSky;
    this.hemiLight.groundColor.setHex(atmos.hemiGround);
    this.baseHemiIntensity = atmos.hemiIntensity;
    this.hemiLight.intensity = atmos.hemiIntensity;
    this.rimLight.color.setHex(atmos.rimColor);
    this.baseRimColor = atmos.rimColor;
    this.ambientLightningTimer = 4.5 + Math.random() * 6.5;
    this.rimLight.intensity = atmos.rimIntensity;
    this.hasWeatherCamAnchor = false;
    this.resetWeatherSplashes3D();
    this.isDarkBiome =
      map.biome === 'asphalt' ||
      map.biome === 'citadel' ||
      map.biome === 'foundry' ||
      map.biome === 'volcano';

    const tex = this.biomeTex;
    const isLava = map.biome === 'foundry' || map.biome === 'volcano';
    const ox = map.offsetX * WORLD_SCALE;
    const oz = map.offsetY * WORLD_SCALE;
    const arenaW = map.cols;
    const arenaH = map.rows;
    const cx = ox + arenaW * 0.5;
    const cz = oz + arenaH * 0.5;

    // 1. Extended natural outdoor terrain plane melting into horizon fog
    const surroundGeo = new THREE.PlaneGeometry(240, 240);
    surroundGeo.rotateX(-Math.PI / 2);
    const surroundMat = new THREE.MeshStandardMaterial({
      map: tex.surroundGround,
      roughness: 0.92,
      metalness: 0.04,
      color: 0xffffff,
    });
    const surroundMesh = new THREE.Mesh(surroundGeo, surroundMat);
    surroundMesh.position.set(cx, -0.46, cz);
    surroundMesh.receiveShadow = true;
    this.staticGroup.add(surroundMesh);

    // Horizon perimeter sculpted rocky ridge mountains (organic displaced geometry, no pointy cones!)
    const peakCount = 26;
    const peakGeo = new THREE.IcosahedronGeometry(5.2, 1);
    const pPos = peakGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pPos.count; i++) {
      let vx = pPos.getX(i);
      let vy = pPos.getY(i);
      let vz = pPos.getZ(i);
      const noise = 0.78 + 0.36 * Math.sin(vx * 0.95 + vz * 0.75) * Math.cos(vy * 0.85 - vx * 0.45);
      vx *= noise * 1.18;
      vz *= noise * 1.05;
      if (vy > 0) {
        vy = vy * (1.28 + 0.25 * Math.sin(vx * 0.6));
      } else {
        vy = vy * 0.32; // flattened wide mountain base
      }
      pPos.setXYZ(i, vx, vy, vz);
    }
    peakGeo.computeVertexNormals();
    const peakMat = new THREE.MeshStandardMaterial({
      color:
        map.biome === 'volcano'
          ? 0x2c1917
          : map.biome === 'glacier'
            ? 0x8ea9c4
            : map.biome === 'forest'
              ? 0x294426
              : map.biome === 'desert' || map.biome === 'highway'
                ? 0x8d6b47
                : map.biome === 'coast'
                  ? 0x4b5c6e
                  : 0x2b3648,
      roughness: 0.92,
      metalness: 0.05,
      flatShading: false,
    });
    const peakInst = new THREE.InstancedMesh(peakGeo, peakMat, peakCount);
    let ps = map.sector * 1337 + 42;
    const rand = () => {
      ps = (ps * 1664525 + 1013904223) >>> 0;
      return ps / 4294967296;
    };
    for (let i = 0; i < peakCount; i++) {
      const angle = (i / peakCount) * Math.PI * 2 + (rand() - 0.5) * 0.24;
      const dist = Math.max(arenaW, arenaH) * 0.68 + 11 + rand() * 24;
      const s = 0.85 + rand() * 1.75;
      this._vecA.set(cx + Math.cos(angle) * dist, s * 1.15 - 0.9, cz + Math.sin(angle) * dist);
      this._quat.setFromEuler(new THREE.Euler(0, rand() * Math.PI * 2, 0));
      this._vecB.set(s * (1.05 + rand() * 0.55), s * (0.75 + rand() * 0.65), s * (0.95 + rand() * 0.5));
      this._mat4.compose(this._vecA, this._quat, this._vecB);
      peakInst.setMatrixAt(i, this._mat4);
      const shade = 0.8 + rand() * 0.36;
      this._color.setRGB(shade, shade * (0.96 + rand() * 0.07), shade * (0.94 + rand() * 0.1));
      peakInst.setColorAt(i, this._color);
    }
    peakInst.instanceMatrix.needsUpdate = true;
    if (peakInst.instanceColor) peakInst.instanceColor.needsUpdate = true;
    peakInst.computeBoundingSphere();
    this.staticGroup.add(peakInst);

    // 1b. Living wind-swaying ground tufts, scattered boulders/flora, and perimeter ruins
    this.buildTerrainDetailAndRuins(map, cx, cz, arenaW, arenaH, isLava, tex.bunkerNormal);

    // 2. Animated reflective 3D water / convective magma bed (lean 20x20 grid for fast GLSL waves)
    const waterGeo = new THREE.PlaneGeometry(arenaW + 28, arenaH + 28, 20, 20);
    waterGeo.rotateX(-Math.PI / 2);
    tex.water.repeat.set(Math.max(4, arenaW * 0.35), Math.max(4, arenaH * 0.35));
    const waterUniforms = { uTime: { value: 0 } };
    this.waterShaderUniforms = waterUniforms;
    const waterMat = new THREE.MeshPhysicalMaterial({
      map: tex.water,
      roughness: isLava ? 0.38 : 0.08,
      metalness: isLava ? 0.06 : 0.28,
      clearcoat: isLava ? 0.15 : 1.0,
      clearcoatRoughness: isLava ? 0.5 : 0.06,
      envMapIntensity: isLava ? 0.7 : 1.75,
      emissive: isLava ? new THREE.Color(0xea580c) : new THREE.Color(0x0369a1),
      emissiveIntensity: isLava ? 1.15 : 0.18,
    });
    waterMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = waterUniforms.uTime;
      shader.vertexShader =
        'uniform float uTime;\nvarying vec3 vWaterPos;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          float wFreq = ${isLava ? '0.65' : '1.15'};
          float wSpeed = ${isLava ? '1.1' : '2.35'};
          float wAmp = ${isLava ? '0.032' : '0.048'};
          transformed.y += sin(position.x * wFreq + uTime * wSpeed) * wAmp + cos(position.z * (wFreq * 0.85) - uTime * (wSpeed * 0.8)) * (wAmp * 0.85);
          vWaterPos = transformed;
          `
        );
      shader.fragmentShader =
        'uniform float uTime;\nvarying vec3 vWaterPos;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          float crest = sin(vWaterPos.x * 1.45 + uTime * 2.4) * cos(vWaterPos.z * 1.35 - uTime * 1.9);
          ${
            isLava
              ? 'diffuseColor.rgb += vec3(0.45, 0.16, 0.02) * max(0.0, crest);'
              : 'diffuseColor.rgb += vec3(0.14, 0.28, 0.36) * smoothstep(0.2, 0.85, crest);'
          }
          `
        );
    };
    this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
    this.waterMesh.position.set(cx, -0.36, cz);
    this.waterMesh.receiveShadow = true;
    this.staticGroup.add(this.waterMesh);

    // Count tile categories for instanced rendering (super fast draw calls!)
    const floorTiles: [number, number][] = [];
    const roadTiles: [number, number][] = [];
    const elevTiles: [number, number][] = [];
    const iceTiles: [number, number][] = [];

    const bunkerSideMat = new THREE.MeshStandardMaterial({
      map: tex.bunkerSide,
      normalMap: tex.bunkerNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.62,
      metalness: 0.34,
    });
    const bunkerTopMat = new THREE.MeshStandardMaterial({
      map: tex.bunkerTop,
      normalMap: tex.bunkerNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.5,
      metalness: 0.42,
    });
    // ExtrudeGeometry groups: 0 = front/back (top/bottom caps after rotateX), 1 = extruded side walls
    const bunkerMats = [bunkerTopMat, bunkerSideMat];

    for (let r = 0; r < map.rows; r++) {
      for (let c = 0; c < map.cols; c++) {
        const t = map.tiles[r]?.[c];
        const wx = ox + c + 0.5;
        const wz = oz + r + 0.5;
        if (t === 'floor') {
          floorTiles.push([wx, wz]);
        } else if (t === 'road') {
          roadTiles.push([wx, wz]);
        } else if (t === 'elevated') {
          elevTiles.push([wx, wz]);
        } else if (t === 'ice') {
          iceTiles.push([wx, wz]);
        } else if (t === 'bunker') {
          // Always lay a solid floor tile underneath so breached bunkers reveal ground, never a void
          floorTiles.push([wx, wz]);
          // Sculpted smoothly beveled armored bunker mesh (bottom sits flush at Y=0)
          const m = new THREE.Mesh(this.chamferBunkerGeo, bunkerMats);
          m.position.set(wx, 0, wz);
          m.castShadow = true;
          m.receiveShadow = true;
          this.staticGroup.add(m);
          this.bunkerMeshMap.set(`${c},${r}`, m);
        }
      }
    }

    // Build ONE seamless merged BufferGeometry with continuous world-space UVs (ZERO checkerboard tile grid!)
    const buildSeamlessTileMesh = (
      coords: [number, number][],
      mat: THREE.Material,
      topY: number,
      depth: number,
      uvScale: number
    ) => {
      if (coords.length === 0) return;
      const positions: number[] = [];
      const normals: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      let vCount = 0;

      const pushQuad = (
        x0: number, y0: number, z0: number, u0: number, v0: number,
        x1: number, y1: number, z1: number, u1: number, v1: number,
        x2: number, y2: number, z2: number, u2: number, v2: number,
        x3: number, y3: number, z3: number, u3: number, v3: number,
        nx: number, ny: number, nz: number
      ) => {
        positions.push(x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3);
        normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz);
        uvs.push(u0, v0, u1, v1, u2, v2, u3, v3);
        indices.push(vCount, vCount + 1, vCount + 2, vCount, vCount + 2, vCount + 3);
        vCount += 4;
      };

      const occ = new Set<string>();
      for (const [wx, wz] of coords) {
        occ.add(`${Math.round(wx * 2)},${Math.round(wz * 2)}`);
      }
      const hasNeighbor = (wx: number, wz: number) =>
        occ.has(`${Math.round(wx * 2)},${Math.round(wz * 2)}`);

      const half = 0.504;
      const botY = topY - depth;

      for (const [wx, wz] of coords) {
        const minX = wx - half;
        const maxX = wx + half;
        const minZ = wz - half;
        const maxZ = wz + half;
        // Top seamless face with continuous world-space UVs
        pushQuad(
          minX, topY, maxZ, minX / uvScale, maxZ / uvScale,
          maxX, topY, maxZ, maxX / uvScale, maxZ / uvScale,
          maxX, topY, minZ, maxX / uvScale, minZ / uvScale,
          minX, topY, minZ, minX / uvScale, minZ / uvScale,
          0, 1, 0
        );
        // Only emit outer skirt walls on perimeter edges bordering water/gaps (eliminates z-fighting & waste!)
        if (!hasNeighbor(wx, wz + 1)) {
          pushQuad(
            minX, botY, maxZ, minX / uvScale, botY / uvScale,
            maxX, botY, maxZ, maxX / uvScale, botY / uvScale,
            maxX, topY, maxZ, maxX / uvScale, topY / uvScale,
            minX, topY, maxZ, minX / uvScale, topY / uvScale,
            0, 0, 1
          );
        }
        if (!hasNeighbor(wx, wz - 1)) {
          pushQuad(
            maxX, botY, minZ, maxX / uvScale, botY / uvScale,
            minX, botY, minZ, minX / uvScale, botY / uvScale,
            minX, topY, minZ, minX / uvScale, topY / uvScale,
            maxX, topY, minZ, maxX / uvScale, topY / uvScale,
            0, 0, -1
          );
        }
        if (!hasNeighbor(wx + 1, wz)) {
          pushQuad(
            maxX, botY, maxZ, maxZ / uvScale, botY / uvScale,
            maxX, botY, minZ, minZ / uvScale, botY / uvScale,
            maxX, topY, minZ, minZ / uvScale, topY / uvScale,
            maxX, topY, maxZ, maxZ / uvScale, topY / uvScale,
            1, 0, 0
          );
        }
        if (!hasNeighbor(wx - 1, wz)) {
          pushQuad(
            minX, botY, minZ, minZ / uvScale, botY / uvScale,
            minX, botY, maxZ, maxZ / uvScale, botY / uvScale,
            minX, topY, maxZ, maxZ / uvScale, topY / uvScale,
            minX, topY, minZ, minZ / uvScale, topY / uvScale,
            -1, 0, 0
          );
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeBoundingSphere();

      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      this.staticGroup.add(mesh);
    };

    const floorMat = new THREE.MeshStandardMaterial({
      map: tex.floor,
      normalMap: tex.floorNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: tex.floorRoughness,
      roughness: map.biome === 'glacier' ? 0.52 : map.biome === 'desert' ? 0.92 : 0.82,
      metalness: map.biome === 'citadel' || map.biome === 'foundry' ? 0.16 : 0.04,
    });
    buildSeamlessTileMesh(floorTiles, floorMat, 0.0, 0.45, 5.5);

    const roadMat = new THREE.MeshStandardMaterial({
      map: tex.road,
      normalMap: tex.roadNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 0.78,
      metalness: 0.08,
    });
    buildSeamlessTileMesh(roadTiles, roadMat, 0.012, 0.46, 4.5);

    const iceMat = new THREE.MeshPhysicalMaterial({
      map: tex.ice,
      roughness: 0.08,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.75,
    });
    buildSeamlessTileMesh(iceTiles, iceMat, 0.008, 0.44, 4.0);

    const elevSideMat = new THREE.MeshStandardMaterial({
      map: tex.elevatedSide,
      normalMap: tex.elevatedNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.76,
      metalness: 0.18,
    });
    const elevTopMat = new THREE.MeshStandardMaterial({
      map: tex.elevatedTop,
      normalMap: tex.elevatedNormal,
      normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.6,
      metalness: 0.24,
    });
    if (elevTiles.length > 0) {
      const elevInst = new THREE.InstancedMesh(this.chamferElevGeo, [elevTopMat, elevSideMat], elevTiles.length);
      elevInst.castShadow = true;
      elevInst.receiveShadow = true;
      this._quat.identity();
      this._vecB.set(1.01, 1.0, 1.01);
      for (let i = 0; i < elevTiles.length; i++) {
        this._vecA.set(elevTiles[i][0], 0.05, elevTiles[i][1]);
        this._mat4.compose(this._vecA, this._quat, this._vecB);
        elevInst.setMatrixAt(i, this._mat4);
      }
      elevInst.instanceMatrix.needsUpdate = true;
      elevInst.computeBoundingSphere();
      this.staticGroup.add(elevInst);
    }

    // 3. Upgraded Composite 3D Collapsible Truss Bridges
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.76,
    });
    for (const br of map.bridges) {
      const bg = new THREE.Group();
      bg.position.set(br.x * WORLD_SCALE, -0.03, br.y * WORLD_SCALE);
      const deckMat = new THREE.MeshStandardMaterial({
        map: this.sharedTex.steelPlate,
        color: 0x94a3b8,
        roughness: 0.5,
        metalness: 0.65,
      });
      const deck = new THREE.Mesh(this.unitBox, deckMat);
      deck.scale.set(0.98, 0.16, 0.98);
      deck.castShadow = true;
      deck.receiveShadow = true;
      bg.add(deck);

      const beaconMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.35,
        roughness: 0.25,
        metalness: 0.3,
      });
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(this.unitBox, railMat);
        rail.scale.set(0.98, 0.12, 0.08);
        rail.position.set(0, 0.12, side * 0.45);
        rail.castShadow = true;
        bg.add(rail);

        const strip = new THREE.Mesh(this.unitBox, beaconMat);
        strip.scale.set(0.76, 0.04, 0.04);
        strip.position.set(0, 0.19, side * 0.45);
        bg.add(strip);
      }

      this.staticGroup.add(bg);
      this.bridgeMeshes.set(br.id, { group: bg, deckMat, beaconMat, prevState: br.state });
    }

    // 4. Jump Pads (glowing cyan launch pads + floating pulse ring)
    const jpPadMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.65,
      roughness: 0.22,
      metalness: 0.5,
    });
    const jpRingMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let jIdx = 0; jIdx < map.jumpPads.length; jIdx++) {
      const jp = map.jumpPads[jIdx];
      const px = jp.x * WORLD_SCALE;
      const pz = jp.y * WORLD_SCALE;
      const pad = new THREE.Mesh(this.unitCyl, jpPadMat);
      pad.scale.set(0.78, 0.1, 0.78);
      pad.position.set(px, 0.05, pz);
      this.staticGroup.add(pad);

      const ring = new THREE.Mesh(this.flatRingGeo, jpRingMat);
      ring.scale.set(0.56, 1, 0.56);
      ring.position.set(px, 0.14, pz);
      this.staticGroup.add(ring);
      this.jumpPadRings.push({ mesh: ring, baseY: 0.14, phase: jIdx * 1.1 });
    }

    // 4b. Interactive Biome Ground Hazards (3D readable telemetry rings)
    if (biomeHazards && biomeHazards.length > 0) {
      for (let hIdx = 0; hIdx < biomeHazards.length; hIdx++) {
        const hz = biomeHazards[hIdx];
        const colHex =
          hz.kind === 'magma_vent'
            ? 0xf97316
            : hz.kind === 'frost_vent'
              ? 0x38bdf8
              : hz.kind === 'toxic_puddle'
                ? 0x84cc16
                : hz.kind === 'plasma_arc'
                  ? 0xa855f7
                  : hz.kind === 'tidal_surge'
                    ? 0x06b6d4
                    : 0xfbbf24;
        const hzMat = new THREE.MeshBasicMaterial({
          color: colHex,
          transparent: true,
          opacity: 0.56,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const hzMesh = new THREE.Mesh(this.flatRingGeo, hzMat);
        const rad = Math.max(0.55, hz.radius * WORLD_SCALE);
        hzMesh.scale.set(rad, 1, rad);
        hzMesh.position.set(hz.x * WORLD_SCALE, 0.045, hz.y * WORLD_SCALE);
        this.staticGroup.add(hzMesh);
        this.hazardRings.push({ mesh: hzMesh, kind: hz.kind, phase: hIdx * 0.9 });
      }
    }

    // 5. Electric Grids
    for (const eg of map.electricGrids) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.2,
        roughness: 0.35,
        metalness: 0.7,
      });
      const m = new THREE.Mesh(this.unitBox, mat);
      m.scale.set(0.88, 0.06, 0.88);
      m.position.set(eg.x * WORLD_SCALE, 0.03, eg.y * WORLD_SCALE);
      this.staticGroup.add(m);
      this.electricMeshes.set(eg.col * 1000 + eg.row, m);
    }

    // 6. Moving Platforms
    const platMat = new THREE.MeshStandardMaterial({
      map: this.sharedTex.steelPlate,
      color: 0xf59e0b,
      roughness: 0.45,
      metalness: 0.65,
    });
    for (const mp of map.movingPlatforms) {
      const m = new THREE.Mesh(this.unitBox, platMat);
      m.scale.set(mp.w * WORLD_SCALE, 0.22, mp.h * WORLD_SCALE);
      m.position.set(mp.x * WORLD_SCALE, 0.0, mp.y * WORLD_SCALE);
      m.castShadow = true;
      m.receiveShadow = true;
      this.staticGroup.add(m);
      this.platformMeshes.set(mp.id, m);
    }

    // 7. Multi-part biome props (trees, crystals, lamps, radar dishes, lighthouses)
    for (const prop of map.props) {
      const px = prop.x * WORLD_SCALE;
      const pz = prop.y * WORLD_SCALE;
      if (prop.kind === 'tree_sway' || prop.kind === 'bush') {
        const g = new THREE.Group();
        g.position.set(px, 0, pz);
        if (prop.kind === 'tree_sway') {
          const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.94, metalness: 0.02 });
          const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.065, 0.145, 0.82, 12),
            trunkMat
          );
          trunk.position.y = 0.41;
          trunk.castShadow = true;
          g.add(trunk);

          const foliageBase =
            map.biome === 'glacier'
              ? 0x3b6e6c
              : map.biome === 'desert' || map.biome === 'highway'
                ? 0x4d7c0f
                : 0x226b2a;
          const darkFoliage = new THREE.MeshStandardMaterial({ color: foliageBase, roughness: 0.86, metalness: 0.02 });
          const litFoliage = new THREE.MeshStandardMaterial({
            color: new THREE.Color(foliageBase).offsetHSL(0.015, 0.04, 0.09),
            roughness: 0.82,
            metalness: 0.02,
          });
          // Organic multi-cluster canopy (no rigid pointy cones!)
          const puffs: [number, number, number, number, number][] = [
            [0, 1.05, 0, 0.56, 0.44],
            [-0.24, 0.92, 0.18, 0.36, 0.32],
            [0.24, 0.94, -0.14, 0.38, 0.34],
            [0.06, 1.38, 0.04, 0.38, 0.34],
            [-0.14, 1.24, -0.16, 0.3, 0.28],
          ];
          puffs.forEach(([oxP, oyP, ozP, rxP, ryP], idx) => {
            const p = new THREE.Mesh(this.unitSphere, idx % 2 === 0 ? darkFoliage : litFoliage);
            p.scale.set(rxP * 1.85, ryP * 1.7, rxP * 1.78);
            p.position.set(oxP, oyP, ozP);
            p.castShadow = true;
            p.receiveShadow = true;
            g.add(p);
          });
          const sVar = 0.88 + ((prop.id * 37) % 24) / 100;
          g.scale.setScalar(sVar);
          g.rotation.y = (prop.id * 1.7) % (Math.PI * 2);
          this.propSwayList.push({ obj: g, phase: prop.id * 1.1, mode: 'sway' });
        } else {
          const bCol = map.biome === 'desert' ? 0x65a30d : map.biome === 'glacier' ? 0x4b7f82 : 0x2e7d32;
          const bMat = new THREE.MeshStandardMaterial({ color: bCol, roughness: 0.9, metalness: 0.02 });
          for (const [bx, by, bz, sx, sy] of [
            [0, 0.2, 0, 0.54, 0.38],
            [-0.2, 0.15, 0.12, 0.38, 0.28],
            [0.22, 0.14, -0.1, 0.36, 0.26],
          ] as [number, number, number, number, number][]) {
            const puff = new THREE.Mesh(this.unitSphere, bMat);
            puff.scale.set(sx, sy, sx * 0.95);
            puff.position.set(bx, by, bz);
            puff.castShadow = true;
            puff.receiveShadow = true;
            g.add(puff);
          }
        }
        this.staticGroup.add(g);
      } else if (prop.kind === 'crystal') {
        const cg = new THREE.Group();
        cg.position.set(px, 0, pz);
        const cMat = new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 1.05,
          roughness: 0.08,
          metalness: 0.25,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
        });
        for (const [cxO, cyO, czO, scY, rotZ, rotX] of [
          [0, 0.54, 0, 1.95, 0.08, 0.06],
          [-0.2, 0.32, 0.14, 1.15, 0.38, 0.2],
          [0.18, 0.28, -0.14, 1.0, -0.32, -0.18],
        ] as [number, number, number, number, number, number][]) {
          const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), cMat);
          prism.scale.set(0.75, scY, 0.75);
          prism.position.set(cxO, cyO, czO);
          prism.rotation.set(rotX, prop.id * 0.9, rotZ);
          prism.castShadow = true;
          cg.add(prism);
        }
        this.staticGroup.add(cg);
      } else if (prop.kind === 'lamp') {
        const lg = new THREE.Group();
        lg.position.set(px, 0, pz);
        const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.72 });
        const plinth = new THREE.Mesh(this.unitCyl, steelMat);
        plinth.scale.set(0.24, 0.14, 0.24);
        plinth.position.y = 0.07;
        lg.add(plinth);

        const pole = new THREE.Mesh(this.unitCyl, steelMat);
        pole.scale.set(0.08, 1.55, 0.08);
        pole.position.y = 0.82;
        pole.castShadow = true;
        lg.add(pole);

        const arm = new THREE.Mesh(this.unitBox, steelMat);
        arm.scale.set(0.36, 0.07, 0.09);
        arm.position.set(0.14, 1.58, 0);
        arm.rotation.z = 0.18;
        lg.add(arm);

        const hood = new THREE.Mesh(this.unitBox, steelMat);
        hood.scale.set(0.26, 0.1, 0.2);
        hood.position.set(0.28, 1.62, 0);
        lg.add(hood);

        const bulb = new THREE.Mesh(
          this.unitSphere,
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xfbbf24,
            emissiveIntensity: 2.6,
          })
        );
        bulb.scale.set(0.18, 0.1, 0.16);
        bulb.position.set(0.28, 1.55, 0);
        lg.add(bulb);
        this.staticGroup.add(lg);
        this.lampPositions.push(new THREE.Vector3(px + 0.25, 1.65, pz));
      } else if (prop.kind === 'lighthouse') {
        const tower = new THREE.Mesh(
          new THREE.CylinderGeometry(0.35, 0.58, 2.4, 10),
          new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 })
        );
        tower.position.set(px, 1.2, pz);
        tower.castShadow = true;
        this.staticGroup.add(tower);
        const cap = new THREE.Mesh(
          this.unitSphere,
          new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 2.5 })
        );
        cap.scale.setScalar(0.45);
        cap.position.set(px, 2.5, pz);
        this.staticGroup.add(cap);
        this.lampPositions.push(new THREE.Vector3(px, 2.5, pz));
      } else if (prop.kind === 'radar_dish') {
        const base = new THREE.Mesh(
          this.unitCyl,
          new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.6 })
        );
        base.scale.set(0.48, 0.7, 0.48);
        base.position.set(px, 0.35, pz);
        base.castShadow = true;
        this.staticGroup.add(base);
        const dish = new THREE.Mesh(
          new THREE.ConeGeometry(0.55, 0.3, 12, 1, true),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.5, side: THREE.DoubleSide })
        );
        dish.position.set(px, 0.9, pz);
        dish.rotation.x = Math.PI * 0.65;
        this.staticGroup.add(dish);
        this.propSwayList.push({ obj: dish, phase: prop.id, mode: 'spin' });
      }
    }

    // 8. Sector Extraction Portal
    if (map.portal) {
      const pg = new THREE.Group();
      pg.position.set(map.portal.x * WORLD_SCALE, 0.08, map.portal.y * WORLD_SCALE);
      const outer = new THREE.Mesh(
        new THREE.TorusGeometry(0.78, 0.1, 10, 28),
        new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x06b6d4,
          emissiveIntensity: 2.2,
          roughness: 0.2,
        })
      );
      outer.rotation.x = Math.PI / 2;
      pg.add(outer);
      const inner = new THREE.Mesh(
        this.unitCyl,
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
      );
      inner.scale.set(1.25, 0.06, 1.25);
      pg.add(inner);
      pg.visible = map.portal.active;
      this.staticGroup.add(pg);
      this.portalGroup = pg;
    }

    // 9. Target Dummies
    for (const tg of map.targets) {
      const g = new THREE.Group();
      g.position.set(tg.x * WORLD_SCALE, 0, tg.y * WORLD_SCALE);
      const post = new THREE.Mesh(
        this.unitCyl,
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6, metalness: 0.5 })
      );
      post.scale.set(0.16, 0.65, 0.16);
      post.position.y = 0.32;
      g.add(post);
      const disc = new THREE.Mesh(
        this.unitCyl,
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.5, roughness: 0.4 })
      );
      disc.scale.set(0.68, 0.14, 0.68);
      disc.position.y = 0.72;
      disc.rotation.x = Math.PI / 2;
      g.add(disc);
      this.staticGroup.add(g);
      this.targetMeshes.set(tg.id, g);
    }

    // 10. Forward Operating Base (FOB) 3D Compound
    for (const bs of map.bases ?? []) {
      if (bs.kind !== 'fob') continue;
      const fx = bs.x * WORLD_SCALE;
      const fz = bs.y * WORLD_SCALE;
      const fr = Math.max(1.5, bs.radius * WORLD_SCALE);
      const fg = new THREE.Group();
      fg.position.set(fx, 0, fz);

      const padMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.35 });
      const pad = new THREE.Mesh(this.unitCyl, padMat);
      pad.scale.set(fr * 1.45, 0.08, fr * 1.45);
      pad.position.y = 0.04;
      pad.receiveShadow = true;
      fg.add(pad);

      const ring = new THREE.Mesh(
        this.flatRingGeo,
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false })
      );
      ring.scale.set(fr, 1, fr);
      ring.position.y = 0.05;
      fg.add(ring);

      const pylonMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.65 });
      const lampMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.9 });
      for (let pi = 0; pi < 4; pi++) {
        const ang = Math.PI * 0.25 + pi * Math.PI * 0.5;
        const px2 = Math.cos(ang) * fr * 0.86;
        const pz2 = Math.sin(ang) * fr * 0.86;
        const pylon = new THREE.Mesh(this.unitBox, pylonMat);
        pylon.scale.set(0.22, 0.52, 0.22);
        pylon.position.set(px2, 0.26, pz2);
        pylon.castShadow = true;
        fg.add(pylon);
        const cap = new THREE.Mesh(this.unitBox, lampMat);
        cap.scale.set(0.16, 0.09, 0.16);
        cap.position.set(px2, 0.55, pz2);
        fg.add(cap);
      }

      const mast = new THREE.Mesh(this.unitCyl, pylonMat);
      mast.scale.set(0.14, 1.3, 0.14);
      mast.position.set(-fr * 0.55, 0.65, -fr * 0.55);
      mast.castShadow = true;
      fg.add(mast);
      const dish = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.18, 10, 1, true),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.5, side: THREE.DoubleSide })
      );
      dish.position.set(-fr * 0.55, 1.36, -fr * 0.55);
      dish.rotation.x = Math.PI * 0.62;
      fg.add(dish);
      this.propSwayList.push({ obj: dish, phase: 1.7, mode: 'spin' });
      this.lampPositions.push(new THREE.Vector3(fx, 1.2, fz));
      this.staticGroup.add(fg);
    }
  }

  private buildTerrainDetailAndRuins(
    map: SectorMap,
    cx: number,
    cz: number,
    arenaW: number,
    arenaH: number,
    isLava: boolean,
    bunkerNormalMap: THREE.Texture
  ): void {
    let seed = (map.sector * 2903 + 7717) >>> 0;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const biome = map.biome;
    const halfW = arenaW * 0.5;
    const halfH = arenaH * 0.5;
    const safeClearX = halfW + 1.8;
    const safeClearZ = halfH + 1.8;

    // Helper to pick a grounded point outside the playable arena ring
    const sampleOuterPoint = (minPad: number, maxPad: number): [number, number] => {
      const side = Math.floor(rng() * 4);
      const t = (rng() - 0.5) * 2;
      const pad = minPad + rng() * (maxPad - minPad);
      if (side === 0) return [cx + t * (halfW + maxPad * 0.85), cz - halfH - pad];
      if (side === 1) return [cx + t * (halfW + maxPad * 0.85), cz + halfH + pad];
      if (side === 2) return [cx - halfW - pad, cz + t * (halfH + maxPad * 0.85)];
      return [cx + halfW + pad, cz + t * (halfH + maxPad * 0.85)];
    };

    // A. Living wind-swaying grass / scrub / crystal tufts (single InstancedMesh with vertex wind shader!)
    const tuftGeo = (() => {
      // Crossed triple-blade tuft pivoted at ground y=0
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      let vOff = 0;
      for (let b = 0; b < 3; b++) {
        const ang = (b / 3) * Math.PI + (b === 1 ? 0.12 : -0.08);
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const bw = 0.22;
        const bh = 0.48 + (b % 2) * 0.12;
        const lean = 0.08 * (b === 2 ? -1 : 1);
        positions.push(
          -ca * bw, 0, -sa * bw,
          ca * bw, 0, sa * bw,
          -ca * bw * 0.35 + sa * lean, bh, -sa * bw * 0.35 - ca * lean,
          ca * bw * 0.35 + sa * lean, bh, sa * bw * 0.35 - ca * lean
        );
        uvs.push(0, 0, 1, 0, 0.25, 1, 0.75, 1);
        indices.push(vOff, vOff + 1, vOff + 2, vOff + 1, vOff + 3, vOff + 2);
        vOff += 4;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    })();

    const vegUniforms = { uTime: { value: 0 } };
    this.vegetationShaderUniforms = vegUniforms;
    const tuftBaseColor =
      biome === 'glacier'
        ? 0x67a8b5
        : biome === 'desert' || biome === 'highway'
          ? 0x8a9a3b
          : biome === 'volcano' || biome === 'foundry'
            ? 0x4b4237
            : biome === 'coast'
              ? 0x3f8f5c
              : 0x388e3c;
    const tuftMat = new THREE.MeshStandardMaterial({
      color: tuftBaseColor,
      roughness: 0.88,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    tuftMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = vegUniforms.uTime;
      shader.vertexShader =
        'uniform float uTime;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          float tipWeight = smoothstep(0.05, 0.55, position.y);
          float phase = 0.0;
          #ifdef USE_INSTANCING
            phase = instanceMatrix[3][0] * 0.75 + instanceMatrix[3][2] * 0.65;
          #endif
          float gust = sin(uTime * 2.1 + phase) * 0.12 + sin(uTime * 3.7 + phase * 1.4) * 0.04;
          transformed.x += gust * tipWeight;
          transformed.z += cos(uTime * 1.65 + phase * 0.9) * 0.06 * tipWeight;
          `
        );
    };

    const tuftCount = this.quality === 'low' ? 95 : this.quality === 'medium' ? 165 : 240;
    const tuftInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
    let tuftIdx = 0;
    // Scatter soft swaying tufts around playable margins & open outer ground (skip water/lava pits)
    const maxAttempts = tuftCount * 3;
    for (let att = 0; att < maxAttempts && tuftIdx < tuftCount; att++) {
      let wx = 0;
      let wz = 0;
      let inArenaMargin = false;
      if (att < tuftCount * 0.32 && map.tiles.length > 0) {
        // Subtle perimeter tufts tucked along outer tile edges of floor/elevated zones
        const r = Math.floor(rng() * map.tiles.length);
        const row = map.tiles[r];
        if (!row || row.length === 0) continue;
        const c = Math.floor(rng() * row.length);
        const tile = row[c];
        if (tile !== 'floor' && tile !== 'elevated') continue;
        const onEdge =
          r <= 1 ||
          c <= 1 ||
          r >= map.tiles.length - 2 ||
          c >= row.length - 2 ||
          row[c - 1] === 'bunker' ||
          row[c + 1] === 'bunker' ||
          map.tiles[r - 1]?.[c] === 'bunker' ||
          map.tiles[r + 1]?.[c] === 'bunker';
        if (!onEdge) continue;
        wx = (map.offsetX + (c + 0.15 + rng() * 0.7) * 40) * WORLD_SCALE;
        wz = (map.offsetY + (r + 0.15 + rng() * 0.7) * 40) * WORLD_SCALE;
        inArenaMargin = true;
      } else {
        [wx, wz] = sampleOuterPoint(2.2, 22);
      }
      if (!inArenaMargin && Math.abs(wx - cx) < safeClearX && Math.abs(wz - cz) < safeClearZ) {
        continue;
      }
      const sc = inArenaMargin ? 0.55 + rng() * 0.38 : 0.78 + rng() * 0.95;
      const yPos = inArenaMargin ? 0.01 : -0.34;
      this._vecA.set(wx, yPos, wz);
      this._quat.setFromEuler(new THREE.Euler(0, rng() * Math.PI * 2, 0));
      this._vecB.set(sc * (0.9 + rng() * 0.35), sc * (0.85 + rng() * 0.55), sc * (0.9 + rng() * 0.35));
      this._mat4.compose(this._vecA, this._quat, this._vecB);
      tuftInst.setMatrixAt(tuftIdx, this._mat4);
      const bright = 0.78 + rng() * 0.42;
      this._color.setRGB(bright * (0.92 + rng() * 0.14), bright, bright * (0.88 + rng() * 0.16));
      tuftInst.setColorAt(tuftIdx, this._color);
      tuftIdx++;
    }
    tuftInst.count = tuftIdx;
    tuftInst.instanceMatrix.needsUpdate = true;
    if (tuftInst.instanceColor) tuftInst.instanceColor.needsUpdate = true;
    tuftInst.computeBoundingSphere();
    this.staticGroup.add(tuftInst);

    // B. Organic ground scatter: smooth displaced boulders & biome accent clusters
    const scatterGeo = new THREE.DodecahedronGeometry(0.45, 1);
    const spPos = scatterGeo.attributes.position;
    for (let i = 0; i < spPos.count; i++) {
      const x = spPos.getX(i);
      const y = spPos.getY(i);
      const z = spPos.getZ(i);
      const n = 0.8 + 0.25 * Math.sin(x * 5.2 + z * 3.8) + 0.14 * Math.cos(y * 6.4);
      spPos.setXYZ(i, x * n * 1.18, y * n * (y > 0 ? 0.72 : 0.4), z * n);
    }
    scatterGeo.computeVertexNormals();
    const rockHex =
      biome === 'glacier'
        ? 0x94a3b8
        : biome === 'desert' || biome === 'highway'
          ? 0x9c7b57
          : biome === 'volcano' || biome === 'foundry'
            ? 0x3b3533
            : biome === 'forest'
              ? 0x5d675c
              : 0x64748b;
    const scatterMat = new THREE.MeshStandardMaterial({
      color: rockHex,
      roughness: 0.9,
      metalness: isLava ? 0.12 : 0.04,
    });
    const rockCount = this.quality === 'low' ? 38 : this.quality === 'medium' ? 68 : 96;
    const rockInst = new THREE.InstancedMesh(scatterGeo, scatterMat, rockCount);
    for (let i = 0; i < rockCount; i++) {
      const [wx, wz] = sampleOuterPoint(2.8, 24);
      const s = 0.55 + rng() * 1.65;
      this._vecA.set(wx, -0.34 + s * 0.1, wz);
      this._quat.setFromEuler(new THREE.Euler((rng() - 0.5) * 0.2, rng() * Math.PI * 2, (rng() - 0.5) * 0.2));
      this._vecB.set(s * (0.9 + rng() * 0.5), s * (0.65 + rng() * 0.55), s * (0.85 + rng() * 0.45));
      this._mat4.compose(this._vecA, this._quat, this._vecB);
      rockInst.setMatrixAt(i, this._mat4);
      const shade = 0.78 + rng() * 0.4;
      this._color.setRGB(shade, shade * 0.98, shade * 0.95);
      rockInst.setColorAt(i, this._color);
    }
    rockInst.instanceMatrix.needsUpdate = true;
    if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
    rockInst.computeBoundingSphere();
    this.staticGroup.add(rockInst);

    // C. Sculpted Ancient / Industrial Perimeter Ruins framing the battlefield
    const stoneColor =
      biome === 'glacier'
        ? 0x7c93a6
        : biome === 'desert' || biome === 'highway'
          ? 0xa88a68
          : biome === 'volcano' || biome === 'foundry'
            ? 0x3f3a3a
            : 0x646b68;
    const stoneMat = new THREE.MeshStandardMaterial({
      color: stoneColor,
      normalMap: bunkerNormalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.88,
      metalness: 0.08,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: biome === 'desert' ? 0x856a4e : biome === 'volcano' ? 0x573a2f : 0x3e4c59,
      roughness: 0.58,
      metalness: 0.48,
    });
    const mossHex = biome === 'glacier' ? 0xa5d8e6 : biome === 'desert' ? 0x848f48 : 0x36693a;
    const mossMat = new THREE.MeshStandardMaterial({
      color: mossHex,
      roughness: 0.95,
      metalness: 0.0,
    });

    const ruinClusters = this.quality === 'low' ? 6 : this.quality === 'medium' ? 10 : 14;
    for (let i = 0; i < ruinClusters; i++) {
      const [rx, rz] = sampleOuterPoint(4.8, 17.5);
      const rg = new THREE.Group();
      rg.position.set(rx, -0.34, rz);
      rg.rotation.y = rng() * Math.PI * 2;
      const variant = i % 3;

      if (variant === 0) {
        // Broken twin pillars + mossy lintel arch
        const pGeoL = new THREE.BoxGeometry(0.68, 2.5 + rng() * 1.1, 0.68);
        const pGeoR = new THREE.BoxGeometry(0.68, 1.9 + rng() * 0.9, 0.68);
        const pL = new THREE.Mesh(pGeoL, stoneMat);
        pL.position.set(-1.15, (pGeoL.parameters.height) * 0.5, 0);
        pL.castShadow = !this.isSoftwareGl && this.quality !== 'low';
        pL.receiveShadow = true;
        rg.add(pL);
        const pR = new THREE.Mesh(pGeoR, stoneMat);
        pR.position.set(1.15, (pGeoR.parameters.height) * 0.5, 0);
        pR.castShadow = !this.isSoftwareGl && this.quality !== 'low';
        pR.receiveShadow = true;
        rg.add(pR);

        // Plinth bases
        const plinthGeo = new THREE.BoxGeometry(0.95, 0.28, 0.95);
        for (const pxOff of [-1.15, 1.15]) {
          const pl = new THREE.Mesh(plinthGeo, trimMat);
          pl.position.set(pxOff, 0.14, 0);
          pl.receiveShadow = true;
          rg.add(pl);
        }

        // Weathered top beam slightly tilted
        const beamGeo = new THREE.BoxGeometry(3.15, 0.44, 0.78);
        const beam = new THREE.Mesh(beamGeo, stoneMat);
        beam.position.set(0, Math.min(pGeoL.parameters.height, pGeoR.parameters.height) + 0.14, 0);
        beam.rotation.z = (pGeoL.parameters.height - pGeoR.parameters.height) * -0.18;
        beam.castShadow = !this.isSoftwareGl && this.quality !== 'low';
        beam.receiveShadow = true;
        rg.add(beam);

        // Moss cap patch
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.65), mossMat);
        cap.position.set(-0.35, beam.position.y + 0.24, 0);
        rg.add(cap);
      } else if (variant === 1) {
        // Crumbled bunker wall corner + leaning steel girder
        const w1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.45 + rng() * 0.7, 0.52), stoneMat);
        w1.position.set(0, 0.72, 0);
        w1.castShadow = !this.isSoftwareGl && this.quality !== 'low';
        w1.receiveShadow = true;
        rg.add(w1);

        const w2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.1, 2.0), stoneMat);
        w2.position.set(-1.14, 0.55, 0.75);
        w2.receiveShadow = true;
        rg.add(w2);

        const girder = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.16), trimMat);
        girder.position.set(0.65, 1.05, 0.55);
        girder.rotation.set(0.32, 0.25, -0.35);
        rg.add(girder);
      } else {
        // Fallen monolith slab + rubble mound
        const slab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 1.15), stoneMat);
        slab.position.set(0, 0.34, 0);
        slab.rotation.set(0.12, 0.15, 0.24);
        slab.castShadow = !this.isSoftwareGl && this.quality !== 'low';
        slab.receiveShadow = true;
        rg.add(slab);

        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.65, 0.62), stoneMat);
        pillar.position.set(-1.2, 0.82, -0.45);
        pillar.rotation.z = -0.14;
        pillar.receiveShadow = true;
        rg.add(pillar);

        const patch = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.85), mossMat);
        patch.position.set(0.25, 0.58, 0.08);
        patch.rotation.z = 0.22;
        rg.add(patch);
      }

      // Surround ruin base with small grounded debris stones
      for (let d = 0; d < 3; d++) {
        const sMesh = new THREE.Mesh(scatterGeo, stoneMat);
        const sc = 0.38 + rng() * 0.45;
        sMesh.scale.set(sc * 1.2, sc * 0.65, sc);
        sMesh.position.set((rng() - 0.5) * 3.4, sc * 0.15, (rng() - 0.5) * 2.4);
        sMesh.rotation.y = rng() * Math.PI * 2;
        rg.add(sMesh);
      }

      const rScale = 0.85 + rng() * 0.5;
      rg.scale.setScalar(rScale);
      this.staticGroup.add(rg);
    }

    // D. Perimeter wildflower / glowing spore accents for forest & glacier biomes
    if (biome === 'forest' || biome === 'coast' || biome === 'glacier') {
      const accentGeo = new THREE.DodecahedronGeometry(0.12, 0);
      const accentMat = new THREE.MeshStandardMaterial({
        color: biome === 'glacier' ? 0xbae6fd : biome === 'coast' ? 0xfef08a : 0xfbbf24,
        emissive: biome === 'glacier' ? 0x38bdf8 : biome === 'coast' ? 0xf59e0b : 0xf59e0b,
        emissiveIntensity: biome === 'glacier' ? 0.55 : 0.28,
        roughness: 0.4,
        metalness: 0.1,
      });
      const accCount = this.quality === 'low' ? 28 : 56;
      const accInst = new THREE.InstancedMesh(accentGeo, accentMat, accCount);
      for (let i = 0; i < accCount; i++) {
        const [wx, wz] = sampleOuterPoint(2.5, 19);
        const s = 0.75 + rng() * 1.1;
        this._vecA.set(wx, -0.22 + rng() * 0.12, wz);
        this._quat.setFromEuler(new THREE.Euler(0, rng() * Math.PI * 2, 0));
        this._vecB.set(s, s * 0.85, s);
        this._mat4.compose(this._vecA, this._quat, this._vecB);
        accInst.setMatrixAt(i, this._mat4);
        if (biome !== 'glacier') {
          const pick = rng();
          if (pick < 0.35) this._color.setHex(0xfef08a);
          else if (pick < 0.68) this._color.setHex(0xfb7185);
          else this._color.setHex(0xe0f2fe);
          accInst.setColorAt(i, this._color);
        }
      }
      accInst.instanceMatrix.needsUpdate = true;
      if (accInst.instanceColor) accInst.instanceColor.needsUpdate = true;
      accInst.computeBoundingSphere();
      this.staticGroup.add(accInst);
    }
  }

  private addTrauma(
    amount: number,
    dirX = 0,
    dirZ = 0,
    flashBoost = 0,
    bloomBoost = 0,
    flashHex = 0xff9f43
  ): void {
    this.shakeIntensity = Math.min(1.0, this.shakeIntensity + amount);
    if (dirX !== 0 || dirZ !== 0) {
      this.recoilKickX = THREE.MathUtils.clamp(this.recoilKickX + dirX, -0.85, 0.85);
      this.recoilKickZ = THREE.MathUtils.clamp(this.recoilKickZ + dirZ, -0.85, 0.85);
    }
    if (flashBoost > 0) {
      this.ambientFlash = Math.min(1.0, this.ambientFlash + flashBoost);
      this.flashColorHex = flashHex;
    }
    if (bloomBoost > 0) {
      this.bloomPulse = Math.min(0.62, Math.max(this.bloomPulse, bloomBoost));
    }
  }

  private spawnExplosion3D(evt: Render3DEffectEvent): void {
    const wx = evt.x * WORLD_SCALE;
    const wz = evt.y * WORLD_SCALE;
    const wy = Math.max(0.15, evt.z * WORLD_SCALE + 0.15);
    const big = Boolean(evt.big || evt.radius >= 68);
    const scale = Math.max(0.55, Math.min(2.6, evt.radius * WORLD_SCALE * 0.9));
    this._color.set(evt.color || '#FF8C42');
    const accentHex = this._color.getHex();

    // Trauma-based camera shake, dynamic flash wash & HDR bloom pulse
    const dx = this.camTarget.x - wx;
    const dz = this.camTarget.z - wz;
    const dist = Math.hypot(dx, dz);
    const prox = Math.max(0.35, Math.min(1.0, 1.15 - dist / 28));
    const dirScale = (big ? 0.38 : 0.16) * prox / Math.max(1, dist);
    this.addTrauma(
      (big ? 0.72 : 0.36) * prox,
      dx * dirScale,
      dz * dirScale,
      (big ? 0.58 : 0.24) * prox,
      big ? 0.52 : 0.26,
      accentHex
    );

    // Flash transient PointLight
    for (const bl of this.blastLights) {
      if (bl.life <= 0) {
        bl.light.color.setHex(accentHex);
        bl.light.position.set(wx, wy + 1.25, wz);
        bl.peakIntensity = big ? 36 : 20;
        bl.maxLife = big ? 0.62 : 0.36;
        bl.life = bl.maxLife;
        break;
      }
    }

    // 1. White-hot additive core flash + layered billowing fireball orbs (ZERO allocations!)
    this.spawnEmber3D(
      'fireball',
      wx,
      wy + 0.28 * scale,
      wz,
      0,
      0.55,
      0,
      0.65 * scale,
      2.45 * scale,
      big ? 0.32 : 0.22,
      0xffffff,
      0xffb703,
      big ? 3.2 : 2.5
    );
    const fireCount = big ? 9 : 5;
    for (let i = 0; i < fireCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.8 + Math.random() * 2.6) * scale;
      this.spawnEmber3D(
        'fireball',
        wx + (Math.random() - 0.5) * 0.55 * scale,
        wy + (0.1 + Math.random() * 0.38) * scale,
        wz + (Math.random() - 0.5) * 0.55 * scale,
        Math.cos(ang) * spd,
        1.5 + Math.random() * 2.8,
        Math.sin(ang) * spd,
        0.42 * scale,
        (1.65 + Math.random() * 0.75) * scale,
        0.28 + Math.random() * 0.26,
        i % 2 === 0 ? 0xfef08a : 0xff9f1c,
        i % 3 === 0 ? accentHex : 0xdc2626,
        1.85 + Math.random() * 0.9
      );
    }

    // 2. Rising glowing hot embers bursting outward with buoyancy/drag
    const emberCount = this.quality === 'low' ? (big ? 8 : 4) : big ? 20 : 10;
    for (let i = 0; i < emberCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (big ? 3.2 : 2.2) + Math.random() * (big ? 6.4 : 4.2);
      this.spawnEmber3D(
        'ember',
        wx + (Math.random() - 0.5) * 0.35 * scale,
        wy + 0.18,
        wz + (Math.random() - 0.5) * 0.35 * scale,
        Math.cos(ang) * spd,
        3.0 + Math.random() * (big ? 5.6 : 3.8),
        Math.sin(ang) * spd,
        0.16 * scale,
        0.04 * scale,
        0.55 + Math.random() * 0.55,
        0xfef08a,
        i % 2 === 0 ? 0xf97316 : accentHex,
        2.3
      );
    }

    // 3. Sharp bright directional spark needles flying out of blast core
    const blastSparks = this.quality === 'low' ? (big ? 6 : 3) : big ? 16 : 8;
    for (let i = 0; i < blastSparks; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (big ? 6.5 : 4.8) + Math.random() * (big ? 9.5 : 6.4);
      this.spawnSpark3D(
        'ricochet',
        wx,
        wy + 0.22,
        wz,
        Math.cos(ang) * spd,
        2.6 + Math.random() * (big ? 6.2 : 4.2),
        Math.sin(ang) * spd,
        0.3 + Math.random() * 0.26,
        big ? 0.056 : 0.042,
        i % 3 === 0 ? 0xffffff : i % 2 === 0 ? 0xfde047 : 0xfb923c
      );
    }

    // 4. Rising billowing instanced smoke puffs
    const smokeCount = big ? 9 : 5;
    for (let i = 0; i < smokeCount; i++) {
      this.spawnSmokePuff3D(
        wx + (Math.random() - 0.5) * 0.78 * scale,
        wy + 0.22,
        wz + (Math.random() - 0.5) * 0.78 * scale,
        (Math.random() - 0.5) * 1.65,
        1.9 + Math.random() * 2.1,
        (Math.random() - 0.5) * 1.65,
        0.42 * scale,
        1.8 * scale,
        0.82 + Math.random() * 0.55,
        i % 3 === 0 ? 0x475569 : i % 2 === 0 ? 0x334155 : 0x1e293b
      );
    }

    // 5. Tumbling hot metallic shrapnel + volumetric earth/terrain debris (ZERO allocations!)
    const biomeDustHex =
      this.currentBiome === 'desert' || this.currentBiome === 'highway'
        ? 0xc29b6a
        : this.currentBiome === 'glacier'
          ? 0xdbeafe
          : this.currentBiome === 'forest'
            ? 0x5c4f3d
            : this.currentBiome === 'coast'
              ? 0xb8a378
              : this.currentBiome === 'volcano' || this.currentBiome === 'foundry'
                ? 0x44403c
                : 0x475569;
    const debrisCount = this.quality === 'low' ? (big ? 10 : 5) : big ? 24 : 12;
    for (let i = 0; i < debrisCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.8 + Math.random() * (big ? 7.8 : 5.2);
      const isTerrainChunk = i % 3 === 1;
      this.spawnDebris3D(
        wx + (Math.random() - 0.5) * 0.35 * scale,
        wy + 0.18,
        wz + (Math.random() - 0.5) * 0.35 * scale,
        Math.cos(ang) * spd,
        3.6 + Math.random() * (big ? 6.4 : 4.4),
        Math.sin(ang) * spd,
        (isTerrainChunk ? 0.16 + Math.random() * 0.14 : 0.11 + Math.random() * 0.1) * scale,
        0.58 + Math.random() * 0.55,
        !isTerrainChunk && i % 2 === 0,
        isTerrainChunk ? biomeDustHex : undefined,
        big && i % 4 === 0
      );
    }

    // 5b. Sheared twisted armor plates spinning outward from blast core
    const plateCount = this.quality === 'low' ? (big ? 5 : 2) : big ? 13 : 6;
    for (let i = 0; i < plateCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * (big ? 7.2 : 4.8);
      const sz = (0.18 + Math.random() * 0.22) * Math.min(1.8, scale);
      this.spawnShrapnelPlate3D(
        wx + (Math.random() - 0.5) * 0.4 * scale,
        wy + 0.24,
        wz + (Math.random() - 0.5) * 0.4 * scale,
        Math.cos(ang) * spd,
        3.4 + Math.random() * (big ? 6.2 : 4.0),
        Math.sin(ang) * spd,
        sz * (1.0 + Math.random() * 0.55),
        sz,
        sz * (0.75 + Math.random() * 0.45),
        1.1 + Math.random() * 1.4,
        i % 3 === 0,
        i % 2 === 0 ? accentHex : 0x64748b
      );
    }

    // 6. Volumetric expanding ground shockwave skirt (radial billowing dust/ash wave rolling outward)
    const skirtCount = this.quality === 'low' ? (big ? 6 : 4) : big ? 12 : 7;
    const skirtSpeed = (big ? 3.8 : 2.5) * Math.min(1.5, scale);
    for (let i = 0; i < skirtCount; i++) {
      const ang = (Math.PI * 2 * i) / skirtCount + (Math.random() - 0.5) * 0.25;
      this.spawnSmokePuff3D(
        wx + Math.cos(ang) * 0.35 * scale,
        0.18,
        wz + Math.sin(ang) * 0.35 * scale,
        Math.cos(ang) * skirtSpeed,
        0.45 + Math.random() * 0.65,
        Math.sin(ang) * skirtSpeed,
        0.34 * scale,
        1.15 * scale,
        big ? 0.68 : 0.48,
        biomeDustHex
      );
    }

    // 7. Triple pooled flat ground shockwave rings (crisp inner white-gold + wide colored + outer terrain wave)
    this.spawnShockwave3D(
      wx,
      0.11,
      wz,
      0.24,
      Math.max(1.5, evt.radius * WORLD_SCALE * 0.92),
      big ? 0.28 : 0.2,
      0xfef9c3,
      0.95
    );
    this.spawnShockwave3D(
      wx,
      0.08,
      wz,
      0.32,
      Math.max(2.1, evt.radius * WORLD_SCALE * 1.38),
      big ? 0.52 : 0.36,
      accentHex,
      big ? 0.92 : 0.78
    );
    this.spawnShockwave3D(
      wx,
      0.05,
      wz,
      0.42,
      Math.max(2.8, evt.radius * WORLD_SCALE * 1.78),
      big ? 0.68 : 0.46,
      biomeDustHex,
      big ? 0.52 : 0.38
    );

    // Persistent 3D relief ground crater (scorched center + raised rubble rim)
    if (evt.crater || big) {
      const craterWrap = new THREE.Group();
      const r = Math.max(0.85, Math.min(2.1, evt.radius * WORLD_SCALE * 0.78));
      craterWrap.position.set(wx, 0.02 + (this.craterGroup.children.length % 10) * 0.001, wz);

      const scorch = new THREE.Mesh(
        this.unitPlane,
        new THREE.MeshBasicMaterial({
          map: this.sharedTex.contactShadow,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      );
      scorch.scale.set(r * 2.0, 1, r * 2.0);
      craterWrap.add(scorch);

      const rimMat = new THREE.MeshStandardMaterial({
        color: this.currentBiome === 'glacier' ? 0x64748b : this.currentBiome === 'desert' ? 0x7c5832 : 0x292524,
        roughness: 0.94,
        metalness: 0.06,
      });
      const rim = new THREE.Mesh(this.craterRimGeo, rimMat);
      rim.scale.set(r * 0.88, 0.68, r * 0.88);
      rim.position.y = 0.03;
      rim.castShadow = !this.isSoftwareGl && this.quality !== 'low';
      rim.receiveShadow = true;
      craterWrap.add(rim);

      this.craterGroup.add(craterWrap);
      // Persist battle craters throughout the entire wave (cleared on sector change)
      const maxCraters = this.quality === 'low' ? 36 : this.quality === 'medium' ? 60 : 84;
      if (this.craterGroup.children.length > maxCraters) {
        const old = this.craterGroup.children[0];
        this.craterGroup.remove(old);
        old.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) ((c as THREE.Mesh).material as THREE.Material).dispose();
        });
      }
    }
  }

  private resetRubble3D(): void {
    this._mat4.makeScale(0, 0, 0);
    for (let i = 0; i < MAX_RUBBLE_SHARDS; i++) {
      const sh = this.rubbleShards[i];
      sh.active = false;
      sh.settled = false;
      this.rubbleInst.setMatrixAt(i, this._mat4);
    }
    this.rubbleInst.instanceMatrix.needsUpdate = true;
    this.rubbleCursor = 0;
    this.rubbleDirty = false;
  }

  private spawnRubble3D(evt: Render3DEffectEvent, map: SectorMap): void {
    const kind = evt.rubbleMat ?? 'bunker';
    const theme = BIOME_THEMES[map.biome];
    const wx = evt.x * WORLD_SCALE;
    const wz = evt.y * WORLD_SCALE;
    const wy = Math.max(0.18, evt.z * WORLD_SCALE + 0.35);

    let count = 18;
    let speedMin = 2.6;
    let speedMax = 6.2;
    let liftMin = 3.5;
    let liftMax = 7.4;
    let sizeMin = 0.12;
    let sizeMax = 0.28;
    let bounce = 0.4;
    let lifeMin = 9;
    let lifeMax = 16;
    let palette: string[];
    let isPlank = false;

    if (kind === 'bunker') {
      count = 26;
      speedMin = 2.4;
      speedMax = 6.4;
      liftMin = 3.2;
      liftMax = 7.8;
      sizeMin = 0.15;
      sizeMax = 0.34;
      bounce = 0.34;
      palette = [theme.bunkerTop, theme.bunkerSide, '#64748B', '#475569'];
    } else if (kind === 'bunker_chip') {
      count = 5;
      speedMin = 1.8;
      speedMax = 4.2;
      liftMin = 2.2;
      liftMax = 4.8;
      sizeMin = 0.08;
      sizeMax = 0.16;
      bounce = 0.36;
      lifeMin = 2.5;
      lifeMax = 4.5;
      palette = [theme.bunkerTop, theme.bunkerSide, '#CBD5E1'];
    } else if (kind === 'wood_crate') {
      count = 16;
      speedMin = 2.2;
      speedMax = 5.4;
      liftMin = 3.0;
      liftMax = 6.2;
      sizeMin = 0.1;
      sizeMax = 0.22;
      bounce = 0.38;
      isPlank = true;
      palette = ['#92400E', '#B45309', '#78350F', '#D97706'];
    } else if (kind === 'steel_crate') {
      count = 16;
      speedMin = 2.6;
      speedMax = 6.2;
      liftMin = 3.2;
      liftMax = 6.8;
      sizeMin = 0.11;
      sizeMax = 0.24;
      bounce = 0.48;
      isPlank = true;
      palette = ['#475569', '#64748B', '#FACC15', '#1E293B'];
    } else if (kind === 'barrel') {
      count = 20;
      speedMin = 3.4;
      speedMax = 7.8;
      liftMin = 4.2;
      liftMax = 8.6;
      sizeMin = 0.1;
      sizeMax = 0.24;
      bounce = 0.46;
      palette = ['#B91C1C', '#EF4444', '#FACC15', '#F97316', '#27272A'];
    } else if (kind === 'boss') {
      count = 46;
      speedMin = 3.8;
      speedMax = 10.5;
      liftMin = 4.8;
      liftMax = 11.2;
      sizeMin = 0.16;
      sizeMax = 0.42;
      bounce = 0.46;
      lifeMin = 12;
      lifeMax = 18;
      palette = evt.colors && evt.colors.length > 0
        ? [...evt.colors, '#1B1F26', '#FACC15', '#F97316']
        : ['#9F1239', '#FB7185', '#F59E0B', '#1B1F26', '#F97316'];
    } else {
      // Enemy or player tank destruction: painted armor + dark rubber tracks + scorched core
      count = 24;
      speedMin = 3.0;
      speedMax = 7.4;
      liftMin = 3.8;
      liftMax = 8.5;
      sizeMin = 0.12;
      sizeMax = 0.28;
      bounce = 0.45;
      palette = evt.colors && evt.colors.length > 0
        ? [...evt.colors, '#1B1F26', '#334155', '#F97316']
        : ['#475569', '#1B1F26', '#F97316', '#94A3B8'];
    }

    const dirLen = Math.hypot(evt.dirX ?? 0, evt.dirY ?? 0);
    const hasDir = dirLen > 0.05;
    const bx = hasDir ? (evt.dirX ?? 0) / dirLen : 0;
    const bz = hasDir ? (evt.dirY ?? 0) / dirLen : 0;

    for (let i = 0; i < count; i++) {
      const idx = this.rubbleCursor;
      this.rubbleCursor = (this.rubbleCursor + 1) % MAX_RUBBLE_SHARDS;
      const sh = this.rubbleShards[idx];

      const angle = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      sh.active = true;
      sh.settled = false;
      sh.x = wx + (Math.random() - 0.5) * 0.45;
      sh.y = wy + (Math.random() - 0.2) * 0.45;
      sh.z = wz + (Math.random() - 0.5) * 0.45;
      sh.vx = Math.cos(angle) * spd + bx * 1.8;
      sh.vy = liftMin + Math.random() * (liftMax - liftMin);
      sh.vz = Math.sin(angle) * spd + bz * 1.8;
      sh.rx = Math.random() * Math.PI * 2;
      sh.ry = Math.random() * Math.PI * 2;
      sh.rz = Math.random() * Math.PI * 2;
      sh.wx = (Math.random() - 0.5) * 18;
      sh.wy = (Math.random() - 0.5) * 18;
      sh.wz = (Math.random() - 0.5) * 18;

      const base = sizeMin + Math.random() * (sizeMax - sizeMin);
      if (isPlank && Math.random() < 0.65) {
        sh.sx = base * 2.1;
        sh.sy = base * 0.42;
        sh.sz = base * 0.72;
      } else {
        sh.sx = base * (0.8 + Math.random() * 0.65);
        sh.sy = base * (0.65 + Math.random() * 0.65);
        sh.sz = base * (0.8 + Math.random() * 0.65);
      }

      sh.bounce = bounce * (0.8 + Math.random() * 0.35);
      sh.life = 0;
      sh.maxLife = lifeMin + Math.random() * (lifeMax - lifeMin);

      this._color.set(palette[Math.floor(Math.random() * palette.length)]);
      this.rubbleInst.setColorAt(idx, this._color);

      // Pair crate/bunker/tank destruction with flying sheared armor plates or wooden splinters!
      if ((isPlank || kind === 'tank' || kind === 'boss' || kind === 'barrel' || (kind === 'bunker' && i % 2 === 0)) && i < 16) {
        const pCol = palette[i % palette.length];
        this._colorB.set(pCol);
        this.spawnShrapnelPlate3D(
          sh.x,
          sh.y + 0.08,
          sh.z,
          sh.vx * 0.92,
          sh.vy * 0.95,
          sh.vz * 0.92,
          isPlank ? sh.sx * 1.15 : sh.sx * 1.05,
          isPlank ? 0.65 : 0.95,
          isPlank ? sh.sz * 0.72 : sh.sz * 0.9,
          2.2 + Math.random() * 2.2,
          kind === 'barrel' && i % 3 === 0,
          this._colorB.getHex()
        );
      }
    }
    if (this.rubbleInst.instanceColor) {
      this.rubbleInst.instanceColor.needsUpdate = true;
    }
    this.rubbleDirty = true;
  }

  private spawnShrapnelPlate3D(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    sx: number,
    sy: number,
    sz: number,
    maxLife: number,
    hot: boolean,
    tintHex: number
  ): void {
    const idx = this.shrapnelCursor;
    this.shrapnelCursor = (this.shrapnelCursor + 1) % MAX_SHRAPNEL;
    const sp = this.shrapnelPool[idx];
    sp.active = true;
    sp.x = x;
    sp.y = y;
    sp.z = z;
    sp.vx = vx;
    sp.vy = vy;
    sp.vz = vz;
    sp.rx = Math.random() * Math.PI * 2;
    sp.ry = Math.random() * Math.PI * 2;
    sp.rz = Math.random() * Math.PI * 2;
    sp.wx = (Math.random() - 0.5) * 20;
    sp.wy = (Math.random() - 0.5) * 20;
    sp.wz = (Math.random() - 0.5) * 20;
    sp.sx = Math.max(0.08, sx);
    sp.sy = Math.max(0.08, sy);
    sp.sz = Math.max(0.08, sz);
    sp.life = 0;
    sp.maxLife = maxLife;
    sp.hot = hot;
    sp.tintHex = tintHex;
  }

  private updateRubble3D(dt: number, map: SectorMap): void {
    const ox = map.offsetX * WORLD_SCALE;
    const oz = map.offsetY * WORLD_SCALE;
    let anyUpdated = this.rubbleDirty;
    this.rubbleDirty = false;

    for (let i = 0; i < MAX_RUBBLE_SHARDS; i++) {
      const sh = this.rubbleShards[i];
      if (!sh.active) continue;

      sh.life += dt;
      if (sh.life >= sh.maxLife) {
        sh.active = false;
        sh.settled = false;
        this._mat4.makeScale(0, 0, 0);
        this.rubbleInst.setMatrixAt(i, this._mat4);
        anyUpdated = true;
        continue;
      }

      if (!sh.settled) {
        sh.vy -= 20.5 * dt;
        const drag = Math.max(0, 1 - 0.55 * dt);
        sh.vx *= drag;
        sh.vz *= drag;

        const nextX = sh.x + sh.vx * dt;
        const nextZ = sh.z + sh.vz * dt;
        const nextY = sh.y + sh.vy * dt;

        // Simple bunker wall ricochet check so voxel rubble bounces off intact walls
        const col = Math.floor(nextX - ox);
        const row = Math.floor(nextZ - oz);
        if (nextY < 1.0 && map.tiles[row]?.[col] === 'bunker') {
          const oldCol = Math.floor(sh.x - ox);
          const oldRow = Math.floor(sh.z - oz);
          if (oldCol !== col) sh.vx *= -0.58;
          if (oldRow !== row) sh.vz *= -0.58;
        } else {
          sh.x = nextX;
          sh.z = nextZ;
        }

        sh.y = nextY;
        sh.rx += sh.wx * dt;
        sh.ry += sh.wy * dt;
        sh.rz += sh.wz * dt;

        // Ground collision at exact bottom-flush height
        const minY = sh.sy * 0.5 + 0.01;
        if (sh.y <= minY) {
          sh.y = minY;
          if (Math.abs(sh.vy) > 1.2) {
            sh.vy = -sh.vy * sh.bounce;
            sh.vx *= 0.68;
            sh.vz *= 0.68;
            sh.wx *= 0.6;
            sh.wy *= 0.6;
            sh.wz *= 0.6;
          } else {
            sh.vy = 0;
            sh.vx *= 0.82;
            sh.vz *= 0.82;
            sh.wx *= 0.6;
            sh.wy *= 0.6;
            sh.wz *= 0.6;
            if (Math.abs(sh.vx) < 0.08 && Math.abs(sh.vz) < 0.08) {
              sh.settled = true;
              sh.vx = 0;
              sh.vy = 0;
              sh.vz = 0;
              // Gently settle voxel flat on ground plane
              sh.rx = Math.round(sh.rx / (Math.PI * 0.5)) * (Math.PI * 0.5);
              sh.rz = Math.round(sh.rz / (Math.PI * 0.5)) * (Math.PI * 0.5);
            }
          }
        }
        anyUpdated = true;
      }

      // Smooth sink/shrink exit during the final 15% of lifetime
      const remain = sh.maxLife - sh.life;
      const fadeLen = Math.min(2.0, sh.maxLife * 0.18);
      let sFactor = 1.0;
      if (remain < fadeLen) {
        sFactor = Math.max(0.001, remain / fadeLen);
        anyUpdated = true;
      }

      if (!sh.settled || sFactor < 1.0) {
        this._vecA.set(sh.x, sh.y * (0.25 + 0.75 * sFactor), sh.z);
        this._euler.set(sh.rx, sh.ry, sh.rz);
        this._quat.setFromEuler(this._euler);
        this._vecB.set(sh.sx * sFactor, sh.sy * sFactor, sh.sz * sFactor);
        this._mat4.compose(this._vecA, this._quat, this._vecB);
        this.rubbleInst.setMatrixAt(i, this._mat4);
      }
    }

    if (anyUpdated) {
      this.rubbleInst.instanceMatrix.needsUpdate = true;
    }
  }

  private createSmokePuffTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 96, 96);
    const lobes: [number, number, number, number][] = [
      [48, 48, 36, 0.58],
      [34, 42, 24, 0.48],
      [62, 44, 24, 0.46],
      [44, 62, 24, 0.42],
      [54, 34, 22, 0.4],
    ];
    for (const [lx, ly, r, alpha] of lobes) {
      const grad = ctx.createRadialGradient(lx, ly, r * 0.12, lx, ly, r);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.5, `rgba(235, 242, 250, ${alpha * 0.52})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private createGlowOrbTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.24, 'rgba(255, 250, 225, 0.92)');
    grad.addColorStop(0.55, 'rgba(255, 190, 110, 0.38)');
    grad.addColorStop(1.0, 'rgba(255, 120, 40, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private spawnEmber3D(
    kind: EmberParticle3D['kind'],
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    scale0: number,
    scale1: number,
    maxLife: number,
    colorStartHex: number,
    colorEndHex: number,
    intensity = 1.8
  ): void {
    const idx = this.emberCursor;
    this.emberCursor = (this.emberCursor + 1) % MAX_EMBERS;
    const em = this.emberPool[idx];
    em.active = true;
    em.kind = kind;
    em.x = x;
    em.y = y;
    em.z = z;
    em.vx = vx;
    em.vy = vy;
    em.vz = vz;
    em.gravity = kind === 'ember' ? 6.8 : kind === 'fireball' ? -2.2 : 0.4;
    em.drag = kind === 'muzzle' ? 6.5 : kind === 'fireball' ? 3.0 : 1.15;
    em.life = 0;
    em.maxLife = maxLife;
    em.scale0 = scale0;
    em.scale1 = scale1;
    this._color.setHex(colorStartHex);
    em.r0 = this._color.r;
    em.g0 = this._color.g;
    em.b0 = this._color.b;
    this._color.setHex(colorEndHex);
    em.r1 = this._color.r;
    em.g1 = this._color.g;
    em.b1 = this._color.b;
    em.intensity = intensity;
  }

  private spawnDebris3D(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    scale: number,
    maxLife: number,
    hot: boolean,
    tintHex?: number,
    smokeTrail = false
  ): void {
    const idx = this.debrisCursor;
    this.debrisCursor = (this.debrisCursor + 1) % MAX_DEBRIS;
    const d = this.debrisPool[idx];
    d.active = true;
    d.x = x;
    d.y = y;
    d.z = z;
    d.vx = vx;
    d.vy = vy;
    d.vz = vz;
    d.rx = Math.random() * Math.PI * 2;
    d.ry = Math.random() * Math.PI * 2;
    d.rz = Math.random() * Math.PI * 2;
    d.wx = (Math.random() - 0.5) * 18;
    d.wy = (Math.random() - 0.5) * 18;
    d.wz = (Math.random() - 0.5) * 18;
    d.scale = scale;
    d.life = 0;
    d.maxLife = maxLife;
    d.hot = hot;
    d.tintHex = tintHex;
    d.smokeTrail = smokeTrail;
  }

  private getBiomeTerrainDustHex(): { dust: number; chunk: number; spark: number } {
    switch (this.currentBiome) {
      case 'desert':
      case 'highway':
        return { dust: 0xc29b6a, chunk: 0x9c7b57, spark: 0xfde68a };
      case 'glacier':
        return { dust: 0xdbeafe, chunk: 0x93c5fd, spark: 0xe0f2fe };
      case 'forest':
        return { dust: 0x5c5340, chunk: 0x4d5c3a, spark: 0xbbf7d0 };
      case 'coast':
        return { dust: 0xd6c396, chunk: 0x9c8e6e, spark: 0xbae6fd };
      case 'volcano':
      case 'foundry':
        return { dust: 0x44403c, chunk: 0x292524, spark: 0xfb923c };
      case 'citadel':
        return { dust: 0x64748b, chunk: 0x334155, spark: 0x38bdf8 };
      default:
        return { dust: 0x64748b, chunk: 0x3f4752, spark: 0xfef08a };
    }
  }

  private spawnJumpShockwave3D(
    wx: number,
    wz: number,
    radius: number,
    kind: 'takeoff' | 'landing',
    intensity = 1,
    isPlayer = false
  ): void {
    const pal = this.getBiomeTerrainDustHex();
    const isLanding = kind === 'landing';
    const baseR = Math.max(0.65, radius);
    const scaleMul = Math.max(0.55, Math.min(1.65, intensity));

    // Flat expanding ground shockwave rings
    this.spawnShockwave3D(
      wx,
      0.08,
      wz,
      baseR * 0.42,
      baseR * (isLanding ? 2.45 : 1.7) * scaleMul,
      isLanding ? 0.44 : 0.28,
      isLanding ? pal.spark : pal.dust,
      isLanding ? Math.min(0.9, 0.58 * scaleMul) : 0.5
    );
    if (isLanding) {
      this.spawnShockwave3D(
        wx,
        0.05,
        wz,
        baseR * 0.55,
        baseR * 3.1 * scaleMul,
        0.62,
        pal.dust,
        Math.min(0.65, 0.45 * scaleMul)
      );
    }

    // Radial ground-skimming volumetric dust skirt
    const puffCount =
      this.quality === 'low' ? (isLanding ? 6 : 4) : isLanding ? Math.round(10 + scaleMul * 4) : 7;
    const puffSpd = (isLanding ? 2.6 : 1.8) * scaleMul;
    for (let i = 0; i < puffCount; i++) {
      const ang = (Math.PI * 2 * i) / puffCount + (Math.random() - 0.5) * 0.22;
      this.spawnSmokePuff3D(
        wx + Math.cos(ang) * baseR * 0.52,
        0.14,
        wz + Math.sin(ang) * baseR * 0.52,
        Math.cos(ang) * puffSpd,
        (isLanding ? 0.55 : 0.35) + Math.random() * 0.55,
        Math.sin(ang) * puffSpd,
        (isLanding ? 0.28 : 0.2) * scaleMul,
        (isLanding ? 0.95 : 0.65) * scaleMul,
        isLanding ? 0.55 : 0.38,
        pal.dust
      );
    }

    // Volumetric tumbling terrain chunks kicked up by jump thrusters / heavy landing slam
    const chunkCount =
      this.quality === 'low' ? (isLanding ? 5 : 3) : isLanding ? Math.round(9 + scaleMul * 5) : 6;
    for (let i = 0; i < chunkCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (isLanding ? 2.2 : 1.6) + Math.random() * (isLanding ? 3.8 : 2.2) * scaleMul;
      this.spawnDebris3D(
        wx + Math.cos(ang) * baseR * 0.45,
        0.12,
        wz + Math.sin(ang) * baseR * 0.45,
        Math.cos(ang) * spd,
        (isLanding ? 2.8 : 2.0) + Math.random() * (isLanding ? 3.6 : 2.2) * scaleMul,
        Math.sin(ang) * spd,
        (0.11 + Math.random() * 0.11) * (isLanding ? scaleMul : 0.8),
        0.48 + Math.random() * 0.42,
        false,
        i % 3 === 0 ? pal.dust : pal.chunk,
        false
      );
    }

    // Crisp spark flecks for high-energy slams / player jump launch
    if (isLanding && this.quality !== 'low') {
      const spCount = Math.round(5 + scaleMul * 4);
      for (let i = 0; i < spCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.8 + Math.random() * 4.2 * scaleMul;
        this.spawnSpark3D(
          'ricochet',
          wx + Math.cos(ang) * baseR * 0.35,
          0.14,
          wz + Math.sin(ang) * baseR * 0.35,
          Math.cos(ang) * spd,
          1.4 + Math.random() * 2.8,
          Math.sin(ang) * spd,
          0.18 + Math.random() * 0.14,
          0.036,
          pal.spark
        );
      }
    }

    if (isLanding && isPlayer) {
      this.addTrauma(Math.min(0.28, 0.12 * scaleMul), 0, 0, Math.min(0.1, 0.04 * scaleMul), 0.1, pal.spark);
    }
  }

  private spawnShockwave3D(
    x: number,
    y: number,
    z: number,
    scale0: number,
    scale1: number,
    maxLife: number,
    colorHex: number,
    peakOpacity = 0.85
  ): void {
    const idx = this.shockwaveCursor;
    this.shockwaveCursor = (this.shockwaveCursor + 1) % MAX_SHOCKWAVES;
    const sw = this.shockwavePool[idx];
    sw.active = true;
    sw.life = 0;
    sw.maxLife = maxLife;
    sw.scale0 = scale0;
    sw.scale1 = scale1;
    sw.peakOpacity = peakOpacity;
    sw.mat.color.setHex(colorHex);
    sw.mat.opacity = peakOpacity;
    sw.mesh.position.set(x, y, z);
    sw.mesh.scale.set(scale0, 1, scale0);
    sw.mesh.visible = true;
  }

  private spawnSmokePuff3D(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    scale0: number,
    scale1: number,
    maxLife: number,
    colorHex: number
  ): void {
    const idx = this.smokeCursor;
    this.smokeCursor = (this.smokeCursor + 1) % MAX_SMOKE_PUFFS;
    const sm = this.smokePool[idx];
    sm.active = true;
    sm.x = x;
    sm.y = y;
    sm.z = z;
    sm.vx = vx;
    sm.vy = vy;
    sm.vz = vz;
    sm.life = 0;
    sm.maxLife = maxLife;
    sm.scale0 = scale0;
    sm.scale1 = scale1;
    sm.angle = Math.random() * Math.PI * 2;
    sm.spin = (Math.random() - 0.5) * 1.9;
    this._color.setHex(colorHex);
    this.smokeInst.setColorAt(idx, this._color);
    if (this.smokeInst.instanceColor) {
      this.smokeInst.instanceColor.needsUpdate = true;
    }
  }

  private spawnSpark3D(
    kind: 'ricochet' | 'electric',
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    width: number,
    colorHex: number
  ): void {
    const idx = this.sparkCursor;
    this.sparkCursor = (this.sparkCursor + 1) % MAX_ADV_SPARKS;
    const sp = this.sparkPool[idx];
    sp.active = true;
    sp.kind = kind;
    sp.x = x;
    sp.y = y;
    sp.z = z;
    sp.vx = vx;
    sp.vy = vy;
    sp.vz = vz;
    sp.gravity = kind === 'electric' ? 6.5 : 19.5;
    sp.drag = kind === 'electric' ? 1.4 : 0.75;
    sp.bounce = kind === 'electric' ? 0.65 : 0.54;
    sp.life = 0;
    sp.maxLife = maxLife;
    sp.width = width;
    sp.jitterPhase = Math.random() * Math.PI * 2;
    this._color.setHex(colorHex);
    this.sparkInst.setColorAt(idx, this._color);
    if (this.sparkInst.instanceColor) {
      this.sparkInst.instanceColor.needsUpdate = true;
    }
  }

  private spawnHitSpark3D(evt: Render3DEffectEvent): void {
    const wx = evt.x * WORLD_SCALE;
    const wz = evt.y * WORLD_SCALE;
    const wy = Math.max(0.25, evt.z * WORLD_SCALE + 0.25);
    this._color.set(evt.color || '#FDE047');
    const colHex = this._color.getHex();
    const count = this.quality === 'low' ? 6 : this.quality === 'medium' ? 11 : 16;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 3.4 + Math.random() * 6.4;
      this.spawnSpark3D(
        'ricochet',
        wx,
        wy,
        wz,
        Math.cos(a) * spd,
        2.4 + Math.random() * 4.4,
        Math.sin(a) * spd,
        0.22 + Math.random() * 0.2,
        i % 3 === 0 ? 0.05 : 0.038,
        i % 3 === 0 ? 0xffffff : i % 2 === 0 ? 0xfde047 : colHex
      );
    }
    this.spawnEmber3D(
      'glow',
      wx,
      wy,
      wz,
      0,
      0.55,
      0,
      0.28,
      0.92,
      0.16,
      0xffffff,
      colHex,
      2.6
    );
    // Crisp expanding impact ring on every solid hit
    this.spawnShockwave3D(wx, wy + 0.05, wz, 0.16, evt.big ? 1.45 : 0.92, 0.18, colHex, 0.72);
    if (this.quality !== 'low') {
      this.spawnSmokePuff3D(
        wx,
        wy + 0.08,
        wz,
        (Math.random() - 0.5) * 0.9,
        0.85 + Math.random() * 0.5,
        (Math.random() - 0.5) * 0.9,
        0.16,
        0.56,
        0.34,
        0x64748b
      );
    }
    const dist = Math.hypot(this.camTarget.x - wx, this.camTarget.z - wz);
    if (dist < 18) {
      const prox = 1 - dist / 18;
      this.addTrauma((evt.big ? 0.18 : 0.085) * prox, 0, 0, 0.06 * prox, 0.12, colHex);
    } else {
      this.bloomPulse = Math.min(0.62, Math.max(this.bloomPulse, 0.1));
    }
  }

  private spawnRicochetSparks3D(evt: Render3DEffectEvent): void {
    const wx = evt.x * WORLD_SCALE;
    const wz = evt.y * WORLD_SCALE;
    const wy = Math.max(0.28, evt.z * WORLD_SCALE + 0.34);
    const big = Boolean(evt.big);
    const baseCount = big ? 20 : 12;
    const count = this.quality === 'low' ? Math.ceil(baseCount * 0.55) : this.quality === 'medium' ? Math.ceil(baseCount * 0.8) : baseCount;

    const nx = evt.dirX ?? 0;
    const nz = evt.dirY ?? 0;
    const hasNormal = Math.hypot(nx, nz) > 0.1;
    const baseAngle = hasNormal ? Math.atan2(nz, nx) : Math.random() * Math.PI * 2;
    this._color.set(evt.color || '#FACC15');
    const baseHex = this._color.getHex();

    for (let i = 0; i < count; i++) {
      const coneSpread = hasNormal ? 1.15 : Math.PI;
      const ang = baseAngle + (Math.random() - 0.5) * coneSpread * 2;
      const spd = (big ? 5.2 : 3.8) + Math.random() * (big ? 7.2 : 5.4);
      const cHex = i % 4 === 0 ? 0xffffff : i % 3 === 0 ? 0xfef08a : i % 2 === 0 ? 0xfb923c : baseHex;
      this.spawnSpark3D(
        'ricochet',
        wx + Math.cos(ang) * 0.08,
        wy,
        wz + Math.sin(ang) * 0.08,
        Math.cos(ang) * spd,
        2.2 + Math.random() * (big ? 5.2 : 3.8),
        Math.sin(ang) * spd,
        0.28 + Math.random() * 0.24,
        big ? 0.048 : 0.038,
        cHex
      );
    }
    // Hot ricochet smoke wisp + bright flash glow + micro trauma on big ricochet
    this.spawnEmber3D(
      'glow',
      wx,
      wy,
      wz,
      Math.cos(baseAngle) * 0.7,
      0.4,
      Math.sin(baseAngle) * 0.7,
      0.28,
      0.85,
      0.18,
      0xffffff,
      baseHex,
      big ? 2.6 : 1.9
    );
    if (big) {
      this.addTrauma(0.18, 0, 0, 0.1, 0.18, baseHex);
    }
    this.spawnSmokePuff3D(
      wx,
      wy + 0.08,
      wz,
      Math.cos(baseAngle) * 1.1,
      0.95,
      Math.sin(baseAngle) * 1.1,
      0.16,
      0.52,
      0.38,
      0x94a3b8
    );
  }

  private spawnElectricBurst3D(evt: Render3DEffectEvent): void {
    const wx = evt.x * WORLD_SCALE;
    const wz = evt.y * WORLD_SCALE;
    const wy = Math.max(0.28, evt.z * WORLD_SCALE + 0.35);
    const big = Boolean(evt.big);
    const baseCount = big ? 28 : 14;
    const count = this.quality === 'low' ? Math.ceil(baseCount * 0.55) : this.quality === 'medium' ? Math.ceil(baseCount * 0.8) : baseCount;

    this._color.set(evt.color || '#38BDF8');
    const colHex = this._color.getHex();
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (big ? 4.2 : 2.8) + Math.random() * (big ? 7.5 : 4.8);
      const cHex = i % 4 === 0 ? 0xffffff : i % 3 === 0 ? 0xa5f3fc : i % 2 === 0 ? 0x818cf8 : colHex;
      this.spawnSpark3D(
        'electric',
        wx + (Math.random() - 0.5) * 0.35,
        wy + Math.random() * 0.25,
        wz + (Math.random() - 0.5) * 0.35,
        Math.cos(ang) * spd,
        1.4 + Math.random() * (big ? 5.0 : 3.2),
        Math.sin(ang) * spd,
        0.26 + Math.random() * 0.26,
        big ? 0.05 : 0.04,
        cHex
      );
    }
    // Flash a couple of crisp 3D static micro-arcs outward
    const arcCount = big ? 4 : 2;
    for (let a = 0; a < arcCount; a++) {
      const ang = Math.random() * Math.PI * 2;
      const len = (big ? 1.4 : 0.85) + Math.random() * 0.8;
      const midX = wx + Math.cos(ang) * (len * 0.5) + (Math.random() - 0.5) * 0.4;
      const midZ = wz + Math.sin(ang) * (len * 0.5) + (Math.random() - 0.5) * 0.4;
      const midY = wy + 0.35 + Math.random() * 0.45;
      const endX = wx + Math.cos(ang) * len;
      const endZ = wz + Math.sin(ang) * len;
      this.addLineBeam(wx, wy + 0.1, wz, midX, midY, midZ, 0.055, evt.color || '#7DD3FC', 0.92);
      this.addLineBeam(midX, midY, midZ, endX, 0.08, endZ, 0.045, '#E0F2FE', 0.85);
    }
    this.spawnEmber3D(
      'glow',
      wx,
      wy + 0.1,
      wz,
      0,
      0.3,
      0,
      0.38,
      big ? 1.85 : 1.15,
      0.22,
      0xe0f2fe,
      colHex,
      big ? 2.9 : 2.1
    );
    this.addTrauma(big ? 0.28 : 0.14, 0, 0, big ? 0.2 : 0.08, big ? 0.26 : 0.14, colHex);
  }

  private clearTempFx(): void {
    for (let i = 0; i < this.fxBeamCursor; i++) this.fxBeamPool[i].visible = false;
    this.fxBeamCursor = 0;
    for (let i = 0; i < this.fxRingCursor; i++) this.fxRingPool[i].visible = false;
    this.fxRingCursor = 0;
    for (let i = 0; i < this.fxDiscCursor; i++) this.fxDiscPool[i].visible = false;
    this.fxDiscCursor = 0;
    for (let i = 0; i < this.fxOrbCursor; i++) this.fxOrbPool[i].visible = false;
    this.fxOrbCursor = 0;
    for (let i = 0; i < this.fxSectorCursor; i++) this.fxSectorPool[i].mesh.visible = false;
    this.fxSectorCursor = 0;
    while (this.tempFxMeshes.length > 0) {
      const obj = this.tempFxMeshes.pop()!;
      this.fxGroup.remove(obj);
      obj.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const m = c as THREE.Mesh;
          if (!this.isSharedGeo(m.geometry)) m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material.dispose();
        }
      });
    }
  }

  private addLineBeam(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, thickness: number, color: string, opacity = 0.95): void {
    this._vecA.set(x1, y1, z1);
    this._vecB.set(x2, y2, z2);
    const len = this._vecA.distanceTo(this._vecB);
    if (len < 0.05) return;
    if (this.fxBeamCursor >= 96) return;
    let m = this.fxBeamPool[this.fxBeamCursor];
    if (!m) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 1,
        depthWrite: false,
      });
      m = new THREE.Mesh(this.boltGeo, mat);
      this.fxGroup.add(m);
      this.fxBeamPool.push(m);
    }
    this.fxBeamCursor++;
    const mat = m.material as THREE.MeshBasicMaterial;
    mat.color.set(color);
    mat.opacity = opacity;
    m.visible = true;
    m.scale.set(len, thickness, thickness);
    m.position.lerpVectors(this._vecA, this._vecB, 0.5);
    this._vecC.subVectors(this._vecB, this._vecA).normalize();
    this._quat.setFromUnitVectors(this._xAxis, this._vecC);
    m.quaternion.copy(this._quat);
  }

  private addGroundRing(wx: number, wz: number, radius: number, color: string, opacity = 0.7): void {
    if (this.fxRingCursor >= 48) return;
    let m = this.fxRingPool[this.fxRingCursor];
    if (!m) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      m = new THREE.Mesh(this.flatRingGeo, mat);
      this.fxGroup.add(m);
      this.fxRingPool.push(m);
    }
    this.fxRingCursor++;
    const mat = m.material as THREE.MeshBasicMaterial;
    mat.color.set(color);
    mat.opacity = opacity;
    m.visible = true;
    m.scale.set(radius, 1, radius);
    m.position.set(wx, 0.06, wz);
  }

  private addGroundDisc(wx: number, wz: number, radius: number, color: string, opacity = 0.28): void {
    if (this.fxDiscCursor >= 36) return;
    let m = this.fxDiscPool[this.fxDiscCursor];
    if (!m) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      m = new THREE.Mesh(this.unitCyl, mat);
      this.fxGroup.add(m);
      this.fxDiscPool.push(m);
    }
    this.fxDiscCursor++;
    const mat = m.material as THREE.MeshBasicMaterial;
    mat.color.set(color);
    mat.opacity = opacity;
    m.visible = true;
    m.scale.set(radius * 2, 0.04, radius * 2);
    m.position.set(wx, 0.045, wz);
  }

  private addChargeOrb(wx: number, wy: number, wz: number, radius: number, color: string, opacity = 0.85): void {
    if (this.fxOrbCursor >= 24) return;
    let m = this.fxOrbPool[this.fxOrbCursor];
    if (!m) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      m = new THREE.Mesh(this.unitSphere, mat);
      this.fxGroup.add(m);
      this.fxOrbPool.push(m);
    }
    this.fxOrbCursor++;
    const mat = m.material as THREE.MeshBasicMaterial;
    mat.color.set(color);
    mat.opacity = opacity;
    m.visible = true;
    m.scale.setScalar(radius * 2);
    m.position.set(wx, wy, wz);
  }

  private addSweepSector(
    wx: number,
    wz: number,
    radius: number,
    startAng: number,
    arcRad: number,
    color: string,
    opacity = 0.28
  ): void {
    if (this.fxSectorCursor >= 8) return;
    let slot = this.fxSectorPool[this.fxSectorCursor];
    const segs = 16;
    if (!slot) {
      const geo = new THREE.BufferGeometry();
      const verts = new Float32Array((segs + 2) * 3);
      const posAttr = new THREE.BufferAttribute(verts, 3);
      geo.setAttribute('position', posAttr);
      const indices: number[] = [];
      for (let i = 1; i <= segs; i++) {
        indices.push(0, i, i + 1);
      }
      geo.setIndex(indices);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      this.fxGroup.add(mesh);
      slot = { mesh, geo, posAttr };
      this.fxSectorPool.push(slot);
    }
    this.fxSectorCursor++;
    const absArc = Math.max(0.05, Math.abs(arcRad));
    const minAng = arcRad >= 0 ? startAng : startAng + arcRad;
    const arr = slot.posAttr.array as Float32Array;
    arr[0] = 0;
    arr[1] = 0;
    arr[2] = 0;
    for (let i = 0; i <= segs; i++) {
      const a = minAng + (i / segs) * absArc;
      const o = (i + 1) * 3;
      arr[o] = Math.cos(a) * radius;
      arr[o + 1] = 0;
      arr[o + 2] = Math.sin(a) * radius;
    }
    slot.posAttr.needsUpdate = true;
    const mat = slot.mesh.material as THREE.MeshBasicMaterial;
    mat.color.set(color);
    mat.opacity = opacity;
    slot.mesh.position.set(wx, 0.055, wz);
    slot.mesh.visible = true;
  }

  private getDamageTextTexture(text: string, color: string, crit: boolean): THREE.CanvasTexture {
    const key = `${text}|${color}|${crit ? 1 : 0}`;
    const existing = this.dmgTexCache.get(key);
    if (existing) return existing;

    if (this.dmgTexCache.size >= 90) {
      const oldestKey = this.dmgTexCache.keys().next().value;
      if (oldestKey !== undefined) {
        const oldTex = this.dmgTexCache.get(oldestKey);
        oldTex?.dispose();
        this.dmgTexCache.delete(oldestKey);
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = crit ? '900 32px monospace' : '800 26px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (crit) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
    }
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#090D16';
    ctx.strokeText(text, canvas.width / 2, canvas.height / 2);
    ctx.fillStyle = color;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    this.dmgTexCache.set(key, tex);
    return tex;
  }

  private spawnDmgText3D(evt: Render3DEffectEvent): void {
    const text = evt.text;
    if (!text) return;
    let slot = this.dmgSprites.find((s) => !s.active);
    if (!slot) {
      slot = this.dmgSprites.reduce((oldest, cur) => (cur.life > oldest.life ? cur : oldest), this.dmgSprites[0]);
    }
    const crit = Boolean(evt.crit);
    const tex = this.getDamageTextTexture(text, evt.color || '#FDE047', crit);
    slot.mat.map = tex;
    slot.mat.opacity = 1;
    slot.mat.needsUpdate = true;
    slot.active = true;
    slot.x = evt.x * WORLD_SCALE + (Math.random() - 0.5) * 0.35;
    slot.y = Math.max(0.9, evt.z * WORLD_SCALE + 0.72);
    slot.z = evt.y * WORLD_SCALE + (Math.random() - 0.5) * 0.25;
    slot.vy = crit ? 2.55 : 1.85;
    slot.life = 0;
    slot.maxLife = crit ? 1.05 : 0.76;
    slot.baseW = crit ? 1.95 : 1.45;
    slot.baseH = crit ? 0.64 : 0.48;
    slot.crit = crit;
    slot.sprite.position.set(slot.x, slot.y, slot.z);
    slot.sprite.scale.set(slot.baseW, slot.baseH, 1);
    slot.sprite.visible = true;
  }

  private updateDmgSprites3D(dt: number): void {
    for (let i = 0; i < this.dmgSprites.length; i++) {
      const sp = this.dmgSprites[i];
      if (!sp.active) continue;
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        sp.active = false;
        sp.sprite.visible = false;
        continue;
      }
      const k = sp.life / sp.maxLife;
      sp.y += sp.vy * dt;
      sp.vy *= Math.max(0, 1 - 1.6 * dt);
      sp.sprite.position.set(sp.x, sp.y, sp.z);
      const pop = k < 0.16 ? 0.65 + (k / 0.16) * (sp.crit ? 0.55 : 0.4) : sp.crit ? 1.12 - k * 0.12 : 1.0;
      sp.sprite.scale.set(sp.baseW * pop, sp.baseH * pop, 1);
      sp.mat.opacity = k > 0.55 ? Math.max(0, 1 - (k - 0.55) / 0.45) : 1;
    }
  }

  private spawnWreck3D(evt: Render3DEffectEvent): void {
    const maxWrecks = this.quality === 'low' ? 6 : this.quality === 'medium' ? 12 : 20;
    while (this.wrecks.length >= maxWrecks) {
      const old = this.wrecks.shift()!;
      this.wreckGroup.remove(old.parts.root);
      this.wreckGroup.remove(old.extras);
      old.extras.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mm = c as THREE.Mesh;
          if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
          if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
          else mm.material.dispose();
        }
      });
      disposeTankModel3D(old.parts);
    }

    const parts = buildTankModel3D(
      {
        chassis: evt.chassis ?? 'assault',
        turret: evt.turret ?? 'precision',
        primary: '#1E2128',
        secondary: '#121418',
        accent: '#2B2520',
        glow: '#F97316',
        isPlayer: false,
        enemyTier: evt.big ? 'boss' : evt.enemyTier,
      },
      this.sharedTex
    );
    parts.hpBarGroup.visible = false;
    parts.shieldSphere.visible = false;
    parts.deflectorRing.visible = false;
    parts.muzzleGlow.visible = false;
    parts.glowMat.emissiveIntensity = 1.25;
    (parts.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.85;

    const wx = evt.x * WORLD_SCALE;
    const wz = evt.y * WORLD_SCALE;
    const hullAngle = -(evt.angle ?? 0);
    parts.root.position.set(wx, 0, wz);
    parts.bodyGroup.rotation.y = hullAngle;
    parts.bodyGroup.rotation.z = (Math.random() - 0.5) * 0.24;
    parts.bodyGroup.rotation.x = (Math.random() - 0.5) * 0.16;
    // Displaced blown-open turret canted on the hull
    parts.turretGroup.rotation.y = (Math.random() - 0.5) * 1.9;
    parts.turretGroup.rotation.z = 0.18 + (Math.random() - 0.5) * 0.12;
    parts.turretGroup.position.x += (Math.random() - 0.5) * 0.08;

    // Detached scorched armor plate, broken track link & ground soot halo around the wreck
    const extras = new THREE.Group();
    extras.position.set(wx, 0, wz);
    const scaleW = evt.big ? 1.45 : 1.0;

    const sootMat = new THREE.MeshBasicMaterial({
      map: this.sharedTex.contactShadow,
      color: 0x050608,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const sootRing = new THREE.Mesh(this.unitPlane, sootMat);
    sootRing.rotation.x = -Math.PI / 2;
    sootRing.position.y = 0.025;
    sootRing.scale.set(2.35 * scaleW, 2.35 * scaleW, 1);
    extras.add(sootRing);

    const shardMat = new THREE.MeshStandardMaterial({
      color: 0x2a2f36,
      map: this.sharedTex.shrapnelMap,
      normalMap: this.sharedTex.steelNormal,
      roughness: 0.55,
      metalness: 0.65,
      side: THREE.DoubleSide,
    });
    for (let k = 0; k < 2; k++) {
      const ang = hullAngle + (k === 0 ? 1.15 : -1.85) + (Math.random() - 0.5) * 0.4;
      const dist = (0.68 + Math.random() * 0.35) * scaleW;
      const shard = new THREE.Mesh(this.shrapnelPlateGeo, shardMat);
      shard.position.set(Math.cos(ang) * dist, 0.055, Math.sin(ang) * dist);
      shard.rotation.set((Math.random() - 0.5) * 0.35, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.35);
      shard.scale.setScalar((0.36 + k * 0.1) * scaleW);
      shard.castShadow = true;
      shard.receiveShadow = true;
      extras.add(shard);
    }

    const treadMat = new THREE.MeshStandardMaterial({
      color: 0x181c22,
      map: this.sharedTex.trackTread,
      roughness: 0.85,
      metalness: 0.25,
    });
    const treadChunk = new THREE.Mesh(this.unitBox, treadMat);
    const tAng = hullAngle - 0.72;
    treadChunk.position.set(Math.cos(tAng) * 0.78 * scaleW, 0.04, Math.sin(tAng) * 0.78 * scaleW);
    treadChunk.rotation.set(0.08, tAng + 0.6, 0.12);
    treadChunk.scale.set(0.46 * scaleW, 0.07, 0.18 * scaleW);
    treadChunk.castShadow = true;
    extras.add(treadChunk);

    this.wreckGroup.add(parts.root);
    this.wreckGroup.add(extras);
    this.wrecks.push({
      parts,
      extras,
      x: wx,
      z: wz,
      life: 0,
      maxLife: 999, // Persist smoking wrecks for the entire wave (cleared on sector change)
      smokeAcc: 0,
    });
  }

  private updateWrecks3D(dt: number): void {
    const smokeInterval = this.quality === 'low' ? 0.58 : this.quality === 'medium' ? 0.38 : 0.28;
    for (let i = this.wrecks.length - 1; i >= 0; i--) {
      const w = this.wrecks[i];
      w.life += dt;
      if (w.life >= w.maxLife) {
        this.wreckGroup.remove(w.parts.root);
        this.wreckGroup.remove(w.extras);
        w.extras.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            const mm = c as THREE.Mesh;
            if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
            if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
            else mm.material.dispose();
          }
        });
        disposeTankModel3D(w.parts);
        this.wrecks.splice(i, 1);
        continue;
      }

      const remain = w.maxLife - w.life;
      if (remain > 2.2) {
        w.smokeAcc += dt;
        if (w.smokeAcc >= smokeInterval) {
          w.smokeAcc = 0;
          this.spawnSmokePuff3D(
            w.x + (Math.random() - 0.5) * 0.45,
            0.42,
            w.z + (Math.random() - 0.5) * 0.45,
            (Math.random() - 0.5) * 0.65,
            1.35 + Math.random() * 0.9,
            (Math.random() - 0.5) * 0.65,
            0.34,
            1.15,
            1.25,
            Math.random() < 0.4 ? 0x1e293b : 0x334155
          );
          if (Math.random() < 0.35) {
            this.spawnSpark3D(
              'ricochet',
              w.x + (Math.random() - 0.5) * 0.35,
              0.45,
              w.z + (Math.random() - 0.5) * 0.35,
              (Math.random() - 0.5) * 1.8,
              2.2 + Math.random() * 1.8,
              (Math.random() - 0.5) * 1.8,
              0.38,
              0.032,
              0xf97316
            );
          }
        }
        w.parts.glowMat.emissiveIntensity = Math.max(0.15, (remain / w.maxLife) * 1.4);
      } else {
        const sinkK = 1 - remain / 2.2;
        w.parts.bodyGroup.position.y = -sinkK * 0.9;
        (w.parts.contactShadow.material as THREE.MeshBasicMaterial).opacity = 0.78 * (1 - sinkK);
      }
    }
  }

  private updateAdvancedParticles3D(dt: number, snap: Render3DSnapshot, tSec: number): void {
    const mode = this.resolveActiveWeatherMode(snap);
    const windX =
      mode === 'snow'
        ? 1.8
        : mode === 'sandstorm'
          ? 5.2
          : mode === 'acid_rain' || mode === 'rain'
            ? 1.4
            : 0.7;
    const windZ = mode === 'sandstorm' ? 1.2 : 0.45;

    // 1. Tank exhaust smoke trails + progressive damage smoke + extreme-weather electrical static!
    const isExtremeWeather =
      mode === 'rain' ||
      mode === 'acid_rain' ||
      mode === 'snow' ||
      mode === 'sandstorm' ||
      mode === 'ash' ||
      snap.activeEvent?.kind === 'lightning_storm' ||
      snap.activeEvent?.kind === 'electric_fog' ||
      snap.activeEvent?.kind === 'overcharge_storm';
    const isHighStorm =
      snap.activeEvent?.kind === 'lightning_storm' ||
      snap.activeEvent?.kind === 'electric_fog' ||
      snap.activeEvent?.kind === 'overcharge_storm' ||
      mode === 'acid_rain' ||
      mode === 'snow' ||
      mode === 'sandstorm';

    for (let i = 0; i < snap.tanks.length; i++) {
      const tk = snap.tanks[i];
      if (!tk.alive || tk.dying) continue;
      const wx = tk.x * WORLD_SCALE;
      const wz = tk.y * WORLD_SCALE;
      const wy = Math.max(0, tk.z * WORLD_SCALE);
      const tvx = (tk.vx ?? 0) * WORLD_SCALE;
      const tvz = (tk.vy ?? 0) * WORLD_SCALE;
      const spd = Math.hypot(tvx, tvz);
      const r = Math.max(0.55, tk.radius * WORLD_SCALE);
      const hpRatio = tk.hp / Math.max(1, tk.maxHp);

      let timer = (this.tankSmokeTimers.get(tk.id) ?? Math.random() * 0.1) - dt;
      if (timer <= 0) {
        const isTurbo = tk.turboTimer > 0;
        const moving = spd > 0.25;
        timer = hpRatio <= 0.25 ? 0.055 : hpRatio <= 0.5 ? 0.085 : isTurbo ? 0.042 : moving ? 0.068 : 0.28;
        if (this.quality === 'low') timer *= 1.55;
        else if (this.quality === 'medium') timer *= 1.2;

        // Rear exhaust trail from engine tailpipes
        if (moving || isTurbo || (tk.grounded ?? true)) {
          const backX = -Math.cos(tk.bodyAngle);
          const backZ = -Math.sin(tk.bodyAngle);
          const perpX = -backZ;
          const perpZ = backX;
          const pipeSide = (i % 2 === 0 ? 1 : -1) * r * 0.36;
          const exX = wx + backX * (r * 0.88) + perpX * pipeSide;
          const exZ = wz + backZ * (r * 0.88) + perpZ * pipeSide;
          const exY = wy + 0.44;
          const pScale0 = isTurbo ? 0.26 : moving ? 0.2 : 0.14;
          const pScale1 = isTurbo ? 0.96 : moving ? 0.72 : 0.45;
          const pColor = isTurbo
            ? Math.random() < 0.45
              ? 0xfb923c
              : 0x38bdf8
            : moving
              ? Math.random() < 0.5
                ? 0x64748b
                : 0x475569
              : 0x64748b;

          this.spawnSmokePuff3D(
            exX,
            exY,
            exZ,
            backX * (isTurbo ? 2.4 : moving ? 1.1 : 0.35) - tvx * 0.22 + (Math.random() - 0.5) * 0.35,
            0.65 + Math.random() * (isTurbo ? 0.95 : 0.55),
            backZ * (isTurbo ? 2.4 : moving ? 1.1 : 0.35) - tvz * 0.22 + (Math.random() - 0.5) * 0.35,
            pScale0,
            pScale1,
            isTurbo ? 0.58 : moving ? 0.72 : 0.55,
            pColor
          );
        }

        // Progressive damage smoke & engine sparks
        if (hpRatio <= 0.5) {
          const critical = hpRatio <= 0.25;
          this.spawnSmokePuff3D(
            wx + (Math.random() - 0.5) * 0.35,
            wy + 0.58,
            wz + (Math.random() - 0.5) * 0.35,
            -tvx * 0.2 + (Math.random() - 0.5) * 0.45,
            critical ? 1.55 + Math.random() * 0.9 : 1.05 + Math.random() * 0.5,
            -tvz * 0.2 + (Math.random() - 0.5) * 0.45,
            critical ? 0.34 : 0.24,
            critical ? 1.22 : 0.88,
            critical ? 1.1 : 0.85,
            critical ? (Math.random() < 0.55 ? 0x0f172a : 0x1e293b) : 0x334155
          );
          if (critical && Math.random() < 0.65) {
            const ang = Math.random() * Math.PI * 2;
            this.spawnSpark3D(
              'ricochet',
              wx + (Math.random() - 0.5) * 0.3,
              wy + 0.62,
              wz + (Math.random() - 0.5) * 0.3,
              Math.cos(ang) * 2.2,
              2.6 + Math.random() * 2.2,
              Math.sin(ang) * 2.2,
              0.32,
              0.035,
              Math.random() < 0.5 ? 0xf97316 : 0xfacc15
            );
          }
        }
      }
      this.tankSmokeTimers.set(tk.id, timer);

      // Extreme-weather static electrical sparks crackling off moving / charged tanks
      if (isExtremeWeather) {
        const chargeChance =
          (spd > 0.8 ? 0.08 : 0.015) +
          (tk.turboTimer > 0 || tk.deflectorTimer > 0 ? 0.16 : 0) +
          (isHighStorm ? 0.06 : 0);
        if (Math.random() < chargeChance * (dt * 60) * 0.35) {
          const sparkCol =
            mode === 'acid_rain'
              ? 0xbef264
              : mode === 'sandstorm' || mode === 'ash'
                ? Math.random() < 0.5
                  ? 0xfef08a
                  : 0x38bdf8
                : Math.random() < 0.5
                  ? 0x38bdf8
                  : 0xa5f3fc;
          const a = Math.random() * Math.PI * 2;
          const sx = wx + Math.cos(a) * (r * 0.72);
          const sz = wz + Math.sin(a) * (r * 0.72);
          const sy = wy + 0.48 + Math.random() * 0.35;
          this.spawnSpark3D(
            'electric',
            sx,
            sy,
            sz,
            Math.cos(a) * (2.4 + Math.random() * 2.8) + tvx * 0.35,
            1.4 + Math.random() * 2.4,
            Math.sin(a) * (2.4 + Math.random() * 2.8) + tvz * 0.35,
            0.24 + Math.random() * 0.18,
            0.038,
            sparkCol
          );
          if (isHighStorm && Math.random() < 0.42) {
            const gx = wx + Math.cos(a) * (r * 1.15);
            const gz = wz + Math.sin(a) * (r * 1.15);
            this.addLineBeam(
              sx,
              sy,
              sz,
              gx,
              0.08,
              gz,
              0.042,
              mode === 'acid_rain' ? '#BEF264' : '#7DD3FC',
              0.85
            );
          }
        }
      }
    }

    // 2. Ambient extreme-weather electrical sparks & crackling ground arcs around camera / warnings / electric grids
    if (isExtremeWeather) {
      this.weatherStaticTimer -= dt;
      const interval = isHighStorm ? (this.quality === 'low' ? 0.16 : 0.085) : 0.24;
      if (this.weatherStaticTimer <= 0) {
        this.weatherStaticTimer = interval;

        // Crackle around active lightning warnings or charged grids
        const sparkHex =
          mode === 'acid_rain' ? 0xbef264 : mode === 'sandstorm' || mode === 'ash' ? 0xfef08a : 0x38bdf8;
        const sparkCss =
          mode === 'acid_rain' ? '#BEF264' : mode === 'sandstorm' || mode === 'ash' ? '#FEF08A' : '#7DD3FC';

        if (snap.lightningWarnings.length > 0) {
          const lw = snap.lightningWarnings[Math.floor(Math.random() * snap.lightningWarnings.length)];
          const lx = lw.x * WORLD_SCALE + (Math.random() - 0.5) * 1.4;
          const lz = lw.y * WORLD_SCALE + (Math.random() - 0.5) * 1.4;
          for (let s = 0; s < 3; s++) {
            const a = Math.random() * Math.PI * 2;
            this.spawnSpark3D('electric', lx, 0.2, lz, Math.cos(a) * 3.5, 2.5 + Math.random() * 2.5, Math.sin(a) * 3.5, 0.25, 0.044, 0xa5f3fc);
          }
          this.addLineBeam(lx, 0.12, lz, lx + (Math.random() - 0.5) * 0.9, 1.45, lz + (Math.random() - 0.5) * 0.9, 0.048, '#E0F2FE', 0.88);
        } else {
          const sx = this.camTarget.x + (Math.random() - 0.5) * 20;
          const sz = this.camTarget.z + (Math.random() - 0.5) * 16;
          const sy = isHighStorm ? 0.25 + Math.random() * 2.4 : 0.2 + Math.random() * 0.8;
          const count = isHighStorm ? 4 : 2;
          for (let s = 0; s < count; s++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 1.8 + Math.random() * 3.2;
            this.spawnSpark3D(
              'electric',
              sx,
              sy,
              sz,
              Math.cos(a) * spd,
              0.9 + Math.random() * 2.2,
              Math.sin(a) * spd,
              0.22 + Math.random() * 0.18,
              0.036,
              s % 2 === 0 ? 0xffffff : sparkHex
            );
          }
          if (isHighStorm) {
            const midX = sx + (Math.random() - 0.5) * 0.8;
            const midY = sy + 0.55;
            const midZ = sz + (Math.random() - 0.5) * 0.8;
            this.addLineBeam(sx, sy, sz, midX, midY, midZ, 0.04, sparkCss, 0.82);
            this.addLineBeam(midX, midY, midZ, sx + (Math.random() - 0.5) * 1.1, Math.max(0.08, sy - 0.45), sz + (Math.random() - 0.5) * 1.1, 0.035, '#FFFFFF', 0.78);
          }
        }
      }
    }

    // 3. Step pooled 3D Smoke Puffs (billboarded + wind drift + expansion)
    let smokeDirty = false;
    for (let i = 0; i < MAX_SMOKE_PUFFS; i++) {
      const sm = this.smokePool[i];
      if (!sm.active) continue;
      sm.life += dt;
      if (sm.life >= sm.maxLife) {
        sm.active = false;
        this._mat4.makeScale(0, 0, 0);
        this.smokeInst.setMatrixAt(i, this._mat4);
        smokeDirty = true;
        continue;
      }
      const k = sm.life / sm.maxLife;
      sm.vx += (windX - sm.vx) * (1 - Math.exp(-1.2 * dt));
      sm.vz += (windZ - sm.vz) * (1 - Math.exp(-1.2 * dt));
      sm.vy += 0.55 * dt;
      sm.x += sm.vx * dt;
      sm.y += sm.vy * dt;
      sm.z += sm.vz * dt;
      sm.angle += sm.spin * dt;

      const grow = sm.scale0 + (sm.scale1 - sm.scale0) * Math.sqrt(k);
      const fade = k > 0.6 ? Math.max(0.02, 1 - (k - 0.6) / 0.4) : 1;
      const sc = grow * fade;
      this._vecA.set(sm.x, sm.y, sm.z);
      this._euler.set(0, 0, sm.angle);
      this._quatB.setFromEuler(this._euler);
      this._quat.copy(this.camera.quaternion).multiply(this._quatB);
      this._vecB.set(sc, sc, 1);
      this._mat4.compose(this._vecA, this._quat, this._vecB);
      this.smokeInst.setMatrixAt(i, this._mat4);
      smokeDirty = true;
    }
    if (smokeDirty) {
      this.smokeInst.instanceMatrix.needsUpdate = true;
    }

    // 4. Step pooled 3D Velocity-Aligned Sparks (ricochet wall/floor bounces + electric zigzag)
    let sparkDirty = false;
    const ox = snap.map.offsetX * WORLD_SCALE;
    const oz = snap.map.offsetY * WORLD_SCALE;
    for (let i = 0; i < MAX_ADV_SPARKS; i++) {
      const sp = this.sparkPool[i];
      if (!sp.active) continue;
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        sp.active = false;
        this._mat4.makeScale(0, 0, 0);
        this.sparkInst.setMatrixAt(i, this._mat4);
        sparkDirty = true;
        continue;
      }

      const k = sp.life / sp.maxLife;
      sp.vy -= sp.gravity * dt;
      const drag = Math.max(0, 1 - sp.drag * dt);
      sp.vx *= drag;
      sp.vz *= drag;

      if (sp.kind === 'electric') {
        const j = Math.sin(tSec * 56 + sp.jitterPhase + i) * 16 * dt;
        const j2 = Math.cos(tSec * 48 + sp.jitterPhase) * 16 * dt;
        sp.vx += j;
        sp.vz += j2;
      }

      const nextX = sp.x + sp.vx * dt;
      const nextY = sp.y + sp.vy * dt;
      const nextZ = sp.z + sp.vz * dt;

      // Bunker wall bounce for ricochet/electric sparks
      const col = Math.floor(nextX - ox);
      const row = Math.floor(nextZ - oz);
      if (nextY < 1.0 && snap.map.tiles[row]?.[col] === 'bunker') {
        const oldCol = Math.floor(sp.x - ox);
        const oldRow = Math.floor(sp.z - oz);
        if (oldCol !== col) sp.vx *= -0.68;
        if (oldRow !== row) sp.vz *= -0.68;
      } else {
        sp.x = nextX;
        sp.z = nextZ;
      }

      sp.y = nextY;
      if (sp.y <= 0.04) {
        sp.y = 0.04;
        if (Math.abs(sp.vy) > 0.6) {
          sp.vy = -sp.vy * sp.bounce;
          sp.vx *= 0.74;
          sp.vz *= 0.74;
        } else {
          sp.vy = 0;
        }
      }

      this._vecA.set(sp.x, sp.y, sp.z);
      this._vecC.set(sp.vx, sp.vy, sp.vz);
      const spd = this._vecC.length();
      if (spd > 0.05) {
        this._vecC.multiplyScalar(1 / spd);
      } else {
        this._vecC.set(1, 0, 0);
      }
      const flicker =
        sp.kind === 'electric'
          ? 0.75 + 0.5 * Math.abs(Math.sin(tSec * 44 + sp.jitterPhase))
          : 1;
      const w = sp.width * (1 - k * 0.58) * flicker * 2.4;
      const len = Math.max(w * 2.2, w * (2.6 + spd * 0.42));
      this.composeVelocitySpriteMatrix(sp.x, sp.y, sp.z, this._vecC.x, this._vecC.y, this._vecC.z, len, w);
      this.sparkInst.setMatrixAt(i, this._mat4);
      sparkDirty = true;
    }
    if (sparkDirty) {
      this.sparkInst.instanceMatrix.needsUpdate = true;
    }

    // 5. Step pooled additive glowing fireballs / embers / muzzle bursts (color cools & fades cleanly to zero)
    let emberDirty = false;
    let emberColorDirty = false;
    for (let i = 0; i < MAX_EMBERS; i++) {
      const em = this.emberPool[i];
      if (!em.active) continue;
      em.life += dt;
      if (em.life >= em.maxLife) {
        em.active = false;
        this._mat4.makeScale(0, 0, 0);
        this.emberInst.setMatrixAt(i, this._mat4);
        this._color.setRGB(0, 0, 0);
        this.emberInst.setColorAt(i, this._color);
        emberDirty = true;
        emberColorDirty = true;
        continue;
      }
      const k = em.life / em.maxLife;
      em.vy -= em.gravity * dt;
      const drag = Math.max(0, 1 - em.drag * dt);
      em.vx *= drag;
      em.vz *= drag;
      em.x += em.vx * dt;
      em.y += em.vy * dt;
      em.z += em.vz * dt;
      if (em.kind === 'ember' && em.y < 0.05) {
        em.y = 0.05;
        em.vy = Math.abs(em.vy) * 0.42;
        em.vx *= 0.7;
        em.vz *= 0.7;
      }
      const ease = 1 - (1 - k) * (1 - k);
      const sc = em.scale0 + (em.scale1 - em.scale0) * ease;
      const fade = (1 - k) * (1 - k * 0.35) * em.intensity;
      this._vecA.set(em.x, em.y, em.z);
      this._vecB.set(sc, sc, 1);
      this._mat4.compose(this._vecA, this.camera.quaternion, this._vecB);
      this.emberInst.setMatrixAt(i, this._mat4);
      this._color.setRGB(
        (em.r0 + (em.r1 - em.r0) * k) * fade,
        (em.g0 + (em.g1 - em.g0) * k) * fade,
        (em.b0 + (em.b1 - em.b0) * k) * fade
      );
      this.emberInst.setColorAt(i, this._color);
      emberDirty = true;
      emberColorDirty = true;
    }
    if (emberDirty) {
      this.emberInst.instanceMatrix.needsUpdate = true;
    }
    if (emberColorDirty && this.emberInst.instanceColor) {
      this.emberInst.instanceColor.needsUpdate = true;
    }

    // 6. Step pooled tumbling hot metallic shrapnel debris
    let debrisDirty = false;
    let debrisColorDirty = false;
    for (let i = 0; i < MAX_DEBRIS; i++) {
      const d = this.debrisPool[i];
      if (!d.active) continue;
      d.life += dt;
      if (d.life >= d.maxLife) {
        d.active = false;
        this._mat4.makeScale(0, 0, 0);
        this.debrisInst.setMatrixAt(i, this._mat4);
        debrisDirty = true;
        continue;
      }
      const k = d.life / d.maxLife;
      d.vy -= 14.5 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (d.y < 0.06) {
        d.y = 0.06;
        d.vy = Math.abs(d.vy) * 0.36;
        d.vx *= 0.62;
        d.vz *= 0.62;
        d.wx *= 0.65;
        d.wy *= 0.65;
        d.wz *= 0.65;
      }
      d.rx += d.wx * dt;
      d.ry += d.wy * dt;
      d.rz += d.wz * dt;
      const sc = d.scale * (1 - k * 0.55);
      this._vecA.set(d.x, d.y, d.z);
      this._euler.set(d.rx, d.ry, d.rz);
      this._quat.setFromEuler(this._euler);
      this._vecB.set(sc * 1.4, sc * 0.65, sc * 0.85);
      this._mat4.compose(this._vecA, this._quat, this._vecB);
      this.debrisInst.setMatrixAt(i, this._mat4);
      if (d.hot) {
        const cool = 1 - Math.min(1, k * 1.4);
        this._color.setRGB(0.2 + cool * 0.95, 0.22 + cool * 0.42, 0.25 - cool * 0.18);
      } else if (d.tintHex !== undefined) {
        this._color.setHex(d.tintHex);
      } else {
        this._color.setRGB(0.22, 0.25, 0.3);
      }
      if (d.smokeTrail && k < 0.72 && Math.random() < dt * 16) {
        this.spawnSmokePuff3D(d.x, d.y, d.z, 0, 0.65, 0, d.scale * 0.9, d.scale * 2.3, 0.34, 0x334155);
      }
      this.debrisInst.setColorAt(i, this._color);
      debrisDirty = true;
      debrisColorDirty = true;
    }
    if (debrisDirty) {
      this.debrisInst.instanceMatrix.needsUpdate = true;
    }
    if (debrisColorDirty && this.debrisInst.instanceColor) {
      this.debrisInst.instanceColor.needsUpdate = true;
    }

    // 6b. Step pooled sheared twisted armor-plate & plank shrapnel
    let shrapnelDirty = false;
    let shrapnelColorDirty = false;
    for (let i = 0; i < MAX_SHRAPNEL; i++) {
      const sh = this.shrapnelPool[i];
      if (!sh.active) continue;
      sh.life += dt;
      if (sh.life >= sh.maxLife) {
        sh.active = false;
        this._mat4.makeScale(0, 0, 0);
        this.shrapnelInst.setMatrixAt(i, this._mat4);
        shrapnelDirty = true;
        continue;
      }
      const k = sh.life / sh.maxLife;
      sh.vy -= 17.5 * dt;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.z += sh.vz * dt;
      if (sh.y < 0.045) {
        sh.y = 0.045;
        if (Math.abs(sh.vy) > 1.1) {
          sh.vy = -sh.vy * 0.35;
          sh.vx *= 0.6;
          sh.vz *= 0.6;
          sh.wx *= 0.55;
          sh.wy *= 0.55;
          sh.wz *= 0.55;
        } else {
          sh.vy = 0;
          sh.vx *= 0.84;
          sh.vz *= 0.84;
          sh.wx *= 0.7;
          sh.wy *= 0.7;
          sh.wz *= 0.7;
        }
      }
      sh.rx += sh.wx * dt;
      sh.ry += sh.wy * dt;
      sh.rz += sh.wz * dt;
      const fadeSc = k > 0.8 ? Math.max(0.001, (1 - k) / 0.2) : 1.0;
      this._vecA.set(sh.x, sh.y, sh.z);
      this._euler.set(sh.rx, sh.ry, sh.rz);
      this._quat.setFromEuler(this._euler);
      this._vecB.set(sh.sx * fadeSc, sh.sy * fadeSc, sh.sz * fadeSc);
      this._mat4.compose(this._vecA, this._quat, this._vecB);
      this.shrapnelInst.setMatrixAt(i, this._mat4);
      if (sh.hot) {
        const cool = 1 - Math.min(1, k * 1.6);
        this._color.setRGB(0.24 + cool * 0.85, 0.24 + cool * 0.38, 0.26 - cool * 0.16);
      } else {
        this._color.setHex(sh.tintHex);
      }
      this.shrapnelInst.setColorAt(i, this._color);
      shrapnelDirty = true;
      shrapnelColorDirty = true;
    }
    if (shrapnelDirty) {
      this.shrapnelInst.instanceMatrix.needsUpdate = true;
    }
    if (shrapnelColorDirty && this.shrapnelInst.instanceColor) {
      this.shrapnelInst.instanceColor.needsUpdate = true;
    }

    // 7. Step pooled additive flat ground shockwave rings (XZ plane)
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const sw = this.shockwavePool[i];
      if (!sw.active) continue;
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        sw.active = false;
        sw.mesh.visible = false;
        continue;
      }
      const k = sw.life / sw.maxLife;
      const easeOut = 1 - (1 - k) * (1 - k) * (1 - k);
      const sc = sw.scale0 + (sw.scale1 - sw.scale0) * easeOut;
      sw.mesh.scale.set(sc, 1, sc);
      sw.mat.opacity = sw.peakOpacity * (1 - k) * (1 - k * 0.35);
    }
  }

  private composeVelocitySpriteMatrix(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    len: number,
    width: number
  ): void {
    this._vecA.set(x, y, z);
    this._vecC.set(dx, dy, dz);
    if (this._vecC.lengthSq() < 1e-6) {
      this._vecC.set(1, 0, 0);
    } else {
      this._vecC.normalize();
    }
    this._vecD.copy(this.camera.position).sub(this._vecA);
    if (this._vecD.lengthSq() < 1e-6) {
      this._vecD.set(0, 1, 0);
    } else {
      this._vecD.normalize();
    }
    this._vecB.crossVectors(this._vecD, this._vecC);
    if (this._vecB.lengthSq() < 1e-5) {
      this._vecB.set(0, 1, 0).cross(this._vecC);
      if (this._vecB.lengthSq() < 1e-5) {
        this._vecB.set(0, 0, 1);
      }
    }
    this._vecB.normalize();
    this._vecD.crossVectors(this._vecC, this._vecB).normalize();
    this._mat4.makeBasis(this._vecC, this._vecB, this._vecD);
    this._vecB.set(len, width, 1);
    this._mat4.scale(this._vecB);
    this._mat4.setPosition(this._vecA);
  }

  private spawnTrailStreak3D(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    colorHex: string,
    boosted: boolean,
    lenMul = 1.0
  ): void {
    if (this.quality === 'low') return;
    const idx = this.trailCursor;
    this.trailCursor = (this.trailCursor + 1) % MAX_PROJ_TRAILS;
    const tp = this.trailPool[idx];
    tp.active = true;
    tp.x = x;
    tp.y = y;
    tp.z = z;
    const lenV = Math.hypot(dx, dy, dz) || 1;
    tp.dx = dx / lenV;
    tp.dy = dy / lenV;
    tp.dz = dz / lenV;
    tp.len = (boosted ? 0.82 : 0.56) * lenMul;
    tp.width = boosted ? 0.24 : 0.16;
    tp.life = 0;
    tp.maxLife = boosted ? 0.25 : 0.16;
    this._color.set(colorHex);
    this.trailInst.setColorAt(idx, this._color);
    if (this.trailInst.instanceColor) {
      this.trailInst.instanceColor.needsUpdate = true;
    }
  }

  private updateTrails3D(dt: number): void {
    let dirty = false;
    for (let i = 0; i < MAX_PROJ_TRAILS; i++) {
      const tp = this.trailPool[i];
      if (!tp.active) continue;
      tp.life += dt;
      if (tp.life >= tp.maxLife) {
        tp.active = false;
        this._mat4.makeScale(0, 0, 0);
        this.trailInst.setMatrixAt(i, this._mat4);
        dirty = true;
        continue;
      }
      const k = 1 - tp.life / tp.maxLife;
      this.composeVelocitySpriteMatrix(
        tp.x,
        tp.y,
        tp.z,
        tp.dx,
        tp.dy,
        tp.dz,
        tp.len * (0.45 + 0.55 * k),
        tp.width * k
      );
      this.trailInst.setMatrixAt(i, this._mat4);
      dirty = true;
    }
    if (dirty) {
      this.trailInst.instanceMatrix.needsUpdate = true;
    }
  }

  private createWeatherCloudTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 128, 128);
    const lobes: [number, number, number, number][] = [
      [64, 64, 54, 0.42],
      [44, 56, 36, 0.34],
      [84, 58, 34, 0.34],
      [58, 82, 34, 0.28],
      [72, 46, 30, 0.26],
    ];
    for (const [lx, ly, r, alpha] of lobes) {
      const grad = ctx.createRadialGradient(lx, ly, r * 0.1, lx, ly, r);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.55, `rgba(245, 250, 255, ${alpha * 0.45})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private createWeatherSplashTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 64, 64);
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
    grad.addColorStop(0.48, 'rgba(255, 255, 255, 0.85)');
    grad.addColorStop(0.72, 'rgba(255, 255, 255, 0.45)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(32, 32, 30, 0, Math.PI * 2);
    ctx.fill();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private resetWeatherSplashes3D(): void {
    this._mat4.makeScale(0, 0, 0);
    for (let i = 0; i < MAX_WEATHER_SPLASHES; i++) {
      this.weatherSplashPool[i].active = false;
      this.weatherSplashInst.setMatrixAt(i, this._mat4);
    }
    this.weatherSplashInst.instanceMatrix.needsUpdate = true;
    this.weatherSplashCursor = 0;
  }

  private spawnWeatherSplash3D(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    scale0: number,
    scale1: number,
    maxLife: number,
    colorHex: number,
    flat: boolean
  ): void {
    const idx = this.weatherSplashCursor;
    this.weatherSplashCursor = (this.weatherSplashCursor + 1) % MAX_WEATHER_SPLASHES;
    const sp = this.weatherSplashPool[idx];
    sp.active = true;
    sp.x = x;
    sp.y = y;
    sp.z = z;
    sp.vx = vx;
    sp.vy = vy;
    sp.vz = vz;
    sp.life = 0;
    sp.maxLife = maxLife;
    sp.scale0 = scale0;
    sp.scale1 = scale1;
    sp.flat = flat;
    this._color.setHex(colorHex);
    this.weatherSplashInst.setColorAt(idx, this._color);
    if (this.weatherSplashInst.instanceColor) {
      this.weatherSplashInst.instanceColor.needsUpdate = true;
    }
  }

  private resolveActiveWeatherMode(snap: Render3DSnapshot): string {
    const rawWeather = snap.map.weather;
    if (rawWeather !== 'clear') return rawWeather;
    if (snap.activeEvent?.kind === 'lightning_storm') return 'rain';
    if (snap.activeEvent?.kind === 'electric_fog') return 'heavy_fog';
    if (snap.activeEvent?.kind === 'meteor_shower') return 'ash';
    if (snap.map.biome === 'volcano' || snap.map.biome === 'foundry') return 'ash';
    return 'clear';
  }

  private updateWeather3D(dt: number, snap: Render3DSnapshot, cx: number, cz: number, tSec: number): void {
    const mode = this.resolveActiveWeatherMode(snap);

    if (mode === 'clear') {
      if (this.weatherInst.visible) this.weatherInst.visible = false;
      if (this.weatherVolumeInst.visible) this.weatherVolumeInst.visible = false;
      if (this.weatherSplashInst.visible) this.weatherSplashInst.visible = false;
      this.weatherModeActive = 'clear';
      this.hasWeatherCamAnchor = false;
      return;
    }

    const activeCount = this.quality === 'low' ? 160 : this.quality === 'medium' ? 360 : MAX_WEATHER_PARTICLES;
    const activeVolCount = this.quality === 'low' ? 18 : this.quality === 'medium' ? 34 : MAX_WEATHER_VOLUMES;
    const activeSplashCap = this.quality === 'low' ? 28 : this.quality === 'medium' ? 56 : MAX_WEATHER_SPLASHES;

    this.weatherInst.visible = true;
    this.weatherVolumeInst.visible = true;
    this.weatherSplashInst.visible = true;

    // Configure per-mode palette & optical opacity cleanly on mode switch
    if (this.weatherModeActive !== mode) {
      this.weatherModeActive = mode;
      for (let i = 0; i < MAX_WEATHER_PARTICLES; i++) {
        if (mode === 'acid_rain') {
          this._color.setHex(i % 4 === 0 ? 0xd9f99d : i % 2 === 0 ? 0xa3e635 : 0x4ade80);
        } else if (mode === 'rain') {
          this._color.setHex(i % 3 === 0 ? 0xe0f2fe : 0x7dd3fc);
        } else if (mode === 'snow') {
          this._color.setHex(i % 4 === 0 ? 0xffffff : i % 2 === 0 ? 0xe0f2fe : 0xcbd5e1);
        } else if (mode === 'ash') {
          // 70% dark/pale burnt ash flakes + 30% glowing hot embers
          const isEmber = i % 10 < 3;
          this._color.setHex(
            isEmber
              ? i % 3 === 0
                ? 0xfef08a
                : i % 2 === 0
                  ? 0xf97316
                  : 0xef4444
              : i % 3 === 0
                ? 0xd6d3d1
                : i % 2 === 0
                  ? 0x78716c
                  : 0x44403c
          );
        } else if (mode === 'sandstorm') {
          this._color.setHex(i % 2 === 0 ? 0xfcd34d : 0xd97706);
        } else {
          this._color.setHex(0xcbd5e1);
        }
        this.weatherInst.setColorAt(i, this._color);
      }
      if (this.weatherInst.instanceColor) this.weatherInst.instanceColor.needsUpdate = true;

      for (let i = 0; i < MAX_WEATHER_VOLUMES; i++) {
        if (mode === 'acid_rain') {
          this._color.setHex(i % 2 === 0 ? 0x65a30d : 0x4ade80);
        } else if (mode === 'snow') {
          this._color.setHex(i % 2 === 0 ? 0xf1f5f9 : 0xbae6fd);
        } else if (mode === 'ash') {
          this._color.setHex(i % 3 === 0 ? 0x9a3412 : 0x44403c);
        } else if (mode === 'sandstorm') {
          this._color.setHex(i % 2 === 0 ? 0xd97706 : 0xb45309);
        } else if (mode === 'rain') {
          this._color.setHex(0x64748b);
        } else {
          this._color.setHex(0x94a3b8);
        }
        this.weatherVolumeInst.setColorAt(i, this._color);
      }
      if (this.weatherVolumeInst.instanceColor) this.weatherVolumeInst.instanceColor.needsUpdate = true;

      this.weatherMat.opacity =
        mode === 'acid_rain'
          ? 0.78
          : mode === 'rain'
            ? 0.62
            : mode === 'snow'
              ? 0.86
              : mode === 'ash'
                ? 0.84
                : mode === 'fog' || mode === 'heavy_fog'
                  ? 0.36
                  : 0.74;

      this.weatherVolumeMat.opacity =
        mode === 'heavy_fog'
          ? 0.34
          : mode === 'snow'
            ? 0.23
            : mode === 'acid_rain'
              ? 0.21
              : mode === 'ash'
                ? 0.24
                : mode === 'sandstorm'
                  ? 0.28
                  : 0.16;

      this.weatherSplashMat.opacity = mode === 'acid_rain' ? 0.88 : mode === 'snow' ? 0.56 : 0.72;
    }

    // World-locked camera offset delta so precipitation does NOT slide artificially with the camera
    let camDx = 0;
    let camDz = 0;
    if (this.hasWeatherCamAnchor) {
      camDx = cx - this.prevWeatherCamX;
      camDz = cz - this.prevWeatherCamZ;
    }
    this.prevWeatherCamX = cx;
    this.prevWeatherCamZ = cz;
    this.hasWeatherCamAnchor = true;

    // Collect active tank physics proxies for aerodynamic bow-waves & slipstream wakes (zero GC)
    let wakeCount = 0;
    for (let i = 0; i < snap.tanks.length && wakeCount < MAX_WAKE_TANKS; i++) {
      const tk = snap.tanks[i];
      if (!tk.alive || tk.dying) continue;
      const tvx = (tk.vx ?? 0) * WORLD_SCALE;
      const tvz = (tk.vy ?? 0) * WORLD_SCALE;
      const tSpd = Math.hypot(tvx, tvz);
      const isTurbo = tk.turboTimer > 0;
      const isAirborne = !(tk.grounded ?? true) || tk.z > 4 || Math.abs(tk.vz ?? 0) > 18;
      if (tSpd < 0.2 && !isTurbo && !isAirborne) continue;

      const proxy = this.wakeTankProxies[wakeCount++];
      proxy.x = tk.x * WORLD_SCALE;
      proxy.y = Math.max(0, tk.z * WORLD_SCALE);
      proxy.z = tk.y * WORLD_SCALE;
      proxy.vx = tvx;
      proxy.vz = tvz;
      proxy.speed = tSpd;
      if (tSpd > 0.15) {
        proxy.dirX = tvx / tSpd;
        proxy.dirZ = tvz / tSpd;
      } else {
        proxy.dirX = Math.cos(tk.bodyAngle);
        proxy.dirZ = Math.sin(tk.bodyAngle);
      }
      proxy.radius = Math.max(0.55, tk.radius * WORLD_SCALE);
      proxy.turbo = isTurbo;
      proxy.airborne = isAirborne;

      // Spawn ground wake splashes / snow plumes / ash eddies behind moving ground tanks
      if (proxy.y < 0.4 && (tSpd > 0.9 || isTurbo)) {
        const emitProb = Math.min(0.85, (tSpd * 0.14 + (isTurbo ? 0.35 : 0)) * (dt * 60));
        if (Math.random() < emitProb) {
          const side = (Math.random() < 0.5 ? -1 : 1) * (proxy.radius * 0.72);
          const perpX = -proxy.dirZ;
          const perpZ = proxy.dirX;
          const sx = proxy.x - proxy.dirX * (proxy.radius * 0.95) + perpX * side;
          const sz = proxy.z - proxy.dirZ * (proxy.radius * 0.95) + perpZ * side;
          if (mode === 'acid_rain' || mode === 'rain') {
            this.spawnWeatherSplash3D(
              sx,
              0.06,
              sz,
              -proxy.vx * 0.28 + perpX * (Math.random() - 0.5) * 1.4,
              0.7 + Math.random() * 1.1,
              -proxy.vz * 0.28 + perpZ * (Math.random() - 0.5) * 1.4,
              0.16,
              0.68,
              0.36,
              mode === 'acid_rain' ? (Math.random() < 0.5 ? 0xa3e635 : 0x4ade80) : 0xbae6fd,
              true
            );
          } else if (mode === 'snow') {
            this.spawnWeatherSplash3D(
              sx,
              0.14,
              sz,
              -proxy.vx * 0.22 + perpX * (Math.random() - 0.5) * 1.8,
              0.9 + Math.random() * 1.3,
              -proxy.vz * 0.22 + perpZ * (Math.random() - 0.5) * 1.8,
              0.28,
              1.15,
              0.62,
              Math.random() < 0.5 ? 0xf8fafc : 0xe0f2fe,
              false
            );
          } else if (mode === 'ash') {
            this.spawnWeatherSplash3D(
              sx,
              0.16,
              sz,
              -proxy.vx * 0.18 + (Math.random() - 0.5) * 1.4,
              1.1 + Math.random() * 1.4,
              -proxy.vz * 0.18 + (Math.random() - 0.5) * 1.4,
              0.22,
              0.95,
              0.65,
              Math.random() < 0.3 ? 0xf97316 : 0x78716c,
              false
            );
          }
        }
      }
    }

    // Ambient acid-rain / rain caustic ground splashes across the arena
    if (mode === 'acid_rain' || mode === 'rain') {
      const dropCount = this.quality === 'low' ? 1 : this.quality === 'medium' ? 2 : 3;
      for (let d = 0; d < dropCount; d++) {
        if (Math.random() < 0.72) {
          this.spawnWeatherSplash3D(
            cx + (Math.random() - 0.5) * 30,
            0.05,
            cz + (Math.random() - 0.5) * 26,
            0,
            0,
            0,
            0.08,
            mode === 'acid_rain' ? 0.56 : 0.44,
            mode === 'acid_rain' ? 0.34 : 0.26,
            mode === 'acid_rain' ? (Math.random() < 0.55 ? 0xa3e635 : 0x84cc16) : 0xbae6fd,
            true
          );
        }
      }
    }

    const span = 36;
    const halfSpan = span * 0.5;
    const heightSpan = 14;
    const windGustX =
      mode === 'snow'
        ? 4.6 + Math.sin(tSec * 0.75) * 2.4
        : mode === 'acid_rain'
          ? 3.8 + Math.sin(tSec * 1.2) * 1.1
          : mode === 'ash'
            ? 1.5 + Math.sin(tSec * 0.55) * 1.2
            : mode === 'sandstorm'
              ? 18.0 + Math.sin(tSec * 1.5) * 4.5
              : mode === 'rain'
                ? 3.2
                : 2.1;
    const windGustZ =
      mode === 'snow'
        ? 1.8 + Math.cos(tSec * 0.62) * 1.6
        : mode === 'acid_rain'
          ? 1.9
          : mode === 'ash'
            ? 0.9 + Math.cos(tSec * 0.48) * 1.0
            : mode === 'sandstorm'
              ? 3.8
              : 0.8;

    const relaxBlend = 1 - Math.exp(-3.4 * dt);

    // 1. Update primary 3D precipitation / ash / snowstorm particles
    for (let i = 0; i < MAX_WEATHER_PARTICLES; i++) {
      if (i >= activeCount) {
        this._mat4.makeScale(0, 0, 0);
        this.weatherInst.setMatrixAt(i, this._mat4);
        continue;
      }

      const wp = this.weatherPool[i];
      wp.ox -= camDx;
      wp.oz -= camDz;

      let targetVx = windGustX * wp.speedMul;
      let targetVy = -4;
      let targetVz = windGustZ * wp.speedMul;

      if (mode === 'acid_rain') {
        targetVy = -24.5 * wp.speedMul;
        targetVx = (windGustX + Math.sin(tSec * 2 + wp.phase) * 0.8) * wp.speedMul;
      } else if (mode === 'rain') {
        targetVy = -21.5 * wp.speedMul;
      } else if (mode === 'snow') {
        const swirl = Math.sin(tSec * 1.85 + wp.phase + wp.oz * 0.28);
        const swirlZ = Math.cos(tSec * 1.45 + wp.phase + wp.ox * 0.28);
        targetVx = windGustX * wp.speedMul + swirl * 2.1;
        targetVy = -(2.9 + Math.sin(tSec * 1.2 + wp.phase) * 0.65) * wp.speedMul;
        targetVz = windGustZ * wp.speedMul + swirlZ * 1.8;
      } else if (mode === 'ash') {
        const isEmber = i % 10 < 3;
        const flutterX = Math.sin(tSec * 1.65 + wp.phase + wp.oy * 0.45) * 1.75;
        const flutterZ = Math.cos(tSec * 1.35 + wp.phase + wp.oy * 0.35) * 1.6;
        targetVx = windGustX * 0.75 + flutterX;
        targetVy = isEmber
          ? (2.35 + Math.sin(tSec * 2.4 + wp.phase) * 0.55) * wp.speedMul
          : -(0.72 + Math.sin(tSec * 1.7 + wp.phase) * 0.38) * wp.speedMul;
        targetVz = windGustZ * 0.75 + flutterZ;
      } else if (mode === 'sandstorm') {
        targetVy = -2.1 * wp.speedMul;
      } else {
        targetVy = -0.65 * wp.speedMul;
        targetVx = windGustX + Math.sin(tSec + wp.phase) * 0.7;
      }

      wp.vx += (targetVx - wp.vx) * relaxBlend;
      wp.vy += (targetVy - wp.vy) * relaxBlend;
      wp.vz += (targetVz - wp.vz) * relaxBlend;

      // Apply aerodynamic tank wake & bow-wave forces from every moving tank!
      const pWorldX = cx + wp.ox;
      const pWorldZ = cz + wp.oz;
      for (let ti = 0; ti < wakeCount; ti++) {
        const tk = this.wakeTankProxies[ti];
        const dx = pWorldX - tk.x;
        const dz = pWorldZ - tk.z;
        const distSq = dx * dx + dz * dz;
        const wakeRadius = tk.radius + (mode === 'snow' || mode === 'ash' ? 3.2 : 2.1);
        if (distSq > wakeRadius * wakeRadius || wp.oy > tk.y + 3.2) continue;

        const dist = Math.sqrt(distSq) + 0.001;
        const invDist = 1 / dist;
        const nx = dx * invDist;
        const nz = dz * invDist;
        const along = dx * tk.dirX + dz * tk.dirZ;
        const energy = Math.min(2.4, tk.speed * 0.34 + (tk.turbo ? 1.15 : 0) + (tk.airborne ? 1.0 : 0));
        const falloff = Math.max(0, 1 - dist / wakeRadius);

        // Bow-wave hull deflection in front/around the tank
        if (dist < tk.radius + 1.55 && wp.oy < tk.y + 2.1) {
          const push = (1 - dist / (tk.radius + 1.55)) * energy * 16.5 * dt;
          wp.vx += nx * push + tk.vx * 0.25 * dt;
          wp.vz += nz * push + tk.vz * 0.25 * dt;
          wp.vy += push * (mode === 'acid_rain' || mode === 'rain' ? 0.32 : 0.72);
        }

        // Trailing slipstream eddy vortex behind tank treads
        if (along < 0.25 && along > -wakeRadius && wp.oy < tk.y + 2.8) {
          const cross = dx * tk.dirZ - dz * tk.dirX;
          const swirlSign = cross >= 0 ? 1 : -1;
          const perpX = -tk.dirZ * swirlSign;
          const perpZ = tk.dirX * swirlSign;
          const swirlForce = falloff * energy * (mode === 'snow' || mode === 'ash' ? 14.5 : 8.5) * dt;
          wp.vx += (perpX * 0.85 - tk.dirX * 0.35) * swirlForce;
          wp.vz += (perpZ * 0.85 - tk.dirZ * 0.35) * swirlForce;
          wp.vy += swirlForce * (mode === 'snow' || mode === 'ash' ? 1.05 : 0.42);
        }
      }

      wp.ox += wp.vx * dt;
      wp.oy += wp.vy * dt;
      wp.oz += wp.vz * dt;

      if (wp.oy < 0.14) {
        wp.oy += heightSpan;
        wp.vy = targetVy;
      } else if (wp.oy > heightSpan + 0.25) {
        wp.oy -= heightSpan;
        wp.vy = targetVy;
      }
      if (wp.ox < -halfSpan) wp.ox += span;
      if (wp.ox > halfSpan) wp.ox -= span;
      if (wp.oz < -halfSpan) wp.oz += span;
      if (wp.oz > halfSpan) wp.oz -= span;

      // Orient & scale each weather particle cleanly by mode + live velocity
      if (mode === 'acid_rain' || mode === 'rain') {
        const stretch = mode === 'acid_rain' ? 0.96 : 0.82;
        const thick = mode === 'acid_rain' ? 0.044 : 0.032;
        this._vecB.set(thick * wp.sizeMul, stretch * wp.speedMul, thick * wp.sizeMul);
        const tiltZ = Math.atan2(wp.vx, Math.max(4, -wp.vy));
        const tiltX = -Math.atan2(wp.vz, Math.max(4, -wp.vy));
        this._euler.set(tiltX, 0, tiltZ);
      } else if (mode === 'snow') {
        const s = 0.085 * wp.sizeMul;
        this._vecB.set(s, s * 0.85, s);
        this._euler.set(tSec * 2.1 + wp.phase, tSec * 1.6 + wp.phase, tSec * 1.1);
      } else if (mode === 'ash') {
        const isEmber = i % 10 < 3;
        if (isEmber) {
          const s = 0.078 * wp.sizeMul;
          this._vecB.set(s, s, s);
        } else {
          // Flat tumbling burnt ash flakes
          const s = 0.115 * wp.sizeMul;
          this._vecB.set(s * 1.25, s * 0.22, s * 0.95);
        }
        this._euler.set(tSec * 2.6 + wp.phase, tSec * 1.9 + wp.phase, tSec * 1.4);
      } else if (mode === 'sandstorm') {
        this._vecB.set(0.58 * wp.sizeMul, 0.06, 0.06);
        this._euler.set(0, -Math.atan2(wp.vz, Math.max(1, wp.vx)), 0);
      } else {
        this._vecB.set(0.28 * wp.sizeMul, 0.12, 0.28 * wp.sizeMul);
        this._euler.set(0, wp.phase, 0);
      }

      this._vecA.set(cx + wp.ox, wp.oy, cz + wp.oz);
      this._quat.setFromEuler(this._euler);
      this._mat4.compose(this._vecA, this._quat, this._vecB);
      this.weatherInst.setMatrixAt(i, this._mat4);
    }
    this.weatherInst.instanceMatrix.needsUpdate = true;

    // 2. Update volumetric billboarded mist / blizzard / miasma / ash cloud banks
    for (let i = 0; i < MAX_WEATHER_VOLUMES; i++) {
      if (i >= activeVolCount) {
        this._mat4.makeScale(0, 0, 0);
        this.weatherVolumeInst.setMatrixAt(i, this._mat4);
        continue;
      }
      const vp = this.weatherVolumePool[i];
      vp.ox -= camDx;
      vp.oz -= camDz;

      const tVx = windGustX * 0.52 * vp.speedMul;
      const tVz = windGustZ * 0.52 * vp.speedMul;
      const tVy = mode === 'ash' ? 0.22 * vp.speedMul : Math.sin(tSec * 0.7 + vp.phase) * 0.14;
      vp.vx += (tVx - vp.vx) * relaxBlend;
      vp.vy += (tVy - vp.vy) * relaxBlend;
      vp.vz += (tVz - vp.vz) * relaxBlend;

      // Low-altitude mist clouds part and billow outward around moving tanks
      if (vp.oy < 3.4) {
        const vxWorld = cx + vp.ox;
        const vzWorld = cz + vp.oz;
        for (let ti = 0; ti < wakeCount; ti++) {
          const tk = this.wakeTankProxies[ti];
          const dx = vxWorld - tk.x;
          const dz = vzWorld - tk.z;
          const distSq = dx * dx + dz * dz;
          const rCloud = tk.radius + 3.6;
          if (distSq < rCloud * rCloud) {
            const dist = Math.sqrt(distSq) + 0.01;
            const push = (1 - dist / rCloud) * Math.min(2.0, tk.speed * 0.3 + 0.4) * 5.2 * dt;
            vp.vx += (dx / dist) * push;
            vp.vz += (dz / dist) * push;
            vp.vy += push * 0.35;
          }
        }
      }

      vp.ox += vp.vx * dt;
      vp.oy += vp.vy * dt;
      vp.oz += vp.vz * dt;

      if (vp.oy < 0.75) vp.oy = 4.9;
      if (vp.oy > 5.3) vp.oy = 0.85;
      if (vp.ox < -halfSpan) vp.ox += span;
      if (vp.ox > halfSpan) vp.ox -= span;
      if (vp.oz < -halfSpan) vp.oz += span;
      if (vp.oz > halfSpan) vp.oz -= span;

      const s = vp.scale * (mode === 'heavy_fog' ? 1.35 : mode === 'acid_rain' ? 0.92 : 1.05);
      this._vecA.set(cx + vp.ox, vp.oy, cz + vp.oz);
      this._vecB.set(s * 1.45, s * 0.75, 1);
      this._mat4.compose(this._vecA, this.camera.quaternion, this._vecB);
      this.weatherVolumeInst.setMatrixAt(i, this._mat4);
    }
    this.weatherVolumeInst.instanceMatrix.needsUpdate = true;

    // 3. Update ground caustic splashes & tank tread wake puffs
    let splashDirty = false;
    for (let i = 0; i < MAX_WEATHER_SPLASHES; i++) {
      const sp = this.weatherSplashPool[i];
      if (!sp.active || i >= activeSplashCap) {
        if (sp.active) {
          sp.active = false;
          this._mat4.makeScale(0, 0, 0);
          this.weatherSplashInst.setMatrixAt(i, this._mat4);
          splashDirty = true;
        }
        continue;
      }
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        sp.active = false;
        this._mat4.makeScale(0, 0, 0);
        this.weatherSplashInst.setMatrixAt(i, this._mat4);
        splashDirty = true;
        continue;
      }
      const k = sp.life / sp.maxLife;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.z += sp.vz * dt;
      if (!sp.flat) {
        sp.vy *= Math.max(0, 1 - 1.8 * dt);
      }
      const sc = (sp.scale0 + (sp.scale1 - sp.scale0) * k) * (1 - k * 0.35);
      this._vecA.set(sp.x, sp.y, sp.z);
      if (sp.flat) {
        this._quat.identity();
      } else {
        this._quat.copy(this.camera.quaternion);
        this._euler.set(Math.PI / 2, 0, 0);
        this._quatB.setFromEuler(this._euler);
        this._quat.multiply(this._quatB);
      }
      this._vecB.set(sc, 1, sc);
      this._mat4.compose(this._vecA, this._quat, this._vecB);
      this.weatherSplashInst.setMatrixAt(i, this._mat4);
      splashDirty = true;
    }
    if (splashDirty) {
      this.weatherSplashInst.instanceMatrix.needsUpdate = true;
    }
  }

  private updateLaserSight3D(snap: Render3DSnapshot, p1: Render3DTankSnapshot | undefined, tSec: number): void {
    if (!this.laserSightEnabled || !p1 || !p1.alive || p1.downed || p1.dying) {
      this.laserSightBeam.visible = false;
      this.laserSightDot.visible = false;
      return;
    }

    const ang = p1.turretAngle;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const sx = p1.x + dx * 20;
    const sy = p1.y + dy * 20;
    const maxLen = 360;
    const ox = snap.map.offsetX;
    const oy = snap.map.offsetY;

    let hitDist = maxLen;
    let hitEnemy = false;

    for (let dist = 8; dist <= maxLen; dist += 8) {
      const rx = sx + dx * dist;
      const ry = sy + dy * dist;
      const col = Math.floor((rx - ox) / TILE_SIZE);
      const row = Math.floor((ry - oy) / TILE_SIZE);
      if (col < 0 || row < 0 || col >= snap.map.cols || row >= snap.map.rows) {
        hitDist = dist;
        break;
      }
      if (snap.map.tiles[row]?.[col] === 'bunker') {
        hitDist = dist;
        break;
      }
      let struck = false;
      for (let j = 0; j < snap.tanks.length; j++) {
        const tk = snap.tanks[j];
        if (!tk.alive || tk.downed || tk.dying || tk.isPlayer || tk.isWingman) continue;
        if (Math.hypot(rx - tk.x, ry - tk.y) <= tk.radius + 4) {
          hitDist = dist;
          hitEnemy = true;
          struck = true;
          break;
        }
      }
      if (struck) break;
    }

    const wy = Math.max(0.45, p1.z * WORLD_SCALE + 0.52);
    const wx1 = sx * WORLD_SCALE;
    const wz1 = sy * WORLD_SCALE;
    const wx2 = (sx + dx * hitDist) * WORLD_SCALE;
    const wz2 = (sy + dy * hitDist) * WORLD_SCALE;

    this._vecA.set(wx1, wy, wz1);
    this._vecB.set(wx2, wy, wz2);
    const len3 = this._vecA.distanceTo(this._vecB);
    if (len3 < 0.08) {
      this.laserSightBeam.visible = false;
      this.laserSightDot.visible = false;
      return;
    }

    this.laserSightBeam.visible = true;
    this.laserSightBeam.position.lerpVectors(this._vecA, this._vecB, 0.5);
    this.laserSightBeam.scale.set(len3, hitEnemy ? 0.045 : 0.028, hitEnemy ? 0.045 : 0.028);
    this.laserSightBeam.rotation.set(0, -ang, 0);
    const bMat = this.laserSightBeam.material as THREE.MeshBasicMaterial;
    bMat.color.setHex(hitEnemy ? 0xf43f5e : 0x38bdf8);
    bMat.opacity = hitEnemy ? 0.72 : 0.36;

    this.laserSightDot.visible = hitDist < maxLen || hitEnemy;
    this.laserSightDot.position.set(wx2, wy, wz2);
    const dotS = hitEnemy ? 0.22 + Math.sin(tSec * 22) * 0.05 : 0.14;
    this.laserSightDot.scale.setScalar(dotS);
    (this.laserSightDot.material as THREE.MeshBasicMaterial).color.setHex(hitEnemy ? 0xfef08a : 0xf43f5e);
  }

  private tick(): void {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    const snap = this.getSnapshot();
    if (!snap) {
      this.scheduleNextFrame();
      return;
    }

    this.rebuildSector(snap.map, snap.biomeHazards);

    // Drain gameplay FX events emitted since last frame
    const fxEvents = this.drainEffects();
    for (let i = 0; i < fxEvents.length; i++) {
      const e = fxEvents[i];
      if (e.kind === 'explosion') this.spawnExplosion3D(e);
      else if (e.kind === 'hit') this.spawnHitSpark3D(e);
      else if (e.kind === 'ricochet') this.spawnRicochetSparks3D(e);
      else if (e.kind === 'electric_spark') this.spawnElectricBurst3D(e);
      else if (e.kind === 'rubble') this.spawnRubble3D(e, snap.map);
      else if (e.kind === 'dmg_text') this.spawnDmgText3D(e);
      else if (e.kind === 'wreck') this.spawnWreck3D(e);
    }

    const tSec = snap.elapsedSeconds;

    // 1. Animate environment (water/magma shader waves, wind sway, jump pads, hazards, portal)
    if (this.waterMesh && this.biomeTex) {
      const isLava = snap.map.biome === 'foundry' || snap.map.biome === 'volcano';
      this.biomeTex.water.offset.x = (tSec * (isLava ? 0.04 : 0.14)) % 1;
      this.biomeTex.water.offset.y = Math.sin(tSec * 0.4) * 0.06;
    }
    if (this.waterShaderUniforms) {
      this.waterShaderUniforms.uTime.value = tSec;
    }
    if (this.vegetationShaderUniforms) {
      this.vegetationShaderUniforms.uTime.value = tSec;
    }
    for (const jpr of this.jumpPadRings) {
      const cyc = ((tSec * 1.4 + jpr.phase) % 1);
      jpr.mesh.position.y = jpr.baseY + cyc * 0.42;
      const sc = 0.42 + cyc * 0.32;
      jpr.mesh.scale.set(sc, 1, sc);
    }
    for (const hzr of this.hazardRings) {
      const pulse = 0.92 + Math.sin(tSec * 3.6 + hzr.phase) * 0.08;
      hzr.mesh.rotation.y = tSec * 0.55 + hzr.phase;
      (hzr.mesh.material as THREE.MeshBasicMaterial).opacity = 0.42 + Math.sin(tSec * 4.2 + hzr.phase) * 0.16;
      const sc = hzr.mesh.scale.y > 0 ? pulse : 1;
      void sc;
    }
    for (const s of this.propSwayList) {
      if (s.mode === 'sway') {
        s.obj.rotation.z =
          Math.sin(tSec * 1.9 + s.phase) * 0.05 + Math.sin(tSec * 3.8 + s.phase * 1.5) * 0.014;
        s.obj.rotation.x = Math.cos(tSec * 1.45 + s.phase * 0.8) * 0.028;
      } else {
        s.obj.rotation.y += dt * 0.75;
      }
    }
    if (this.portalGroup && snap.map.portal) {
      this.portalGroup.visible = snap.map.portal.active;
      this.portalGroup.rotation.y = tSec * 1.9;
    }

    // Sync destroyed bunkers with rising damage smoke, tilt stress, and collapse rubble burst!
    const bhp = snap.map.bunkerHp;
    this.bunkerMeshMap.forEach((mesh, key) => {
      const sep = key.indexOf(',');
      const c = Number(key.slice(0, sep));
      const r = Number(key.slice(sep + 1));
      if (snap.map.tiles[r]?.[c] !== 'bunker') {
        if (mesh.visible) {
          // Bunker just collapsed -> burst dust/rubble & scorched crater!
          const bx = mesh.position.x;
          const bz = mesh.position.z;
          this.spawnExplosion3D({
            kind: 'explosion',
            x: bx / WORLD_SCALE,
            y: bz / WORLD_SCALE,
            z: 8,
            radius: 42,
            color: '#94A3B8',
            big: false,
            crater: true,
          });
        }
        mesh.visible = false;
      } else {
        mesh.visible = true;
        const hp = bhp?.[key];
        const ratio = hp !== undefined ? Math.max(0.24, hp / 120) : 1;
        const stage = ratio >= 0.66 ? 0 : ratio >= 0.33 ? 1 : 2;
        const targetYScale = stage === 0 ? 1 : stage === 1 ? 0.68 : 0.41;
        mesh.scale.y = targetYScale;
        const tiltSeed = ((c * 17 + r * 31) % 7) - 3;
        mesh.rotation.z = stage === 0 ? 0 : tiltSeed * (stage === 1 ? 0.022 : 0.055);
        mesh.rotation.x = stage === 2 ? tiltSeed * 0.032 : 0;
        mesh.position.y = 0;
        if (stage > 0 && Math.random() < (this.quality === 'low' ? 0.02 : stage === 2 ? 0.11 : 0.05)) {
          this.spawnSmokePuff3D(
            mesh.position.x + (Math.random() - 0.5) * 0.55,
            mesh.scale.y * 0.85,
            mesh.position.z + (Math.random() - 0.5) * 0.55,
            (Math.random() - 0.5) * 0.4,
            0.85 + Math.random() * 0.6,
            (Math.random() - 0.5) * 0.4,
            0.24,
            0.86,
            0.9,
            stage === 2 ? 0x1e293b : 0x64748b
          );
        }
      }
    });

    // Sync bridges, moving platforms, electric grids, targets
    for (const br of snap.map.bridges) {
      const entry = this.bridgeMeshes.get(br.id);
      if (entry) {
        if (br.state === 'fallen' && entry.prevState !== 'fallen') {
          const bx = br.x * WORLD_SCALE;
          const bz = br.y * WORLD_SCALE;
          for (let sp = 0; sp < 5; sp++) {
            const ang = (sp / 5) * Math.PI * 2 + Math.random() * 0.5;
            this.spawnWeatherSplash3D(
              bx + Math.cos(ang) * 0.25,
              0.08,
              bz + Math.sin(ang) * 0.25,
              Math.cos(ang) * (1.2 + Math.random() * 1.4),
              2.2 + Math.random() * 1.4,
              Math.sin(ang) * (1.2 + Math.random() * 1.4),
              0.24,
              0.55,
              0.52,
              0x38bdf8,
              false
            );
          }
        }
        entry.prevState = br.state;
        entry.group.visible = br.state !== 'fallen';
        if (br.state === 'cracking') {
          const frac = Math.max(0, Math.min(1, 1 - (br.timer ?? 0) / 1.1));
          entry.group.position.y = -0.04 - frac * 0.14 + Math.sin(tSec * 45) * 0.028;
          entry.group.rotation.z = Math.sin(tSec * 22 + br.id) * (0.04 + frac * 0.09);
          entry.deckMat.color.setHex(0xfbbf24);
          entry.beaconMat.color.setHex(0xef4444);
          entry.beaconMat.emissive.setHex(0xef4444);
          entry.beaconMat.emissiveIntensity = Math.floor(tSec * 14) % 2 === 0 ? 2.4 : 0.4;
        } else {
          entry.group.position.y = -0.03;
          entry.group.rotation.z = 0;
          entry.deckMat.color.setHex(0x94a3b8);
          entry.beaconMat.color.setHex(0x22d3ee);
          entry.beaconMat.emissive.setHex(0x06b6d4);
          entry.beaconMat.emissiveIntensity = 1.25;
        }
      }
    }
    for (const mp of snap.map.movingPlatforms) {
      const m = this.platformMeshes.get(mp.id);
      if (m) {
        m.position.set(mp.x * WORLD_SCALE, 0.0, mp.y * WORLD_SCALE);
      }
    }
    for (const eg of snap.map.electricGrids) {
      const m = this.electricMeshes.get(eg.col * 1000 + eg.row);
      if (m) {
        const cycle = (tSec + eg.phaseOffset) % 4.5;
        const active = cycle >= 2.8;
        const warn = cycle >= 2.0 && !active;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (active) {
          mat.emissiveIntensity = 2.6 + Math.sin(tSec * 36) * 0.6;
          mat.emissive.setHex(0xfef08a);
        } else if (warn) {
          mat.emissiveIntensity = Math.floor(tSec * 12) % 2 === 0 ? 1.2 : 0.2;
          mat.emissive.setHex(0xf59e0b);
        } else {
          mat.emissiveIntensity = 0.08;
        }
      }
    }
    for (const tg of snap.map.targets) {
      const g = this.targetMeshes.get(tg.id);
      if (g) g.visible = tg.alive;
    }

    // Dynamic storm / night / firestorm / weather atmosphere modulation
    const isStorm = snap.activeEvent?.kind === 'lightning_storm';
    const isFog = snap.activeEvent?.kind === 'electric_fog';
    const isBlackout = snap.activeEvent?.kind === 'blackout';
    const isFireStorm = snap.activeEvent?.kind === 'fire_storm';
    const isNight = Boolean(snap.isNightSector) || this.isDarkBiome;
    const weatherMode = this.resolveActiveWeatherMode(snap);
    const fog = this.scene.fog as THREE.FogExp2;
    let fogMult = 1.0;
    let sunMult = 1.0;
    let hemiMult = weatherMode === 'snow' ? 1.15 : 1.0;
    this._color.setHex(this.baseFogColor);
    this._colorB.setHex(this.baseRimColor);
    if (isNight && !this.isDarkBiome) {
      fogMult *= 1.18;
      sunMult *= 0.58;
      hemiMult *= 0.62;
      this._color.lerp(this._colorB.setHex(0x091124), 0.55);
      this._colorB.setHex(0x38bdf8);
    }
    if (weatherMode === 'acid_rain') {
      fogMult *= 1.38;
      this._color.lerp(this._colorB.setHex(0x365314), 0.48);
      this._colorB.setHex(0x84cc16);
    } else if (weatherMode === 'snow') {
      fogMult *= 1.42;
      this._color.lerp(this._colorB.setHex(0xdbeafe), 0.36);
      this._colorB.setHex(0xbae6fd);
    } else if (weatherMode === 'ash') {
      fogMult *= 1.36;
      this._color.lerp(this._colorB.setHex(0x451a03), 0.38);
      this._colorB.setHex(0xf97316);
    } else if (weatherMode === 'sandstorm') {
      fogMult *= 1.55;
      this._color.lerp(this._colorB.setHex(0xb45309), 0.42);
      this._colorB.setHex(0xf59e0b);
    } else if (weatherMode === 'heavy_fog') {
      fogMult *= 1.65;
    } else if (weatherMode === 'fog' || weatherMode === 'rain') {
      fogMult *= 1.24;
    }
    if (isBlackout) {
      fogMult *= 1.52;
      sunMult *= 0.24;
      hemiMult *= 0.32;
      this._color.lerp(this._colorB.setHex(0x05070e), 0.72);
      this._colorB.setHex(0x60a5fa);
    } else if (isFireStorm) {
      fogMult *= 1.3;
      this._color.lerp(this._colorB.setHex(0x451205), 0.46);
      this._colorB.setHex(0xf97316);
    } else if (isFog) {
      fogMult *= 1.45;
    } else if (isStorm) {
      fogMult *= 1.22;
    }
    // Dynamic breathing fog & storm-tinted directional/hemisphere lighting
    const fogBreath =
      weatherMode !== 'clear'
        ? 1 + Math.sin(tSec * 0.34) * 0.09 + Math.sin(tSec * 0.87) * 0.04
        : 1 + Math.sin(tSec * 0.18) * 0.03;
    fog.color.copy(this._color);
    fog.density = this.baseFogDensity * fogMult * fogBreath;
    this.rimLight.color.copy(this._colorB);

    // Subtle weather color tinting on sunlight & sky fill (zero-GC)
    this._color.setHex(this.baseSunColor);
    this._colorB.setHex(this.baseHemiSky);
    if (weatherMode === 'rain') {
      this._color.lerp(this._colorC.setHex(0xcbe0f5), 0.35);
      this._colorB.lerp(this._colorC.setHex(0x6e8fb3), 0.32);
      sunMult *= 0.86;
    } else if (weatherMode === 'acid_rain') {
      this._color.lerp(this._colorC.setHex(0xd9f99d), 0.32);
      this._colorB.lerp(this._colorC.setHex(0x4d7c0f), 0.32);
      sunMult *= 0.82;
    } else if (weatherMode === 'sandstorm') {
      this._color.lerp(this._colorC.setHex(0xfcd34d), 0.38);
      this._colorB.lerp(this._colorC.setHex(0xd97706), 0.28);
      sunMult *= 0.88;
    } else if (weatherMode === 'ash') {
      this._color.lerp(this._colorC.setHex(0xfdba74), 0.3);
      this._colorB.lerp(this._colorC.setHex(0x7c2d12), 0.26);
    } else if (weatherMode === 'snow') {
      this._color.lerp(this._colorC.setHex(0xf0f9ff), 0.36);
      this._colorB.lerp(this._colorC.setHex(0xbae6fd), 0.28);
    } else if (weatherMode === 'heavy_fog') {
      sunMult *= 0.78;
    }
    if (this.ambientFlash > 0.08) {
      this._color.lerp(this._colorC.setHex(0xe0f2fe), Math.min(0.6, this.ambientFlash * 0.65));
      this._colorB.lerp(this._colorC.setHex(0xbae6fd), Math.min(0.55, this.ambientFlash * 0.55));
    }
    this.sunLight.color.copy(this._color);
    this.hemiLight.color.copy(this._colorB);

    // Ambient distant lightning sheet flashes during stormy weather
    const isStormyWeather =
      isStorm ||
      weatherMode === 'rain' ||
      weatherMode === 'acid_rain' ||
      weatherMode === 'sandstorm' ||
      weatherMode === 'heavy_fog';
    if (isStormyWeather) {
      this.ambientLightningTimer -= dt;
      if (this.ambientLightningTimer <= 0) {
        this.ambientFlash = Math.min(0.85, this.ambientFlash + (isStorm ? 0.65 : 0.42));
        this.ambientLightningTimer = (isStorm ? 3.5 : 8.5) + Math.random() * (isStorm ? 5.0 : 9.0);
      }
    }

    this.ambientFlash = Math.max(0, this.ambientFlash - dt * 2.8);
    const fireFlicker = isFireStorm ? 0.14 + Math.sin(tSec * 15) * 0.08 : 0;
    this.sunLight.intensity = this.baseSunIntensity * sunMult + this.ambientFlash * 2.4 + fireFlicker;
    this.hemiLight.intensity = this.baseHemiIntensity * hemiMult + this.ambientFlash * 1.1;

    // Clear per-frame transient beams/rings before tank loop (boss lasers + FX)
    this.clearTempFx();

    // Update nearest biome lamp real-time PointLights around camera target
    const headlightsActive = isNight || isBlackout || isStorm || isFog || isFireStorm || weatherMode === 'heavy_fog';
    if (this.lampPositions.length > 0 && headlightsActive) {
      const sorted = this.lampPositions
        .map((pos) => ({ pos, d: pos.distanceToSquared(this.camTarget) }))
        .sort((a, b) => a.d - b.d);
      for (let i = 0; i < this.lampLights.length; i++) {
        const l = this.lampLights[i];
        const pick = sorted[i];
        if (pick && pick.d < 780) {
          l.position.copy(pick.pos);
          l.color.setHex(
            snap.map.biome === 'volcano' || snap.map.biome === 'foundry' || isFireStorm ? 0xf97316 : 0xfbbf24
          );
          l.intensity = (isBlackout ? 10.5 : isNight ? 8.0 : 6.2) + Math.sin(tSec * 6 + i) * 0.65;
        } else {
          l.intensity = 0;
        }
      }
    } else {
      for (let i = 0; i < this.lampLights.length; i++) {
        this.lampLights[i].intensity = 0;
      }
    }

    // 2. Sync Tanks + player headlight SpotLight + volumetric cones + muzzle flash lights
    const seenTanks = new Set<number>();
    let muzzleLightIdx = 0;
    let foundPlayerLight = false;
    for (const tk of snap.tanks) {
      if (!tk.alive && !tk.dying) continue;
      seenTanks.add(tk.id);
      const modelKey = `${tk.chassis}_${tk.turret}_${tk.topTurret ?? 'none'}_${tk.camoPattern ?? 'solid'}_${tk.decal ?? 'none'}_${tk.primaryColor}_${tk.enemyTier ?? 'p'}_${tk.isPlayer ? 1 : 0}_${tk.isWingman ? 1 : 0}`;
      let entry = this.tankModels.get(tk.id);
      if (!entry || entry.key !== modelKey) {
        if (entry) {
          this.dynamicGroup.remove(entry.parts.root);
          disposeTankModel3D(entry.parts);
        }
        const parts = buildTankModel3D(
          {
            chassis: tk.chassis,
            turret: tk.turret,
            topTurret: tk.topTurret,
            camoPattern: tk.camoPattern,
            decal: tk.decal,
            primary: tk.primaryColor,
            secondary: tk.secondaryColor,
            accent: tk.accentColor,
            glow: tk.glowColor,
            isPlayer: tk.isPlayer,
            isWingman: tk.isWingman,
            enemyTier: tk.enemyTier,
            badgeColor: tk.badgeColor,
          },
          this.sharedTex
        );
        this.dynamicGroup.add(parts.root);
        entry = { key: modelKey, parts };
        this.tankModels.set(tk.id, entry);
      }

      const p = entry.parts;
      const wx = tk.x * WORLD_SCALE;
      const wz = tk.y * WORLD_SCALE;
      const wy = Math.max(0, tk.z * WORLD_SCALE);

      // Jump takeoff & landing volumetric terrain debris + shockwave rings
      const isNowGrounded = (tk.grounded ?? true) && tk.z <= 2.5;
      const prevAir = this.prevTankAirState.get(tk.id);
      if (prevAir) {
        if (prevAir.grounded && !isNowGrounded && (tk.vz ?? 0) > 25) {
          this.spawnJumpShockwave3D(wx, wz, tk.radius * WORLD_SCALE, 'takeoff', p.isBoss ? 1.35 : 0.9, tk.isPlayer);
          prevAir.peakZ = Math.max(prevAir.peakZ, tk.z);
        } else if (!prevAir.grounded && isNowGrounded && prevAir.peakZ > 6) {
          const impact = Math.min(1.6, Math.max(0.5, prevAir.peakZ / 34)) * (p.isBoss ? 1.35 : tk.chassis === 'heavy' ? 1.15 : 1.0);
          this.spawnJumpShockwave3D(wx, wz, tk.radius * WORLD_SCALE, 'landing', impact, tk.isPlayer);
          prevAir.peakZ = 0;
        } else if (!isNowGrounded) {
          prevAir.peakZ = Math.max(prevAir.peakZ, tk.z);
        } else {
          prevAir.peakZ = 0;
        }
        prevAir.grounded = isNowGrounded;
      } else {
        this.prevTankAirState.set(tk.id, { grounded: isNowGrounded, peakZ: isNowGrounded ? 0 : tk.z });
      }

      p.root.position.set(wx, 0, wz);
      p.bodyGroup.position.y = wy;
      p.bodyGroup.rotation.y = -tk.bodyAngle;
      p.turretGroup.rotation.y = -(tk.turretAngle - tk.bodyAngle);
      p.barrelGroup.position.x = (p.isBoss || tk.chassis === 'heavy' ? 0.27 : tk.chassis === 'scout' ? 0.18 : 0.22) - Math.min(0.18, tk.recoil * 0.032);
      // Tactile hull recoil pitch & roll + crisp muzzle spark burst on rising recoil edge
      const prevRec = this.prevTankRecoil.get(tk.id) ?? 0;
      const relAng = tk.turretAngle - tk.bodyAngle;
      const kickMag = Math.min(0.14, tk.recoil * 0.022);
      const targetPitch = Math.cos(relAng) * kickMag;
      const targetRoll = -Math.sin(relAng) * kickMag * 0.85;
      p.bodyGroup.rotation.z = THREE.MathUtils.damp(p.bodyGroup.rotation.z, targetPitch, 16, dt);
      p.bodyGroup.rotation.x = THREE.MathUtils.damp(p.bodyGroup.rotation.x, targetRoll, 16, dt);
      if (tk.recoil > 1.4 && tk.recoil > prevRec + 0.75) {
        const muzzleDist = p.isBoss ? 1.55 : tk.chassis === 'heavy' ? 1.15 : 0.92;
        const mfx = wx + Math.cos(tk.turretAngle) * muzzleDist;
        const mfz = wz + Math.sin(tk.turretAngle) * muzzleDist;
        const mfy = wy + 0.42;
        const mSparks = this.quality === 'low' ? 3 : 6;
        for (let si = 0; si < mSparks; si++) {
          const spAng = tk.turretAngle + (Math.random() - 0.5) * 0.75;
          const spSpd = 3.5 + Math.random() * 5.2;
          this.spawnSpark3D(
            'ricochet',
            mfx,
            mfy,
            mfz,
            Math.cos(spAng) * spSpd,
            0.8 + Math.random() * 2.2,
            Math.sin(spAng) * spSpd,
            0.14 + Math.random() * 0.1,
            0.036,
            si % 2 === 0 ? 0xffffff : 0xfde047
          );
        }
        this.spawnSmokePuff3D(
          mfx,
          mfy,
          mfz,
          Math.cos(tk.turretAngle) * 1.4,
          0.65,
          Math.sin(tk.turretAngle) * 1.4,
          0.14,
          0.46,
          0.28,
          0xcbd5e1
        );
        if (tk.isPlayer) {
          const isHeavyShot =
            tk.turret === 'railgun' ||
            tk.turret === 'mortar' ||
            tk.turret === 'precision' ||
            tk.chassis === 'heavy' ||
            tk.recoil > 4.5;
          const kickBack = isHeavyShot ? 0.24 : 0.09;
          this.addTrauma(
            isHeavyShot ? 0.16 : 0.065,
            -Math.cos(tk.turretAngle) * kickBack,
            -Math.sin(tk.turretAngle) * kickBack,
            isHeavyShot ? 0.08 : 0.03,
            isHeavyShot ? 0.16 : 0.06,
            0xfef08a
          );
        }
      }
      this.prevTankRecoil.set(tk.id, tk.recoil);
      const targetBarrelPitch =
        p.isBoss && (tk.bossSpecialTelegraph?.kind === 'mortar_rain' || tk.bossSpecialTelegraph?.kind === 'rocket_barrage')
          ? 0.48 * tk.bossSpecialTelegraph.progress
          : p.isBoss && tk.bossSpecialTelegraph?.kind === 'shock_slam'
            ? -0.22 * tk.bossSpecialTelegraph.progress
            : 0;
      p.barrelGroup.rotation.z = THREE.MathUtils.damp(p.barrelGroup.rotation.z, targetBarrelPitch, 10, dt);
      p.muzzleGlow.visible = tk.recoil > 2.2;

      // Compact top turret upgrade: swivels & kicks back ONLY when firing, emitting real muzzle flash + smoke!
      if (p.rwsGroup) {
        const rwsRec = tk.topTurretRecoil ?? 0;
        let targetRelYaw = 0;
        if (rwsRec > 0.04 && typeof tk.topTurretAngle === 'number') {
          let diff = -(tk.topTurretAngle - tk.turretAngle);
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          targetRelYaw = diff;
        }
        p.rwsGroup.rotation.y = THREE.MathUtils.damp(p.rwsGroup.rotation.y, targetRelYaw, rwsRec > 0.04 ? 22 : 6, dt);
        p.rwsGroup.position.x = -0.04 - rwsRec * 0.12;
        p.rwsGroup.rotation.z = rwsRec * 0.13;
        if (p.rwsMuzzleGlow) {
          p.rwsMuzzleGlow.visible = rwsRec > 0.55;
        }
        if (rwsRec > 0.72) {
          const prevRwsT = this.rwsBurstTimers.get(tk.id) ?? -1;
          if (tSec - prevRwsT > 0.14 || prevRwsT > tSec) {
            this.rwsBurstTimers.set(tk.id, tSec);
            const rAng = tk.topTurretAngle ?? tk.turretAngle;
            const rCos = Math.cos(rAng);
            const rSin = Math.sin(rAng);
            const rx = wx + rCos * 0.68;
            const ry = wy + (p.isBoss ? 1.72 : 1.05);
            const rz = wz + rSin * 0.68;
            const isRocket = tk.topTurret === 'rocket_single' || tk.topTurret === 'rocket_double';
            this.spawnEmber3D(
              'muzzle',
              rx,
              ry,
              rz,
              rCos * 2.6,
              0.25,
              rSin * 2.6,
              isRocket ? 0.42 : 0.24,
              isRocket ? 1.05 : 0.58,
              isRocket ? 0.16 : 0.09,
              0xffffff,
              isRocket ? 0xf97316 : 0xfacc15,
              isRocket ? 2.5 : 1.9
            );
            if (this.quality !== 'low') {
              this.spawnSmokePuff3D(
                rx + (isRocket ? -rCos * 0.35 : rCos * 0.1),
                ry + 0.05,
                rz + (isRocket ? -rSin * 0.35 : rSin * 0.1),
                rCos * (isRocket ? -1.4 : 1.1),
                0.65,
                rSin * (isRocket ? -1.4 : 1.1),
                isRocket ? 0.22 : 0.12,
                isRocket ? 0.72 : 0.42,
                isRocket ? 0.48 : 0.28,
                0x94a3b8
              );
            }
          }
        }
      }

      // G15 & N54 enemy missile pod firing recoil, additive launch flash & backblast smoke!
      if (p.enemyPods && p.enemyPods.length > 0) {
        const podRec = tk.enemyPodRecoil ?? 0;
        const isN54Pod = tk.enemyTier === 'heavy' || tk.enemyTier === 'gatling' || tk.enemyTier === 'mortar';
        const basePitch = isN54Pod ? (tk.enemyTier === 'mortar' ? 0.38 : 0.14) : 0.26;
        for (let pi = 0; pi < p.enemyPods.length; pi++) {
          const pg = p.enemyPods[pi];
          pg.position.x = -0.08 - podRec * 0.12;
          pg.rotation.z = basePitch + podRec * 0.14;
          const pf = p.enemyPodFlashes?.[pi];
          if (pf) {
            pf.visible = podRec > 0.52;
            if (pf.visible) {
              const s = (isN54Pod ? 0.34 : 0.24) * (0.65 + podRec * 0.65);
              pf.scale.setScalar(s);
            }
          }
        }
        if (podRec > 0.72) {
          const prevPodT = this.enemyPodBurstTimers.get(tk.id) ?? -1;
          if (tSec - prevPodT > 0.18) {
            this.enemyPodBurstTimers.set(tk.id, tSec);
            const pCos = Math.cos(tk.turretAngle);
            const pSin = Math.sin(tk.turretAngle);
            for (const side of [-1, 1]) {
              const lx = wx - pCos * 0.42 + -pSin * side * 0.42;
              const lz = wz - pSin * 0.42 + pCos * side * 0.42;
              const ly = wy + (isN54Pod ? 1.15 : 0.85);
              this.spawnEmber3D(
                'muzzle',
                wx + pCos * 0.45 - pSin * side * 0.42,
                ly,
                wz + pSin * 0.45 + pCos * side * 0.42,
                pCos * 2.2,
                0.5,
                pSin * 2.2,
                0.36,
                0.95,
                0.18,
                0xffffff,
                isN54Pod ? 0xf59e0b : 0xef4444,
                2.4
              );
              if (this.quality !== 'low') {
                this.spawnSmokePuff3D(
                  lx,
                  ly,
                  lz,
                  -pCos * 1.8 + (Math.random() - 0.5) * 0.5,
                  0.65,
                  -pSin * 1.8 + (Math.random() - 0.5) * 0.5,
                  0.24,
                  0.82,
                  0.62,
                  0x64748b
                );
              }
            }
          }
        }
      }

      // Trigger crisp real-time muzzle flash PointLight + additive muzzle blast cone + directional recoil kick
      if (tk.recoil > 2.6) {
        const mx = wx + Math.cos(tk.turretAngle) * (p.isBoss ? 1.55 : 1.12);
        const my = wy + (p.isBoss ? 0.85 : 0.62);
        const mz = wz + Math.sin(tk.turretAngle) * (p.isBoss ? 1.55 : 1.12);
        if (muzzleLightIdx < this.muzzleLights.length) {
          const ml = this.muzzleLights[muzzleLightIdx++];
          ml.light.color.set(tk.glowColor || '#FDE047');
          ml.light.position.set(mx, my, mz);
          ml.light.intensity = p.isBoss ? 22 : 13;
          ml.life = 0.095;
        }
        const prevMuzzleT = this.muzzleBurstTimers.get(tk.id) ?? -1;
        if (tSec - prevMuzzleT > 0.09 || prevMuzzleT > tSec) {
          this.muzzleBurstTimers.set(tk.id, tSec);
          this._color.set(tk.glowColor || '#FDE047');
          const mzHex = this._color.getHex();
          const fCos = Math.cos(tk.turretAngle);
          const fSin = Math.sin(tk.turretAngle);
          this.spawnEmber3D(
            'muzzle',
            mx,
            my,
            mz,
            fCos * 2.2,
            0.25,
            fSin * 2.2,
            p.isBoss ? 0.52 : 0.34,
            p.isBoss ? 1.35 : 0.82,
            0.12,
            0xffffff,
            mzHex,
            p.isBoss ? 2.8 : 2.1
          );
          if (this.quality !== 'low') {
            this.spawnSmokePuff3D(
              mx + fCos * 0.14,
              my + 0.04,
              mz + fSin * 0.14,
              fCos * 1.4,
              0.7,
              fSin * 1.4,
              p.isBoss ? 0.28 : 0.16,
              p.isBoss ? 0.85 : 0.52,
              0.34,
              0x94a3b8
            );
          }
          if (tk.isPlayer || p.isBoss) {
            this.addTrauma(
              p.isBoss ? 0.16 : 0.09,
              -fCos * (p.isBoss ? 0.12 : 0.07),
              -fSin * (p.isBoss ? 0.12 : 0.07),
              0,
              p.isBoss ? 0.14 : 0.08,
              mzHex
            );
          }
        }
      }

      // Tank volumetric headlight cones & emissive lenses
      if (p.headlightCones && p.headlightMat && p.headlightLensMat) {
        const showBeam = headlightsActive && tk.alive && !tk.downed && !tk.dying;
        for (const cone of p.headlightCones) {
          cone.visible = showBeam;
        }
        p.headlightMat.opacity = isBlackout ? 0.36 : isNight ? 0.27 : 0.16;
        p.headlightLensMat.emissiveIntensity = showBeam ? (isBlackout ? 3.2 : 2.3) : 0.32;
      }

      // Dynamic player tank real-time SpotLight + tactical fill light
      if (tk.isPlayer && !foundPlayerLight) {
        foundPlayerLight = true;
        const hAng = tk.bodyAngle;
        const hx = wx + Math.cos(hAng) * 0.68;
        const hz = wz + Math.sin(hAng) * 0.68;
        this.playerLight.position.set(
          wx + Math.cos(tk.turretAngle) * 1.35,
          wy + 1.05,
          wz + Math.sin(tk.turretAngle) * 1.35
        );
        this.playerLight.intensity = isBlackout ? 10.5 : isFog ? 9.5 : isNight ? 6.5 : 1.6;
        this.headlightSpot.position.set(hx, wy + 0.72, hz);
        this.headlightSpot.target.position.set(hx + Math.cos(hAng) * 8.5, 0.05, hz + Math.sin(hAng) * 8.5);
        this.headlightSpot.intensity = isBlackout ? 54 : isNight ? 36 : isFog ? 26 : 4.5;
      }

      // Ground contact shadow stays anchored to y=0 & softens when airborne
      const sScale = Math.max(0.55, 1 - wy * 0.22) * p.baseScale;
      p.contactShadow.scale.set(1.55 * sScale, 1, 1.38 * sScale);
      (p.contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.18, (p.isDrone ? 0.45 : 0.72) - wy * 0.2);

      // Update dynamic hit flash, cryo frost, & boss phase tint
      if (tk.flashTimer > 0) {
        p.primaryMat.emissive.setHex(0xffffff);
        p.primaryMat.emissiveIntensity = 1.4;
      } else if (tk.cryoTimer && tk.cryoTimer > 0) {
        p.primaryMat.emissive.setHex(0x38bdf8);
        p.primaryMat.emissiveIntensity = 0.58 + Math.sin(tSec * 8) * 0.14;
        p.primaryMat.color.set('#BAE6FD');
      } else if (tk.bossPhase3) {
        p.primaryMat.emissive.setHex(0xf97316);
        p.primaryMat.emissiveIntensity = 0.55 + Math.sin(tSec * 14) * 0.25;
      } else if (tk.bossEnraged) {
        p.primaryMat.emissive.setHex(0xef4444);
        p.primaryMat.emissiveIntensity = 0.3 + Math.sin(tSec * 9) * 0.15;
      } else {
        p.primaryMat.emissive.setHex(0x000000);
        p.primaryMat.emissiveIntensity = 0;
        p.primaryMat.color.set(tk.primaryColor);
      }

      // Boss 3D Multi-Node Weakpoint Cores (Rear Reactor + Left/Right Sponsons) & Phase Thrusters/Rings
      if (p.isBoss) {
        const exposed = Boolean(tk.bossWeakpointExposed);
        const phase = tk.bossPhase ?? (tk.bossPhase3 ? 3 : tk.bossEnraged ? 2 : 1);

        if (p.bossWeakpoints && p.bossWeakpoints.length > 0) {
          for (const wp of p.bossWeakpoints) {
            const flashTimer =
              wp.zone === 'rear'
                ? (tk.bossWpFlashRear ?? 0)
                : wp.zone === 'left'
                  ? (tk.bossWpFlashLeft ?? 0)
                  : (tk.bossWpFlashRight ?? 0);
            const nodeExposed =
              wp.zone === 'rear' ? exposed || phase >= 3 : exposed || phase >= 2;
            const isFlashing = flashTimer > 0;
            const blinkOn = isFlashing && Math.floor(tSec * 28) % 2 === 0;

            if (wp.zone === 'rear' && wp.flaps.length >= 2) {
              const targetOpen = nodeExposed ? 0.96 : phase >= 2 ? 0.36 : 0.05;
              wp.flaps[0].rotation.y = THREE.MathUtils.damp(wp.flaps[0].rotation.y, targetOpen, 12, dt);
              wp.flaps[1].rotation.y = THREE.MathUtils.damp(wp.flaps[1].rotation.y, -targetOpen, 12, dt);
            } else if (wp.flaps.length >= 1) {
              const sideSign = wp.zone === 'left' ? -1 : 1;
              const targetTilt = nodeExposed ? sideSign * 1.15 : 0.05 * sideSign;
              wp.flaps[0].rotation.x = THREE.MathUtils.damp(wp.flaps[0].rotation.x, targetTilt, 12, dt);
              wp.flaps[0].position.y = THREE.MathUtils.damp(
                wp.flaps[0].position.y,
                nodeExposed ? 0.14 : 0.02,
                12,
                dt
              );
            }

            const baseScaleX = wp.zone === 'rear' ? 0.26 : 0.24;
            const baseScaleY = wp.zone === 'rear' ? 0.24 : 0.18;
            const baseScaleZ = wp.zone === 'rear' ? 0.34 : 0.18;
            const pulse = isFlashing
              ? blinkOn
                ? 1.38
                : 1.12
              : nodeExposed
                ? 1.14 + Math.sin(tSec * 15) * 0.16
                : 0.9 + Math.sin(tSec * 4) * 0.04;
            wp.core.scale.set(baseScaleX * pulse, baseScaleY * pulse, baseScaleZ * pulse);

            if (isFlashing) {
              wp.mat.color.setHex(blinkOn ? 0xffffff : 0xfacc15);
              wp.mat.emissive.setHex(blinkOn ? 0xffffff : 0xf43f5e);
              wp.mat.emissiveIntensity = blinkOn ? 4.8 : 2.5;
            } else if (nodeExposed) {
              wp.mat.color.setHex(0xf43f5e);
              wp.mat.emissive.setHex(phase === 3 ? 0xf97316 : 0xf43f5e);
              wp.mat.emissiveIntensity = 2.6 + Math.sin(tSec * 12) * 0.45;
            } else {
              wp.mat.color.setHex(0x9f1239);
              wp.mat.emissive.setHex(phase >= 2 ? 0xea580c : 0xbe185d);
              wp.mat.emissiveIntensity = phase >= 2 ? 0.9 : 0.35;
            }

            wp.halo.visible = (nodeExposed || isFlashing) && !tk.dying;
            if (wp.halo.visible) {
              wp.halo.rotation.y = tSec * (isFlashing ? 8 : 3.2);
              const hMat = wp.halo.material as THREE.MeshBasicMaterial;
              hMat.color.setHex(blinkOn ? 0xffffff : exposed ? 0xfacc15 : 0xf43f5e);
              hMat.opacity = isFlashing ? 0.96 : 0.65 + Math.sin(tSec * 10) * 0.25;
              const hBase = wp.zone === 'rear' ? 0.48 : 0.36;
              const hScale = hBase * (isFlashing ? 1.24 : 1 + Math.sin(tSec * 8) * 0.12);
              wp.halo.scale.set(hScale, 1, hScale);
            }
          }
        }

        if (p.bossPhaseFlames) {
          for (let fi = 0; fi < p.bossPhaseFlames.length; fi++) {
            const fl = p.bossPhaseFlames[fi];
            fl.visible = phase >= 2 && !tk.dying;
            if (fl.visible) {
              const fScale = (phase === 3 ? 1.45 : 0.95) + Math.sin(tSec * 28 + fi * 2.1) * 0.24;
              fl.scale.set(0.09, 0.36 * fScale, 0.09);
            }
          }
        }

        if (p.bossPhaseRing) {
          p.bossPhaseRing.visible = phase >= 2 && !tk.dying;
          if (p.bossPhaseRing.visible) {
            const pMat = p.bossPhaseRing.material as THREE.MeshBasicMaterial;
            pMat.color.setHex(exposed ? 0xfacc15 : phase === 3 ? 0xf97316 : 0xf59e0b);
            const rScale = 1.32 + Math.sin(tSec * (phase === 3 ? 11 : 5)) * 0.08;
            p.bossPhaseRing.scale.set(rScale, 1, rScale);
            p.bossPhaseRing.rotation.y = tSec * (phase === 3 ? 2.4 : 1.1);
          }
        }

        if (p.bossPhaseRingOuter) {
          p.bossPhaseRingOuter.visible = phase === 3 && !tk.dying;
          if (p.bossPhaseRingOuter.visible) {
            const oMat = p.bossPhaseRingOuter.material as THREE.MeshBasicMaterial;
            oMat.color.setHex(exposed ? 0xf43f5e : 0xef4444);
            oMat.opacity = 0.42 + Math.sin(tSec * 14) * 0.22;
            const oScale = 1.62 + Math.cos(tSec * 9) * 0.1;
            p.bossPhaseRingOuter.scale.set(oScale, 1, oScale);
            p.bossPhaseRingOuter.rotation.y = -tSec * 1.9;
          }
        }
      }

      p.shieldSphere.visible = tk.shield > 0 && tk.maxShield > 0;
      if (p.shieldSphere.visible) {
        p.shieldSphere.rotation.y = tSec * 1.4;
        (p.shieldSphere.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.2 * (tk.shield / Math.max(1, tk.maxShield));
      }
      p.deflectorRing.visible = tk.deflectorTimer > 0;
      if (p.deflectorRing.visible) {
        const pulse = 1 + Math.sin(tSec * 18) * 0.12;
        p.deflectorRing.scale.set(pulse, 1, pulse);
      }
      if (p.frontShieldArc) {
        p.frontShieldArc.visible = tk.alive && !tk.dying;
      }
      if (p.rotorGroup) {
        p.rotorGroup.rotation.y = tSec * 24 + tk.id;
      }
      if (p.prestigeRing) {
        p.prestigeRing.visible = snap.prestigeLevel > 0 && !tk.downed;
      }
      for (const fl of p.turboFlames) {
        fl.visible = tk.turboTimer > 0;
        if (fl.visible) fl.scale.y = 0.28 + Math.random() * 0.22;
      }

      // Billboard overhead HP bar toward camera
      p.hpBarGroup.visible = !tk.dying && (tk.hp < tk.maxHp || tk.shield < tk.maxShield || tk.isPlayer || p.isBoss || tk.downed);
      p.hpBarGroup.position.y = wy + (p.isBoss ? 1.55 : p.isDrone ? 0.95 : 1.05);
      p.hpBarGroup.quaternion.copy(this.camera.quaternion);
      const hpRatio = Math.max(0.01, Math.min(1, tk.hp / Math.max(1, tk.maxHp)));
      const fullW = p.isBoss ? 1.38 : 0.86;
      p.hpFill.scale.x = fullW * hpRatio;
      p.hpFill.position.x = -fullW * 0.5 * (1 - hpRatio);
      if (tk.downed) p.hpFillMat.color.setHex(0xfacc15);
      else if (tk.isPlayer) p.hpFillMat.color.setHex(hpRatio < 0.3 ? 0xef4444 : 0x22c55e);
      else if (tk.isWingman) p.hpFillMat.color.setHex(0x38bdf8);
      else p.hpFillMat.color.setHex(0xef4444);

      const shRatio = tk.maxShield > 0 ? Math.max(0, Math.min(1, tk.shield / tk.maxShield)) : 0;
      p.shieldFill.visible = shRatio > 0;
      if (p.shieldFill.visible) {
        p.shieldFill.scale.x = fullW * shRatio;
        p.shieldFill.position.x = -fullW * 0.5 * (1 - shRatio);
      }

      // Tactical 3D reload/charge & ability status rings around player tank
      if (p.statusRingsGroup && p.reloadSegments && p.abilitySegments && p.reloadOnMat && p.abilityOnMat && p.ringDimMat) {
        const showRings = tk.isPlayer && tk.alive && !tk.downed && !tk.dying;
        p.statusRingsGroup.visible = showRings;
        if (showRings) {
          const chargeFrac = tk.chargeRatio ?? 0;
          const fireInterval = 1 / Math.max(0.2, tk.fireRate ?? 1.5);
          const reloadFrac = Math.max(0, Math.min(1, 1 - (tk.fireCooldown ?? 0) / fireInterval));
          const isCharging = chargeFrac > 0.05;
          const outerSegs = Math.round((isCharging ? chargeFrac : reloadFrac) * p.reloadSegments.length);
          p.reloadOnMat.color.setHex(
            isCharging ? (chargeFrac >= 0.96 ? 0x67e8f9 : 0x38bdf8) : reloadFrac >= 0.98 ? 0xfacc15 : 0xf59e0b
          );
          for (let si = 0; si < p.reloadSegments.length; si++) {
            p.reloadSegments[si].material = si < outerSegs ? p.reloadOnMat : p.ringDimMat;
          }

          const abFrac = tk.abilityRatio ?? 1;
          const abSegs = Math.round(abFrac * p.abilitySegments.length);
          p.abilityOnMat.color.setHex(tk.abilityReady ? 0x34d399 : 0x0ea5e9);
          for (let si = 0; si < p.abilitySegments.length; si++) {
            p.abilitySegments[si].material = si < abSegs ? p.abilityOnMat : p.ringDimMat;
          }
        }
      }
      // Render Telegraphed Boss Special Attacks & Active Sweeping Laser directly in 3D
      if (tk.bossSpecialTelegraph && !tk.dying) {
        const tg = tk.bossSpecialTelegraph;
        const blink = Math.floor(tSec * (12 + tg.progress * 18)) % 2 === 0;
        if (tg.kind === 'sweep_laser') {
          const arc = tg.sweepArc ?? 1.15;
          const dir = tg.sweepDir ?? 1;
          const startAng = tg.angle;
          const endAng = startAng + dir * arc;
          const beamLen = 19;
          this.addSweepSector(
            wx,
            wz,
            beamLen,
            startAng,
            dir * arc,
            blink ? '#F43F5E' : '#FACC15',
            0.16 + tg.progress * 0.16
          );
          this.addLineBeam(
            wx + Math.cos(startAng) * 0.9,
            wy + 0.62,
            wz + Math.sin(startAng) * 0.9,
            wx + Math.cos(startAng) * beamLen,
            wy + 0.62,
            wz + Math.sin(startAng) * beamLen,
            0.1,
            blink ? '#FEF08A' : '#F97316',
            0.9
          );
          this.addLineBeam(
            wx + Math.cos(endAng) * 0.9,
            wy + 0.62,
            wz + Math.sin(endAng) * 0.9,
            wx + Math.cos(endAng) * beamLen,
            wy + 0.62,
            wz + Math.sin(endAng) * beamLen,
            0.075,
            '#F43F5E',
            0.65
          );
          this.addChargeOrb(
            wx + Math.cos(tk.turretAngle) * 1.15,
            wy + 0.62,
            wz + Math.sin(tk.turretAngle) * 1.15,
            0.18 + tg.progress * 0.34,
            blink ? '#FEF08A' : '#38BDF8',
            0.92
          );
        } else if ((tg.kind === 'mortar_rain' || tg.kind === 'rocket_barrage') && tg.targets) {
          const isRocket = tg.kind === 'rocket_barrage';
          this.addChargeOrb(
            wx + Math.cos(tk.turretAngle) * 1.05,
            wy + (isRocket ? 1.05 : 0.85),
            wz + Math.sin(tk.turretAngle) * 1.05,
            0.16 + tg.progress * 0.25,
            isRocket ? '#F43F5E' : '#FDE047',
            0.88
          );
          for (const tPos of tg.targets) {
            const tx = tPos.x * WORLD_SCALE;
            const tz = tPos.y * WORLD_SCALE;
            const rad = Math.max(0.85, tPos.r * WORLD_SCALE);
            this.addGroundRing(tx, tz, rad, blink ? '#EF4444' : isRocket ? '#FB923C' : '#FDE047', 0.9);
            this.addGroundDisc(tx, tz, rad * Math.max(0.15, tg.progress), isRocket ? '#EF4444' : '#F97316', 0.34);
            this.addLineBeam(tx, isRocket ? 8 : 10, tz, tx, 0.08, tz, 0.06, isRocket ? '#FB923C' : '#FDE047', 0.48 + tg.progress * 0.4);
          }
        } else if (tg.kind === 'spiral_ring') {
          const spokes = tg.count ?? 10;
          const baseAng = tg.angle;
          this.addChargeOrb(wx, wy + 0.72, wz, 0.24 + tg.progress * 0.38, blink ? '#FB923C' : '#FDE047', 0.85);
          for (let i = 0; i < spokes; i++) {
            const ang = baseAng + (Math.PI * 2 * i) / spokes;
            this.addLineBeam(
              wx + Math.cos(ang) * 0.9,
              wy + 0.56,
              wz + Math.sin(ang) * 0.9,
              wx + Math.cos(ang) * (5 + tg.progress * 11),
              wy + 0.56,
              wz + Math.sin(ang) * (5 + tg.progress * 11),
              0.065,
              blink ? '#FB923C' : '#FACC15',
              0.55 + tg.progress * 0.35
            );
          }
        } else if (tg.kind === 'mine_barrage' && tg.targets) {
          this.addGroundRing(wx, wz, 2.2, '#F59E0B', 0.65);
          for (const mPos of tg.targets) {
            const mx = mPos.x * WORLD_SCALE;
            const mz = mPos.y * WORLD_SCALE;
            this.addLineBeam(wx, wy + 0.65, wz, mx, 0.14, mz, 0.05, '#F59E0B', 0.7);
            this.addGroundRing(mx, mz, Math.max(0.85, mPos.r * WORLD_SCALE * 0.5), blink ? '#EF4444' : '#FACC15', 0.8);
            this.addGroundDisc(mx, mz, Math.max(0.4, mPos.r * WORLD_SCALE * 0.35 * tg.progress), '#F59E0B', 0.34);
          }
        } else if (tg.kind === 'shock_slam') {
          const rad = (tg.radius ?? 165) * WORLD_SCALE;
          this.addGroundRing(wx, wz, rad, blink ? '#EF4444' : '#F97316', 0.9);
          this.addGroundRing(wx, wz, rad * Math.max(0.18, tg.progress), '#FDE047', 0.82);
          this.addGroundDisc(wx, wz, rad * Math.max(0.18, tg.progress), '#EF4444', 0.24 + tg.progress * 0.16);
          this.addChargeOrb(wx, wy + 0.55, wz, 0.4 + tg.progress * 0.8, '#F97316', 0.45);
        }
      } else if (tk.bossLaserTelegraph && tk.bossLaserTelegraph > 0) {
        const ang = tk.bossLaserStartAngle ?? tk.turretAngle;
        this.addLineBeam(
          wx + Math.cos(ang) * 0.9,
          wy + 0.62,
          wz + Math.sin(ang) * 0.9,
          wx + Math.cos(ang) * 18,
          wy + 0.62,
          wz + Math.sin(ang) * 18,
          0.09,
          '#FACC15',
          Math.floor(tSec * 16) % 2 === 0 ? 0.75 : 0.25
        );
      } else if (tk.bossLaserActive && tk.bossLaserActive > 0) {
        const ang = tk.turretAngle;
        this.addLineBeam(
          wx + Math.cos(ang) * 0.9,
          wy + 0.62,
          wz + Math.sin(ang) * 0.9,
          wx + Math.cos(ang) * 20,
          wy + 0.62,
          wz + Math.sin(ang) * 20,
          0.36,
          '#EF4444',
          0.95
        );
        this.addLineBeam(
          wx + Math.cos(ang) * 0.9,
          wy + 0.62,
          wz + Math.sin(ang) * 0.9,
          wx + Math.cos(ang) * 20,
          wy + 0.62,
          wz + Math.sin(ang) * 20,
          0.15,
          '#FEF08A',
          1.0
        );
        this.addChargeOrb(
          wx + Math.cos(ang) * 1.15,
          wy + 0.62,
          wz + Math.sin(ang) * 1.15,
          0.36,
          '#FEF08A',
          0.95
        );
      }
    }
    if (!foundPlayerLight) {
      this.playerLight.intensity = 0;
    }
    for (const ml of this.muzzleLights) {
      if (ml.life > 0) {
        ml.life -= dt;
        if (ml.life <= 0) ml.light.intensity = 0;
      }
    }
    // Dispose removed tanks
    for (const [id, entry] of this.tankModels) {
      if (!seenTanks.has(id)) {
        this.dynamicGroup.remove(entry.parts.root);
        disposeTankModel3D(entry.parts);
        this.tankModels.delete(id);
      }
    }

    // 3. Sync Destructible Crates
    const seenCrates = new Set<number>();
    for (const cr of snap.map.crates) {
      if (!cr.alive) continue;
      seenCrates.add(cr.id);
      let m = this.crateMeshes.get(cr.id);
      if (!m) {
        const texMap =
          cr.kind === 'steel'
            ? this.sharedTex.steelCrate
            : cr.kind === 'explosive'
              ? this.sharedTex.explosiveBarrel
              : this.sharedTex.woodCrate;
        const mat = new THREE.MeshStandardMaterial({
          map: texMap,
          color: cr.kind === 'explosive' ? 0xfca5a5 : 0xffffff,
          roughness: cr.kind === 'steel' ? 0.38 : 0.78,
          metalness: cr.kind === 'steel' ? 0.72 : 0.08,
        });
        m = new THREE.Mesh(this.chamferCrateGeo, mat);
        m.scale.set(0.82, 0.78, 0.82);
        m.castShadow = true;
        m.receiveShadow = true;
        this.dynamicGroup.add(m);
        this.crateMeshes.set(cr.id, m);
      }
      m.position.set(cr.x * WORLD_SCALE, 0.36, cr.y * WORLD_SCALE);
    }
    for (const [id, m] of this.crateMeshes) {
      if (!seenCrates.has(id)) {
        this.dynamicGroup.remove(m);
        (m.material as THREE.Material).dispose();
        this.crateMeshes.delete(id);
      }
    }

    if (!foundPlayerLight) {
      this.playerLight.intensity = 0;
      this.headlightSpot.intensity = 0;
    }

    // 4. Sync Multi-Part Explosive Fuel Barrels
    const seenBarrels = new Set<number>();
    for (const b of snap.barrels) {
      if (!b.alive) continue;
      seenBarrels.add(b.id);
      let entry = this.barrelMeshes.get(b.id);
      if (!entry) {
        const group = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({
          map: this.sharedTex.explosiveBarrel,
          roughness: 0.42,
          metalness: 0.52,
        });
        const drum = new THREE.Mesh(this.unitCyl, bodyMat);
        drum.scale.set(0.56, 0.76, 0.56);
        drum.position.y = 0.38;
        drum.castShadow = true;
        group.add(drum);

        const ribMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.78 });
        for (const ry of [0.16, 0.42, 0.68]) {
          const rib = new THREE.Mesh(this.unitCyl, ribMat);
          rib.scale.set(0.6, 0.055, 0.6);
          rib.position.y = ry;
          group.add(rib);
        }

        const cap = new THREE.Mesh(this.unitCyl, ribMat);
        cap.scale.set(0.14, 0.08, 0.14);
        cap.position.set(0.12, 0.79, 0.08);
        group.add(cap);

        const ledMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const led = new THREE.Mesh(this.unitSphere, ledMat);
        led.scale.setScalar(0.1);
        led.position.set(-0.1, 0.79, -0.06);
        group.add(led);

        this.dynamicGroup.add(group);
        entry = { group, bodyMat, ledMat };
        this.barrelMeshes.set(b.id, entry);
      }
      entry.group.position.set(b.x * WORLD_SCALE, 0, b.y * WORLD_SCALE);
      entry.bodyMat.emissive.setHex(b.flash > 0 ? 0xffffff : 0x7f1d1d);
      entry.bodyMat.emissiveIntensity = b.flash > 0 ? 1.65 : 0.24;
      const blink = Math.floor(tSec * 5 + b.id) % 2 === 0;
      entry.ledMat.color.setHex(b.flash > 0 ? 0xffffff : blink ? 0xef4444 : 0x7f1d1d);
    }
    for (const [id, entry] of this.barrelMeshes) {
      if (!seenBarrels.has(id)) {
        this.dynamicGroup.remove(entry.group);
        entry.group.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            const mm = c as THREE.Mesh;
            if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
            if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
            else mm.material.dispose();
          }
        });
        this.barrelMeshes.delete(id);
      }
    }

    // 4B. Sync Parachute Air Supply Pods
    const seenPods = new Set<number>();
    for (const sp of snap.supplyPods ?? []) {
      seenPods.add(sp.id);
      let entry = this.supplyPodMeshes.get(sp.id);
      if (!entry) {
        const col =
          sp.kind === 'repair'
            ? 0x22c55e
            : sp.kind === 'armor'
              ? 0x38bdf8
              : sp.kind === 'turbo'
                ? 0xa855f7
                : 0xfacc15;
        const group = new THREE.Group();

        const ringMat = new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(this.flatRingGeo, ringMat);
        ring.position.y = 0.04;
        group.add(ring);

        const podBody = new THREE.Group();
        const crateMesh = new THREE.Mesh(
          this.unitBox,
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.62 })
        );
        crateMesh.scale.set(0.72, 0.64, 0.72);
        crateMesh.position.y = 0.34;
        crateMesh.castShadow = true;
        podBody.add(crateMesh);

        const beaconMat = new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 1.8,
          roughness: 0.25,
        });
        const strip = new THREE.Mesh(this.unitBox, beaconMat);
        strip.scale.set(0.76, 0.16, 0.76);
        strip.position.y = 0.34;
        podBody.add(strip);

        const capBeacon = new THREE.Mesh(this.unitSphere, beaconMat);
        capBeacon.scale.setScalar(0.2);
        capBeacon.position.y = 0.72;
        podBody.add(capBeacon);

        const canopy = new THREE.Group();
        const chuteMat = new THREE.MeshStandardMaterial({
          color: col,
          roughness: 0.65,
          side: THREE.DoubleSide,
        });
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.85, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
          chuteMat
        );
        dome.position.y = 1.65;
        canopy.add(dome);
        const cordMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
        for (let ci = 0; ci < 4; ci++) {
          const ang = Math.PI * 0.25 + ci * Math.PI * 0.5;
          const cord = new THREE.Mesh(this.unitCyl, cordMat);
          cord.scale.set(0.025, 1.05, 0.025);
          cord.position.set(Math.cos(ang) * 0.36, 1.18, Math.sin(ang) * 0.36);
          cord.rotation.z = -Math.cos(ang) * 0.32;
          cord.rotation.x = Math.sin(ang) * 0.32;
          canopy.add(cord);
        }
        podBody.add(canopy);
        group.add(podBody);
        this.dynamicGroup.add(group);
        entry = { group, podBody, canopy, ring, ringMat, beaconMat };
        this.supplyPodMeshes.set(sp.id, entry);
      }
      entry.group.position.set(sp.x * WORLD_SCALE, 0, sp.y * WORLD_SCALE);
      entry.podBody.position.y = sp.landed ? 0 : Math.max(0.02, sp.z * WORLD_SCALE);
      entry.podBody.rotation.z = sp.landed ? 0 : Math.sin(tSec * 3.5 + sp.id) * 0.14;
      entry.podBody.rotation.y = sp.landed ? Math.sin(tSec * 1.4 + sp.id) * 0.08 : tSec * 1.1;
      entry.canopy.visible = !sp.landed;
      const ringPulse = sp.landed ? 0.92 + Math.sin(tSec * 6 + sp.id) * 0.12 : 0.72 + Math.sin(tSec * 10 + sp.id) * 0.22;
      entry.ring.scale.set(ringPulse, 1, ringPulse);
      entry.ringMat.opacity = sp.landed ? 0.55 : 0.85;
      entry.beaconMat.emissiveIntensity = 1.6 + Math.sin(tSec * 8 + sp.id) * 0.5;
    }
    for (const [id, entry] of this.supplyPodMeshes) {
      if (!seenPods.has(id)) {
        this.dynamicGroup.remove(entry.group);
        entry.group.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            const mm = c as THREE.Mesh;
            if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
            if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
            else mm.material.dispose();
          }
        });
        this.supplyPodMeshes.delete(id);
      }
    }

    // 4b. Sync Persistent Wall Debris (fractured concrete slabs + twisted steel rebar + soot shadow)
    const seenDebris = new Set<number>();
    for (const wd of snap.wallDebris ?? []) {
      seenDebris.add(wd.id);
      if (!this.wallDebrisMeshes.has(wd.id)) {
        const g = new THREE.Group();
        const sootMat = new THREE.MeshBasicMaterial({
          map: this.sharedTex.contactShadow,
          color: 0x05070b,
          transparent: true,
          opacity: 0.6,
          depthWrite: false,
        });
        const soot = new THREE.Mesh(this.unitPlane, sootMat);
        soot.rotation.x = -Math.PI / 2;
        soot.position.y = 0.02;
        soot.scale.set(0.82 * wd.scale, 0.82 * wd.scale, 1);
        g.add(soot);

        const slabMat = new THREE.MeshStandardMaterial({
          color: wd.kind === 'rebar' ? 0x64748b : 0x94a3b8,
          map: this.sharedTex.rubbleMap,
          normalMap: this.sharedTex.rubbleNormal,
          normalScale: new THREE.Vector2(0.9, 0.9),
          roughness: 0.82,
          metalness: wd.kind === 'rebar' ? 0.35 : 0.14,
        });
        const slab = new THREE.Mesh(this.rockChunkGeo, slabMat);
        slab.scale.set(0.46 * wd.scale, 0.22 * wd.scale, 0.38 * wd.scale);
        slab.position.y = 0.075 * wd.scale;
        slab.rotation.set(0.08, (wd.id % 7) * 0.45, ((wd.id % 5) - 2) * 0.16);
        slab.castShadow = true;
        slab.receiveShadow = true;
        g.add(slab);

        const wedge = new THREE.Mesh(this.shrapnelPlateGeo, slabMat);
        wedge.scale.set(0.32 * wd.scale, 0.28 * wd.scale, 0.26 * wd.scale);
        wedge.position.set(-0.16 * wd.scale, 0.04 * wd.scale, 0.14 * wd.scale);
        wedge.rotation.set(-0.18, (wd.id % 4) * 0.8, 0.22);
        wedge.castShadow = true;
        g.add(wedge);

        if (wd.kind === 'rebar') {
          const rodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.52, metalness: 0.78 });
          for (let r = 0; r < 2; r++) {
            const rod = new THREE.Mesh(this.unitCyl, rodMat);
            rod.scale.set(0.026, (0.48 - r * 0.1) * wd.scale, 0.026);
            rod.rotation.set(r === 0 ? 0.12 : -0.22, r * 0.55, Math.PI / 2.25 + r * 0.2);
            rod.position.set(0.08 * wd.scale, (0.13 + r * 0.04) * wd.scale, (r === 0 ? -0.05 : 0.07) * wd.scale);
            rod.castShadow = true;
            g.add(rod);
          }
        }
        g.position.set(wd.x * WORLD_SCALE, 0, wd.y * WORLD_SCALE);
        g.rotation.y = -wd.angle;
        this.dynamicGroup.add(g);
        this.wallDebrisMeshes.set(wd.id, g);
      }
    }
    for (const [id, g] of this.wallDebrisMeshes) {
      if (!seenDebris.has(id)) {
        this.dynamicGroup.remove(g);
        g.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            const mm = c as THREE.Mesh;
            if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
            if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
            else mm.material.dispose();
          }
        });
        this.wallDebrisMeshes.delete(id);
      }
    }

    // 4b2. Sync Procedural Advanced Ruins (exact 2D <-> 3D parity, grounded flush at y=0)
    const seenRuins = new Set<number>();
    const activeBiome = snap.map.biome;
    const ruinStoneHex =
      activeBiome === 'glacier'
        ? 0x7c93a6
        : activeBiome === 'desert' || activeBiome === 'highway'
          ? 0xa88a68
          : activeBiome === 'volcano' || activeBiome === 'foundry'
            ? 0x3f3a3a
            : activeBiome === 'citadel'
              ? 0x475569
              : activeBiome === 'coast'
                ? 0x788894
                : 0x5c6469;
    const ruinCapHex =
      activeBiome === 'glacier'
        ? 0xdbeafe
        : activeBiome === 'desert' || activeBiome === 'highway'
          ? 0xd6be96
          : activeBiome === 'volcano' || activeBiome === 'foundry'
            ? 0xea580c
            : activeBiome === 'citadel'
              ? 0x38bdf8
              : activeBiome === 'coast'
                ? 0x14b8a6
                : 0x2f6d37;
    const ruinTrimHex =
      activeBiome === 'desert' || activeBiome === 'highway'
        ? 0x7c5338
        : activeBiome === 'volcano' || activeBiome === 'foundry'
          ? 0x9a3412
          : 0x3e4c59;
    const allowRuinShadow = !this.isSoftwareGl && this.quality !== 'low';
    for (const rn of snap.advancedRuins ?? []) {
      seenRuins.add(rn.id);
      if (!this.syncedRuinMeshes.has(rn.id)) {
        const g = new THREE.Group();
        const w = Math.max(0.55, rn.width * WORLD_SCALE);
        const d = Math.max(0.4, rn.height * WORLD_SCALE);
        const stoneMat = new THREE.MeshStandardMaterial({
          color: ruinStoneHex,
          normalMap: this.biomeTex?.bunkerNormal ?? null,
          normalScale: new THREE.Vector2(0.75, 0.75),
          roughness: 0.9,
          metalness: 0.06,
        });
        const trimMat = new THREE.MeshStandardMaterial({
          color: ruinTrimHex,
          roughness: 0.42,
          metalness: 0.72,
        });
        const capMat = new THREE.MeshStandardMaterial({
          color: ruinCapHex,
          emissive:
            activeBiome === 'volcano' || activeBiome === 'foundry'
              ? new THREE.Color(0xc2410c)
              : activeBiome === 'citadel'
                ? new THREE.Color(0x0284c7)
                : new THREE.Color(0x000000),
          emissiveIntensity: activeBiome === 'volcano' || activeBiome === 'foundry' ? 0.35 : activeBiome === 'citadel' ? 0.25 : 0,
          roughness: 0.94,
          metalness: 0.04,
        });

        const s0 = Math.abs(Math.sin(rn.seed * 0.17));
        if (rn.style === 0) {
          // Broken concrete wall section with plinth, stepped crack & protruding steel rebar
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(w * 1.06, 0.09, d * 1.08), stoneMat);
          plinth.position.y = 0.045;
          plinth.receiveShadow = true;
          g.add(plinth);

          const hMain = 0.34 + s0 * 0.22;
          const wallL = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, hMain, d * 0.76), stoneMat);
          wallL.position.set(-w * 0.18, 0.09 + hMain * 0.5, 0);
          wallL.castShadow = allowRuinShadow;
          wallL.receiveShadow = true;
          g.add(wallL);

          const hStep = 0.2 + s0 * 0.14;
          const wallR = new THREE.Mesh(new THREE.BoxGeometry(w * 0.38, hStep, d * 0.72), stoneMat);
          wallR.position.set(w * 0.28, 0.09 + hStep * 0.5, 0);
          wallR.rotation.z = -0.06;
          wallR.castShadow = allowRuinShadow;
          wallR.receiveShadow = true;
          g.add(wallR);

          const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.34, 0.055, d * 0.56), capMat);
          cap.position.set(-w * 0.26, 0.09 + hMain + 0.02, -d * 0.04);
          g.add(cap);

          // Exposed rusty rebar steel rods
          for (const rz of [-d * 0.18, d * 0.14]) {
            const rod = new THREE.Mesh(this.unitCyl, trimMat);
            rod.scale.set(0.032, 0.28, 0.032);
            rod.rotation.z = Math.PI * 0.52;
            rod.position.set(w * 0.5, 0.09 + hStep * 0.72, rz);
            g.add(rod);
          }
        } else if (rn.style === 1) {
          // Reinforced beveled bunker pillar with bolted collar & recessed top socket
          const plinth = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.46, Math.min(w, d) * 0.54, 0.12, 8), stoneMat);
          plinth.position.y = 0.06;
          plinth.receiveShadow = true;
          g.add(plinth);

          const pH = 0.42 + s0 * 0.26;
          const core = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.34, Math.min(w, d) * 0.4, pH, 8), stoneMat);
          core.position.y = 0.12 + pH * 0.5;
          core.castShadow = allowRuinShadow;
          core.receiveShadow = true;
          g.add(core);

          const collar = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.38, Math.min(w, d) * 0.38, 0.07, 8), trimMat);
          collar.position.y = 0.12 + pH * 0.35;
          g.add(collar);

          const cap = new THREE.Mesh(new THREE.BoxGeometry(Math.min(w, d) * 0.36, 0.06, Math.min(w, d) * 0.34), capMat);
          cap.position.set(-0.04, 0.12 + pH + 0.02, 0.03);
          cap.rotation.y = s0 * 1.4;
          g.add(cap);
        } else {
          // Low ruined vaulted masonry arch / gateway piers
          const pierW = Math.max(0.16, w * 0.26);
          const pierH = 0.48 + s0 * 0.24;
          for (const side of [-1, 1]) {
            const px = side * (w * 0.5 - pierW * 0.5);
            const pBase = new THREE.Mesh(new THREE.BoxGeometry(pierW * 1.2, 0.1, d * 0.9), stoneMat);
            pBase.position.set(px, 0.05, 0);
            pBase.receiveShadow = true;
            g.add(pBase);

            const pCol = new THREE.Mesh(new THREE.BoxGeometry(pierW, pierH, d * 0.72), stoneMat);
            pCol.position.set(px, 0.1 + pierH * 0.5, 0);
            pCol.castShadow = allowRuinShadow;
            pCol.receiveShadow = true;
            g.add(pCol);
          }
          const lintel = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, 0.16, d * 0.78), stoneMat);
          lintel.position.set(0, 0.1 + pierH + 0.04, 0);
          lintel.rotation.z = (s0 - 0.5) * 0.14;
          lintel.castShadow = allowRuinShadow;
          lintel.receiveShadow = true;
          g.add(lintel);

          const brace = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.05, d * 0.82), trimMat);
          brace.position.set(0, 0.1 + pierH - 0.05, 0);
          g.add(brace);

          const cap = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.06, d * 0.52), capMat);
          cap.position.set(-w * 0.16, 0.1 + pierH + 0.14, 0);
          g.add(cap);
        }

        // Grounded corner rubble pebbles matching 2D scatter
        for (let dIdx = 0; dIdx < 2; dIdx++) {
          const rock = new THREE.Mesh(this.rockChunkGeo, stoneMat);
          const sc = 0.13 + (dIdx === 0 ? s0 : 1 - s0) * 0.08;
          rock.scale.set(sc * 1.25, sc * 0.72, sc);
          rock.position.set(dIdx === 0 ? -w * 0.56 : w * 0.54, sc * 0.25, dIdx === 0 ? d * 0.36 : -d * 0.34);
          rock.rotation.y = rn.seed * 0.1 + dIdx * 1.9;
          g.add(rock);
        }

        g.position.set(rn.x * WORLD_SCALE, 0, rn.y * WORLD_SCALE);
        g.rotation.y = -rn.angle;
        this.dynamicGroup.add(g);
        this.syncedRuinMeshes.set(rn.id, g);
      }
    }
    for (const [id, g] of this.syncedRuinMeshes) {
      if (!seenRuins.has(id)) {
        this.dynamicGroup.remove(g);
        g.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            const mm = c as THREE.Mesh;
            if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
            if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
            else mm.material.dispose();
          }
        });
        this.syncedRuinMeshes.delete(id);
      }
    }

    // 4c. Sync Enemy Tactical Smoke Screens (3D billowing cloud puffs)
    const seenSmoke = new Set<number>();
    for (const sm of snap.smokeScreens ?? []) {
      seenSmoke.add(sm.id);
      let entry = this.smokeScreenMeshes.get(sm.id);
      if (!entry) {
        const group = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          roughness: 0.96,
          metalness: 0,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        });
        const puffs: THREE.Mesh[] = [];
        const puffOffsets = [
          [0, 0.45, 0, 0.85],
          [0.55, 0.36, 0.42, 0.68],
          [-0.52, 0.38, 0.45, 0.66],
          [0.44, 0.4, -0.52, 0.64],
          [-0.48, 0.34, -0.46, 0.62],
        ];
        for (const [ox, oy, oz, sc] of puffOffsets) {
          const m = new THREE.Mesh(this.unitSphere, mat);
          m.position.set(ox * sm.r * WORLD_SCALE * 0.72, oy, oz * sm.r * WORLD_SCALE * 0.72);
          m.scale.setScalar(sm.r * WORLD_SCALE * 0.55 * sc);
          group.add(m);
          puffs.push(m);
        }
        this.dynamicGroup.add(group);
        entry = { group, puffs, mat };
        this.smokeScreenMeshes.set(sm.id, entry);
      }
      entry.group.position.set(sm.x * WORLD_SCALE, 0, sm.y * WORLD_SCALE);
      entry.group.rotation.y = tSec * 0.28 + sm.id;
      const fade = Math.min(1, sm.ttl / 1.4) * 0.68;
      entry.mat.opacity = fade;
      for (let pi = 0; pi < entry.puffs.length; pi++) {
        const pf = entry.puffs[pi];
        pf.position.y = 0.38 + Math.sin(tSec * 2.2 + pi + sm.id) * 0.1;
      }
    }
    for (const [id, entry] of this.smokeScreenMeshes) {
      if (!seenSmoke.has(id)) {
        this.dynamicGroup.remove(entry.group);
        entry.mat.dispose();
        this.smokeScreenMeshes.delete(id);
      }
    }

    // 4d. Sync Allied FOB Siege Perimeter Beacon & Shield Dome
    if (snap.fobSiege && snap.fobSiege.active) {
      const fob = snap.fobSiege;
      if (!this.fobSiegeGroup) {
        const group = new THREE.Group();
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.55,
        });
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(fob.radius * WORLD_SCALE - 0.12, fob.radius * WORLD_SCALE, 40),
          ringMat
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.05;
        group.add(ring);

        const coreBase = new THREE.Mesh(
          this.unitBox,
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.7 })
        );
        coreBase.scale.set(0.95, 0.55, 0.95);
        coreBase.position.y = 0.28;
        coreBase.castShadow = true;
        group.add(coreBase);

        const beaconMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 1.5,
          roughness: 0.25,
          metalness: 0.5,
        });
        const beacon = new THREE.Mesh(this.unitSphere, beaconMat);
        beacon.scale.setScalar(0.24);
        beacon.position.y = 0.75;
        group.add(beacon);

        const domeMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.12,
          wireframe: true,
        });
        const shieldDome = new THREE.Mesh(
          new THREE.SphereGeometry(fob.radius * WORLD_SCALE, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.46),
          domeMat
        );
        shieldDome.position.y = 0.02;
        group.add(shieldDome);

        this.dynamicGroup.add(group);
        this.fobSiegeGroup = { group, ringMat, beaconMat, ring, shieldDome, domeMat };
      }
      this.fobSiegeGroup.group.position.set(fob.x * WORLD_SCALE, 0, fob.y * WORLD_SCALE);
      const colHex = fob.done ? 0x34d399 : fob.underAttack ? 0xfb7185 : 0x38bdf8;
      this.fobSiegeGroup.ringMat.color.setHex(colHex);
      this.fobSiegeGroup.beaconMat.color.setHex(colHex);
      this.fobSiegeGroup.beaconMat.emissive.setHex(colHex);
      this.fobSiegeGroup.beaconMat.emissiveIntensity = fob.underAttack
        ? 2.2 + Math.sin(tSec * 14) * 0.9
        : 1.4;
      this.fobSiegeGroup.domeMat.color.setHex(colHex);
      this.fobSiegeGroup.domeMat.opacity = fob.done ? 0.06 : fob.underAttack ? 0.22 : 0.11;
      this.fobSiegeGroup.shieldDome.rotation.y = tSec * 0.22;
      if (fob.hp < fob.maxHp * 0.65 && Math.random() < 0.09) {
        this.spawnSmokePuff3D(
          fob.x * WORLD_SCALE + (Math.random() - 0.5) * 0.5,
          0.6,
          fob.y * WORLD_SCALE + (Math.random() - 0.5) * 0.5,
          (Math.random() - 0.5) * 0.3,
          0.95,
          (Math.random() - 0.5) * 0.3,
          0.26,
          0.9,
          0.85,
          fob.underAttack ? 0x334155 : 0x64748b
        );
      }
    } else if (this.fobSiegeGroup) {
      this.dynamicGroup.remove(this.fobSiegeGroup.group);
      this.fobSiegeGroup.group.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mm = c as THREE.Mesh;
          if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
          if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
          else mm.material.dispose();
        }
      });
      this.fobSiegeGroup = null;
    }

    // 5. Sync Ground Mines
    const seenMines = new Set<number>();
    for (const mn of snap.mines) {
      seenMines.add(mn.id);
      let g = this.mineMeshes.get(mn.id);
      if (!g) {
        g = new THREE.Group();
        const disc = new THREE.Mesh(
          this.unitCyl,
          new THREE.MeshStandardMaterial({ color: mn.isHeavyAT ? 0x1e293b : 0x334155, roughness: 0.5, metalness: 0.7 })
        );
        disc.scale.set(mn.isHeavyAT ? 0.52 : 0.4, 0.14, mn.isHeavyAT ? 0.52 : 0.4);
        g.add(disc);
        const led = new THREE.Mesh(
          this.unitSphere,
          new THREE.MeshBasicMaterial({ color: mn.fromPlayer ? 0x38bdf8 : 0xef4444 })
        );
        led.scale.setScalar(0.14);
        led.position.y = 0.1;
        g.add(led);
        this.dynamicGroup.add(g);
        this.mineMeshes.set(mn.id, g);
      }
      g.position.set(mn.x * WORLD_SCALE, 0.07, mn.y * WORLD_SCALE);
      const led = g.children[1] as THREE.Mesh;
      led.visible = mn.armTimer > 0 || Math.floor(tSec * 8 + mn.id) % 2 === 0;
    }
    for (const [id, g] of this.mineMeshes) {
      if (!seenMines.has(id)) {
        this.dynamicGroup.remove(g);
        g.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) ((c as THREE.Mesh).material as THREE.Material).dispose();
        });
        this.mineMeshes.delete(id);
      }
    }

    // 6. Sync Pickups (floating spinning tactical crates/orbs)
    const seenPickups = new Set<number>();
    for (const pk of snap.pickups) {
      seenPickups.add(pk.id);
      let g = this.pickupMeshes.get(pk.id);
      if (!g) {
        g = new THREE.Group();
        const col =
          pk.kind === 'repair'
            ? 0x22c55e
            : pk.kind === 'armor'
              ? 0x38bdf8
              : pk.kind === 'turbo'
                ? 0xa855f7
                : 0xfacc15;
        const body = new THREE.Mesh(
          this.unitBox,
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.9,
            roughness: 0.25,
            metalness: 0.4,
          })
        );
        body.scale.setScalar(0.36);
        g.add(body);
        const halo = new THREE.Mesh(
          this.flatRingGeo,
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
        );
        halo.scale.set(0.55, 1, 0.55);
        halo.position.y = -0.22;
        g.add(halo);
        this.dynamicGroup.add(g);
        this.pickupMeshes.set(pk.id, g);
      }
      g.position.set(pk.x * WORLD_SCALE, 0.34 + pk.z * WORLD_SCALE + Math.sin(tSec * 5 + pk.id) * 0.12, pk.y * WORLD_SCALE);
      g.children[0].rotation.y = tSec * 2.4 + pk.id;
      g.children[0].rotation.x = Math.sin(tSec * 2 + pk.id) * 0.3;
    }
    for (const [id, g] of this.pickupMeshes) {
      if (!seenPickups.has(id)) {
        this.dynamicGroup.remove(g);
        g.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) ((c as THREE.Mesh).material as THREE.Material).dispose();
        });
        this.pickupMeshes.delete(id);
      }
    }

    // 7. Sync Composite Projectiles & Pooled Point Lights
    const seenProj = new Set<number>();
    let lightIdx = 0;
    for (const pr of snap.projectiles) {
      seenProj.add(pr.id);
      let entry = this.projMeshes.get(pr.id);
      if (!entry) {
        entry = this.buildProjectileModel3D(pr);
        this.dynamicGroup.add(entry.group);
        this.projMeshes.set(pr.id, entry);
      }
      const wx = pr.x * WORLD_SCALE;
      const wz = pr.y * WORLD_SCALE;
      const wy = Math.max(0.28, pr.z * WORLD_SCALE + 0.32);
      entry.group.position.set(wx, wy, wz);
      const scaleMul = pr.isCharged ? 1.55 : pr.fromPlayer ? 1.15 : 1.05;
      const vzWorld = (pr.vz ?? 0) * WORLD_SCALE;

      if (pr.isMortar) {
        const mSc = Math.max(0.95, pr.radius * WORLD_SCALE * 5.2);
        entry.group.scale.setScalar(mSc);
        this._vecC.set(pr.vx * WORLD_SCALE, vzWorld, pr.vy * WORLD_SCALE);
        if (this._vecC.lengthSq() > 1e-4) {
          this._vecC.normalize();
          entry.group.quaternion.setFromUnitVectors(this._xAxis, this._vecC);
        }
        this.spawnTrailStreak3D(
          wx,
          wy,
          wz,
          pr.vx * WORLD_SCALE,
          vzWorld,
          pr.vy * WORLD_SCALE,
          pr.trailColor || pr.color || '#F97316',
          true,
          1.15
        );
        if (Math.random() < (this.quality === 'low' ? 0.3 : 0.72)) {
          this.spawnSmokePuff3D(
            wx + (Math.random() - 0.5) * 0.14,
            wy,
            wz + (Math.random() - 0.5) * 0.14,
            (Math.random() - 0.5) * 0.35,
            0.45 + Math.random() * 0.35,
            (Math.random() - 0.5) * 0.35,
            0.18,
            0.66,
            0.68,
            pr.fromPlayer ? 0x94a3b8 : 0x475569
          );
        }
      } else {
        const projScale =
          entry.kind === 'missile'
            ? 1.18 * scaleMul
            : entry.kind === 'rail'
              ? 1.25 * scaleMul
              : entry.kind === 'flamer'
                ? Math.max(0.95, pr.radius * WORLD_SCALE * 2.8)
                : 0.96 * scaleMul;
        entry.group.scale.setScalar(projScale);
        this._vecC.set(pr.vx * WORLD_SCALE, vzWorld * 0.75, pr.vy * WORLD_SCALE);
        if (this._vecC.lengthSq() > 1e-4) {
          this._vecC.normalize();
          entry.group.quaternion.setFromUnitVectors(this._xAxis, this._vecC);
        }
        if (entry.spinner) {
          entry.spinner.rotation.x += dt * (entry.kind === 'flamer' ? 5.5 : 14);
          if (entry.kind === 'flamer') {
            entry.spinner.rotation.y += dt * 4.2;
          }
        }
        if (entry.flame) {
          const pulse = 0.82 + Math.sin(tSec * 48 + pr.id * 1.7) * 0.28;
          entry.flame.scale.set(pulse, 0.88 + pulse * 0.18, 0.88 + pulse * 0.18);
        }
        if (entry.kind === 'missile' && Math.random() < (this.quality === 'low' ? 0.28 : 0.68)) {
          this.spawnSmokePuff3D(
            wx - this._vecC.x * 0.34,
            wy - this._vecC.y * 0.34,
            wz - this._vecC.z * 0.34,
            (Math.random() - 0.5) * 0.3,
            0.35 + Math.random() * 0.3,
            (Math.random() - 0.5) * 0.3,
            0.14,
            0.48,
            0.55,
            0xcbd5e1
          );
        }
        this.spawnTrailStreak3D(
          wx,
          wy,
          wz,
          this._vecC.x,
          this._vecC.y,
          this._vecC.z,
          pr.trailColor || (pr.bouncedOnce ? '#38BDF8' : pr.color) || '#FACC15',
          Boolean(pr.trailColor || pr.isCharged || entry.kind === 'missile' || entry.kind === 'rail'),
          entry.kind === 'rail' ? 1.5 : entry.kind === 'missile' ? 1.25 : 1.0
        );
      }

      if (lightIdx < this.projLights.length && (pr.isCharged || pr.fromPlayer || pr.isMortar || entry.kind === 'missile')) {
        const l = this.projLights[lightIdx++];
        l.color.set(pr.color || '#FACC15');
        l.intensity = pr.isCharged ? 12.5 : pr.isMortar ? 8.5 : 6.4;
        l.position.set(wx, wy + 0.25, wz);
      }
      // Ground shadow disc beneath airborne mortar/rocket projectiles
      if (pr.isMortar || pr.z > 6 || entry.kind === 'missile') {
        let sh = this.projShadowMeshes.get(pr.id);
        if (!sh) {
          sh = new THREE.Mesh(
            this.unitPlane,
            new THREE.MeshBasicMaterial({
              map: this.sharedTex.contactShadow,
              transparent: true,
              opacity: 0.52,
              depthWrite: false,
              polygonOffset: true,
              polygonOffsetFactor: -1,
              polygonOffsetUnits: -1,
            })
          );
          sh.rotation.x = -Math.PI / 2;
          this.dynamicGroup.add(sh);
          this.projShadowMeshes.set(pr.id, sh);
        }
        const sSize = Math.max(0.36, 0.9 - wy * 0.08);
        sh.position.set(wx, 0.03, wz);
        sh.scale.set(sSize, sSize, 1);
      }
    }
    for (let i = lightIdx; i < this.projLights.length; i++) {
      this.projLights[i].intensity = 0;
    }
    for (const [id, entry] of this.projMeshes) {
      if (!seenProj.has(id)) {
        this.disposeProjEntry(entry);
        this.projMeshes.delete(id);
      }
    }
    for (const [id, sh] of this.projShadowMeshes) {
      if (!seenProj.has(id)) {
        this.dynamicGroup.remove(sh);
        (sh.material as THREE.Material).dispose();
        this.projShadowMeshes.delete(id);
      }
    }

    // 8. Sync Air Strikes (Jets / Choppers)
    const seenAir = new Set<number>();
    for (const a of snap.airStrikes) {
      seenAir.add(a.id);
      let entry = this.airStrikeModels.get(a.id);
      if (!entry) {
        entry = buildAirStrikeModel3D(a.color, a.isChopper);
        this.dynamicGroup.add(entry.root);
        this.airStrikeModels.set(a.id, entry);
      }
      entry.root.position.set(a.x * WORLD_SCALE, Math.max(3.6, a.z * WORLD_SCALE), a.y * WORLD_SCALE);
      entry.root.rotation.y = -a.angle;
      if (entry.rotor) entry.rotor.rotation.y = a.rotorAngle;
    }
    for (const [id, entry] of this.airStrikeModels) {
      if (!seenAir.has(id)) {
        this.dynamicGroup.remove(entry.root);
        entry.root.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) ((c as THREE.Mesh).material as THREE.Material).dispose();
        });
        this.airStrikeModels.delete(id);
      }
    }

    // 9. Sync 3D Tactical Bases & Conquest Compounds
    const activeCaptureBases =
      snap.conquestBases.length > 0
        ? snap.conquestBases
        : (snap.map.bases ?? [])
            .filter((b) => b.kind === 'capture')
            .map((b) => ({
              id: b.id,
              x: b.x,
              y: b.y,
              radius: b.radius,
              owner: 'enemy' as const,
              progress: 0,
            }));

    for (const b of activeCaptureBases) {
      let entry = this.baseRings.get(b.id);
      if (!entry) {
        const group = new THREE.Group();
        const rWorld = Math.max(1.4, b.radius * WORLD_SCALE);
        const padMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.35 });
        const pad = new THREE.Mesh(this.unitCyl, padMat);
        pad.scale.set(rWorld * 1.4, 0.08, rWorld * 1.4);
        pad.position.y = 0.04;
        pad.receiveShadow = true;
        group.add(pad);

        const mat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(this.flatRingGeo, mat);
        ring.position.y = 0.055;
        ring.scale.set(rWorld, 1, rWorld);
        group.add(ring);

        const pylonMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.65 });
        const beaconMat = new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xef4444,
          emissiveIntensity: 1.75,
        });
        for (let pi = 0; pi < 4; pi++) {
          const ang = Math.PI * 0.25 + pi * Math.PI * 0.5;
          const px2 = Math.cos(ang) * rWorld * 0.88;
          const pz2 = Math.sin(ang) * rWorld * 0.88;
          const pylon = new THREE.Mesh(this.unitBox, pylonMat);
          pylon.scale.set(0.2, 0.46, 0.2);
          pylon.position.set(px2, 0.23, pz2);
          pylon.castShadow = true;
          group.add(pylon);
          const cap = new THREE.Mesh(this.unitBox, beaconMat);
          cap.scale.set(0.14, 0.08, 0.14);
          cap.position.set(px2, 0.49, pz2);
          group.add(cap);
        }

        const mast = new THREE.Mesh(this.unitCyl, pylonMat);
        mast.scale.set(0.12, 1.25, 0.12);
        mast.position.set(rWorld * 0.52, 0.62, -rWorld * 0.52);
        group.add(mast);
        const dish = new THREE.Mesh(
          new THREE.ConeGeometry(0.28, 0.16, 10, 1, true),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.5, side: THREE.DoubleSide })
        );
        dish.position.set(rWorld * 0.52, 1.28, -rWorld * 0.52);
        dish.rotation.x = Math.PI * 0.62;
        group.add(dish);

        this.staticGroup.add(group);
        entry = { group, ring, mat, beaconMat, dish };
        this.baseRings.set(b.id, entry);
      }
      entry.group.position.set(b.x * WORLD_SCALE, 0, b.y * WORLD_SCALE);
      const colHex = b.owner === 'allied' ? 0x22c55e : b.owner === 'enemy' ? 0xef4444 : 0xfacc15;
      entry.mat.color.setHex(colHex);
      entry.beaconMat.color.setHex(colHex);
      entry.beaconMat.emissive.setHex(colHex);
      entry.beaconMat.emissiveIntensity = b.owner === 'neutral' ? 2.1 + Math.sin(tSec * 9) * 0.5 : 1.75;
      entry.dish.rotation.y = tSec * (b.owner === 'allied' ? 1.8 : 0.7);
    }

    // 10. Sync Convoy Truck
    if (snap.convoy && snap.convoy.active && snap.convoy.alive) {
      if (!this.convoyGroup) {
        this.convoyGroup = buildConvoyModel3D();
        this.dynamicGroup.add(this.convoyGroup);
      }
      this.convoyGroup.visible = true;
      this.convoyGroup.position.set(snap.convoy.x * WORLD_SCALE, 0, snap.convoy.y * WORLD_SCALE);
      this.convoyGroup.rotation.y = -snap.convoy.angle;

      if (!this.convoyExtractRing) {
        this.convoyExtractRing = new THREE.Mesh(
          this.flatRingGeo,
          new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
        );
        this.staticGroup.add(this.convoyExtractRing);
      }
      this.convoyExtractRing.position.set(snap.convoy.extractX * WORLD_SCALE, 0.06, snap.convoy.extractY * WORLD_SCALE);
      const ep = 1.3 + Math.sin(tSec * 6) * 0.16;
      this.convoyExtractRing.scale.set(ep, 1, ep);
    } else if (this.convoyGroup) {
      this.convoyGroup.visible = false;
    }

    // 11. Transient FX: Lasers, Arcs, Napalm, EMP/Boss waves, Telegraphs, Sky Lightning Bolts
    // Keep boss beams emitted earlier in the tank loop by clearing BEFORE tank loop? No: preserve via offset.
    for (const l of snap.laserBeams) {
      this.addLineBeam(
        l.x1 * WORLD_SCALE,
        0.5,
        l.y1 * WORLD_SCALE,
        l.x2 * WORLD_SCALE,
        0.5,
        l.y2 * WORLD_SCALE,
        0.14 + l.heat * 0.12,
        l.color || '#EF4444'
      );
    }
    for (const a of snap.arcBeams) {
      this.addLineBeam(
        a.x1 * WORLD_SCALE,
        0.48,
        a.y1 * WORLD_SCALE,
        a.x2 * WORLD_SCALE,
        0.48,
        a.y2 * WORLD_SCALE,
        0.11,
        a.color || '#38BDF8',
        Math.max(0.2, a.ttl / Math.max(0.01, a.maxTtl))
      );
    }
    for (const nz of snap.napalmZones) {
      this.addGroundDisc(
        nz.x * WORLD_SCALE,
        nz.y * WORLD_SCALE,
        nz.r * WORLD_SCALE,
        '#F97316',
        0.35 + Math.sin(tSec * 12 + nz.x) * 0.1
      );
    }
    for (const ew of snap.empWaves) {
      this.addGroundRing(ew.x * WORLD_SCALE, ew.y * WORLD_SCALE, ew.r * WORLD_SCALE, '#22D3EE', Math.max(0.1, ew.ttl / ew.maxTtl));
    }
    if (snap.cryoWaves) {
      for (const cw of snap.cryoWaves) {
        this.addGroundRing(cw.x * WORLD_SCALE, cw.y * WORLD_SCALE, cw.r * WORLD_SCALE, '#7DD3FC', Math.max(0.12, cw.ttl / Math.max(0.01, cw.maxTtl)));
      }
    }
    for (const bw of snap.bossPhaseWaves) {
      this.addGroundRing(bw.x * WORLD_SCALE, bw.y * WORLD_SCALE, bw.r * WORLD_SCALE, bw.color || '#EF4444', Math.max(0.1, bw.ttl / bw.maxTtl));
    }
    for (const mw of snap.meteorWarnings) {
      this.addGroundRing(mw.x * WORLD_SCALE, mw.y * WORLD_SCALE, 2.2, '#F97316', 0.8);
    }
    for (const aw of snap.artilleryWarnings) {
      this.addGroundRing(aw.x * WORLD_SCALE, aw.y * WORLD_SCALE, 2.0, '#EF4444', 0.82);
    }
    if (snap.rocketWarnings) {
      const rwBlink = Math.sin(tSec * 22) > 0;
      for (const rw of snap.rocketWarnings) {
        const prog = 1 - Math.max(0, Math.min(1, rw.timer / Math.max(0.05, rw.maxTimer)));
        const rwx = rw.x * WORLD_SCALE;
        const rwz = rw.y * WORLD_SCALE;
        const rRad = Math.max(0.85, rw.r * WORLD_SCALE);
        this.addGroundRing(rwx, rwz, rRad, rwBlink ? '#EF4444' : rw.color, 0.9);
        this.addGroundDisc(rwx, rwz, rRad * Math.max(0.18, prog), rw.color, 0.28 + prog * 0.16);
      }
    }
    for (const lw of snap.lightningWarnings) {
      this.addGroundRing(lw.x * WORLD_SCALE, lw.y * WORLD_SCALE, 1.8, '#38BDF8', 0.9);
    }
    for (const bolt of snap.skyLightningBolts) {
      const wx = bolt.x * WORLD_SCALE;
      const wz = bolt.y * WORLD_SCALE;
      const segs = 6;
      let px = wx + (Math.random() - 0.5) * 0.6;
      let py = 14;
      let pz = wz + (Math.random() - 0.5) * 0.6;
      for (let i = 1; i <= segs; i++) {
        const t = i / segs;
        const nx = i === segs ? wx : wx + (Math.random() - 0.5) * 1.4;
        const ny = 14 * (1 - t);
        const nz = i === segs ? wz : wz + (Math.random() - 0.5) * 1.4;
        this.addLineBeam(px, py, pz, nx, ny, nz, 0.24, '#E0F2FE', Math.max(0.25, bolt.ttl / Math.max(0.01, bolt.maxTtl)));
        px = nx;
        py = ny;
        pz = nz;
      }
      this.addTrauma(0.26, 0, 0, 0.42, 0.34, 0x7dd3fc);
    }

    // 12. Update pooled 3D explosions, smoke, debris & shockwave rings
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.fxGroup.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      const k = pt.life / pt.maxLife;
      pt.vy -= pt.gravity * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      if (pt.kind === 'debris' && pt.mesh.position.y < 0.08) {
        pt.mesh.position.y = 0.08;
        pt.vy *= -0.35;
        pt.vx *= 0.6;
        pt.vz *= 0.6;
      }
      if (pt.spin !== 0) {
        pt.mesh.rotation.x += pt.spin * dt;
        pt.mesh.rotation.y += pt.spin * 0.7 * dt;
      }
      const sc = pt.scale0 + (pt.scale1 - pt.scale0) * k;
      if (pt.kind === 'ring') {
        pt.mesh.scale.set(sc, 1, sc);
      } else {
        pt.mesh.scale.setScalar(sc);
      }
      const mat = pt.mesh.material as THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
      if (mat.transparent) {
        mat.opacity = (pt.kind === 'smoke' ? 0.58 : 0.95) * (1 - k);
      }
    }

    // Update physics-based 3D voxel rubble, trails, wrecks, floating damage, smoke/sparks & laser sight
    this.updateRubble3D(dt, snap.map);
    this.updateTrails3D(dt);
    this.updateWrecks3D(dt);
    this.updateDmgSprites3D(dt);
    this.updateAdvancedParticles3D(dt, snap, tSec);

    const p1Snap =
      snap.tanks.find((t) => t.isPlayer && t.alive && !t.downed && !t.dying) ??
      snap.tanks.find((t) => t.isPlayer && t.alive);
    this.updateLaserSight3D(snap, p1Snap, tSec);

    // Decay transient blast lights
    for (const bl of this.blastLights) {
      if (bl.life > 0) {
        bl.life -= dt;
        const k = Math.max(0, bl.life / bl.maxLife);
        bl.light.intensity = bl.peakIntensity * k * k;
      } else {
        bl.light.intensity = 0;
      }
    }

    // 13. Selectable 3D Camera Presets + aim lead + tight shadow frustum
    let leadX = 0;
    let leadZ = 0;
    if (p1Snap) {
      const leadDist =
        this.cameraPreset === 'dynamic'
          ? 2.65
          : this.cameraPreset === 'close'
            ? 1.55
            : this.cameraPreset === 'aerial'
              ? 0.65
              : 1.05;
      leadX = Math.cos(p1Snap.turretAngle) * leadDist;
      leadZ = Math.sin(p1Snap.turretAngle) * leadDist;
    }
    const targetX = snap.camCenterX * WORLD_SCALE + leadX;
    const targetZ = snap.camCenterY * WORLD_SCALE + leadZ;
    const isPortrait = this.camera.aspect < 0.85;

    let camHeight = isPortrait ? 21.5 : 17.5;
    let camBack = isPortrait ? 16.5 : 14.5;
    let desiredFov = 42;
    if (this.cameraPreset === 'dynamic') {
      camHeight = isPortrait ? 18.0 : 14.2;
      camBack = isPortrait ? 15.2 : 12.6;
      desiredFov = 46;
    } else if (this.cameraPreset === 'close') {
      camHeight = isPortrait ? 14.5 : 11.4;
      camBack = isPortrait ? 12.2 : 10.6;
      desiredFov = 48;
    } else if (this.cameraPreset === 'aerial') {
      camHeight = isPortrait ? 27.5 : 25.0;
      camBack = isPortrait ? 11.5 : 10.0;
      desiredFov = 38;
    }

    // Dynamic tactical camera zoom when charging a shot or firing heavy ordnance!
    let aimZoom = 0;
    if (p1Snap) {
      const charge = p1Snap.chargeRatio ?? 0;
      if (charge > 0.08) {
        aimZoom = Math.min(5.2, charge * 5.2);
      }
      const isHeavyWep =
        p1Snap.turret === 'railgun' ||
        p1Snap.turret === 'mortar' ||
        p1Snap.turret === 'precision' ||
        p1Snap.chassis === 'heavy';
      if (isHeavyWep && p1Snap.recoil > 1.8) {
        this.zoomImpulse = Math.max(this.zoomImpulse, Math.min(1, p1Snap.recoil * 0.28));
      }
    }
    this.zoomImpulse = THREE.MathUtils.damp(this.zoomImpulse, 0, 5.5, dt);
    const dynamicZoomOffset = aimZoom + this.zoomImpulse * 2.8;
    desiredFov = Math.max(33, desiredFov - dynamicZoomOffset);
    camHeight = Math.max(9.6, camHeight - dynamicZoomOffset * 0.24);
    camBack = Math.max(8.8, camBack - dynamicZoomOffset * 0.2);

    if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFov, 7.5, dt);
      this.camera.updateProjectionMatrix();
    }

    if (!this.camInitialized) {
      this.camTarget.set(targetX, 0, targetZ);
      this.camPos.set(targetX, camHeight, targetZ + camBack);
      this.camInitialized = true;
    } else {
      this.camTarget.x = THREE.MathUtils.damp(this.camTarget.x, targetX, 8.5, dt);
      this.camTarget.z = THREE.MathUtils.damp(this.camTarget.z, targetZ, 8.5, dt);
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, targetX, 8.5, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, camHeight, 8.5, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, targetZ + camBack, 8.5, dt);
    }

    // Update 3D volumetric weather around camera target
    this.updateWeather3D(dt, snap, this.camTarget.x, this.camTarget.z, tSec);

    // Trauma-based camera screen shake (quadratic curve + organic harmonics + directional recoil + micro roll)
    this.shakeTime += dt;
    let shX = 0;
    let shY = 0;
    let shZ = 0;
    let rollKick = 0;
    if (this.shakeIntensity > 0.002) {
      const trauma2 = this.shakeIntensity * this.shakeIntensity;
      const amp = trauma2 * 0.92;
      const st = this.shakeTime * 38;
      shX = (Math.sin(st * 1.0) * 0.6 + Math.sin(st * 2.37 + 1.1) * 0.4) * amp;
      shY = (Math.cos(st * 1.29 + 0.7) * 0.65 + Math.sin(st * 2.91) * 0.35) * amp * 0.85;
      shZ = (Math.sin(st * 1.73 + 2.4) * 0.5 + Math.cos(st * 2.13) * 0.5) * amp * 0.45;
      rollKick = Math.sin(st * 1.18 + 0.4) * trauma2 * 0.032;
      this.shakeIntensity = Math.max(0, this.shakeIntensity * Math.exp(-dt * 2.65) - dt * 0.14);
    } else {
      this.shakeIntensity = 0;
    }

    this.recoilKickX *= Math.exp(-dt * 12);
    this.recoilKickZ *= Math.exp(-dt * 12);
    if (Math.abs(this.recoilKickX) < 0.001) this.recoilKickX = 0;
    if (Math.abs(this.recoilKickZ) < 0.001) this.recoilKickZ = 0;

    this.camera.position.set(
      this.camPos.x + shX + this.recoilKickX,
      this.camPos.y + shY,
      this.camPos.z + shZ + this.recoilKickZ
    );
    this.camera.lookAt(
      this.camTarget.x + shX * 0.25,
      0.25,
      this.camTarget.z + shZ * 0.25
    );
    if (rollKick !== 0) {
      this.camera.rotation.z += rollKick;
    }

    // Move tight shadow frustum with camera target
    this.sunLight.position.set(this.camTarget.x + 14, 28, this.camTarget.z + 12);
    this.sunLight.target.position.set(this.camTarget.x, 0, this.camTarget.z);
    this.sunLight.target.updateMatrixWorld();

    if (this.bloomPass) {
      this.bloomPulse = Math.max(0, this.bloomPulse * Math.exp(-dt * 4.2) - dt * 0.18);
      this.bloomPass.strength = this.baseBloomStrength + this.bloomPulse + this.ambientFlash * 0.34;
    }
    if (this.combatFxPass) {
      const trauma2 = this.shakeIntensity * this.shakeIntensity;
      this.combatFxPass.uniforms.uChroma.value = trauma2 * 0.011;
      this.combatFxPass.uniforms.uFlash.value = Math.min(0.65, this.ambientFlash * 0.48);
      this.combatFxPass.uniforms.uFlashColor.value.setHex(this.flashColorHex);
      this.combatFxPass.uniforms.uVignette.value = 0.16 + trauma2 * 0.24 + (isStorm ? 0.08 : 0);
    }

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.scheduleNextFrame();
  }

  public capturePhoto3D(targetCanvas: HTMLCanvasElement, options: PhotoModeOptions): void {
    if (this.disposed) return;
    const outW = 1280;
    const outH = 720;
    if (targetCanvas.width !== outW) targetCanvas.width = outW;
    if (targetCanvas.height !== outH) targetCanvas.height = outH;
    const tCtx = targetCanvas.getContext('2d');
    if (!tCtx) return;

    // Save current gameplay camera transform
    const savedPos = this.camera.position.clone();
    const savedQuat = this.camera.quaternion.clone();
    const savedFov = this.camera.fov;

    const zoom = Math.max(0.45, Math.min(2.8, options.zoom || 1.15));
    const yaw = options.yaw ?? 0.35;
    const pitch = Math.max(0.18, Math.min(1.42, options.pitch ?? 0.72));
    const fov = Math.max(24, Math.min(72, options.fov ?? 42));
    const panX = (options.panX ?? 0) * 14;
    const panZ = (options.panY ?? 0) * 14;

    const focusX = this.camTarget.x + panX;
    const focusZ = this.camTarget.z + panZ;
    const dist = 21 / zoom;
    const cosP = Math.cos(pitch);

    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(
      focusX + Math.sin(yaw) * cosP * dist,
      Math.max(1.2, Math.sin(pitch) * dist),
      focusZ + Math.cos(yaw) * cosP * dist
    );
    this.camera.lookAt(focusX, 0.35, focusZ);

    // Render crisp photo frame
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    const src = this.renderer.domElement;
    tCtx.save();
    tCtx.imageSmoothingEnabled = true;
    tCtx.clearRect(0, 0, outW, outH);
    const srcRatio = src.width / Math.max(1, src.height);
    const dstRatio = outW / outH;
    let sx = 0;
    let sy = 0;
    let sw = src.width;
    let sh = src.height;
    if (srcRatio > dstRatio) {
      sw = Math.round(src.height * dstRatio);
      sx = Math.round((src.width - sw) * 0.5);
    } else {
      sh = Math.round(src.width / dstRatio);
      sy = Math.round((src.height - sh) * 0.5);
    }
    tCtx.drawImage(src, sx, sy, sw, sh, 0, 0, outW, outH);

    // Apply optical filters
    if (options.filter !== 'none') {
      if (
        options.filter === 'noir' ||
        options.filter === 'night_vision' ||
        options.filter === 'thermal' ||
        options.filter === 'sepia'
      ) {
        const img = tCtx.getImageData(0, 0, outW, outH);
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
        tCtx.fillStyle =
          options.filter === 'night_vision' ? 'rgba(6, 78, 59, 0.26)' : 'rgba(2, 6, 23, 0.26)';
        for (let y = 0; y < outH; y += 4) {
          tCtx.fillRect(0, y, outW, 1);
        }
      }
    }

    // Rule-of-thirds photography grid
    if (options.showGrid) {
      tCtx.strokeStyle = 'rgba(248, 250, 252, 0.28)';
      tCtx.lineWidth = 1;
      tCtx.beginPath();
      tCtx.moveTo(outW / 3, 0);
      tCtx.lineTo(outW / 3, outH);
      tCtx.moveTo((outW * 2) / 3, 0);
      tCtx.lineTo((outW * 2) / 3, outH);
      tCtx.moveTo(0, outH / 3);
      tCtx.lineTo(outW, outH / 3);
      tCtx.moveTo(0, (outH * 2) / 3);
      tCtx.lineTo(outW, (outH * 2) / 3);
      tCtx.stroke();
    }
    tCtx.restore();

    // Restore gameplay camera immediately so live canvas stays intact
    this.camera.position.copy(savedPos);
    this.camera.quaternion.copy(savedQuat);
    this.camera.fov = savedFov;
    this.camera.updateProjectionMatrix();
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.timerId !== null) clearTimeout(this.timerId);
    this._resizeObserver.disconnect();

    this.clearTempFx();
    this.clearWrecks();
    this.clearGroup(this.staticGroup, true);
    this.clearGroup(this.craterGroup, true);
    this.clearGroup(this.fxGroup, true);
    this.clearGroup(this.overlayGroup, true);

    this.dmgTexCache.forEach((tex) => tex.dispose());
    this.dmgTexCache.clear();

    this.projShadowMeshes.forEach((m) => {
      this.dynamicGroup.remove(m);
      (m.material as THREE.Material).dispose();
    });
    this.projShadowMeshes.clear();

    this.projMeshes.forEach((entry) => this.disposeProjEntry(entry));
    this.projMeshes.clear();

    this.barrelMeshes.forEach((bEntry) => {
      this.dynamicGroup.remove(bEntry.group);
      bEntry.group.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mm = c as THREE.Mesh;
          if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
          if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
          else mm.material.dispose();
        }
      });
    });
    this.barrelMeshes.clear();

    this.supplyPodMeshes.forEach((spEntry) => {
      this.dynamicGroup.remove(spEntry.group);
      spEntry.group.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mm = c as THREE.Mesh;
          if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
          if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
          else mm.material.dispose();
        }
      });
    });
    this.supplyPodMeshes.clear();

    this.wallDebrisMeshes.forEach((g) => {
      this.dynamicGroup.remove(g);
      g.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mm = c as THREE.Mesh;
          if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
          if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
          else mm.material.dispose();
        }
      });
    });
    this.wallDebrisMeshes.clear();

    this.syncedRuinMeshes.forEach((g) => {
      this.dynamicGroup.remove(g);
      g.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mm = c as THREE.Mesh;
          if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
          if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
          else mm.material.dispose();
        }
      });
    });
    this.syncedRuinMeshes.clear();

    this.smokeScreenMeshes.forEach((entry) => {
      this.dynamicGroup.remove(entry.group);
      entry.mat.dispose();
    });
    this.smokeScreenMeshes.clear();

    if (this.fobSiegeGroup) {
      this.dynamicGroup.remove(this.fobSiegeGroup.group);
      this.fobSiegeGroup.group.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          const mm = c as THREE.Mesh;
          if (!this.isSharedGeo(mm.geometry)) mm.geometry.dispose();
          if (Array.isArray(mm.material)) mm.material.forEach((mat) => mat.dispose());
          else mm.material.dispose();
        }
      });
      this.fobSiegeGroup = null;
    }

    this.tankModels.forEach((entry) => disposeTankModel3D(entry.parts));
    this.tankModels.clear();

    this.bloomPass?.dispose();
    this.combatFxPass?.dispose();
    this.outputPass?.dispose();
    this.composer?.dispose();
    this.rubbleInst.dispose();
    this.rubbleMat.dispose();
    this.trailInst.dispose();
    this.trailMat.dispose();
    this.weatherInst.dispose();
    this.weatherMat.dispose();
    this.weatherVolumeInst.dispose();
    this.weatherVolumeMat.dispose();
    this.weatherCloudTex.dispose();
    this.weatherQuadGeo.dispose();
    this.weatherSplashInst.dispose();
    this.weatherSplashMat.dispose();
    this.weatherSplashTex.dispose();
    this.smokeInst.dispose();
    this.smokeMat.dispose();
    this.smokeTex.dispose();
    this.sparkInst.dispose();
    this.sparkMat.dispose();
    this.emberInst.dispose();
    this.emberMat.dispose();
    this.emberTex.dispose();
    this.debrisInst.dispose();
    this.debrisMat.dispose();
    this.shrapnelInst.dispose();
    this.shrapnelMat.dispose();
    for (const sw of this.shockwavePool) {
      sw.mat.dispose();
    }
    this.shockwavePool = [];
    this.muzzleBurstTimers.clear();
    this.rwsBurstTimers.clear();
    this.enemyPodBurstTimers.clear();
    this.unitBox.dispose();
    this.unitCyl.dispose();
    this.unitSphere.dispose();
    this.unitPlane.dispose();
    this.flatRingGeo.dispose();
    this.craterRimGeo.dispose();
    this.boltGeo.dispose();
    this.torusCoilGeo.dispose();
    this.plumeConeGeo.dispose();
    this.missileBodyGeo.dispose();
    this.missileNoseGeo.dispose();
    this.finBladeGeo.dispose();
    this.mortarShellGeo.dispose();
    this.apShellGeo.dispose();
    this.flechetteGeo.dispose();
    this.shrapnelPlateGeo.dispose();
    this.rockChunkGeo.dispose();
    this.chamferCrateGeo.dispose();
    this.chamferBunkerGeo.dispose();
    this.chamferElevGeo.dispose();
    this.fxSectorPool.forEach((s) => s.geo.dispose());
    this.fxSectorPool = [];
    this.fxBeamPool = [];
    this.fxRingPool = [];
    this.fxDiscPool = [];
    this.fxOrbPool = [];

    this.biomeTex?.dispose();
    this.sharedTex.dispose();
    this.envRT.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
