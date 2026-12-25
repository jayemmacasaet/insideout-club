// Queue, rating and award logic. Pure functions on plain data.

export const MODES = {
  fcfs: ['First come', 'Next four in line go on, in the order they joined.'],
  skill: ['Skill separated', 'Players only play others at their own level.'],
  balanced: ['Auto balanced', 'Each team’s total rating comes out even, like 4.0 + 2.0 vs 3.0 + 3.0.'],
  wvl: ['Winners vs losers', 'Winners meet winners, losers meet losers.'],
  king: ['King of court', 'Winners stay on for up to 3 games; challengers come from the queue.'],
  social: ['Social mix', 'Rotates partners before repeating and spreads opponents. Ratings aren’t used.'],
  mixed: ['Mixed doubles', 'Every team is one man and one woman, with team totals kept even. Set each player’s gender in Players.'],
  courts: ['Skill courts', 'Each court plays the levels you pick for it, with its own line. Set them up below.']
};

const NOW = () => new Date().toISOString();
const key = (x, y) => (x < y ? x + '|' + y : y + '|' + x);

// Who partnered / played against whom tonight, and each player's last game
export function history(games) {
  const pp = {}, op = {}, last = {}, lastIdx = {};
  games.forEach((g, gi) => [...g.team_a, ...g.team_b].forEach(id => (lastIdx[id] = gi)));
  for (const g of games) {
    for (const T of [g.team_a, g.team_b]) { const k = key(T[0], T[1]); pp[k] = (pp[k] || 0) + 1; }
    for (const x of g.team_a) for (const y of g.team_b) { const k = key(x, y); op[k] = (op[k] || 0) + 1; }
    const all = [...g.team_a, ...g.team_b];
    g.team_a.forEach((id, i) => (last[id] = { partner: g.team_a[1 - i], four: all }));
    g.team_b.forEach((id, i) => (last[id] = { partner: g.team_b[1 - i], four: all }));
  }
  return { pp, op, last, lastIdx, n: games.length };
}

// A short heads-up when a match repeats what just happened
export function repeatNote(m, h, name, locked) {
  if (!h || !m) return '';
  const four = [...m.a, ...m.b];
  const l0 = h.last[four[0]];
  if (l0 && four.every(id => l0.four.includes(id))) return 'Same four players as their last game';
  for (const T of [m.a, m.b]) {
    if (locked && locked(T[0], T[1])) continue;
    const n = h.pp[key(T[0], T[1])] || 0, back = h.last[T[0]]?.partner === T[1];
    if (back) return `${name(T[0])} & ${name(T[1])} just partnered`;
    if (n >= 2) return `${name(T[0])} & ${name(T[1])} have partnered ${n}× tonight`;
  }
  return '';
}

// Each level starts at the bottom of its range: Rookie 2.0–2.49, Novice 2.5–2.99, Intermediate 3.0–3.99, Advanced 4.0+
export const LEVELS = [
  ['R', 'Rookie', 'Brand new, still learning the rules and scoring', 2.0],
  ['N', 'Novice', 'Knows the rules, rallies are getting longer', 2.5],
  ['I', 'Intermediate', 'Consistent rallies, dinks and third shots', 3.0],
  ['A', 'Advanced', 'Strong resets and placement, tournament experience', 4.0]
];

