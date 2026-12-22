import { useEffect, useRef, useState } from 'react';
import { Camera, Compass, Download, Grid3X3, RotateCcw, X, ZoomIn } from 'lucide-react';
import { PHOTO_FILTERS } from '../data/constants';
import { PhotoFilterId, PhotoModeOptions } from '../types/game';
import { hapticsEngine } from '../utils/haptics';

interface PhotoModeModalProps {
  renderFrame: (targetCanvas: HTMLCanvasElement, options: PhotoModeOptions) => void;
  is3D?: boolean;
  onClose: () => void;
}

export function PhotoModeModal({ renderFrame, is3D = false, onClose }: PhotoModeModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    mode: 'orbit' | 'pan';
    pointerId: number;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    origYaw: number;
    origPitch: number;
  } | null>(null);
  const pinchRef = useRef<{ startDist: number; startZoom: number } | null>(null);

  const [zoom, setZoom] = useState(is3D ? 1.15 : 1.2);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [yaw, setYaw] = useState(0.35);
  const [pitch, setPitch] = useState(0.72);
  const [fov, setFov] = useState(42);
  const [filter, setFilter] = useState<PhotoFilterId>('none');
  const [showGrid, setShowGrid] = useState(true);
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderFrame(canvas, { zoom, panX, panY, yaw, pitch, fov, filter, showGrid });
  }, [renderFrame, zoom, panX, panY, yaw, pitch, fov, filter, showGrid]);

  useEffect(() => {
    if (!is3D) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const step = 0.09;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        e.preventDefault();
        setPanY((p) => Math.max(-1.4, Math.min(1.4, Number((p - step).toFixed(2)))));
      } else if (e.code === 'KeyS' || e.code === 'ArrowDown') {
        e.preventDefault();
        setPanY((p) => Math.max(-1.4, Math.min(1.4, Number((p + step).toFixed(2)))));
      } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        e.preventDefault();
        setPanX((p) => Math.max(-1.4, Math.min(1.4, Number((p - step).toFixed(2)))));
      } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        e.preventDefault();
        setPanX((p) => Math.max(-1.4, Math.min(1.4, Number((p + step).toFixed(2)))));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [is3D]);

  const handleResetView = () => {
    hapticsEngine.uiTap();
    setZoom(is3D ? 1.15 : 1);
    setPanX(0);
    setPanY(0);
    setYaw(0.35);
    setPitch(0.72);
    setFov(42);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    hapticsEngine.uiTap();
    renderFrame(canvas, { zoom, panX, panY, yaw, pitch, fov, filter, showGrid });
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
    if (!is3D && zoom <= 1.01) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const usePan = !is3D || e.shiftKey || e.button === 2;
    dragRef.current = {
      active: true,
      mode: usePan ? 'pan' : 'orbit',
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: panX,
      origPanY: panY,
      origYaw: yaw,
      origPitch: pitch,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const canvas = canvasRef.current;
    if (!drag || !drag.active || drag.pointerId !== e.pointerId || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (drag.mode === 'orbit' && is3D) {
      const dx = (e.clientX - drag.startX) / Math.max(100, rect.width * 0.25);
      const dy = (e.clientY - drag.startY) / Math.max(100, rect.height * 0.3);
      setYaw(Number((drag.origYaw - dx * 1.4).toFixed(3)));
      setPitch(Number(Math.max(0.18, Math.min(1.42, drag.origPitch + dy * 0.9)).toFixed(3)));
    } else {
      const dx = (e.clientX - drag.startX) / Math.max(120, rect.width * 0.35);
      const dy = (e.clientY - drag.startY) / Math.max(120, rect.height * 0.35);
      setPanX(Math.max(-1.4, Math.min(1.4, drag.origPanX - dx)));
      setPanY(Math.max(-1.4, Math.min(1.4, drag.origPanY - dy)));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    const minZoom = is3D ? 0.55 : 1;
    const maxZoom = is3D ? 2.6 : 3;
    setZoom((prev) => Number(Math.max(minZoom, Math.min(maxZoom, prev + delta)).toFixed(2)));
  };

  const activeFilterMeta = PHOTO_FILTERS.find((f) => f.id === filter);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-mode-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#021218]/90 p-2 sm:p-4 overflow-hidden"
    >
      <div className="bastion-panel w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden text-cyan-50">
        {/* Header */}
        <div className="bastion-nameplate shrink-0 flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Camera className="h-5 w-5 text-cyan-300 shrink-0" />
            <div>
              <h3 id="photo-mode-title" className="font-tactical font-bold uppercase tracking-[0.16em] text-sm sm:text-base text-white">
                {is3D ? 'Modo Foto 3D · Cámara Libre' : 'Modo Foto Táctico'}
              </h3>
              <p className="text-[11px] text-cyan-200/75">
                {is3D
                  ? 'Arrastra para orbitar 360°, Shift+arrastrar o WASD para desplazar, rueda para zoom'
                  : 'Encuadra, aplica filtros retro de campo y exporta una captura limpia sin HUD'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="bastion-cta-gold px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap shrink-0"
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
              className="bastion-btn px-3 py-1.5 text-xs font-semibold text-cyan-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <X className="h-4 w-4 text-cyan-300" />
              <span>Volver</span>
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
        {/* Live Photo Viewport */}
        <div className="border border-cyan-400/50 bg-[#020f14] overflow-hidden flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onContextMenu={(e) => e.preventDefault()}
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
                const minZoom = is3D ? 0.55 : 1;
                const maxZoom = is3D ? 2.6 : 3;
                setZoom(Number(Math.max(minZoom, Math.min(maxZoom, pinchRef.current.startZoom * ratio)).toFixed(2)));
              }
            }}
            onTouchEnd={() => {
              pinchRef.current = null;
            }}
            onWheel={handleWheel}
            className={`pixel-canvas block w-full max-h-[54vh] object-contain touch-none select-none ${
              is3D || zoom > 1.01 ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
            }`}
          />
        </div>

        {/* Controls Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* Zoom & 3D Camera Framing */}
          <div className="lg:col-span-5 bastion-subpanel p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-cyan-50">
                <ZoomIn className="h-3.5 w-3.5 text-cyan-300" />
                {is3D ? 'Distancia / Zoom 3D' : 'Zoom óptico'}
              </span>
              <span className="font-tabular font-bold text-orange-300">{zoom.toFixed(2)}x</span>
            </div>

            <input
              type="range"
              min={is3D ? 0.55 : 1}
              max={is3D ? 2.6 : 3}
              step={0.05}
              aria-label="Zoom del Modo Foto"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full h-1.5 bg-[#083344] accent-cyan-400 cursor-pointer"
            />

            {is3D ? (
              <div className="grid grid-cols-2 gap-2.5 pt-1 border-t border-cyan-400/20">
                <div>
                  <div className="flex items-center justify-between text-[11px] text-cyan-100 mb-1">
                    <span className="flex items-center gap-1">
                      <Compass className="h-3 w-3 text-emerald-400" />
                      Órbita
                    </span>
                    <span className="font-tabular text-cyan-200">
                      {Math.round((yaw * 180) / Math.PI)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-3.14}
                    max={3.14}
                    step={0.05}
                    aria-label="Órbita horizontal 3D"
                    value={yaw}
                    onChange={(e) => setYaw(Number(e.target.value))}
                    className="w-full h-1.5 bg-[#083344] accent-cyan-400 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px] text-cyan-100 mb-1">
                    <span>Altura / Pitch</span>
                    <span className="font-tabular text-cyan-200">
                      {Math.round((pitch * 180) / Math.PI)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.18}
                    max={1.42}
                    step={0.02}
                    aria-label="Ángulo vertical 3D"
                    value={pitch}
                    onChange={(e) => setPitch(Number(e.target.value))}
                    className="w-full h-1.5 bg-[#083344] accent-cyan-400 cursor-pointer"
                  />
                </div>
                <div className="col-span-2">
                  <div className="flex items-center justify-between text-[11px] text-cyan-100 mb-1">
                    <span>Lente (FOV)</span>
                    <span className="font-tabular text-orange-300">{fov}°</span>
                  </div>
                  <input
                    type="range"
                    min={24}
                    max={72}
                    step={1}
                    aria-label="Campo de visión FOV"
                    value={fov}
                    onChange={(e) => setFov(Number(e.target.value))}
                    className="w-full h-1.5 bg-[#083344] accent-orange-400 cursor-pointer"
                  />
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 text-[11px] text-cyan-200/70">
                <span>
                  {zoom > 1.01
                    ? 'Arrastra sobre la imagen para encuadrar'
                    : 'Sube el zoom para desplazar el encuadre'}
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1 border-t border-cyan-400/20">
              <button
                type="button"
                onClick={() => {
                  hapticsEngine.uiTap();
                  setShowGrid((g) => !g);
                }}
                className={`bastion-btn flex-1 px-2.5 py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  showGrid
                    ? 'bg-cyan-400/20 border-cyan-300 text-white'
                    : 'text-cyan-200/80'
                }`}
              >
                <Grid3X3 className="h-3.5 w-3.5" />
                <span>Cuadrícula</span>
              </button>
              <button
                type="button"
                onClick={handleResetView}
                className="bastion-btn flex-1 text-cyan-100 px-2.5 py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Centrar</span>
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="lg:col-span-7 bastion-subpanel p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-cyan-50">Filtros ópticos retro</span>
              <span className="text-[11px] text-orange-300/90 truncate">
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
                    className={`bastion-btn px-2.5 py-2 text-xs font-semibold text-left transition-colors whitespace-nowrap truncate ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-300 text-emerald-200'
                        : 'text-cyan-200/80'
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
    </div>
  );
}
