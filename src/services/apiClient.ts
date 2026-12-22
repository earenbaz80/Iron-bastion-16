import {
  ALL_CAMO_IDS,
  ALL_DECAL_IDS,
  CROSSHAIR_COLORS,
  createDefaultMastery,
  createDefaultProfile,
  DEFAULT_HUD_SETTINGS,
  generateMemberId,
} from '../data/constants';
import {
  CamoId,
  CrosshairStyle,
  DecalId,
  Difficulty,
  GameMode,
  HudCornerPosition,
  HudLayoutPreset,
  LeaderboardEntry,
  LoadoutPreset,
  MatchHistoryEntry,
  SquadDetails,
  UserProfile,
} from '../types/game';

const PROFILE_STORAGE_KEY = 'iron_bastion_16_profile_v1';

const clampInt = (val: unknown, min: number, max: number, fallback: number): number =>
  typeof val === 'number' && Number.isFinite(val)
    ? Math.max(min, Math.min(max, Math.floor(val)))
    : fallback;

const clampFloat = (val: unknown, min: number, max: number, fallback: number): number =>
  typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : fallback;

const normalizeHudCorner = (val: unknown, fallback: HudCornerPosition): HudCornerPosition =>
  val === 'top_left' || val === 'top_right' || val === 'bottom_left' || val === 'bottom_right'
    ? val
    : fallback;

const normalizeHudLayout = (val: unknown, fallback: HudLayoutPreset): HudLayoutPreset =>
  val === 'standard' ||
  val === 'swapped' ||
  val === 'bottom_corners' ||
  val === 'minimal' ||
  val === 'custom'
    ? val
    : fallback;