export const lvlOf = r => (r < 2.5 ? 'Rookie' : r < 3.0 ? 'Novice' : r < 4.0 ? 'Intermediate' : 'Advanced');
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
  // an admin can set a player's level later on: from that moment their rating restarts at that level
  const resets = base ? [] : players.filter(p => p.rating_set != null && p.rating_set_at).map(p => ({ id: p.id, r: +p.rating_set, at: p.rating_set_at })).sort((x, y) => (x.at < y.at ? -1 : 1));
  const applyTo = t => { while (resets.length && (t == null || resets[0].at <= t)) { const x = resets.shift(); get(x.id).r = x.r; } };
  for (const g of games) {
    applyTo(g.created_at || '');
    const A = g.team_a.map(get), B = g.team_b.map(get);
    const ra = (A[0].r + A[1].r) / 2, rb = (B[0].r + B[1].r) / 2;
    const res = g.score_a > g.score_b ? 1 : 0;
    const ea = 1 / (1 + Math.exp(-(ra - rb) * 2.5)), d = 0.08 * (res - ea);
    const gap = res ? rb - ra : ra - rb;
    if (gap > 0 && (!upset || gap > upset.gap)) upset = { gap, w: res ? g.team_a : g.team_b, l: res ? g.team_b : g.team_a, s: res ? `${g.score_a}–${g.score_b}` : `${g.score_b}–${g.score_a}`, c: g.court };
    A.forEach(s => { s.r += d; s.pf += g.score_a; s.pa += g.score_b; s.g++; res ? s.w++ : s.l++; });
    B.forEach(s => { s.r -= d; s.pf += g.score_b; s.pa += g.score_a; s.g++; res ? s.l++ : s.w++; });
  }
  applyTo(null);
  st.__upset = upset;
  return st;
}

const r = (st, id) => (st[id] ? st[id].r : DEFAULT_R);

function teams(ids, st) {
  let best = null;
  for (const [i, j, k, l] of [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]]) {
    const d = Math.abs(r(st, ids[i]) + r(st, ids[j]) - r(st, ids[k]) - r(st, ids[l]));
    if (!best || d < best.d - 1e-9) best = { d, a: [ids[i], ids[j]], b: [ids[k], ids[l]] };
  }
  return { a: best.a, b: best.b };
}
function take(state, ids) {
  const t = Date.now();
  // anyone ahead in line who was passed over gets a skip; after 2 skips they're guaranteed in the next match
  let lastI = -1; state.q.forEach((e, i) => { if (ids.includes(e.id)) lastI = i; });
  state.q.forEach((e, i) => { if (i < lastI && !ids.includes(e.id)) e.skips = (e.skips || 0) + 1; });
  state.q.filter(e => ids.includes(e.id) && e.since).forEach(e => { state.wsum = (state.wsum || 0) + Math.max(0, t - Date.parse(e.since)); state.wn = (state.wn || 0) + 1; });
  state.q = state.q.filter(e => !ids.includes(e.id));
}

