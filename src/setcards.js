// Inside Out share cards. Every award has its own layout; the photo is black and white, the award name is the headline.
// Numbers below are in 1080-wide design pixels; u() turns them into the 360-wide card the app scales and saves at 3x.
import { initials, CLUB_HANDLE } from './cards.js';
import { themeOf, themedBg } from './cardthemes.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const u = n => +(n / 3).toFixed(2) + 'px';
let asset = f => '/' + f;
export const setCardAssets = fn => { asset = fn; };

// Colours for one card: light or dark, in the chosen theme
const palette = (k, light) => { const T = themeOf(k), base = { k, light, acc: T.accent, rgb: T.rgb, lift: T.edge, dot: T.mute, fill: [[T.accent, T.ink], [T.mid, '#ffffff'], [T.pale, T.ink]] }, I = hexRGB(T.ink);
  return light ? { ...base, bg: '#ffffff', ink: T.ink, head: T.head, mute: T.lmute, line: `rgba(${I},.14)`, panel: 'rgba(255,255,255,.82)', edge: `rgba(${I},.14)`, wm: T.ink, bar: `rgba(${I},.18)`, soft: '255,255,255', lift: '#ffffff' }
    : { ...base, bg: T.base, ink: '#ffffff', head: T.accent, mute: T.mute, line: 'rgba(255,255,255,.14)', panel: `rgba(${T.panel},.72)`, edge: 'rgba(255,255,255,.16)', wm: '#ffffff', bar: 'rgba(255,255,255,.2)', soft: T.rgb }; };
const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
let C = palette('club', false);
// iPhone, iPad and Mac use the SF Pro built into the device; every other phone uses the built-in Inter. (Class, not a font stack: Chrome matches -apple-system elsewhere too.)
export const APPLE = typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);

// ---------- building blocks ----------
const at = (l, t, w, h) => `position:absolute;left:${u(l)};top:${u(t)};width:${u(w)};${h ? `height:${u(h)};` : ''}`;
// One block of text. fit: shrink to stay on one line; alt: shorter text to use when it would get too small.
const tx = (s, l, t, w, fs, o = {}) => `<div class="${o.fit === false ? '' : 'ft1'}"${o.alt ? ` data-alt="${esc(o.alt)}"` : ''} style="${at(l, t, w)}font-size:${u(fs)};font-weight:${o.wt || 400};color:${o.c || C.ink};text-align:${o.al || 'left'};line-height:${o.lh || 1.28};letter-spacing:${o.ls ?? '-.01em'}">${esc(s)}</div>`;
// How far apart two headline lines sit (in font sizes): the same on every poster and card, wider only where accents, Q or commas would touch
const lead = (a, b) => /[À-ÖØ-Þ]/.test(b) ? 1 : /[Q,;]/.test(a) ? .93 : .86;
// Event names can put any letter above any other, so a hanging letter over a tall one gets extra room there
const safe = L => L.map((x, i) => i && /[gjpqy,;]/.test(L[i - 1]) && /[A-Z0-9bdfhklt]/.test(x) ? 1 : 0);
const leads = L => L.reduce((o, x, i) => [...o, i ? o[i - 1] + lead(L[i - 1], x) : 0], []);
// Headlines keep their last line in place, so the gap to the text below stays the same
const head = (s, l, t, w, fs, al) => s.split('\n').map((x, i, L) => tx(x, l, t + (L.length - 1 + leads(L)[i] - leads(L)[L.length - 1]) * fs, w, fs, { wt: 800, c: C.head, lh: 1, ls: '-.02em', al })).join('');
const logo = (l, t, col) => `<span class="wm" style="${at(l, t, 330, 100)}background:${col || C.wm};-webkit-mask-image:url(${asset('brand/wordmark.png')});mask-image:url(${asset('brand/wordmark.png')})"></span>`;
const seed = n => [...String(n || '')].reduce((a, c) => a + c.charCodeAt(0), 0);
const face = (p, l, t, w, h, rad = 40, o = {}) => {
  const st = `${at(l, t, w, h)}border-radius:${typeof rad === 'string' ? rad : u(rad)};${o.x || ''}`;
  if (p && p.photo) return `<img src="${esc(p.photo.bw)}" alt="" style="${st}object-fit:cover;object-position:${o.pos || '50% 0%'}">`;
  const [bg, fg] = C.fill[o.f ?? (w < 400 ? seed(p && p.name) % 3 : 1)];
  return `<div class="ini2" style="${st}${o.pad ? `padding:${o.pad};` : ''}${o.al || ''}background:${bg};color:${fg};font-size:${u(Math.min(w, h) * (o.k || .37))}">${esc(initials(p && p.name))}</div>`;
};
const first = n => String(n || '').trim().split(/\s+/)[0];
const names = P => P.map(p => p.name).join(' & ');
const short = P => P.map(p => first(p.name)).join(' & ');
// Event name, venue and date, each on its own line
const info = (m, l, t, w, fs, gap, al = 'left') => [m.session, m.venue, m.day].filter(Boolean).map((x, i) => tx(x, l, t + i * gap, w, fs, { wt: i ? 400 : 700, al })).join('');
const event = (m, l, t, al = 'left', w = 940) => info(m, l, t - 14, w, 40, 50, al) + tx(CLUB_HANDLE, l, t + 146, w, 34, { c: C.mute, al });
const eventRow = (m, t) => info(m, 72, t - 16, 580, 38, 48) + tx(CLUB_HANDLE, 640, t + 82, 368, 34, { c: C.mute, al: 'right' });
const eventRow45 = (m, t) => info(m, 72, t, 580, 34, 44) + tx(CLUB_HANDLE, 640, t + 89, 368, 32, { c: C.mute, al: 'right' });
const eventMid = (m, t) => info(m, 40, t, 1000, 38, 47, 'center') + tx(CLUB_HANDLE, 40, t + 153, 1000, 34, { c: C.mute, al: 'center' });
const who = (d, l, t, w, fs, al) => tx(names(d.people), l, t, w, fs, { wt: 600, al, alt: short(d.people) });
const line = (s, l, t, w = 940, fs = 46, al) => tx(s, l, t, w, fs, { c: C.mute, al });
const stat = ([a, b], t, fs = 124) => tx(String(a).replace('–', '-'), 716, t, 310, fs, { wt: 800, lh: 1, ls: '-.02em' }) + tx(b, 716, t + fs + 6, 310, 38, { c: C.mute, lh: 1.2, ls: '0' });
const row = (a, b, last, pad = 21) => b === undefined ? '' : `<div class="rw2" style="padding:${u(pad)} 0;${last ? '' : `border-bottom:${u(2)} solid ${C.line}`}"><span style="font-size:${u(36)};color:${C.mute}">${esc(a)}</span><b class="ft1" style="font-size:${u(42)}">${esc(b)}</b></div>`;
// light backgrounds can be mirrored, so the glow sits in a different corner from card to card
const FLIP = { x: ' style="transform:scaleX(-1)"', y: ' style="transform:scaleY(-1)"', xy: ' style="transform:scale(-1)"' };
const LIGHT_BG = { mvp: 'light2', spirit: 'light1.x', flawless: 'light1', fire: 'light2', ice: 'light1', pom: 'light2', mi: 'light1', comeback: 'light2.x', bagel: 'light2.y', duo: 'light1.x', upset: 'light2', bestduo: 'light1.y', rise: 'light1' };
// New Year sessions: faint fireworks behind the card
let FX = '';
const isNY = d => /new\s*year/i.test((d && d.meta && d.meta.session) || '');
function fireworks(r) {
  const H = r === '45' ? 1350 : 1920, seeds = r === '45'
    ? [[820, 230, 210], [160, 300, 120], [980, 600, 130], [330, 60, 70], [610, 520, 80]]
    : [[800, 270, 250], [170, 470, 135], [960, 820, 150], [330, 95, 80], [600, 700, 90], [120, 1180, 85], [930, 1330, 70]];
  let rnd = 11; const R = () => (rnd = (rnd * 9301 + 49297) % 233280) / 233280, f = v => v.toFixed(1);
  // One tapered ray: thin at both ends, widest in the middle
  const ray = (cx, cy, a, r0, r1, w) => { const c = Math.cos(a), s = Math.sin(a), m = (r0 + r1) / 2, px = -s * w, py = c * w;
    return `M${f(cx + c * r0)} ${f(cy + s * r0)}Q${f(cx + c * m + px)} ${f(cy + s * m + py)} ${f(cx + c * r1)} ${f(cy + s * r1)}Q${f(cx + c * m - px)} ${f(cy + s * m - py)} ${f(cx + c * r0)} ${f(cy + s * r0)}Z`; };
  const burst = ([cx, cy, rad]) => { const n = 26 + Math.round(rad / 9); let d = '', dots = '';
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + (R() - .5) * .14, long = i % 2 === 0;
      const r0 = rad * (long ? .2 + R() * .12 : .34 + R() * .16), r1 = rad * (long ? .78 + R() * .26 : .55 + R() * .2), w = rad * (long ? .022 + R() * .014 : .014 + R() * .01);
      d += ray(cx, cy, a, r0, r1, w);
      if (R() < .45) { const rr = r1 + rad * (.06 + R() * .12); dots += `<circle cx="${f(cx + Math.cos(a + .08) * rr)}" cy="${f(cy + Math.sin(a + .08) * rr)}" r="${f(rad * (.008 + R() * .008))}"/>`; } }
    return `<path d="${d}"/>${dots}`; };
  return `<svg class="fxw" viewBox="0 0 1080 ${H}" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:${C.light ? .1 : .12}" aria-hidden="true"><g fill="${C.head}">${seeds.map(burst).join('')}</g></svg>`;
}
const shell = (bg, body, r, k) => `<div class="ed nc${APPLE ? ' ap' : ''} ${k}${r === '45' ? ' r45' : ''}" style="background:${C.bg};color:${C.ink}"><img class="bgi" src="@bg:${bg.split('.')[0]}@" alt=""${FLIP[bg.split('.')[1]] || ''}>${FX ? fireworks(r) : ''}${r === '45' && !C.light ? `<div style="${at(0, 1090, 1080, 260)}background:linear-gradient(0deg,rgba(${C.rgb},.78),rgba(${C.rgb},0))"></div>` : ''}${body}</div>`;

