import {
  ARENA_OFFSET_Y,
  BIOME_THEMES,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GRID_COLS,
  GRID_ROWS,
  MEGA_GRID_COLS,
  MEGA_GRID_ROWS,
  TILE_SIZE,
  VERSUS_GRID_COLS,
  VERSUS_GRID_ROWS,
} from '../data/constants';
import { BiomeId, GameMode, WeatherType } from '../types/game';

export type TileKind =
  | 'floor'
  | 'abyss'
  | 'elevated'
  | 'bunker'
  | 'road'
  | 'water'
  | 'ice';

export type SectorPropKind =
  | 'tree_sway'
  | 'bush'
  | 'reed'
  | 'ruin'
  | 'lighthouse'
  | 'dock'
  | 'crystal'
  | 'helipad'
  | 'rail'
  | 'lamp'
  | 'radar_dish';

export interface SectorProp {
  id: number;
  kind: SectorPropKind;
  x: number;
  y: number;
  variant: number;
  angle?: number;
  bendX?: number;
  bendY?: number;
  velX?: number;
  velY?: number;
  rustle?: number;
  burstCooldown?: number;
}

export interface SectorBaseZone {
  id: string;
  label: string;
  x: number;
  y: number;
  radius: number;
  kind: 'fob' | 'capture';
}

export interface SectorPatrolRoute {
  waypoints: { x: number; y: number }[];
}

export interface MovingPlatform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  speed: number;
  progress: number;
  dir: 1 | -1;
  vx: number;
  vy: number;
}

export interface CollapsibleBridge {
  id: number;
  col: number;
  row: number;
  x: number;
  y: number;
  state: 'intact' | 'cracking' | 'fallen';
  timer: number;
}

export interface JumpPad {
  x: number;
  y: number;
  col: number;
  row: number;
  boost: number;
}

export interface ElectricGrid {
  x: number;
  y: number;
  col: number;
  row: number;
  phaseOffset: number;
}

export const BUNKER_MAX_HP = 120;

export interface DestructibleCrate {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  kind: 'wood' | 'steel' | 'explosive';
  respawnable?: boolean;
  respawnTimer?: number;
  alive: boolean;
}

export interface Portal {
  x: number;
  y: number;
  active: boolean;
}

export interface TargetDummy {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
}

export type ArenaOrientation = 'landscape' | 'portrait';

export interface SectorMap {
  sector: number;
  biome: BiomeId;
  weather: WeatherType;
  orientation: ArenaOrientation;
  cols: number;
  rows: number;
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
  openBorders: boolean;
  tiles: TileKind[][];
  bunkerHp?: Record<string, number>;
  movingPlatforms: MovingPlatform[];
  bridges: CollapsibleBridge[];
  jumpPads: JumpPad[];
  electricGrids: ElectricGrid[];
  crates: DestructibleCrate[];
  props: SectorProp[];
  bases: SectorBaseZone[];
  patrolRoutes: SectorPatrolRoute[];
  roadTiles: { x: number; y: number }[];
  portal: Portal | null;
  playerSpawns: { x: number; y: number }[];
  enemySpawns: { x: number; y: number }[];
  targets: TargetDummy[];
  staticCanvas?: HTMLCanvasElement;
}

const BIOMES: BiomeId[] = [
  'asphalt',
  'highway',
  'desert',
  'forest',
  'coast',
  'glacier',
  'foundry',
  'citadel',
  'volcano',
];

export function pickBiomeWeather(
  biome: BiomeId,
  sector: number,
  mode: GameMode,
  roll = Math.random()
): WeatherType {
  if (mode === 'tutorial' || mode === 'proving_grounds') {
    return 'clear';
  }
  const r = Math.max(0, Math.min(0.9999, roll));

  switch (biome) {
    case 'desert':
      if (r < 0.24) return 'clear';
      if (r < 0.78) return 'sandstorm';
      return 'fog';
    case 'highway':
      if (r < 0.25) return 'clear';
      if (r < 0.62) return 'sandstorm';
      if (r < 0.85) return 'rain';
      return 'fog';
    case 'forest':
      if (r < 0.26) return 'clear';
      if (r < 0.6) return 'rain';
      if (r < 0.84) return 'heavy_fog';
      return 'fog';
    case 'coast':
      if (r < 0.36) return 'clear';
      if (r < 0.72) return 'rain';
      return 'fog';
    case 'glacier':
      if (r < 0.22) return 'clear';
      if (r < 0.74) return 'snow';
      return 'heavy_fog';
    case 'foundry':
      if (r < 0.24) return 'clear';
      if (r < 0.62) return 'heavy_fog';
      if (sector >= 4 && r < 0.84) return 'sandstorm';
      return 'fog';
    case 'volcano':
      if (r < 0.22) return 'clear';
      if (r < 0.56) return 'heavy_fog';
      if (r < 0.84) return 'sandstorm';
      return 'fog';
    case 'volcano':
      if (r < 0.22) return 'clear';
      if (r < 0.56) return 'heavy_fog';
      if (r < 0.84) return 'sandstorm';
      return 'fog';
    case 'citadel':
      if (r < 0.2) return 'clear';
      if (r < 0.62) return 'snow';
      if (r < 0.86) return 'heavy_fog';
      return 'rain';
    case 'asphalt':
    default:
      if (r < 0.26) return 'clear';
      if (r < 0.62) return 'rain';
      if (r < 0.86) return 'heavy_fog';
      return 'fog';
  }
}

function tileCenter(
  col: number,
  row: number,
  offsetX = 0,
  offsetY = ARENA_OFFSET_Y
): { x: number; y: number } {
  return {
    x: offsetX + col * TILE_SIZE + TILE_SIZE / 2,
    y: offsetY + row * TILE_SIZE + TILE_SIZE / 2,
  };
}

function hash2D(c: number, r: number, seed: number): number {
  const n = Math.sin(c * 127.1 + r * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function computeNormalizedRoadSamples(map: Pick<SectorMap, 'cols' | 'rows' | 'tiles'>): {
  x: number;
  y: number;
}[] {
  const out: { x: number; y: number }[] = [];
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      if (map.tiles[r][c] === 'road') {
        out.push({
          x: (c + 0.5) / map.cols,
          y: (r + 0.5) / map.rows,
        });
      }
    }
  }
  return out;
}

function isDriveableGround(tile: TileKind | undefined): boolean {
  return tile === 'floor' || tile === 'road' || tile === 'ice';
}