// Matchmaking: always include the first person in line, then look a little further back
// (up to 8 people) for the best group of four and the best way to pair them. A match is scored on:
//  - staying close to the front of the line (fairness)
//  - NOT repeating the exact same four as someone's last game (big penalty)
//  - not repeating partners (especially back to back), and in Social mix, opponents
//  - for Auto balanced: team totals as equal as possible (4.0 + 2.0 vs 3.0 + 3.0)
//  - for Skill separated: everyone at the same level, ratings close
// Lowest score wins.
const SPLITS = [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]];
// Rules (modelled on PickleQ): queue order first; the first person in line always plays; nobody is
// passed over more than twice; locked partners always play on the same team.
function pickBest(state, st, noLocks, wide) {
  const mode = state.mode, h = st && st.__hist, rr = id => r(st, id), Q = state.q;
  const qi = {}; Q.forEach((e, i) => (qi[e.id] = i));
  const lockOf = {}, hold = new Set();
  if (!noLocks) {
    const busy = new Set([...(state.courts || []).filter(Boolean).flatMap(c => [...c.a, ...c.b]), ...(state.next || []).filter(Boolean).flatMap(m => [...m.a, ...m.b])]);
    (state.locks || []).forEach(([x, y]) => {
      if (qi[x] != null && qi[y] != null) { lockOf[x] = y; lockOf[y] = x; }
      else if (qi[x] != null && busy.has(y)) hold.add(x); // partner still playing: wait for them
      else if (qi[y] != null && busy.has(x)) hold.add(y);
    });
  }
  let pool = Q.map((e, i) => ({ id: e.id, tag: e.tag, i, sk: e.skips || 0 })).filter(p => !hold.has(p.id));
  const G = (st && st.__g) || {}, mixed = mode === 'mixed' && !state.__nomix;
  if (mixed) {
    // someone without a gender set who was passed over twice gets a regular game now
    if (pool.some(p => !G[p.id] && p.sk >= 2)) return pickBest({ ...state, __nomix: true }, st, noLocks);
    const g = pool.filter(p => G[p.id]);
    if (g.filter(p => G[p.id] === 'm').length < 2 || g.filter(p => G[p.id] === 'f').length < 2) return pickBest({ ...state, __nomix: true }, st, noLocks);
    pool = g;
  }
  if (pool.length < 4) { if (noLocks) return null; return pickBest(state, st, true); }
  const first = pool[0];
  if (mode === 'skill') {
    const lv = lvlOf(rr(first.id)), same = pool.filter(p => lvlOf(rr(p.id)) === lv);
    pool = same.length >= 4 ? same : [first, ...pool.slice(1).sort((x, y) => Math.abs(rr(x.id) - rr(first.id)) - Math.abs(rr(y.id) - rr(first.id)))];
  } else if (mode === 'wvl') {
    const same = pool.filter(p => p.tag === first.tag); if (same.length >= 4) pool = same;
  }
  const W = pool.slice(0, mode === 'fcfs' ? 6 : wide ? 16 : 8);
  pool.forEach(p => { if (p.sk >= 2 && !W.includes(p)) W.push(p); });
  // units: single players, or a locked pair that goes together
  const units = [], seen = new Set();
  for (const p of W) {
    if (seen.has(p.id)) continue; seen.add(p.id);
    const m = lockOf[p.id];
    if (m) { seen.add(m); units.push({ ids: [p.id, m], sk: Math.max(p.sk, Q[qi[m]].skips || 0) }); }
    else units.push({ ids: [p.id], sk: p.sk });
  }
  const forced = units.filter((u, k) => k === 0 || u.sk >= 2);
  const PW = mode === 'fcfs' ? 4 : 1.2;
  const pp = (x, y) => (h?.pp[key(x, y)] || 0), op = (x, y) => (h?.op[key(x, y)] || 0);
  const sameFour = four => four.some(id => { const l = h?.last[id]?.four; return l && four.every(x => l.includes(x)); });
  let best = null;
  const score = (chosen) => {
    const f = chosen.flatMap(u => u.ids);
    if (mixed && (f.filter(id => G[id] === 'm').length !== 2 || f.filter(id => G[id] === 'f').length !== 2)) return;
    let base = PW * chosen.reduce((s2, u) => s2 + units.indexOf(u) * u.ids.length, 0);
    if (sameFour(f)) base += 120;
    if (h && h.n) base += 18 * f.filter(id => h.lastIdx[id] === h.n - 1).length;
    if (mode === 'skill') { const R = f.map(rr); base += 6 * (Math.max(...R) - Math.min(...R)); }
    const pairs = chosen.filter(u => u.ids.length === 2).map(u => u.ids);
    for (const [p, q, s2, t] of SPLITS) {
      const a = [f[p], f[q]], b = [f[s2], f[t]];
      if (pairs.some(([x, y]) => (a.includes(x) && !a.includes(y)) || (b.includes(x) && !b.includes(y)))) continue;
      if (mixed && (G[a[0]] === G[a[1]] || G[b[0]] === G[b[1]])) continue;
      const locked = T => pairs.some(([x, y]) => T.includes(x) && T.includes(y));
      let sc = base;
      if (!locked(a)) sc += 25 * (h?.last[a[0]]?.partner === a[1] ? 1 : 0) + 8 * pp(a[0], a[1]);
      if (!locked(b)) sc += 25 * (h?.last[b[0]]?.partner === b[1] ? 1 : 0) + 8 * pp(b[0], b[1]);
      sc += (mode === 'social' ? 3 : 1) * a.reduce((s3, x) => s3 + b.reduce((u, y) => u + op(x, y), 0), 0);
      const diff = Math.abs(rr(a[0]) + rr(a[1]) - rr(b[0]) - rr(b[1]));
      sc += diff * (mode === 'balanced' || mode === 'mixed' || mode === 'courts' ? 30 : mode === 'social' || mode === 'fcfs' ? 0 : 8);
      if (!best || sc < best.sc) best = { sc, a, b };
    }
  };
  // everyone forced in first (up to 4 players), then try every way to fill the rest
  const must = []; let n = 0;
  for (const u of forced) if (n + u.ids.length <= 4) { must.push(u); n += u.ids.length; }
  const rest = units.filter(u => !must.includes(u));
  const go = (k, chosen, size) => {
    if (size === 4) return score(chosen);
    for (let j = k; j < rest.length; j++) if (size + rest[j].ids.length <= 4) go(j + 1, [...chosen, rest[j]], size + rest[j].ids.length);
  };
  go(0, must, n);
  if (!best && !noLocks) return pickBest(state, st, true, wide); // locks can't fit this round
  if (!best && mixed && !wide) return pickBest(state, st, noLocks, true); // look further down the line for a mixed four
  if (!best && mixed) return pickBest({ ...state, __nomix: true }, st, noLocks); // no mixed game possible: regular balanced doubles
  return best;
}