// Photo across the top that melts into the background (two photos side by side for a pair)
const topPhoto = (P, h, end = 98) => `<div class="tph" style="${at(0, 0, 1080, h)}-webkit-mask-image:linear-gradient(180deg,#000 ${end < 90 ? 34 : 52}%,transparent ${end}%);mask-image:linear-gradient(180deg,#000 ${end < 90 ? 34 : 52}%,transparent ${end}%)">${P.length > 1 ? face(P[0], 0, 0, 540, h, 0) + face(P[1], 540, 0, 540, h, 0, { f: 2 }) : face(P[0], 0, 0, 1080, h, 0, { k: .42, pos: '42% 0%' })}</div><div style="${at(0, 0, 1080, 340)}background:linear-gradient(180deg,rgba(${C.rgb},${end < 98 ? .7 : .75}),rgba(${C.rgb},0))"></div>`;

// ---------- layouts ----------
const gamesRow = (d, t) => `<div class="gms${d.games.length < 5 ? ' few' : ''}" style="${at(72, t, 936)}font-size:${u(d.games.length > 6 ? 36 : 42)}">${d.gamesLabel ? `<span style="color:${C.mute}">${esc(d.gamesLabel)}</span>` : ''}${d.games.slice(-8).map(g => `<span style="${g.w ? 'font-weight:700' : `color:${C.mute}`}">${esc(g.s)}</span>`).join('')}</div>`;
const bigNumber = (d, t, fs) => { const n = String(d.n), k = fs / 330, z = fs * (n.length > 2 ? .82 : 1), l = 56 + (n.length > 2 ? (n[0] === '1' ? 494 : 554) : n.length > 1 ? 444 : 234) * k; return tx(n, 56, t + fs - z, 940, z, { wt: 800, c: C.head, lh: 1, ls: '-.02em' }) + d.unit.map((x, i) => tx(x, l, t + (172 + i * 60) * k, 1010 - l, 60 * k, { wt: 600, lh: 1 })).join(''); };
const levelBar = (d, t) => `<div style="${at(140, t, 800, 8)}border-radius:9px;background:linear-gradient(90deg,${C.bar},${C.acc} 92%)"></div><div style="${at(126, t - 12, 32, 32)}border-radius:50%;background:${C.dot}"></div><div style="${at(908, t - 24, 56, 56)}border-radius:50%;background:${C.acc}"></div>`
    + tx(d.from[0], 72, t + 40, 440, 40, { c: C.mute }) + tx(d.from[1], 72, t + 91, 440, 40, { c: C.mute }) + tx(d.to[0], 568, t + 40, 440, 40, { wt: 800, al: 'right' }) + tx(d.to[1], 568, t + 91, 440, 40, { wt: 800, al: 'right' });