function buildStaticSectorCanvas(map: SectorMap): HTMLCanvasElement | undefined {
  if (typeof document === 'undefined') return undefined;
  const off = document.createElement('canvas');
  off.width = map.width;
  off.height = map.height;
  const ctx = off.getContext('2d');
  if (!ctx) return undefined;

  ctx.imageSmoothingEnabled = false;
  const theme = BIOME_THEMES[map.biome];
  const isPortrait = map.orientation === 'portrait';

  // Background fill (natural edge tint on open borders)
  ctx.fillStyle = map.openBorders
    ? map.biome === 'coast'
      ? '#09435C'
      : map.biome === 'glacier'
        ? '#8BA8C4'
        : map.biome === 'forest'
          ? '#1A3413'
          : '#06080C'
    : '#06080C';
  ctx.fillRect(0, 0, map.width, map.height);

  // Pass 1: Floor, Road, Water base, Ice & Abyss
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const tile = map.tiles[r][c];
      const tx = map.offsetX + c * TILE_SIZE;
      const ty = map.offsetY + r * TILE_SIZE;
      const rng = hash2D(c, r, map.sector);

      if (tile === 'water') {
        // Multi-band bathymetry water bed (animated caustics, crests & surf foam are layered in renderSectorTiles)
        const nLand = isDriveableGround(map.tiles[r - 1]?.[c]);
        const sLand = isDriveableGround(map.tiles[r + 1]?.[c]);
        const wLand = isDriveableGround(map.tiles[r]?.[c - 1]);
        const eLand = isDriveableGround(map.tiles[r]?.[c + 1]);
        const nearLand = nLand || sLand || wLand || eLand;
        const nearLand2 =
          !nearLand &&
          (isDriveableGround(map.tiles[r - 2]?.[c]) ||
            isDriveableGround(map.tiles[r + 2]?.[c]) ||
            isDriveableGround(map.tiles[r]?.[c - 2]) ||
            isDriveableGround(map.tiles[r]?.[c + 2]));

        ctx.fillStyle =
          map.biome === 'coast'
            ? nearLand
              ? '#0E8FB0'
              : nearLand2
                ? '#0C6F91'
                : '#084866'
            : map.biome === 'glacier'
              ? nearLand
                ? '#155E75'
                : '#0C4A6E'
              : nearLand
                ? '#187584'
                : '#0F515F';
        ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);

        // Stepped deep pixel texture patches for underwater depth
        if (!nearLand) {
          ctx.fillStyle =
            map.biome === 'coast'
              ? 'rgba(4, 34, 54, 0.34)'
              : 'rgba(6, 40, 48, 0.32)';
          const px = Math.floor(rng * 14);
          ctx.fillRect(tx + 3 + px, ty + 6, 10, 4);
          ctx.fillRect(tx + 16 - (px >> 1), ty + 20, 9, 4);
        } else {
          // Subtle submerged shallows step band
          ctx.fillStyle =
            map.biome === 'coast'
              ? 'rgba(56, 189, 248, 0.16)'
              : 'rgba(94, 234, 212, 0.14)';
          if (nLand) ctx.fillRect(tx, ty + 5, TILE_SIZE, 6);
          if (sLand) ctx.fillRect(tx, ty + TILE_SIZE - 11, TILE_SIZE, 6);
          if (wLand) ctx.fillRect(tx + 5, ty, 6, TILE_SIZE);
          if (eLand) ctx.fillRect(tx + TILE_SIZE - 11, ty, 6, TILE_SIZE);
        }

        // Shallow sandy/muddy wet shoreline bank strip
        const bankColor =
          map.biome === 'coast'
            ? '#B89B6B'
            : map.biome === 'glacier'
              ? '#9CC0D9'
              : '#5E4B32';
        const wetBank =
          map.biome === 'coast'
            ? '#8A7048'
            : map.biome === 'glacier'
              ? '#6A94B3'
              : '#423320';
        ctx.fillStyle = bankColor;
        if (nLand) ctx.fillRect(tx, ty, TILE_SIZE, 4);
        if (sLand) ctx.fillRect(tx, ty + TILE_SIZE - 4, TILE_SIZE, 4);
        if (wLand) ctx.fillRect(tx, ty, 4, TILE_SIZE);
        if (eLand) ctx.fillRect(tx + TILE_SIZE - 4, ty, 4, TILE_SIZE);
        ctx.fillStyle = wetBank;
        if (nLand) ctx.fillRect(tx, ty + 4, TILE_SIZE, 2);
        if (sLand) ctx.fillRect(tx, ty + TILE_SIZE - 6, TILE_SIZE, 2);
        if (wLand) ctx.fillRect(tx + 4, ty, 2, TILE_SIZE);
        if (eLand) ctx.fillRect(tx + TILE_SIZE - 6, ty, 2, TILE_SIZE);
        continue;
      }

      if (tile === 'ice') {
        ctx.fillStyle = (c + r) % 2 === 0 ? '#7DD3FC' : '#67C6F3';
        ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        // Translucent glacial depth + fracture cracks
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(tx + 2, ty + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.fillStyle = '#BAE6FD';
        ctx.fillRect(tx + 4, ty + 5, 11, 2);
        ctx.fillRect(tx + 15, ty + 18, 9, 2);
        if (rng > 0.48) {
          ctx.fillStyle = '#E0F2FE';
          ctx.fillRect(tx + 7, ty + 12, 8, 1);
          ctx.fillRect(tx + 14, ty + 13, 1, 7);
        }
        continue;
      }

      if (tile === 'abyss') {
        ctx.fillStyle = theme.abyssBg;
        ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        if (r > 0 && map.tiles[r - 1][c] !== 'abyss' && map.tiles[r - 1][c] !== 'water') {
          ctx.fillStyle =
            map.biome === 'foundry' || map.biome === 'volcano'
              ? '#3B1810'
              : map.biome === 'desert' || map.biome === 'highway'
                ? '#4A311B'
                : map.biome === 'forest'
                  ? '#4E341D'
                  : map.biome === 'glacier'
                    ? '#41617E'
                    : '#141B26';
          ctx.fillRect(tx, ty, TILE_SIZE, 10);
          if (map.biome === 'forest') {
            ctx.fillStyle = '#3B6E28';
            ctx.fillRect(tx, ty, TILE_SIZE, 3);
          } else if (map.biome === 'glacier') {
            ctx.fillStyle = '#E2EDF7';
            ctx.fillRect(tx, ty, TILE_SIZE, 3);
          } else if (map.biome === 'volcano') {
            ctx.fillStyle = '#EA580C';
            ctx.fillRect(tx, ty + 8, TILE_SIZE, 2);
          }
          ctx.fillStyle = '#090C12';
          ctx.fillRect(tx, ty + 10, TILE_SIZE, 3);
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fillRect(tx + 4, ty + 2, 2, 7);
          ctx.fillRect(tx + 18, ty + 2, 2, 7);
        }
        if (map.biome === 'volcano') {
          ctx.fillStyle = 'rgba(234, 88, 12, 0.5)';
          ctx.fillRect(tx + 3, ty + 13, TILE_SIZE - 6, TILE_SIZE - 17);
          if (rng > 0.35) {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.42)';
            ctx.fillRect(tx + 6, ty + 16, 10, 3);
          }
        } else if (map.biome === 'foundry') {
          ctx.fillStyle = '#160D0E';
          ctx.fillRect(tx, ty, TILE_SIZE, 1);
          ctx.fillRect(tx, ty, 1, TILE_SIZE);
          if (rng > 0.72) {
            ctx.fillStyle = 'rgba(234, 88, 12, 0.55)';
            ctx.fillRect(tx + 4, ty + 8, 10, 2);
            ctx.fillRect(tx + 12, ty + 10, 6, 2);
          } else if (rng > 0.42) {
            ctx.fillStyle = 'rgba(249, 115, 22, 0.25)';
            ctx.fillRect(tx + 6, ty + 14, 9, 1);
          }
          const nearAbyss =
            (c < map.cols - 1 && map.tiles[r][c + 1] === 'abyss') ||
            (c > 0 && map.tiles[r][c - 1] === 'abyss');
          if (nearAbyss) {
            ctx.fillStyle = '#DC2626';
            ctx.fillRect(
              tx + (c > 0 && map.tiles[r][c - 1] === 'abyss' ? 0 : TILE_SIZE - 4),
              ty,
              4,
              TILE_SIZE
            );
          }
        } else if ((map.biome as string) === 'foundry') {
          ctx.fillStyle = 'rgba(180, 50, 12, 0.35)';
          ctx.fillRect(tx + 4, ty + 14, TILE_SIZE - 8, TILE_SIZE - 18);
        } else if (map.biome === 'highway' && rng > 0.45) {
          ctx.fillStyle = 'rgba(56, 130, 148, 0.32)';
          ctx.fillRect(tx + 4, ty + 15, TILE_SIZE - 8, 6);
        } else {
          ctx.fillStyle = theme.abyssGlow;
          if (rng > 0.5) ctx.fillRect(tx + 6, ty + 16, 8, 2);
        }
        continue;
      }

      if (tile === 'road') {
        const upRoad = map.tiles[r - 1]?.[c] === 'road';
        const downRoad = map.tiles[r + 1]?.[c] === 'road';
        const leftRoad = map.tiles[r]?.[c - 1] === 'road';
        const rightRoad = map.tiles[r]?.[c + 1] === 'road';

        if (map.biome === 'forest') {
          // Packed earth woodland trail with stone pebbles
          ctx.fillStyle = (c + r) % 2 === 0 ? '#967B51' : '#8B7048';
          ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#6E5634';
          ctx.fillRect(tx + 5, ty + 7, 5, 2);
          ctx.fillRect(tx + 18, ty + 20, 6, 2);
          if (!upRoad) {
            ctx.fillStyle = '#4B8033';
            ctx.fillRect(tx, ty, TILE_SIZE, 3);
          }
          if (!downRoad) {
            ctx.fillStyle = '#4B8033';
            ctx.fillRect(tx, ty + TILE_SIZE - 3, TILE_SIZE, 3);
          }
          if (!leftRoad) {
            ctx.fillStyle = '#4B8033';
            ctx.fillRect(tx, ty, 3, TILE_SIZE);
          }
          if (!rightRoad) {
            ctx.fillStyle = '#4B8033';
            ctx.fillRect(tx + TILE_SIZE - 3, ty, 3, TILE_SIZE);
          }
        } else if (map.biome === 'glacier') {
          // Gritted alpine gravel convoy road cleared of deep snow
          ctx.fillStyle = (c + r) % 2 === 0 ? '#5C6C7D' : '#657586';
          ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#475569';
          ctx.fillRect(tx + 6, ty + 5, 3, TILE_SIZE - 10);
          ctx.fillRect(tx + 22, ty + 5, 3, TILE_SIZE - 10);
          // Orange/amber arctic road markers
          if ((c + r) % 3 === 0) {
            ctx.fillStyle = '#F59E0B';
            ctx.fillRect(tx + 14, ty + 14, 4, 4);
          }
          ctx.fillStyle = '#DCE6F0';
          if (!upRoad) ctx.fillRect(tx, ty, TILE_SIZE, 3);
          if (!downRoad) ctx.fillRect(tx, ty + TILE_SIZE - 3, TILE_SIZE, 3);
          if (!leftRoad) ctx.fillRect(tx, ty, 3, TILE_SIZE);
          if (!rightRoad) ctx.fillRect(tx + TILE_SIZE - 3, ty, 3, TILE_SIZE);
        } else {
          // Crisp 2-lane dark military asphalt road with lane markings
          ctx.fillStyle = (c + r) % 2 === 0 ? '#323842' : '#39404B';
          ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
          // Subtle tire wear lines
          ctx.fillStyle = '#252A32';
          if (leftRoad || rightRoad) {
            ctx.fillRect(tx + 2, ty + 6, TILE_SIZE - 4, 2);
            ctx.fillRect(tx + 2, ty + 24, TILE_SIZE - 4, 2);
          } else {
            ctx.fillRect(tx + 6, ty + 2, 2, TILE_SIZE - 4);
            ctx.fillRect(tx + 24, ty + 2, 2, TILE_SIZE - 4);
          }
          // Curbs on road shoulders
          ctx.fillStyle = map.biome === 'desert' || map.biome === 'highway' ? '#B9986B' : '#64748B';
          if (!upRoad) ctx.fillRect(tx, ty, TILE_SIZE, 3);
          if (!downRoad) ctx.fillRect(tx, ty + TILE_SIZE - 3, TILE_SIZE, 3);
          if (!leftRoad) ctx.fillRect(tx, ty, 3, TILE_SIZE);
          if (!rightRoad) ctx.fillRect(tx + TILE_SIZE - 3, ty, 3, TILE_SIZE);

          // Center dashes
          const dashCol = map.biome === 'citadel' ? '#38BDF8' : '#EAB308';
          ctx.fillStyle = dashCol;
          const horiz = (leftRoad || rightRoad) && !(upRoad && downRoad);
          if (horiz && c % 2 === 0) {
            ctx.fillRect(tx + 6, ty + 15, 16, 2);
          } else if (!horiz && (upRoad || downRoad) && r % 2 === 0) {
            ctx.fillRect(tx + 15, ty + 6, 2, 16);
          }
        }
        continue;
      }

      // Base floor underneath Floor, Elevated & Bunker
      ctx.fillStyle = (c + r) % 2 === 0 ? theme.floorA : theme.floorB;
      ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);

      if (tile === 'floor') {
        if (map.biome === 'asphalt') {
          ctx.fillStyle = theme.floorDetail;
          if (rng > 0.35) {
            ctx.fillRect(tx + Math.floor(rng * 24), ty + 6, 3, 2);
            ctx.fillRect(tx + 6, ty + Math.floor(rng * 22), 2, 2);
          }
          if (rng > 0.88) {
            ctx.fillStyle = '#11161F';
            ctx.fillRect(tx + 9, ty + 9, 14, 14);
            ctx.fillStyle = '#334155';
            ctx.fillRect(tx + 11, ty + 11, 10, 2);
            ctx.fillRect(tx + 11, ty + 15, 10, 2);
            ctx.fillRect(tx + 11, ty + 19, 10, 2);
          }
        } else if (map.biome === 'desert' || map.biome === 'highway') {
          ctx.fillStyle = theme.floorDetail;
          ctx.fillRect(tx + 3, ty + 8, 12, 2);
          ctx.fillRect(tx + 16, ty + 20, 10, 2);
          if (rng > 0.74) {
            ctx.fillStyle = '#5A442C';
            ctx.fillRect(tx + 10, ty + 15, 6, 4);
            ctx.fillStyle = '#B8986E';
            ctx.fillRect(tx + 11, ty + 15, 4, 2);
          } else if (rng > 0.56) {
            ctx.fillStyle = '#4B5E26';
            ctx.fillRect(tx + 18, ty + 9, 5, 5);
          }
        } else if (map.biome === 'forest') {
          ctx.fillStyle = '#2F571F';
          ctx.fillRect(tx + 5, ty + 7, 3, 2);
          ctx.fillRect(tx + 21, ty + 19, 3, 2);
          ctx.fillStyle = '#538E37';
          ctx.fillRect(tx + 14, ty + 12, 3, 2);
          if (rng > 0.74) {
            const isRed = rng > 0.87;
            ctx.fillStyle = isRed ? '#EF4444' : '#F8FAFC';
            ctx.fillRect(tx + 9, ty + 16, 4, 4);
            ctx.fillStyle = '#FACC15';
            ctx.fillRect(tx + 10, ty + 17, 2, 2);
          } else if (rng < 0.16) {
            ctx.fillStyle = '#5B6458';
            ctx.fillRect(tx + 11, ty + 13, 8, 6);
            ctx.fillStyle = '#7A8576';
            ctx.fillRect(tx + 12, ty + 13, 6, 2);
          }
        } else if (map.biome === 'coast') {
          // Warm coastal sand dunes, seashells, wet sand near ocean & tide pebbles
          const nearWater =
            map.tiles[r - 1]?.[c] === 'water' ||
            map.tiles[r + 1]?.[c] === 'water' ||
            map.tiles[r]?.[c - 1] === 'water' ||
            map.tiles[r]?.[c + 1] === 'water';
          if (nearWater) {
            ctx.fillStyle = '#A88958';
            ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
          }
          ctx.fillStyle = theme.floorDetail;
          ctx.fillRect(tx + 4, ty + 10, 11, 2);
          ctx.fillRect(tx + 17, ty + 22, 8, 2);
          if (rng > 0.84) {
            // Seashell or coastal pebble
            ctx.fillStyle = '#F8FAFC';
            ctx.fillRect(tx + 12, ty + 14, 3, 3);
            ctx.fillStyle = '#CBD5E1';
            ctx.fillRect(tx + 13, ty + 15, 2, 2);
          } else if (rng < 0.16) {
            // Dune grass tuft base
            ctx.fillStyle = '#4D7C0F';
            ctx.fillRect(tx + 8, ty + 18, 4, 4);
          }
        } else if (map.biome === 'glacier') {
          // Wind-sculpted alpine snowdrift + crisp crystalline speckles
          ctx.fillStyle = theme.floorDetail;
          ctx.fillRect(tx + 4, ty + 9, 13, 2);
          ctx.fillRect(tx + 15, ty + 21, 10, 2);
          ctx.fillStyle = '#F8FAFC';
          if (rng > 0.4) {
            ctx.fillRect(tx + 6, ty + 7, 9, 2);
          }
          if (rng > 0.82) {
            // Exposed alpine slate rock
            ctx.fillStyle = '#475569';
            ctx.fillRect(tx + 11, ty + 14, 7, 5);
            ctx.fillStyle = '#94A3B8';
            ctx.fillRect(tx + 12, ty + 14, 5, 2);
          }
        } else if (map.biome === 'volcano') {
          ctx.fillStyle = '#160D0E';
          ctx.fillRect(tx, ty, TILE_SIZE, 1);
          ctx.fillRect(tx, ty, 1, TILE_SIZE);
          if (rng > 0.72) {
            ctx.fillStyle = 'rgba(234, 88, 12, 0.55)';
            ctx.fillRect(tx + 4, ty + 8, 10, 2);
            ctx.fillRect(tx + 12, ty + 10, 6, 2);
          } else if (rng > 0.42) {
            ctx.fillStyle = 'rgba(249, 115, 22, 0.25)';
            ctx.fillRect(tx + 6, ty + 14, 9, 1);
          }
          const nearAbyss =
            (c < map.cols - 1 && map.tiles[r][c + 1] === 'abyss') ||
            (c > 0 && map.tiles[r][c - 1] === 'abyss');
          if (nearAbyss) {
            ctx.fillStyle = '#DC2626';
            ctx.fillRect(
              tx + (c > 0 && map.tiles[r][c - 1] === 'abyss' ? 0 : TILE_SIZE - 4),
              ty,
              4,
              TILE_SIZE
            );
          }
        } else if (map.biome === 'foundry') {
          ctx.fillStyle = '#181315';
          ctx.fillRect(tx, ty, TILE_SIZE, 1);
          ctx.fillRect(tx, ty, 1, TILE_SIZE);
          ctx.fillStyle = theme.floorDetail;
          for (let gx = 4; gx < TILE_SIZE - 4; gx += 8) {
            ctx.fillRect(tx + gx, ty + 4, 4, 2);
            ctx.fillRect(tx + gx, ty + 18, 4, 2);
          }
          const nearAbyss =
            (c < map.cols - 1 && map.tiles[r][c + 1] === 'abyss') ||
            (c > 0 && map.tiles[r][c - 1] === 'abyss');
          if (nearAbyss) {
            ctx.fillStyle = '#F59E0B';
            ctx.fillRect(
              tx + (c > 0 && map.tiles[r][c - 1] === 'abyss' ? 0 : TILE_SIZE - 4),
              ty,
              4,
              TILE_SIZE
            );
            ctx.fillStyle = '#18181B';
            for (let sy = 0; sy < TILE_SIZE; sy += 8) {
              ctx.fillRect(
                tx + (c > 0 && map.tiles[r][c - 1] === 'abyss' ? 0 : TILE_SIZE - 4),
                ty + sy,
                4,
                4
              );
            }
          }
        } else {
          ctx.fillStyle = '#0F1322';
          ctx.fillRect(tx, ty, TILE_SIZE, 1);
          ctx.fillRect(tx, ty, 1, TILE_SIZE);
          ctx.fillStyle = theme.floorDetail;
          ctx.fillRect(tx + 3, ty + 3, TILE_SIZE - 6, 1);
          if ((c + r) % 4 === 0) {
            ctx.fillStyle = 'rgba(99, 102, 241, 0.32)';
            ctx.fillRect(tx + 12, ty + 12, 8, 8);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
            ctx.fillRect(tx + 14, ty + 14, 4, 4);
          }
        }
      }

      // Open-border natural horizon cues along outer tile edge
      if (map.openBorders) {
        const isEdge = r === 0 || r === map.rows - 1 || c === 0 || c === map.cols - 1;
        if (isEdge && tile !== 'bunker') {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
          if (r === 0) ctx.fillRect(tx, ty, TILE_SIZE, 4);
          if (r === map.rows - 1) ctx.fillRect(tx, ty + TILE_SIZE - 4, TILE_SIZE, 4);
          if (c === 0) ctx.fillRect(tx, ty, 4, TILE_SIZE);
          if (c === map.cols - 1) ctx.fillRect(tx + TILE_SIZE - 4, ty, 4, TILE_SIZE);
        }
      }
    }
  }

  // Render static ground props (ruins, rails, helipads, docks)
  for (const prop of map.props) {
    const px = Math.round(prop.x);
    const py = Math.round(prop.y);
    if (prop.kind === 'rail') {
      const vertical = Boolean(prop.angle && Math.abs(Math.sin(prop.angle)) > 0.5);
      if (vertical) {
        ctx.fillStyle = '#1E1B18';
        ctx.fillRect(px - 10, py - 16, 20, 32);
        ctx.fillStyle = '#574332';
        for (let dy = -14; dy <= 12; dy += 7) {
          ctx.fillRect(px - 11, py + dy, 22, 3);
        }
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(px - 7, py - 16, 2, 32);
        ctx.fillRect(px + 5, py - 16, 2, 32);
      } else {
        ctx.fillStyle = '#1E1B18';
        ctx.fillRect(px - 16, py - 10, 32, 20);
        ctx.fillStyle = '#574332';
        for (let dx = -14; dx <= 12; dx += 7) {
          ctx.fillRect(px + dx, py - 11, 3, 22);
        }
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(px - 16, py - 7, 32, 2);
        ctx.fillRect(px - 16, py + 5, 32, 2);
      }
    } else if (prop.kind === 'helipad') {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(px - 28, py - 28, 56, 56);
      ctx.fillStyle = '#334155';
      ctx.fillRect(px - 25, py - 25, 50, 50);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 22, py - 22, 44, 44);
      // Bold H marking
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(px - 11, py - 12, 5, 24);
      ctx.fillRect(px + 6, py - 12, 5, 24);
      ctx.fillRect(px - 6, py - 2, 12, 4);
    } else if (prop.kind === 'dock') {
      // Wooden naval pier extending over water
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(px - 15, py - 13, 34, 34);
      ctx.fillStyle = '#5C3A1E';
      ctx.fillRect(px - 16, py - 16, 32, 32);
      ctx.fillStyle = '#8B5A2B';
      for (let i = -14; i < 14; i += 6) {
        ctx.fillRect(px - 15, py + i, 30, 4);
      }
      ctx.fillStyle = '#3F2712';
      ctx.fillRect(px - 15, py - 15, 4, 4);
      ctx.fillRect(px + 11, py - 15, 4, 4);
      ctx.fillRect(px - 15, py + 11, 4, 4);
      ctx.fillRect(px + 11, py + 11, 4, 4);
    } else if (prop.kind === 'ruin') {
      // Crumbling masonry foundation & scattered stone slabs
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(px - 13, py - 10, 28, 24);
      ctx.fillStyle = map.biome === 'glacier' ? '#475569' : '#57534E';
      ctx.fillRect(px - 14, py - 12, 26, 20);
      ctx.fillStyle = map.biome === 'glacier' ? '#64748B' : '#78716C';
      ctx.fillRect(px - 12, py - 10, 14, 6);
      ctx.fillRect(px - 12, py + 2, 18, 4);
      ctx.fillStyle = '#292524';
      ctx.fillRect(px - 4, py - 4, 10, 6);
      ctx.fillStyle = map.biome === 'glacier' ? '#94A3B8' : '#A8A29E';
      ctx.fillRect(px + 4, py - 11, 6, 4);
      ctx.fillRect(px - 10, py + 6, 5, 3);
    }
  }

  // Rail tracks underneath moving platforms
  for (const mp of map.movingPlatforms) {
    const horiz = Math.abs(mp.endX - mp.startX) >= Math.abs(mp.endY - mp.startY);
    if (horiz) {
      const x1 = Math.round(Math.min(mp.startX, mp.endX) - 16);
      const x2 = Math.round(Math.max(mp.startX, mp.endX) + 16);
      const y = Math.round(mp.startY);
      ctx.fillStyle = '#0B0F17';
      ctx.fillRect(x1, y - 4, x2 - x1, 8);
      ctx.fillStyle = '#475569';
      ctx.fillRect(x1, y - 2, x2 - x1, 1);
      ctx.fillRect(x1, y + 1, x2 - x1, 1);
      for (let rx = x1 + 4; rx < x2; rx += 8) {
        ctx.fillStyle = '#64748B';
        ctx.fillRect(rx, y - 3, 2, 6);
      }
    } else {
      const y1 = Math.round(Math.min(mp.startY, mp.endY) - 16);
      const y2 = Math.round(Math.max(mp.startY, mp.endY) + 16);
      const x = Math.round(mp.startX);
      ctx.fillStyle = '#0B0F17';
      ctx.fillRect(x - 4, y1, 8, y2 - y1);
      ctx.fillStyle = '#475569';
      ctx.fillRect(x - 2, y1, 1, y2 - y1);
      ctx.fillRect(x + 1, y1, 1, y2 - y1);
      for (let ry = y1 + 4; ry < y2; ry += 8) {
        ctx.fillStyle = '#64748B';
        ctx.fillRect(x - 3, ry, 6, 2);
      }
    }
  }

  // Pass 2: Cast crisp drop shadows from Elevated & Bunker tiles onto adjacent lower tiles
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const tile = map.tiles[r][c];
      if (tile !== 'bunker' && tile !== 'elevated') continue;
      const tx = map.offsetX + c * TILE_SIZE;
      const ty = map.offsetY + r * TILE_SIZE;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      if (r < map.rows - 1 && isDriveableGround(map.tiles[r + 1][c])) {
        ctx.fillRect(tx + 3, ty + TILE_SIZE, TILE_SIZE, 6);
      }
      if (c < map.cols - 1 && isDriveableGround(map.tiles[r][c + 1])) {
        ctx.fillRect(tx + TILE_SIZE, ty + 3, 6, TILE_SIZE);
      }
    }
  }

  // Pass 3: Render Elevated Plateaus & Fortified Bunkers
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const tile = map.tiles[r][c];
      const tx = map.offsetX + c * TILE_SIZE;
      const ty = map.offsetY + r * TILE_SIZE;
      const isClosedPerimeter =
        !map.openBorders &&
        (r === 0 || r === map.rows - 1 || c === 0 || c === map.cols - 1);

      if (tile === 'elevated') {
        const upSame = r > 0 && map.tiles[r - 1][c] === 'elevated';
        const downSame = r < map.rows - 1 && map.tiles[r + 1][c] === 'elevated';
        const leftSame = c > 0 && map.tiles[r][c - 1] === 'elevated';
        const rightSame = c < map.cols - 1 && map.tiles[r][c + 1] === 'elevated';

        if (map.biome === 'forest') {
          ctx.fillStyle = '#142912';
          ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
          const padT = upSame ? 0 : 2;
          const padB = downSame ? 0 : 7;
          const padL = leftSame ? 0 : 2;
          const padR = rightSame ? 0 : 2;
          ctx.fillStyle = '#538E36';
          ctx.fillRect(tx + padL, ty + padT, TILE_SIZE - padL - padR, TILE_SIZE - padT - padB);
          ctx.fillStyle = '#64A642';
          if (!upSame) ctx.fillRect(tx + padL, ty + 2, TILE_SIZE - padL - padR, 3);
          if (!leftSame) ctx.fillRect(tx + 2, ty + padT, 2, TILE_SIZE - padT - padB);
          if (!downSame) {
            ctx.fillStyle = '#5E3E23';
            ctx.fillRect(tx + padL, ty + TILE_SIZE - 7, TILE_SIZE - padL - padR, 6);
            ctx.fillStyle = '#3F2815';
            ctx.fillRect(tx + padL, ty + TILE_SIZE - 3, TILE_SIZE - padL - padR, 2);
          }
          continue;
        }

        if (map.biome === 'glacier') {
          ctx.fillStyle = '#0F2940';
          ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
          const padT = upSame ? 0 : 2;
          const padB = downSame ? 0 : 6;
          const padL = leftSame ? 0 : 2;
          const padR = rightSame ? 0 : 2;
          ctx.fillStyle = '#E2EDF7';
          ctx.fillRect(tx + padL, ty + padT, TILE_SIZE - padL - padR, TILE_SIZE - padT - padB);
          ctx.fillStyle = '#BAE6FD';
          if (!upSame) ctx.fillRect(tx + padL, ty + 2, TILE_SIZE - padL - padR, 3);
          if (!downSame) {
            ctx.fillStyle = '#4C647B';
            ctx.fillRect(tx + padL, ty + TILE_SIZE - 6, TILE_SIZE - padL - padR, 5);
          }
          continue;
        }

        const rimCol =
          map.biome === 'desert'
            ? '#C49A6C'
            : map.biome === 'highway'
              ? '#B6BCC4'
              : map.biome === 'foundry' || map.biome === 'volcano'
                ? '#7D6E73'
                : map.biome === 'coast'
                  ? '#94A3B8'
                  : '#5EA8B2';
        const deckCol =
          map.biome === 'desert'
            ? '#9C734B'
            : map.biome === 'highway'
              ? '#848B94'
              : map.biome === 'foundry' || map.biome === 'volcano'
                ? '#524448'
                : map.biome === 'coast'
                  ? '#64748B'
                  : '#3C7A82';
        const seamCol =
          map.biome === 'desert'
            ? '#6E4E2E'
            : map.biome === 'highway'
              ? '#5D636B'
              : map.biome === 'foundry' || map.biome === 'volcano'
                ? '#362B2E'
                : map.biome === 'coast'
                  ? '#475569'
                  : '#265359';
        const sideCol =
          map.biome === 'desert'
            ? '#4F361E'
            : map.biome === 'highway'
              ? '#3E434A'
              : map.biome === 'foundry' || map.biome === 'volcano'
                ? '#241B1E'
                : map.biome === 'coast'
                  ? '#334155'
                  : '#1B3D42';

        ctx.fillStyle = '#090D14';
        ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
        const padT = upSame ? 0 : 2;
        const padB = downSame ? 0 : 5;
        const padL = leftSame ? 0 : 2;
        const padR = rightSame ? 0 : 2;
        ctx.fillStyle = deckCol;
        ctx.fillRect(tx + padL, ty + padT, TILE_SIZE - padL - padR, TILE_SIZE - padT - padB);
        ctx.fillStyle = seamCol;
        ctx.fillRect(tx + 15, ty + padT, 2, TILE_SIZE - padT - padB);
        ctx.fillRect(tx + padL, ty + 14, TILE_SIZE - padL - padR, 2);
        if (!downSame) {
          ctx.fillStyle = sideCol;
          ctx.fillRect(tx + padL, ty + TILE_SIZE - 5, TILE_SIZE - padL - padR, 4);
        }
        ctx.fillStyle = rimCol;
        if (!upSame) ctx.fillRect(tx + padL, ty + 2, TILE_SIZE - padL - padR, 3);
        if (!leftSame) ctx.fillRect(tx + 2, ty + padT, 3, TILE_SIZE - padT - padB);
        if (!rightSame) ctx.fillRect(tx + TILE_SIZE - 4, ty + padT, 2, TILE_SIZE - padT - padB);
        if ((!upSame && !leftSame) || (!upSame && !rightSame) || (!downSame && !leftSame) || (!downSame && !rightSame)) {
          ctx.fillStyle = map.biome === 'highway' ? '#D1D5DB' : '#9DB8C7';
          if (!upSame && !leftSame) ctx.fillRect(tx + 2, ty + 2, 6, 6);
          if (!upSame && !rightSame) ctx.fillRect(tx + TILE_SIZE - 8, ty + 2, 6, 6);
          if (!downSame && !leftSame) ctx.fillRect(tx + 2, ty + TILE_SIZE - 10, 6, 6);
          if (!downSame && !rightSame) ctx.fillRect(tx + TILE_SIZE - 8, ty + TILE_SIZE - 10, 6, 6);
        }
      } else if (tile === 'bunker') {
        if (isClosedPerimeter) {
          ctx.fillStyle = '#090D14';
          ctx.fillRect(tx, ty, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#475569';
          ctx.fillRect(tx + 1, ty + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.fillStyle = '#7C8EA3';
          ctx.fillRect(tx + 3, ty + 3, TILE_SIZE - 6, TILE_SIZE - 8);
          ctx.fillStyle = '#9FB1C4';
          ctx.fillRect(tx + 3, ty + 3, TILE_SIZE - 6, 3);
          const isPillar =
            ((r === 0 || r === map.rows - 1) && c % 3 === 0) ||
            ((c === 0 || c === map.cols - 1) && r % 3 === 0);
          if (isPillar) {
            ctx.fillStyle = '#090D14';
            ctx.fillRect(tx + 7, ty + 5, 18, 20);
            ctx.fillStyle = '#FACC15';
            ctx.fillRect(tx + 9, ty + 7, 14, 16);
            ctx.fillStyle = '#181C24';
            ctx.fillRect(tx + 9, ty + 7, 4, 16);
            ctx.fillRect(tx + 17, ty + 7, 4, 16);
            ctx.fillStyle = '#94A3B8';
            ctx.fillRect(tx + 10, ty + 10, 12, 10);
          }
          continue;
        }

        const propRng = hash2D(c, r, map.sector + 17);
        const leftBunker = c > 1 && map.tiles[r][c - 1] === 'bunker';
        const rightBunker = c < map.cols - 2 && map.tiles[r][c + 1] === 'bunker';

        if (map.biome === 'forest') {
          ctx.fillStyle = '#10240E';
          ctx.fillRect(tx + 1, ty + 2, TILE_SIZE - 2, TILE_SIZE - 4);
          ctx.fillStyle = '#1E4A1A';
          ctx.fillRect(tx + 3, ty + 4, TILE_SIZE - 6, TILE_SIZE - 8);
          ctx.fillStyle = '#2F6E27';
          ctx.fillRect(tx + 4, ty + 4, 14, 13);
          ctx.fillRect(tx + 14, ty + 11, 13, 13);
          ctx.fillStyle = '#4B963B';
          ctx.fillRect(tx + 6, ty + 6, 8, 7);
          ctx.fillRect(tx + 17, ty + 13, 7, 7);
          continue;
        }

        if (map.biome === 'glacier') {
          // Snow-capped concrete arctic fortification / ice monolith
          ctx.fillStyle = '#0F2940';
          ctx.fillRect(tx + 1, ty + 2, TILE_SIZE - 2, TILE_SIZE - 4);
          ctx.fillStyle = '#475569';
          ctx.fillRect(tx + 2, ty + 4, TILE_SIZE - 4, TILE_SIZE - 7);
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(tx + 3, ty + 3, TILE_SIZE - 6, 9);
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(tx + 4, ty + 4, TILE_SIZE - 8, 4);
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(tx + 5, ty + 16, TILE_SIZE - 10, 4);
          continue;
        }

        if (map.biome === 'highway') {
          if (propRng < 0.5 || leftBunker || rightBunker) {
            ctx.fillStyle = '#090D14';
            ctx.fillRect(tx + 1, ty + 1, TILE_SIZE - 2, TILE_SIZE - 2);
            ctx.fillStyle = '#535B66';
            ctx.fillRect(tx + 3, ty + 3, TILE_SIZE - 6, TILE_SIZE - 6);
            for (let ry = ty + 4; ry < ty + TILE_SIZE - 5; ry += 4) {
              ctx.fillStyle = '#7C8592';
              ctx.fillRect(tx + 3, ry, TILE_SIZE - 6, 2);
            }
            ctx.fillStyle = propRng < 0.26 ? '#2563EB' : '#D97706';
            ctx.fillRect(tx + 4, ty + 4, TILE_SIZE - 8, 3);
          } else {
            ctx.fillStyle = '#1A130C';
            ctx.fillRect(tx + 2, ty + 4, TILE_SIZE - 4, TILE_SIZE - 6);
            ctx.fillStyle = '#755A3E';
            ctx.fillRect(tx + 4, ty + 6, 15, 18);
            ctx.fillStyle = '#9C7C58';
            ctx.fillRect(tx + 6, ty + 7, 11, 8);
            ctx.fillStyle = '#1E2329';
            ctx.fillRect(tx + 18, ty + 12, 10, 10);
          }
          continue;
        }

        if (map.biome === 'desert' || propRng < 0.34) {
          ctx.fillStyle = '#090D14';
          ctx.fillRect(tx + 1, ty + 3, TILE_SIZE - 2, TILE_SIZE - 6);
          ctx.fillStyle = '#7A5828';
          ctx.fillRect(tx + 3, ty + 16, TILE_SIZE - 6, 11);
          for (const by of [6, 14]) {
            ctx.fillStyle = '#090D14';
            ctx.fillRect(tx + 2, ty + by, 14, 10);
            ctx.fillRect(tx + 15, ty + by, 15, 10);
            ctx.fillStyle = '#B38540';
            ctx.fillRect(tx + 3, ty + by + 1, 12, 8);
            ctx.fillRect(tx + 16, ty + by + 1, 13, 8);
            ctx.fillStyle = '#D9AF62';
            ctx.fillRect(tx + 4, ty + by + 2, 10, 3);
            ctx.fillRect(tx + 17, ty + by + 2, 11, 3);
          }
        } else if (propRng < 0.72 || leftBunker || rightBunker) {
          ctx.fillStyle = '#090D14';
          ctx.fillRect(tx + 1, ty + 2, TILE_SIZE - 2, TILE_SIZE - 4);
          ctx.fillStyle = '#526170';
          ctx.fillRect(tx + 2, ty + 4, TILE_SIZE - 4, TILE_SIZE - 7);
          ctx.fillStyle = '#8FA3B5';
          ctx.fillRect(tx + 3, ty + 4, TILE_SIZE - 6, 11);
          ctx.fillStyle = '#B6C7D6';
          ctx.fillRect(tx + 4, ty + 5, TILE_SIZE - 8, 3);
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(tx + 3, ty + 18, TILE_SIZE - 6, 7);
          ctx.fillStyle = '#181C24';
          for (let sx = tx + 4; sx < tx + TILE_SIZE - 4; sx += 8) {
            ctx.fillRect(sx, ty + 18, 4, 3);
            ctx.fillRect(sx + 2, ty + 21, 4, 4);
          }
        } else {
          ctx.fillStyle = '#090D14';
          ctx.fillRect(tx + 1, ty + 1, TILE_SIZE - 2, TILE_SIZE - 2);
          ctx.fillStyle = '#2C4A52';
          ctx.fillRect(tx + 3, ty + 3, TILE_SIZE - 6, TILE_SIZE - 6);
          for (let ry = ty + 4; ry < ty + TILE_SIZE - 5; ry += 4) {
            ctx.fillStyle = '#4B7D87';
            ctx.fillRect(tx + 3, ry, TILE_SIZE - 6, 2);
          }
          ctx.fillStyle = '#0B0F17';
          ctx.fillRect(tx + 5, ty + 5, 2, 2);
          ctx.fillRect(tx + TILE_SIZE - 7, ty + 5, 2, 2);
        }
      }
    }
  }

  return off;
}

