import { describe, expect, it } from 'vitest';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  MEGA_GRID_COLS,
  MEGA_GRID_ROWS,
  TILE_SIZE,
  VERSUS_GRID_COLS,
  VERSUS_GRID_ROWS,
} from '../src/data/constants';
import {
  BUNKER_MAX_HP,
  generateSectorMap,
  pickBiomeWeather,
  transposeSectorMap,
} from '../src/engine/levelGenerator';

describe('Sector map generator & collision invariants', () => {
  it('generates open mega-sectors (50x32), open PvP arenas (38x24), and compact training arenas (30x18)', () => {
    const land = generateSectorMap(1, '1p_campaign', 'landscape');
    expect(land.cols).toBe(MEGA_GRID_COLS);
    expect(land.rows).toBe(MEGA_GRID_ROWS);
    expect(land.width).toBe(MEGA_GRID_COLS * TILE_SIZE);
    expect(land.height).toBe(MEGA_GRID_ROWS * TILE_SIZE);
    expect(land.openBorders).toBe(true);

    const port = generateSectorMap(1, '1p_campaign', 'portrait');
    expect(port.cols).toBe(MEGA_GRID_ROWS);
    expect(port.rows).toBe(MEGA_GRID_COLS);
    expect(port.width).toBe(MEGA_GRID_ROWS * TILE_SIZE);
    expect(port.height).toBe(MEGA_GRID_COLS * TILE_SIZE);
    expect(port.openBorders).toBe(true);

    const versus = generateSectorMap(1, '4p_versus', 'landscape');
    expect(versus.cols).toBe(VERSUS_GRID_COLS);
    expect(versus.rows).toBe(VERSUS_GRID_ROWS);
    expect(versus.openBorders).toBe(true);

    const tut = generateSectorMap(1, 'tutorial', 'landscape');
    expect(tut.width).toBe(CANVAS_WIDTH);
    expect(tut.height).toBe(CANVAS_HEIGHT);
    expect(tut.cols).toBe(30);
    expect(tut.rows).toBe(18);
    expect(tut.openBorders).toBeFalsy();
  });

  it('transposes landscape mega-sector cleanly to portrait and back', () => {
    const original = generateSectorMap(4, '2p_coop', 'landscape');
    const portrait = transposeSectorMap(original, 'portrait');
    expect(portrait.orientation).toBe('portrait');
    expect(portrait.cols).toBe(MEGA_GRID_ROWS);
    expect(portrait.rows).toBe(MEGA_GRID_COLS);
    expect(portrait.crates.length).toBe(original.crates.length);
    expect(portrait.bases?.length).toBe(original.bases?.length);
    expect(portrait.patrolRoutes?.length).toBe(original.patrolRoutes?.length);

    const restored = transposeSectorMap(portrait, 'landscape');
    expect(restored.orientation).toBe('landscape');
    expect(restored.cols).toBe(MEGA_GRID_COLS);
    expect(restored.rows).toBe(MEGA_GRID_ROWS);
  });

  it('places all player spawns on solid floor tiles', () => {
    for (let sector = 1; sector <= 12; sector++) {
      const map = generateSectorMap(sector, '4p_coop', 'landscape');
      for (const sp of map.playerSpawns) {
        const col = Math.floor((sp.x - map.offsetX) / TILE_SIZE);
        const row = Math.floor((sp.y - map.offsetY) / TILE_SIZE);
        expect(map.tiles[row][col]).toBe('floor');
      }
    }
  });

  it('never overlaps enemy spawns with crates, electric grids, or jump pads', () => {
    const cellKey = (x: number, y: number, offsetX: number, offsetY: number) => {
      const c = Math.floor((x - offsetX) / TILE_SIZE);
      const r = Math.floor((y - offsetY) / TILE_SIZE);
      return `${c},${r}`;
    };

    for (let sector = 1; sector <= 12; sector++) {
      const map = generateSectorMap(sector, '1p_campaign', 'landscape');
      const blocked = new Set<string>([
        ...map.crates.map((c) => cellKey(c.x, c.y, map.offsetX, map.offsetY)),
        ...map.electricGrids.map((g) => `${g.col},${g.row}`),
        ...map.jumpPads.map((j) => `${j.col},${j.row}`),
      ]);

      expect(map.enemySpawns.length).toBeGreaterThanOrEqual(8);
      for (const esp of map.enemySpawns) {
        const key = cellKey(esp.x, esp.y, map.offsetX, map.offsetY);
        expect(blocked.has(key)).toBe(false);
        const [col, row] = key.split(',').map(Number);
        expect(map.tiles[row][col]).toBe('floor');
        for (const psp of map.playerSpawns) {
          expect(Math.hypot(esp.x - psp.x, esp.y - psp.y)).toBeGreaterThanOrEqual(80);
        }
      }
    }
  });

  it('creates target dummies and omits portal in proving_grounds', () => {
    const pg = generateSectorMap(1, 'proving_grounds', 'landscape');
    expect(pg.portal).toBeNull();
    expect(pg.targets.length).toBeGreaterThan(0);
    expect(pg.enemySpawns.length).toBe(0);
  });

  it('supports highway, forest, coast, and glacier battlefields with roads, bases, props, and patrol routes', () => {
    const highway = generateSectorMap(1, '1p_campaign', 'landscape', 'highway');
    expect(highway.biome).toBe('highway');
    expect(highway.enemySpawns.length).toBeGreaterThan(0);
    expect((highway.roadTiles ?? []).length).toBeGreaterThan(0);
    expect((highway.patrolRoutes ?? []).length).toBeGreaterThan(0);

    const forestPortrait = generateSectorMap(2, 'time_attack', 'portrait', 'forest');
    expect(forestPortrait.biome).toBe('forest');
    expect(forestPortrait.orientation).toBe('portrait');
    expect(forestPortrait.portal).toBeNull();
    expect(forestPortrait.enemySpawns.length).toBeGreaterThan(0);

    const coastConquest = generateSectorMap(1, 'conquest', 'landscape', 'coast');
    expect(coastConquest.biome).toBe('coast');
    expect(coastConquest.tiles.flat().includes('water')).toBe(true);
    expect((coastConquest.bases ?? []).filter((b) => b.kind === 'capture')).toHaveLength(3);
    expect((coastConquest.props ?? []).some((p) => p.kind === 'lighthouse' || p.kind === 'dock')).toBe(true);

    const glacierMap = generateSectorMap(2, 'conquest', 'landscape', 'glacier');
    expect(glacierMap.biome).toBe('glacier');
    expect(glacierMap.tiles.flat().includes('ice')).toBe(true);
    expect((glacierMap.props ?? []).some((p) => p.kind === 'crystal')).toBe(true);
  });

  it('builds a safe tutorial arena with targets, jump pads, elevated tiles, and portal', () => {
    const tut = generateSectorMap(1, 'tutorial', 'landscape');
    expect(tut.enemySpawns.length).toBe(0);
    expect(tut.electricGrids.length).toBe(0);
    expect(tut.targets.length).toBe(2);
    expect(tut.jumpPads.length).toBeGreaterThanOrEqual(2);
    expect(tut.portal).not.toBeNull();
    expect(tut.portal?.active).toBe(false);

    const sp = tut.playerSpawns[0];
    const col = Math.floor((sp.x - tut.offsetX) / TILE_SIZE);
    const row = Math.floor((sp.y - tut.offsetY) / TILE_SIZE);
    expect(tut.tiles[row][col]).toBe('floor');

    const tutPortrait = transposeSectorMap(tut, 'portrait');
    expect(tutPortrait.orientation).toBe('portrait');
    expect(tutPortrait.targets.length).toBe(2);
    expect(tutPortrait.portal).not.toBeNull();
    expect(tutPortrait.enemySpawns.length).toBe(0);
  });

  it('picks biome-authentic dynamic weather while keeping training modes clear', () => {
    expect(pickBiomeWeather('desert', 2, 'tutorial', 0.5)).toBe('clear');
    expect(pickBiomeWeather('forest', 3, 'proving_grounds', 0.5)).toBe('clear');

    expect(pickBiomeWeather('desert', 2, '1p_campaign', 0.5)).toBe('sandstorm');
    expect(pickBiomeWeather('highway', 1, '1p_campaign', 0.4)).toBe('sandstorm');
    expect(pickBiomeWeather('forest', 2, '1p_campaign', 0.4)).toBe('rain');
    expect(pickBiomeWeather('forest', 2, '1p_campaign', 0.7)).toBe('heavy_fog');
    expect(pickBiomeWeather('coast', 1, 'conquest', 0.5)).toBe('rain');
    expect(pickBiomeWeather('glacier', 2, 'conquest', 0.5)).toBe('snow');
    expect(pickBiomeWeather('glacier', 2, 'conquest', 0.85)).toBe('heavy_fog');
    expect(pickBiomeWeather('foundry', 4, '1p_campaign', 0.72)).toBe('sandstorm');
    expect(pickBiomeWeather('foundry', 2, '1p_campaign', 0.4)).toBe('heavy_fog');
    expect(pickBiomeWeather('citadel', 5, '1p_campaign', 0.4)).toBe('snow');
    expect(pickBiomeWeather('asphalt', 1, '1p_campaign', 0.75)).toBe('heavy_fog');
  });

  it('spawns explosive barrels and tracks destructible HP only for interior bunkers', () => {
    const map = generateSectorMap(2, '1p_campaign', 'landscape', 'foundry');
    const explosiveBarrels = map.crates.filter((c) => c.kind === 'explosive');
    expect(explosiveBarrels.length).toBeGreaterThanOrEqual(1);
    for (const barrel of explosiveBarrels) {
      expect(barrel.maxHp).toBe(20);
      expect(barrel.hp).toBe(20);
    }

    const bunkerEntries = Object.entries(map.bunkerHp ?? {});
    expect(bunkerEntries.length).toBeGreaterThan(0);
    for (const [key, hp] of bunkerEntries) {
      expect(hp).toBe(BUNKER_MAX_HP);
      const [col, row] = key.split(',').map(Number);
      expect(col).toBeGreaterThan(0);
      expect(col).toBeLessThan(map.cols - 1);
      expect(row).toBeGreaterThan(0);
      expect(row).toBeLessThan(map.rows - 1);
      expect(map.tiles[row][col]).toBe('bunker');
    }

    // Perimeter cells remain open / un-caged on mega-sectors
    expect(map.bunkerHp?.['0,0']).toBeUndefined();

    // Transposition preserves interior bunkerHp entries accurately
    const portrait = transposeSectorMap(map, 'portrait');
    expect(Object.keys(portrait.bunkerHp ?? {}).length).toBe(bunkerEntries.length);
  });
});

