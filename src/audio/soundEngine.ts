export type MusicState = 'stopped' | 'menu' | 'combat' | 'low_hp' | 'boss';

export type ShotSoundKind = 'precision' | 'rotary' | 'boss' | 'laser' | 'plasma';

export type HighEnergyImpactKind = 'kinetic_heavy' | 'plasma_crit' | 'shield_overload';

export type ChiptuneSfxKind =
  | 'laser_cannon'
  | 'laser_heavy'
  | 'high_energy_kinetic'
  | 'high_energy_plasma'
  | 'high_energy_shield';

export interface ChiptuneToneLayer {
  freq: number;
  slideToFreq?: number;
  duration: number;
  delaySec?: number;
  type: OscillatorType;
  volume: number;
  detuneCents?: number;
}

export interface ChiptuneNoiseLayer {
  duration: number;
  delaySec?: number;
  filterFreq: number;
  filterSlideToFreq?: number;
  volume: number;
  highpass?: boolean;
}

export interface ChiptuneSfxPreset {
  id: ChiptuneSfxKind;
  label: string;
  category: 'laser' | 'impact';
  tones: readonly ChiptuneToneLayer[];
  noises: readonly ChiptuneNoiseLayer[];
}

export const CHIPTUNE_SFX_PRESETS: Record<ChiptuneSfxKind, ChiptuneSfxPreset> = {
  laser_cannon: {
    id: 'laser_cannon',
    label: 'Cañón Láser 16-Bit',
    category: 'laser',
    tones: [
      // Rapid pre-fire capacitor chirp
      { freq: 659.25, slideToFreq: 1480, duration: 0.028, delaySec: 0, type: 'square', volume: 0.18 },
      // Primary descending chiptune laser beam
      { freq: 1760, slideToFreq: 246.94, duration: 0.16, delaySec: 0.018, type: 'square', volume: 0.3 },
      // Detuned sawtooth FM-style laser sheen
      {
        freq: 1318.51,
        slideToFreq: 185,
        duration: 0.17,
        delaySec: 0.02,
        type: 'sawtooth',
        volume: 0.21,
        detuneCents: 14,
      },
      // Sub-harmonic pulse punch
      { freq: 311.13, slideToFreq: 77.78, duration: 0.09, delaySec: 0.015, type: 'triangle', volume: 0.22 },
    ],
    noises: [
      { duration: 0.075, delaySec: 0.015, filterFreq: 3800, filterSlideToFreq: 1500, volume: 0.16, highpass: true },
    ],
  },
  laser_heavy: {
    id: 'laser_heavy',
    label: 'Cañón de Plasma Pesado',
    category: 'laser',
    tones: [
      // Stepped octave ignition chirp
      { freq: 523.25, slideToFreq: 1046.5, duration: 0.032, delaySec: 0, type: 'square', volume: 0.19 },
      // Heavy wide-range laser sweep
      { freq: 1567.98, slideToFreq: 164.81, duration: 0.21, delaySec: 0.022, type: 'sawtooth', volume: 0.32 },
      // Fifth-interval square harmonic beam
      {
        freq: 1174.66,
        slideToFreq: 220,
        duration: 0.19,
        delaySec: 0.024,
        type: 'square',
        volume: 0.22,
        detuneCents: -12,
      },
      // Railgun core bass drop
      { freq: 220, slideToFreq: 55, duration: 0.14, delaySec: 0.02, type: 'triangle', volume: 0.3 },
    ],
    noises: [
      { duration: 0.105, delaySec: 0.02, filterFreq: 3100, filterSlideToFreq: 1100, volume: 0.2, highpass: true },
    ],
  },
  high_energy_kinetic: {
    id: 'high_energy_kinetic',
    label: 'Impacto Cinético Pesado',
    category: 'impact',
    tones: [
      // Sub-bass armor slam
      { freq: 164.81, slideToFreq: 36.71, duration: 0.16, delaySec: 0, type: 'triangle', volume: 0.4 },
      // Mid-band hull crunch
      { freq: 493.88, slideToFreq: 82.41, duration: 0.12, delaySec: 0, type: 'sawtooth', volume: 0.28 },
      // Chiptune crit spark drop
      { freq: 1396.91, slideToFreq: 659.25, duration: 0.065, delaySec: 0.018, type: 'square', volume: 0.2 },
      // Metallic ricochet overtone ping
      { freq: 1046.5, slideToFreq: 1567.98, duration: 0.045, delaySec: 0.045, type: 'square', volume: 0.14 },
    ],
    noises: [
      { duration: 0.14, delaySec: 0, filterFreq: 950, filterSlideToFreq: 280, volume: 0.34, highpass: false },
      { duration: 0.07, delaySec: 0.01, filterFreq: 2900, volume: 0.2, highpass: true },
    ],
  },
  high_energy_plasma: {
    id: 'high_energy_plasma',
    label: 'Impacto de Alta Energía',
    category: 'impact',
    tones: [
      // Core plasma discharge sweep
      { freq: 1244.51, slideToFreq: 155.56, duration: 0.145, delaySec: 0, type: 'sawtooth', volume: 0.3 },
      // Detuned square modulator crackle
      {
        freq: 1661.22,
        slideToFreq: 233.08,
        duration: 0.115,
        delaySec: 0.008,
        type: 'square',
        volume: 0.22,
        detuneCents: 18,
      },
      // Heavy sub-harmonic punch
      { freq: 196, slideToFreq: 43.65, duration: 0.15, delaySec: 0, type: 'triangle', volume: 0.36 },
      // Dual 16-bit spark arpeggio pings
      { freq: 1975.53, slideToFreq: 987.77, duration: 0.05, delaySec: 0.032, type: 'square', volume: 0.16 },
      { freq: 1479.98, slideToFreq: 2217.46, duration: 0.045, delaySec: 0.064, type: 'square', volume: 0.12 },
    ],
    noises: [
      { duration: 0.095, delaySec: 0, filterFreq: 3600, filterSlideToFreq: 1400, volume: 0.24, highpass: true },
      { duration: 0.14, delaySec: 0.005, filterFreq: 680, filterSlideToFreq: 220, volume: 0.28, highpass: false },
    ],
  },
  high_energy_shield: {
    id: 'high_energy_shield',
    label: 'Sobrecarga de Escudo Energético',
    category: 'impact',
    tones: [
      // Resonant energy barrier deflection
      { freq: 1174.66, slideToFreq: 440, duration: 0.14, delaySec: 0, type: 'sine', volume: 0.26 },
      // High chiptune shimmer up-chirp
      { freq: 880, slideToFreq: 1760, duration: 0.07, delaySec: 0.01, type: 'square', volume: 0.18 },
      // Barrier harmonic decay
      { freq: 659.25, slideToFreq: 246.94, duration: 0.11, delaySec: 0.035, type: 'triangle', volume: 0.24 },
    ],
    noises: [
      { duration: 0.085, delaySec: 0, filterFreq: 4200, filterSlideToFreq: 1800, volume: 0.18, highpass: true },
    ],
  },
};

