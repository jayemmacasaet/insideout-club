// Inside Out award cards (editorial). Returns HTML strings; shared by the app and the design preview.
// Photos come pre-processed (see prepPhoto) so saved images look identical on every phone.
import qrcode from 'qrcode-generator';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const initials = n => String(n || '?').replace(/[^\p{L} ]/gu, '').split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
export const CLUB_HANDLE = '@insideoutpickleclub';
let BASE = '';
export const setAssetBase = b => { BASE = b; };

// ---------- photo prep: colour and black-and-white versions as data URLs ----------
const cache = new Map();
// Club black and white: evens out dim or yellow photos (local contrast, then a full tone range) and adds a hint of green
const TONES = [[0, 9, 18, 14], [.35, 84, 94, 89], [.7, 176, 183, 179], [1, 240, 243, 241]];
function clubBW(a, w, h) {
  const n = w * h, g = new Uint8Array(n), T = 8, tw = w / T, th = h / T, maps = [];
  for (let i = 0; i < n; i++) g[i] = .299 * a[i * 4] + .587 * a[i * 4 + 1] + .114 * a[i * 4 + 2];
  for (let ty = 0; ty < T; ty++) for (let t = 0; t < T; t++) {
    const x0 = Math.floor(t * tw), x1 = Math.max(x0 + 1, Math.floor((t + 1) * tw)), y0 = Math.floor(ty * th), y1 = Math.max(y0 + 1, Math.floor((ty + 1) * th)), H = new Float32Array(256);
    for (let y = y0; y < y1 && y < h; y++) for (let x = x0; x < x1 && x < w; x++) H[g[y * w + x]]++;
    const c = (x1 - x0) * (y1 - y0), lim = Math.max(1, 1.5 * c / 256); let ex = 0;
    for (let i = 0; i < 256; i++) if (H[i] > lim) { ex += H[i] - lim; H[i] = lim; }
    const m = new Float32Array(256); let s = 0; for (let i = 0; i < 256; i++) { s += H[i] + ex / 256; m[i] = s * 255 / c; } maps.push(m);
  }
  const o = new Uint8Array(n), H = new Uint32Array(256);
  // Local contrast only as much as the photo needs: flat or dim photos get more, good ones almost none (too much looks like HDR)
  const q0 = new Uint32Array(256); for (let i = 0; i < n; i++) q0[g[i]]++;
  const pct = f => { let s = 0, i = 0; while (i < 255 && (s += q0[i]) < n * f) i++; return i; };
  const mix = Math.max(0, Math.min(.7, (190 - (pct(.95) - pct(.05))) / 110));
  for (let y = 0; y < h; y++) { const fy = Math.max(0, Math.min(T - 1, y / th - .5)), y0 = Math.floor(fy), y1 = Math.min(T - 1, y0 + 1), ky = fy - y0;
    for (let x = 0; x < w; x++) { const fx = Math.max(0, Math.min(T - 1, x / tw - .5)), x0 = Math.floor(fx), x1 = Math.min(T - 1, x0 + 1), kx = fx - x0, v = g[y * w + x];
      const q = (maps[y0 * T + x0][v] * (1 - kx) + maps[y0 * T + x1][v] * kx) * (1 - ky) + (maps[y1 * T + x0][v] * (1 - kx) + maps[y1 * T + x1][v] * kx) * ky;
      o[y * w + x] = v + (q - v) * mix; H[o[y * w + x]]++; } }
  let lo = 0, hi = 255, s = 0; while (lo < 254 && (s += H[lo]) < n * .01) lo++; s = 0; while (hi > lo + 1 && (s += H[hi]) < n * .01) hi--;
  // Bring the middle of the photo to a calm mid-grey instead of brightening every photo the same amount
  let md = 0; s = 0; while (md < 255 && (s += H[md]) < n * .5) md++;
  const mid = Math.max(.05, Math.min(.95, (md - lo) / (hi - lo))), gam = Math.max(.6, Math.min(1.35, Math.log(.4) / Math.log(mid)));
  const L = []; for (let i = 0; i < 256; i++) { const t = Math.pow(Math.max(0, Math.min(1, (i - lo) / (hi - lo))), gam), k = t < .35 ? 0 : t < .7 ? 1 : 2, A = TONES[k], B = TONES[k + 1], f = (t - A[0]) / (B[0] - A[0]); L.push([1, 2, 3].map(c => A[c] + (B[c] - A[c]) * f)); }
  for (let i = 0; i < n; i++) { const c = L[o[i]]; a[i * 4] = c[0]; a[i * 4 + 1] = c[1]; a[i * 4 + 2] = c[2]; }
}
export function prepPhoto(url, max = 1200, neutral = false) {
  if (!url) return Promise.resolve(null);
  const key = url + '|' + max + (neutral ? '|n' : ''); if (cache.has(key)) return cache.get(key);
  const p = new Promise(res => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const x = cv.getContext('2d'); x.drawImage(im, 0, 0, w, h);
      const col = cv.toDataURL('image/jpeg', .88);
      const d = x.getImageData(0, 0, w, h); clubBW(d.data, w, h); if (neutral) for (let i = 0, a = d.data; i < a.length; i += 4) a[i] = a[i + 1] = a[i + 2] = .299 * a[i] + .587 * a[i + 1] + .114 * a[i + 2];
      x.putImageData(d, 0, 0);
      res({ col, bw: cv.toDataURL('image/jpeg', .88) });
    };
    im.onerror = () => res(null);
    im.src = url;
  });
  cache.set(key, p); return p;
}

