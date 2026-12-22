import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CalendarCheck,
  Check,
  ChevronDown,
  ClipboardCheck,
  Crosshair,
  Crown,
  Flame,
  Fuel,
  GraduationCap,
  Infinity as InfinityIcon,
  MapPin,
  Maximize2,
  Minimize2,
  Pencil,
  Play,
  Plus,
  Settings,
  Shield,
  Skull,
  Swords,
  Timer,
  Trophy,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  CHASSIS_SPECS,
  DIFFICULTY_META,
  formatKeyCode,
  getChassisTurretSynergy,
  MODE_LABELS,
  MUTATORS,
  PLAYER_COLORS,
  SECONDARY_WEAPONS,
  SKINS,
  TURRET_SPECS,
  UPGRADE_META,
} from '../data/constants';
import {
  computeLoginStreak,
  generateDailyContracts,
  generateWeeklyChallenges,
  getCurrentWeekKey,
  getStreakRewardScrap,
  getTodayDateKey,
} from '../engine/gameLogic';
import { fetchMySquad } from '../services/apiClient';
import {
  BiomeId,
  Difficulty,
  GameMode,
  MutatorId,
  SecondaryWeaponKind,
  SquadDetails,
  UpgradeKey,
  UserProfile,
} from '../types/game';
import { BiomeEmblem } from './BiomeEmblem';
import { TankPreviewCanvas } from './TankPreviewCanvas';
import { TankPreview3D } from './TankPreview3D';
import { BIOME_UI_PALETTES } from '../data/biomePalettes';

interface TitleMenuProps {
  profile: UserProfile;
  selectedMode: GameMode;
  selectedDifficulty: Difficulty;
  versusBots: boolean[];
  startSector: number;
  selectedBiome: BiomeId | 'auto';
  selectedMutators: MutatorId[];
  onSelectMode: (m: GameMode) => void;
  onSelectDifficulty: (d: Difficulty) => void;
  onToggleVersusBot: (idx: number) => void;
  onSelectStartSector: (sector: number) => void;
  onSelectBiome: (biome: BiomeId | 'auto') => void;
  onToggleMutator: (id: MutatorId) => void;
  onClaimContract: (contractId: string, rewardScrap: number) => void;
  onClaimWeekly: (challengeId: string, rewardScrap: number) => void;
  onClaimStreak: () => void;
  onRenamePlayer: (playerIdx: number, callsign: string) => void;
  onSelectSecondaryWeapon?: (kind: SecondaryWeaponKind) => void;
  onStartGame: () => void;
  onOpenGarage: () => void;
  onOpenStats: () => void;
  onOpenLeaderboard: () => void;
  onOpenSquads: () => void;
  onOpenCodex: () => void;
  onOpenSettings: (tab?: 'general' | 'hud' | 'controls') => void;
  onOpenTutorial: () => void;
}

type DockDrawer = 'none' | 'mission' | 'arsenal' | 'challenges' | 'command';

const BATTLEFIELDS: {
  id: BiomeId | 'auto';
  label: string;
  shortLabel: string;
  tagline: string;
  isNew?: boolean;
}[] = [
  { id: 'auto', label: 'Rotación', shortLabel: 'Rotación', tagline: '9 biomas · Clima' },
  { id: 'coast', label: 'Costa Naval', shortLabel: 'Costa', tagline: 'Playa y muelles', isNew: true },
  { id: 'glacier', label: 'Glaciar Alpino', shortLabel: 'Glaciar', tagline: 'Hielo vivo', isNew: true },
  { id: 'highway', label: 'Carretera Desértica', shortLabel: 'Carretera', tagline: 'Cañón y asfalto' },
  { id: 'forest', label: 'Sendero del Bosque', shortLabel: 'Bosque', tagline: 'Pinos y riberas' },
  { id: 'asphalt', label: 'Asfalto', shortLabel: 'Asfalto', tagline: 'Urbano nocturno' },
  { id: 'desert', label: 'Desierto', shortLabel: 'Desierto', tagline: 'Dunas y ruinas' },
  { id: 'foundry', label: 'Fundición', shortLabel: 'Fundición', tagline: 'Magma y forja' },
  { id: 'volcano', label: 'Caldera Volcánica', shortLabel: 'Volcán', tagline: 'Lava y ceniza', isNew: true },
  { id: 'citadel', label: 'Ciudadela', shortLabel: 'Ciudadela', tagline: 'Núcleo plasma' },
];

const MODES: { id: GameMode; rule: string; desc: string }[] = [
  { id: '1p_campaign', rule: 'Jefes c/3 sec.', desc: 'Mega-sectores abiertos conectados con jefes cada 3 rondas.' },
  { id: 'conquest', rule: '3 Bases · Abierto', desc: 'Conquista Base Alfa, Bravo y Charlie en mega-sectores vivos.' },
  { id: '2p_coop', rule: 'Rescate Co-op', desc: '2 jugadores locales con rescate cooperativo al caer.' },
  { id: '4p_coop', rule: '4P Local', desc: 'Escuadrón de 4 jugadores locales en la misma pantalla.' },
  { id: '4p_versus', rule: 'Mejor de 3', desc: 'Todos contra todos al mejor de 3 rondas tácticas.' },
  { id: '4p_koth', rule: 'Control 100%', desc: 'Domina la colina central con reaparición rápida.' },
  { id: 'time_attack', rule: '90s · Combo x10', desc: '90 segundos de oleadas infinitas con multiplicador por rachas.' },
  { id: 'boss_rush', rule: '4 Jefes seguidos', desc: 'Enfrenta a MK-3, MK-6, MK-9 y MK-12 sin descanso.' },
  { id: 'survival', rule: 'Jefe c/5 oleadas', desc: 'Oleadas infinitas progresivas con acorazados cada 5 rondas.' },
  { id: 'daily_challenge', rule: 'Semilla diaria', desc: 'Mapa, bioma y mutador fijo de hoy con bonus de chatarra.' },
  { id: 'proving_grounds', rule: 'Práctica libre', desc: 'Campo de práctica con dianas y cajas regenerables.' },
];

