// Inside Out share cards. Every award has its own layout; the photo is black and white, the award name is the headline.
// Numbers below are in 1080-wide design pixels; u() turns them into the 360-wide card the app scales and saves at 3x.
import { initials, CLUB_HANDLE } from './cards.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const u = n => +(n / 3).toFixed(2) + 'px';
let asset = f => '/' + f;
export const setCardAssets = fn => { asset = fn; };

const LIME = '#C8E62B', INK = '#023020';
const DARK = { bg: '#021e14', ink: '#ffffff', head: LIME, mute: '#b9cdc2', line: 'rgba(255,255,255,.14)', panel: 'rgba(3,42,28,.72)', edge: 'rgba(255,255,255,.16)', wm: '#ffffff' };
const LIGHT = { bg: '#ffffff', ink: INK, head: '#1a6a42', mute: '#4f665b', line: 'rgba(2,48,32,.14)', panel: 'rgba(255,255,255,.82)', edge: 'rgba(2,48,32,.14)', wm: INK };
const FILL = [[LIME, INK], ['#0f6a45', '#ffffff'], ['#dfe9e3', INK]];
let C = DARK;

// ---------- building blocks ----------
const at = (l, t, w, h) => `position:absolute;left:${u(l)};top:${u(t)};width:${u(w)};${h ? `height:${u(h)};` : ''}`;
// One block of text. fit: shrink to stay on one line; alt: shorter text to use when it would get too small.
const tx = (s, l, t, w, fs, o = {}) => `<div class="${o.fit === false ? '' : 'ft1'}"${o.alt ? ` data-alt="${esc(o.alt)}"` : ''} style="${at(l, t, w)}font-size:${u(fs)};font-weight:${o.wt || 400};color:${o.c || C.ink};text-align:${o.al || 'left'};line-height:${o.lh || 1.28};letter-spacing:${o.ls ?? '-.01em'}">${esc(s)}</div>`;
const head = (s, l, t, w, fs, al) => s.split('\n').map((x, i) => tx(x, l, t + i * fs, w, fs, { wt: 800, c: C.head, lh: 1, ls: '-.02em', al })).join('');
const logo = (l, t, col) => `<span class="wm" style="${at(l, t, 330, 100)}background:${col || C.wm};-webkit-mask-image:url(${asset('brand/wordmark.png')});mask-image:url(${asset('brand/wordmark.png')})"></span>`;
const seed = n => [...String(n || '')].reduce((a, c) => a + c.charCodeAt(0), 0);
const face = (p, l, t, w, h, rad = 40, o = {}) => {
  const st = `${at(l, t, w, h)}border-radius:${typeof rad === 'string' ? rad : u(rad)};${o.x || ''}`;
  if (p && p.photo) return `<img src="${esc(p.photo.bw)}" alt="" style="${st}object-fit:cover;object-position:${o.pos || '50% 0%'}">`;
  const [bg, fg] = FILL[o.f ?? (w < 400 ? seed(p && p.name) % 3 : 1)];
  return `<div class="ini2" style="${st}${o.pad ? `padding:${o.pad};` : ''}${o.al || ''}background:${bg};color:${fg};font-size:${u(Math.min(w, h) * (o.k || .37))}">${esc(initials(p && p.name))}</div>`;
};
const first = n => String(n || '').trim().split(/\s+/)[0];
const names = P => P.map(p => p.name).join(' & ');
const short = P => P.map(p => first(p.name)).join(' & ');
const place = m => [m.venue, m.day].filter(Boolean).join(', ');
const event = (m, l, t, al = 'left', w = 940) => tx(m.session, l, t, w, 40, { wt: 700, al }) + tx(place(m), l, t + 51, w, 40, { al }) + tx(CLUB_HANDLE, l, t + 116, w, 34, { c: C.mute, al });
const eventRow = (m, t) => tx(m.session, 72, t, 540, 38, { wt: 700 }) + tx(place(m), 72, t + 49, 560, 38) + tx(CLUB_HANDLE, 640, t + 50, 368, 34, { c: C.mute, al: 'right' });
const who = (d, l, t, w, fs, al) => tx(names(d.people), l, t, w, fs, { wt: 600, al, alt: short(d.people) });
const line = (s, l, t, w = 940, fs = 46, al) => tx(s, l, t, w, fs, { c: C.mute, al });
const stat = ([a, b], t, fs = 124) => tx(String(a).replace('–', '-'), 716, t, 310, fs, { wt: 800, lh: 1, ls: '-.02em' }) + tx(b, 716, t + fs + 6, 310, 38, { c: C.mute, lh: 1.2, ls: '0' });
const row = (a, b, last) => `<div class="rw2" style="padding:${u(21)} 0;${last ? '' : `border-bottom:${u(2)} solid ${C.line}`}"><span style="font-size:${u(36)};color:${C.mute}">${esc(a)}</span><b style="font-size:${u(42)}">${esc(b)}</b></div>`;
const shell = (bg, body, r, k) => `<div class="ed nc ${k}${r === '45' ? ' r45' : ''}" style="background:${C.bg};color:${C.ink}"><img class="bgi" src="${asset(`cards/${bg}.jpg`)}" alt="">${body}</div>`;

