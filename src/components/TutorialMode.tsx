import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Crosshair,
  Gamepad2,
  Layers,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  formatKeyCode,
} from '../data/constants';
import {
  PORTRAIT_ARENA_H,
  PORTRAIT_ARENA_W,
  TankGameEngine,
  TouchInputState,
} from '../engine/tankEngine';
import { GameHudSnapshot, UserProfile } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { PauseModal } from './PauseModal';
import { TouchControls } from './TouchControls';

interface TutorialModeProps {
  profile: UserProfile;
  pendingCampaignLaunch: boolean;
  onUpdateProfile: (updater: (prev: UserProfile) => UserProfile) => void;
  onCompleteToCampaign: () => void;
  onExitToMenu: () => void;
}

type TutorialStepIndex = 0 | 1 | 2 | 3 | 4;

interface TutorialStepSpec {
  id: TutorialStepIndex;
  shortTitle: string;
  title: string;
  objective: string;
  tip: string;
}

const STEPS: TutorialStepSpec[] = [
  {
    id: 0,
    shortTitle: '01. Movimiento',
    title: 'Control y Desplazamiento Seguro',
    objective: 'Avanza hacia el centro de la arena para familiarizarte con la conducción y la torreta.',
    tip: 'Tu tanque gira hacia la dirección de avance mientras la torreta apunta de forma independiente.',
  },
  {
    id: 1,
    shortTitle: '02. Salto Eje Z',
    title: 'Física de Salto en Eje Z',
    objective: 'Activa los propulsores para elevarte en el eje Z (supera 20 px de altitud).',
    tip: 'Saltar te permite esquivar proyectiles rasantes a nivel del suelo y cruzar brechas.',
  },
  {
    id: 2,
    shortTitle: '03. Terreno Elevado',
    title: 'Abismos y Plataformas Elevadas',
    objective: 'Cruza la brecha con un salto o plataforma y aterriza encima de la meseta elevada.',
    tip: 'En este entorno seguro, si caes a un abismo tu tanque se reposiciona sin perder blindaje.',
  },
  {
    id: 3,
    shortTitle: '04. Flanqueo y [E]',
    title: 'Armamento Secundario y Críticos',
    objective: 'Dispara tu arma secundaria (clic derecho o [E]) o acierta un impacto de flanco contra una diana.',
    tip: 'Atacar por flanco/retaguardia multiplica el daño; clic derecho o [E] lanza tu arma secundaria.',
  },
  {
    id: 4,
    shortTitle: '05. Tiro y Portal',
    title: 'Dianas de Práctica y Extracción',
    objective: 'Destruye las 2 dianas rojas y entra al portal verde para desplegar en campaña.',
    tip: 'El portal de extracción se activa automáticamente al eliminar todos los objetivos.',
  },
];

