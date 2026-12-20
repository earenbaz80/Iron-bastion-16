import { useEffect, useRef, useState } from 'react';
import { Camera, Download, Grid3X3, RotateCcw, X, ZoomIn } from 'lucide-react';
import { PHOTO_FILTERS } from '../data/constants';
import { PhotoFilterId } from '../types/game';
import { hapticsEngine } from '../utils/haptics';

interface PhotoModeModalProps {
  renderFrame: (
    targetCanvas: HTMLCanvasElement,
    options: {
      zoom: number;
      panX: number;
      panY: number;
      filter: PhotoFilterId;
      showGrid: boolean;
    }
  ) => void;
  onClose: () => void;
}

export function PhotoModeModal({ renderFrame, onClose }: PhotoModeModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);
  const pinchRef = useRef<{ startDist: number; startZoom: number } | null>(null);

  const [zoom, setZoom] = useState(1.2);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [filter, setFilter] = useState<PhotoFilterId>('none');
  const [showGrid, setShowGrid] = useState(true);
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderFrame(canvas, { zoom, panX, panY, filter, showGrid });
  }, [renderFrame, zoom, panX, panY, filter, showGrid]);

  const handleResetView = () => {
    hapticsEngine.uiTap();
    setZoom(1);
    setPanX(0);
    setPanY(0);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    hapticsEngine.uiTap();
    // Render crisp final frame before export
    renderFrame(canvas, { zoom, panX, panY, filter, showGrid });
    try {
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `iron-bastion-16-foto-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setSavedFeedback(true);
      window.setTimeout(() => setSavedFeedback(false), 2400);
    } catch {
      // Ignore download errors if browser blocks synthetic clicks
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (zoom <= 1.01) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: panX,
      origPanY: panY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const canvas = canvasRef.current;
    if (!drag || !drag.active || drag.pointerId !== e.pointerId || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dx = (e.clientX - drag.startX) / Math.max(120, rect.width * 0.35);
    const dy = (e.clientY - drag.startY) / Math.max(120, rect.height * 0.35);
    setPanX(Math.max(-1, Math.min(1, drag.origPanX - dx)));
    setPanY(Math.max(-1, Math.min(1, drag.origPanY - dy)));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    setZoom((prev) => Number(Math.max(1, Math.min(3, prev + delta)).toFixed(2)));
  };

  const activeFilterMeta = PHOTO_FILTERS.find((f) => f.id === filter);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-mode-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 sm:p-4 overflow-y-auto"
    >
      <div className="bevel-panel w-full max-w-5xl p-4 sm:p-5 text-slate-100 my-auto space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <Camera className="h-5 w-5 text-amber-400 shrink-0" />
            <div>
              <h3 id="photo-mode-title" className="font-pixel text-xs sm:text-sm text-white">
                Modo Foto Táctico
              </h3>
              <p className="text-[11px] text-slate-400">
                Encuadra, aplica filtros retro de campo y exporta una captura limpia sin HUD
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="bevel-btn bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300 px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{savedFeedback ? 'Captura guardada' : 'Capturar PNG'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                hapticsEngine.uiTap();
                onClose();
              }}
              className="bevel-btn bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <X className="h-4 w-4" />
              <span>Volver</span>
            </button>
          </div>
        </div>

        {/* Live Photo Viewport */}
        <div className="border-2 border-slate-800 bg-black overflow-hidden flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onTouchStart={(e) => {
              if (e.touches.length === 2) {
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                pinchRef.current = { startDist: Math.max(10, Math.hypot(dx, dy)), startZoom: zoom };
                dragRef.current = null;
              }
            }}
            onTouchMove={(e) => {
              if (e.touches.length === 2 && pinchRef.current) {
                e.preventDefault();
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                const dist = Math.hypot(dx, dy);
                const ratio = dist / pinchRef.current.startDist;
                setZoom(Number(Math.max(1, Math.min(3, pinchRef.current.startZoom * ratio)).toFixed(2)));
              }
            }}
            onTouchEnd={() => {
              pinchRef.current = null;
            }}
            onWheel={handleWheel}
            className={`pixel-canvas block w-full max-h-[54vh] object-contain touch-none select-none ${
              zoom > 1.01 ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
            }`}
          />
        </div>

        {/* Controls Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Zoom & Framing */}
          <div className="lg:col-span-5 border border-slate-800 bg-[#0D121A] p-3 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-slate-200">
                <ZoomIn className="h-3.5 w-3.5 text-sky-400" />
                Zoom óptico
              </span>
              <span className="font-tabular font-bold text-amber-300">{zoom.toFixed(2)}x</span>
            </div>

            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              aria-label="Zoom del Modo Foto"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full h-1.5 bg-slate-800 accent-amber-400 cursor-pointer"
            />

            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>
                {zoom > 1.01
                  ? 'Arrastra sobre la imagen para encuadrar'
                  : 'Sube el zoom para desplazar el encuadre'}
              </span>
            </div>

            <div className="flex items-center gap-2 pt-1 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  hapticsEngine.uiTap();
                  setShowGrid((g) => !g);
                }}
                className={`bevel-btn flex-1 px-2.5 py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  showGrid
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Grid3X3 className="h-3.5 w-3.5" />
                <span>Cuadrícula</span>
              </button>
              <button
                type="button"
                onClick={handleResetView}
                className="bevel-btn flex-1 bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200 px-2.5 py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Centrar</span>
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="lg:col-span-7 border border-slate-800 bg-[#0D121A] p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">Filtros ópticos retro</span>
              <span className="text-[11px] text-amber-300/90 truncate">
                {activeFilterMeta?.desc}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PHOTO_FILTERS.map((item) => {
                const active = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      hapticsEngine.uiTap();
                      setFilter(item.id);
                    }}
                    className={`bevel-btn px-2.5 py-2 text-xs font-semibold text-left transition-colors whitespace-nowrap truncate ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
