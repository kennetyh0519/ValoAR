// Procedural Web Audio API Sound Effects (Zero external files needed)

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _createNoiseBuffer(durationSec) {
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * durationSec);
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  playShot(weaponId = 'vandal', movingError = false) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    // 1. Gunshot noise burst
    const dur = weaponId === 'sheriff' ? 0.24 : weaponId === 'phantom' ? 0.11 : 0.16;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._createNoiseBuffer(dur);

    const filter = this.ctx.createBiquadFilter();
    filter.type = weaponId === 'phantom' ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(
      weaponId === 'phantom' ? 1600 : weaponId === 'sheriff' ? 2800 : 3400,
      now
    );
    filter.frequency.exponentialRampToValueAtTime(260, now + dur);

    const gain = this.ctx.createGain();
    const peak = weaponId === 'phantom' ? 0.28 : weaponId === 'sheriff' ? 0.55 : 0.44;
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);

    // 2. Low punch body thump
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(weaponId === 'sheriff' ? 175 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);

    oscGain.gain.setValueAtTime(weaponId === 'phantom' ? 0.22 : 0.4, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(oscGain);
    oscGain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);

    // Subtle whizz tone if shot suffered moving inaccuracy
    if (movingError) {
      const whizz = this.ctx.createOscillator();
      const wg = this.ctx.createGain();
      whizz.type = 'sawtooth';
      whizz.frequency.setValueAtTime(520, now + 0.02);
      whizz.frequency.exponentialRampToValueAtTime(210, now + 0.12);
      wg.gain.setValueAtTime(0.06, now + 0.02);
      wg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      whizz.connect(wg);
      wg.connect(this.ctx.destination);
      whizz.start(now + 0.02);
      whizz.stop(now + 0.13);
    }
  }

  playHit(zone) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (zone === 'head') {
      // Crisp Valorant-style metallic headshot "DINK!"
      const freqs = [1560, 2340, 3120];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.92, now + 0.14);
        g.gain.setValueAtTime(0.22 / (idx + 1), now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.16);
      });
    } else {
      // Body / Legs tactile thud
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(zone === 'body' ? 280 : 190, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.075);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.085);
    }
  }

  playKill(streak = 1) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Escalating pentatonic kill chime (1K -> 5K)
    const scale = [523.25, 587.33, 659.25, 783.99, 1046.5];
    const base = scale[Math.min(scale.length - 1, Math.max(0, streak - 1))];

    [base, base * 1.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      g.gain.setValueAtTime(0.2, now + i * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36 + i * 0.05);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + 0.42 + i * 0.05);
    });
  }

  playEmpty() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(900, now);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  playReload() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.35, 0.95].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(idx === 2 ? 680 : 340 + idx * 90, now + offset);
      osc.frequency.exponentialRampToValueAtTime(180, now + offset + 0.06);
      g.gain.setValueAtTime(0.09, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.065);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.07);
    });
  }

  playDamaged(zone = 'body') {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Low impact punch when you get shot
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(zone === 'head' ? 210 : 125, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.18);
    g.gain.setValueAtTime(zone === 'head' ? 0.36 : 0.25, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    // Extra ringing crack on headshot taken
    if (zone === 'head') {
      const ring = this.ctx.createOscillator();
      const rg = this.ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(1850, now);
      rg.gain.setValueAtTime(0.14, now);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      ring.connect(rg);
      rg.connect(this.ctx.destination);
      ring.start(now);
      ring.stop(now + 0.3);
    }
  }

  playCountdownTick(isGo = false) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isGo ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isGo ? 880 : 520, now);
    if (isGo) {
      osc.frequency.setValueAtTime(1174.66, now + 0.08);
    }
    g.gain.setValueAtTime(isGo ? 0.24 : 0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.32 : 0.12));
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (isGo ? 0.34 : 0.13));
  }

  playRoundResult(won = true) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = won ? [440, 554.37, 659.25, 880] : [330, 293.66, 246.94, 196];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }
}
