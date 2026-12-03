export class Soundscape {
  constructor() {
    this.context = null;
    this.enabled = false;
  }
  set(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.context?.suspend().catch(() => {});
      return;
    }
    try {
      if (!this.context) {
        this.context = new (window.AudioContext || window.webkitAudioContext)();
        const c = this.context,
          buffer = c.createBuffer(1, c.sampleRate * 3, c.sampleRate),
          samples = buffer.getChannelData(0);
        let n = 0;
        for (let i = 0; i < samples.length; i++) {
          n = (n + 0.065 * (Math.random() * 2 - 1)) / 1.018;
          samples[i] = n;
        }
        const wind = c.createBufferSource();
        wind.buffer = buffer;
        wind.loop = true;
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 570;
        const volume = c.createGain();
        volume.gain.value = 0.16;
        wind.connect(lp).connect(volume).connect(c.destination);
        wind.start();
      }
      this.context.resume().catch(() => {});
    } catch {
      this.enabled = false;
    }
  }
  chime(kind = 'note') {
    if (!this.enabled || !this.context) return;
    const c = this.context,
      notes = kind === 'finish' ? [392, 494, 587, 784] : kind === 'scan' ? [330, 495] : [659, 988];
    notes.forEach((hz, i) => {
      const t = c.currentTime + i * 0.095,
        o = c.createOscillator(),
        g = c.createGain();
      o.type = 'sine';
      o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.69);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.71);
    });
  }
}