const L = {
  full: d => topPhoto(d.people, 1300, d.light ? (d.title.includes('\n') ? 84 : 94) : 98) + logo(70, 140, '#ffffff') + (d.title.includes('\n') ? head(d.title, 70, 1060, 940, 146) : head(d.title, 66, 1190, 940, 204)) + who(d, 72, d.title.includes('\n') ? 1376 : 1406, 940, 68) + line(d.line, 72, d.title.includes('\n') ? 1470 : 1496) + event(d.meta, 72, 1610),
  head: d => logo(70, 140) + head(d.title, 66, 300, 940, d.title.length > 9 ? 176 : 204) + (d.people.length > 1 ? face(d.people[0], 70, 560, 464, 850, `${u(40)} 0 0 ${u(40)}`) + face(d.people[1], 546, 560, 464, 850, `0 ${u(40)} ${u(40)} 0`, { f: 2 }) : (d.title.length > 9 ? face(d.people[0], 70, 530, 940, 880) : face(d.people[0], 70, 560, 940, 850))) + who(d, 72, 1444, 936, 60) + line(d.line, 72, 1522, 936, 44) + eventRow(d.meta, 1640),
  edgeR: d => logo(70, 140) + face(d.people[0], 250, 290, 980, 980, '50%', { pos: '30% 0%', pad: `0 ${u(130)} 0 0` }) + `<div style="${at(-260, 960, 1000, 700)}background:radial-gradient(closest-side,rgba(${C.soft},.82),rgba(${C.soft},.6) 55%,rgba(${C.soft},0))"></div>` + head(d.title, 66, 1070, 560, 220) + who(d, 560, 1330, 460, 50) + tx(d.line, 560, 1394, 460, 50) + event(d.meta, 72, 1610),
  edgeL: d => logo(680, 140) + face(d.people[0], -120, 270, 880, 880, '50%', { pos: '62% 0%', pad: `0 0 0 ${u(120)}` }) + head(d.title, 310, 1090, 700, 190, 'right') + who(d, 210, 1488, 800, 56, 'right') + line(d.line, 210, 1562, 800, 42, 'right') + info(d.meta, 460, 1644, 550, 38, 48, 'right') + tx(CLUB_HANDLE, 72, 1743, 370, 34, { c: C.mute }),
  stats: d => logo(70, 140) + face(d.people[0], 70, 320, 590, d.games ? 860 : 930, 40, { pos: '42% 0%' }) + d.stats.slice(0, 3).map((s, i) => stat(s, (d.games ? 330 : 340) + i * (d.games ? 300 : 330), d.big)).join('') + (d.games
    ? head(d.title, 66, 1226, 940, 176) + who(d, 72, 1416, 936, 60) + gamesRow(d, 1522) + eventRow(d.meta, 1640)
    : head(d.title, 68, 1304, 940, 164) + who(d, 72, 1486, 936, 60) + event(d.meta, 72, 1610)),
  pass: (d, ph = d.member ? 600 - Math.max(0, d.rows.length - 4) * 46 : 490, k = 0) => (k ? '' : logo(375, 150)) + `<div class="pss" style="${at(70, k ? 172 : 320, 940)}padding:${u(k ? 40 : 48)} ${u(52)} ${u(k ? 16 : 30)};border-radius:${u(52)};${d.member && C.light ? `border:${u(7)} solid transparent;background:linear-gradient(${C.light ? '#ffffff' : C.bg},${C.light ? '#ffffff' : C.bg}) padding-box,linear-gradient(140deg,${C.acc},${C.light ? C.fill[1][0] : '#ffffff'} 45%,${C.acc}) border-box;box-shadow:0 ${u(30)} ${u(70)} -${u(30)} rgba(${C.rgb},.55)` : `background:${C.panel};border:${u(2)} solid ${C.edge}`}"><div style="position:relative;height:${u(ph)}">${face(d.people[0], 0, 0, 836, ph, 30, { pos: '50% 12%' })}</div>
    <div class="ft1" style="margin-top:${u(k ? 28 : 38)};font-size:${u(d.member || d.title.length > 10 ? (k ? 104 : 118) : k ? 128 : 150)};font-weight:800;line-height:1;letter-spacing:${d.member ? '-.02em' : '-.022em'};color:${C.head}">${esc(d.title)}</div>${d.sub === false ? `<div style="height:${u(18)}"></div>` : `<div class="ft1" style="margin:${u(10)} 0 ${u(18)};font-size:${u(k ? 50 : 58)};font-weight:600;line-height:1.2">${esc(names(d.people))}</div>`}
    ${d.rows.map((x, i) => row(x[0], x[1], i === d.rows.length - 1, k ? 13 : 21)).join('')}</div>` + tx(CLUB_HANDLE, 70, k ? 1262 : 1700, 940, k ? 34 : 38, { al: 'center' }),
  pairL: d => logo(70, 140) + face(d.people[0], 70, 320, 455, 780, 40) + face(d.people[1], 555, 430, 455, 780, 40, { f: 2 }) + tx(d.people[0].name, 72, 1112, 450, 42, { wt: 600, alt: first(d.people[0].name) }) + tx(d.people[1].name, 557, 364, 450, 42, { wt: 600, alt: first(d.people[1].name) }) + head(d.title, 66, 1262, 940, 184) + tx(d.line, 72, 1470, 936, 46) + event(d.meta, 72, 1610),
  pairR: d => logo(680, 140) + face(d.people[0], 70, 430, 455, 780, 40) + face(d.people[1], 555, 320, 455, 780, 40, { f: 2 }) + tx(d.people[0].name, 72, 364, 450, 42, { wt: 600, alt: first(d.people[0].name) }) + tx(d.people[1].name, 557, 1112, 450, 42, { wt: 600, alt: first(d.people[1].name) }) + head(d.title, 66, 1278, 940, 156) + tx(d.line, 72, 1466, 936, 46) + event(d.meta, 72, 1610),
  over: d => logo(375, 150) + face(d.people[0], 90, 320, 540, 620, 40, { al: 'align-items:flex-start;justify-content:flex-start;', pad: `${u(60)} 0 0 ${u(54)}` }) + face(d.people[1], 438, 628, 552, 632, 40, { f: 2, x: `border:${u(6)} solid ${C.lift};` }) + head(d.title, 40, 1306, 1000, 138, 'center') + who(d, 72, 1460, 936, 58, 'center') + line(d.line, 40, 1538, 1000, 42, 'center') + eventMid(d.meta, 1622),
  number: d => logo(70, 140) + face(d.people[0], 300, 250, 880, 880, '50%', { pos: '30% 0%', pad: `0 ${u(100)} 0 0` }) + bigNumber(d, 1100, 330) + who(d, 72, 1452, 936, 60) + line(d.line, 72, 1530, 936, 44) + eventRow(d.meta, 1640),
  level: d => logo(375, 150) + face(d.people[0], 190, 320, 700, 700, 40) + head(d.title, 40, 1070, 1000, 184, 'center') + who(d, 40, 1264, 1000, 60, 'center')
    + levelBar(d, 1424)
    + eventMid(d.meta, 1612)
};
// 4:5 post: the same layouts, refitted to the shorter card
const S = {
  mid: (m, t) => info(m, 40, t, 1000, 34, 42, 'center') + tx(CLUB_HANDLE, 40, t + 134, 1000, 32, { c: C.mute, al: 'center' })
};
const pairPost = (d, right) => { const a = right ? 270 : 190, b = right ? 190 : 270, nameAt = t => t === 190 ? 762 : 206;
  return logo(right ? 680 : 70, 56) + face(d.people[0], 70, a, 455, 560, 40) + face(d.people[1], 555, b, 455, 560, 40, { f: 2 })
    + [[d.people[0], 72, a], [d.people[1], 557, b]].map(([p, l, t]) => tx(p.name, l, nameAt(t), 450, 40, { wt: 600, alt: first(p.name) })).join('')
    + head(d.title, 66, 868, 940, d.title.length > 9 ? 150 : 166) + tx(d.line, 72, 1050, 936, 44) + eventRow45(d.meta, 1164); };
