import { afterEach, describe, expect, it } from 'vitest';
import { CHIPTUNE_SFX_PRESETS, SoundEngine } from '../src/audio/soundEngine';
import { DEFAULT_HUD_SETTINGS, resolveHudOpacityClass } from '../src/data/constants';
import { normalizeProfile } from '../src/services/apiClient';

interface RecordedOscillator {
  type: OscillatorType;
  startFreqs: number[];
  rampFreqs: number[];
  detunes: number[];
  startTimes: number[];
}

function installMockAudioWindow() {
  const oscillators: RecordedOscillator[] = [];
  const bufferSources: { startTimes: number[]; filterTypes: BiquadFilterType[]; filterFreqs: number[] }[] = [];
  const filters: { type: BiquadFilterType; freqs: number[] }[] = [];
  const waveShapers: { curve: Float32Array | null; oversample: OverSampleType }[] = [];
  const compressors: { ratio: number; threshold: number }[] = [];

  class FakeAudioParam {
    value = 0;
    private onSet?: (v: number, t: number) => void;
    private onRamp?: (v: number, t: number) => void;
    constructor(onSet?: (v: number, t: number) => void, onRamp?: (v: number, t: number) => void) {
      this.onSet = onSet;
      this.onRamp = onRamp;
    }
    setValueAtTime(v: number, t: number) {
      this.value = v;
      this.onSet?.(v, t);
    }
    linearRampToValueAtTime(v: number) {
      this.value = v;
    }
    exponentialRampToValueAtTime(v: number, t: number) {
      this.value = v;
      this.onRamp?.(v, t);
    }
    setTargetAtTime(v: number) {
      this.value = v;
    }
  }

  class FakeAudioContext {
    currentTime = 1.0;
    sampleRate = 44100;
    state: AudioContextState = 'running';
    destination = {};
    resume = () => Promise.resolve();

    createGain() {
      return {
        gain: new FakeAudioParam(),
        connect: () => {},
      };
    }

    createBuffer(_channels: number, length: number) {
      const data = new Float32Array(length);
      return {
        getChannelData: () => data,
      };
    }

    createOscillator() {
      const rec: RecordedOscillator = {
        type: 'sine',
        startFreqs: [],
        rampFreqs: [],
        detunes: [],
        startTimes: [],
      };
      oscillators.push(rec);
      return {
        get type() {
          return rec.type;
        },
        set type(t: OscillatorType) {
          rec.type = t;
        },
        frequency: new FakeAudioParam(
          (v) => rec.startFreqs.push(v),
          (v) => rec.rampFreqs.push(v)
        ),
        detune: new FakeAudioParam((v) => rec.detunes.push(v)),
        connect: () => {},
        start: (t = 0) => rec.startTimes.push(t),
        stop: () => {},
      };
    }

    createBiquadFilter() {
      const filterRec = {
        type: 'lowpass' as BiquadFilterType,
        freqs: [] as number[],
      };
      filters.push(filterRec);
      return {
        get type() {
          return filterRec.type;
        },
        set type(t: BiquadFilterType) {
          filterRec.type = t;
        },
        frequency: new FakeAudioParam((v) => filterRec.freqs.push(v)),
        Q: new FakeAudioParam(),
        gain: new FakeAudioParam(),
        connect: () => {},
        _rec: filterRec,
      };
    }

    createWaveShaper() {
      const shaperRec: { curve: Float32Array | null; oversample: OverSampleType } = {
        curve: null,
        oversample: 'none',
      };
      waveShapers.push(shaperRec);
      return {
        get curve() {
          return shaperRec.curve;
        },
        set curve(c: Float32Array | null) {
          shaperRec.curve = c;
        },
        get oversample() {
          return shaperRec.oversample;
        },
        set oversample(o: OverSampleType) {
          shaperRec.oversample = o;
        },
        connect: () => {},
      };
    }

    createDynamicsCompressor() {
      const compRec = { ratio: 1, threshold: 0 };
      compressors.push(compRec);
      return {
        threshold: {
          get value() {
            return compRec.threshold;
          },
          set value(v: number) {
            compRec.threshold = v;
          },
        },
        knee: { value: 0 },
        ratio: {
          get value() {
            return compRec.ratio;
          },
          set value(v: number) {
            compRec.ratio = v;
          },
        },
        attack: { value: 0 },
        release: { value: 0 },
        connect: () => {},
      };
    }

    createBufferSource() {
      const srcRec = {
        startTimes: [] as number[],
        filterTypes: [] as BiquadFilterType[],
        filterFreqs: [] as number[],
      };
      bufferSources.push(srcRec);
      return {
        buffer: null,
        connect: (node: { _rec?: { type: BiquadFilterType; freqs: number[] } }) => {
          if (node._rec) {
            srcRec.filterTypes.push(node._rec.type);
            srcRec.filterFreqs.push(...node._rec.freqs);
          }
        },
        start: (t = 0) => srcRec.startTimes.push(t),
        stop: () => {},
      };
    }
  }

  (globalThis as unknown as { window?: unknown }).window = {
    AudioContext: FakeAudioContext,
    setInterval: () => 1,
    clearInterval: () => {},
  };

  return { oscillators, bufferSources, filters, waveShapers, compressors };
}

afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window;
});

describe('SoundEngine pause & volume controls', () => {
  it('clamps master, music, and sfx volumes between 0 and 1', () => {
    const engine = new SoundEngine();
    engine.setVolumes({ master: 1.8, music: -0.4, sfx: 0.42 });

    expect(engine.getVolumes()).toEqual({
      master: 1,
      music: 0,
      sfx: 0.42,
    });

    engine.setSettings(true, false, 0.65, 0.5, 0.9);
    expect(engine.getVolumes()).toEqual({
      master: 0.65,
      music: 0.5,
      sfx: 0.9,
    });
  });

  it('pauses and resumes background music while preserving active music state', () => {
    const engine = new SoundEngine();
    expect(engine.isMusicPaused()).toBe(false);
    expect(engine.getMusicState()).toBe('stopped');

    engine.setMusicState('combat');
    expect(engine.getMusicState()).toBe('combat');

    engine.setMusicPaused(true);
    expect(engine.isMusicPaused()).toBe(true);
    expect(engine.getMusicState()).toBe('combat');

    // State transitions while paused preserve state and remain paused until resumed
    engine.setMusicState('boss');
    expect(engine.getMusicState()).toBe('boss');
    expect(engine.isMusicPaused()).toBe(true);

    engine.setMusicPaused(false);
    expect(engine.isMusicPaused()).toBe(false);
    expect(engine.getMusicState()).toBe('boss');
  });

  it('normalizes persisted profile volume fields with safe defaults and bounds', () => {
    const defaults = normalizeProfile({});
    expect(defaults.masterVolume).toBe(0.85);
    expect(defaults.musicVolume).toBe(0.75);
    expect(defaults.sfxVolume).toBe(0.85);

    const clamped = normalizeProfile({
      masterVolume: 2.5,
      musicVolume: -1,
      sfxVolume: 0.35,
    });
    expect(clamped.masterVolume).toBe(1);
    expect(clamped.musicVolume).toBe(0);
    expect(clamped.sfxVolume).toBe(0.35);
  });

  it('normalizes battle HUD customization settings and resolves opacity utility classes', () => {
    const defaults = normalizeProfile({});
    expect(defaults.hudSettings).toEqual(DEFAULT_HUD_SETTINGS);

    const custom = normalizeProfile({
      hudSettings: {
        opacity: 0.05,
        layout: 'invalid_preset' as never,
        radarPosition: 'bottom_right',
        killFeedPosition: 'nope' as never,
        showRadar: false,
        showKillFeed: true,
        showSquadStrip: false,
        compactTopBar: true,
      },
    });

    expect(custom.hudSettings).toEqual({
      opacity: 0.25,
      layout: 'standard',
      radarPosition: 'bottom_right',
      killFeedPosition: 'top_right',
      showRadar: false,
      showKillFeed: true,
      showSquadStrip: false,
      compactTopBar: true,
      touchLeftHanded: false,
      touchOpacity: 0.9,
      touchScale: 1,
    });

    expect(resolveHudOpacityClass(0.25)).toBe('opacity-25');
    expect(resolveHudOpacityClass(0.9)).toBe('opacity-90');
    expect(resolveHudOpacityClass(1.5)).toBe('opacity-100');
  });

  it('preserves railgun and mortar turrets when normalizing player configs', () => {
    const base = normalizeProfile({});
    const normalized = normalizeProfile({
      players: [
        { ...base.players[0], turret: 'railgun' },
        { ...base.players[1], turret: 'mortar' },
        { ...base.players[2], turret: 'unknown_weapon' as never },
        base.players[3],
      ],
    });

    expect(normalized.players[0].turret).toBe('railgun');
    expect(normalized.players[1].turret).toBe('mortar');
    expect(normalized.players[2].turret).toBe('precision');
  });
});