// Photo across the top that melts into the background (two photos side by side for a pair)
const topPhoto = (P, h, end = 98) => `<div class="tph" style="${at(0, 0, 1080, h)}-webkit-mask-image:linear-gradient(180deg,#000 52%,transparent ${end}%);mask-image:linear-gradient(180deg,#000 52%,transparent ${end}%)">${P.length > 1 ? face(P[0], 0, 0, 540, h, 0) + face(P[1], 540, 0, 540, h, 0, { f: 2 }) : face(P[0], 0, 0, 1080, h, 0, { k: .42, pos: '42% 0%' })}</div><div style="${at(0, 0, 1080, 340)}background:linear-gradient(180deg,rgba(2,30,20,${end < 98 ? .7 : .75}),rgba(2,30,20,0))"></div>`;

// ---------- layouts ----------
const L = {
  full: d => topPhoto(d.people, 1300, d.light ? 94 : 98) + logo(70, 140, '#ffffff') + (d.title.includes('\n') ? head(d.title, 70, 1060, 940, 146) : head(d.title, 66, 1190, 940, 204)) + who(d, 72, d.light ? 1406 : 1376, 940, 68) + line(d.line, 72, d.light ? 1496 : 1470) + event(d.meta, 72, 1610),
  head: d => logo(70, 140) + head(d.title, 66, 300, 940, d.title.length > 9 ? 176 : 204) + (d.people.length > 1 ? face(d.people[0], 70, 560, 464, 850, `${u(40)} 0 0 ${u(40)}`) + face(d.people[1], 546, 560, 464, 850, `0 ${u(40)} ${u(40)} 0`, { f: 2 }) : (d.title.length > 9 ? face(d.people[0], 70, 530, 940, 880) : face(d.people[0], 70, 560, 940, 850))) + who(d, 72, 1444, 936, 60) + line(d.line, 72, 1522, 936, 44) + eventRow(d.meta, 1640),
  edgeR: d => logo(70, 140) + face(d.people[0], 250, 290, 980, 980, '50%', { pos: '30% 0%', pad: `0 ${u(130)} 0 0` }) + `<div class="shade" style="${at(-260, 960, 1000, 700)}"></div>` + head(d.title, 66, 1070, 560, 220) + who(d, 560, 1330, 460, 50) + tx(d.line, 560, 1394, 460, 50) + event(d.meta, 72, 1610),
  edgeL: d => logo(680, 140) + face(d.people[0], -120, 270, 880, 880, '50%', { pos: '62% 0%', pad: `0 0 0 ${u(120)}` }) + head(d.title, 310, 1090, 700, 190, 'right') + who(d, 210, 1488, 800, 56, 'right') + line(d.line, 210, 1562, 800, 42, 'right') + tx(d.meta.session, 460, 1664, 550, 38, { wt: 700, al: 'right' }) + tx(place(d.meta), 460, 1713, 550, 38, { al: 'right' }) + tx(CLUB_HANDLE, 72, 1714, 370, 34, { c: C.mute }),
  stats: d => logo(70, 140) + face(d.people[0], 70, 320, 590, d.games ? 860 : 930, 40, { pos: '42% 0%' }) + d.stats.slice(0, 3).map((s, i) => stat(s, (d.games ? 330 : 340) + i * (d.games ? 300 : 330), d.big)).join('') + (d.games
    ? head(d.title, 66, 1226, 940, 176) + who(d, 72, 1416, 936, 60) + `<div class="gms" style="${at(72, 1522, 936)}font-size:${u(d.games.length > 6 ? 36 : 42)}">${d.games.slice(-8).map(g => `<span style="${g.w ? 'font-weight:700' : `color:${C.mute}`}">${esc(g.s)}</span>`).join('')}</div>` + eventRow(d.meta, 1640)
    : head(d.title, 68, 1304, 940, 164) + who(d, 72, 1486, 936, 60) + event(d.meta, 72, 1610)),
  pass: (d, ph = d.member ? 600 : 560) => logo(375, 150) + `<div class="pss" style="${at(70, 320, 940)}padding:${u(48)} ${u(52)} ${u(30)};border-radius:${u(52)};background:${C.panel};border:${u(2)} solid ${C.edge}"><div style="position:relative;height:${u(ph)}">${face(d.people[0], 0, 0, 836, ph, 30, { pos: '50% 12%' })}</div>
    <div class="ft1" style="margin-top:${u(38)};font-size:${u(d.title.length > 10 ? 118 : 150)};font-weight:800;line-height:1;letter-spacing:${d.member ? '-.02em' : '-.022em'};color:${C.head}">${esc(d.title)}</div>${d.sub === false ? `<div style="height:${u(18)}"></div>` : `<div class="ft1" style="margin:${u(10)} 0 ${u(18)};font-size:${u(58)};font-weight:600;line-height:1.2">${esc(names(d.people))}</div>`}
    ${d.rows.map((x, i) => row(x[0], x[1], i === d.rows.length - 1)).join('')}</div>` + tx(CLUB_HANDLE, 70, 1700, 940, 38, { al: 'center' }),
  pairL: d => logo(70, 140) + face(d.people[0], 70, 320, 455, 780, 40) + face(d.people[1], 555, 430, 455, 780, 40, { f: 2 }) + tx(d.people[0].name, 72, 1112, 450, 42, { wt: 600, alt: first(d.people[0].name) }) + tx(d.people[1].name, 557, 364, 450, 42, { wt: 600, alt: first(d.people[1].name) }) + head(d.title, 66, 1262, 940, 184) + tx(d.line, 72, 1470, 936, 46) + event(d.meta, 72, 1610),
  pairR: d => logo(680, 140) + face(d.people[0], 70, 430, 455, 780, 40) + face(d.people[1], 555, 320, 455, 780, 40, { f: 2 }) + tx(d.people[0].name, 72, 364, 450, 42, { wt: 600, alt: first(d.people[0].name) }) + tx(d.people[1].name, 557, 1112, 450, 42, { wt: 600, alt: first(d.people[1].name) }) + head(d.title, 66, 1278, 940, 156) + tx(d.line, 72, 1466, 936, 46) + event(d.meta, 72, 1610),
  over: d => logo(375, 150) + face(d.people[0], 90, 320, 540, 620, 40, { al: 'align-items:flex-start;justify-content:flex-start;', pad: `${u(60)} 0 0 ${u(54)}` }) + face(d.people[1], 438, 628, 552, 632, 40, { f: 2, x: `border:${u(6)} solid #04301f;` }) + head(d.title, 40, 1306, 1000, 138, 'center') + who(d, 72, 1460, 936, 58, 'center') + line(d.line, 40, 1538, 1000, 42, 'center') + tx(d.meta.session, 40, 1636, 1000, 38, { wt: 700, al: 'center' }) + tx(place(d.meta), 40, 1685, 1000, 38, { al: 'center' }) + tx(CLUB_HANDLE, 40, 1746, 1000, 34, { c: C.mute, al: 'center' }),
  number: d => logo(70, 140) + face(d.people[0], 300, 250, 880, 880, '50%', { pos: '30% 0%', pad: `0 ${u(100)} 0 0` }) + ((n, L) => tx(n, 56, 1100 + (330 - L[0]), 940, L[0], { wt: 800, c: C.head, lh: 1, ls: '-.02em' }) + d.unit.map((x, i) => tx(x, L[1], 1272 + i * 60, 1010 - L[1], 60, { wt: 600, lh: 1 })).join(''))(String(d.n), [[330, 290], [330, 500], [270, 600]][Math.min(3, String(d.n).length) - 1]) + who(d, 72, 1452, 936, 60) + line(d.line, 72, 1530, 936, 44) + eventRow(d.meta, 1640),
  level: d => logo(375, 150) + face(d.people[0], 190, 320, 700, 700, 40) + head(d.title, 40, 1070, 1000, 184, 'center') + who(d, 40, 1264, 1000, 60, 'center')
    + `<div style="${at(140, 1424, 800, 8)}border-radius:9px;background:linear-gradient(90deg,rgba(2,48,32,.18),${LIME} 92%)"></div><div style="${at(126, 1412, 32, 32)}border-radius:50%;background:#b9cdc2"></div><div style="${at(908, 1400, 56, 56)}border-radius:50%;background:${LIME}"></div>`
    + tx(d.from[0], 72, 1464, 440, 40, { c: C.mute }) + tx(d.from[1], 72, 1515, 440, 40, { c: C.mute }) + tx(d.to[0], 568, 1464, 440, 40, { wt: 800, al: 'right' }) + tx(d.to[1], 568, 1515, 440, 40, { wt: 800, al: 'right' })
    + tx(d.meta.session, 40, 1624, 1000, 38, { wt: 700, al: 'center' }) + tx(place(d.meta), 40, 1673, 1000, 38, { al: 'center' }) + tx(CLUB_HANDLE, 40, 1734, 1000, 34, { c: C.mute, al: 'center' })
};
// 4:5 post: every player card shares the full-photo layout, so nothing gets cramped
const post = d => { const t = d.title.replace('\n', ' '), two = t.length > 14 && d.title.includes('\n');
  return topPhoto(d.people, 1000) + `<div style="${at(0, 1090, 1080, 260)}background:linear-gradient(0deg,${C.bg}cc,${C.bg}00)"></div>` + logo(70, 56, '#ffffff') + (two ? head(d.title, 66, 736, 940, 142) : head(t, 66, 870, 948, t.length > 14 ? 104 : 150)) + who(d, 72, 1032, 936, 60) + line(d.line, 72, 1110, 936, 44) + eventRow(d.meta, 1206); };

