import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../data/constants';
import { BiomeId } from '../types/game';

interface BiomeGrade {
  tintColor: string;
  tintMode: GlobalCompositeOperation;
  tintAlpha: number;
  shadowColor: string;
  shadowAlpha: number;
  vignetteAlpha: number;
}

const BIOME_GRADES: Record<BiomeId, BiomeGrade> = {
  asphalt: {
    tintColor: '#38BDF8',
    tintMode: 'soft-light',
    tintAlpha: 0.14,
    shadowColor: '#0B1324',
    shadowAlpha: 0.14,
    vignetteAlpha: 0.36,
  },
  desert: {
    tintColor: '#F59E0B',
    tintMode: 'soft-light',
    tintAlpha: 0.18,
    shadowColor: '#2B1608',
    shadowAlpha: 0.14,
    vignetteAlpha: 0.34,
  },
  highway: {
    tintColor: '#FBBF24',
    tintMode: 'soft-light',
    tintAlpha: 0.14,
    shadowColor: '#26180B',
    shadowAlpha: 0.12,
    vignetteAlpha: 0.33,
  },
  forest: {
    tintColor: '#4ADE80',
    tintMode: 'soft-light',
    tintAlpha: 0.15,
    shadowColor: '#071D0B',
    shadowAlpha: 0.14,
    vignetteAlpha: 0.34,
  },
  foundry: {
    tintColor: '#F97316',
    tintMode: 'soft-light',
    tintAlpha: 0.22,
    shadowColor: '#1F0806',
    shadowAlpha: 0.16,
    vignetteAlpha: 0.42,
  },
  citadel: {
    tintColor: '#6366F1',
    tintMode: 'soft-light',
    tintAlpha: 0.2,
    shadowColor: '#09091F',
    shadowAlpha: 0.16,
    vignetteAlpha: 0.4,
  },
  coast: {
    tintColor: '#22D3EE',
    tintMode: 'soft-light',
    tintAlpha: 0.15,
    shadowColor: '#082F49',
    shadowAlpha: 0.12,
    vignetteAlpha: 0.3,
  },
  glacier: {
    tintColor: '#BAE6FD',
    tintMode: 'soft-light',
    tintAlpha: 0.16,
    shadowColor: '#0C2D48',
    shadowAlpha: 0.13,
    vignetteAlpha: 0.32,
  },
  volcano: {
    tintColor: '#FB923C',
    tintMode: 'soft-light',
    tintAlpha: 0.24,
    shadowColor: '#240604',
    shadowAlpha: 0.2,
    vignetteAlpha: 0.44,
  },
};

export class PostProcessor {
  private sceneCanvas: HTMLCanvasElement;
  private sceneCtx: CanvasRenderingContext2D;

  private chRedCanvas: HTMLCanvasElement;
  private chRedCtx: CanvasRenderingContext2D;
  private chGreenCanvas: HTMLCanvasElement;
  private chGreenCtx: CanvasRenderingContext2D;
  private chBlueCanvas: HTMLCanvasElement;
  private chBlueCtx: CanvasRenderingContext2D;

  private vignetteCanvas: HTMLCanvasElement;
  private bufW = CANVAS_WIDTH;
  private bufH = CANVAS_HEIGHT;

  private shakeTrauma = 0; // 0..1
  private kickX = 0;
  private kickY = 0;
  private chromaticPower = 0; // 0..1
  private impactFlash = 0; // 0..1
  private flashColor = '#FEF08A';
  private whiteFlashLife = 0;
  private whiteFlashDuration = 0.22;
  private whiteFlashPeak = 0;
  private bulletTime = 0; // 0..1
  private elapsed = 0;

