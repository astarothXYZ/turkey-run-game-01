// All sound is synthesized with WebAudio — no audio files, no network.
// A tiny step sequencer plays a cheerful plucked tune while running;
// one-shots cover jump, pickup, alarm, hit and fanfare.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    // A bright autumn walk: C major pentatonic, two bars, banjo-ish pluck.
    this.melody = [
      523, 0, 659, 784, 659, 0, 523, 0,
      587, 0, 659, 0, 784, 880, 784, 659,
    ];
    this.bass = [131, 0, 0, 0, 98, 0, 0, 0, 131, 0, 0, 0, 98, 0, 131, 0];
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      } catch {
        return; // no audio device (headless): the game plays silent
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type = 'triangle', gain = 0.12, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // A quick two-note gobble: the turkey's voice.
  gobble() {
    this.tone(320, 0.09, 'sawtooth', 0.06);
    this.tone(240, 0.12, 'sawtooth', 0.06, 0.08);
  }

  jump() {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, t0);
    osc.frequency.exponentialRampToValueAtTime(620, t0 + 0.16);
    g.gain.setValueAtTime(0.1, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.2);
  }

  pickup() {
    this.tone(880, 0.08, 'sine', 0.1);
    this.tone(1318, 0.12, 'sine', 0.08, 0.06);
  }

  feather() {
    [1046, 1318, 1568].forEach((f, i) => this.tone(f, 0.14, 'sine', 0.09, i * 0.07));
  }

  alarm() {
    this.tone(740, 0.14, 'square', 0.05);
    this.tone(740, 0.14, 'square', 0.05, 0.18);
  }

  hit() {
    this.tone(180, 0.25, 'sawtooth', 0.12);
    this.tone(90, 0.3, 'square', 0.08, 0.05);
  }

  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.11, i * 0.13));
  }

  startMusic() {
    this.ensure();
    if (!this.ctx || this.musicTimer) return;
    this.musicTimer = setInterval(() => {
      if (this.muted || document.hidden) return;
      const m = this.melody[this.musicStep % this.melody.length];
      const b = this.bass[this.musicStep % this.bass.length];
      if (m) this.tone(m, 0.16, 'triangle', 0.05);
      if (b) this.tone(b, 0.3, 'sine', 0.07);
      this.musicStep += 1;
    }, 170);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
