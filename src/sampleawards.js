// TEMPORARY: sample award cards for admins. Real members, made-up results. Lives in memory only; nothing is saved to the club's data.
import { sessionAwards } from './logic.js';
const pick = a => a[Math.floor(Math.random() * a.length)];
const mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

function night(ids, sid, at) {
  const n = {}, G = [], skill = Object.fromEntries(ids.map(id => [id, Math.random() * 2]));
  for (let i = 0; i < Math.max(12, Math.round(ids.length * 1.6)); i++) {
    const t = mix(ids).sort((a, b) => (n[a] || 0) - (n[b] || 0)).slice(0, 4); t.forEach(id => { n[id] = (n[id] || 0) + 1; });
    const [a, b, c, d] = mix(t), w = Math.random() < 1 / (1 + Math.exp(-(skill[a] + skill[b] - skill[c] - skill[d]) * 2)), l = pick([0, 2, 3, 4, 5, 6, 7, 8, 9, 9]);
    G.push({ id: 'smp' + i, session_id: sid, court: 1 + i % 2, team_a: [a, b], team_b: [c, d], score_a: w ? 11 : l, score_b: w ? l : 11, created_at: new Date(at + i * 6e5).toISOString() });
  }
  return G;
}

// One random night, picked so that as many awards as possible come from the club's real rules; the rest are filled in at random
export function sampleNight(players, session) {
  const ids = players.map(p => p.id), sid = 'sample', at = Date.parse((session && session.starts_at) || new Date()); let games, res, best = -1;
  for (let i = 0; i < 60; i++) { const g = night(ids, sid, at), r = sessionAwards(players, [], g), k = new Set(r.awards.map(a => a.k)).size + (r.podium ? .5 : 0); if (k > best) { best = k; games = g; res = r; } }
  const have = new Set(res.awards.map(a => a.k)), two = () => mix(ids).slice(0, 2);
  const FILL = [
    ['mvp', 'Player of the night', 'Most wins of the session', () => [res.rows[0].id], []],
    ['spirit', 'Spirit award', 'Best energy, picked by the club', () => [pick(ids)], []],
    ['flawless', 'Flawless', 'Won every game played', () => [pick(ids)], [['5–0', 'Record']], { w: 5, l: 0, g: 5, d: 21 }],
    ['fire', 'On fire', 'Longest winning streak', () => [pick(ids)], [['5', 'In a row']]],
    ['ice', 'Ice cold', 'Best in close games', () => [pick(ids)], [['3', 'Close wins']], { w: 4, l: 2, g: 6, d: 5 }],
    ['comeback', 'Comeback', 'Three straight wins after two losses', () => [pick(ids)], [['3', 'Straight wins']]],
    ['bagel', 'Bagel', 'Won a game without dropping a point', two, [['11–0', 'Score']]],
    ['duo', 'Dynamic duo', 'Biggest win of the session', two, [['11–2', 'Score']]],
    ['upset', 'Biggest upset', 'Beat a higher-rated pair', two, [['11–8', 'Score'], ['0.45', 'Rating gap']]],
    ['bestduo', 'Best duo', 'Most wins as a pair', two, [['4', 'Wins together'], ['4–0', 'As a pair']]],
    ['rise', 'Rising star', 'Biggest rating jump', () => [pick(ids)], [['+0.18', 'Rating'], ['3.24', 'New rating']], { w: 5, l: 2, g: 7, d: 14 }]
  ];
  const awards = FILL.map(([k, title, why, who, stats, row]) => {
    const real = have.has(k) && res.awards.find(a => a.k === k); if (real) return { a: real, rows: res.rows };
    const w = who(); return { a: { k, title, why, ids: w, stats }, rows: row ? [{ id: w[0], ...row }] : res.rows };
  });
  return { sid, games, res: { ...res, podium: res.podium || res.rows.slice(0, 3), awards: awards.map(x => x.a) }, awards, session: { ...(session || {}), id: sid, title: (session && session.title) || 'Open Play 01', starts_at: new Date(at).toISOString() } };
}