// Skill courts: court i only takes players whose level is in state.cl[i] (empty = any level)
function pickForCourt(state, st, i) {
  const L = (state.cl || [])[i] || [], ok = e => !L.length || L.includes(lvlOf(r(st, e.id)));
  const q = state.q.filter(ok); if (q.length < 4) return null;
  const m = pickBest({ ...state, mode: 'balanced', q: q.map(e => ({ ...e })) }, st); if (!m) return null;
  take(state, [...m.a, ...m.b]); return { a: m.a, b: m.b };
}
export function pickFour(state, st) {
  const Q = state.q;
  if (Q.length < 4) return null;
  if (state.mode === 'king') { const ids = Q.slice(0, 4).map(e => e.id); take(state, ids); return teams(ids, st); }
  const m = pickBest(state, st); take(state, [...m.a, ...m.b]); return { a: m.a, b: m.b };
}

export function fill(state, st) {
  if (state.started === false) return state; // waiting room: nothing fills until the admin starts
  state.courts = state.courts || [];
  while (state.courts.length < state.nc) state.courts.push(null);
  while (state.courts.length > state.nc) {
    const c = state.courts.pop();
    if (c) state.q.unshift(...[...c.a, ...c.b].filter(Boolean).map(id => ({ id, tag: '', since: NOW() })));
  }
  state.next = (state.next || []).filter(m => validNext(state, m));
  if (state.mode === 'courts') { state.next = []; state.courts = state.courts.map((c, i) => c || (t => (t ? { ...t, streak: 0, t0: null } : null))(pickForCourt(state, st, i))); return state; }
  state.courts = state.courts.map(c => {
    if (c) return c;
    let t = null;
    if (state.next.length && !(isSameFour(state.next[0], st) && state.q.length > 4)) { t = state.next.shift(); take(state, [...t.a, ...t.b]); t = { a: t.a, b: t.b }; }
    else if (state.next.length) { state.next.shift(); t = pickFour(state, st); } // planned match would repeat the same four: mix one in
    else t = pickFour(state, st);
    return t ? { ...t, streak: 0, t0: null } : null;
  });
  return planNext(state, st);
}

export function isSameFour(m, st) {
  const h = st && st.__hist, four = [...m.a, ...m.b]; if (!h) return false;
  return four.some(id => { const l = h.last[id]?.four; return l && four.every(x => l.includes(x)); });
}

// A queued match is still good if all four are waiting in the queue (not on a court, not in another match)
function validNext(state, m) {
  const inQ = new Set(state.q.map(e => e.id)), ids = [...m.a, ...m.b];
  return ids.length === 4 && ids.every(id => inQ.has(id));
}

