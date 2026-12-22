/** Efek suara disintesis dengan Web Audio, tanpa file, supaya jalan offline. */
export function createSfx() {
  let context: AudioContext | null = null;
  let noise: AudioBuffer | null = null;

  function envelope(gain: number, start: number, duration: number): GainNode {
    const node = context!.createGain();
    node.gain.setValueAtTime(gain, start);
    node.gain.exponentialRampToValueAtTime(0.001, start + duration);
    node.connect(context!.destination);
    return node;
  }

  function burst(duration: number, frequency: number, gain: number): void {
    if (!context || !noise) return;
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = frequency;
    source.connect(filter).connect(envelope(gain, context.currentTime, duration));
    source.start();
    source.stop(context.currentTime + duration);
  }

  function tone(type: OscillatorType, from: number, to: number, duration: number, gain: number, delay = 0): void {
    if (!context) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
    oscillator.connect(envelope(gain, start, duration));
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  return {
    /** Panggil dari ketukan tombol: browser HP memblokir audio sebelum ada sentuhan. */
    unlock() {
      try {
        context ??= new AudioContext();
        void context.resume();
        if (noise) return;
        noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      } catch {
        context = null;
      }
    },
    shatter() {
      burst(0.35, 2500, 0.5);
      [2100, 2900, 3700, 4600].forEach((f, i) => {
        const pitch = f * (0.9 + Math.random() * 0.2);
        tone('triangle', pitch, pitch * 0.8, 0.22, 0.09, i * 0.03);
      });
    },
    clang() {
      burst(0.08, 4000, 0.35);
      for (const f of [820, 1240, 2090]) tone('square', f, f * 0.97, 0.3, 0.07);
    },
    death(type: 'tornado' | 'volcano' | 'hole' | 'flood') {
      if (type === 'tornado') {
        for (let i = 0; i < 6; i++) tone('sawtooth', 200 + i * 90, 500 + i * 90, 0.3, 0.06, i * 0.2);
        burst(1.4, 600, 0.2);
      } else if (type === 'volcano') {
        tone('sine', 120, 30, 1.2, 0.7);
        burst(1, 150, 0.4);
      } else if (type === 'hole') {
        tone('triangle', 900, 80, 1.1, 0.3);
      } else {
        burst(0.7, 900, 0.4);
        for (let i = 0; i < 8; i++) tone('sine', 220 + i * 45, 500 + i * 60, 0.12, 0.2, 0.35 + i * 0.13);
      }
    },
    fanfare() {
      // Do-mi-sol-do naik, ditutup akor panjang.
      [523, 659, 784].forEach((f, i) => tone('square', f, f, 0.16, 0.09, i * 0.13));
      for (const f of [1047, 1319, 1568]) tone('square', f, f, 0.8, 0.07, 0.42);
      for (const f of [262, 392]) tone('triangle', f, f, 0.9, 0.18, 0.42);
    },
    sad() {
      // Terompet lesu yang turun.
      [392, 370, 349].forEach((f, i) => tone('sawtooth', f, f * 0.98, 0.32, 0.08, i * 0.34));
      tone('sawtooth', 330, 262, 0.9, 0.09, 1.02);
    },
    boom() {
      tone('sine', 170, 40, 0.5, 0.6);
      burst(0.2, 300, 0.2);
    },
  };
}