// Card style: 'editorial' (serif, black and white photo) or 'clean' (Apple-like: colour photo, bold sans, colour theme)
export const ACCENTS = { club: ['#0b5136', '#C8E62B'], pink: ['#b3245f', '#ff7eb0'], ocean: ['#0b4f8a', '#5cc8ff'], purple: ['#4b2a8c', '#b89bff'], black: ['#1d1d1f', '#e9e9e9'] };
let S = { clean: false, a: ACCENTS.club, k: 'club' };
const use = o => { S = { clean: o.style === 'clean', a: ACCENTS[o.accent] || ACCENTS.club, k: ACCENTS[o.accent] ? o.accent : 'club' }; };
const bwz = d => d && !S.clean;
const img = src => `<img src="${esc(src)}" alt="">`;
const pick = (ph, bw) => ph ? (bw ? ph.bw : ph.col) : null;
const mk = (c, f) => `<span class="mk ${c}" style="--m:url(${BASE}brand/${f}.png)"></span>`;
const grain = () => `<i class="grain" style="background-image:url(${BASE}brand/grain.png)"></i>`;
const top = (m, tag) => `<div class="top">${mk('b', 'badge')}${mk('w', 'wordmark')}<span class="ses">${esc(tag || m.session || 'Open play')}</span></div>`;
// Small QR code (SVG) so anyone who sees a shared card can join the club
const qrMemo = new Map();
export function qrSVG(text) {
  if (!text) return '';
  if (qrMemo.has(text)) return qrMemo.get(text);
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  const svg = `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" shape-rendering="crispEdges" aria-hidden="true"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#FEFEFE" rx="1.5"/><path d="${d}" fill="#023020"/></svg>`;
  qrMemo.set(text, svg); return svg;
}
const joinQR = m => m.url ? `<div class="jqr">${qrSVG(m.url)}<small>Scan to<br>join</small></div>` : '';
const foot = m => `<div class="ft"><div class="ftx"><span>${CLUB_HANDLE}</span><span>${[m.date, m.venue].filter(Boolean).map(esc).join(' · ')}</span></div>${joinQR(m)}</div>`;
const court = (m, dark) => m.court ? `<div class="ecourt">${img(pick(m.court, dark))}<i></i></div>` : '';
const face = (p, bw) => p.photo ? img(pick(p.photo, bw)) : `<span class="ini">${esc(initials(p.name))}</span>`;
const lines = t => { if (S.clean) { const c = String(t); return c.includes(' & ') ? [c.split(' & ')[0] + ' &', c.split(' & ').slice(1).join(' & ')] : c.length <= 18 ? [c] : [c.slice(0, c.lastIndexOf(' ', 18)), c.slice(c.lastIndexOf(' ', 18) + 1)]; } const s = String(t).toUpperCase(), w = s.split(/\s+/); return s.length <= 13 || w.length < 2 ? [s] : w.length >= 3 ? [w[0], w.slice(1).join(' ')] : w; };
const big = t => `<h3 class="big${/[JQ]/.test(lines(t).slice(-1)[0] || '') ? ' desc' : ''}">${lines(t).map(l => `<span class="l">${esc(l)}</span>`).join('')}</h3>`;
const cls = (x, r, dark) => `ed ${x}${r === '45' ? ' r45' : ''}${dark ? ' dk' : ''}${S.clean ? ` cln ac-${S.k}" style="--a1:${S.a[0]};--a2:${S.a[1]}` : ''}`;
const handles = ps => { const h = ps.map(p => p.ig).filter(Boolean).map(x => '@' + String(x).replace(/^@/, '')); return h.length ? `<p class="hdl">${esc(h.join('  ·  '))}</p>` : ''; };