const UPGRADE_SHORT: { key: UpgradeKey; label: string }[] = [
  { key: 'armor', label: 'BL' },
  { key: 'thruster', label: 'PR' },
  { key: 'cannon', label: 'CA' },
  { key: 'ricochet', label: 'RB' },
  { key: 'shieldMagnet', label: 'ES' },
];

const SECONDARY_ORDER: SecondaryWeaponKind[] = [
  'missile',
  'emp',
  'mines',
  'napalm',
  'rail_salvo',
  'cryo_nova',
];

function renderModeIcon(mode: GameMode) {
  switch (mode) {
    case '1p_campaign':
      return <Shield className="h-3.5 w-3.5 text-cyan-300 shrink-0" />;
    case 'conquest':
      return <MapPin className="h-3.5 w-3.5 text-emerald-400 shrink-0" />;
    case '2p_coop':
    case '4p_coop':
      return <Users className="h-3.5 w-3.5 text-emerald-400 shrink-0" />;
    case '4p_versus':
      return <Swords className="h-3.5 w-3.5 text-rose-400 shrink-0" />;
    case '4p_koth':
      return <Crown className="h-3.5 w-3.5 text-amber-300 shrink-0" />;
    case 'time_attack':
      return <Timer className="h-3.5 w-3.5 text-amber-300 shrink-0" />;
    case 'boss_rush':
      return <Skull className="h-3.5 w-3.5 text-rose-400 shrink-0" />;
    case 'survival':
      return <InfinityIcon className="h-3.5 w-3.5 text-cyan-300 shrink-0" />;
    case 'daily_challenge':
      return <Calendar className="h-3.5 w-3.5 text-amber-300 shrink-0" />;
    case 'proving_grounds':
      return <Crosshair className="h-3.5 w-3.5 text-sky-400 shrink-0" />;
  }
}