// Keep up to 2 matches lined up from the queue, so players know they're next
export function planNext(state, st, rebuild) {
  if (state.started === false) return state;
  if (state.mode === 'courts') { state.next = []; return state; }
  const want = Math.min(2, Math.max(1, state.nc || 1));
  if (rebuild === 'all') state.next = [];
  else if (Number.isInteger(rebuild)) state.next.splice(rebuild, 1);
  state.next = (state.next || []).filter(m => validNext(state, m));
  const used = new Set(state.next.flatMap(m => [...m.a, ...m.b]));
  const sim = { ...state, q: state.q.filter(e => !used.has(e.id)).map(e => ({ ...e })) };
  while (state.next.length < want && sim.q.length >= 4) {
    const t = sim.mode === 'king' ? { ...teams(sim.q.slice(0, 4).map(e => e.id), st) } : pickFour(sim, st);
    if (!t) break;
    if (sim.mode === 'king') sim.q = sim.q.slice(4);
    state.next.push({ a: t.a, b: t.b });
  }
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
      state.q.push(...lose.map(id => ({ id, tag: 'L', since: NOW() })));
      const ch = state.q.slice(0, 2).map(e => e.id); take(state, ch);
      state.courts[ci] = { a: win, b: ch, streak, t0: null };
      return fill(state, st);
    }
  }
  state.q.push(...win.map(id => ({ id, tag: 'W', since: NOW() })), ...lose.map(id => ({ id, tag: 'L', since: NOW() })));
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