  constructor() {
    this.sceneCanvas = this.makeBuffer(this.bufW, this.bufH);
    this.sceneCtx = this.getCtx(this.sceneCanvas);

    this.chRedCanvas = this.makeBuffer(this.bufW, this.bufH);
    this.chRedCtx = this.getCtx(this.chRedCanvas);

    this.chGreenCanvas = this.makeBuffer(this.bufW, this.bufH);
    this.chGreenCtx = this.getCtx(this.chGreenCanvas);

    this.chBlueCanvas = this.makeBuffer(this.bufW, this.bufH);
    this.chBlueCtx = this.getCtx(this.chBlueCanvas);

    this.vignetteCanvas = this.buildVignetteBuffer();
  }

  private makeBuffer(w: number, h: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  private getCtx(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to create offscreen post-processing context');
    ctx.imageSmoothingEnabled = false;
    return ctx;
  }

  private buildVignetteBuffer(): HTMLCanvasElement {
    const c = this.makeBuffer(this.bufW, this.bufH);
    const ctx = this.getCtx(c);
    const minD = Math.min(this.bufW, this.bufH);
    const maxD = Math.max(this.bufW, this.bufH);
    const grad = ctx.createRadialGradient(
      this.bufW / 2,
      this.bufH / 2,
      minD * 0.36,
      this.bufW / 2,
      this.bufH / 2,
      maxD * 0.65
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(0.7, 'rgba(5, 7, 12, 0.24)');
    grad.addColorStop(1, 'rgba(2, 4, 8, 0.72)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.bufW, this.bufH);
    return c;
  }

  public setDimensions(width: number, height: number): void {
    if (this.bufW === width && this.bufH === height) return;
    this.bufW = width;
    this.bufH = height;
    for (const c of [this.sceneCanvas, this.chRedCanvas, this.chGreenCanvas, this.chBlueCanvas]) {
      c.width = width;
      c.height = height;
    }
    this.sceneCtx.imageSmoothingEnabled = false;
    this.chRedCtx.imageSmoothingEnabled = false;
    this.chGreenCtx.imageSmoothingEnabled = false;
    this.chBlueCtx.imageSmoothingEnabled = false;
    this.vignetteCanvas = this.buildVignetteBuffer();
  }

  public getSceneContext(): CanvasRenderingContext2D {
    this.sceneCtx.imageSmoothingEnabled = false;
    return this.sceneCtx;
  }

  public getSceneCanvas(): HTMLCanvasElement {
    return this.sceneCanvas;
  }

  public reset(): void {
    this.shakeTrauma = 0;
    this.kickX = 0;
    this.kickY = 0;
    this.chromaticPower = 0;
    this.impactFlash = 0;
    this.whiteFlashLife = 0;
    this.whiteFlashPeak = 0;
    this.whiteFlashDuration = 0.22;
    this.bulletTime = 0;
  }

  public triggerShot(
    _isBoss: boolean,
    _isPrecision: boolean,
    _angle?: number,
    _options?: { isHeavy?: boolean; distanceFactor?: number }
  ): void {
    // Gunfire uses barrel recoil, muzzle flash, and shell casings instead of camera shake
    // so rapid or precision firing never jitters the viewport.
  }

  public triggerImpact(
    severity: 'light' | 'medium' | 'heavy' | 'explosion' | 'boss',
    dirX = 0,
    dirY = 0
  ): void {
    const norm = Math.hypot(dirX, dirY) || 1;
    const nx = dirX !== 0 || dirY !== 0 ? dirX / norm : 0;
    const ny = dirX !== 0 || dirY !== 0 ? dirY / norm : 0;

    if (severity === 'light') {
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.06);
      this.chromaticPower = Math.min(1, Math.max(this.chromaticPower, 0.08));
    } else if (severity === 'medium') {
      this.shakeTrauma = Math.min(1, Math.max(this.shakeTrauma, 0.32) + 0.14);
      this.chromaticPower = Math.min(1, Math.max(this.chromaticPower, 0.38));
      this.impactFlash = Math.max(this.impactFlash, 0.16);
      this.flashColor = '#FDE047';
      this.kickX = Math.max(-14, Math.min(14, this.kickX + nx * 4.5));
      this.kickY = Math.max(-14, Math.min(14, this.kickY + ny * 4.5));
    } else if (severity === 'heavy') {
      this.shakeTrauma = Math.min(1, Math.max(this.shakeTrauma, 0.56) + 0.16);
      this.chromaticPower = Math.min(1, Math.max(this.chromaticPower, 0.56));
      this.impactFlash = Math.max(this.impactFlash, 0.24);
      this.flashColor = '#FACC15';
      this.kickX = Math.max(-16, Math.min(16, this.kickX + nx * 7.5));
      this.kickY = Math.max(-16, Math.min(16, this.kickY + ny * 7.5));
    } else if (severity === 'explosion') {
      this.shakeTrauma = Math.min(1, Math.max(this.shakeTrauma, 0.8) + 0.16);
      this.chromaticPower = Math.min(1, Math.max(this.chromaticPower, 0.8));
      this.impactFlash = Math.max(this.impactFlash, 0.36);
      this.flashColor = '#FB923C';
      this.kickX = Math.max(-18, Math.min(18, this.kickX + (nx || (Math.random() - 0.5) * 2) * 10));
      this.kickY = Math.max(-18, Math.min(18, this.kickY + (ny || (Math.random() - 0.5) * 2) * 10));
    } else {
      // boss / heavy airstrike explosion
      this.shakeTrauma = 1.0;
      this.chromaticPower = 1.0;
      this.impactFlash = 0.65;
      this.flashColor = '#FEF08A';
      this.kickX = (Math.random() - 0.5) * 22;
      this.kickY = (Math.random() - 0.5) * 22;
    }
  }

  public triggerLanding(): void {
    this.shakeTrauma = Math.min(1, Math.max(this.shakeTrauma, 0.24));
    this.kickY = Math.min(12, this.kickY + 3.5);
  }

  public triggerWhiteFlash(intensity = 0.72, duration = 0.22): void {
    const clampedPeak = Math.min(0.95, Math.max(0.1, intensity));
    if (this.whiteFlashLife <= 0 || clampedPeak >= this.whiteFlashPeak) {
      this.whiteFlashPeak = clampedPeak;
      this.whiteFlashDuration = duration;
      this.whiteFlashLife = duration;
    } else {
      this.whiteFlashLife = Math.max(this.whiteFlashLife, duration * 0.8);
    }
  }

  public setBulletTime(power: number): void {
    this.bulletTime = Math.max(0, Math.min(1, power));
  }

  public update(dt: number): void {
    this.elapsed += dt;
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 1.85);
    const kickDecay = Math.exp(-11 * dt);
    this.kickX *= kickDecay;
    this.kickY *= kickDecay;
    if (Math.abs(this.kickX) < 0.08) this.kickX = 0;
    if (Math.abs(this.kickY) < 0.08) this.kickY = 0;
    this.chromaticPower = Math.max(0, this.chromaticPower - dt * 2.6);
    this.impactFlash = Math.max(0, this.impactFlash - dt * 4.5);
    if (this.whiteFlashLife > 0) {
      this.whiteFlashLife = Math.max(0, this.whiteFlashLife - dt);
      if (this.whiteFlashLife === 0) {
        this.whiteFlashPeak = 0;
        this.whiteFlashDuration = 0.22;
      }
    }
  }

  public composite(
    targetCtx: CanvasRenderingContext2D,
    biome: BiomeId,
    options: {
      enabled: boolean;
      lowHpRatio: number;
      camera?: {
        srcX: number;
        srcY: number;
        srcW: number;
        srcH: number;
        dstW: number;
        dstH: number;
      };
    }
  ): void {
    targetCtx.imageSmoothingEnabled = false;

    const cam = options.camera ?? {
      srcX: 0,
      srcY: 0,
      srcW: this.bufW,
      srcH: this.bufH,
      dstW: this.bufW,
      dstH: this.bufH,
    };
    const sx = Math.round(cam.srcX);
    const sy = Math.round(cam.srcY);
    const sw = Math.round(cam.srcW);
    const sh = Math.round(cam.srcH);
    const dw = Math.round(cam.dstW);
    const dh = Math.round(cam.dstH);

    // Non-linear trauma curve + directional recoil kick + subtle rotational tilt for weighty impacts
    const traumaCurve = Math.pow(this.shakeTrauma, 1.65);
    const shakeMag = traumaCurve * 26;
    const jitterX =
      shakeMag > 0.2
        ? (Math.sin(this.elapsed * 94) * 0.55 + (Math.random() - 0.5) * 0.9) * shakeMag
        : 0;
    const jitterY =
      shakeMag > 0.2
        ? (Math.cos(this.elapsed * 83) * 0.55 + (Math.random() - 0.5) * 0.9) * shakeMag
        : 0;
    const shakeX = Math.round(this.kickX + jitterX);
    const shakeY = Math.round(this.kickY + jitterY);
    const shakeAngle =
      traumaCurve > 0.04
        ? (Math.sin(this.elapsed * 117) * 0.5 + (Math.random() - 0.5) * 0.5) * traumaCurve * 0.024
        : 0;
    const isShaking = shakeX !== 0 || shakeY !== 0 || shakeAngle !== 0;
    const overscan = isShaking
      ? 1 + Math.min(0.06, (Math.abs(shakeX) * 2.2) / Math.max(1, dw) + (Math.abs(shakeY) * 2.2) / Math.max(1, dh) + Math.abs(shakeAngle) * 1.3)
      : 1;

    targetCtx.save();
    targetCtx.fillStyle = '#05070B';
    targetCtx.fillRect(0, 0, dw, dh);

    const drawShakenLayer = (source: HTMLCanvasElement, ox: number, oy: number) => {
      if (!isShaking && ox === 0 && oy === 0) {
        targetCtx.drawImage(source, sx, sy, sw, sh, 0, 0, dw, dh);
        return;
      }
      targetCtx.save();
      targetCtx.translate(dw / 2 + shakeX + ox, dh / 2 + shakeY + oy);
      if (shakeAngle !== 0) targetCtx.rotate(shakeAngle);
      if (overscan !== 1) targetCtx.scale(overscan, overscan);
      targetCtx.drawImage(source, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
      targetCtx.restore();
    };

    if (!options.enabled) {
      drawShakenLayer(this.sceneCanvas, 0, 0);
      this.renderBulletTimeOverlay(targetCtx, dw, dh);
      this.renderWhiteFlash(targetCtx, dw, dh);
      targetCtx.restore();
      return;
    }

    // 1. Chromatic Aberration (RGB split when impacts/explosions occur, bullet time, or critical low HP)
    const dangerPulse =
      options.lowHpRatio > 0 && options.lowHpRatio <= 0.3
        ? (0.5 + 0.5 * Math.sin(this.elapsed * 9)) * 0.22
        : 0;
    const activeChroma = Math.max(this.chromaticPower, dangerPulse, this.bulletTime * 0.45);
    const rgbShift = Math.round(activeChroma * 6);

    if (rgbShift >= 1) {
      this.blitChannel(this.chRedCtx, '#FF0000');
      this.blitChannel(this.chGreenCtx, '#00FF00');
      this.blitChannel(this.chBlueCtx, '#0000FF');

      targetCtx.globalCompositeOperation = 'lighter';
      drawShakenLayer(this.chRedCanvas, -rgbShift, 0);
      drawShakenLayer(this.chGreenCanvas, 0, 0);
      drawShakenLayer(this.chBlueCanvas, rgbShift, -Math.round(rgbShift * 0.35));
      targetCtx.globalCompositeOperation = 'source-over';
    } else {
      drawShakenLayer(this.sceneCanvas, 0, 0);
    }

    // 2. Biome Color Grading Pass (shadow crush + directional tint + contrast punch)
    const grade = BIOME_GRADES[biome];
    targetCtx.globalCompositeOperation = 'multiply';
    targetCtx.globalAlpha = grade.shadowAlpha;
    targetCtx.fillStyle = grade.shadowColor;
    targetCtx.fillRect(0, 0, dw, dh);

    targetCtx.globalCompositeOperation = grade.tintMode;
    targetCtx.globalAlpha = grade.tintAlpha;
    targetCtx.fillStyle = grade.tintColor;
    targetCtx.fillRect(0, 0, dw, dh);

    // Subtle 16-bit contrast & highlight lift
    targetCtx.globalCompositeOperation = 'overlay';
    targetCtx.globalAlpha = 0.08;
    targetCtx.fillStyle = '#E2E8F0';
    targetCtx.fillRect(0, 0, dw, dh);

    // 3. Vignette Depth Framing
    targetCtx.globalCompositeOperation = 'source-over';
    targetCtx.globalAlpha = grade.vignetteAlpha;
    targetCtx.drawImage(this.vignetteCanvas, 0, 0, dw, dh);

    // 4. Low-HP Critical Crimson Edge Pulse
    if (options.lowHpRatio > 0 && options.lowHpRatio <= 0.32) {
      const pulseAlpha = (0.14 + 0.14 * Math.sin(this.elapsed * 8)) * (1 - options.lowHpRatio);
      targetCtx.globalAlpha = Math.min(0.32, pulseAlpha);
      targetCtx.strokeStyle = '#EF4444';
      targetCtx.lineWidth = 14;
      targetCtx.strokeRect(0, 0, dw, dh);
    }

    // 5. Explosion / Impact Exposure Flash
    if (this.impactFlash > 0.01) {
      targetCtx.globalCompositeOperation = 'screen';
      targetCtx.globalAlpha = this.impactFlash;
      targetCtx.fillStyle = this.flashColor;
      targetCtx.fillRect(0, 0, dw, dh);
    }

    // 6. Bullet-Time Dramatic Focus Overlay
    this.renderBulletTimeOverlay(targetCtx, dw, dh);

    // 7. Momentary Full-Screen White Flash (Critical Player Damage / Boss Destruction)
    this.renderWhiteFlash(targetCtx, dw, dh);

    targetCtx.restore();
  }

  private renderBulletTimeOverlay(targetCtx: CanvasRenderingContext2D, dw: number, dh: number): void {
    if (this.bulletTime <= 0.01) return;
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'source-over';
    targetCtx.globalAlpha = this.bulletTime * 0.22;
    targetCtx.fillStyle = '#0F172A';
    targetCtx.fillRect(0, 0, dw, dh);

    targetCtx.globalAlpha = this.bulletTime * 0.32;
    targetCtx.drawImage(this.vignetteCanvas, 0, 0, dw, dh);

    targetCtx.globalAlpha = this.bulletTime * 0.35;
    targetCtx.strokeStyle = '#38BDF8';
    targetCtx.lineWidth = 4;
    targetCtx.strokeRect(2, 2, dw - 4, dh - 4);
    targetCtx.restore();
  }

  private renderWhiteFlash(targetCtx: CanvasRenderingContext2D, dw: number, dh: number): void {
    if (this.whiteFlashLife <= 0 || this.whiteFlashPeak <= 0) return;
    const t = Math.max(0, Math.min(1, this.whiteFlashLife / Math.max(0.01, this.whiteFlashDuration)));
    const alpha = this.whiteFlashPeak * t * t;
    if (alpha <= 0.01) return;
    targetCtx.globalCompositeOperation = 'source-over';
    targetCtx.globalAlpha = alpha;
    targetCtx.fillStyle = '#FFFFFF';
    targetCtx.fillRect(0, 0, dw, dh);
  }

  private blitChannel(chCtx: CanvasRenderingContext2D, maskColor: string): void {
    chCtx.globalCompositeOperation = 'source-over';
    chCtx.clearRect(0, 0, this.bufW, this.bufH);
    chCtx.drawImage(this.sceneCanvas, 0, 0);
    chCtx.globalCompositeOperation = 'multiply';
    chCtx.fillStyle = maskColor;
    chCtx.fillRect(0, 0, this.bufW, this.bufH);
    chCtx.globalCompositeOperation = 'source-over';
  }
}