export function getUnlockedStartSectors(highestSector: number): number[] {
  const maxReached = Math.max(1, Math.floor(highestSector));
  const set = new Set<number>([1]);
  if (maxReached >= 2 && maxReached < 4) {
    set.add(maxReached);
  }
  for (const milestone of [4, 7, 10, 13, 16, 19]) {
    if (milestone <= maxReached) set.add(milestone);
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function TitleMenu({
  profile,
  selectedMode,
  selectedDifficulty,
  versusBots,
  startSector,
  selectedBiome,
  selectedMutators,
  onSelectMode,
  onSelectDifficulty,
  onToggleVersusBot,
  onSelectStartSector,
  onSelectBiome,
  onToggleMutator,
  onClaimContract,
  onClaimWeekly,
  onClaimStreak,
  onRenamePlayer,
  onSelectSecondaryWeapon,
  onStartGame,
  onOpenGarage,
  onOpenStats,
  onOpenLeaderboard,
  onOpenSquads,
  onOpenCodex,
  onOpenSettings,
  onOpenTutorial,
}: TitleMenuProps) {
  const [liveSquad, setLiveSquad] = useState<SquadDetails | null>(null);
  const [activeDrawer, setActiveDrawer] = useState<DockDrawer>('none');
  const [modesOpen, setModesOpen] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftCallsign, setDraftCallsign] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.();
      } else {
        await document.documentElement.requestFullscreen?.();
      }
    } catch {
      // Ignore browsers blocking programmatic fullscreen
    }
  };

  const toggleDrawer = (drawer: DockDrawer) => {
    setActiveDrawer((prev) => (prev === drawer ? 'none' : drawer));
  };

  const p1 = profile.players[0];
  const p1Callsign = p1?.callsign || 'PILOTO-1';
  const activeSynergy = p1 ? getChassisTurretSynergy(p1.chassis, p1.turret) : null;
  const secondaryMeta = SECONDARY_WEAPONS[profile.secondaryWeapon ?? 'missile'];
  const activeModeMeta = MODES.find((m) => m.id === selectedMode) ?? MODES[0];
  const activeDiffMeta = DIFFICULTY_META[selectedDifficulty];
  const activeBattlefieldMeta = BATTLEFIELDS.find((bf) => bf.id === selectedBiome) ?? BATTLEFIELDS[0];
  const biomePalette = BIOME_UI_PALETTES[selectedBiome] ?? BIOME_UI_PALETTES['auto'];

  const activeCount =
    selectedMode === '1p_campaign' ||
    selectedMode === 'conquest' ||
    selectedMode === 'time_attack' ||
    selectedMode === 'boss_rush' ||
    selectedMode === 'survival' ||
    selectedMode === 'daily_challenge' ||
    selectedMode === 'proving_grounds'
      ? 1
      : selectedMode === '2p_coop'
        ? 2
        : 4;
  const activePlayers = profile.players.slice(0, activeCount);

  let affordableUpgrades = 0;
  for (const player of activePlayers) {
    for (const u of UPGRADE_SHORT) {
      const lvl = player.upgrades[u.key];
      if (lvl < 5 && UPGRADE_META[u.key].costs[lvl] <= profile.scrap) {
        affordableUpgrades++;
      }
    }
  }

  useEffect(() => {
    let cancelled = false;
    if (!profile.memberId || !profile.squad) {
      setLiveSquad(null);
      return;
    }
    fetchMySquad(profile.memberId, p1Callsign)
      .then((sq) => {
        if (!cancelled) setLiveSquad(sq);
      })
      .catch(() => {
        // Ignore offline errors
      });
    return () => {
      cancelled = true;
    };
  }, [profile.memberId, profile.squad?.id, profile.squad?.emblemColor, p1Callsign]);

  const supportsSectorSelect =
    selectedMode === '1p_campaign' ||
    selectedMode === 'conquest' ||
    selectedMode === '2p_coop' ||
    selectedMode === '4p_coop';
  const unlockedSectors = getUnlockedStartSectors(profile.stats.highestSector);

  // Challenges & daily streak counts
  const todayKey = getTodayDateKey();
  const dailyDefs = generateDailyContracts(todayKey);
  const dailyState =
    profile.dailyContracts?.dateKey === todayKey
      ? profile.dailyContracts
      : { dateKey: todayKey, progress: {}, claimed: [] };
  const dailyClaimable = dailyDefs.filter(
    (c) => (dailyState.progress[c.id] ?? 0) >= c.target && !dailyState.claimed.includes(c.id)
  ).length;

  const weekKey = getCurrentWeekKey();
  const weeklyDefs = generateWeeklyChallenges(weekKey);
  const weeklyState =
    profile.weeklyChallenges?.weekKey === weekKey
      ? profile.weeklyChallenges
      : { weekKey, progress: {}, claimed: [] };
  const weeklyClaimable = weeklyDefs.filter(
    (c) => (weeklyState.progress[c.id] ?? 0) >= c.target && !weeklyState.claimed.includes(c.id)
  ).length;

  const streakState = computeLoginStreak(profile.loginStreak, todayKey);
  const streakClaimedToday = streakState.claimedDateKey === todayKey;
  const streakBonus = getStreakRewardScrap(streakState.streak);
  const totalRewardsPending = dailyClaimable + weeklyClaimable + (streakClaimedToday ? 0 : 1);

  const mutBonusPct = MUTATORS.reduce(
    (sum, m) => (selectedMutators.includes(m.id) ? sum + m.rewardPct : sum),
    0
  );

  // Compute crisp Hangar Hero stat bars from live chassis + turret + upgrades
  const cSpec = CHASSIS_SPECS[p1.chassis];
  const tSpec = TURRET_SPECS[p1.turret];
  const armorBonus = p1.upgrades.armor * 25;
  const damageBonus = p1.upgrades.cannon * 8;
  const speedBonus = p1.upgrades.thruster * 14;
  const rateBonus = Math.round(p1.upgrades.ricochet * 12);

  const statRows = [
    {
      label: 'Blindaje',
      base: Math.round(cSpec.hp),
      bonus: armorBonus,
      pct: Math.min(100, Math.round(((cSpec.hp + armorBonus) / 280) * 100)),
      barClass: armorBonus > 0 ? 'bg-gradient-to-r from-emerald-500 to-teal-300' : 'bg-gradient-to-r from-orange-500 to-amber-400',
      deltaClass: armorBonus > 0 ? 'text-emerald-300' : 'text-orange-400',
    },
    {
      label: 'Daño',
      base: Math.round(tSpec.damage),
      bonus: damageBonus,
      pct: Math.min(100, Math.round(((tSpec.damage + damageBonus) / 110) * 100)),
      barClass: damageBonus > 0 ? 'bg-gradient-to-r from-cyan-400 to-emerald-400' : 'bg-gradient-to-r from-rose-500 to-orange-400',
      deltaClass: damageBonus > 0 ? 'text-emerald-300' : 'text-rose-400',
    },
    {
      label: 'Velocidad',
      base: Math.round(cSpec.speed),
      bonus: speedBonus,
      pct: Math.min(100, Math.round(((cSpec.speed + speedBonus) / 260) * 100)),
      barClass: 'bg-gradient-to-r from-emerald-500 to-lime-300',
      deltaClass: 'text-emerald-300',
    },
    {
      label: 'Cadencia',
      base: Math.round(tSpec.fireRate * 60),
      bonus: rateBonus,
      pct: Math.min(100, Math.round(((tSpec.fireRate * 60 + rateBonus) / 480) * 100)),
      barClass: 'bg-gradient-to-r from-teal-400 to-emerald-300',
      deltaClass: 'text-emerald-300',
    },
  ];

  const p1Bindings = p1.bindings;
  const moveKeys =
    p1.controlScheme === 'gamepad'
      ? `Stick Izq (Mando ${p1.gamepadIndex + 1})`
      : `${formatKeyCode(p1Bindings.up)}${formatKeyCode(p1Bindings.left)}${formatKeyCode(p1Bindings.down)}${formatKeyCode(p1Bindings.right)}`;
  const jumpKey =
    p1.controlScheme === 'gamepad' ? 'B/RB' : formatKeyCode(p1Bindings.jump);
  const shootKey =
    p1.controlScheme === 'gamepad'
      ? 'RT'
      : p1.controlScheme === 'keyboard_mouse'
        ? `Ratón/${formatKeyCode(p1Bindings.shoot)}`
        : formatKeyCode(p1Bindings.shoot);

  const commitRename = () => {
    onRenamePlayer(0, draftCallsign);
    setEditingName(false);
  };

  return (
    <div className="relative h-dvh w-screen overflow-x-hidden overflow-y-auto bg-[#051f28] text-slate-100 select-none flex flex-col">
      {/* 1. Full-Viewport Live 3D Hangar Centerpiece */}
      <div className="absolute inset-0 z-0">
        <TankPreview3D
          chassis={p1.chassis}
          turret={p1.turret}
          topTurret={p1.topTurret ?? 'none'}
          camo={p1.camo}
          skin={p1.skin}
          decal={p1.decal ?? 'none'}
          badgeColor={PLAYER_COLORS[0]}
          width={1280}
          height={720}
          fullBleed
          hangarStage
          interactive
          prestigeLevel={profile.prestigeLevel ?? 0}
        />
      </div>

      {/* Subtle atmospheric cyan-teal edge vignette & HUD depth accents (pointer-events-none so 3D drag works freely) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_62%_58%_at_50%_52%,transparent_38%,rgba(3,17,24,0.68)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 z-[1] bg-gradient-to-b from-[#041820]/90 via-[#041820]/45 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 z-[1] bg-gradient-to-t from-[#031319]/95 via-[#031319]/50 to-transparent"
      />

      {/* 2. Top Tactical Chamfered HUD Bar */}
      <header className="relative z-20 flex items-start justify-between gap-2 px-3 sm:px-5 pt-2.5 pointer-events-none">
        {/* Left icon buttons + sector fuel pips */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => onOpenSettings('general')}
            aria-label="Configuración"
            title="Configuración"
            className="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center bg-[#062a35]/80 hover:bg-[#0b3e4d] border border-cyan-400/55 text-cyan-200 transition-colors shadow-[0_0_12px_rgba(34,211,238,0.18)]"
          >
            <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
          <button
            type="button"
            onClick={onOpenTutorial}
            aria-label="Tutorial"
            title="Tutorial Z-Jump"
            className="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center bg-[#062a35]/80 hover:bg-[#0b3e4d] border border-cyan-400/55 text-cyan-200 transition-colors shadow-[0_0_12px_rgba(34,211,238,0.18)]"
          >
            <GraduationCap className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            className="hidden sm:flex h-10 w-10 items-center justify-center bg-[#062a35]/80 hover:bg-[#0b3e4d] border border-cyan-400/55 text-cyan-200 transition-colors"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>

          {/* Compact fuel-style sector/tier pips echoing reference screenshot */}
          <div className="hidden md:flex items-center gap-1.5 pl-2">
            <Fuel className="h-4 w-4 text-cyan-300/90" />
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((pip) => {
                const filled = pip <= Math.min(5, profile.stats.highestSector);
                return (
                  <span
                    key={pip}
                    className={`h-2.5 w-3.5 skew-x-[-18deg] border ${
                      filled
                        ? 'bg-cyan-300 border-cyan-200 shadow-[0_0_8px_rgba(103,232,249,0.7)]'
                        : 'bg-[#06222b]/80 border-cyan-500/35'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Center Chamfered Armored Nameplate Crest (with orange diagonal accent strips!) */}
        <div className="pointer-events-auto flex items-center gap-3">
          <div
            className="relative px-5 sm:px-9 py-1.5 sm:py-2 bg-[#06242e]/90 border-b-2 border-cyan-300 shadow-[0_6px_22px_rgba(3,24,33,0.85)] text-center"
            style={{
              clipPath: 'polygon(0 0, 100% 0, 88% 100%, 12% 100%)',
            }}
          >
            {/* Orange flank glow accents matching the reference crest */}
            <span
              aria-hidden="true"
              className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-orange-500 to-amber-300"
            />
            <span
              aria-hidden="true"
              className="absolute right-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-orange-500 to-amber-300"
            />

            <div className="text-[9px] sm:text-[10px] font-bold tracking-[0.26em] text-cyan-300/90 uppercase">
              IRON BASTION 16
            </div>

            {editingName ? (
              <div className="flex items-center justify-center gap-1 mt-0.5">
                <input
                  type="text"
                  autoFocus
                  maxLength={14}
                  aria-label="Nombre de piloto"
                  value={draftCallsign}
                  onChange={(e) =>
                    setDraftCallsign(e.target.value.toUpperCase().replace(/[^A-Z0-9_\- ]/g, ''))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitRename();
                    } else if (e.key === 'Escape') {
                      setEditingName(false);
                    }
                  }}
                  onBlur={commitRename}
                  className="w-28 bg-slate-950/90 border border-cyan-300 px-1.5 py-0.5 text-center text-xs font-bold text-white focus:outline-none"
                />
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={commitRename}
                  className="text-emerald-300 hover:text-emerald-200"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDraftCallsign(p1Callsign);
                  setEditingName(true);
                }}
                className="group inline-flex items-center gap-1.5 text-sm sm:text-base font-extrabold tracking-wide text-white hover:text-cyan-200 transition-colors"
                title="Cambiar indicativo"
              >
                <span>
                  {profile.squad ? `[${profile.squad.tag}] ` : ''}
                  {p1Callsign}
                </span>
                <Pencil className="h-3 w-3 text-cyan-300/60 group-hover:text-cyan-200" />
              </button>
            )}

            <div className="text-[10px] font-semibold text-cyan-100/80 leading-tight">
              {cSpec.name} · {tSpec.name}
            </div>
          </div>

          {/* Achievement/Rank Progress Bar beside crest */}
          <div className="hidden lg:flex items-center gap-2 bg-[#06242e]/80 border border-cyan-400/40 px-3 py-1.5">
            <span className="font-tabular text-base font-black text-white">
              S{profile.stats.highestSector}
            </span>
            <div className="w-20">
              <div className="text-[9px] text-cyan-200/80 leading-none mb-1 flex justify-between">
                <span>LOGROS</span>
                <span className="font-tabular">{profile.unlockedAchievements.length}/10</span>
              </div>
              <div className="h-1.5 w-full bg-[#041820] overflow-hidden border border-cyan-500/35">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-300"
                  style={{ width: `${Math.min(100, profile.unlockedAchievements.length * 10)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Currency & Quick Garage + Button */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          <div className="text-right leading-tight">
            <button
              type="button"
              onClick={onOpenStats}
              className="flex items-center justify-end gap-1.5 text-xs sm:text-sm font-tabular font-bold text-amber-300 hover:text-amber-200"
            >
              <span>{profile.stats.bestScore.toLocaleString('es-ES')}</span>
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
            </button>
            <button
              type="button"
              onClick={onOpenGarage}
              className="flex items-center justify-end gap-1.5 text-xs sm:text-sm font-tabular font-bold text-cyan-100 hover:text-white"
            >
              <span>{profile.scrap.toLocaleString('es-ES')}</span>
              <Wrench className="h-3.5 w-3.5 text-cyan-300" />
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenGarage}
            aria-label="Abrir Garaje y Mejoras"
            title={`Garaje (${affordableUpgrades} mejoras disponibles)`}
            className="relative h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-slate-950 font-black border border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.5)] transition-all"
          >
            <Plus className="h-5 w-5 stroke-[3]" />
            {affordableUpgrades > 0 && (
              <span className="absolute -bottom-1.5 -left-1.5 px-1 bg-amber-400 text-slate-950 font-tabular text-[9px] font-black leading-tight border border-slate-950">
                {affordableUpgrades}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* 3. Open Full-Screen Hangar HUD Overlay (Left Stat Bars + Right Deploy Card) */}
      <main className="relative z-10 flex-1 flex flex-col justify-between px-4 sm:px-7 py-3 pointer-events-none">
        <div className="flex-1 flex items-center justify-between gap-4">
          {/* Left Floating Tank Telemetry Bars (matches reference screenshot!) */}
          <aside className="pointer-events-auto w-44 sm:w-60 space-y-2.5 sm:space-y-3">
            {statRows.map((row) => (
              <div key={row.label}>
                <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm leading-none mb-1">
                  <span className="font-semibold text-cyan-50 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                    {row.label}
                  </span>
                  <span className="font-tabular flex items-baseline gap-1.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                    {row.bonus > 0 && (
                      <span className={`text-[11px] font-bold ${row.deltaClass}`}>
                        +{row.bonus}
                      </span>
                    )}
                    <span className="font-bold text-white text-sm sm:text-base">
                      {row.base + row.bonus}
                    </span>
                  </span>
                </div>
                <div className="h-2 sm:h-2.5 w-full bg-[#041920]/85 border border-cyan-500/35 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${row.barClass}`}
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}

            {/* Subtle inline loadout readout below stat bars */}
            <div className="pt-2 space-y-1 text-[11px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
              {activeSynergy && (
                <div className="font-bold text-amber-300">
                  {activeSynergy.name} · {activeSynergy.bonusLabel}
                </div>
              )}
              <div className="text-cyan-100/85">
                {SKINS.find((s) => s.id === p1.skin)?.name ?? 'Estándar'} · Arma [E]:{' '}
                <strong className="text-rose-300">{secondaryMeta.name}</strong>
              </div>
              <div className="hidden sm:block text-[10px] text-cyan-200/70">
                {moveKeys} mover · {jumpKey} saltar · {shootKey} disparar · Clic der./E sec.
              </div>
            </div>
          </aside>

          {/* Center open viewport stays completely clear so the giant 3D tank dominates & can be dragged 360° */}

          {/* Right Floating Framed Deploy Card (echoing the screenshot's bottom-right emerald CTA panel!) */}
          <div className="pointer-events-auto self-end mb-2 sm:mb-5 w-52 sm:w-64 bg-[#05232d]/85 border-2 border-cyan-400/65 shadow-[0_0_24px_rgba(6,182,212,0.22)] p-3 sm:p-3.5 space-y-2.5">
            <button
              type="button"
              onClick={() => toggleDrawer('mission')}
              className="w-full text-left flex items-center justify-between gap-2 group"
            >
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-cyan-300/85 flex items-center gap-1">
                  {renderModeIcon(selectedMode)}
                  <span className="truncate">{MODE_LABELS[selectedMode]}</span>
                </div>
                <div className="text-xs font-bold text-white truncate mt-0.5 group-hover:text-cyan-200">
                  {activeDiffMeta.name} · {activeBattlefieldMeta.shortLabel}
                  {supportsSectorSelect && startSector > 1 ? ` · S-${startSector}` : ''}
                </div>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-cyan-300 shrink-0 transition-transform ${
                  activeDrawer === 'mission' ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={onStartGame}
              className="w-full py-2.5 sm:py-3 px-3 bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 border border-emerald-200 text-slate-950 font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.5)] transition-all cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current shrink-0" />
              <span className="truncate">
                {selectedMode === 'proving_grounds'
                  ? 'PRÁCTICA LIBRE'
                  : supportsSectorSelect && startSector > 1
                    ? `DESPLEGAR S-${startSector}`
                    : 'DESPLEGAR'}
              </span>
            </button>

            <div className="flex items-center justify-between text-[10px] text-cyan-100/80">
              <span>
                {(profile.prestigeLevel ?? 0) > 0 ? `Prestigio ★P${profile.prestigeLevel}` : 'ENTER para salir'}
              </span>
              {selectedMutators.length > 0 && (
                <span className="font-bold text-amber-300">+{mutBonusPct}% mut.</span>
              )}
            </div>
          </div>
        </div>

        {/* Tiny bottom center hint echoing the reference's crisp centered caption */}
        <div className="pointer-events-none text-center text-[11px] font-semibold tracking-wide text-cyan-100/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] pb-1">
          Arrastra el tanque para girarlo 360° ·{' '}
          <span className="text-orange-400 font-bold">
            {totalRewardsPending > 0 ? `${totalRewardsPending} retos pendientes` : `Racha Día ${streakState.streak}`}
          </span>
        </div>
      </main>

      {/* 4. Slide-up Tactical Drawers (keeps start screen clean until clicked!) */}
      {activeDrawer !== 'none' && (
        <section
          aria-label="Panel táctico desplegable"
          className="relative z-30 mx-2 sm:mx-6 mb-2 bg-[#041d26]/95 border-2 border-cyan-400/65 shadow-[0_-10px_40px_rgba(0,0,0,0.65)] max-h-[min(58dvh,520px)] overflow-y-auto overscroll-contain p-3 sm:p-4"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-cyan-500/30">
            <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-cyan-200">
              {activeDrawer === 'mission' && 'Configuración de Misión'}
              {activeDrawer === 'arsenal' && 'Arsenal Secundario, Subsistemas y Mutadores'}
              {activeDrawer === 'challenges' && 'Racha Diaria, Contratos y Retos Semanales'}
              {activeDrawer === 'command' && 'Centro de Comando'}
            </h2>
            <button
              type="button"
              onClick={() => setActiveDrawer('none')}
              className="p-1 text-cyan-300 hover:text-white"
              aria-label="Cerrar panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {activeDrawer === 'mission' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-cyan-200">Modo de juego</span>
                    <span className="text-[11px] font-tabular text-amber-300">{activeModeMeta.rule}</span>
                  </div>
                  <button
                    type="button"
                    aria-expanded={modesOpen}
                    onClick={() => setModesOpen((o) => !o)}
                    className="w-full p-2.5 bg-[#062834] hover:bg-[#093646] border border-cyan-400/50 text-left flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-white truncate">
                        {renderModeIcon(selectedMode)}
                        <span className="truncate">{MODE_LABELS[selectedMode]}</span>
                      </div>
                      <div className="text-[11px] text-cyan-100/70 truncate mt-0.5">{activeModeMeta.desc}</div>
                    </div>
                    <ChevronDown
                      className={`h-4 w-4 text-cyan-300 shrink-0 transition-transform ${modesOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {modesOpen && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
                      {MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            onSelectMode(m.id);
                            setModesOpen(false);
                          }}
                          className={`p-2 text-left border text-xs ${
                            selectedMode === m.id
                              ? 'bg-[#0b4052] border-cyan-300 text-white'
                              : 'bg-[#05212b] hover:bg-[#08303e] border-cyan-500/30 text-cyan-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 font-bold">
                            <span className="flex items-center gap-1.5 truncate">
                              {renderModeIcon(m.id)}
                              <span className="truncate">{MODE_LABELS[m.id]}</span>
                            </span>
                          </div>
                          <div className="text-[10px] text-amber-300 mt-0.5">{m.rule}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {selectedMode !== 'proving_grounds' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-cyan-200">Dificultad</span>
                      <span className="text-[11px] text-cyan-100/70">{activeDiffMeta.badgeText}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['cadet', 'veteran', 'elite'] as Difficulty[]).map((d) => {
                        const meta = DIFFICULTY_META[d];
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => onSelectDifficulty(d)}
                            className={`px-2 py-2 border text-center ${
                              selectedDifficulty === d
                                ? 'bg-[#0b4052] border-cyan-300 text-white'
                                : 'bg-[#05212b] hover:bg-[#08303e] border-cyan-500/30 text-cyan-100'
                            }`}
                          >
                            <div className="text-xs font-bold">{meta.name}</div>
                            <div className="text-[10px] font-tabular text-amber-300">
                              x{meta.scoreMult.toFixed(2).replace(/\.00$/, '.0')} Pts
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {supportsSectorSelect && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-cyan-200">Sector inicial</span>
                      <span className="text-[11px] font-tabular text-cyan-300">Sector {startSector}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {unlockedSectors.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => onSelectStartSector(sec)}
                          className={`px-2.5 py-1 border text-xs font-tabular font-bold ${
                            startSector === sec
                              ? 'bg-cyan-500/25 border-cyan-300 text-white'
                              : 'bg-[#05212b] hover:bg-[#08303e] border-cyan-500/30 text-cyan-100'
                          }`}
                        >
                          S-{sec}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-cyan-200">Campo de batalla</span>
                    <span className={`text-[11px] font-semibold ${biomePalette.accentText}`}>
                      {activeBattlefieldMeta.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {BATTLEFIELDS.map((bf) => {
                      const active = selectedBiome === bf.id;
                      const pal = BIOME_UI_PALETTES[bf.id];
                      return (
                        <button
                          key={bf.id}
                          type="button"
                          onClick={() => onSelectBiome(bf.id)}
                          title={`${bf.label} · ${bf.tagline}`}
                          className={`p-1.5 border flex flex-col items-center gap-1 text-center ${
                            active
                              ? `bg-[#0a3b4b] ${pal.border} text-white`
                              : 'bg-[#05212b] hover:bg-[#08303e] border-cyan-500/25 text-cyan-100'
                          }`}
                        >
                          <BiomeEmblem biome={bf.id} className="h-7 w-7" />
                          <span className="text-[10px] font-semibold truncate w-full">{bf.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeCount > 1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    {activePlayers.slice(1).map((p, offset) => {
                      const idx = offset + 1;
                      const isBot =
                        (selectedMode === '4p_versus' || selectedMode === '4p_koth') && versusBots[idx];
                      return (
                        <div
                          key={p.id}
                          className="bg-[#062834] border border-cyan-500/35 p-2 flex items-center gap-2"
                        >
                          <TankPreviewCanvas
                            chassis={p.chassis}
                            turret={p.turret}
                            camo={p.camo}
                            skin={p.skin}
                            badgeColor={PLAYER_COLORS[idx]}
                            width={56}
                            height={42}
                            scale={1.25}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className="text-[11px] font-bold truncate"
                                style={{ color: PLAYER_COLORS[idx] }}
                              >
                                P{idx + 1} · {isBot ? `BOT-${idx + 1}` : p.callsign}
                              </span>
                              {(selectedMode === '4p_versus' || selectedMode === '4p_koth') && (
                                <button
                                  type="button"
                                  onClick={() => onToggleVersusBot(idx)}
                                  className="text-[10px] text-cyan-300 hover:underline shrink-0"
                                >
                                  {isBot ? 'Humano' : 'Bot'}
                                </button>
                              )}
                            </div>
                            <div className="text-[10px] text-cyan-100/70 truncate">
                              {CHASSIS_SPECS[p.chassis].name} · {TURRET_SPECS[p.turret].name}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeDrawer === 'arsenal' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-cyan-200">Arma Secundaria (Clic der. / E)</span>
                    <span className="text-rose-300 font-semibold">
                      {secondaryMeta.name} ({secondaryMeta.maxAmmo})
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SECONDARY_ORDER.map((kind) => {
                      const meta = SECONDARY_WEAPONS[kind];
                      const active = (profile.secondaryWeapon ?? 'missile') === kind;
                      const shortLabel =
                        kind === 'missile'
                          ? 'Misil'
                          : kind === 'emp'
                            ? 'PEM'
                            : kind === 'mines'
                              ? 'Minas'
                              : kind === 'napalm'
                                ? 'Napalm'
                                : kind === 'rail_salvo'
                                  ? 'Salva'
                                  : 'Crio';
                      return (
                        <button
                          key={kind}
                          type="button"
                          title={`${meta.name}: ${meta.desc}`}
                          onClick={() => onSelectSecondaryWeapon?.(kind)}
                          className={`px-2 py-2 border text-xs font-bold ${
                            active
                              ? 'bg-rose-500/30 border-rose-300 text-white'
                              : 'bg-[#05212b] hover:bg-[#08303e] border-cyan-500/30 text-cyan-100'
                          }`}
                        >
                          {shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-[#062834] border border-cyan-500/30 p-3 space-y-2">
                  <div className="text-xs font-bold text-cyan-100">Subsistemas P1</div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {UPGRADE_SHORT.map((u) => {
                      const lvl = p1.upgrades[u.key];
                      return (
                        <div key={u.key} title={`${UPGRADE_META[u.key].name}: Nv.${lvl}/5`}>
                          <div className="text-[10px] font-tabular text-cyan-200 mb-1">
                            {u.label} {lvl}
                          </div>
                          <div className="flex gap-0.5">
                            {[1, 2, 3, 4, 5].map((step) => (
                              <span
                                key={step}
                                className={`h-1.5 flex-1 ${
                                  step <= lvl ? 'bg-cyan-300' : 'bg-[#04161c]'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-cyan-200">Mutadores de Riesgo</span>
                  <span className="font-tabular font-bold text-amber-300">Bonus: +{mutBonusPct}% Pts/Chatarra</span>
                </div>
                {selectedMode === 'proving_grounds' ? (
                  <div className="bg-[#062834] border border-cyan-500/30 p-3 text-xs text-cyan-100/80">
                    Los mutadores se desactivan en el Campo de Pruebas.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {MUTATORS.map((mut) => {
                      const active = selectedMutators.includes(mut.id);
                      return (
                        <button
                          key={mut.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onToggleMutator(mut.id)}
                          className={`p-2 border text-left ${
                            active
                              ? 'border-amber-400 bg-amber-950/35 text-amber-200'
                              : 'bg-[#05212b] hover:bg-[#08303e] border-cyan-500/25 text-cyan-100'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 text-xs font-bold">
                            <span className="flex items-center gap-1 truncate">
                              {active && <Check className="h-3 w-3 shrink-0" />}
                              <span className="truncate">{mut.name}</span>
                            </span>
                            <span className="font-tabular text-[10px] text-amber-300 shrink-0">
                              +{mut.rewardPct}%
                            </span>
                          </div>
                          <div className="text-[10px] text-cyan-100/70 leading-snug mt-0.5">{mut.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeDrawer === 'challenges' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-4 bg-[#062834] border border-cyan-500/35 p-3 flex flex-col justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CalendarCheck
                    className={`h-6 w-6 shrink-0 ${streakClaimedToday ? 'text-slate-400' : 'text-amber-400'}`}
                  />
                  <div>
                    <div className="text-sm font-bold text-white">Racha diaria · Día {streakState.streak}</div>
                    <div className="text-xs text-cyan-100/75">
                      {streakClaimedToday ? 'Bonus cobrado hoy' : `Recompensa: +${streakBonus} chatarra`}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={streakClaimedToday}
                  onClick={onClaimStreak}
                  className={`py-2 px-3 border text-xs font-bold ${
                    streakClaimedToday
                      ? 'bg-slate-900 border-slate-700 text-slate-500'
                      : 'bg-amber-400 hover:bg-amber-300 border-amber-200 text-slate-950'
                  }`}
                >
                  {streakClaimedToday ? 'Cobrado' : `Reclamar +${streakBonus}`}
                </button>
              </div>

              <div className="lg:col-span-4 space-y-1.5">
                <div className="text-xs font-bold text-emerald-300">Contratos Diarios</div>
                {dailyDefs.map((c) => {
                  const prog = Math.min(c.target, dailyState.progress[c.id] ?? 0);
                  const isClaimed = dailyState.claimed.includes(c.id);
                  const canClaim = prog >= c.target && !isClaimed;
                  return (
                    <div
                      key={c.id}
                      className="bg-[#05212b] border border-cyan-500/30 p-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{c.title}</div>
                        <div className="text-[10px] font-tabular text-amber-300">
                          {prog}/{c.target} · +{c.rewardScrap}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canClaim}
                        onClick={() => onClaimContract(c.id, c.rewardScrap)}
                        className={`px-2 py-1 border text-[10px] font-bold shrink-0 ${
                          canClaim
                            ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                            : 'bg-slate-900 border-slate-700 text-slate-500'
                        }`}
                      >
                        {isClaimed ? 'Listo' : canClaim ? 'Cobrar' : 'En curso'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-4 space-y-1.5">
                <div className="text-xs font-bold text-cyan-300">Retos Semanales</div>
                {weeklyDefs.map((w) => {
                  const prog = Math.min(w.target, weeklyState.progress[w.id] ?? 0);
                  const isClaimed = weeklyState.claimed.includes(w.id);
                  const canClaim = prog >= w.target && !isClaimed;
                  return (
                    <div
                      key={w.id}
                      className="bg-[#05212b] border border-cyan-500/30 p-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{w.title}</div>
                        <div className="text-[10px] font-tabular text-amber-300">
                          {prog}/{w.target} · +{w.rewardScrap}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canClaim}
                        onClick={() => onClaimWeekly(w.id, w.rewardScrap)}
                        className={`px-2 py-1 border text-[10px] font-bold shrink-0 ${
                          canClaim
                            ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                            : 'bg-slate-900 border-slate-700 text-slate-500'
                        }`}
                      >
                        {isClaimed ? 'Listo' : canClaim ? 'Cobrar' : 'En curso'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeDrawer === 'command' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={onOpenStats}
                className="p-3 bg-[#062834] hover:bg-[#0a3c4e] border border-cyan-500/40 text-left flex items-center gap-3"
              >
                <Award className="h-6 w-6 text-emerald-300 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-white">Estadísticas</div>
                  <div className="text-[11px] text-cyan-100/70">Logros: {profile.unlockedAchievements.length}/10</div>
                </div>
              </button>
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="p-3 bg-[#062834] hover:bg-[#0a3c4e] border border-cyan-500/40 text-left flex items-center gap-3"
              >
                <Trophy className="h-6 w-6 text-amber-300 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-white">Clasificación</div>
                  <div className="text-[11px] text-cyan-100/70">Récord: {profile.stats.bestScore.toLocaleString('es-ES')}</div>
                </div>
              </button>
              <button
                type="button"
                onClick={onOpenSquads}
                className="p-3 bg-[#062834] hover:bg-[#0a3c4e] border border-cyan-500/40 text-left flex items-center gap-3"
              >
                <Users className="h-6 w-6 text-sky-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">
                    {profile.squad ? `Escuadrón [${profile.squad.tag}]` : 'Escuadrones'}
                  </div>
                  <div className="text-[11px] text-cyan-100/70 truncate">
                    {liveSquad ? `Rango #${liveSquad.rank ?? '-'} · ${liveSquad.memberCount} pilotos` : 'Únete o crea un clan'}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={onOpenCodex}
                className="p-3 bg-[#062834] hover:bg-[#0a3c4e] border border-cyan-500/40 text-left flex items-center gap-3"
              >
                <BookOpen className="h-6 w-6 text-amber-200 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-white">Códice Táctico</div>
                  <div className="text-[11px] text-cyan-100/70">Jefes, enemigos y biomas</div>
                </div>
              </button>
            </div>
          )}
        </section>
      )}

      {/* 5. Bottom 5-Tab Chamfered Horizontal Dock (echoing GUN | TOWER | ARMOR | ENGINE | CHASSIS!) */}
      <nav
        aria-label="Menú inferior del hangar"
        className="relative z-20 grid grid-cols-5 border-t border-cyan-400/50 bg-[#041d26]/92"
      >
        {[
          {
            id: 'mission' as const,
            label: 'MISIÓN',
            icon: <Shield className="h-4 w-4 sm:h-5 sm:w-5" />,
            active: activeDrawer === 'mission',
            onClick: () => toggleDrawer('mission'),
            badge: supportsSectorSelect && startSector > 1 ? `S${startSector}` : '',
          },
          {
            id: 'garage' as const,
            label: 'GARAJE',
            icon: <Wrench className="h-4 w-4 sm:h-5 sm:w-5" />,
            active: false,
            onClick: onOpenGarage,
            badge: affordableUpgrades > 0 ? String(affordableUpgrades) : '',
          },
          {
            id: 'arsenal' as const,
            label: 'ARSENAL',
            icon: <Flame className="h-4 w-4 sm:h-5 sm:w-5" />,
            active: activeDrawer === 'arsenal',
            onClick: () => toggleDrawer('arsenal'),
            badge: selectedMutators.length > 0 ? String(selectedMutators.length) : '',
          },
          {
            id: 'challenges' as const,
            label: 'RETOS',
            icon: <ClipboardCheck className="h-4 w-4 sm:h-5 sm:w-5" />,
            active: activeDrawer === 'challenges',
            onClick: () => toggleDrawer('challenges'),
            badge: totalRewardsPending > 0 ? String(totalRewardsPending) : '',
          },
          {
            id: 'command' as const,
            label: 'COMANDO',
            icon: <Trophy className="h-4 w-4 sm:h-5 sm:w-5" />,
            active: activeDrawer === 'command',
            onClick: () => toggleDrawer('command'),
            badge: '',
          },
        ].map((tab, idx) => (
          <button
            key={tab.id}
            type="button"
            onClick={tab.onClick}
            className={`relative py-2.5 sm:py-3.5 px-1 sm:px-3 flex items-center justify-center gap-1.5 sm:gap-2.5 text-[10px] sm:text-xs font-extrabold tracking-widest transition-colors cursor-pointer ${
              idx > 0 ? 'border-l border-cyan-500/35' : ''
            } ${
              tab.active
                ? 'bg-gradient-to-b from-cyan-400/25 to-[#063240]/95 text-white border-t-2 border-t-cyan-200 shadow-[inset_0_8px_18px_rgba(34,211,238,0.22)]'
                : 'text-cyan-100/80 hover:text-white hover:bg-[#072c38]/90'
            }`}
          >
            <span className={tab.active ? 'text-cyan-200' : 'text-cyan-300/80'}>{tab.icon}</span>
            <span>{tab.label}</span>
            {tab.badge && (
              <span className="px-1 py-0.5 bg-amber-400 text-slate-950 font-tabular text-[9px] font-black leading-none">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}
