// Subtle sound effects, synthesized with Web Audio (no sound files to download).
let ac = null, master = null;
const KEY = 'iopc-sfx';
export const sfxOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; } };
export const setSfx = on => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { } if (on) play('tick'); };

function ctx() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    ac = new A(); master = ac.createGain(); master.gain.value = .55; master.connect(ac.destination);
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

const SOUNDS = {
  // soft "pop" when refresh finishes
  refresh: t => { tone(520, t, .09, { vol: .12, f2: 780 }); tone(1040, t + .05, .12, { vol: .06 }); },
  // gentle tick (pull threshold, toggles)
  tick: t => tone(1400, t, .04, { vol: .06, type: 'triangle' }),
  // message sent: quick rising blip
  send: t => tone(600, t, .12, { vol: .1, f2: 1200 }),
  // message received: soft two notes
  receive: t => { tone(880, t, .14, { vol: .09 }); tone(1175, t + .09, .2, { vol: .08 }); },
  // success / payment done / awards: bright arpeggio
  success: t => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * .075, .35, { vol: .11, type: 'triangle' })); tone(2093, t + .3, .5, { vol: .03 }); },
  // heart: bubbly pop that rises, with a sparkle
  heart: t => { tone(520, t, .09, { vol: .11, f2: 880, type: 'triangle' }); tone(1320, t + .07, .16, { vol: .06 }); tone(1760, t + .12, .22, { vol: .035 }); },
  // un-heart: soft drop
  unheart: t => tone(700, t, .08, { vol: .06, f2: 420, type: 'triangle' }),
  // comment posted: whoosh up + bright two-note chime
  comment: t => { tone(500, t, .1, { vol: .08, f2: 1100 }); tone(1046.5, t + .09, .18, { vol: .08, type: 'triangle' }); tone(1568, t + .16, .26, { vol: .06, type: 'triangle' }); },
  // someone else commented while you're reading
  ping: t => { tone(1175, t, .12, { vol: .07 }); tone(1568, t + .08, .18, { vol: .05 }); },
  // error: low double buzz
  error: t => { tone(220, t, .1, { vol: .1, type: 'square' }); tone(196, t + .12, .14, { vol: .08, type: 'square' }); },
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
