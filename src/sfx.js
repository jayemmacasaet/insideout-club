// Subtle sound effects, synthesized with Web Audio (no sound files to download).
let ac = null, master = null;
const KEY = 'iopc-sfx';
export const sfxOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } };
export const setSfx = on => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { } if (on) play('tick'); };

function ctx() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    ac = new A(); master = ac.createGain(); master.gain.value = .55;
    // gentle low-pass + a soft, short room so sounds feel warm instead of beepy
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500; lp.Q.value = .5;
    master.connect(lp); lp.connect(ac.destination);
    try {
      const len = Math.floor(ac.sampleRate * .9), ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      const cv = ac.createConvolver(), wet = ac.createGain(); cv.buffer = ir; wet.gain.value = .16;
      lp.connect(cv); cv.connect(wet); wet.connect(ac.destination);
    } catch (e) { }
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
// Unlock audio on the first touch (iPhone needs this)
['pointerdown', 'touchstart', 'keydown'].forEach(t => addEventListener(t, () => { if (sfxOn()) ctx(); }, { once: true, passive: true }));

function tone(f, t0, dur, { type = 'sine', vol = .2, f2 = null, attack = .005 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + .02);
}

// soft mallet voice: pure tone + a quick-fading overtone, like a tiny marimba / glass
function mallet(f, t0, dur, vol = .08, f2 = null) {
  tone(f, t0, dur, { vol, f2, attack: .004 });
  tone(f * 4, t0, dur * .22, { vol: vol * .22, f2: f2 ? f2 * 4 : null, attack: .002 });
  tone(f * 2, t0, dur * .45, { vol: vol * .18, attack: .003 });
}
const SOUNDS = {
  // soft click for taps and toggles (like a phone keyboard, not a beep)
  tick: t => { noise(t, .016, { vol: .07, freq: 2400, q: .9 }); tone(260, t, .035, { vol: .045, f2: 140, attack: .001 }); },
  // refresh finished: two soft rising notes
  refresh: t => { mallet(784, t, .22, .06); mallet(1175, t + .07, .3, .05); },
  // game started: two bright rising notes
  start: t => { mallet(783.99, t, .2, .06); mallet(1174.7, t + .09, .45, .06); },
  // message sent: airy swoosh + soft note
  send: t => { noise(t, .09, { vol: .035, freq: 3200, q: .6, type: 'highpass' }); mallet(1318.5, t + .03, .22, .045); },
  // message received: two gentle notes, falling
  receive: t => { mallet(1174.7, t, .3, .055); mallet(880, t + .1, .4, .05); },
  // success / payment / awards: warm major arpeggio that rings out
  success: t => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => mallet(f, t + i * .07, i === 3 ? .7 : .35, .055)); },
  // heart: bubbly little lift
  heart: t => { mallet(987.8, t, .18, .055, 1174.7); mallet(1480, t + .07, .3, .035); },
  // un-heart: soft drop
  unheart: t => mallet(659.3, t, .16, .035, 523.3),
  // comment posted: two bright soft notes
  comment: t => { noise(t, .07, { vol: .03, freq: 3000, q: .6, type: 'highpass' }); mallet(1046.5, t + .03, .25, .05); mallet(1568, t + .11, .4, .04); },
  // someone else commented while you're reading
  ping: t => { mallet(1568, t, .3, .04); mallet(2093, t + .07, .35, .025); },
  // error: low, soft "uh-uh" instead of a buzz
  error: t => { mallet(392, t, .16, .07); mallet(311.1, t + .13, .25, .06); },
};
export function play(name) {
  if (!sfxOn()) return;
  try { const a = ctx(); if (!a || !SOUNDS[name]) return; SOUNDS[name](a.currentTime + .01); } catch (e) { }
}

// ---------- sticker sounds: a tiny, cute sound for each club sticker ----------
function noise(t0, dur, { vol = .12, freq = 1800, q = 1, type = 'bandpass' } = {}) {
  const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = buf; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(master); s.start(t0);
}
const STK = {
  happy: t => { tone(660, t, .12, { vol: .09, f2: 990 }); tone(990, t + .1, .14, { vol: .07 }); },                       // cheerful boing
  laugh: t => { [880, 1046, 880, 1175].forEach((f, i) => tone(f, t + i * .07, .07, { vol: .06, type: 'triangle' })); }, // giggle
  cry: t => { tone(620, t, .5, { vol: .07, f2: 330, type: 'triangle' }); },                                              // wah
  angry: t => { tone(110, t, .32, { vol: .09, type: 'sawtooth', f2: 90 }); noise(t, .25, { vol: .05, freq: 300 }); },  // grr
  cool: t => { tone(700, t, .14, { vol: .06, f2: 1400 }); tone(1400, t + .15, .2, { vol: .05, f2: 1100 }); },           // whistle
  love: t => { tone(784, t, .12, { vol: .07 }); tone(988, t + .12, .18, { vol: .07 }); },                                // ba-dum
  shock: t => { tone(300, t, .18, { vol: .08, f2: 1200, type: 'triangle' }); },                                          // boing up
  sleepy: t => { noise(t, .5, { vol: .06, freq: 220, q: .7, type: 'lowpass' }); tone(140, t + .05, .45, { vol: .03 }); }, // snore
  dink: t => { noise(t, .05, { vol: .14, freq: 2400, q: 2 }); tone(1500, t, .06, { vol: .06, type: 'square', f2: 900 }); }, // paddle pop
  gg: t => { tone(1046, t, .35, { vol: .07 }); tone(1568, t + .08, .35, { vol: .05 }); },                                // chime
  nice: t => { tone(1318, t, .4, { vol: .07, type: 'triangle' }); tone(1760, t + .06, .35, { vol: .04 }); },             // ding
  kitchen: t => { tone(2100, t, .12, { vol: .05, type: 'square' }); tone(2100, t + .16, .18, { vol: .05, type: 'square' }); }, // ref whistle
  play: t => { [523, 659, 784].forEach((f, i) => tone(f, t + i * .07, .12, { vol: .07, type: 'triangle' })); },          // let's go
  winner: t => { [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * .08, i === 3 ? .4 : .12, { vol: .07, type: 'triangle' })); }, // fanfare
  highfive: t => { noise(t, .09, { vol: .2, freq: 1600, q: .8 }); noise(t + .01, .06, { vol: .1, freq: 3200, q: 1 }); }, // clap
  club: t => { tone(784, t, .45, { vol: .05 }); tone(1175, t + .04, .45, { vol: .04 }); tone(1568, t + .08, .45, { vol: .03 }); } // soft shimmer
};
export function playSticker(id) {
  if (!sfxOn()) return;
  try { const a = ctx(); if (!a || !STK[id]) return; STK[id](a.currentTime + .01); } catch (e) { }
}