const NOTE_FREQ: Record<string, number> = {
  A1: 55, B1: 61.74, C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0,
  A2: 110, B2: 123.47, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0,
  Ab2: 103.83, Bb2: 116.54, Eb3: 155.56, Gb3: 185.0,
  A3: 220, Bb3: 233.08, B3: 246.94, C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63,
  F4: 349.23, Gb4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880,
};

function clampVolume(value: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private musicEnabled = true;
  private sfxEnabled = true;
  private masterVolume = 0.85;
  private musicVolume = 0.75;
  private sfxVolume = 0.85;
  private musicPaused = false;
  private musicState: MusicState = 'stopped';
  private forcedTrack: 'auto' | 'menu' | 'combat' | 'boss' = 'auto';
  private stepIndex = 0;
  private timerId: number | null = null;

  private getTargetMasterGain(): number {
    return this.masterVolume * 0.85;
  }

  private getTargetMusicGain(): number {
    if (!this.musicEnabled || this.musicPaused) return 0;
    return this.musicVolume * 0.34;
  }

  private getTargetSfxGain(): number {
    if (!this.sfxEnabled) return 0;
    return this.sfxVolume * 0.55;
  }

  private syncGains(timeConstant = 0.04): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.getTargetMasterGain(), now, timeConstant);
    }
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.getTargetMusicGain(), now, timeConstant);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.getTargetSfxGain(), now, timeConstant);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.getTargetMasterGain();
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.getTargetMusicGain();
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.getTargetSfxGain();
      this.sfxGain.connect(this.masterGain);

      // Prebuild 1-second noise buffer for percussion & explosions
      const sampleRate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sampleRate, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < sampleRate; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setSettings(
    musicEnabled: boolean,
    sfxEnabled: boolean,
    masterVolume?: number,
    musicVolume?: number,
    sfxVolume?: number
  ): void {
    this.musicEnabled = musicEnabled;
    this.sfxEnabled = sfxEnabled;
    if (masterVolume !== undefined) {
      this.masterVolume = clampVolume(masterVolume, this.masterVolume);
    }
    if (musicVolume !== undefined) {
      this.musicVolume = clampVolume(musicVolume, this.musicVolume);
    }
    if (sfxVolume !== undefined) {
      this.sfxVolume = clampVolume(sfxVolume, this.sfxVolume);
    }
    this.syncGains(0.04);
  }

  public setVolumes(volumes: { master?: number; music?: number; sfx?: number }): void {
    if (volumes.master !== undefined) {
      this.masterVolume = clampVolume(volumes.master, this.masterVolume);
    }
    if (volumes.music !== undefined) {
      this.musicVolume = clampVolume(volumes.music, this.musicVolume);
    }
    if (volumes.sfx !== undefined) {
      this.sfxVolume = clampVolume(volumes.sfx, this.sfxVolume);
    }
    this.syncGains(0.03);
  }

  public getVolumes(): { master: number; music: number; sfx: number } {
    return {
      master: this.masterVolume,
      music: this.musicVolume,
      sfx: this.sfxVolume,
    };
  }

  public isMusicPaused(): boolean {
    return this.musicPaused;
  }

  public getMusicState(): MusicState {
    return this.musicState;
  }

  public getJukeboxTrack(): 'auto' | 'menu' | 'combat' | 'boss' {
    return this.forcedTrack;
  }

  public getEffectiveMusicState(): MusicState {
    if (this.musicState === 'stopped') return 'stopped';
    return this.forcedTrack === 'auto' ? this.musicState : this.forcedTrack;
  }

  public setJukeboxTrack(track: 'auto' | 'menu' | 'combat' | 'boss'): void {
    const valid =
      track === 'menu' || track === 'combat' || track === 'boss' ? track : 'auto';
    if (this.forcedTrack === valid) return;
    this.forcedTrack = valid;
    const effective = this.getEffectiveMusicState();
    if (effective !== 'stopped' && !this.musicPaused) {
      this.startSequencerInterval(effective);
    }
  }

  public getChiptunePreset(kind: ChiptuneSfxKind): ChiptuneSfxPreset {
    return CHIPTUNE_SFX_PRESETS[kind];
  }

  public setMusicPaused(paused: boolean): void {
    if (this.musicPaused === paused) return;
    this.musicPaused = paused;
    if (paused) {
      if (this.timerId !== null) {
        window.clearInterval(this.timerId);
        this.timerId = null;
      }
      this.syncGains(0.02);
    } else {
      this.syncGains(0.04);
      const effective = this.getEffectiveMusicState();
      if (effective !== 'stopped' && this.timerId === null) {
        this.startSequencerInterval(effective);
      }
    }
  }

  private startSequencerInterval(state: Exclude<MusicState, 'stopped'>): void {
    if (typeof window === 'undefined') return;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    const bpm =
      state === 'menu'
        ? 110
        : state === 'combat'
          ? 138
          : state === 'low_hp'
            ? 158
            : 168; // boss
    const stepMs = Math.round((60_000 / bpm) / 4); // 16th-note tracker steps
    this.timerId = window.setInterval(() => this.tickSequencer(), stepMs);
  }

  public setMusicState(state: MusicState): void {
    if (this.musicState === state) return;
    this.musicState = state;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    const effective = this.getEffectiveMusicState();
    if (effective === 'stopped' || this.musicPaused) return;
    this.startSequencerInterval(effective);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    target: 'music' | 'sfx',
    slideToFreq?: number,
    delaySec = 0,
    detuneCents = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bus = target === 'music' ? this.musicGain : this.sfxGain;
    if (!bus) return;
    if (target === 'music' && (!this.musicEnabled || this.musicPaused)) return;
    if (target === 'sfx' && !this.sfxEnabled) return;

    const startAt = ctx.currentTime + Math.max(0, delaySec);
    const safeDur = Math.max(0.015, duration);
    const safeFreq = Math.max(20, freq);
    const safeVol = Math.max(0.002, Math.min(1, volume));
    const attack = Math.min(0.008, safeDur * 0.25);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(safeFreq, startAt);
    if (detuneCents !== 0 && osc.detune) {
      osc.detune.setValueAtTime(detuneCents, startAt);
    }
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), startAt + safeDur);
    }
    gain.gain.setValueAtTime(0.001, startAt);
    gain.gain.linearRampToValueAtTime(safeVol, startAt + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + safeDur);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(startAt);
    osc.stop(startAt + safeDur + 0.012);
  }

  private playNoise(
    duration: number,
    filterFreq: number,
    volume: number,
    target: 'music' | 'sfx',
    highpass = false,
    delaySec = 0,
    filterSlideToFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const bus = target === 'music' ? this.musicGain : this.sfxGain;
    if (!bus) return;
    if (target === 'music' && (!this.musicEnabled || this.musicPaused)) return;
    if (target === 'sfx' && !this.sfxEnabled) return;

    const startAt = ctx.currentTime + Math.max(0, delaySec);
    const safeDur = Math.max(0.015, duration);
    const safeVol = Math.max(0.002, Math.min(1, volume));

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = highpass ? 'highpass' : 'lowpass';
    filter.frequency.setValueAtTime(Math.max(40, filterFreq), startAt);
    if (filterSlideToFreq !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, filterSlideToFreq), startAt + safeDur);
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(safeVol, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + safeDur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(startAt);
    src.stop(startAt + safeDur + 0.012);
  }

  private playChiptunePreset(kind: ChiptuneSfxKind, intensity = 1): void {
    if (!this.sfxEnabled) return;
    const scale = Number.isFinite(intensity) ? Math.max(0.2, Math.min(1.5, intensity)) : 1;
    const preset = CHIPTUNE_SFX_PRESETS[kind];
    for (const tone of preset.tones) {
      this.playTone(
        tone.freq,
        tone.duration,
        tone.type,
        tone.volume * scale,
        'sfx',
        tone.slideToFreq,
        tone.delaySec ?? 0,
        tone.detuneCents ?? 0
      );
    }
    for (const noise of preset.noises) {
      this.playNoise(
        noise.duration,
        noise.filterFreq,
        noise.volume * scale,
        'sfx',
        noise.highpass ?? false,
        noise.delaySec ?? 0,
        noise.filterSlideToFreq
      );
    }
  }

  private tickSequencer(): void {
    const activeState = this.getEffectiveMusicState();
    if (!this.musicEnabled || this.musicPaused || activeState === 'stopped') return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    const s = this.stepIndex % 16;
    this.stepIndex++;

    // Bass patterns
    const menuBass = ['A2', '', 'A2', '', 'C3', '', 'E3', '', 'G2', '', 'G2', '', 'E2', '', 'G2', ''];
    const combatBass = ['A2', 'A2', 'A3', 'A2', 'C3', 'C3', 'G2', 'G2', 'F2', 'F2', 'F3', 'F2', 'E2', 'E2', 'G2', 'E2'];
    const bossBass = ['E2', 'E2', 'E3', 'E2', 'G2', 'E2', 'Bb2', 'A2', 'E2', 'E2', 'E3', 'E2', 'C3', 'B2', 'G2', 'Gb3'];

    // Lead patterns
    const menuLead = ['E4', '', '', 'G4', 'A4', '', 'C5', '', 'B4', '', 'G4', '', 'E4', '', '', ''];
    const combatLead = ['A4', '', 'C5', '', 'E5', 'D5', 'C5', '', 'A4', '', 'G4', 'A4', 'E4', '', 'G4', ''];
    const lowHpLead = ['A4', 'E5', 'A4', 'E5', 'Bb4', 'F5', 'Bb4', 'F5', 'A4', 'E5', 'C5', 'E5', 'G4', 'D5', 'E5', ''];
    const bossLead = ['E4', 'G4', 'Bb4', 'E5', '', 'D5', 'C5', 'B4', 'E4', 'G4', 'Bb4', 'G4', 'F4', 'E4', 'D4', 'E4'];

    const bassArr =
      activeState === 'menu'
        ? menuBass
        : activeState === 'boss'
          ? bossBass
          : combatBass;

    const leadArr =
      activeState === 'menu'
        ? menuLead
        : activeState === 'low_hp'
          ? lowHpLead
          : activeState === 'boss'
            ? bossLead
            : combatLead;

    const bassNote = bassArr[s];
    if (bassNote && NOTE_FREQ[bassNote]) {
      this.playTone(NOTE_FREQ[bassNote], 0.13, 'triangle', 0.42, 'music');
    }

    const leadNote = leadArr[s];
    if (leadNote && NOTE_FREQ[leadNote]) {
      this.playTone(
        NOTE_FREQ[leadNote],
        activeState === 'menu' ? 0.18 : 0.11,
        activeState === 'boss' ? 'sawtooth' : 'square',
        activeState === 'menu' ? 0.16 : 0.2,
        'music'
      );
    }

    // Percussion
    if (activeState !== 'menu') {
      if (s % 4 === 0) {
        this.playTone(115, 0.08, 'triangle', 0.45, 'music', 38); // kick
      }
      if (s % 8 === 4) {
        this.playNoise(0.08, 2200, 0.22, 'music', true); // snare
      } else if (s % 2 === 1 && (activeState === 'boss' || activeState === 'low_hp')) {
        this.playNoise(0.03, 5500, 0.1, 'music', true); // hi-hat
      }
    } else if (s % 4 === 2) {
      this.playNoise(0.025, 6000, 0.07, 'music', true);
    }
  }

  // Synthesized 16-bit SFX
  public playPauseCue(pausing: boolean): void {
    if (pausing) {
      this.playTone(659.25, 0.055, 'square', 0.18, 'sfx');
      setTimeout(() => this.playTone(440, 0.08, 'square', 0.18, 'sfx'), 45);
    } else {
      this.playTone(440, 0.055, 'square', 0.18, 'sfx');
      setTimeout(() => this.playTone(659.25, 0.08, 'square', 0.18, 'sfx'), 45);
    }
  }

  public playShot(kind: ShotSoundKind): void {
    if (kind === 'precision') {
      this.playTone(340, 0.12, 'square', 0.34, 'sfx', 95);
      this.playNoise(0.08, 1400, 0.25, 'sfx');
    } else if (kind === 'rotary') {
      this.playTone(460, 0.06, 'sawtooth', 0.2, 'sfx', 180);
      this.playNoise(0.04, 2400, 0.16, 'sfx');
    } else if (kind === 'laser') {
      this.playLaserCannon(false);
    } else if (kind === 'plasma') {
      this.playLaserCannon(true);
    } else {
      this.playTone(210, 0.18, 'sawtooth', 0.42, 'sfx', 55);
      this.playNoise(0.14, 900, 0.35, 'sfx');
    }
  }

  public playLaserCannon(heavy = false, intensity = 1): void {
    this.playChiptunePreset(heavy ? 'laser_heavy' : 'laser_cannon', intensity);
  }

  public playHighEnergyImpact(kind: HighEnergyImpactKind = 'plasma_crit', intensity = 1): void {
    const preset: ChiptuneSfxKind =
      kind === 'kinetic_heavy'
        ? 'high_energy_kinetic'
        : kind === 'shield_overload'
          ? 'high_energy_shield'
          : 'high_energy_plasma';
    this.playChiptunePreset(preset, intensity);
  }

  public playRicochet(): void {
    this.playTone(920, 0.07, 'square', 0.22, 'sfx', 1380);
  }

  public playJump(): void {
    this.playTone(170, 0.16, 'triangle', 0.32, 'sfx', 490);
  }

  public playLand(): void {
    this.playTone(110, 0.08, 'triangle', 0.28, 'sfx', 55);
  }

  public playHit(shielded = false, highEnergy = false): void {
    if (highEnergy) {
      this.playHighEnergyImpact(shielded ? 'shield_overload' : 'kinetic_heavy');
      return;
    }
    if (shielded) {
      this.playTone(680, 0.1, 'sine', 0.25, 'sfx', 320);
    } else {
      this.playTone(190, 0.09, 'sawtooth', 0.28, 'sfx', 70);
      this.playNoise(0.06, 1200, 0.22, 'sfx');
    }
  }

  public playExplosion(big = false): void {
    this.playNoise(big ? 0.55 : 0.28, big ? 550 : 850, big ? 0.65 : 0.45, 'sfx');
    this.playTone(big ? 110 : 140, big ? 0.42 : 0.22, 'sawtooth', big ? 0.5 : 0.32, 'sfx', 28);
  }

  public playCrateBreak(): void {
    this.playNoise(0.12, 1600, 0.3, 'sfx');
    this.playTone(240, 0.09, 'square', 0.22, 'sfx', 110);
  }

  public playPickup(kind: 'scrap' | 'repair' | 'turbo' | 'armor'): void {
    if (kind === 'scrap') {
      this.playTone(587, 0.06, 'square', 0.22, 'sfx');
      setTimeout(() => this.playTone(880, 0.09, 'square', 0.24, 'sfx'), 45);
    } else if (kind === 'repair') {
      this.playTone(440, 0.08, 'triangle', 0.28, 'sfx');
      setTimeout(() => this.playTone(659, 0.12, 'triangle', 0.3, 'sfx'), 65);
    } else if (kind === 'armor') {
      this.playTone(330, 0.07, 'square', 0.24, 'sfx');
      setTimeout(() => this.playTone(494, 0.08, 'square', 0.26, 'sfx'), 55);
      setTimeout(() => this.playTone(659, 0.14, 'triangle', 0.28, 'sfx'), 110);
    } else {
      this.playTone(523, 0.06, 'sawtooth', 0.24, 'sfx', 1046);
    }
  }

  public playZap(): void {
    this.playTone(640, 0.11, 'sawtooth', 0.24, 'sfx', 190);
    this.playNoise(0.09, 3200, 0.18, 'sfx', true);
  }

  public playRevive(): void {
    [440, 554, 659, 880].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.1, 'square', 0.25, 'sfx'), idx * 55);
    });
  }

  public playUpgrade(): void {
    this.playTone(392, 0.07, 'square', 0.24, 'sfx');
    setTimeout(() => this.playTone(523, 0.07, 'square', 0.26, 'sfx'), 60);
    setTimeout(() => this.playTone(784, 0.14, 'square', 0.28, 'sfx'), 120);
  }

  public playPortal(): void {
    [330, 440, 587, 880].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.14, 'triangle', 0.28, 'sfx'), idx * 65);
    });
  }

  public playAchievement(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.14, 'square', 0.26, 'sfx'), idx * 75);
    });
  }

  public playLevelComplete(): void {
    // 16-bit "Nivel Completado" celebratory arpeggio + bass root harmony
    const melody: { freq: number; delay: number; dur: number; vol: number }[] = [
      { freq: 523.25, delay: 0, dur: 0.09, vol: 0.24 }, // C5
      { freq: 659.25, delay: 75, dur: 0.09, vol: 0.25 }, // E5
      { freq: 783.99, delay: 150, dur: 0.09, vol: 0.26 }, // G5
      { freq: 1046.5, delay: 230, dur: 0.14, vol: 0.3 }, // C6
      { freq: 783.99, delay: 350, dur: 0.09, vol: 0.24 }, // G5
      { freq: 1046.5, delay: 440, dur: 0.34, vol: 0.32 }, // C6 sustain
    ];
    melody.forEach((n) => {
      setTimeout(() => this.playTone(n.freq, n.dur, 'square', n.vol, 'sfx'), n.delay);
    });
    setTimeout(() => this.playTone(261.63, 0.22, 'triangle', 0.28, 'sfx'), 0);
    setTimeout(() => this.playTone(392.0, 0.18, 'triangle', 0.24, 'sfx'), 230);
    setTimeout(() => this.playTone(523.25, 0.36, 'triangle', 0.3, 'sfx'), 440);
  }

  public playAirStrike(isHelicopter = false): void {
    // Tactical radio lock-on double chirp
    this.playTone(784, 0.065, 'square', 0.22, 'sfx');
    setTimeout(() => this.playTone(1046.5, 0.09, 'square', 0.24, 'sfx'), 70);

    if (isHelicopter) {
      // Rhythmic chopped rotor thrum
      for (let i = 0; i < 6; i++) {
        setTimeout(() => {
          this.playNoise(0.055, 320, 0.28, 'sfx');
          this.playTone(95, 0.05, 'triangle', 0.18, 'sfx', 68);
        }, 120 + i * 95);
      }
    } else {
      // Jet/bomber turbine whoosh + low flyby rumble
      setTimeout(() => {
        this.playNoise(0.65, 1150, 0.36, 'sfx');
        this.playTone(190, 0.55, 'sawtooth', 0.16, 'sfx', 72);
      }, 110);
    }
  }
  public playCountdownTick(urgent = false): void {
    this.playTone(urgent ? 1175 : 880, urgent ? 0.09 : 0.06, 'square', urgent ? 0.24 : 0.16, 'sfx');
  }

  public playReadyChime(kind: 'ability' | 'airstrike' = 'ability'): void {
    if (kind === 'airstrike') {
      this.playTone(587.33, 0.07, 'square', 0.2, 'sfx');
      setTimeout(() => this.playTone(880, 0.07, 'square', 0.22, 'sfx'), 55);
      setTimeout(() => this.playTone(1174.66, 0.12, 'triangle', 0.24, 'sfx'), 110);
    } else {
      this.playTone(659.25, 0.06, 'square', 0.18, 'sfx');
      setTimeout(() => this.playTone(987.77, 0.1, 'triangle', 0.22, 'sfx'), 55);
    }
  }

  public playChargeShot(stage: 'ready' | 'release' = 'ready'): void {
    if (stage === 'ready') {
      this.playTone(523.25, 0.08, 'square', 0.16, 'sfx', 1318.51);
    } else {
      this.playChiptunePreset('laser_heavy', 1.15);
    }
  }

  public playFlankCrit(rear = false): void {
    this.playTone(rear ? 1318.51 : 1046.5, 0.055, 'square', 0.22, 'sfx', rear ? 1760 : 1396.91);
    setTimeout(() => {
      this.playTone(rear ? 1975.53 : 1567.98, 0.065, 'triangle', 0.2, 'sfx');
    }, 32);
  }

  public playLaserTick(heatRatio = 0): void {
    const base = 740 + Math.min(1, Math.max(0, heatRatio)) * 420;
    this.playTone(base, 0.055, 'sawtooth', 0.14, 'sfx', base * 0.88);
    this.playTone(base * 1.5, 0.04, 'square', 0.08, 'sfx');
  }

  public playMineDrop(): void {
    this.playTone(220, 0.07, 'square', 0.22, 'sfx', 140);
    setTimeout(() => this.playTone(440, 0.05, 'triangle', 0.2, 'sfx', 660), 55);
  }

  public playLowHealthAlarm(): void {
    this.playTone(880, 0.09, 'square', 0.22, 'sfx', 740);
    setTimeout(() => this.playTone(620, 0.14, 'sawtooth', 0.2, 'sfx', 540), 115);
  }

  public playShieldDeflect(): void {
    this.playTone(1120, 0.06, 'triangle', 0.24, 'sfx', 1840);
    this.playNoise(0.05, 3600, 0.16, 'sfx', true);
  }

  public playArtilleryWhistle(): void {
    this.playTone(1240, 0.55, 'sine', 0.16, 'sfx', 240);
    this.playNoise(0.32, 920, 0.08, 'sfx');
  }

  public playLightningStrike(): void {
    this.playNoise(0.35, 2800, 0.32, 'sfx', true);
    this.playTone(180, 0.25, 'sawtooth', 0.22, 'sfx', 60);
    setTimeout(() => {
      this.playTone(880, 0.08, 'square', 0.18, 'sfx', 2200);
    }, 45);
  }

  public playRadioCommsBeep(): void {
    this.playTone(1760, 0.04, 'square', 0.16, 'sfx');
    setTimeout(() => this.playTone(2637.02, 0.06, 'sine', 0.18, 'sfx'), 50);
  }

  public playBiomeTransition(biome: string): void {
    switch (biome) {
      case 'volcano':
        this.playTone(110, 0.34, 'sawtooth', 0.14, 'sfx', 72);
        this.playNoise(0.28, 380, 0.12, 'sfx');
        setTimeout(() => this.playTone(164.81, 0.24, 'triangle', 0.14, 'sfx', 110), 110);
        break;
      case 'foundry':
        this.playTone(130.81, 0.22, 'sawtooth', 0.12, 'sfx', 98);
        setTimeout(() => this.playTone(196, 0.16, 'square', 0.1, 'sfx', 146.83), 90);
        break;
      case 'citadel':
        this.playTone(523.25, 0.16, 'triangle', 0.12, 'sfx', 783.99);
        setTimeout(() => this.playTone(1046.5, 0.2, 'sine', 0.11, 'sfx', 1318.51), 95);
        break;
      case 'glacier':
        this.playTone(880, 0.18, 'sine', 0.11, 'sfx', 1174.66);
        setTimeout(() => this.playTone(1318.51, 0.22, 'triangle', 0.1, 'sfx'), 100);
        break;
      case 'coast':
        this.playNoise(0.32, 680, 0.09, 'sfx');
        this.playTone(392, 0.18, 'triangle', 0.11, 'sfx', 493.88);
        break;
      case 'forest':
        this.playTone(329.63, 0.16, 'triangle', 0.11, 'sfx');
        setTimeout(() => this.playTone(440, 0.2, 'sine', 0.1, 'sfx', 554.37), 90);
        break;
      case 'desert':
      case 'highway':
        this.playNoise(0.24, 1100, 0.08, 'sfx');
        this.playTone(220, 0.18, 'triangle', 0.11, 'sfx', 261.63);
        break;
      default:
        this.playTone(261.63, 0.14, 'square', 0.1, 'sfx', 329.63);
        setTimeout(() => this.playTone(392, 0.18, 'triangle', 0.1, 'sfx'), 80);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
