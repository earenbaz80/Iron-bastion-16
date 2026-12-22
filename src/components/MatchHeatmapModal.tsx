import { useEffect, useRef, useState } from 'react';
import { Activity, Crosshair, Shield, Zap, X, MapPin } from 'lucide-react';
import { MatchSummary } from '../types/game';

interface HeatmapSample {
  x: number;
  y: number;
  kind: 'move' | 'kill' | 'damage';
}

interface MatchHeatmapModalProps {
  score: number;
  sector: number;
  kills: number;
  scrapEarned: number;
  matchSummary?: MatchSummary;
  heatmapSamples?: HeatmapSample[];
  mapWidth?: number;
  mapHeight?: number;
  detailedStats?: {
    shotsFired: number;
    shotsHit: number;
    flankCrits: number;
    rearCrits: number;
    damageDealt: number;
    damageTaken: number;
  };
  onClose: () => void;
}

export function MatchHeatmapModal({
  score,
  sector,
  kills,
  scrapEarned,
  matchSummary,
  heatmapSamples = [],
  mapWidth,
  mapHeight,
  detailedStats = { shotsFired: 0, shotsHit: 0, flankCrits: 0, rearCrits: 0, damageDealt: 0, damageTaken: 0 },
  onClose,
}: MatchHeatmapModalProps) {
  const [activeTab, setActiveTab] = useState<'heatmap' | 'stats'>('heatmap');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const accuracy =
    detailedStats.shotsFired > 0
      ? Math.round((detailedStats.shotsHit / detailedStats.shotsFired) * 100)
      : 0;

  useEffect(() => {
    if (activeTab !== 'heatmap') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#07090D';
    ctx.fillRect(0, 0, w, h);

    // Tactical grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    const step = 40;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
    }

    // Resolve actual map bounds (supports normal arenas and mega-sectors)
    let worldW = mapWidth ?? matchSummary?.mapWidth ?? 0;
    let worldH = mapHeight ?? matchSummary?.mapHeight ?? 0;
    if (worldW <= 0 || worldH <= 0) {
      let maxSampleX = 960;
      let maxSampleY = 540;
      for (const pt of heatmapSamples) {
        if (pt.x > maxSampleX) maxSampleX = pt.x;
        if (pt.y > maxSampleY) maxSampleY = pt.y;
      }
      worldW = Math.ceil(maxSampleX * 1.08);
      worldH = Math.ceil(maxSampleY * 1.08);
    }

    const pad = 20;
    const drawW = w - pad * 2;
    const drawH = h - pad * 2;
    const fitScale = Math.min(drawW / Math.max(1, worldW), drawH / Math.max(1, worldH));
    const offsetX = pad + (drawW - worldW * fitScale) / 2;
    const offsetY = pad + (drawH - worldH * fitScale) / 2;

    const toCanvasX = (x: number) => offsetX + x * fitScale;
    const toCanvasY = (y: number) => offsetY + y * fitScale;

    // Arena frame outline
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.fillRect(offsetX, offsetY, worldW * fitScale, worldH * fitScale);
    ctx.strokeRect(offsetX + 0.5, offsetY + 0.5, worldW * fitScale - 1, worldH * fitScale - 1);

    if (heatmapSamples.length === 0) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Sin muestras registradas en este sector.', w / 2, h / 2);
      return;
    }

    // Connected movement trajectory line
    const moves = heatmapSamples.filter((pt) => pt.kind === 'move');
    if (moves.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(toCanvasX(moves[0].x), toCanvasY(moves[0].y));
      for (let i = 1; i < moves.length; i++) {
        ctx.lineTo(toCanvasX(moves[i].x), toCanvasY(moves[i].y));
      }
      ctx.stroke();
      ctx.restore();
    }

    // Movement heat glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const pt of moves) {
      const cx = toCanvasX(pt.x);
      const cy = toCanvasY(pt.y);
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, 18);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Damage taken hot zones
    for (const pt of heatmapSamples) {
      if (pt.kind !== 'damage') continue;
      const cx = toCanvasX(pt.x);
      const cy = toCanvasY(pt.y);
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 24);
      grad.addColorStop(0, 'rgba(249, 115, 22, 0.55)');
      grad.addColorStop(0.5, 'rgba(239, 68, 68, 0.25)');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Kills (tactical target markers)
    for (const pt of heatmapSamples) {
      if (pt.kind !== 'kill') continue;
      const cx = toCanvasX(pt.x);
      const cy = toCanvasY(pt.y);
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FEE2E2';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy);
      ctx.lineTo(cx - 6, cy);
      ctx.moveTo(cx + 6, cy);
      ctx.lineTo(cx + 10, cy);
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx, cy - 6);
      ctx.moveTo(cx, cy + 6);
      ctx.lineTo(cx, cy + 10);
      ctx.stroke();
    }

    // Dimension label
    ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(worldW)}×${Math.round(worldH)} px`, offsetX + worldW * fitScale - 4, offsetY + worldH * fitScale - 5);
  }, [activeTab, heatmapSamples, mapWidth, mapHeight, matchSummary?.mapWidth, matchSummary?.mapHeight]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Telemetría y Mapa de Calor"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#021218]/86 overflow-y-auto"
    >
      <div className="bastion-panel w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh] my-auto text-cyan-50">
        {/* Header */}
        <div className="bastion-nameplate px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-cyan-500/15 border border-cyan-400/50 text-cyan-300 shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-tactical font-bold text-sm sm:text-base text-white uppercase tracking-[0.16em] truncate">
                Telemetría y Mapa de Calor
              </h2>
              <p className="text-xs font-tabular text-cyan-200/75 truncate">
                Sector {sector} · Puntos: {score.toLocaleString('es-ES')} · Bajas: {kills}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar telemetría"
            className="bastion-btn p-2 text-cyan-200 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-[#041d26]/95 border-b border-cyan-400/30 flex px-4 sm:px-6 gap-2 sm:gap-4 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('heatmap')}
            className={`py-3 px-3 sm:px-4 font-tactical font-bold uppercase text-xs tracking-wider border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeTab === 'heatmap'
                ? 'border-cyan-300 text-cyan-100 bg-cyan-400/12'
                : 'border-transparent text-cyan-200/60 hover:text-cyan-100'
            }`}
          >
            <MapPin className="w-4 h-4 shrink-0 text-cyan-300" />
            <span>Mapa de Calor Táctico</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('stats')}
            className={`py-3 px-3 sm:px-4 font-tactical font-bold uppercase text-xs tracking-wider border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeTab === 'stats'
                ? 'border-emerald-400 text-emerald-200 bg-emerald-500/12'
                : 'border-transparent text-cyan-200/60 hover:text-cyan-100'
            }`}
          >
            <Crosshair className="w-4 h-4 shrink-0 text-emerald-300" />
            <span>Estadísticas Detalladas</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {activeTab === 'heatmap' ? (
            <div className="flex flex-col items-center space-y-4">
              <div className="relative border border-cyan-400/45 bg-[#03151c] shadow-inner w-full max-w-[640px]">
                <canvas
                  ref={canvasRef}
                  width={640}
                  height={400}
                  className="w-full h-auto object-contain block"
                />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs font-tabular text-cyan-100/85">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-cyan-400/50 border border-cyan-300" />
                  <span>Movimiento y Tránsito</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-orange-500 border border-orange-300" />
                  <span>Zonas de Daño Recibido</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500 border border-red-300" />
                  <span>Bajas / Enemigos Abatidos</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bastion-subpanel p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-tactical font-bold tracking-wider text-cyan-300 pb-2 border-b border-cyan-400/20">
                  <span>PRECISIÓN Y FUEGO</span>
                  <Zap className="w-4 h-4 text-orange-400" />
                </div>
                <div className="flex justify-between items-center text-sm font-tabular">
                  <span className="text-cyan-100/80">Disparos Efectuados</span>
                  <span className="font-bold text-white">{detailedStats.shotsFired}</span>
                </div>
                <div className="flex justify-between items-center text-sm font-tabular">
                  <span className="text-cyan-100/80">Disparos Impactados</span>
                  <span className="font-bold text-emerald-300">{detailedStats.shotsHit}</span>
                </div>
                <div className="flex justify-between items-center text-sm font-tabular">
                  <span className="text-cyan-100/80">Precisión Global</span>
                  <span className="font-bold text-cyan-300">{accuracy}%</span>
                </div>
              </div>

              <div className="bastion-subpanel p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-tactical font-bold tracking-wider text-cyan-300 pb-2 border-b border-cyan-400/20">
                  <span>IMPACTOS TÁCTICOS</span>
                  <Crosshair className="w-4 h-4 text-cyan-300" />
                </div>
                <div className="flex justify-between items-center text-sm font-tabular">
                  <span className="text-cyan-100/80">Críticos de Flanco</span>
                  <span className="font-bold text-orange-300">{detailedStats.flankCrits}</span>
                </div>
                <div className="flex justify-between items-center text-sm font-tabular">
                  <span className="text-cyan-100/80">Críticos de Retaguardia</span>
                  <span className="font-bold text-rose-300">{detailedStats.rearCrits}</span>
                </div>
                <div className="flex justify-between items-center text-sm font-tabular">
                  <span className="text-cyan-100/80">Chatarra Recolectada</span>
                  <span className="font-bold text-amber-300">+{scrapEarned} Chatarra</span>
                </div>
              </div>

              <div className="bastion-subpanel p-4 space-y-3 md:col-span-2">
                <div className="flex items-center justify-between text-xs font-tactical font-bold tracking-wider text-cyan-300 pb-2 border-b border-cyan-400/20">
                  <span>BALANCE DE DAÑO Y SUPERVIVENCIA</span>
                  <Shield className="w-4 h-4 text-emerald-300" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-[#05242f] p-3 border border-emerald-400/45 flex flex-col">
                    <span className="text-xs text-cyan-200/75">Daño Total Infligido</span>
                    <span className="font-tabular font-bold text-lg text-emerald-300">
                      {detailedStats.damageDealt.toLocaleString('es-ES')}
                    </span>
                  </div>
                  <div className="bg-[#05242f] p-3 border border-orange-400/45 flex flex-col">
                    <span className="text-xs text-cyan-200/75">Daño Total Recibido</span>
                    <span className="font-tabular font-bold text-lg text-orange-300">
                      {detailedStats.damageTaken.toLocaleString('es-ES')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[#041d26] px-5 sm:px-6 py-3.5 border-t border-cyan-400/30 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="bastion-cta-gold px-6 py-2 font-tactical font-bold uppercase text-xs tracking-wider"
          >
            Cerrar Telemetría
          </button>
        </div>
      </div>
    </div>
  );
}
