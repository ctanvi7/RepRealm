/**
 * Procedural Web Audio API Fantasy Sound Engine.
 * Zero external audio assets needed — works offline, never breaks copyright,
 * respects browser autoplay, and supports independent volume buses + NOVA ducking.
 */

export interface AudioVolumes {
  music: number;
  sfx: number;
  ambience: number;
  voice: number;
  muted: boolean;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambGain: GainNode | null = null;
  private started = false;
  private musicTimer: number | null = null;
  private ducked = false;
  private volumes: AudioVolumes = {
    music: 0.35,
    sfx: 0.55,
    ambience: 0.28,
    voice: 0.85,
    muted: false,
  };

  // Lydian / pentatonic fantasy harp notes (D Lydian: bright, airy, uplifting)
  private readonly scale = [293.66, 329.63, 369.99, 440.0, 493.88, 554.37, 587.33, 659.25, 739.99, 880.0];
  private stepIdx = 0;

  ensureStarted() {
    if (this.started) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.ambGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyVolumes();
      this.startAmbience();
      this.startMusicLoop();
      this.started = true;
    } catch {
      // Audio unavailable (e.g. headless or blocked) — fail silently.
    }
  }

  setVolumes(v: AudioVolumes) {
    this.volumes = { ...v };
    this.applyVolumes();
  }

  setDucked(duck: boolean) {
    this.ducked = duck;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain || !this.ambGain) return;
    const now = this.ctx.currentTime;
    const m = this.volumes.muted ? 0 : 1;
    const duckFactor = this.ducked ? 0.25 : 1;
    this.masterGain.gain.setTargetAtTime(m, now, 0.08);
    this.musicGain.gain.setTargetAtTime(this.volumes.music * 0.22 * duckFactor, now, 0.15);
    this.sfxGain.gain.setTargetAtTime(this.volumes.sfx * 0.5, now, 0.05);
    this.ambGain.gain.setTargetAtTime(this.volumes.ambience * 0.14 * duckFactor, now, 0.15);
  }

  private startAmbience() {
    if (!this.ctx || !this.ambGain) return;
    // Soft filtered pink-ish wind noise
    const length = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.015) * 0.65;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.65;

    // Gentle wind swell LFO
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.12;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    source.connect(filter);
    filter.connect(this.ambGain);
    source.start();
  }

  private startMusicLoop() {
    if (this.musicTimer) return;
    // Gentle celestial harp arpeggios every ~1.4s
    const playNote = () => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      const pattern = [0, 2, 3, 5, 6, 4, 2, 3, 7, 6, 4, 1, 0, 3, 4, 8];
      const freq = this.scale[pattern[this.stepIdx % pattern.length]];
      this.stepIdx++;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.value = 0.09;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.26, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(this.musicGain);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 3.0);
      overtone.stop(now + 3.0);

      // Subtle warm bass pad every 4 notes
      if (this.stepIdx % 4 === 1) {
        const bass = this.ctx.createOscillator();
        const bg = this.ctx.createGain();
        bass.type = 'sine';
        bass.frequency.value = freq * 0.25;
        bg.gain.setValueAtTime(0.0001, now);
        bg.gain.exponentialRampToValueAtTime(0.18, now + 0.8);
        bg.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);
        bass.connect(bg);
        bg.connect(this.musicGain);
        bass.start(now);
        bass.stop(now + 5.0);
      }
    };
    this.musicTimer = window.setInterval(playNote, 1380);
  }

  private playTone(freq: number, dur = 0.25, type: OscillatorType = 'sine', vol = 0.25, delay = 0, slideTo?: number) {
    if (!this.ctx || !this.sfxGain || this.volumes.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  playUiHover() {
    this.ensureStarted();
    this.playTone(740, 0.06, 'sine', 0.04);
  }

  playUiClick() {
    this.ensureStarted();
    this.playTone(587.33, 0.11, 'triangle', 0.12, 0, 880);
  }

  playFootstep(running = false) {
    if (!this.ctx || !this.sfxGain || this.volumes.muted || this.ctx.state !== 'running') return;
    const base = running ? 115 : 95;
    this.playTone(base + Math.random() * 35, 0.06, 'triangle', running ? 0.07 : 0.045, 0, 55);
  }

  playJump() {
    this.ensureStarted();
    this.playTone(220, 0.18, 'sine', 0.14, 0, 480);
  }

  playLand() {
    this.playTone(130, 0.11, 'triangle', 0.14, 0, 62);
  }

  playRepTick() {
    this.ensureStarted();
    this.playTone(523.25, 0.14, 'triangle', 0.16, 0, 659.25);
  }

  playCrystalCollect() {
    this.ensureStarted();
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
      this.playTone(f, 0.45, 'sine', 0.14, i * 0.06);
    });
  }

  playBridgeRestore() {
    this.ensureStarted();
    this.playTone(90, 0.9, 'sawtooth', 0.09, 0, 160);
    [293.66, 369.99, 440, 587.33, 739.99].forEach((f, i) => {
      this.playTone(f, 0.75, 'triangle', 0.14, 0.18 + i * 0.12);
    });
  }

  playBeaconRestore() {
    this.ensureStarted();
    [146.83, 293.66, 369.99, 440, 554.37, 587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      this.playTone(f, 1.35, i < 2 ? 'triangle' : 'sine', i < 2 ? 0.14 : 0.12, i * 0.08);
    });
  }

  playQuestComplete() {
    this.ensureStarted();
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      this.playTone(f, 0.5, 'triangle', 0.16, i * 0.09);
    });
  }

  dispose() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    void this.ctx?.close().catch(() => {});
  }
}

export const soundEngine = new SoundEngine();
