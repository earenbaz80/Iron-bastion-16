export type MusicState = 'stopped' | 'menu' | 'combat' | 'low_hp' | 'boss';

export type ShotSoundKind = 'precision' | 'rotary' | 'boss' | 'laser' | 'plasma';

export type HighEnergyImpactKind = 'kinetic_heavy' | 'plasma_crit' | 'shield_overload';

export type RadioVoiceRole = 'command' | 'wingman' | 'alert' | 'pilot';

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
  E1: 41.2, F1: 43.65, G1: 49.0, Ab1: 51.91, A1: 55, Bb1: 58.27, B1: 61.74,
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0,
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
  private brownNoiseBuffer: AudioBuffer | null = null;

  private musicEnabled = true;
  private sfxEnabled = true;
  private ambientEnabled = true;
  private masterVolume = 0.85;
  private musicVolume = 0.75;
  private sfxVolume = 0.85;
  private musicPaused = false;
  private musicState: MusicState = 'stopped';
  private forcedTrack: 'auto' | 'menu' | 'combat' | 'boss' = 'auto';
  private stepIndex = 0;
  private timerId: number | null = null;

  private ambientGain: GainNode | null = null;
  private ambientNodesReady = false;
  private ambientNoiseGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientLfo: OscillatorNode | null = null;
  private ambientLfoGain: GainNode | null = null;
  private ambientDroneOsc: OscillatorNode | null = null;
  private ambientDroneGain: GainNode | null = null;
  private treadOsc: OscillatorNode | null = null;
  private treadFilter: BiquadFilterNode | null = null;
  private treadGain: GainNode | null = null;
  private treadNoiseGain: GainNode | null = null;
  private ambientActive = false;

  // Military VHF Tactical Radio DSP Bus (100% offline)
  private radioInputGain: GainNode | null = null;
  private radioOutGain: GainNode | null = null;
  private radioNodesReady = false;
  private radioDuckActive = false;
  private radioActiveUntil = 0;
  private radioSessionSeq = 0;
  private activeRadioStaticSrc: AudioBufferSourceNode | null = null;
  private activeRadioStaticGain: GainNode | null = null;
  private activeRadioHumOsc: OscillatorNode | null = null;
  private activeRadioEndTimer: ReturnType<typeof setTimeout> | null = null;
  private lastWordRippleAt = 0;

  private getTargetMasterGain(): number {
    return this.masterVolume * 0.85;
  }

  private getTargetMusicGain(): number {
    if (!this.musicEnabled || this.musicPaused) return 0;
    const duckMult = this.radioDuckActive ? 0.48 : 1;
    return this.musicVolume * 0.34 * duckMult;
  }

  private getTargetSfxGain(): number {
    if (!this.sfxEnabled) return 0;
    return this.sfxVolume * 0.55;
  }

  private getTargetAmbientBusGain(): number {
    if (!this.sfxEnabled || this.musicPaused || !this.ambientActive) return 0;
    const duckMult = this.radioDuckActive ? 0.62 : 1;
    return this.sfxVolume * 0.45 * duckMult;
  }

  private getTargetRadioGain(): number {
    if (!this.sfxEnabled) return 0;
    return Math.max(0.28, this.sfxVolume) * 1.15;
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
    if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(this.getTargetAmbientBusGain(), now, timeConstant);
    }
    if (this.radioOutGain) {
      this.radioOutGain.gain.setTargetAtTime(this.getTargetRadioGain(), now, timeConstant);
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

      // Dynamic Environmental Reverb & Feedback Delay Network (FDN)
      const dryGain = this.ctx.createGain();
      dryGain.gain.value = 1.0;
      dryGain.connect(this.masterGain);

      const wetReverbGain = this.ctx.createGain();
      wetReverbGain.gain.value = 0.28; // Dynamic room reverberation

      // Convolver impulse response for rich tactical arena reverberation
      try {
        const sampleRate = this.ctx.sampleRate;
        const revLen = Math.floor(sampleRate * 1.6);
        const impulseBuf = this.ctx.createBuffer(2, revLen, sampleRate);
        const left = impulseBuf.getChannelData(0);
        const right = impulseBuf.getChannelData(1);
        for (let i = 0; i < revLen; i++) {
          const t = i / sampleRate;
          const decay = Math.exp(-t * 2.8);
          left[i] = (Math.random() * 2 - 1) * decay;
          right[i] = (Math.random() * 2 - 1) * decay;
        }
        const convolver = this.ctx.createConvolver();
        convolver.buffer = impulseBuf;
        convolver.connect(wetReverbGain);
        wetReverbGain.connect(this.masterGain);

        // Feedback Delay Network for slapback chiptune echo & arcade spatial depth
        const delayNode = this.ctx.createDelay();
        delayNode.delayTime.value = 0.145; // 145ms tactical slapback
        const feedbackGain = this.ctx.createGain();
        feedbackGain.gain.value = 0.32;
        const delayFilter = this.ctx.createBiquadFilter();
        delayFilter.type = 'lowpass';
        delayFilter.frequency.value = 2400;

        delayNode.connect(delayFilter);
        delayFilter.connect(feedbackGain);
        feedbackGain.connect(delayNode);
        delayNode.connect(wetReverbGain);
        
        // Connect sfx & music buses into dry + wet routing
        // We will wire masterGain to connect directly to destination
      } catch {
        // Fallback if convolver creation fails on restricted devices
      }

      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.getTargetMusicGain();
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.getTargetSfxGain();
      this.sfxGain.connect(this.masterGain);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0;
      this.ambientGain.connect(this.masterGain);

      // Prebuild 2.5-second white & brown/pink noise buffers for rich realistic explosions, rain, storms & engines
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 2.5);
      const buf = this.ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;

      const brownBuf = this.ctx.createBuffer(1, len, sampleRate);
      const bData = brownBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.032 * white) / 1.032;
        bData[i] = Math.max(-1, Math.min(1, lastOut * 3.4));
      }
      this.brownNoiseBuffer = brownBuf;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis?.getVoices?.();
      }
    } catch {
      // ignore
    }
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

  private playFilteredBrownNoise(
    duration: number,
    filterType: BiquadFilterType,
    filterFreq: number,
    volume: number,
    delaySec = 0,
    filterSlideToFreq?: number,
    q = 1.0,
    attackSec = 0.006
  ): void {
    const ctx = this.ensureContext();
    const buf = this.brownNoiseBuffer ?? this.noiseBuffer;
    if (!ctx || !buf || !this.sfxGain || !this.sfxEnabled) return;
    const startAt = ctx.currentTime + Math.max(0, delaySec);
    const safeDur = Math.max(0.02, duration);
    const safeVol = Math.max(0.002, Math.min(1, volume));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(25, filterFreq), startAt);
    if (filter.Q && typeof filter.Q.setValueAtTime === 'function') {
      filter.Q.setValueAtTime(Math.max(0.2, q), startAt);
    }
    if (filterSlideToFreq !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(25, filterSlideToFreq), startAt + safeDur);
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, startAt);
    gain.gain.linearRampToValueAtTime(safeVol, startAt + Math.min(attackSec, safeDur * 0.35));
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + safeDur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(startAt);
    src.stop(startAt + safeDur + 0.02);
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

    // Hybrid Tactical Industrial Soundtrack — deep sub-bass ostinato + heavy kick/snare + dark synth stabs
    const menuBass = ['A1', '', '', 'A1', '', '', 'C2', '', 'E2', '', '', 'E2', 'D2', '', 'C2', ''];
    const combatBass = ['A1', 'A1', '', 'A2', 'A1', '', 'C2', 'A1', 'F1', 'F1', '', 'F2', 'E1', '', 'G1', 'E1'];
    const bossBass = ['E1', 'E1', 'E2', 'E1', 'G1', 'E1', 'Bb1', 'A1', 'E1', 'E1', 'E2', 'E1', 'C2', 'B1', 'G1', 'F1'];

    const menuStab = ['E3', '', '', '', '', '', 'G3', '', '', '', 'A3', '', '', '', 'E3', ''];
    const combatStab = ['A3', '', '', 'C4', '', '', 'E4', '', 'F3', '', '', 'G3', 'E3', '', '', ''];
    const lowHpStab = ['A3', '', 'E4', '', 'Bb3', '', 'F4', '', 'A3', '', 'C4', '', 'E4', '', 'G4', ''];
    const bossStab = ['E3', '', 'G3', 'Bb3', '', '', 'E4', '', 'E3', '', 'F3', '', 'D3', '', 'B2', ''];

    const bassArr =
      activeState === 'menu'
        ? menuBass
        : activeState === 'boss'
          ? bossBass
          : combatBass;

    const stabArr =
      activeState === 'menu'
        ? menuStab
        : activeState === 'low_hp'
          ? lowHpStab
          : activeState === 'boss'
            ? bossStab
            : combatStab;

    // 1. Deep tactical sub-bass pulse (sine sub + low-passed sawtooth growl)
    const bassNote = bassArr[s];
    if (bassNote && NOTE_FREQ[bassNote]) {
      const f = NOTE_FREQ[bassNote];
      this.playTone(f, activeState === 'menu' ? 0.28 : 0.16, 'sine', activeState === 'menu' ? 0.34 : 0.44, 'music');
      this.playTone(f * 2, activeState === 'menu' ? 0.18 : 0.12, 'sawtooth', activeState === 'menu' ? 0.08 : 0.14, 'music');
    }

    // 2. Muted dark industrial synth ostinato stabs (warm triangle/saw blend, no harsh square chiptune!)
    const stabNote = stabArr[s];
    if (stabNote && NOTE_FREQ[stabNote]) {
      this.playTone(
        NOTE_FREQ[stabNote],
        activeState === 'menu' ? 0.32 : 0.14,
        'triangle',
        activeState === 'menu' ? 0.12 : 0.18,
        'music',
        undefined,
        0,
        activeState === 'boss' ? -8 : 0
      );
      if (activeState === 'boss' || activeState === 'low_hp') {
        this.playTone(NOTE_FREQ[stabNote] * 1.5, 0.09, 'sawtooth', 0.075, 'music');
      }
    }

    // 3. Punchy modern industrial drum groove
    if (activeState === 'menu') {
      if (s === 0 || s === 10) {
        this.playTone(108, 0.14, 'sine', 0.36, 'music', 34);
      }
      if (s % 4 === 2) {
        this.playNoise(0.03, 4800, 0.045, 'music', true);
      }
    } else if (activeState === 'boss') {
      // Heavy double-kick dreadnought war march
      if (s % 4 === 0 || s === 14 || s === 6) {
        this.playTone(142, 0.12, 'sine', 0.56, 'music', 34);
        this.playNoise(0.025, 2200, 0.14, 'music', true);
      }
      if (s === 4 || s === 12) {
        this.playNoise(0.11, 1450, 0.32, 'music', true);
        this.playTone(195, 0.06, 'triangle', 0.22, 'music', 92);
      }
      if (s % 2 === 1) {
        this.playNoise(0.03, 6200, 0.11, 'music', true);
      }
    } else {
      // Driving combat industrial beat
      if (s % 4 === 0 || (activeState === 'low_hp' && s === 10)) {
        this.playTone(135, 0.11, 'sine', 0.52, 'music', 36);
        this.playNoise(0.02, 2400, 0.11, 'music', true);
      }
      if (s === 4 || s === 12) {
        this.playNoise(0.095, 1650, 0.28, 'music', true);
        this.playTone(210, 0.05, 'triangle', 0.16, 'music', 98);
      }
      if (s % 2 === 1) {
        this.playNoise(0.028, 6500, activeState === 'low_hp' ? 0.12 : 0.085, 'music', true);
      }
    }

    // 4. Additional Chiptune Arpeggio Channels (Classic 16-bit 3-chord rotating arpeggios)
    if (activeState === 'combat' || activeState === 'boss' || activeState === 'low_hp') {
      const arpNotes =
        activeState === 'boss'
          ? [523.25, 622.25, 783.99, 1046.5] // C minor arp
          : [440, 523.25, 659.25, 880]; // A minor arp
      const arpFreq = arpNotes[s % arpNotes.length];
      if (arpFreq) {
        this.playTone(arpFreq, 0.055, 'square', 0.085, 'music', undefined, 0, 10);
      }
    }
  }

  public playHitmarkerTick(kind: 'hit' | 'crit' | 'kill'): void {
    if (!this.sfxEnabled) return;
    if (kind === 'kill') {
      this.playTone(1240, 0.045, 'triangle', 0.2, 'sfx', 880);
      this.playTone(1680, 0.065, 'sine', 0.16, 'sfx', 2240, 0.022);
    } else if (kind === 'crit') {
      this.playTone(1580, 0.04, 'triangle', 0.18, 'sfx', 2120);
    } else {
      this.playNoise(0.024, 3800, 0.14, 'sfx', true);
    }
  }

  // Modern Realistic Combat SFX
  public playPauseCue(pausing: boolean): void {
    if (pausing) {
      this.playTone(520, 0.055, 'sine', 0.14, 'sfx', 380);
      setTimeout(() => this.playTone(340, 0.08, 'triangle', 0.12, 'sfx', 220), 40);
    } else {
      this.playTone(340, 0.055, 'sine', 0.14, 'sfx', 520);
      setTimeout(() => this.playTone(520, 0.08, 'triangle', 0.12, 'sfx', 680), 40);
    }
  }

  public playShot(kind: ShotSoundKind): void {
    if (kind === 'precision') {
      // Heavy main battle tank cannon: tight gunpowder crack + deep breech thump + mechanical recoil tail
      this.playTone(138, 0.22, 'sine', 0.56, 'sfx', 34);
      this.playTone(220, 0.08, 'triangle', 0.32, 'sfx', 58);
      this.playFilteredBrownNoise(0.28, 'lowpass', 920, 0.52, 0, 140, 0.8);
      this.playNoise(0.075, 2200, 0.36, 'sfx', true, 0, 750);
    } else if (kind === 'rotary') {
      // Crisp heavy autocannon / gatling mechanical bark
      this.playTone(195, 0.07, 'triangle', 0.34, 'sfx', 62);
      this.playFilteredBrownNoise(0.085, 'bandpass', 1100, 0.38, 0, 320, 0.9);
      this.playNoise(0.045, 3400, 0.24, 'sfx', true, 0, 1200);
    } else if (kind === 'laser') {
      this.playLaserCannon(false);
    } else if (kind === 'plasma') {
      this.playLaserCannon(true);
    } else {
      // Massive dreadnought siege cannon boom
      this.playTone(105, 0.4, 'sine', 0.68, 'sfx', 24);
      this.playTone(160, 0.16, 'triangle', 0.38, 'sfx', 42);
      this.playFilteredBrownNoise(0.48, 'lowpass', 720, 0.68, 0, 88, 0.7);
      this.playNoise(0.11, 1800, 0.38, 'sfx', true, 0, 480);
    }
  }

  public playRocketLaunch(salvo = false): void {
    // Pressurized rocket motor ignition crack + supersonic exhaust whoosh
    this.playTone(115, 0.16, 'sine', 0.36, 'sfx', 44);
    this.playFilteredBrownNoise(salvo ? 0.52 : 0.42, 'bandpass', 620, 0.42, 0, 1950, 1.3, 0.03);
    this.playNoise(0.32, 1800, 0.24, 'sfx', true, 0.02, 520);
  }

  public playLaserCannon(heavy = false, intensity = 1): void {
    if (!this.sfxEnabled) return;
    const sc = Math.max(0.2, Math.min(1.5, intensity));
    // Modern high-energy rail / plasma discharge: deep magnetic kick + clean focused snap + harmonic shimmer
    this.playTone(heavy ? 185 : 240, heavy ? 0.26 : 0.16, 'sine', (heavy ? 0.54 : 0.42) * sc, 'sfx', heavy ? 32 : 52);
    this.playTone(heavy ? 920 : 1280, heavy ? 0.18 : 0.12, 'sawtooth', (heavy ? 0.16 : 0.14) * sc, 'sfx', heavy ? 115 : 190);
    this.playFilteredBrownNoise(heavy ? 0.28 : 0.18, 'bandpass', heavy ? 1600 : 2400, (heavy ? 0.34 : 0.26) * sc, 0, 380, 1.8);
    this.playNoise(0.06, 4200, 0.2 * sc, 'sfx', true, 0, 1400);
  }

  public playHighEnergyImpact(kind: HighEnergyImpactKind = 'plasma_crit', intensity = 1): void {
    if (!this.sfxEnabled) return;
    const sc = Math.max(0.2, Math.min(1.5, intensity));
    if (kind === 'shield_overload') {
      this.playTone(540, 0.18, 'sine', 0.3 * sc, 'sfx', 180);
      this.playTone(980, 0.09, 'triangle', 0.18 * sc, 'sfx', 420, 0.01);
      this.playFilteredBrownNoise(0.18, 'bandpass', 2200, 0.24 * sc, 0, 480, 2.2);
    } else if (kind === 'kinetic_heavy') {
      // Heavy AP shell penetrating steel armor plate
      this.playTone(130, 0.22, 'sine', 0.52 * sc, 'sfx', 32);
      this.playFilteredBrownNoise(0.24, 'lowpass', 780, 0.46 * sc, 0, 120, 0.9);
      this.playTone(880, 0.065, 'triangle', 0.18 * sc, 'sfx', 420, 0.012);
    } else {
      this.playTone(155, 0.2, 'sine', 0.48 * sc, 'sfx', 38);
      this.playFilteredBrownNoise(0.22, 'bandpass', 1450, 0.36 * sc, 0, 260, 1.4);
      this.playNoise(0.08, 3200, 0.2 * sc, 'sfx', true, 0, 900);
    }
  }

  public playRicochet(): void {
    // Crisp high-Q steel bullet ricochet whine ("ping-zing!")
    this.playTone(1480 + Math.random() * 260, 0.045, 'sine', 0.18, 'sfx', 2380);
    this.playTone(2150 + Math.random() * 320, 0.13, 'triangle', 0.15, 'sfx', 720, 0.018);
  }

  public playJump(): void {
    this.playTone(95, 0.22, 'sine', 0.36, 'sfx', 220);
    this.playFilteredBrownNoise(0.22, 'bandpass', 360, 0.28, 0, 980, 1.1, 0.02);
  }

  public playLand(): void {
    this.playTone(88, 0.18, 'sine', 0.48, 'sfx', 26);
    this.playFilteredBrownNoise(0.18, 'lowpass', 340, 0.42, 0, 75, 0.9);
  }

  public playHit(shielded = false, highEnergy = false): void {
    if (highEnergy) {
      this.playHighEnergyImpact(shielded ? 'shield_overload' : 'kinetic_heavy');
      return;
    }
    if (shielded) {
      this.playTone(620, 0.14, 'sine', 0.22, 'sfx', 240);
      this.playNoise(0.06, 2600, 0.12, 'sfx', true, 0, 900);
    } else {
      // Heavy metallic hull thud
      this.playTone(128, 0.11, 'sine', 0.34, 'sfx', 44);
      this.playFilteredBrownNoise(0.12, 'lowpass', 880, 0.28, 0, 190, 0.8);
    }
  }

  public playExplosion(big = false): void {
    // Cinematic layered explosion: instant pressure crack + deep sub-bass boom + rolling debris rumble
    this.playTone(big ? 86 : 118, big ? 0.62 : 0.34, 'sine', big ? 0.72 : 0.48, 'sfx', 22);
    this.playFilteredBrownNoise(big ? 0.95 : 0.46, 'lowpass', big ? 620 : 880, big ? 0.78 : 0.56, 0, 62, 0.65);
    this.playNoise(big ? 0.16 : 0.09, big ? 1600 : 2200, big ? 0.46 : 0.3, 'sfx', true, 0, 420);
    if (big) {
      this.playFilteredBrownNoise(0.55, 'bandpass', 420, 0.32, 0.14, 110, 0.8, 0.04);
    }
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
    // Realistic close lightning crack + deep multi-stage rolling thunder rumble
    this.playNoise(0.18, 3400, 0.48, 'sfx', true, 0, 900);
    this.playTone(98, 0.42, 'sine', 0.45, 'sfx', 26);
    this.playFilteredBrownNoise(1.25, 'lowpass', 380, 0.62, 0.04, 58, 0.6, 0.02);
    this.playFilteredBrownNoise(0.85, 'lowpass', 240, 0.38, 0.38, 46, 0.65, 0.08);
  }

  public playRadioCommsBeep(): void {
    if (!this.sfxEnabled) return;
    this.playRadioTone(1680, 0.026, 'sine', 0.14, 2060, 0);
    this.playRadioNoise(0.052, 'bandpass', 1850, 0.18, 0, 1420, 2.0, 0.002);
  }

  private lastRadioVoiceAt = -10_000;

  private setRadioDuck(active: boolean): void {
    if (this.radioDuckActive === active) return;
    this.radioDuckActive = active;
    this.syncGains(active ? 0.05 : 0.2);
  }

  private buildRadioSaturationCurve(): Float32Array<ArrayBuffer> {
    const samples = 1024;
    const curve = new Float32Array(new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT));
    const drive = 3.6;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      // Asymmetric transistor/carbon-mic diode clipping for authentic walkie-talkie grit
      const biased = x + 0.11 * x * x - 0.04 * x * x * x;
      const clipped = Math.tanh(biased * drive) / Math.tanh(drive);
      curve[i] = Math.max(-0.96, Math.min(0.96, clipped * 1.04));
    }
    return curve;
  }

  private ensureRadioNodes(): boolean {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;
    if (this.radioNodesReady && this.radioInputGain && this.radioOutGain) return true;

    const inputGain = ctx.createGain();
    inputGain.gain.value = 1.25;

    // Steep 24dB/oct narrowband walkie-talkie highpass (~390Hz)
    const hp1 = ctx.createBiquadFilter();
    hp1.type = 'highpass';
    hp1.frequency.value = 390;
    if (hp1.Q) hp1.Q.value = 0.85;

    const hp2 = ctx.createBiquadFilter();
    hp2.type = 'highpass';
    hp2.frequency.value = 420;
    if (hp2.Q) hp2.Q.value = 1.1;

    // Classic nasal 2-inch handset horn midrange boost + consonant intelligibility bite
    const midHorn = ctx.createBiquadFilter();
    midHorn.type = 'peaking';
    midHorn.frequency.value = 1460;
    if (midHorn.Q) midHorn.Q.value = 2.1;
    if (midHorn.gain) midHorn.gain.value = 7.5;

    const biteBoost = ctx.createBiquadFilter();
    biteBoost.type = 'peaking';
    biteBoost.frequency.value = 2280;
    if (biteBoost.Q) biteBoost.Q.value = 1.7;
    if (biteBoost.gain) biteBoost.gain.value = 3.5;

    // Steep 24dB/oct narrowband VHF lowpass (~2620Hz)
    const lp1 = ctx.createBiquadFilter();
    lp1.type = 'lowpass';
    lp1.frequency.value = 2680;
    if (lp1.Q) lp1.Q.value = 1.15;

    const lp2 = ctx.createBiquadFilter();
    lp2.type = 'lowpass';
    lp2.frequency.value = 2550;
    if (lp2.Q) lp2.Q.value = 1.35;

    const outGain = ctx.createGain();
    outGain.gain.value = this.getTargetRadioGain();

    inputGain.connect(hp1);
    hp1.connect(hp2);
    hp2.connect(midHorn);
    midHorn.connect(biteBoost);
    biteBoost.connect(lp1);
    lp1.connect(lp2);

    let tail: AudioNode = lp2;
    if (typeof ctx.createWaveShaper === 'function') {
      const shaper = ctx.createWaveShaper();
      shaper.curve = this.buildRadioSaturationCurve();
      shaper.oversample = '2x';
      tail.connect(shaper);
      tail = shaper;
    }

    if (typeof ctx.createDynamicsCompressor === 'function') {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -27;
      comp.knee.value = 6;
      comp.ratio.value = 14;
      comp.attack.value = 0.002;
      comp.release.value = 0.16;
      tail.connect(comp);
      tail = comp;
    }

    tail.connect(outGain);
    outGain.connect(this.masterGain);

    this.radioInputGain = inputGain;
    this.radioOutGain = outGain;
    this.radioNodesReady = true;
    return true;
  }

  private playRadioTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    slideToFreq?: number,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxEnabled) return;
    if (!this.ensureRadioNodes() || !this.radioInputGain) return;

    const startAt = ctx.currentTime + Math.max(0, delaySec);
    const safeDur = Math.max(0.012, duration);
    const safeVol = Math.max(0.002, Math.min(1, volume));
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), startAt);
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), startAt + safeDur);
    }
    gain.gain.setValueAtTime(0.001, startAt);
    gain.gain.linearRampToValueAtTime(safeVol, startAt + Math.min(0.004, safeDur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + safeDur);
    osc.connect(gain);
    gain.connect(this.radioInputGain);
    osc.start(startAt);
    osc.stop(startAt + safeDur + 0.012);
  }

  private playRadioNoise(
    duration: number,
    filterType: BiquadFilterType,
    filterFreq: number,
    volume: number,
    delaySec = 0,
    filterSlideToFreq?: number,
    q = 1.6,
    attackSec = 0.003
  ): void {
    const ctx = this.ensureContext();
    const buf = this.noiseBuffer ?? this.brownNoiseBuffer;
    if (!ctx || !buf || !this.sfxEnabled) return;
    if (!this.ensureRadioNodes() || !this.radioInputGain) return;

    const startAt = ctx.currentTime + Math.max(0, delaySec);
    const safeDur = Math.max(0.012, duration);
    const safeVol = Math.max(0.002, Math.min(1, volume));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, filterFreq), startAt);
    if (filter.Q && typeof filter.Q.setValueAtTime === 'function') {
      filter.Q.setValueAtTime(Math.max(0.2, q), startAt);
    }
    if (filterSlideToFreq !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, filterSlideToFreq), startAt + safeDur);
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, startAt);
    gain.gain.linearRampToValueAtTime(safeVol, startAt + Math.min(attackSec, safeDur * 0.3));
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + safeDur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.radioInputGain);
    src.start(startAt);
    src.stop(startAt + safeDur + 0.015);
  }

  private playWalkieDataBurst(role: RadioVoiceRole, urgent: boolean, delaySec = 0): void {
    if (!this.sfxEnabled) return;
    // Signature military walkie-talkie FSK packet burst (MDC-1200 style) through handset DSP
    const steps =
      role === 'alert' || urgent
        ? [1800, 1200, 1800, 1440, 1800]
        : role === 'pilot'
          ? [1600, 2000, 1600, 2100]
          : [1200, 1750, 1320, 1800];
    steps.forEach((f, idx) => {
      this.playRadioTone(f, 0.013, 'square', 0.075, undefined, delaySec + idx * 0.011);
    });
  }

  public isRadioTransmitting(): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return now < this.radioActiveUntil;
  }

  public playRadioSquelch(
    opening = true,
    urgent = false,
    role: RadioVoiceRole = 'command'
  ): void {
    if (!this.sfxEnabled) return;
    if (opening) {
      // Physical PTT micro-switch snap + crunchy VHF squelch gate hiss + tactical FSK burst
      this.playRadioNoise(0.018, 'bandpass', 2380, 0.34, 0, 1180, 2.6, 0.001);
      this.playTone(138, 0.018, 'triangle', 0.16, 'sfx', 68);
      this.playRadioNoise(0.098, 'bandpass', 1780, 0.3, 0.01, 1380, 1.85, 0.003);
      if (role === 'pilot') {
        this.playWalkieDataBurst(role, urgent, 0.014);
        this.playRadioTone(2020, 0.024, 'sine', 0.12, undefined, 0.062);
      } else if (role === 'alert' || urgent) {
        this.playWalkieDataBurst(role, true, 0.012);
        this.playRadioTone(1820, 0.03, 'sine', 0.14, 2180, 0.068);
      } else if (role === 'wingman') {
        this.playRadioTone(1380, 0.024, 'sine', 0.12, 1740, 0.014);
      } else {
        this.playWalkieDataBurst(role, false, 0.014);
        this.playRadioTone(1520, 0.026, 'sine', 0.12, 1860, 0.062);
      }
    } else {
      // Walkie-talkie unkey squelch tail ("KSHHHHT-chk") + dual-tone Roger beep
      this.playRadioNoise(0.115, 'bandpass', 1740, 0.28, 0, 1080, 2.0, 0.002);
      this.playRadioNoise(0.016, 'highpass', 2400, 0.2, 0.088, 1200, 1.4, 0.001);
      this.playRadioTone(2080, 0.026, 'sine', 0.13, undefined, 0.062);
      this.playRadioTone(1560, 0.034, 'sine', 0.12, 1480, 0.088);
    }
  }

  private triggerRadioWordRipple(urgent = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxEnabled || !this.activeRadioStaticGain || !this.radioInputGain) return;
    const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowPerf - this.lastWordRippleAt < 95) return;
    this.lastWordRippleAt = nowPerf;

    const now = ctx.currentTime;
    const base = urgent ? 0.078 : 0.06;
    // Simulate walkie-talkie AGC pumping & RF flutter around spoken syllables
    this.activeRadioStaticGain.gain.setTargetAtTime(base * 0.62, now, 0.018);
    this.activeRadioStaticGain.gain.setTargetAtTime(base * 1.18, now + 0.07, 0.032);
    this.playRadioNoise(0.016, 'bandpass', 1750 + Math.random() * 680, 0.11 + Math.random() * 0.06, 0, undefined, 2.2);
  }

  private startRadioCarrierBed(
    durationSec: number,
    urgent = false,
    role: RadioVoiceRole = 'command'
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.sfxEnabled) return;
    if (!this.ensureRadioNodes() || !this.radioInputGain) return;

    const now = ctx.currentTime;
    const safeDur = Math.max(0.2, Math.min(12, durationSec));

    // Continuous VHF carrier white static bed inside the distorted walkie-talkie DSP chain
    const staticSrc = ctx.createBufferSource();
    staticSrc.buffer = this.noiseBuffer;
    staticSrc.loop = true;

    const staticBp = ctx.createBiquadFilter();
    staticBp.type = 'bandpass';
    staticBp.frequency.setValueAtTime(role === 'pilot' ? 1820 : 1620, now);
    if (staticBp.Q) staticBp.Q.setValueAtTime(1.45, now);

    const staticGain = ctx.createGain();
    const bedLevel = urgent ? 0.078 : 0.06;
    staticGain.gain.setValueAtTime(0.001, now);
    staticGain.gain.linearRampToValueAtTime(bedLevel, now + 0.03);
    staticGain.gain.setValueAtTime(bedLevel * 0.9, now + Math.max(0.06, safeDur * 0.42));
    staticGain.gain.linearRampToValueAtTime(bedLevel * 1.12, now + Math.max(0.08, safeDur * 0.7));
    staticGain.gain.setValueAtTime(bedLevel, Math.max(now + 0.09, now + safeDur - 0.04));
    staticGain.gain.exponentialRampToValueAtTime(0.001, now + safeDur + 0.05);

    staticSrc.connect(staticBp);
    staticBp.connect(staticGain);
    staticGain.connect(this.radioInputGain);
    staticSrc.start(now);
    staticSrc.stop(now + safeDur + 0.07);
    this.activeRadioStaticSrc = staticSrc;
    this.activeRadioStaticGain = staticGain;

    // Armored alternator / cockpit avionics hum + faint heterodyne carrier whistle inside DSP
    const humOsc = ctx.createOscillator();
    humOsc.type = 'sawtooth';
    humOsc.frequency.setValueAtTime(role === 'pilot' ? 400 : 192, now);
    const humGain = ctx.createGain();
    humGain.gain.setValueAtTime(0.001, now);
    humGain.gain.linearRampToValueAtTime(role === 'pilot' ? 0.015 : 0.02, now + 0.035);
    humGain.gain.setValueAtTime(role === 'pilot' ? 0.015 : 0.02, Math.max(now + 0.05, now + safeDur - 0.04));
    humGain.gain.exponentialRampToValueAtTime(0.001, now + safeDur + 0.04);
    humOsc.connect(humGain);
    humGain.connect(this.radioInputGain);
    humOsc.start(now);
    humOsc.stop(now + safeDur + 0.05);
    this.activeRadioHumOsc = humOsc;

    // Subtle intermittent RF crackle pops during voice transmission
    const crackleCount = Math.min(8, Math.max(3, Math.floor(safeDur * 2.2)));
    for (let i = 0; i < crackleCount; i++) {
      const delay = 0.1 + Math.random() * Math.max(0.15, safeDur - 0.2);
      this.playRadioNoise(
        0.014 + Math.random() * 0.022,
        'bandpass',
        1750 + Math.random() * 920,
        0.11 + Math.random() * 0.08,
        delay,
        undefined,
        2.1,
        0.001
      );
    }
  }

  private stopActiveRadioNodes(playCloseSquelch = false): void {
    if (this.activeRadioEndTimer !== null) {
      globalThis.clearTimeout(this.activeRadioEndTimer);
      this.activeRadioEndTimer = null;
    }
    if (this.activeRadioStaticSrc) {
      try {
        this.activeRadioStaticSrc.stop();
      } catch {
        // already stopped
      }
      this.activeRadioStaticSrc = null;
    }
    this.activeRadioStaticGain = null;
    if (this.activeRadioHumOsc) {
      try {
        this.activeRadioHumOsc.stop();
      } catch {
        // already stopped
      }
      this.activeRadioHumOsc = null;
    }
    this.radioActiveUntil = 0;
    this.setRadioDuck(false);
    if (playCloseSquelch) {
      this.playRadioSquelch(false);
    }
  }

  private pickOfflineSpanishVoice(
    voices: SpeechSynthesisVoice[],
    role: RadioVoiceRole
  ): SpeechSynthesisVoice | undefined {
    const esVoices = voices.filter((v) => /^es/i.test(v.lang));
    if (esVoices.length === 0) return undefined;

    // Prefer genuinely local offline voices when available
    const localEs = esVoices.filter((v) => v.localService);
    const pool = localEs.length > 0 ? localEs : esVoices;
    const regionalPool = pool.filter((v) => /^es[-_](ES|MX|US|AR|419)/i.test(v.lang));
    const finalPool = regionalPool.length > 0 ? regionalPool : pool;

    const roleOffset: Record<RadioVoiceRole, number> = {
      command: 0,
      wingman: 1,
      pilot: 2,
      alert: 3,
    };
    return finalPool[roleOffset[role] % finalPool.length];
  }

  private speakOfflineRadioVoice(
    text: string,
    priority: 'normal' | 'high',
    sessionSeq: number,
    role: RadioVoiceRole = 'command'
  ): void {
    if (!this.sfxEnabled || this.radioSessionSeq !== sessionSeq) return;
    const synth =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
        ? window.speechSynthesis
        : null;
    if (synth && priority !== 'high' && (synth.speaking || synth.pending)) {
      return;
    }

    const estDur = Math.max(1.2, Math.min(4.8, text.length * 0.058));
    const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.radioActiveUntil = nowPerf + estDur * 1000;
    this.setRadioDuck(true);
    this.playRadioSquelch(true, priority === 'high', role);
    this.startRadioCarrierBed(estDur, priority === 'high', role);

    let handledBySynth = false;
    try {
      if (synth) {
        if (priority === 'high') {
          synth.cancel();
        }
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'es-ES';
        utter.rate =
          role === 'alert'
            ? 1.16
            : role === 'wingman'
              ? 1.13
              : role === 'pilot'
                ? 1.09
                : 1.05;
        utter.pitch =
          role === 'command'
            ? 0.76
            : role === 'alert'
              ? 1.02
              : role === 'pilot'
                ? 0.88
                : 0.94;
        utter.volume = Math.max(0.18, Math.min(1, this.masterVolume * this.sfxVolume * 0.9));
        const voices = synth.getVoices?.() ?? [];
        const selected = this.pickOfflineSpanishVoice(voices, role);
        if (selected) utter.voice = selected;
        utter.onboundary = () => {
          if (this.radioSessionSeq === sessionSeq) {
            this.triggerRadioWordRipple(priority === 'high');
          }
        };
        utter.onend = () => {
          if (this.radioSessionSeq === sessionSeq) {
            this.stopActiveRadioNodes(true);
          }
        };
        utter.onerror = () => {
          if (this.radioSessionSeq === sessionSeq) {
            this.stopActiveRadioNodes(true);
          }
        };
        synth.speak(utter);
        handledBySynth = true;
      }
    } catch {
      // Ignore speech synthesis errors on restricted platforms
    }

    const safetyMs = handledBySynth ? Math.ceil((estDur + 2.2) * 1000) : Math.ceil(estDur * 1000);
    this.activeRadioEndTimer = globalThis.setTimeout(() => {
      if (this.radioSessionSeq === sessionSeq) {
        this.stopActiveRadioNodes(true);
      }
    }, safetyMs);
  }

  public speakTacticalCallout(
    text: string,
    priority: 'normal' | 'high' = 'normal',
    role: RadioVoiceRole = 'command'
  ): void {
    const cleanText = text.trim();
    if (!this.sfxEnabled || !cleanText) return;

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const cooldownMs = priority === 'high' ? 1600 : 3500;
    if (now - this.lastRadioVoiceAt < cooldownMs) return;

    if (priority === 'normal' && this.isRadioTransmitting()) {
      return;
    }

    this.lastRadioVoiceAt = now;
    const seq = ++this.radioSessionSeq;

    if (priority === 'high') {
      this.stopActiveRadioNodes(false);
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis?.cancel?.();
        }
      } catch {
        // ignore
      }
    }

    this.speakOfflineRadioVoice(cleanText, priority, seq, role);
  }

  public stopTacticalVoice(): void {
    this.radioSessionSeq++;
    this.stopActiveRadioNodes(false);
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis?.cancel?.();
      }
    } catch {
      // ignore
    }
  }

  public playTacticalVoiceComms(kind: 'enemy_incoming' | 'boss_alert' | 'shields_down' | 'victory' | 'reload' | 'level_up'): void {
    if (!this.sfxEnabled) return;
    // Authentic distorted walkie-talkie VHF telemetry chirps & carrier squelch
    const urgent = kind === 'boss_alert' || kind === 'shields_down';
    const role: RadioVoiceRole = urgent ? 'alert' : kind === 'victory' ? 'pilot' : 'command';
    this.playRadioSquelch(true, urgent, role);
    if (kind === 'boss_alert') {
      this.playRadioTone(960, 0.065, 'sawtooth', 0.18, 1340, 0.07);
      this.playRadioTone(960, 0.065, 'sawtooth', 0.18, 1340, 0.16);
      this.playRadioNoise(0.18, 'bandpass', 1650, 0.22, 0.04, 1280, 1.8);
    } else if (kind === 'shields_down') {
      this.playRadioTone(760, 0.075, 'triangle', 0.18, 390, 0.055);
      this.playRadioTone(520, 0.09, 'triangle', 0.17, 290, 0.135);
    } else if (kind === 'victory') {
      this.playRadioTone(1360, 0.04, 'sine', 0.14, undefined, 0.055);
      this.playRadioTone(1820, 0.06, 'sine', 0.15, 2040, 0.105);
    } else {
      this.playRadioTone(1520, 0.034, 'sine', 0.13, 1820, 0.055);
    }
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

  public setAmbientEnabled(enabled: boolean): void {
    this.ambientEnabled = enabled;
    if (!enabled && this.ctx) {
      const now = this.ctx.currentTime;
      this.ambientNoiseGain?.gain.setTargetAtTime(0, now, 0.05);
      this.ambientDroneGain?.gain.setTargetAtTime(0, now, 0.05);
    }
  }

  private ensureAmbientNodes(): void {
    if (this.ambientNodesReady || !this.ctx || !this.ambientGain || !this.noiseBuffer) return;
    this.ambientNodesReady = true;

    const ctx = this.ctx;
    // Use seamless 2.5s brown/pink noise for realistic weather, storm wind & heavy diesel engine texture
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.brownNoiseBuffer ?? this.noiseBuffer;
    noiseSrc.loop = true;

    this.ambientFilter = ctx.createBiquadFilter();
    this.ambientFilter.type = 'lowpass';
    this.ambientFilter.frequency.value = 460;
    this.ambientFilter.Q.value = 1.0;

    this.ambientNoiseGain = ctx.createGain();
    this.ambientNoiseGain.gain.value = 0;

    noiseSrc.connect(this.ambientFilter);
    this.ambientFilter.connect(this.ambientNoiseGain);
    this.ambientNoiseGain.connect(this.ambientGain);

    const treadNoiseFilter = ctx.createBiquadFilter();
    treadNoiseFilter.type = 'bandpass';
    treadNoiseFilter.frequency.value = 260;
    treadNoiseFilter.Q.value = 1.5;
    this.treadNoiseGain = ctx.createGain();
    this.treadNoiseGain.gain.value = 0;
    noiseSrc.connect(treadNoiseFilter);
    treadNoiseFilter.connect(this.treadNoiseGain);
    this.treadNoiseGain.connect(this.ambientGain);

    this.ambientLfo = ctx.createOscillator();
    this.ambientLfo.type = 'sine';
    this.ambientLfo.frequency.value = 0.18;
    this.ambientLfoGain = ctx.createGain();
    this.ambientLfoGain.gain.value = 160;
    this.ambientLfo.connect(this.ambientLfoGain);
    this.ambientLfoGain.connect(this.ambientFilter.frequency);

    this.ambientDroneOsc = ctx.createOscillator();
    this.ambientDroneOsc.type = 'triangle';
    this.ambientDroneOsc.frequency.value = 52;
    this.ambientDroneGain = ctx.createGain();
    this.ambientDroneGain.gain.value = 0;
    this.ambientDroneOsc.connect(this.ambientDroneGain);
    this.ambientDroneGain.connect(this.ambientGain);

    // Deeper realistic diesel tank engine rumble
    this.treadOsc = ctx.createOscillator();
    this.treadOsc.type = 'sawtooth';
    this.treadOsc.frequency.value = 28;
    this.treadFilter = ctx.createBiquadFilter();
    this.treadFilter.type = 'lowpass';
    this.treadFilter.frequency.value = 115;
    this.treadGain = ctx.createGain();
    this.treadGain.gain.value = 0;
    this.treadOsc.connect(this.treadFilter);
    this.treadFilter.connect(this.treadGain);
    this.treadGain.connect(this.ambientGain);

    noiseSrc.start();
    this.ambientLfo.start();
    this.ambientDroneOsc.start();
    this.treadOsc.start();
  }

  public updateAmbientAndMovementAudio(
    biome: string,
    speedRatio: number,
    active: boolean,
    weather = 'clear'
  ): void {
    this.ambientActive = active;
    if (!active || !this.sfxEnabled || this.musicPaused) {
      if (this.ctx && this.ambientGain) {
        this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
      }
      return;
    }
    if (!this.ctx || !this.ambientGain || this.ctx.state !== 'running') {
      return;
    }
    this.ensureAmbientNodes();
    const now = this.ctx.currentTime;
    this.ambientGain.gain.setTargetAtTime(this.getTargetAmbientBusGain(), now, 0.08);

    let filterType: BiquadFilterType = 'lowpass';
    let filterFreq = 360;
    let filterQ = 1.2;
    let noiseVol = 0.08;
    let lfoFreq = 0.2;
    let lfoDepth = 120;
    let droneFreq = 60;
    let droneVol = 0.04;

    switch (biome) {
      case 'volcano':
        filterType = 'lowpass';
        filterFreq = 250;
        filterQ = 1.5;
        noiseVol = 0.14;
        lfoFreq = 0.24;
        lfoDepth = 95;
        droneFreq = 52;
        droneVol = 0.12;
        break;
      case 'foundry':
        filterType = 'bandpass';
        filterFreq = 390;
        filterQ = 2.1;
        noiseVol = 0.1;
        lfoFreq = 0.38;
        lfoDepth = 110;
        droneFreq = 68;
        droneVol = 0.11;
        break;
      case 'coast':
        filterType = 'lowpass';
        filterFreq = 520;
        filterQ = 0.85;
        noiseVol = 0.17;
        lfoFreq = 0.16;
        lfoDepth = 220;
        droneFreq = 92;
        droneVol = 0.02;
        break;
      case 'desert':
      case 'highway':
        filterType = 'bandpass';
        filterFreq = 680;
        filterQ = 2.5;
        noiseVol = 0.13;
        lfoFreq = 0.22;
        lfoDepth = 240;
        droneFreq = 110;
        droneVol = 0.015;
        break;
      case 'glacier':
        filterType = 'bandpass';
        filterFreq = 1120;
        filterQ = 3.2;
        noiseVol = 0.12;
        lfoFreq = 0.3;
        lfoDepth = 280;
        droneFreq = 196;
        droneVol = 0.025;
        break;
      case 'citadel':
        filterType = 'bandpass';
        filterFreq = 460;
        filterQ = 2.0;
        noiseVol = 0.07;
        lfoFreq = 0.28;
        lfoDepth = 130;
        droneFreq = 82.4;
        droneVol = 0.085;
        break;
      case 'forest':
        filterType = 'bandpass';
        filterFreq = 840;
        filterQ = 1.4;
        noiseVol = 0.1;
        lfoFreq = 0.19;
        lfoDepth = 210;
        droneFreq = 130;
        droneVol = 0.01;
        break;
      default:
        filterType = 'lowpass';
        filterFreq = 330;
        filterQ = 1.2;
        noiseVol = 0.08;
        lfoFreq = 0.18;
        lfoDepth = 100;
        droneFreq = 58;
        droneVol = 0.045;
        break;
    }

    if (weather === 'rain' || weather === 'acid_rain') {
      filterFreq += weather === 'acid_rain' ? 840 : 650;
      noiseVol += 0.085;
    } else if (weather === 'sandstorm' || weather === 'ash') {
      filterFreq += weather === 'ash' ? 190 : 280;
      noiseVol += 0.065;
    } else if (weather === 'snow') {
      filterFreq += 160;
      noiseVol += 0.04;
    }

    if (this.ambientFilter) {
      if (this.ambientFilter.type !== filterType) {
        this.ambientFilter.type = filterType;
      }
      this.ambientFilter.frequency.setTargetAtTime(filterFreq, now, 0.25);
      this.ambientFilter.Q.setTargetAtTime(filterQ, now, 0.25);
    }
    this.ambientLfo?.frequency.setTargetAtTime(lfoFreq, now, 0.25);
    this.ambientLfoGain?.gain.setTargetAtTime(lfoDepth, now, 0.25);
    this.ambientNoiseGain?.gain.setTargetAtTime(this.ambientEnabled ? noiseVol : 0, now, 0.18);
    this.ambientDroneOsc?.frequency.setTargetAtTime(droneFreq, now, 0.25);
    this.ambientDroneGain?.gain.setTargetAtTime(this.ambientEnabled ? droneVol : 0, now, 0.18);

    const clampedSpd = Math.max(0, Math.min(1, Number.isFinite(speedRatio) ? speedRatio : 0));
    this.treadOsc?.frequency.setTargetAtTime(27 + clampedSpd * 34, now, 0.08);
    this.treadFilter?.frequency.setTargetAtTime(105 + clampedSpd * 135, now, 0.08);
    this.treadGain?.gain.setTargetAtTime(clampedSpd > 0.05 ? 0.08 + clampedSpd * 0.16 : 0.028, now, 0.08);
    this.treadNoiseGain?.gain.setTargetAtTime(clampedSpd > 0.05 ? 0.02 + clampedSpd * 0.11 : 0.008, now, 0.08);
  }

  public playDistantThunder(): void {
    if (!this.sfxEnabled || !this.ambientEnabled || this.musicPaused) return;
    this.playFilteredBrownNoise(1.45, 'lowpass', 210, 0.28, 0.04, 48, 0.6, 0.14);
    this.playFilteredBrownNoise(1.1, 'lowpass', 155, 0.18, 0.42, 42, 0.7, 0.18);
  }

  public playBiomeWeatherAccent(biome: string, weather = 'clear'): void {
    if (!this.sfxEnabled || !this.ambientEnabled || this.musicPaused) return;
    if (weather === 'sandstorm') {
      this.playFilteredBrownNoise(1.1, 'bandpass', 760, 0.14, 0, 1280, 2.4, 0.25);
      return;
    }
    if (weather === 'rain' || weather === 'acid_rain') {
      this.playFilteredBrownNoise(0.65, 'bandpass', weather === 'acid_rain' ? 2100 : 1650, 0.11, 0, 920, 1.8, 0.1);
      return;
    }
    switch (biome) {
      case 'volcano':
        this.playFilteredBrownNoise(0.7, 'lowpass', 180, 0.16, 0, 72, 0.9, 0.12);
        this.playTone(92 + Math.random() * 28, 0.16, 'triangle', 0.06, 'sfx', 48);
        break;
      case 'foundry':
        // Distant muffled industrial steam hiss / steel clang
        this.playTone(220 + Math.random() * 60, 0.26, 'triangle', 0.045, 'sfx', 182);
        this.playFilteredBrownNoise(0.45, 'bandpass', 1250, 0.075, 0.05, 580, 2.2, 0.04);
        break;
      case 'glacier':
        // Crisp wind howl & subtle ice creak
        this.playFilteredBrownNoise(0.95, 'bandpass', 1320, 0.1, 0, 880, 3.6, 0.22);
        this.playTone(980 + Math.random() * 260, 0.14, 'sine', 0.035, 'sfx', 640, 0.18);
        break;
      case 'coast':
        // Slow rolling coastal wave swell
        this.playFilteredBrownNoise(1.4, 'lowpass', 580, 0.13, 0, 210, 0.8, 0.45);
        break;
      case 'forest':
        // Breeze through pine/foliage canopy
        this.playFilteredBrownNoise(0.9, 'bandpass', 920, 0.09, 0, 620, 1.5, 0.28);
        break;
      case 'citadel':
        // Subtle reactor harmonic hum pulse
        this.playTone(110, 0.42, 'sine', 0.055, 'sfx', 123.47);
        break;
      case 'desert':
      case 'highway':
        this.playFilteredBrownNoise(0.95, 'bandpass', 640, 0.1, 0, 980, 2.6, 0.24);
        break;
      default:
        this.playFilteredBrownNoise(0.75, 'lowpass', 320, 0.075, 0, 180, 1.1, 0.18);
        break;
    }
  }

  public playComboStreakCue(combo: number, milestone = false): void {
    if (!this.sfxEnabled || combo < 2) return;
    const scaleNotes = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51];
    const idx = Math.min(scaleNotes.length - 1, Math.max(0, combo - 2));
    const base = scaleNotes[idx];
    this.playTone(base, 0.075, 'triangle', 0.18, 'sfx', base * 1.06);
    if (milestone) {
      this.playTone(base * 1.25, 0.1, 'square', 0.14, 'sfx', undefined, 0.045);
      this.playTone(base * 1.5, 0.18, 'triangle', 0.2, 'sfx', base * 1.58, 0.095);
    }
  }

  public stopAmbientAndTread(): void {
    this.ambientActive = false;
    if (this.ctx && this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }
}

export const soundEngine = new SoundEngine();