// One award: big photo, the winner's name as the headline, the award on a foil label, up to three stats.
// a.headline replaces the names (milestones), a.sub adds a line under it, a.extra a line under the stats.
export function awardCard(a, o = {}) { const { r = '916', dark = false } = o; use(o);
  const hero = `<div class="ehero${a.people.length > 1 ? ' two' : ''}">${a.people.map(p => face(p, bwz(dark))).join('')}<i class="fade"></i></div>`;
  const sts = (a.stats || []).slice(0, 3).map(x => `<div><b>${esc(x[0])}</b><small>${esc(x[1])}</small></div>`).join('');
  const names = a.people.map(p => p.name).join(' & ');
  return `<div class="${cls('aw' + (a.tier ? ' t-' + a.tier : ''), r, dark)}">${court(a.meta, dark)}${hero}${top(a.meta, a.no)}
    <div class="body"><p class="atl"><span>${esc(a.title)}</span></p>${big(a.headline || names)}${a.sub ? `<p class="sub2">${esc(a.sub)}</p>` : handles(a.people)}
      <p class="why">${esc(a.why)}</p><div class="sts">${sts}</div>${a.extra ? `<p class="xtra">${esc(a.extra)}</p>` : ''}</div>${foot(a.meta)}${grain()}</div>`;
}

// Clean award card (story layout): award name as the headline, square photo, hero stat band, game scores.
// a.hero = { n, cap, line, p } (big number, its label, one sentence, ring fill 0..1); a.games = [{ s: '11–9', w: true }]
const ICO = {
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M7.5 3v4M16.5 3v4M4 9.5h16"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 2.5 2.9 5.9 6.4.9-4.6 4.5 1.1 6.4L12 17.2l-5.8 3 1.1-6.4-4.6-4.5 6.4-.9z"/></svg>'
};
const headSplit = t => { const w = String(t).toUpperCase().split(/\s+/); if (w.length === 1) return [w[0], '']; const k = w[w.length - 1].length >= 4 || w.length === 2 ? 1 : 2; return [w.slice(0, -k).join(' '), w.slice(-k).join(' ')]; };
export function storyCard(a, o = {}) {
  const { r = '916', dark = false } = o; use({ ...o, style: 'clean' });
  const [h1, h2] = headSplit(a.headline || a.title), m = a.meta || {}, P = a.people || [];
  const names = P.map(p => p.name).join(' & ');
  const photo = `<div class="sq${P.length > 1 ? ' two' : ''}">${P.map(p => face(p, false)).join('')}</div>`;
  const H = a.hero || (a.stats && a.stats[0] ? { n: a.stats[0][0], cap: a.stats[0][1] } : null);
  const rest = (a.stats || []).slice(H && !a.hero ? 1 : 0, 3).filter(x => !H || x[0] !== H.n);
  const G = (a.games || []).slice(0, 6);
  const pips = G.length ? `<div class="pips">${G.map(g => `<i class="${g.w ? 'w' : ''}"></i>`).join('')}</div>` : '';
  const band = H ? `<div class="band"><div class="ring" style="--p:${Math.round((H.p ?? 1) * 100)}%"><div><b>${esc(H.n)}</b><small>${esc(H.cap)}</small></div></div>
    <div class="bt"><small>${esc(a.title)}</small><b>${esc(H.line || a.why)}</b>${a.sub && a.headline ? '' : `<span>${esc(names)}</span>`}</div>${r === '45' ? '' : pips}</div>` : '';
  const scores = r !== '45' && G.length ? `<div class="scs"><div class="sh"><b>${esc(a.gamesTitle || 'Tonight’s games')}</b><small>${G.filter(g => g.w).length}–${G.filter(g => !g.w).length}</small></div>
    <div class="sg${G.length <= 3 ? ' one' : ''}">${G.map((g, i) => `<div class="sc2${g.w ? ' w' : ''}"><small>Game ${String(i + 1).padStart(2, '0')}</small><b>${esc(g.s)}</b><em>${g.w ? 'W' : 'L'}</em></div>`).join('')}</div></div>` : '';
  const hdl = P.map(p => p.ig).filter(Boolean).map(x => '@' + String(x).replace(/^@/, '')).join(' · ');
  return `<div class="${cls('av' + (a.tier ? ' t-' + a.tier : '') + (G.length && r !== '45' ? ' hasg' : ''), r, dark)}"><i class="dots"></i><div class="col">
    <div class="top">${mk('b', 'badge')}${mk('w', 'wordmark')}<span class="ses">${esc(a.no || m.session || 'Open play')}</span></div>
    <div class="mid"><h3 class="ah${h2 ? ' two' : ''}">${h2 ? `<span class="k">${esc(h1)}</span><span class="g">${esc(h2)}</span>` : `<span class="g">${esc(h1)}</span>`}</h3>
    <div class="row">${photo}<div class="who"><b class="nm2">${a.sub ? esc(a.sub) : P.map(p => esc(p.name)).join(' &amp;<br>')}</b>${hdl ? `<span class="h2">${esc(hdl)}</span>` : ''}<p>${esc(a.why)}</p>
      ${rest.length ? `<div class="mini">${rest.map(x => `<span><b>${esc(x[0])}</b>${esc(x[1])}</span>`).join('')}</div>` : ''}</div></div>
    ${band}${scores}</div>
    <div class="ft2"><div class="mt">${m.date ? `<span>${ICO.cal}${esc(m.date)}</span>` : ''}${m.venue ? `<span>${ICO.pin}${esc(m.venue)}</span>` : ''}</div>${joinQR(m)}</div></div></div>`;
}

