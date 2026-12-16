// Queue, rating and award logic. Pure functions on plain data.

export const MODES = {
  fcfs: ['First come', 'Next four in line go on, in the order they joined.'],
  skill: ['Skill separated', 'Players only play others at their own level.'],
  balanced: ['Auto balanced', 'Strongest pairs with weakest so teams come out even.'],
  wvl: ['Winners vs losers', 'Winners meet winners, losers meet losers.'],
  king: ['King of court', 'Winners stay on for up to 3 games; challengers come from the queue.']
};

export const LEVELS = [
  ['B', 'Beginner', 'New to the game or still learning the rules', 2.8],
  ['I', 'Intermediate', 'Consistent rallies, dinks and third shots', 3.4],
  ['A', 'Advanced', 'Strong resets, tournament experience', 4.1]
];

export const lvlOf = r => (r < 3.1 ? 'Beginner' : r < 3.75 ? 'Intermediate' : 'Advanced');
const DEFAULT_R = 3.2;

function blank(r0) { return { w: 0, l: 0, pf: 0, pa: 0, g: 0, r: r0, r0 }; }

// Replay games in order to get each player's record and rating.
export function replay(players, games, base) {
  const st = {};
  for (const p of players) {
    const r0 = base && base[p.id] ? base[p.id].r : (p.rating0 != null ? +p.rating0 : DEFAULT_R);
    st[p.id] = blank(r0);
  }
  const get = id => st[id] || (st[id] = blank(DEFAULT_R));
  let upset = null;
  for (const g of games) {
    const A = g.team_a.map(get), B = g.team_b.map(get);
    const ra = (A[0].r + A[1].r) / 2, rb = (B[0].r + B[1].r) / 2;
    const res = g.score_a > g.score_b ? 1 : 0;
    const ea = 1 / (1 + Math.exp(-(ra - rb) * 2.5)), d = 0.08 * (res - ea);
    const gap = res ? rb - ra : ra - rb;
    if (gap > 0 && (!upset || gap > upset.gap)) upset = { gap, w: res ? g.team_a : g.team_b, l: res ? g.team_b : g.team_a, s: res ? `${g.score_a}–${g.score_b}` : `${g.score_b}–${g.score_a}`, c: g.court };
    A.forEach(s => { s.r += d; s.pf += g.score_a; s.pa += g.score_b; s.g++; res ? s.w++ : s.l++; });
    B.forEach(s => { s.r -= d; s.pf += g.score_b; s.pa += g.score_a; s.g++; res ? s.l++ : s.w++; });
  }
  st.__upset = upset;
  return st;
}

const r = (st, id) => (st[id] ? st[id].r : DEFAULT_R);

function teams(ids, st) {
  const s = [...ids].sort((x, y) => r(st, y) - r(st, x));
  return { a: [s[0], s[3]], b: [s[1], s[2]] };
}
function take(state, ids) { state.q = state.q.filter(e => !ids.includes(e.id)); }

export function pickFour(state, st) {
  const Q = state.q;
  if (Q.length < 4) return null;
  let ids;
  if (state.mode === 'fcfs') { ids = Q.slice(0, 4).map(e => e.id); take(state, ids); return { a: [ids[0], ids[1]], b: [ids[2], ids[3]] }; }
  if (state.mode === 'skill') {
    const lv = lvlOf(r(st, Q[0].id)), same = Q.filter(e => lvlOf(r(st, e.id)) === lv);
    ids = same.length >= 4 ? same.slice(0, 4).map(e => e.id)
      : [Q[0].id, ...Q.slice(1).sort((x, y) => Math.abs(r(st, x.id) - r(st, Q[0].id)) - Math.abs(r(st, y.id) - r(st, Q[0].id))).slice(0, 3).map(e => e.id)];
  } else if (state.mode === 'wvl') {
    const same = Q.filter(e => e.tag === Q[0].tag);
    ids = (same.length >= 4 ? same : Q).slice(0, 4).map(e => e.id);
  } else ids = Q.slice(0, 4).map(e => e.id);
  take(state, ids);
  return teams(ids, st);
}

export function fill(state, st) {
  state.courts = state.courts || [];
  while (state.courts.length < state.nc) state.courts.push(null);
  while (state.courts.length > state.nc) {
    const c = state.courts.pop();
    if (c) state.q.unshift(...[...c.a, ...c.b].map(id => ({ id, tag: '' })));
  }
  state.courts = state.courts.map(c => { if (c) return c; const t = pickFour(state, st); return t ? { ...t, streak: 0 } : null; });
  return state;
}