export function initInteriorBunkerHp(map: SectorMap): Record<string, number> {
  const bunkerHp: Record<string, number> = {};
  const startRow = map.openBorders ? 0 : 1;
  const endRow = map.openBorders ? map.rows : map.rows - 1;
  const startCol = map.openBorders ? 0 : 1;
  const endCol = map.openBorders ? map.cols : map.cols - 1;
  for (let r = startRow; r < endRow; r++) {
    for (let c = startCol; c < endCol; c++) {
      if (map.tiles[r][c] === 'bunker') {
        bunkerHp[`${c},${r}`] = BUNKER_MAX_HP;
      }
    }
  }
  map.bunkerHp = bunkerHp;
  return bunkerHp;
}

export function refreshStaticSectorCanvas(map: SectorMap): void {
  map.staticCanvas = buildStaticSectorCanvas(map);
}

export function transposeSectorMap(
  map: SectorMap,
  targetOrientation: ArenaOrientation
): SectorMap {
  if (map.orientation === targetOrientation) return map;

  const toPortrait = targetOrientation === 'portrait';
  const srcCols = map.cols;
  const srcRows = map.rows;
  const newCols = srcRows;
  const newRows = srcCols;
  const isCompact30x18 =
    (srcCols === GRID_COLS && srcRows === GRID_ROWS) ||
    (srcCols === GRID_ROWS && srcRows === GRID_COLS);

  const newWidth = map.height;
  const newHeight = map.width;
  const newOffsetX = isCompact30x18 ? (toPortrait ? ARENA_OFFSET_Y : 0) : 0;
  const newOffsetY = isCompact30x18 ? (toPortrait ? 0 : ARENA_OFFSET_Y) : 0;

  const mapPt = (x: number, y: number) =>
    toPortrait ? { x: y, y: map.width - x } : { x: map.height - y, y: x };

  const mapCell = (col: number, row: number) =>
    toPortrait
      ? { col: row, row: srcCols - 1 - col }
      : { col: srcCols - 1 - row, row: col };

  const newTiles: TileKind[][] = Array.from({ length: newRows }, () =>
    Array.from({ length: newCols }, () => 'floor' as TileKind)
  );
  for (let r = 0; r < srcRows; r++) {
    for (let c = 0; c < srcCols; c++) {
      const nc = mapCell(c, r);
      newTiles[nc.row][nc.col] = map.tiles[r][c];
    }
  }

  const newBunkerHp: Record<string, number> = {};
  if (map.bunkerHp) {
    for (const [key, hp] of Object.entries(map.bunkerHp)) {
      const [cStr, rStr] = key.split(',');
      const c = Number(cStr);
      const r = Number(rStr);
      if (Number.isFinite(c) && Number.isFinite(r)) {
        const nc = mapCell(c, r);
        if (newTiles[nc.row]?.[nc.col] === 'bunker') {
          newBunkerHp[`${nc.col},${nc.row}`] = hp;
        }
      }
    }
  }

  const movingPlatforms: MovingPlatform[] = map.movingPlatforms.map((mp) => {
    const pos = mapPt(mp.x, mp.y);
    const start = mapPt(mp.startX, mp.startY);
    const end = mapPt(mp.endX, mp.endY);
    const vel = toPortrait ? { vx: mp.vy, vy: -mp.vx } : { vx: -mp.vy, vy: mp.vx };
    return {
      ...mp,
      x: pos.x,
      y: pos.y,
      w: mp.h,
      h: mp.w,
      startX: start.x,
      startY: start.y,
      endX: end.x,
      endY: end.y,
      vx: vel.vx,
      vy: vel.vy,
    };
  });

  const bridges: CollapsibleBridge[] = map.bridges.map((br) => {
    const nc = mapCell(br.col, br.row);
    return {
      ...br,
      col: nc.col,
      row: nc.row,
      x: newOffsetX + nc.col * TILE_SIZE,
      y: newOffsetY + nc.row * TILE_SIZE,
    };
  });

  const jumpPads: JumpPad[] = map.jumpPads.map((jp) => {
    const nc = mapCell(jp.col, jp.row);
    const pt = mapPt(jp.x, jp.y);
    return { ...jp, col: nc.col, row: nc.row, x: pt.x, y: pt.y };
  });

  const electricGrids: ElectricGrid[] = map.electricGrids.map((eg) => {
    const nc = mapCell(eg.col, eg.row);
    const pt = mapPt(eg.x, eg.y);
    return { ...eg, col: nc.col, row: nc.row, x: pt.x, y: pt.y };
  });

  const crates: DestructibleCrate[] = map.crates.map((cr) => ({
    ...cr,
    ...mapPt(cr.x, cr.y),
  }));

  const props: SectorProp[] = (map.props ?? []).map((pr) => ({
    ...pr,
    ...mapPt(pr.x, pr.y),
    angle:
      pr.angle !== undefined
        ? toPortrait
          ? pr.angle - Math.PI / 2
          : pr.angle + Math.PI / 2
        : undefined,
  }));

  const bases: SectorBaseZone[] = (map.bases ?? []).map((bs) => ({
    ...bs,
    ...mapPt(bs.x, bs.y),
  }));

  const patrolRoutes: SectorPatrolRoute[] = (map.patrolRoutes ?? []).map((rt) => ({
    waypoints: rt.waypoints.map((wp) => mapPt(wp.x, wp.y)),
  }));

  const targets: TargetDummy[] = map.targets.map((tg) => ({
    ...tg,
    ...mapPt(tg.x, tg.y),
  }));

  const portal: Portal | null = map.portal
    ? { ...map.portal, ...mapPt(map.portal.x, map.portal.y) }
    : null;

  const nextMap: SectorMap = {
    sector: map.sector,
    biome: map.biome,
    weather: map.weather,
    orientation: targetOrientation,
    cols: newCols,
    rows: newRows,
    width: newWidth,
    height: newHeight,
    offsetX: newOffsetX,
    offsetY: newOffsetY,
    openBorders: map.openBorders,
    tiles: newTiles,
    bunkerHp: Object.keys(newBunkerHp).length > 0 ? newBunkerHp : undefined,
    movingPlatforms,
    bridges,
    jumpPads,
    electricGrids,
    crates,
    props,
    bases,
    patrolRoutes,
    roadTiles: computeNormalizedRoadSamples({ cols: newCols, rows: newRows, tiles: newTiles }),
    portal,
    playerSpawns: map.playerSpawns.map((sp) => mapPt(sp.x, sp.y)),
    enemySpawns: map.enemySpawns.map((sp) => mapPt(sp.x, sp.y)),
    targets,
  };
  if (!nextMap.bunkerHp) {
    initInteriorBunkerHp(nextMap);
  }
  nextMap.staticCanvas = buildStaticSectorCanvas(nextMap);
  return nextMap;
}