// Member card: a player trading card (colour photo in a foil frame, level, record, badges, member number)
export function memberCard(d, o = {}) { const { r = '916', dark = false } = o; use(o);
  const p = d.person, photo = p.photo ? img(pick(p.photo, false)) : `<span class="ini">${esc(initials(p.name))}</span>`;
  const sts = d.stats.map(x => `<div><b>${esc(x[0])}</b><small>${esc(x[1])}</small></div>`).join('');
  let room = r === '45' ? 30 : 36, bmax = 0;
  for (const [l, n] of d.badges) { const w = l.length + (n > 1 ? 3 : 0) + 4; if (w > room && bmax) break; room -= w; bmax++; }
  const bl = d.badges.slice(0, bmax).map(([l, n]) => `<span class="bdg">${esc(l)}${n > 1 ? ` <b>×${n}</b>` : ''}</span>`).join('');
  const more = d.badges.length > bmax ? `<span class="bdg mo">+${d.badges.length - bmax}</span>` : '';
  return `<div class="${cls('mc', r, dark)}"><div class="frame"><div class="inner">
    <div class="mph">${photo}<i class="fade"></i>
      <div class="top">${mk('b', 'badge')}${mk('w', 'wordmark')}<span class="ses">Member ${esc(d.no)}</span></div>
      <div class="lvl"><span class="lv">${esc(d.level)}</span><span class="rt">${esc(d.rating)}<small>Rating</small></span></div></div>
    <div class="mb">${big(p.name)}${p.ig ? `<p class="hdl">@${esc(String(p.ig).replace(/^@/, ''))}</p>` : ''}
      <div class="sts">${sts}</div>
      ${bl ? `<div class="bdgs">${bl}${more}</div>` : `<p class="nob">Awards you win will show up here</p>`}
      ${d.partner ? `<p class="xtra">Favourite partner · ${esc(d.partner)}</p>` : ''}</div>
    <div class="mft"><div class="ftx"><span>Member since ${esc(d.since)}</span><span>${esc(d.season)} · ${CLUB_HANDLE}</span></div>${joinQR(d.meta)}</div>
  </div></div>${grain()}</div>`;
}

// Top three: three photos, winner in the middle
export function podiumCard(d, o = {}) { const { r = '916', dark = false } = o; use(o);
  const order = [[d.top[1], 1], [d.top[0], 0], [d.top[2], 2]].filter(x => x[0]), lab = ['1st', '2nd', '3rd'];
  const hero = `<div class="ehero three">${order.map(([p, i]) => `<div class="hp${i === 0 ? ' p1' : ''}">${face(p, bwz(dark))}</div>`).join('')}<i class="fade"></i></div>`;
  const cols = order.map(([p, i]) => `<div class="${i === 0 ? 'p1' : ''}"><b>${lab[i]}</b><span>${esc(p.name)}</span><small>${p.w}–${p.l} · ${p.pd > 0 ? '+' : ''}${p.pd}</small></div>`).join('');
  return `<div class="${cls('pod', r, dark)}">${court(d.meta, dark)}${hero}${top(d.meta)}
    <div class="body">${big('The podium')}<p class="why">Top three of the session · ranked on 4+ games</p><div class="p3">${cols}</div></div>${foot(d.meta)}${grain()}</div>`;
}

