// Procedural Web Audio API synthesizer for CITY LIFE (SFX + background music)

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.muted = false;
    this.musicEnabled = true;
    this.sfxVolume = 0.65;
    this.musicVolume = 0.28;

    // Continuous sounds
    this.engineOsc = null;
    this.engineSub = null;
    this.engineGain = null;
    this.sirenOsc = null;
    this.sirenGain = null;
    this.sirenPhase = 0;
    this.screechGain = null;
    this.rainGain = null;

    // Music loop timer
    this.musicTimer = null;
    this.musicStep = 0;
    this.isPlayingMusic = false;
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? this.musicVolume : 0;
      this.musicGain.connect(this.masterGain);

      // Engine synth
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      const engineFilter = this.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 320;
      this.engineGain.connect(engineFilter);
      engineFilter.connect(this.sfxGain);

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineOsc.connect(this.engineGain);
      this.engineOsc.start();

      this.engineSub = this.ctx.createOscillator();
      this.engineSub.type = 'triangle';
      this.engineSub.frequency.value = 27.5;
      this.engineSub.connect(this.engineGain);
      this.engineSub.start();

      // Police siren synth
      this.sirenGain = this.ctx.createGain();
      this.sirenGain.gain.value = 0;
      this.sirenGain.connect(this.sfxGain);

      this.sirenOsc = this.ctx.createOscillator();
      this.sirenOsc.type = 'sine';
      this.sirenOsc.frequency.value = 650;
      this.sirenOsc.connect(this.sirenGain);
      this.sirenOsc.start();

      // Shared white noise buffer for tire screech & rain ambience
      const bufSize = this.ctx.sampleRate * 2;
      const noiseBuf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

      const screechSrc = this.ctx.createBufferSource();
      screechSrc.buffer = noiseBuf;
      screechSrc.loop = true;
      const screechFilter = this.ctx.createBiquadFilter();
      screechFilter.type = 'bandpass';
      screechFilter.frequency.value = 1450;
      screechFilter.Q.value = 3.2;
      this.screechGain = this.ctx.createGain();
      this.screechGain.gain.value = 0;
      screechSrc.connect(screechFilter);
      screechFilter.connect(this.screechGain);
      this.screechGain.connect(this.sfxGain);
      screechSrc.start();

      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.value = 950;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0;
      rainSrc.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.sfxGain);
      rainSrc.start();

      this.initialized = true;
      this.startMusic();
    } catch {
      // Web Audio blocked or unavailable
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.05);
    }
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(enabled ? this.musicVolume : 0, this.ctx.currentTime, 0.08);
    }
  }

  setSfxVolume(val) {
    this.sfxVolume = val;
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(val, this.ctx.currentTime, 0.05);
    }
  }

  setMusicVolume(val) {
    this.musicVolume = val;
    if (this.musicGain && this.musicEnabled) {
      this.musicGain.gain.setTargetAtTime(val, this.ctx.currentTime, 0.05);
    }
  }

  updateEngine(driving, speedRatio, accelerating) {
    if (!this.initialized || !this.engineGain) return;
    const now = this.ctx.currentTime;
    if (!driving) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const clamped = Math.min(1, Math.max(0, speedRatio));
    const targetFreq = 46 + clamped * 125 + (accelerating ? 16 : 0);
    const targetVol = 0.06 + clamped * 0.1 + (accelerating ? 0.04 : 0);
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
    this.engineSub.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.06);
    this.engineGain.gain.setTargetAtTime(targetVol, now, 0.08);
  }

  updateSiren(active, proximity, dt) {
    if (!this.initialized || !this.sirenGain) return;
    const now = this.ctx.currentTime;
    if (!active || proximity <= 0.02) {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.15);
      return;
    }
    this.sirenPhase += dt * 4.2;
    const freq = 660 + Math.sin(this.sirenPhase) * 240;
    this.sirenOsc.frequency.setTargetAtTime(freq, now, 0.04);
    this.sirenGain.gain.setTargetAtTime(proximity * 0.12, now, 0.1);
  }

  updateTireScreech(active) {
    if (!this.initialized || !this.screechGain) return;
    this.screechGain.gain.setTargetAtTime(active ? 0.14 : 0, this.ctx.currentTime, 0.06);
  }

  updateRain(intensity) {
    if (!this.initialized || !this.rainGain) return;
    this.rainGain.gain.setTargetAtTime(Math.max(0, intensity) * 0.09, this.ctx.currentTime, 0.2);
  }

  playLevelUp() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  playClick() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.055);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playJump() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playFootstep(running = false) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const base = running ? 110 : 88;
    osc.frequency.setValueAtTime(base + Math.random() * 20, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.05);
    g.gain.setValueAtTime(running ? 0.11 : 0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playCarDoor() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playHorn() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    [392, 494].forEach((f) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.03);
      g.gain.setValueAtTime(0.09, now + 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.34);
    });
  }

  playCollision(intensity = 0.6) {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.45, Math.max(0.08, intensity * 0.4));
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95 + intensity * 40, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.22);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playCash() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    [880, 1174.66, 1567.98].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.075;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  playMissionComplete() {
    if (!this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.1;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  startMusic() {
    if (this.isPlayingMusic || !this.initialized) return;
    this.isPlayingMusic = true;
    // Chill synthwave/city-night arpeggio & bass loop at ~108 BPM
    const bassNotes = [55, 55, 43.65, 43.65, 49, 49, 36.71, 41.2];
    const chords = [
      [220, 261.63, 329.63],
      [174.61, 220, 261.63],
      [196, 246.94, 293.66],
      [164.81, 196, 246.94]
    ];

    const stepMs = 275;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted || !this.musicEnabled) return;
      const now = this.ctx.currentTime;
      const step = this.musicStep++;
      const bar = Math.floor(step / 8) % 4;
      const beat = step % 8;

      // Soft warm bass pulse
      if (beat % 2 === 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 260;
        osc.type = 'sawtooth';
        osc.frequency.value = bassNotes[bar * 2 + (beat >= 4 ? 1 : 0)];
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.18, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(filter);
        filter.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.48);
      }

      // Soft synth pad/arp
      const chord = chords[bar];
      const noteFreq = chord[step % chord.length] * (step % 4 === 3 ? 2 : 1);
      const pad = this.ctx.createOscillator();
      const pg = this.ctx.createGain();
      const pf = this.ctx.createBiquadFilter();
      pf.type = 'lowpass';
      pf.frequency.value = 900;
      pad.type = 'triangle';
      pad.frequency.value = noteFreq;
      pg.gain.setValueAtTime(0.001, now);
      pg.gain.linearRampToValueAtTime(0.07, now + 0.04);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      pad.connect(pf);
      pf.connect(pg);
      pg.connect(this.musicGain);
      pad.start(now);
      pad.stop(now + 0.36);
    }, stepMs);
  }

  dispose() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
    }
  }
}