export function normalizeProfile(parsed: Partial<UserProfile> | null | undefined): UserProfile {
  const def = createDefaultProfile();
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return def;
  const stats = parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : undefined;
  const sq =
    parsed.squad && typeof parsed.squad === 'object' && typeof parsed.squad.id === 'string'
      ? {
          id: String(parsed.squad.id).slice(0, 64),
          name: String(parsed.squad.name ?? '').slice(0, 24),
          tag: String(parsed.squad.tag ?? '').slice(0, 4),
          inviteCode: String(parsed.squad.inviteCode ?? '').slice(0, 24),
          emblemColor: /^#[0-9A-Fa-f]{6}$/.test(String(parsed.squad.emblemColor ?? ''))
            ? String(parsed.squad.emblemColor)
            : '#F59E0B',
        }
      : null;

  return {
    syncCode:
      typeof parsed.syncCode === 'string' && /^IB16-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(parsed.syncCode)
        ? parsed.syncCode
        : null,
    lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt.slice(0, 40) : null,
    memberId:
      typeof parsed.memberId === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(parsed.memberId.trim())
        ? parsed.memberId.trim()
        : generateMemberId(),
    squad: sq,
    scrap: clampInt(parsed.scrap, 0, 99_999_999, def.scrap),
    unlockedSkins: Array.isArray(parsed.unlockedSkins)
      ? Array.from(
          new Set(['standard', ...parsed.unlockedSkins.filter((s): s is UserProfile['unlockedSkins'][number] => typeof s === 'string')])
        )
      : def.unlockedSkins,
    unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
      ? parsed.unlockedAchievements.filter((a): a is UserProfile['unlockedAchievements'][number] => typeof a === 'string')
      : [],
    bossTrophies: Array.isArray(parsed.bossTrophies) ? parsed.bossTrophies : [],
    stats: {
      totalKills: clampInt(stats?.totalKills, 0, 99_999_999, def.stats.totalKills),
      bossesDefeated: clampInt(stats?.bossesDefeated, 0, 99_999_999, def.stats.bossesDefeated),
      sectorsCleared: clampInt(stats?.sectorsCleared, 0, 99_999_999, def.stats.sectorsCleared),
      revivesPerformed: clampInt(stats?.revivesPerformed, 0, 99_999_999, def.stats.revivesPerformed),
      jumpsInCombat: clampInt(stats?.jumpsInCombat, 0, 99_999_999, def.stats.jumpsInCombat),
      bestScore: clampInt(stats?.bestScore, 0, 99_999_999, def.stats.bestScore),
      highestSector: clampInt(stats?.highestSector, 1, 999, def.stats.highestSector),
      bestCombo: clampInt(stats?.bestCombo, 0, 9999, def.stats.bestCombo),
      gamesPlayed: clampInt(stats?.gamesPlayed, 0, 99_999_999, def.stats.gamesPlayed),
    },
    players:
      Array.isArray(parsed.players) && parsed.players.length === 4
        ? parsed.players.map((p, i) => ({
            ...def.players[i],
            id: i,
            callsign:
              typeof p?.callsign === 'string'
                ? p.callsign.trim().slice(0, 16).replace(/[^a-zA-Z0-9_\- ]/g, '') ||
                  def.players[i].callsign
                : def.players[i].callsign,
            chassis:
              p?.chassis === 'scout' ||
              p?.chassis === 'assault' ||
              p?.chassis === 'heavy' ||
              p?.chassis === 'engineer'
                ? p.chassis
                : def.players[i].chassis,
            turret:
              p?.turret === 'precision' ||
              p?.turret === 'rotary' ||
              p?.turret === 'railgun' ||
              p?.turret === 'mortar' ||
              p?.turret === 'flamer' ||
              p?.turret === 'arc' ||
              p?.turret === 'laser'
                ? p.turret
                : def.players[i].turret,
            camo:
              typeof p?.camo === 'string' && ALL_CAMO_IDS.includes(p.camo as CamoId)
                ? (p.camo as CamoId)
                : def.players[i].camo,
            skin: typeof p?.skin === 'string' ? p.skin : def.players[i].skin,
            decal:
              typeof p?.decal === 'string' && ALL_DECAL_IDS.includes(p.decal as DecalId)
                ? (p.decal as DecalId)
                : 'none',
            trail:
              p?.trail === 'standard' ||
              p?.trail === 'plasma' ||
              p?.trail === 'solar' ||
              p?.trail === 'crimson' ||
              p?.trail === 'emerald' ||
              p?.trail === 'magma' ||
              p?.trail === 'void_neon'
                ? p.trail
                : 'standard',
            topTurret:
              p?.topTurret === 'autocannon' ||
              p?.topTurret === 'rocket_single' ||
              p?.topTurret === 'rocket_double'
                ? p.topTurret
                : 'none',
            passiveModule:
              p?.passiveModule === 'none' ||
              p?.passiveModule === 'recycler' ||
              p?.passiveModule === 'shock_boots' ||
              p?.passiveModule === 'cryo_core' ||
              p?.passiveModule === 'flank_optics' ||
              p?.passiveModule === 'escort_drone'
                ? p.passiveModule
                : 'none',
            presets: Array.isArray(p?.presets)
              ? [0, 1, 2].map((slotIdx): LoadoutPreset | null => {
                  const pr = p.presets?.[slotIdx];
                  if (!pr || typeof pr !== 'object') return null;
                  const ch =
                    pr.chassis === 'scout' ||
                    pr.chassis === 'assault' ||
                    pr.chassis === 'heavy' ||
                    pr.chassis === 'engineer'
                      ? pr.chassis
                      : def.players[i].chassis;
                  const tu =
                    pr.turret === 'precision' ||
                    pr.turret === 'rotary' ||
                    pr.turret === 'railgun' ||
                    pr.turret === 'mortar' ||
                    pr.turret === 'flamer' ||
                    pr.turret === 'arc' ||
                    pr.turret === 'laser'
                      ? pr.turret
                      : def.players[i].turret;
                  const tt =
                    pr.topTurret === 'autocannon' ||
                    pr.topTurret === 'rocket_single' ||
                    pr.topTurret === 'rocket_double'
                      ? pr.topTurret
                      : 'none';
                  const pm =
                    pr.passiveModule === 'none' ||
                    pr.passiveModule === 'recycler' ||
                    pr.passiveModule === 'shock_boots' ||
                    pr.passiveModule === 'cryo_core' ||
                    pr.passiveModule === 'flank_optics' ||
                    pr.passiveModule === 'escort_drone'
                      ? pr.passiveModule
                      : 'none';
                  const ca =
                    typeof pr.camo === 'string' && ALL_CAMO_IDS.includes(pr.camo as CamoId)
                      ? (pr.camo as CamoId)
                      : def.players[i].camo;
                  const dc =
                    typeof pr.decal === 'string' && ALL_DECAL_IDS.includes(pr.decal as DecalId)
                      ? (pr.decal as DecalId)
                      : 'none';
                  return {
                    name:
                      typeof pr.name === 'string' && pr.name.trim()
                        ? pr.name.trim().slice(0, 16)
                        : `Preset ${slotIdx + 1}`,
                    chassis: ch,
                    turret: tu,
                    topTurret: tt,
                    passiveModule: pm,
                    camo: ca,
                    skin: typeof pr.skin === 'string' ? pr.skin : 'standard',
                    decal: dc,
                  };
                })
              : [null, null, null],
            controlScheme:
              p?.controlScheme === 'keyboard_mouse' ||
              p?.controlScheme === 'keyboard_only' ||
              p?.controlScheme === 'gamepad'
                ? p.controlScheme
                : def.players[i].controlScheme,
            gamepadIndex: clampInt(p?.gamepadIndex, 0, 3, def.players[i].gamepadIndex),
            bindings: { ...def.players[i].bindings, ...(p?.bindings ?? {}) },
            upgrades: {
              armor: clampInt(p?.upgrades?.armor, 1, 5, def.players[i].upgrades.armor),
              thruster: clampInt(p?.upgrades?.thruster, 1, 5, def.players[i].upgrades.thruster),
              cannon: clampInt(p?.upgrades?.cannon, 1, 5, def.players[i].upgrades.cannon),
              ricochet: clampInt(p?.upgrades?.ricochet, 1, 5, def.players[i].upgrades.ricochet),
              shieldMagnet: clampInt(
                p?.upgrades?.shieldMagnet,
                1,
                5,
                def.players[i].upgrades.shieldMagnet
              ),
            },
          }))
        : def.players,
    crtEnabled: typeof parsed.crtEnabled === 'boolean' ? parsed.crtEnabled : def.crtEnabled,
    postFxEnabled: typeof parsed.postFxEnabled === 'boolean' ? parsed.postFxEnabled : def.postFxEnabled,
    graphics3DQuality:
      parsed.graphics3DQuality === 'low' ||
      parsed.graphics3DQuality === 'medium' ||
      parsed.graphics3DQuality === 'high'
        ? parsed.graphics3DQuality
        : def.graphics3DQuality,
    camera3DPreset:
      parsed.camera3DPreset === 'tactical' ||
      parsed.camera3DPreset === 'dynamic' ||
      parsed.camera3DPreset === 'close' ||
      parsed.camera3DPreset === 'aerial'
        ? parsed.camera3DPreset
        : def.camera3DPreset,
    laserSight3D: typeof parsed.laserSight3D === 'boolean' ? parsed.laserSight3D : def.laserSight3D,
    ambientAudioEnabled:
      typeof parsed.ambientAudioEnabled === 'boolean' ? parsed.ambientAudioEnabled : def.ambientAudioEnabled,
    colorblindMode: typeof parsed.colorblindMode === 'boolean' ? parsed.colorblindMode : false,
    autoAimEnabled: typeof parsed.autoAimEnabled === 'boolean' ? parsed.autoAimEnabled : def.autoAimEnabled,
    hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : def.hapticsEnabled,
    musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : def.musicEnabled,
    sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : def.sfxEnabled,
    masterVolume: clampFloat(parsed.masterVolume, 0, 1, def.masterVolume ?? 0.85),
    musicVolume: clampFloat(parsed.musicVolume, 0, 1, def.musicVolume ?? 0.75),
    sfxVolume: clampFloat(parsed.sfxVolume, 0, 1, def.sfxVolume ?? 0.85),
    jukeboxTrack:
      parsed.jukeboxTrack === 'auto' ||
      parsed.jukeboxTrack === 'menu' ||
      parsed.jukeboxTrack === 'combat' ||
      parsed.jukeboxTrack === 'boss'
        ? parsed.jukeboxTrack
        : 'auto',
    loginStreak:
      parsed.loginStreak &&
      typeof parsed.loginStreak === 'object' &&
      typeof parsed.loginStreak.lastDateKey === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.loginStreak.lastDateKey)
        ? {
            streak: clampInt(parsed.loginStreak.streak, 1, 999, 1),
            lastDateKey: parsed.loginStreak.lastDateKey,
            claimedDateKey:
              typeof parsed.loginStreak.claimedDateKey === 'string'
                ? parsed.loginStreak.claimedDateKey.slice(0, 16)
                : '',
          }
        : undefined,
    hudSettings: {
      opacity: clampFloat(parsed.hudSettings?.opacity, 0.25, 1, DEFAULT_HUD_SETTINGS.opacity),
      layout: normalizeHudLayout(parsed.hudSettings?.layout, DEFAULT_HUD_SETTINGS.layout),
      radarPosition: normalizeHudCorner(
        parsed.hudSettings?.radarPosition,
        DEFAULT_HUD_SETTINGS.radarPosition
      ),
      killFeedPosition: normalizeHudCorner(
        parsed.hudSettings?.killFeedPosition,
        DEFAULT_HUD_SETTINGS.killFeedPosition
      ),
      showRadar:
        typeof parsed.hudSettings?.showRadar === 'boolean'
          ? parsed.hudSettings.showRadar
          : DEFAULT_HUD_SETTINGS.showRadar,
      showKillFeed:
        typeof parsed.hudSettings?.showKillFeed === 'boolean'
          ? parsed.hudSettings.showKillFeed
          : DEFAULT_HUD_SETTINGS.showKillFeed,
      showSquadStrip:
        typeof parsed.hudSettings?.showSquadStrip === 'boolean'
          ? parsed.hudSettings.showSquadStrip
          : DEFAULT_HUD_SETTINGS.showSquadStrip,
      compactTopBar:
        typeof parsed.hudSettings?.compactTopBar === 'boolean'
          ? parsed.hudSettings.compactTopBar
          : DEFAULT_HUD_SETTINGS.compactTopBar,
      touchScale: clampFloat(parsed.hudSettings?.touchScale, 0.75, 1.3, DEFAULT_HUD_SETTINGS.touchScale ?? 1),
      touchOpacity: clampFloat(parsed.hudSettings?.touchOpacity, 0.35, 1, DEFAULT_HUD_SETTINGS.touchOpacity ?? 0.9),
      touchLeftHanded:
        typeof parsed.hudSettings?.touchLeftHanded === 'boolean'
          ? parsed.hudSettings.touchLeftHanded
          : Boolean(DEFAULT_HUD_SETTINGS.touchLeftHanded),
    },
    dailyContracts:
      parsed.dailyContracts &&
      typeof parsed.dailyContracts === 'object' &&
      typeof parsed.dailyContracts.dateKey === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.dailyContracts.dateKey)
        ? {
            dateKey: parsed.dailyContracts.dateKey,
            progress:
              parsed.dailyContracts.progress && typeof parsed.dailyContracts.progress === 'object'
                ? Object.fromEntries(
                    Object.entries(parsed.dailyContracts.progress).map(([k, v]) => [
                      k,
                      clampInt(v, 0, 99999, 0),
                    ])
                  )
                : {},
            claimed: Array.isArray(parsed.dailyContracts.claimed)
              ? parsed.dailyContracts.claimed.filter((id): id is string => typeof id === 'string')
              : [],
          }
        : undefined,
    weeklyChallenges:
      parsed.weeklyChallenges &&
      typeof parsed.weeklyChallenges === 'object' &&
      typeof parsed.weeklyChallenges.weekKey === 'string' &&
      /^\d{4}-W\d{2}$/.test(parsed.weeklyChallenges.weekKey)
        ? {
            weekKey: parsed.weeklyChallenges.weekKey,
            progress:
              parsed.weeklyChallenges.progress && typeof parsed.weeklyChallenges.progress === 'object'
                ? Object.fromEntries(
                    Object.entries(parsed.weeklyChallenges.progress).map(([k, v]) => [
                      k,
                      clampInt(v, 0, 99999, 0),
                    ])
                  )
                : {},
            claimed: Array.isArray(parsed.weeklyChallenges.claimed)
              ? parsed.weeklyChallenges.claimed.filter((id): id is string => typeof id === 'string')
              : [],
          }
        : undefined,
    crosshair: (() => {
      const style: CrosshairStyle =
        parsed.crosshair?.style === 'tactical' ||
        parsed.crosshair?.style === 'dot' ||
        parsed.crosshair?.style === 'chevron' ||
        parsed.crosshair?.style === 'ring'
          ? parsed.crosshair.style
          : 'tactical';
      const validColors = CROSSHAIR_COLORS.map((c) => c.hex);
      const color =
        typeof parsed.crosshair?.color === 'string' && validColors.includes(parsed.crosshair.color)
          ? parsed.crosshair.color
          : '#FACC15';
      return { style, color };
    })(),
    secondaryWeapon:
      parsed.secondaryWeapon === 'emp' ||
      parsed.secondaryWeapon === 'mines' ||
      parsed.secondaryWeapon === 'napalm' ||
      parsed.secondaryWeapon === 'rail_salvo' ||
      parsed.secondaryWeapon === 'cryo_nova'
        ? parsed.secondaryWeapon
        : 'missile',
    unlockedTopTurrets: Array.isArray(parsed.unlockedTopTurrets)
      ? Array.from(
          new Set([
            'none' as const,
            ...parsed.unlockedTopTurrets.filter(
              (id: unknown): id is 'none' | 'autocannon' | 'rocket_single' | 'rocket_double' =>
                id === 'none' ||
                id === 'autocannon' ||
                id === 'rocket_single' ||
                id === 'rocket_double'
            ),
          ])
        )
      : ['none'],
    soloWingmanEnabled: Boolean(parsed.soloWingmanEnabled),
    mastery: (() => {
      const baseM = createDefaultMastery();
      const rawCh = parsed.mastery?.chassis;
      const rawTu = parsed.mastery?.turrets;
      return {
        chassis: {
          scout: clampInt(rawCh?.scout, 0, 99999, baseM.chassis.scout),
          assault: clampInt(rawCh?.assault, 0, 99999, baseM.chassis.assault),
          heavy: clampInt(rawCh?.heavy, 0, 99999, baseM.chassis.heavy),
          engineer: clampInt(rawCh?.engineer, 0, 99999, baseM.chassis.engineer),
        },
        turrets: {
          precision: clampInt(rawTu?.precision, 0, 99999, baseM.turrets.precision),
          rotary: clampInt(rawTu?.rotary, 0, 99999, baseM.turrets.rotary),
          railgun: clampInt(rawTu?.railgun, 0, 99999, baseM.turrets.railgun),
          mortar: clampInt(rawTu?.mortar, 0, 99999, baseM.turrets.mortar),
          flamer: clampInt(rawTu?.flamer, 0, 99999, baseM.turrets.flamer),
          arc: clampInt(rawTu?.arc, 0, 99999, baseM.turrets.arc),
          laser: clampInt(rawTu?.laser, 0, 99999, baseM.turrets.laser),
        },
      };
    })(),
    prestigeLevel: clampInt(parsed.prestigeLevel, 0, 20, 0),
    doctrines: (() => {
      const d = parsed.doctrines && typeof parsed.doctrines === 'object' ? parsed.doctrines : {};
      return {
        armor_plating: clampInt(d.armor_plating, 0, 3, 0),
        emergency_repair: clampInt(d.emergency_repair, 0, 3, 0),
        siege_breach: clampInt(d.siege_breach, 0, 3, 0),
        munitions_expert: clampInt(d.munitions_expert, 0, 3, 0),
        scrap_logistics: clampInt(d.scrap_logistics, 0, 3, 0),
        drone_overclock: clampInt(d.drone_overclock, 0, 3, 0),
      };
    })(),
    tutorialCompleted:
      typeof parsed.tutorialCompleted === 'boolean'
        ? parsed.tutorialCompleted
        : def.tutorialCompleted,
    matchHistory: Array.isArray(parsed.matchHistory)
      ? parsed.matchHistory
          .filter(
            (m): m is MatchHistoryEntry =>
              Boolean(m) && typeof m === 'object' && typeof m.id === 'string'
          )
          .slice(0, 8)
          .map((m) => ({
            id: m.id.slice(0, 48),
            playedAt: typeof m.playedAt === 'string' ? m.playedAt.slice(0, 40) : new Date().toISOString(),
            mode: m.mode,
            difficulty:
              m.difficulty === 'cadet' || m.difficulty === 'veteran' || m.difficulty === 'elite'
                ? m.difficulty
                : 'veteran',
            score: clampInt(m.score, 0, 99_999_999, 0),
            sector: clampInt(m.sector, 1, 999, 1),
            kills: clampInt(m.kills, 0, 99_999, 0),
            scrapEarned: clampInt(m.scrapEarned, 0, 99_999_999, 0),
            mapWidth: clampInt(m.mapWidth, 320, 4000, 960),
            mapHeight: clampInt(m.mapHeight, 240, 3000, 576),
            heatmapSamples: Array.isArray(m.heatmapSamples)
              ? m.heatmapSamples
                  .filter(
                    (pt) =>
                      pt &&
                      typeof pt.x === 'number' &&
                      typeof pt.y === 'number' &&
                      (pt.kind === 'move' || pt.kind === 'kill' || pt.kind === 'damage')
                  )
                  .slice(0, 120)
                  .map((pt) => ({
                    x: Math.round(pt.x),
                    y: Math.round(pt.y),
                    kind: pt.kind,
                  }))
              : [],
            detailedStats: {
              shotsFired: clampInt(m.detailedStats?.shotsFired, 0, 999_999, 0),
              shotsHit: clampInt(m.detailedStats?.shotsHit, 0, 999_999, 0),
              flankCrits: clampInt(m.detailedStats?.flankCrits, 0, 999_999, 0),
              rearCrits: clampInt(m.detailedStats?.rearCrits, 0, 999_999, 0),
              damageDealt: clampInt(m.detailedStats?.damageDealt, 0, 99_999_999, 0),
              damageTaken: clampInt(m.detailedStats?.damageTaken, 0, 99_999_999, 0),
            },
          }))
      : [],
  };
}

