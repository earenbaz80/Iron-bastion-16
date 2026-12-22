import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  Box,
  Camera,
  Crosshair,
  Download,
  Flame,
  Heart,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  Pause,
  Plane,
  Play,
  Radio,
  Rocket,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
  Timer,
  Trophy,
  Vibrate,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { MatchHeatmapModal } from './MatchHeatmapModal';
import {
  BIOME_THEMES,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  createDefaultMastery,
  DEFAULT_HUD_SETTINGS,
  DIFFICULTY_META,
  FIELD_SHOP_ITEMS,
  MODE_LABELS,
  MUTATORS,
  PLAYER_COLORS,
  resolveHudOpacityClass,
  RUN_PERKS,
  SECONDARY_WEAPONS,
  SURVIVAL_SHOP_ITEMS,
} from '../data/constants';
import {
  computeMutatorMultipliers,
  getStreakTierInfo,
  getTodayDateKey,
  getWeatherGameplayEffects,
  rollRunPerkChoices,
} from '../engine/gameLogic';
import {
  PORTRAIT_ARENA_H,
  PORTRAIT_ARENA_W,
  TankGameEngine,
  TouchInputState,
} from '../engine/tankEngine';
import { Tank3DRenderer } from '../engine/tank3DRenderer';
import { contributeToSquad, submitLeaderboardScore } from '../services/apiClient';
import {
  AchievementId,
  BiomeId,
  CameraPreset3D,
  DailyContractMetric,
  Difficulty,
  FieldUpgradeKind,
  GameHudSnapshot,
  GameMode,
  HudCornerPosition,
  MatchSummary,
  MutatorId,
  PerkId,
  Quality3D,
  SurvivalShopItemId,
  UserProfile,
  WeatherType,
} from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { downloadMatchCardPng } from '../utils/victoryCard';
import { KillFeedOverlay } from './KillFeedOverlay';
import { PauseModal } from './PauseModal';
import { PhotoModeModal } from './PhotoModeModal';
import { SettingsModal } from './SettingsModal';
import { TacticalRadar } from './TacticalRadar';
import { TouchControls } from './TouchControls';

interface GameViewProps {
  mode: GameMode;
  difficulty: Difficulty;
  versusBots: boolean[];
  initialSector?: number;
  initialBiome?: BiomeId | 'auto';
  mutators?: MutatorId[];
  profile: UserProfile;
  onUpdateProfile: (updater: (prev: UserProfile) => UserProfile) => void;
  onUnlockAchievement: (id: AchievementId) => void;
  onContractProgress?: (metric: DailyContractMetric, delta: number) => void;
  onWeeklyProgress?: (metric: DailyContractMetric | 'barrels', delta: number) => void;
  onOpenGarage?: () => void;
  onExitToMenu: () => void;
}

const WEATHER_TEXT_CLASS: Record<WeatherType, string> = {
  clear: 'text-sky-300',
  rain: 'text-sky-300',
  acid_rain: 'text-lime-300',
  snow: 'text-cyan-200',
  fog: 'text-cyan-100/85',
  heavy_fog: 'text-indigo-200',
  sandstorm: 'text-amber-300',
  ash: 'text-orange-300',
};

function detectViewportLayout() {
  if (typeof window === 'undefined') {
    return { isPhone: false, isPortrait: false, showTouch: false };
  }
  const vv = window.visualViewport;
  const w = Math.round(vv?.width ?? window.innerWidth);
  const h = Math.round(vv?.height ?? window.innerHeight);
  const minDim = Math.min(w, h);
  const coarse =
    window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0;
  const isPhone = coarse ? minDim < 820 : minDim < 650 || w < 768;
  const mediaPortrait = window.matchMedia?.('(orientation: portrait)').matches ?? false;
  const screenType = window.screen?.orientation?.type;
  const screenPortrait = screenType ? screenType.startsWith('portrait') : mediaPortrait;
  const isPortrait = Math.abs(h - w) < 16 ? screenPortrait : h > w;
  const showTouch = isPhone && (coarse || w < 768 || h < 540);
  return { isPhone, isPortrait, showTouch };
}

