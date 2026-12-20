import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  Crosshair,
  Download,
  Flame,
  Maximize2,
  Minimize2,
  Monitor,
  Pause,
  Plane,
  Play,
  Rocket,
  RotateCcw,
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
  PLAYER_COLORS,
  resolveHudOpacityClass,
  RUN_PERKS,
  SECONDARY_WEAPONS,
  SURVIVAL_SHOP_ITEMS,
} from '../data/constants';
import {
  computeMutatorMultipliers,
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
import { contributeToSquad, submitLeaderboardScore } from '../services/apiClient';
import {
  AchievementId,
  BiomeId,
  DailyContractMetric,
  Difficulty,
  FieldUpgradeKind,
  GameHudSnapshot,
  GameMode,
  HudCornerPosition,
  MatchSummary,
  MutatorId,
  PerkId,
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
  snow: 'text-cyan-200',
  fog: 'text-slate-300',
  heavy_fog: 'text-indigo-200',
  sandstorm: 'text-amber-300',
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
  const [squadContribution, setSquadContribution] = useState<{
    tag: string;
    name: string;
    score: number;
    kills: number;
    rank?: number;
  } | null>(null);

  const profileRef = useRef(profile);
  profileRef.current = profile;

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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paused, photoModeOpen, settingsOpen, gameOverInfo, sectorClearInfo, survivalShopWave, onUpdateProfile]);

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

    if (corner === 'top_left') return `absolute top-2.5 left-2.5 ${stackDir} ${alignItems}`;
    if (corner === 'top_right') return `absolute top-2.5 right-2.5 ${stackDir} ${alignItems}`;
    if (corner === 'bottom_left') return `absolute bottom-2.5 left-2.5 ${stackDir} ${alignItems}`;
    return `absolute bottom-2.5 right-2.5 ${stackDir} ${alignItems}`;
  };

  return (
    <div
      ref={rootRef}
      className={`combat-touch-lock fixed inset-0 h-dvh w-screen overflow-hidden ${
        viewport.isPhone ? 'bg-black p-0' : 'bg-[#070A0F] p-1 sm:p-1.5 gap-1.5'
      } flex flex-col items-center justify-between select-none`}
    >
      {/* Desktop Top Tactical HUD */}
      {!viewport.isPhone && (
        <header
          className={`w-full max-w-[1600px] flex items-center justify-between gap-3 border-b border-slate-800 shrink-0 ${
            hudCfg.compactTopBar ? 'pb-1' : 'pb-1.5'
          } px-2 flex-wrap transition-opacity duration-150 ${hudOpacityClass}`}
        >
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-pixel text-amber-400 whitespace-nowrap text-xs">
              IRON BASTION 16
            </span>
            {!hudCfg.compactTopBar && (
              <>
                <span className="text-slate-600">·</span>
                <span className="font-semibold text-white whitespace-nowrap">
                  {MODE_LABELS[mode]}
                </span>
                {mode !== 'proving_grounds' && (
                  <>
                    <span className="text-slate-600">·</span>
                    <span
                      className={`whitespace-nowrap font-semibold ${
                        difficulty === 'elite'
                          ? 'text-amber-300'
                          : difficulty === 'cadet'
                            ? 'text-emerald-300'
                            : 'text-slate-300'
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
                <span className="font-tabular text-slate-200 whitespace-nowrap">
                  {mode === '4p_versus'
                    ? `R${hud.versusRound}`
                    : mode === '4p_koth'
                      ? 'Colina'
                      : mode === 'time_attack'
                        ? `Oleada ${hud.sector}`
                        : `Sec ${hud.sector}`}
                </span>
                {!hudCfg.compactTopBar && (
                  <>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-300 whitespace-nowrap">
                      {BIOME_THEMES[hud.biome].name}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span
                      title={getWeatherGameplayEffects(hud.weather).handlingNote}
                      className={`${WEATHER_TEXT_CLASS[hud.weather]} whitespace-nowrap font-medium`}
                    >
                      {getWeatherGameplayEffects(hud.weather).label}
                    </span>
                  </>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {hud && mode !== 'proving_grounds' && (
              <div className="flex items-center gap-2 text-xs font-tabular mr-1">
                <span className="text-slate-300">
                  Pts: <strong className="text-amber-400">{hud.score.toLocaleString('es-ES')}</strong>
                </span>
                {hud.streakMultiplier > 1 && (
                  <span className="text-emerald-400 font-bold">x{hud.streakMultiplier}</span>
                )}
                {activeMutatorMults.bonusPct > 0 && (
                  <span
                    className="border border-rose-500/50 bg-rose-950/50 px-1.5 py-0.5 text-[10px] font-bold text-rose-200 whitespace-nowrap"
                    title="Bonus por mutadores activos"
                  >
                    Mut x{activeMutatorMults.scoreMult.toFixed(2)}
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
                  <span className="text-slate-300">Bajas: {hud.totalKills}</span>
                ) : (
                  mode !== '4p_versus' &&
                  mode !== '4p_koth' && (
                    <span className={hud.portalActive ? 'text-emerald-400 font-bold' : 'text-slate-300'}>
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
                      : 'bg-slate-900 border-slate-700 text-slate-400 cursor-not-allowed'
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
                    : 'bg-slate-900 border-slate-700 text-slate-400 cursor-not-allowed'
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
                title={`${SECONDARY_WEAPONS[hud.secondaryKind ?? 'missile'].name} · Tecla [E]`}
                className={`bevel-btn px-2.5 py-1 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  (hud.secondaryAmmo ?? 0) > 0
                    ? 'bg-rose-500/20 hover:bg-rose-500/35 border-rose-400 text-rose-200 cursor-pointer'
                    : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Rocket className="h-3.5 w-3.5 shrink-0" />
                <span className="font-tabular">
                  {hud.secondaryKind === 'emp'
                    ? 'PEM'
                    : hud.secondaryKind === 'mines'
                      ? 'Minas'
                      : 'Misil'}{' '}
                  [E] {hud.secondaryAmmo ?? 0}/{hud.secondaryMaxAmmo ?? 3}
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
                      : 'bg-slate-900 border-slate-700 text-slate-400 cursor-not-allowed'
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
              className="bevel-btn bg-slate-900 hover:bg-slate-800 px-2 py-1 text-xs text-slate-300 flex items-center gap-1 whitespace-nowrap shrink-0"
              title="Alternar música y audio"
            >
              {profile.musicEnabled ? <Volume2 className="h-3.5 w-3.5 text-amber-400" /> : <VolumeX className="h-3.5 w-3.5 text-slate-500" />}
              <span>Audio</span>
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
              className={`bevel-btn px-2 py-1 text-xs flex items-center gap-1 whitespace-nowrap shrink-0 ${
                hapticsOn
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
              }`}
              title="Alternar respuesta háptica y vibración"
            >
              <Vibrate className="h-3.5 w-3.5" />
              <span>Háptica</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                hapticsEngine.uiTap();
                onUpdateProfile((p) => ({ ...p, autoAimEnabled: !(p.autoAimEnabled ?? false) }));
              }}
              className={`bevel-btn px-2 py-1 text-xs flex items-center gap-1 whitespace-nowrap shrink-0 ${
                autoAimOn
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
              }`}
              title="Alternar apuntado automático (Auto-Aim) · Tecla [T]"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>Auto-Aim [T]</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                hapticsEngine.uiTap();
                onUpdateProfile((p) => ({ ...p, postFxEnabled: !(p.postFxEnabled ?? true) }));
              }}
              className={`bevel-btn px-2 py-1 text-xs flex items-center gap-1 whitespace-nowrap shrink-0 ${
                (profile.postFxEnabled ?? true)
                  ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
              }`}
              title="Alternar color grading y aberración cromática"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Post-FX</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                hapticsEngine.uiTap();
                onUpdateProfile((p) => ({ ...p, crtEnabled: !p.crtEnabled }));
              }}
              className={`bevel-btn px-2 py-1 text-xs flex items-center gap-1 whitespace-nowrap shrink-0 ${
                profile.crtEnabled
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>CRT</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                togglePause();
              }}
              className="bevel-btn bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs font-semibold text-white flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span>{paused ? 'Reanudar' : 'Pausa'}</span>
            </button>
          </div>
        </header>
      )}

      {/* Desktop Boss Bar or Escort Convoy Bar if active */}
      {!viewport.isPhone && hud?.isBossSector && (
        <div className={`w-full max-w-[1280px] mt-0.5 px-1 shrink-0 transition-opacity duration-150 ${hudOpacityClass}`}>
          <div className="flex items-center justify-between text-[11px] font-bold text-red-300 mb-0.5">
            <span>{hud.bossName}</span>
            <span className="font-tabular">
              {hud.bossHp} / {hud.bossMaxHp} HP
            </span>
          </div>
          <div className="h-2 w-full bg-slate-950 border border-red-900">
            <div
              className="h-full bg-red-500 transition-all duration-100"
              style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {!viewport.isPhone && hud?.convoy && hud.convoy.hp > 0 && !hud.convoy.reached && (
        <div className={`w-full max-w-[1280px] mt-0.5 px-1 shrink-0 transition-opacity duration-150 ${hudOpacityClass}`}>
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
          <div className="h-2 w-full bg-slate-950 border border-cyan-900">
            <div
              className="h-full bg-cyan-400 transition-all duration-100"
              style={{ width: `${Math.max(0, (hud.convoy.hp / Math.max(1, hud.convoy.maxHp)) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Main 60 FPS Canvas Viewport (Auto-fits any screen size while preserving crisp pixel aspect ratio) */}
      <main
        ref={mainContainerRef}
        className={`relative flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden ${
          viewport.isPhone ? 'm-0 p-0' : ''
        }`}
      >
        <div
          style={
            fittedSize
              ? { width: `${fittedSize.width}px`, height: `${fittedSize.height}px` }
              : undefined
          }
          className={`relative bg-black overflow-hidden flex items-center justify-center ${
            viewport.isPhone
              ? fittedSize
                ? ''
                : 'h-full w-full'
              : 'border-2 border-slate-800 shadow-2xl'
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
              p1 && p1.hp > 0 && p1.hp <= p1.maxHp * 0.3
                ? 'crt-danger-flicker chromatic-glitch-intense'
                : ''
            }`}
          />
          {profile.crtEnabled && (
            <div className="crt-overlay pointer-events-none absolute inset-0 z-10" />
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
                      : 'absolute top-2.5 left-1/2 -translate-x-1/2'
                  }`}
                >
                  <div
                    className={`bg-[#090C11]/88 border shadow-[0_2px_0_#05070A] px-3.5 py-2 flex items-center gap-3.5 ${
                      urgent
                        ? 'border-red-500/90'
                        : warning
                          ? 'border-amber-400/85'
                          : 'border-slate-700/90'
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
                        <span className="font-pixel text-[9px] text-slate-400">RACHA</span>
                        <span
                          className={`font-pixel font-tabular text-[11px] leading-none ${
                            hud.streakMultiplier >= 4
                              ? 'text-emerald-400'
                              : hud.streakMultiplier >= 2
                                ? 'text-amber-300'
                                : 'text-slate-300'
                          }`}
                        >
                          x{hud.streakMultiplier}
                        </span>
                      </div>
                      <div className="w-full h-1 bg-slate-900 border border-slate-800">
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

          {/* Phone Fullscreen Translucent Floating HUD (Portrait & Landscape) */}
          {viewport.isPhone && (
            <div className={`pointer-events-none fixed top-2 inset-x-2.5 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)] z-20 flex items-start justify-between gap-2 transition-opacity duration-150 ${hudOpacityClass}`}>
              <div className="flex flex-col gap-1 min-w-0">
                {p1 && (
                  <div className="bg-slate-950/50 backdrop-blur-[2px] border border-white/15 px-2.5 py-1.5 text-xs font-tabular flex flex-wrap items-center gap-2 text-slate-100">
                    <span className="font-bold text-amber-400">P1</span>
                    <div className={`${isPhonePortrait ? 'w-14' : 'w-20'} h-2 bg-slate-900/80 border border-white/15`}>
                      <div
                        className="h-full bg-emerald-400 transition-all duration-75"
                        style={{ width: `${Math.max(0, Math.round((p1.hp / p1.maxHp) * 100))}%` }}
                      />
                    </div>
                    {p1.maxShield > 0 && (
                      <div className="w-10 h-2 bg-slate-900/80 border border-white/15">
                        <div
                          className="h-full bg-sky-400"
                          style={{ width: `${Math.round((p1.shield / p1.maxShield) * 100)}%` }}
                        />
                      </div>
                    )}
                    {!isPhonePortrait && (
                      <span className="text-slate-200">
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
                                <span className={hud.portalActive ? 'text-emerald-400 font-bold' : 'text-slate-300'}>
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
                  <div className="bg-slate-950/55 backdrop-blur-[2px] border border-red-500/40 px-2.5 py-1.5 w-60">
                    <div className="flex items-center justify-between text-[10px] font-bold text-red-300 mb-0.5">
                      <span className="truncate">{hud.bossName}</span>
                      <span className="font-tabular">{hud.bossHp}</span>
                    </div>
                    <div className="h-2 w-full bg-slate-950/80 border border-red-900/70">
                      <div
                        className="h-full bg-red-500 transition-all duration-100"
                        style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {hud?.convoy && hud.convoy.hp > 0 && !hud.convoy.reached && (
                  <div className="bg-slate-950/55 backdrop-blur-[2px] border border-cyan-500/40 px-2.5 py-1.5 w-60">
                    <div className="flex items-center justify-between text-[10px] font-bold text-cyan-200 mb-0.5">
                      <span className="truncate">
                        CONVOY {hud.convoy.escorted ? '· ESCOLTA' : ''}
                      </span>
                      <span className="font-tabular">{hud.convoy.progress}%</span>
                    </div>
                    <div className="h-2 w-full bg-slate-950/80 border border-cyan-900/70">
                      <div
                        className="h-full bg-cyan-400 transition-all duration-100"
                        style={{ width: `${Math.max(0, (hud.convoy.hp / Math.max(1, hud.convoy.maxHp)) * 100)}%` }}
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
                    onUpdateProfile((p) => {
                      const next = !p.musicEnabled;
                      soundEngine.setSettings(next, next);
                      return { ...p, musicEnabled: next, sfxEnabled: next };
                    });
                  }}
                  className="bg-slate-950/50 backdrop-blur-[2px] border border-white/20 hover:bg-slate-900/75 p-2 text-slate-200"
                  title="Alternar música y audio"
                >
                  {profile.musicEnabled ? <Volume2 className="h-4 w-4 text-amber-400" /> : <VolumeX className="h-4 w-4 text-slate-400" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !hapticsOn;
                    hapticsEngine.setEnabled(next);
                    if (next) hapticsEngine.uiTap();
                    onUpdateProfile((p) => ({ ...p, hapticsEnabled: next }));
                  }}
                  className={`backdrop-blur-[2px] border p-2 ${
                    hapticsOn
                      ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-300'
                      : 'bg-slate-950/50 border-white/20 text-slate-400'
                  }`}
                  title="Alternar vibración háptica"
                >
                  <Vibrate className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  className="bg-slate-950/50 backdrop-blur-[2px] border border-white/20 hover:bg-slate-900/75 p-2 text-slate-200"
                  title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                >
                  {isFullscreen ? <Minimize2 className="h-4 w-4 text-sky-300" /> : <Maximize2 className="h-4 w-4 text-sky-300" />}
                </button>
                <button
                  type="button"
                  onClick={togglePause}
                  className="bg-slate-950/50 backdrop-blur-[2px] border border-white/20 hover:bg-slate-900/75 p-2 text-white"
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
                renderFrame={(canvas, opts) => engineRef.current?.renderPhotoModeFrame(canvas, opts)}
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
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 p-3 overflow-y-auto">
              <div className="bevel-panel p-5 sm:p-6 w-full max-w-xl text-center space-y-4 my-auto">
                <h3 className="font-pixel text-xs sm:text-sm text-emerald-400">
                  SECTOR {sectorClearInfo.sector} DESPEJADO
                </h3>
                <div className="border border-slate-800 bg-[#0D121A] p-3 text-xs space-y-1.5 text-left">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Puntuación acumulada</span>
                    <span className="font-tabular font-bold text-amber-400">
                      {sectorClearInfo.score.toLocaleString('es-ES')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Chatarra recogida</span>
                    <span className="font-tabular font-bold text-white">
                      +{sectorClearInfo.scrapEarned}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Daño recibido en sector</span>
                    <span className="font-tabular text-slate-200">
                      {sectorClearInfo.damageTakenInSector === 0
                        ? '0 (Bonificación Intocable +500)'
                        : sectorClearInfo.damageTakenInSector}
                    </span>
                  </div>
                </div>

                {/* Between-Sector Field Shop */}
                <div className="border border-slate-800 bg-[#0A0F17] p-3 text-left space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                      <Wrench className="h-3.5 w-3.5 shrink-0" />
                      <span>Taller Táctico de Sector</span>
                    </span>
                    <span className="text-xs font-tabular text-slate-300">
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
                                ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-100'
                                : 'bg-slate-950/80 border-slate-800/80 text-slate-500 cursor-not-allowed'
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
                          <div className="text-[11px] text-slate-400 leading-snug">
                            {item.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Roguelite 1-of-3 Run Perk Picker */}
                {mode !== 'tutorial' && perkChoices.length > 0 && (
                  <div className="border border-slate-800 bg-[#0A0F17] p-3 text-left space-y-2.5">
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
                                  ? 'bg-slate-950/60 border-slate-800 text-slate-500 cursor-not-allowed'
                                  : 'bg-slate-900 hover:bg-slate-800 border-sky-500/50 text-slate-100'
                            }`}
                          >
                            <div className="text-xs font-bold leading-tight">{perk.name}</div>
                            <div className="text-[10px] font-tabular font-bold text-amber-300">
                              {perk.shortLabel}
                            </div>
                            <div className="text-[10px] text-slate-400 leading-snug">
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
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/82 p-3 overflow-y-auto">
              <div className="bevel-panel p-5 sm:p-6 w-full max-w-xl text-center space-y-4 my-auto">
                <div className="flex items-center justify-center gap-2 text-violet-300">
                  <ShoppingBag className="h-5 w-5" />
                  <h3 className="font-pixel text-xs sm:text-sm">
                    TIENDA TÁCTICA · OLEADA {survivalShopWave}
                  </h3>
                </div>
                <div className="flex items-center justify-between border border-slate-800 bg-[#0D121A] px-3 py-2 text-xs">
                  <span className="text-slate-300">Refuerzos entre oleadas de Supervivencia</span>
                  <span className="font-tabular text-slate-300">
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
                              ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-100'
                              : 'bg-slate-950/80 border-slate-800/80 text-slate-500 cursor-not-allowed'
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
                        <div className="text-[11px] text-slate-400 leading-snug">{item.desc}</div>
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
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/85 p-3">
              <div className="bevel-panel p-6 w-full max-w-lg text-center space-y-4">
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

                <div className="border border-slate-800 bg-[#0D121A] p-3 text-xs space-y-1.5 text-left">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Puntuación final</span>
                    <span className="font-tabular font-bold text-amber-400">
                      {gameOverInfo.score.toLocaleString('es-ES')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">
                      {mode === 'time_attack' ? 'Oleada alcanzada' : 'Sector / Ronda'}
                    </span>
                    <span className="font-tabular text-white">{gameOverInfo.sector}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Bajas totales</span>
                    <span className="font-tabular text-white">{gameOverInfo.kills}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Chatarra obtenida</span>
                    <span className="font-tabular text-emerald-400">
                      +{gameOverInfo.scrapEarned}
                    </span>
                  </div>
                </div>

                {gameOverInfo.matchSummary && gameOverInfo.matchSummary.players.length > 0 && (
                  <div className="border border-slate-800 bg-[#0A0F17] p-3 text-left space-y-2 max-h-48 overflow-y-auto">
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
                                : 'border-slate-800 bg-[#0D121A]'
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
                              <span className="font-tabular text-slate-300 shrink-0">
                                {pl.kills} bajas · {acc}% prec.
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-tabular text-slate-400">
                              <span>Daño: <strong className="text-slate-200">{pl.damageDealt}</strong></span>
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
                      <div className="pt-1.5 border-t border-slate-800 space-y-1">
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
                    className="bevel-btn w-full bg-slate-800 hover:bg-slate-700 border-slate-600 text-sky-300 py-2.5 text-xs font-bold flex items-center justify-center gap-2"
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
                    className="bevel-btn flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300 py-2 text-xs font-bold flex items-center justify-center gap-1.5"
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
                    className="bevel-btn flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 py-2 text-xs font-semibold"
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

      {/* Desktop Bottom Squad Status Strip */}
      {!viewport.isPhone && hudCfg.showSquadStrip && (
        <footer className={`w-full max-w-[1600px] shrink-0 grid grid-cols-2 md:grid-cols-4 gap-2 px-2 transition-opacity duration-150 ${hudOpacityClass}`}>
          {hud?.players.map((p) => {
            const color = PLAYER_COLORS[p.id % PLAYER_COLORS.length];
            const hpPct = Math.max(0, Math.round((p.hp / p.maxHp) * 100));
            const isPrestigeGold = p.id === 0 && (profile.prestigeLevel ?? 0) > 0;
            return (
              <div
                key={p.id}
                className={`border px-3 py-2 flex flex-col gap-1 ${
                  isPrestigeGold
                    ? 'border-amber-400 bg-[#14151C] shadow-[0_0_12px_rgba(250,204,21,0.22)]'
                    : 'border-slate-800 bg-[#10151E]'
                }`}
              >
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-bold truncate" style={{ color }}>
                    {isPrestigeGold ? `★P${profile.prestigeLevel} · ` : ''}P{p.id + 1} · {p.callsign}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0 font-tabular">
                    {(p.overchargeStacks ?? 0) > 0 && (
                      <span className="text-[10px] font-bold text-amber-300">
                        +{p.overchargeStacks! * 15}%
                      </span>
                    )}
                    <span className="text-slate-300">
                      {p.downed
                        ? 'CAÍDO'
                        : !p.alive
                          ? 'DESTRUIDO'
                          : mode === '4p_versus'
                            ? `Victorias: ${hud.versusWins[p.id] ?? 0}/3`
                            : mode === '4p_koth'
                              ? `Colina: ${hud.kothScores?.[p.id] ?? 0}%`
                              : `HP ${p.hp}/${p.maxHp}`}
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full bg-slate-950 border border-slate-800">
                  <div
                    className="h-full transition-all duration-75"
                    style={{
                      width: `${hpPct}%`,
                      backgroundColor: p.downed ? '#EF4444' : color,
                    }}
                  />
                </div>
                {p.maxShield > 0 && (
                  <div className="h-1 w-full bg-slate-950">
                    <div
                      className="h-full bg-sky-400"
                      style={{ width: `${Math.round((p.shield / p.maxShield) * 100)}%` }}
                    />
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