export function loadLocalProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return normalizeProfile(parsed);
  } catch {
    return createDefaultProfile();
  }
}

export function saveLocalProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota issues
  }
}

export async function fetchLeaderboard(
  mode: string,
  difficulty: string,
  dateKey?: string
): Promise<LeaderboardEntry[]> {
  const params = new URLSearchParams();
  if (mode && mode !== 'all') params.set('mode', mode);
  if (difficulty && difficulty !== 'all') params.set('difficulty', difficulty);
  if (dateKey) params.set('dateKey', dateKey);
  const res = await fetch(`/api/leaderboard?${params.toString()}`);
  if (!res.ok) {
    throw new Error('No se pudo cargar la clasificación global.');
  }
  const data = (await res.json()) as { entries: LeaderboardEntry[] };
  return data.entries ?? [];
}

export async function submitLeaderboardScore(payload: {
  callsign: string;
  squadTag?: string | null;
  squadName?: string | null;
  mode: Exclude<GameMode, 'proving_grounds' | 'tutorial'>;
  difficulty: Difficulty;
  score: number;
  sector: number;
  kills: number;
  players: number;
  dateKey?: string;
}): Promise<LeaderboardEntry> {
  const res = await fetch('/api/leaderboard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'No se pudo registrar la puntuación.');
  }
  const data = (await res.json()) as { entry: LeaderboardEntry };
  return data.entry;
}

