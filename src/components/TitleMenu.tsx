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
  GraduationCap,
  Infinity as InfinityIcon,
  MapPin,
  Maximize2,
  Minimize2,
  Pencil,
  Play,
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
  SquadDetails,
  UpgradeKey,
  UserProfile,
} from '../types/game';
import { BiomeEmblem } from './BiomeEmblem';
import { MenuBackdropCanvas } from './MenuBackdropCanvas';
import { TankPreviewCanvas } from './TankPreviewCanvas';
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
  onStartGame: () => void;
  onOpenGarage: () => void;
  onOpenStats: () => void;
  onOpenLeaderboard: () => void;
  onOpenSquads: () => void;
  onOpenCodex: () => void;
  onOpenSettings: (tab?: 'general' | 'hud' | 'controls') => void;
  onOpenTutorial: () => void;
}

const BATTLEFIELDS: {
  id: BiomeId | 'auto';
  label: string;
  shortLabel: string;
  tagline: string;
  isNew?: boolean;
}[] = [
  { id: 'auto', label: 'Rotación', shortLabel: 'Rotación', tagline: '9 biomas · Clima' },
  {
    id: 'coast',
    label: 'Costa Naval',
    shortLabel: 'Costa',
    tagline: 'Playa, faro y muelles',
    isNew: true,
  },
  {
    id: 'glacier',
    label: 'Glaciar Alpino',
    shortLabel: 'Glaciar',
    tagline: 'Hielo vivo y cristales',
    isNew: true,
  },
  {
    id: 'highway',
    label: 'Carretera Desértica',
    shortLabel: 'Carretera',
    tagline: 'Cañón y asfalto',
  },
  {
    id: 'forest',
    label: 'Sendero del Bosque',
    shortLabel: 'Bosque',
    tagline: 'Pinos y riberas',
  },
  { id: 'asphalt', label: 'Asfalto', shortLabel: 'Asfalto', tagline: 'Urbano nocturno' },
  { id: 'desert', label: 'Desierto', shortLabel: 'Desierto', tagline: 'Dunas y ruinas' },
  { id: 'foundry', label: 'Fundición', shortLabel: 'Fundición', tagline: 'Magma y forja' },
  {
    id: 'volcano',
    label: 'Caldera Volcánica',
    shortLabel: 'Volcán',
    tagline: 'Lava y ceniza',
    isNew: true,
  },
  { id: 'citadel', label: 'Ciudadela', shortLabel: 'Ciudadela', tagline: 'Núcleo plasma' },
];

const MODES: { id: GameMode; rule: string; desc: string }[] = [
  {
    id: '1p_campaign',
    rule: 'Jefes c/3 sec.',
    desc: 'Mega-sectores abiertos conectados con jefes cada 3 rondas.',
  },
  {
    id: 'conquest',
    rule: '3 Bases · Abierto',
    desc: 'Conquista Base Alfa, Bravo y Charlie en mega-sectores vivos con patrullas.',
  },
  {
    id: '2p_coop',
    rule: 'Rescate Co-op',
    desc: '2 jugadores locales con rescate cooperativo al caer.',
  },
  {
    id: '4p_coop',
    rule: '4P Local',
    desc: 'Escuadrón de 4 jugadores locales en la misma pantalla.',
  },
  {
    id: '4p_versus',
    rule: 'Mejor de 3',
    desc: 'Todos contra todos al mejor de 3 rondas tácticas.',
  },
  {
    id: '4p_koth',
    rule: 'Control 100%',
    desc: 'Domina la colina central con reaparición rápida hasta llegar al 100%.',
  },
  {
    id: 'time_attack',
    rule: '90s · Combo x10',
    desc: '90 segundos de oleadas infinitas con multiplicador por rachas.',
  },
  {
    id: 'boss_rush',
    rule: '4 Jefes seguidos',
    desc: 'Enfrenta a MK-3, MK-6, MK-9 y MK-12 sin descanso ni oleadas previas.',
  },
  {
    id: 'survival',
    rule: 'Jefe c/5 oleadas',
    desc: 'Oleadas infinitas progresivas con acorazados cada 5 rondas.',
  },
  {
    id: 'daily_challenge',
    rule: 'Semilla diaria',
    desc: 'Mapa, bioma y mutador fijo de hoy con bonus diario de chatarra.',
  },
  {
    id: 'proving_grounds',
    rule: 'Práctica libre',
    desc: 'Campo de práctica con dianas y cajas regenerables.',
  },
];

const UPGRADE_SHORT: { key: UpgradeKey; label: string }[] = [
  { key: 'armor', label: 'BL' },
  { key: 'thruster', label: 'PR' },
  { key: 'cannon', label: 'CA' },
  { key: 'ricochet', label: 'RB' },
  { key: 'shieldMagnet', label: 'ES' },
];