function detectTutorialViewport() {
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

export function TutorialMode({
  profile,
  pendingCampaignLaunch,
  onUpdateProfile,
  onCompleteToCampaign,
  onExitToMenu,
}: TutorialModeProps) {
  const mainContainerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<TankGameEngine | null>(null);

  const [runId, setRunId] = useState(1);
  const [viewport, setViewport] = useState(() => detectTutorialViewport());
  const [fittedSize, setFittedSize] = useState<{ width: number; height: number } | null>(null);
  const [hud, setHud] = useState<GameHudSnapshot | null>(null);
  const [paused, setPaused] = useState(false);
  const [unlockedSteps, setUnlockedSteps] = useState<number>(0);
  const [tutorialDone, setTutorialDone] = useState(false);

  const isPhonePortrait = viewport.isPhone && viewport.isPortrait;
  const arenaW = isPhonePortrait ? PORTRAIT_ARENA_W : CANVAS_WIDTH;
  const arenaH = isPhonePortrait ? PORTRAIT_ARENA_H : CANVAS_HEIGHT;

  const profileRef = useRef(profile);
  profileRef.current = profile;

  useEffect(() => {
    const sync = () => setViewport(detectTutorialViewport());
    sync();
    window.addEventListener('resize', sync);
    window.visualViewport?.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.visualViewport?.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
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
  }, [arenaW, arenaH, viewport.isPhone, unlockedSteps, tutorialDone]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    soundEngine.unlock();
    soundEngine.setMusicState('combat');
    setPaused(false);
    setUnlockedSteps(0);
    setTutorialDone(false);

    const initialLayout = detectTutorialViewport();
    const initialOrientation =
      initialLayout.isPhone && initialLayout.isPortrait ? 'portrait' : 'landscape';

    const engine = new TankGameEngine(canvas, {
      mode: 'tutorial',
      difficulty: 'cadet',
      players: profileRef.current.players,
      postFxEnabled: profileRef.current.postFxEnabled ?? true,
      autoAimEnabled: profileRef.current.autoAimEnabled ?? false,
      crosshair: profileRef.current.crosshair ?? { style: 'tactical', color: '#FACC15' },
      secondaryWeapon: profileRef.current.secondaryWeapon ?? 'missile',
      prestigeLevel: profileRef.current.prestigeLevel ?? 0,
      initialOrientation,
      initialBiome: 'asphalt',
      callbacks: {
        onHudUpdate: (snap) => setHud(snap),
        onSectorClear: () => {
          setUnlockedSteps(5);
          setTutorialDone(true);
        },
        onGameOver: () => {},
        onUnlockAchievement: () => {},
        onScrapCollected: () => {},
        onCareerIncrement: () => {},
      },
    });

    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [runId]);

  useEffect(() => {
    engineRef.current?.setCrosshairConfig(
      profile.crosshair ?? { style: 'tactical', color: '#FACC15' }
    );
  }, [profile.crosshair]);

  useEffect(() => {
    engineRef.current?.setViewportMode(isPhonePortrait ? 'portrait' : 'landscape');
  }, [isPhonePortrait]);

  useEffect(() => {
    engineRef.current?.setPaused(paused || tutorialDone);
  }, [paused, tutorialDone]);

  useEffect(() => {
    soundEngine.setMusicPaused(paused);
    return () => {
      soundEngine.setMusicPaused(false);
    };
  }, [paused]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const keyPBound = profileRef.current.players.some((pl) =>
        Object.values(pl.bindings).includes('KeyP')
      );
      if ((e.code === 'Escape' || (e.code === 'KeyP' && !keyPBound)) && !e.repeat && !tutorialDone) {
        e.preventDefault();
        hapticsEngine.uiTap();
        setPaused((p) => {
          const next = !p;
          engineRef.current?.setPaused(next);
          soundEngine.playPauseCue(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tutorialDone]);

  const togglePause = useCallback(() => {
    if (tutorialDone) return;
    hapticsEngine.uiTap();
    setPaused((p) => {
      const next = !p;
      engineRef.current?.setPaused(next);
      soundEngine.playPauseCue(next);
      return next;
    });
  }, [tutorialDone]);

  // Evaluate guided step progression monotonically from engine telemetry
  useEffect(() => {
    const tp = hud?.tutorialProgress;
    if (!tp) return;

    setUnlockedSteps((prev) => {
      let next = prev;
      // Step 0 complete: moved away from initial spawn (~x=112)
      const movedForward = isPhonePortrait ? tp.playerY < 760 : tp.playerX >= 220;
      if (next === 0 && movedForward) {
        next = 1;
        soundEngine.playUpgrade();
      }
      // Step 1 complete: performed Z-axis jump reaching >= 20px altitude
      if (next === 1 && (tp.maxJumpZ >= 20 || tp.playerZ >= 20)) {
        next = 2;
        soundEngine.playUpgrade();
      }
      // Step 2 complete: crossed chasm and landed on elevated plateau (or past chasm zone)
      const crossedToElevated =
        tp.onElevated || (isPhonePortrait ? tp.playerY <= 430 : tp.playerX >= 490);
      if (next === 2 && crossedToElevated) {
        next = 3;
        soundEngine.playUpgrade();
      }
      // Step 3 complete: used secondary weapon [E] or scored a flank/rear critical
      if (next === 3 && ((tp.secondaryUsed ?? 0) >= 1 || (tp.flankCrits ?? 0) >= 1)) {
        next = 4;
        soundEngine.playUpgrade();
      }
      if (tp.portalReached) {
        next = 5;
      }
      return next;
    });
  }, [hud?.tutorialProgress, isPhonePortrait]);

  const handleTouchInput = useCallback((input: TouchInputState) => {
    engineRef.current?.setTouchInput(input);
  }, []);

  const handleTouchJump = useCallback(() => {
    engineRef.current?.triggerTouchJump();
  }, []);

  const handleChargeShot = useCallback(() => {
    engineRef.current?.triggerChargeShot(0);
  }, []);

  const handleAirStrike = useCallback(() => {
    engineRef.current?.triggerAirStrike();
  }, []);

  const handleSecondary = useCallback(() => {
    engineRef.current?.triggerSecondaryWeapon(0);
  }, []);

  const tp = hud?.tutorialProgress;
  const currentStepIdx = Math.min(4, unlockedSteps) as TutorialStepIndex;
  const currentStep = STEPS[currentStepIdx];
  const p1 = profile.players[0];
  const moveKeysLabel =
    p1.controlScheme === 'gamepad'
      ? `Stick Izq`
      : `${formatKeyCode(p1.bindings.up)}/${formatKeyCode(p1.bindings.left)}/${formatKeyCode(p1.bindings.down)}/${formatKeyCode(p1.bindings.right)}`;
  const jumpKeyLabel =
    p1.controlScheme === 'gamepad' ? 'Botón B/RB' : formatKeyCode(p1.bindings.jump);
  const shootKeyLabel =
    p1.controlScheme === 'gamepad'
      ? 'RT'
      : p1.controlScheme === 'keyboard_mouse'
        ? `Clic / ${formatKeyCode(p1.bindings.shoot)}`
        : formatKeyCode(p1.bindings.shoot);

  const liveZ = tp?.playerZ ?? 0;
  const zBarPct = Math.min(100, Math.round((liveZ / 45) * 100));

  return (
    <div className="fixed inset-0 h-dvh w-screen overflow-hidden bg-black text-cyan-50 flex flex-col items-center justify-between select-none p-0 gap-0">
      {/* Compact Guided Instruction Header (never obscures canvas) */}
      <header className="w-full shrink-0 border-b border-cyan-400/30 bg-[#041b24]/95 px-2.5 py-1.5 sm:px-3 sm:py-1.5 flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-3.5 w-1 bg-orange-400 shrink-0" />
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            <span className="font-tactical font-bold uppercase tracking-[0.16em] text-xs sm:text-sm text-cyan-100 whitespace-nowrap">
              ENTRENAMIENTO TÁCTICO
            </span>
            <span className="hidden sm:inline text-cyan-200/35" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline text-xs text-emerald-300 font-medium whitespace-nowrap">
              Entorno Seguro (Sin daño)
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                hapticsEngine.uiTap();
                onUpdateProfile((p) => {
                  const next = !p.musicEnabled;
                  soundEngine.setSettings(next, next);
                  return { ...p, musicEnabled: next, sfxEnabled: next };
                });
              }}
              className="bevel-btn bg-[#05232e] hover:bg-[#093645] px-2.5 py-1 text-xs text-cyan-100/85 flex items-center gap-1 whitespace-nowrap"
              title="Alternar música y audio"
            >
              {profile.musicEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-cyan-200/50" />
              )}
              <span className="hidden sm:inline">Audio</span>
            </button>

            <button
              type="button"
              onClick={() => {
                hapticsEngine.uiTap();
                onCompleteToCampaign();
              }}
              className="bevel-btn bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-110 text-slate-950 border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.32)] px-3 py-1 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>{pendingCampaignLaunch ? 'Saltar e ir a Campaña' : 'Ir a Campaña'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                togglePause();
              }}
              className="bevel-btn bg-[#072e3b] hover:bg-[#0b4355] px-2.5 py-1 text-xs font-semibold text-white flex items-center gap-1 whitespace-nowrap"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{paused ? 'Reanudar' : 'Pausa'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                hapticsEngine.uiTap();
                onExitToMenu();
              }}
              className="bevel-btn bg-[#072e3b] hover:bg-[#0b4355] px-2.5 py-1 text-xs text-cyan-100 whitespace-nowrap"
            >
              Menú
            </button>
          </div>
        </div>

        {/* 5-Step Progress + Active Objective */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center border-t border-cyan-400/30 pt-2">
          <div className="md:col-span-6 grid grid-cols-2 sm:grid-cols-5 gap-1.5">
            {STEPS.map((step, idx) => {
              const completed = idx < unlockedSteps;
              const current = !tutorialDone && idx === currentStepIdx;
              return (
                <div
                  key={step.id}
                  className={`border px-2 py-1 text-[10px] sm:text-[11px] flex items-center gap-1 min-w-0 ${
                    completed
                      ? 'border-emerald-500/70 bg-emerald-950/35 text-emerald-300'
                      : current
                        ? 'border-amber-400 bg-amber-950/30 text-amber-200 font-bold'
                        : 'border-cyan-400/30 bg-[#041d26]/75 text-cyan-200/50'
                  }`}
                >
                  {completed && <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />}
                  <span className="truncate">{step.shortTitle}</span>
                </div>
              );
            })}
          </div>

          <div className="md:col-span-6 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="min-w-0 flex-1">
              <div className="font-bold text-white flex items-center gap-1.5 truncate">
                {currentStepIdx === 0 && <Gamepad2 className="h-3.5 w-3.5 text-sky-400 shrink-0" />}
                {(currentStepIdx === 1 || currentStepIdx === 2) && (
                  <Layers className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                )}
                {currentStepIdx === 3 && <Rocket className="h-3.5 w-3.5 text-rose-400 shrink-0" />}
                {currentStepIdx === 4 && <Crosshair className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                <span className="truncate">
                  {tutorialDone ? 'Entrenamiento completado' : currentStep.objective}
                </span>
              </div>
              <div className="text-[11px] text-cyan-200/70 truncate hidden sm:block">
                {currentStep.tip}
              </div>
            </div>

            <button
              type="button"
              disabled={(hud?.secondaryAmmo ?? 0) <= 0}
              onClick={(e) => {
                e.currentTarget.blur();
                hapticsEngine.uiTap();
                handleSecondary();
              }}
              className="bevel-btn bg-rose-500/20 hover:bg-rose-500/35 border-rose-400 px-2.5 py-1 text-[10px] font-bold text-rose-200 flex items-center gap-1 shrink-0"
              title="Probar Arma Secundaria (Clic der. o [E])"
            >
              <Rocket className="h-3 w-3" />
              <span>Sec. [E] ({hud?.secondaryAmmo ?? 3})</span>
            </button>

            {/* Real-time Z-Axis Telemetry Gauge */}
            <div className="border border-cyan-400/30 bg-[#0B0F17] px-2.5 py-1 shrink-0 flex items-center gap-2">
              <Compass className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <div className="w-20">
                <div className="flex justify-between text-[10px] font-tabular leading-none mb-1">
                  <span className="text-cyan-200/70">Eje Z</span>
                  <span className={liveZ > 2 ? 'text-emerald-300 font-bold' : 'text-cyan-100/85'}>
                    {liveZ} px
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#05232e] border border-cyan-400/30">
                  <div
                    className={`h-full transition-all duration-75 ${
                      liveZ >= 18 ? 'bg-emerald-400' : 'bg-sky-400'
                    }`}
                    style={{ width: `${zBarPct}%` }}
                  />
                </div>
              </div>
              {tp && (
                <span className="text-[10px] font-tabular text-amber-300 whitespace-nowrap">
                  Dianas: {tp.targetsTotal - tp.targetsRemaining}/{tp.targetsTotal}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Auto-fitting 16-bit Training Canvas */}
      <main
        ref={mainContainerRef}
        className="relative flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden"
      >
        <div
          style={
            fittedSize
              ? { width: `${fittedSize.width}px`, height: `${fittedSize.height}px` }
              : undefined
          }
          className="relative bg-black overflow-hidden flex items-center justify-center"
        >
          <canvas
            ref={canvasRef}
            width={arenaW}
            height={arenaH}
            className="pixel-canvas block w-full h-full cursor-crosshair combat-touch-lock"
          />
          {profile.crtEnabled && (
            <div className="crt-overlay pointer-events-none absolute inset-0 z-10" />
          )}

          {/* Completion Overlay */}
          {tutorialDone && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#021218]/86 p-2 sm:p-4 overflow-hidden">
              <div className="bevel-panel p-5 sm:p-6 w-full max-w-lg max-h-[92dvh] overflow-y-auto overscroll-contain text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center bg-emerald-500/20 border border-emerald-400 text-emerald-300">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-pixel text-sm sm:text-base text-emerald-400">
                    INSTRUCCIÓN SUPERADA
                  </h2>
                  <p className="text-xs sm:text-sm text-cyan-100/85">
                    Has dominado la movilidad del tanque, la física de salto en el eje Z, el acceso a
                    terrenos elevados y la activación del portal de extracción.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      hapticsEngine.uiTap();
                      onCompleteToCampaign();
                    }}
                    className="bevel-btn flex-1 bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-110 text-slate-950 border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.32)] py-2.5 px-4 text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Desplegar en Campaña</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      hapticsEngine.uiTap();
                      setRunId((id) => id + 1);
                    }}
                    className="bevel-btn bg-[#072e3b] hover:bg-[#0b4355] text-cyan-100 py-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Repetir</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* PAUSED Modal */}
      {paused && !tutorialDone && (
        <PauseModal
          profile={profile}
          subtitle="Entrenamiento suspendido · Música en pausa"
          restartLabel="Reiniciar Entrenamiento"
          showAutoAim={false}
          onUpdateProfile={onUpdateProfile}
          onResume={togglePause}
          onRestart={() => {
            hapticsEngine.uiTap();
            setRunId((id) => id + 1);
          }}
          onExitToMenu={onExitToMenu}
        />
      )}

      {/* Touch Controls on Phone */}
      {viewport.isPhone && viewport.showTouch && !paused && !tutorialDone && (
        <TouchControls
          layout="overlay"
          onInputChange={handleTouchInput}
          onJump={handleTouchJump}
          onAirStrike={handleAirStrike}
          airStrikeReady={hud?.airStrikeReady ?? false}
          airStrikeCooldown={hud?.airStrikeCooldown ?? 0}
          airStrikeMaxCooldown={hud?.airStrikeMaxCooldown ?? 28}
          airStrikeActive={hud?.airStrikeActive ?? false}
          onChargeShot={hud?.players[0]?.chargeShotSupported ? handleChargeShot : undefined}
          chargeShotReady={hud?.players[0]?.chargeShotReady ?? false}
          chargeShotCooldown={hud?.players[0]?.chargeShotCooldown ?? 0}
          chargeShotMaxCooldown={hud?.players[0]?.chargeShotMaxCooldown ?? 2.6}
          leftHanded={Boolean(profile.hudSettings?.touchLeftHanded)}
          scale={profile.hudSettings?.touchScale ?? 1}
          opacity={profile.hudSettings?.touchOpacity ?? 0.9}
        />
      )}

      {/* Compact Controls Reference Strip */}
      {!viewport.isPhone && (
        <footer className="w-full shrink-0 border-t border-cyan-400/25 bg-[#041b24]/95 px-3 py-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-cyan-200/75">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              Mover: <strong className="text-cyan-50 font-tabular">{moveKeysLabel}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Saltar (Eje Z): <strong className="text-emerald-300 font-tabular">{jumpKeyLabel}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Disparar: <strong className="text-amber-300 font-tabular">{shootKeyLabel}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Secundaria: <strong className="text-rose-300 font-tabular">Clic der. / E</strong>
            </span>
          </div>
          <div className="text-[11px] text-cyan-200/70">
            Consejo: Usa el salto Z para cruzar brechas, clic derecho o [E] para armamento secundario y flanquea para daño crítico.
          </div>
        </footer>
      )}
    </div>
  );
}