export async function fetchSquadLeaderboard(): Promise<SquadDetails[]> {
  const res = await fetch('/api/squads');
  if (!res.ok) {
    throw new Error('No se pudo cargar la clasificación de escuadrones.');
  }
  const data = (await res.json()) as { squads: SquadDetails[] };
  return data.squads ?? [];
}

export async function fetchMySquad(memberId: string, callsign?: string): Promise<SquadDetails | null> {
  const query = callsign ? `?callsign=${encodeURIComponent(callsign)}` : '';
  const res = await fetch(`/api/squads/member/${encodeURIComponent(memberId)}${query}`);
  if (!res.ok) {
    throw new Error('No se pudo consultar tu escuadrón.');
  }
  const data = (await res.json()) as { squad: SquadDetails | null };
  return data.squad ?? null;
}

export async function createSquad(payload: {
  name: string;
  tag: string;
  motto: string;
  emblemColor: string;
  memberId: string;
  callsign: string;
}): Promise<SquadDetails> {
  const res = await fetch('/api/squads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'No se pudo crear el escuadrón.');
  }
  const data = (await res.json()) as { squad: SquadDetails };
  return data.squad;
}

export async function joinSquadByCode(payload: {
  inviteCode: string;
  memberId: string;
  callsign: string;
}): Promise<SquadDetails> {
  const res = await fetch('/api/squads/join', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'No se pudo unir al escuadrón.');
  }
  const data = (await res.json()) as { squad: SquadDetails };
  return data.squad;
}