// Rows of faces, best placed in the middle
const middleOut = a => { const o = []; a.forEach((x, i) => i % 2 ? o.unshift(x) : o.push(x)); return o; };
const crowd = (P, y, rows) => { P = P.slice(0, rows > 2 ? 16 : rows > 1 ? 11 : 5); const n = P.length <= 5 ? 1 : P.length <= 11 ? Math.min(2, rows) : Math.min(3, rows), out = []; let i = 0;
  for (let r = 0; r < n; r++) { const left = P.length - i, k = r === n - 1 ? left : Math.min(5 + (r % 2), Math.ceil(left / (n - r))); const g = middleOut(P.slice(i, i + k)); i += k;
    const x0 = (1080 - (k * 258 - 26)) / 2 + (n > 1 ? 31 : 0); g.forEach((p, j) => out.push(face(p, x0 + j * 258, y + r * 258, 232, 232, '50%'))); }
  return out.join(''); };
const listTop = (m, r, lines) => { const y = r === '45' ? 56 : 150, H = Math.max(90, lines.length * 41.6), o = (H - lines.length * 41.6) / 2; return `<span class="wm" style="${at(72, y + (H - 90) / 2, 297, 90)}background:#fff;-webkit-mask-image:url(${asset('brand/wordmark.png')});mask-image:url(${asset('brand/wordmark.png')})"></span>` + lines.map((x, i) => tx(x, 400, y + o + i * 41.6, 608, 32, { al: 'right', wt: i ? 400 : 700, lh: 1.3, ls: '0' })).join(''); };
const listHead = (t, s, r, fs = 48) => { const y = r === '45' ? 176 : 306; return tx(t, 70, y, 940, 100, { wt: 800, lh: 1.1, ls: '-.015em' }) + tx(s, 72, y + 118, 936, fs, { c: C.mute, lh: 1.2, ls: '-.011em' }); };
const cols = (A, y, cell) => { const k = Math.ceil(A.length / 2); return A.map((x, i) => cell(x, i, i < k ? 72 : 568, y, i < k ? i : i - k)).join(''); };