const L45 = {
  full: d => { const two = d.title.includes('\n'); return topPhoto(d.people, 1000, d.light ? (two ? 84 : 94) : 98) + logo(70, 56, '#ffffff') + (two ? head(d.title, 68, 714, 940, 142) : head(d.title, 66, 828, 940, 178)) + who(d, 72, 1010, 936, 60) + line(d.line, 72, 1086, 936, 44) + eventRow45(d.meta, 1186); },
  head: d => logo(70, 56) + head(d.title, 66, 176, 940, d.title.length > 9 ? 160 : 176) + (d.people.length > 1 ? face(d.people[0], 70, 374, 464, 610, `${u(40)} 0 0 ${u(40)}`) + face(d.people[1], 546, 374, 464, 610, `0 ${u(40)} ${u(40)} 0`, { f: 2 }) : face(d.people[0], 70, 374, 940, 610)) + who(d, 72, 1008, 936, 56) + line(d.line, 72, 1080, 936, 42) + eventRow45(d.meta, 1166),
  edgeR: d => logo(70, 56) + face(d.people[0], 370, 110, 830, 830, '50%', { pos: '30% 0%', pad: `0 ${u(120)} 0 0` }) + `<div style="${at(-260, 600, 900, 620)}background:radial-gradient(closest-side,rgba(${C.soft},.82),rgba(${C.soft},.6) 55%,rgba(${C.soft},0))"></div>` + head(d.title, 66, 706, 560, 200) + who(d, 540, 972, 470, 48) + tx(d.line, 540, 1034, 470, 48) + eventRow45(d.meta, 1166),
  edgeL: d => logo(680, 56) + face(d.people[0], -110, 100, 740, 740, '50%', { pos: '62% 0%', pad: `0 0 0 ${u(110)}` }) + head(d.title, 310, 708, 700, 168, 'right') + who(d, 210, 1046, 800, 52, 'right') + line(d.line, 210, 1112, 800, 40, 'right') + info(d.meta, 460, 1196, 550, 34, 43, 'right') + tx(CLUB_HANDLE, 72, 1283, 370, 32, { c: C.mute }),
  stats: d => logo(70, 56) + face(d.people[0], 70, 196, 590, d.games ? 610 : 640, 40, { pos: '42% 0%' }) + d.stats.slice(0, 3).map((x, i) => stat(x, 204 + i * (d.games ? 208 : 218), d.big ? 102 : 110)).join('') + (d.games
    ? head(d.title, 66, 826, 940, 156) + who(d, 72, 992, 936, 54) + gamesRow(d, 1082) + eventRow45(d.meta, 1166)
    : head(d.title, 68, 872, 940, 156) + who(d, 72, 1044, 936, 56) + eventRow45(d.meta, 1166)),
  pass: d => logo(375, 48) + L.pass(d, d.member ? 508 - Math.max(0, d.rows.length - 4) * 64 : 350, 1),
  pairL: d => pairPost(d, false), pairR: d => pairPost(d, true),
  over: d => logo(375, 48) + face(d.people[0], 130, 176, 440, 480, 40, { al: 'align-items:flex-start;justify-content:flex-start;', pad: `${u(46)} 0 0 ${u(42)}` }) + face(d.people[1], 470, 356, 480, 480, 40, { f: 2, x: `border:${u(6)} solid ${C.lift};` }) + head(d.title, 40, 850, 1000, 134, 'center') + who(d, 72, 994, 936, 54, 'center') + line(d.line, 40, 1060, 1000, 40, 'center') + S.mid(d.meta, 1144),
  number: d => logo(70, 56) + face(d.people[0], 420, 100, 760, 760, '50%', { pos: '30% 0%', pad: `0 ${u(90)} 0 0` }) + bigNumber(d, 754, 280) + who(d, 72, 1030, 936, 56) + line(d.line, 72, 1099, 936, 42) + eventRow45(d.meta, 1186),
  level: d => logo(375, 48) + face(d.people[0], 270, 172, 540, 540, 40) + head(d.title, 40, 734, 1000, 160, 'center') + who(d, 40, 902, 1000, 54, 'center') + levelBar(d, 990) + S.mid(d.meta, 1146)
};

