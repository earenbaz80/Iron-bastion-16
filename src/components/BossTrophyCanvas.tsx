import { useEffect, useRef, useState } from 'react';
import { BIOME_THEMES } from '../data/constants';
import { drawBossDreadnought } from '../engine/pixelSprites';
import { onTankAssetsLoaded } from '../engine/tankAssets';
import { BiomeId, BossTrophyId } from '../types/game';

interface BossTrophyCanvasProps {
  bossVariant: BossTrophyId;
  biome: BiomeId;
  accentColor: string;
  unlocked: boolean;
  spinning?: boolean;
  width?: number;
  height?: number;
}

export function BossTrophyCanvas({
  bossVariant,
  biome,
  accentColor,
  unlocked,
  spinning = true,
  width = 184,
  height = 136,
}: BossTrophyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [assetsTick, setAssetsTick] = useState(0);

  useEffect(() => {
    return onTankAssetsLoaded(() => {
      setAssetsTick((n) => n + 1);
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const shouldAnimate = unlocked && spinning && !prefersReducedMotion;

    let raf = 0;
    let t = 0;
    let last = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (shouldAnimate) t += dt;

      const theme = BIOME_THEMES[biome];
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, width, height);

      // Background bay matching biome atmosphere
      ctx.fillStyle = unlocked ? theme.abyssBg : '#070A10';
      ctx.fillRect(0, 0, width, height);

      // Subtle tactical grid
      ctx.fillStyle = unlocked ? 'rgba(148, 163, 184, 0.08)' : 'rgba(51, 65, 85, 0.1)';
      for (let gx = 0; gx < width; gx += 16) {
        ctx.fillRect(gx, 0, 1, height);
      }
      for (let gy = 0; gy < height; gy += 16) {
        ctx.fillRect(0, gy, width, 1);
      }

      // Stepped trophy pedestal pad
      const padW = Math.round(width * 0.78);
      const padH = Math.round(height * 0.72);
      const px = Math.round((width - padW) / 2);
      const py = Math.round((height - padH) / 2);

      ctx.fillStyle = unlocked ? theme.floorA : '#0D131D';
      ctx.fillRect(px, py, padW, padH);

      ctx.fillStyle = unlocked ? theme.elevatedSide : '#161F2E';
      ctx.fillRect(px, py + padH - 4, padW, 4);

      ctx.fillStyle = unlocked ? accentColor : '#334155';
      ctx.fillRect(px, py, padW, 2);
      ctx.fillRect(px + 3, py + 3, 8, 2);
      ctx.fillRect(px + padW - 11, py + 3, 8, 2);
      ctx.fillRect(px + 3, py + padH - 7, 8, 2);
      ctx.fillRect(px + padW - 11, py + padH - 7, 8, 2);

      // Turntable ring pixel markers
      const cx = Math.round(width / 2);
      const cy = Math.round(height / 2 + 2);
      ctx.strokeStyle = unlocked ? `${accentColor}55` : 'rgba(71, 85, 105, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.stroke();

      // Ambient pixel embers / biome particles behind boss when unlocked
      if (unlocked) {
        for (let i = 0; i < 6; i++) {
          const phase = t * 1.4 + i * 1.15;
          const sx = Math.round(cx + Math.cos(phase + i) * (36 + (i % 3) * 10));
          const sy = Math.round(cy - ((phase * 14) % 42) + 18);
          ctx.fillStyle = i % 2 === 0 ? accentColor : theme.crateColor;
          ctx.globalAlpha = 0.45;
          ctx.fillRect(sx, sy, 2, 2);
        }
        ctx.globalAlpha = 1;
      }

      const bodyAngle = shouldAnimate ? -0.45 + t * 0.45 : -0.45;
      const turretAngle = shouldAnimate
        ? bodyAngle + Math.sin(t * 1.5) * 0.45
        : -0.25;
      const treadFrame = shouldAnimate ? t * 4 : 0;
      const hoverZ = shouldAnimate ? Math.max(0, Math.sin(t * 2.2) * 1.6) : 0;

      drawBossDreadnought(
        ctx,
        cx,
        cy,
        hoverZ,
        bodyAngle,
        turretAngle,
        treadFrame,
        0,
        false,
        {
          scale: 1.85,
          bossVariant,
          silhouette: !unlocked,
        }
      );

      if (!unlocked) {
        // Subtle classified label overlay
        ctx.fillStyle = 'rgba(7, 10, 16, 0.72)';
        ctx.fillRect(cx - 46, cy - 10, 92, 20);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 46, cy - 10, 92, 20);
        ctx.fillStyle = '#94A3B8';
        ctx.font = 'bold 9px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('CLASIFICADO', cx, cy + 1);
      }

      if (shouldAnimate) {
        raf = requestAnimationFrame(drawFrame);
      }
    };

    raf = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(raf);
  }, [bossVariant, biome, accentColor, unlocked, spinning, width, height, assetsTick]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      aria-label={
        unlocked
          ? `Modelo pixelado del jefe ${bossVariant}`
          : `Silueta clasificada del jefe ${bossVariant}`
      }
      className="pixel-canvas block w-full h-auto border border-slate-700/80 bg-[#070A10]"
    />
  );
}