function carveRoadLine(
  tiles: TileKind[][],
  c1: number,
  r1: number,
  c2: number,
  r2: number,
  width = 2
): void {
  const rows = tiles.length;
  const cols = tiles[0].length;
  const steps = Math.max(Math.abs(c2 - c1), Math.abs(r2 - r1));
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    const cc = Math.round(c1 + (c2 - c1) * t);
    const rr = Math.round(r1 + (r2 - r1) * t);
    for (let dr = 0; dr < width; dr++) {
      for (let dc = 0; dc < width; dc++) {
        const nr = rr + dr;
        const nc = cc + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          if (tiles[nr][nc] !== 'abyss' && tiles[nr][nc] !== 'water') {
            tiles[nr][nc] = 'road';
          }
        }
      }
    }
  }
}

export function generateSectorMap(
  sector: number,
  mode: GameMode,
  orientation: ArenaOrientation = 'landscape',
  forcedBiome?: BiomeId
): SectorMap {
  // Training modes stay crisp 30x18 enclosed arenas
  if (mode === 'proving_grounds' || mode === 'tutorial') {
    const tiles: TileKind[][] = Array.from({ length: GRID_ROWS }, () =>
      Array.from({ length: GRID_COLS }, () => 'floor' as TileKind)
    );
    for (let r = 0; r < GRID_ROWS; r++) {
      tiles[r][0] = 'bunker';
      tiles[r][GRID_COLS - 1] = 'bunker';
    }
    for (let c = 0; c < GRID_COLS; c++) {
      tiles[0][c] = 'bunker';
      tiles[GRID_ROWS - 1][c] = 'bunker';
    }
    const map =
      mode === 'proving_grounds'
        ? buildProvingGrounds(tiles, forcedBiome ?? 'asphalt')
        : buildTutorialArena(tiles, forcedBiome ?? 'asphalt');
    initInteriorBunkerHp(map);
    if (orientation === 'portrait') {
      return transposeSectorMap(map, 'portrait');
    }
    map.staticCanvas = buildStaticSectorCanvas(map);
    return map;
  }

  const biome =
    forcedBiome ?? BIOMES[(sector - 1 + Math.floor(Math.random() * 2)) % BIOMES.length];
  const weather = pickBiomeWeather(biome, sector, mode);
  const isBossSector = sector % 3 === 0 && mode !== '4p_versus' && mode !== '4p_koth' && mode !== 'time_attack';

  // Open PvP Arena (38x24, no enclosing walls)
  if (mode === '4p_versus' || mode === '4p_koth') {
    const map = buildOpenVersusMap(sector, mode, biome, weather);
    initInteriorBunkerHp(map);
    if (orientation === 'portrait') {
      return transposeSectorMap(map, 'portrait');
    }
    map.staticCanvas = buildStaticSectorCanvas(map);
    return map;
  }

  // Open Multi-Zone Mega-Sector (50x32 = 1600x1024, no enclosing perimeter wall cage!)
  const map = buildOpenMegaSector(sector, mode, biome, weather, isBossSector);
  initInteriorBunkerHp(map);
  if (orientation === 'portrait') {
    return transposeSectorMap(map, 'portrait');
  }
  map.staticCanvas = buildStaticSectorCanvas(map);
  return map;
}