// ---------- Session awards (editorial cards) ----------
// Rules agreed with the club. Each player can win one award; if nobody else qualifies, the card isn't made.
// Returns { awards, podium, rows } where rows is the full standings (ranked on 4+ games first).
export function sessionAwards(players, priorGames, tonightGames) {
  const out = { awards: [], podium: null, rows: [] };
  if (!tonightGames.length) return out;
  const before = replay(players, priorGames);
  const st = replay(players, tonightGames, before);
  // per-player game log in order, and every upset of the night
  const log = {}, upsets = [], big = [];
  const rt = {}; for (const id in before) if (id !== '__upset') rt[id] = before[id].r;
  const R = id => rt[id] ?? (players.find(p => p.id === id)?.rating0 != null ? +players.find(p => p.id === id).rating0 : DEFAULT_R);
  for (const g of tonightGames) {
    const aw = g.score_a > g.score_b, W = aw ? g.team_a : g.team_b, L = aw ? g.team_b : g.team_a;
    const ws = Math.max(g.score_a, g.score_b), ls = Math.min(g.score_a, g.score_b);
    const ra = (R(g.team_a[0]) + R(g.team_a[1])) / 2, rb = (R(g.team_b[0]) + R(g.team_b[1])) / 2;
    const gap = aw ? rb - ra : ra - rb;
    if (gap > 0) upsets.push({ w: W, l: L, gap, s: `${ws}–${ls}` });
    big.push({ w: W, m: ws - ls, s: `${ws}–${ls}`, c: g.court });
    W.forEach(id => (log[id] = log[id] || []).push({ won: true, m: ws - ls }));
    L.forEach(id => (log[id] = log[id] || []).push({ won: false, m: ws - ls }));
    const e = 1 / (1 + Math.exp(-(ra - rb) * 2.5)), d = 0.08 * ((aw ? 1 : 0) - e);
    g.team_a.forEach(id => { rt[id] = R(id) + d; }); g.team_b.forEach(id => { rt[id] = R(id) - d; });
  }
  const pl = Object.entries(st).filter(([k, s]) => k !== '__upset' && s.g > 0)
    .map(([id, s]) => ({ id, g: s.g, w: s.w, l: s.l, d: s.pf - s.pa, pct: s.w / s.g, s: (log[id] || []).reduce((a, r) => { const c = r.won ? a[0] + 1 : 0; return [c, Math.max(a[1], c)]; }, [0, 0])[1], r: s.r, r0: s.r0 ?? (before[id] ? before[id].r : DEFAULT_R) }));
  const rank = (x, y) => y.w - x.w || y.pct - x.pct || y.d - x.d;
  const ranked = pl.filter(x => x.g >= 4).sort(rank), rest = pl.filter(x => x.g < 4).sort(rank);
  out.rows = [...ranked, ...rest];
  if (ranked.length >= 3) out.podium = ranked.slice(0, 3);
  const used = new Set(), pc = x => Math.round(x.pct * 100) + '%', sg = n => (n > 0 ? '+' : '') + n, rec = x => `${x.w}–${x.l}`;
  const first = (list) => list.find(x => !used.has(x.id));
  const give = (k, title, why, ids, stats) => { ids.forEach(i => used.add(i)); out.awards.push({ k, title, why, ids, stats }); };
  // 1. Player of the night
  let x = first(ranked.filter(p => p.w >= 3));
  if (x) give('mvp', 'Player of the night', 'Most wins of the session', [x.id], [[rec(x), 'Record'], [pc(x), 'Win rate'], [sg(x.d), 'Point diff']]);
  // 2. Flawless: every unbeaten player with 4+ games
  pl.filter(p => p.g >= 4 && p.l === 0).sort(rank).forEach(p => { if (!used.has(p.id)) give('flawless', 'Undefeated', 'Won every game played', [p.id], [[rec(p), 'Record'], [sg(p.d), 'Point diff']]); });
  // 3. On fire: longest winning streak (4+)
  const streak = id => { let b = 0, c = 0; for (const r of log[id] || []) { c = r.won ? c + 1 : 0; b = Math.max(b, c); } return b; };
  x = first(pl.map(p => ({ ...p, s: streak(p.id) })).filter(p => p.s >= 4).sort((a, b) => b.s - a.s || rank(a, b)));
  if (x) give('fire', 'On fire', 'Longest winning streak', [x.id], [[String(x.s), 'In a row'], [rec(x), 'Record']]);
  // 4. Clutch: most wins by 2 points or less (2+)
  x = first(pl.map(p => ({ ...p, c: (log[p.id] || []).filter(r => r.won && r.m <= 2).length })).filter(p => p.c >= 2).sort((a, b) => b.c - a.c || rank(a, b)));
  if (x) give('ice', 'Clutch', 'Won the close ones', [x.id], [[String(x.c), 'Close wins'], [rec(x), 'Record']]);
  // 5. Comeback: 2+ straight wins right after 2+ straight losses; biggest turnaround
  const turn = id => { const L = log[id] || []; let best = null; for (let i = 0; i < L.length; i++) { let l = 0; while (i + l < L.length && !L[i + l].won) l++; let w = 0; while (i + l + w < L.length && L[i + l + w].won) w++; if (l >= 2 && w >= 2 && (!best || l + w > best.l + best.w)) best = { l, w }; if (l) i += l - 1; } return best; };
  x = first(pl.map(p => ({ ...p, t: turn(p.id) })).filter(p => p.t).sort((a, b) => (b.t.l + b.t.w) - (a.t.l + a.t.w) || rank(a, b)));
  const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  if (x) give('comeback', 'Comeback', `${String(NUM[x.t.w] || x.t.w).replace(/^./, c => c.toUpperCase())} straight wins after ${NUM[x.t.l] || x.t.l} losses`, [x.id], [[String(x.t.w), 'Straight wins'], [rec(x), 'Record']]);
  // 6a. Bagel: won a game without the other side scoring (given even if they already won something; it's rare)
  const bagel = tonightGames.filter(g => Math.min(g.score_a, g.score_b) === 0 && Math.max(g.score_a, g.score_b) > 0).map(g => ({ w: g.score_a > g.score_b ? g.team_a : g.team_b, s: `${Math.max(g.score_a, g.score_b)}–0`, c: g.court })).find(b => b.w.every(i => i));
  if (bagel) give('bagel', 'Bagel', 'Won a game without dropping a point', bagel.w, [[bagel.s, 'Score'], [String(bagel.c ?? '–'), 'Court']]);
  // 7. Biggest upset: lower-rated pair wins, gap 0.30+
  const up = upsets.filter(u => u.gap >= 0.3 && u.w.every(i => !used.has(i))).sort((a, b) => b.gap - a.gap)[0];
  if (up) give('upset', 'Biggest upset', 'Beat a higher-rated pair', up.w, [[up.s, 'Score'], [up.gap.toFixed(2), 'Rating gap']]);
  // 8. Best duo: the partnership with the most wins together (3+), at least one partner not yet awarded
  const pairs = {};
  for (const g of tonightGames) {
    const aw = g.score_a > g.score_b;
    for (const [T, won] of [[g.team_a, aw], [g.team_b, !aw]]) {
      if (T.length < 2 || !T[0] || !T[1]) continue;
      const k = [...T].sort().join('|'), o = pairs[k] = pairs[k] || { ids: [...T].sort(), w: 0, l: 0, d: 0 };
      won ? o.w++ : o.l++; o.d += (won ? 1 : -1) * Math.abs(g.score_a - g.score_b);
    }
  }
  const bd = Object.values(pairs).filter(o => o.w >= 3 && o.ids.some(i => !used.has(i))).sort((a, b) => b.w - a.w || a.l - b.l || b.d - a.d)[0];
  if (bd) give('bestduo', 'Best duo', 'Most wins as a pair', bd.ids, [[String(bd.w), 'Wins together'], [`${bd.w}–${bd.l}`, 'As a pair'], [sg(bd.d), 'Point diff']]);
  else { // no pair won 3 together: the pair with the biggest single-game win (7+) gets it instead
    const bw = big.filter(b => b.m >= 7 && b.w.length > 1 && b.w.every(i => i) && b.w.some(i => !used.has(i))).sort((a, b) => b.m - a.m)[0];
    if (bw) give('bestduo', 'Best duo', 'Biggest win as a pair', bw.w, [[bw.s, 'Score'], ['+' + bw.m, 'Margin'], [String(bw.c ?? '–'), 'Court']]);
  }
  // 10. Rising star: biggest rating gain (+0.10, 4+ games)
  x = first(pl.filter(p => p.g >= 4 && p.r - p.r0 >= 0.1).sort((a, b) => (b.r - b.r0) - (a.r - a.r0)));
  if (x) give('rise', 'Rising star', 'Biggest rating jump', [x.id], [['+' + (x.r - x.r0).toFixed(2), 'Rating'], [x.r.toFixed(2), 'New rating'], [rec(x), 'Record']]);
  return out;
}

