/**
 * The bar's soundscape, synthesised (no audio files): rain and the city's hum
 * outside; the room's murmur and a slow lounge chord progression inside; a low
 * drone among the bottles; a rising shimmer as the beam finds its way; the
 * pour; a clink; the buzz of a neon tube coming alive. Off until the visitor
 * turns sound on, and every layer follows the film, forwards or backwards.
 */
import { BEATS, beat } from "./script";

type Layer = { gain: GainNode };

const CHORDS = [
  { bass: 73.42, notes: [174.61, 220, 261.63, 329.63] }, // Dm9
  { bass: 98, notes: [174.61, 246.94, 329.63, 392] }, // G13
  { bass: 65.41, notes: [164.81, 246.94, 293.66, 392] }, // Cmaj9
  { bass: 110, notes: [196, 277.18, 349.23, 440] }, // A7(b13)
];
const BAR = 3.4;
const SHIMMER = [587.33, 659.25, 783.99, 880, 987.77, 1174.66, 1318.51, 1567.98, 1760, 1975.53];

export function createSoundscape() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);

  // Noise source shared by every noisy layer.
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0;
  for (let i = 0; i < len; i++) {
    // Slightly pink: smoother than white noise.
    b0 = 0.97 * b0 + 0.03 * (Math.random() * 2 - 1);
    data[i] = (Math.random() * 2 - 1) * 0.5 + b0 * 3;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buf;
  noise.loop = true;
  noise.start();

  // A soft room reverb from a generated impulse.
  const verb = ctx.createConvolver();
  const ir = ctx.createBuffer(2, ctx.sampleRate * 2.6, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2);
  }
  verb.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.35;
  verb.connect(wet).connect(master);

  const layer = (chain: AudioNode[], toVerb = false): Layer => {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    let node: AudioNode = noise;
    for (const n of chain) {
      node.connect(n);
      node = n;
    }
    node.connect(gain);
    gain.connect(master);
    if (toVerb) gain.connect(verb);
    return { gain };
  };
  const filter = (type: BiquadFilterType, frequency: number, Q = 0.7) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = Q;
    return f;
  };

  const rain = layer([filter("highpass", 900), filter("lowpass", 7000)]);
  const traffic = layer([filter("lowpass", 160)]);
  const murmurTone = filter("lowpass", 700);
  const murmur = layer([filter("bandpass", 520, 0.9), murmurTone], true);
  // The murmur breathes: two slow wobbles on its level, like voices rising and falling.
  const murmurMod = ctx.createGain();
  murmurMod.gain.value = 0.5;
  murmur.gain.disconnect();
  murmur.gain.connect(murmurMod).connect(master);
  murmurMod.connect(verb);
  for (const f of [0.31, 0.53, 0.87]) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = f;
    const depth = ctx.createGain();
    depth.gain.value = 0.16;
    lfo.connect(depth).connect(murmurMod.gain);
    lfo.start();
  }
  const wind = layer([filter("bandpass", 320, 1.4)], true);
  const pourNoise = filter("bandpass", 1200, 3);
  const pour = layer([pourNoise, filter("lowpass", 3000)]);

  // The city's drone
  const drone = ctx.createGain();
  drone.gain.value = 0;
  drone.connect(master);
  drone.connect(verb);
  for (const [f, g] of [[55, 0.5], [82.41, 0.35], [110.5, 0.18]]) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = f;
    const og = ctx.createGain();
    og.gain.value = g;
    o.connect(og).connect(drone);
    o.start();
  }

  // Neon buzz
  const buzz = ctx.createGain();
  buzz.gain.value = 0;
  const buzzOsc = ctx.createOscillator();
  buzzOsc.type = "sawtooth";
  buzzOsc.frequency.value = 120;
  buzzOsc.connect(filter("lowpass", 900)).connect(buzz).connect(master);
  buzzOsc.start();

  // Music: a slow lounge progression, muffled from the street, dreamy among the bottles.
  const music = ctx.createGain();
  music.gain.value = 0;
  const musicTone = filter("lowpass", 900);
  music.connect(musicTone).connect(master);
  musicTone.connect(verb);
  let nextBar = ctx.currentTime + 0.1;
  let chord = 0;
  function scheduleMusic() {
    while (nextBar < ctx.currentTime + 0.4) {
      const c = CHORDS[chord % CHORDS.length];
      const t = nextBar;
      for (const f of c.notes) {
        for (const detune of [-4, 4]) {
          const o = ctx.createOscillator();
          o.type = "triangle";
          o.frequency.value = f;
          o.detune.value = detune;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.05, t + 0.5);
          g.gain.exponentialRampToValueAtTime(0.0001, t + BAR + 1.6);
          o.connect(g).connect(music);
          o.start(t);
          o.stop(t + BAR + 1.7);
        }
      }
      for (let k = 0; k < 4; k++) {
        const bt = t + k * (BAR / 4);
        const o = ctx.createOscillator();
        o.type = "sine";
        o.frequency.value = k === 2 ? c.bass * 1.5 : c.bass;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, bt);
        g.gain.exponentialRampToValueAtTime(0.22, bt + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, bt + BAR / 4 + 0.2);
        o.connect(g).connect(music);
        o.start(bt);
        o.stop(bt + BAR / 4 + 0.3);
      }
      chord += 1;
      nextBar += BAR;
    }
  }

  function ping(freq: number, level = 0.06, decay = 1.6) {
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g);
    g.connect(master);
    g.connect(verb);
    o.start(t);
    o.stop(t + decay + 0.1);
  }

  const set = (p: AudioParam, v: number) => p.setTargetAtTime(v, ctx.currentTime, 0.18);

  let last = -1;
  let lastUpdate = 0;
  let on = false;
  /** How much of the film is in front of the visitor (0 to 1): the sound leaves with the picture. */
  let presence = 1;
  let quiet = 0;
  function level() {
    const g = on ? 0.9 * presence : 0;
    set(master.gain, g);
    window.clearTimeout(quiet);
    if (g > 0) {
      if (ctx.state === "suspended") void ctx.resume();
    } else quiet = window.setTimeout(() => ctx.state === "running" && void ctx.suspend().catch(() => {}), 600);
  }

  /** Follow the film: `s` is the second of the ride. */
  function update(s: number) {
    if (!on) return;
    scheduleMusic();
    const now = ctx.currentTime;
    // Events, forwards only: the shimmer as the beam runs, the clink, the neon.
    if (last >= 0 && s > last && s - last < 1.5) {
      const [b0, b1] = BEATS.beam;
      SHIMMER.forEach((f, i) => {
        const t = b0 + ((b1 - b0) * i) / SHIMMER.length;
        if (last < t && s >= t) ping(f, 0.035, 1.8);
      });
      if (last < BEATS.ignite[0] + 0.3 && s >= BEATS.ignite[0] + 0.3) ping(1318.51, 0.07, 3.2);
      if (last < BEATS.raise[1] && s >= BEATS.raise[1]) [2380, 3760, 5190].forEach((f, i) => ping(f, 0.05 / (i + 1), 0.5 - i * 0.1));
      for (const t of [75.85, 76.1, 76.3, 76.7]) if (last < t && s >= t) ping(2400 + Math.random() * 600, 0.02, 0.08);
    }
    last = s;
    if (now - lastUpdate < 0.08) return;
    lastUpdate = now;

    const street = 1 - beat(s, [5.75, 9.5]) + beat(s, [73.5, 77.5]);
    const city = beat(s, [30, 32]) * (1 - beat(s, [60.5, 64]));
    const inside = 1 - street;
    set(rain.gain.gain, street * 0.16);
    set(traffic.gain.gain, street * 0.18);
    set(murmur.gain.gain, 0.12 + inside * (1 - 0.8 * city) * 0.5);
    set(murmurTone.frequency, 500 + inside * (1 - city) * 2600);
    set(wind.gain.gain, city * 0.05);
    set(drone.gain, city * 0.09);
    set(music.gain, 0.5 + inside * 0.5);
    set(musicTone.frequency, street > 0.5 ? 650 : city > 0.5 ? 1200 : 2600);
    const pourAmt = Math.min(beat(s, [BEATS.pour[0], BEATS.pour[0] + 0.3]), 1 - beat(s, [BEATS.pour[1] - 0.3, BEATS.pour[1]]));
    set(pour.gain.gain, pourAmt * 0.35);
    pourNoise.frequency.setValueAtTime(900 + Math.random() * 900, now);
    set(buzz.gain, beat(s, BEATS.lastCall) * 0.012);
  }

  return {
    async start() {
      on = true;
      await ctx.resume();
      level();
    },
    stop() {
      on = false;
      level();
    },
    /** How much of the film is on screen (scrolled past, or the tab hidden: 0). Fades, never cuts. */
    setPresence(v: number) {
      const p = Math.round(Math.min(1, Math.max(0, v)) * 50) / 50;
      if (p === presence) return;
      presence = p;
      level();
    },
    update,
    close() {
      window.clearTimeout(quiet);
      void ctx.close();
    },
  };
}

export type Soundscape = ReturnType<typeof createSoundscape>;