// Standings: group or court photo (black and white), then the ranked list
export function boardCard(d, o = {}) { const { r = '916', dark = false } = o; use(o);
  const photo = d.group || d.meta.court, max = r === '45' ? (photo ? (S.clean ? 4 : 6) : 8) : S.clean ? 8 : 9;
  const rows = d.rows.slice(0, max).map((p, i) => `<div class="lr${i === 0 ? ' t1' : ''}"><span class="r">${i + 1}</span><span class="p">${esc(p.name)}</span><span class="n">${p.w}–${p.l}</span><span class="n">${p.pd > 0 ? '+' : ''}${p.pd}</span></div>`).join('');
  const more = d.rows.length > max ? `<p class="more">+${d.rows.length - max} more in the app</p>` : '';
  return `<div class="${cls('brd' + (photo ? ' grp' : ''), r, dark)}">${photo ? `<div class="ehero">${img(pick(photo, !S.clean))}<i class="fade"></i></div>` : ''}${top(d.meta)}
    <div class="body"><p class="nm">${S.clean ? `${d.rows.length} players · ranked on 4+ games` : `[ ${d.rows.length} players · ranked on 4+ games ]`}</p>${big('Standings')}
    <div class="tbl"><div class="lr h"><span class="r">#</span><span class="p">Player</span><span class="n">W–L</span><span class="n">PD</span></div>${rows}</div>${more}</div>${foot(d.meta)}${grain()}</div>`;
}

// Session cover: first slide of a carousel, with every winner listed
export function coverCard(d, o = {}) { const { r = '916', dark = false } = o; use(o);
  const photo = d.group || d.meta.court;
  const list = d.winners.slice(0, r === '45' ? 4 : S.clean ? 7 : 9).map(w => `<div class="wr"><span>${esc(w.award)}</span><i></i><b>${esc(w.name)}</b></div>`).join('');
  return `<div class="${cls('cov', r, dark)}">${photo ? `<div class="ehero">${img(pick(photo, bwz(dark)))}<i class="fade"></i></div>` : ''}${top(d.meta, d.meta.date)}
    <div class="body"><p class="nm">${S.clean ? 'Open play awards' : '[ Open play awards ]'}</p>${big(d.meta.session || 'Open play')}<p class="why">Compete &amp; Connect</p><div class="wl">${list}</div></div>${foot({ ...d.meta, date: '' })}${grain()}</div>`;
}

// Fit each headline line, and long name lines, to the card width
export function fitLines(root) {
  root.querySelectorAll('.ed.av .ah').forEach(h => { const W = h.clientWidth, r45 = !!h.closest('.r45'), two = h.classList.contains('two'); h.querySelectorAll('span').forEach(l => { const k = l.classList.contains('k'); let fs = two ? (k ? (r45 ? 22 : 28) : (r45 ? 50 : 62)) : (r45 ? 54 : 68); l.style.fontSize = fs + 'px'; while (fs > 14 && l.scrollWidth > W) { fs -= 1; l.style.fontSize = fs + 'px'; } }); });
  root.querySelectorAll('.ed.av .nm2').forEach(n => { n.style.fontSize = ''; let fs = parseFloat(getComputedStyle(n).fontSize); while (fs > 11 && n.scrollHeight > n.clientHeight + 1) { fs -= .5; n.style.fontSize = fs + 'px'; } });
  root.querySelectorAll('.ed .nm, .ed .hdl, .ed .sub2, .ed .xtra').forEach(n => { n.style.fontSize = ''; let fs = parseFloat(getComputedStyle(n).fontSize); while (fs > 7 && n.scrollWidth > n.clientWidth + 1) { fs -= .5; n.style.fontSize = fs + 'px'; } });
  root.querySelectorAll('.ed .big').forEach(h => {
    const W = h.clientWidth, one = h.children.length === 1, ed = h.closest('.ed');
    const CL = ed.classList.contains('cln'), max = CL ? (ed.classList.contains('mc') ? (ed.classList.contains('r45') ? 30 : 36) : ed.classList.contains('r45') ? (one ? 40 : 30) : ed.matches('.brd,.pod') ? 48 : ed.classList.contains('cov') ? 52 : one ? 50 : 38) : ed.classList.contains('mc') ? (ed.classList.contains('r45') ? 40 : (one ? 52 : 46)) : ed.classList.contains('r45') ? (one ? 56 : 52) : ed.matches('.brd,.pod') ? 72 : ed.classList.contains('cov') ? 84 : one ? 70 : 66;
    h.querySelectorAll('.l').forEach(l => { let fs = max; l.style.fontSize = fs + 'px'; while (fs > 14 && l.offsetWidth > W) { fs -= 1; l.style.fontSize = fs + 'px'; } });
  });
}