// Reshuffle "Up next": always gives a different matchup when one exists.
// Tries a new group of four (staying near the front of the queue), and if the
// same four are the only option, swaps the partners instead. Keeps each match in its place.
const mkey = m => [m.a.slice().sort().join(','), m.b.slice().sort().join(',')].sort().join('|');
export function reshuffleNext(state, st, idx) {
  state.next = (state.next || []).filter(m => validNext(state, m));
  const idxs = idx === 'all' ? state.next.map((_, i) => i) : [idx];
  for (const i of idxs) {
    const old = state.next[i]; if (!old) continue;
    const others = new Set(state.next.flatMap((m, k) => (k === i ? [] : [...m.a, ...m.b])));
    const pool = state.q.filter(e => !others.has(e.id));
    let best = null;
    for (let tries = 0; tries < 20 && !best; tries++) {
      const q = pool.map(e => ({ ...e })), w = Math.min(q.length, 4 + Math.min(6, tries));
      for (let j = w - 1; j > 0; j--) { const r = Math.floor(Math.random() * (j + 1)); [q[j], q[r]] = [q[r], q[j]]; }
      const sim = { ...state, q };
      const t = sim.mode === 'king' ? teams(q.slice(0, 4).map(e => e.id), st) : pickFour(sim, st);
      if (t && mkey(t) !== mkey(old)) best = { a: t.a, b: t.b };
    }
    if (!best) {
      const ids = [...old.a, ...old.b];
      for (const p of [[0, 2, 1, 3], [0, 3, 1, 2], [0, 1, 2, 3]]) { const m = { a: [ids[p[0]], ids[p[1]]], b: [ids[p[2]], ids[p[3]]] }; if (mkey(m) !== mkey(old)) { best = m; break; } }
    }
    if (best) state.next[i] = best;
  }
  return planNext(state, st);
}

// Award tiers: gold for the night's top honours, silver for skill and streaks, bronze for the fun ones
export const TIER = { mvp: 'gold', flawless: 'gold', spirit: 'gold', fire: 'silver', ice: 'silver', comeback: 'silver', rise: 'silver', bestduo: 'silver', pom: 'gold', mi: 'gold', upset: 'silver', bagel: 'bronze' };