function buildOpenVersusMap(
  sector: number,
  mode: GameMode,
  biome: BiomeId,
  weather: WeatherType
): SectorMap {
  const cols = VERSUS_GRID_COLS; // 38
  const rows = VERSUS_GRID_ROWS; // 24
  const width = cols * TILE_SIZE; // 1216
  const height = rows * TILE_SIZE; // 768
  const offsetX = 0;
  const offsetY = 0;

  const tiles: TileKind[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => 'floor' as TileKind)
  );

  // Connected crossroads highway through the open arena
  carveRoadLine(tiles, 2, 11, cols - 4, 11, 2);
  carveRoadLine(tiles, 18, 2, 18, rows - 4, 2);

  // Biome natural edges (open ocean cove or icy lakes, zero bunker cages!)
  if (biome === 'coast') {
    for (let c = 0; c < cols; c++) {
      tiles[0][c] = 'water';
      tiles[rows - 1][c] = 'water';
    }
  } else if (biome === 'glacier') {
    for (let r = 3; r <= 5; r++) {
      for (let c = 9; c <= 13; c++) tiles[r][c] = 'ice';
      for (let c = 24; c <= 28; c++) tiles[r][c] = 'ice';
    }
  }

  // Central tactical platform / KOTH hill courtyard
  for (let r = 8; r <= 15; r++) {
    for (let c = 14; c <= 23; c++) {
      tiles[r][c] = 'abyss';
    }
  }
  for (let r = 9; r <= 14; r++) {
    for (let c = 16; c <= 21; c++) {
      tiles[r][c] = 'elevated';
    }
  }

  const bridges: CollapsibleBridge[] = [];
  [
    [18, 8],
    [19, 8],
    [18, 15],
    [19, 15],
    [14, 11],
    [14, 12],
    [23, 11],
    [23, 12],
  ].forEach(([c, r], idx) => {
    tiles[r][c] = 'abyss';
    bridges.push({
      id: idx + 1,
      col: c,
      row: r,
      x: offsetX + c * TILE_SIZE,
      y: offsetY + r * TILE_SIZE,
      state: 'intact',
      timer: 0,
    });
  });

  // Interior tactical cover clusters (destructible!)
  [
    [7, 5],
    [8, 5],
    [7, 6],
    [29, 5],
    [30, 5],
    [30, 6],
    [7, 18],
    [8, 18],
    [7, 17],
    [29, 18],
    [30, 18],
    [30, 17],
  ].forEach(([c, r]) => {
    tiles[r][c] = 'bunker';
  });

  const jumpPads: JumpPad[] = [
    { col: 12, row: 11, ...tileCenter(12, 11, offsetX, offsetY), boost: 440 },
    { col: 25, row: 12, ...tileCenter(25, 12, offsetX, offsetY), boost: 440 },
    { col: 18, row: 6, ...tileCenter(18, 6, offsetX, offsetY), boost: 430 },
    { col: 19, row: 17, ...tileCenter(19, 17, offsetX, offsetY), boost: 430 },
  ];

  const crates: DestructibleCrate[] = [
    [18, 11],
    [19, 12],
    [10, 4],
    [27, 4],
    [10, 19],
    [27, 19],
  ].map(([c, r], idx) => ({
    id: idx + 1,
    ...tileCenter(c, r, offsetX, offsetY),
    hp: 35,
    maxHp: 35,
    kind: idx % 2 === 0 ? 'wood' : 'steel',
    alive: true,
  }));

  [
    [11, 10],
    [26, 13],
    [17, 4],
    [20, 19],
  ].forEach(([c, r], idx) => {
    crates.push({
      id: 20 + idx,
      ...tileCenter(c, r, offsetX, offsetY),
      hp: 20,
      maxHp: 20,
      kind: 'explosive',
      alive: true,
    });
  });

  const props: SectorProp[] = [];
  let propId = 1;
  [
    [4, 8],
    [33, 8],
    [4, 15],
    [33, 15],
  ].forEach(([c, r], idx) => {
    props.push({
      id: propId++,
      kind: biome === 'glacier' ? 'crystal' : biome === 'coast' ? 'bush' : 'tree_sway',
      ...tileCenter(c, r, offsetX, offsetY),
      variant: idx,
    });
  });

  return {
    sector,
    biome,
    weather,
    orientation: 'landscape',
    cols,
    rows,
    width,
    height,
    offsetX,
    offsetY,
    openBorders: true,
    tiles,
    movingPlatforms: [],
    bridges,
    jumpPads,
    electricGrids: [],
    crates,
    props,
    bases: [],
    patrolRoutes: [],
    roadTiles: computeNormalizedRoadSamples({ cols, rows, tiles }),
    portal: null,
    playerSpawns: [
      tileCenter(4, 4, offsetX, offsetY),
      tileCenter(33, 4, offsetX, offsetY),
      tileCenter(4, 19, offsetX, offsetY),
      tileCenter(33, 19, offsetX, offsetY),
    ],
    enemySpawns: [],
    targets: [],
  };
}

function buildOpenMegaSector(
  sector: number,
  mode: GameMode,
  biome: BiomeId,
  weather: WeatherType,
  isBossSector: boolean
): SectorMap {
  const cols = MEGA_GRID_COLS; // 50
  const rows = MEGA_GRID_ROWS; // 32
  const width = cols * TILE_SIZE; // 1600
  const height = rows * TILE_SIZE; // 1024
  const offsetX = 0;
  const offsetY = 0;

  const tiles: TileKind[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => 'floor' as TileKind)
  );

  // Key strategic locations across the 50x32 open world
  const fobPos = { col: 5, row: 16 };
  const baseAlfa = { col: 19, row: 6 };
  const baseBravo = { col: 27, row: 25 };
  const baseCharlie = { col: 42, row: 14 };
  const portalCell = { col: 46, row: 15 };

  // Biome-authentic open water / ice / chasm terrain BEFORE roads carve bridges & routes
  const bridges: CollapsibleBridge[] = [];
  const movingPlatforms: MovingPlatform[] = [];
  const props: SectorProp[] = [];
  let propId = 1;

  if (biome === 'coast') {
    // Open coastal ocean along southern shoreline & eastern naval cove
    for (let c = 0; c < cols; c++) {
      const waveDepth = c > 30 ? 3 + Math.floor((Math.sin(c * 0.35) + 1) * 1.1) : 2 + (c % 5 === 0 ? 1 : 0);
      for (let k = 0; k < waveDepth; k++) {
        tiles[rows - 1 - k][c] = 'water';
      }
      // Small northern tidal inlet
      if (c >= 33 && c <= 46) {
        tiles[0][c] = 'water';
        if (c >= 36 && c <= 43) tiles[1][c] = 'water';
      }
    }
    // Coastal docks extending into the sea
    for (const dockCol of [11, 24, 38]) {
      const dockRow = rows - 3;
      tiles[dockRow][dockCol] = 'water';
      props.push({
        id: propId++,
        kind: 'dock',
        ...tileCenter(dockCol, dockRow, offsetX, offsetY),
        variant: dockCol,
      });
      props.push({
        id: propId++,
        kind: 'dock',
        ...tileCenter(dockCol, dockRow + 1, offsetX, offsetY),
        variant: dockCol + 1,
      });
    }
    // Coastal lighthouse overlooking the harbor
    props.push({
      id: propId++,
      kind: 'lighthouse',
      ...tileCenter(13, rows - 5, offsetX, offsetY),
      variant: 0,
    });
  } else if (biome === 'glacier') {
    // Glacial frozen lakes & icy river chasm
    for (let r = 3; r <= 7; r++) {
      for (let c = 8; c <= 14; c++) {
        if (Math.hypot(c - 11, r - 5) <= 3.1) tiles[r][c] = 'ice';
      }
    }
    for (let r = 21; r <= 27; r++) {
      for (let c = 11; c <= 18; c++) {
        if (Math.hypot(c - 14.5, r - 24) <= 3.4) tiles[r][c] = 'ice';
      }
    }
    for (let r = 3; r <= 9; r++) {
      for (let c = 31; c <= 37; c++) {
        if (Math.hypot(c - 34, r - 6) <= 3.2) tiles[r][c] = 'ice';
      }
    }
    // Crystal formations around frozen lakes
    [
      [9, 3],
      [14, 7],
      [12, 22],
      [18, 26],
      [32, 4],
      [36, 9],
      [40, 24],
    ].forEach(([c, r], idx) => {
      props.push({
        id: propId++,
        kind: 'crystal',
        ...tileCenter(c, r, offsetX, offsetY),
        variant: idx,
      });
    });
  } else if (biome === 'forest') {
    // Winding woodland river flowing north-to-south across col ~23-24 with bridges
    for (let r = 0; r < rows; r++) {
      const riverCol = 23 + Math.round(Math.sin(r * 0.35) * 1.4);
      tiles[r][riverCol] = 'water';
      tiles[r][riverCol + 1] = 'water';
    }
    // Reeds along riverbanks
    for (let r = 2; r < rows - 2; r += 3) {
      const riverCol = 23 + Math.round(Math.sin(r * 0.35) * 1.4);
      props.push({
        id: propId++,
        kind: 'reed',
        ...tileCenter(riverCol - 1, r, offsetX, offsetY),
        variant: r,
      });
    }
  } else {
    // Tactical chasm / slag channel / canyon trench (cols 23..24) with bridges + moving platform
    const chasmCol = 23 + (sector % 2);
    for (let r = 3; r < rows - 3; r++) {
      tiles[r][chasmCol] = 'abyss';
      tiles[r][chasmCol + 1] = 'abyss';
    }
    // Moving tactical shuttle over northern chasm crossing
    const mpStart = tileCenter(chasmCol, 8, offsetX, offsetY);
    const mpEnd = tileCenter(chasmCol + 1, 8, offsetX, offsetY);
    movingPlatforms.push({
      id: 1,
      x: mpStart.x,
      y: mpStart.y,
      w: TILE_SIZE * 1.75,
      h: TILE_SIZE * 1.5,
      startX: mpStart.x - 10,
      startY: mpStart.y,
      endX: mpEnd.x + 10,
      endY: mpEnd.y,
      speed: 52 + sector * 4,
      progress: 0.2,
      dir: 1,
      vx: 0,
      vy: 0,
    });
  }

  // Carve connected road network linking FOB -> crossroads -> Alfa -> Bravo -> Charlie -> Extraction
  carveRoadLine(tiles, fobPos.col, 15, 45, 15, 2); // Main East-West Highway
  carveRoadLine(tiles, 18, 6, 18, 15, 2); // West Crossroads -> Base Alfa
  carveRoadLine(tiles, 18, 6, 36, 6, 2); // Northern Bypass
  carveRoadLine(tiles, 35, 6, 35, 15, 2); // North-East Connector
  carveRoadLine(tiles, 27, 15, 27, 25, 2); // Central South Spur -> Base Bravo
  carveRoadLine(tiles, 27, 24, 41, 24, 2); // Southern Supply Loop
  carveRoadLine(tiles, 41, 14, 41, 24, 2); // East Perimeter Road -> Base Charlie

  // Ensure crossings over central river/chasm have sturdy bridges!
  for (const rCross of [6, 15, 16, 24]) {
    for (let c = 21; c <= 27; c++) {
      if (tiles[rCross][c] === 'abyss' || tiles[rCross][c] === 'water') {
        bridges.push({
          id: bridges.length + 1,
          col: c,
          row: rCross,
          x: offsetX + c * TILE_SIZE,
          y: offsetY + rCross * TILE_SIZE,
          state: 'intact',
          timer: 0,
        });
      }
    }
  }

  // Ensure FOB & Base pads are crisp solid ground
  const clearZonePad = (centerC: number, centerR: number, rad = 2) => {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        const rr = centerR + dr;
        const cc = centerC + dc;
        if (rr >= 1 && rr < rows - 1 && cc >= 1 && cc < cols - 1) {
          if (tiles[rr][cc] !== 'road') tiles[rr][cc] = 'floor';
        }
      }
    }
  };
  clearZonePad(fobPos.col, fobPos.row, 3);
  clearZonePad(baseAlfa.col, baseAlfa.row, 2);
  clearZonePad(baseBravo.col, baseBravo.row, 2);
  clearZonePad(baseCharlie.col, baseCharlie.row, 2);
  clearZonePad(portalCell.col, portalCell.row, 2);

  // Railway track running diagonally/horizontally across northern or southern industrial flank
  if (biome === 'asphalt' || biome === 'foundry' || biome === 'highway' || biome === 'desert') {
    const railRow = 3;
    for (let c = 4; c < cols - 4; c++) {
      if (isDriveableGround(tiles[railRow][c])) {
        props.push({
          id: propId++,
          kind: 'rail',
          ...tileCenter(c, railRow, offsetX, offsetY),
          variant: c,
          angle: 0,
        });
      }
    }
  }

  // Helipads & Radar Dishes at FOB and East Base Charlie
  props.push({
    id: propId++,
    kind: 'helipad',
    ...tileCenter(fobPos.col, fobPos.row, offsetX, offsetY),
    variant: 0,
  });
  props.push({
    id: propId++,
    kind: 'radar_dish',
    ...tileCenter(fobPos.col - 2, fobPos.row - 2, offsetX, offsetY),
    variant: 0,
  });
  props.push({
    id: propId++,
    kind: 'helipad',
    ...tileCenter(baseCharlie.col, baseCharlie.row, offsetX, offsetY),
    variant: 1,
  });

  // Base perimeter lamps for warm atmospheric lighting
  for (const pt of [
    [fobPos.col + 2, fobPos.row - 2],
    [fobPos.col + 2, fobPos.row + 2],
    [baseAlfa.col - 2, baseAlfa.row + 2],
    [baseBravo.col + 2, baseBravo.row - 2],
    [baseCharlie.col - 2, baseCharlie.row - 2],
    [portalCell.col - 1, portalCell.row - 2],
  ]) {
    props.push({
      id: propId++,
      kind: 'lamp',
      ...tileCenter(pt[0], pt[1], offsetX, offsetY),
      variant: propId,
    });
  }

  // Elevated plateaus placed across zones (never blocking roads/bases)
  const plateauSpots = isBossSector
    ? [
        [12, 8],
        [31, 9],
        [34, 19],
      ]
    : [
        [11, 9],
        [13, 21],
        [30, 8],
        [35, 19],
      ];
  const jumpPads: JumpPad[] = [];

  for (const [pc, pr] of plateauSpots) {
    for (let rr = pr; rr < Math.min(rows - 3, pr + 3); rr++) {
      for (let cc = pc; cc < Math.min(cols - 3, pc + 3); cc++) {
        if (tiles[rr][cc] === 'floor') {
          tiles[rr][cc] = 'elevated';
        }
      }
    }
    if (tiles[pr + 1]?.[pc - 1] === 'floor' || tiles[pr + 1]?.[pc - 1] === 'road') {
      jumpPads.push({
        col: pc - 1,
        row: pr + 1,
        ...tileCenter(pc - 1, pr + 1, offsetX, offsetY),
        boost: 410,
      });
    }
  }

  // Jump pads near chasm/river crossings
  jumpPads.push({
    col: 21,
    row: 11,
    ...tileCenter(21, 11, offsetX, offsetY),
    boost: 450,
  });
  jumpPads.push({
    col: 27,
    row: 19,
    ...tileCenter(27, 19, offsetX, offsetY),
    boost: 450,
  });

  // Interior tactical cover bunkers (destructible, placed around compounds & crossroads)
  const bunkerSpots = [
    [10, 13],
    [10, 18],
    [16, 8],
    [21, 8],
    [25, 22],
    [30, 22],
    [38, 12],
    [38, 18],
    [40, 9],
    [15, 24],
    [33, 12],
  ];
  for (const [bc, br] of bunkerSpots) {
    for (let dx = 0; dx < 2; dx++) {
      if (tiles[br]?.[bc + dx] === 'floor') {
        tiles[br][bc + dx] = 'bunker';
      }
    }
  }

  // Living flora (trees & bushes) + architectural ruins scattered naturally across open zones
  for (let r = 2; r < rows - 3; r += 2) {
    for (let c = 2; c < cols - 2; c += 3) {
      if (tiles[r][c] !== 'floor') continue;
      if (Math.hypot(c - fobPos.col, r - fobPos.row) <= 4.5) continue;
      if (Math.hypot(c - baseAlfa.col, r - baseAlfa.row) <= 3.5) continue;
      if (Math.hypot(c - baseBravo.col, r - baseBravo.row) <= 3.5) continue;
      if (Math.hypot(c - baseCharlie.col, r - baseCharlie.row) <= 3.5) continue;
      const rng = hash2D(c, r, sector + 91);
      if (rng > 0.87) {
        const pt = tileCenter(c, r, offsetX, offsetY);
        if (biome === 'forest' || biome === 'glacier' || biome === 'coast') {
          props.push({
            id: propId++,
            kind: rng > 0.93 ? 'tree_sway' : 'bush',
            x: pt.x,
            y: pt.y,
            variant: Math.floor(rng * 10),
          });
        } else {
          props.push({
            id: propId++,
            kind: rng > 0.94 ? 'ruin' : 'bush',
            x: pt.x,
            y: pt.y,
            variant: Math.floor(rng * 10),
          });
        }
      }
    }
  }

  // Extra scenic ruins around bases / desert / asphalt
  [
    [14, 5],
    [22, 19],
    [32, 26],
    [44, 7],
  ].forEach(([c, r], idx) => {
    if (tiles[r]?.[c] === 'floor') {
      props.push({
        id: propId++,
        kind: 'ruin',
        ...tileCenter(c, r, offsetX, offsetY),
        variant: idx,
      });
    }
  });

  // Electric hazard grids
  const electricGrids: ElectricGrid[] = [];
  const gridCandidates = [
    [15, 11],
    [20, 19],
    [29, 11],
    [33, 21],
    [39, 10],
    [37, 22],
    [14, 24],
    [42, 20],
  ];
  const gridCount = Math.min(gridCandidates.length, 3 + sector);
  for (let i = 0; i < gridCount; i++) {
    const [gc, gr] = gridCandidates[i];
    if (tiles[gr]?.[gc] === 'floor') {
      electricGrids.push({
        col: gc,
        row: gr,
        ...tileCenter(gc, gr, offsetX, offsetY),
        phaseOffset: i * 0.85,
      });
    }
  }

  // Supply crates & volatile explosive barrels distributed across mega-sector zones
  const crates: DestructibleCrate[] = [];
  const crateSpots = [
    [9, 15],
    [13, 12],
    [17, 7],
    [20, 9],
    [16, 20],
    [26, 17],
    [29, 24],
    [32, 10],
    [36, 16],
    [39, 8],
    [41, 18],
    [44, 21],
    [12, 26],
    [25, 6],
  ];
  crateSpots.forEach(([cc, cr], idx) => {
    if (isDriveableGround(tiles[cr]?.[cc])) {
      const isExplosive = idx % 3 === 1;
      crates.push({
        id: idx + 1,
        ...tileCenter(cc, cr, offsetX, offsetY),
        hp: isExplosive ? 20 : 32,
        maxHp: isExplosive ? 20 : 32,
        kind: isExplosive ? 'explosive' : idx % 3 === 0 ? 'steel' : 'wood',
        alive: true,
      });
    }
  });

  const portalPos = tileCenter(portalCell.col, portalCell.row, offsetX, offsetY);

  const playerSpawns = [
    tileCenter(fobPos.col - 1, fobPos.row - 1, offsetX, offsetY),
    tileCenter(fobPos.col - 1, fobPos.row + 1, offsetX, offsetY),
    tileCenter(fobPos.col + 1, fobPos.row - 1, offsetX, offsetY),
    tileCenter(fobPos.col + 1, fobPos.row + 1, offsetX, offsetY),
  ];

  // Ensure all player spawns sit on solid floor
  for (const sp of playerSpawns) {
    const sc = Math.floor((sp.x - offsetX) / TILE_SIZE);
    const sr = Math.floor((sp.y - offsetY) / TILE_SIZE);
    tiles[sr][sc] = 'floor';
  }

  const occupiedSpawnCells = new Set<string>();
  for (const eg of electricGrids) occupiedSpawnCells.add(`${eg.col},${eg.row}`);
  for (const jp of jumpPads) occupiedSpawnCells.add(`${jp.col},${jp.row}`);
  for (const cr of crates) {
    const cc = Math.floor((cr.x - offsetX) / TILE_SIZE);
    const rr = Math.floor((cr.y - offsetY) / TILE_SIZE);
    occupiedSpawnCells.add(`${cc},${rr}`);
  }

  const enemySpawns: { x: number; y: number }[] = [];
  for (let r = 2; r < rows - 3; r++) {
    const startCol = mode === 'time_attack' ? 3 : 10;
    for (let c = startCol; c < cols - 2; c++) {
      if (
        tiles[r][c] === 'floor' &&
        !occupiedSpawnCells.has(`${c},${r}`) &&
        Math.hypot(c - portalCell.col, r - portalCell.row) > 2
      ) {
        if (Math.hypot(c - fobPos.col, r - fobPos.row) < 6) continue;
        enemySpawns.push(tileCenter(c, r, offsetX, offsetY));
      }
    }
  }

  const bases: SectorBaseZone[] = [
    {
      id: 'fob',
      label: 'Base Aliada',
      ...tileCenter(fobPos.col, fobPos.row, offsetX, offsetY),
      radius: 86,
      kind: 'fob',
    },
    {
      id: 'alfa',
      label: 'Base Alfa',
      ...tileCenter(baseAlfa.col, baseAlfa.row, offsetX, offsetY),
      radius: 88,
      kind: 'capture',
    },
    {
      id: 'bravo',
      label: 'Base Bravo',
      ...tileCenter(baseBravo.col, baseBravo.row, offsetX, offsetY),
      radius: 88,
      kind: 'capture',
    },
    {
      id: 'charlie',
      label: 'Base Charlie',
      ...tileCenter(baseCharlie.col, baseCharlie.row, offsetX, offsetY),
      radius: 88,
      kind: 'capture',
    },
  ];

  const patrolRoutes: SectorPatrolRoute[] = [
    {
      waypoints: [
        tileCenter(18, 15, offsetX, offsetY),
        tileCenter(18, 6, offsetX, offsetY),
        tileCenter(35, 6, offsetX, offsetY),
        tileCenter(35, 15, offsetX, offsetY),
        tileCenter(27, 15, offsetX, offsetY),
      ],
    },
    {
      waypoints: [
        tileCenter(27, 15, offsetX, offsetY),
        tileCenter(27, 24, offsetX, offsetY),
        tileCenter(41, 24, offsetX, offsetY),
        tileCenter(41, 14, offsetX, offsetY),
        tileCenter(35, 15, offsetX, offsetY),
      ],
    },
  ];

  return {
    sector,
    biome,
    weather,
    orientation: 'landscape',
    cols,
    rows,
    width,
    height,
    offsetX,
    offsetY,
    openBorders: true,
    tiles,
    movingPlatforms,
    bridges,
    jumpPads,
    electricGrids,
    crates,
    props,
    bases,
    patrolRoutes,
    roadTiles: computeNormalizedRoadSamples({ cols, rows, tiles }),
    portal: mode === 'time_attack' ? null : { x: portalPos.x, y: portalPos.y, active: false },
    playerSpawns,
    enemySpawns,
    targets: [],
  };
}

