import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, Crosshair, Flame, Move, Plane, Rocket, Snowflake, Zap } from 'lucide-react';
import { TouchInputState } from '../engine/tankEngine';
import { SecondaryWeaponKind } from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../audio/soundEngine';

interface TouchControlsProps {
  layout: 'docked' | 'overlay';
  onInputChange: (input: TouchInputState) => void;
  onJump: () => void;
  onAirStrike?: () => void;
  airStrikeReady?: boolean;
  airStrikeCooldown?: number;
  airStrikeMaxCooldown?: number;
  airStrikeActive?: boolean;
  onSecondaryWeapon?: () => void;
  secondaryAmmo?: number;
  secondaryMaxAmmo?: number;
  secondaryKind?: SecondaryWeaponKind;
  onChargeShot?: () => void;
  chargeShotReady?: boolean;
  chargeShotCooldown?: number;
  chargeShotMaxCooldown?: number;
  onAbility?: () => void;
  abilityReady?: boolean;
  abilityCooldown?: number;
  abilityMaxCooldown?: number;
  abilityActive?: boolean;
  abilityLabel?: string;
  leftHanded?: boolean;
  scale?: number;
  opacity?: number;
}

function RadialCooldownRing({
  cooldown,
  maxCooldown,
  color,
  size = 56,
}: {
  cooldown: number;
  maxCooldown: number;
  color: string;
  size?: number;
}) {
  if (cooldown <= 0 || maxCooldown <= 0) return null;
  const stroke = 3;
  const radius = (size - stroke) / 2 - 1;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(1, 1 - cooldown / maxCooldown));
  const dashOffset = circumference * (1 - progress);
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="pointer-events-none absolute inset-0 -rotate-90"
      aria-hidden="true"
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="rgba(15,23,42,0.55)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
      />
    </svg>
  );
}

interface StickPos {
  dx: number; // -1..1
  dy: number; // -1..1
  active: boolean;
}

const STICK_RADIUS = 38;

