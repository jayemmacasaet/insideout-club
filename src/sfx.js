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
  // error: low double buzz
  error: t => { tone(220, t, .1, { vol: .1, type: 'square' }); tone(196, t + .12, .14, { vol: .08, type: 'square' }); },
};
export function play(name) {
  if (!sfxOn()) return;
  try { const a = ctx(); if (!a || !SOUNDS[name]) return; SOUNDS[name](a.currentTime + .01); } catch (e) { }
}