function buildProvingGrounds(tiles: TileKind[][], biome: BiomeId = 'asphalt'): SectorMap {
  for (let r = 4; r <= 13; r++) {
    for (let c = 11; c <= 13; c++) {
      tiles[r][c] = 'abyss';
    }
  }
  for (let r = 3; r <= 6; r++) {
    for (let c = 16; c <= 20; c++) {
      tiles[r][c] = 'elevated';
    }
  }
  [
    [7, 4],
    [7, 5],
    [7, 12],
    [7, 13],
    [22, 9],
    [22, 10],
  ].forEach(([c, r]) => {
    tiles[r][c] = 'bunker';
  });

  const movingPlatforms: MovingPlatform[] = [
    {
      id: 1,
      x: tileCenter(12, 6).x,
      y: tileCenter(12, 6).y,
      w: TILE_SIZE * 2,
      h: TILE_SIZE * 1.5,
      startX: tileCenter(11, 6).x - 6,
      startY: tileCenter(11, 6).y,
      endX: tileCenter(13, 6).x + 6,
      endY: tileCenter(13, 6).y,
      speed: 45,
      progress: 0,
      dir: 1,
      vx: 0,
      vy: 0,
    },
  ];

  const bridges: CollapsibleBridge[] = [11, 12, 13].map((c, idx) => ({
    id: idx + 1,
    col: c,
    row: 11,
    x: c * TILE_SIZE,
    y: ARENA_OFFSET_Y + 11 * TILE_SIZE,
    state: 'intact',
    timer: 0,
  }));

  const jumpPads: JumpPad[] = [
    { col: 10, row: 8, ...tileCenter(10, 8), boost: 440 },
    { col: 15, row: 5, ...tileCenter(15, 5), boost: 400 },
  ];

  const electricGrids: ElectricGrid[] = [
    { col: 17, row: 12, ...tileCenter(17, 12), phaseOffset: 0 },
    { col: 18, row: 12, ...tileCenter(18, 12), phaseOffset: 0 },
  ];

  const crates: DestructibleCrate[] = [
    { id: 1, ...tileCenter(9, 13), hp: 30, maxHp: 30, kind: 'wood', respawnable: true, alive: true },
    { id: 2, ...tileCenter(18, 8), hp: 35, maxHp: 35, kind: 'steel', respawnable: true, alive: true },
    { id: 3, ...tileCenter(21, 14), hp: 30, maxHp: 30, kind: 'wood', respawnable: true, alive: true },
    { id: 4, ...tileCenter(20, 11), hp: 20, maxHp: 20, kind: 'explosive', respawnable: true, alive: true },
  ];

  const targets: TargetDummy[] = [
    { id: 1, ...tileCenter(24, 4), hp: 70, maxHp: 70, alive: true, respawnTimer: 0 },
    { id: 2, ...tileCenter(25, 9), hp: 110, maxHp: 110, alive: true, respawnTimer: 0 },
    { id: 3, ...tileCenter(24, 14), hp: 70, maxHp: 70, alive: true, respawnTimer: 0 },
  ];

  return {
    sector: 1,
    biome,
    weather: 'clear',
    orientation: 'landscape',
    cols: GRID_COLS,
    rows: GRID_ROWS,
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    offsetX: 0,
    offsetY: ARENA_OFFSET_Y,
    openBorders: false,
    tiles,
    movingPlatforms,
    bridges,
    jumpPads,
    electricGrids,
    crates,
    props: [],
    bases: [],
    patrolRoutes: [],
    roadTiles: [],
    portal: null,
    playerSpawns: [tileCenter(3, 8), tileCenter(3, 11), tileCenter(5, 6), tileCenter(5, 13)],
    enemySpawns: [],
    targets,
  };
}

function buildTutorialArena(tiles: TileKind[][], biome: BiomeId = 'asphalt'): SectorMap {
  for (let r = 2; r < GRID_ROWS - 2; r++) {
    for (let c = 11; c <= 12; c++) {
      tiles[r][c] = 'abyss';
    }
  }
  for (let r = 7; r <= 10; r++) {
    for (let c = 15; c <= 18; c++) {
      tiles[r][c] = 'elevated';
    }
  }
  [
    [7, 5],
    [7, 13],
    [21, 7],
    [21, 11],
  ].forEach(([c, r]) => {
    tiles[r][c] = 'bunker';
  });

  const movingPlatforms: MovingPlatform[] = [
    {
      id: 1,
      x: tileCenter(11, 5).x,
      y: tileCenter(11, 5).y,
      w: TILE_SIZE * 1.7,
      h: TILE_SIZE * 1.5,
      startX: tileCenter(11, 5).x - 8,
      startY: tileCenter(11, 5).y,
      endX: tileCenter(12, 5).x + 8,
      endY: tileCenter(12, 5).y,
      speed: 44,
      progress: 0,
      dir: 1,
      vx: 0,
      vy: 0,
    },
  ];

  const bridges: CollapsibleBridge[] = [11, 12].map((c, idx) => ({
    id: idx + 1,
    col: c,
    row: 13,
    x: c * TILE_SIZE,
    y: ARENA_OFFSET_Y + 13 * TILE_SIZE,
    state: 'intact',
    timer: 0,
  }));

  const jumpPads: JumpPad[] = [
    { col: 10, row: 9, ...tileCenter(10, 9), boost: 430 },
    { col: 14, row: 9, ...tileCenter(14, 9), boost: 390 },
  ];

  const crates: DestructibleCrate[] = [
    { id: 1, ...tileCenter(17, 13), hp: 25, maxHp: 25, kind: 'wood', alive: true },
    { id: 2, ...tileCenter(20, 4), hp: 25, maxHp: 25, kind: 'wood', alive: true },
  ];

  const targets: TargetDummy[] = [
    { id: 1, ...tileCenter(23, 5), hp: 60, maxHp: 60, alive: true, respawnTimer: 0 },
    { id: 2, ...tileCenter(23, 12), hp: 60, maxHp: 60, alive: true, respawnTimer: 0 },
  ];

  return {
    sector: 1,
    biome,
    weather: 'clear',
    orientation: 'landscape',
    cols: GRID_COLS,
    rows: GRID_ROWS,
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    offsetX: 0,
    offsetY: ARENA_OFFSET_Y,
    openBorders: false,
    tiles,
    movingPlatforms,
    bridges,
    jumpPads,
    electricGrids: [],
    crates,
    props: [],
    bases: [],
    patrolRoutes: [],
    roadTiles: [],
    portal: { ...tileCenter(26, 9), active: false },
    playerSpawns: [tileCenter(3, 9)],
    enemySpawns: [],
    targets,
  };
}