// 1st, 2nd, 3rd inside the bottom of the circle: photos darken towards the bottom so the label stays readable
const place = (x, i, l, t, s) => { const n = ['1st', '2nd', '3rd'][i], pic = x.photo, fs = s * .19;
  return (pic ? `<div style="${at(l, t, s, s)}border-radius:50%;background:linear-gradient(180deg,rgba(${C.rgb},0) 46%,rgba(${C.rgb},.8) 90%)"></div>` : '') + tx(n, l, t + s - fs * 1.42, s, fs, { wt: 800, al: 'center', lh: 1, ls: '-.02em', c: pic ? (i ? '#ffffff' : C.acc) : C.fill[i][1] }); };
// Rows of faces, best placed in the middle
const middleOut = a => { const o = []; a.forEach((x, i) => i % 2 ? o.unshift(x) : o.push(x)); return o; };
const crowd = (P, y, rows) => { P = P.slice(0, rows > 2 ? 16 : rows > 1 ? 11 : 5); const n = P.length <= 5 ? 1 : P.length <= 11 ? Math.min(2, rows) : Math.min(3, rows), out = []; let i = 0;
  for (let r = 0; r < n; r++) { const left = P.length - i, k = r === n - 1 ? left : Math.min(5 + (r % 2), Math.ceil(left / (n - r))); const g = middleOut(P.slice(i, i + k)); i += k;
    const x0 = (1080 - (k * 258 - 26)) / 2 + (n > 1 && k > 4 ? 31 : 0); g.forEach((p, j) => out.push(face(p, x0 + j * 258, y + r * 258, 232, 232, '50%'))); }
  return out.join(''); };
const listTop = (m, r, lines) => { const y = r === '45' ? 52 : 150, fs = r === '45' ? 29 : 32, lh = fs * 1.3, H = Math.max(90, lines.length * lh), o = (H - lines.length * lh) / 2; return `<span class="wm" style="${at(72, y + (H - 90) / 2, 297, 90)}background:${C.wm};-webkit-mask-image:url(${asset('brand/wordmark.png')});mask-image:url(${asset('brand/wordmark.png')})"></span>` + lines.map((x, i) => tx(x, 400, y + o + i * lh, 608, fs, { al: 'right', wt: i ? 400 : 700, lh: 1.3, ls: '0' })).join(''); };
const listHead = (t, s, r, fs = 48) => { const y = r === '45' ? 176 : 306; return tx(t, 70, y, 940, 100, { wt: 800, lh: 1.1, ls: '-.015em' }) + tx(s, 72, y + 118, 936, fs, { c: C.mute, lh: 1.2, ls: '-.011em' }); };
const cols = (A, y, cell) => { const k = Math.ceil(A.length / 2); return A.map((x, i) => cell(x, i, i < k ? 72 : 568, y, i < k ? i : i - k)).join(''); };

