import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Maximize2, Minimize2, Radar } from 'lucide-react';
import { GameMode, RadarSnapshot } from '../types/game';

interface TacticalRadarProps {
  radar: RadarSnapshot;
  mode: GameMode;
  isPhone: boolean;
  paused: boolean;
  className?: string;
}

const NEARBY_WORLD_RADIUS_PX = 360;

export function TacticalRadar({
  radar,
  mode,
  isPhone,
  paused,
  className = '',
}: TacticalRadarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const radarRef = useRef<RadarSnapshot>(radar);
  const sweepAngleRef = useRef<number>(-Math.PI / 2);
  const pinchDistRef = useRef<number | null>(null);
  const lastTapRef = useRef<number>(0);

  radarRef.current = radar;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyM' && !e.repeat) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        setCollapsed(false);
        setExpanded((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isPortrait = radar.orientation === 'portrait';
  const canvasW = isPhone
    ? isPortrait
      ? expanded
        ? 98
        : 70
      : expanded
        ? 148
        : 112
    : isPortrait
      ? expanded
        ? 152
        : 110
      : expanded
        ? 268
        : 192;
  const canvasH = isPhone
    ? isPortrait
      ? expanded
        ? 138
        : 98
      : expanded
        ? 94
        : 70
    : isPortrait
      ? expanded
        ? 216
        : 152
      : expanded
        ? 170
        : 120;
  const sizeClass = isPhone
    ? isPortrait
      ? expanded
        ? 'w-[98px] h-[138px]'
        : 'w-[70px] h-[98px]'
      : expanded
        ? 'w-[148px] h-[94px]'
        : 'w-[112px] h-[70px]'
    : isPortrait
      ? expanded
        ? 'w-[152px] h-[216px]'
        : 'w-[110px] h-[152px]'
      : expanded
        ? 'w-[268px] h-[170px]'
        : 'w-[192px] h-[120px]';

  const alliedCount = radar.units.filter(
    (u) => u.kind === 'self' || u.kind === 'ally'
  ).length;
  const hostileCount = radar.units.filter(
    (u) =>
      u.kind === 'enemy' ||
      u.kind === 'boss' ||
      u.kind === 'sniper' ||
      u.kind === 'turret' ||
      u.kind === 'rival'
  ).length;

  const drawFrame = useCallback(
    (sweepAngle: number, showSweep: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const snap = radarRef.current;
      const w = canvas.width;
      const h = canvas.height;
      ctx.imageSmoothingEnabled = false;

      // Deep CRT phosphor radar backing
      ctx.fillStyle = '#06110D';
      ctx.fillRect(0, 0, w, h);

      // Subtle tactical sector grid
      ctx.fillStyle = 'rgba(52, 211, 153, 0.08)';
      for (let gx = Math.floor(w / 4); gx < w; gx += Math.floor(w / 4)) {
        ctx.fillRect(gx, 0, 1, h);
      }
      for (let gy = Math.floor(h / 4); gy < h; gy += Math.floor(h / 4)) {
        ctx.fillRect(0, gy, w, 1);
      }

      // Connected mega-sector roads overlay
      if (snap.roads && snap.roads.length > 0) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
        const roadDot = expanded ? 3 : 2;
        for (const r of snap.roads) {
          const rx = Math.round(r.x * (w - roadDot));
          const ry = Math.round(r.y * (h - roadDot));
          ctx.fillRect(rx, ry, roadDot, roadDot);
        }
      }

      // Rotating radar phosphor sweep wedge
      if (showSweep) {
        const cx = Math.floor(w / 2);
        const cy = Math.floor(h / 2);
        const maxR = Math.hypot(w, h) * 0.6;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, maxR, sweepAngle - 0.55, sweepAngle);
        ctx.closePath();
        ctx.fillStyle = 'rgba(52, 211, 153, 0.12)';
        ctx.fill();

        ctx.strokeStyle = 'rgba(110, 231, 183, 0.42)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(
          cx + Math.cos(sweepAngle) * maxR,
          cy + Math.sin(sweepAngle) * maxR
        );
        ctx.stroke();
        ctx.restore();
      }

      // Interior bunker cover blocks
      ctx.fillStyle = '#2A394C';
      const bunkerSize = isPhone ? 2 : expanded ? 3 : 2;
      for (const b of snap.bunkers) {
        const bx = Math.round(b.x * (w - bunkerSize));
        const by = Math.round(b.y * (h - bunkerSize));
        ctx.fillRect(bx, by, bunkerSize, bunkerSize);
      }

      // Current camera viewport frame for mega-sector orientation
      if (snap.camView && snap.camView.w < 0.99) {
        const vx = Math.max(1, Math.round(snap.camView.x * w));
        const vy = Math.max(1, Math.round(snap.camView.y * h));
        const vw = Math.max(10, Math.round(snap.camView.w * w));
        const vh = Math.max(10, Math.round(snap.camView.h * h));
        ctx.save();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.38)';
        ctx.lineWidth = 1;
        ctx.strokeRect(vx + 0.5, vy + 0.5, Math.min(w - vx - 1, vw), Math.min(h - vy - 1, vh));
        ctx.restore();
      }

      // Nearby-base scanner radius centered on primary player unit
      const selfUnit = snap.units.find((u) => u.kind === 'self');
      if (selfUnit) {
        const sx = Math.round(selfUnit.x * (w - 1));
        const sy = Math.round(selfUnit.y * (h - 1));
        const rx = Math.max(9, Math.round((NEARBY_WORLD_RADIUS_PX / Math.max(1, snap.mapWidth)) * w));
        const ry = Math.max(9, Math.round((NEARBY_WORLD_RADIUS_PX / Math.max(1, snap.mapHeight)) * h));
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.24)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Base markers: allied FOB, conquest capture bases, bunker bases, targets, and portal
      for (const base of snap.bases) {
        const bx = Math.max(4, Math.min(w - 5, Math.round(base.x * w)));
        const by = Math.max(4, Math.min(h - 5, Math.round(base.y * h)));

        if (base.nearby) {
          ctx.fillStyle = 'rgba(251, 191, 36, 0.9)';
          ctx.fillRect(bx - 5, by - 5, 2, 1);
          ctx.fillRect(bx - 5, by - 5, 1, 2);
          ctx.fillRect(bx + 4, by - 5, 2, 1);
          ctx.fillRect(bx + 5, by - 5, 1, 2);
          ctx.fillRect(bx - 5, by + 5, 2, 1);
          ctx.fillRect(bx - 5, by + 4, 1, 2);
          ctx.fillRect(bx + 4, by + 5, 2, 1);
          ctx.fillRect(bx + 5, by + 4, 1, 2);
        }

        if (
          base.kind === 'conquest_enemy' ||
          base.kind === 'conquest_neutral' ||
          base.kind === 'conquest_allied'
        ) {
          const ringColor =
            base.kind === 'conquest_allied'
              ? '#34D399'
              : base.kind === 'conquest_neutral'
                ? '#FBBF24'
                : '#EF4444';
          ctx.fillStyle = '#07110D';
          ctx.fillRect(bx - 4, by - 4, 9, 9);
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = 1;
          ctx.strokeRect(bx - 3.5, by - 3.5, 7, 7);
          ctx.fillStyle = ringColor;
          ctx.fillRect(bx - 1, by - 1, 3, 3);
          if (base.label) {
            const code = base.label.replace(/^Base\s+/i, '').charAt(0).toUpperCase();
            ctx.fillStyle = '#F8FAFC';
            ctx.font = 'bold 6px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(code, bx, Math.max(7, by - 5));
          }
        } else if (base.kind === 'allied_base') {
          ctx.fillStyle = '#07110D';
          ctx.fillRect(bx - 3, by - 3, 7, 7);
          ctx.strokeStyle = base.nearby ? '#67E8F9' : '#22D3EE';
          ctx.lineWidth = 1;
          ctx.strokeRect(bx - 2.5, by - 2.5, 5, 5);
          ctx.fillStyle = '#34D399';
          ctx.fillRect(bx - 1, by - 1, 3, 3);
        } else if (base.kind === 'bunker_base') {
          ctx.fillStyle = '#090C11';
          ctx.fillRect(bx - 2, by - 2, 5, 5);
          ctx.fillStyle = base.nearby ? '#FBBF24' : '#94A3B8';
          ctx.fillRect(bx - 1, by - 2, 3, 5);
          ctx.fillRect(bx - 2, by - 1, 5, 3);
          ctx.fillStyle = base.nearby ? '#FEF08A' : '#475569';
          ctx.fillRect(bx, by, 1, 1);
        } else if (base.kind === 'target_base') {
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(bx - 2, by, 5, 1);
          ctx.fillRect(bx, by - 2, 1, 5);
        } else if (base.kind === 'portal') {
          if (base.active) {
            ctx.fillStyle = '#34D399';
            ctx.fillRect(bx - 3, by - 3, 7, 7);
            ctx.fillStyle = '#06110D';
            ctx.fillRect(bx - 2, by - 2, 5, 5);
            ctx.fillStyle = '#FDE047';
            ctx.fillRect(bx - 1, by - 1, 3, 3);
          } else {
            ctx.strokeStyle = '#1E5B4B';
            ctx.lineWidth = 1;
            ctx.strokeRect(bx - 2.5, by - 2.5, 5, 5);
          }
        }
      }

      // Render hostiles first, then allies, then self on top
      const orderedUnits = [...snap.units].sort((a, b) => {
        const rank = (k: typeof a.kind) =>
          k === 'self' ? 3 : k === 'ally' ? 2 : k === 'boss' ? 1 : 0;
        return rank(a.kind) - rank(b.kind);
      });

      for (const u of orderedUnits) {
        const ux = Math.max(2, Math.min(w - 3, Math.round(u.x * w)));
        const uy = Math.max(2, Math.min(h - 3, Math.round(u.y * h)));

        if (u.kind === 'boss') {
          ctx.fillStyle = '#090C11';
          ctx.fillRect(ux - 3, uy - 3, 7, 7);
          ctx.fillStyle = '#F97316';
          ctx.fillRect(ux - 2, uy - 2, 5, 5);
          ctx.fillStyle = '#FDE047';
          ctx.fillRect(ux - 1, uy - 1, 3, 3);
        } else if (u.kind === 'sniper') {
          ctx.fillStyle = '#090C11';
          ctx.fillRect(ux - 2, uy - 2, 5, 5);
          ctx.fillStyle = '#E879F9';
          ctx.fillRect(ux - 1, uy - 2, 3, 5);
          ctx.fillRect(ux - 2, uy - 1, 5, 3);
        } else if (u.kind === 'turret') {
          ctx.fillStyle = '#090C11';
          ctx.fillRect(ux - 2, uy - 2, 5, 5);
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(ux - 1, uy - 1, 3, 3);
          ctx.fillStyle = '#FB923C';
          ctx.fillRect(ux, uy, 1, 1);
        } else if (u.kind === 'enemy') {
          ctx.fillStyle = '#090C11';
          ctx.fillRect(ux - 2, uy - 2, 5, 5);
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(ux - 1, uy - 1, 3, 3);
        } else if (u.kind === 'rival') {
          ctx.fillStyle = '#090C11';
          ctx.fillRect(ux - 2, uy - 2, 5, 5);
          ctx.fillStyle = u.color;
          ctx.fillRect(ux - 1, uy - 1, 3, 3);
          const tipX = Math.round(ux + Math.cos(u.angle) * 2.4);
          const tipY = Math.round(uy + Math.sin(u.angle) * 2.4);
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(tipX, tipY, 1, 1);
        } else if (u.kind === 'ally') {
          if (u.downed) {
            ctx.fillStyle = '#F87171';
            ctx.fillRect(ux - 2, uy - 2, 1, 1);
            ctx.fillRect(ux + 2, uy - 2, 1, 1);
            ctx.fillRect(ux, uy, 1, 1);
            ctx.fillRect(ux - 2, uy + 2, 1, 1);
            ctx.fillRect(ux + 2, uy + 2, 1, 1);
          } else {
            ctx.fillStyle = '#090C11';
            ctx.fillRect(ux - 2, uy - 2, 5, 5);
            ctx.fillStyle = u.color;
            ctx.fillRect(ux - 1, uy - 1, 3, 3);
            const tipX = Math.round(ux + Math.cos(u.angle) * 2.4);
            const tipY = Math.round(uy + Math.sin(u.angle) * 2.4);
            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(tipX, tipY, 1, 1);
          }
        } else if (u.kind === 'self') {
          if (u.downed) {
            ctx.fillStyle = '#EF4444';
            ctx.fillRect(ux - 2, uy - 2, 5, 5);
            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(ux, uy, 1, 1);
          } else {
            ctx.save();
            ctx.translate(ux + 0.5, uy + 0.5);
            ctx.rotate(u.angle);
            ctx.fillStyle = '#090C11';
            ctx.beginPath();
            ctx.moveTo(4.5, 0);
            ctx.lineTo(-3, -3.2);
            ctx.lineTo(-1.8, 0);
            ctx.lineTo(-3, 3.2);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#34D399';
            ctx.beginPath();
            ctx.moveTo(3.5, 0);
            ctx.lineTo(-2.2, -2.3);
            ctx.lineTo(-1.1, 0);
            ctx.lineTo(-2.2, 2.3);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(1, -0.5, 2, 1);
            ctx.restore();
          }
        }
      }

      // Crisp inner pixel vignette frame
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
    },
    [isPhone, expanded]
  );

  // Immediately repaint when telemetry changes (also handles paused / reduced motion)
  useEffect(() => {
    if (collapsed) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (paused || reduced) {
      drawFrame(sweepAngleRef.current, !reduced);
    }
  }, [radar, collapsed, paused, drawFrame]);

  // Smooth phosphor sweep animation loop while active
  useEffect(() => {
    if (collapsed || paused) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      drawFrame(-Math.PI / 4, false);
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      sweepAngleRef.current = (sweepAngleRef.current + dt * 1.9) % (Math.PI * 2);
      drawFrame(sweepAngleRef.current, true);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [collapsed, paused, canvasW, canvasH, drawFrame]);

  return (
    <aside
      aria-label="Radar táctico"
      className={`pointer-events-auto select-none z-20 bg-[#041d26]/92 border border-cyan-400/55 shadow-[0_0_16px_rgba(6,182,212,0.18)] ${className}`}
    >
      <div
        className={`flex items-center justify-between gap-2 bg-[#072e3b] border-b border-cyan-400/40 ${
          isPhone ? 'px-2 py-1' : 'px-2.5 py-1.5'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Radar className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
          <span className="font-tactical font-bold text-[10px] uppercase tracking-[0.16em] text-cyan-100">
            RADAR
          </span>
        </div>

        <div className="flex items-center gap-1">
          <span className="font-tabular font-bold text-[10px] text-cyan-100 leading-none mr-0.5">
            <span className="text-emerald-300">{alliedCount}</span>
            <span className="text-cyan-400/50 mx-0.5">/</span>
            <span className="text-orange-400">{hostileCount}</span>
          </span>
          {!collapsed && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setExpanded((prev) => !prev);
              }}
              title={expanded ? 'Reducir radar [M]' : 'Ampliar radar [M]'}
              aria-label={expanded ? 'Reducir radar' : 'Ampliar radar'}
              className="text-cyan-200 hover:text-white border border-cyan-400/40 bg-[#041d26] p-0.5 transition-colors cursor-pointer"
            >
              {expanded ? (
                <Minimize2 className="h-3 w-3" />
              ) : (
                <Maximize2 className="h-3 w-3" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              setCollapsed((prev) => !prev);
            }}
            title={collapsed ? 'Expandir radar' : 'Contraer radar'}
            aria-label={collapsed ? 'Expandir radar' : 'Contraer radar'}
            className="text-cyan-200 hover:text-white border border-cyan-400/40 bg-[#041d26] p-0.5 transition-colors cursor-pointer"
          >
            {collapsed ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronUp className="h-3 w-3" />
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          <div className={isPhone ? 'p-1' : 'p-1.5'}>
            <canvas
              ref={canvasRef}
              width={canvasW}
              height={canvasH}
              onTouchStart={(e) => {
                if (e.touches.length === 2) {
                  const dx = e.touches[0].clientX - e.touches[1].clientX;
                  const dy = e.touches[0].clientY - e.touches[1].clientY;
                  pinchDistRef.current = Math.hypot(dx, dy);
                } else if (e.touches.length === 1) {
                  const now = performance.now();
                  if (now - lastTapRef.current < 280) {
                    setExpanded((prev) => !prev);
                    lastTapRef.current = 0;
                  } else {
                    lastTapRef.current = now;
                  }
                }
              }}
              onTouchMove={(e) => {
                if (e.touches.length === 2 && pinchDistRef.current !== null) {
                  const dx = e.touches[0].clientX - e.touches[1].clientX;
                  const dy = e.touches[0].clientY - e.touches[1].clientY;
                  const dist = Math.hypot(dx, dy);
                  const delta = dist - pinchDistRef.current;
                  if (Math.abs(delta) > 18) {
                    setExpanded(delta > 0);
                    pinchDistRef.current = dist;
                  }
                }
              }}
              onTouchEnd={() => {
                pinchDistRef.current = null;
              }}
              className={`pixel-canvas block bg-[#06110D] touch-none ${sizeClass}`}
            />
          </div>

          <div
            className={`flex items-center justify-between border-t border-cyan-400/30 bg-[#05212b] font-tactical font-semibold text-[9px] tracking-wider text-cyan-200/80 ${
              isPhone ? 'px-2 py-1 gap-1' : 'px-2.5 py-1 gap-2'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <span className="inline-block w-2 h-2 bg-emerald-400 shrink-0" />
              {mode === '4p_versus' ? 'YO' : 'ALI'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block w-2 h-2 bg-orange-500 shrink-0" />
              {mode === '4p_versus' ? 'RIV' : 'ENM'}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block w-2 h-2 bg-cyan-300 shrink-0" />
              {mode === 'conquest' ? 'BAS [M]' : 'BAS'}
            </span>
          </div>
        </>
      )}
    </aside>
  );
}