describe('SoundEngine chiptune laser cannon & high-energy impact SFX', () => {
  it('defines distinct 16-bit chiptune presets for laser cannons and high-energy impacts', () => {
    const laser = CHIPTUNE_SFX_PRESETS.laser_cannon;
    const heavyLaser = CHIPTUNE_SFX_PRESETS.laser_heavy;
    const kinetic = CHIPTUNE_SFX_PRESETS.high_energy_kinetic;
    const plasma = CHIPTUNE_SFX_PRESETS.high_energy_plasma;
    const shield = CHIPTUNE_SFX_PRESETS.high_energy_shield;

    expect(laser.category).toBe('laser');
    expect(heavyLaser.category).toBe('laser');
    expect(kinetic.category).toBe('impact');
    expect(plasma.category).toBe('impact');
    expect(shield.category).toBe('impact');

    // Unique primary carrier frequencies across presets
    const primaryFreqs = [
      laser.tones[1].freq,
      heavyLaser.tones[1].freq,
      kinetic.tones[0].freq,
      plasma.tones[0].freq,
      shield.tones[0].freq,
    ];
    expect(new Set(primaryFreqs).size).toBe(primaryFreqs.length);

    // Every layer has valid positive frequencies, durations, and normalized volumes
    for (const preset of Object.values(CHIPTUNE_SFX_PRESETS)) {
      expect(preset.tones.length).toBeGreaterThanOrEqual(3);
      for (const tone of preset.tones) {
        expect(tone.freq).toBeGreaterThanOrEqual(20);
        expect(tone.duration).toBeGreaterThan(0);
        expect(tone.volume).toBeGreaterThan(0);
        expect(tone.volume).toBeLessThanOrEqual(1);
      }
      expect(preset.noises.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('safely executes laser and high-energy SFX when AudioContext is unavailable', () => {
    const engine = new SoundEngine();
    expect(() => {
      engine.playShot('laser');
      engine.playShot('plasma');
      engine.playLaserCannon(false);
      engine.playLaserCannon(true, 1.2);
      engine.playHighEnergyImpact('kinetic_heavy');
      engine.playHighEnergyImpact('plasma_crit');
      engine.playHighEnergyImpact('shield_overload');
      engine.playHit(false, true);
      engine.playHit(true, true);
    }).not.toThrow();
  });

  it('synthesizes layered modern oscillators and filtered noise bursts for laser & impact SFX', () => {
    const { oscillators, bufferSources } = installMockAudioWindow();
    const engine = new SoundEngine();

    engine.playShot('laser');
    expect(oscillators.length).toBe(2);
    expect(bufferSources.length).toBe(2);
    expect(oscillators.map((o) => o.type)).toEqual(['sine', 'sawtooth']);
    expect(oscillators[0].startFreqs[0]).toBe(240);
    expect(oscillators[0].rampFreqs[0]).toBe(52);
    expect(oscillators[1].startFreqs[0]).toBe(1280);
    expect(oscillators[1].rampFreqs[0]).toBe(190);
    expect(bufferSources[0].filterTypes).toContain('bandpass');
    expect(bufferSources[0].filterFreqs[0]).toBe(2400);

    oscillators.length = 0;
    bufferSources.length = 0;

    engine.playHighEnergyImpact('plasma_crit', 1.1);
    expect(oscillators.length).toBe(1);
    expect(bufferSources.length).toBe(2);
    expect(oscillators[0].type).toBe('sine');
    expect(oscillators[0].startFreqs[0]).toBe(155);
    expect(oscillators[0].rampFreqs[0]).toBe(38);
    expect(bufferSources[0].filterTypes).toContain('bandpass');
    expect(bufferSources[0].filterFreqs[0]).toBe(1450);
  });

  it('skips laser and high-energy SFX synthesis when SFX are muted', () => {
    const { oscillators, bufferSources } = installMockAudioWindow();
    const engine = new SoundEngine();
    engine.setSettings(true, false);

    engine.playShot('plasma');
    engine.playHighEnergyImpact('shield_overload');
    engine.playHit(true, true);

    expect(oscillators.length).toBe(0);
    expect(bufferSources.length).toBe(0);
  });

  it('preserves valid passive modules and defaults invalid values to none when normalizing profile', () => {
    const base = normalizeProfile({});
    const normalized = normalizeProfile({
      players: [
        { ...base.players[0], passiveModule: 'recycler' },
        { ...base.players[1], passiveModule: 'shock_boots' },
        { ...base.players[2], passiveModule: 'cryo_core' },
        { ...base.players[3], passiveModule: 'flank_optics' },
      ],
    });
    expect(normalized.players.map((p) => p.passiveModule)).toEqual([
      'recycler',
      'shock_boots',
      'cryo_core',
      'flank_optics',
    ]);

    const invalid = normalizeProfile({
      players: [
        { ...base.players[0], passiveModule: 'not_a_module' as never },
        base.players[1],
        base.players[2],
        base.players[3],
      ],
    });
    expect(invalid.players[0].passiveModule).toBe('none');
  });

  it('plays ready chimes, charge shot cues, and flank crit SFX safely and synthesizes tones', () => {
    const headless = new SoundEngine();
    expect(() => {
      headless.playReadyChime('ability');
      headless.playReadyChime('airstrike');
      headless.playChargeShot('ready');
      headless.playChargeShot('release');
      headless.playFlankCrit(false);
      headless.playFlankCrit(true);
    }).not.toThrow();

    const { oscillators } = installMockAudioWindow();
    const engine = new SoundEngine();
    engine.playReadyChime('ability');
    engine.playReadyChime('airstrike');
    engine.playChargeShot('ready');
    engine.playChargeShot('release');
    engine.playFlankCrit(false);
    engine.playFlankCrit(true);
    expect(oscillators.length).toBeGreaterThanOrEqual(6);
  });

  it('normalizes colorblindMode, loadout presets, and dailyContracts safely', () => {
    const base = normalizeProfile({});
    const normalized = normalizeProfile({
      colorblindMode: true,
      players: [
        {
          ...base.players[0],
          presets: [
            {
              name: 'Asalto Mk1',
              chassis: 'assault',
              turret: 'railgun',
              passiveModule: 'flank_optics',
              camo: 'cobalt',
              skin: 'standard',
            },
            null,
            null,
          ],
        },
        base.players[1],
        base.players[2],
        base.players[3],
      ],
      dailyContracts: {
        dateKey: '2026-12-19',
        progress: { kill_20: 14 },
        claimed: ['boss_1'],
      },
    });
    expect(normalized.colorblindMode).toBe(true);
    expect(normalized.players[0].presets?.[0]?.turret).toBe('railgun');
    expect(normalized.players[0].presets?.[0]?.passiveModule).toBe('flank_optics');
    expect(normalized.dailyContracts?.dateKey).toBe('2026-12-19');
    expect(normalized.dailyContracts?.progress.kill_20).toBe(14);
    expect(normalized.dailyContracts?.claimed).toEqual(['boss_1']);

    const badDate = normalizeProfile({
      dailyContracts: { dateKey: 'not-a-date', progress: {}, claimed: [] },
    });
    expect(badDate.dailyContracts).toBeUndefined();
  });

  it('supports Jukebox track overrides and normalizes engineer, flamer, escort_drone, and loginStreak', () => {
    const engine = new SoundEngine();
    expect(engine.getJukeboxTrack()).toBe('auto');
    engine.setMusicState('combat');
    expect(engine.getEffectiveMusicState()).toBe('combat');
    engine.setJukeboxTrack('boss');
    expect(engine.getEffectiveMusicState()).toBe('boss');
    engine.setMusicState('stopped');
    expect(engine.getEffectiveMusicState()).toBe('stopped');

    const base = normalizeProfile({});
    const normalized = normalizeProfile({
      jukeboxTrack: 'menu',
      loginStreak: { streak: 4, lastDateKey: '2026-12-19', claimedDateKey: '2026-12-19' },
      players: [
        {
          ...base.players[0],
          chassis: 'engineer',
          turret: 'flamer',
          passiveModule: 'escort_drone',
        },
        base.players[1],
        base.players[2],
        base.players[3],
      ],
    });
    expect(normalized.jukeboxTrack).toBe('menu');
    expect(normalized.loginStreak?.streak).toBe(4);
    expect(normalized.players[0].chassis).toBe('engineer');
    expect(normalized.players[0].turret).toBe('flamer');
    expect(normalized.players[0].passiveModule).toBe('escort_drone');
  });

  it('normalizes arc turret, new camos, projectile trails, and weeklyChallenges', () => {
    const base = normalizeProfile({});
    const normalized = normalizeProfile({
      weeklyChallenges: {
        weekKey: '2026-W51',
        progress: { wk_kills_80: 42 },
        claimed: ['wk_barrels_15'],
      },
      players: [
        {
          ...base.players[0],
          turret: 'arc',
          camo: 'crimson',
          trail: 'plasma',
        },
        {
          ...base.players[1],
          camo: 'desert_gold',
          trail: 'invalid_trail' as never,
        },
        base.players[2],
        base.players[3],
      ],
    });
    expect(normalized.weeklyChallenges?.weekKey).toBe('2026-W51');
    expect(normalized.weeklyChallenges?.progress.wk_kills_80).toBe(42);
    expect(normalized.weeklyChallenges?.claimed).toEqual(['wk_barrels_15']);
    expect(normalized.players[0].turret).toBe('arc');
    expect(normalized.players[0].camo).toBe('crimson');
    expect(normalized.players[0].trail).toBe('plasma');
    expect(normalized.players[1].camo).toBe('desert_gold');
    expect(normalized.players[1].trail).toBe('standard');
  });

  it('normalizes crosshair, secondaryWeapon, soloWingmanEnabled, mastery, and prestigeLevel safely', () => {
    const defaults = normalizeProfile({});
    expect(defaults.crosshair).toEqual({ style: 'tactical', color: '#FACC15' });
    expect(defaults.secondaryWeapon).toBe('missile');
    expect(defaults.soloWingmanEnabled).toBe(false);
    expect(defaults.prestigeLevel).toBe(0);
    expect(defaults.mastery?.chassis.scout).toBe(0);

    const custom = normalizeProfile({
      crosshair: { style: 'chevron', color: '#38BDF8' },
      secondaryWeapon: 'emp',
      soloWingmanEnabled: true,
      prestigeLevel: 3,
      mastery: {
        chassis: { scout: 15, assault: -5, heavy: 20, engineer: 8 },
        turrets: { precision: 40, rotary: 1, railgun: 2, mortar: 3, flamer: 4, arc: 5, laser: 6 },
      },
    });
    expect(custom.crosshair).toEqual({ style: 'chevron', color: '#38BDF8' });
    expect(custom.secondaryWeapon).toBe('emp');
    expect(custom.soloWingmanEnabled).toBe(true);
    expect(custom.prestigeLevel).toBe(3);
    expect(custom.mastery?.chassis.scout).toBe(15);
    expect(custom.mastery?.chassis.assault).toBe(0);
    expect(custom.mastery?.turrets.precision).toBe(40);

    const invalid = normalizeProfile({
      crosshair: { style: 'bad_style' as never, color: '#000000' },
      secondaryWeapon: 'nuke' as never,
      prestigeLevel: 99,
    });
    expect(invalid.crosshair).toEqual({ style: 'tactical', color: '#FACC15' });
    expect(invalid.secondaryWeapon).toBe('missile');
    expect(invalid.prestigeLevel).toBe(20);
  });
});

describe('Tactical military radio comms (100% offline)', () => {
  it('synthesizes PTT squelch, VHF static carrier bed, intercom hum, and telemetry comms offline', () => {
    const headless = new SoundEngine();
    expect(() => {
      headless.playRadioCommsBeep();
      headless.playRadioSquelch(true, false, 'command');
      headless.playRadioSquelch(false, false, 'pilot');
      headless.playTacticalVoiceComms('boss_alert');
      headless.speakTacticalCallout('Aquí Mando, sector asegurado. Cambio.', 'high', 'command');
      headless.stopTacticalVoice();
    }).not.toThrow();

    const { oscillators, bufferSources, filters, waveShapers, compressors } = installMockAudioWindow();
    const engine = new SoundEngine();
    engine.playRadioSquelch(true, true, 'pilot');
    engine.playRadioSquelch(false, false, 'pilot');
    expect(oscillators.length).toBeGreaterThanOrEqual(4);
    expect(bufferSources.length).toBeGreaterThanOrEqual(4);
    expect(waveShapers.length).toBe(1);
    expect(waveShapers[0].oversample).toBe('2x');
    expect(waveShapers[0].curve?.length).toBe(1024);
    expect(compressors.length).toBe(1);
    expect(compressors[0].ratio).toBe(14);
    expect(filters.some((f) => f.type === 'bandpass')).toBe(true);

    oscillators.length = 0;
    bufferSources.length = 0;

    engine.playRadioCommsBeep();
    engine.playTacticalVoiceComms('boss_alert');
    expect(oscillators.length).toBeGreaterThanOrEqual(3);
    expect(bufferSources.some((b) => b.filterTypes.includes('bandpass'))).toBe(true);

    oscillators.length = 0;
    bufferSources.length = 0;

    engine.speakTacticalCallout('Contacto blindado en el sector, cambio.', 'high', 'alert');
    expect(engine.isRadioTransmitting()).toBe(true);
    expect(bufferSources.length).toBeGreaterThanOrEqual(2);
    expect(oscillators.length).toBeGreaterThanOrEqual(3);

    engine.stopTacticalVoice();
    expect(engine.isRadioTransmitting()).toBe(false);
  });

  it('skips offline radio voice synthesis when SFX are muted', () => {
    const { oscillators, bufferSources } = installMockAudioWindow();
    const engine = new SoundEngine();
    engine.setSettings(true, false);

    engine.playRadioSquelch(true, false, 'wingman');
    engine.playTacticalVoiceComms('boss_alert');
    engine.speakTacticalCallout('Mensaje silenciado.', 'high', 'wingman');

    expect(oscillators.length).toBe(0);
    expect(bufferSources.length).toBe(0);
    expect(engine.isRadioTransmitting()).toBe(false);
  });
});



