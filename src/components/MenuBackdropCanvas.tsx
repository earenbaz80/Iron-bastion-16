import { useEffect, useRef } from 'react';
import { drawPixelTank } from '../engine/pixelSprites';
import { onTankAssetsLoaded } from '../engine/tankAssets';
import { CamoId, ChassisType, SkinId, TurretType } from '../types/game';

interface PatrolTank {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bodyAngle: number;
  turretAngle: number;
  treadFrame: number;
  recoil: number;
  fireCooldown: number;
  chassis: ChassisType;
  turret: TurretType;
  camo: CamoId;
  skin: SkinId;
}

interface TracerBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface SparkDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export function MenuBackdropCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 640;
    const H = 360;
    canvas.width = W;
    canvas.height = H;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const tanks: PatrolTank[] = [
      {
        x: 110,
        y: 95,
        vx: 26,
        vy: 8,
        bodyAngle: 0.3,
        turretAngle: 0.45,
        treadFrame: 0,
        recoil: 0,
        fireCooldown: 1.4,
        chassis: 'assault',
        turret: 'precision',
        camo: 'olive',
        skin: 'standard',
      },
      {
        x: 520,
        y: 255,
        vx: -24,
        vy: -10,
        bodyAngle: -2.75,
        turretAngle: -2.6,
        treadFrame: 2,
        recoil: 0,
        fireCooldown: 2.2,
        chassis: 'heavy',
        turret: 'rotary',
        camo: 'cobalt',
        skin: 'obsidian_stealth',
      },
      {
        x: 460,
        y: 88,
        vx: -18,
        vy: 14,
        bodyAngle: 2.48,
        turretAngle: 2.8,
        treadFrame: 5,
        recoil: 0,
        fireCooldown: 1.9,
        chassis: 'scout',
        turret: 'precision',
        camo: 'arctic',
        skin: 'dune_camo',
      },
    ];

    const tracers: TracerBolt[] = [];
    const sparks: SparkDot[] = Array.from({ length: 28 }, (_, i) => ({
      x: ((i * 97) % W),
      y: ((i * 53) % H),
      vx: -8 - (i % 4) * 3,
      vy: 14 + (i % 5) * 4,
      life: 1,
      maxLife: 1,
      color: i % 3 === 0 ? '#F59E0B' : '#38BDF8',
      size: i % 4 === 0 ? 2 : 1,
    }));

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const renderFrame = (dt: number) => {
      elapsed += dt;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#070A10';
      ctx.fillRect(0, 0, W, H);

      // Subtle tactical 16-bit sector grid
      ctx.fillStyle = '#0D131E';
      for (let gx = 0; gx < W; gx += 32) {
        ctx.fillRect(gx, 0, 1, H);
      }
      for (let gy = 0; gy < H; gy += 32) {
        ctx.fillRect(0, gy, W, 1);
      }
      ctx.fillStyle = '#151F30';
      for (let gx = 0; gx < W; gx += 96) {
        for (let gy = 0; gy < H; gy += 96) {
          ctx.fillRect(gx - 2, gy, 5, 1);
          ctx.fillRect(gx, gy - 2, 1, 5);
        }
      }

      // Subtle sweeping atmospheric searchlights
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sweepA = Math.sin(elapsed * 0.35) * 0.38 - 0.15;
      const sweepB = Math.cos(elapsed * 0.28 + 1.1) * 0.34 + Math.PI + 0.15;
      const drawSearchlight = (ox: number, oy: number, angle: number, rgb: string) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(angle);
        const grad = ctx.createLinearGradient(0, 0, 420, 0);
        grad.addColorStop(0, `rgba(${rgb}, 0.13)`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(420, -95);
        ctx.lineTo(420, 95);
        ctx.lineTo(0, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      drawSearchlight(0, H * 0.52, sweepA, '245, 158, 11');
      drawSearchlight(W, H * 0.46, sweepB, '56, 189, 248');

      // Subtle pulsing radar wave from center
      const pulseR = ((elapsed * 64) % 340) + 18;
      const pulseAlpha = Math.max(0, 1 - pulseR / 358) * 0.1;
      ctx.strokeStyle = `rgba(56, 189, 248, ${pulseAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, pulseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Ambient drifting particles with subtle glow
      for (const sp of sparks) {
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        if (sp.x < 0) sp.x += W;
        if (sp.y > H) {
          sp.y -= H;
          sp.x = (sp.x + 83) % W;
        }
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
        if (sp.size >= 2) {
          ctx.globalAlpha = 0.16;
          ctx.fillRect(Math.round(sp.x) - 1, Math.round(sp.y) - 1, sp.size + 2, sp.size + 2);
        }
      }
      ctx.globalAlpha = 1;

      // Update & draw patrolling tanks
      for (let i = 0; i < tanks.length; i++) {
        const t = tanks[i];
        if (dt > 0) {
          t.x += t.vx * dt;
          t.y += t.vy * dt;
          if (t.x < 44 || t.x > W - 44) {
            t.vx = -t.vx;
            t.x = Math.max(44, Math.min(W - 44, t.x));
          }
          if (t.y < 44 || t.y > H - 44) {
            t.vy = -t.vy;
            t.y = Math.max(44, Math.min(H - 44, t.y));
          }
          t.bodyAngle = Math.atan2(t.vy, t.vx);
          t.turretAngle = t.bodyAngle + Math.sin(elapsed * 0.9 + i * 2.1) * 0.6;
          t.treadFrame += dt * 8;
          t.recoil = Math.max(0, t.recoil - dt * 10);
          t.fireCooldown -= dt;
          if (t.fireCooldown <= 0) {
            t.fireCooldown = 1.8 + ((i * 0.7) % 1.4);
            t.recoil = 3;
            const speed = 210;
            tracers.push({
              x: t.x + Math.cos(t.turretAngle) * 18,
              y: t.y + Math.sin(t.turretAngle) * 18,
              vx: Math.cos(t.turretAngle) * speed,
              vy: Math.sin(t.turretAngle) * speed,
              life: 1.5,
              color: i === 1 ? '#38BDF8' : '#FBBF24',
            });
          }
        }

        // Headlight cone per patrol tank
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(t.x, t.y);
        ctx.rotate(t.turretAngle);
        const coneGrad = ctx.createLinearGradient(8, 0, 110, 0);
        coneGrad.addColorStop(0, i === 1 ? 'rgba(56, 189, 248, 0.2)' : 'rgba(253, 224, 71, 0.18)');
        coneGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(8, -5);
        ctx.lineTo(110, -28);
        ctx.lineTo(110, 28);
        ctx.lineTo(8, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        drawPixelTank(
          ctx,
          Math.round(t.x),
          Math.round(t.y),
          0,
          t.bodyAngle,
          t.turretAngle,
          t.treadFrame,
          t.recoil,
          { chassis: t.chassis, turret: t.turret, camo: t.camo, skin: t.skin },
          { scale: 1.35 }
        );
      }

      // Draw tracer rounds with bright trailing glow
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = tracers.length - 1; i >= 0; i--) {
        const b = tracers[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        const bx = Math.round(b.x);
        const by = Math.round(b.y);
        const tailGrad = ctx.createLinearGradient(bx, by, bx - b.vx * 0.06, by - b.vy * 0.06);
        tailGrad.addColorStop(0, b.color);
        tailGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = tailGrad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx - b.vx * 0.06, by - b.vy * 0.06);
        ctx.stroke();

        ctx.fillStyle = b.color;
        ctx.fillRect(bx - 2, by - 2, 4, 4);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx - 1, by - 1, 2, 2);
        if (b.life <= 0 || b.x < 0 || b.x > W || b.y < 0 || b.y > H) {
          tracers.splice(i, 1);
        }
      }
      ctx.restore();
    };

    const unsubAssets = onTankAssetsLoaded(() => {
      renderFrame(0);
    });

    if (reducedMotion) {
      renderFrame(0);
      return () => {
        unsubAssets();
      };
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      renderFrame(dt);
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      unsubAssets();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        className="pixel-canvas w-full h-full object-cover opacity-50"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#090C11]/75 via-[#090C11]/58 to-[#090C11]/90" />
    </div>
  );
}