const T = {
  open: (d, r) => { const y = r === '45' ? -330 : 0; return d.title.split('\n').map((x, i) => tx(x, 70, 720 + y + i * 171, 940, 178, { wt: 800, c: C.head, lh: .96, ls: '-.017em' })).join('') + tx(d.count + '.', 72, 1110 + y, 936, 54, { wt: 700, lh: 1.25 }) + tx('Here’s who won the night.', 72, 1177 + y, 936, 54) + tx(CLUB_HANDLE, 72, (r === '45' ? 1206 : 1700), 600, 38, { wt: 400 }) + tx(place(d.meta), 72, (r === '45' ? 1258 : 1752), 600, 32) + `<span class="wm" style="${at(711, r === '45' ? 1204 : 1702, 297, 90)}background:#fff;-webkit-mask-image:url(${asset('brand/wordmark.png')});mask-image:url(${asset('brand/wordmark.png')})"></span>`; },
  cover: (d, r) => { const p = r === '45', y = p ? 390 : 540, h = p ? 122 : 124; return listTop(d.meta, r, [d.meta.session, place(d.meta)]) + listHead('Tonight’s winners', d.count, r) + cols(d.winners.slice(0, 10), y, (w, i, x, y0, j) => tx(w.name, x, y0 + j * h, 444, 46, { wt: 700, lh: 1.2, ls: '-.013em' }) + tx(w.award, x, y0 + j * h + 55, 444, 34, { c: C.head, lh: 1.25, ls: '0' })) + (p ? crowd(d.faces, 1040, 1) : crowd(d.faces, 1196, 2) + tx(CLUB_HANDLE, 72, 1734, 900, 38)); },
  podium: (d, r) => { const p = r === '45', G = p ? [[355, 320, 370, 1], [120, 800, 240, 1], [720, 800, 240, 1]] : [[300, 492, 480], [110, 1180, 320], [650, 1180, 320]];
    return listTop(d.meta, r, []) + listHead('The podium', d.meta.session, r, 40) + d.top.map((x, i) => { const [l, t, s] = G[i], cx = l + s / 2, w = i ? 500 : 900, fs = i ? 48 : 68; return face(x, l, t, s, s, '50%', { f: i ? i : 0 }) + `<div class="ft1" style="${at(cx - w / 2, t + s + (p ? 10 : 18), w)}text-align:center;font-size:${u(fs)};font-weight:600;line-height:1.15;letter-spacing:-.01em"><b style="font-weight:800;color:${C.head}">${i + 1}</b> ${esc(x.name)}</div>` + tx(`${x.w}–${x.l}`, cx - w / 2, t + s + (p ? 10 : 18) + fs * 1.15, w, 40, { c: C.mute, al: 'center' }); }).join('')
      + tx(CLUB_HANDLE, 72, p ? 1256 : 1734, 440, 38) + tx(place(d.meta), 460, p ? 1256 : 1734, 548, 38, { al: 'right' }); },
  board: (d, r) => { const p = r === '45', n = 16, A = d.rows.slice(0, n), y = p ? 384 : 530; const more = d.rows.length - n;
    return listTop(d.meta, r, [d.meta.session, place(d.meta), CLUB_HANDLE]) + listHead('Standings', d.count + (more > 0 ? `, top ${n}` : ''), r) + cols(A, y, (x, i, l, y0, j) => tx(i + 1, l, y0 + j * 78, 72, 44, { c: C.mute }) + tx(x.name, l + 78, y0 + j * 78, 366, 44, { wt: i < 3 ? 800 : 600, alt: first(x.name) })) + crowd(A, p ? 1046 : 1206, p ? 1 : 3); }
};

