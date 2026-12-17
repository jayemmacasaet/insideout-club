// Inside Out award cards (editorial). Returns HTML strings; shared by the app and the design preview.
// Photos come pre-processed (see prepPhoto) so saved images look identical on every phone.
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

const img = src => `<img src="${esc(src)}" alt="">`;
const pick = (ph, bw) => ph ? (bw ? ph.bw : ph.col) : null;
const mk = (c, f) => `<span class="mk ${c}" style="--m:url(${BASE}brand/${f}.png)"></span>`;
const grain = () => `<i class="grain" style="background-image:url(${BASE}brand/grain.png)"></i>`;
const top = (m, tag) => `<div class="top">${mk('b', 'badge')}${mk('w', 'wordmark')}<span class="ses">${esc(tag || m.session || 'Open play')}</span></div>`;
const foot = m => `<div class="ft"><span>${CLUB_HANDLE}</span><span>${[m.date, m.venue].filter(Boolean).map(esc).join(' · ')}</span></div>`;
const court = (m, dark) => m.court ? `<div class="ecourt">${img(pick(m.court, dark))}<i></i></div>` : '';
const face = (p, bw) => p.photo ? img(pick(p.photo, bw)) : `<span class="ini">${esc(initials(p.name))}</span>`;
const lines = t => { const s = String(t).toUpperCase(), w = s.split(/\s+/); return s.length <= 13 || w.length < 2 ? [s] : w.length >= 3 ? [w[0], w.slice(1).join(' ')] : w; };
const big = t => `<h3 class="big${/[JQ]/.test(lines(t).slice(-1)[0] || '') ? ' desc' : ''}">${lines(t).map(l => `<span class="l">${esc(l)}</span>`).join('')}</h3>`;
const cls = (x, r, dark) => `ed ${x}${r === '45' ? ' r45' : ''}${dark ? ' dk' : ''}`;
const handles = ps => { const h = ps.map(p => p.ig).filter(Boolean).map(x => '@' + String(x).replace(/^@/, '')); return h.length ? `<p class="hdl">${esc(h.join('  ·  '))}</p>` : ''; };

// One award: big photo, headline overlapping it, up to three stats
export function awardCard(a, { r = '916', dark = false } = {}) {
  const hero = `<div class="ehero${a.people.length > 1 ? ' two' : ''}">${a.people.map(p => face(p, dark)).join('')}<i class="fade"></i></div>`;
  const sts = (a.stats || []).slice(0, 3).map(x => `<div><b>${esc(x[0])}</b><small>${esc(x[1])}</small></div>`).join('');
  return `<div class="${cls('aw', r, dark)}">${court(a.meta, dark)}${hero}${top(a.meta)}
    <div class="body"><p class="nm">[ ${a.tag ? esc(a.tag) : a.people.map(p => esc(p.name)).join(' &amp; ')} ]</p>${handles(a.people)}${big(a.title)}
      <p class="why">${esc(a.why)}</p><div class="sts">${sts}</div></div>${foot(a.meta)}${grain()}</div>`;
}

// Top three: three photos, winner in the middle
export function podiumCard(d, { r = '916', dark = false } = {}) {
  const order = [[d.top[1], 1], [d.top[0], 0], [d.top[2], 2]].filter(x => x[0]), lab = ['1st', '2nd', '3rd'];
  const hero = `<div class="ehero three">${order.map(([p, i]) => `<div class="hp${i === 0 ? ' p1' : ''}">${face(p, dark)}</div>`).join('')}<i class="fade"></i></div>`;
  const cols = order.map(([p, i]) => `<div class="${i === 0 ? 'p1' : ''}"><b>${lab[i]}</b><span>${esc(p.name)}</span><small>${p.w}–${p.l} · ${p.pd > 0 ? '+' : ''}${p.pd}</small></div>`).join('');
  return `<div class="${cls('pod', r, dark)}">${court(d.meta, dark)}${hero}${top(d.meta)}
    <div class="body">${big('The podium')}<p class="why">Top three of the session · ranked on 4+ games</p><div class="p3">${cols}</div></div>${foot(d.meta)}${grain()}</div>`;
}

// Standings: group or court photo (black and white), then the ranked list
export function boardCard(d, { r = '916', dark = false } = {}) {
  const photo = d.group || d.meta.court, max = r === '45' ? (photo ? 6 : 8) : 9;
  const rows = d.rows.slice(0, max).map((p, i) => `<div class="lr${i === 0 ? ' t1' : ''}"><span class="r">${i + 1}</span><span class="p">${esc(p.name)}</span><span class="n">${p.w}–${p.l}</span><span class="n">${p.pd > 0 ? '+' : ''}${p.pd}</span></div>`).join('');
  const more = d.rows.length > max ? `<p class="more">+${d.rows.length - max} more in the app</p>` : '';
  return `<div class="${cls('brd' + (photo ? ' grp' : ''), r, dark)}">${photo ? `<div class="ehero">${img(photo.bw)}<i class="fade"></i></div>` : ''}${top(d.meta)}
    <div class="body"><p class="nm">[ ${d.rows.length} players · ranked on 4+ games ]</p>${big('Standings')}
    <div class="tbl"><div class="lr h"><span class="r">#</span><span class="p">Player</span><span class="n">W–L</span><span class="n">PD</span></div>${rows}</div>${more}</div>${foot(d.meta)}${grain()}</div>`;
}

// Session cover: first slide of a carousel, with every winner listed
export function coverCard(d, { r = '916', dark = false } = {}) {
  const photo = d.group || d.meta.court;
  const list = d.winners.slice(0, r === '45' ? 5 : 9).map(w => `<div class="wr"><span>${esc(w.award)}</span><i></i><b>${esc(w.name)}</b></div>`).join('');
  return `<div class="${cls('cov', r, dark)}">${photo ? `<div class="ehero">${img(pick(photo, dark))}<i class="fade"></i></div>` : ''}${top(d.meta, d.meta.date)}
    <div class="body"><p class="nm">[ Open play awards ]</p>${big(d.meta.session || 'Open play')}<p class="why">Compete &amp; Connect</p><div class="wl">${list}</div></div>${foot({ ...d.meta, date: '' })}${grain()}</div>`;
}

// Fit each headline line, and long name lines, to the card width
export function fitLines(root) {
  root.querySelectorAll('.ed .nm, .ed .hdl').forEach(n => { n.style.fontSize = ''; let fs = parseFloat(getComputedStyle(n).fontSize); while (fs > 7 && n.scrollWidth > n.clientWidth + 1) { fs -= .5; n.style.fontSize = fs + 'px'; } });
  root.querySelectorAll('.ed .big').forEach(h => {
    const W = h.clientWidth, one = h.children.length === 1, ed = h.closest('.ed');
    const max = ed.classList.contains('r45') ? (one ? 62 : 70) : ed.matches('.brd,.pod') ? 72 : ed.classList.contains('cov') ? 84 : one ? 80 : 96;
    h.querySelectorAll('.l').forEach(l => { let fs = max; l.style.fontSize = fs + 'px'; while (fs > 14 && l.offsetWidth > W) { fs -= 1; l.style.fontSize = fs + 'px'; } });
  });
}