export async function leaveSquad(memberId: string): Promise<void> {
  const res = await fetch('/api/squads/leave', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ memberId }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'No se pudo abandonar el escuadrón.');
  }
}

export async function contributeToSquad(payload: {
  squadId: string;
  memberId: string;
  callsign: string;
  score: number;
  kills: number;
}): Promise<SquadDetails> {
  const res = await fetch('/api/squads/contribute', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'No se pudo sumar puntuación al escuadrón.');
  }
  const data = (await res.json()) as { squad: SquadDetails };
  return data.squad;
}

export async function updateSquadDetails(payload: {
  squadId: string;
  memberId: string;
  motto?: string;
  emblemColor?: string;
}): Promise<SquadDetails> {
  const res = await fetch('/api/squads/update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'No se pudo actualizar el escuadrón.');
  }
  const data = (await res.json()) as { squad: SquadDetails };
  return data.squad;
}

export async function kickSquadMember(payload: {
  squadId: string;
  leaderMemberId: string;
  targetMemberId: string;
}): Promise<SquadDetails> {
  const res = await fetch('/api/squads/kick', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'No se pudo expulsar al piloto.');
  }
  const data = (await res.json()) as { squad: SquadDetails };
  return data.squad;
}

export async function transferSquadLeadership(payload: {
  squadId: string;
  leaderMemberId: string;
  targetMemberId: string;
}): Promise<SquadDetails> {
  const res = await fetch('/api/squads/transfer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'No se pudo transferir el liderazgo.');
  }
  const data = (await res.json()) as { squad: SquadDetails };
  return data.squad;
}

export async function pushCloudProfile(
  profile: UserProfile
): Promise<{ syncCode: string; updatedAt: string }> {
  const res = await fetch('/api/profiles/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      syncCode: profile.syncCode,
      data: profile,
    }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'Error al sincronizar perfil con la nube.');
  }
  const data = (await res.json()) as {
    profile: { syncCode: string; updatedAt: string };
  };
  return data.profile;
}

export async function pullCloudProfile(
  syncCode: string
): Promise<{ syncCode: string; updatedAt: string; data: UserProfile }> {
  const cleanCode = syncCode.trim().toUpperCase();
  const res = await fetch(`/api/profiles/${encodeURIComponent(cleanCode)}`);
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? 'No se encontró el perfil en la nube.');
  }
  const data = (await res.json()) as {
    profile: { syncCode: string; updatedAt: string; data: UserProfile };
  };
  return data.profile;
}