export function validScore(state, sa, sb) {
  const w = Math.max(sa, sb), l = Math.min(sa, sb), T = state.T;
  if (!Number.isInteger(sa) || !Number.isInteger(sb) || sa < 0 || sb < 0) return 'Enter both scores.';
  if (sa === sb) return 'A game can’t end in a tie.';
  if (w < T) return `The winning team needs at least ${T}.`;
  if (state.wb2) {
    if (w - l < 2) return 'Win by 2 is on: the winner must lead by 2.';
    if (w > T && w - l !== 2) return `Past ${T}, the game ends as soon as one team leads by 2.`;
  } else if (w !== T) return `Games end at ${T}.`;
  return '';
}

// Move players after a game. Mutates state. Ratings `st` should already include this game.
export function afterGame(state, ci, sa, sb, st) {
  const c = state.courts[ci];
  const win = sa > sb ? c.a : c.b, lose = sa > sb ? c.b : c.a;
  if (state.mode === 'king') {
    const streak = (sa > sb ? c.streak : 0) + 1;
    if (streak < 3 && state.q.length >= 2) {
      state.q.push(...lose.map(id => ({ id, tag: 'L' })));
      const ch = state.q.slice(0, 2).map(e => e.id); take(state, ch);
      state.courts[ci] = { a: win, b: ch, streak };
      return fill(state, st);
    }
  }
  state.q.push(...win.map(id => ({ id, tag: 'W' })), ...lose.map(id => ({ id, tag: 'L' })));
  state.courts[ci] = null;
  return fill(state, st);
}

// Awards for one session. One award per player.
export function awards(players, priorGames, tonightGames, nameOf) {
  if (!tonightGames.length) return [];
  const before = replay(players, priorGames);
  const st = replay(players, tonightGames, before);
  const pl = Object.entries(st).filter(([k, s]) => k !== '__upset' && s.g > 0)
    .map(([id, s]) => ({ id, ...s, d: s.pf - s.pa, pct: s.w / s.g }));
  if (!pl.length) return [];
  const used = new Set();
  const by = (f, pool = pl) => { const o = [...pool].sort(f), x = o.find(z => !used.has(z.id)) || o[0]; used.add(x.id); return x; };
  const pc = x => Math.round(x.pct * 100) + '%', df = x => (x.d > 0 ? '+' : '') + x.d;
  const A = [];
  const mvp = by((x, y) => y.w - x.w || y.pct - x.pct || y.d - x.d);
  A.push({ ids: [mvp.id], k: 'mvp', t: 'Player of the Night', who: nameOf(mvp.id), why: `${mvp.w} win${mvp.w === 1 ? '' : 's'} tonight`, stats: [[mvp.w + '–' + mvp.l, 'W–L'], [pc(mvp), 'Win rate'], [df(mvp), 'Points']] });
  const q = pl.filter(x => x.g >= 2);
  if (q.length) { const b = by((x, y) => y.pct - x.pct || y.d - x.d, q); A.push({ ids: [b.id], k: 'sharp', t: 'Sharpshooter', who: nameOf(b.id), why: 'Best win rate (min. 2 games)', stats: [[pc(b), 'Win rate'], [b.w + '–' + b.l, 'W–L'], [df(b), 'Points']] }); }
  const im = by((x, y) => y.g - x.g || y.w - x.w);
  A.push({ ids: [im.id], k: 'iron', t: 'Iron Man', who: nameOf(im.id), why: 'Most games played', stats: [[String(im.g), 'Games'], [im.w + '–' + im.l, 'W–L'], [pc(im), 'Win rate']] });
  const up = st.__upset;
  if (up) { up.w.forEach(id => used.add(id)); A.push({ ids: up.w, k: 'upset', t: 'Biggest Upset', who: up.w.map(nameOf).join(' & '), why: `Beat ${up.l.map(nameOf).join(' & ')}`, stats: [[up.s, 'Score'], ['+' + up.gap.toFixed(2), 'Rating gap'], ['Court ' + up.c, 'Played on']] }); }
  const rs = by((x, y) => (y.r - y.r0) - (x.r - x.r0));
  if (rs.r - rs.r0 > 0) A.push({ ids: [rs.id], k: 'rise', t: 'Rising Star', who: nameOf(rs.id), why: 'Biggest rating jump', stats: [['+' + (rs.r - rs.r0).toFixed(2), 'Rating'], [rs.r.toFixed(2), 'Now'], [rs.w + '–' + rs.l, 'W–L']] });
  return A;
}