// ---------- from app data to a card ----------
const AWARD = {
  mvp: { t: 'Player of\nthe night', bg: 'night', l: 'full' }, spirit: { t: 'Spirit\naward', bg: 'c', l: 'edgeL' }, flawless: { t: 'Flawless', bg: 'd', l: 'head' }, fire: { t: 'On\nfire', bg: 'fire', l: 'edgeR' },
  ice: { t: 'Ice cold', bg: 'ice', l: 'stats' }, comeback: { t: 'Comeback', bg: 'b', l: 'pass' }, rise: { t: 'Rising star', bg: 'month', l: 'stats' }, duo: { t: 'Dynamic duo', bg: 'a', l: 'pairR' },
  upset: { t: 'Biggest upset', bg: 'c', l: 'over' }, bestduo: { t: 'Best duo', bg: 'b', l: 'pairL' }, bagel: { t: 'Bagel', bg: 'd', l: 'head' }
};
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n), pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const WORD = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
// a: the award from sessionAwards, r: the winner's row in the standings
export function awardData(a, r) {
  const v = l => ((a.stats || []).find(x => x[1] === l) || [])[0], base = AWARD[a.k] || { t: a.title, bg: 'd', l: a.ids && a.ids.length > 1 ? 'pairL' : 'head' }, o = { title: base.t, bg: base.bg, layout: base.l, line: a.why };
  const rec = r ? `${r.w}–${r.l}` : v('Record');
  if (a.k === 'mvp' && r) o.line = `Won ${r.w} of ${pl(r.g, 'game')}` + (r.s >= 3 ? `, ${r.s} in a row` : r.d > 0 ? `, ${sg(r.d)} points` : '');
  if (a.k === 'flawless' && r) o.line = `Won all ${pl(r.g, 'game')} played`;
  if (a.k === 'fire') o.line = `${v('In a row')} wins in a row`;
  if (a.k === 'ice') { o.line = `${v('Close wins')} wins by two points or less`; o.stats = [[v('Close wins'), 'close wins'], [rec, 'record'], ...(r ? [[sg(r.d), 'points']] : [])]; }
  if (a.k === 'rise') { o.big = 112; o.line = `${v('Rating')} rating in one night`; o.stats = [[v('Rating'), 'rating gained'], [v('New rating'), 'new rating'], [rec, 'record']]; }
  if (a.k === 'comeback') { const l = (/after (\w+) loss/i.exec(a.why) || [])[1]; o.line = a.why; o.rows = [['Result', `${v('Straight wins')} straight wins`], ...(l ? [['After', pl(WORD[l] || +l || l, 'loss').replace('losss', 'losses')]] : [])]; }
  if (a.k === 'duo') o.line = `Won ${v('Score')}, biggest win of the night`;
  if (a.k === 'upset') o.line = `Beat a pair rated ${v('Rating gap')} higher`;
  if (a.k === 'bestduo') { const [w, l] = String(v('As a pair') || '').split('–').map(Number); o.line = `${v('Wins together')} wins together` + (l === 0 ? ', no losses' : l ? `, ${l === 1 ? '1 loss' : l + ' losses'}` : ''); }
  if (a.k === 'bagel') o.line = `Won ${v('Score')}, not one point dropped`;
  if (o.stats && r && r.w <= r.l) o.stats = o.stats.filter(x => x[1] !== 'record' && !(x[1] === 'points' && r.d < 0));
  return o;
}
// Player cards: { title, bg, layout, line, people, meta, light?, stats?, rows?, games?, n?, unit?, from?, to? }
export function playerCard(d, r = '916') {
  C = d.light ? LIGHT : DARK;
  if (d.layout === 'pass' && d.addEvent) d = { ...d, rows: [...d.rows, ['Event', d.meta.session], ['Where', place(d.meta)]] };
  const passPost = r === '45' && d.member;
  if (passPost) return shell(d.bg, `<div style="position:absolute;left:0;top:0;width:360px;height:640px;transform:scale(.7);transform-origin:50% 0">${L.pass(d)}</div>`, r, d.light ? 'lt' : '');
  return shell(d.bg, r === '45' ? post(d) : L[d.layout](d), r, d.light ? 'lt' : '');
}
export function nightCard(k, d, r = '916') { C = DARK; return shell({ open: 'a', cover: 'list', podium: 'night', board: 'list' }[k], T[k](d, r), r, ''); }

