import { useEffect, useRef, useState } from 'react';
import { drawPixelTank } from '../engine/pixelSprites';
import { onTankAssetsLoaded } from '../engine/tankAssets';
import { CamoId, ChassisType, DecalId, SkinId, TurretType } from '../types/game';

interface TankPreviewCanvasProps {
  chassis: ChassisType;
  turret: TurretType;
  camo: CamoId;
  skin: SkinId;
  decal?: DecalId;
  badgeColor?: string;
  width?: number;
  height?: number;
  scale?: number;
  animate?: boolean;
}

export function TankPreviewCanvas({
  chassis,
  turret,
  camo,
  skin,
  decal = 'none',
  badgeColor,
  width = 160,
  height = 110,
  scale = 2.6,
  animate = true,
}: TankPreviewCanvasProps) {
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

    let raf = 0;
    let t = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (animate) t += dt;

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, width, height);

      // Detailed 16-bit hangar bay deck with hazard trim & spotlight
      ctx.fillStyle = '#0A0E15';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#121926';
      for (let gx = 0; gx < width; gx += 16) {
        ctx.fillRect(gx, 0, 1, height);
      }
      for (let gy = 0; gy < height; gy += 16) {
        ctx.fillRect(0, gy, width, 1);
      }
      // Hangar turntable pad
      const padW = Math.round(width * 0.72);
      const padH = Math.round(height * 0.68);
      const px = Math.round((width - padW) / 2);
      const py = Math.round((height - padH) / 2);
      ctx.fillStyle = '#161F2E';
      ctx.fillRect(px, py, padW, padH);
      ctx.fillStyle = '#253247';
      ctx.fillRect(px, py, padW, 2);
      ctx.fillRect(px, py + padH - 2, padW, 2);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(px + 2, py + 2, 6, 2);
      ctx.fillRect(px + padW - 8, py + 2, 6, 2);
      ctx.fillRect(px + 2, py + padH - 4, 6, 2);
      ctx.fillRect(px + padW - 8, py + padH - 4, 6, 2);

      const treadFrame = animate ? t * 6 : 0;
      const turretAngle = animate ? Math.sin(t * 1.4) * 0.55 - 0.15 : -0.25;
      const bodyBob = animate ? Math.sin(t * 2.2) * 1.5 : 0;

      drawPixelTank(
        ctx,
        Math.round(width / 2),
        Math.round(height / 2 + 2),
        Math.max(0, bodyBob),
        -0.18,
        turretAngle,
        treadFrame,
        0,
        { chassis, turret, camo, skin, decal },
        { scale, playerBadgeColor: badgeColor }
      );

      if (animate) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [chassis, turret, camo, skin, badgeColor, width, height, scale, animate, assetsTick]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="pixel-canvas block border border-slate-700/80 bg-[#0A0E15]"
    />
  );
}
