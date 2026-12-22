export type HapticEvent =
  | 'ui_tap'
  | 'shot_rotary'
  | 'shot_precision'
  | 'shot_boss'
  | 'jump'
  | 'land'
  | 'pickup'
  | 'ricochet'
  | 'light_hit'
  | 'heavy_impact'
  | 'tank_explosion'
  | 'boss_explosion'
  | 'revive';

interface RumbleSpec {
  duration: number;
  weak: number;
  strong: number;
  vibratePattern?: number | number[];
  priority: number;
}

const RUMBLE_PROFILES: Record<HapticEvent, RumbleSpec> = {
  ui_tap: { duration: 16, weak: 0.14, strong: 0.04, vibratePattern: 8, priority: 0 },
  shot_rotary: { duration: 42, weak: 0.22, strong: 0.12, vibratePattern: 10, priority: 1 },
  shot_precision: { duration: 85, weak: 0.42, strong: 0.55, vibratePattern: 18, priority: 2 },
  shot_boss: { duration: 110, weak: 0.45, strong: 0.65, vibratePattern: 22, priority: 2 },
  jump: { duration: 60, weak: 0.3, strong: 0.18, vibratePattern: 14, priority: 1 },
  land: { duration: 70, weak: 0.15, strong: 0.48, vibratePattern: 16, priority: 2 },
  pickup: { duration: 75, weak: 0.35, strong: 0.2, vibratePattern: [12, 18, 16], priority: 2 },
  ricochet: { duration: 45, weak: 0.32, strong: 0.1, vibratePattern: 10, priority: 1 },
  light_hit: { duration: 75, weak: 0.3, strong: 0.35, vibratePattern: 16, priority: 2 },
  heavy_impact: { duration: 170, weak: 0.62, strong: 0.85, vibratePattern: [24, 16, 38], priority: 3 },
  tank_explosion: { duration: 280, weak: 0.78, strong: 0.96, vibratePattern: [42, 20, 68], priority: 4 },
  boss_explosion: { duration: 520, weak: 1.0, strong: 1.0, vibratePattern: [80, 30, 120, 35, 90], priority: 5 },
  revive: { duration: 180, weak: 0.45, strong: 0.5, vibratePattern: [20, 20, 35], priority: 3 },
};

interface LegacyHapticActuator {
  pulse?: (value: number, duration: number) => Promise<boolean>;
}

interface ExtendedGamepad extends Omit<Gamepad, 'hapticActuators'> {
  hapticActuators?: readonly LegacyHapticActuator[];
}

class HapticsEngine {
  private enabled = true;
  private lastRumbleAt = new Map<number, { time: number; priority: number }>();
  private lastGlobalVibrateAt = 0;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopAll();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public stopAll(): void {
    if (typeof navigator === 'undefined') return;
    try {
      navigator.vibrate?.(0);
    } catch {
      // ignore unsupported vibrate cancellation
    }
    const gps = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of gps) {
      if (!gp) continue;
      try {
        gp.vibrationActuator?.reset?.().catch(() => {});
      } catch {
        // ignore
      }
    }
  }

  /**
   * Triggers tactile feedback on a specific gamepad (if gamepadIndex >= 0) or
   * broadcasts to all connected gamepads + device vibrator (when gamepadIndex === null).
   */
  public trigger(event: HapticEvent, gamepadIndex: number | null = null): void {
    if (!this.enabled || typeof navigator === 'undefined') return;

    const spec = RUMBLE_PROFILES[event];
    const now = performance.now();

    // Device / Mobile haptic vibration
    if (spec.vibratePattern && typeof navigator.vibrate === 'function') {
      if (now - this.lastGlobalVibrateAt >= (spec.priority >= 3 ? 25 : 55)) {
        this.lastGlobalVibrateAt = now;
        try {
          navigator.vibrate(spec.vibratePattern);
        } catch {
          // ignore browser gesture restrictions
        }
      }
    }

    // Gamepad API Dual-Rumble
    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < gamepads.length; i++) {
      if (gamepadIndex !== null && i !== gamepadIndex) continue;
      const gp = gamepads[i] as ExtendedGamepad | null;
      if (!gp) continue;

      const prev = this.lastRumbleAt.get(i);
      const minGap = spec.priority >= 4 ? 20 : 45;
      if (prev && now - prev.time < minGap && spec.priority <= prev.priority) {
        continue;
      }
      this.lastRumbleAt.set(i, { time: now, priority: spec.priority });

      const actuator = gp.vibrationActuator;
      if (actuator && typeof actuator.playEffect === 'function') {
        actuator
          .playEffect('dual-rumble', {
            startDelay: 0,
            duration: spec.duration,
            weakMagnitude: spec.weak,
            strongMagnitude: spec.strong,
          })
          .catch(() => {});
      } else if (gp.hapticActuators && gp.hapticActuators[0]?.pulse) {
        gp.hapticActuators[0].pulse(Math.max(spec.weak, spec.strong), spec.duration).catch(() => {});
      }
    }
  }

  public uiTap(): void {
    this.trigger('ui_tap', null);
  }
}

export const hapticsEngine = new HapticsEngine();