// Card fonts must be ready before lines are measured or saved
// The image saver needs all four weights as embedded data, or it swaps in the nearest one
import f4 from './cardfonts/inter-cards-400.woff2?url'; import f6 from './cardfonts/inter-cards-600.woff2?url'; import f7 from './cardfonts/inter-cards-700.woff2?url'; import f8 from './cardfonts/inter-cards-800.woff2?url';
let fontCSS = null;
export const cardFontCSS = () => fontCSS || (fontCSS = Promise.all([[400, f4], [600, f6], [700, f7], [800, f8]].map(async ([w, url]) => {
  const b = await (await fetch(url)).blob(), d = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  return `@font-face{font-family:"Inter Cards";font-weight:${w};font-style:normal;src:url(${d}) format("woff2")}`;
})).then(a => a.join('\n')).catch(e => { fontCSS = null; throw e; }));
export const cardFonts = () => Promise.all([400, 600, 700, 800].map(w => document.fonts.load(`${w} 20px "Inter Cards"`))).catch(() => {});

// Keep every line inside its box; swap in first names when full names would get tiny
export function fitCards(root) {
  root.querySelectorAll('.ed.nc .ft1').forEach(e => {
    if (e.dataset.fs == null) { e.dataset.fs = parseFloat(e.style.fontSize); e.dataset.full = e.textContent; }
    const max = +e.dataset.fs, fit = () => { let fs = max; e.style.fontSize = fs + 'px'; if (e.scrollWidth > e.clientWidth + .5) { fs = Math.max(8, Math.floor(max * e.clientWidth / e.scrollWidth * 4) / 4); e.style.fontSize = fs + 'px'; while (fs > 8 && e.scrollWidth > e.clientWidth + .5) { fs -= .25; e.style.fontSize = fs + 'px'; } } return fs; };
    if (e.dataset.alt) { e.textContent = e.dataset.full; if (fit() < max * .72) { e.textContent = e.dataset.alt; fit(); } } else fit();
  });
}