const T = {
  open: (d, r) => { const p45 = r === '45', y = p45 ? (d.photo ? -130 : -330) : 0, H = p45 ? 760 : 840; return (d.photo ? `<img src="${esc(d.photo.bw)}" alt="" style="${at(0, 0, 1080, H)}object-fit:cover;object-position:50% 35%;-webkit-mask-image:linear-gradient(180deg,#000 0%,#000 50%,rgba(0,0,0,.75) 63%,rgba(0,0,0,.45) 76%,rgba(0,0,0,.18) 89%,transparent 100%);mask-image:linear-gradient(180deg,#000 0%,#000 50%,rgba(0,0,0,.75) 63%,rgba(0,0,0,.45) 76%,rgba(0,0,0,.18) 89%,transparent 100%)">` : '') + d.title.split('\n').map((x, i, L) => tx(x, 70, 720 + y + (L.length - 1) * 171 - (safe(L)[1] ? .96 : leads(L)[L.length - 1]) * (i ? 0 : 178), 940, 178, { wt: 800, c: C.head, lh: .96, ls: '-.017em' })).join('') + tx(d.count + '.', 72, 1110 + y, 936, 54, { wt: 700, lh: 1.25 }) + tx('Here’s who won the night.', 72, 1177 + y, 936, 54) + tx(CLUB_HANDLE, 72, (r === '45' ? 1180 : 1674), 600, 38, { wt: 400 }) + tx(d.meta.venue, 72, (r === '45' ? 1234 : 1728), 600, 32) + tx(d.meta.day, 72, (r === '45' ? 1274 : 1768), 600, 32) + `<span class="wm" style="${at(711, r === '45' ? 1204 : 1702, 297, 90)}background:${C.wm};-webkit-mask-image:url(${asset('brand/wordmark.png')});mask-image:url(${asset('brand/wordmark.png')})"></span>`; },
  cover: (d, r) => { const p = r === '45', y = p ? 390 : 540, many = d.winners.length > 10, h = many ? 107 : p ? 122 : 124; return listTop(d.meta, r, [d.meta.session, d.meta.venue, d.meta.day].filter(Boolean)) + listHead('Tonight’s winners', d.count, r) + cols(d.winners.slice(0, 12), y, (w, i, x, y0, j) => tx(w.name, x, y0 + j * h, 444, 46, { wt: 700, lh: 1.2, ls: '-.013em' }) + tx(w.award, x, y0 + j * h + 55, 444, 34, { c: C.head, lh: 1.25, ls: '0' })) + (p ? crowd(d.faces, 1040, 1) : crowd(d.faces, 1196, 2) + tx(CLUB_HANDLE, 72, 1734, 900, 38)); },
  podium: (d, r) => { const p = r === '45', G = p ? [[388, 370, 304, 1], [152, 806, 252, 1], [697, 868, 200, 1]] : [[320, 546, 440], [92, 1146, 360], [676, 1256, 276]];
    return listTop(d.meta, r, []) + listHead('The podium', d.meta.session, r, 40) + d.top.map((x, i) => { const [l, t, s] = G[i], cx = l + s / 2, w = i ? 2 * (Math.min(cx, 1080 - cx) - 60) : 900, fs = [68, 50, 44][i]; return face(x, l, t, s, s, '50%', { f: i ? i : 0, pad: `0 0 ${u(s * .1)} 0` }) + place(x, i, l, t, s) + `<div class="ft1" style="${at(cx - w / 2, t + s + (p ? 10 : 18), w)}text-align:center;font-size:${u(fs)};font-weight:600;line-height:1.15;letter-spacing:-.01em">${esc(x.name)}</div>` + tx(`${x.w}–${x.l} | ${Math.round(x.w / Math.max(1, x.w + x.l) * 100)}%${x.d != null ? ` | PD ${x.d > 0 ? '+' : ''}${x.d}` : ''}`, cx - w / 2, t + s + (p ? 10 : 18) + fs * 1.15, w, 40, { c: C.mute, al: 'center' }); }).join('')
      + tx(CLUB_HANDLE, 72, p ? 1260 : 1750, 440, 38) + tx(d.meta.venue, 460, p ? 1212 : 1702, 548, 38, { al: 'right' }) + tx(d.meta.day, 460, p ? 1260 : 1750, 548, 38, { al: 'right' }); },
  board: (d, r) => { const p = r === '45', n = 16, A = d.rows.slice(0, n), y = p ? 384 : 530; const more = d.rows.length - n;
    return listTop(d.meta, r, [d.meta.session, d.meta.venue, d.meta.day, CLUB_HANDLE].filter(Boolean)) + listHead('Standings', d.count + (more > 0 ? `, top ${n}` : ''), r) + cols(A, y, (x, i, l, y0, j) => tx(i + 1, l, y0 + j * 78, 72, 44, { c: C.mute }) + tx(x.name, l + 78, y0 + j * 78, 366, 44, { wt: i < 3 ? 800 : 600, alt: first(x.name) })) + crowd(A, p ? 1046 : 1206, p ? 1 : 3); }
};

// ---------- from app data to a card ----------
const AWARD = {
  mvp: { t: 'Player of\nthe night', bg: 'night', l: 'full' }, spirit: { t: 'Club\nFavourite', bg: 'c', l: 'edgeL' }, flawless: { t: 'Undefeated', bg: 'd', l: 'head' }, fire: { t: 'On\nfire', bg: 'fire', l: 'edgeR' },
  ice: { t: 'Clutch', bg: 'ice', l: 'stats' }, pom: { t: 'Player of\nthe month', bg: 'month', l: 'full' }, mi: { t: 'Most\nimproved', bg: 'c', l: 'full' }, comeback: { t: 'Comeback', bg: 'b', l: 'pass' }, rise: { t: 'Rising star', bg: 'month', l: 'stats' }, duo: { t: 'Dynamic duo', bg: 'a', l: 'pairR' },
  upset: { t: 'Biggest upset', bg: 'c', l: 'over' }, bestduo: { t: 'Best duo', bg: 'b', l: 'pairL' }, bagel: { t: 'Flawless', bg: 'd', l: 'head' }
};
const sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n), pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const WORD = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
// a: the award from sessionAwards, r: the winner's row in the standings
export function awardData(a, r) {
  const v = l => ((a.stats || []).find(x => x[1] === l) || [])[0], base = AWARD[a.k] || { t: a.title, bg: 'd', l: a.ids && a.ids.length > 1 ? 'pairL' : 'head' }, o = { title: base.t, bg: base.bg, lightBg: LIGHT_BG[a.k] || 'light1', layout: base.l, line: a.why };
  const rec = r ? `${r.w}–${r.l}` : v('Record');
  if (a.k === 'mvp' && r) o.line = `Won ${r.w} of ${pl(r.g, 'game')}` + (r.s >= 3 ? `, ${r.s} in a row` : r.d > 0 ? `, ${sg(r.d)} points` : '');
  if (a.k === 'flawless' && r) o.line = `Won all ${pl(r.g, 'game')} played`;
  if (a.k === 'fire') o.line = `${v('In a row')} wins in a row`;
  if (a.k === 'ice') { o.line = `Won ${v('Close wins')} games by two points`; o.stats = [[v('Close wins'), 'close wins'], [rec, 'record'], ...(r && r.d > 0 ? [[sg(r.d), 'points']] : [])]; }
  if (a.k === 'rise') { o.big = 112; o.line = `${v('Rating')} rating in one night`; o.stats = [[v('Rating'), 'rating gained'], [v('New rating'), 'new rating'], [rec, 'record']]; }
  if (a.k === 'comeback') { const l = (/after (\w+) loss/i.exec(a.why) || [])[1]; o.line = a.why; o.rows = [['Result', `${v('Straight wins')} straight wins`], ...(l ? [['After', pl(WORD[l] || +l || l, 'loss').replace('losss', 'losses')]] : [])]; }
  if (a.k === 'duo') o.line = `Won ${v('Score')}, biggest win of the night`;
  if (a.k === 'upset') o.line = `Beat a pair rated ${v('Rating gap')} higher`;
  if (a.k === 'bestduo' && v('Score')) o.line = `Won ${v('Score')}, biggest win of the night`;
  else if (a.k === 'bestduo') { const [w, l] = String(v('As a pair') || '').split('–').map(Number); o.line = `${v('Wins together')} wins together` + (l === 0 ? ', no losses' : l ? `, ${l === 1 ? '1 loss' : l + ' losses'}` : ''); }
  if (a.k === 'pom') { o.line = `${v('Wins')} wins across ${pl(+v('Open plays'), 'open play')}, ${v('Win rate')} won`; }
  if (a.k === 'mi') o.line = `${v('Rating')} rating this month, now ${v('New rating')}`;
  if (a.k === 'bagel') o.line = `Won ${v('Score')}, not one point dropped`;
  if (o.stats && r && r.w <= r.l) o.stats = o.stats.filter(x => x[1] !== 'record' && !(x[1] === 'points' && r.d < 0));
  return o;
}
// Player cards: { title, bg, layout, line, people, meta, light?, stats?, rows?, games?, n?, unit?, from?, to? }
export function playerCard(d, r = '916') {
  C = palette(d.theme || 'club', !!d.light); FX = isNY(d) && d.layout !== 'pass' ? 1 : '';
  if (d.layout === 'pass' && d.addEvent) d = { ...d, rows: [...d.rows, ['Event', d.meta.session], ['Where', d.meta.venue], ['When', d.meta.day]].filter(x => x[1]) };
  return shell(d.light ? d.lightBg || d.bg : d.bg, (r === '45' ? L45 : L)[d.layout](d), r, d.light ? 'lt' : '');
}
export function nightCard(k, d, r = '916') { C = palette(d.theme || 'club', !!d.light); FX = isNY(d) ? 1 : ''; return shell((d.light ? { open: 'light1.x', cover: 'light2', podium: 'light1', board: 'light2' } : { open: 'a', cover: 'list', podium: 'night', board: 'list' })[k], T[k](d, r), r, d.light ? 'lt' : ''); }

