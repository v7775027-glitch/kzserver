// Весь звук синтезируется Web Audio API, внешних файлов нет.
export class Sound {
  constructor() { this.muted = false; this.last = 0; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.8;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6;
    this.master.connect(comp).connect(c.destination);
    const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const curve = new Float32Array(257); for (let i = 0; i < 257; i++) curve[i] = Math.tanh((i / 128 - 1) * 3);
    this.curve = curve;
    // Двигатель: рёв (шум), свист турбины, низкий гул
    this.eng = c.createGain(); this.eng.gain.value = 0; this.eng.connect(this.master);
    const src = (type, f, g) => { const o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.value = f; a.gain.value = g; o.connect(a); o.start(); return [o, a]; };
    const roar = c.createBufferSource(); roar.buffer = n; roar.loop = true;
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 320; this.lp.Q.value = 0.8;
    const rg = c.createGain(); rg.gain.value = 0.6; roar.connect(this.lp).connect(rg).connect(this.eng); roar.start();
    let a; [this.o1, a] = src('sawtooth', 44, 0.16); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170; a.connect(f).connect(this.eng);
    [this.o2, a] = src('sawtooth', 44.7, 0.14); a.connect(f);
    [this.o3, this.whine] = src('sine', 1500, 0.006); this.whine.connect(this.eng);
  }
  mute(v) { this.muted = v; if (this.ctx) this.master.gain.setTargetAtTime(v ? 0 : 0.8, this.ctx.currentTime, 0.03); }
  engine(on, b) {
    if (!this.ctx) return; const t = this.ctx.currentTime, s = (p, v) => p.setTargetAtTime(v, t, 0.12);
    s(this.eng.gain, on ? 0.2 + b * 0.32 : 0); s(this.lp.frequency, 300 + b * 1150);
    s(this.o1.frequency, 44 + b * 22); s(this.o2.frequency, 44.7 + b * 23); s(this.o3.frequency, 1500 + b * 900);
  }
  out(pan) { const p = this.ctx.createStereoPanner?.(); if (!p) return this.master; p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); p.connect(this.master); return p; }
  tone(type, f0, f1, dur, vol, pan = 0, delay = 0) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.out(pan)); o.start(t); o.stop(t + dur + 0.02);
  }
  hiss(type, f0, f1, dur, vol, pan = 0, dirt = false) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let n = s.connect(f); if (dirt) { const w = c.createWaveShaper(); w.curve = this.curve; n = n.connect(w); }
    n.connect(g).connect(this.out(pan)); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  laser(pan) { const k = 0.93 + Math.random() * 0.14; this.tone('sawtooth', 1500 * k, 150, 0.15, 0.1, pan); this.tone('square', 2600 * k, 420, 0.06, 0.035, pan); this.hiss('highpass', 5200, 1800, 0.05, 0.06, pan); }
  hit(pan) { this.hiss('bandpass', 1900, 500, 0.09, 0.2, pan); }
  boom(size, pan) { // size 0..1
    if (!this.ctx) return; const t = this.ctx.currentTime; if (t - this.last < 0.035) return; this.last = t;
    this.tone('sine', 105 - size * 30, 24, 0.55 + size * 0.9, 0.5 + size * 0.4, pan * 0.4);
    this.hiss('lowpass', 1500 + size * 900, 55, 0.6 + size * 1.1, 0.38 + size * 0.3, pan, true);
    this.hiss('bandpass', 3400, 700, 0.12, 0.18, pan);
  }
  damage() { this.tone('square', 210, 50, 0.32, 0.22); this.hiss('lowpass', 2600, 90, 0.5, 0.6, 0, true); }
  pickup() { [523, 784, 1047, 1568].forEach((f, i) => this.tone('triangle', f, f * 1.01, 0.22, 0.13, 0, i * 0.055)); }
  boost() { this.hiss('lowpass', 260, 2600, 0.5, 0.4, 0, true); this.tone('sine', 60, 130, 0.45, 0.35); }
  roll() { this.hiss('bandpass', 500, 2400, 0.3, 0.28); }
  alarm() { this.tone('square', 880, 870, 0.09, 0.05); this.tone('square', 660, 650, 0.09, 0.05, 0, 0.12); }
  sector() { [220, 277, 330, 440].forEach((f, i) => this.tone('sawtooth', f, f, 0.5, 0.05, 0, i * 0.09)); }
}
