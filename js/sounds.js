/**
 * SoundManager - synthesizes sound effects with the Web Audio API
 * (no audio files needed, works offline).
 */
export default class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  // AudioContext must be created/resumed after a user gesture
  getContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  }

  tone(freq, start, duration, type = "sine", volume = 0.25) {
    const ctx = this.getContext();
    if (!ctx || !this.enabled) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t0 = ctx.currentTime + start;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  playCorrect() {
    // happy rising arpeggio C5 - E5 - G5 - C6
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this.tone(f, i * 0.09, 0.25, "triangle")
    );
  }

  playWrong() {
    // low buzzer, descending
    this.tone(220, 0, 0.25, "sawtooth", 0.2);
    this.tone(150, 0.18, 0.4, "sawtooth", 0.2);
  }

  playTimeUp() {
    this.tone(300, 0, 0.15, "square", 0.15);
    this.tone(300, 0.2, 0.15, "square", 0.15);
    this.tone(200, 0.4, 0.35, "square", 0.15);
  }

  playTick() {
    this.tone(900, 0, 0.06, "square", 0.08);
  }

  playFinish() {
    [523.25, 659.25, 783.99, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this.tone(f, i * 0.12, 0.3, "triangle")
    );
  }
}