function renderModeIcon(mode: GameMode) {
  switch (mode) {
    case '1p_campaign':
      return <Shield className="h-3.5 w-3.5 text-amber-400 shrink-0" />;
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
      return <InfinityIcon className="h-3.5 w-3.5 text-violet-400 shrink-0" />;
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
  const [modesOpen, setModesOpen] = useState(false);
  const [difficultyOpen, setDifficultyOpen] = useState(false);
  const [battlefieldsOpen, setBattlefieldsOpen] = useState(false);
  const [mutatorsOpen, setMutatorsOpen] = useState(false);
  const [contractsOpen, setContractsOpen] = useState(false);
  const [weeklyOpen, setWeeklyOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<{
    slot: number;
    source: 'header' | 'card';
  } | null>(null);
  const [draftCallsign, setDraftCallsign] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.();
      } else {
        const rootEl = document.documentElement;
        await rootEl.requestFullscreen?.();
      }
    } catch {
      // Browsers may disallow programmatic fullscreen without direct user gesture
    }
  };

  const biomePalette = BIOME_UI_PALETTES[selectedBiome] ?? BIOME_UI_PALETTES['auto'];

  const startRename = (slot: number, source: 'header' | 'card') => {
    const current = profile.players[slot]?.callsign || `PILOTO-${slot + 1}`;
    setDraftCallsign(current);
    setEditingSlot({ slot, source });
  };

  const commitRename = () => {
    if (!editingSlot) return;
    onRenamePlayer(editingSlot.slot, draftCallsign);
    setEditingSlot(null);
  };

  const cancelRename = () => {
    setEditingSlot(null);
  };

  const activeModeMeta = MODES.find((m) => m.id === selectedMode) ?? MODES[0];
  const activeDiffMeta = DIFFICULTY_META[selectedDifficulty];
  const activeBattlefieldMeta =
    BATTLEFIELDS.find((bf) => bf.id === selectedBiome) ?? BATTLEFIELDS[0];
  const activeDiffAccent =
    selectedDifficulty === 'cadet'
      ? 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10'
      : selectedDifficulty === 'elite'
        ? 'text-amber-300 border-amber-500/35 bg-amber-500/10'
        : 'text-sky-300 border-sky-500/35 bg-sky-500/10';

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
  const p1 = profile.players[0];
  const p1Callsign = p1?.callsign || 'PILOTO-1';

  // Count how many upgrades are currently affordable across the active squad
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
        // Ignore offline errors in menu preview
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

  // Dynamic P1 controls summary
  const p1Bindings = p1.bindings;
  const moveKeys =
    p1.controlScheme === 'gamepad'
      ? `Stick Izq (Mando ${p1.gamepadIndex + 1})`
      : `${formatKeyCode(p1Bindings.up)}${formatKeyCode(p1Bindings.left)}${formatKeyCode(p1Bindings.down)}${formatKeyCode(p1Bindings.right)}`;
  const jumpKey =
    p1.controlScheme === 'gamepad' ? 'Botón B/RB' : formatKeyCode(p1Bindings.jump);
  const shootKey =
    p1.controlScheme === 'gamepad'
      ? 'Gatillo RT'
      : p1.controlScheme === 'keyboard_mouse'
        ? `Ratón / ${formatKeyCode(p1Bindings.shoot)}`
        : formatKeyCode(p1Bindings.shoot);

  return (
    <div className="relative min-h-screen bg-[#070B12] text-slate-100 flex flex-col overflow-x-hidden">
      <MenuBackdropCanvas />

      {/* Forged 16-Bit Top Utility Bar */}
      <header className="relative z-10 w-full bg-[#080C14]/95 backdrop-blur-sm border-b border-[#253247]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-nowrap items-center justify-between gap-4">
          <nav
            aria-label="Navegación principal"
            className="nav-scroll-x flex flex-nowrap items-center gap-4 sm:gap-6 overflow-x-auto min-w-0 py-1 text-xs sm:text-sm font-medium text-slate-300"
          >
            <button
              type="button"
              onClick={onOpenGarage}
              className="hover:text-amber-300 hover:underline underline-offset-4 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Wrench className="h-4 w-4 text-amber-400 shrink-0" />
              <span>Garaje</span>
              {affordableUpgrades > 0 && (
                <span
                  title={`${affordableUpgrades} mejoras disponibles`}
                  className="text-[11px] font-tabular font-bold text-amber-300"
                >
                  ({affordableUpgrades})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenStats}
              className="hover:text-amber-300 hover:underline underline-offset-4 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Award className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>Estadísticas</span>
            </button>

            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="hover:text-amber-300 hover:underline underline-offset-4 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Trophy className="h-4 w-4 text-amber-400 shrink-0" />
              <span>Clasificación</span>
            </button>

            <button
              type="button"
              onClick={onOpenSquads}
              className="hover:text-sky-300 hover:underline underline-offset-4 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Users className="h-4 w-4 text-sky-400 shrink-0" />
              <span>Escuadrones{profile.squad ? ` [${profile.squad.tag}]` : ''}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCodex}
              className="hover:text-amber-300 hover:underline underline-offset-4 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-4 w-4 text-amber-300 shrink-0" />
              <span>Códice</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="hover:text-sky-300 hover:underline underline-offset-4 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-4 w-4 text-sky-400 shrink-0" />
                  <span>Ventana</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-4 w-4 text-sky-400 shrink-0" />
                  <span>Pantalla Completa</span>
                </>
              )}
            </button>
          </nav>

          {/* Pilot Callsign & Scrap Armor Readout */}
          <div
            className={`bastion-subpanel px-3 py-1.5 text-xs flex items-center gap-2.5 whitespace-nowrap shrink-0 ${
              (profile.prestigeLevel ?? 0) > 0
                ? 'border-amber-400 shadow-[0_0_12px_rgba(250,204,21,0.3)]'
                : ''
            }`}
          >
          {(profile.prestigeLevel ?? 0) > 0 && (
            <span className="border border-amber-400/80 bg-amber-500/20 px-1.5 py-0.5 font-tabular text-[10px] font-bold text-amber-300">
              ★P{profile.prestigeLevel}
            </span>
          )}
          {editingSlot?.source === 'header' ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                autoFocus
                maxLength={14}
                aria-label="Nombre de perfil o piloto"
                value={draftCallsign}
                onChange={(e) =>
                  setDraftCallsign(e.target.value.toUpperCase().replace(/[^A-Z0-9_\- ]/g, ''))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    e.stopPropagation();
                    commitRename();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    cancelRename();
                  }
                }}
                onBlur={commitRename}
                className="w-28 border border-amber-400/80 bg-slate-950 px-1.5 py-0.5 font-tabular text-xs font-bold text-white focus:outline-none"
              />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={commitRename}
                title="Guardar nombre"
                aria-label="Guardar nombre"
                className="p-0.5 text-emerald-400 hover:text-emerald-300"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={cancelRename}
                title="Cancelar edición"
                aria-label="Cancelar edición"
                className="p-0.5 text-slate-400 hover:text-rose-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => startRename(0, 'header')}
              title="Cambiar nombre de perfil o piloto"
              className="group font-bold text-slate-200 hover:text-amber-300 transition-colors flex items-center gap-1.5"
            >
              <span>
                {profile.squad ? `[${profile.squad.tag}] ` : ''}
                {p1Callsign}
              </span>
              <Pencil className="h-3 w-3 text-slate-400 group-hover:text-amber-300 transition-colors" />
            </button>
          )}
          <span className="h-3 w-px bg-slate-700" aria-hidden="true" />
          <button
            type="button"
            onClick={onOpenStats}
            title="Ver estadísticas y sincronización en la nube"
            className="font-tabular font-bold text-amber-400 hover:text-amber-300 transition-colors"
          >
            {profile.scrap.toLocaleString('es-ES')} chatarra
          </button>
          </div>
        </div>
        <div aria-hidden="true" className="bastion-dual-bar h-[2px] w-full opacity-80" />
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 flex flex-col justify-center gap-5">
        {/* Full-Width 16-Bit Armored Logo Header + Tactical Telemetry Strip */}
        <div className="flex flex-col gap-3.5">
          <div className="w-full">
            {!logoFailed ? (
              <h1 className="m-0 w-full">
                <span className="sr-only">IRON BASTION 16</span>
                <div className="relative w-full overflow-hidden border-2 border-[#3A4B64] bg-[#070B12] shadow-[0_8px_0_#04060A]">
                  {/* Twin-cannon ambient wing glows matching the emblem (Amber left, Plasma Cyan right) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_38%_85%_at_12%_50%,rgba(245,158,11,0.16),transparent_70%),radial-gradient(ellipse_38%_85%_at_88%_50%,rgba(56,189,248,0.16),transparent_70%)]"
                  />
                  {/* Subtle 16-bit horizontal scanlines */}
                  <div
                    aria-hidden="true"
                    className="bastion-scanlines pointer-events-none absolute inset-0 z-10"
                  />
                  {/* Corner riveted armor brackets */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2 left-2 z-20 h-3 w-3 border-t-2 border-l-2 border-amber-400/80"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2 left-2 z-20 h-3 w-3 border-b-2 border-l-2 border-amber-400/60"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2 right-2 z-20 h-3 w-3 border-t-2 border-r-2 border-sky-400/80"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2 right-2 z-20 h-3 w-3 border-b-2 border-r-2 border-sky-400/60"
                  />
                  <img
                    src="/src/assets/images/iron_bastion_logo_1796841881335.jpg"
                    alt="IRON BASTION 16 — Logotipo estilo pixel-art de 16-bits"
                    referrerPolicy="no-referrer"
                    onError={() => setLogoFailed(true)}
                    className="pixel-canvas relative z-0 block w-full h-52 sm:h-68 lg:h-80 object-contain object-center"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,transparent_48%,rgba(7,11,18,0.86)_100%)]"
                  />
                </div>
              </h1>
            ) : (
              <h1 className="w-full border-2 border-[#3A4B64] bg-[#070B12] px-4 py-8 shadow-[0_8px_0_#04060A] font-pixel text-2xl sm:text-4xl lg:text-[2.75rem] leading-[1.15] tracking-wider text-amber-200 arcade-title-shadow flex flex-wrap items-center justify-center gap-x-3.5 gap-y-2 text-center">
                <span>IRON BASTION</span>
                <span className="inline-block border-2 border-amber-400 bg-red-950/80 px-3 py-1 text-amber-300 shadow-[0_5px_0_#04060A]">
                  16
                </span>
              </h1>
            )}
            <div aria-hidden="true" className="bastion-dual-bar h-1 w-full mt-2" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full">
            <div className="bastion-subpanel border-t-2 border-t-amber-400/80 px-3.5 py-2.5">
              <div className="text-[11px] font-medium text-slate-400">Chatarra disponible</div>
              <div className="text-base font-tabular font-bold text-amber-300 mt-0.5">
                {profile.scrap.toLocaleString('es-ES')}
              </div>
            </div>
            <div className="bastion-subpanel border-t-2 border-t-emerald-400/80 px-3.5 py-2.5">
              <div className="text-[11px] font-medium text-slate-400">Logros desbloqueados</div>
              <div className="text-base font-tabular font-bold text-emerald-300 mt-0.5">
                {profile.unlockedAchievements.length}/10
              </div>
            </div>
            <div className="bastion-subpanel border-t-2 border-t-sky-400/80 px-3.5 py-2.5">
              <div className="text-[11px] font-medium text-slate-400">Mejor puntuación</div>
              <div className="text-base font-tabular font-bold text-sky-300 mt-0.5">
                {profile.stats.bestScore.toLocaleString('es-ES')}
              </div>
            </div>
            <div className="bastion-subpanel border-t-2 border-t-rose-500/80 px-3.5 py-2.5">
              <div className="text-[11px] font-medium text-slate-400">Sector máximo</div>
              <div className="text-base font-tabular font-bold text-white mt-0.5">
                Sector {profile.stats.highestSector}
              </div>
            </div>
          </div>

          {/* 16-Bit Procedural Biome Emblem Showcase & Quick Selector */}
          <section
            aria-label="Biomas procedurales del campo de batalla"
            className="bastion-panel px-3 py-3 sm:px-4 sm:py-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <h2 className="font-pixel text-[10px] sm:text-[11px] text-amber-200 tracking-wider">
                  Biomas Procedurales
                </h2>
              </div>
              <span className="text-[11px] font-tabular text-slate-400">
                Activo: <strong className="text-white">{activeBattlefieldMeta.label}</strong>
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
              {BATTLEFIELDS.map((bf) => {
                const active = selectedBiome === bf.id;
                const pal = BIOME_UI_PALETTES[bf.id];
                return (
                  <button
                    key={bf.id}
                    type="button"
                    onClick={() => onSelectBiome(bf.id)}
                    title={`${bf.label} · ${bf.tagline}`}
                    className={`bastion-btn p-2 flex flex-col items-center text-center gap-1.5 transition-transform duration-150 ${
                      active
                        ? `bg-[#172133] ${pal.border} text-white -translate-y-0.5`
                        : 'bg-[#0A0F18] hover:bg-[#131C2B] text-slate-300'
                    }`}
                  >
                    <BiomeEmblem
                      biome={bf.id}
                      className="h-12 w-12 sm:h-14 sm:w-14"
                    />
                    <div className="w-full min-w-0">
                      <div
                        className={`text-[11px] font-bold leading-tight truncate ${
                          active ? pal.accentText : 'text-slate-200'
                        }`}
                      >
                        {bf.shortLabel}
                      </div>
                      <div className="hidden lg:block text-[10px] text-slate-400 truncate mt-0.5">
                        {bf.tagline}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Two-Column Equal-Height Riveted Bastion Command Console */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Mode, Difficulty, Battlefield, Sector & Launch */}
          <section className="lg:col-span-7 bastion-panel flex flex-col justify-between overflow-hidden">
            <div className="bastion-nameplate px-4 sm:px-5 py-3 flex items-center justify-between gap-2">
              <h2 className="font-pixel text-[11px] sm:text-xs text-amber-200 tracking-wider">
                Consola de Misión
              </h2>
              <span className="text-[11px] font-tabular text-slate-300/90 truncate">
                {activeBattlefieldMeta.label} · {activeDiffMeta.name}
              </span>
            </div>

            <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                {/* Collapsible Game Modes Menu */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-300">Modo de juego</span>
                    <span className="text-[11px] font-tabular text-slate-400">
                      {MODES.length} modos disponibles
                    </span>
                  </div>

                  <button
                    type="button"
                    aria-expanded={modesOpen}
                    aria-controls="game-modes-panel"
                    onClick={() => setModesOpen((open) => !open)}
                    className={`bastion-btn w-full p-2.5 sm:p-3 text-left flex items-center justify-between gap-3 ${
                      modesOpen
                        ? 'bg-[#172133] border-amber-400/90 text-white'
                        : 'bg-[#0C121D] hover:bg-[#131C2B] border-[#364761] text-white'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        {renderModeIcon(selectedMode)}
                        <span className="text-xs sm:text-sm font-bold text-white truncate">
                          {MODE_LABELS[selectedMode]}
                        </span>
                        <span
                          className="text-slate-600 text-xs shrink-0"
                          aria-hidden="true"
                        >
                          ·
                        </span>
                        <span className="text-[11px] font-tabular font-semibold text-amber-300 whitespace-nowrap shrink-0">
                          {activeModeMeta.rule}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 truncate">
                        {activeModeMeta.desc}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300 whitespace-nowrap shrink-0">
                      <span className="hidden sm:inline">{modesOpen ? 'Ocultar' : 'Cambiar'}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-150 ${
                          modesOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {modesOpen && (
                    <div
                      id="game-modes-panel"
                      className="bastion-subpanel p-2 grid grid-cols-1 sm:grid-cols-2 gap-2"
                    >
                      {MODES.map((m) => {
                        const active = selectedMode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              onSelectMode(m.id);
                              setModesOpen(false);
                            }}
                            className={`bastion-btn p-2.5 text-left ${
                              active
                                ? 'bg-[#1A2436] border-amber-400 text-white'
                                : 'bg-[#0C121D] hover:bg-[#141D2D] text-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white flex items-center gap-1.5 min-w-0 truncate">
                                {renderModeIcon(m.id)}
                                <span className="truncate">{MODE_LABELS[m.id]}</span>
                              </span>
                              <span className="text-[10px] font-tabular text-amber-300/95 whitespace-nowrap shrink-0">
                                {m.rule}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                              {m.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Side-by-Side Difficulty & Battlefield Selectors */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                  {/* Collapsible Difficulty Selector */}
                  {selectedMode !== 'proving_grounds' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-300">
                          Nivel de dificultad
                        </span>
                        <span className="text-[11px] font-tabular text-slate-400">3 niveles</span>
                      </div>

                      <button
                        type="button"
                        aria-expanded={difficultyOpen}
                        aria-controls="difficulty-panel"
                        onClick={() => setDifficultyOpen((open) => !open)}
                        className={`bastion-btn w-full p-2.5 text-left flex items-center justify-between gap-2 ${
                          difficultyOpen
                            ? 'bg-[#172133] border-amber-400/90 text-white'
                            : 'bg-[#0C121D] hover:bg-[#131C2B] border-[#364761] text-white'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs sm:text-sm font-bold text-white">
                              {activeDiffMeta.name}
                            </span>
                            <span className="text-slate-600 text-xs" aria-hidden="true">
                              ·
                            </span>
                            <span
                              className={`text-[11px] font-tabular font-semibold whitespace-nowrap shrink-0 ${
                                selectedDifficulty === 'cadet'
                                  ? 'text-emerald-300'
                                  : selectedDifficulty === 'elite'
                                    ? 'text-amber-300'
                                    : 'text-sky-300'
                              }`}
                            >
                              x{activeDiffMeta.scoreMult.toFixed(2).replace(/\.00$/, '.0')} Pts
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1 truncate">
                            {activeDiffMeta.badgeText}
                          </div>
                        </div>

                        <ChevronDown
                          className={`h-4 w-4 text-amber-300 shrink-0 transition-transform duration-150 ${
                            difficultyOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {difficultyOpen && (
                        <div
                          id="difficulty-panel"
                          className="bastion-subpanel p-2 grid grid-cols-1 gap-1.5"
                        >
                        {(['cadet', 'veteran', 'elite'] as Difficulty[]).map((d) => {
                          const meta = DIFFICULTY_META[d];
                          const active = selectedDifficulty === d;
                          const accentText =
                            d === 'cadet'
                              ? 'text-emerald-300'
                              : d === 'elite'
                                ? 'text-amber-300'
                                : 'text-sky-300';
                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() => {
                                onSelectDifficulty(d);
                                setDifficultyOpen(false);
                              }}
                              className={`bastion-btn p-2 text-left flex flex-col gap-0.5 ${
                                active
                                  ? 'bg-[#1A2436] border-amber-400 text-white'
                                  : 'bg-[#0C121D] hover:bg-[#141D2D] text-slate-300'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold">{meta.name}</span>
                                <span
                                  className={`font-tabular text-[10px] font-semibold ${accentText}`}
                                >
                                  x{meta.scoreMult.toFixed(2).replace(/\.00$/, '.0')} Pts
                                </span>
                              </div>
                              <div className="text-[10px] font-tabular text-slate-300/90">
                                {meta.badgeText}
                              </div>
                              <div className="text-[11px] text-slate-400 leading-snug">
                                {meta.desc}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Collapsible Battlefield / Biome Selector */}
                <div
                  className={`space-y-1.5 ${
                    selectedMode === 'proving_grounds' ? 'sm:col-span-2' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-300">Campo de batalla</span>
                    <span className="text-[11px] font-tabular text-slate-400">
                      {BATTLEFIELDS.length} opciones
                    </span>
                  </div>

                  <button
                    type="button"
                    aria-expanded={battlefieldsOpen}
                    aria-controls="battlefields-panel"
                    onClick={() => setBattlefieldsOpen((open) => !open)}
                    className={`bastion-btn w-full p-2.5 text-left flex items-center justify-between gap-2.5 ${
                      battlefieldsOpen
                        ? 'bg-[#172133] border-sky-400/90 text-white'
                        : `bg-[#0C121D] hover:bg-[#131C2B] ${biomePalette.border} text-white`
                    }`}
                  >
                    <BiomeEmblem biome={selectedBiome} className="h-10 w-10" />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs sm:text-sm font-bold text-white truncate">
                          {activeBattlefieldMeta.label}
                        </span>
                        {activeBattlefieldMeta.isNew && (
                          <span className="text-[10px] font-tabular font-bold text-sky-300 leading-none shrink-0">
                            · Nuevo
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {selectedBiome === 'auto'
                          ? 'Rotación procedural con clima'
                          : activeBattlefieldMeta.tagline}
                      </div>
                    </div>

                    <ChevronDown
                      className={`h-4 w-4 text-sky-300 shrink-0 transition-transform duration-150 ${
                        battlefieldsOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {battlefieldsOpen && (
                    <div
                      id="battlefields-panel"
                      className="bastion-subpanel p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5"
                    >
                      {BATTLEFIELDS.map((bf) => {
                        const active = selectedBiome === bf.id;
                        const pal = BIOME_UI_PALETTES[bf.id];
                        return (
                          <button
                            key={bf.id}
                            type="button"
                            onClick={() => {
                              onSelectBiome(bf.id);
                              setBattlefieldsOpen(false);
                            }}
                            className={`bastion-btn p-2 text-left flex items-center gap-2 ${
                              active
                                ? `bg-[#1A2436] ${pal.border} text-amber-200`
                                : 'bg-[#0C121D] hover:bg-[#141D2D] text-slate-300'
                            }`}
                          >
                            <BiomeEmblem biome={bf.id} className="h-9 w-9" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1 text-xs font-bold truncate">
                                <span className="truncate">{bf.label}</span>
                                {bf.isNew && (
                                  <span className="text-[10px] font-bold text-sky-300 leading-none shrink-0">
                                    · Nuevo
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {bf.tagline}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Starting Sector Checkpoint Selector (Campaign & Co-op) */}
              {supportsSectorSelect && (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-sky-400" />
                      Sector de despliegue inicial
                    </span>
                    {unlockedSectors.length === 1 && (
                      <span className="text-[11px] text-slate-400">
                        Supera sectores para desbloquear puntos de avance
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {unlockedSectors.map((sec) => {
                      const active = startSector === sec;
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => onSelectStartSector(sec)}
                          className={`bastion-btn px-3 py-1.5 text-xs font-tabular font-bold ${
                            active
                              ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                              : 'bg-[#0C121D] hover:bg-[#141D2D] text-slate-300'
                          }`}
                        >
                          Sector {sec}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Pre-deployment Synergy, Arsenal, Biome & Mutators Summary Strip */}
              {(() => {
                const activeSynergy = p1 ? getChassisTurretSynergy(p1.chassis, p1.turret) : null;
                const secondaryMeta = SECONDARY_WEAPONS[profile.secondaryWeapon ?? 'missile'];
                const biomeMeta =
                  BATTLEFIELDS.find((b) => b.id === selectedBiome) ?? BATTLEFIELDS[0];
                const mutBonusPct = MUTATORS.reduce(
                  (sum, m) => (selectedMutators.includes(m.id) ? sum + m.rewardPct : sum),
                  0
                );
                return (
                  <div className="bastion-subpanel px-3 py-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Sinergia P1
                      </div>
                      <div
                        className={`font-bold truncate ${
                          activeSynergy ? 'text-amber-300' : 'text-slate-300'
                        }`}
                      >
                        {activeSynergy ? activeSynergy.name : 'Sin combo activo'}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {activeSynergy ? activeSynergy.bonusLabel : 'Combina en Garaje'}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Secundaria [E]
                      </div>
                      <div className="font-bold text-rose-300 truncate">{secondaryMeta.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {secondaryMeta.maxAmmo} cargas máx.
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Bioma
                      </div>
                      <div className="font-bold text-sky-300 truncate">{biomeMeta.label}</div>
                      <div className="text-[10px] text-slate-400 truncate">{biomeMeta.tagline}</div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Mutadores
                      </div>
                      <div
                        className={`font-bold font-tabular truncate ${
                          selectedMutators.length > 0 ? 'text-emerald-300' : 'text-slate-300'
                        }`}
                      >
                        {selectedMutators.length > 0
                          ? `${selectedMutators.length} · +${mutBonusPct}%`
                          : 'Ninguno'}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {selectedMutators.length > 0 ? 'Bonus Pts/Chatarra' : 'Riesgo estándar'}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Pre-deployment Synergy, Arsenal, Biome & Mutators Summary Strip */}
              {(() => {
                const activeSynergy = p1 ? getChassisTurretSynergy(p1.chassis, p1.turret) : null;
                const secondaryMeta = SECONDARY_WEAPONS[profile.secondaryWeapon ?? 'missile'];
                const biomeMeta =
                  BATTLEFIELDS.find((b) => b.id === selectedBiome) ?? BATTLEFIELDS[0];
                const mutBonusPct = MUTATORS.reduce(
                  (sum, m) => (selectedMutators.includes(m.id) ? sum + m.rewardPct : sum),
                  0
                );
                return (
                  <div className="bastion-subpanel px-3 py-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Sinergia P1
                      </div>
                      <div
                        className={`font-bold truncate ${
                          activeSynergy ? 'text-amber-300' : 'text-slate-300'
                        }`}
                      >
                        {activeSynergy ? activeSynergy.name : 'Sin combo activo'}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {activeSynergy ? activeSynergy.bonusLabel : 'Combina en Garaje'}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Secundaria [E]
                      </div>
                      <div className="font-bold text-rose-300 truncate">{secondaryMeta.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {secondaryMeta.maxAmmo} cargas máx.
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Bioma
                      </div>
                      <div className="font-bold text-sky-300 truncate">{biomeMeta.label}</div>
                      <div className="text-[10px] text-slate-400 truncate">{biomeMeta.tagline}</div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Mutadores
                      </div>
                      <div
                        className={`font-bold font-tabular truncate ${
                          selectedMutators.length > 0 ? 'text-emerald-300' : 'text-slate-300'
                        }`}
                      >
                        {selectedMutators.length > 0
                          ? `${selectedMutators.length} · +${mutBonusPct}%`
                          : 'Ninguno'}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {selectedMutators.length > 0 ? 'Bonus Pts/Chatarra' : 'Riesgo estándar'}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Collapsible Risk-Reward Mutators Bar */}
              {selectedMode !== 'proving_grounds' && (() => {
                const totalBonusPct = MUTATORS.reduce(
                  (sum, m) => (selectedMutators.includes(m.id) ? sum + m.rewardPct : sum),
                  0
                );
                return (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      aria-expanded={mutatorsOpen}
                      aria-controls="mutators-panel"
                      onClick={() => setMutatorsOpen((open) => !open)}
                      className={`bastion-btn w-full px-3 py-2 text-left flex items-center justify-between gap-2 ${
                        mutatorsOpen || selectedMutators.length > 0
                          ? 'bg-[#171B24] border-rose-500/60 text-white'
                          : 'bg-[#0C121D] hover:bg-[#131C2B] text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Flame
                          className={`h-4 w-4 shrink-0 ${
                            selectedMutators.length > 0 ? 'text-rose-400' : 'text-slate-400'
                          }`}
                        />
                        <span className="text-xs font-semibold truncate">
                          Mutadores de Riesgo
                        </span>
                        {selectedMutators.length > 0 ? (
                          <span className="text-[11px] font-tabular font-bold text-amber-300 shrink-0">
                            {selectedMutators.length} activos · +{totalBonusPct}% Pts/Chatarra
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 shrink-0">
                            Opcional (+bonus)
                          </span>
                        )}
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-rose-300 shrink-0 transition-transform duration-150 ${
                          mutatorsOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {mutatorsOpen && (
                      <div
                        id="mutators-panel"
                        className="bastion-subpanel p-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5"
                      >
                        {MUTATORS.map((mut) => {
                          const active = selectedMutators.includes(mut.id);
                          const accentRing =
                            mut.accent === 'amber'
                              ? 'border-amber-400 bg-amber-950/30 text-amber-200'
                              : mut.accent === 'sky'
                                ? 'border-sky-400 bg-sky-950/30 text-sky-200'
                                : mut.accent === 'rose'
                                  ? 'border-rose-400 bg-rose-950/30 text-rose-200'
                                  : 'border-emerald-400 bg-emerald-950/30 text-emerald-200';
                          return (
                            <button
                              key={mut.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => onToggleMutator(mut.id)}
                              className={`bastion-btn p-2 text-left flex flex-col gap-0.5 ${
                                active
                                  ? accentRing
                                  : 'bg-[#0C121D] hover:bg-[#141D2D] text-slate-300'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold flex items-center gap-1.5 truncate">
                                  {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                                  <span className="truncate">{mut.name}</span>
                                </span>
                                <span className="font-tabular text-[10px] font-bold text-amber-300 shrink-0">
                                  +{mut.rewardPct}%
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 leading-snug">
                                {mut.desc}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Collapsible Daily Contracts Bar */}
              {(() => {
                const todayKey = getTodayDateKey();
                const dailyDefs = generateDailyContracts(todayKey);
                const state =
                  profile.dailyContracts?.dateKey === todayKey
                    ? profile.dailyContracts
                    : { dateKey: todayKey, progress: {}, claimed: [] };
                const claimableCount = dailyDefs.filter(
                  (c) => (state.progress[c.id] ?? 0) >= c.target && !state.claimed.includes(c.id)
                ).length;
                const claimedCount = dailyDefs.filter((c) => state.claimed.includes(c.id)).length;
                return (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      aria-expanded={contractsOpen}
                      aria-controls="contracts-panel"
                      onClick={() => setContractsOpen((open) => !open)}
                      className={`bastion-btn w-full px-3 py-2 text-left flex items-center justify-between gap-2 ${
                        claimableCount > 0
                          ? 'bg-[#17241D] border-emerald-400/70 text-white'
                          : 'bg-[#0C121D] hover:bg-[#131C2B] text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ClipboardCheck
                          className={`h-4 w-4 shrink-0 ${
                            claimableCount > 0 ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        />
                        <span className="text-xs font-semibold truncate">Contratos Diarios</span>
                        <span
                          className={`text-[11px] font-tabular font-bold shrink-0 ${
                            claimableCount > 0 ? 'text-emerald-300' : 'text-slate-400'
                          }`}
                        >
                          {claimableCount > 0
                            ? `${claimableCount} lista${claimableCount > 1 ? 's' : ''} para cobrar`
                            : `${claimedCount}/${dailyDefs.length} cobrados`}
                        </span>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-amber-300 shrink-0 transition-transform duration-150 ${
                          contractsOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {contractsOpen && (
                      <div id="contracts-panel" className="bastion-subpanel p-2 space-y-1.5">
                        {dailyDefs.map((c) => {
                          const prog = Math.min(c.target, state.progress[c.id] ?? 0);
                          const isClaimed = state.claimed.includes(c.id);
                          const canClaim = prog >= c.target && !isClaimed;
                          const pct = Math.round((prog / Math.max(1, c.target)) * 100);
                          return (
                            <div
                              key={c.id}
                              className="border border-slate-800 bg-[#0C121D] p-2 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span className="font-bold text-slate-200 truncate">{c.title}</span>
                                  <span className="font-tabular text-[10px] text-amber-300 shrink-0">
                                    +{c.rewardScrap} chatarra
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">{c.desc}</div>
                                <div className="flex items-center gap-2">
                                  <div className="h-1.5 flex-1 bg-slate-800 overflow-hidden">
                                    <div
                                      className={`h-full ${isClaimed ? 'bg-slate-500' : canClaim ? 'bg-emerald-400' : 'bg-amber-400'}`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <span className="text-[10px] font-tabular text-slate-400">
                                    {prog}/{c.target}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={!canClaim}
                                onClick={() => onClaimContract(c.id, c.rewardScrap)}
                                className={`bastion-btn px-2.5 py-1.5 text-[10px] font-bold whitespace-nowrap shrink-0 ${
                                  isClaimed
                                    ? 'bg-slate-900 text-slate-500 cursor-default'
                                    : canClaim
                                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-300'
                                      : 'bg-slate-900 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                {isClaimed ? 'Cobrado' : canClaim ? 'Cobrar' : 'En curso'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Collapsible Weekly Challenges Bar */}
              {(() => {
                const weekKey = getCurrentWeekKey();
                const weeklyDefs = generateWeeklyChallenges(weekKey);
                const wState =
                  profile.weeklyChallenges?.weekKey === weekKey
                    ? profile.weeklyChallenges
                    : { weekKey, progress: {}, claimed: [] };
                const wClaimable = weeklyDefs.filter(
                  (c) => (wState.progress[c.id] ?? 0) >= c.target && !wState.claimed.includes(c.id)
                ).length;
                const wClaimed = weeklyDefs.filter((c) => wState.claimed.includes(c.id)).length;
                return (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      aria-expanded={weeklyOpen}
                      aria-controls="weekly-panel"
                      onClick={() => setWeeklyOpen((open) => !open)}
                      className={`bastion-btn w-full px-3 py-2 text-left flex items-center justify-between gap-2 ${
                        wClaimable > 0
                          ? 'bg-[#1D172B] border-violet-400/70 text-white'
                          : 'bg-[#0C121D] hover:bg-[#131C2B] text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Calendar
                          className={`h-4 w-4 shrink-0 ${
                            wClaimable > 0 ? 'text-violet-300' : 'text-violet-400'
                          }`}
                        />
                        <span className="text-xs font-semibold truncate">Retos Semanales</span>
                        <span
                          className={`text-[11px] font-tabular font-bold shrink-0 ${
                            wClaimable > 0 ? 'text-violet-300' : 'text-slate-400'
                          }`}
                        >
                          {wClaimable > 0
                            ? `${wClaimable} listo${wClaimable > 1 ? 's' : ''}`
                            : `${wClaimed}/${weeklyDefs.length} cobrados`}
                        </span>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-violet-300 shrink-0 transition-transform duration-150 ${
                          weeklyOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {weeklyOpen && (
                      <div id="weekly-panel" className="bastion-subpanel p-2 space-y-1.5">
                        {weeklyDefs.map((w) => {
                          const prog = Math.min(w.target, wState.progress[w.id] ?? 0);
                          const isClaimed = wState.claimed.includes(w.id);
                          const canClaim = prog >= w.target && !isClaimed;
                          return (
                            <div
                              key={w.id}
                              className="border border-slate-800 bg-[#0C121D] p-2 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span className="font-bold text-slate-200 truncate">{w.title}</span>
                                  <span className="font-tabular text-[10px] text-amber-300 shrink-0">
                                    +{w.rewardScrap} chatarra
                                  </span>
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">{w.desc}</div>
                                <div className="text-[10px] font-tabular text-violet-300">
                                  {prog}/{w.target}
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={!canClaim}
                                onClick={() => onClaimWeekly(w.id, w.rewardScrap)}
                                className={`bastion-btn px-2.5 py-1.5 text-[10px] font-bold whitespace-nowrap shrink-0 ${
                                  isClaimed
                                    ? 'bg-slate-900 text-slate-500 cursor-default'
                                    : canClaim
                                      ? 'bg-violet-500 hover:bg-violet-400 text-white border-violet-300'
                                      : 'bg-slate-900 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                {isClaimed ? 'Cobrado' : canClaim ? 'Cobrar' : 'En curso'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Daily Login Streak Bonus */}
              {(() => {
                const todayKey = getTodayDateKey();
                const streakState = computeLoginStreak(profile.loginStreak, todayKey);
                const claimedToday = streakState.claimedDateKey === todayKey;
                const bonus = getStreakRewardScrap(streakState.streak);
                return (
                  <div className="bastion-subpanel px-3 py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CalendarCheck
                        className={`h-4 w-4 shrink-0 ${claimedToday ? 'text-slate-400' : 'text-amber-400'}`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-100 truncate">
                          Racha diaria · Día {streakState.streak}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {claimedToday
                            ? 'Bonus de hoy cobrado · Vuelve mañana'
                            : `Bonus disponible: +${bonus} chatarra`}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={claimedToday}
                      onClick={onClaimStreak}
                      className={`bastion-btn px-2.5 py-1.5 text-[10px] font-bold whitespace-nowrap shrink-0 ${
                        claimedToday
                          ? 'bg-slate-900 text-slate-500 cursor-default'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300'
                      }`}
                    >
                      {claimedToday ? 'Cobrado' : `+${bonus}`}
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Single Dominant Launch Bar (Desktop/Tablet; mobile has sticky bottom bar) */}
            <div className="hidden sm:flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-800/80">
              <button
                type="button"
                onClick={onStartGame}
                className="bastion-cta-gold flex-1 px-5 py-3 text-sm font-bold flex items-center justify-center gap-2.5 whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current shrink-0" />
                <span>
                  {selectedMode === 'proving_grounds'
                    ? 'Entrar al Campo de Pruebas'
                    : supportsSectorSelect && startSector > 1
                      ? `Desplegar en Sector ${startSector}`
                      : 'Desplegar Escuadrón'}
                </span>
                <span className="text-[10px] font-tabular bg-[#090D14]/25 border border-[#090D14]/25 px-1.5 py-0.5">
                  ENTER
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenTutorial}
                className="bastion-btn bg-sky-950/70 hover:bg-sky-900/70 border-sky-400/70 px-4 py-3 text-xs font-semibold text-sky-100 flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <GraduationCap className="h-4 w-4 text-sky-300 shrink-0" />
                <span>Tutorial Z-Jump</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenSettings('general')}
                className="bastion-btn bg-[#0C121D] hover:bg-[#162033] px-4 py-3 text-xs font-semibold text-slate-200 flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Settings className="h-4 w-4 text-slate-300 shrink-0" />
                <span>Configuración</span>
              </button>
            </div>
            </div>
          </section>

          {/* Right: Active Squad Preview, Upgrade Summary, Clan Card & Dynamic Controls */}
          <aside className="lg:col-span-5 bastion-panel flex flex-col justify-between overflow-hidden">
            <div className="bastion-nameplate px-4 sm:px-5 py-3 flex items-center justify-between gap-2">
              <h2 className="font-pixel text-[11px] sm:text-xs text-amber-200 tracking-wider">
                Escuadrón ({activeCount} {activeCount === 1 ? 'Tanque' : 'Tanques'})
              </h2>
              <button
                type="button"
                onClick={onOpenGarage}
                className="text-xs font-semibold text-sky-300 hover:text-amber-300 hover:underline underline-offset-4 whitespace-nowrap flex items-center gap-1.5"
              >
                <span>Garaje</span>
                {affordableUpgrades > 0 && (
                  <span className="text-[11px] font-tabular text-amber-300">
                    · {affordableUpgrades} disp.
                  </span>
                )}
              </button>
            </div>

            <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="space-y-3">
              {activePlayers.map((p, idx) => {
                const isBot =
                  (selectedMode === '4p_versus' || selectedMode === '4p_koth') && versusBots[idx];
                const skinName = SKINS.find((s) => s.id === p.skin)?.name ?? 'Estándar';
                const singleShowcase = activeCount === 1;
                return (
                  <div
                    key={p.id}
                    className={`bastion-subpanel flex items-center gap-3.5 ${
                      singleShowcase ? 'p-4' : 'p-3'
                    } ${
                      idx === 0 && (profile.prestigeLevel ?? 0) > 0
                        ? 'border-amber-400 shadow-[0_0_15px_rgba(250,204,21,0.28)]'
                        : ''
                    }`}
                  >
                    <div className="relative shrink-0 bg-[#05080E] border border-[#243247] p-1">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_50%,rgba(245,158,11,0.12),transparent_55%),radial-gradient(circle_at_75%_50%,rgba(56,189,248,0.12),transparent_55%)]"
                      />
                      <TankPreviewCanvas
                        chassis={p.chassis}
                        turret={p.turret}
                        camo={p.camo}
                        skin={p.skin}
                        badgeColor={PLAYER_COLORS[idx]}
                        width={singleShowcase ? 156 : 112}
                        height={singleShowcase ? 106 : 78}
                        scale={singleShowcase ? 2.55 : 2.0}
                      />
                    </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      {!isBot && editingSlot?.source === 'card' && editingSlot.slot === idx ? (
                        <div className="flex items-center gap-1 min-w-0 flex-1">
                          <span
                            className="text-xs font-bold shrink-0"
                            style={{ color: PLAYER_COLORS[idx] }}
                          >
                            P{idx + 1} ·
                          </span>
                          <input
                            type="text"
                            autoFocus
                            maxLength={14}
                            aria-label={`Nombre del piloto P${idx + 1}`}
                            value={draftCallsign}
                            onChange={(e) =>
                              setDraftCallsign(
                                e.target.value.toUpperCase().replace(/[^A-Z0-9_\- ]/g, '')
                              )
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                e.stopPropagation();
                                commitRename();
                              } else if (e.key === 'Escape') {
                                e.preventDefault();
                                e.stopPropagation();
                                cancelRename();
                              }
                            }}
                            onBlur={commitRename}
                            className="min-w-0 w-28 border border-amber-400/80 bg-slate-950 px-1.5 py-0.5 font-tabular text-xs font-bold text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={commitRename}
                            title="Guardar nombre"
                            aria-label="Guardar nombre"
                            className="p-0.5 text-emerald-400 hover:text-emerald-300 shrink-0"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={cancelRename}
                            title="Cancelar edición"
                            aria-label="Cancelar edición"
                            className="p-0.5 text-slate-400 hover:text-rose-300 shrink-0"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="text-xs font-bold truncate"
                            style={{ color: PLAYER_COLORS[idx] }}
                          >
                            P{idx + 1} ·{' '}
                            {idx === 0 && profile.squad && !isBot
                              ? `[${profile.squad.tag}] `
                              : ''}
                            {isBot ? `BOT-${idx + 1}` : p.callsign}
                          </span>
                          {!isBot && (
                            <button
                              type="button"
                              onClick={() => startRename(idx, 'card')}
                              title={`Cambiar nombre de P${idx + 1}`}
                              aria-label={`Cambiar nombre de P${idx + 1}`}
                              className="p-0.5 text-slate-500 hover:text-amber-300 transition-colors shrink-0"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      )}
                      {(selectedMode === '4p_versus' || selectedMode === '4p_koth') && idx > 0 && (
                        <button
                          type="button"
                          onClick={() => onToggleVersusBot(idx)}
                          className="text-[11px] font-semibold text-sky-300 hover:underline whitespace-nowrap shrink-0"
                        >
                          {isBot ? 'Cambiar a Humano' : 'Cambiar a Bot'}
                        </button>
                      )}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5 truncate">
                      {CHASSIS_SPECS[p.chassis].name} · {TURRET_SPECS[p.turret].name} ·{' '}
                      <span className="text-slate-400">{skinName}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {p.controlScheme === 'keyboard_mouse'
                        ? 'Teclado + Ratón'
                        : p.controlScheme === 'gamepad'
                          ? `Mando ${p.gamepadIndex + 1}`
                          : 'Solo Teclado'}
                    </div>

                    {/* Compact 5-Subsystem Upgrade Level Meters */}
                    <div className="mt-2 grid grid-cols-5 gap-1.5">
                      {UPGRADE_SHORT.map((u) => {
                        const lvl = p.upgrades[u.key];
                        const isEnergySys = u.key === 'shieldMagnet' || u.key === 'thruster';
                        return (
                          <div key={u.key} title={`${UPGRADE_META[u.key].name}: Nv.${lvl}/5`}>
                            <div className="text-[9px] font-tabular text-slate-400 leading-none mb-0.5">
                              {u.label}
                            </div>
                            <div className="flex gap-0.5">
                              {[1, 2, 3, 4, 5].map((step) => (
                                <span
                                  key={step}
                                  className={`h-1.5 flex-1 ${
                                    step <= lvl
                                      ? isEnergySys
                                        ? 'bg-sky-400'
                                        : 'bg-amber-400'
                                      : 'bg-slate-800'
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
              );
            })}
            </div>
          </div>

          <div className="space-y-3">
            {/* Squad / Clan Quick Card */}
            <div className="bastion-subpanel p-3 flex items-center justify-between gap-3">
              {profile.squad ? (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="h-8 w-8 shrink-0 border border-amber-300/70 flex items-center justify-center font-pixel text-[8px] text-slate-950 font-bold"
                      style={{ backgroundColor: liveSquad?.emblemColor ?? profile.squad.emblemColor }}
                    >
                      {profile.squad.tag}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {liveSquad?.name ?? profile.squad.name}
                      </div>
                      <div className="text-[11px] font-tabular text-slate-400">
                        {liveSquad
                          ? `Rango #${liveSquad.rank ?? '-'} · ${liveSquad.totalScore.toLocaleString('es-ES')} pts · ${liveSquad.memberCount} pilotos`
                          : 'Aportación automática activa'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenSquads}
                    className="bastion-btn bg-[#131C2B] hover:bg-[#1B273D] px-2.5 py-1.5 text-[11px] font-semibold text-amber-300 whitespace-nowrap shrink-0"
                  >
                    Gestionar
                  </button>
                </>
              ) : (
                <>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-200">Sin escuadrón asignado</div>
                    <div className="text-[11px] text-slate-400">
                      Crea un clan o únete con un código para sumar puntos juntos.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenSquads}
                    className="bastion-btn bg-[#131C2B] hover:bg-[#1B273D] px-2.5 py-1.5 text-[11px] font-semibold text-sky-300 whitespace-nowrap shrink-0"
                  >
                    Escuadrones
                  </button>
                </>
              )}
            </div>

            {/* Dynamic P1 Controls & Tactical Hotkeys */}
            <div className="border-t border-slate-800/90 pt-3 text-xs text-slate-400 space-y-1">
              <div>
                Controles P1: <span className="text-slate-200 font-tabular">{moveKeys}</span> mover ·{' '}
                <span className="text-slate-200 font-tabular">{jumpKey}</span> saltar ·{' '}
                <span className="text-slate-200 font-tabular">{shootKey}</span> disparar.
              </div>
              <div>
                Tácticos: <span className="text-amber-300 font-tabular">R</span> Aéreo ·{' '}
                <span className="text-rose-300 font-tabular">E</span>{' '}
                {SECONDARY_WEAPONS[profile.secondaryWeapon ?? 'missile'].name.split(' ')[0]} ·{' '}
                <span className="text-sky-300 font-tabular">T</span> Auto-Aim (
                {profile.autoAimEnabled ? 'ON' : 'OFF'}) ·{' '}
                <span className={profile.soloWingmanEnabled ? 'text-emerald-300' : 'text-slate-400'}>
                  Escolta IA ({profile.soloWingmanEnabled ? 'ON' : 'OFF'})
                </span>
              </div>
            </div>
          </div>
          </div>
        </aside>
        </div>
      </main>

      {/* Sticky Mobile Launch Bar */}
      <div className="sm:hidden sticky bottom-0 z-20 border-t-2 border-[#253247] bg-[#080C14]/95 backdrop-blur-sm px-4 py-3 flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenTutorial}
          aria-label="Abrir tutorial"
          title="Tutorial Z-Jump"
          className="bastion-btn bg-sky-950/75 hover:bg-sky-900/75 border-sky-400/70 p-3 text-sky-200 shrink-0"
        >
          <GraduationCap className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onOpenSettings('general')}
          aria-label="Abrir configuración"
          className="bastion-btn bg-[#0C121D] hover:bg-[#162033] p-3 text-slate-200 shrink-0"
        >
          <Settings className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onStartGame}
          className="bastion-cta-gold flex-1 py-3 px-4 text-xs font-bold flex items-center justify-center gap-2"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>
            {selectedMode === 'proving_grounds'
              ? 'Entrar al Campo de Pruebas'
              : supportsSectorSelect && startSector > 1
                ? `Desplegar · Sector ${startSector}`
                : 'Desplegar Escuadrón'}
          </span>
        </button>
      </div>
    </div>
  );
}