// Personal milestones crossed during one session (games, wins, level), for one player
const GAME_MS = [10, 25, 50, 100, 200, 500], WIN_MS = [1, 10, 25, 50, 100, 250];
export function milestones(players, allGames, sessionId, pid, levelOf) {
  const inS = g => g.session_id === sessionId, mine = g => g.team_a.includes(pid) || g.team_b.includes(pid);
  const sg = allGames.filter(g => inS(g) && mine(g)); if (!sg.length) return [];
  const first = sg[0].created_at, before = allGames.filter(g => !inS(g) && g.created_at < first);
  const cnt = L => { let g = 0, w = 0; for (const x of L) if (mine(x)) { g++; const aw = x.score_a > x.score_b; if (aw ? x.team_a.includes(pid) : x.team_b.includes(pid)) w++; } return { g, w }; };
  const a = cnt(before), b = cnt([...before, ...sg]), out = [];
  if (a.g === 0) out.push({ k: 'welcome', n: b.g, w: b.w });
  GAME_MS.filter(m => a.g < m && b.g >= m).forEach(m => out.push({ k: 'games', n: m }));
  WIN_MS.filter(m => a.w < m && b.w >= m).forEach(m => out.push({ k: 'wins', n: m }));
  if (levelOf) {
    const r0 = (replay(players, before)[pid] || {}).r, r1 = (replay(players, [...before, ...sg])[pid] || {}).r;
    if (r0 != null && r1 != null && a.g > 0 && levelOf(r1) !== levelOf(r0) && r1 > r0) out.push({ k: 'level', lv: levelOf(r1), r: r1, lv0: levelOf(r0), r0 });
  }
  return out;
}

// Monthly awards for a month ('2027-01', Philippine time): Player of the month (most wins) and Most improved (biggest rating gain).
// Only players with 2+ open plays and 8+ games that month can win, so one lucky night can't take it.
export function monthlyAwards(players, games, ym) {
  const [y, m] = ym.split('-').map(Number), from = new Date(Date.UTC(y, m - 1, 1, -8)).toISOString(), to = new Date(Date.UTC(y, m, 1, -8)).toISOString();
  const G = games.filter(g => g.created_at >= from && g.created_at < to); if (!G.length) return [];
  const st = {};
  for (const g of G) { const aw = g.score_a > g.score_b, mg = Math.abs(g.score_a - g.score_b);
    for (const [T, won] of [[g.team_a, aw], [g.team_b, !aw]]) for (const id of T) { if (!id) continue; const o = st[id] = st[id] || { id, s: new Set(), g: 0, w: 0, l: 0, d: 0 }; o.s.add(g.session_id); o.g++; won ? o.w++ : o.l++; o.d += won ? mg : -mg; } }
  const el = Object.values(st).filter(o => o.s.size >= 2 && o.g >= 8), out = [];
  const rec = o => `${o.w}–${o.l}`, pct = o => Math.round(o.w / o.g * 100) + '%';
  const pom = el.slice().sort((a, b) => b.w - a.w || b.w / b.g - a.w / a.g || b.d - a.d)[0];
  if (pom) out.push({ k: 'pom', title: 'Player of the month', why: 'Most wins of the month', ids: [pom.id], tier: 'gold', stats: [[String(pom.w), 'Wins'], [rec(pom), 'Record'], [pct(pom), 'Win rate'], [String(pom.s.size), 'Open plays']] });
  const before = games.filter(g => g.created_at < from), upto = games.filter(g => g.created_at < to);
  const r0 = replay(players, before), r1 = replay(players, upto), start = id => (r0[id] && r0[id].r) ?? +(((players.find(p => p.id === id) || {}).rating0) ?? 3.2);
  const mi = el.map(o => ({ ...o, r: r1[o.id] && r1[o.id].r, r0: start(o.id) })).filter(o => o.r != null && o.r - o.r0 >= 0.05 && (!pom || o.id !== pom.id)).sort((a, b) => (b.r - b.r0) - (a.r - a.r0))[0];
  if (mi) out.push({ k: 'mi', title: 'Most improved', why: 'Biggest rating gain of the month', ids: [mi.id], tier: 'gold', stats: [['+' + (mi.r - mi.r0).toFixed(2), 'Rating'], [mi.r.toFixed(2), 'New rating'], [rec(mi), 'Record'], [String(mi.s.size), 'Open plays']] });
  return out;
}