// ---------- open play and event posters ----------
// d: { title, day: 'SAT', date: '02 JAN 27', num: '02', mon: 'JAN', time, venue, price, cta, url, photo }
// Title as two balanced lines, three when it is long; the size drops with the length so it never fills more than two full lines
const widest = L => Math.max(...L.map(x => x.length));
const split = (a, n) => { if (n === 1 || a.length === 1) return [a.join(' ')]; let best = null; for (let i = 1; i < a.length; i++) { const L = [a.slice(0, i).join(' '), ...split(a.slice(i), n - 1)]; if (!best || widest(L) < widest(best)) best = L; } return best; };
const words = t => String(t || 'Open play').trim().toUpperCase().split(/\s+/);
function posterTitle(title, base) {
  const w = words(title);
  const size = L => Math.min(base, 948 / (.68 * widest(L)), base * 2 / L.length);
  return [1, 2, 3].map(n => split(w, n)).map(L => ({ L, fs: Math.round(size(L)) })).reduce((a, b) => b.fs > a.fs * 1.08 || (a.L.length === 1 && b.L.length === 2 && w.length > 1 && b.fs >= a.fs) ? b : a);
}
const titleH = t => (leads(t.L)[t.L.length - 1] + .98) * t.fs;
const titleBlock = (t, l, top, w) => t.L.map((x, i) => tx(x, l, top + leads(t.L)[i] * t.fs, w, t.fs, { wt: 800, c: C.head, lh: 1, ls: '-.022em' })).join('').replace(/class="ft1"/g, 'class="ft1" data-g="title"');
// Lines under the title; missing details (no time, no venue) simply close up
const lines = (L, t, step) => L.filter(x => x[0]).map(([x, fs, o], i, a) => { const y = t; t += fs * step; return tx(x, 72, y, 936, fs, o); }).join('');
const join = (d, l, t, w) => tx(d.cta, l, t, w, 42, { wt: 700 }) + tx(d.url, l, t + 56, w, 36, { c: C.mute });
// Venue photo in a rounded frame, or the club badge when the venue has none
const frame = (d, l, t, w, h, rad) => d.photo ? face({ photo: d.photo }, l, t, w, h, rad, { pos: '50% 50%' }) : `<div style="${at(l, t, w, h)}border-radius:${u(rad)};background:${C.light ? C.fill[2][0] : C.fill[1][0]}"></div><div style="${at(l, t + h * .17, w, h * .66)}background:${C.light ? C.head : '#ffffff'};-webkit-mask:url(${asset('brand/badge.png')}) center/contain no-repeat;mask:url(${asset('brand/badge.png')}) center/contain no-repeat"></div>`;
const facts = d => { const [fee, more] = d.price.split(' | '), m = /^(\d+) (\w)(\w+)$/.exec(more || ''); return { fee, more: d.open ? ['Slots', d.open.replace(/ slots?( left)?$/, '$1')] : m && [m[2].toUpperCase() + m[3], m[1]] }; };
// Narrow spots: drop what follows a comma, then cut at a word
const brief = (v, n = 34) => { let x = String(v || ''); if (x.length > n) x = x.split(',')[0]; if (x.length > n) x = x.slice(0, n).replace(/\s+\S*$/, '').replace(/\s+(and|&|of|at|the)$/i, '') + '…'; return x; };
const PO = {
  // The date is the hero, the venue sits in the circle
  date: (d, p) => { const t = posterTitle(d.title, p ? 124 : 150), e = (p ? 770 : 1100) + t.L.length * t.fs * .98, T = e - titleH(t), fs = p ? 44 : 50, l = p ? 400 : 330, y = p ? 90 : 250, s = p ? 800 : 920;
    return logo(70, p ? 56 : 140) + (d.photo ? face({ photo: d.photo }, l, y, s, s, '50%', { pos: '50% 50%' }) : `<div style="${at(l, y, s, s)}border-radius:50%;background:${C.light ? C.fill[2][0] : C.fill[1][0]}"></div><div style="${at(p ? 640 : 610, p ? 300 : 500, 340, 410)}background:${C.light ? C.head : '#ffffff'};-webkit-mask:url(${asset('brand/badge.png')}) center/contain no-repeat;mask:url(${asset('brand/badge.png')}) center/contain no-repeat"></div>`)
      // two digits reach over the photo, so it fades behind them
      + (+d.num > 9 && d.photo ? `<div style="${at(-280, p ? 300 : 500, 1000, 640)}background:radial-gradient(closest-side,rgba(${C.soft},.85),rgba(${C.soft},.6) 55%,rgba(${C.soft},0))"></div>` : '')
      + tx(d.mon, 74, p ? 319 : 518, 400, p ? 72 : 84, { wt: 800, lh: 1 }) + tx(String(+d.num), 56, p ? 356 : 560, 700, p ? 330 : 400, { wt: 800, lh: 1, ls: '-.03em', c: C.head }) + tx(d.day, 74, p ? 652 : 922, 400, p ? 60 : 70, { wt: 700, lh: 1 })
      + titleBlock(t, 66, T, 948) + lines([[d.time, fs, { wt: 600 }], [d.venue, fs], [d.price, fs, { c: C.mute }]], e + (p ? 20 : 20), p ? 1.24 : 1.28)
      + (p ? tx(d.url, 72, 1262, 936, 34, { c: C.mute }) : join(d, 72, 1686, 936)); },
  // The venue fills the top and melts into the glow
  photo: (d, p) => { const t = posterTitle(d.title, p ? 150 : 172), e = (p ? 665 : 1000) + t.L.length * t.fs * .98, T = e - titleH(t), fs = p ? 42 : 48;
    return (d.photo ? topPhoto([{ photo: d.photo }], p ? 905 : 1250, C.light ? 88 : 98).replace(/42% 0%/g, '50% 50%') : '') + logo(70, p ? 56 : 140, d.photo ? '#ffffff' : C.wm) + titleBlock(t, 66, T, 948)
      + tx(`${d.day} ${d.date}`, 72, e + 24, 936, p ? 54 : 62, { wt: 700 }) + lines([[d.time, fs], [d.venue, fs], [d.price, fs, { c: C.mute }]], e + (p ? 92 : 106), 1.26)
      + (p ? tx(d.url, 72, 1262, 936, 34, { c: C.mute }) : join(d, 72, 1686, 936)); },
  // Headline first, venue photo, details in a grid; the photo takes whatever height the title leaves
  head: (d, p) => { const t = posterTitle(d.title, p ? 160 : 184), T = p ? 176 : 290, e = T + titleH(t) + (p ? 30 : 44), g = p ? 954 : 1345, r = p ? 122 : 142;
    const cells = [['Date', `${d.day} ${d.date}`], ['Time', d.time], ['Where', brief(d.venue)], ['Fee', d.hot ? d.price.replace(' per player', '') : d.price]].filter(x => x[1]);
    return logo(70, p ? 56 : 140) + titleBlock(t, 66, T, 948) + frame(d, 70, e, 940, g - (p ? 34 : 50) - e, 40)
      + cells.map(([a, b], i) => { const l = i % 2 ? 568 : 72, y = g + (i >> 1) * r, w = i % 2 ? 440 : 470; return tx(a, l, y, w, 34, { c: C.mute }) + tx(b, l, y + 44, w, 50, { wt: 600 }); }).join('')
      + tx(d.cta + ' at', 72, p ? 1246 : 1700, 330, 34, { c: C.mute }) + tx(d.url, 410, p ? 1246 : 1700, 598, 34, { wt: 600, al: 'right' }); },
  // The club pass: a ticket with one detail per row
  pass: (d, p) => { const w = words(d.title), one = 836 / (.64 * w.join(' ').length), L = one >= 62 ? [w.join(' ')] : split(w, 2), fs = Math.min(one >= 62 ? one : 836 / (.66 * widest(L)), one >= 62 ? 104 : 80), f = facts(d);
    const h = (p ? 330 : 520) - (L.length - 1) * fs, rows = [['Date', `${d.day} ${d.date}`], ['Time', d.time], ['Where', brief(d.venue)], ['Fee', f.fee], f.more].filter(x => x && x[1]);
    return logo(375, p ? 48 : 150) + `<div style="${at(70, p ? 172 : 310, 940)}padding:${u(p ? 36 : 48)} ${u(52)} ${u(p ? 14 : 26)};border-radius:${u(52)};background:${C.panel};border:${u(2)} solid ${C.edge}"><div style="position:relative;height:${u(h)}">${frame(d, 0, 0, 836, h, 30)}</div>
      <div style="margin:${u(p ? 26 : 38)} 0 ${u(p ? 10 : 20)}">${L.map(x => `<div class="ft1" data-g="title" style="font-size:${u(fs)};font-weight:800;line-height:1;letter-spacing:-.022em;color:${C.head}">${esc(x)}</div>`).join('')}</div>
      ${rows.map((x, i, a) => row(x[0], x[1], i === a.length - 1, p ? 15 : 23)).join('')}</div>`
      + (p ? tx(d.url, 70, 1262, 940, 34, { al: 'center' }) : tx(d.cta, 70, 1640, 940, 42, { wt: 700, al: 'center' }) + tx(d.url, 70, 1696, 940, 36, { c: C.mute, al: 'center' })); }
};
const POBG = { photo: ['night', 'light2'], date: ['fire', 'light2'], head: ['d', 'light1'], pass: ['b', 'light2.x'] };
export function posterCard(d, r = '916', style = 'date') { C = palette(d.theme || 'club', !!d.light); FX = ''; 
  // the live slot count stands out a little from the text around it
  const body = PO[style](d, r === '45'), x = d.hot && esc(style === 'pass' ? facts(d).more[1] : d.open);
  return shell(POBG[style][d.light ? 1 : 0], x ? body.replace(x, `<span style="color:${C.head};font-weight:600">${x}</span>`) : body, r, d.light ? 'lt' : ''); }

// Put the background in, recoloured when a theme other than Club is chosen
export const withBg = async (html, theme) => { const m = /@bg:(\w+)@/.exec(html); return m ? html.replace(m[0], await themedBg(asset(`cards/${m[1]}.jpg`), theme, /^light/.test(m[1]))) : html; };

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
  // lines of one title share one size
  root.querySelectorAll('.ed.nc').forEach(c => { const L = [...c.querySelectorAll('[data-g=title]')]; if (L.length > 1) { const m = Math.min(...L.map(e => parseFloat(e.style.fontSize))); L.forEach(e => { e.style.fontSize = m + 'px'; }); } });
}