export function TouchControls({
  layout,
  onInputChange,
  onJump,
  onAirStrike,
  airStrikeReady = false,
  airStrikeCooldown = 0,
  airStrikeMaxCooldown = 28,
  airStrikeActive = false,
  onSecondaryWeapon,
  secondaryAmmo = 0,
  secondaryMaxAmmo = 3,
  secondaryKind = 'missile',
  onChargeShot,
  chargeShotReady = false,
  chargeShotCooldown = 0,
  chargeShotMaxCooldown = 2.6,
  onAbility,
  abilityReady = false,
  abilityCooldown = 0,
  abilityMaxCooldown = 8,
  abilityActive = false,
  abilityLabel = 'HAB',
  leftHanded = false,
  scale = 1,
  opacity = 0.9,
}: TouchControlsProps) {
  const safeScale = Math.max(0.75, Math.min(1.3, Number.isFinite(scale) ? scale : 1));
  const safeOpacity = Math.max(0.35, Math.min(1, Number.isFinite(opacity) ? opacity : 0.9));
  const [moveStick, setMoveStick] = useState<StickPos>({ dx: 0, dy: 0, active: false });
  const [aimStick, setAimStick] = useState<StickPos>({ dx: 0, dy: 0, active: false });
  const [jumpPressed, setJumpPressed] = useState(false);

  const movePtrId = useRef<number | null>(null);
  const aimPtrId = useRef<number | null>(null);
  const moveRef = useRef<HTMLDivElement | null>(null);
  const aimRef = useRef<HTMLDivElement | null>(null);

  const latestMove = useRef({ dx: 0, dy: 0 });
  const latestAim = useRef<{ angle: number | null; shoot: boolean }>({ angle: null, shoot: false });

  const emit = useCallback(() => {
    onInputChange({
      moveX: latestMove.current.dx,
      moveY: latestMove.current.dy,
      aimAngle: latestAim.current.angle,
      shoot: latestAim.current.shoot,
    });
  }, [onInputChange]);

  const resetAllSticks = useCallback(() => {
    movePtrId.current = null;
    aimPtrId.current = null;
    latestMove.current = { dx: 0, dy: 0 };
    latestAim.current = { angle: null, shoot: false };
    setMoveStick({ dx: 0, dy: 0, active: false });
    setAimStick({ dx: 0, dy: 0, active: false });
    setJumpPressed(false);
    onInputChange({ moveX: 0, moveY: 0, aimAngle: null, shoot: false });
  }, [onInputChange]);

  useEffect(() => {
    const onBlur = () => resetAllSticks();
    const onVis = () => {
      if (document.hidden) resetAllSticks();
    };
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVis);
      onInputChange({ moveX: 0, moveY: 0, aimAngle: null, shoot: false });
    };
  }, [onInputChange, resetAllSticks]);

  const computeOffset = (el: HTMLDivElement | null, clientX: number, clientY: number) => {
    if (!el) return { dx: 0, dy: 0 };
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let rx = clientX - cx;
    let ry = clientY - cy;
    const dist = Math.hypot(rx, ry);
    if (dist > STICK_RADIUS) {
      rx = (rx / dist) * STICK_RADIUS;
      ry = (ry / dist) * STICK_RADIUS;
    }
    const norm = dist / STICK_RADIUS;
    if (norm < 0.12) {
      return { dx: 0, dy: 0 };
    }
    return { dx: rx / STICK_RADIUS, dy: ry / STICK_RADIUS };
  };

  const handleMoveDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePtrId.current !== null) return;
    e.preventDefault();
    soundEngine.unlock();
    hapticsEngine.uiTap();
    movePtrId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { dx, dy } = computeOffset(moveRef.current, e.clientX, e.clientY);
    latestMove.current = { dx, dy };
    setMoveStick({ dx, dy, active: true });
    emit();
  };

  const handleMoveMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePtrId.current !== e.pointerId) return;
    e.preventDefault();
    const { dx, dy } = computeOffset(moveRef.current, e.clientX, e.clientY);
    latestMove.current = { dx, dy };
    setMoveStick({ dx, dy, active: true });
    emit();
  };

  const handleMoveUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (movePtrId.current !== e.pointerId) return;
    movePtrId.current = null;
    latestMove.current = { dx: 0, dy: 0 };
    setMoveStick({ dx: 0, dy: 0, active: false });
    emit();
  };

  const handleAimDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (aimPtrId.current !== null) return;
    e.preventDefault();
    soundEngine.unlock();
    hapticsEngine.uiTap();
    aimPtrId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { dx, dy } = computeOffset(aimRef.current, e.clientX, e.clientY);
    const mag = Math.hypot(dx, dy);
    latestAim.current = {
      angle: mag > 0.18 ? Math.atan2(dy, dx) : latestAim.current.angle,
      shoot: mag > 0.18,
    };
    setAimStick({ dx, dy, active: true });
    emit();
  };

  const handleAimMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (aimPtrId.current !== e.pointerId) return;
    e.preventDefault();
    const { dx, dy } = computeOffset(aimRef.current, e.clientX, e.clientY);
    const mag = Math.hypot(dx, dy);
    latestAim.current = {
      angle: mag > 0.18 ? Math.atan2(dy, dx) : latestAim.current.angle,
      shoot: mag > 0.18,
    };
    setAimStick({ dx, dy, active: true });
    emit();
  };

  const handleAimUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (aimPtrId.current !== e.pointerId) return;
    aimPtrId.current = null;
    latestAim.current = { angle: null, shoot: false };
    setAimStick({ dx: 0, dy: 0, active: false });
    emit();
  };

  const handleJumpDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    soundEngine.unlock();
    hapticsEngine.uiTap();
    setJumpPressed(true);
    onJump();
  };

  const handleJumpUp = () => {
    setJumpPressed(false);
  };

  const isOverlay = layout === 'overlay';
  const baseRingClass = isOverlay
    ? 'h-28 w-28 rounded-full border-2 border-white/25 bg-[#041d26]/42'
    : 'h-28 w-28 rounded-full border-2 border-cyan-400/40 bg-[#0D121B] shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)]';

  const knobSize = isOverlay ? 'h-12 w-12' : 'h-12 w-12';
  const maxOffsetPx = isOverlay ? 30 : 32;

  const moveStickEl = (
    <div className="flex flex-col items-center gap-1">
      <div
        ref={moveRef}
        onPointerDown={handleMoveDown}
        onPointerMove={handleMoveMove}
        onPointerUp={handleMoveUp}
        onPointerCancel={handleMoveUp}
        onLostPointerCapture={handleMoveUp}
        className={`relative flex items-center justify-center touch-none select-none transition-colors ${baseRingClass} ${
          moveStick.active ? (isOverlay ? 'border-amber-400/75 bg-amber-500/10' : 'border-amber-400/80') : ''
        }`}
      >
        <div
          className={`pointer-events-none absolute inset-3 rounded-full border ${
            isOverlay ? 'border-white/15' : 'border-cyan-400/25'
          }`}
        />
        <div
          className={`pointer-events-none ${knobSize} rounded-full border-2 flex items-center justify-center transition-colors ${
            moveStick.active
              ? isOverlay
                ? 'bg-amber-400/55 border-amber-200/80 text-white shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                : 'bg-amber-500 border-amber-200 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.55)]'
              : isOverlay
                ? 'bg-[#05232e]/35 border-white/35 text-white/75'
                : 'bg-[#072e3b]/92 border-slate-500 text-cyan-100/85'
          }`}
          style={{
            transform: `translate(${Math.round(moveStick.dx * maxOffsetPx)}px, ${Math.round(moveStick.dy * maxOffsetPx)}px)`,
          }}
        >
          <Move className="h-5 w-5" />
        </div>
      </div>
      {!isOverlay && (
        <span className="font-pixel text-[8px] text-cyan-200/70 tracking-wider">MOVER</span>
      )}
    </div>
  );

  const handleAirStrikeDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (!airStrikeReady || !onAirStrike) return;
    soundEngine.unlock();
    hapticsEngine.uiTap();
    onAirStrike();
  };

  const handleAbilityDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (!abilityReady || !onAbility) return;
    soundEngine.unlock();
    hapticsEngine.uiTap();
    onAbility();
  };

  const handleSecondaryDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (secondaryAmmo <= 0 || !onSecondaryWeapon) return;
    soundEngine.unlock();
    hapticsEngine.uiTap();
    onSecondaryWeapon();
  };

  const handleChargeShotDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (!chargeShotReady || !onChargeShot) return;
    soundEngine.unlock();
    hapticsEngine.uiTap();
    onChargeShot();
  };

  const chargeShotButtonEl = onChargeShot ? (
    <button
      type="button"
      onPointerDown={handleChargeShotDown}
      disabled={!chargeShotReady}
      className={`relative overflow-hidden touch-none select-none flex flex-col items-center justify-center border-2 transition-all ${
        isOverlay ? 'h-14 w-14 rounded-full' : 'bevel-btn h-12 w-20'
      } ${
        chargeShotReady
          ? 'bg-cyan-500/40 border-cyan-300/90 text-cyan-100 shadow-[0_0_14px_rgba(34,211,238,0.48)] active:scale-90'
          : 'bg-[#041d26]/65 border-white/20 text-cyan-100/70'
      }`}
      aria-label="Disparo de Potencia"
    >
      {isOverlay && !chargeShotReady && (
        <RadialCooldownRing
          cooldown={chargeShotCooldown}
          maxCooldown={chargeShotMaxCooldown}
          color="#22D3EE"
          size={52}
        />
      )}
      <Flame className={`h-4 w-4 ${chargeShotReady ? 'text-cyan-200' : 'opacity-65'}`} />
      <span className="font-pixel text-[7px] mt-0.5 tabular-nums leading-none">
        {chargeShotReady ? 'POTENC' : `${Math.ceil(chargeShotCooldown)}s`}
      </span>
    </button>
  ) : null;

  const secondaryShortLabel =
    secondaryKind === 'emp'
      ? 'PEM'
      : secondaryKind === 'mines'
        ? 'MINAS'
        : secondaryKind === 'napalm'
          ? 'NAPALM'
          : secondaryKind === 'rail_salvo'
            ? 'SALVA'
            : secondaryKind === 'cryo_nova'
              ? 'CRIO'
              : 'MISIL';

  const SecondaryIcon =
    secondaryKind === 'cryo_nova'
      ? Snowflake
      : secondaryKind === 'rail_salvo' || secondaryKind === 'emp'
        ? Zap
        : Rocket;

  const secondaryButtonEl = onSecondaryWeapon ? (
    <button
      type="button"
      onPointerDown={handleSecondaryDown}
      disabled={secondaryAmmo <= 0}
      className={`touch-none select-none flex flex-col items-center justify-center border-2 transition-all ${
        isOverlay ? 'h-14 w-14 rounded-full' : 'bevel-btn h-12 w-20'
      } ${
        secondaryAmmo > 0
          ? secondaryKind === 'cryo_nova' || secondaryKind === 'rail_salvo'
            ? 'bg-sky-500/35 border-sky-300/85 text-sky-100 shadow-[0_0_12px_rgba(56,189,248,0.42)] active:scale-90'
            : 'bg-rose-500/35 border-rose-300/85 text-rose-100 shadow-[0_0_12px_rgba(244,63,94,0.38)] active:scale-90'
          : 'bg-[#041d26]/65 border-white/20 text-cyan-100/65'
      }`}
      aria-label={`Disparar ${secondaryShortLabel}`}
    >
      <SecondaryIcon
        className={`h-4 w-4 ${
          secondaryAmmo > 0
            ? secondaryKind === 'cryo_nova' || secondaryKind === 'rail_salvo'
              ? 'text-sky-200'
              : 'text-rose-200'
            : 'opacity-65'
        }`}
      />
      <span className="font-pixel text-[7px] mt-0.5 tabular-nums leading-none">
        {secondaryShortLabel} {secondaryAmmo}/{secondaryMaxAmmo}
      </span>
    </button>
  ) : null;

  const abilityButtonEl = onAbility ? (
    <button
      type="button"
      onPointerDown={handleAbilityDown}
      disabled={!abilityReady}
      className={`relative overflow-hidden touch-none select-none flex flex-col items-center justify-center border-2 transition-all ${
        isOverlay ? 'h-14 w-14 rounded-full' : 'bevel-btn h-12 w-20'
      } ${
        abilityActive
          ? 'bg-cyan-500/40 border-cyan-300/85 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
          : abilityReady
            ? 'bg-emerald-500/35 border-emerald-300/85 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.35)] active:scale-90'
            : 'bg-[#041d26]/65 border-white/20 text-cyan-100/70'
      }`}
      aria-label="Activar Habilidad Táctica"
    >
      {isOverlay && !abilityReady && !abilityActive && (
        <RadialCooldownRing
          cooldown={abilityCooldown}
          maxCooldown={abilityMaxCooldown}
          color="#34D399"
          size={52}
        />
      )}
      <Zap className={`h-4 w-4 ${abilityReady ? 'text-emerald-200' : 'opacity-65'}`} />
      <span className="font-pixel text-[8px] mt-0.5 tabular-nums truncate max-w-[48px]">
        {abilityActive
          ? 'ACTIVA'
          : abilityReady
            ? abilityLabel
            : `${Math.ceil(abilityCooldown)}s`}
      </span>
    </button>
  ) : null;

  const airStrikeButtonEl = onAirStrike ? (
    <button
      type="button"
      onPointerDown={handleAirStrikeDown}
      disabled={!airStrikeReady}
      className={`relative overflow-hidden touch-none select-none flex flex-col items-center justify-center border-2 transition-all ${
        isOverlay ? 'h-14 w-14 rounded-full' : 'bevel-btn h-12 w-20'
      } ${
        airStrikeActive
          ? 'bg-sky-500/35 border-sky-300/75 text-sky-100'
          : airStrikeReady
            ? 'bg-amber-500/35 border-amber-300/85 text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.35)] active:scale-90'
            : 'bg-[#041d26]/65 border-white/20 text-cyan-100/70'
      }`}
      aria-label="Solicitar Ataque Aéreo"
    >
      {isOverlay && !airStrikeReady && !airStrikeActive && (
        <RadialCooldownRing
          cooldown={airStrikeCooldown}
          maxCooldown={airStrikeMaxCooldown}
          color="#F59E0B"
          size={52}
        />
      )}
      <Plane className={`h-4 w-4 ${airStrikeReady ? 'text-amber-200' : 'opacity-65'}`} />
      <span className="font-pixel text-[8px] mt-0.5 tabular-nums">
        {airStrikeReady ? 'AÉREO' : `${Math.ceil(airStrikeCooldown)}s`}
      </span>
    </button>
  ) : null;

  const jumpButtonEl = (
    <button
      type="button"
      onPointerDown={handleJumpDown}
      onPointerUp={handleJumpUp}
      onPointerCancel={handleJumpUp}
      onPointerLeave={handleJumpUp}
      className={`touch-none select-none flex flex-col items-center justify-center border-2 transition-transform ${
        isOverlay
          ? 'h-16 w-16 rounded-full bg-sky-500/38 border-sky-300/55 text-white/90'
          : 'bevel-btn h-16 w-20 bg-sky-600/90 border-sky-300 text-white'
      } ${jumpPressed ? 'scale-90 brightness-125 bg-sky-500/55' : 'scale-100'}`}
      aria-label="Saltar Eje Z"
    >
      <ArrowUp className="h-5 w-5" />
      <span className="font-pixel text-[9px] mt-0.5">SALTO</span>
    </button>
  );

  const aimStickEl = (
    <div className="flex flex-col items-center gap-1">
      <div
        ref={aimRef}
        onPointerDown={handleAimDown}
        onPointerMove={handleAimMove}
        onPointerUp={handleAimUp}
        onPointerCancel={handleAimUp}
        onLostPointerCapture={handleAimUp}
        className={`relative flex items-center justify-center touch-none select-none transition-colors ${baseRingClass} ${
          aimStick.active ? (isOverlay ? 'border-red-400/75 bg-red-500/10' : 'border-red-400/90') : ''
        }`}
      >
        <div
          className={`pointer-events-none absolute inset-3 rounded-full border ${
            isOverlay ? 'border-white/15' : 'border-cyan-400/25'
          }`}
        />
        <div
          className={`pointer-events-none ${knobSize} rounded-full border-2 flex items-center justify-center transition-colors ${
            aimStick.active
              ? isOverlay
                ? 'bg-red-500/55 border-amber-200/80 text-white shadow-[0_0_14px_rgba(239,68,68,0.45)]'
                : 'bg-red-500 border-amber-200 text-white shadow-[0_0_14px_rgba(239,68,68,0.65)]'
              : isOverlay
                ? 'bg-[#05232e]/35 border-red-400/45 text-red-200/80'
                : 'bg-[#072e3b]/92 border-red-500/60 text-red-300'
          }`}
          style={{
            transform: `translate(${Math.round(aimStick.dx * maxOffsetPx)}px, ${Math.round(aimStick.dy * maxOffsetPx)}px)`,
          }}
        >
          <Crosshair className="h-5 w-5" />
        </div>
      </div>
      {!isOverlay && (
        <span className="font-pixel text-[8px] text-red-300 tracking-wider">APUNTAR · FUEGO</span>
      )}
    </div>
  );

  if (isOverlay) {
    const moveCluster = (
      <div
        className={`pointer-events-auto flex flex-col gap-2 ${
          leftHanded ? 'items-end origin-bottom-right' : 'items-start origin-bottom-left'
        }`}
        style={{ transform: `scale(${safeScale})` }}
      >
        {(secondaryButtonEl || airStrikeButtonEl) && (
          <div className={`flex items-center gap-2 ${leftHanded ? 'pr-1' : 'pl-1'}`}>
            {secondaryButtonEl}
            {airStrikeButtonEl}
          </div>
        )}
        {moveStickEl}
      </div>
    );
    const actionCluster = (
      <div
        className={`pointer-events-auto flex items-end gap-2.5 ${
          leftHanded ? 'flex-row-reverse origin-bottom-left' : 'origin-bottom-right'
        }`}
        style={{ transform: `scale(${safeScale})` }}
      >
        <div className="flex flex-col items-center gap-2">
          {(chargeShotButtonEl || abilityButtonEl) && (
            <div className="flex items-center gap-2">
              {chargeShotButtonEl}
              {abilityButtonEl}
            </div>
          )}
          {jumpButtonEl}
        </div>
        {aimStickEl}
      </div>
    );

    return (
      <div
        className="combat-touch-lock pointer-events-none fixed inset-x-0 bottom-3 z-30 flex items-end justify-between px-3 pl-[calc(0.75rem+env(safe-area-inset-left))] pr-[calc(0.75rem+env(safe-area-inset-right))] pb-[env(safe-area-inset-bottom)]"
        style={{ opacity: safeOpacity }}
      >
        {leftHanded ? actionCluster : moveCluster}
        {leftHanded ? moveCluster : actionCluster}
      </div>
    );
  }

  return (
    <div
      className={`combat-touch-lock w-full max-w-[480px] border-t border-cyan-400/30 bg-[#0A0E16] px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-2 shrink-0 ${
        leftHanded ? 'flex-row-reverse' : ''
      }`}
      style={{ opacity: safeOpacity }}
    >
      {moveStickEl}
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-1.5">
          {chargeShotButtonEl}
          {abilityButtonEl}
          {secondaryButtonEl}
          {airStrikeButtonEl}
        </div>
        {jumpButtonEl}
        <span className="font-pixel text-[7px] text-sky-300">EJE Z</span>
      </div>
      {aimStickEl}
    </div>
  );
}