export function GameView({
  mode,
  difficulty,
  versusBots,
  initialSector = 1,
  initialBiome = 'auto',
  mutators = [],
  profile,
  onUpdateProfile,
  onUnlockAchievement,
  onContractProgress,
  onWeeklyProgress,
  onOpenGarage,
  onExitToMenu,
}: GameViewProps) {
  const mutatorsKey = mutators.join(',');
  const activeMutatorMults = computeMutatorMultipliers(mutators);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const mainContainerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<TankGameEngine | null>(null);
  const canvasLastTapRef = useRef<number>(0);
  const canvasSwipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const [runId, setRunId] = useState(1);

  const [viewport, setViewport] = useState(() => detectViewportLayout());
  const [fittedSize, setFittedSize] = useState<{ width: number; height: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(() =>
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const isPhonePortrait = viewport.isPhone && viewport.isPortrait;

  const arenaW = isPhonePortrait ? PORTRAIT_ARENA_W : CANVAS_WIDTH;
  const arenaH = isPhonePortrait ? PORTRAIT_ARENA_H : CANVAS_HEIGHT;

  const [hud, setHud] = useState<GameHudSnapshot | null>(null);
  const [paused, setPaused] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [photoModeOpen, setPhotoModeOpen] = useState(false);
  const [purchasedFieldUpgrades, setPurchasedFieldUpgrades] = useState<FieldUpgradeKind[]>([]);
  const [survivalShopWave, setSurvivalShopWave] = useState<number | null>(null);
  const [purchasedSurvivalItems, setPurchasedSurvivalItems] = useState<SurvivalShopItemId[]>([]);
  const [perkChoices, setPerkChoices] = useState<PerkId[]>([]);
  const [pickedPerk, setPickedPerk] = useState<PerkId | null>(null);
  const [sectorClearInfo, setSectorClearInfo] = useState<{
    sector: number;
    score: number;
    scrapEarned: number;
    damageTakenInSector: number;
    isBossSector: boolean;
  } | null>(null);
  const [gameOverInfo, setGameOverInfo] = useState<{
    victory: boolean;
    score: number;
    sector: number;
    kills: number;
    scrapEarned: number;
    winnerCallsign?: string;
    matchSummary?: MatchSummary;
  } | null>(null);

  const [submittingScore, setSubmittingScore] = useState(false);
  const [scoreSubmitted, setScoreSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showTelemetryModal, setShowTelemetryModal] = useState(false);
  const [view3D, setView3D] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ib16_view_3d') !== '0';
    } catch {
      return true;
    }
  });
  const canvas3DMountRef = useRef<HTMLDivElement | null>(null);
  const renderer3DRef = useRef<Tank3DRenderer | null>(null);
  const toggleView3D = useCallback(() => {
    setView3D((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ib16_view_3d', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);
  const [squadContribution, setSquadContribution] = useState<{
    tag: string;
    name: string;
    score: number;
    kills: number;
    rank?: number;
  } | null>(null);

  const profileRef = useRef(profile);
  profileRef.current = profile;
  const pausedRef = useRef(false);
  pausedRef.current =
    paused || Boolean(sectorClearInfo) || Boolean(survivalShopWave) || Boolean(gameOverInfo);

  useEffect(() => {
    if (!view3D) {
      renderer3DRef.current?.dispose();
      renderer3DRef.current = null;
      return;
    }
    const mountEl = canvas3DMountRef.current;
    if (!mountEl) return;

    let renderer3D: Tank3DRenderer | null = null;
    try {
      renderer3D = new Tank3DRenderer(
        mountEl,
        () => engineRef.current?.getRender3DSnapshot() ?? null,
        () => engineRef.current?.drainEffects3D() ?? [],
        {
          quality: profileRef.current.graphics3DQuality ?? 'high',
          cameraPreset: profileRef.current.camera3DPreset ?? 'tactical',
          laserSight: profileRef.current.laserSight3D ?? true,
        }
      );
      renderer3DRef.current = renderer3D;
    } catch (err) {
      console.warn('WebGL 3D unavailable, falling back to 2D:', err);
      setView3D(false);
      return;
    }

    const syncMouse3D = (e: MouseEvent) => {
      if (pausedRef.current) return;
      const pt = renderer3D?.screenToWorld2D(e.clientX, e.clientY);
      if (pt) {
        engineRef.current?.setMouseWorldPos(pt.x, pt.y);
      }
    };
    window.addEventListener('mousemove', syncMouse3D, { passive: true });
    window.addEventListener('mousedown', syncMouse3D, { capture: true, passive: true });

    return () => {
      window.removeEventListener('mousemove', syncMouse3D);
      window.removeEventListener('mousedown', syncMouse3D, { capture: true });
      renderer3D?.dispose();
      if (renderer3DRef.current === renderer3D) {
        renderer3DRef.current = null;
      }
    };
  }, [view3D]);

  useEffect(() => {
    let timer1: number | null = null;
    let timer2: number | null = null;

    const syncViewport = () => {
      setViewport(detectViewportLayout());
    };

    const delayedSync = () => {
      syncViewport();
      if (timer1 !== null) window.clearTimeout(timer1);
      if (timer2 !== null) window.clearTimeout(timer2);
      timer1 = window.setTimeout(syncViewport, 100);
      timer2 = window.setTimeout(syncViewport, 300);
    };

    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', delayedSync);
    window.screen?.orientation?.addEventListener?.('change', delayedSync);
    window.visualViewport?.addEventListener('resize', syncViewport);

    const mediaQuery = window.matchMedia?.('(orientation: portrait)');
    mediaQuery?.addEventListener?.('change', delayedSync);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncViewport);
      if (rootRef.current) ro.observe(rootRef.current);
    }

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      delayedSync();
      window.setTimeout(() => renderer3DRef.current?.handleResize(), 60);
      window.setTimeout(() => renderer3DRef.current?.handleResize(), 220);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);

    return () => {
      if (timer1 !== null) window.clearTimeout(timer1);
      if (timer2 !== null) window.clearTimeout(timer2);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', delayedSync);
      window.screen?.orientation?.removeEventListener?.('change', delayedSync);
      window.visualViewport?.removeEventListener('resize', syncViewport);
      mediaQuery?.removeEventListener?.('change', delayedSync);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      ro?.disconnect();
    };
  }, []);

  useEffect(() => {
    const container = mainContainerRef.current;
    if (!container) return;

    const computeFittedSize = () => {
      const availW = container.clientWidth;
      const availH = container.clientHeight;
      if (availW <= 0 || availH <= 0) return;

      const ratio = arenaW / arenaH;
      let width = availW;
      let height = width / ratio;
      if (height > availH) {
        height = availH;
        width = height * ratio;
      }
      setFittedSize({
        width: Math.max(160, Math.floor(width)),
        height: Math.max(120, Math.floor(height)),
      });
    };

    computeFittedSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(computeFittedSize) : null;
    ro?.observe(container);
    window.addEventListener('resize', computeFittedSize);
    window.visualViewport?.addEventListener('resize', computeFittedSize);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', computeFittedSize);
      window.visualViewport?.removeEventListener('resize', computeFittedSize);
    };
  }, [
    arenaW,
    arenaH,
    viewport.isPhone,
    view3D,
    isFullscreen,
    Boolean(hud?.isBossSector),
    profile.hudSettings?.showSquadStrip,
    profile.hudSettings?.compactTopBar,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    soundEngine.unlock();

    setPaused(false);
    setSettingsOpen(false);
    setPhotoModeOpen(false);
    setPurchasedFieldUpgrades([]);
    setSurvivalShopWave(null);
    setPurchasedSurvivalItems([]);
    setSectorClearInfo(null);
    setGameOverInfo(null);
    setScoreSubmitted(false);
    setSubmitError(null);
    setSquadContribution(null);

    if (mode !== 'proving_grounds') {
      onUpdateProfile((prev) => ({
        ...prev,
        stats: { ...prev.stats, gamesPlayed: prev.stats.gamesPlayed + 1 },
      }));
    }

    const initialLayout = detectViewportLayout();
    const initialOrientation =
      initialLayout.isPhone && initialLayout.isPortrait ? 'portrait' : 'landscape';

    const engine = new TankGameEngine(canvas, {
      mode,
      difficulty,
      players: profileRef.current.players,
      versusBots,
      postFxEnabled: profileRef.current.postFxEnabled ?? true,
      autoAimEnabled: profileRef.current.autoAimEnabled ?? false,
      colorblindMode: profileRef.current.colorblindMode ?? false,
      crosshair: profileRef.current.crosshair ?? { style: 'tactical', color: '#FACC15' },
      secondaryWeapon: profileRef.current.secondaryWeapon ?? 'missile',
      soloWingmanEnabled: profileRef.current.soloWingmanEnabled ?? false,
      prestigeLevel: profileRef.current.prestigeLevel ?? 0,
      doctrines: profileRef.current.doctrines ?? {},
      initialOrientation,
      initialSector,
      initialBiome,
      mutators,
      callbacks: {
        onHudUpdate: (snap) => setHud(snap),
        onSectorClear: (info) => {
          setPurchasedFieldUpgrades([]);
          setPickedPerk(null);
          setPerkChoices(rollRunPerkChoices(hud?.activePerks ?? []));
          setSectorClearInfo(info);
        },
        onMasteryKill: (chassis, turret) => {
          if (mode === 'proving_grounds' || mode === 'tutorial') return;
          onUpdateProfile((prev) => {
            const baseM = prev.mastery ?? createDefaultMastery();
            return {
              ...prev,
              mastery: {
                chassis: {
                  ...baseM.chassis,
                  [chassis]: (baseM.chassis[chassis] ?? 0) + 1,
                },
                turrets: {
                  ...baseM.turrets,
                  [turret]: (baseM.turrets[turret] ?? 0) + 1,
                },
              },
            };
          });
        },
        onSurvivalShopOpen: (wave) => {
          setPurchasedSurvivalItems([]);
          setSurvivalShopWave(wave);
        },
        onTogglePause: () => {
          if (gameOverInfo || sectorClearInfo || survivalShopWave) return;
          setPaused((prev) => {
            const next = !prev;
            if (!next) {
              setSettingsOpen(false);
              setPhotoModeOpen(false);
            }
            engineRef.current?.setPaused(next);
            soundEngine.playPauseCue(next);
            return next;
          });
        },
        onContractProgress: (metric, delta) => {
          if (mode !== 'proving_grounds' && mode !== 'tutorial') {
            onContractProgress?.(metric, delta);
          }
        },
        onWeeklyProgress: (metric, delta) => {
          if (mode !== 'proving_grounds' && mode !== 'tutorial') {
            onWeeklyProgress?.(metric, delta);
          }
        },
        onGameOver: (info) => {
          setGameOverInfo(info);
          if (mode !== 'proving_grounds') {
            onUpdateProfile((prev) => {
              const rawSamples = info.matchSummary?.heatmapSamples ?? [];
              const step = rawSamples.length > 90 ? Math.ceil(rawSamples.length / 90) : 1;
              const compactSamples = rawSamples.filter((_, idx) => idx % step === 0).slice(0, 90);
              const historyEntry = {
                id: `run-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
                playedAt: new Date().toISOString(),
                mode,
                difficulty,
                score: info.score,
                sector: info.sector,
                kills: info.kills,
                scrapEarned: info.scrapEarned,
                mapWidth: info.matchSummary?.mapWidth ?? 960,
                mapHeight: info.matchSummary?.mapHeight ?? 576,
                heatmapSamples: compactSamples,
                detailedStats: info.matchSummary?.detailedStats ?? {
                  shotsFired: 0,
                  shotsHit: 0,
                  flankCrits: 0,
                  rearCrits: 0,
                  damageDealt: 0,
                  damageTaken: 0,
                },
              };
              const nextHistory = [historyEntry, ...(prev.matchHistory ?? [])].slice(0, 8);
              return {
                ...prev,
                stats: {
                  ...prev.stats,
                  bestScore: Math.max(prev.stats.bestScore, info.score),
                  highestSector: Math.max(prev.stats.highestSector, info.sector),
                  bestCombo: Math.max(prev.stats.bestCombo, info.bestCombo ?? 0),
                },
                matchHistory: nextHistory,
              };
            });

            const activeSquad = profileRef.current.squad;
            const memberId = profileRef.current.memberId;
            if (activeSquad && memberId && (info.score > 0 || info.kills > 0)) {
              contributeToSquad({
                squadId: activeSquad.id,
                memberId,
                callsign: profileRef.current.players[0]?.callsign || 'PILOTO-1',
                score: info.score,
                kills: info.kills,
              })
                .then((updatedSquad) => {
                  setSquadContribution({
                    tag: updatedSquad.tag,
                    name: updatedSquad.name,
                    score: info.score,
                    kills: info.kills,
                    rank: updatedSquad.rank,
                  });
                })
                .catch(() => {
                  // Ignore offline/deleted squad contribution errors
                });
            }
          }
        },
        onUnlockAchievement: (id) => {
          if (mode !== 'proving_grounds') {
            onUnlockAchievement(id);
          }
        },
        onScrapCollected: (amount) => {
          if (mode !== 'proving_grounds') {
            onUpdateProfile((prev) => ({ ...prev, scrap: prev.scrap + amount }));
          }
        },
        onCareerIncrement: (delta) => {
          if (mode === 'proving_grounds') return;
          onUpdateProfile((prev) => {
            const nextKills = prev.stats.totalKills + (delta.totalKills ?? 0);
            const nextJumps = prev.stats.jumpsInCombat + (delta.jumpsInCombat ?? 0);
            if (nextKills >= 50) {
              setTimeout(() => onUnlockAchievement('scrap_hunter'), 0);
            }
            if (nextJumps >= 25) {
              setTimeout(() => onUnlockAchievement('tactical_jumper'), 0);
            }
            return {
              ...prev,
              stats: {
                ...prev.stats,
                totalKills: nextKills,
                bossesDefeated: prev.stats.bossesDefeated + (delta.bossesDefeated ?? 0),
                sectorsCleared: prev.stats.sectorsCleared + (delta.sectorsCleared ?? 0),
                revivesPerformed: prev.stats.revivesPerformed + (delta.revivesPerformed ?? 0),
                jumpsInCombat: nextJumps,
              },
            };
          });
        },
        onBossDefeated: (info) => {
          if (mode === 'proving_grounds') return;
          onUpdateProfile((prev) => {
            const list = prev.bossTrophies ?? [];
            const existingIdx = list.findIndex((t) => t.id === info.trophyId);
            if (existingIdx >= 0) {
              const next = [...list];
              const existing = next[existingIdx];
              next[existingIdx] = {
                ...existing,
                bossName: info.bossName,
                sector: Math.max(existing.sector, info.sector),
                biome: info.biome,
                difficulty: info.difficulty,
                defeatCount: existing.defeatCount + 1,
              };
              return { ...prev, bossTrophies: next };
            }
            return {
              ...prev,
              bossTrophies: [
                ...list,
                {
                  id: info.trophyId,
                  bossName: info.bossName,
                  sector: info.sector,
                  biome: info.biome,
                  difficulty: info.difficulty,
                  obtainedAt: new Date().toISOString(),
                  defeatCount: 1,
                },
              ],
            };
          });
        },
      },
    });

    engineRef.current = engine;
    engine.setRender2DEnabled(!view3D);
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [mode, difficulty, initialSector, initialBiome, mutatorsKey, runId]);

  useEffect(() => {
    engineRef.current?.setViewportMode(isPhonePortrait ? 'portrait' : 'landscape');
  }, [isPhonePortrait]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setPaused(
      paused || Boolean(sectorClearInfo) || Boolean(survivalShopWave) || Boolean(gameOverInfo)
    );
  }, [paused, sectorClearInfo, survivalShopWave, gameOverInfo, runId]);

  useEffect(() => {
    soundEngine.setMusicPaused(paused);
    return () => {
      soundEngine.setMusicPaused(false);
    };
  }, [paused]);

  useEffect(() => {
    engineRef.current?.setPostFxEnabled(profile.postFxEnabled ?? true);
  }, [profile.postFxEnabled]);

  useEffect(() => {
    engineRef.current?.setAutoAimEnabled(profile.autoAimEnabled ?? false);
  }, [profile.autoAimEnabled]);

  useEffect(() => {
    engineRef.current?.setColorblindMode(profile.colorblindMode ?? false);
  }, [profile.colorblindMode]);

  useEffect(() => {
    engineRef.current?.setCrosshairConfig(
      profile.crosshair ?? { style: 'tactical', color: '#FACC15' }
    );
  }, [profile.crosshair]);

  useEffect(() => {
    hapticsEngine.setEnabled(profile.hapticsEnabled ?? true);
  }, [profile.hapticsEnabled]);

  useEffect(() => {
    engineRef.current?.setRender2DEnabled(!view3D);
  }, [view3D]);

  useEffect(() => {
    renderer3DRef.current?.setOptions({
      quality: profile.graphics3DQuality ?? 'high',
      cameraPreset: profile.camera3DPreset ?? 'tactical',
      laserSight: profile.laserSight3D ?? true,
    });
  }, [profile.graphics3DQuality, profile.camera3DPreset, profile.laserSight3D, view3D]);

  const cycleCamera3D = useCallback(() => {
    const order: CameraPreset3D[] = ['tactical', 'dynamic', 'close', 'aerial'];
    onUpdateProfile((prev) => {
      const cur = prev.camera3DPreset ?? 'tactical';
      const next = order[(order.indexOf(cur) + 1) % order.length];
      return { ...prev, camera3DPreset: next };
    });
  }, [onUpdateProfile]);

  const cycleQuality3D = useCallback(() => {
    const order: Quality3D[] = ['low', 'medium', 'high'];
    onUpdateProfile((prev) => {
      const cur = prev.graphics3DQuality ?? 'high';
      const next = order[(order.indexOf(cur) + 1) % order.length];
      return { ...prev, graphics3DQuality: next };
    });
  }, [onUpdateProfile]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const keyPBound = profileRef.current.players.some((pl) =>
        Object.values(pl.bindings).includes('KeyP')
      );
      if (
        (e.code === 'Escape' || (e.code === 'KeyP' && !keyPBound)) &&
        !e.repeat &&
        !gameOverInfo &&
        !sectorClearInfo &&
        !survivalShopWave
      ) {
        e.preventDefault();
        hapticsEngine.uiTap();
        if (paused && photoModeOpen) {
          setPhotoModeOpen(false);
          return;
        }
        if (paused && settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        setPaused((p) => {
          const next = !p;
          if (!next) {
            setSettingsOpen(false);
            setPhotoModeOpen(false);
          }
          engineRef.current?.setPaused(next);
          soundEngine.playPauseCue(next);
          return next;
        });
      } else if (
        e.code === 'KeyT' &&
        !e.repeat &&
        !paused &&
        !gameOverInfo &&
        !sectorClearInfo &&
        !survivalShopWave
      ) {
        hapticsEngine.uiTap();
        onUpdateProfile((p) => ({ ...p, autoAimEnabled: !(p.autoAimEnabled ?? false) }));
      } else if (
        e.code === 'KeyV' &&
        !e.repeat &&
        !paused &&
        !gameOverInfo &&
        !sectorClearInfo &&
        !survivalShopWave &&
        view3D &&
        !profileRef.current.players.some((pl) => Object.values(pl.bindings).includes('KeyV'))
      ) {
        e.preventDefault();
        hapticsEngine.uiTap();
        cycleCamera3D();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paused, photoModeOpen, settingsOpen, gameOverInfo, sectorClearInfo, survivalShopWave, view3D, cycleCamera3D, onUpdateProfile]);

  const handleTouchInput = useCallback((input: TouchInputState) => {
    engineRef.current?.setTouchInput(input);
  }, []);

  const handleTouchJump = useCallback(() => {
    engineRef.current?.triggerTouchJump();
  }, []);

  const handleTouchAbility = useCallback(() => {
    engineRef.current?.triggerTouchAbility();
  }, []);

  const handleAirStrike = useCallback(() => {
    engineRef.current?.triggerAirStrike();
  }, []);

  const handleSecondaryWeapon = useCallback(() => {
    engineRef.current?.triggerSecondaryWeapon(0);
  }, []);

  const handleChargeShot = useCallback(() => {
    engineRef.current?.triggerChargeShot(0);
  }, []);

  const togglePause = () => {
    if (gameOverInfo || sectorClearInfo || survivalShopWave) return;
    hapticsEngine.uiTap();
    const next = !paused;
    setPaused(next);
    if (!next) {
      setSettingsOpen(false);
      setPhotoModeOpen(false);
    }
    engineRef.current?.setPaused(next);
    soundEngine.playPauseCue(next);
  };

  const handleBuyFieldUpgrade = (kind: FieldUpgradeKind, cost: number) => {
    if (purchasedFieldUpgrades.includes(kind)) return;
    if (profile.scrap < cost) return;
    const applied = engineRef.current?.purchaseFieldUpgrade(kind) ?? false;
    if (!applied) return;
    hapticsEngine.uiTap();
    setPurchasedFieldUpgrades((prev) => [...prev, kind]);
    onUpdateProfile((prev) => ({
      ...prev,
      scrap: Math.max(0, prev.scrap - cost),
    }));
  };

  const handleBuySurvivalItem = (itemId: SurvivalShopItemId, cost: number) => {
    if (purchasedSurvivalItems.includes(itemId)) return;
    if (profile.scrap < cost) return;
    const applied = engineRef.current?.purchaseSurvivalShopItem(itemId) ?? false;
    if (!applied) return;
    hapticsEngine.uiTap();
    setPurchasedSurvivalItems((prev) => [...prev, itemId]);
    onUpdateProfile((prev) => ({
      ...prev,
      scrap: Math.max(0, prev.scrap - cost),
    }));
  };

  const handleCloseSurvivalShop = () => {
    hapticsEngine.uiTap();
    setSurvivalShopWave(null);
    engineRef.current?.resumeFromSurvivalShop();
  };

  const handleNextSector = () => {
    hapticsEngine.uiTap();
    setPurchasedFieldUpgrades([]);
    setSectorClearInfo(null);
    engineRef.current?.setPaused(false);
    engineRef.current?.advanceNextSector();
  };

  const handleToggleFullscreen = async () => {
    hapticsEngine.uiTap();
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.();
      } else {
        const rootEl = rootRef.current ?? document.documentElement;
        await rootEl.requestFullscreen?.();
      }
    } catch {
      // Ignored on browsers that disallow programmatic fullscreen
    }
  };

  const handleRestart = () => {
    hapticsEngine.uiTap();
    setRunId((id) => id + 1);
  };

  const handleSubmitLeaderboard = async () => {
    if (!gameOverInfo || mode === 'proving_grounds' || mode === 'tutorial' || scoreSubmitted) return;
    hapticsEngine.uiTap();
    setSubmittingScore(true);
    setSubmitError(null);
    try {
      const playersCount =
        mode === '1p_campaign' ||
        mode === 'conquest' ||
        mode === 'time_attack' ||
        mode === 'boss_rush' ||
        mode === 'survival' ||
        mode === 'daily_challenge'
          ? 1
          : mode === '2p_coop'
            ? 2
            : 4;
      await submitLeaderboardScore({
        callsign: profile.players[0].callsign || 'PILOTO-1',
        squadTag: profile.squad?.tag ?? null,
        squadName: profile.squad?.name ?? null,
        mode,
        difficulty,
        score: gameOverInfo.score,
        sector: gameOverInfo.sector,
        kills: gameOverInfo.kills,
        players: playersCount,
        dateKey: mode === 'daily_challenge' ? getTodayDateKey() : undefined,
      });
      setScoreSubmitted(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Error al enviar.');
    } finally {
      setSubmittingScore(false);
    }
  };

  const hapticsOn = profile.hapticsEnabled ?? true;
  const autoAimOn = profile.autoAimEnabled ?? false;
  const p1 = hud?.players[0];
  const hudCfg = {
    ...DEFAULT_HUD_SETTINGS,
    ...(profile.hudSettings ?? {}),
  };
  const hudOpacityClass = resolveHudOpacityClass(hudCfg.opacity);
  const corners: HudCornerPosition[] = ['top_left', 'top_right', 'bottom_left', 'bottom_right'];

  const getCornerPositionClass = (corner: HudCornerPosition): string => {
    const isBottom = corner === 'bottom_left' || corner === 'bottom_right';
    const isLeft = corner === 'top_left' || corner === 'bottom_left';
    const stackDir = isBottom ? 'flex-col-reverse' : 'flex-col';
    const alignItems = isLeft ? 'items-start' : 'items-end';

    if (viewport.isPhone) {
      if (corner === 'top_left') {
        const topOffset = mode === 'time_attack' || hud?.isBossSector ? 'top-28' : 'top-14';
        return `fixed ${topOffset} left-2.5 pl-[env(safe-area-inset-left)] ${stackDir} ${alignItems}`;
      }
      if (corner === 'top_right') {
        return `fixed top-14 right-2.5 pr-[env(safe-area-inset-right)] ${stackDir} ${alignItems}`;
      }
      if (corner === 'bottom_left') {
        const bottomOffset = viewport.showTouch ? 'bottom-32' : 'bottom-4';
        return `fixed ${bottomOffset} left-2.5 pl-[env(safe-area-inset-left)] ${stackDir} ${alignItems}`;
      }
      const bottomOffset = viewport.showTouch ? 'bottom-32' : 'bottom-4';
      return `fixed ${bottomOffset} right-2.5 pr-[env(safe-area-inset-right)] ${stackDir} ${alignItems}`;
    }

    if (corner === 'top_left') return `fixed top-12 left-2.5 ${stackDir} ${alignItems}`;
    if (corner === 'top_right') return `fixed top-12 right-2.5 ${stackDir} ${alignItems}`;
    if (corner === 'bottom_left') return `fixed bottom-2.5 left-2.5 ${stackDir} ${alignItems}`;
    return `fixed bottom-2.5 right-2.5 ${stackDir} ${alignItems}`;
  };

  return (
    <div
      ref={rootRef}
      className="combat-touch-lock fixed inset-0 h-dvh w-screen overflow-hidden bg-black p-0 gap-0 flex flex-col items-center justify-center select-none"
    >
      {/* Desktop Top Floating Tactical HUD (single sleek row, never shrinks viewport) */}
      {!viewport.isPhone && (
        <header
          className={`pointer-events-none fixed top-0 inset-x-0 z-30 flex items-center justify-between gap-2 px-2 py-1.5 transition-opacity duration-150 ${hudOpacityClass}`}
        >
          <div className="pointer-events-auto flex items-center gap-1.5 bg-[#03171f]/88 border border-cyan-400/30 px-2 py-1 text-[11px] min-w-0 shadow-[0_4px_14px_rgba(0,0,0,0.45)]">
            <span className="font-pixel text-amber-400 whitespace-nowrap text-[10px] shrink-0">
              {hudCfg.compactTopBar ? 'IB16' : 'IRON BASTION 16'}
            </span>
            {!hudCfg.compactTopBar && (
              <>
                <span className="hidden lg:inline text-slate-600">·</span>
                <span className="hidden lg:inline font-semibold text-white whitespace-nowrap">
                  {MODE_LABELS[mode]}
                </span>
                {mode !== 'proving_grounds' && (
                  <>
                    <span className="hidden xl:inline text-slate-600">·</span>
                    <span
                      className={`hidden xl:inline whitespace-nowrap font-semibold ${
                        difficulty === 'elite'
                          ? 'text-amber-300'
                          : difficulty === 'cadet'
                            ? 'text-emerald-300'
                            : 'text-cyan-100/85'
                      }`}
                    >
                      {DIFFICULTY_META[difficulty].name}
                    </span>
                  </>
                )}
              </>
            )}
            {hud && (
              <>
                <span className="text-slate-600">·</span>
                <span className="font-tabular text-cyan-100 whitespace-nowrap">
                  {mode === '4p_versus'
                    ? `R${hud.versusRound}`
                    : mode === '4p_koth'
                      ? 'Colina'
                      : mode === 'time_attack'
                        ? `Ol.${hud.sector}`
                        : `Sec ${hud.sector}`}
                </span>
                {!hudCfg.compactTopBar && (
                  <>
                    <span className="hidden 2xl:inline text-slate-600">·</span>
                    <span className="hidden 2xl:inline text-cyan-100/85 whitespace-nowrap">
                      {BIOME_THEMES[hud.biome].name}
                    </span>
                    <span className="hidden xl:inline text-slate-600">·</span>
                    {mode === 'proving_grounds' ? (
                      <button
                        type="button"
                        onClick={() => engineRef.current?.cycleWeather()}
                        title="Cambiar clima dinámico (Ventisca / Lluvia Ácida / Ceniza)"
                        className={`hidden xl:inline ${WEATHER_TEXT_CLASS[hud.weather]} whitespace-nowrap font-medium hover:underline cursor-pointer`}
                      >
                        {getWeatherGameplayEffects(hud.weather).label}
                      </button>
                    ) : (
                      <span
                        title={getWeatherGameplayEffects(hud.weather).handlingNote}
                        className={`hidden xl:inline ${WEATHER_TEXT_CLASS[hud.weather]} whitespace-nowrap font-medium`}
                      >
                        {getWeatherGameplayEffects(hud.weather).label}
                      </span>
                    )}
                  </>
                )}
                {hud.isNightSector && (
                  <span
                    title="Operación Nocturna · Faros de combate activos"
                    className="border border-indigo-400/55 bg-indigo-950/75 px-1 py-0.5 text-[10px] font-bold text-indigo-200 flex items-center gap-0.5 whitespace-nowrap shrink-0"
                  >
                    <Moon className="h-3 w-3 text-amber-300 shrink-0" />
                    <span className="hidden xl:inline">Noct.</span>
                  </span>
                )}
              </>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1 bg-[#03171f]/88 border border-cyan-400/30 px-2 py-1 shadow-[0_4px_14px_rgba(0,0,0,0.45)] overflow-x-auto max-w-[78vw]">
            {hud && mode !== 'proving_grounds' && (
              <div className="flex items-center gap-1.5 text-[11px] font-tabular pr-1.5 mr-0.5 border-r border-cyan-400/25 shrink-0">
                <span className="text-cyan-100/85">
                  Pts: <strong className="text-amber-400">{hud.score.toLocaleString('es-ES')}</strong>
                </span>
                {hud.streakMultiplier > 1 && (
                  <span className="text-emerald-400 font-bold">x{hud.streakMultiplier}</span>
                )}
                {activeMutatorMults.bonusPct > 0 && (
                  <span
                    className="border border-rose-500/50 bg-rose-950/50 px-1.5 py-0.5 text-[10px] font-bold text-rose-200 whitespace-nowrap"
                    title={
                      mutators
                        .map((id) => MUTATORS.find((m) => m.id === id)?.name ?? id)
                        .join(' · ') + ` (+${activeMutatorMults.bonusPct}%)`
                    }
                  >
                    Mut ({mutators.length}) x{activeMutatorMults.scoreMult.toFixed(2)}
                  </span>
                )}
                {mode === 'boss_rush' && hud.bossRushStage && (
                  <span className="border border-rose-500/50 bg-rose-950/50 px-1.5 py-0.5 text-[10px] font-bold text-rose-200 whitespace-nowrap">
                    Jefe {hud.bossRushStage}/4
                  </span>
                )}
                {mode === 'survival' && (
                  <span className="border border-violet-500/50 bg-violet-950/50 px-1.5 py-0.5 text-[10px] font-bold text-violet-200 whitespace-nowrap">
                    Oleada {hud.survivalWave ?? 1}
                  </span>
                )}
                {mode === 'daily_challenge' && (
                  <span className="border border-amber-500/50 bg-amber-950/50 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 whitespace-nowrap">
                    Desafío Diario
                  </span>
                )}
                {hud.objective && hud.objective.kind !== 'exterminate' && (
                  <span
                    className={`border px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                      hud.objective.done
                        ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
                        : 'border-sky-500/50 bg-sky-950/50 text-sky-200'
                    }`}
                  >
                    {hud.objective.label}:{' '}
                    {hud.objective.kind === 'capture_zone' || hud.objective.kind === 'escort_convoy'
                      ? `${hud.objective.progress}%`
                      : hud.objective.kind === 'fob_siege'
                        ? `${Math.max(0, hud.objective.total - hud.objective.progress)}s`
                        : `${hud.objective.progress}/${hud.objective.total}`}
                  </span>
                )}
                {hud.conquestBases && hud.conquestBases.length > 0 && (
                  <div className="flex items-center gap-1 whitespace-nowrap">
                    {hud.conquestBases.map((b) => {
                      const code = b.label.replace(/^Base\s+/i, '').charAt(0).toUpperCase();
                      return (
                        <span
                          key={b.id}
                          title={`${b.label}: ${b.owner === 'allied' ? 'Aliada' : `${b.progress}%`}`}
                          className={`border px-1.5 py-0.5 text-[10px] font-bold font-tabular ${
                            b.owner === 'allied'
                              ? 'border-emerald-500/60 bg-emerald-950/60 text-emerald-300'
                              : b.owner === 'neutral'
                                ? 'border-amber-500/60 bg-amber-950/60 text-amber-200'
                                : 'border-rose-500/50 bg-rose-950/50 text-rose-300'
                          }`}
                        >
                          {code}
                        </span>
                      );
                    })}
                  </div>
                )}
                {mode === '4p_koth' && hud.kothScores && (
                  <span className="border border-amber-500/50 bg-amber-950/50 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 whitespace-nowrap">
                    Líder: {Math.max(...hud.kothScores)}%
                  </span>
                )}
                {mode === 'time_attack' ? (
                  <span className="text-cyan-100/85">Bajas: {hud.totalKills}</span>
                ) : (
                  mode !== '4p_versus' &&
                  mode !== '4p_koth' && (
                    <span className={hud.portalActive ? 'text-emerald-400 font-bold' : 'text-cyan-100/85'}>
                      {hud.portalActive ? 'PORTAL' : `Enem: ${hud.enemiesRemaining}`}
                    </span>
                  )
                )}
                {hud.activeEvent && (
                  <span className="border border-amber-400/70 bg-amber-950/60 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 flex items-center gap-1 whitespace-nowrap">
                    <AlertTriangle className="h-3 w-3 text-amber-300 shrink-0" />
                    <span>
                      {hud.activeEvent.label} ({Math.ceil(hud.activeEvent.remainingSec)}s)
                    </span>
                  </span>
                )}
                {hud.wingmanAlive && (
                  <div className="flex items-center gap-0.5 border border-sky-400/50 bg-sky-950/40 p-0.5 text-[9px] font-bold">
                    <Bot className="h-3 w-3 text-sky-300 mx-0.5 shrink-0" />
                    {(
                      [
                        { id: 'follow', label: 'SEG' },
                        { id: 'attack', label: 'ATK' },
                        { id: 'defend', label: 'CUB' },
                      ] as const
                    ).map((opt) => {
                      const active = (hud.wingmanOrder ?? 'follow') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            hapticsEngine.uiTap();
                            engineRef.current?.setWingmanOrder(opt.id);
                          }}
                          title={
                            opt.id === 'follow'
                              ? 'Ordenar a la IA: Seguir'
                              : opt.id === 'attack'
                                ? 'Ordenar a la IA: Atacar libremente'
                                : 'Ordenar a la IA: Cubrirte de cerca'
                          }
                          className={`px-1.5 py-0.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-sky-400 text-slate-950'
                              : 'text-sky-200 hover:bg-sky-800/60'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {hud && p1 && p1.abilityName && (
              <button
                type="button"
                disabled={!p1.abilityReady}
                onClick={(e) => {
                  e.currentTarget.blur();
                  hapticsEngine.uiTap();
                  handleTouchAbility();
                }}
                title={`${p1.abilityName} · Tecla [Shift / C]`}
                className={`bevel-btn relative overflow-hidden px-2.5 py-1 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  p1.abilityActive
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                    : p1.abilityReady
                      ? 'bg-emerald-500/20 hover:bg-emerald-500/35 border-emerald-400 text-emerald-200 cursor-pointer'
                      : 'bg-[#05232e] border-cyan-400/45 text-cyan-200/70 cursor-not-allowed'
                }`}
              >
                <Zap className="h-3.5 w-3.5 shrink-0" />
                <span className="font-tabular">
                  {p1.abilityActive
                    ? 'Activa'
                    : p1.abilityReady
                      ? `${p1.abilityName.split(' ')[0]} [C]`
                      : `${Math.ceil(p1.abilityCooldown ?? 0)}s`}
                </span>
                {!p1.abilityReady && (
                  <span
                    className="absolute bottom-0 left-0 h-0.5 bg-emerald-400/75"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          Math.round(
                            (1 -
                              (p1.abilityCooldown ?? 0) /
                                Math.max(0.5, p1.abilityMaxCooldown ?? 1)) *
                              100
                          )
                        )
                      )}%`,
                    }}
                  />
                )}
              </button>
            )}

            {hud && p1 && p1.chargeShotSupported && (
              <button
                type="button"
                disabled={!p1.chargeShotReady}
                onClick={(e) => {
                  e.currentTarget.blur();
                  hapticsEngine.uiTap();
                  handleChargeShot();
                }}
                title="Disparo de Potencia (2.15× daño perforante) · Tecla [Q]"
                className={`bevel-btn relative overflow-hidden px-2.5 py-1 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  p1.chargeShotReady
                    ? 'bg-cyan-500/20 hover:bg-cyan-500/35 border-cyan-400 text-cyan-200 cursor-pointer'
                    : 'bg-[#05232e] border-cyan-400/45 text-cyan-200/70 cursor-not-allowed'
                }`}
              >
                <Flame className="h-3.5 w-3.5 shrink-0" />
                <span className="font-tabular">
                  {p1.chargeShotReady
                    ? 'Potencia [Q]'
                    : `Potencia ${Math.ceil(p1.chargeShotCooldown ?? 0)}s`}
                </span>
                {!p1.chargeShotReady && (
                  <span
                    className="absolute bottom-0 left-0 h-0.5 bg-cyan-400/75"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          Math.round(
                            (1 -
                              (p1.chargeShotCooldown ?? 0) /
                                Math.max(0.5, p1.chargeShotMaxCooldown ?? 3)) *
                              100
                          )
                        )
                      )}%`,
                    }}
                  />
                )}
              </button>
            )}

            {hud && (
              <button
                type="button"
                disabled={(hud.secondaryAmmo ?? 0) <= 0}
                onClick={(e) => {
                  e.currentTarget.blur();
                  hapticsEngine.uiTap();
                  handleSecondaryWeapon();
                }}
                title={`${SECONDARY_WEAPONS[hud.secondaryKind ?? 'missile'].name} · Clic der. o [E]`}
                className={`bevel-btn px-2.5 py-1 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  (hud.secondaryAmmo ?? 0) > 0
                    ? 'bg-rose-500/20 hover:bg-rose-500/35 border-rose-400 text-rose-200 cursor-pointer'
                    : 'bg-[#05232e] border-cyan-400/45 text-cyan-200/50 cursor-not-allowed'
                }`}
              >
                <Rocket className="h-3.5 w-3.5 shrink-0" />
                <span className="font-tabular">
                  {hud.secondaryKind === 'emp'
                    ? 'PEM'
                    : hud.secondaryKind === 'mines'
                      ? 'Minas'
                      : hud.secondaryKind === 'napalm'
                        ? 'Napalm'
                        : hud.secondaryKind === 'rail_salvo'
                          ? 'Rail'
                          : hud.secondaryKind === 'cryo_nova'
                            ? 'Crio'
                            : 'Misil'}{' '}
                  [RMB/E] {hud.secondaryAmmo ?? 0}/{hud.secondaryMaxAmmo ?? 3}
                </span>
              </button>
            )}

            {hud && (
              <button
                type="button"
                disabled={!hud.airStrikeReady}
                onClick={(e) => {
                  e.currentTarget.blur();
                  hapticsEngine.uiTap();
                  handleAirStrike();
                }}
                title={`Ataque Aéreo (${hud.airStrikeCraftName}) · Tecla [R]`}
                className={`bevel-btn relative overflow-hidden px-2.5 py-1 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  hud.airStrikeActive
                    ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                    : hud.airStrikeReady
                      ? 'bg-amber-500/20 hover:bg-amber-500/35 border-amber-400 text-amber-200 cursor-pointer'
                      : 'bg-[#05232e] border-cyan-400/45 text-cyan-200/70 cursor-not-allowed'
                }`}
              >
                <Plane className="h-3.5 w-3.5 shrink-0" />
                <span className="font-tabular">
                  {hud.airStrikeActive
                    ? 'En vuelo'
                    : hud.airStrikeReady
                      ? 'Aéreo [R]'
                      : `Aéreo ${Math.ceil(hud.airStrikeCooldown)}s`}
                </span>
                {!hud.airStrikeReady && (
                  <span
                    className="absolute bottom-0 left-0 h-0.5 bg-amber-400/75"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          Math.round(
                            (1 - hud.airStrikeCooldown / Math.max(1, hud.airStrikeMaxCooldown)) *
                              100
                          )
                        )
                      )}%`,
                    }}
                  />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                hapticsEngine.uiTap();
                onUpdateProfile((p) => {
                  const next = !p.musicEnabled;
                  soundEngine.setSettings(next, next);
                  return { ...p, musicEnabled: next, sfxEnabled: next };
                });
              }}
              className="bevel-btn bg-[#05232e] hover:bg-[#093645] p-1 text-cyan-100/85 flex items-center justify-center shrink-0"
              title="Alternar música y audio"
              aria-label="Audio"
            >
              {profile.musicEnabled ? <Volume2 className="h-3.5 w-3.5 text-amber-400" /> : <VolumeX className="h-3.5 w-3.5 text-cyan-200/50" />}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                const next = !hapticsOn;
                hapticsEngine.setEnabled(next);
                if (next) hapticsEngine.uiTap();
                onUpdateProfile((p) => ({ ...p, hapticsEnabled: next }));
              }}
              className={`bevel-btn p-1 flex items-center justify-center shrink-0 ${
                hapticsOn
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-[#05232e] text-cyan-200/70 hover:bg-[#093645]'
              }`}
              title="Alternar respuesta háptica y vibración"
              aria-label="Háptica"
            >
              <Vibrate className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                hapticsEngine.uiTap();
                onUpdateProfile((p) => ({ ...p, autoAimEnabled: !(p.autoAimEnabled ?? false) }));
              }}
              className={`bevel-btn p-1 flex items-center justify-center shrink-0 ${
                autoAimOn
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-[#05232e] text-cyan-200/70 hover:bg-[#093645]'
              }`}
              title="Alternar apuntado automático (Auto-Aim) · Tecla [T]"
              aria-label="Auto-Aim"
            >
              <Crosshair className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                hapticsEngine.uiTap();
                onUpdateProfile((p) => ({ ...p, postFxEnabled: !(p.postFxEnabled ?? true) }));
              }}
              className={`bevel-btn p-1 flex items-center justify-center shrink-0 ${
                (profile.postFxEnabled ?? true)
                  ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                  : 'bg-[#05232e] text-cyan-200/70 hover:bg-[#093645]'
              }`}
              title="Alternar color grading y aberración cromática (Post-FX)"
              aria-label="Post-FX"
            >
              <Sparkles className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                hapticsEngine.uiTap();
                onUpdateProfile((p) => ({ ...p, crtEnabled: !p.crtEnabled }));
              }}
              className={`bevel-btn p-1 flex items-center justify-center shrink-0 ${
                profile.crtEnabled
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-[#05232e] text-cyan-200/70 hover:bg-[#093645]'
              }`}
              title="Alternar filtro CRT"
              aria-label="CRT"
            >
              <Monitor className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                hapticsEngine.uiTap();
                toggleView3D();
              }}
              className={`bevel-btn px-1.5 py-1 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 ${
                view3D
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-[#05232e] text-cyan-200/70 hover:bg-[#093645]'
              }`}
              title="Alternar renderizado 3D WebGL / 2D clásico"
            >
              <Box className="h-3.5 w-3.5" />
              <span>{view3D ? '3D' : '2D'}</span>
            </button>

            {view3D && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    hapticsEngine.uiTap();
                    cycleCamera3D();
                  }}
                  className="bevel-btn bg-[#05232e] hover:bg-[#093645] border-sky-500/40 px-1.5 py-1 text-[11px] text-sky-300 flex items-center gap-1 whitespace-nowrap shrink-0"
                  title="Cambiar cámara 3D (Táctica / Dinámica / Cercana / Aérea)"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">
                    {profile.camera3DPreset === 'dynamic'
                      ? 'Dinám.'
                      : profile.camera3DPreset === 'close'
                        ? 'Cerca'
                        : profile.camera3DPreset === 'aerial'
                          ? 'Aérea'
                          : 'Táctica'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    hapticsEngine.uiTap();
                    cycleQuality3D();
                  }}
                  className="bevel-btn bg-[#05232e] hover:bg-[#093645] px-1.5 py-1 text-[11px] text-cyan-100/85 flex items-center whitespace-nowrap shrink-0"
                  title="Cambiar calidad gráfica 3D (Baja / Media / Alta)"
                >
                  <span>
                    {profile.graphics3DQuality === 'low'
                      ? 'Baja'
                      : profile.graphics3DQuality === 'medium'
                        ? 'Media'
                        : 'Alta'}
                  </span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                handleToggleFullscreen();
              }}
              className="bevel-btn bg-[#05232e] hover:bg-[#093645] p-1 text-cyan-100 flex items-center justify-center shrink-0"
              title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5 text-amber-300" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                togglePause();
              }}
              className="bevel-btn bg-[#072e3b] hover:bg-[#0b4355] px-2 py-1 text-[11px] font-semibold text-white flex items-center gap-1 whitespace-nowrap shrink-0"
              title="Pausa [Esc / P]"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span className="hidden lg:inline">{paused ? 'Reanudar' : 'Pausa'}</span>
            </button>
          </div>
        </header>
      )}

      {/* Desktop Boss Bar or Escort Convoy Bar if active (floated cleanly over viewport) */}
      {!viewport.isPhone && hud?.isBossSector && (
        <div className={`pointer-events-none fixed top-11 left-1/2 -translate-x-1/2 z-[25] w-[min(90vw,740px)] bg-[#03171f]/80 border border-red-500/40 px-2.5 py-1 transition-opacity duration-150 ${hudOpacityClass}`}>
          <div className="flex items-center justify-between text-[11px] font-bold text-red-300 mb-0.5 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="truncate">{hud.bossName}</span>
              <span className="px-1.5 py-0.5 border border-red-500/50 bg-red-950/70 text-[10px] font-tabular text-red-200 whitespace-nowrap">
                FASE {hud.bossPhase === 3 ? 'III' : hud.bossPhase === 2 ? 'II' : 'I'}
              </span>
              {hud.bossTelegraphLabel && (
                <span className="px-1.5 py-0.5 border border-rose-400/90 bg-rose-600/30 text-[10px] font-bold text-rose-100 whitespace-nowrap">
                  {hud.bossTelegraphLabel}
                </span>
              )}
              {hud.bossWeakpointExposed && (
                <span className="px-1.5 py-0.5 border border-amber-400/80 bg-amber-500/20 text-[10px] font-bold text-amber-200 whitespace-nowrap">
                  ¡NÚCLEOS EXPUESTOS!
                </span>
              )}
            </div>
            <span className="font-tabular shrink-0">
              {hud.bossHp} / {hud.bossMaxHp} HP
              {hud.bossMaxShield && hud.bossMaxShield > 0 && hud.bossShield && hud.bossShield > 0
                ? ` · ESC ${Math.ceil(hud.bossShield)}`
                : ''}
            </span>
          </div>
          <div className="h-2 w-full bg-[#041d26] border border-red-900">
            <div
              className={`h-full transition-all duration-100 ${
                hud.bossWeakpointExposed
                  ? 'bg-amber-400'
                  : hud.bossPhase === 3
                    ? 'bg-rose-500'
                    : hud.bossPhase === 2
                      ? 'bg-orange-500'
                      : 'bg-red-500'
              }`}
              style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
            />
          </div>
          {hud.bossMaxShield && hud.bossMaxShield > 0 && hud.bossShield && hud.bossShield > 0 ? (
            <div className="h-1 w-full bg-[#041d26] border-x border-b border-cyan-900/80">
              <div
                className="h-full bg-cyan-400 transition-all duration-100"
                style={{ width: `${Math.max(0, (hud.bossShield / hud.bossMaxShield) * 100)}%` }}
              />
            </div>
          ) : null}
        </div>
      )}

      {!viewport.isPhone && hud?.convoy && hud.convoy.hp > 0 && !hud.convoy.reached && (
        <div className={`pointer-events-none fixed top-11 left-1/2 -translate-x-1/2 z-[25] w-[min(90vw,740px)] bg-[#03171f]/80 border border-cyan-500/40 px-2.5 py-1 transition-opacity duration-150 ${hudOpacityClass}`}>
          <div className="flex items-center justify-between text-[11px] font-bold text-cyan-200 mb-0.5">
            <span>
              Convoy Blindado ·{' '}
              <span className={hud.convoy.escorted ? 'text-emerald-300' : 'text-amber-300'}>
                {hud.convoy.escorted ? 'Escoltado (+Velocidad / +Reparación)' : 'Acércate para acelerar'}
              </span>
            </span>
            <span className="font-tabular">
              HP {hud.convoy.hp}/{hud.convoy.maxHp} · Ruta {hud.convoy.progress}%
            </span>
          </div>
          <div className="h-2 w-full bg-[#041d26] border border-cyan-900">
            <div
              className="h-full bg-cyan-400 transition-all duration-100"
              style={{ width: `${Math.max(0, (hud.convoy.hp / Math.max(1, hud.convoy.maxHp)) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {!viewport.isPhone && hud?.fobSiege && hud.fobSiege.hp > 0 && (
        <div className={`pointer-events-none fixed top-11 left-1/2 -translate-x-1/2 z-[25] w-[min(90vw,740px)] bg-[#03171f]/80 border border-sky-500/40 px-2.5 py-1 transition-opacity duration-150 ${hudOpacityClass}`}>
          <div className="flex items-center justify-between text-[11px] font-bold mb-0.5">
            <span className={hud.fobSiege.underAttack ? 'text-rose-300 animate-pulse' : 'text-sky-200'}>
              Base Aliada (FOB) · Oleada {hud.fobSiege.wavesSpawned}{' '}
              {hud.fobSiege.underAttack ? '· ¡BAJO FUEGO!' : '· Perímetro activo'}
            </span>
            <span className="font-tabular text-cyan-200">
              HP {hud.fobSiege.hp}/{hud.fobSiege.maxHp} · {hud.fobSiege.remainingSec > 0 ? `Resiste ${hud.fobSiege.remainingSec}s` : 'Asegurada'}
            </span>
          </div>
          <div className="h-2 w-full bg-[#041d26] border border-sky-900">
            <div
              className={`h-full transition-all duration-100 ${hud.fobSiege.underAttack ? 'bg-rose-500' : 'bg-sky-400'}`}
              style={{ width: `${Math.max(0, (hud.fobSiege.hp / Math.max(1, hud.fobSiege.maxHp)) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Main 60 FPS Canvas Viewport (Full-viewport edge-to-edge in 3D, maximized crisp aspect ratio in 2D) */}
      <main
        ref={mainContainerRef}
        className="relative flex-1 min-h-0 h-full w-full flex items-center justify-center overflow-hidden m-0 p-0"
      >
        <div
          style={
            !view3D && fittedSize
              ? { width: `${fittedSize.width}px`, height: `${fittedSize.height}px` }
              : undefined
          }
          onContextMenu={(e) => e.preventDefault()}
          className={`relative bg-black overflow-hidden flex items-center justify-center ${
            view3D || viewport.isPhone
              ? 'h-full w-full'
              : 'border border-cyan-400/25 shadow-2xl'
          }`}
        >
          <canvas
            ref={canvasRef}
            width={arenaW}
            height={arenaH}
            onTouchStart={(e) => {
              if (!viewport.isPhone || paused || sectorClearInfo || gameOverInfo) return;
              if (e.touches.length === 1) {
                const t = e.touches[0];
                canvasSwipeStartRef.current = { x: t.clientX, y: t.clientY };
                const now = performance.now();
                if (now - canvasLastTapRef.current < 260) {
                  engineRef.current?.triggerTouchJump();
                  hapticsEngine.uiTap();
                  canvasLastTapRef.current = 0;
                } else {
                  canvasLastTapRef.current = now;
                }
              }
            }}
            onTouchEnd={(e) => {
              if (!viewport.isPhone || paused || sectorClearInfo || gameOverInfo) return;
              const start = canvasSwipeStartRef.current;
              canvasSwipeStartRef.current = null;
              if (!start || e.changedTouches.length !== 1) return;
              const end = e.changedTouches[0];
              const dy = start.y - end.clientY;
              const dx = Math.abs(end.clientX - start.x);
              if (dy > 48 && dy > dx * 1.4) {
                engineRef.current?.triggerTouchJump();
                hapticsEngine.uiTap();
              }
            }}
            className={`pixel-canvas block w-full h-full cursor-crosshair touch-none ${
              view3D ? 'opacity-0' : ''
            } ${
              p1 && p1.hp > 0 && p1.hp <= p1.maxHp * 0.3
                ? 'crt-danger-flicker chromatic-glitch-intense'
                : ''
            }`}
          />
          {view3D && (
            <div
              ref={canvas3DMountRef}
              className="pointer-events-none absolute inset-0 z-[5]"
            />
          )}
          {profile.crtEnabled && (
            <div className="crt-overlay pointer-events-none absolute inset-0 z-10" />
          )}
          {!paused &&
            !sectorClearInfo &&
            !gameOverInfo &&
            hud?.radioComms && (() => {
              const rc = hud.radioComms;
              const pct = Math.max(0, Math.min(100, Math.round((rc.ttl / Math.max(0.1, rc.maxTtl)) * 100)));
              const txActive = soundEngine.isRadioTransmitting() || rc.ttl > rc.maxTtl * 0.45;
              const toneStyle =
                rc.tone === 'alert'
                  ? 'border-rose-400/85 text-rose-100'
                  : rc.tone === 'warn'
                    ? 'border-amber-400/85 text-amber-100'
                    : rc.tone === 'success'
                      ? 'border-emerald-400/85 text-emerald-100'
                      : 'border-cyan-400/85 text-cyan-100';
              const barStyle =
                rc.tone === 'alert'
                  ? 'bg-rose-400'
                  : rc.tone === 'warn'
                    ? 'bg-amber-400'
                    : rc.tone === 'success'
                      ? 'bg-emerald-400'
                      : 'bg-cyan-400';
              const txBadgeStyle =
                rc.tone === 'alert'
                  ? 'bg-rose-500/25 border-rose-400/70 text-rose-200'
                  : rc.tone === 'warn'
                    ? 'bg-amber-500/25 border-amber-400/70 text-amber-200'
                    : rc.tone === 'success'
                      ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-200'
                      : 'bg-cyan-500/25 border-cyan-400/70 text-cyan-200';
              return (
                <div
                  role="status"
                  aria-live="polite"
                  className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-[22] w-[min(92%,520px)] ${
                    viewport.isPhone ? 'top-16' : hudCfg.showSquadStrip ? 'bottom-16' : 'bottom-3'
                  }`}
                >
                  <div className={`relative overflow-hidden bg-[#03131b]/95 border px-3 py-1.5 shadow-[0_8px_26px_rgba(0,0,0,0.78)] ${toneStyle}`}>
                    <div className="flex items-center justify-between gap-2 text-[9px] uppercase tracking-[0.14em] opacity-85 mb-0.5 border-b border-white/10 pb-0.5">
                      <div className="flex items-center gap-1.5 font-mono">
                        <span
                          className={`inline-flex items-center gap-1 border px-1 py-0 text-[8px] font-bold ${txBadgeStyle}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 ${barStyle} ${txActive ? 'animate-ping' : 'opacity-60'}`}
                          />
                          {txActive ? 'TX' : 'RX'}
                        </span>
                        <span>{rc.channel ?? 'VHF-1 · MANDO'}</span>
                      </div>
                      <div className="flex items-end gap-0.5 h-2.5" aria-hidden="true">
                        <span className={`w-0.5 ${barStyle} ${txActive ? 'h-2.5 animate-pulse' : 'h-1 opacity-40'}`} />
                        <span className={`w-0.5 ${barStyle} ${txActive ? 'h-1.5 animate-pulse' : 'h-0.5 opacity-40'}`} />
                        <span className={`w-0.5 ${barStyle} ${txActive ? 'h-2.5 animate-pulse' : 'h-1 opacity-40'}`} />
                        <span className={`w-0.5 ${barStyle} ${txActive ? 'h-2 animate-pulse' : 'h-0.5 opacity-40'}`} />
                        <span className={`w-0.5 ${barStyle} ${txActive ? 'h-1 animate-pulse' : 'h-0.5 opacity-40'}`} />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-[11px]">
                      <Radio className={`h-3.5 w-3.5 shrink-0 text-current ${txActive ? 'animate-pulse' : ''}`} />
                      <span className="font-tactical font-bold uppercase tracking-wider shrink-0 opacity-95">
                        [{rc.speaker}]
                      </span>
                      <span className="truncate font-medium">{rc.text}</span>
                    </div>
                    <div
                      className={`absolute bottom-0 left-0 h-0.5 transition-all duration-100 ${barStyle}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })()}
          {!paused &&
            !sectorClearInfo &&
            !gameOverInfo &&
            p1 &&
            p1.alive &&
            p1.hp > 0 &&
            (p1.hp <= p1.maxHp * 0.3 || (hud?.damageIndicators?.length ?? 0) > 0) && (() => {
              const isLowHp = p1.hp <= p1.maxHp * 0.3;
              const hasShieldHit = (hud?.damageIndicators ?? []).some((i) => i.shield);
              const hasHullHit = (hud?.damageIndicators ?? []).some((i) => !i.shield);
              const vigColor = hasHullHit
                ? 'rgba(225,29,72,0.38)'
                : hasShieldHit
                  ? 'rgba(6,182,212,0.34)'
                  : 'rgba(220,38,38,0.28)';
              return (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 z-[12] transition-opacity duration-150 ${
                    isLowHp && !hasHullHit && !hasShieldHit ? 'opacity-75' : 'opacity-95'
                  }`}
                  style={{
                    boxShadow: `inset 0 0 ${hasHullHit || hasShieldHit ? '96px 18px' : '72px 10px'} ${vigColor}`,
                  }}
                />
              );
            })()}
          {!paused &&
            !sectorClearInfo &&
            !gameOverInfo &&
            ((hud?.damageIndicators?.length ?? 0) > 0 || Boolean(hud?.hitmarker)) && (
              <div className="pointer-events-none absolute inset-0 z-[15] flex items-center justify-center overflow-hidden">
                <svg
                  viewBox="-160 -160 320 320"
                  className="h-[min(62vw,62vh)] w-[min(62vw,62vh)]"
                  aria-hidden="true"
                >
                  {(hud?.damageIndicators ?? []).map((ind) => {
                    const deg = (ind.angle * 180) / Math.PI;
                    const alpha = Math.max(0, Math.min(1, ind.ttl / Math.max(0.01, ind.maxTtl))) * ind.intensity;
                    const strokeCol = ind.shield ? '#22d3ee' : '#fb7185';
                    const glowCol = ind.shield ? '#0891b2' : '#e11d48';
                    return (
                      <g key={ind.id} transform={`rotate(${deg})`} opacity={alpha}>
                        <path
                          d="M 108 -34 A 113 113 0 0 1 108 34"
                          fill="none"
                          stroke={glowCol}
                          strokeWidth="12"
                          strokeLinecap="round"
                          opacity="0.38"
                        />
                        <path
                          d="M 110 -30 A 114 114 0 0 1 110 30"
                          fill="none"
                          stroke={strokeCol}
                          strokeWidth="4.5"
                          strokeLinecap="round"
                        />
                        <polygon points="124,0 112,-8 112,8" fill={strokeCol} />
                      </g>
                    );
                  })}
                  {hud?.hitmarker && (() => {
                    const hm = hud.hitmarker;
                    const k = Math.max(0, Math.min(1, hm.ttl / Math.max(0.01, hm.maxTtl)));
                    const color =
                      hm.kind === 'kill'
                        ? '#fb7185'
                        : hm.kind === 'crit'
                          ? '#facc15'
                          : '#e2e8f0';
                    const outer = hm.kind === 'kill' ? 20 : hm.kind === 'crit' ? 18 : 14;
                    const inner = hm.kind === 'kill' ? 7 : 6;
                    const sw = hm.kind === 'kill' ? 3.2 : hm.kind === 'crit' ? 2.8 : 2.2;
                    return (
                      <g key={`hm-${hm.id}`} opacity={k}>
                        {(hm.kind === 'crit' || hm.kind === 'kill') && (
                          <circle
                            cx="0"
                            cy="0"
                            r={outer + (1 - k) * 14}
                            fill="none"
                            stroke={color}
                            strokeWidth="2"
                            opacity={k * 0.65}
                          />
                        )}
                        <line x1={-outer} y1={-outer} x2={-inner} y2={-inner} stroke={color} strokeWidth={sw} strokeLinecap="round" />
                        <line x1={outer} y1={-outer} x2={inner} y2={-inner} stroke={color} strokeWidth={sw} strokeLinecap="round" />
                        <line x1={-outer} y1={outer} x2={-inner} y2={inner} stroke={color} strokeWidth={sw} strokeLinecap="round" />
                        <line x1={outer} y1={outer} x2={inner} y2={inner} stroke={color} strokeWidth={sw} strokeLinecap="round" />
                      </g>
                    );
                  })()}
                </svg>
              </div>
            )}

          {!paused &&
            !sectorClearInfo &&
            !gameOverInfo &&
            corners.map((corner) => {
              const showRadarHere =
                hudCfg.showRadar && Boolean(hud?.radar) && hudCfg.radarPosition === corner;
              const showKillFeedHere =
                hudCfg.showKillFeed &&
                (hud?.killFeed?.length ?? 0) > 0 &&
                hudCfg.killFeedPosition === corner;
              if (!showRadarHere && !showKillFeedHere) return null;
              const feedAlign: 'left' | 'right' = corner.endsWith('left') ? 'left' : 'right';
              return (
                <div
                  key={corner}
                  className={`pointer-events-none z-20 flex gap-2 transition-opacity duration-150 ${hudOpacityClass} ${getCornerPositionClass(corner)}`}
                >
                  {showRadarHere && hud?.radar && (
                    <TacticalRadar
                      radar={hud.radar}
                      mode={mode}
                      isPhone={viewport.isPhone}
                      paused={paused}
                    />
                  )}
                  {showKillFeedHere && (
                    <KillFeedOverlay
                      entries={hud?.killFeed ?? []}
                      isPhone={viewport.isPhone}
                      embedded
                      align={feedAlign}
                    />
                  )}
                </div>
              );
            })}

          {/* On-Screen Chronometer & Streak Multiplier for Time Attack */}
          {mode === 'time_attack' &&
            hud &&
            hud.timeRemaining !== null &&
            !paused &&
            !sectorClearInfo &&
            !gameOverInfo && (() => {
              const t = Math.max(0, hud.timeRemaining);
              const mins = Math.floor(t / 60);
              const secs = Math.floor(t % 60);
              const tenths = Math.floor((t * 10) % 10);
              const clockText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
              const urgent = t <= 10;
              const warning = !urgent && t <= 25;
              const streakPct =
                hud.comboTimer > 0
                  ? Math.max(0, Math.min(100, Math.round((hud.comboTimer / Math.max(0.1, hud.comboMaxTimer)) * 100)))
                  : 0;
              return (
                <div
                  className={`pointer-events-none select-none z-20 transition-opacity duration-150 ${hudOpacityClass} ${
                    viewport.isPhone
                      ? 'fixed top-14 left-2.5 pl-[env(safe-area-inset-left)]'
                      : hud?.isBossSector
                        ? 'fixed top-24 left-1/2 -translate-x-1/2'
                        : 'fixed top-12 left-1/2 -translate-x-1/2'
                  }`}
                >
                  <div
                    className={`bg-[#041d26]/88 border shadow-[0_2px_12px_rgba(0,0,0,0.45)] px-3.5 py-2 flex items-center gap-3.5 ${
                      urgent
                        ? 'border-red-500/90'
                        : warning
                          ? 'border-amber-400/85'
                          : 'border-cyan-400/50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Timer
                        className={`h-4 w-4 shrink-0 ${
                          urgent
                            ? 'text-red-400'
                            : warning
                              ? 'text-amber-400'
                              : 'text-sky-300'
                        }`}
                      />
                      <span
                        className={`font-pixel font-tabular text-sm sm:text-base leading-none ${
                          urgent
                            ? 'text-red-400'
                            : warning
                              ? 'text-amber-300'
                              : 'text-white'
                        }`}
                      >
                        {clockText}
                      </span>
                    </div>

                    <span className="h-4 w-px bg-slate-700" aria-hidden="true" />

                    <div className="flex flex-col items-start gap-1 min-w-[78px]">
                      <div className="w-full flex items-center justify-between gap-2 leading-none">
                        <span className="font-pixel text-[9px] text-cyan-200/70">RACHA</span>
                        <span
                          className={`font-pixel font-tabular text-[11px] leading-none ${
                            hud.streakMultiplier >= 4
                              ? 'text-emerald-400'
                              : hud.streakMultiplier >= 2
                                ? 'text-amber-300'
                                : 'text-cyan-100/85'
                          }`}
                        >
                          x{hud.streakMultiplier}
                        </span>
                      </div>
                      <div className="w-full h-1 bg-[#05232e] border border-cyan-400/35">
                        <div
                          className={`h-full transition-all duration-75 ${
                            hud.streakMultiplier >= 4
                              ? 'bg-emerald-400'
                              : hud.streakMultiplier >= 2
                                ? 'bg-amber-400'
                                : 'bg-sky-400'
                          }`}
                          style={{ width: `${streakPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

          {/* Universal Active Kill Streak / Combo Banner (all modes except Time Attack clock box) */}
          {hud &&
            hud.timeRemaining === null &&
            hud.combo >= 2 &&
            hud.comboTimer > 0 &&
            !gameOverInfo &&
            (() => {
              const tier = getStreakTierInfo(hud.combo, mode);
              const pct = Math.max(
                0,
                Math.min(100, Math.round((hud.comboTimer / Math.max(0.1, hud.comboMaxTimer)) * 100))
              );
              const borderCls =
                tier.accent === 'emerald'
                  ? 'border-emerald-400/90'
                  : tier.accent === 'orange'
                    ? 'border-orange-400/90'
                    : tier.accent === 'amber'
                      ? 'border-amber-400/90'
                      : 'border-sky-400/80';
              const textCls =
                tier.accent === 'emerald'
                  ? 'text-emerald-300'
                  : tier.accent === 'orange'
                    ? 'text-orange-300'
                    : tier.accent === 'amber'
                      ? 'text-amber-300'
                      : 'text-sky-300';
              const barCls =
                tier.accent === 'emerald'
                  ? 'bg-emerald-400'
                  : tier.accent === 'orange'
                    ? 'bg-orange-400'
                    : tier.accent === 'amber'
                      ? 'bg-amber-400'
                      : 'bg-sky-400';
              return (
                <div
                  className={`pointer-events-none select-none z-20 transition-opacity duration-150 ${hudOpacityClass} ${
                    viewport.isPhone
                      ? 'fixed top-14 left-2.5 pl-[env(safe-area-inset-left)]'
                      : hud.isBossSector
                        ? 'fixed top-24 left-1/2 -translate-x-1/2'
                        : 'fixed top-12 left-1/2 -translate-x-1/2'
                  }`}
                >
                  <div
                    className={`bg-[#041d26]/90 border ${borderCls} shadow-[0_2px_14px_rgba(0,0,0,0.5)] px-3 py-1.5 min-w-[148px] flex flex-col gap-1`}
                  >
                    <div className="flex items-center justify-between gap-2.5 leading-none">
                      <span className={`font-pixel font-tabular text-xs font-bold ${textCls}`}>
                        x{hud.combo}
                      </span>
                      <span className={`font-pixel text-[10px] tracking-wide ${textCls}`}>
                        {tier.label || 'COMBO'}
                      </span>
                    </div>
                    {tier.bonusLabel && (
                      <div className="text-[9px] font-bold text-cyan-100/85 tracking-wide leading-none text-center">
                        {tier.bonusLabel}
                      </div>
                    )}
                    <div className="w-full h-1 bg-[#05232e] border border-white/15">
                      <div
                        className={`h-full transition-all duration-75 ${barCls}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })()}

          {/* Phone Fullscreen Translucent Floating HUD (Portrait & Landscape) */}
          {viewport.isPhone && (
            <div className={`pointer-events-none fixed top-2 inset-x-2.5 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)] z-20 flex items-start justify-between gap-2 transition-opacity duration-150 ${hudOpacityClass}`}>
              <div className="flex flex-col gap-1 min-w-0">
                {p1 && (
                  <div className="bg-[#041d26]/82 border border-white/15 px-2.5 py-1.5 text-xs font-tabular flex flex-wrap items-center gap-2 text-cyan-50">
                    <span className="font-bold text-amber-400">P1</span>
                    <div className={`${isPhonePortrait ? 'w-14' : 'w-20'} h-2 bg-[#062834]/84 border border-white/15`}>
                      <div
                        className="h-full bg-emerald-400 transition-all duration-75"
                        style={{ width: `${Math.max(0, Math.round((p1.hp / p1.maxHp) * 100))}%` }}
                      />
                    </div>
                    {p1.maxShield > 0 && (
                      <div className="w-10 h-2 bg-[#062834]/84 border border-white/15">
                        <div
                          className="h-full bg-sky-400"
                          style={{ width: `${Math.round((p1.shield / p1.maxShield) * 100)}%` }}
                        />
                      </div>
                    )}
                    {!isPhonePortrait && (
                      <span className="text-cyan-100">
                        {p1.hp}/{p1.maxHp}
                      </span>
                    )}
                    {hud && (
                      <>
                        <span className="text-white/25">·</span>
                        <span>
                          {mode === '4p_versus'
                            ? `R${hud.versusRound}`
                            : mode === '4p_koth'
                              ? 'KOTH'
                              : mode === 'time_attack'
                                ? `O${hud.sector}`
                                : `Sec ${hud.sector}`}
                        </span>
                        {mode !== 'proving_grounds' && (
                          <>
                            <span className="text-white/25">·</span>
                            <span className="text-amber-300 font-bold">
                              {hud.score.toLocaleString('es-ES')}
                            </span>
                            {mode === 'time_attack' ? (
                              <span className="text-emerald-300 font-bold">
                                K:{hud.totalKills}
                              </span>
                            ) : (
                              mode !== '4p_versus' &&
                              mode !== '4p_koth' && (
                                <span className={hud.portalActive ? 'text-emerald-400 font-bold' : 'text-cyan-100/85'}>
                                  {hud.portalActive ? 'PORTAL' : `E:${hud.enemiesRemaining}`}
                                </span>
                              )
                            )}
                          </>
                        )}
                        {hud.weather !== 'clear' && (
                          <>
                            <span className="text-white/25">·</span>
                            <span className={`${WEATHER_TEXT_CLASS[hud.weather]} font-medium`}>
                              {getWeatherGameplayEffects(hud.weather).label}
                            </span>
                          </>
                        )}
                      </>
                    )}
                  </div>
                )}

                {hud?.isBossSector && (
                  <div className="bg-[#041d26]/88 border border-red-500/40 px-2.5 py-1.5 w-60">
                    <div className="flex items-center justify-between text-[10px] font-bold text-red-300 mb-0.5 gap-1.5">
                      <span className="truncate">
                        {hud.bossName} · F{hud.bossPhase ?? 1}
                      </span>
                      <span className="font-tabular shrink-0">
                        {hud.bossTelegraphLabel
                          ? hud.bossTelegraphLabel
                          : hud.bossWeakpointExposed
                            ? '¡NÚCLEOS!'
                            : hud.bossHp}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#041d26]/86 border border-red-900/70">
                      <div
                        className={`h-full transition-all duration-100 ${
                          hud.bossWeakpointExposed
                            ? 'bg-amber-400'
                            : hud.bossPhase === 3
                              ? 'bg-rose-500'
                              : hud.bossPhase === 2
                                ? 'bg-orange-500'
                                : 'bg-red-500'
                        }`}
                        style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {hud?.convoy && hud.convoy.hp > 0 && !hud.convoy.reached && (
                  <div className="bg-[#041d26]/82 border border-cyan-500/40 px-2.5 py-1.5 w-60">
                    <div className="flex items-center justify-between text-[10px] font-bold text-cyan-200 mb-0.5">
                      <span className="truncate">
                        CONVOY {hud.convoy.escorted ? '· ESCOLTA' : ''}
                      </span>
                      <span className="font-tabular">{hud.convoy.progress}%</span>
                    </div>
                    <div className="h-2 w-full bg-[#041d26]/86 border border-cyan-900/70">
                      <div
                        className="h-full bg-cyan-400 transition-all duration-100"
                        style={{ width: `${Math.max(0, (hud.convoy.hp / Math.max(1, hud.convoy.maxHp)) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {hud?.fobSiege && hud.fobSiege.hp > 0 && (
                  <div className={`bg-[#041d26]/82 border px-2.5 py-1.5 w-60 ${hud.fobSiege.underAttack ? 'border-rose-500/70' : 'border-sky-500/40'}`}>
                    <div className="flex items-center justify-between text-[10px] font-bold text-sky-200 mb-0.5">
                      <span className="truncate">
                        BASE FOB {hud.fobSiege.underAttack ? '· ¡ATAQUE!' : ''}
                      </span>
                      <span className="font-tabular">
                        {hud.fobSiege.remainingSec > 0 ? `${hud.fobSiege.remainingSec}s` : 'SEGURA'}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#041d26]/86 border border-sky-900/70">
                      <div
                        className={`h-full transition-all duration-100 ${hud.fobSiege.underAttack ? 'bg-rose-500' : 'bg-sky-400'}`}
                        style={{ width: `${Math.max(0, (hud.fobSiege.hp / Math.max(1, hud.fobSiege.maxHp)) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    hapticsEngine.uiTap();
                    toggleView3D();
                  }}
                  className={`border p-2 text-[11px] font-bold leading-none ${
                    view3D
                      ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-300'
                      : 'bg-[#041d26]/82 border-white/20 text-cyan-100/85'
                  }`}
                  title="Alternar renderizado 3D WebGL / 2D clásico"
                >
                  {view3D ? '3D' : '2D'}
                </button>
                {view3D && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      hapticsEngine.uiTap();
                      cycleCamera3D();
                    }}
                    className="border p-2 text-[11px] font-bold leading-none bg-[#041d26]/82 border-sky-400/50 text-sky-300"
                    title="Cambiar cámara 3D"
                  >
                    {profile.camera3DPreset === 'dynamic'
                      ? 'DIN'
                      : profile.camera3DPreset === 'close'
                        ? 'CER'
                        : profile.camera3DPreset === 'aerial'
                          ? 'AER'
                          : 'TAC'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    hapticsEngine.uiTap();
                    onUpdateProfile((p) => {
                      const next = !p.musicEnabled;
                      soundEngine.setSettings(next, next);
                      return { ...p, musicEnabled: next, sfxEnabled: next };
                    });
                  }}
                  className="bg-[#041d26]/82 border border-white/20 hover:bg-[#062834]/88 p-2 text-cyan-100"
                  title="Alternar música y audio"
                >
                  {profile.musicEnabled ? <Volume2 className="h-4 w-4 text-amber-400" /> : <VolumeX className="h-4 w-4 text-cyan-200/70" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !hapticsOn;
                    hapticsEngine.setEnabled(next);
                    if (next) hapticsEngine.uiTap();
                    onUpdateProfile((p) => ({ ...p, hapticsEnabled: next }));
                  }}
                  className={`border p-2 ${
                    hapticsOn
                      ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-300'
                      : 'bg-[#041d26]/82 border-white/20 text-cyan-200/70'
                  }`}
                  title="Alternar vibración háptica"
                >
                  <Vibrate className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  className="bg-[#041d26]/82 border border-white/20 hover:bg-[#062834]/88 p-2 text-cyan-100"
                  title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                >
                  {isFullscreen ? <Minimize2 className="h-4 w-4 text-sky-300" /> : <Maximize2 className="h-4 w-4 text-sky-300" />}
                </button>
                <button
                  type="button"
                  onClick={togglePause}
                  className="bg-[#041d26]/82 border border-white/20 hover:bg-[#062834]/88 p-2 text-white"
                  title={paused ? 'Reanudar' : 'Pausa'}
                >
                  {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {/* PAUSED Modal, Tactical Photo Mode, or In-Game Settings/HUD Overlay */}
          {paused && !sectorClearInfo && !gameOverInfo && (
            photoModeOpen ? (
              <PhotoModeModal
                is3D={view3D}
                renderFrame={(canvas, opts) => {
                  if (view3D && renderer3DRef.current) {
                    renderer3DRef.current.capturePhoto3D(canvas, opts);
                  } else {
                    engineRef.current?.renderPhotoModeFrame(canvas, opts);
                  }
                }}
                onClose={() => setPhotoModeOpen(false)}
              />
            ) : settingsOpen ? (
              <SettingsModal
                profile={profile}
                initialTab="hud"
                onUpdateProfile={onUpdateProfile}
                onClose={() => setSettingsOpen(false)}
              />
            ) : (
              <PauseModal
                profile={profile}
                activePerks={hud?.activePerks ?? []}
                onUpdateProfile={onUpdateProfile}
                onOpenPhotoMode={() => setPhotoModeOpen(true)}
                onOpenSettings={() => setSettingsOpen(true)}
                onResume={togglePause}
                onRestart={handleRestart}
                onExitToMenu={onExitToMenu}
              />
            )
          )}

          {/* Sector Clear Overlay + Between-Sector Field Shop */}
          {sectorClearInfo && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#021218]/86 p-2 sm:p-3 overflow-hidden">
              <div className="bastion-panel p-4 sm:p-6 w-full max-w-xl max-h-[92dvh] overflow-y-auto overscroll-contain text-center space-y-4">
                <h3 className="font-pixel text-xs sm:text-sm text-emerald-400">
                  SECTOR {sectorClearInfo.sector} DESPEJADO
                </h3>
                <div className="border border-cyan-400/35 bg-[#05212b]/92 p-3 text-xs space-y-1.5 text-left">
                  <div className="flex justify-between">
                    <span className="text-cyan-200/70">Puntuación acumulada</span>
                    <span className="font-tabular font-bold text-amber-400">
                      {sectorClearInfo.score.toLocaleString('es-ES')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-cyan-200/70">Chatarra recogida</span>
                    <span className="font-tabular font-bold text-white">
                      +{sectorClearInfo.scrapEarned}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-cyan-200/70">Daño recibido en sector</span>
                    <span className="font-tabular text-cyan-100">
                      {sectorClearInfo.damageTakenInSector === 0
                        ? '0 (Bonificación Intocable +500)'
                        : sectorClearInfo.damageTakenInSector}
                    </span>
                  </div>
                </div>

                {/* Between-Sector Field Shop */}
                <div className="border border-cyan-400/35 bg-[#041d26]/92 p-3 text-left space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                      <Wrench className="h-3.5 w-3.5 shrink-0" />
                      <span>Taller Táctico de Sector</span>
                    </span>
                    <span className="text-xs font-tabular text-cyan-100/85">
                      Chatarra:{' '}
                      <strong className="text-amber-400">{profile.scrap}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {FIELD_SHOP_ITEMS.map((item) => {
                      const bought = purchasedFieldUpgrades.includes(item.id);
                      const canAfford = profile.scrap >= item.cost;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={bought || !canAfford}
                          onClick={() => handleBuyFieldUpgrade(item.id, item.cost)}
                          className={`bevel-btn p-2.5 text-left flex flex-col justify-between gap-1.5 transition-colors ${
                            bought
                              ? 'bg-emerald-950/50 border-emerald-500/70 text-emerald-200 cursor-default'
                              : canAfford
                                ? 'bg-[#05232e] hover:bg-[#093645] border-cyan-400/45 text-cyan-50'
                                : 'bg-[#041d26]/86 border-cyan-400/25 text-cyan-200/50 cursor-not-allowed'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold">{item.name}</span>
                            <span
                              className={`text-[11px] font-tabular font-bold shrink-0 ${
                                bought
                                  ? 'text-emerald-300'
                                  : canAfford
                                    ? 'text-amber-400'
                                    : 'text-slate-600'
                              }`}
                            >
                              {bought ? 'ADQUIRIDO' : `${item.cost} Ch.`}
                            </span>
                          </div>
                          <div className="text-[11px] text-cyan-200/70 leading-snug">
                            {item.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Roguelite 1-of-3 Run Perk Picker */}
                {mode !== 'tutorial' && perkChoices.length > 0 && (
                  <div className="border border-cyan-400/35 bg-[#041d26]/92 p-3 text-left space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        <span>Elige 1 Ventaja de Campaña (Gratis)</span>
                      </span>
                      {pickedPerk && (
                        <span className="text-[11px] font-semibold text-emerald-300">
                          ¡Activada!
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {perkChoices.map((pid) => {
                        const perk = RUN_PERKS.find((p) => p.id === pid);
                        if (!perk) return null;
                        const selected = pickedPerk === pid;
                        const disabled = pickedPerk !== null && !selected;
                        return (
                          <button
                            key={pid}
                            type="button"
                            disabled={disabled || selected}
                            onClick={() => {
                              setPickedPerk(pid);
                              engineRef.current?.applyPerk(pid);
                              soundEngine.playUpgrade();
                            }}
                            className={`bevel-btn p-2.5 text-left flex flex-col gap-1 transition-colors ${
                              selected
                                ? 'bg-emerald-950/50 border-emerald-400 text-emerald-100'
                                : disabled
                                  ? 'bg-[#041d26]/74 border-cyan-400/35 text-cyan-200/50 cursor-not-allowed'
                                  : 'bg-[#05232e] hover:bg-[#093645] border-sky-500/50 text-cyan-50'
                            }`}
                          >
                            <div className="text-xs font-bold leading-tight">{perk.name}</div>
                            <div className="text-[10px] font-tabular font-bold text-amber-300">
                              {perk.shortLabel}
                            </div>
                            <div className="text-[10px] text-cyan-200/70 leading-snug">
                              {perk.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleNextSector}
                  className="bevel-btn w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-300 py-2.5 text-xs font-bold"
                >
                  {mode === 'boss_rush'
                    ? 'Siguiente Acorazado'
                    : `Desplegar en Sector ${sectorClearInfo.sector + 1}`}
                </button>
              </div>
            </div>
          )}

          {/* Survival Between-Waves Tactical Shop */}
          {survivalShopWave !== null && !gameOverInfo && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/82 p-2 sm:p-3 overflow-hidden">
              <div className="bastion-panel p-4 sm:p-6 w-full max-w-xl max-h-[92dvh] overflow-y-auto overscroll-contain text-center space-y-4">
                <div className="flex items-center justify-center gap-2 text-violet-300">
                  <ShoppingBag className="h-5 w-5" />
                  <h3 className="font-pixel text-xs sm:text-sm">
                    TIENDA TÁCTICA · OLEADA {survivalShopWave}
                  </h3>
                </div>
                <div className="flex items-center justify-between border border-cyan-400/35 bg-[#05212b]/92 px-3 py-2 text-xs">
                  <span className="text-cyan-100/85">Refuerzos entre oleadas de Supervivencia</span>
                  <span className="font-tabular text-cyan-100/85">
                    Chatarra: <strong className="text-amber-400">{profile.scrap}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                  {SURVIVAL_SHOP_ITEMS.map((item) => {
                    const bought = purchasedSurvivalItems.includes(item.id);
                    const canAfford = profile.scrap >= item.cost;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={bought || !canAfford}
                        onClick={() => handleBuySurvivalItem(item.id, item.cost)}
                        className={`bevel-btn p-2.5 text-left flex flex-col justify-between gap-1.5 transition-colors ${
                          bought
                            ? 'bg-emerald-950/50 border-emerald-500/70 text-emerald-200 cursor-default'
                            : canAfford
                              ? 'bg-[#05232e] hover:bg-[#093645] border-cyan-400/45 text-cyan-50'
                              : 'bg-[#041d26]/86 border-cyan-400/25 text-cyan-200/50 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">{item.name}</span>
                          <span
                            className={`text-[11px] font-tabular font-bold shrink-0 ${
                              bought
                                ? 'text-emerald-300'
                                : canAfford
                                  ? 'text-amber-400'
                                  : 'text-slate-600'
                            }`}
                          >
                            {bought ? 'ADQUIRIDO' : `${item.cost} Ch.`}
                          </span>
                        </div>
                        <div className="text-[11px] text-cyan-200/70 leading-snug">{item.desc}</div>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleCloseSurvivalShop}
                  className="bevel-btn w-full bg-violet-500 hover:bg-violet-400 text-white border-violet-300 py-2.5 text-xs font-bold"
                >
                  Iniciar Oleada {survivalShopWave}
                </button>
              </div>
            </div>
          )}

          {/* Game Over / Victory Overlay */}
          {gameOverInfo && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#021218]/88 p-2 sm:p-3 overflow-hidden">
              <div className="bastion-panel p-5 sm:p-6 w-full max-w-lg max-h-[92dvh] overflow-y-auto overscroll-contain text-center space-y-4">
                <h3
                  className={`font-pixel text-sm sm:text-base ${
                    gameOverInfo.victory ? 'text-amber-400' : 'text-red-400'
                  }`}
                >
                  {gameOverInfo.victory
                    ? mode === 'time_attack'
                      ? 'TIEMPO AGOTADO · TIME ATTACK'
                      : `VICTORIA · ${gameOverInfo.winnerCallsign ?? 'CAMPEÓN'}`
                    : 'BASTIÓN CAÍDO'}
                </h3>

                <div className="border border-cyan-400/35 bg-[#05212b]/92 p-3 text-xs space-y-1.5 text-left">
                  <div className="flex justify-between">
                    <span className="text-cyan-200/70">Puntuación final</span>
                    <span className="font-tabular font-bold text-amber-400">
                      {gameOverInfo.score.toLocaleString('es-ES')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-cyan-200/70">
                      {mode === 'time_attack' ? 'Oleada alcanzada' : 'Sector / Ronda'}
                    </span>
                    <span className="font-tabular text-white">{gameOverInfo.sector}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-cyan-200/70">Bajas totales</span>
                    <span className="font-tabular text-white">{gameOverInfo.kills}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-cyan-200/70">Chatarra obtenida</span>
                    <span className="font-tabular text-emerald-400">
                      +{gameOverInfo.scrapEarned}
                    </span>
                  </div>
                </div>

                {gameOverInfo.matchSummary && gameOverInfo.matchSummary.players.length > 0 && (
                  <div className="border border-cyan-400/35 bg-[#041d26]/92 p-3 text-left space-y-2 max-h-48 overflow-y-auto">
                    <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
                      <span>Resumen de Combate y MVP</span>
                      {gameOverInfo.matchSummary.objectivesDone > 0 && (
                        <span className="font-tabular text-sky-300">
                          Obj: {gameOverInfo.matchSummary.objectivesDone}
                        </span>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {gameOverInfo.matchSummary.players.map((pl) => {
                        const acc =
                          pl.shotsFired > 0
                            ? Math.min(100, Math.round((pl.shotsHit / pl.shotsFired) * 100))
                            : 0;
                        return (
                          <div
                            key={pl.id}
                            className={`border px-2.5 py-1.5 text-[11px] ${
                              pl.isMvp
                                ? 'border-amber-400/70 bg-amber-950/25'
                                : 'border-cyan-400/35 bg-[#05212b]/92'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-white flex items-center gap-1.5 truncate">
                                <span
                                  className="h-2 w-2 shrink-0"
                                  style={{ backgroundColor: PLAYER_COLORS[pl.id % PLAYER_COLORS.length] }}
                                />
                                {pl.callsign}
                                {pl.isMvp && (
                                  <span className="border border-amber-400/70 bg-amber-500/20 px-1 py-0 text-[9px] font-bold text-amber-300">
                                    MVP
                                  </span>
                                )}
                              </span>
                              <span className="font-tabular text-cyan-100/85 shrink-0">
                                {pl.kills} bajas · {acc}% prec.
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-tabular text-cyan-200/70">
                              <span>Daño: <strong className="text-cyan-100">{pl.damageDealt}</strong></span>
                              <span>Recibido: <strong className="text-rose-300">{pl.damageTaken}</strong></span>
                              <span>Flanco/Retag.: <strong className="text-amber-300">{pl.flankCrits}/{pl.rearCrits}</strong></span>
                              {pl.revives > 0 && (
                                <span>Rescates: <strong className="text-emerald-300">{pl.revives}</strong></span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {gameOverInfo.matchSummary.medals && gameOverInfo.matchSummary.medals.length > 0 && (
                      <div className="pt-1.5 border-t border-cyan-400/35 space-y-1">
                        <div className="text-[10px] font-bold text-amber-300">Medallas tácticas</div>
                        <div className="flex flex-wrap gap-1.5">
                          {gameOverInfo.matchSummary.medals.map((md) => {
                            const cls =
                              md.accent === 'emerald'
                                ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
                                : md.accent === 'sky'
                                  ? 'border-sky-500/50 bg-sky-950/40 text-sky-200'
                                  : md.accent === 'rose'
                                    ? 'border-rose-500/50 bg-rose-950/40 text-rose-200'
                                    : md.accent === 'violet'
                                      ? 'border-violet-500/50 bg-violet-950/40 text-violet-200'
                                      : 'border-amber-500/50 bg-amber-950/40 text-amber-200';
                            return (
                              <span
                                key={md.id}
                                title={md.desc}
                                className={`border px-2 py-0.5 text-[10px] font-bold ${cls}`}
                              >
                                {md.label}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {squadContribution && (
                  <div className="border border-amber-500/45 bg-amber-950/25 px-3 py-2 text-xs text-amber-200 flex items-center justify-between gap-2">
                    <span className="truncate">
                      Escuadrón <strong>[{squadContribution.tag}]</strong>
                      {squadContribution.rank ? ` (#${squadContribution.rank})` : ''}
                    </span>
                    <span className="font-tabular font-bold text-amber-300 shrink-0">
                      +{squadContribution.score.toLocaleString('es-ES')} pts · +{squadContribution.kills} bajas
                    </span>
                  </div>
                )}

                {mode !== 'proving_grounds' && (
                  <div>
                    <button
                      type="button"
                      disabled={submittingScore || scoreSubmitted}
                      onClick={handleSubmitLeaderboard}
                      className={`bevel-btn w-full py-2 text-xs font-semibold flex items-center justify-center gap-2 ${
                        scoreSubmitted
                          ? 'bg-emerald-900/50 border-emerald-600 text-emerald-300'
                          : 'bg-sky-600 hover:bg-sky-500 border-sky-400 text-white'
                      }`}
                    >
                      <Trophy className="h-3.5 w-3.5" />
                      {scoreSubmitted
                        ? 'Puntuación registrada'
                        : submittingScore
                          ? 'Registrando...'
                          : 'Registrar en Clasificación'}
                    </button>
                    {submitError && (
                      <div className="mt-1.5 text-xs text-red-400">{submitError}</div>
                    )}
                  </div>
                )}

                {gameOverInfo.matchSummary && gameOverInfo.matchSummary.detailedStats && (
                  <button
                    type="button"
                    onClick={() => setShowTelemetryModal(true)}
                    className="bevel-btn w-full bg-[#072e3b] hover:bg-[#0b4355] border-cyan-400/55 text-sky-300 py-2.5 text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Activity className="h-4 w-4" />
                    Ver Mapa de Calor y Telemetría
                  </button>
                )}

                {showTelemetryModal && gameOverInfo.matchSummary && (
                  <MatchHeatmapModal
                    score={gameOverInfo.score}
                    sector={gameOverInfo.sector}
                    kills={gameOverInfo.kills}
                    scrapEarned={gameOverInfo.scrapEarned}
                    matchSummary={gameOverInfo.matchSummary}
                    heatmapSamples={gameOverInfo.matchSummary.heatmapSamples}
                    detailedStats={gameOverInfo.matchSummary.detailedStats}
                    mapWidth={gameOverInfo.matchSummary.mapWidth}
                    mapHeight={gameOverInfo.matchSummary.mapHeight}
                    onClose={() => setShowTelemetryModal(false)}
                  />
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      hapticsEngine.uiTap();
                      downloadMatchCardPng({
                        victory: gameOverInfo.victory,
                        mode,
                        difficulty,
                        score: gameOverInfo.score,
                        sector: gameOverInfo.sector,
                        kills: gameOverInfo.kills,
                        scrapEarned: gameOverInfo.scrapEarned,
                        winnerCallsign: gameOverInfo.winnerCallsign,
                        matchSummary: gameOverInfo.matchSummary,
                      });
                    }}
                    className="bevel-btn flex-1 bg-sky-700 hover:bg-sky-600 border-sky-400 text-white py-2 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Tarjeta PNG
                  </button>
                  {onOpenGarage && (
                    <button
                      type="button"
                      onClick={() => {
                        hapticsEngine.uiTap();
                        onOpenGarage();
                      }}
                      className="bevel-btn flex-1 bg-emerald-700 hover:bg-emerald-600 border-emerald-400 text-white py-2 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      Garaje
                    </button>
                  )}
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="bevel-btn flex-1 bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-110 text-slate-950 border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.32)] py-2 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Jugar de Nuevo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      hapticsEngine.uiTap();
                      onExitToMenu();
                    }}
                    className="bevel-btn flex-1 bg-[#072e3b] hover:bg-[#0b4355] text-cyan-100 py-2 text-xs font-semibold"
                  >
                    Menú
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Phone: floating translucent twin-stick controls over the screen in BOTH Portrait & Landscape */}
      {viewport.isPhone &&
        viewport.showTouch &&
        !paused &&
        !sectorClearInfo &&
        !gameOverInfo && (
          <TouchControls
            layout="overlay"
            onInputChange={handleTouchInput}
            onJump={handleTouchJump}
            onAirStrike={handleAirStrike}
            airStrikeReady={hud?.airStrikeReady ?? false}
            airStrikeCooldown={hud?.airStrikeCooldown ?? 0}
            airStrikeMaxCooldown={hud?.airStrikeMaxCooldown ?? 28}
            airStrikeActive={hud?.airStrikeActive ?? false}
            onSecondaryWeapon={handleSecondaryWeapon}
            secondaryAmmo={hud?.secondaryAmmo ?? 0}
            secondaryMaxAmmo={hud?.secondaryMaxAmmo ?? 3}
            secondaryKind={hud?.secondaryKind ?? 'missile'}
            onChargeShot={p1?.chargeShotSupported ? handleChargeShot : undefined}
            chargeShotReady={p1?.chargeShotReady ?? false}
            chargeShotCooldown={p1?.chargeShotCooldown ?? 0}
            chargeShotMaxCooldown={p1?.chargeShotMaxCooldown ?? 2.6}
            onAbility={handleTouchAbility}
            abilityReady={p1?.abilityReady ?? false}
            abilityCooldown={p1?.abilityCooldown ?? 0}
            abilityMaxCooldown={p1?.abilityMaxCooldown ?? 8}
            abilityActive={p1?.abilityActive ?? false}
            abilityLabel={
              p1?.abilityName ? p1.abilityName.split(' ')[0].toUpperCase().slice(0, 6) : 'HAB'
            }
            leftHanded={Boolean(hudCfg.touchLeftHanded)}
            scale={hudCfg.touchScale ?? 1}
            opacity={hudCfg.touchOpacity ?? 0.9}
          />
        )}

      {/* Desktop Bottom Squad Status Strip (compact floating overlay, high-contrast HP/shield/ammo readouts) */}
      {!viewport.isPhone && hudCfg.showSquadStrip && hud && hud.players.length > 0 && (
        <footer
          className={`pointer-events-none fixed bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-end justify-center gap-2 max-w-[calc(100vw-24px)] transition-opacity duration-150 ${hudOpacityClass}`}
        >
          {hud.players.map((p) => {
            const color = PLAYER_COLORS[p.id % PLAYER_COLORS.length];
            const hpPct = Math.max(0, Math.min(100, Math.round((p.hp / Math.max(1, p.maxHp)) * 100)));
            const isLowHp = p.alive && !p.downed && hpPct <= 30;
            const isMidHp = p.alive && !p.downed && hpPct > 30 && hpPct <= 55;
            const hpBarColor = p.downed
              ? '#EF4444'
              : isLowHp
                ? '#FB7185'
                : isMidHp
                  ? '#FBBF24'
                  : color;
            const shieldPct =
              p.maxShield > 0
                ? Math.max(0, Math.min(100, Math.round((p.shield / p.maxShield) * 100)))
                : 0;
            const isPrestigeGold = p.id === 0 && (profile.prestigeLevel ?? 0) > 0;
            const isP1 = p.id === 0;
            const secKind = hud.secondaryKind ?? 'missile';
            const secShort =
              secKind === 'emp'
                ? 'PEM'
                : secKind === 'mines'
                  ? 'MINAS'
                  : secKind === 'napalm'
                    ? 'NAPALM'
                    : secKind === 'rail_salvo'
                      ? 'RAIL'
                      : secKind === 'cryo_nova'
                        ? 'CRIO'
                        : 'MISIL';
            const secAmmo = hud.secondaryAmmo ?? 0;
            const secMax = Math.max(1, hud.secondaryMaxAmmo ?? 3);

            return (
              <div
                key={p.id}
                className={`border px-2.5 py-1.5 flex flex-col gap-1 ${
                  isP1 && hud.players.length === 1
                    ? 'min-w-[330px] max-w-[410px]'
                    : isP1
                      ? 'min-w-[270px] max-w-[340px]'
                      : 'min-w-[165px] max-w-[220px]'
                } ${
                  isLowHp
                    ? 'border-rose-400 bg-[#1a070d]/92 shadow-[0_0_16px_rgba(244,63,94,0.38)]'
                    : isPrestigeGold
                      ? 'border-amber-400 bg-[#0d121a]/90 shadow-[0_0_12px_rgba(250,204,21,0.22)]'
                      : 'border-cyan-400/45 bg-[#03171f]/90'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] gap-2 leading-none">
                  <span className="font-bold truncate flex items-center gap-1" style={{ color }}>
                    {isPrestigeGold ? `★P${profile.prestigeLevel} · ` : ''}P{p.id + 1} · {p.callsign}
                    {isLowHp && (
                      <span className="px-1 py-0.5 bg-rose-500/25 border border-rose-400/80 text-rose-200 text-[9px] font-black tracking-wide">
                        CRÍTICO
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-2 shrink-0 font-tabular">
                    {(p.overchargeStacks ?? 0) > 0 && (
                      <span className="text-[10px] font-bold text-amber-300">
                        +{p.overchargeStacks! * 15}%
                      </span>
                    )}
                    <span
                      className={`text-[11px] font-bold flex items-center gap-0.5 ${
                        isLowHp ? 'text-rose-200' : 'text-white'
                      }`}
                    >
                      <Heart className="h-3 w-3 shrink-0 opacity-85" style={{ color: hpBarColor }} />
                      {p.downed
                        ? 'CAÍDO'
                        : !p.alive
                          ? 'DESTRUIDO'
                          : mode === '4p_versus'
                            ? `V:${hud.versusWins[p.id] ?? 0}/3`
                            : mode === '4p_koth'
                              ? `${hud.kothScores?.[p.id] ?? 0}%`
                              : `${p.hp}/${p.maxHp}`}
                    </span>
                    {p.maxShield > 0 && (
                      <span className="text-[10px] font-bold text-cyan-200 flex items-center gap-0.5">
                        <Shield className="h-3 w-3 shrink-0 text-cyan-400" />
                        {Math.round(p.shield)}/{p.maxShield}
                      </span>
                    )}
                  </div>
                </div>

                {/* High-contrast segmented Hull HP bar */}
                <div className="relative h-2 w-full bg-[#041d26] border border-cyan-400/40 overflow-hidden">
                  <div
                    className="h-full transition-all duration-100"
                    style={{
                      width: `${hpPct}%`,
                      backgroundColor: hpBarColor,
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(to right, transparent 0, transparent calc(25% - 1px), rgba(2,10,16,0.55) calc(25% - 1px), rgba(2,10,16,0.55) 25%)',
                    }}
                  />
                </div>

                {/* Dedicated Shield energy bar */}
                {p.maxShield > 0 && (
                  <div className="relative h-1.5 w-full bg-[#041d26] border border-cyan-500/30 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-100"
                      style={{ width: `${shieldPct}%` }}
                    />
                  </div>
                )}

                {/* Compact P1 Ammo Pips + Tactical Cooldown Strip */}
                {isP1 && (
                  <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] leading-none">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Rocket
                        className={`h-3 w-3 shrink-0 ${
                          secAmmo > 0 ? 'text-rose-300' : 'text-cyan-200/35'
                        }`}
                      />
                      <span
                        className={`font-bold tracking-tight shrink-0 ${
                          secAmmo > 0 ? 'text-rose-100' : 'text-cyan-200/45'
                        }`}
                      >
                        {secShort}
                      </span>
                      <div className="flex items-center gap-0.5" aria-label={`Munición secundaria ${secAmmo} de ${secMax}`}>
                        {Array.from({ length: Math.min(8, secMax) }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`h-2 w-2.5 border transition-colors ${
                              idx < secAmmo
                                ? secKind === 'cryo_nova' || secKind === 'rail_salvo'
                                  ? 'bg-sky-400 border-sky-200'
                                  : 'bg-rose-400 border-rose-200'
                                : 'bg-[#041d26] border-cyan-400/25'
                            }`}
                          />
                        ))}
                        {secMax > 8 && (
                          <span className="font-tabular text-rose-200 font-bold ml-0.5">
                            {secAmmo}/{secMax}
                          </span>
                        )}
                      </div>
                      <span className="text-[9px] text-cyan-200/60 font-mono">[RMB/E]</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 font-tabular">
                      {p.abilityName && (
                        <div
                          className={`relative overflow-hidden px-1.5 py-0.5 border flex items-center gap-0.5 ${
                            p.abilityActive
                              ? 'border-cyan-300 bg-cyan-500/25 text-cyan-100'
                              : p.abilityReady
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                                : 'border-cyan-400/30 bg-[#041d26] text-cyan-200/60'
                          }`}
                        >
                          <Zap className="h-2.5 w-2.5 shrink-0" />
                          <span>
                            {p.abilityReady ? 'C' : `${Math.ceil(p.abilityCooldown ?? 0)}s`}
                          </span>
                        </div>
                      )}
                      {p.chargeShotSupported && (
                        <div
                          className={`px-1.5 py-0.5 border flex items-center gap-0.5 ${
                            p.chargeShotReady
                              ? 'border-cyan-300 bg-cyan-500/20 text-cyan-100'
                              : 'border-cyan-400/30 bg-[#041d26] text-cyan-200/60'
                          }`}
                        >
                          <Flame className="h-2.5 w-2.5 shrink-0" />
                          <span>
                            {p.chargeShotReady ? 'Q' : `${Math.ceil(p.chargeShotCooldown ?? 0)}s`}
                          </span>
                        </div>
                      )}
                      <div
                        className={`px-1.5 py-0.5 border flex items-center gap-0.5 ${
                          hud.airStrikeActive
                            ? 'border-sky-300 bg-sky-500/25 text-sky-100'
                            : hud.airStrikeReady
                              ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                              : 'border-cyan-400/30 bg-[#041d26] text-cyan-200/60'
                        }`}
                      >
                        <Plane className="h-2.5 w-2.5 shrink-0" />
                        <span>
                          {hud.airStrikeActive
                            ? '!'
                            : hud.airStrikeReady
                              ? 'R'
                              : `${Math.ceil(hud.airStrikeCooldown)}s`}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </footer>
      )}
    </div>
  );
}

