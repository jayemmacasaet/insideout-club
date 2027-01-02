// Turns an app item (award, my night, milestone, night card, member card) into a finished share card.
// ctx: { P(id) -> player, photo(url, max) -> {bw}|null, sess, day, month(date), handle, matches(sid, pid), firstGame(pid), isFirstSession(sid) }
import { playerCard, nightCard, awardData, withBg } from './setcards.js';
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const first = n => String(n || '').trim().split(/\s+/)[0];

// "Open Play 01" -> "Open / Play 01": two lines of similar length
const twoLines = t => { const w = String(t).trim().replace(/^Open Play\b/, 'Open play').split(/\s+/); let b = 1, d = 1e9; for (let i = 1; i < w.length; i++) { const m = Math.max(w.slice(0, i).join(' ').length, w.slice(i).join(' ').length); if (m < d) { d = m; b = i; } } return w.length < 2 ? w[0] : w.slice(0, b).join(' ') + '\n' + w.slice(b).join(' '); };

// Your own cards are designed light, awards and night cards dark; both exist in the other version too
// Member card rows: who they are, how they play, what they've won (4:5 post drops the partner row to fit)
const memberRows = (d, r) => {
  const aw = (d.badges || []).filter(([t]) => !/ games$/.test(t)), tot = aw.reduce((n, [, c]) => n + c, 0);
  const awards = aw.length ? `${aw[0][0]}${aw[0][1] > 1 ? ' ×' + aw[0][1] : ''}${tot > aw[0][1] ? ` +${tot - aw[0][1]}` : ''}` : '';
  const rec = d.stats[0][0] + (d.stats[2] && d.stats[2][0] !== '–' ? ` · ${d.stats[2][0]}` : '');
  return [['Member', `${String(d.no).replace('#', '')} · since ${d.since}`], [d.stats[0][1], rec], ['Games played', d.stats[1][0]], ['Rating', `${d.rating}, ${d.level}`],
    ...(awards ? [['Awards', awards]] : []), ...(d.partner && r !== '45' ? [['Partner', d.partner]] : [])];
};
export const cardMode = it => ['night', 'ms', 'member'].includes(it.k) ? 'light' : 'dark';
export const setCard = async (it, ctx, r, theme = 'club', mode) => withBg(await draw(it, ctx, r, theme, (mode || cardMode(it)) === 'light'), theme);
async function draw(it, ctx, r, theme, light) {
  const { P, photo } = ctx, meta = ctx.meta;
  const person = async (id, max = 1200) => ({ name: P(id).name, photo: await photo(P(id).photo_url, max, theme !== 'club') });
  const people = ids => Promise.all(ids.map(id => person(id)));
  const small = ids => Promise.all(ids.map(id => person(id, 420)));
  const nm = ids => ids.map(id => P(id).name).join(' & '), sh = ids => ids.map(id => first(P(id).name)).join(' & ');
  if (it.k === 'award') {
    const row = it.a.ids.length === 1 && it.res ? it.res.rows.find(x => x.id === it.a.ids[0]) : null;
    // Clutch: show the close wins themselves (11–9, 12–10…)
    const close = it.a.k === 'ice' && it.a.ids.length === 1 ? ctx.matches(it.a.ids[0]).filter(g => { const [x, y] = String(g.s).split('–').map(Number); return g.w && x - y <= 2; }) : null;
    return playerCard({ theme, light, ...awardData(it.a, row), ...(close && close.length ? { games: close, gamesLabel: close.length === 1 ? 'Close win' : 'Close wins' } : {}), addEvent: true, people: await people(it.a.ids), meta }, r);
  }
  if (it.k === 'night') {
    const n = it.a, x = n.r;
    return playerCard({ theme, title: 'My night', bg: 'a', lightBg: 'light1', layout: 'stats', light, people: await people(it.ids), meta, games: ctx.matches(it.ids[0]),
      line: `Won ${x.w} of ${pl(x.g, 'game')}`, stats: [[`${x.w}–${x.l}`, 'record'], [Math.round(x.pct * 100) + '%', 'win rate'], ...(n.best ? [[n.best.s, 'best win']] : [])] }, r);
  }
  if (it.k === 'ms') {
    const m = it.m, P1 = await people(it.ids), base = { theme, light, people: P1, meta };
    if (m.k === 'welcome') return playerCard(ctx.isFirstSession ? { ...base, title: 'First serve', bg: 'd', lightBg: 'light1', layout: 'head', line: 'Played the first open play ever' }
      : { ...base, title: 'Welcome', bg: 'night', lightBg: 'light2', layout: 'full', line: `First night with the club, won ${m.w} of ${m.n}` }, r);
    if (m.k === 'level') return playerCard({ theme, ...base, title: 'Level up', bg: 'b', lightBg: 'light1', layout: 'level', line: `Now ${m.lv}, rated ${m.r.toFixed(2)}`, from: [m.lv0, m.r0.toFixed(2)], to: [m.lv, m.r.toFixed(2)] }, r);
    const one = m.k === 'wins' && m.n === 1, since = ctx.firstGame(it.ids[0]), unit = m.k === 'wins' ? 'wins' : 'games';
    if (one) return playerCard({ theme, ...base, title: 'First win', bg: 'c', lightBg: 'light2', layout: 'head', line: 'The first of many' }, r);
    return playerCard({ theme, ...base, title: `${m.n} ${unit}`, n: m.n, unit: [`${unit} with`, 'the club'], bg: 'month', lightBg: 'light2', layout: 'number', line: since ? `First game on ${since}` : `${m.n} ${unit} with the club` }, r);
  }
  if (it.k === 'member') {
    const d = ctx.member(it.ids[0]);
    return playerCard({ theme, title: P(it.ids[0]).name, member: true, sub: false, bg: 'b', lightBg: 'light2', layout: 'pass', light, people: await people(it.ids), meta,
      rows: memberRows(d, r) }, r);
  }
  const rows = it.res.rows, count = `${pl(rows.length, 'player')}, ${pl(ctx.gameCount, 'game')}`;
  if (it.k === 'open') return nightCard('open', { theme, light, title: twoLines(meta.session), count, meta, photo: meta.group ? await photo(meta.group, 1600, theme !== 'club').catch(() => null) : null }, r);
  if (it.k === 'cover') {
    const W = it.res.awards, ids = [...new Set(W.flatMap(a => a.ids))];
    return nightCard('cover', { theme, light, count: `${pl(W.length, 'award')}, ${pl(ids.length, 'winner')}`, meta, faces: await small(ids.slice(0, 11)), winners: W.map(a => ({ award: a.title, name: a.ids.length > 1 ? sh(a.ids) : nm(a.ids) })) }, r);
  }
  if (it.k === 'podium') return nightCard('podium', { theme, light, meta, top: await Promise.all(it.res.podium.map(async x => ({ ...(await person(x.id, 700)), w: x.w, l: x.l, d: x.d }))) }, r);
  if (it.k === 'board') { const f = await small(rows.slice(0, 16).map(x => x.id)); return nightCard('board', { theme, light, count, meta, rows: rows.map((x, i) => f[i] || { name: P(x.id).name }) }, r); }
  return '';
}