export function renderSectorTiles(
  ctx: CanvasRenderingContext2D,
  map: SectorMap,
  timeSec: number,
  viewBounds?: { x: number; y: number; w: number; h: number }
): void {
  const theme = BIOME_THEMES[map.biome];

  if (map.staticCanvas) {
    ctx.drawImage(map.staticCanvas, 0, 0);
  } else {
    ctx.fillStyle = '#07090D';
    ctx.fillRect(0, 0, map.width, map.height);
  }

  // Camera-culled tile window for silky 60 FPS animated water & ice on 50x32 mega-sectors
  const minC = viewBounds
    ? Math.max(0, Math.floor((viewBounds.x - map.offsetX) / TILE_SIZE) - 1)
    : 0;
  const maxC = viewBounds
    ? Math.min(map.cols - 1, Math.ceil((viewBounds.x + viewBounds.w - map.offsetX) / TILE_SIZE) + 1)
    : map.cols - 1;
  const minR = viewBounds
    ? Math.max(0, Math.floor((viewBounds.y - map.offsetY) / TILE_SIZE) - 1)
    : 0;
  const maxR = viewBounds
    ? Math.min(map.rows - 1, Math.ceil((viewBounds.y + viewBounds.h - map.offsetY) / TILE_SIZE) + 1)
    : map.rows - 1;

  // Animated water caustics, current streaks, twinkling glints, double-layer surf foam & glacial prism ice
  const isCoast = map.biome === 'coast';
  const isRiver = map.biome === 'forest';
  const waveShift = Math.floor(timeSec * (isRiver ? 18 : 11)) % TILE_SIZE;
  const causticShift = Math.floor(timeSec * 8) % TILE_SIZE;

  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      const t = map.tiles[r][c];
      if (t !== 'water' && t !== 'ice') continue;
      const tx = map.offsetX + c * TILE_SIZE;
      const ty = map.offsetY + r * TILE_SIZE;

      if (t === 'water') {
        const phaseA = Math.sin(timeSec * 2.5 + c * 0.72 + r * 0.54);
        const phaseB = Math.cos(timeSec * 1.9 - c * 0.48 + r * 0.85);
        const glintWave = Math.sin(timeSec * 3.8 + c * 1.93 + r * 2.41);

        // 1. Subsurface drifting caustic bands (diagonal criss-cross light lattice)
        const cOff = (causticShift + c * 11 + r * 7) % 16;
        ctx.fillStyle = isCoast
          ? `rgba(56, 189, 248, ${0.09 + 0.06 * phaseB})`
          : `rgba(94, 234, 212, ${0.08 + 0.05 * phaseB})`;
        ctx.fillRect(tx + cOff * 0.5, ty + 4, 14, 3);
        ctx.fillRect(tx + (16 - cOff) * 0.8, ty + 18, 12, 3);
        ctx.fillStyle = isCoast
          ? `rgba(165, 243, 252, ${0.07 + 0.05 * phaseA})`
          : `rgba(153, 246, 228, ${0.06 + 0.04 * phaseA})`;
        ctx.fillRect(tx + 3 + (cOff >> 1), ty + 12, 18, 2);

        // 2. Primary wave crests (coast: wide rolling swells; forest river: vertical current streaks)
        if (isRiver) {
          const flowY = (ty + ((waveShift + r * 11 + c * 5) % 24)) | 0;
          ctx.fillStyle = `rgba(186, 230, 253, ${0.18 + 0.1 * phaseA})`;
          ctx.fillRect(tx + 6 + (c % 3) * 3, flowY, 2, 7);
          ctx.fillRect(tx + 20 - (r % 2) * 3, ((ty + ((waveShift + 14 + r * 9) % 24)) | 0), 2, 6);
        } else {
          const crestX = (tx + ((waveShift + c * 9) % 16)) | 0;
          const crestY = ty + 7 + Math.round(phaseA * 2);
          ctx.fillStyle = `rgba(103, 232, 249, ${0.22 + 0.14 * phaseA})`;
          ctx.fillRect(crestX + 2, crestY, 13, 2);
          ctx.fillRect(crestX + 5, crestY - 1, 7, 1);

          const crestX2 = (tx + ((TILE_SIZE - waveShift + r * 7 + c * 5) % 18)) | 0;
          ctx.fillStyle = `rgba(186, 230, 253, ${0.16 + 0.1 * phaseB})`;
          ctx.fillRect(crestX2 + 1, ty + 21 + Math.round(phaseB * 1.5), 11, 2);
        }

        // 3. Bright twinkling specular sun glints on peaks
        if (glintWave > 0.72) {
          const gAlpha = (glintWave - 0.72) * 2.2;
          const gx = tx + 6 + ((c * 13 + r * 7) % 18);
          const gy = ty + 6 + ((c * 5 + r * 17) % 18);
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, gAlpha)})`;
          ctx.fillRect(gx, gy, 4, 2);
          ctx.fillRect(gx + 1, gy - 1, 2, 4);
        }

        // 4. Organic double-layer advancing & receding shoreline surf foam
        const nLand = isDriveableGround(map.tiles[r - 1]?.[c]);
        const sLand = isDriveableGround(map.tiles[r + 1]?.[c]);
        const wLand = isDriveableGround(map.tiles[r]?.[c - 1]);
        const eLand = isDriveableGround(map.tiles[r]?.[c + 1]);
        if (nLand || sLand || wLand || eLand) {
          const surfIn = Math.round(Math.sin(timeSec * 3.1 + c * 0.9 + r * 0.8) * 2.2);
          const foamMain = 0.52 + 0.28 * Math.sin(timeSec * 3.4 + c + r);
          const foamTrail = 0.24 + 0.18 * Math.cos(timeSec * 2.6 + c * 0.6 - r * 0.5);
          const drawHorizontalFoam = (baseY: number, dir: 1 | -1) => {
            const fy = baseY + dir * Math.max(0, surfIn);
            ctx.fillStyle = `rgba(240, 253, 255, ${foamMain})`;
            ctx.fillRect(tx + 1, fy, 11, 2);
            ctx.fillRect(tx + 14, fy + dir * (c % 2), 9, 2);
            ctx.fillRect(tx + 24, fy, 7, 2);
            ctx.fillStyle = `rgba(186, 230, 253, ${foamTrail})`;
            ctx.fillRect(tx + 3, fy + dir * 3, TILE_SIZE - 6, 2);
          };
          const drawVerticalFoam = (baseX: number, dir: 1 | -1) => {
            const fx = baseX + dir * Math.max(0, surfIn);
            ctx.fillStyle = `rgba(240, 253, 255, ${foamMain})`;
            ctx.fillRect(fx, ty + 1, 2, 11);
            ctx.fillRect(fx + dir * (r % 2), ty + 14, 2, 9);
            ctx.fillRect(fx, ty + 24, 2, 7);
            ctx.fillStyle = `rgba(186, 230, 253, ${foamTrail})`;
            ctx.fillRect(fx + dir * 3, ty + 3, 2, TILE_SIZE - 6);
          };
          if (nLand) drawHorizontalFoam(ty + 6, 1);
          if (sLand) drawHorizontalFoam(ty + TILE_SIZE - 8, -1);
          if (wLand) drawVerticalFoam(tx + 6, 1);
          if (eLand) drawVerticalFoam(tx + TILE_SIZE - 8, -1);
        }
      } else if (t === 'ice') {
        const prism = Math.sin(timeSec * 1.9 + c * 0.65 - r * 0.45);
        if (prism > 0.25) {
          ctx.fillStyle = `rgba(224, 242, 254, ${(prism - 0.25) * 0.34})`;
          ctx.fillRect(tx + 3, ty + 4, 18, 4);
          ctx.fillRect(tx + 9, ty + 16, 16, 3);
        }
        const glint = Math.sin(timeSec * 2.8 + c * 1.15 + r * 0.72);
        if (glint > 0.62) {
          ctx.fillStyle = `rgba(255, 255, 255, ${(glint - 0.62) * 1.5})`;
          ctx.fillRect(tx + 7, ty + 9, 6, 2);
          ctx.fillRect(tx + 9, ty + 7, 2, 6);
          ctx.fillRect(tx + 19, ty + 21, 5, 2);
        }
      }
    }
  }

  // Multi-stage structural cracks on damaged destructible bunkers
  if (map.bunkerHp) {
    for (const [key, hp] of Object.entries(map.bunkerHp)) {
      if (hp <= 0 || hp >= BUNKER_MAX_HP) continue;
      const [cStr, rStr] = key.split(',');
      const c = Number(cStr);
      const r = Number(rStr);
      if (map.tiles[r]?.[c] !== 'bunker') continue;
      const bx = map.offsetX + c * TILE_SIZE;
      const by = map.offsetY + r * TILE_SIZE;
      const dmgRatio = 1 - hp / BUNKER_MAX_HP;

      ctx.fillStyle = '#090D14';
      ctx.fillRect(bx + 6, by + 6, 5, 2);
      ctx.fillRect(bx + 10, by + 8, 5, 2);
      ctx.fillRect(bx + 14, by + 10, 3, 5);

      if (dmgRatio >= 0.45) {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(bx + 18, by + 15, 7, 3);
        ctx.fillRect(bx + 21, by + 18, 3, 6);
        ctx.fillRect(bx + 5, by + 19, 8, 2);
        ctx.fillStyle = '#334155';
        ctx.fillRect(bx + 8, by + 21, 4, 3);
      }

      if (dmgRatio >= 0.72) {
        ctx.fillStyle = '#F97316';
        ctx.fillRect(bx + 11, by + 12, 8, 2);
        ctx.fillRect(bx + 15, by + 14, 2, 7);
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(bx + 13, by + 13, 3, 1);
      }

      const hpRatio = Math.max(0, Math.min(1, hp / BUNKER_MAX_HP));
      ctx.fillStyle = '#07090D';
      ctx.fillRect(bx + 4, by + 2, TILE_SIZE - 8, 3);
      ctx.fillStyle = hpRatio > 0.5 ? '#F59E0B' : '#EF4444';
      ctx.fillRect(bx + 5, by + 3, Math.max(1, Math.round((TILE_SIZE - 10) * hpRatio)), 1);
    }
  }

  // Animated lava shimmer in Foundry/Volcano abysses or energy pulses in Citadel
  if (map.biome === 'foundry' || map.biome === 'volcano' || map.biome === 'citadel') {
    const pulse = 0.16 + 0.1 * Math.sin(timeSec * (map.biome === 'volcano' ? 4.2 : 3.5));
    ctx.fillStyle =
      map.biome === 'volcano'
        ? `rgba(251, 146, 60, ${pulse * 1.4})`
        : map.biome === 'foundry'
          ? `rgba(249, 115, 22, ${pulse})`
          : `rgba(99, 102, 241, ${pulse * 0.8})`;
    for (let r = 0; r < map.rows; r++) {
      for (let c = 0; c < map.cols; c++) {
        if (map.tiles[r][c] === 'abyss') {
          ctx.fillRect(
            map.offsetX + c * TILE_SIZE + 5,
            map.offsetY + r * TILE_SIZE + 14,
            TILE_SIZE - 10,
            6
          );
        }
      }
    }
  }

  // Collapsible Bridges
  for (const br of map.bridges) {
    if (br.state === 'fallen') continue;
    const shakeX = br.state === 'cracking' ? Math.round((Math.random() - 0.5) * 3) : 0;
    const bx = Math.round(br.x) + shakeX;
    const by = Math.round(br.y);
    ctx.fillStyle = '#07090D';
    ctx.fillRect(bx, by + 1, TILE_SIZE, TILE_SIZE - 2);
    ctx.fillStyle = br.state === 'cracking' ? '#B91C1C' : theme.bridgeColor;
    ctx.fillRect(bx + 1, by + 2, TILE_SIZE - 2, TILE_SIZE - 5);
    ctx.fillStyle = br.state === 'cracking' ? '#FCA5A5' : 'rgba(255,255,255,0.18)';
    ctx.fillRect(bx + 1, by + 2, TILE_SIZE - 2, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    for (let px = 7; px < TILE_SIZE - 4; px += 8) {
      ctx.fillRect(bx + px, by + 3, 2, TILE_SIZE - 7);
    }
  }

  // Moving Platforms
  for (const mp of map.movingPlatforms) {
    const mx = Math.round(mp.x - mp.w / 2);
    const my = Math.round(mp.y - mp.h / 2);
    const mw = Math.round(mp.w);
    const mh = Math.round(mp.h);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(mx + 2, my + 5, mw, mh);
    ctx.fillStyle = '#07090D';
    ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 6);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(mx, my + mh - 3, mw, 5);
    ctx.fillStyle = theme.platformColor;
    ctx.fillRect(mx, my, mw, mh);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(mx + 1, my + 1, mw - 2, 2);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(mx + 2, my + 2, 4, 4);
    ctx.fillRect(mx + mw - 6, my + 2, 4, 4);
    ctx.fillRect(mx + 2, my + mh - 6, 4, 4);
    ctx.fillRect(mx + mw - 6, my + mh - 6, 4, 4);
  }

  // Jump Pads
  for (const jp of map.jumpPads) {
    const jx = Math.round(jp.x - 13);
    const jy = Math.round(jp.y - 13);
    const frame = Math.floor(timeSec * 8) % 3;
    ctx.fillStyle = 'rgba(45, 212, 191, 0.16)';
    ctx.fillRect(jx - 2, jy - 2, 30, 30);
    ctx.fillStyle = '#07090D';
    ctx.fillRect(jx, jy, 26, 26);
    ctx.fillStyle = '#115E59';
    ctx.fillRect(jx + 2, jy + 2, 22, 22);
    ctx.fillStyle = '#134E4A';
    ctx.fillRect(jx + 4, jy + 4, 18, 18);
    ctx.fillStyle = frame === 0 ? '#99F6E4' : '#2DD4BF';
    ctx.fillRect(jx + 7, jy + 16, 12, 3);
    ctx.fillStyle = frame === 1 ? '#99F6E4' : '#2DD4BF';
    ctx.fillRect(jx + 8, jy + 11, 10, 3);
    ctx.fillStyle = frame === 2 ? '#FFFFFF' : '#5EEAD4';
    ctx.fillRect(jx + 10, jy + 6, 6, 3);
  }

  // Cyclic Electric Hazard Grids
  for (const eg of map.electricGrids) {
    const ex = Math.round(eg.x - 14);
    const ey = Math.round(eg.y - 14);
    const cycle = (timeSec + eg.phaseOffset) % 4.5;
    const isWarn = cycle >= 2.1 && cycle < 3.0;
    const isActive = cycle >= 3.0;

    if (isActive) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(ex - 3, ey - 3, 34, 34);
    }
    ctx.fillStyle = '#07090D';
    ctx.fillRect(ex, ey, 28, 28);
    ctx.fillStyle = isActive ? '#0369A1' : isWarn ? '#92400E' : '#1E293B';
    ctx.fillRect(ex + 2, ey + 2, 24, 24);
    ctx.fillStyle = isActive ? '#E0F2FE' : isWarn ? '#FACC15' : '#475569';
    for (let k = 5; k <= 19; k += 6) {
      ctx.fillRect(ex + 4, ey + k, 20, 2);
    }
    if (isActive) {
      ctx.fillStyle = '#38BDF8';
      const arcY1 = ey + 4 + Math.floor(Math.random() * 16);
      const arcY2 = ey + 4 + Math.floor(Math.random() * 16);
      ctx.fillRect(ex + 2, arcY1, 12, 2);
      ctx.fillRect(ex + 14, arcY2, 12, 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(ex + 12, Math.min(arcY1, arcY2), 3, Math.abs(arcY1 - arcY2) + 2);
    }
  }

  // Extraction Portal
  if (map.portal) {
    const px = Math.round(map.portal.x);
    const py = Math.round(map.portal.y);
    ctx.fillStyle = '#07090D';
    ctx.fillRect(px - 17, py - 17, 34, 34);
    if (map.portal.active) {
      const spin = Math.floor(timeSec * 12) % 4;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.fillRect(px - 21, py - 21, 42, 42);
      ctx.fillStyle = '#065F46';
      ctx.fillRect(px - 15, py - 15, 30, 30);
      ctx.fillStyle = '#10B981';
      ctx.fillRect(px - 11, py - 11, 22, 22);
      ctx.fillStyle = '#6EE7B7';
      ctx.fillRect(px - 7 + (spin % 2) * 2, py - 7 + Math.floor(spin / 2) * 2, 12, 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(px - 3, py - 3, 6, 6);
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(px - 15, py - 15, 30, 30);
      ctx.fillStyle = '#334155';
      ctx.fillRect(px - 10, py - 10, 20, 20);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(px - 4, py - 4, 8, 8);
    }
  }

  // Living Interactive Swaying Flora, Water Dock Reflections, Crystals, Lamps, Radar Dishes & Lighthouse
  for (const prop of map.props) {
    if (
      viewBounds &&
      (prop.x < viewBounds.x - 130 ||
        prop.x > viewBounds.x + viewBounds.w + 130 ||
        prop.y < viewBounds.y - 130 ||
        prop.y > viewBounds.y + viewBounds.h + 130)
    ) {
      continue;
    }

    const px = Math.round(prop.x);
    const py = Math.round(prop.y);
    const rustle = Math.max(0, Math.min(1, prop.rustle ?? 0));
    const rustleJitter = rustle > 0.04 ? Math.sin(timeSec * 36 + prop.id * 1.7) * rustle * 2.2 : 0;
    const windSway =
      Math.sin(timeSec * 2.1 + prop.x * 0.03 + prop.variant) * 2.1 +
      Math.sin(timeSec * 4.4 + prop.y * 0.05) * 0.6;
    const bendX = (prop.bendX ?? 0) + windSway + rustleJitter;
    const bendY = prop.bendY ?? 0;
    const sway = Math.round(bendX);
    const swayY = Math.round(bendY);

    if (prop.kind === 'dock') {
      // Subtle animated ripple reflection right along wooden pier edges
      const rOff = Math.round(Math.sin(timeSec * 3.1 + prop.y * 0.08 + prop.variant) * 2);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
      ctx.fillRect(px - 14 + rOff, py + 12, 28, 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.fillRect(px - 10 - rOff, py + 15, 20, 2);
    } else if (prop.kind === 'bush') {
      // Soft contact shadow + shifted leaf shadow
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(px - 7 + Math.round(sway * 0.25), py + 2, 15, 6);
      const darkColor =
        map.biome === 'coast'
          ? '#365314'
          : map.biome === 'glacier'
            ? '#334155'
            : map.biome === 'desert' || map.biome === 'highway'
              ? '#4D5C25'
              : '#14532D';
      const midColor =
        map.biome === 'coast'
          ? '#4D7C0F'
          : map.biome === 'glacier'
            ? '#64748B'
            : map.biome === 'desert' || map.biome === 'highway'
              ? '#71853A'
              : '#16A34A';
      const hiColor =
        map.biome === 'glacier'
          ? '#E2E8F0'
          : map.biome === 'desert' || map.biome === 'highway'
            ? '#A3E635'
            : '#4ADE80';
      // Base cluster (moves less)
      ctx.fillStyle = darkColor;
      ctx.fillRect(px - 7 + Math.round(sway * 0.45), py - 4 + Math.round(swayY * 0.45), 14, 8);
      // Mid foliage mound
      ctx.fillStyle = midColor;
      ctx.fillRect(px - 6 + Math.round(sway * 0.78), py - 6 + Math.round(swayY * 0.78), 12, 7);
      // Sunlit crown highlights (+ brighter flutter flash when disturbed)
      ctx.fillStyle = rustle > 0.35 ? '#DCFCE7' : hiColor;
      ctx.fillRect(px - 4 + sway, py - 7 + swayY, 6, 3);
      ctx.fillRect(px + 1 + sway, py - 5 + swayY, 3, 2);
      if (map.biome === 'forest' && prop.variant % 3 === 0) {
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(px - 2 + sway, py - 4 + swayY, 2, 2);
      }
    } else if (prop.kind === 'reed') {
      // Waterline ripple collar around reed roots
      const ripple = Math.sin(timeSec * 3.2 + prop.variant);
      ctx.fillStyle = `rgba(186, 230, 253, ${0.22 + 0.14 * ripple})`;
      ctx.fillRect(px - 7, py + 4, 14, 2);
      // Lower anchored stalks
      ctx.fillStyle = '#365314';
      ctx.fillRect(px - 5, py - 2, 2, 8);
      ctx.fillRect(px, py - 3, 2, 9);
      ctx.fillRect(px + 4, py - 1, 2, 7);
      // Upper bending stalks + cattail heads reacting to tanks/shots
      ctx.fillStyle = '#84CC16';
      ctx.fillRect(px - 5 + Math.round(sway * 0.9), py - 8 + Math.round(swayY * 0.7), 2, 6);
      ctx.fillRect(px + sway, py - 9 + swayY, 2, 7);
      ctx.fillRect(px + 4 + Math.round(sway * 1.1), py - 6 + Math.round(swayY * 0.8), 2, 5);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(px + sway, py - 11 + swayY, 2, 3);
      ctx.fillRect(px - 5 + Math.round(sway * 0.9), py - 10 + Math.round(swayY * 0.7), 2, 2);
    } else if (prop.kind === 'tree_sway') {
      // Layered 16-bit interactive swaying canopy + anchored trunk + parallax ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(px - 9 + Math.round(sway * 0.35), py + 4, 21, 9);
      ctx.fillStyle = '#4A311B';
      ctx.fillRect(px - 2, py - 2, 5, 9);
      ctx.fillStyle = '#3B2312';
      ctx.fillRect(px + 1, py - 1, 2, 7);

      const lowSwayX = Math.round(bendX * 0.6);
      const lowSwayY = Math.round(bendY * 0.6);
      const topSwayX = Math.round(bendX * 1.12);
      const topSwayY = Math.round(bendY * 1.12);

      if (map.biome === 'coast') {
        // Coastal palm frond silhouette (bending arched fronds)
        ctx.fillStyle = '#14532D';
        ctx.fillRect(px - 11 + lowSwayX, py - 8 + lowSwayY, 22, 6);
        ctx.fillStyle = '#15803D';
        ctx.fillRect(px - 9 + topSwayX, py - 12 + topSwayY, 18, 6);
        ctx.fillStyle = rustle > 0.35 ? '#BBF7D0' : '#4ADE80';
        ctx.fillRect(px - 7 + topSwayX, py - 11 + topSwayY, 14, 3);
        ctx.fillStyle = '#78350F';
        ctx.fillRect(px - 2 + lowSwayX, py - 6 + lowSwayY, 4, 3);
      } else if (map.biome === 'glacier') {
        // Snow-dusted alpine pine with layered boughs
        ctx.fillStyle = '#0F3F23';
        ctx.fillRect(px - 10 + lowSwayX, py - 5 + lowSwayY, 20, 7);
        ctx.fillStyle = '#14532D';
        ctx.fillRect(px - 7 + topSwayX, py - 12 + topSwayY, 14, 8);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(px - 6 + topSwayX, py - 14 + topSwayY, 12, 3);
        ctx.fillRect(px - 8 + lowSwayX, py - 6 + lowSwayY, 16, 2);
        if (rustle > 0.3) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(px - 3 + topSwayX, py - 15 + topSwayY, 6, 2);
        }
      } else {
        // Lush multi-tier woodland canopy
        ctx.fillStyle = '#14532D';
        ctx.fillRect(px - 11 + lowSwayX, py - 9 + lowSwayY, 22, 12);
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(px - 9 + Math.round(bendX * 0.85), py - 12 + Math.round(bendY * 0.85), 18, 10);
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(px - 7 + topSwayX, py - 14 + topSwayY, 14, 8);
        ctx.fillStyle = rustle > 0.35 ? '#DCFCE7' : '#86EFAC';
        ctx.fillRect(px - 4 + topSwayX, py - 13 + topSwayY, 7, 4);
      }
    } else if (prop.kind === 'crystal') {
      const pulse = 0.7 + 0.3 * Math.sin(timeSec * 3.1 + prop.variant);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(px - 6, py + 2, 14, 6);
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(px - 6, py - 8, 12, 12);
      ctx.fillStyle = `rgba(125, 211, 252, ${pulse})`;
      ctx.fillRect(px - 4, py - 11, 8, 11);
      ctx.fillStyle = '#F0F9FF';
      ctx.fillRect(px - 2, py - 9, 3, 6);
    } else if (prop.kind === 'lamp') {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(px - 2, py - 8, 4, 12);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(px - 3, py - 10, 6, 4);
    } else if (prop.kind === 'radar_dish') {
      const rot = timeSec * 1.4 + prop.variant;
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(px - 6, py - 6, 12, 12);
      ctx.fillStyle = '#64748B';
      ctx.fillRect(px - 4, py - 4, 8, 8);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(-7, -2, 14, 4);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(4, -1, 3, 2);
      ctx.restore();
    } else if (prop.kind === 'lighthouse') {
      const beamAngle = timeSec * 0.9;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(px - 10, py - 8, 22, 22);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(px - 9, py - 10, 18, 18);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(px - 7, py - 7, 14, 6);
      ctx.fillRect(px - 7, py + 2, 14, 4);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(px - 4, py - 14, 8, 5);
      // Rotating coastal beacon beam
      ctx.save();
      ctx.translate(px, py - 12);
      ctx.rotate(beamAngle);
      const grad = ctx.createLinearGradient(0, 0, 110, 0);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
      grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(110, -24);
      ctx.lineTo(110, 24);
      ctx.lineTo(0, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Destructible Crates & Explosive Barrels
  for (const cr of map.crates) {
    if (!cr.alive) continue;
    const cx = Math.round(cr.x - 11);
    const cy = Math.round(cr.y - 11);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(cx + 2, cy + 4, 22, 22);
    ctx.fillStyle = '#090D14';
    ctx.fillRect(cx - 1, cy - 1, 24, 24);

    if (cr.kind === 'explosive') {
      const blink = Math.floor(timeSec * 6 + cr.id) % 2 === 0;
      ctx.fillStyle = '#7F1D1D';
      ctx.fillRect(cx, cy, 22, 22);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(cx + 1, cy + 1, 20, 19);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(cx + 1, cy + 8, 20, 5);
      ctx.fillStyle = '#181C24';
      ctx.fillRect(cx + 4, cy + 8, 4, 5);
      ctx.fillRect(cx + 12, cy + 8, 4, 5);
      ctx.fillStyle = blink ? '#FEF08A' : '#FB923C';
      ctx.fillRect(cx + 8, cy + 2, 6, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx + 10, cy + 3, 2, 1);
    } else if (cr.kind === 'steel') {
      ctx.fillStyle = '#2F521D';
      ctx.fillRect(cx, cy, 22, 22);
      ctx.fillStyle = '#4E8232';
      ctx.fillRect(cx + 1, cy + 1, 20, 18);
      ctx.fillStyle = '#70B04D';
      ctx.fillRect(cx + 2, cy + 2, 18, 3);
      ctx.fillStyle = '#223B15';
      ctx.fillRect(cx + 1, cy + 8, 20, 7);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 6px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('AMMO', Math.round(cr.x), cy + 14);
    } else {
      ctx.fillStyle = '#6B3F1D';
      ctx.fillRect(cx, cy, 22, 22);
      ctx.fillStyle = '#A86B38';
      ctx.fillRect(cx + 1, cy + 1, 20, 19);
      ctx.fillStyle = '#D49456';
      ctx.fillRect(cx + 2, cy + 2, 18, 3);
      ctx.fillStyle = '#5C3416';
      ctx.fillRect(cx + 2, cy + 7, 18, 2);
      ctx.fillRect(cx + 2, cy + 13, 18, 2);
      ctx.fillStyle = '#C48244';
      ctx.fillRect(cx + 2, cy + 2, 3, 17);
      ctx.fillRect(cx + 17, cy + 2, 3, 17);
    }
  }

  // Proving Grounds / Tutorial Target Dummies
  for (const t of map.targets) {
    if (!t.alive) continue;
    const tx = Math.round(t.x);
    const ty = Math.round(t.y);
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(tx - 11, ty - 9, 26, 26);
    ctx.fillStyle = '#07090D';
    ctx.fillRect(tx - 13, ty - 13, 26, 26);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(tx - 11, ty - 11, 22, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(tx - 7, ty - 7, 14, 14);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(tx - 3, ty - 3, 6, 6);
  }
}
