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
export function prepPhoto(url, max = 1200) {
  if (!url) return Promise.resolve(null);
  if (cache.has(url)) return cache.get(url);
  const p = new Promise(res => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const x = cv.getContext('2d'); x.drawImage(im, 0, 0, w, h);
      const col = cv.toDataURL('image/jpeg', .88);
      const d = x.getImageData(0, 0, w, h), a = d.data;
      for (let i = 0; i < a.length; i += 4) {
        let g = .299 * a[i] + .587 * a[i + 1] + .114 * a[i + 2];
        g = Math.max(0, Math.min(255, (g - 128) * 1.12 + 128));
        a[i] = a[i + 1] = a[i + 2] = g;
      }
      x.putImageData(d, 0, 0);
      res({ col, bw: cv.toDataURL('image/jpeg', .88) });
    };
    im.onerror = () => res(null);
    im.src = url;
  });
  cache.set(url, p); return p;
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
  const photo = d.group || d.meta.court, max = r === '45' ? (photo ? 6 : 8) : 9;
  const rows = d.rows.slice(0, max).map((p, i) => `<div class="lr${i === 0 ? ' t1' : ''}"><span class="r">${i + 1}</span><span class="p">${esc(p.name)}</span><span class="n">${p.w}–${p.l}</span><span class="n">${p.pd > 0 ? '+' : ''}${p.pd}</span></div>`).join('');
  const more = d.rows.length > max ? `<p class="more">+${d.rows.length - max} more in the app</p>` : '';
  return `<div class="${cls('brd' + (photo ? ' grp' : ''), r, dark)}">${photo ? `<div class="ehero">${img(pick(photo, !S.clean))}<i class="fade"></i></div>` : ''}${top(d.meta)}
    <div class="body"><p class="nm">[ ${d.rows.length} players · ranked on 4+ games ]</p>${big('Standings')}
    <div class="tbl"><div class="lr h"><span class="r">#</span><span class="p">Player</span><span class="n">W–L</span><span class="n">PD</span></div>${rows}</div>${more}</div>${foot(d.meta)}${grain()}</div>`;
}

// Session cover: first slide of a carousel, with every winner listed
export function coverCard(d, o = {}) { const { r = '916', dark = false } = o; use(o);
  const photo = d.group || d.meta.court;
  const list = d.winners.slice(0, r === '45' ? 5 : S.clean ? 7 : 9).map(w => `<div class="wr"><span>${esc(w.award)}</span><i></i><b>${esc(w.name)}</b></div>`).join('');
  return `<div class="${cls('cov', r, dark)}">${photo ? `<div class="ehero">${img(pick(photo, bwz(dark)))}<i class="fade"></i></div>` : ''}${top(d.meta, d.meta.date)}
    <div class="body"><p class="nm">[ Open play awards ]</p>${big(d.meta.session || 'Open play')}<p class="why">Compete &amp; Connect</p><div class="wl">${list}</div></div>${foot({ ...d.meta, date: '' })}${grain()}</div>`;
}

// Fit each headline line, and long name lines, to the card width
export function fitLines(root) {
  root.querySelectorAll('.ed .nm, .ed .hdl, .ed .sub2, .ed .xtra').forEach(n => { n.style.fontSize = ''; let fs = parseFloat(getComputedStyle(n).fontSize); while (fs > 7 && n.scrollWidth > n.clientWidth + 1) { fs -= .5; n.style.fontSize = fs + 'px'; } });
  root.querySelectorAll('.ed .big').forEach(h => {
    const W = h.clientWidth, one = h.children.length === 1, ed = h.closest('.ed');
    const CL = ed.classList.contains('cln'), max = CL ? (ed.classList.contains('mc') ? (ed.classList.contains('r45') ? 30 : 36) : ed.classList.contains('r45') ? (one ? 44 : 34) : ed.matches('.brd,.pod') ? 48 : ed.classList.contains('cov') ? 52 : one ? 54 : 44) : ed.classList.contains('mc') ? (ed.classList.contains('r45') ? 40 : (one ? 52 : 46)) : ed.classList.contains('r45') ? (one ? 56 : 52) : ed.matches('.brd,.pod') ? 72 : ed.classList.contains('cov') ? 84 : one ? 70 : 66;
    h.querySelectorAll('.l').forEach(l => { let fs = max; l.style.fontSize = fs + 'px'; while (fs > 14 && l.offsetWidth > W) { fs -= 1; l.style.fontSize = fs + 'px'; } });
  });
}
