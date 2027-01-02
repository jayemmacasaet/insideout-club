import { createClient } from '@supabase/supabase-js';
import './style.css';
import { createChat } from './chat.js';
import { prepPhoto } from './cards.js';
import { fitCards, cardFonts, cardFontCSS, posterCard, withBg } from './setcards.js';
import { setCard, cardMode } from './carddata.js';
import { sampleNight } from './sampleawards.js'; // TEMPORARY: sample cards for admins
import './cards.css';
import './setcards.css';
import { play, sfxOn, setSfx, playSticker } from './sfx.js';
import { STICKERS, STICKER_IDS } from './stickers.js';
import { registerSW, syncPush, enablePush, disablePush, pushState, pushIsOn } from './push.js';
import { MODES, LEVELS, lvlOf, replay, fill, validScore, afterGame, sessionAwards, TIER, milestones, monthlyAwards, planNext, reshuffleNext, history, repeatNote } from './logic.js';

const SB_URL = import.meta.env.VITE_SUPABASE_URL, SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const sb = SB_URL && SB_KEY ? createClient(SB_URL, SB_KEY) : null;

const $ = s => document.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const peso = n => '₱' + Number(n).toLocaleString('en-PH');
// Everything in the app runs on Philippine time, whatever the phone is set to
const TZ = 'Asia/Manila';
const _mp = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const mnl = v => { const o = {}; _mp.formatToParts(new Date(v ?? Date.now())).forEach(x => { o[x.type] = x.value; }); return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, ymd: `${o.year}-${o.month}-${o.day}`, hm: `${String(+o.hour % 24).padStart(2, '0')}:${o.minute}` }; };
const pht = (day, time) => new Date(`${day}T${time || '00:00'}:00+08:00`);
const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  mixed: '<circle cx="8" cy="10" r="4.5"/><path d="M8 14.5V21M5.5 18.5h5"/><circle cx="16.5" cy="9.5" r="4.5"/><path d="M19.7 6.3L22 4M18.5 4H22v3.5"/>',
  levels: '<rect x="3" y="4" width="8" height="7" rx="1.5"/><rect x="13" y="4" width="8" height="7" rx="1.5"/><rect x="3" y="13" width="8" height="7" rx="1.5"/><rect x="13" y="13" width="8" height="7" rx="1.5"/><path d="M7 7.5h0M17 7.5h0"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.5c2.5 0 4.3 1.6 5 4.5"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  court: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 12h16M12 3v5M12 16v5"/>',
  spot: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  shirt: '<path d="M8 3l-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3z"/>',
  trophy: '<path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/>',
  queue: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  scale: '<path d="M12 3v18M5 21h14M3 8h18M6 8l-3 7a3.5 3.5 0 0 0 6 0zM18 8l-3 7a3.5 3.5 0 0 0 6 0z"/>',
  swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  reset: '<path d="M4 4v6h6"/><path d="M5 15a8 8 0 1 0 2-8.5L4 10"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>'
};
const MODE_IC = { fcfs: I.queue, skill: I.target, balanced: I.scale, wvl: I.swap, king: I.crown, social: I.users, mixed: I.mixed, courts: I.levels };

// ---------- data ----------
const D = { owner: false, admins: [], emails: {}, user: null, me: null, admin: false, players: [], pm: {}, session: null, games: [], ann: [], events: [], club: {} };
const START_URL = location.href; // remember the link the app was opened with (notifications)
const U = { more: {}, tab: 'home', stab: 'night', sheet: null, flash: null, busy: false, booted: false, asMember: (() => { try { return !!sessionStorage.getItem('asMember'); } catch (x) { return false; } })() };
// Opened from a notification: jump to the right tab
try { const t = new URLSearchParams(location.search).get('tab'); if (['home', 'courts', 'stand', 'awards'].includes(t)) U.tab = t; } catch (_) {}
const P = id => D.pm[id] || { id, name: 'Player', rating0: null };
const RGC = { k: null, v: [] };
// Rated games: everything except casual quick plays
const RG = () => { const k = D.games.length + '|' + D.casual.size; if (RGC.k !== k || RGC.src !== D.games) { RGC.k = k; RGC.src = D.games; RGC.v = D.casual.size ? D.games.filter(g => !D.casual.has(g.session_id)) : D.games; } return RGC.v; };
const sessGames = () => D.session ? D.games.filter(g => g.session_id === D.session.id) : [];
const live = () => D.session && D.session.status === 'open';
// started: the admin tapped "Start open play" at the venue (older sessions: once courts were in use)
const started = x => !!x && (x.state?.started ?? (x.state?.courts || []).some(Boolean));
// who is actually at the court: checked in after the start (older sessions: everyone who joined)
const hereSet = S => S.here ? new Set([...S.here, ...(S.q || []).map(e => e.id), ...(S.courts || []).filter(Boolean).flatMap(c => [...c.a, ...c.b]).filter(Boolean)]) : new Set(S.checked || []);
const checkIn = (s, id) => { const t = new Date().toISOString(); if (!s.checked.includes(id)) s.checked.push(id); if (s.here && !s.here.includes(id)) s.here.push(id); if (!s.q.some(e => e.id === id) && !(s.courts || []).some(c => c && [...c.a, ...c.b].includes(id))) s.q.push({ id, tag: '', since: t }); };
const sessById = id => (D.open || []).find(x => x.id === id) || (D.session && D.session.id === id ? D.session : null);
const myClaimFor = sid => (D.allClaims || []).filter(c => c.session_id === sid && c.user_id === D.user.id && !c.guests_only).pop() || null;
// +1 guests: slots a claim covers, and the guests a member has brought to a session
const gN = c => (c?.guests || []).length, cSlots = c => (c?.guests_only ? 0 : 1) + gN(c);
const myGuests = sid => (D.allClaims || []).filter(c => c.session_id === sid && D.user && c.user_id === D.user.id && c.status !== 'rejected').flatMap(c => (c.guests || []).map((g, i) => ({ ...g, st: c.status, listed: (c.guest_ids || []).length > 0, cid: c.id, i })));
const guestClaim = id => { for (const c of D.allClaims || []) { const i = (c.guest_ids || []).indexOf(id); if (i >= 0 && c.status !== 'rejected') return { c, i }; } return null; };
const canGuest = s => s && s.fee > 0 && D.me && D.club.pay_mode !== 'paymongo' && payAvail().length && s.status === 'open';
const guestOf = id => { const g = P(id).guest_of; return g ? P(g).name.split(' ')[0] : null; };
// Awards use tonight's session once it has games; until then, the last closed session
// Sessions that have awards (games were scored), newest first; the running one first
const noAw = x => !!x && D.casual.has(x.id) && !!x.state?.noAwards;
const awSessions = () => { const has = x => !noAw(x) && D.games.some(g => g.session_id === x.id); return [...(D.open || []).filter(x => started(x) && has(x)), ...(D.closedAll || D.closed || []).filter(has)]; };
const aSess = () => { if (U.awSess) { const x = awSessions().find(s => s.id === U.awSess); if (x) return x; } return (D.session && !noAw(D.session) && D.games.some(g => g.session_id === D.session.id)) ? D.session : (awSessions()[0] || D.lastClosed || D.session); };
const aGames = () => { const x = aSess(); return x ? D.games.filter(g => g.session_id === x.id) : []; };
const isToday = iso => mnl(iso).ymd === mnl().ymd;

// Everything the app needs, fetched in one parallel round (the database is a trip away, so trips add up).
async function fetchAll() {
  const ymd = mnl().ymd;
  const q = (p) => p.then(r => r, e => ({ data: null, error: e }));
  const [pl, se, ga, an, ev, ad, cs, sc, nf, lc, lr, pos, ords, rg, ac, ah, cl, pd, adm, em, own, cz] = await Promise.all([
    sb.from('players').select('*').order('name'),
    sb.from('sessions').select('*').eq('status', 'open').order('starts_at'),
    sb.from('games').select('*').order('created_at'),
    sb.from('announcements').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(30),
    sb.from('events').select('*').gte('starts_on', ymd).order('starts_on').limit(8),
    sb.rpc('is_admin'),
    sb.from('club_settings').select('*'),
    sb.from('sessions').select('*').eq('status', 'closed').order('starts_at', { ascending: false }).limit(40),
    sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(50),
    sb.from('locations').select('*').order('name'),
    sb.from('level_requests').select('*').order('created_at', { ascending: false }).limit(60),
    sb.from('preorders').select('*').order('created_at', { ascending: false }).limit(12),
    sb.from('orders').select('*').order('created_at').limit(1000),
    sb.from('event_regs').select('*').order('created_at'),
    sb.from('announcement_comments').select('*').order('created_at').limit(2000),
    sb.from('announcement_hearts').select('*').order('created_at').limit(5000),
    sb.from('pay_claims').select('*').order('created_at').limit(2000),
    sb.from('payments').select('player_id,session_id').eq('status', 'paid').limit(5000),
    q(sb.from('admins').select('user_id')), q(sb.rpc('member_emails')), q(sb.rpc('is_owner')),
    q(sb.from('sessions').select('id').eq('casual', true))
  ]);
  const err = [pl, se, ga, an, ev].find(x => x.error);
  if (err) throw err.error;
  return { pl: pl.data, se: se.data, ga: ga.data, an: an.data, ev: ev.data, ad: !!ad.data, cs: cs.data, sc: sc.data, nf: nf.data, lc: lc.data, lr: lr.data,
    pos: pos.data, ords: ords.data, rg: rg.data, ac: ac.data, ah: ah.data, cl: cl.data, pd: pd.data, adm: adm.data, em: em.data, own: !!own.data, cz: cz.data };
}
// Turn fetched (or cached) rows into the app's state
function applyData(R) {
  D.proofUrl = D.proofUrl || {}; D.cUrl = D.cUrl || {};
  D.players = R.pl || []; D.pm = Object.fromEntries(D.players.map(p => [p.id, p]));
  // Casual quick plays: their games never count toward ratings, standings, awards or cards
  D.casual = new Set([...(R.cz || []).map(r => r.id), ...[...(R.se || []), ...(R.sc || [])].filter(x => x.casual).map(x => x.id)]);
  D.open = R.se || []; D.closedAll = R.sc || []; D.closed = D.closedAll.filter(x => !D.casual.has(x.id)); D.lastClosed = D.closed[0] || null;
  { const qk = D.open.find(x => x.quick && started(x)); if (qk) D.open = [qk, ...D.open.filter(x => x !== qk)]; }
  D.session = D.open[0] || D.lastClosed; D.upcoming = D.open.slice(1); D.games = R.ga || []; D.ann = R.an || []; RGC.k = null;
  D.events = (R.ev || []).map(e => ({ ...e, divisions: e.divisions || [], reg_type: e.reg_type || 'none', fee_per: e.fee_per || 'player' })); D.admin = !!R.ad;
  D.me = D.players.find(p => p.user_id === D.user.id) || null;
  D.club = Object.fromEntries((R.cs || []).map(r => [r.key, r.value]));
  D.notifs = R.nf || [];
  const annIds = new Set(D.ann.map(a => a.id));
  D.acom = (R.ac || []).filter(c => annIds.has(c.ann_id)); D.ahearts = (R.ah || []).filter(h => annIds.has(h.ann_id));
  D.locs = R.lc || []; D.lreq = R.lr || [];
  D.preorders = R.pos || []; const pids = new Set(D.preorders.map(x => x.id)); D.orders = (R.ords || []).filter(o => pids.has(o.preorder_id));
  D.regs = R.rg || [];
  D.paid = new Set(); D.claims = []; D.allClaims = []; D.myClaim = null;
  if (D.session) {
    const ids = new Set(D.open.length ? D.open.map(x => x.id) : [D.session.id]);
    (R.pd || []).filter(r => r.session_id === D.session.id).forEach(r => D.paid.add(r.player_id));
    D.allClaims = (R.cl || []).filter(c => ids.has(c.session_id));
    D.claims = D.allClaims.filter(c => c.session_id === D.session.id);
    D.claims.filter(c => c.status === 'confirmed').forEach(c => D.paid.add(c.player_id));
    D.myClaim = myClaimFor(D.session.id);
  }
  if (D.admin) {
    D.owner = !!R.own; D.admins = (R.adm || []).map(r => r.user_id);
    D.emails = Object.fromEntries((R.em || []).map(r => [r.user_id, r]));
  }
  ['qr_gcash', 'qr_maya', 'qr_maribank'].forEach(k => { if (D.club[k] && !preQR[k + D.club[k]]) { const im = new Image(); im.src = D.club[k]; preQR[k + D.club[k]] = im; } });
  // Admin previewing the app as a member: hide every admin control
  D.realAdmin = !!R.ad;
  if (D.realAdmin && U.asMember) { D.admin = false; D.owner = false; }
}
// Signed links for private photos (payment proofs, comment media): one parallel round
async function signUrls() {
  const jobs = [];
  const need = (D.acom || []).filter(c => c.media_path && !D.cUrl[c.media_path]).map(c => c.media_path);
  if (need.length) jobs.push(sb.storage.from('comments').createSignedUrls(need, 60 * 60 * 6).then(({ data }) => (data || []).forEach((x, i) => { if (x.signedUrl) D.cUrl[need[i]] = x.signedUrl; })));
  if (D.realAdmin) {
    const pend = [...(D.orders || []), ...(D.regs || []), ...(D.allClaims || [])].filter(o => o.status === 'pending' && o.proof_path && !D.proofUrl[o.id]);
    if (pend.length) jobs.push(sb.storage.from('proofs').createSignedUrls(pend.map(o => o.proof_path), 3600).then(({ data }) => (data || []).forEach((x, i) => { if (x.signedUrl) D.proofUrl[pend[i].id] = x.signedUrl; })));
  }
  await Promise.all(jobs);
}
const CKEY = () => 'iopc-cache-' + (D.user?.id || '');
function saveCache(R) { try { localStorage.setItem(CKEY(), JSON.stringify({ t: Date.now(), R })); } catch (e) { try { localStorage.removeItem(CKEY()); } catch (_) {} } }
function readCache() { try { const c = JSON.parse(localStorage.getItem(CKEY()) || 'null'); return c && Date.now() - c.t < 14 * 864e5 ? c.R : null; } catch (e) { return null; } }
async function loadAll() {
  const R = await fetchAll();
  applyData(R);
  // level follows the rating: tell the player when their games move them to a new level
  if (D.me && D.me.rating0 != null) { try { const lv = lvlOf(ratings()[D.me.id]?.r ?? +D.me.rating0), was = localStorage.getItem('iopc-lvl'); if (was && was !== lv) { const up = LEVELS.findIndex(l => l[1] === lv) > LEVELS.findIndex(l => l[1] === was); setTimeout(() => toast(up ? `🎉 You moved up to ${lv}!` : `Your level is now ${lv}`, false), 600); } localStorage.setItem('iopc-lvl', lv); } catch {} }
  saveCache(R);
  await signUrls();
}
let reloadT = null;
function scheduleReload() { clearTimeout(reloadT); reloadT = setTimeout(async () => { if (MQn) return scheduleReload(); try { await loadAll(); await autoFill(); if (!U.sheet) update(false); else if (U.sheet.k === 'ann') { const nC = (D.acom || []).filter(c => c.ann_id === U.sheet.id && c.user_id !== D.user.id).length; if (U.sheet.seen !== undefined && nC > U.sheet.seen) play('ping'); U.sheet.seen = nC; const ta = $('#acTxt'); U.sheet.draft = ta ? ta.value : U.sheet.draft; const f = document.activeElement === ta; sheetRerender(); if (f) $('#acTxt')?.focus(); } } catch (e) { console.error(e); } }, 150); }
// When someone joins by QR, the server adds them to the queue. An admin's app then puts them on any empty court.
let filling = false;
async function autoFill() {
  if (!D.admin || !live() || filling || !started(D.session)) return;
  const st = structuredClone(D.session.state); fill(st, ratings());
  const same = JSON.stringify(st.courts) === JSON.stringify(D.session.state.courts);
  const nextSame = JSON.stringify(st.next || []) === JSON.stringify(D.session.state.next || []);
  if (same && (nextSame || (D.session.state.next || []).length)) return;
  filling = true; try { await mutate(s => fill(s, ratings())); } finally { filling = false; }
}

// ---------- helpers ----------
const AVC = ['#023020', '#0b5136', '#1f7a52', '#2f5d48', '#3b6e3a', '#14432f'];
function av(id, sz, ring) {
  const p = P(id), st = `width:${sz}px;height:${sz}px${ring ? ';' + ring : ''}`;
  if (p.photo_url) return `<img class="av" src="${esc(p.photo_url)}" width="${sz}" height="${sz}" alt="" style="${st}" crossorigin="anonymous">`;
  const ini = p.name.replace(/[^\p{L} ]/gu, '').split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  let h = 0; for (const c of p.name) h = (h * 31 + c.charCodeAt(0)) % 997;
  return `<span class="av" style="${st};font-size:${Math.round(sz * .38)}px;background:${AVC[h % AVC.length]}">${esc(ini)}</span>`;
}
const cnt = (n, suf = '') => `<span data-count="${n}" data-suf="${suf}">${n}${suf}</span>`;
const isMe = id => D.me && id === D.me.id;
const nm = id => `${esc(P(id).name)}${isMe(id) ? ' (you)' : ''}`;
function ratings() { const st = replay(D.players, RG()); st.__hist = history(sessGames()); st.__g = Object.fromEntries(D.players.filter(p => p.gender).map(p => [p.id, p.gender])); return st; }
function fmtDate(iso, opt) { return new Date(iso).toLocaleString('en-PH', { ...opt, timeZone: TZ }); }
const mapUrl = v => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v);
const PIN = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
const locOf = n => n ? (D.locs || []).find(l => l.name.trim().toLowerCase() === String(n).trim().toLowerCase()) : null;
const MAPRX = /^https:\/\/(maps\.app\.goo\.gl\/|goo\.gl\/maps\/|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+\/)/i;
const evTime = e => { if (!e.start_time) return ''; const f = t => fmtDate(pht(e.starts_on, t.slice(0, 5)), { hour: 'numeric', minute: '2-digit' }); return f(e.start_time) + (e.end_time ? ' – ' + f(e.end_time) : ''); };
const CLOCK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
const DIVS = ['Novice Doubles', 'Intermediate Doubles', 'Advanced Doubles', 'Mixed Doubles', 'Men’s Doubles', 'Women’s Doubles', 'Open Doubles', 'Singles'];
const locPhoto = n => locOf(n)?.photo || null;
const locLink = v => v ? `<a class="loc tap" href="${esc(locOf(v)?.map_url || mapUrl(v))}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${PIN}<span>${esc(v)}</span></a>` : '';
function sessWhen(s) {
  const d = fmtDate(s.starts_at, { weekday: 'short', month: 'short', day: 'numeric' });
  const t = fmtDate(s.starts_at, { hour: 'numeric', minute: '2-digit' });
  const e = s.ends_at ? ' – ' + fmtDate(s.ends_at, { hour: 'numeric', minute: '2-digit' }) : '';
  return `${d} · ${t}${e}`;
}
function myPos() {
  if (!live() || !D.me) return null;
  const S = D.session.state, me = D.me.id;
  if (!S.checked.includes(me)) return null;
  if (!started(D.session)) return { n: '✓', t: 'You’re in. Check in when you arrive' };
  if (!hereSet(S).has(me)) return { n: '📍', t: 'Tap “I’m here” when you arrive', checkin: true };
  const ci = S.courts.findIndex(c => c && [...c.a, ...c.b].includes(me));
  if (ci >= 0) return { n: CN(ci), t: `You’re on ${CN(ci)} now` };
  const qi = S.q.findIndex(e => e.id === me);
  return qi >= 0 ? { n: '#' + (qi + 1), t: `You’re #${qi + 1} in the queue` } : { n: 'In', t: 'You’re checked in' };
}
const courtArt = `<svg class="court" viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true" style="color:var(--acc)"><g transform="rotate(-18 100 70)" opacity=".8"><rect x="30" y="20" width="140" height="100" rx="3"/><path d="M30 70h48M122 70h48M78 20v100M122 20v100"/><path d="M100 14v112" stroke-width="3"/></g><circle cx="150" cy="40" r="9" fill="#C8E62B" stroke="none"/><g fill="#023020" stroke="none"><circle cx="147" cy="37" r="1.4"/><circle cx="153" cy="39" r="1.4"/><circle cx="149" cy="43" r="1.4"/></g></svg>`;

// Long names on the big cards shrink until they fit on two lines (never smaller than 18px, then "…")
function fitHeads(root) {
  if (headRO && root.id === 'view') root.querySelectorAll('.hero, .awsc').forEach(c => { if (!c._ro) { c._ro = 1; headRO.observe(c); } });
  root.querySelectorAll('.hero h2, .awst').forEach(h => {
    h.style.fontSize = ''; h.classList.remove('clamp2');
    let fs = parseFloat(getComputedStyle(h).fontSize); const lh = () => parseFloat(getComputedStyle(h).lineHeight) || fs * 1.15;
    while (fs > 18 && h.scrollHeight > lh() * 2 + 2) { fs -= 1; h.style.fontSize = fs + 'px'; }
    if (h.scrollHeight > lh() * 2 + 2) h.classList.add('clamp2');
  });
}
const refit = () => { const v = document.getElementById('view'); if (v) fitHeads(v); };
addEventListener('resize', refit);
// the heading font can finish loading after the first measure: measure again then, and when a card changes width
document.fonts?.ready.then(refit); document.fonts?.addEventListener?.('loadingdone', refit);
const headRO = typeof ResizeObserver === 'function' ? new ResizeObserver(es => es.forEach(e => { const h = e.target.querySelector('h2, .awst'); if (h && h.dataset.w !== String(Math.round(e.contentRect.width))) { h.dataset.w = Math.round(e.contentRect.width); fitHeads(e.target); } })) : null;
// ---------- screens ----------
// The earliest upcoming item gets the big card: an open play (always, once it has started) or an event
const evStart = e => pht(e.starts_on, (e.start_time || '00:00').slice(0, 5)).getTime();
const evEnd = e => e.end_time ? (() => { let t = pht(e.starts_on, e.end_time.slice(0, 5)).getTime(); if (e.start_time && e.end_time <= e.start_time) t += 864e5; return t; })() : pht(e.starts_on, '23:59').getTime();
function heroEvent() {
  const evs = (D.events || []).filter(e => evEnd(e) > Date.now()).sort((a, b) => evStart(a) - evStart(b)), e = evs[0];
  if (!e) return null;
  if (live() && (started(D.session) || new Date(D.session.starts_at).getTime() <= evStart(e))) return null;
  return e;
}
function eventHero(e) {
  const ph = locPhoto(e.location) || D.club.court_photo, today = isToday(new Date(evStart(e)).toISOString()), r = myReg(e.id);
  const regOpen = e.reg_type !== 'none' && evOpen(e);
  return `<section class="hero glass ${ph ? 'photo' : ''} evhero">${ph ? `<div class="hbg" style="background-image:url('${esc(ph)}')"></div>` : courtArt}<span class="hnext"><i class="stag ev">Event</i>${today ? 'Today' : 'Next · ' + fmtDate(pht(e.starts_on), { weekday: 'long', month: 'short', day: 'numeric' })}</span><h2>${esc(e.name)}</h2>
    <div class="hloc">${e.start_time ? `<span class="htime">${CLOCK}${evTime(e)}</span>` : ''}${e.location ? `<span class="loc">${PIN}${esc(e.location)}</span>` : ''}</div>
    <div class="meta">${e.fee ? `${peso(e.fee)} per ${e.fee_per === 'player' ? 'player' : 'pair'}` : 'Free'}${(e.divisions || []).length ? ` · ${e.divisions.map(d => esc(d.name)).join(', ')}` : ''}</div>
    <button class="hshare tap" data-a="invite" data-v="e:${e.id}" aria-label="Share invite image"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg></button><button class="play tap" aria-label="See event" data-a="sheet" data-v="ev:${e.id}">${ic(I.arrow).replace('<svg', '<svg width="24" height="24"')}</button></section>${D.admin ? regPendBox(e.id) : ''}
    ${r ? `<div class="goal"><div class="ic">${ic(I.check).replace('<svg', '<svg width="22" height="22"')}</div><div style="flex:1"><b>${r.status === 'confirmed' ? 'You’re registered' : 'Registration pending'}</b><span>${r.status === 'confirmed' ? 'See you there!' : 'We’re checking your payment.'}</span></div></div>`
      : regOpen && D.me ? `<button class="paycta tap" data-a="sheet" data-v="ev:${e.id}"><span class="ic">${ic(I.trophy)}</span><span class="tx"><b>Register${e.fee ? ' · ' + peso(regAmount(e)) : ''}</b><span>Tap to see the details and sign up</span></span>${ic(I.arrow).replace('<svg', '<svg width="20" height="20"')}</button>` : ''}`;
}
// Everything the invite poster shows, for an open play (s:id) or an event (e:id)
function inviteData(v) {
  const [k, id] = [v.slice(0, 1), v.slice(2)], url = location.origin.replace(/^https?:\/\//, '');
  const when = d => { const date = cardDay(d), [num, mon] = date.split(' '); return { date, num, mon, day: fmtDate(d, { weekday: 'short' }).slice(0, 3).toUpperCase() }; };
  if (k === 's') {
    const s = D.session; if (!s || s.id !== id) return null;
    const left = Math.max(0, s.cap - (s.state?.checked || []).length), hot = left <= s.cap / 2,
      open = !s.cap ? '' : !left ? 'Fully booked' : hot ? `${left} of ${s.cap} slots left` : `${s.cap} slots`; // same count as Home; what is left shows once half or fewer are open
    return { title: s.title || 'Open play', url, open, hot, cta: s.cap && !left ? 'See you on court' : 'Save your spot', ...when(s.starts_at),
      time: fmtDate(s.starts_at, { hour: 'numeric', minute: '2-digit' }) + (s.ends_at ? ' – ' + fmtDate(s.ends_at, { hour: 'numeric', minute: '2-digit' }) : ''),
      venue: s.venue || '', photo: locPhoto(s.venue) || D.club.court_photo,
      price: [s.fee ? peso(s.fee) + ' per player' : 'Free entry', open].filter(Boolean).join(' | ') };
  }
  const e = (D.events || []).find(x => String(x.id) === id); if (!e) return null;
  const dv = (e.divisions || []).length;
  return { title: e.name, url, cta: e.reg_type !== 'none' ? 'Register now' : 'See the details', ...when(pht(e.starts_on)), time: evTime(e), venue: e.location || '',
    photo: locPhoto(e.location) || D.club.court_photo,
    price: [e.fee ? peso(e.fee) + ' per ' + (e.fee_per === 'player' ? 'player' : 'pair') : 'Free entry', dv ? dv + (dv === 1 ? ' division' : ' divisions') : ''].filter(Boolean).join(' | ') };
}
// Banner stays put while the page slides up over it (header height kept in --hdr; video dims as it gets covered)
(() => {
  const hdr = () => { const h = document.querySelector('header'); if (h) document.documentElement.style.setProperty('--hdr', h.offsetHeight + 'px'); };
  addEventListener('resize', hdr); setTimeout(hdr, 0); setTimeout(hdr, 800);
  let raf = 0;
  addEventListener('scroll', () => {
    if (raf || !HOMEV || !HOMEV.isConnected) return;
    raf = requestAnimationFrame(() => { raf = 0; bannerClip(); });
  }, { passive: true });
  addEventListener('resize', () => bannerClip());
  addEventListener('pageshow', () => bannerClip()); document.addEventListener('visibilitychange', () => { if (!document.hidden) bannerClip(); });
})();
// The page in front is see-through (so the usual background shows), so the video is cut off along the page's
// top edge instead, in a straight line.
function bannerClip() {
  if (!HOMEV || !HOMEV.isConnected) return;
  // fade/dim follows how far the page has scrolled; worked out fresh every time so it can't get stuck after a tab change
  HOMEV.style.setProperty('--hk', RM ? '0' : Math.min(1, Math.max(0, scrollY / (HOMEV.offsetHeight || 1))).toFixed(3));
  const cv = HOMEV.parentElement && HOMEV.parentElement.querySelector('.hcover'); if (!cv) return;
  const r = HOMEV.getBoundingClientRect();
  const b = Math.max(0, Math.min(r.height, cv.getBoundingClientRect().top - r.top));
  HOMEV.style.clipPath = `inset(0 0 ${(r.height - b).toFixed(1)}px 0)`;
  HOMEV.style.visibility = b < 1 ? 'hidden' : '';
}
// Home banner: a looping b-roll video (16:9) with the club tagline. Built once and kept between screen refreshes so it never restarts.
const HERO_VIDEO = '/media/hero.mp4', HERO_POSTER = '/media/hero.jpg';
let HOMEV = null;
function homeBanner() {
  if (!HOMEV) {
    HOMEV = document.createElement('section'); HOMEV.className = 'hvid';
    const slow = RM || (navigator.connection && navigator.connection.saveData);
    HOMEV.innerHTML = `<div class="hvp"></div>${HERO_VIDEO && !slow ? `<video muted playsinline loop autoplay preload="auto" disablepictureinpicture aria-hidden="true" src="${HERO_VIDEO}"></video>` : ''}<i class="hvf"></i>
      <img class="hvtag" src="/media/tagline.png" alt="Est. 2026 · Compete &amp; Connect" draggable="false">`;
    const vd = HOMEV.querySelector('video'); if (vd) { vd.addEventListener('playing', () => HOMEV.classList.add('on')); vd.play?.().catch(() => { }); }
  }
  const ph = HERO_POSTER || (D.club && D.club.court_photo), p = HOMEV.querySelector('.hvp');
  if (ph && p.dataset.src !== ph) { p.dataset.src = ph; p.style.backgroundImage = `url('${ph}')`; }
  return HOMEV;
}
function home() {
  const s = D.session, me = myPos(), hev = heroEvent();
  let hero;
  if (hev) hero = eventHero(hev);
  else if (live()) {
    const S = s.state, n = S.checked.length;
    const ph = locPhoto(s.venue) || D.club.court_photo;
    hero = `<section class="hero glass ${ph ? 'photo' : ''}">${ph ? `<div class="hbg" style="background-image:url('${esc(ph)}')"></div>` : courtArt}${isToday(s.starts_at) ? '<span class="mk m-ton script" role="img" aria-label="Tonight"></span>' : `<span class="hnext">Next · ${fmtDate(s.starts_at, { weekday: 'long', month: 'short', day: 'numeric' })}</span>`}<h2>${esc(s.title)}</h2><div class="hloc"><span class="htime"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${fmtDate(s.starts_at, { hour: 'numeric', minute: '2-digit' })}${s.ends_at ? ' – ' + fmtDate(s.ends_at, { hour: 'numeric', minute: '2-digit' }) : ''}</span>${s.venue ? locLink(s.venue) : ''}</div><div class="meta">${S.nc} court${S.nc === 1 ? '' : 's'} · ${MODES[S.mode][0]} games</div>
    ${D.admin ? `<button class="hshare hedit tap" data-a="sheet" data-v="newSession:${s.id}" aria-label="Edit open play">${PEN.replace(/width="15" height="15"/, 'width="18" height="18"')}</button>` : ''}<button class="hshare tap" data-a="invite" data-v="s:${s.id}" aria-label="Share invite image"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg></button><button class="play tap" aria-label="See courts" data-a="tab" data-v="courts">${ic(I.arrow).replace('<svg', '<svg width="24" height="24"')}</button></section>${pendBox(claimsFor(s.id), true)}
    <div class="grid2">
     <div class="tile glass tap" data-a="sheet" data-v="roster:${s.id}" role="button" aria-label="See who joined"><div class="lab">${ic(I.users)}Slots filled<span class="see">See all ›</span></div><b>${cnt(n)}<small> / ${s.cap}</small></b><div class="pbar"><i style="width:${Math.min(100, n / s.cap * 100)}%"></i></div></div>
     <div class="tile glass"><div class="lab">${ic(I.cash)}Fee</div><b>₱${cnt(s.fee)}</b><span class="s">per player</span></div>
     <div class="tile glass"><div class="lab">${ic(I.court)}Courts</div><b>${cnt(S.nc)}<small> live</small></b></div>
     <div class="tile glass"><div class="lab">${ic(I.spot)}Your spot</div><b>${me ? esc(me.n) : '—'}</b><span class="s">${me ? (me.checkin ? 'not checked in' : started(s) ? 'checked in' : 'joined') : 'not joined yet'}</span></div>
    </div>
    ${me ? `<div class="goal"><div class="ic">${ic(I.check).replace('<svg', '<svg width="22" height="22"')}</div><div style="flex:1"><b>You’re in</b><span>${me.t}${owes(s.id, D.me.id) ? `. Bring ${peso(owes(s.id, D.me.id).amount)} to pay at the venue` : ''}</span></div>${me.checkin ? '<button class="btn sm tap" data-a="selfIn">I’m here</button>' : ''}</div>${guestStrip(s)}`
      : s.fee > 0 && D.me && D.club.pay_mode !== 'paymongo' && payAvail().length ? manualPayCard(s)
      : s.fee > 0 && D.me && D.club.pay_mode === 'paymongo' ? `<button class="paycta tap" data-a="pay"><span class="ic">${ic(I.qr)}</span><span class="tx"><b>Pay ${peso(s.fee)} to join</b><span>Scan with GCash, Maya or any bank app</span></span>${ic(I.arrow).replace('<svg', '<svg width="20" height="20"')}</button><p class="sub" style="text-align:center;margin:10px 0 0">Or pay at the desk and an admin will check you in.</p>`
      : `<div class="item glass"><div class="ic">${ic(I.cash)}</div><div class="tx"><b>${s.fee > 0 ? 'Pay ' + peso(s.fee) + ' at the desk to join' : 'Free to join'}</b><span>An admin will check you in.</span></div></div>`}`;
  } else {
    hero = `<div class="empty glass">${ic(I.cal).replace('<svg', '<svg width="34" height="34"')}<h2 style="margin:8px 0 4px;color:var(--ink)">No open play or event scheduled</h2><p style="margin:0">Check back soon for the next one.</p></div>`;
  }
  const shownS = new Set([D.session?.id, ...(D.upcoming || []).map(x => x.id)]);
  const pend = D.admin ? (D.allClaims || []).filter(c => c.status === 'pending' && !shownS.has(c.session_id)) : [];
  const approvals = pend.length ? `<div class="shead" id="approvals"><h2>Approve payments</h2><span>${pend.length} waiting · oldest first</span></div>
  <div class="list">${pend.map(c => `<div class="claim glass">${D.proofUrl[c.id] ? `<button class="pthumb tap" data-a="proof" data-v="${c.id}" aria-label="View screenshot"><img src="${D.proofUrl[c.id]}" alt=""></button>` : `<span class="pthumb"></span>`}
    <div class="tx"><b>${esc(P(c.player_id).name)}</b><span>${peso(c.amount)} · ${payName(c.method)} · ${fmtDate(c.created_at, { hour: 'numeric', minute: '2-digit' })}${c.session_id !== D.session?.id && sessById(c.session_id) ? ` · for ${fmtDate(sessById(c.session_id).starts_at, { month: 'short', day: 'numeric' })}` : ''}</span>${refLine(c)}</div>
    <div class="cbtns">${okBtn(c)}${noBtn(c)}</div></div>`).join('')}</div>` : '';
  const lrq = D.admin ? (D.lreq || []).filter(r => r.status === 'pending').reverse() : [];
  const lreqs = lrq.length ? `<div class="shead" id="lvlreqs"><h2>Level requests</h2><span>${lrq.length} waiting</span></div>
  <div class="list">${lrq.map(r => { const L = LEVELS.find(l => l[0] === r.level), st = ratings(), cur = lvlOf(st[r.player_id]?.r ?? +(P(r.player_id).rating0 ?? 3.2)); return `<div class="claim glass">${av(r.player_id, 40)}
    <div class="tx"><b>${esc(P(r.player_id).name)}</b><span>${cur} → <b style="color:var(--ink)">${L[1]}</b> · ${fmtDate(r.created_at, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>${r.note ? `<span class="lrnote">“${esc(r.note)}”</span>` : ''}</div>
    <div class="cbtns"><button class="btn sm tap" data-a="lrOk" data-v="${r.id}">Approve</button><button class="btn sm ghost tap" data-a="lrNo" data-v="${r.id}">Decline</button></div></div>`; }).join('')}</div>` : '';
  return `<div id="homeVid" class="hvslot"></div><div class="hcover">
  <div class="trow htrow"><h1 class="title"${live() ? ' style="margin-bottom:16px"' : ''}>Let’s <span class="ser">Play</span></h1>${D.admin ? '<button class="btn hcreate tap" data-a="sheet" data-v="create"><span class="plus">+</span>Create</button>' : ''}</div>
  ${live() ? '' : '<p class="sub">Inside Out Pickle Club</p>'}
  ${homeWide(hero, approvals + lreqs, WIDE.matches)}</div>`;
}
// Tablet and computer: open play + schedule on the left, updates + pre-orders on the right
function homeWide(hero, approvals, wide) {
  const s = D.session, h = annHot(), r = D.ann.filter(a => !h.includes(a)), sh = U.more.ann ? r : r.slice(0, 3);
  const updates = D.ann.length || D.admin ? `<div class="shead first"><h2>Updates</h2>${D.ann.length ? `<span>${D.ann.length} posted</span>` : ''}</div>
    ${h.length ? `<div class="list hot">${h.map(annCard).join('')}</div>` : ''}
    ${r.length ? `<div class="list" ${h.length ? 'style="margin-top:12px"' : ''}>${sh.map(annCard).join('')}</div>${moreBtn('ann', r.length, 3)}` : h.length ? '' : '<p class="sub">No updates yet. Post one from Create when there’s news.</p>'}` : '';
  const right = `${updates}${preorderCards()}`;
  const left = `${hero}
    ${scheduleHTML()}${approvals}`;
  if (!wide) return `<div class="homephone">${left}${right}</div>`; // phone: card, schedule, updates, pre-orders
  return right.trim() ? `<div class="cols homew"><div class="c1">${left}</div><div class="c2">${right}</div></div>` : `<div class="homeone">${left}</div>`;
}

const clock = ms => { const t = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, x = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>';
const LOCK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const lockMate = id => { const l = (D.session?.state?.locks || []).find(x => x.includes(id)); return l ? l.find(x => x !== id) : null; };
const isLocked = (x, y) => !!x && !!y && lockMate(x) === y;
const PBI = (n = 24) => `<svg class="pbi" viewBox="0 0 24 24" width="${n}" height="${n}" aria-hidden="true"><g transform="rotate(32 9 12)"><path d="M3.6 4.4C3.6 2.3 5.2 1.2 9 1.2s5.4 1.1 5.4 3.2v8.2c0 2.1-1.8 3.4-5.4 3.4s-5.4-1.3-5.4-3.4z" fill="currentColor"/><path d="M5 4.6C5 3.2 6.2 2.5 9 2.5s4 .7 4 2.1v7.9c0 1.4-1.4 2.3-4 2.3s-4-.9-4-2.3z" fill="none" stroke="rgba(0,0,0,.28)" stroke-width=".7"/><rect x="7" y="15.2" width="4" height="1.6" rx=".6" fill="currentColor"/><rect x="7.6" y="15.4" width="2.8" height="7" rx="1.2" fill="currentColor"/><path d="M7.6 17.6h2.8M7.6 19.6h2.8" stroke="rgba(0,0,0,.35)" stroke-width=".8"/></g><circle cx="19" cy="5.2" r="3.6" fill="#d4ec3a" stroke="#1a2a00" stroke-width="1"/><g fill="#1a2a00" opacity=".6"><circle cx="17.7" cy="4.2" r=".62"/><circle cx="20.2" cy="4.4" r=".62"/><circle cx="19" cy="6.1" r=".62"/><circle cx="17.9" cy="6.9" r=".5"/><circle cx="20.4" cy="6.6" r=".5"/></g></svg>`;
const CN = i => (String(D.session?.state?.cnames?.[i] ?? '').trim()) || 'Court ' + (i + 1);
const since = iso => iso ? clock(Date.now() - Date.parse(iso)) : '';
const BELL = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/></svg>';
const PEN = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
const REB = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg>';
function courts() {
  if (!live()) { const L = D.lastClosed, g = L ? D.games.filter(x => x.session_id === L.id).length : 0, today = L && (isToday(L.starts_at) || Date.now() - Date.parse(L.starts_at) < 20 * 3600e3);
    return `<h1 class="title">Live <span class="ser">Courts</span></h1><p class="sub">No open play right now</p>${today && g ? `<div class="ended glass"><div class="wrapic">🏆</div><b>${esc(L.title || 'Open play')} has ended</b><span>${g} game${g === 1 ? '' : 's'} played. Thanks for coming!</span><button class="btn wide tap" data-a="seeAwards">See tonight’s awards</button></div>` : '<div class="empty glass">Courts and the queue show up here when an admin starts a session.</div>'}`; }
  if (!started(D.session)) return lobbyHTML();
  const S = D.session.state, st = ratings(), A = D.admin, H = st.__hist, G = sessGames();
  const gp = {}; G.forEach(g => [...g.team_a, ...g.team_b].forEach(id => (gp[id] = (gp[id] || 0) + 1)));
  const rt = id => st[id]?.r ?? +(P(id).rating0 ?? 3.2), lv = id => lvlOf(rt(id));
  const onC = S.courts.reduce((n, c) => n + (c ? [...c.a, ...c.b].filter(Boolean).length : 0), 0), sitting = hereSet(S).size - S.q.length - onC;
  const next = S.next || [], inNext = new Set(next.flatMap(m => [...m.a, ...m.b]));
  const seg = A ? (U.cseg || 'live') : 'live';
  // ---- compact team row: overlapping faces + names ----
  const first = id => esc(P(id).name.split(' ')[0]) + (isMe(id) ? ' (you)' : '');
  const teamRow = (ids, where, k, win) => `<div class="ct t${k}"><span class="avs">${ids.map(id => id ? av(id, 30) : '<span class="avx"></span>').join('')}</span>
    <span class="tn">${ids.map(id => id ? (A ? `<button class="nmb tap ${isMe(id) ? 'me' : ''}" data-a="sheet" data-v="pmove:${where}:${id}">${first(id)}</button>` : `<b class="${isMe(id) ? 'me' : ''}">${first(id)}</b>`) : '<i class="open">Open spot</i>').join('<span class="amp">&amp;</span>')}
    <small>${ids.filter(Boolean).map(id => `${lv(id).replace('Intermediate', 'Interm')} ${rt(id).toFixed(1)}`).join(' · ')}</small></span>${win ? `<button class="twin tap" data-a="winOpen" data-v="${win}" aria-label="This team won">${ic(I.trophy).replace('<svg', '<svg width="15" height="15"')}Won</button>` : ''}</div>`;
  const nmA = (id, where) => A ? `<button class="nmb tap ${isMe(id) ? 'me' : ''}" data-a="sheet" data-v="pmove:${where}:${id}">${first(id)}</button>` : `<b class="${isMe(id) ? 'me' : ''}">${first(id)}</b>`;
  const teamCol = (ids, k, where, win) => `<div class="ctc t${k}"><span class="avs">${ids.map(id => id ? av(id, 40) : '<span class="avx"></span>').join('')}</span>
    <div class="tpl"><div class="tnm">${ids.map(id => id ? nmA(id, where) : '<i class="open">Open spot</i>').join('<span class="amp">&amp;</span>')}</div><small>${isLocked(ids[0], ids[1]) ? `<i class="lk">${LOCK} Locked pair</i>` : ''}${ids.filter(Boolean).map(id => `${lv(id).replace('Intermediate', 'Interm')} ${rt(id).toFixed(1)}`).join(' · ')}</small></div>${win ? `<button class="twin tap" data-a="winOpen" data-v="${win}" aria-label="This team won">${ic(I.trophy).replace('<svg', '<svg width="15" height="15"')}Won</button>` : ''}</div>`;
  const board = (m, where, wa, wb) => `<div class="vsrow">${teamCol(m.a, 1, where, wa)}<div class="vsm"><span>vs</span></div>${teamCol(m.b, 2, where, wb)}</div>`;
  const note = (m, up) => { if ([...m.a, ...m.b].some(x => !x)) return ''; const n = repeatNote(m, H, id => P(id).name.split(' ')[0], isLocked); return n ? `<div class="rnote"><b>!</b>${esc(n)}${up && n.startsWith('Same four') && D.session.state.q.length > 4 ? '. We’ll mix in a new player when a court frees up.' : ''}</div>` : ''; };
  // ---- edit mode slots ----
  const slot = (ci, t, pos, id) => id ? `<div class="slot">${av(id, 30)}<span class="sltx"><b>${esc(P(id).name)}</b><small>${lv(id)} · ${rt(id).toFixed(1)}</small></span><button class="x tap" data-a="cRemove" data-v="${ci}:${t}:${pos}" aria-label="Take ${esc(P(id).name)} off the court">×</button></div>`
    : `<button class="slot add tap" data-a="sheet" data-v="cslot:${ci}:${t}:${pos}"><span class="plus">+</span><span class="sltx"><b>Add player</b><small>Pick or auto-fill</small></span></button>`;
  const courtCard = (c, i) => {
    if (!c) return `<article class="court glass empty"><div class="hd"><h3 style="color:var(--ink)">${esc(CN(i))}</h3>${A && S.nc > 1 ? `<button class="cx tap" data-a="cDel" data-v="${i}" aria-label="Remove this court">×</button>` : ''}</div>${S.mode === 'courts' && (S.cl?.[i] || []).length ? `<span class="clvtag">${esc(S.cl[i].join(' · '))}</span>` : ''}Waiting for 4 ${S.mode === 'courts' && (S.cl?.[i] || []).length ? S.cl[i].join(' or ') + ' ' : ''}players in the queue.</article>`;
    const full = [...c.a, ...c.b].every(Boolean), ed = A && U.cedit === i, rdy = !c.t0;
    return `<article class="court glass cc ${U.flash === i ? 'flash' : ''} ${ed ? 'editing' : ''} ${rdy ? 'ready' : ''}"><div class="hd"><h3>${esc(CN(i))}${S.mode === 'courts' && (S.cl?.[i] || []).length ? `<small class="clvh">${esc(S.cl[i].map(l => l === 'Intermediate' ? 'Interm' : l).join(' · '))}</small>` : ''}</h3>${rdy ? '<span class="pill rdy">Ready</span>' : `<span class="pill livep"><i></i>Live<span class="ctime" data-t0="${c.t0}">${since(c.t0)}</span></span>`}${S.mode === 'king' && c.streak ? `<span class="pill ok">${c.streak} win streak</span>` : ''}
      ${A ? `${ed ? '' : `<button class="cx tap" data-a="callCourt" data-v="${i}" aria-label="Call players to ${CN(i)}">${BELL}</button>`}<button class="cx tap ${ed ? 'on' : ''}" data-a="cEdit" data-v="${i}" aria-label="${ed ? 'Done editing' : 'Edit players'}">${ed ? '✓' : PEN}</button>${ed || S.nc < 2 ? '' : `<button class="cx tap" data-a="cDel" data-v="${i}" aria-label="Remove this court">×</button>`}` : ''}</div>
    ${ed ? `<label class="cnm"><span>Court name</span><input type="text" maxlength="24" placeholder="Court ${i + 1}" value="${esc(S.cnames?.[i] || '')}" data-c="cname" data-i="${i}" enterkeyhint="done"></label><div class="slots"><div class="sl t1"><span class="tl">Team 1</span>${c.a.map((id, p) => slot(i, 'a', p, id)).join('')}</div><div class="sl t2"><span class="tl">Team 2</span>${c.b.map((id, p) => slot(i, 'b', p, id)).join('')}</div></div>
      <div class="edbar">${full ? '' : `<button class="btn sm tap" data-a="cFill" data-v="${i}">Auto-fill open spots</button>`}<button class="btn sm ghost tap" data-a="cEdit" data-v="${i}">Done</button></div><button class="lnk tap cclr" data-a="cancelGame" data-v="${i}">Send all 4 back to the queue</button>`
      : `${board(c, 'c' + i, A && full && !rdy ? i + ':a' : '', A && full && !rdy ? i + ':b' : '')}${note(c)}
    ${rdy && full ? (A ? `<button class="btn wide tap startg" data-a="cStart" data-v="${i}">${PLAY} Start game</button><p class="rdyh">Timer starts when you tap Start. Use the pencil to swap players first.</p>` : `<div class="rnote rdyn"><b>▶</b>Head to the court. The game starts soon.</div>`) : ''}
    ${!full ? `<div class="rnote"><b>!</b>${A ? 'An open spot needs a player. Tap the pencil to add one.' : 'Waiting for one more player.'}</div>` : ''}`}</article>`;
  };
  const nslot = (i, t, pos, id) => `<button class="slot tap" data-a="sheet" data-v="nslot:${i}:${t}:${pos}">${av(id, 30)}<span class="sltx"><b>${esc(P(id).name)}</b><small>${lv(id)} · ${rt(id).toFixed(1)}</small></span><span class="swp">Swap</span></button>`;
  const nextCard = (m, i) => { const ed = A && U.nedit === i;
    return `<article class="court glass cc nextc ${ed ? 'editing' : ''}"><div class="hd"><h3>Up next ${i + 1}</h3>
      ${A ? `${ed ? '' : `<button class="cx tap" data-a="callNext" data-v="${i}" aria-label="Tell these players to get ready">${BELL}</button>`}<button class="cx tap ${ed ? 'on' : ''}" data-a="nEdit" data-v="${i}" aria-label="${ed ? 'Done editing' : 'Edit this match'}">${ed ? '✓' : PEN}</button>${ed ? '' : `<button class="cx tap" data-a="rebuild" data-v="${i}" aria-label="Reshuffle this match">${REB}</button>`}` : ''}</div>
    ${ed ? `<div class="slots"><div class="sl t1"><span class="tl">Team 1</span>${m.a.map((id, p) => nslot(i, 'a', p, id)).join('')}</div><div class="sl t2"><span class="tl">Team 2</span>${m.b.map((id, p) => nslot(i, 'b', p, id)).join('')}</div></div>
      <div class="edbar"><button class="btn sm ghost tap" data-a="nSwapTeams" data-v="${i}">Switch partners</button><button class="btn sm ghost tap" data-a="rebuild" data-v="${i}">${REB} Reshuffle</button></div><button class="btn wide tap" data-a="nEdit" data-v="${i}" style="margin-top:10px">Done</button>`
      : `${board(m, 'n' + i)}${note(m, true)}`}</article>`; };
  // ---- where am I ----
  const me = D.me?.id, avgLen = (() => { const L = G.filter(g => g.started_at).map(g => Date.parse(g.created_at) - Date.parse(g.started_at)).filter(x => x > 60e3 && x < 3600e3); return L.length ? L.reduce((a, b) => a + b, 0) / L.length : 12 * 60e3; })();
  const where = (() => {
    if (!me || !S.checked.includes(me)) return '';
    if (!hereSet(S).has(me)) return `<div class="whr up"><div class="wi">📍</div><div class="wtx"><b>You’re not checked in yet</b><span>Tap when you’re at the court to join the line.</span></div><button class="btn sm tap" data-a="selfIn">I’m here</button></div>`;
    const ci = S.courts.findIndex(c => c && [...c.a, ...c.b].includes(me));
    if (ci >= 0) { const c = S.courts[ci], mine = c.a.includes(me) ? c.a : c.b, opp = c.a.includes(me) ? c.b : c.a, pt = mine.find(x => x && x !== me);
      if (!c.t0) return `<div class="whr up"><div class="wi">🔔</div><div class="wtx"><b>You’re up on ${CN(ci)}!</b><span>Head to the court${pt ? ' with ' + esc(P(pt).name.split(' ')[0]) : ''}. The game starts soon.</span></div></div>`;
      return `<div class="whr on"><div class="wi">${PBI(26)}</div><div class="wtx"><b>You’re on ${CN(ci)}</b><span>${pt ? 'With ' + esc(P(pt).name.split(' ')[0]) + ' · ' : ''}vs ${opp.filter(Boolean).map(x => esc(P(x).name.split(' ')[0])).join(' & ') || '…'}</span></div>${c.t0 ? `<span class="wclk" data-t0="${c.t0}">${since(c.t0)}</span>` : ''}</div>`; }
    const ni = next.findIndex(m => [...m.a, ...m.b].includes(me));
    if (ni >= 0) return `<div class="whr up"><div class="wi">🔔</div><div class="wtx"><b>You’re up next${ni ? ' (match ' + (ni + 1) + ')' : ''}</b><span>Get ready, you’ll play when a court frees up.</span></div></div>`;
    const qi = S.q.findIndex(e => e.id === me);
    if (qi >= 0) { const rounds = Math.floor(qi / 4) + 1, mins = Math.max(2, Math.round(rounds * avgLen / 60e3 / Math.max(1, S.nc)));
      return `<div class="whr q"><div class="wi">⏳</div><div class="wtx"><b>You’re #${qi + 1} in line</b><span>About ${mins} min wait · we’ll call you when it’s your turn</span></div></div>`; }
    return `<div class="whr out"><div class="wi">☕</div><div class="wtx"><b>You’re sitting out</b><span>Jump back in whenever you’re ready.</span></div><button class="btn sm tap" data-a="rosBack" data-v="${me}">Back in line</button></div>`;
  })();
  const modeLine = `<div class="mline glass">${ic(MODE_IC[S.mode])}<span><b>${MODES[S.mode][0]} games</b><small>${MODES[S.mode][1]}</small></span>${A && seg === 'live' ? `<button class="lnk tap" data-a="cseg" data-v="settings">Change</button>` : ''}</div>`;
  const log = G.slice().reverse(), shown = U.more.log ? log : log.slice(0, 5);
  const logHTML = `<div class="shead"><h2>Match log</h2><span>${G.length} played${A ? ' · tap to fix' : ''}</span></div>
  <div class="list">${shown.map((g, j) => { const aw = g.score_a > g.score_b, W = aw ? g.team_a : g.team_b, L = aw ? g.team_b : g.team_a, n = G.length - j;
    return `<${A ? `button class="mlog glass tap" data-a="sheet" data-v="gedit:${g.id}"` : 'div class="mlog glass"'}><span class="n">#${n}</span><span class="cn">C${g.court}</span><span class="w">✓ ${W.map(id => esc(P(id).name)).join(' & ')}</span><span class="sc">${Math.max(g.score_a, g.score_b)}–${Math.min(g.score_a, g.score_b)}</span><span class="l">${L.map(id => esc(P(id).name)).join(' & ')}</span></${A ? 'button' : 'div'}>`; }).join('') || '<p class="sub">No games yet.</p>'}</div>${moreBtn('log', log.length, 5)}`;
  const queueHTML = `<div class="shead"><h2>Queue</h2><span>${S.q.length} waiting</span></div>
  <div class="list">${S.q.length ? S.q.map((e, i) => `<div class="qrow glass ${isMe(e.id) ? 'mine' : ''}"><span class="n">${i + 1}</span>${av(e.id, 34)}<div class="tx"><b>${nm(e.id)}</b><span>${lv(e.id)} · ${gp[e.id] || 0} game${gp[e.id] === 1 ? '' : 's'}${A && D.paid?.has(e.id) ? ` · <i class="paid">✓ Paid ${paidHow(e.id)}</i>` : ''}${e.since ? (() => { const w = Date.parse(D.session.starts_at) > Date.parse(e.since) ? D.session.starts_at : e.since; return Date.parse(w) < Date.now() ? ` · waiting <i class="wt" data-since="${w}">${since(w)}</i>` : ''; })() : ''}</span></div>${inNext.has(e.id) ? '<span class="pill">Up next</span>' : ''}${A ? `<button class="x tap" aria-label="Remove from queue" data-a="rm" data-v="${e.id}">×</button>` : ''}</div>`).join('') : '<p class="sub">Nobody is waiting.</p>'}</div>`;
  const waitHTML = (() => { const w = (D.allClaims || []).filter(c => c.session_id === D.session.id && (A ? c.status === 'pending' : waiting(c))); if (!w.length) return '';
    return A ? `<div style="margin-top:14px">${pendBox(w, true)}</div>` : `<div class="shead"><h2>Waitlist</h2><span>${w.length} paid · being checked</span></div><div class="list">${w.map(waitRow).join('')}</div>`; })();
  const liveHTML = `${where}${modeLine}
  <div class="shead"><h2>Courts</h2>${A && S.nc < 6 ? `<button class="btn sm ghost tap" data-a="nc" data-v="1">+ Add court</button>` : `<span>${S.nc} in use</span>`}</div>
  <div class="courts">${S.courts.map(courtCard).join('')}</div>
  ${A ? (() => { const r = S.courts.filter(c => c && !c.t0 && [...c.a, ...c.b].every(Boolean)).length; return r > 1 ? `<button class="btn wide tap startg" data-a="cStartAll" style="margin-top:12px">${PLAY} Start all ${r} ready courts</button>` : ''; })() : ''}
  ${next.length || A ? `<div class="shead"><h2>Up next</h2>${A ? `<button class="btn sm ghost tap" data-a="rebuild" data-v="all">${REB} Reshuffle</button>` : `<span>Next on court</span>`}</div>
  <div class="courts">${next.length ? next.map(nextCard).join('') : '<p class="sub">Needs 4 more players waiting.</p>'}</div>` : ''}
  ${waitHTML}${queueHTML}`;
  const demo = D.players.filter(p => p.demo && !S.checked.includes(p.id));
  const playersHTML = `${waitHTML}${(() => { const n = paidNotIn(D.session).length; return n ? `<button class="btn wide tap" data-a="ciPaid" data-v="${D.session.id}" style="margin-top:14px">✓ Check in all ${started(D.session) ? 'joined' : 'paid'} · ${n}</button>` : ''; })()}
  <div class="shead"><h2>Check in players</h2><span>Paid at the desk</span></div>
   <div class="settings glass" style="padding:12px 14px">
    <input class="search" type="search" placeholder="Search members" data-c="search" value="${esc(U.q || '')}">
    <div class="list cilist" id="ciList">${checkinList()}</div>
    <div class="set" style="margin-top:6px"><span class="ic">${ic(I.plus)}</span><label for="guest">Walk-in guest<small>No account needed. Pick their level so games stay balanced.</small></label></div>
    <div class="grow2 wrow"><input id="guest" type="text" maxlength="24" placeholder="Guest name"><select id="guestLvl" class="glvl" aria-label="Guest level">${LEVELS.map(([k, n]) => `<option value="${k}"${k === 'N' ? ' selected' : ''}>${n}</option>`).join('')}</select><button class="btn sm tap" data-a="addGuest">Add</button></div>
   </div>
   ${demo.length ? `<button class="btn ghost wide tap" data-a="demoIn" style="margin-top:10px">🧪 Check in ${demo.length} demo players</button>` : ''}
   <div class="shead"><h2>Partner locks</h2><span>Always on the same team</span></div>
   <div class="settings glass" style="padding:12px 14px">${(S.locks || []).length ? `<div class="lkl">${S.locks.map(([x, y], k) => `<div class="lkr">${av(x, 30)}${av(y, 30)}<b>${esc(P(x).name.split(' ')[0])} &amp; ${esc(P(y).name.split(' ')[0])}</b><button class="x tap" data-a="unlock" data-v="${k}" aria-label="Unlock this pair">×</button></div>`).join('')}</div>` : '<p class="sub" style="margin:0 0 8px">Couples or friends who came together? Lock them so they always play as a team.</p>'}
    <button class="btn ghost wide tap" data-a="sheet" data-v="lockPick">${LOCK} Lock a pair</button></div>
   ${queueHTML}`;
  const settingsHTML = `<div class="shead"><h2>Game mode</h2><span>How matches are made</span></div>
  <div class="modes2">${Object.entries(MODES).map(([k, m]) => `<button class="glass tap" aria-pressed="${S.mode === k}" data-a="mode" data-v="${k}">${ic(MODE_IC[k])}<span>${m[0]}</span></button>`).join('')}</div>
  <p class="mdesc">${MODES[S.mode][1]}</p>
  ${S.mode === 'mixed' ? (() => { const here = [...hereSet(S)].filter(id => D.pm[id]), m = here.filter(id => P(id).gender === 'm').length, f = here.filter(id => P(id).gender === 'f').length, un = here.filter(id => !P(id).gender);
    return `<div class="shead"><h2>Players for mixed</h2><span>${m} men · ${f} women</span></div><div class="settings glass" style="padding:12px 14px">
      <p class="sub" style="margin:0 0 8px">${m === f ? 'Even numbers, so every game can be mixed.' : `Uneven numbers. When a mixed game isn’t possible, that court plays regular balanced doubles so nobody waits too long.`}</p>
      ${un.length ? `<p class="sub" style="margin:0 0 6px"><b>${un.length} without a gender set</b>. They only play in regular games until you set it:</p><div class="list">${un.map(id => `<div class="qrow cirow">${av(id, 30)}<div class="tx"><b>${esc(P(id).name)}</b></div><div class="chips gchips"><button data-a="setG" data-v="${id}:m">Man</button><button data-a="setG" data-v="${id}:f">Woman</button></div></div>`).join('')}</div>` : ''}</div>`; })() : ''}
  ${S.mode === 'courts' ? (() => { const st = ratings(), here = [...hereSet(S)].filter(id => D.pm[id]), cl = S.cl || [], covered = l => S.courts.some((c, i) => !(cl[i] || []).length || (cl[i] || []).includes(l));
    const lost = LEVELS.map(l => l[1]).filter(l => !covered(l)).map(l => [l, here.filter(id => lvlOf(st[id]?.r ?? +(P(id).rating0 ?? 3.2)) === l).length]).filter(x => x[1]);
    return `<div class="shead"><h2>Court levels</h2><span>Tap levels for each court</span></div><div class="settings glass" style="padding:6px 14px">
      ${S.courts.map((c, i) => `<div class="set clv"><label>${esc(CN(i))}<small>${(cl[i] || []).length ? (cl[i] || []).join(', ') : 'Any level'}</small></label><div class="chips">${LEVELS.map(l => `<button aria-pressed="${(cl[i] || []).includes(l[1])}" data-a="clvl" data-v="${i}:${l[1]}">${l[1] === 'Intermediate' ? 'Interm' : l[1]}</button>`).join('')}</div></div>`).join('')}
      ${lost.length ? `<div class="rnote" style="margin:8px 0"><b>!</b><span>${lost.map(([l, n]) => `${n} ${l}`).join(', ')} checked in, but no court is set for ${lost.length === 1 ? 'that level' : 'those levels'}. They won’t get games until a court allows it.</span></div>` : ''}</div>`; })() : ''}
  <div class="shead"><h2>Session settings</h2></div><div class="settings glass">
    <div class="set"><span class="ic">${ic(I.court)}</span><label>Courts in use<small>1 to 6</small></label><div class="step"><button class="tap" data-a="nc" data-v="-1" aria-label="Fewer courts">−</button><b>${S.nc}</b><button class="tap" data-a="nc" data-v="1" aria-label="More courts">+</button></div></div>
    <div class="set"><span class="ic">${ic(I.target)}</span><label>Games to</label><div class="chips">${[11, 15, 21].map(t => `<button aria-pressed="${S.T === t}" data-a="T" data-v="${t}">${t}</button>`).join('')}</div></div>
    <div class="set"><span class="ic">${ic(I.bolt)}</span><label>Win by 2<small>Winner must lead by 2</small></label><button class="sw" role="switch" aria-checked="${S.wb2}" aria-label="Win by 2" data-a="wb2"></button></div>
  </div>`;
  const segs = [['live', 'Live'], ['players', 'Players'], ['settings', 'Settings'], ['log', 'Log']];
  return `<div class="trow"><h1 class="title">Live <span class="ser">Courts</span></h1>${A ? `<button class="endb tap" data-a="sheet" data-v="closeSess">End session</button>` : ''}</div>
  <p class="sub">${D.session.quick ? esc(D.session.title) + ' · ' : ''}${S.courts.filter(Boolean).length} games on · ${S.q.length} waiting · ${G.length} played</p>
  ${D.casual.has(D.session.id) ? '<p class="sub" style="margin-top:-6px;font-size:12.5px">Just for fun · these games don’t count toward ratings or awards</p>' : ''}
  <button class="btn ghost wide tap" data-a="sheet" data-v="roster:${D.session.id}" style="margin-bottom:12px">${ic(I.users).replace('<svg', '<svg width="18" height="18"')} Players · ${S.checked.length}${D.session.quick ? '' : '/' + D.session.cap}${sitting > 0 ? ` · ${sitting} sitting out` : ''}</button>
  ${A ? `<div class="chips kinds full csegs">${segs.map(([k, l]) => `<button aria-pressed="${seg === k}" data-a="cseg" data-v="${k}">${l}${k === 'players' && (D.allClaims || []).some(c => c.session_id === D.session.id && waiting(c)) ? ' <i class="sdot"></i>' : ''}</button>`).join('')}</div>` : ''}
  ${seg === 'live' ? (A ? liveHTML : `<div class="cols"><div class="c1">${where}${modeLine}<div class="shead"><h2>Courts</h2><span>${S.nc} in use</span></div><div class="courts">${S.courts.map(courtCard).join('')}</div>
    ${next.length ? `<div class="shead"><h2>Up next</h2><span>Next on court</span></div><div class="courts">${next.map(nextCard).join('')}</div>` : ''}</div><div class="c2">${waitHTML}${queueHTML}${logHTML}</div></div>`)
    : seg === 'players' ? playersHTML : seg === 'settings' ? settingsHTML : logHTML}`;
}
function bestFor(s, c, t, pos, st) {
  const r = id => st[id]?.r ?? +(P(id).rating0 ?? 3.2);
  const busy = new Set((s.next || []).flatMap(m => [...m.a, ...m.b]));
  let pool = s.q.filter(e => !busy.has(e.id)); if (!pool.length) pool = s.q.slice(); if (!pool.length) return null;
  const others = [...c.a, ...c.b].filter(Boolean);
  if (s.mode === 'skill' && others.length) { const avg = others.reduce((a, x) => a + r(x), 0) / others.length; return pool.slice().sort((x, y) => Math.abs(r(x.id) - avg) - Math.abs(r(y.id) - avg))[0].id; }
  if (s.mode === 'balanced' && others.length) {
    const mine = (t === 'a' ? c.a : c.b).filter((x, k) => x && k !== pos), opp = (t === 'a' ? c.b : c.a).filter(Boolean);
    const avg = others.reduce((a, x) => a + r(x), 0) / others.length;
    const oppSum = opp.length === 2 ? r(opp[0]) + r(opp[1]) : opp.length === 1 ? r(opp[0]) + avg : 2 * avg;
    const target = oppSum - (mine.length ? r(mine[0]) : avg);
    return pool.slice().sort((x, y) => Math.abs(r(x.id) - target) - Math.abs(r(y.id) - target))[0].id;
  }
  return pool[0].id;
}
function putIn(s, ci, t, pos, id) {
  const c = s.courts[ci]; if (!c || c[t][pos]) return;
  const e = s.q.find(x => x.id === id); s.q = s.q.filter(x => x.id !== id);
  if (e && e.since) { s.wsum = (s.wsum || 0) + Math.max(0, Date.now() - Date.parse(e.since)); s.wn = (s.wn || 0) + 1; }
  (s.next || []).forEach((n, k) => { if ([...n.a, ...n.b].includes(id)) s.next[k] = null; }); s.next = (s.next || []).filter(Boolean);
  const arr = c[t].slice(); arr[pos] = id; s.courts[ci] = { ...c, [t]: arr };
}
// Everyone not yet checked in, members first, then A–Z
function ciRows(ids, q, act, joined) {
  const st = ratings(), J = joined || new Set();
  const L = D.players.filter(p => !ids.includes(p.id) && p.name.toLowerCase().includes(q)).sort((a, b) => (J.has(b.id) - J.has(a.id)) || (!!b.user_id - !!a.user_id) || a.name.localeCompare(b.name));
  return L.map(p => `<div class="qrow cirow">${av(p.id, 30)}<div class="tx"><b>${esc(p.name)}</b><span>${J.has(p.id) ? '<i class="paid">✓ Joined · not here yet</i>' : p.user_id ? 'Member' : p.demo ? 'Demo' : 'Guest'} · ${lvlOf(st[p.id]?.r ?? +(p.rating0 ?? 3.2))}</span></div><button class="btn sm tap" data-a="${act}" data-v="${p.id}">Check in</button></div>`).join('') || `<p class="sub" style="margin:4px 0">${q ? 'No one matches that name.' : 'Everyone is checked in.'}</p>`;
}
function paidNotIn(x) {
  if (!x) return [];
  const ck = started(x) ? hereSet(x.state || {}) : new Set(x.state?.checked || []), ids = new Set((D.allClaims || []).filter(c => c.session_id === x.id && c.status === 'confirmed').map(c => c.player_id));
  if (started(x) && x.state?.here) (x.state.checked || []).forEach(id => ids.add(id));
  if (D.session && x.id === D.session.id) (D.paid || new Set()).forEach(id => ids.add(id));
  return [...ids].filter(id => id && !ck.has(id) && D.pm[id]);
}
function cslotHTML() {
  const S = D.session.state, { ci, t, pos } = U.sheet, c = S.courts[ci]; if (!c) return '<h2>Court is free now</h2><button class="btn wide ghost tap" data-a="close">Close</button>';
  const st = ratings(), r = id => st[id]?.r ?? +(P(id).rating0 ?? 3.2), busy = new Set((S.next || []).flatMap(m => [...m.a, ...m.b]));
  const partner = (t === 'a' ? c.a : c.b).find((x, k) => x && k !== pos), sug = bestFor(S, c, t, pos, st);
  const q = (U.sheet.q || '').toLowerCase(), L = S.q.filter(e => P(e.id).name.toLowerCase().includes(q));
  return `<h2>${CN(ci)} · Team ${t === 'a' ? 1 : 2}</h2><p>${partner ? `Pick a partner for ${esc(P(partner).name).replace(/\.$/, '')}.` : 'Pick who plays here.'} Players come from the queue.</p>
  ${sug ? `<button class="autof tap" data-a="cPick" data-v="${sug}"><span class="plus">✨</span><span><b>Auto-fill: ${esc(P(sug).name)}</b><small>Best match for ${MODES[S.mode][0].toLowerCase()} · ${lvlOf(r(sug))} ${r(sug).toFixed(1)}</small></span></button>` : ''}
  <input class="search" type="search" placeholder="Search the queue" data-c="cslotQ" value="${esc(U.sheet.q || '')}" style="margin-top:12px">
  <div class="list swapl" id="cslotL">${L.length ? L.map(e => `<button class="qrow glass tap" data-a="cPick" data-v="${e.id}">${av(e.id, 30)}<div class="tx"><b>${esc(P(e.id).name)}</b><span>${lvlOf(r(e.id))} · ${r(e.id).toFixed(1)}${busy.has(e.id) ? ' · in Up next' : ''}</span></div>${e.id === sug ? '<span class="pill ok">Best</span>' : ''}</button>`).join('') : '<p class="sub">No one is waiting. Check players in from the Players tab.</p>'}</div>
  <button class="btn ghost wide tap" data-a="close" style="margin-top:12px">Cancel</button>`;
}
function checkinList() {
  const S = D.session.state; return ciRows([...hereSet(S)], (U.q || '').toLowerCase(), 'checkin', new Set(S.checked || []));
}

function lobbyHTML() {
  const x = D.session, S = x.state || {}, A = D.admin, ids = [...new Set(S.checked || [])].filter(id => D.pm[id]);
  const me = D.me?.id, mine = me && ids.includes(me), c = myClaimFor(x.id), ph = locPhoto(x.venue) || D.club.court_photo;
  const st = !me ? '' : mine ? `<div class="whr on"><div class="wi">✓</div><div class="wtx"><b>You’re in!</b><span>When you arrive, tap “I’m here” to join the line. We’ll notify you when it starts.${owes(x.id, me) ? ` <b>Bring ${peso(owes(x.id, me).amount)} to pay at the venue.</b>` : ''}</span></div></div>`
    : c && c.status === 'confirmed' ? `<div class="whr out"><div class="wi">${PBI(26)}</div><div class="wtx"><b>You left this open play</b><span>You already paid, so you can rejoin anytime while there’s a free spot.</span></div>${ids.length < x.cap ? `<button class="btn sm tap" data-a="rejoin" data-v="${x.id}">Rejoin</button>` : ''}</div>`
    : c && c.status === 'pending' && isV(c) ? `<div class="whr q"><div class="wi">💵</div><div class="wtx"><b>Spot held · pay at the venue</b><span>An admin will confirm your spot. Bring ${peso(c.amount)} to pay when you arrive.</span></div></div>`
    : c && c.status === 'pending' ? `<div class="whr q"><div class="wi">⏳</div><div class="wtx"><b>Your payment is being checked</b><span>You’ll get a notification once you’re confirmed.</span></div></div>`
    : `<div class="whr out"><div class="wi">${PBI(26)}</div><div class="wtx"><b>You haven’t joined yet</b><span>Join from Home to save your spot.</span></div><button class="btn sm tap" data-a="tab" data-v="home">Join</button></div>`;
  return `<h1 class="title">Live <span class="ser">Courts</span></h1><p class="sub">${isToday(x.starts_at) ? 'Tonight' : fmtDate(x.starts_at, { weekday: 'long', month: 'short', day: 'numeric' })} · starts ${fmtDate(x.starts_at, { hour: 'numeric', minute: '2-digit' })}</p>
  <section class="lobby glass ${ph ? 'photo' : ''}">${ph ? `<div class="hbg" style="background-image:url('${esc(ph)}')"></div>` : ''}<div class="lbx">
    <span class="pill rdy">Not started yet</span><h2>${esc(x.title)}</h2>${x.venue ? `<p>${locLink(x.venue)}</p>` : ''}
    <div class="lbav">${ids.slice(0, 7).map(id => av(id, 34)).join('')}${ids.length > 7 ? `<span class="more">+${ids.length - 7}</span>` : ''}</div>
    <button class="lnk tap" data-a="sheet" data-v="roster:${x.id}">${ids.length}/${x.cap} joined · See who’s coming ›</button></div></section>
  ${st}
  ${A ? `<button class="btn wide tap startg" data-a="startPlay">${PLAY} Start open play</button>
    <p class="rdyh">Tap this at the venue. Courts open, and everyone who joined gets a notification to check in. Players join the line in the order they arrive.</p>` : `<p class="rdyh" style="margin-top:14px">The queue and courts open when the organizer starts the session.</p>`}`;
}

// "Tonight" in Standings: the running session, or else the latest one that had games (quick plays included)
function pastSessions() {
  const has = x => D.games.some(g => g.session_id === x.id), L = live() && started(D.session) && has(D.session) ? [D.session] : [];
  return [...L, ...(D.closedAll || []).filter(x => has(x) && !L.includes(x)).sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at))];
}
function nightSess() {
  if (U.nsid) { const x = pastSessions().find(y => y.id === U.nsid); if (x) return x; U.nsid = null; }
  if (live() && started(D.session)) return D.session;
  const has = x => D.games.some(g => g.session_id === x.id);
  return (D.closedAll || []).filter(has).sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at))[0] || D.session;
}
function stand() {
  const NS = nightSess(), NG = NS ? D.games.filter(g => g.session_id === NS.id) : [], fun = NS && D.casual.has(NS.id);
  const all = ratings(), night = U.stab === 'night', base = night ? replay(D.players, NG) : all;
  let rows = Object.entries(base).filter(([k, s]) => k !== '__upset' && s.g > 0).map(([id, s]) => ({ id, w: s.w, l: s.l, d: s.pf - s.pa, g: s.g, pct: s.w / s.g, r: all[id]?.r ?? 3.2 }));
  rows.sort((x, y) => y.w - x.w || y.pct - x.pct || y.d - x.d);
  const top = rows.slice(0, 7), mx = Math.max(1, ...top.map(x => x.w)), games = night ? NG.length : RG().length;
  const myRank = rows.findIndex(x => isMe(x.id)), lead = rows[0];
  return `<h1 class="title">Live <span class="ser">Standings</span></h1>
  <p class="sub">${night ? (NS ? esc(NS.title) + ' · ' + fmtDate(NS.starts_at, { month: 'short', day: 'numeric' }) + (fun ? ' · just for fun' : '') : 'No session yet') : 'All games this season'}${night && U.nsid ? ' · <button class="lnk tap" data-a="nsPick" data-v="" style="display:inline;padding:0;font:inherit;color:var(--acc);font-weight:600">Back to latest</button>' : ''}</p>
  <div class="segc glass" data-s="${U.stab}"><span class="th"></span><button aria-pressed="${night}" data-a="stab" data-v="night">${U.nsid ? 'Session' : 'Tonight'}</button><button aria-pressed="${!night}" data-a="stab" data-v="season">Season</button></div>
  ${rows.length ? `<div class="cols"><div class="c1"><div class="chart glass"><div class="lab">Most wins</div><div class="big">${cnt(lead.w)}<small> win${lead.w === 1 ? '' : 's'} · ${esc(P(lead.id).name)}</small></div>
   <div class="bars">${top.map((x, i) => `<div><i style="height:${Math.max(6, x.w / mx * 100)}%;--b:${i}${isMe(x.id) ? ';background:#000' : ''}"></i>${esc(P(x.id).name.split(' ')[0])}</div>`).join('')}</div></div>
  <div class="grid2">
   <div class="tile glass"><div class="lab">${ic(I.court)}Games</div><b>${cnt(games)}</b></div>
   <div class="tile glass"><div class="lab">${ic(I.users)}Players</div><b>${cnt(rows.length)}</b></div>
   <div class="tile glass"><div class="lab">${ic(I.trophy)}Best win %</div><b>${cnt(Math.round(Math.max(...rows.map(x => x.pct)) * 100), '%')}</b></div>
   <div class="tile glass"><div class="lab">${ic(I.spot)}Your rank</div><b>${myRank >= 0 ? '#' + (myRank + 1) : '—'}</b></div>
  </div>
  <div class="goal"><div class="ic">${ic(I.crown).replace('<svg', '<svg width="22" height="22"')}</div><div style="flex:1"><b><span class="ser" style="color:var(--on)">${esc(P(lead.id).name)}</span> leads</b><span>${lead.w}–${lead.l} · ${lead.d > 0 ? '+' : ''}${lead.d} point difference</span></div></div>
  </div><div class="c2"><div class="shead first"><h2>Leaderboard</h2><span>W–L · +/−</span></div>
  <div class="lb glass">${rows.map((x, i) => `<div class="r ${isMe(x.id) ? 'mine' : ''}"><span class="rk">${i + 1}</span>${av(x.id, 36)}<div class="tx"><b>${esc(P(x.id).name)}</b><span>${lvlOf(x.r)} · ${x.r.toFixed(2)} · ${x.g} game${x.g === 1 ? '' : 's'} played</span></div><div class="wl">${x.w}–${x.l}<span>${Math.round(x.pct * 100)}% · PD ${x.d > 0 ? '+' : ''}${x.d}</span></div></div>`).join('')}</div></div></div>`
    : `<div class="empty glass">No games yet${night ? ' tonight' : ''}.</div>`}
  ${night ? sessHistory(NS, NG) : ''}
  <p class="sub" style="margin-top:14px;font-size:12px">${night && fun ? 'This was a just-for-fun quick play, so these games don’t change ratings or the season table.' + (noAw(NS) ? '' : ' Its fun awards are in the Awards tab.') : 'Ratings start from each player’s self-rated level and adjust after every game.'}</p>`;
}

const relDay = iso => { const a = mnl(iso).ymd, t = mnl().ymd, y = mnl(Date.now() - 864e5).ymd; if (a === t) return 'Today'; if (a === y) return 'Yesterday';
  const n = Math.round((Date.parse(t) - Date.parse(a)) / 864e5); return n > 1 && n < 7 ? `${n} days ago` : fmtDate(iso, { weekday: 'short', month: 'short', day: 'numeric' }); };
const courtsOf = (x, G) => Math.max(1, new Set(G.map(g => g.court).filter(Boolean)).size || x.state?.nc || 1);
const mmss = ms => { const t = Math.round(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
// One session's summary: counts, pace, rankings (3+ games), tap a player for their night
function sessViewHTML() {
  const x = pastSessions().find(y => y.id === U.sheet.sid); if (!x) return '<h2>Session not found</h2>';
  const G = D.games.filter(g => g.session_id === x.id).sort((a, b) => a.created_at < b.created_at ? -1 : 1), rt = ratings(), fun = D.casual.has(x.id);
  const st = replay(D.players, G), rows = Object.entries(st).filter(([k, v]) => !k.startsWith('__') && v && v.g > 0)
    .map(([id, v]) => ({ id, w: v.w, l: v.l, g: v.g, d: v.pf - v.pa, pct: v.w / v.g })).sort((a, b) => b.w - a.w || b.pct - a.pct || b.d - a.d);
  const pl = rows.length, nm = id => esc(P(id).name), first = id => esc(P(id).name.split(' ')[0]);
  // Pace: match length from start to score; wait = time between a player's games
  const dur = G.filter(g => g.started_at).map(g => Date.parse(g.created_at) - Date.parse(g.started_at)).filter(v => v > 30e3 && v < 3 * 3600e3);
  const waits = []; rows.forEach(r => { const mg = G.filter(g => [...g.team_a, ...g.team_b].includes(r.id)); for (let i = 1; i < mg.length; i++) if (mg[i].started_at) { const w = Date.parse(mg[i].started_at) - Date.parse(mg[i - 1].created_at); if (w >= 0 && w < 3 * 3600e3) waits.push(w); } });
  const avg = a => a.reduce((s, v) => s + v, 0) / a.length;
  const oppR = id => { const o = G.flatMap(g => g.team_a.includes(id) ? g.team_b : g.team_b.includes(id) ? g.team_a : []).filter(Boolean); return o.length ? avg(o.map(z => rt[z]?.r ?? +(P(z).rating0 ?? 3.2))) : null; };
  const pid = U.sheet.pid;
  if (pid) {
    const r = rows.find(z => z.id === pid) || { w: 0, l: 0, g: 0, d: 0, pct: 0 }, mg = G.filter(g => [...g.team_a, ...g.team_b].includes(pid)), rk = rows.findIndex(z => z.id === pid);
    const part = {}; mg.forEach(g => { const T = g.team_a.includes(pid) ? g.team_a : g.team_b; T.filter(z => z && z !== pid).forEach(z => part[z] = (part[z] || 0) + 1); });
    return `<button class="lnk tap" data-a="svBack" style="padding:0;margin-bottom:8px;font-weight:600;color:var(--acc)">‹ Session rankings</button>
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:6px">${av(pid, 52)}<div><h2 style="margin:0">${nm(pid)}</h2><p style="margin:2px 0 0">${esc(x.title || 'Open play')} · ${relDay(x.starts_at)}</p></div></div>
    <div class="wrapst" style="margin-top:12px"><div><b>${r.w}–${r.l}</b><span>Record</span></div><div><b>${r.g ? Math.round(r.pct * 100) + '%' : '–'}</b><span>Win rate</span></div><div><b>${r.d > 0 ? '+' : ''}${r.d}</b><span>Points +/−</span></div></div>
    <p class="sub" style="margin:10px 0 0">${rk >= 0 && r.g >= 3 ? `Ranked #${rk + 1} of ${rows.filter(z => z.g >= 3).length}` : 'Not ranked (fewer than 3 games)'}${Object.keys(part).length ? ` · Played with ${Object.keys(part).map(first).join(', ')}` : ''}</p>
    <div class="shead"><h2>Games</h2><span>${mg.length}</span></div>
    <div class="lb glass">${mg.slice().reverse().map(g => { const A = g.team_a.includes(pid), me = A ? g.score_a : g.score_b, op = A ? g.score_b : g.score_a, mate = (A ? g.team_a : g.team_b).filter(z => z && z !== pid), opp = (A ? g.team_b : g.team_a).filter(Boolean);
      return `<div class="r grow"><span class="rk" style="${me > op ? 'background:var(--acc);color:var(--on)' : ''}">${me > op ? 'W' : 'L'}</span><div class="tx"><b>with ${mate.map(first).join(' & ') || '—'}</b><span>vs ${opp.map(first).join(' & ')}${g.court ? ' · Court ' + g.court : ''}</span></div><div class="wl">${me}–${op}</div></div>`; }).join('')}</div>`;
  }
  const q = (U.sheet.q || '').toLowerCase(), ranked = rows.filter(z => z.g >= 3), un = rows.filter(z => z.g < 3);
  let rank = 0; const rkOf = ranked.map((z, i) => (i && z.w === ranked[i - 1].w && z.pct === ranked[i - 1].pct && z.d === ranked[i - 1].d) ? rank : (rank = i + 1));
  const medal = n => n <= 3 ? `<span class="rk med m${n}">${n}</span>` : `<span class="rk">${n}</span>`;
  const row = (z, n) => P(z.id).name.toLowerCase().includes(q) ? `<button class="r tap svr" data-a="svPlayer" data-v="${z.id}">${n ? medal(n) : '<span class="rk">–</span>'}${av(z.id, 36)}<div class="tx"><b>${nm(z.id)}</b><span>${Math.round(z.pct * 100)}% win rate · Games played: ${z.g} · PD ${z.d > 0 ? '+' : ''}${z.d}${oppR(z.id) != null ? ` · opp. avg ${oppR(z.id).toFixed(2)}` : ''}</span></div><div class="wl">${z.w}<span>win${z.w === 1 ? '' : 's'}</span></div>${ic(I.arrow).replace('<svg', '<svg class="chev" width="14" height="14"')}</button>` : '';
  return `<h2>${esc(x.title || 'Open play')}</h2><p>${fmtDate(x.starts_at, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}${x.venue ? ' · ' + esc(x.venue) : ''}${fun ? ' · just for fun' : ''}</p>
  <div class="wrapst"><div><b>${pl}</b><span>Players</span></div><div><b>${G.length}</b><span>Games</span></div><div><b>${courtsOf(x, G)}</b><span>Court${courtsOf(x, G) === 1 ? '' : 's'}</span></div></div>
  ${dur.length ? `<p class="sub svpace"><b>Session pace</b> · Average match <b>${mmss(avg(dur))}</b>${waits.length ? ` · Average wait <b>${mmss(avg(waits))}</b>` : ''}<br><small>Based on ${dur.length} timed match${dur.length === 1 ? '' : 'es'}.</small></p>` : ''}
  <div class="shead"><h2>Session rankings</h2><span>Total wins · 3+ games</span></div>
  ${pl > 6 ? `<input class="search" type="search" placeholder="Search players" data-c="svq" value="${esc(U.sheet.q || '')}">` : ''}
  <p class="sub" style="font-size:12.5px;margin:2px 0 8px">Tap a name to see their games.</p>
  <div class="lb glass" id="svList">${ranked.map((z, i) => row(z, rkOf[i])).join('')}${un.length ? `<div class="r" style="justify-content:center;opacity:.7;font-size:12.5px;font-weight:600">Not ranked · fewer than 3 games</div>${un.map(z => row(z, 0)).join('')}` : ''}</div>
  ${!fun || !noAw(x) ? (awSessions().some(y => y.id === x.id) ? `<button class="btn wide tap" data-a="svCards" style="margin-top:14px">${ic(I.trophy).replace('<svg', '<svg width="18" height="18"')} See award cards</button>` : '') : ''}
  <button class="btn wide ghost tap" data-a="close">Done</button>`;
}
// Under Tonight: that session's game scores, then every recent session to open
function sessHistory(NS, NG) {
  const nm = ids => ids.filter(Boolean).map(id => esc(P(id).name.split(' ')[0])).join(' & ');
  const games = NG.slice().sort((a, b) => a.created_at < b.created_at ? 1 : -1), open = !!U.gOpen, show = open ? games : games.slice(0, 5);
  const gl = games.length ? `<div class="shead"><h2>Game results</h2><span>${games.length} game${games.length === 1 ? '' : 's'}</span></div>
  <div class="lb glass">${show.map(g => { const aw = g.score_a > g.score_b; const tg = D.admin ? `button class="r grow tap gtap" data-a="sheet" data-v="gedit:${g.id}" aria-label="Fix this game"` : 'div class="r grow"'; return `<${tg}><span class="rk">${g.court ? 'C' + g.court : ''}</span><div class="tx"><b${aw ? '' : ' style="opacity:.6;font-weight:600"'}>${nm(g.team_a)}</b><b${aw ? ' style="opacity:.6;font-weight:600"' : ''}>${nm(g.team_b)}</b></div><div class="wl gsc"><span${aw ? ' class="w"' : ''}>${g.score_a}</span><span${aw ? '' : ' class="w"'}>${g.score_b}</span></div></${D.admin ? 'button' : 'div'}>`; }).join('')}</div>${D.admin ? '<p class="sub" style="font-size:12px;margin:6px 2px 0">Admins: tap a game to fix the winner or score.</p>' : ''}
  ${games.length > 5 ? `<button class="btn wide ghost tap" data-a="gOpen" style="margin-top:10px">${open ? 'Show fewer' : `Show all ${games.length} games`}</button>` : ''}` : '';
  const L = pastSessions();
  const sl = L.length ? `<div class="shead"><h2>Recent sessions</h2><span>Tap for rankings</span></div>
  <div class="list rsess">${L.map(x => { const G = D.games.filter(g => g.session_id === x.id), pl = new Set(G.flatMap(g => [...g.team_a, ...g.team_b]).filter(Boolean)).size, cur = NS && x.id === NS.id, lv = x.status === 'open';
    return `<button class="item glass tap ${cur ? 'sel' : ''}" data-a="sheet" data-v="sv:${x.id}"><div class="ic evday"><small>${fmtDate(x.starts_at, { month: 'short' })}</small><b>${mnl(x.starts_at).d}</b><small>${fmtDate(x.starts_at, { weekday: 'short' })}</small></div><div class="tx"><b>${lv ? 'Live now' : relDay(x.starts_at)}</b><span>${esc(x.title || 'Open play')} · ${courtsOf(x, G)} court${courtsOf(x, G) === 1 ? '' : 's'} · ${G.length} game${G.length === 1 ? '' : 's'}${D.casual.has(x.id) ? ' · Quick play' : ''}</span></div>${ic(I.arrow).replace('<svg', '<svg class="chev" width="16" height="16"')}</button>`; }).join('')}</div>` : '';
  return gl + sl;
}
const fmtDay = d => new Date(d || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: TZ });
// Awards for one session (with the admin-picked Club Favourite), memoised
const APP_URL = 'https://insideout.pickleclub.workers.dev';
const yearOf = d => new Date(d || Date.now()).toLocaleDateString('en-US', { year: 'numeric', timeZone: TZ });
const AWM = new Map();
function sessAwards(sid, st) {
  const sg = D.games.filter(g => g.session_id === sid); if (!sg.length) return null;
  const sp = st && st.spirit && D.pm[st.spirit.id] ? st.spirit : null;
  const key = `${sid}|${sg.length}|${D.games.length}|${sp ? sp.id + sp.why : ''}`;
  const hit = AWM.get(sid); if (hit && hit.key === key) return hit.res;
  const prior = RG().filter(g => g.session_id !== sid && g.created_at < sg[0].created_at);
  const res = sessionAwards(D.players, prior, sg);
  if (sp) {
    const r = res.rows.find(x => x.id === sp.id), at = Math.max(0, res.awards.findIndex(a => a.k === 'mvp') + 1);
    res.awards.splice(at, 0, { k: 'spirit', title: 'Club Favourite', why: sp.why || 'Picked by the club', ids: [sp.id], stats: r ? [[String(r.g), 'Games'], [`${r.w}–${r.l}`, 'Record']] : [] });
  }
  // Just-for-fun quick plays: only awards that come straight from the scores (walk-ins have no real rating)
  if (D.casual.has(sid)) res.awards = res.awards.filter(a => !['upset', 'rise'].includes(a.k));
  res.awards.forEach(a => a.tier = TIER[a.k] || 'silver');
  AWM.set(sid, { key, res }); return res;
}
// Every session with games, oldest first, each with its awards and season card numbers
let SEAS = { key: '', list: [] };
function season() {
  const ss = [...(D.open || []), ...(D.closed || [])], sig = D.games.length + '|' + ss.map(x => x.id + (x.state && x.state.spirit ? x.state.spirit.id : '')).join(',');
  if (SEAS.key === sig) return SEAS.list;
  const first = {}; RG().forEach(g => { if (!first[g.session_id] || g.created_at < first[g.session_id]) first[g.session_id] = g.created_at; });
  const ids = Object.keys(first).sort((a, b) => first[a] < first[b] ? -1 : 1), n = {};
  const list = ids.map(id => {
    const x = ss.find(y => y.id === id), res = sessAwards(id, x && x.state), yr = yearOf(first[id]);
    n[yr] = n[yr] || 0; const nos = (res ? res.awards : []).map(() => ++n[yr]);
    return { id, at: first[id], yr, res, nos };
  });
  SEAS = { key: sig, list }; return list;
}
// Monthly awards: January 2027 onwards, each month's go live on the 1st of the next month at 9:00 AM Philippine time
function releasedMonths(now = Date.now()) {
  const out = []; let y = 2027, m = 1;
  while (now >= Date.UTC(y, m, 1, 1)) { out.push(`${y}-${String(m).padStart(2, '0')}`); if (++m > 12) { m = 1; y++; } }
  return out.reverse();
}
const MAM = new Map();
function monthAw(ym) { const k = ym + '|' + D.games.length, hit = MAM.get(ym); if (hit && hit.k === k) return hit.v; const v = monthlyAwards(D.players, RG(), ym); MAM.set(ym, { k, v }); return v; }
const monthName = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5) - 1, 15)).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
function monthDeck(ym) {
  const y = +ym.slice(0, 4), m = +ym.slice(5), session = { id: 'month-' + ym, title: monthName(ym), starts_at: new Date(Date.UTC(y, m, 1, 1)).toISOString(), venue: D.club.venue || '' };
  return monthAw(ym).map(a => ({ k: 'award', label: a.title, who: a.ids.map(id => P(id).name).join(' & '), why: a.why, ids: a.ids, a, session, res: { rows: [], awards: [] } }));
}
function monthlyBlock() {
  const L = releasedMonths().filter(ym => monthAw(ym).length);
  if (!L.length) return `<div class="awc glass mteaser"><span class="medal">${ic(I.trophy)}</span><span class="tx"><small>Monthly awards</small><b>Player of the month &amp; Most improved</b><span>Announced on the 1st of every month at 9 AM. The first ones, for January, go out on Feb 1.</span></span></div>`;
  return `<div class="shead"><h2>Monthly</h2><span>Announced on the 1st</span></div><div class="list">${L.map(ym => { const A = monthAw(ym), pom = A.find(a => a.k === 'pom'), mi = A.find(a => a.k === 'mi');
    return `<button class="awc glass tap tr-gold" data-a="monthOpen" data-v="${ym}"><span class="medal mav">${pom ? av(pom.ids[0], 44) : ic(I.trophy)}</span><span class="tx"><small>Monthly awards</small><b>${esc(monthName(ym))}</b><span>${[pom && 'Player of the month: ' + esc(P(pom.ids[0]).name), mi && 'Most improved: ' + esc(P(mi.ids[0]).name)].filter(Boolean).join(' · ')}</span></span></button>`; }).join('')}</div>`;
}
const cardNo = n => 'No. ' + String(n).padStart(3, '0');
// Your night: record, rating change, best partner, best game
function myNight(sid, res, pid) {
  const r = res.rows.find(x => x.id === pid); if (!r) return null;
  const sg = D.games.filter(g => g.session_id === sid), part = {}; let best = null;
  for (const g of sg) {
    const T = g.team_a.includes(pid) ? g.team_a : g.team_b.includes(pid) ? g.team_b : null; if (!T) continue;
    const aw = g.score_a > g.score_b, won = T === g.team_a ? aw : !aw, m = Math.abs(g.score_a - g.score_b), mate = T.find(x => x && x !== pid);
    if (mate) { const o = part[mate] = part[mate] || { w: 0, g: 0 }; o.g++; if (won) o.w++; }
    if (won && (!best || m > best.m)) best = { m, s: `${Math.max(g.score_a, g.score_b)}–${Math.min(g.score_a, g.score_b)}`, mate };
  }
  const bp = Object.entries(part).sort((a, b) => b[1].w - a[1].w || b[1].g - a[1].g)[0];
  const dr = r.r - r.r0;
  return { r, dr, bp: bp && bp[1].w ? { id: bp[0], w: bp[1].w } : null, best };
}
// Everything the Awards tab can show for a session: cover, your cards, awards, podium, standings
function deck(AS = aSess()) {
  if (!AS) return [];
  const sg = D.games.filter(g => g.session_id === AS.id);
  if (!sg.length) return [];
  const res = sessAwards(AS.id, AS.state), out = [], yr = yearOf(sg[0].created_at);
  const S = season().find(x => x.id === AS.id), nos = S ? S.nos : [];
  const nm = ids => ids.map(id => P(id).name).join(' & ');
  if (res.awards.length) out.push({ k: 'open', label: 'Opening slide', who: AS.title || 'Open play', why: 'First slide for the club’s story', ids: [], res, session: AS });
  if (res.awards.length) out.push({ k: 'cover', label: 'Tonight’s winners', who: AS.title || 'Open play', why: 'Every winner of the night on one card', ids: [], res, session: AS });
  const me = D.me && D.me.id, mine = me && !D.casual.has(AS.id) && myNight(AS.id, res, me);
  if (mine) {
    const ms = milestones(D.players, RG(), AS.id, me, lvlOf);
    out.push({ k: 'night', label: 'Your night', who: D.me.name, why: 'Your personal recap · only you see this one', ids: [me], session: AS, a: { ...mine } });
    ms.forEach(m => {
      const f1 = m.k === 'welcome' && (season()[0] || {}).id === AS.id, label = f1 ? 'First serve' : m.k === 'welcome' ? 'Welcome to the club' : m.k === 'level' ? 'Level up' : m.k === 'wins' ? (m.n === 1 ? 'First win' : `${m.n} wins`) : `${m.n} games`;
      out.push({ k: 'ms', label, who: D.me.name, why: f1 ? 'You played the first open play ever' : m.k === 'welcome' ? 'Your first night with Inside Out' : 'New milestone tonight', ids: [me], session: AS, m });
    });
  }
  res.awards.forEach((a, i) => out.push({ k: 'award', label: a.title, who: nm(a.ids), why: a.why, ids: a.ids, a, no: nos[i] ? `${cardNo(nos[i])} · Season ${yr}` : D.casual.has(AS.id) ? 'Quick play · just for fun' : '', session: AS }));
  if (res.podium) out.push({ k: 'podium', label: 'The podium', who: nm(res.podium.map(p => p.id)), why: 'Top three, ranked on 4+ games', ids: res.podium.map(p => p.id), res, session: AS });
  if (res.rows.length) out.push({ k: 'board', label: 'Standings', who: `${res.rows.length} players`, why: 'Full results for the session', ids: [], res, session: AS });
  return out;
}
// Milestones and awards you've won, newest first, for the Profile
function myCards() {
  const me = D.me && D.me.id; if (!me) return [];
  const ss = [...(D.open || []), ...(D.closed || [])], out = [];
  season().forEach(S => {
    const x = ss.find(y => y.id === S.id) || { id: S.id, starts_at: S.at, state: {} };
    milestones(D.players, RG(), S.id, me, lvlOf).forEach(m => out.push({ k: 'ms', label: m.k === 'welcome' ? (S.id === season()[0].id ? 'First serve' : 'Welcome') : m.k === 'level' ? 'Level up · ' + m.lv : m.k === 'wins' ? (m.n === 1 ? 'First win' : `${m.n} wins`) : `${m.n} games`, who: D.me.name, ids: [me], session: x, m }));
    (S.res ? S.res.awards : []).forEach((a, i) => { if (a.ids.includes(me)) out.push({ k: 'award', label: a.title, who: a.ids.map(id => P(id).name).join(' & '), why: a.why, ids: a.ids, a, no: `${cardNo(S.nos[i])} · Season ${S.yr}`, session: x }); });
  });
  return out.reverse();
}
// Member card numbers by join order, career badges, favourite partner
function memberData(pid) {
  const p = P(pid), all = ratings(), s0 = all[pid] || { g: 0, w: 0, l: 0, r: +(p.rating0 ?? 3.2) };
  const mem = D.players.filter(x => x.user_id).sort((a, b) => (a.created_at || '') < (b.created_at || '') ? -1 : 1), no = mem.findIndex(x => x.id === pid);
  const cnt = {}; season().forEach(S => (S.res ? S.res.awards : []).forEach(a => { if (a.ids.includes(pid)) cnt[a.title] = (cnt[a.title] || 0) + 1; }));
  releasedMonths().forEach(ym => monthAw(ym).forEach(a => { if (a.ids.includes(pid)) cnt[a.title] = (cnt[a.title] || 0) + 1; }));
  const order = ['Player of the month', 'Player of the night', 'Most improved', 'Club Favourite', 'Undefeated'];
  const badges = Object.entries(cnt).sort((a, b) => (order.indexOf(b[0]) + 1 ? 10 - order.indexOf(b[0]) : 0) - (order.indexOf(a[0]) + 1 ? 10 - order.indexOf(a[0]) : 0) || b[1] - a[1]);
  const gm = [500, 200, 100, 50, 25, 10].find(m => s0.g >= m); if (gm) badges.push([`${gm} games`, 1]);
  const yr = yearOf(), part = {}; let sw = 0, sl = 0;
  RG().forEach(g => {
    const T = g.team_a.includes(pid) ? g.team_a : g.team_b.includes(pid) ? g.team_b : null; if (!T) return;
    const mate = T.find(x => x && x !== pid); if (mate) part[mate] = (part[mate] || 0) + 1;
    if (yearOf(g.created_at) === yr) { const won = (T === g.team_a) === (g.score_a > g.score_b); won ? sw++ : sl++; }
  });
  const fp = Object.entries(part).sort((a, b) => b[1] - a[1])[0];
  const lvl = p.rating0 == null && !s0.g ? 'New member' : lvlOf(+s0.r);
  return { no: no >= 0 ? '#' + String(no + 1).padStart(3, '0') : 'Guest', level: lvl, rating: (+s0.r).toFixed(2),
    since: p.created_at ? new Date(p.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: TZ }) : yr,
    sinceLong: p.created_at ? new Date(p.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: TZ }) : yr, season: `Season ${yr}`, stats: [[`${sw}–${sl}`, `${yr} record`], [String(s0.g), 'Games'], [s0.g ? Math.round(s0.w / s0.g * 100) + '%' : '–', 'Win rate']],
    badges, partner: fp && D.pm[fp[0]] ? `${P(fp[0]).name} · ${fp[1]} game${fp[1] === 1 ? '' : 's'}` : '' };
}
function summaryHTML() {
  const s = aSess(), G = aGames(); if (!s || !G.length) return '';
  const t = x => Date.parse(x), first = Math.min(...G.map(g => t(g.started_at || g.created_at))), lastT = Math.max(...G.map(g => t(g.created_at)));
  const timed = G.filter(g => g.started_at), avgG = timed.length ? timed.reduce((a, g) => a + (t(g.created_at) - t(g.started_at)), 0) / timed.length : 0;
  const S = s.state || {}, avgW = S.wn ? S.wsum / S.wn : 0;
  const mins = m => { const x = Math.round(m / 60000); return x >= 60 ? `${Math.floor(x / 60)}h ${x % 60}m` : `${x}m`; };
  const gp = {}, wn = {}; G.forEach(g => { const aw = g.score_a > g.score_b; g.team_a.forEach(id => { gp[id] = (gp[id] || 0) + 1; if (aw) wn[id] = (wn[id] || 0) + 1; }); g.team_b.forEach(id => { gp[id] = (gp[id] || 0) + 1; if (!aw) wn[id] = (wn[id] || 0) + 1; }); });
  const ids = [...new Set([...(S.checked || []), ...Object.keys(gp)])].filter(id => D.pm[id]).sort((a, b) => (gp[a] || 0) - (gp[b] || 0) || P(a).name.localeCompare(P(b).name));
  return `<section class="summ glass"><div class="sg"><div><b>${G.length}</b><span>Games</span></div><div><b>${mins(lastT - first)}</b><span>Played</span></div><div><b>${S.nc || '–'}</b><span>Courts</span></div></div>
  <p class="pace">${avgG ? `Average game <b>${mins(avgG)}</b>` : ''}${avgG && avgW ? ' · ' : ''}${avgW ? `Average wait <b>${mins(avgW)}</b>` : ''}</p>
  ${D.admin ? `<details class="part"><summary>Participation <span>fewest games first · admins only</span></summary>${ids.map(id => `<div class="prow">${av(id, 26)}<span class="nm">${esc(P(id).name)}</span><span class="g"><b>${gp[id] || 0}</b> games · ${(wn[id] || 0)}–${(gp[id] || 0) - (wn[id] || 0)}</span></div>`).join('')}</details>` : ''}</section>`;
}
// Awards home: one photo card per session with awards, newest first (a live one on top)
function awardsList() {
  const L = awSessions();
  const card = x => {
    const G = D.games.filter(g => g.session_id === x.id), live = x.status === 'open', A = deck(x), top = A.find(it => it.k === 'award');
    const players = new Set(G.flatMap(g => [...g.team_a, ...g.team_b])).size, ph = x.group_photo || locPhoto(x.venue) || D.club.court_photo;
    const when = (live ? 'Live now' : isToday(x.starts_at) ? 'Tonight' : fmtDate(x.starts_at, { weekday: 'short', month: 'short', day: 'numeric' })) + (D.casual.has(x.id) ? ' · Quick play' : '');
    return `<div class="awsw2">${D.admin && !live ? `<button class="awdel tap" data-a="awDel" data-v="${x.id}" aria-label="Delete these awards">×</button>` : ''}<button class="awsc glass tap ${ph ? 'photo' : ''}" data-a="awPick" data-v="${x.id}">${ph ? `<span class="hbg" style="background-image:url('${esc(ph)}')"></span>` : courtArt}<span class="awsx">
      ${live ? '<span class="pill livep"><i></i>Live · updating</span>' : `<span class="pill awd">${esc(when)}</span>`}
      <b class="awst">${esc(x.title || 'Open play')}</b>
      ${x.venue ? `<span class="awsm">${PIN}<span>${esc(x.venue)}</span></span>` : ''}<span class="awsm">${G.length} game${G.length === 1 ? '' : 's'} · ${players} players</span>
      ${top ? `<span class="awsw"><span class="avs">${top.ids.slice(0, 2).map(id => av(id, 26)).join('')}</span><span><small>${esc(top.label)}</small>${esc(top.who)}</span></span>` : ''}</span>
      <span class="play" aria-hidden="true">${ic(I.arrow).replace('<svg', '<svg width="22" height="22"')}</span></button></div>`;
  };
  return `<h1 class="title">Club <span class="ser">Awards</span></h1><p class="sub">${L.length ? 'Tap a session to see its winners and save the award cards.' : 'Awards show up here after the first scored games of an open play.'}</p>
  ${monthlyBlock()}
  ${L.length ? `<div class="awsl">${L.map(card).join('')}</div>` : '<div class="empty glass">No awards yet. Play a few games and they’ll appear here.</div>'}
  ${D.admin ? `<button class="awc glass tap" data-a="smpAwards" style="margin-top:14px;width:100%">${(() => { const x = D.session || (D.upcoming || [])[0] || L[0], ph = x && (x.group_photo || locPhoto(x.venue)) || D.club.court_photo; return ph ? `<span class="medal mthumb"><i style="background-image:url('${esc(ph)}')"></i>${ic(I.trophy)}</span>` : `<span class="medal">${ic(I.trophy)}</span>`; })()}<span class="tx"><small>Test · only admins see this</small><b>Sample award cards</b><span>Your real members, made-up results. Nothing is saved. Tap again for new winners.</span></span></button>` : ''}`;
}
function awards() {
  if (!U.awSess || !awSessions().some(x => x.id === U.awSess)) return awardsList();
  const A = deck();
  const icon = it => it.k === 'cover' || it.k === 'open' ? I.cal : it.k === 'board' ? (I.chart || I.list || I.trophy) : it.k === 'podium' ? (I.crown || I.trophy) : it.k === 'night' || it.k === 'ms' ? (I.person || I.trophy) : I.trophy;
  const tierOf = it => it.k === 'award' ? it.a.tier : it.k === 'ms' ? 'gold' : it.k === 'night' ? 'me' : '';
  const S0 = aSess(), isLive = S0 && S0.status === 'open', L = awSessions();
  const chip = x => { const on = S0 && x.id === S0.id, d = new Date(x.starts_at); return `<button class="aws tap ${on ? 'on' : ''}" data-a="awPick" data-v="${x.id}">${x.status === 'open' ? '<i class="ldot"></i>' : ''}<small>${x.status === 'open' ? 'Live now' : isToday(x.starts_at) ? 'Today' : fmtDate(d, { weekday: 'short', month: 'short', day: 'numeric' })}</small><b>${esc(x.title || 'Open play')}</b></button>`; };
  return `<button class="awback tap" data-a="awBack">‹ All sessions</button><h1 class="title">${isLive || (S0 && isToday(S0.starts_at)) ? 'Tonight’s' : 'Past'} <span class="ser">Awards</span></h1>
  <p class="sub">${isLive ? '<span class="livep pill" style="margin:0 6px 0 0"><i></i>Live</span>Updates after every game. Tap a card to save it.' : S0 ? `${esc(S0.title || 'Open play')} · ${fmtDate(S0.starts_at, { weekday: 'long', month: 'short', day: 'numeric' })}. Tap a card to save it for your story or feed.` : 'Tap a card to see it and save it for your story or feed'}</p>

  ${summaryHTML()}
  ${D.admin && S0 ? (() => { const sp = S0.state && S0.state.spirit; return `<button class="spbtn glass tap" data-a="spiritOpen" data-v="${S0.id}"><span class="medal t-gold">${ic(I.trophy)}</span><span class="tx"><b>${sp && D.pm[sp.id] ? `Club Favourite · ${esc(P(sp.id).name)}` : 'Give the Club Favourite award'}</b><span>${sp ? 'Tap to change it' : 'Admins pick one player for the night'}</span></span></button>`; })() : ''}
  <div class="aw">${A.length ? A.map((it, i) => `<button class="awc glass tap ${tierOf(it) ? 'tr-' + tierOf(it) : ''}" data-a="story" data-v="${i}"><span class="medal">${ic(icon(it))}</span><span class="tx"><small>${esc(it.label)}</small><b style="display:flex;align-items:center;gap:8px">${it.ids.slice(0, 3).map(id => av(id, 24)).join('')}${esc(it.who)}</b><span>${esc(it.why)}</span></span><span class="go">${ic(I.arrow).replace('<svg', '<svg width="18" height="18"')}</span></button>`).join('') : '<div class="empty glass">Awards appear once games are scored.</div>'}</div>`;
}

const myLreq = () => D.me && (D.lreq || []).find(r => r.player_id === D.me.id && r.status === 'pending');
function me() {
  const p = D.me, all = ratings(), s0 = all[p.id] || { w: 0, l: 0, g: 0, r: p.rating0 ?? 3.2 }, lvLock = s0.g > 0 || p.rating_set != null, lv = p.rating0 == null && !lvLock ? null : lvlOf(+s0.r);
  const dark = document.documentElement.dataset.mode === 'dark';
  return `<h1 class="title">Your <span class="ser">Profile</span></h1><p class="sub">${D.owner ? 'Club owner' : D.admin ? 'Club admin' : 'Inside Out member'}</p>
  <div class="cols"><div class="c1 stick"><section class="pf glass"><div class="ph">${av(p.id, 104)}<label class="cam tap" aria-label="Change profile photo">${ic(I.cam)}<input type="file" accept="image/*" hidden data-c="photo"></label></div>
   <h2>${esc(p.name)}</h2><p>${lv ? lv + ' · rating ' + (+s0.r).toFixed(2) : 'Pick your level below'}</p>
   <p class="ptip">Your photo is used on award cards. Best: chest-up, facing the camera, good light.</p>
   <button class="btn sm tap" data-a="myCard">See my member card</button></section>
  ${(() => { const L = myCards(); return L.length ? `<div class="shead"><h2>Your cards</h2><span>${L.length}</span></div><div class="mycards">${L.map((it, i) => `<button class="myc glass tap" data-a="msOpen" data-v="${i}"><small>${esc(fmtDate(it.session.starts_at, { month: 'short', day: 'numeric' }))}</small><b>${esc(it.label)}</b></button>`).join('')}</div>` : ''; })()}
  <div class="grid3"><div class="tile glass"><b>${cnt(s0.g)}</b><span>Games</span></div><div class="tile glass"><b>${cnt(s0.w)}</b><span>Wins</span></div><div class="tile glass"><b>${(+s0.r).toFixed(2)}</b><span>Rating</span></div></div>
  </div><div class="c2"><div class="shead first"><h2>Personal info</h2></div><div class="settings glass">
   <div class="set"><span class="ic">${ic(I.person)}</span><label for="pname">Display name<small>Shown on courts and awards</small></label><input id="pname" type="text" maxlength="24" value="${esc(p.name)}" data-c="name"></div>
   <div class="set"><span class="ic">${ic(I.mixed)}</span><label>Gender<small>Optional. Only used for mixed doubles</small></label><div class="chips">${[['m', 'Man'], ['f', 'Woman']].map(([k, l]) => `<button aria-pressed="${p.gender === k}" data-a="myG" data-v="${k}">${l}</button>`).join('')}</div></div>
   <div class="set lvls"><span class="ic">${ic(I.target)}</span><label>Skill level<small>${lvLock ? '🔒 Set by your games. Moves up or down as your rating changes. Only an admin can change it' : lv ? 'Pick where you’re at. You can change it until your first game' : 'Pick where you’re at. Locks after your first game'}</small></label><div class="chips ${lvLock ? 'lvlock' : ''}">${LEVELS.map(l => `<button aria-pressed="${lv === l[1]}" data-a="${lvLock ? 'lvlLocked' : 'setlvl'}" data-v="${l[0]}" title="${esc(l[2])}" aria-label="${l[1]}">${l[1] === 'Intermediate' ? 'Interm' : l[1]}</button>`).join('')}</div>
   ${lvLock ? (() => { const r = myLreq(); return r ? `<div class="lreq sent"><span>⏳ Request sent: <b>${LEVELS.find(l => l[0] === r.level)[1]}</b><small>Waiting for an admin to approve</small></span><button class="btn sm ghost tap" data-a="lrCancel" data-v="${r.id}">Cancel request</button></div>` : `<div class="lreq"><span>Think your level is off?</span><button class="btn sm ghost tap" data-a="sheet" data-v="lvlReq">Request a change</button></div>`; })() : ''}</div>
   <div class="set"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg></span><label for="ig">Instagram<small>Shown on your award cards so people can tag you</small></label><input id="ig" type="text" maxlength="31" placeholder="@yourhandle" autocapitalize="off" autocorrect="off" value="${esc(p.instagram ? '@' + p.instagram : '')}" data-c="ig"></div>
   <div class="set"><span class="ic">${ic(I.trophy)}</span><label for="dupr">DUPR ID<small>Optional, for rated play later</small></label><input id="dupr" type="text" maxlength="12" placeholder="e.g. 4KX92M" value="${esc(p.dupr_id || '')}" data-c="dupr"></div>
  </div>
  <div class="shead"><h2>Preferences</h2></div><div class="settings glass">
   <div class="set"><span class="ic">${ic(I.moon)}</span><label>Appearance<small>${modePref() === 'system' ? 'Matches your phone’s setting' : modePref() === 'dark' ? 'Always dark' : 'Always light'}</small></label><div class="chips">${[['light', 'Light'], ['dark', 'Dark'], ['system', 'System']].map(([k, l]) => `<button aria-pressed="${modePref() === k}" data-a="themeSet" data-v="${k}">${l}</button>`).join('')}</div></div>
   <div class="set colors"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A5.6 5.6 0 0 0 22 9.8C22 5.5 17.5 2 12 2z"/></svg></span><label>Color<small>Changes the app on your phone, and the colour of your Clean award cards.</small></label>
    <div class="swrow">${ACCENTS.map(([k, l, g]) => `<button class="acsw tap" aria-pressed="${accentPref() === k}" data-a="accentSet" data-v="${k}" aria-label="${l} color"><span class="swc" style="background:${g}"></span><span>${l}</span></button>`).join('')}</div></div>
   <div class="set"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg></span><label>Sounds<small>Subtle effects for refresh, messages and wins</small></label><div class="chips"><button aria-pressed="${sfxOn()}" data-a="sfxSet" data-v="on">On</button><button aria-pressed="${!sfxOn()}" data-a="sfxSet" data-v="off">Off</button></div></div>
   <div class="set"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/></svg></span><label>Notifications<small id="nsub">${notifSub()}</small></label><div class="chips" id="nchips">${notifChips()}</div></div>
  </div>
  ${D.admin ? `<div class="shead"><h2>Club admin</h2><span>${D.admins.length} admin${D.admins.length === 1 ? '' : 's'}</span></div><div class="settings glass">
   ${D.owner ? PAYM.map(([k, l]) => `<div class="set"><span class="ic">${ic(I.qr)}</span><label>Club ${l} QR<small>${D.club['qr_' + k] ? 'Set. Members pay here to join' : 'Not set. Upload the QR from the ' + l + ' app'}</small></label><div class="sbtns">${D.club['qr_' + k] ? `<button class="btn sm ghost tap" data-a="qrDel" data-v="${k}" aria-label="Remove ${l} QR">×</button>` : ''}<label class="btn sm tap" style="cursor:pointer">${D.club['qr_' + k] ? 'Change' : 'Upload'}<input type="file" accept="image/*" hidden data-c="qrUp" data-m="${k}"></label></div></div>`).join('') : ''}
   ${D.owner ? `<div class="set"><span class="ic">${ic(I.cam)}</span><label>Club court photo<small>${D.club.court_photo ? 'Set. Award cards, and Home when a location has no photo' : 'Not set. Used on award cards, and on Home when a location has no photo'}</small></label><label class="btn sm tap" style="cursor:pointer">${D.club.court_photo ? 'Change' : 'Upload'}<input type="file" accept="image/*" hidden data-c="courtPhoto"></label></div>` : ''}
   <div class="set"><span class="ic">${PIN.replace(/14/g, '22')}</span><label>Court locations<small>${(D.locs || []).length} saved · ${(D.locs || []).filter(l => l.photo).length} with photos</small></label><button class="btn sm tap" data-a="sheet" data-v="locs">Manage</button></div>
   <div class="set"><span class="ic">${ic(I.users)}</span><label>Members and admins<small>${D.players.filter(p => p.user_id).length} members · ${D.players.filter(p => !p.user_id).length} guests</small></label><button class="btn sm tap" data-a="sheet" data-v="members">Manage</button></div>
  </div>` : ''}
  <div class="shead"><h2>Account</h2></div><div class="settings glass">
   ${D.realAdmin && !U.asMember ? `<div class="set"><span class="ic">${ic(I.users)}</span><label>View as member<small>See the app the way members do. Switch back anytime.</small></label><button class="btn sm tap" data-a="asMember">Preview</button></div>` : ''}
   ${INSTALL && !STANDALONE ? `<div class="set"><span class="ic">${ic(I.arrow)}</span><label>Install the app<small>Adds Inside Out to your home screen, like a regular app</small></label><button class="btn sm tap" data-a="installApp">Install</button></div>` : ''}
   <div class="set"><span class="ic">${ic(I.out)}</span><label>Sign out<small>${esc(D.user.email || '')}</small></label><button class="btn sm ghost tap" data-a="signOut">Sign out</button></div>
  </div></div></div>`;
}

// ---------- award cards (editorial) ----------
let CUR = [], SR = '916';
// Card colour: your own cards and awards start in your Profile colour, the club's night cards start in club green
let SAC = null, SV = null; const cmode = it => SV || (it && it.k === 'poster' ? 'dark' : cardMode(it)); const cacc = it => SAC || (it && ['open', 'cover', 'podium', 'board', 'poster'].includes(it.k) ? 'club' : accentPref());
// TEMPORARY: a made-up night with the real members, only for admins and only on this screen (nothing is saved)
function sampleDeck() {
  const mem = D.players.filter(p => p.user_id && !p.demo); if (mem.length < 4) return [];
  const S = sampleNight(mem, D.session), x = { session: S.session, smp: S.games, res: S.res }, nm = ids => ids.map(id => P(id).name).join(' & '), me = D.me.id;
  const row = S.res.rows.find(r => r.id === me), mk = (k, label, o = {}) => ({ k, label, who: o.ids ? nm(o.ids) : S.session.title, why: '', ids: [], ...x, ...o });
  let best = null; S.games.forEach(g => { const T = g.team_a.includes(me) ? 1 : g.team_b.includes(me) ? -1 : 0, m = (g.score_a - g.score_b) * T; if (m > 0 && (!best || m > best.m)) best = { m, s: `${Math.max(g.score_a, g.score_b)}–${Math.min(g.score_a, g.score_b)}` }; });
  const ms = (label, m) => mk('ms', label, { ids: [me], m });
  return [mk('open', 'Opening slide'), mk('cover', 'Tonight’s winners'), ...S.awards.map(({ a, rows }) => mk('award', a.title, { ids: a.ids, a, res: { ...S.res, rows } })), mk('podium', 'The podium'), mk('board', 'Standings'),
    ...(row ? [mk('night', 'Your night', { ids: [me], a: { r: row, best } })] : []), ms('First serve', { k: 'welcome', n: 5, w: 3 }), ms('First win', { k: 'wins', n: 1 }), ms('Milestone', { k: 'games', n: 50 }), ms('Level up', { k: 'level', lv0: 'Intermediate', r0: 3.96, lv: 'Advanced', r: 4.02 }), mk('member', 'Member card', { ids: [me] })];
}
// Card date: 02 JAN 27, always Philippine time
const cardDay = d => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { day: '2-digit', month: 'short', year: '2-digit', timeZone: TZ }).formatToParts(new Date(d || Date.now())).map(x => [x.type, x.value])); return `${p.day} ${p.month} ${p.year}`.toUpperCase(); };
async function cardHTML(it, opt) {
  if (it.k === 'poster') return withBg(posterCard({ ...it.d, theme: opt.accent, light: opt.mode === 'light', photo: it.d.photo && await prepPhoto(it.d.photo, 1600, opt.accent !== 'club').catch(() => null) }, opt.r, it.style), opt.accent);
  const s = it.session || aSess(), sid = s && s.id, res = it.res || (sid && sessAwards(sid, s.state)) || { rows: [], awards: [] };
  const day = x => cardDay(x), all = it.smp ? [{ id: sid }] : season(), mine = (g, id) => g.team_a.includes(id) || g.team_b.includes(id);
  const inOrder = (it.smp || D.games).slice().sort((a, b) => a.created_at < b.created_at ? -1 : 1), sg = inOrder.filter(g => g.session_id === sid);
  return setCard({ ...it, res }, {
    P, photo: prepPhoto, member: memberData, gameCount: sg.length, isFirstSession: !!all.length && all[0].id === sid,
    meta: { session: s ? (s.title || 'Open play') + (D.casual.has(s.id) && !/quick play/i.test(s.title || '') ? ' · Quick play' : '') : 'Open play', venue: (s && s.venue) || D.club.venue || '', day: day(s && s.starts_at), group: (s && s.group_photo) || null },
    matches: id => sg.filter(g => mine(g, id)).map(g => { const A = g.team_a.includes(id), me = A ? g.score_a : g.score_b, op = A ? g.score_b : g.score_a; return { w: me > op, s: `${me}–${op}` }; }),
    firstGame: id => { const g = inOrder.find(x => mine(x, id)); return g ? day(g.created_at) : ''; }
  }, opt.r, opt.accent, opt.mode);
}
function storyHTML(i) {
  const A = CUR, a = A[i]; if (!a) return '';
  const nav = (j, l, t) => `<button class="btn ghost tap" data-a="storyNav" data-v="${j}" style="background:rgba(255,255,255,.15);color:#fff;flex:0 0 52px;width:52px;min-width:52px;padding:0" aria-label="${t}">${l}</button>`;
  const seg = (act, cur, opts) => `<div class="svar" data-v="${cur === opts[0][0] ? 'light' : 'dark'}"><span class="th"></span>${opts.map(o => `<button aria-pressed="${cur === o[0]}" data-a="${act}" data-v="${o[0]}">${o[1]}</button>`).join('')}</div>`;
  return `<div class="story-wrap" data-a="storyClose" data-i="${i}"><button class="shx stx tap" data-a="storyX" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
  <div class="stog">${seg('storySize', SR, [['916', 'Story 9:16'], ['45', 'Post 4:5']])}</div>
  <div class="sacc">${seg('storyVar', cmode(a), [['light', 'Light'], ['dark', 'Dark']])}${ACCENTS.map(([k, l, g]) => `<button class="tap" aria-pressed="${cacc(a) === k}" data-a="storyAcc" data-v="${k}" aria-label="${l} colour"><i style="background:${g}"></i></button>`).join('')}</div>
  <div class="sbox" role="img" aria-label="${esc(a.label)} ${a.k === 'poster' ? 'poster' : 'card'} for ${esc(a.who)}"><div class="sload">Loading…</div></div>
  ${A.length > 1 ? `<div class="sdots">${A.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')}</div>` : ''}
  <div class="story-acts">${A.length > 1 ? nav(i - 1 < 0 ? A.length - 1 : i - 1, '‹', 'Previous card') : ''}<button class="btn tap" data-a="share" style="background:#FEFEFE;color:#023020"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg> Save image</button>${a.k === 'poster' && navigator.canShare ? `<button class="btn ghost tap" data-a="invShare" style="background:rgba(255,255,255,.15);color:#fff;flex:0 0 52px;width:52px;min-width:52px;padding:0" aria-label="Share with the app link"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg></button>` : ''}${A.length > 1 ? nav((i + 1) % A.length, '›', 'Next card') : ''}</div>${D.admin && clubCards().length > 1 ? `<button class="sall tap" data-a="saveAll">${SALL ? `Save all ${SALL.length} cards now` : `Save all ${clubCards().length} club cards`}</button><p class="sallh">${SALL ? 'Ready. Tap again to save them.' : 'Uses the size and colours picked above. Personal cards are left out.'}</p>` : ''}</div>`;
}
const cardH = () => SR === '45' ? 450 : 640;
function fitStory() {
  const bx = document.querySelector('.sbox'); if (!bx) return;
  const H = cardH(), k = Math.min((innerWidth - 40) / 360, (innerHeight - 250 - (document.querySelector('.sall') ? 74 : 0)) / H, 1.2);
  bx.style.width = 360 * k + 'px'; bx.style.height = H * k + 'px';
  const c = bx.querySelector('.ed'); if (c) { c.style.transform = `scale(${k})`; c.style.transformOrigin = '0 0'; }
}
addEventListener('resize', fitStory);
let drawSeq = 0;
async function drawStory(mode = 'tweak') {
  const w = $('.story-wrap'); if (!w) return;
  const it = CUR[+w.dataset.i], bx = w.querySelector('.sbox'), seq = ++drawSeq;
  fitStory();
  const html = await cardHTML(it, { r: SR, accent: cacc(it), mode: cmode(it) });
  if (seq !== drawSeq || !bx.isConnected) return;
  bx.innerHTML = html; fitStory();
  await cardFonts();
  fitCards(bx);
  cardMotion(bx, it, mode);
}
// Motion in the card viewer: cards rise in, gold cards get a shine, the member card tilts, and your own big moments get confetti
function cardMotion(bx, it, mode) {
  bx.classList.toggle('tilt', !!(it && it.k === 'member'));
  if (RM || mode === 'tweak') return;
  bx.classList.remove('pop', 'swap'); void bx.offsetWidth; bx.classList.add(mode === 'nav' ? 'swap' : 'pop');
  bx.querySelector('.cshine')?.remove();
  if (bx.querySelector('.t-gold')) { const sh = document.createElement('i'); sh.className = 'cshine'; bx.append(sh); setTimeout(() => sh.remove(), 2200); }
  const me = D.me && D.me.id, mine = it && me && (it.ids || []).includes(me);
  const big = it && ((it.k === 'award' && ['mvp', 'bagel', 'flawless', 'spirit', 'pom', 'mi'].includes(it.a && it.a.k)) || (it.k === 'ms' && it.m && (it.m.k === 'welcome' || it.m.k === 'level' || (it.m.k === 'wins' && it.m.n === 1) || it.m.n >= 50)));
  if (mine && big) {
    const key = 'iopc-cf-' + ((it.session && it.session.id) || '') + '-' + it.label;
    let seen = false; try { seen = !!localStorage.getItem(key); localStorage.setItem(key, '1'); } catch (e) { }
    if (!seen) setTimeout(() => confetti(), 350);
  }
}
// Member card tilts with your finger (and with the phone on Android)
(() => {
  const set = (bx, rx, ry, gx, gy) => { bx.style.setProperty('--rx', rx + 'deg'); bx.style.setProperty('--ry', ry + 'deg'); bx.style.setProperty('--gx', gx + '%'); bx.style.setProperty('--gy', gy + '%'); };
  addEventListener('pointermove', e => {
    if (RM) return; const bx = e.target.closest && e.target.closest('.sbox.tilt'); if (!bx) return;
    const r = bx.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    set(bx, ((.5 - py) * 14).toFixed(2), ((px - .5) * 14).toFixed(2), (px * 100).toFixed(0), (py * 100).toFixed(0));
  }, { passive: true });
  addEventListener('pointerleave', () => document.querySelectorAll('.sbox.tilt').forEach(bx => set(bx, 0, 0, 50, 30)), true);
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') document.querySelectorAll('.sbox.tilt').forEach(bx => set(bx, 0, 0, 50, 30)); }, true);
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function') {
    addEventListener('deviceorientation', e => {
      if (RM || e.beta == null) return; const bx = document.querySelector('.sbox.tilt'); if (!bx) return;
      const ry = Math.max(-8, Math.min(8, (e.gamma || 0) / 3)), rx = Math.max(-8, Math.min(8, ((e.beta || 0) - 45) / -4));
      set(bx, rx.toFixed(2), ry.toFixed(2), (50 + ry * 5).toFixed(0), (30 - rx * 5).toFixed(0));
    }, { passive: true });
  }
})();
function showStory(i, list) { if (list) { SALL = null; CUR = list; SAC = null; SV = null; } $('#story').innerHTML = storyHTML(i); drawStory('open'); }
// Next / previous card: keep the viewer and the current card on screen, swap in the new card when it's ready
function navStory(i) {
  const w = $('.story-wrap'); if (!w || !CUR[i]) return showStory(i);
  const old = +w.dataset.i, t = document.createElement('div'); t.innerHTML = storyHTML(i);
  const nw = t.firstElementChild; w.dataset.i = i;
  for (const sel of ['.stog', '.sacc', '.sdots', '.story-acts']) { const a = w.querySelector(sel), b = nw.querySelector(sel); if (a && b) a.replaceWith(b); }
  const bx = w.querySelector('.sbox'), nb = nw.querySelector('.sbox'); if (bx && nb) { bx.setAttribute('aria-label', nb.getAttribute('aria-label')); bx.dataset.dir = (i > old && !(old === 0 && i === CUR.length - 1)) || (old === CUR.length - 1 && i === 0) ? '1' : '-1'; }
  drawStory('nav');
}

// Save the card as a clean PNG: 1080x1920 (story) or 1080x1350 (post), nothing else from the screen
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Admins: every club card of the night (not the personal ones) as images, in the size, colour and mode picked in the viewer
const CLUBK = ['open', 'cover', 'award', 'podium', 'board'];
let SALL = null;
const clubCards = () => (CUR || []).filter(it => CLUBK.includes(it.k));
async function saveAll(btn) {
  if (btn.disabled) return;
  if (SALL) return sendAll(SALL, btn);
  const L = clubCards(); if (!L.length) return;
  const label = btn.textContent; btn.disabled = true;
  const H = cardH(), host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:360px;height:${H}px;overflow:hidden;pointer-events:none`;
  document.body.append(host);
  const slug = x => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const files = [];
  try {
    await cardFonts();
    const { domToBlob } = await import('modern-screenshot');
    const opts = { width: 360, height: H, scale: 3, type: 'image/png', font: { cssText: await cardFontCSS() } };
    for (let i = 0; i < L.length; i++) {
      const it = L[i]; btn.textContent = `Making ${i + 1} of ${L.length}…`;
      host.innerHTML = await cardHTML(it, { r: SR, accent: cacc(it), mode: cmode(it) });
      fitCards(host);
      const card = host.querySelector('.ed'); if (!card) continue;
      if (IOS) await domToBlob(card, opts);
      const blob = await domToBlob(card, opts);
      files.push(new File([blob], `insideout-${String(i + 1).padStart(2, '0')}-${slug(it.label)}-${slug(it.who)}-${SR === '45' ? '4x5' : '9x16'}.png`, { type: 'image/png' }));
    }
  } catch (e) { console.error(e); toast('Couldn’t make the images. Try again.', true); host.remove(); btn.disabled = false; btn.textContent = label; return; }
  host.remove(); btn.disabled = false;
  if (navigator.canShare && navigator.canShare({ files })) { SALL = files; btn.textContent = `Save all ${files.length} cards now`; const h = btn.nextElementSibling; if (h) h.textContent = 'Ready. Tap again to save them.'; play('success'); }
  else sendAll(files, btn);
}
async function sendAll(files, btn) {
  if (navigator.canShare && navigator.canShare({ files })) {
    try { await navigator.share({ files }); SALL = null; toast(IOS ? `Tap “Save ${files.length} Images” to add them to Photos` : 'Cards shared', false); }
    catch (e) { if (e.name === 'AbortError') return; downloadAll(files); SALL = null; }
  } else { downloadAll(files); SALL = null; }
  const w = $('.story-wrap'); if (w) { btn.textContent = `Save all ${files.length} club cards`; const h = btn.nextElementSibling; if (h) h.textContent = 'Uses the size and colours picked above. Personal cards are left out.'; }
}
function salReset() { if (!SALL) return; SALL = null; const b = $('.sall'); if (b) { b.textContent = `Save all ${clubCards().length} club cards`; const h = b.nextElementSibling; if (h) h.textContent = 'Uses the size and colours picked above. Personal cards are left out.'; } }
function downloadAll(files) {
  files.forEach((f, i) => setTimeout(() => { const u = URL.createObjectURL(f), l = document.createElement('a'); l.href = u; l.download = f.name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000); }, i * 400));
  toast(`${files.length} images saved to your downloads`, false);
}
async function saveCard(btn, shareText) {
  const src = document.querySelector('.sbox .ed'); if (!src || btn.disabled) return;
  const label = btn.innerHTML; btn.disabled = true; btn.textContent = shareText ? '…' : 'Making image…';
  const H = cardH(), host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:360px;height:${H}px;overflow:hidden;pointer-events:none`;
  const card = src.cloneNode(true); card.style.transform = 'none';
  host.append(card); document.body.append(host);
  try {
    await cardFonts();
    fitCards(host);
    const { domToBlob } = await import('modern-screenshot');
    const opts = { width: 360, height: H, scale: 3, type: 'image/png', font: { cssText: await cardFontCSS() } };
    if (IOS) await domToBlob(card, opts); // first pass warms up fonts and photos in Safari
    const blob = await domToBlob(card, opts);
    const w = $('.story-wrap'), a = CUR[+(w?.dataset.i || 0)] || {};
    const slug = x => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const name = `insideout-${slug(a.label)}-${slug(a.who)}-${SR === '45' ? '4x5' : '9x16'}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    if (shareText && navigator.canShare && navigator.canShare({ files: [file], text: shareText })) {
      try { await navigator.share({ files: [file], text: shareText }); }
      catch (e) { if (e.name !== 'AbortError') showSaved(blob); }
    } else if (IOS && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); toast('Tap “Save Image” to add it to Photos'); }
      catch (e) { if (e.name !== 'AbortError') showSaved(blob); }
    } else {
      const u = URL.createObjectURL(blob), l = document.createElement('a');
      l.href = u; l.download = name; document.body.append(l); l.click(); l.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
      toast('Image saved to your downloads');
    }
  } catch (e) { console.error(e); toast('Couldn’t make the image. Try again.', true); }
  finally { host.remove(); btn.disabled = false; btn.innerHTML = label; }
}
// Resize a picked photo and upload it to storage; returns its public URL
async function uploadPhoto(file, path, max = 1600, bucket = 'avatars') {
  const u = URL.createObjectURL(file), im = new Image();
  await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = u; });
  const k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement('canvas');
  cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
  cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u);
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .86));
  const { error } = await sb.storage.from(bucket).upload(path, blob, { upsert: bucket === 'avatars', contentType: 'image/jpeg' });
  if (error) throw error;
  if (bucket !== 'avatars') return path;
  return sb.storage.from('avatars').getPublicUrl(path).data.publicUrl + '?v=' + Date.now();
}
// Fallback: show the finished image so it can be saved with a long-press
function showSaved(blob) {
  const u = URL.createObjectURL(blob), v = document.createElement('div');
  v.className = 'pview'; v.innerHTML = `<img src="${u}" alt="Story card" style="max-height:80vh"><p style="position:absolute;bottom:calc(24px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;color:#fff;font-size:14px">Press and hold the image, then tap “Save to Photos”</p><button class="tap" aria-label="Close">✕</button>`;
  v.querySelector('button').onclick = () => { v.remove(); URL.revokeObjectURL(u); };
  document.body.append(v);
}

// ---------- sheets ----------
const preQR = {};
const PAYM = [['gcash', 'GCash'], ['maya', 'Maya'], ['maribank', 'MariBank']];
const payName = m => m === 'venue' ? 'Pay at venue' : (PAYM.find(x => x[0] === m) || PAYM[0])[1];
const isV = c => c && c.method === 'venue';
// Pay-at-venue players: "Confirm spot" puts them on the joined list; the payment stays open until "Mark paid"
const onList = c => !!(c && c.session_id && (c.guests_only ? (c.guest_ids || []).length > 0 : ((sessById(c.session_id) || {}).state?.checked || []).includes(c.player_id)));
const owes = (sid, id) => (D.allClaims || []).find(c => c.session_id === sid && c.player_id === id && c.status === 'pending' && isV(c));
const waiting = c => c.status === 'pending' && !(isV(c) && onList(c)); // still needs an admin before they count as joined
const refLine = c => isV(c) ? '<span class="ref vref">Pays at the venue</span>' : `<span class="ref">Ref ${esc(c.ref)}</span>`;
const okBtn = (c, a = 'claimOk') => a === 'claimOk' && isV(c) && !onList(c) ? `<button class="btn sm tap" data-a="venueAdd" data-v="${c.id}">Confirm spot</button>` : `<button class="btn sm tap" data-a="${a}" data-v="${c.id}">${isV(c) ? 'Mark paid' : 'Confirm'}</button>`;
const noBtn = (c, a) => isV(c) ? `<button class="btn sm ghost tap" data-a="${a === 'regNo' ? 'regRel' : 'venueRel'}" data-v="${c.id}">Release</button>` : (a === 'regNo' ? `<button class="btn sm ghost tap" data-a="regNo" data-v="${c.id}">Reject</button>` : `<button class="btn sm ghost tap" data-a="sheet" data-v="reject:${c.id}">Reject</button>`);
const venueLeft = s => s.venue_cap == null ? null : Math.max(0, s.venue_cap - (D.allClaims || []).filter(c => c.session_id === s.id && c.status === 'pending' && isV(c)).reduce((a, c) => a + cSlots(c), 0));
const payAvail = () => PAYM.filter(([k]) => D.club['qr_' + k]);
const paidHow = id => { const c = (D.claims || []).find(k => k.player_id === id && k.status === 'confirmed'); return c ? payName(c.method) : 'QR'; };
// ===== Pre-orders (jerseys and other club merch) =====
const poOpen = x => x.status === 'open' && (!x.closes_at || Date.parse(x.closes_at) > Date.now());
const itemsTxt = it => it.map(j => `${j.cut} ${j.size}${j.name ? ' · “' + j.name + '”' : ''}`).join(', ');
const ordSt = o => o.status === 'confirmed' ? '<i class="paid">✓ Confirmed</i>' : o.status === 'pending' ? '<i class="pend">Waiting for confirmation</i>' : `<i class="rej">Not confirmed${o.reason ? ': ' + esc(o.reason) : ''}</i>`;
function preorderCards() {
  const L = (D.preorders || []).filter(x => poOpen(x) || D.admin || (D.orders || []).some(o => o.preorder_id === x.id && o.user_id === D.user.id));
  if (!L.length) return '';
  return `<div class="shead"><h2>Pre-orders</h2><span>Club merch</span></div><div class="pogrid">${(U.more.po ? L : L.slice(0, 4)).map(x => {
    const mine = (D.orders || []).filter(o => o.preorder_id === x.id && o.user_id === D.user.id && o.status !== 'rejected');
    const pend = D.admin ? (D.orders || []).filter(o => o.preorder_id === x.id && o.status === 'pending').length : 0;
    const open = poOpen(x);
    const st = !open ? 'Closed' : x.closes_at ? 'Closes ' + fmtDate(x.closes_at, { month: 'short', day: 'numeric' }) : '';
    return `<div class="pocard glass"><button class="poimg tap" data-a="sheet" data-v="po:${x.id}" aria-label="View ${esc(x.title)}">${x.images[0] ? `<img src="${x.images[0]}" alt="" loading="lazy">` : ic(I.shirt)}${st ? `<i class="pobadge ${open ? '' : 'off'}">${st}</i>` : ''}${mine.length ? '<i class="pobadge mine">Ordered</i>' : ''}${x.images.length > 1 ? `<i class="pocount">${x.images.length} photos</i>` : ''}</button>
      <div class="tx"><b>${esc(x.title)}</b><span>${x.kind ? esc(x.kind) : 'Club merch'}</span><strong>${peso(x.price)}</strong></div>
      ${open || mine.length ? `<button class="btn sm tap pobuy" data-a="sheet" data-v="po:${x.id}">${mine.length ? 'View order' : 'Order'}</button>` : ''}
      ${pend ? `<button class="btn sm tap poconf" data-a="sheet" data-v="poAdmin:${x.id}">💳 ${pend} to confirm</button>` : ''}
      ${D.admin ? `<div class="ua2"><button class="btn sm ghost tap" data-a="sheet" data-v="poAdmin:${x.id}">Orders</button><button class="btn sm ghost tap" data-a="sheet" data-v="poEdit:${x.id}">Edit</button></div>` : ''}</div>`; }).join('')}</div>${moreBtn('po', L.length, 4)}`;
}
function poHTML() {
  const o = U.sheet, x = (D.preorders || []).find(y => y.id === o.id); if (!x) return '<h2>Not found</h2>';
  const mine = (D.orders || []).filter(k => k.preorder_id === x.id && k.user_id === D.user.id), open = poOpen(x);
  if (o.step === 'form') {
    const it = o.items;
    return `<h2>${esc(x.title)}</h2><p>${peso(x.price)} each. Add one per jersey, e.g. if you’re ordering for family too.</p>
    ${x.size_chart ? `<button class="lnk tap" data-a="imgOpen" data-v="${esc(x.size_chart)}" style="margin-bottom:6px">View size chart ›</button>` : ''}
    ${it.map((j, i) => `<div class="poitem glass"><div class="hd"><b>Item ${i + 1}</b>${it.length > 1 ? `<button class="x tap" data-a="poDelItem" data-v="${i}" aria-label="Remove item ${i + 1}">×</button>` : ''}</div>
      <div class="chips">${x.cuts.map(c => `<button aria-pressed="${j.cut === c}" data-a="poSet" data-v="${i}|cut|${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="chips sz">${x.sizes.map(z => `<button aria-pressed="${j.size === z}" data-a="poSet" data-v="${i}|size|${esc(z)}">${esc(z)}</button>`).join('')}</div>
      <label class="fld">Name on jersey<input data-c="poName" data-i="${i}" maxlength="14" autocapitalize="characters" placeholder="Optional, up to 14 letters" value="${esc(j.name || '')}"></label>
      ${j.name ? `<div class="jprev"><span>${esc(j.name.toUpperCase())}</span></div>` : ''}</div>`).join('')}
    ${it.length < 10 ? `<button class="btn ghost wide tap" data-a="poAddItem" style="margin-top:10px">+ Add another</button>` : ''}
    <div class="potot"><span>${it.length} item${it.length > 1 ? 's' : ''}</span><b>${peso(x.price * it.length)}</b></div>
    <button class="btn wide tap" data-a="poToPay">Continue to payment</button>`;
  }
  if (o.step === 'pay') {
    const av2 = payAvail(), m = o.m && D.club['qr_' + o.m] ? o.m : (av2[0] || PAYM[0])[0], qr = D.club['qr_' + m];
    if (!av2.length) return `<h2>Payment not set up</h2><p>Ask the club owner to add a GCash, Maya or MariBank QR.</p>`;
    return `<h2>Pay ${peso(x.price * o.items.length)}</h2><p>${o.items.length}× ${esc(x.title)}: ${esc(itemsTxt(o.items))}</p>
    ${av2.length > 1 ? `<div class="chips mtog">${av2.map(([k, l]) => `<button aria-pressed="${m === k}" data-a="poM" data-v="${k}">${l}</button>`).join('')}</div>` : ''}
    <div class="qrbox qload"><div class="qbar" role="progressbar" aria-label="Loading QR code"><i></i></div><span class="qtxt">Loading QR code…</span><img src="${qr}" alt="Club ${payName(m)} QR code" onload="this.parentNode.classList.add('ok')" onerror="this.parentNode.classList.add('bad')"></div>
    <button class="btn ghost wide tap" data-a="saveQR" style="margin-bottom:18px">Save QR to photos</button>
    <label class="fld">Reference number<input id="mRef" autocomplete="off" autocapitalize="characters" placeholder="From your payment receipt" value="${esc(o.ref || '')}"></label>
    <label class="fld">Screenshot of the receipt<span class="proofpick tap" id="mPick">${o.file ? `<img src="${o.prev}" alt="Receipt">` : '<b>Choose screenshot</b>'}<input type="file" accept="image/*" hidden data-c="proof"></span></label>
    <button class="btn wide tap" data-a="poSend" style="margin-top:14px">Send order and proof</button>
    <button class="btn ghost wide tap" data-a="poBack">Back</button>`;
  }
  return `${x.images.length ? `<div class="pocar" style="--ar:${x.photo_shape || '4/5'}"><div class="pogal" id="poGal">${x.images.map((u, i) => `<button class="tap" data-a="imgOpen" data-v="${esc(u)}" aria-label="Photo ${i + 1} of ${x.images.length}"><img src="${u}" alt="${esc(x.title)} design" ${i ? 'loading="lazy"' : ''} draggable="false"></button>`).join('')}</div>${x.images.length > 1 ? `<div class="podots" id="poDots">${x.images.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}</div>` : ''}
  <h2>${esc(x.title)}</h2><p class="pomet">${x.kind ? esc(x.kind) + ' · ' : ''}${peso(x.price)} each · ${open ? (x.closes_at ? 'orders close ' + fmtDate(x.closes_at, { weekday: 'short', month: 'short', day: 'numeric' }) : 'orders open') : 'orders closed'}</p>
  ${x.description ? `<p class="podesc">${esc(x.description)}</p>` : ''}
  ${x.size_chart ? `<button class="lnk tap" data-a="imgOpen" data-v="${esc(x.size_chart)}">View size chart ›</button>` : ''}
  ${mine.length ? `<div class="shead"><h2 style="font-size:15px">Your orders</h2></div><div class="list">${mine.map(k => `<div class="qrow glass"><div class="tx"><b>${k.items.length}× · ${peso(k.amount)}</b><span>${esc(itemsTxt(k.items))}</span><span>${ordSt(k)}</span></div>${k.status === 'pending' ? `<button class="btn sm ghost danger tap" data-a="poCancel" data-v="${k.id}">Cancel</button>` : ''}</div>`).join('')}</div>` : ''}
  ${open ? `<button class="btn wide tap" data-a="poStart" style="margin-top:14px">${mine.some(k => k.status !== 'rejected') ? 'Order more' : 'Order now'}</button>` : ''}
  ${D.admin ? `<div class="row2" style="margin-top:10px"><button class="btn ghost tap" data-a="sheet" data-v="poEdit:${x.id}">Edit</button><button class="btn ghost tap" data-a="sheet" data-v="poAdmin:${x.id}">Orders</button></div>` : ''}`;
}
// Keep what the admin typed when the form re-draws (e.g. after adding a photo)
const PO_KINDS = ['Polo shirt', 'T-shirt', 'Sleeveless', 'Long sleeves', 'Shorts'];
function poDraft() { if (U.sheet?.k !== 'poNew' || !$('#pT')) return; U.sheet.d = { kindOther: $('#pKo')?.value || '', title: $('#pT').value, description: $('#pD').value, price: $('#pP').value, cd: $('#pC').value, cuts: $('#pCuts').value, sizes: $('#pSz').value }; }
function poNewHTML() {
  const o = U.sheet, x0 = o.id ? D.preorders.find(y => y.id === o.id) : null, dr = o.d;
  const x = dr ? { ...x0, title: dr.title, description: dr.description, price: dr.price, cuts: dr.cuts.split(','), sizes: dr.sizes.split(',') } : x0;
  const dv = dr ? dr.cd : x0?.closes_at ? mnl(x0.closes_at).ymd : '';
  return `<h2>${x0 ? 'Edit pre-order' : 'New pre-order'}</h2><p>Members order and pay upfront. You confirm each payment.</p>
  <label class="fld">Item name<input id="pT" maxlength="60" placeholder="Club jersey 2027" value="${esc(x?.title || '')}"></label>
  ${(() => { const k = o.kind !== undefined ? o.kind : (x0?.kind || ''), isO = k && !PO_KINDS.includes(k), sel = isO || o.kindO ? 'Other' : k;
    return `<div class="fld">Type<div class="chips kinds">${[...PO_KINDS, 'Other'].map(t => `<button aria-pressed="${sel === t}" data-a="poKind" data-v="${t}">${t}</button>`).join('')}</div>
    ${sel === 'Other' ? `<input id="pKo" maxlength="30" placeholder="e.g. Cap, towel, hoodie" value="${esc(dr?.kindOther ?? (isO ? k : ''))}" style="margin-top:8px">` : ''}</div>`; })()}
  <label class="fld">Details (optional)<textarea id="pD" class="dbox" maxlength="3000" rows="7" data-c="grow" placeholder="Fabric, release date, pickup info…">${esc(x?.description || '')}</textarea><small class="ccount" id="pDc">${(x?.description || '').length} / 3000</small></label>
  <div class="row2"><label class="fld">Price (₱)<input id="pP" type="number" min="1" value="${x?.price || ''}"></label><label class="fld">Orders close<input id="pC" type="date" value="${dv}"></label></div>
  <label class="fld">Cuts<input id="pCuts" value="${esc((x?.cuts || ["Men's", "Women's"]).map(t => t.trim()).join(', '))}"></label>
  <label class="fld">Sizes<input id="pSz" value="${esc((x?.sizes || ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL']).map(t => t.trim()).join(', '))}"></label>
  <div class="fld">Design photos <small>(up to 5, e.g. front and back)</small>
    <div class="poups">${o.imgs.map((u, i) => `<span class="pu"><img src="${u}" alt=""><button class="tap" data-a="poImgDel" data-v="${i}" aria-label="Remove photo">×</button></span>`).join('')}${o.imgs.length < 5 ? `<label class="pu add tap">+<input type="file" accept="image/*" multiple hidden data-c="poImg"></label>` : ''}</div></div>
  ${(() => { const sh = o.shape || x0?.photo_shape || '4/5'; return `<div class="fld">Photo shape<div class="chips kinds full">${[['4/5', '4:5 Portrait'], ['1/1', '1:1 Square']].map(([k, l]) => `<button aria-pressed="${sh === k}" data-a="poShape" data-v="${k}">${l}</button>`).join('')}</div><small style="display:block;margin-top:6px;color:var(--mute);font-weight:500">How photos show when someone opens this item. Pick the shape your photos were made in so nothing gets cut.</small></div>`; })()}
  <div class="fld">Size chart <small>(optional)</small>
    <div class="poups">${o.chart ? `<span class="pu"><img src="${o.chart}" alt=""><button class="tap" data-a="poChartDel" aria-label="Remove size chart">×</button></span>` : `<label class="pu add tap">+<input type="file" accept="image/*" hidden data-c="poChart"></label>`}</div></div>
  <p class="err" id="err"></p><button class="btn wide tap" data-a="poSave">${x0 ? 'Save changes' : 'Post pre-order'}</button>
  ${x0 ? `<button class="btn ghost wide tap danger" data-a="poDel">Delete pre-order</button>` : ''}`;
}
function poAdminHTML() {
  const x = (D.preorders || []).find(y => y.id === U.sheet.id); if (!x) return '<h2>Not found</h2>';
  const os = (D.orders || []).filter(o => o.preorder_id === x.id), pend = os.filter(o => o.status === 'pending'), ok = os.filter(o => o.status === 'confirmed');
  const tally = {}; ok.forEach(o => o.items.forEach(j => { const k = `${j.cut} ${j.size}`; tally[k] = (tally[k] || 0) + 1; }));
  const nItems = ok.reduce((a, o) => a + o.items.length, 0), money = ok.reduce((a, o) => a + o.amount, 0);
  return `<h2>${esc(x.title)}</h2><p>${nItems} confirmed item${nItems === 1 ? '' : 's'} · ${peso(money)} collected · ${poOpen(x) ? 'orders open' : 'orders closed'}</p>
  ${pend.length ? `<div class="shead"><h2 style="font-size:15px">To confirm · ${pend.length}</h2><span>check proof first</span></div><div class="list">${pend.map(o => `<div class="claim glass">${D.proofUrl[o.id] ? `<button class="pthumb tap" data-a="proof" data-v="${o.id}" aria-label="View screenshot"><img src="${D.proofUrl[o.id]}" alt=""></button>` : '<span class="pthumb"></span>'}
    <div class="tx"><b>${esc(P(o.player_id).name)}</b><span>${peso(o.amount)} · ${payName(o.method)} · ${o.items.length}×</span><span>${esc(itemsTxt(o.items))}</span><span class="ref">Ref ${esc(o.ref)}</span></div>
    <div class="cbtns"><button class="btn sm tap" data-a="ordOk" data-v="${o.id}">Confirm</button><button class="btn sm ghost tap" data-a="ordNo" data-v="${o.id}">Reject</button></div></div>`).join('')}</div>` : ''}
  <div class="shead"><h2 style="font-size:15px">Totals</h2><span>confirmed only</span></div>
  <div class="tally glass">${Object.keys(tally).length ? x.cuts.flatMap(c => x.sizes.map(z => `${c} ${z}`)).filter(k => tally[k]).map(k => `<div><span>${esc(k)}</span><b>${tally[k]}</b></div>`).join('') : '<p class="sub" style="margin:0">No confirmed orders yet.</p>'}</div>
  ${ok.length ? `<div class="shead"><h2 style="font-size:15px">Confirmed orders</h2><span>${ok.length}</span></div><div class="list">${ok.map(o => `<div class="qrow glass">${av(o.player_id, 30)}<div class="tx"><b>${esc(P(o.player_id).name)}</b><span>${esc(itemsTxt(o.items))}</span></div></div>`).join('')}</div>
   <button class="btn wide tap" data-a="poCopy" style="margin-top:12px">Copy list for the printer</button>` : ''}
  <div class="row2" style="margin-top:10px"><button class="btn ghost tap" data-a="sheet" data-v="poEdit:${x.id}">Edit</button><button class="btn ghost tap" data-a="poToggle">${x.status === 'open' ? 'Close orders' : 'Reopen orders'}</button></div>`;
}
// ===== Event registration =====
const evOpen = e => e.reg_type !== 'none' && e.starts_on >= mnl().ymd;
const myReg = eid => (D.regs || []).filter(r => r.event_id === eid && r.user_id === D.user.id && r.status !== 'rejected').pop() || null;
const entryName = r => P(r.player_id).name + (r.partner_id ? ' & ' + P(r.partner_id).name : r.partner_name ? ' & ' + r.partner_name : '');
const regAmount = e => e.reg_type === 'pairs' && e.fee_per === 'player' ? e.fee * 2 : e.fee;
async function evLoad() { const id = U.sheet?.id; if (!id) return; const { data } = await sb.rpc('event_entries', { eid: id }); if (U.sheet && U.sheet.id === id) U.sheet.entries = data || []; }
function partnerList() {
  const q = (U.sheet.pq || '').toLowerCase(); if (!q) return '';
  return D.players.filter(p => p.user_id && p.id !== D.me?.id && p.name.toLowerCase().includes(q)).slice(0, 6).map(p => `<button class="qrow tap" data-a="evPartner" data-v="${p.id}">${av(p.id, 28)}<div class="tx"><b>${esc(p.name)}</b></div></button>`).join('') || '<p class="sub" style="margin:6px 0">No member found. Type their name below instead.</p>';
}
function evHTML() {
  const o = U.sheet, e = D.events.find(x => x.id === o.id); if (!e) return '<h2>Event not found</h2>';
  const d = pht(e.starts_on), en = o.entries || [], mine = myReg(e.id), open = evOpen(e);
  const feeTxt = !e.fee ? 'Free' : e.reg_type === 'pairs' ? `${peso(e.fee)} per ${e.fee_per}` : peso(e.fee);
  if (o.step === 'form') {
    return `<h2>Register</h2><p>${esc(e.name)} · ${e.reg_type === 'pairs' ? 'pairs' : 'solo'}</p>
    ${e.divisions.length ? `<div class="fld">Division<div class="chips kinds">${e.divisions.map(dv => { const n = en.filter(r => r.division === dv.name).length, full = dv.cap && n >= dv.cap;
      return `<button aria-pressed="${o.div === dv.name}" ${full ? 'disabled' : ''} data-a="evDiv" data-v="${esc(dv.name)}">${esc(dv.name)}${dv.cap ? ` · ${n}/${dv.cap}` : ''}${full ? ' · full' : ''}</button>`; }).join('')}</div></div>` : ''}
    ${e.reg_type === 'pairs' ? `<div class="fld">Partner${o.partner ? `<div class="qrow glass" style="margin-top:6px">${av(o.partner, 30)}<div class="tx"><b>${esc(P(o.partner).name)}</b><span>Member</span></div><button class="x tap" data-a="evPartnerClear" aria-label="Change partner">×</button></div>`
      : `<input class="search" type="search" data-c="evPq" placeholder="Search members" value="${esc(o.pq || '')}" style="margin-top:6px"><div class="list" id="evPl">${partnerList()}</div>
      <label class="fld" style="margin-top:8px">Not a member? Type their name<input id="evPn" data-c="evPn" maxlength="40" placeholder="Partner’s full name" value="${esc(o.pname || '')}"></label>`}</div>` : ''}
    <div class="potot"><span>${e.reg_type === 'pairs' ? 'Pair entry' : 'Entry'}</span><b>${e.fee ? peso(regAmount(e)) : 'Free'}</b></div>
    <button class="btn wide tap" data-a="evNext">${e.fee ? 'Continue to payment' : 'Register'}</button><button class="btn ghost wide tap" data-a="sheet" data-v="ev:${e.id}">Back</button>`;
  }
  if (o.step === 'pay') {
    const av2 = payAvail(), m = o.m && D.club['qr_' + o.m] ? o.m : (av2[0] || PAYM[0])[0], qr = D.club['qr_' + m];
    if (!av2.length) return `<h2>Payment not set up</h2><p>Ask the club owner to add a GCash, Maya or MariBank QR.</p>`;
    return `<h2>Pay ${peso(regAmount(e))}</h2><p>${esc(e.name)}${o.div ? ' · ' + esc(o.div) : ''}${e.reg_type === 'pairs' ? ' · with ' + esc(o.partner ? P(o.partner).name : o.pname) : ''}</p>
    ${av2.length > 1 ? `<div class="chips mtog">${av2.map(([k, l]) => `<button aria-pressed="${m === k}" data-a="evM" data-v="${k}">${l}</button>`).join('')}</div>` : ''}
    <div class="qrbox qload"><div class="qbar" role="progressbar" aria-label="Loading QR code"><i></i></div><span class="qtxt">Loading QR code…</span><img src="${qr}" alt="Club ${payName(m)} QR code" onload="this.parentNode.classList.add('ok')" onerror="this.parentNode.classList.add('bad')"></div>
    <button class="btn ghost wide tap" data-a="saveQR" style="margin-bottom:18px">Save QR to photos</button>
    <label class="fld">Reference number<input id="mRef" autocomplete="off" autocapitalize="characters" placeholder="From your payment receipt" value="${esc(o.ref || '')}"></label>
    <label class="fld">Screenshot of the receipt<span class="proofpick tap" id="mPick">${o.file ? `<img src="${o.prev}" alt="Receipt">` : '<b>Choose screenshot</b>'}<input type="file" accept="image/*" hidden data-c="proof"></span></label>
    <button class="btn wide tap" data-a="evSend" style="margin-top:14px">Send registration</button>${e.pay_venue ? `<button class="btn ghost wide tap vbtn" data-a="evVenue">Register now, I’ll pay at the venue</button>` : ''}<button class="btn ghost wide tap" data-a="evBack">Back</button>`;
  }
  const groups = e.divisions.length ? e.divisions : [{ name: null, cap: null }];
  const pendN = D.admin ? (D.regs || []).filter(r => r.event_id === e.id && r.status === 'pending').length : 0;
  const eph = locPhoto(e.location);
  return `${eph ? `<div class="evban" style="background-image:url('${esc(eph)}')"></div>` : ''}<div class="evhead"><div class="evdate"><small>${fmtDate(d, { month: 'short' })}</small><b>${mnl(d).d}</b><small>${fmtDate(d, { weekday: 'short' })}</small></div><div><h2>${esc(e.name)}</h2><p>${fmtDate(d, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}${e.start_time ? '<br>' + evTime(e) : ''}</p></div></div>
  <div class="evd glass">${e.location ? `<div class="r">${locLink(e.location)}</div>` : ''}<div class="r"><span>Fee</span><b>${feeTxt}</b></div>${e.reg_type !== 'none' ? `<div class="r"><span>Registration</span><b>${e.reg_type === 'pairs' ? 'Pairs' : 'Solo'}${open ? '' : ' · closed'}</b></div>` : ''}</div>
  ${e.info ? `<p class="podesc">${esc(e.info)}</p>` : ''}
  ${mine ? `<div class="goal ${mine.status === 'confirmed' ? '' : 'held'}" style="margin:12px 0"><div style="flex:1"><b>${mine.status === 'confirmed' ? 'You’re registered' : isV(mine) ? 'Registered · pay at the venue' : 'Registration pending'}</b><span>${mine.division ? esc(mine.division) + ' · ' : ''}${esc(entryName(mine))}${mine.status === 'pending' ? (isV(mine) ? ` · pay ${peso(mine.amount)} at the venue` : ' · waiting for payment check') : ''}</span></div>${mine.status === 'pending' || /^FREE-/.test(mine.ref) ? `<button class="btn sm ghost tap" data-a="evCancel" data-v="${mine.id}">Cancel</button>` : ''}</div>`
    : open && D.me ? `<button class="btn wide tap" data-a="evRegister" style="margin:12px 0">Register${e.fee ? ' · ' + peso(regAmount(e)) : ''}</button>` : ''}
  ${e.reg_type !== 'none' ? `<div class="shead"><h2 style="font-size:15px">Who’s in</h2><span>${en.length} ${e.reg_type === 'pairs' ? 'pair' : 'player'}${en.length === 1 ? '' : 's'}</span></div>
   ${groups.map(g => { const L = en.filter(r => r.division === g.name); return `${g.name ? `<p class="dvh">${esc(g.name)} <span>${L.length}${g.cap ? '/' + g.cap : ''}</span></p>` : ''}<div class="list">${L.map(r => `<div class="qrow glass">${av(r.player_id, 28)}<div class="tx"><b>${esc(entryName(r))}</b>${r.status === 'pending' ? '<span><i class="pend">Pending</i></span>' : ''}</div></div>`).join('') || '<p class="sub" style="margin:2px 0 8px">No one yet.</p>'}</div>`; }).join('')}` : ''}
  ${D.admin ? `${e.reg_type !== 'none' ? `<button class="btn wide tap" data-a="sheet" data-v="evAdmin:${e.id}" style="margin-top:14px">Manage registrations${pendN ? ` · ${pendN} to confirm` : ''}</button>` : ''}
   <div class="row2" style="margin-top:10px"><button class="btn ghost tap" data-a="sheet" data-v="evEdit:${e.id}">Edit</button><button class="btn ghost danger tap" data-a="delEvent" data-v="${e.id}">Delete</button></div>` : ''}`;
}
function evAdminHTML() {
  const e = D.events.find(x => x.id === U.sheet.id); if (!e) return '<h2>Not found</h2>';
  const rs = (D.regs || []).filter(r => r.event_id === e.id), pend = rs.filter(r => r.status === 'pending'), ok = rs.filter(r => r.status === 'confirmed');
  const groups = e.divisions.length ? e.divisions : [{ name: null }];
  return `<h2>Registrations</h2><p>${esc(e.name)} · ${ok.length} confirmed · ${peso(ok.reduce((a, r) => a + r.amount, 0))} collected</p>
  ${pend.length ? `<div class="shead"><h2 style="font-size:15px">To confirm · ${pend.length}</h2><span>check proof first</span></div><div class="list">${pend.map(r => `<div class="claim glass">${D.proofUrl[r.id] ? `<button class="pthumb tap" data-a="proof" data-v="${r.id}" aria-label="View screenshot"><img src="${D.proofUrl[r.id]}" alt=""></button>` : '<span class="pthumb"></span>'}
    <div class="tx"><b>${esc(entryName(r))}</b><span>${r.division ? esc(r.division) + ' · ' : ''}${peso(r.amount)} · ${payName(r.method)}</span>${refLine(r)}</div>
    <div class="cbtns">${okBtn(r, 'regOk')}${noBtn(r, 'regNo')}</div></div>`).join('')}</div>` : ''}
  ${groups.map(g => { const L = ok.filter(r => r.division === g.name); return `<div class="shead"><h2 style="font-size:15px">${g.name ? esc(g.name) : 'Confirmed'}</h2><span>${L.length}${g.cap ? '/' + g.cap : ''}</span></div><div class="list">${L.map((r, i) => `<div class="qrow glass"><span class="n">${i + 1}</span><div class="tx"><b>${esc(entryName(r))}</b></div></div>`).join('') || '<p class="sub" style="margin:2px 0">None yet.</p>'}</div>`; }).join('')}
  ${ok.length ? `<button class="btn wide tap" data-a="regCopy" style="margin-top:12px">Copy list</button>` : ''}
  <button class="btn ghost wide tap" data-a="sheet" data-v="ev:${e.id}">Back to event</button>`;
}
function evDraft() {
  if (U.sheet?.k !== 'newEvent' || !$('#fN')) return;
  locKeep(); const rows = [...document.querySelectorAll('.dvrow')];
  U.sheet.d = { ...(U.sheet.d || {}), name: $('#fN').value, info: $('#fI').value, date: $('#fD').value, t0: $('#fT0').value, t1: $('#fT1').value, fee: $('#fF').value, dv: rows.length || $('#dvList') ? rows.map(r => ({ name: r.querySelector('.dvn').value, cap: r.querySelector('.dvcap').value })) : (U.sheet.d?.dv || []) };
}
function evFormHTML() {
  const o = U.sheet, e = o.id ? D.events.find(x => x.id === o.id) : null;
  if (!o.d) o.d = { name: e?.name || '', info: e?.info || '', loc: e?.location || '', date: e?.starts_on || '', t0: (e?.start_time || '').slice(0, 5), t1: (e?.end_time || '').slice(0, 5), fee: String(e?.fee ?? 0), pv: !!e?.pay_venue, reg: e?.reg_type || 'none', per: e?.fee_per || 'player', dv: (e?.divisions || []).map(x => ({ name: x.name, cap: x.cap ?? '' })) };
  const f = o.d; locInit(f.loc, true);
  return `<h2>${e ? 'Edit event' : 'Add an event'}</h2><p>Shows in the Schedule on Home.</p><div class="form">
  <label>Name<input id="fN" type="text" maxlength="60" value="${esc(f.name)}"></label>
  <div class="fld" style="margin-top:0">Location (optional)<div id="locPick">${locPickHTML()}</div></div>
  <label>Details (optional)<textarea id="fI" class="dbox" maxlength="3000" rows="7" data-c="grow" placeholder="Format, schedule, prizes, what to bring…">${esc(f.info)}</textarea><small class="ccount" id="fIc">${(f.info || '').length} / 3000</small></label>
  <div class="row2"><label>Date<input id="fD" type="date" value="${f.date}"></label><label>Fee (₱)<input id="fF" type="number" min="0" value="${esc(f.fee)}"></label></div>
  <div class="row2"><label>Starts<input id="fT0" type="time" value="${f.t0 || ''}"></label><label>Ends (optional)<input id="fT1" type="time" value="${f.t1 || ''}"></label></div>
  <div class="fld">Registration<div class="chips kinds full">${[['none', 'None'], ['solo', 'Solo'], ['pairs', 'Pairs']].map(([k, l]) => `<button aria-pressed="${f.reg === k}" data-a="evReg" data-v="${k}">${l}</button>`).join('')}</div>
   <small style="display:block;margin-top:6px;color:var(--mute)">${f.reg === 'none' ? 'Announcement only. Players can’t sign up in the app.' : f.reg === 'solo' ? 'Each player registers and pays for themselves.' : 'One player registers for both and picks a partner.'}</small></div>
  ${f.reg !== 'none' ? `<div class="settings glass" style="margin-top:12px"><div class="set"><span class="ic">${ic(I.cash)}</span><label>Allow pay at the venue<small>Players can register now and pay on the day. You mark them paid at check-in.</small></label><button class="sw" role="switch" aria-checked="${!!f.pv}" aria-label="Allow pay at the venue" data-a="evPV"></button></div></div>` : ''}
  ${f.reg === 'pairs' ? `<div class="fld">Fee is<div class="chips kinds full">${[['player', 'Per player'], ['pair', 'Per pair']].map(([k, l]) => `<button aria-pressed="${f.per === k}" data-a="evPer" data-v="${k}">${l}</button>`).join('')}</div></div>` : ''}
  ${f.reg !== 'none' ? `<div class="fld">Divisions (optional)<small class="dvhint">Slots are the most ${f.reg === 'pairs' ? 'pairs' : 'players'} each division takes. Leave empty for no limit.</small><div id="dvList">${dvListHTML()}</div></div>` : ''}
  </div><p class="err" id="err"></p><button class="btn wide tap" data-a="saveEvent">${e ? 'Save changes' : 'Add event'}</button><button class="btn wide ghost tap" data-a="close">Cancel</button>`;
}
function dvListHTML() {
  const o = U.sheet, L = o.d.dv || [], used = new Set(L.map(x => x.name.trim().toLowerCase()));
  return `${L.map((x, i) => `<div class="dvrow"><input class="dvn" type="text" maxlength="40" placeholder="Division name" value="${esc(x.name)}" aria-label="Division name">
    <div class="dvc"><button type="button" class="tap" data-a="dvStep" data-v="${i}:-1" aria-label="Fewer slots">−</button><input class="dvcap" type="number" inputmode="numeric" min="1" placeholder="Any" value="${esc(String(x.cap ?? ''))}" aria-label="Slots"><button type="button" class="tap" data-a="dvStep" data-v="${i}:1" aria-label="More slots">+</button></div>
    <button type="button" class="x tap" data-a="dvDel" data-v="${i}" aria-label="Remove division">×</button></div>`).join('')}
  ${o.dvPick ? `<div class="dvpick">${DIVS.filter(n => !used.has(n.toLowerCase())).map(n => `<button type="button" class="tap" data-a="dvAdd" data-v="${esc(n)}">${esc(n)}</button>`).join('')}<button type="button" class="tap dvcus" data-a="dvAdd" data-v="">+ Custom</button></div>`
    : `<button type="button" class="btn sm ghost tap dvadd" data-a="dvPick">+ Add division</button>`}`;
}
function dvRefresh() { const el = $('#dvList'); if (el) el.innerHTML = dvListHTML(); }
const byUser = uid => uid ? D.players.find(p => p.user_id === uid) : null;
function ago(iso) {
  const t = new Date(iso), m = (Date.now() - t) / 60000;
  if (m < 1) return 'Just now'; if (m < 60) return Math.floor(m) + 'm ago'; if (m < 60 * 6) return Math.floor(m / 60) + 'h ago';
  const tm = fmtDate(iso, { hour: 'numeric', minute: '2-digit' }), k = mnl(iso).ymd;
  if (k === mnl().ymd) return 'Today ' + tm; if (k === mnl(Date.now() - 864e5).ymd) return 'Yesterday ' + tm;
  if (m < 60 * 24 * 6) return fmtDate(iso, { weekday: 'short' }) + ' ' + tm;
  return fmtDate(iso, { month: 'short', day: 'numeric' }) + ' · ' + tm;
}
function annWho(a, sz) {
  const p = a.as_club ? null : byUser(a.created_by);
  return p ? `${av(p.id, sz)}<div class="anw"><b>${esc(p.name)}</b><span>${ago(a.created_at)}${a.edited_at ? ' · Edited' : ''}</span></div>` : `<span class="anclub" style="width:${sz}px;height:${sz}px"><span class="mk m-badge" role="img" aria-label="Inside Out"></span></span><div class="anw"><b>Inside Out Pickle Club</b><span>${ago(a.created_at)}${a.edited_at ? ' · Edited' : ''}</span></div>`;
}
const HEART = '<svg viewBox="0 0 24 24" width="17" height="17" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.6 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.7 1.2-1.6 2.8-2.7 4.8-2.7 3.6 0 5.8 3.4 4.5 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';
const annHearts = id => (D.ahearts || []).filter(h => h.ann_id === id);
function heartBtn(id) { const L = annHearts(id), on = L.some(h => h.user_id === D.user.id); return `<button class="anheart tap ${on ? 'on' : ''}" data-a="annHeart" data-v="${id}" aria-pressed="${on}" aria-label="${on ? 'Remove heart' : 'Heart this update'}">${HEART}<span>${L.length || ''}</span></button>`; }
function likedBy(id) {
  const L = annHearts(id); if (!L.length) return '';
  const names = L.map(h => h.user_id === D.user.id ? 'You' : (byUser(h.user_id)?.name || 'Member').split(' ')[0]);
  names.sort((a, b) => (b === 'You') - (a === 'You'));
  return 'Liked by ' + (names.length <= 3 ? names.join(names.length === 2 ? ' and ' : ', ').replace(/, ([^,]*)$/, ' and $1') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} others`);
}
const GIPHY = import.meta.env.VITE_GIPHY_KEY || '';
const cPrev = c => ({ sticker: 'Sticker', gif: 'GIF', image: '📷 Photo', video: '🎬 Video' }[c.kind] || c.body || '');
function cBody(c) {
  if (c.kind === 'sticker') return `<div class="acstk tap" data-a="acStkPlay" data-v="${esc(c.body)}">${STICKERS[c.body] || ''}</div>`;
  if (c.kind === 'gif') return `<img class="acmedia" src="${esc(c.gif_url)}" alt="GIF" loading="lazy">`;
  const u = D.cUrl?.[c.media_path];
  if (c.kind === 'image') return u ? `<img class="acmedia tap" src="${esc(u)}" alt="Photo" loading="lazy" data-a="imgOpen" data-v="${esc(u)}">` : '<div class="acmedia ld"></div>';
  if (c.kind === 'video') return u ? `<video class="acmedia" src="${esc(u)}" controls playsinline preload="metadata"></video>` : '<div class="acmedia ld"></div>';
  return `<p>${esc(c.body)}</p>`;
}
async function acGifs(q) {
  const g = $('#acGg'); if (!g) return;
  try {
    const u = q ? `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY}&q=${encodeURIComponent(q)}&limit=24&rating=pg-13` : `https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY}&limit=24&rating=pg-13`;
    const j = await (await fetch(u)).json(); if (!$('#acGg')) return;
    $('#acGg').innerHTML = (j.data || []).map(x => `<button class="tap" data-a="acGif" data-v="${esc(x.images.fixed_height.url)}"><img src="${esc(x.images.fixed_width_small.url)}" alt="${esc(x.title || 'GIF')}" loading="lazy"></button>`).join('') || '<p class="sub">No GIFs found.</p>';
  } catch (e) { const g2 = $('#acGg'); if (g2) g2.innerHTML = '<p class="sub">GIFs couldn’t load.</p>'; }
}
async function acPost(row, snd) {
  const { error } = await sb.from('announcement_comments').insert({ ann_id: U.sheet.id, ...row });
  if (error) { toast('Couldn’t post: ' + error.message, true); return false; }
  if (snd !== false) play('comment'); try { navigator.vibrate && navigator.vibrate(15); } catch (_) {}
  const ta = $('#acTxt'); if (ta) U.sheet.draft = ta.value;
  await loadAll(); sheetRerender(); update(false); const sh = $('.sheet'); if (sh) sh.scrollTop = sh.scrollHeight; return true;
}
const annFresh = a => Date.now() - Date.parse(a.created_at) < 864e5;
const annHot = () => (D.ann || []).filter(a => a.pinned || annFresh(a));
const PIN2 = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4h6l-1 5 3 3v2H7v-2l3-3zM12 14v6"/></svg>';
const moreBtn = (k, n, lim) => n > lim ? `<button class="morebtn tap" data-a="more" data-v="${k}">${U.more[k] ? 'Show less' : `See all ${n}`}<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${U.more[k] ? 180 : 0}deg)"><path d="M6 9l6 6 6-6"/></svg></button>` : '';
function nBadge() {
  const b = $('#nbadge'); if (!b) return; const n = (D.notifs || []).filter(x => !x.read_at).length;
  b.hidden = !n; b.textContent = n > 9 ? '9+' : n; $('#bell')?.setAttribute('aria-label', n ? `Notifications, ${n} unread` : 'Notifications');
}
const NICON = { award: '🏆', update: '📢', comment: '💬', pay: '💳', order: '👕', event: '🏆', call: PBI(20), info: '🔔' };
function inboxHTML() {
  const L = D.notifs || [], un = L.filter(x => !x.read_at).length;
  return `<h2>Notifications</h2><p>${un ? `${un} unread` : 'You’re all caught up.'}</p>
  ${un ? `<button class="btn sm ghost tap nall" data-a="nAll">Mark all as read</button>` : ''}
  <div class="nlist">${L.map(n => `<button class="nrow tap ${n.read_at ? '' : 'un'}" data-a="nOpen" data-v="${n.id}"><span class="nic">${NICON[n.kind] || NICON.info}</span><span class="ntx"><b>${esc(n.title)}</b>${n.body ? `<span>${esc(n.body)}</span>` : ''}<small>${ago(n.created_at)}</small></span>${n.read_at ? '' : '<i class="ndot"></i>'}</button>`).join('') || '<div class="nempty"><b>No notifications yet</b><span>New updates, comments, payments and court calls will show up here.</span></div>'}</div>`;
}
function openLink(link) {
  if (!link) return;
  if (link === 'lvlreq') { if (U.sheet) closeSheet(); U.tab = 'home'; render(true); setTimeout(() => $('#lvlreqs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120); return; }
  if (link.startsWith('tab:')) { const t = link.slice(4); if (U.sheet) closeSheet(); if (TABS.includes(t) || t === 'me') { U.tab = t; render(true); window.scrollTo(0, 0); } return; }
  if (link.startsWith('ann:') && !D.ann.some(a => a.id === +link.slice(4))) return toast('That update was removed', false);
  if (link.startsWith('claim:')) {
    const id = link.slice(6), c = (D.allClaims || []).find(x => x.id === id);
    if (U.sheet) { U.sheet = null; $('#layer').innerHTML = ''; }
    U.tab = 'home';
    if (!c || c.status !== 'pending') { render(false); return toast(c ? (c.status === 'confirmed' ? 'Already confirmed' : 'Already rejected') : 'That payment was already handled', false); }
    if (c.session_id !== D.session?.id) { U.sched = 'all'; U.more.sched = true; }
    render(false);
    setTimeout(() => { const el = document.querySelector(`[data-pid="${id}"]`); if (!el) return; el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }, 120);
    return;
  }
  if (U.tab !== 'home') { U.tab = 'home'; render(false); }
  act.sheet(link);
}
function annCard(a) {
  const cs = (D.acom || []).filter(c => c.ann_id === a.id), last = cs[cs.length - 1], lp = last && byUser(last.user_id);
  return `<div class="annc glass tap ${a.pinned ? 'pinned' : ''}" role="button" tabindex="0" data-a="sheet" data-v="ann:${a.id}">${a.pinned ? `<span class="antag pin">${PIN2}Pinned</span>` : annFresh(a) ? '<span class="antag new">New</span>' : ''}<div class="anh">${annWho(a, 34)}${D.admin ? `<button class="x tap anpin ${a.pinned ? 'on' : ''}" aria-label="${a.pinned ? 'Unpin' : 'Pin to top'}" data-a="annPin" data-v="${a.id}">${PIN2}</button><button class="x tap anpin" aria-label="Edit update" data-a="sheet" data-v="annEdit:${a.id}">${PEN}</button><button class="x tap" aria-label="Delete update" data-a="delAnn" data-v="${a.id}">×</button>` : ''}</div>
    <h3>${esc(a.title)}</h3>${a.body ? `<p>${esc(a.body)}</p>` : ''}
    <div class="anf">${heartBtn(a.id)}<span class="anc"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z"/></svg>${cs.length ? `${cs.length} comment${cs.length === 1 ? '' : 's'}` : 'Comment'}</span>${last ? `<span class="anl"><b>${esc(lp ? lp.name.split(' ')[0] : 'Member')}:</b> ${esc(cPrev(last))}</span>` : ''}</div></div>`;
}
function annHTML() {
  const a = D.ann.find(x => x.id === U.sheet.id); if (!a) return '<h2>Update removed</h2><button class="btn wide ghost tap" data-a="close">Close</button>';
  const cs = (D.acom || []).filter(c => c.ann_id === a.id);
  return `<div class="anh big">${annWho(a, 40)}</div>${D.admin ? `<div class="anadm"><button class="btn sm ghost tap anpinb" data-a="annPin" data-v="${a.id}">${PIN2}${a.pinned ? 'Unpin' : 'Pin to top'}</button><button class="btn sm ghost tap anpinb" data-a="sheet" data-v="annEdit:${a.id}">${PEN}Edit</button></div>` : ''}<h2 class="anT">${esc(a.title)}</h2>${a.body ? `<p class="anB">${esc(a.body)}</p>` : ''}
  <div class="anrx">${heartBtn(a.id)}<span id="likedBy">${likedBy(a.id)}</span></div>
  <div class="shead"><h2 style="font-size:15px">Comments</h2><span>${cs.length}</span></div>
  <div class="acl" id="acl">${cs.map(c => { const p = byUser(c.user_id); return `<div class="acm">${p ? av(p.id, 30) : '<span class="anclub" style="width:30px;height:30px"></span>'}<div class="acb"><div><b>${esc(p ? p.name : 'Member')}</b><span>${ago(c.created_at)}</span></div>${cBody(c)}</div>${c.user_id === D.user.id || D.admin ? `<button class="x tap" aria-label="Delete comment" data-a="annDelC" data-v="${c.id}">×</button>` : ''}</div>`; }).join('') || '<p class="sub" style="margin:2px 0 6px">No comments yet. Be the first.</p>'}</div>
  <div class="acin"><div class="acrow">${D.me ? av(D.me.id, 30) : ''}<textarea id="acTxt" rows="1" maxlength="500" placeholder="Write a comment…">${esc(U.sheet.draft || '')}</textarea><button class="btn sm tap" data-a="annSend">Send</button></div>
   <div class="actools"><label class="actool tap" aria-label="Attach a photo or video"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M21 15l-5-5-9 9"/></svg><span>Photo/Video</span><input type="file" accept="image/*,video/*" hidden data-c="acFile"></label>
   <button class="actool tap ${U.sheet.panel === 'stk' ? 'on' : ''}" data-a="acPanel" data-v="stk" aria-label="Stickers"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 2 3.5 2 3.5-2 3.5-2M9 9.5h.01M15 9.5h.01"/></svg><span>Sticker</span></button>
   ${GIPHY ? `<button class="actool tap ${U.sheet.panel === 'gif' ? 'on' : ''}" data-a="acPanel" data-v="gif" aria-label="GIFs"><b class="gift">GIF</b><span>GIF</span></button>` : ''}
   ${U.sheet.sending ? '<span class="acsend">Uploading…</span>' : ''}</div>
   ${U.sheet.panel === 'stk' ? `<div class="acpanel"><div class="stgrid">${STICKER_IDS.map(id => `<button class="tap" data-a="acSticker" data-v="${id}" aria-label="${id} sticker">${STICKERS[id]}</button>`).join('')}</div></div>` : ''}
   ${U.sheet.panel === 'gif' ? `<div class="acpanel"><input class="search" id="acGq" type="search" placeholder="Search GIFs" autocomplete="off" data-c="acGq" value="${esc(U.sheet.gq || '')}"><div class="gifgrid" id="acGg"><p class="sub">Loading…</p></div><small class="gpow">Powered by GIPHY</small></div>` : ''}</div>`;
}
const claimsFor = sid => D.admin ? (D.allClaims || []).filter(c => c.session_id === sid && c.status === 'pending') : [];
const pthumb = id => D.proofUrl[id] ? `<button class="pthumb tap" data-a="proof" data-v="${id}" aria-label="View screenshot"><img src="${D.proofUrl[id]}" alt=""></button>` : '<span class="pthumb"></span>';
function payRow({ id, name, amount, method, at, ref, ok, no, sub, pic }) {
  return `<div class="prow" data-pid="${id}">${pic || pthumb(id)}<div class="tx"><b>${esc(name)}</b><span>${peso(amount)} · ${payName(method)} · ${ago(at)}${sub ? ' · ' + esc(sub) : ''}</span>${method === 'venue' ? '' : refLine({ method, ref })}</div>
    <div class="cbtns">${ok}${no}</div></div>`;
}
function pendBox(all, big) {
  if (!all.length) return '';
  const row = c => payRow({ id: c.id, name: P(c.player_id).name + (gN(c) ? (c.guests_only ? ` · adding ${gN(c)} guest${gN(c) === 1 ? '' : 's'}` : ` + ${gN(c)} guest${gN(c) === 1 ? '' : 's'}`) : ''), amount: c.amount, method: c.method, at: c.created_at, ref: c.ref, sub: gN(c) ? 'Guests: ' + c.guests.map(g => esc(g.name)).join(', ') : '', ok: okBtn(c), no: noBtn(c), pic: isV(c) ? av(c.player_id, 42) : '' });
  const box = (L, t, sub, cls = '') => L.length ? `<div class="pendbox ${big ? 'glass big' : ''} ${cls}"><div class="pbh"><b>${t}</b><span>${sub}</span></div>${L.map(row).join('')}</div>` : '';
  const proof = all.filter(c => !isV(c)), ask = all.filter(c => isV(c) && !onList(c)), due = all.filter(c => isV(c) && onList(c));
  return box(proof, `💳 ${proof.length} payment${proof.length === 1 ? '' : 's'} to confirm`, 'Oldest first · tap the screenshot to check')
    + box(ask, `🙋 ${ask.length} want${ask.length === 1 ? 's' : ''} to pay at the venue`, 'Confirm their spot to add them to the list')
    + box(due, `💵 ${peso(due.reduce((a, c) => a + Number(c.amount), 0))} to collect at the venue`, `${due.length} on the list · mark paid once you have the money`, 'due');
}
function regPendBox(eid) {
  const L = D.admin ? (D.regs || []).filter(r => r.event_id === eid && r.status === 'pending' && !/^FREE-/.test(r.ref || '')) : [];
  if (!L.length) return '';
  return `<div class="pendbox"><div class="pbh"><b>💳 ${L.length} registration${L.length === 1 ? '' : 's'} to confirm</b><span>Oldest first · tap the screenshot to check</span></div>
  ${L.map(r => payRow({ id: r.id, name: entryName(r), amount: r.amount, method: r.method, at: r.created_at, ref: r.ref, sub: r.division, ok: okBtn(r, 'regOk'), no: noBtn(r, 'regNo') })).join('')}</div>`;
}
function sessCard(x) {
  const can = D.me && D.club.pay_mode !== 'paymongo' && payAvail().length;

    const d = new Date(x.starts_at), n = (x.state?.checked || []).length, c = myClaimFor(x.id), joined = D.me && (x.state?.checked || []).includes(D.me.id);
    const pend = (D.allClaims || []).filter(k => k.session_id === x.id && waiting(k)).length;
    const mine = joined ? '<span class="pill ok">You’re in</span>' : c && c.status === 'pending' ? '<span class="pill">Spot held</span>'
      : x.fee > 0 && can && n + pend < x.cap ? `<button class="btn sm tap ubtn" data-a="sheet" data-v="mpay:${x.id}"><small>Pay</small>${peso(x.fee)}</button>` : n + pend >= x.cap ? '<span class="pill">Full</span>' : '';
    const tm = o => fmtDate(o, { hour: 'numeric', minute: '2-digit' });
    return `<div class="item glass evc upc"><div class="ic evday"><small>${fmtDate(d, { month: 'short' })}</small><b>${mnl(d).d}</b><small>${fmtDate(d, { weekday: 'short' })}</small></div>
      <div class="tx"><i class="stag">Open play</i><b>${esc(x.title)}</b><span class="utm"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>${tm(x.starts_at)}${x.ends_at ? ' – ' + tm(x.ends_at) : ''}</span>${x.venue ? `<span>${locLink(x.venue)}</span>` : ''}<span><button class="lnk tap" data-a="sheet" data-v="roster:${x.id}">${n}/${x.cap} joined · Players ›</button></span></div>
      <div class="uright">${mine || `<span class="pill ok">${x.fee ? peso(x.fee) : 'Free'}</span>`}</div>
      <div class="ua">${D.admin ? `<button class="btn sm ghost tap" data-a="sheet" data-v="newSession:${x.id}">Edit</button><button class="x tap" data-a="delSess" data-v="${x.id}" aria-label="Delete this open play">×</button>` : ''}</div>${pendBox(claimsFor(x.id))}</div>`; 
}
function evCard(e) {
  const d = pht(e.starts_on); return `<div class="item glass tap evc" role="button" tabindex="0" data-a="sheet" data-v="ev:${e.id}"><div class="ic evday"><small>${fmtDate(d, { month: 'short' })}</small><b>${mnl(d).d}</b><small>${fmtDate(d, { weekday: 'short' })}</small></div><div class="tx"><i class="stag ev">Event</i><b>${esc(e.name)}</b>${e.start_time ? `<span class="utm">${CLOCK}${evTime(e)}</span>` : ''}${e.location ? `<span>${locLink(e.location)}</span>` : ''}${(() => { const r = myReg(e.id); return r ? `<span>${r.status === 'confirmed' ? '<i class="paid">✓ Registered</i>' : '<i class="pend">Registration pending</i>'}</span>` : D.admin && e.reg_type === 'none' ? '<span><i class="pend">Registration off · tap Edit to turn it on</i></span>' : ''; })()}</div>${!myReg(e.id) && e.reg_type !== 'none' && evOpen(e) && D.me ? `<div class="uright"><button class="btn sm tap ubtn" data-a="sheet" data-v="ev:${e.id}"><small>Register</small>${e.fee ? peso(regAmount(e)) : 'Free'}</button></div>` : `<div class="uright">${e.fee ? `<span class="pill ok">${peso(e.fee)}</span>` : ''}${ic(I.arrow).replace('<svg', '<svg class="chev" width="16" height="16"')}</div>`}${D.admin ? `<div class="ua"><button class="btn sm ghost tap" data-a="sheet" data-v="evEdit:${e.id}">Edit</button><button class="x tap" data-a="delEvent" data-v="${e.id}" aria-label="Delete this event">×</button></div>` : ''}${regPendBox(e.id)}</div>`;
}
function scheduleHTML() {
  const hev = heroEvent();
  const ev = (D.events || []).filter(e => !hev || e.id !== hev.id).map(e => ({ t: pht(e.starts_on).getTime(), k: 'event', h: () => evCard(e) }));
  const pl = [...(hev && live() ? [D.session] : []), ...(D.upcoming || [])].map(x => ({ t: new Date(x.starts_at).getTime(), k: 'play', h: () => sessCard(x) }));
  const all = [...pl, ...ev].sort((a, b) => a.t - b.t);
  if (!all.length) return '';
  return `<div class="shead"><h2>Schedule</h2><span>${all.length} coming up</span></div><div id="sched">${schedList(all)}</div>`;
}
function schedList(all) {
  if (!all) all = [...(D.upcoming || []).map(x => ({ t: new Date(x.starts_at).getTime(), k: 'play', h: () => sessCard(x) })), ...(D.events || []).map(e => ({ t: pht(e.starts_on).getTime(), k: 'event', h: () => evCard(e) }))].sort((a, b) => a.t - b.t);
  const f = U.sched || 'all', L = all.filter(i => f === 'all' || i.k === f), n = k => all.filter(i => i.k === k).length;
  return `<div class="chips schips">${[['all', 'All', all.length], ['play', 'Open plays', n('play')], ['event', 'Events', n('event')]].map(([k, l, c]) => `<button aria-pressed="${f === k}" data-a="schedF" data-v="${k}">${l}${c ? ` <small>${c}</small>` : ''}</button>`).join('')}</div>
  <div class="list">${(U.more.sched ? L : L.slice(0, 4)).map(i => i.h()).join('') || `<p class="sub" style="margin:6px 2px">${f === 'event' ? 'No events coming up.' : 'No other open plays scheduled.'}</p>`}</div>${moreBtn('sched', L.length, 4)}`;
}
function venueBtn(s) {
  const left = venueLeft(s);
  return left === 0 ? '<p class="sub" style="text-align:center;margin:10px 0 0">Pay-at-venue spots are full. Pay now to join.</p>'
    : `<button class="btn ghost wide tap vbtn" data-a="venueHold" data-v="${s.id}">${U.sheet?.go ? 'Add them, I’ll pay at the venue' : (U.sheet?.gs || []).length ? 'Hold our spots, I’ll pay at the venue' : 'Hold my spot, I’ll pay at the venue'}${left != null ? ` · ${left} left` : ''}</button>`;
}
function guestStrip(s) {
  if (!canGuest(s)) return '';
  const G = myGuests(s.id);
  return `<div class="gstrip glass">${G.length ? `<div class="gl"><b>Your guests · ${G.length}</b><span class="gchips">${G.map(g => `<span class="gchip">${esc(g.name)}${g.listed ? '' : ' <i>· waiting</i>'}<button class="tap" data-a="gRm" data-v="${g.cid}:${g.i}" aria-label="Remove ${esc(g.name)}">×</button></span>`).join('')}</span></div>` : '<div class="gl"><b>Bringing someone?</b><span>Add a +1. They don’t need the app.</span></div>'}<button class="btn sm tap" data-a="sheet" data-v="mpayg:${s.id}">+ Guest</button></div>`;
}
function guestEditor(o, ss) {
  const gs = o.gs || [];
  return `<div class="gedit"><div class="shead" style="margin-top:6px"><h2 style="font-size:15px">${o.go ? 'Your guests' : 'Bringing guests?'}</h2><span>${peso(ss.fee)} each · no app needed</span></div>
  ${gs.map((g, i) => `<div class="grow2"><input class="gname" data-i="${i}" maxlength="24" placeholder="Guest ${i + 1} name" value="${esc(g.name || '')}"><select class="glvl" data-i="${i}" aria-label="Guest ${i + 1} level">${LEVELS.map(([k, n]) => `<option value="${k}"${(g.lvl || 'N') === k ? ' selected' : ''}>${n}</option>`).join('')}</select><button class="x tap" data-a="gDel" data-v="${i}" aria-label="Remove guest ${i + 1}">×</button></div>`).join('')}
  <button class="btn ghost wide tap" data-a="gAdd" style="margin-top:${gs.length ? 8 : 0}px">+ Add ${gs.length ? 'another guest' : 'a guest'}</button>
  ${gs.length ? '<p class="sub" style="font-size:12px;margin:8px 2px 0">Pick their level so games stay balanced. They’ll show on the list as your guest.</p>' : ''}</div>`;
}
function gsKeep() { const o = U.sheet; if (!o || !o.gs) return; document.querySelectorAll('.gname').forEach(e => { const g = o.gs[+e.dataset.i]; if (g) g.name = e.value; }); document.querySelectorAll('.glvl').forEach(e => { const g = o.gs[+e.dataset.i]; if (g) g.lvl = e.value; }); const r = $('#mRef'); if (r) o.ref = r.value; }
function gsClean() { gsKeep(); const gs = (U.sheet?.gs || []).map(g => ({ name: (g.name || '').trim().slice(0, 24), lvl: g.lvl || 'N' })); if (gs.some(g => !g.name)) { toast('Type a name for each guest.', true); return null; } return gs; }
function manualPayCard(s) {
  const c = myClaimFor(s.id);
  if (c && c.status === 'pending' && isV(c)) return `<div class="goal held"><div class="ic">${ic(I.check).replace('<svg', '<svg width="22" height="22"')}</div><div style="flex:1"><b>Spot held · pay at the venue</b><span>Bring ${peso(c.amount)} (cash or GCash) to pay when you arrive. You’ll show on the list once an admin confirms your spot.</span></div><button class="btn sm ghost tap" data-a="leave" data-v="${s.id}">Cancel</button></div>`;
  if (c && c.status === 'pending') return `<div class="goal held"><div class="ic">${ic(I.check).replace('<svg', '<svg width="22" height="22"')}</div><div style="flex:1"><b>Spot held</b><span>Waiting for an admin to confirm your ${peso(c.amount)} ${payName(c.method)} payment · Ref ${esc(c.ref)}. We’ll notify you.</span></div></div>`;
  const rej = c && c.status === 'rejected' ? `<div class="item glass" style="margin-bottom:10px"><div class="ic">${ic(I.cash)}</div><div class="tx"><b>Payment not confirmed</b><span>${c.reason ? 'Reason: ' + esc(c.reason) + '. ' : ''}Check your payment and send it again.</span></div></div>` : '';
  return `${rej}<button class="paycta tap" data-a="sheet" data-v="mpay:${s.id}"><span class="ic">${ic(I.qr)}</span><span class="tx"><b>Pay ${peso(s.fee)} to join</b><span>${payAvail().map(x => x[1]).join(', ')} · your spot is held once you send proof</span></span>${ic(I.arrow).replace('<svg', '<svg width="20" height="20"')}</button>${s.pay_venue ? venueBtn(s) : '<p class="sub" style="text-align:center;margin:10px 0 0">Or pay at the desk and an admin will check you in.</p>'}`;
}
function mpayHTML() {
  const o = U.sheet, ss = sessById(o.sid) || D.session, av = payAvail(), m = o.m && D.club['qr_' + o.m] ? o.m : (av[0] || PAYM[0])[0], qr = D.club['qr_' + m], nm = payName(m);
  o.gs = o.gs || (o.go ? [{ name: '', lvl: 'N' }] : []); const ng = o.gs.length, tot = ss.fee * ((o.go ? 0 : 1) + ng);
  const who = o.go ? `${ng} guest${ng === 1 ? '' : 's'}` : ng ? `you + ${ng} guest${ng === 1 ? '' : 's'}` : '';
  return `<h2>${o.go ? 'Add guests' : 'Pay ' + peso(tot)}</h2><p>${esc(ss.title)} · ${sessWhen(ss)}. ${o.go ? `${peso(ss.fee)} per guest. Pay the total, then send your proof.` : 'Pay the exact amount, then send your proof. Your spot is held as soon as you send it.'}</p>
  ${guestEditor(o, ss)}
  <div class="gtotal"><span>Total${who ? ' · ' + who : ''}</span><b>${peso(tot)}</b></div>
  ${av.length > 1 ? `<div class="chips mtog">${av.map(([k, l]) => `<button aria-pressed="${m === k}" data-a="mpayM" data-v="${k}">${l}</button>`).join('')}</div>` : ''}
  <div class="qrbox qload"><div class="qbar" role="progressbar" aria-label="Loading QR code"><i></i></div><span class="qtxt">Loading QR code…</span><img src="${qr}" alt="Club ${nm} QR code" onload="this.parentNode.classList.add('ok')" onerror="this.parentNode.classList.add('bad')"></div>
  <button class="btn ghost wide tap" data-a="saveQR" style="margin-bottom:18px">Save QR to photos</button>
  <label class="fld">Reference number<input id="mRef" autocomplete="off" autocapitalize="characters" placeholder="From your payment receipt" value="${esc(o.ref || '')}"></label>
  <label class="fld">Screenshot of the receipt
    <span class="proofpick tap" id="mPick">${o.file ? `<img src="${o.prev}" alt="Receipt">` : '<b>Choose screenshot</b>'}<input type="file" accept="image/*" hidden data-c="proof"></span></label>
  <button class="btn wide tap" data-a="mpaySend" style="margin-top:14px">${o.go ? `Send proof and add ${ng === 1 ? 'guest' : 'guests'}` : ng ? 'Send proof and hold our spots' : 'Send proof and hold my spot'}</button>${ss.pay_venue ? venueBtn(ss) : ''}`;
}
function rejectHTML() {
  const c = (D.allClaims || []).find(x => x.id === U.sheet.cid); if (!c) return '<h2>Already handled</h2>';
  return `<h2>Reject payment</h2><p>${esc(P(c.player_id).name)} · ${peso(c.amount)} · Ref ${esc(c.ref)}. They’ll be notified with your reason and can try again.</p>
  <div class="chips rchips">${['Not received', 'Wrong amount', 'Unclear screenshot'].map(r => `<button data-a="rjPick" data-v="${r}">${r}</button>`).join('')}</div>
  <label class="fld">Reason<input id="rjWhy" maxlength="120" placeholder="Not received"></label>
  <button class="btn wide tap" data-a="rjSend" style="margin-top:14px">Reject and notify</button>`;
}
function payHTML() {
  const o = U.sheet;
  if (o.st === 'loading') return `<h2>Pay to join</h2><div class="payload"><span class="spin"></span><p>Making your QR code…</p></div>`;
  if (o.st === 'error') return `<h2>Pay to join</h2><p>${esc(o.msg)}</p><button class="btn tap" data-a="pay">Try again</button>`;
  if (o.st === 'expired') return `<h2>QR expired</h2><p>This code is no longer valid. If you already paid, wait a moment; it'll update by itself.</p><button class="btn tap" data-a="pay">Make a new QR</button>`;
  return `<h2>Pay ${peso(o.amount / 100)}</h2><p>${esc(D.session.title)} · expires in <b id="payT">${payLeft()}</b></p>
  <div class="qrbox"><img src="${o.qr}" alt="QR Ph code to pay ${peso(o.amount / 100)}"></div>
  <ol class="paysteps"><li><b>Save the QR</b> to your photos</li><li>Open <b>GCash, Maya or your bank app</b> and choose Scan QR, then upload the saved image</li><li>Pay. You'll join the queue here automatically.</li></ol>
  <div class="row2"><button class="btn ghost tap" data-a="saveQR">Save QR</button><button class="btn tap" data-a="payCheck">I've paid</button></div>
  <p class="sub" style="text-align:center;margin:12px 0 0;font-size:12px">On another phone? Just scan the code on screen.</p>`;
}
function pmoveHTML() {
  const S = D.session.state, { where, id } = U.sheet, onCourt = where[0] === 'c', idx = +where.slice(1);
  const inNext = new Set((S.next || []).flatMap(m => [...m.a, ...m.b]));
  const pool = S.q.filter(e => e.id !== id && (onCourt ? true : !inNext.has(e.id)));
  return `<h2>${esc(P(id).name)}</h2><p>${onCourt ? `Playing on ${CN(idx)}` : `In Up next ${idx + 1}`}. Swap them with someone waiting, or take them out.</p>
  <div class="shead" style="margin-top:4px"><h2 style="font-size:15px">Swap with</h2><span>${pool.length} waiting</span></div>
  <div class="list swapl">${pool.length ? pool.map(e => `<button class="qrow glass tap" data-a="swapIn" data-v="${e.id}">${av(e.id, 30)}<div class="tx"><b>${esc(P(e.id).name)}</b><span>${lvlOf(ratings()[e.id]?.r ?? 3.2)}${inNext.has(e.id) ? ' · in Up next' : ''}</span></div></button>`).join('') : '<p class="sub">Nobody else is waiting.</p>'}</div>
  ${(() => { const m = onCourt ? S.courts[idx] : (S.next || [])[idx]; const mate = m ? (m.a.includes(id) ? m.a : m.b).find(x => x && x !== id) : null; const cur = lockMate(id);
    return cur ? `<button class="btn ghost wide tap" data-a="unlockP" data-v="${id}" style="margin-top:12px">${LOCK} Unlock from ${esc(P(cur).name.split(' ')[0])}</button>` : mate && !lockMate(mate) ? `<button class="btn ghost wide tap" data-a="lockPair" data-v="${id}:${mate}" style="margin-top:12px">${LOCK} Lock with ${esc(P(mate).name.split(' ')[0])}</button>` : ''; })()}
  <button class="btn ghost wide tap" data-a="benchP" style="margin-top:12px">${onCourt ? 'Send back to the queue' : 'Skip this round (stay in queue)'}</button>
  <button class="btn ghost wide tap danger" data-a="dropP">Remove from tonight’s session</button>`;
}
function geditHTML() {
  const g = D.games.find(x => x.id === U.sheet.gid); if (!g) return '<h2>Game not found</h2>';
  const w = U.sheet.w || (g.score_a > g.score_b ? 'a' : 'b'), W = w === 'a' ? g.team_a : g.team_b, L = w === 'a' ? g.team_b : g.team_a;
  const tn = ids => ids.map(id => esc(P(id).name)).join(' & ');
  return `<h2>Fix game</h2><p>Court ${g.court} · ${fmtDate(g.created_at, { hour: 'numeric', minute: '2-digit' })}. Standings update right away.</p>
  <div class="chips gwin">${[['a', g.team_a], ['b', g.team_b]].map(([k, t]) => `<button aria-pressed="${w === k}" data-a="geW" data-v="${k}">${tn(t)} won</button>`).join('')}</div>
  <div class="scrow win"><label for="ws"><small>Winners</small>${tn(W)}</label><input id="ws" type="number" inputmode="numeric" value="${Math.max(g.score_a, g.score_b)}"></div>
  <div class="scrow"><label for="ls"><small>Losers</small>${tn(L)}</label><input id="ls" type="number" inputmode="numeric" value="${Math.min(g.score_a, g.score_b)}"></div>
  <p class="err" id="err"></p><button class="btn wide tap" data-a="geSave">Save changes</button>
  <button class="btn ghost wide tap danger" data-a="geDel">Delete this game</button>`;
}
function pvVals() {
  const ex = U.sheet.sid ? sessById(U.sheet.sid) : null, pv = U.sheet.pv ?? !!ex?.pay_venue, raw = ($('#fVcap')?.value ?? U.sheet.vcap ?? '').toString().trim();
  return { pay_venue: pv, venue_cap: pv && raw !== '' ? Math.max(0, parseInt(raw, 10) || 0) : null };
}
function sheetHTML() {
  const k = U.sheet?.k;
  if (k === 'pay') return payHTML();
  if (k === 'mpay') return mpayHTML();
  if (k === 'reject') return rejectHTML();
  if (k === 'create') return `<h2>Create</h2><p>Only admins can post these.</p><div class="list cmenu">${[
    ...(live() && started(D.session) ? [] : [['quick', I.bolt, 'Quick play', 'Start a queue right now. Add players by name, no sign-ups or payments']]),
    ['newSession', I.court, 'Open play', 'Schedule a session with queue, payments and courts'],
    ['newEvent', I.cal || I.trophy, 'Event', 'Tournament, clinic or special day with a date and fee'],
    ['newAnn', I.bell, 'Update', 'Short announcement in the Updates feed'],
    ['poNew', I.shirt || I.cash, 'Pre-order', 'Merch like jerseys: photos, sizes, payment upfront']
  ].map(([v, icn, t, d]) => `<button class="item glass tap" data-a="createGo" data-v="${v}"><div class="ic">${ic(icn)}</div><div class="tx"><b>${t}</b><span>${d}</span></div>${ic(I.arrow).replace('<svg', '<svg width="18" height="18"')}</button>`).join('')}</div>`;
  if (k === 'po') return poHTML();
  if (k === 'poNew') return poNewHTML();
  if (k === 'poAdmin') return poAdminHTML();
  if (k === 'imgv') return `<div class="proofbig"><img src="${U.sheet.src}" alt=""></div>`;
  if (k === 'proofv') return `<div class="proofbig"><img src="${D.proofUrl[U.sheet.cid] || ''}" alt="Payment screenshot"></div>`;
  if (k === 'win') {
    const c = D.session.state.courts[U.sheet.ci]; if (!c) return '<h2>This court changed</h2>';
    const W = U.sheet.w === 'a' ? c.a : c.b, L = U.sheet.w === 'a' ? c.b : c.a, T = D.session.state.T;
    return `<h2>${W.map(id => esc(P(id).name.split(' ')[0])).join(' & ')} won</h2><p>${CN(U.sheet.ci)} · games to ${T}${D.session.state.wb2 ? ', win by 2' : ''}.</p>
    <div class="scrow win"><label for="ws"><small>Winners</small>${W.map(id => esc(P(id).name)).join(' & ')}</label><input id="ws" type="number" inputmode="numeric" placeholder="${T}"></div>
    <div class="scrow"><label for="ls"><small>Losers</small>${L.map(id => esc(P(id).name)).join(' & ')}</label><input id="ls" type="number" inputmode="numeric"></div>
    <p class="err" id="err"></p><button class="btn wide tap" id="saveBtn" data-a="saveScore">Save and call next group</button>`;
  }
  if (k === 'pmove') return pmoveHTML();
  if (k === 'roster') return rosterHTML();
  if (k === 'sv') return sessViewHTML();
  if (k === 'gedit') return geditHTML();
  if (k === 'score') {
    const c = D.session.state.courts[U.sheet.ci]; if (!c) return '';
    return `<h2>${CN(U.sheet.ci)} score</h2><p>Games to ${D.session.state.T}${D.session.state.wb2 ? ', win by 2' : ''}.</p>
    <div class="scrow"><label for="sa">${c.a.map(id => esc(P(id).name)).join(' & ')}</label><input id="sa" type="number" inputmode="numeric"></div>
    <div class="scrow"><label for="sb">${c.b.map(id => esc(P(id).name)).join(' & ')}</label><input id="sb" type="number" inputmode="numeric"></div>
    <p class="err" id="err"></p><button class="btn wide tap" id="saveBtn" data-a="saveScore">Save and call next group</button><button class="btn wide ghost tap" data-a="close">Cancel</button>`;
  }
  if (k === 'quick') {
    const on = !!U.sheet.cnt;
    return `<h2>Quick <span class="ser">play</span></h2><p>Courts open right away. Check in members or type walk-in names, then the queue runs as usual.</p>
    <div class="form"><label>Name<input id="fTitle" type="text" maxlength="40" value="${esc(U.sheet.title ?? 'Quick play')}"></label>
     ${(U.sheet.loc || locInit(D.club.venue, false), '')}<div class="fld">Location<div id="locPick">${locPickHTML()}</div></div>
     <div class="row2"><label>Courts<input id="fCourts" type="number" min="1" max="6" value="${U.sheet.nc ?? 2}"></label><label>Games to<input id="fTo" type="number" min="5" max="21" value="${U.sheet.to ?? 11}"></label></div></div>
    <div class="settings glass" style="margin-top:12px"><div class="set"><span class="ic">${ic(I.trophy)}</span><label>Count toward ratings and awards<small>${on ? 'Games update ratings and standings, and the night gets award cards. Use this for your own club playing for real.' : 'Just for fun. Games won’t touch anyone’s rating, standings or awards. Good for other groups borrowing the queue.'}</small></label><button class="sw" role="switch" aria-checked="${on}" aria-label="Count toward ratings and awards" data-a="qkCnt"></button></div>
     ${on ? '' : `<div class="set"><span class="ic">${ic(I.crown)}</span><label>Award cards<small>${U.sheet.noaw ? 'Off. Just the queue and live standings, no award cards at the end.' : 'Fun award cards at the end, with your club’s logo. Turn off if awards don’t fit this event.'}</small></label><button class="sw" role="switch" aria-checked="${!U.sheet.noaw}" aria-label="Award cards" data-a="qkAw"></button></div>`}</div>
    <p class="err" id="err"></p><button class="btn wide tap" data-a="quickGo">${PLAY} Start now</button><button class="btn wide ghost tap" data-a="close">Cancel</button>`;
  }
  if (k === 'newSession') {
    const s = U.sheet.sid ? sessById(U.sheet.sid) : null, d = s ? new Date(s.starts_at) : new Date(), pad = n => String(n).padStart(2, '0');
    const day = mnl(d).ymd, t0 = s ? mnl(d).hm : '18:00';
    const t1 = s && s.ends_at ? mnl(s.ends_at).hm : '22:00';
    return `<h2>${s ? 'Edit open play' : 'New open play'}</h2><p>${s ? 'Changes show on everyone’s phone right away.' : 'Players see it on Home as soon as you save.'}</p>
    <div class="form"><label>Title<input id="fTitle" type="text" maxlength="40" value="${esc(s ? s.title : 'Open play')}"></label>
     ${(locInit(s ? s.venue : D.club.venue, false), '')}<div class="fld">Location<div id="locPick">${locPickHTML()}</div></div>
     <div class="row2"><label>Date<input id="fDay" type="date" value="${day}"></label><label>Courts<input id="fCourts" type="number" min="1" max="6" value="${s ? s.state.nc : 4}"></label></div>
     <div class="row2"><label>Starts<input id="fT0" type="time" value="${t0}"></label><label>Ends<input id="fT1" type="time" value="${t1}"></label></div>
     <div class="row2"><label>Fee (₱)<input id="fFee" type="number" min="0" value="${s ? s.fee : 150}"></label><label>Slots<input id="fCap" type="number" min="1" value="${s ? s.cap : 32}"></label></div></div>
    ${(() => { const pv = U.sheet.pv ?? !!s?.pay_venue; return `<div class="settings glass" style="margin-top:12px"><div class="set"><span class="ic">${ic(I.cash)}</span><label>Allow pay at the venue<small>Players can hold a spot now and pay cash or GCash when they arrive. You mark them paid at check-in.</small></label><button class="sw" role="switch" aria-checked="${pv}" aria-label="Allow pay at the venue" data-a="nsPV"></button></div>
     ${pv ? `<div class="set"><span class="ic">${ic(I.users)}</span><label>Pay-at-venue spots<small>Most spots that can be held without paying. Leave empty for no limit.</small></label><input id="fVcap" class="vcap" type="number" min="0" inputmode="numeric" placeholder="No limit" value="${U.sheet.vcap ?? (s?.venue_cap ?? '')}"></div>` : ''}</div>`; })()}
    ${!s && (D.lastClosed || D.session) && (D.lastClosed || D.session).state?.checked?.length ? `<div class="settings glass" style="margin-top:12px"><div class="set"><span class="ic">${ic(I.users)}</span><label>Start with same players<small>Check in the ${(D.lastClosed || D.session).state.checked.length} players from “${esc((D.lastClosed || D.session).title)}” and keep its mode and scoring</small></label><button class="sw" role="switch" aria-checked="${!!U.samePl}" aria-label="Start with same players" data-a="samePl"></button></div></div>` : ''}
    <p class="err" id="err"></p><button class="btn wide tap" data-a="saveSession">${s ? 'Save changes' : 'Create open play'}</button><button class="btn wide ghost tap" data-a="close">Cancel</button>`;
  }
  if (k === 'closeSess') {
    const S = D.session?.state || {}, G = sessGames(), on = (S.courts || []).map((c, i) => c && c.t0 ? i : -1).filter(i => i >= 0);
    const played = new Set(G.flatMap(g => [...g.team_a, ...g.team_b])).size, t = x => Date.parse(x);
    const dur = G.length ? Math.round((Math.max(...G.map(g => t(g.created_at))) - Math.min(...G.map(g => t(g.started_at || g.created_at)))) / 60000) : 0;
    const durTx = dur >= 60 ? `${Math.floor(dur / 60)}h ${dur % 60}m` : `${dur}m`;
    const na = noAw(D.session), fun = D.casual.has(D.session?.id);
    return `<h2>End <span class="ser">session</span></h2><p>${na ? 'We’ll show tonight’s final standings. Award cards are off for this quick play.' : fun ? 'We’ll work out the fun awards and show the final standings.' : 'We’ll work out tonight’s awards, celebrate the winners and let everyone who played know.'}</p>
    <div class="wrapst"><div><b>${G.length}</b><span>Games</span></div><div><b>${played}</b><span>Players</span></div><div><b>${G.length ? durTx : '–'}</b><span>On court</span></div></div>
    ${on.length ? `<div class="rnote"><b>!</b><span>${on.map(i => esc(CN(i))).join(', ')} ${on.length === 1 ? 'is' : 'are'} still playing. Save ${on.length === 1 ? 'that score' : 'those scores'} first, or ${on.length === 1 ? 'that game won’t' : 'those games won’t'} count.</span></div>
      <button class="btn wide ghost tap" data-a="goSave" style="margin-top:8px">Save the score${on.length === 1 ? '' : 's'} first</button>` : ''}
    ${G.length || na ? '' : '<div class="rnote"><b>!</b><span>No games were scored, so there won’t be any awards for this session.</span></div>'}
    ${G.length && !na ? `<div class="gphoto">${U.groupFile ? `<div class="gpick gdone"><img src="${URL.createObjectURL(U.groupFile)}" alt="Group photo"></div><div class="gacts"><button class="btn sm ghost tap" data-a="gAdjust">Adjust</button><label class="btn sm ghost tap">Change<input type="file" accept="image/*" hidden data-c="groupPhoto"></label><button class="btn sm ghost tap" data-a="gRemove">Remove</button></div>` : `<label class="gpick tap" id="gPick">${ic(I.cam)}<b>Add a group or court photo</b><span>Optional. You’ll frame it to fit the award cards.</span><input type="file" accept="image/*" hidden data-c="groupPhoto"></label>`}</div>` : ''}
    <p class="err" id="err"></p><button class="btn wide tap ${on.length ? 'warnb' : ''}" data-a="closeSession">${on.length ? 'End anyway' : G.length && !na ? '🏆 End and announce awards' : 'End session'}</button><button class="btn wide ghost tap" data-a="close">Keep playing</button>`;
  }
  if (k === 'wrap') {
    const A = deck(), aw = A.map((it, i) => ({ it, i })).filter(x => x.it.k === 'award').slice(0, 3), G = aGames(), cover = A.findIndex(x => x.k === 'cover');
    const played = new Set(G.flatMap(g => [...g.team_a, ...g.team_b])).size;
    return `<div class="wraphd"><div class="wrapic">🏆</div><h2>That’s a <span class="ser">wrap!</span></h2><p>${esc(aSess()?.title || 'Open play')} · ${G.length} game${G.length === 1 ? '' : 's'} · ${played} player${played === 1 ? '' : 's'}</p></div>
    ${aw.length ? `<div class="wrapaw">${aw.map(({ it, i }) => `<button class="wrapa glass tap" data-a="story" data-v="${i}"><span class="avs">${it.ids.slice(0, 2).map(id => av(id, 40)).join('')}</span><span class="tx"><small>${esc(it.label)}</small><b>${esc(it.who)}</b></span><span class="go">›</span></button>`).join('')}</div>` : '<p class="sub" style="text-align:center">No awards this time. Play a few games next session!</p>'}
    <p class="sub" style="text-align:center;font-size:12.5px;margin:10px 0 4px">${D.casual.has(aSess()?.id) ? 'Just-for-fun awards. Save the cards and send them to the players, or have them get the app to see live standings and save their own.' : 'Everyone who played got a notification that the awards are in.'}</p>
    ${cover >= 0 ? `<button class="btn wide tap" data-a="story" data-v="${cover}">Share the recap card</button>` : ''}
    <button class="btn wide ghost tap" data-a="seeAwards">See all awards &amp; standings</button>`;
  }
  if (k === 'crop') return `<h2>Adjust your <span class="ser">photo</span></h2><p>Drag to move. Pinch or use the slider to zoom.</p>
    <div class="crop" id="crop"><img id="cropImg" alt="Your photo" draggable="false"><i class="cring"></i></div>
    <input id="zoom" type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom">
    <p class="err" id="err"></p><button class="btn wide tap" id="saveBtn" data-a="saveCrop">Use this photo</button><button class="btn wide ghost tap" data-a="close">Cancel</button>`;
  if (k === 'lvlReq') { const st = ratings(), cur = lvlOf(st[D.me.id]?.r ?? +(D.me.rating0 ?? 3.2)), sel = U.sheet.lv;
    return `<h2>Request a <span class="ser">level</span></h2><p>You’re ${cur} right now (rating ${(+(st[D.me.id]?.r ?? D.me.rating0 ?? 3.2)).toFixed(2)}). Pick the level you think fits. An admin will check it. If they approve, your rating starts from that level and keeps adjusting after every game.</p>
    <div class="list">${LEVELS.filter(l => l[1] !== cur).map(l => `<button class="qrow glass tap ${sel === l[0] ? 'sel' : ''}" data-a="lrPick" data-v="${l[0]}"><div class="tx"><b>${l[1]}</b><span>${esc(l[2])}</span></div>${sel === l[0] ? '<span class="pill ok">✓</span>' : ''}</button>`).join('')}</div>
    <div class="form" style="margin-top:12px"><label>Reason <small style="font-weight:500;opacity:.6">(optional)</small><input id="lrNote" type="text" maxlength="200" placeholder="e.g. I’ve played for 2 years at another club" value="${esc(U.sheet.note || '')}"></label></div>
    <p class="err" id="err"></p><button class="btn wide tap" data-a="lrSend" ${sel ? '' : 'disabled style="opacity:.5"'}>Send request</button><button class="btn wide ghost tap" data-a="close">Cancel</button>`; }
  if (k === 'spirit') { const G = D.games.filter(g => g.session_id === U.sheet.sid), ids = [...new Set(G.flatMap(g => [...g.team_a, ...g.team_b]))].filter(id => D.pm[id]).sort((a, b) => P(a).name.localeCompare(P(b).name)), pick = U.sheet.pick, why = U.sheet.why || '';
    const WHY = ['Best energy', 'Great sportsmanship', 'Most improved', 'Team player', 'Loudest cheers'];
    return `<h2>Club <span class="ser">Favourite</span></h2><p>Your pick for the night. It shows up as a gold card next to the other awards.</p>
    <div class="list">${ids.map(id => `<button class="qrow glass tap ${pick === id ? 'sel' : ''}" data-a="spiritPick" data-v="${id}">${av(id, 32)}<div class="tx"><b>${esc(P(id).name)}</b></div>${pick === id ? '<span class="pill ok">✓</span>' : ''}</button>`).join('')}</div>
    <div class="chips" style="flex-wrap:wrap;margin-top:12px">${WHY.map(w => `<button aria-pressed="${why === w}" data-a="spiritWhy" data-v="${w}">${w}</button>`).join('')}</div>
    <div class="form" style="margin-top:10px"><label>Reason on the card<input id="spWhy" type="text" maxlength="60" placeholder="e.g. Best energy" value="${esc(why)}"></label></div>
    <button class="btn wide tap" data-a="spiritSave" ${pick ? '' : 'disabled style="opacity:.5"'}>Give the award</button>${U.sheet.had ? '<button class="btn wide ghost tap" data-a="spiritClear">Remove the award</button>' : ''}<button class="btn wide ghost tap" data-a="close">Cancel</button>`; }
  if (k === 'plvl') { const x = P(U.sheet.id), st = ratings(), s0 = st[x.id] || { g: 0, r: +(x.rating0 ?? 3.2) }, cur = x.rating0 == null && x.user_id && !s0.g ? null : lvlOf(s0.r);
    return `<h2>${esc(x.name.split(' ')[0])}’s <span class="ser">level</span></h2><p>${cur ? `${cur} · rating ${(+s0.r).toFixed(2)} · ${s0.g} game${s0.g === 1 ? '' : 's'}.` : 'No level picked yet.'} ${s0.g ? 'Their rating restarts at the level you pick, then keeps adjusting after every game. Past games and standings don’t change.' : 'They haven’t played yet, so this just sets their starting level.'}</p>
    <div class="list">${LEVELS.map(l => `<button class="qrow glass tap ${cur === l[1] ? 'sel' : ''}" data-a="plvlPick" data-v="${l[0]}"><div class="tx"><b>${l[1]} <small style="opacity:.6;font-weight:600">${l[3].toFixed(1)}</small></b><span>${esc(l[2])}</span></div>${cur === l[1] ? '<span class="pill ok">Current</span>' : ''}</button>`).join('')}</div>
    ${D.admin && !x.user_id ? `<div class="dzone lnkz"><b>Link to their app account</b><small>Did ${esc(x.name.split(' ')[0])} just sign up? Pick their account. Their games, spot on tonight’s list and standings move to it, and this guest entry is removed.</small>
      <input class="search" type="search" placeholder="Search members" data-c="lgq" value="${esc(U.sheet.lq || '')}" style="margin-top:10px"><div class="list" id="lgL">${linkRows(x.id)}</div></div>` : ''}
    ${D.owner && x.user_id !== D.user.id ? (() => { const played = !!s0.g, adm = x.user_id && D.admins.includes(x.user_id);
      return `<div class="dzone"><b>Delete ${x.user_id ? 'account' : 'guest'}</b><small>${played ? `Can’t be deleted: ${esc(x.name.split(' ')[0])} has played ${s0.g} scored game${s0.g === 1 ? '' : 's'}, and removing them would change past standings and awards.` : adm ? 'Turn off their admin access first.' : 'For test or duplicate accounts. Removes them, their login, payments and chat. This can’t be undone.'}</small>${!played && !adm ? `<button class="btn wide ghost danger tap" data-a="delMember" data-v="${x.id}">Delete ${esc(x.name)}</button>` : ''}</div>`; })() : ''}
    <button class="btn wide ghost tap" data-a="sheet" data-v="members">Back</button>`; }
  if (k === 'members') return `<h2>Members and <span class="ser">admins</span></h2><p>Admins can run sessions, check players in, enter scores and post updates.${D.owner ? '' : ' Only the club owner can add or remove admins.'}</p>
    <input class="search" type="search" placeholder="Search by name or email" data-c="msearch" value="${esc(U.mq || '')}">
    <div class="list" id="mList">${memberRows()}</div>
    <button class="btn wide ghost tap" data-a="close">Done</button>`;
  if (k === 'newAnn') { const x = U.sheet.id ? D.ann.find(z => z.id === U.sheet.id) : null; return `<h2>${x ? 'Edit update' : 'Post an update'}</h2><p>${x ? 'Changes show for everyone right away. Members aren’t notified again.' : 'Everyone sees it on Home.'}</p><div class="form"><div class="postas"><span>Post as</span><div class="chips">${[['club', 'Club'], ['me', D.me ? `You (${esc(D.me.name.split(' ')[0])})` : 'You']].map(([k, l]) => `<button aria-pressed="${(U.sheet.as || (x ? (x.as_club ? 'club' : 'me') : 'club')) === k}" data-a="annAs" data-v="${k}">${l}</button>`).join('')}</div></div><label>Headline<input id="fT" type="text" maxlength="80" value="${esc(U.sheet.t ?? x?.title ?? '')}"></label><label>Details<textarea id="fB" class="dbox" rows="7" maxlength="3000" data-c="grow" placeholder="Write as much as you need. Line breaks and numbered lists show as typed.">${esc(U.sheet.b ?? x?.body ?? '')}</textarea><small class="ccount" id="fBc">${(U.sheet.b ?? x?.body ?? '').length} / 3000</small></label></div><p class="err" id="err"></p><button class="btn wide tap" data-a="saveAnn">${x ? 'Save changes' : 'Post'}</button><button class="btn wide ghost tap" data-a="close">Cancel</button>`; }
  if (k === 'ev') return evHTML();
  if (k === 'evAdmin') return evAdminHTML();
  if (k === 'newEvent') return evFormHTML();
  if (k === 'locs') return locsHTML();
  if (k === 'cslot') return cslotHTML();
  if (k === 'lockPick') {
    const S = D.session.state, sel = U.sheet.sel || [], q = (U.sheet.q || '').toLowerCase();
    const L = (S.checked || []).filter(id => !lockMate(id) && P(id).name.toLowerCase().includes(q));
    return `<h2>Lock a <span class="ser">pair</span></h2><p>Pick two players. They’ll always be on the same team until you unlock them.</p>
    <input class="search" type="search" placeholder="Search checked-in players" data-c="lockQ" value="${esc(U.sheet.q || '')}" style="margin-top:6px">
    <div class="list swapl">${L.length ? L.map(id => `<button class="qrow glass tap ${sel.includes(id) ? 'sel' : ''}" data-a="lkSel" data-v="${id}">${av(id, 30)}<div class="tx"><b>${esc(P(id).name)}</b><span>${lvlOf(ratings()[id]?.r ?? 3.2)}</span></div>${sel.includes(id) ? '<span class="pill ok">✓</span>' : ''}</button>`).join('') : '<p class="sub">Check players in first.</p>'}</div>
    <button class="btn wide tap" data-a="lockPair" data-v="${sel.join(':')}" ${sel.length === 2 ? '' : 'disabled'} style="margin-top:12px">${sel.length === 2 ? `Lock ${esc(P(sel[0]).name.split(' ')[0])} &amp; ${esc(P(sel[1]).name.split(' ')[0])}` : `Pick ${2 - sel.length} more`}</button>
    <button class="btn ghost wide tap" data-a="close">Cancel</button>`;
  }
  if (k === 'nslot') {
    const S = D.session.state, { ni, t, pos } = U.sheet, m = (S.next || [])[ni]; if (!m) return '<h2>This match changed</h2><button class="btn wide ghost tap" data-a="close">Close</button>';
    const st = ratings(), r = id => st[id]?.r ?? +(P(id).rating0 ?? 3.2), cur = m[t][pos], inM = new Set([...m.a, ...m.b]);
    const where = id => { const k = (S.next || []).findIndex((o, j) => j !== ni && [...o.a, ...o.b].includes(id)); return k >= 0 ? ` · in Up next ${k + 1} (they’ll trade places)` : ''; };
    const q = (U.sheet.q || '').toLowerCase(), L = S.q.filter(e => !inM.has(e.id) && P(e.id).name.toLowerCase().includes(q));
    return `<h2>Swap ${esc(P(cur).name.split(' ')[0])}</h2><p>Up next ${ni + 1} · Team ${t === 'a' ? 1 : 2}. Pick who plays instead. ${esc(P(cur).name.split(' ')[0])} stays in the queue.</p>
    <input class="search" type="search" placeholder="Search the queue" data-c="nslotQ" value="${esc(U.sheet.q || '')}" style="margin-top:6px">
    <div class="list swapl">${L.length ? L.map(e => `<button class="qrow glass tap" data-a="nPick" data-v="${e.id}">${av(e.id, 30)}<div class="tx"><b>${esc(P(e.id).name)}</b><span>${lvlOf(r(e.id))} · ${r(e.id).toFixed(1)}${where(e.id)}</span></div></button>`).join('') : '<p class="sub">No one else is waiting.</p>'}</div>
    <button class="btn ghost wide tap" data-a="close" style="margin-top:12px">Cancel</button>`;
  }
  if (k === 'inbox') return inboxHTML();
  if (k === 'ann') return annHTML();
  if (k === 'locEdit') return locEditHTML();
  return '';
}
function linkRows(gid) {
  const q = (U.sheet?.lq || '').toLowerCase();
  const L = D.players.filter(p => p.user_id && p.id !== gid && (!q || p.name.toLowerCase().includes(q) || (D.emails[p.user_id]?.email || '').toLowerCase().includes(q)))
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')).slice(0, 8);
  return L.map(p => `<button class="qrow glass tap" data-a="linkGuest" data-v="${p.id}">${av(p.id, 32)}<div class="tx"><b>${esc(p.name)}</b><span>${esc(D.emails[p.user_id]?.email || 'Member')}${p.created_at ? ' · joined ' + relDay(p.created_at).toLowerCase() : ''}</span></div><span class="go">›</span></button>`).join('') || '<p class="sub" style="margin:6px 0">No members match.</p>';
}
function memberRows() {
  const q = (U.mq || '').toLowerCase();
  const st = ratings(), lvl = p => lvlOf(st[p.id]?.r ?? +(p.rating0 ?? 3.2));
  const rows = D.players.filter(p => p.user_id || (!p.demo && D.admin)).map(p => ({ p, e: D.emails[p.user_id] || {}, a: D.admins.includes(p.user_id) }))
    .filter(x => !q || x.p.name.toLowerCase().includes(q) || (x.e.email || '').toLowerCase().includes(q))
    .sort((x, y) => (y.a - x.a) || (!!y.p.user_id - !!x.p.user_id) || x.p.name.localeCompare(y.p.name));
  if (!rows.length) return '<p class="sub">No members found.</p>';
  return rows.map(x => {
    const self = x.p.user_id === D.user.id;
    return `<div class="qrow" style="padding:8px 0;border-bottom:1px solid var(--hair);border-radius:0">${av(x.p.id, 38)}<div class="tx"><b>${esc(x.p.name)}${self ? ' (you)' : ''}</b><span>${x.p.user_id ? esc(x.e.email || '') : 'Guest'}${x.a ? (D.owner && self ? ' · Owner' : ' · Admin') : ''}</span></div>
     ${D.admin ? `<button class="lvlb tap" data-a="sheet" data-v="plvl:${x.p.id}" aria-label="Change level for ${esc(x.p.name)}">${x.p.rating0 == null && x.p.user_id && !st[x.p.id]?.g ? 'No level' : lvl(x.p)}</button>` : ''}
     ${x.p.user_id ? `<button class="sw" role="switch" aria-checked="${x.a}" aria-label="Admin access for ${esc(x.p.name)}" ${self || !D.owner ? 'disabled style="opacity:.45"' : `data-a="toggleAdmin" data-v="${x.p.user_id}"`}></button>` : '<span class="swsp"></span>'}</div>`;
  }).join('');
}
function openSheet(o) {
  U.sheet = o;
  $('#layer').innerHTML = `<div class="scrim" data-a="scrim"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><button class="shx tap" data-a="close" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>${sheetHTML()}</div></div>`;
  document.documentElement.classList.add('lock');
  // On phones and tablets, don't pop the keyboard up straight away
  if (!matchMedia('(pointer: coarse)').matches && !['roster', 'pmove', 'mpay', 'ann'].includes(o.k)) $('#layer input')?.focus();
}
function closeSheet() {
  const sh = $('.sheet'), sc = $('.scrim');
  stopPay();
  const done = () => { U.sheet = null; $('#layer').innerHTML = ''; if (!$('#chatv')) document.documentElement.classList.remove('lock'); update(false); };
  if (!sh || RM) return done();
  sh.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], { duration: 300, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
  sc.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).onfinish = done;
}
const err = m => { const e = $('#err'); if (e) e.textContent = m; const sh = $('.sheet'); if (sh) { sh.classList.remove('shake'); void sh.offsetWidth; sh.classList.add('shake'); } };

// ---------- effects ----------
function toast(t, bad) {
  if (bad === undefined) bad = /error|fail|couldn|can’t|invalid|wrong|didn’t|denied|not /i.test(t);
  if (bad) play('error');
  document.querySelectorAll('.toast').forEach(e => e.remove());
  const d = document.createElement('div'); d.className = 'toast glass' + (bad ? ' bad' : ''); d.innerHTML = `<i>${bad ? '!' : ic(I.check).replace('<svg', '<svg width="14" height="14"')}</i>`; d.append(t); document.body.append(d);
  setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400); }, 2400);
}
function notifSub() {
  const s = pushState();
  return s === 'install' ? 'Add the app to your Home Screen to turn these on' : s === 'unsupported' ? 'Not supported in this browser' : s === 'denied' ? 'Blocked. Allow them in your phone’s settings for this app' : 'New messages and @mentions';
}
function notifChips() {
  const s = pushState(); if (s !== 'default' && s !== 'granted') return '';
  const on = s === 'granted' && U.pushOn !== false;
  return `<button aria-pressed="${on}" data-a="pushSet" data-v="on">On</button><button aria-pressed="${!on}" data-a="pushSet" data-v="off">Off</button>`;
}
function confetti() {
  play('success');
  if (RM) return;
  const cols = ['#023020', '#000000', '#F4E3EA', '#C8E62B'];
  for (let i = 0; i < 46; i++) {
    const c = document.createElement('i'); c.className = 'conf'; c.style.background = cols[i % 4]; c.style.left = '50%'; c.style.top = '38%'; document.body.append(c);
    const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 220, dx = Math.cos(a) * v, dy = Math.sin(a) * v - 160;
    c.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx}px,${dy + 420}px) rotate(${Math.random() * 720 - 360}deg)`, opacity: 0 }], { duration: 1400 + Math.random() * 600, easing: 'cubic-bezier(.15,.7,.3,1)' }).onfinish = () => c.remove();
  }
}
function countUp(root) {
  if (RM) return;
  root.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count, suf = el.dataset.suf || '', t0 = performance.now(), Dd = 900;
    const f = t => { const k = Math.min(1, (t - t0) / Dd), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e) + suf; if (k < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
}

// ---------- shell & render ----------
const TABS = ['home', 'courts', 'stand', 'awards', 'chat'];
let chat = null;
const WIDE = matchMedia('(min-width: 760px)');
WIDE.addEventListener?.('change', () => { if (U.tab === 'home' && !U.sheet) update(false); });
function shell() {
  $('#root').innerHTML = `<div id="app">
  <header><span class="mk m-badge badge" role="img" aria-label="Inside Out badge"></span><span class="mk m-word word" role="img" aria-label="Inside Out Pickle Club"></span>
   <button class="thm glass tap rfb" data-a="refresh" aria-label="Refresh"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg></button>
   <button class="thm glass tap bell" id="bell" data-a="sheet" data-v="inbox" aria-label="Notifications"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/></svg><i class="nbadge" id="nbadge" hidden></i></button>
   <button class="hav tap" id="hav" data-a="tab" data-v="me" aria-label="Your profile"></button></header>
  <main id="view"></main>
  <nav class="tabs glass" aria-label="Sections"><span class="ind" id="ind"></span>
   ${[['home', 'Home', '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'], ['courts', 'Courts', I.court], ['stand', 'Standings', '<path d="M5 21V11M12 21V4M19 21v-7"/>'], ['awards', 'Awards', I.trophy], ['chat', 'Chat', '<path d="M4 5h16v11H9l-5 4z"/>']]
      .map(([v, l, d]) => `<button class="tap" data-a="tab" data-v="${v}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${d}</svg>${l}</button>`).join('')}
  </nav></div>`;
}
// New members finish their profile (photo, name, level, gender) before using the app
const needsSetup = () => !!(D.me && D.me.user_id && !D.me.profile_done && !D.demo);
function setupHTML() {
  const p = D.me, st = ratings(), s0 = st[p.id] || { g: 0 }, lvLock = s0.g > 0 || p.rating_set != null, lv = p.rating0 == null && !lvLock ? null : lvlOf(+(s0.r ?? p.rating0));
  const okPhoto = !!p.photo_url, okLvl = !!lv, okG = !!p.gender, nm = U.setupName ?? p.name ?? '';
  const chk = ok => `<span class="stck ${ok ? 'ok' : ''}">${ok ? '✓' : ''}</span>`;
  return `<div class="setup"><h1 class="title">Set up your <span class="ser">Profile</span></h1><p class="sub">Four quick things so you’re ready for open plays, events and award cards.</p>
  <section class="glass sstep"><div class="sshead">${chk(okPhoto)}<div><b>Profile photo</b><small>Used on courts and your award cards. Chest-up, facing the camera, good light.</small></div></div>
   <label class="sphoto tap">${okPhoto ? av(p.id, 96) : `<span class="sph0">${ic(I.cam)}</span>`}<span class="btn sm ${okPhoto ? 'ghost' : ''}">${okPhoto ? 'Change photo' : 'Add a photo'}</span><input type="file" accept="image/*" hidden data-c="photo"></label></section>
  <section class="glass sstep"><div class="sshead">${chk(nm.trim().length >= 2)}<div><b>Display name</b><small>How you’ll appear on courts, standings and awards.</small></div></div>
   <input id="sName" class="sin" type="text" maxlength="24" placeholder="e.g. Jay M." value="${esc(nm)}" data-c="sname"></section>
  <section class="glass sstep"><div class="sshead">${chk(okLvl)}<div><b>Skill level</b><small>${lvLock ? 'Set by your games.' : 'Be honest, it keeps games balanced. You can change it until your first game.'}</small></div></div>
   <div class="slv">${LEVELS.map(l => `<button class="tap ${lv === l[1] ? 'on' : ''}" ${lvLock ? 'disabled' : `data-a="setlvl" data-v="${l[0]}"`}><b>${l[1]}</b><small>${esc(l[2])}</small></button>`).join('')}</div></section>
  <section class="glass sstep"><div class="sshead">${chk(okG)}<div><b>Gender</b><small>Used for mixed doubles and event divisions.</small></div></div>
   <div class="chips">${[['m', 'Man'], ['f', 'Woman']].map(([k, l]) => `<button aria-pressed="${p.gender === k}" data-a="setupG" data-v="${k}">${l}</button>`).join('')}</div></section>
  <p class="err" id="setupErr"></p>
  <button class="btn wide tap" data-a="setupDone">Finish setup</button>
  <button class="btn wide ghost tap" data-a="signOut" style="margin-top:6px">Sign out</button></div>`;
}
function render(enter) {
  const v = $('#view'); if (!v) return;
  document.documentElement.classList.toggle('insetup', needsSetup());
  if (needsSetup()) { v.innerHTML = setupHTML(); $('#hav').innerHTML = av(D.me.id, 44); v.dataset.tab = 'setup'; return; }
  v.innerHTML = U.tab === 'home' ? home() : U.tab === 'courts' ? courts() : U.tab === 'stand' ? stand() : U.tab === 'awards' ? awards() : U.tab === 'chat' ? (chat ? chat.listHTML() : '') : me();
  v.classList.remove('enter');
  const hs = v.querySelector('#homeVid'); if (hs) { hs.replaceWith(homeBanner()); const vd = HOMEV.querySelector('video'); if (vd && vd.paused) vd.play?.().catch(() => { }); requestAnimationFrame(bannerClip); setTimeout(bannerClip, 700); }
  fitHeads(v);
  if (enter && !RM) { [...v.children, ...(v.querySelector('.hcover')?.children || [])].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 10))); void v.offsetWidth; v.classList.add('enter'); countUp(v); }
  document.querySelectorAll('nav.tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.v === U.tab));
  const ti = TABS.indexOf(U.tab), ind = $('#ind'); if (ind) { ind.style.setProperty('--ti', Math.max(0, ti)); ind.style.transform = ''; ind.style.opacity = ti < 0 ? 0 : 1; } v.dataset.tab = U.tab;
  if (chat) chat.badge();
  $('#hav').innerHTML = D.me ? av(D.me.id, 44) : '';
  nBadge();
  let bn = $('#asm');
  if (D.realAdmin && U.asMember) { if (!bn) { bn = document.createElement('div'); bn.id = 'asm'; bn.className = 'asm glass'; document.body.append(bn); } bn.innerHTML = `<span><b>Member view</b></span><button class="btn sm tap" data-a="asMember">Back to admin</button>`; }
  else bn?.remove();
  U.flash = null;
}
function update(enter) {
  const ae = document.activeElement;
  if (ae && ae.matches && ae.matches('input,textarea,select') && !enter) return; // don't wipe what someone is typing
  render(enter);
}

// ---------- writes ----------
// Session changes show on screen instantly, then save in the background one after another.
let MQ = Promise.resolve(), MQn = 0;
async function mutateRemote(fn, sid) {
  for (let i = 0; i < 4; i++) {
    const { data: row, error } = await sb.from('sessions').select('state,version').eq('id', sid).single();
    if (error) { toast('Couldn’t reach the server'); return false; }
    const st = structuredClone(row.state); fn(st);
    const { data, error: e2 } = await sb.from('sessions').update({ state: st, version: row.version + 1 }).eq('id', sid).eq('version', row.version).select('id');
    if (e2) { toast(e2.message); return false; }
    if (data && data.length) { const x = sessById(sid); if (x) { x.state = st; x.version = row.version + 1; } return true; }
  }
  toast('Someone else is updating. Try again.'); return false;
}
async function mutate(fn, sid) {
  sid = sid || D.session.id;
  const x = sessById(sid);
  if (!x) { const ok = await mutateRemote(fn, sid); if (ok) await loadAll(); return ok; }
  const st = structuredClone(x.state); fn(st); x.state = st;           // show it right away
  queueMicrotask(() => update(false));
  MQn++;
  MQ = MQ.then(async () => {
    try {
      const { data, error } = await sb.from('sessions').update({ state: x.state, version: x.version + 1 }).eq('id', sid).eq('version', x.version).select('id');
      if (!error && data && data.length) { x.version++; return; }
      // someone else changed it first: redo this change on top of theirs
      if (!(await mutateRemote(fn, sid))) { await loadAll(); update(false); }
      else { await loadAll(); update(false); if (U.sheet) sheetRerender(); }
    } finally { MQn--; if (!MQn) scheduleReload(); }
  }).catch(() => {});
  return true;
}
// ---------- court locations ----------
function locInit(cur, opt) {
  const o = U.sheet; if (o.loc) return o.loc;
  const L = locOf(cur);
  o.loc = cur ? (L ? { pick: L.name } : { pick: '__o', other: cur }) : { pick: opt ? '' : ((D.locs || [])[0]?.name || '__o'), other: '' };
  o.loc.opt = opt; return o.loc;
}
function locKeep() { const s = U.sheet?.loc, i = $('#locOther'), m = $('#locMap'); if (s && i) s.other = i.value; if (s && m) s.map = m.value; }
function locPickHTML() {
  const s = U.sheet.loc, L = D.locs || [], cur = s.pick !== '__o' ? locOf(s.pick) : null;
  const tile = (v, label, img) => `<button type="button" class="lpk tap" aria-pressed="${s.pick === v}" data-a="locPick" data-v="${esc(v)}">${img ? `<i style="background-image:url('${esc(img)}')"></i>` : `<i class="np">${v === '__o' ? '+' : v === '' ? '–' : PIN}</i>`}<span>${esc(label)}</span></button>`;
  return `<div class="lpks">${s.opt ? tile('', 'None') : ''}${L.map(l => tile(l.name, l.name, l.photo)).join('')}${tile('__o', 'Other')}</div>
  ${s.pick === '__o' ? `<div class="lother"><input id="locOther" type="text" maxlength="80" autocomplete="off" placeholder="Type the place, e.g. Court One, Digos City" value="${esc(s.other || '')}">
   <label class="gpick lphoto tap">${s.prev ? `<img src="${s.prev}" alt="Location photo"><span class="lchg">Change photo</span>` : `${ic(I.cam)}<b>Add location photo</b><span>Optional. You’ll crop it to fit the card.</span>`}<input type="file" accept="image/*" hidden data-c="locPhoto"></label>
   <input id="locMap" type="url" inputmode="url" autocomplete="off" placeholder="Google Maps link (optional)" value="${esc(s.map || '')}">
   <small>Get the link in Google Maps: find the place, tap Share, then Copy link. It’s saved to your locations, so next time you can just tap it.</small></div>`
  : cur && !cur.photo && D.admin ? `<label class="lnk tap lnoph">+ Add a photo for ${esc(cur.name)}<input type="file" accept="image/*" hidden data-c="locSetPhoto" data-m="${cur.id}"></label>` : ''}`;
}
function locRefresh() { const el = $('#locPick'); if (el && U.sheet?.loc) { locKeep(); el.innerHTML = locPickHTML(); } if (U.sheet?.k === 'locs') sheetRerender(); }
async function locResolve() {
  const s = U.sheet?.loc; if (!s) return null; locKeep();
  if (s.pick !== '__o') return s.pick || null;
  const name = (s.other || '').trim(); if (!name) return null;
  const map_url = (s.map || '').trim() || null;
  if (map_url && !MAPRX.test(map_url)) throw new Error('That doesn’t look like a Google Maps link. In Maps, tap Share, then Copy link.');
  const L = locOf(name); let photo = null;
  if (s.blob) photo = await uploadPhoto(s.blob, `${D.user.id}/loc-${Date.now()}.jpg`, 1600);
  if (L) { const up = {}; if (photo) up.photo = photo; if (map_url) up.map_url = map_url; if (Object.keys(up).length) { const { error } = await sb.from('locations').update(up).eq('id', L.id); if (error) throw error; } return L.name; }
  const { error } = await sb.from('locations').insert({ name, photo, map_url });
  if (error && !/duplicate|unique/i.test(error.message)) throw error;
  return name;
}
function locsHTML() {
  const L = D.locs || [];
  return `<h2>Court <span class="ser">locations</span></h2><p>Pick these when you create an open play or event. Tapping a location opens it in Google Maps, and its photo shows behind the open play card on Home.</p>
  <div class="list">${L.map(l => `<div class="qrow glass lrow"><span class="lth"${l.photo ? ` style="background-image:url('${esc(l.photo)}')"` : ''}>${l.photo ? '' : PIN}</span><div class="tx"><b>${esc(l.name)}</b><span>${[l.photo ? 'Photo' : 'No photo', l.map_url ? 'Map pinned' : 'No map link'].join(' · ')}</span></div><button class="btn sm ghost tap" data-a="sheet" data-v="locEdit:${l.id}">Edit</button></div>`).join('') || '<p class="sub">No locations yet.</p>'}</div>
  <button class="btn wide tap" data-a="sheet" data-v="locEdit:new" style="margin-top:14px">Add location</button><button class="btn wide ghost tap" data-a="close">Done</button>`;
}
function locEditHTML() {
  const o = U.sheet, l = o.id ? (D.locs || []).find(x => x.id === o.id) : null;
  if (!o.d) o.d = { name: l?.name || '', map: l?.map_url || '' };
  return `<h2>${l ? 'Edit location' : 'Add a location'}</h2><p>${l ? 'Renaming updates the open plays and events already set here.' : 'Players see this when they join an open play or event.'}</p>
  <div class="form"><label>Name<input id="leN" type="text" maxlength="80" autocomplete="off" placeholder="e.g. Court One, Digos City" value="${esc(o.d.name)}"></label>
  <label>Google Maps link (optional)<input id="leM" type="url" inputmode="url" autocomplete="off" placeholder="https://maps.app.goo.gl/…" value="${esc(o.d.map)}"></label></div>
  <p class="sub lhelp">In Google Maps, find the place, tap <b>Share</b>, then <b>Copy link</b> and paste it here. Without a link, tapping the location searches Maps for its name.</p>
  ${o.d.map ? `<a class="lnk tap" href="${esc(o.d.map)}" target="_blank" rel="noopener">Test the link ›</a>` : ''}
  <div class="fld">Photo<div id="lePh">${locEditPh()}</div></div>
  <p class="err" id="err"></p><button class="btn wide tap" data-a="locSave">${l ? 'Save changes' : 'Add location'}</button>
  ${l ? `<button class="btn wide ghost danger tap" data-a="locDel" data-v="${l.id}">Remove location</button>` : ''}<button class="btn wide ghost tap" data-a="sheet" data-v="locs">Back</button>`;
}
function locEditPh() {
  const o = U.sheet, l = o.id ? (D.locs || []).find(x => x.id === o.id) : null, src = o.prev || l?.photo;
  return `<label class="gpick lphoto tap" style="margin-top:6px">${src ? `<img src="${esc(src)}" alt="Location photo"><span class="lchg">Change photo</span>` : `${ic(I.cam)}<b>Add location photo</b><span>You’ll crop it to fit the card.</span>`}<input type="file" accept="image/*" hidden data-c="locEditPhoto"></label>`;
}
function locEditKeep() { const o = U.sheet; if (o?.k !== 'locEdit' || !$('#leN')) return; o.d = { name: $('#leN').value, map: $('#leM').value }; }
async function cropGroup() {
  if (!U.groupOrig) return;
  await openLocCrop(U.groupOrig, blob => {
    U.groupFile = new File([blob], 'group.jpg', { type: 'image/jpeg' });
    if (U.sheet?.k === 'closeSess') sheetRerender();
  }, { asps: [['4/3', 'Best for cards'], ['16/9', 'Wide']], title: 'Frame the group <span class="ser">photo</span>', hint: 'Drag to move. Pinch or use the slider to zoom. Keep faces in the middle so every award card shows them.' });
}
async function openLocCrop(file, cb, o = {}) {
  const asps = o.asps || [['16/9', '16:9 Wide'], ['5/4', '5:4']];
  const u = URL.createObjectURL(file), im = new Image();
  const ok = await new Promise(r => { im.onload = () => r(true); im.onerror = () => r(false); im.src = u; });
  if (!ok || !im.width) { URL.revokeObjectURL(u); toast('That file couldn’t be read as an image'); return; }
  $('#cropov')?.remove();
  const el = document.createElement('div'); el.className = 'cropov'; el.id = 'cropov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Crop location photo');
  el.innerHTML = `<div class="crpanel"><button class="shx tap" data-a="cropCancel" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
   <h2>${o.title || 'Fit the <span class="ser">photo</span>'}</h2><p>${o.hint || 'Drag to move. Pinch or use the slider to zoom. The frame is what shows on the card.'}</p>
   <div class="chips kinds casp">${asps.map(([v, l], i) => `<button aria-pressed="${!i}" data-a="cropAsp" data-v="${v}">${l}</button>`).join('')}</div>
   <div class="crop wide" id="crop" style="aspect-ratio:${asps[0][0]}"><img id="cropImg" alt="" draggable="false"><i class="cframe"></i></div>
   <input id="zoom" type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom">
   <button class="btn wide tap" id="saveBtn" data-a="saveCrop">Use this photo</button><button class="btn wide ghost tap" data-a="cropCancel">Cancel</button></div>`;
  document.body.append(el); document.documentElement.classList.add('lock');
  $('#cropImg').src = u;
  CR = { im, u, pts: new Map(), target: { loc: true, cb } };
  cropFit();
  const box = $('#crop');
  box.addEventListener('pointerdown', cropDown); box.addEventListener('pointermove', cropMove);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => box.addEventListener(t, cropUp));
  box.addEventListener('wheel', e => { e.preventDefault(); cropZoom(CR.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.offsetX, e.offsetY); }, { passive: false });
  $('#zoom').addEventListener('input', e => cropZoom(+e.target.value, CR.W / 2, CR.H / 2));
}
function cropFit() {
  const box = $('#crop'), c = CR; c.W = box.clientWidth; c.H = box.clientHeight;
  c.base = Math.max(c.W / c.im.width, c.H / c.im.height); c.z = 1;
  c.x = (c.W - c.im.width * c.base) / 2; c.y = (c.H - c.im.height * c.base) / 2; cropApply();
}
function cropClose() { const el = $('#cropov'); if (CR?.u) URL.revokeObjectURL(CR.u); CR = null; el?.remove(); if (!U.sheet && !$('#chatv')) document.documentElement.classList.remove('lock'); }
// ---------- photo crop ----------
let CR = null;
async function openCrop(file, target) {
  const u = URL.createObjectURL(file), im = new Image();
  const ok = await new Promise(r => { im.onload = () => r(true); im.onerror = () => r(false); im.src = u; });
  if (!ok || !im.width) { URL.revokeObjectURL(u); toast('That file couldn’t be read as an image'); return; }
  openSheet({ k: 'crop' });
  const box = $('#crop'), el = $('#cropImg'); el.src = u;
  const W = box.clientWidth, base = W / Math.min(im.width, im.height);
  CR = { im, u, W, H: W, base, z: 1, x: 0, y: 0, pts: new Map(), target };
  if (target) { const h = $('.sheet h2'); if (h) h.innerHTML = 'Adjust the group <span class="ser">photo</span>'; }
  const s = base; CR.x = (W - im.width * s) / 2; CR.y = (W - im.height * s) / 2; cropApply();
  box.addEventListener('pointerdown', cropDown); box.addEventListener('pointermove', cropMove);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => box.addEventListener(t, cropUp));
  box.addEventListener('wheel', e => { e.preventDefault(); cropZoom(CR.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.offsetX, e.offsetY); }, { passive: false });
  $('#zoom').addEventListener('input', e => cropZoom(+e.target.value, CR.W / 2, CR.H / 2));
}
function cropApply() {
  const c = CR, s = c.base * c.z, w = c.im.width * s, h = c.im.height * s;
  c.x = Math.min(0, Math.max(c.W - w, c.x)); c.y = Math.min(0, Math.max((c.H || c.W) - h, c.y));
  $('#cropImg').style.transform = `translate(${c.x}px,${c.y}px) scale(${s})`;
  const zr = $('#zoom'); if (zr && +zr.value !== c.z) zr.value = c.z;
}
function cropZoom(nz, cx, cy) {
  const c = CR; nz = Math.max(1, Math.min(4, nz)); const s0 = c.base * c.z, s1 = c.base * nz;
  c.x = cx - (cx - c.x) * s1 / s0; c.y = cy - (cy - c.y) * s1 / s0; c.z = nz; cropApply();
}
function cropDown(e) { e.currentTarget.setPointerCapture(e.pointerId); CR.pts.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); }
function cropMove(e) {
  const c = CR; if (!c || !c.pts.has(e.pointerId)) return;
  const prev = c.pts.get(e.pointerId), cur = { x: e.offsetX, y: e.offsetY };
  if (c.pts.size === 1) { c.x += cur.x - prev.x; c.y += cur.y - prev.y; c.pts.set(e.pointerId, cur); cropApply(); return; }
  const [a, b] = [...c.pts.entries()].map(([id, p]) => id === e.pointerId ? cur : p);
  const [pa, pb] = [...c.pts.values()];
  const d0 = Math.hypot(pa.x - pb.x, pa.y - pb.y), d1 = Math.hypot(a.x - b.x, a.y - b.y);
  c.pts.set(e.pointerId, cur);
  if (d0 > 0) cropZoom(c.z * d1 / d0, (a.x + b.x) / 2, (a.y + b.y) / 2);
}
function cropUp(e) { if (CR) CR.pts.delete(e.pointerId); }
async function saveCrop() {
  if (CR?.target?.loc) {
    const c = CR, s = c.base * c.z, Wz = 1600, Hz = Math.round(Wz * c.H / c.W), cv = document.createElement('canvas'); cv.width = Wz; cv.height = Hz;
    const ctx = cv.getContext('2d'); ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(c.im, -c.x / s, -c.y / s, c.W / s, c.H / s, 0, 0, Wz, Hz);
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .86)), cb = c.target.cb;
    cropClose(); await cb(blob); return;
  }
  const c = CR, s = c.base * c.z, Z = 1080, cv = document.createElement('canvas'); cv.width = cv.height = Z;
  const ctx = cv.getContext('2d'); ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c.im, -c.x / s, -c.y / s, c.W / s, c.W / s, 0, 0, Z, Z);
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .88));
  if (c.target) {
    const gp = `${D.user.id}/group-${c.target.cid}-${Date.now()}.jpg`;
    const { error: ge } = await sb.storage.from('avatars').upload(gp, blob, { contentType: 'image/jpeg' });
    if (ge) return err('Upload failed: ' + ge.message);
    const gurl = sb.storage.from('avatars').getPublicUrl(gp).data.publicUrl;
    const { error: re } = await sb.rpc('set_group_photo', { cid: c.target.cid, url: gurl });
    if (re) return err(re.message);
    URL.revokeObjectURL(c.u); CR = null; closeSheet();
    if (chat) chat.setGroupPhoto(c.target.cid, gurl);
    return toast('Group photo updated');
  }
  const path = `${D.user.id}/avatar.jpg`;
  const { error } = await sb.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
  if (error) return err('Upload failed: ' + error.message);
  const url = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl + '?v=' + Date.now();
  await sb.from('players').update({ photo_url: url }).eq('id', D.me.id);
  URL.revokeObjectURL(c.u); CR = null;
  await loadAll(); closeSheet(); if (needsSetup()) render(false); toast('Photo updated');
}
// Appearance: 'light', 'dark' or 'system' (follows the phone)
const DARKQ = matchMedia('(prefers-color-scheme: dark)');
const modePref = () => { try { return localStorage.getItem('iopc-mode') || 'system'; } catch (e) { return 'system'; } };
const resolveMode = p => p === 'system' ? (DARKQ.matches ? 'dark' : 'light') : p;
const ACCENTS = [['club', 'Club', 'linear-gradient(135deg,#023020 50%,#C8E62B 50%)'], ['pink', 'Pink', 'linear-gradient(135deg,#b3245f 50%,#ff7eb0 50%)'], ['ocean', 'Ocean', 'linear-gradient(135deg,#0b4f8a 50%,#5cc8ff 50%)'], ['purple', 'Purple', 'linear-gradient(135deg,#4b2a8c 50%,#b89bff 50%)'], ['black', 'Black', 'linear-gradient(135deg,#0d0d0d 50%,#e9e9e9 50%)']];
const accentPref = () => { try { return localStorage.getItem('iopc-accent') || 'club'; } catch (e) { return 'club'; } };
function applyAccent(a) { try { localStorage.setItem('iopc-accent', a); } catch (e) { } if (a === 'club') delete document.documentElement.dataset.accent; else document.documentElement.dataset.accent = a; }
// Android status bar / browser bar follows the app's light or dark look
const syncBar = () => { const t = document.querySelector('meta[name=theme-color]'); if (t) t.content = document.documentElement.dataset.mode === 'dark' ? '#050605' : '#ffffff'; };
function applyMode(m) { try { localStorage.setItem('iopc-mode', m); } catch (e) { } document.documentElement.dataset.mode = resolveMode(m); syncBar(); }
DARKQ.addEventListener?.('change', () => { if (modePref() === 'system') { document.documentElement.dataset.mode = resolveMode('system'); syncBar(); if (U.tab === 'me') render(false); } });

setTimeout(syncBar, 0);
function payLeft() { const ms = Math.max(0, new Date(U.sheet?.exp || 0) - Date.now()); return `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`; }
// Take a player fully out of a session's state (court spot gets the next person waiting)
function removeFromState(s, id) {
  const ci = (s.courts || []).findIndex(c => c && [...c.a, ...c.b].includes(id));
  if (ci >= 0) {
    const m = s.courts[ci], inNext = new Set((s.next || []).flatMap(n => [...n.a, ...n.b]));
    const e = s.q.find(x => x.id !== id && !inNext.has(x.id)) || s.q.find(x => x.id !== id);
    if (e) { const rep = arr => arr.map(x => (x === id ? e.id : x)); s.courts[ci] = { ...m, a: rep(m.a), b: rep(m.b) }; s.q = s.q.filter(x => x.id !== e.id); }
    else { s.q.unshift(...[...m.a, ...m.b].filter(x => x && x !== id).map(x => ({ id: x, tag: '', since: new Date().toISOString() }))); s.courts[ci] = null; }
  }
  s.q = (s.q || []).filter(x => x.id !== id); s.checked = (s.checked || []).filter(x => x !== id);
  s.next = (s.next || []).filter(n => ![...n.a, ...n.b].includes(id));
}
function waitRow(c) {
  const mine = c.user_id === D.user.id;
  return `<div class="claim glass">${D.admin ? (D.proofUrl[c.id] ? `<button class="pthumb tap" data-a="proof" data-v="${c.id}" aria-label="View screenshot"><img src="${D.proofUrl[c.id]}" alt=""></button>` : isV(c) ? av(c.player_id, 42) : '<span class="pthumb"></span>') : av(c.player_id, 32)}
    <div class="tx"><b>${esc(P(c.player_id).name)}</b><span>${peso(c.amount)} · ${payName(c.method)} · sent ${fmtDate(c.created_at, { hour: 'numeric', minute: '2-digit' })}</span>${D.admin || mine ? refLine(c) : ''}</div>
    ${D.admin ? `<div class="cbtns">${okBtn(c)}${noBtn(c)}</div>`
      : mine ? `<button class="btn sm ghost danger tap" data-a="leave" data-v="${c.session_id}">Cancel</button>` : ''}</div>`;
}
function rosterHTML() {
  const x = sessById(U.sheet.sid); if (!x) return '<h2>Open play not found</h2>';
  const S = x.state || {}, ids = S.checked || [], cur = D.session && x.id === D.session.id, A = D.admin;
  const where = id => {
    const ci = (S.courts || []).findIndex(c => c && [...c.a, ...c.b].includes(id)); if (ci >= 0) return `On ${CN(ci)}`;
    if ((S.next || []).some(m => [...m.a, ...m.b].includes(id))) return 'Up next';
    const qi = (S.q || []).findIndex(e => e.id === id); if (qi >= 0) return cur ? `In queue · #${qi + 1}` : 'Joined';
    if (!started(x)) return 'Joined';
    if (S.here && !hereSet(S).has(id)) return 'Not here yet';
    return 'Sitting out';
  };
  const cl = (D.allClaims || []).filter(c => c.session_id === x.id), held = cl.filter(waiting);
  const paidBy = id => { const o = owes(x.id, id); if (o) return ` · <i class="pend">Owes ${peso(o.amount)}</i>`; const c = cl.find(k => k.player_id === id && k.status === 'confirmed'); return c ? ` · <i class="paid">✓ Paid ${isV(c) ? 'at the venue' : payName(c.method)}</i>` : (D.paid?.has(id) && cur ? ' · <i class="paid">✓ Paid QR</i>' : ''); };
  const meIn = D.me && ids.includes(D.me.id), myC = D.me && cl.filter(c => c.player_id === D.me.id).pop();
  const q = (U.rq || '').toLowerCase(), addable = A ? D.players.filter(p => !ids.includes(p.id)) : [];
  return `<h2>Players <span class="ser">${ids.length}/${x.cap}</span></h2><p>${esc(x.title)} · ${sessWhen(x)}${x.venue ? '<br>' + locLink(x.venue) : ''}</p>
  ${canGuest(x) && (meIn || (myC && myC.status === 'pending')) ? `<button class="btn ghost wide tap" data-a="sheet" data-v="mpayg:${x.id}" style="margin-bottom:12px">+ Bring a guest</button>` : ''}
  ${D.me && !meIn && myC && myC.status === 'confirmed' ? `<button class="btn wide tap" data-a="rejoin" data-v="${x.id}" style="margin-bottom:12px">You paid. Rejoin this open play</button>` : ''}
  ${held.length ? `<div class="shead"><h2 style="font-size:15px">Waitlist · ${held.length}</h2><span>${A ? 'confirm to add them' : 'waiting for an admin'}</span></div><div class="list">${held.map(waitRow).join('')}</div>` : ''}
  ${held.length ? '<div class="shead"><h2 style="font-size:15px">Joined</h2></div>' : ''}<div class="list ros">${ids.length ? ids.map(id => { const w = where(id), out = w === 'Sitting out';
    return `<div class="qrow glass rrow ${isMe(id) ? 'mine' : ''}">${av(id, 32)}<div class="tx"><b>${nm(id)}</b><span>${w}${guestOf(id) ? ` · <i class="pend" style="font-style:normal">${esc(guestOf(id))}’s guest</i>` : A || isMe(id) ? paidBy(id) : ''}</span></div>
      ${A && owes(x.id, id) ? `<button class="btn sm ghost tap" data-a="claimOk" data-v="${owes(x.id, id).id}">Mark paid</button>` : ''}
      ${A && out && cur ? `<button class="btn sm tap" data-a="rosBack" data-v="${id}">Queue</button>` : ''}
      ${(() => { const gc = guestClaim(id); return gc && (A || (D.user && gc.c.user_id === D.user.id)) && !w.startsWith('On Court') ? `<button class="x tap" data-a="gRm" data-v="${gc.c.id}:${gc.i}" aria-label="Remove guest ${esc(P(id).name)}">×</button>` : ''; })() || (A ? `<button class="x tap" data-a="rosRemove" data-v="${id}" aria-label="Remove ${esc(P(id).name)}">×</button>` : isMe(id) && !w.startsWith('On Court') ? `<button class="btn sm ghost danger tap" data-a="leave" data-v="${x.id}">Leave</button>` : '')}</div>`; }).join('') : '<p class="sub">Nobody has joined yet.</p>'}</div>
  ${A ? `${(() => { const n = paidNotIn(x).length; return n ? `<button class="btn wide tap" data-a="ciPaid" data-v="${x.id}" style="margin:12px 0 4px">✓ Check in all ${started(D.session) ? 'joined' : 'paid'} · ${n}</button>` : ''; })()}<div class="shead"><h2 style="font-size:15px">Check in players</h2><span>Admin</span></div>
   <input class="search" type="search" placeholder="Search members" data-c="rsearch" value="${esc(U.rq || '')}">
   <div class="list cilist" id="rAdd">${ciRows(ids, q, 'rosAdd')}</div>` : ''}`;
}
async function sendCall(ids, title, body, quiet) {
  const { error } = await sb.from('calls').insert({ session_id: D.session.id, player_ids: ids, title, body });
  if (error) return toast('Couldn’t notify players: ' + error.message, true);
  if (!quiet) toast(`Notified ${ids.map(id => P(id).name.split(' ')[0]).join(', ')}`, false);
}
// Full-screen photo viewer on top of whatever is open; tap anywhere or × to close
function imgOverlay(src) {
  if (!src) return;
  const el = document.createElement('div'); el.className = 'imgov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Photo');
  el.innerHTML = `<img src="${src}" alt=""><button class="shx stx tap" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  el.onclick = () => el.remove(); document.body.append(el);
}
function callBanner(t, b) {
  document.querySelectorAll('.callb').forEach(x => x.remove());
  const el = document.createElement('div'); el.className = 'callb'; el.setAttribute('role', 'alert');
  el.innerHTML = `<b>${esc(t)}</b><span>${esc(b || '')}</span><button class="tap" aria-label="Dismiss">OK</button>`;
  el.querySelector('button').onclick = () => el.remove(); document.body.append(el); setTimeout(() => el.remove(), 15000);
}
setInterval(() => {
  document.querySelectorAll('[data-t0]').forEach(x => { if (x.dataset.t0) x.textContent = since(x.dataset.t0); });
  document.querySelectorAll('[data-since]').forEach(x => { x.textContent = since(x.dataset.since); });
}, 1000);
function qkKeep() { locKeep(); U.sheet.title = $('#fTitle')?.value; U.sheet.nc = $('#fCourts')?.value; U.sheet.to = $('#fTo')?.value; }
function sheetRerender() {
  if (U.sheet?.k === 'mpay') gsKeep(); const sh = $('.sheet'); if (!sh) return; const top = sh.scrollTop, x = sh.querySelector('.shx')?.outerHTML || ''; sh.classList.add('still'); sh.innerHTML = '<div class="grab"></div>' + x + sheetHTML(); sh.scrollTop = top; }
let payPoll = null, payTick = null;
function stopPay() { clearInterval(payPoll); clearInterval(payTick); payPoll = payTick = null; }
function paySheet() { const sh = $('.sheet'); if (sh && U.sheet?.k === 'pay') sh.innerHTML = '<div class="grab"></div><button class="shx tap" data-a="close" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' + payHTML(); }
async function payCall(body) {
  const { data, error } = await sb.functions.invoke('pay', { body });
  if (error) { let m = 'Couldn’t reach payments. Try again.'; try { m = (await error.context.json()).error || m; } catch (_) {} throw new Error(m); }
  return data;
}
async function payDone() {
  stopPay(); await loadAll(); closeSheet(); confetti(); toast('Paid! You’re in the queue'); }
async function payCheck(manual) {
  const o = U.sheet; if (!o || o.k !== 'pay' || !o.id) return;
  try {
    const r = await payCall({ action: 'status', payment_id: o.id });
    if (U.sheet !== o) return;
    if (r.status === 'paid') return payDone();
    if (r.status === 'expired' || new Date(o.exp) < new Date()) { stopPay(); o.st = 'expired'; paySheet(); }
    else if (manual) toast('Not received yet. It can take a few seconds.', false);
  } catch (e) { if (manual) toast(e.message, true); }
}
const act = {
  pay: async () => {
    stopPay();
    if (U.sheet?.k === 'pay') { U.sheet.st = 'loading'; paySheet(); } else openSheet({ k: 'pay', st: 'loading' });
    const o = U.sheet;
    try {
      const r = await payCall({ action: 'start', session_id: D.session.id });
      if (U.sheet !== o) return;
      if (r.status === 'paid') return payDone();
      Object.assign(o, { st: 'qr', id: r.payment_id, qr: r.qr, amount: r.amount, exp: r.expires_at }); paySheet();
      payPoll = setInterval(() => payCheck(false), 4000);
      payTick = setInterval(() => { const t = $('#payT'); if (t) t.textContent = payLeft(); if (new Date(o.exp) < new Date()) payCheck(false); }, 1000);
    } catch (e) { if (U.sheet === o) { o.st = 'error'; o.msg = e.message; paySheet(); } }
  },
  payCheck: () => payCheck(true),
  saveQR: async (v, b) => {
    const o = U.sheet, src = (o?.k === 'po' || o?.k === 'ev') ? D.club['qr_' + (o.m && D.club['qr_' + o.m] ? o.m : payAvail()[0][0])] : o?.k === 'mpay' ? D.club['qr_' + (o.m && D.club['qr_' + o.m] ? o.m : payAvail()[0][0])] : o?.qr; if (!src) return;
    const blob = await (await fetch(src)).blob();
    const file = new File([blob], 'insideout-pay-qr.png', { type: blob.type || 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ files: [file] }); toast('Tap “Save Image”, then upload it in your wallet app', false); } catch (e) {}
    } else {
      const u = URL.createObjectURL(blob), l = document.createElement('a');
      l.href = u; l.download = file.name; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
      toast('QR saved');
    }
  },
  tab: v => {
    if (U.tab === v && v === 'awards' && U.awSess) { U.awSess = null; update(false); window.scrollTo(0, 0); return; }
    if (U.tab === v) return;
    if (U.tab === 'chat' && chat && chat.isOpen()) chat.close(true);
    U.tab = v;
    if (v === 'chat' && chat) chat.loadList().then(() => { if (U.tab !== 'chat') return; render(false); if (WIDE.matches && !chat.isOpen()) chat.openFirst(); });
    scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); render(true);
  },
  refresh: async (v, b) => { if (!RM) b.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 700, easing: 'cubic-bezier(.4,0,.2,1)' }); await refreshAll(true); },
  theme: (v, b) => {
    const next = v || (document.documentElement.dataset.mode === 'dark' ? 'light' : 'dark');
    if (resolveMode(next) === (document.documentElement.dataset.mode || 'light') || RM || !document.startViewTransition) return applyMode(next);
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), h = document.documentElement;
    h.classList.add('vt-mode');
    try {
      const t = document.startViewTransition(() => applyMode(next));
      t.ready.then(() => h.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' }));
      t.finished.finally(() => h.classList.remove('vt-mode'));
    } catch (e) { h.classList.remove('vt-mode'); applyMode(next); }
  },
  sfxSet: v => { setSfx(v === 'on'); render(false); },
  pushSet: async (v, b) => {
    if (v === 'on') {
      try { await enablePush(sb); U.pushOn = true; toast('Notifications are on'); play('success'); }
      catch (e) { toast(e.message || 'Couldn’t turn on notifications', true); }
    } else { try { await disablePush(sb); } catch (e) { } U.pushOn = false; toast('Notifications are off'); }
    render(false);
  },
  accentSet: v => { if (accentPref() === v) return; applyAccent(v); render(false); },
  themeSet: (v, b) => { if (modePref() === v) return; const same = resolveMode(v) === (document.documentElement.dataset.mode || 'light'); act.theme(v, b); setTimeout(() => render(false), same ? 0 : 700); },
  stab: v => { if (U.stab === v) return; U.stab = v; render(true); },
  svPlayer: v => { U.sheet.pid = v; sheetRerender(); const sh = $('.sheet'); if (sh) sh.scrollTop = 0; },
  svBack: () => { U.sheet.pid = null; sheetRerender(); },
  svCards: () => { const id = U.sheet.sid; closeSheet(); U.awSess = id; U.tab = 'awards'; render(true); window.scrollTo(0, 0); },
  nsPick: v => { U.nsid = v || null; U.gOpen = false; U.stab = 'night'; render(true); window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); },
  gOpen: () => { U.gOpen = !U.gOpen; render(false); },
  sheet: v => {
    if (v.startsWith('po:')) return openSheet({ k: 'po', id: v.slice(3), step: 'view' });
    if (v.startsWith('poAdmin:')) return openSheet({ k: 'poAdmin', id: v.slice(8) });
    if (v.startsWith('poEdit:')) { const x = D.preorders.find(y => y.id === v.slice(7)); return openSheet({ k: 'poNew', id: x.id, imgs: [...x.images], chart: x.size_chart }); }
    if (v === 'poNew') return openSheet({ k: 'poNew', imgs: [], chart: null });
    if (v.startsWith('ev:')) { openSheet({ k: 'ev', id: +v.slice(3), step: 'view' }); evLoad().then(() => { if (U.sheet?.k === 'ev') sheetRerender(); }); return; }
    if (v.startsWith('evAdmin:')) return openSheet({ k: 'evAdmin', id: +v.slice(8) });
    if (v.startsWith('evEdit:')) return openSheet({ k: 'newEvent', id: +v.slice(7) });
    if (v === 'newEvent') return openSheet({ k: 'newEvent' });
    if (v.startsWith('cslot:')) { const [, ci, t, pos] = v.split(':'); return openSheet({ k: 'cslot', ci: +ci, t, pos: +pos }); }
    if (v.startsWith('annEdit:')) return openSheet({ k: 'newAnn', id: +v.slice(8) });
    if (v.startsWith('nslot:')) { const [, ni, t, pos] = v.split(':'); return openSheet({ k: 'nslot', ni: +ni, t, pos: +pos }); }
    if (v.startsWith('ann:')) { openSheet({ k: 'ann', id: +v.slice(4), seen: (D.acom || []).filter(c => c.ann_id === +v.slice(4) && c.user_id !== D.user.id).length }); const l = $('.sheet'); if (l) l.scrollTop = 0; return; }
    if (v.startsWith('locEdit:')) return openSheet({ k: 'locEdit', id: v === 'locEdit:new' ? null : +v.slice(8) });
    if (v.startsWith('roster:')) { U.rq = ''; return openSheet({ k: 'roster', sid: v.slice(7) }); }
    if (v.startsWith('mpay:')) return openSheet({ k: 'mpay', sid: v.slice(5) });
    if (v.startsWith('mpayg:')) return openSheet({ k: 'mpay', sid: v.slice(6), go: true });
    if (v.startsWith('newSession:')) return openSheet({ k: 'newSession', sid: v.slice(11) });
    if (v.startsWith('sv:')) return openSheet({ k: 'sv', sid: v.slice(3) });
    if (v.startsWith('plvl:')) return openSheet({ k: 'plvl', id: v.slice(5) });
    if (v.startsWith('pmove:')) { const [, where, id] = v.split(':'); return openSheet({ k: 'pmove', where, id }); }
    if (v.startsWith('gedit:')) return openSheet({ k: 'gedit', gid: +v.slice(6) });
    if (v.startsWith('reject:')) return openSheet({ k: 'reject', cid: v.slice(7) }); openSheet({ k: v }); },
  proof: v => imgOverlay(D.proofUrl[v]),
  mpayM: v => { U.sheet.m = v; U.sheet.ref = $('#mRef')?.value || ''; const sh = $('.sheet'); if (sh) sh.innerHTML = '<div class="grab"></div><button class="shx tap" data-a="close" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' + mpayHTML(); },
  gRm: async (v, b) => {
    const [cid, i] = v.split(':'), c = (D.allClaims || []).find(x => x.id === cid); if (!c) return;
    const g = (c.guests || [])[+i], nm = g ? g.name : 'this guest', paid = c.status === 'confirmed';
    if (!confirm(`Remove ${nm}?${paid ? ' Their spot opens up for someone else. Refunds are handled by an admin.' : c.status === 'pending' ? ` You’ll owe ${peso(Number(c.amount) - Number(sessById(c.session_id)?.fee || 0))} less.` : ''}`)) return;
    b && (b.disabled = true);
    const { error } = await sb.rpc('remove_guest', { cid, idx: +i });
    if (error) { b && (b.disabled = false); return toast(error.message, true); }
    await loadAll(); update(false); if (U.sheet?.k === 'roster') sheetRerender(); toast(`${nm} removed`, false);
  },
  gAdd: () => { gsKeep(); U.sheet.gs.push({ name: '', lvl: 'N' }); sheetRerender(); setTimeout(() => { const l = [...document.querySelectorAll('.gname')].pop(); l && l.focus(); }, 60); },
  gDel: v => { gsKeep(); U.sheet.gs.splice(+v, 1); if (U.sheet.go && !U.sheet.gs.length) U.sheet.gs.push({ name: '', lvl: 'N' }); sheetRerender(); },
  mpaySend: async (v, b) => {
    const o = U.sheet, ref = ($('#mRef')?.value || '').replace(/\s+/g, '').toUpperCase(), gs = gsClean(); if (!gs) return;
    if (o.go && !gs.length) return toast('Add at least one guest.', true);
    if (ref.length < 4) return toast('Enter the reference number from your receipt.', true);
    if (!o.file) return toast('Add a screenshot of your receipt.', true);
    b.disabled = true; b.textContent = 'Sending…';
    try {
      const sid = o.sid || D.session.id;
      const path = await uploadPhoto(o.file, `${D.user.id}/${sid}-${Date.now()}.jpg`, 1400, 'proofs');
      const { error } = await sb.from('pay_claims').insert({ session_id: sid, player_id: D.me.id, method: (o.m && D.club['qr_' + o.m] ? o.m : payAvail()[0][0]), ref, proof_path: path, guests: gs, guests_only: !!o.go });
      if (error) throw new Error(error.code === '23505' ? (/ref/.test(error.message) ? 'That reference number was already used.' : 'You already sent a payment for this open play.') : error.message);
      await loadAll(); closeSheet(); play('success'); toast(o.go ? 'Guests sent! We’ll notify you once it’s confirmed' : gs.length ? 'Spots held! We’ll notify you once it’s confirmed' : 'Spot held! We’ll notify you once it’s confirmed', false);
    } catch (x) { b.disabled = false; b.textContent = o.go ? 'Send proof and add guests' : 'Send proof and hold my spot'; toast(x.message || 'Couldn’t send. Try again.', true); }
  },
  venueHold: async (v, b) => {
    const s = sessById(v) || D.session; if (!s) return;
    const inSheet = U.sheet?.k === 'mpay', go = inSheet && !!U.sheet.go, gs = inSheet ? gsClean() : []; if (!gs) return;
    if (go && !gs.length) return toast('Add at least one guest.', true);
    const tot = s.fee * ((go ? 0 : 1) + gs.length);
    if (!confirm(go ? `Add ${gs.length} guest${gs.length === 1 ? '' : 's'} and pay ${peso(tot)} at the venue?` : `Hold ${gs.length ? 'spots for you and ' + gs.length + ' guest' + (gs.length === 1 ? '' : 's') : 'your spot'} for ${s.title} and pay ${peso(tot)} at the venue?`)) return;
    b.disabled = true;
    const { error } = await sb.from('pay_claims').insert({ session_id: s.id, player_id: D.me.id, method: 'venue', ref: 'VENUE', guests: gs, guests_only: go });
    if (error) { b.disabled = false; return toast(error.code === '23505' ? 'You already have a spot for this open play.' : error.message, true); }
    await loadAll(); if (U.sheet) closeSheet(); render(false); play('success'); toast(go ? `Guests added! Pay ${peso(tot)} when you arrive` : `Spot${gs.length ? 's' : ''} held! Pay ${peso(tot)} when you arrive`, false);
  },
  venueAdd: async (v, b) => {
    const c = (D.allClaims || []).find(x => x.id === v); if (!c) return; b.disabled = true;
    const { error } = await sb.rpc('list_claim', { cid: c.id });
    if (error) { b.disabled = false; return toast(error.message, true); }
    await loadAll(); play('success'); update(false); if (U.sheet?.k === 'roster') sheetRerender(); toast(`${P(c.player_id).name}${gN(c) ? (c.guests_only ? '’s guests are' : ' + ' + gN(c) + ' guest' + (gN(c) === 1 ? ' are' : 's are')) : ' is'} on the list. ${peso(c.amount)} to collect at the venue`, false);
  },
  venueRel: async (v, b) => {
    const c = (D.allClaims || []).find(x => x.id === v); if (!c || !confirm(`Release ${P(c.player_id).name}’s spot? They held it to pay at the venue.`)) return;
    b.disabled = true; const { error } = await sb.rpc('reject_claim', { cid: v, why: 'Spot released by an admin' });
    if (error) { b.disabled = false; return toast(error.message, true); }
    if (onList(c)) await mutate(st => { removeFromState(st, c.player_id); if (c.session_id === D.session?.id) fill(st, ratings()); }, c.session_id);
    await loadAll(); update(false); if (U.sheet?.k === 'roster') sheetRerender(); toast('Spot released', false);
  },
  regRel: async v => { const r = (D.regs || []).find(x => x.id === v); if (!r || !confirm(`Release ${entryName(r)}’s registration? They chose to pay at the venue.`)) return; const { error } = await sb.rpc('decide_reg', { rid: v, ok: false, why: 'Released by an admin' }); if (error) return toast(error.message, true); await loadAll(); sheetRerender(); update(false); toast('Registration released', false); },
  evVenue: async (v, b) => {
    const o = U.sheet, e = D.events.find(x => x.id === o.id); if (!e) return;
    if (!confirm(`Register for ${e.name} and pay ${peso(regAmount(e))} at the venue?`)) return;
    b.disabled = true;
    const { error } = await sb.from('event_regs').insert({ event_id: o.id, division: o.div || null, player_id: D.me.id, partner_id: o.partner, partner_name: o.partner ? null : (o.pname || null), method: 'venue', ref: 'VENUE' });
    if (error) { b.disabled = false; return toast(error.code === '23505' ? 'You’re already registered for this event.' : error.message, true); }
    await loadAll(); await evLoad(); Object.assign(o, { step: 'view' }); sheetRerender(); play('success'); toast(`Registered! Pay ${peso(regAmount(e))} at the venue`, false);
  },
  claimOk: async (v, b) => {
    b.disabled = true; b.classList.add('loading');
    const { error } = await sb.rpc('confirm_claim', { cid: v });
    if (error) { b.disabled = false; b.classList.remove('loading'); return toast(error.message, true); }
    const c = (D.allClaims || []).find(x => x.id === v); await loadAll(); await autoFill(); update(false); if (U.sheet?.k === 'roster') sheetRerender(); play('success'); toast(c && isV(c) ? `${P(c.player_id).name} marked as paid` : (c ? P(c.player_id).name : 'Player') + ' added to the queue', false);
  },
  rjPick: v => { const i = $('#rjWhy'); if (i) i.value = v; },
  rjSend: async (v, b) => {
    const why = ($('#rjWhy')?.value || '').trim() || 'Not received';
    b.disabled = true;
    const { error } = await sb.rpc('reject_claim', { cid: U.sheet.cid, why });
    if (error) { b.disabled = false; return toast(error.message, true); }
    await loadAll(); closeSheet(); toast('Payment rejected. They’ve been notified.', false);
  },
  qrDel: async v => { const { error } = await sb.from('club_settings').delete().eq('key', 'qr_' + v); if (error) return toast(error.message, true); await loadAll(); render(false); toast('QR removed', false); },
  close: () => closeSheet(),
  scrim: (v, b, e) => { if (e.target === b) closeSheet(); },
  // admin: queue
  mode: async v => { if (await mutate(s => { s.mode = v; s.next = []; fill(s, ratings()); })) { toast(MODES[v][0] + ' is on'); update(false); } },
  nc: async v => { if (await mutate(s => { s.nc = Math.max(1, Math.min(6, s.nc + +v)); fill(s, ratings()); })) update(false); },
  T: async v => { if (await mutate(s => { s.T = +v; })) update(false); },
  wb2: async () => { if (await mutate(s => { s.wb2 = !s.wb2; })) update(false); },
  rm: async v => {
    if (!confirm(`Remove ${P(v).name} from this open play?\n\nThey can be checked in again anytime.`)) return;
    if (await mutate(s => { removeFromState(s, v); fill(s, ratings()); })) { update(false); toast(`${P(v).name} removed`, false); }
  },
  checkin: async v => { if (await mutate(s => { checkIn(s, v); fill(s, ratings()); })) { update(false); toast(P(v).name + ' checked in', false); } },
  addGuest: async () => {
    const n = ($('#guest')?.value || '').trim().slice(0, 24); if (!n) return toast('Type the guest’s name first');
    const lv = LEVELS.find(l => l[0] === ($('#guestLvl')?.value || 'N')) || LEVELS[1];
    const { data, error } = await sb.from('players').insert({ name: n, rating0: lv[3] }).select('id').single();
    if (error) return toast(error.message);
    await loadAll(); await act.checkin(data.id);
  },
  delg: async v => { if (!confirm('Delete this game? Standings and ratings update right away.')) return; const { error } = await sb.from('games').delete().eq('id', +v); if (error) return toast(error.message); await loadAll(); toast('Game deleted, standings updated'); update(false); },
  scoreOpen: v => openSheet({ k: 'score', ci: +v }),
  winOpen: v => { const [ci, w] = v.split(':'); openSheet({ k: 'win', ci: +ci, w }); },
  saveScore: async () => {
    const ci = U.sheet.ci, ws = parseInt($('#ws').value, 10), ls = parseInt($('#ls').value, 10);
    if (!Number.isInteger(ws) || !Number.isInteger(ls)) return err('Enter both scores.');
    if (ws <= ls) return err('The winners’ score must be higher than the losers’.');
    const sa = U.sheet.w === 'a' ? ws : ls, sbv = U.sheet.w === 'a' ? ls : ws;
    const m = validScore(D.session.state, sa, sbv); if (m) return err(m);
    if (MQn) { const btn = $('#saveBtn'); btn?.classList.add('loading'); await MQ; btn?.classList.remove('loading'); }
    // Work it out from what's on screen, show it right away, then save in the background
    const x = D.session, st = structuredClone(x.state), c = st.courts[ci];
    if (!c || [...c.a, ...c.b].some(v => !v)) { await loadAll(); return err('This court just changed. Close and check again.'); }
    const g1 = { team_a: c.a, team_b: c.b, score_a: sa, score_b: sbv, court: ci + 1 };
    const after = replay(D.players, D.casual.has(x.id) ? RG() : [...RG(), g1]); after.__hist = history([...sessGames(), g1]);
    afterGame(st, ci, sa, sbv, after);
    const prev = { state: x.state, games: D.games }, expected = x.version;
    x.state = st; D.games = [...D.games, { ...g1, id: 'tmp-' + Date.now(), session_id: x.id, created_at: new Date().toISOString() }];
    U.flash = ci; closeSheet(); update(false); toast(`${CN(ci)}: ${Math.max(sa, sbv)}–${Math.min(sa, sbv)} saved`, false);
    MQn++;
    MQ = MQ.then(async () => {
      try {
        const { error } = await sb.rpc('record_game', { sid: x.id, expected, court_no: ci + 1, a: c.a, b: c.b, sa, sb: sbv, new_state: st, started: c.t0 || null });
        if (error) {
          x.state = prev.state; D.games = prev.games; await loadAll(); update(false);
          return toast(error.message.includes('conflict') ? `${CN(ci)}: someone else just updated it, so the score wasn’t saved. Check the court and try again.` : error.message, true);
        }
        x.version = expected + 1;
        const nc = st.courts[ci]; if (nc) sendCall([...nc.a, ...nc.b].filter(Boolean), `You’re up on ${CN(ci)}!`, 'Head to the court now.', true);
      } finally { MQn--; if (!MQn) scheduleReload(); }
    }).catch(() => {});
  },
  callCourt: v => { const c = D.session.state.courts[+v]; if (c) sendCall([...c.a, ...c.b].filter(Boolean), `You’re up on ${CN(+v)}!`, 'Head to the court now.'); },
  callNext: v => { const m = (D.session.state.next || [])[+v]; if (m) sendCall([...m.a, ...m.b], 'Get ready, you’re up next', 'Your match starts when the next court frees up.'); },
  cStart: async v => {
    const i = +v; if (D.session.state.courts[i]?.t0) return;
    if (await mutate(s => { const c = s.courts[i]; if (c && !c.t0) c.t0 = new Date().toISOString(); })) { play('start'); toast(`${CN(i)}: game on!`, false); }
  },
  cStartAll: async () => {
    const t = new Date().toISOString();
    if (await mutate(s => s.courts.forEach(c => { if (c && !c.t0 && [...c.a, ...c.b].every(Boolean)) c.t0 = t; }))) { play('start'); toast('All ready courts started', false); }
  },
  cancelGame: async v => {
    const ci = +v; if (!confirm(`Cancel the game on ${CN(ci)}? The 4 players go back to the front of the queue.`)) return;
    if (await mutate(s => { const c = s.courts[ci]; if (!c) return; s.q.unshift(...[...c.a, ...c.b].filter(Boolean).map(id => ({ id, tag: '', since: new Date().toISOString() }))); s.courts[ci] = null; fill(s, ratings()); })) { toast('Game cancelled', false); update(false); }
  },
  rebuild: async v => { if (await mutate(s => { s.next = s.next || []; reshuffleNext(s, ratings(), v === 'all' ? 'all' : +v); })) { play('tick'); toast(v === 'all' ? 'Up next reshuffled' : 'New matchup', false); update(false); } },
  lkSel: v => { const o = U.sheet; o.sel = o.sel || []; o.sel = o.sel.includes(v) ? o.sel.filter(x => x !== v) : [...o.sel, v].slice(-2); sheetRerender(); },
  lockPair: async v => {
    const [x, y] = v.split(':'); if (!x || !y) return;
    const ok = await mutate(s => { s.locks = (s.locks || []).filter(l => !l.includes(x) && !l.includes(y)); s.locks.push([x, y]); planNext(s, ratings(), 'all'); });
    if (ok) { closeSheet(); play('tick'); toast(`${P(x).name.split(' ')[0]} & ${P(y).name.split(' ')[0]} locked as partners`, false); update(false); }
  },
  unlock: async v => { const k = +v, l = (D.session.state.locks || [])[k]; if (!l) return;
    if (await mutate(s => { s.locks = (s.locks || []).filter(z => !(z[0] === l[0] && z[1] === l[1])); planNext(s, ratings(), 'all'); })) { toast('Unlocked', false); update(false); } },
  unlockP: async v => { if (await mutate(s => { s.locks = (s.locks || []).filter(z => !z.includes(v)); planNext(s, ratings(), 'all'); })) { closeSheet(); toast('Unlocked', false); update(false); } },
  nEdit: v => { U.nedit = U.nedit === +v ? null : +v; update(false); },
  nPick: async v => {
    const { ni, t, pos } = U.sheet;
    const ok = await mutate(s => {
      const m = (s.next || [])[ni]; if (!m) return; const old = m[t][pos]; if (!old || old === v) return;
      // if the new player is in another Up next match, trade places with them
      (s.next || []).forEach((o, k) => { if (k !== ni) ['a', 'b'].forEach(tt => { const j = o[tt].indexOf(v); if (j >= 0) { const arr = o[tt].slice(); arr[j] = old; s.next[k] = { ...o, [tt]: arr }; } }); });
      const arr = m[t].slice(); arr[pos] = v; s.next[ni] = { ...m, [t]: arr };
    });
    if (ok) { closeSheet(); toast(`${P(v).name} is in Up next ${ni + 1}`, false); update(false); }
  },
  nSwapTeams: async v => {
    const i = +v; if (await mutate(s => { const m = (s.next || [])[i]; if (!m) return; s.next[i] = { a: [m.a[0], m.b[0]], b: [m.a[1], m.b[1]] }; })) { toast('Partners switched', false); update(false); }
  },
  logAll: () => { U.logAll = !U.logAll; update(false); },
  swapIn: async v => {
    const { where, id } = U.sheet, onCourt = where[0] === 'c', i = +where.slice(1), nowS = new Date().toISOString();
    const ok = await mutate(s => {
      const m = onCourt ? s.courts[i] : (s.next || [])[i]; if (!m) return;
      const rep = arr => arr.map(x => (x === id ? v : x));
      if (onCourt) {
        s.courts[i] = { ...m, a: rep(m.a), b: rep(m.b) };
        const e = s.q.find(x => x.id === v); s.q = s.q.filter(x => x.id !== v);
        s.q.unshift({ id, tag: '', since: nowS });
        (s.next || []).forEach((n, k) => { if ([...n.a, ...n.b].includes(v)) s.next[k] = null; }); s.next = (s.next || []).filter(Boolean);
        if (e && e.since) { s.wsum = (s.wsum || 0) + (Date.now() - Date.parse(e.since)); s.wn = (s.wn || 0) + 1; }
      } else { s.next[i] = { a: rep(m.a), b: rep(m.b) }; }
      planNext(s, ratings());
    });
    if (ok) { closeSheet(); toast(`Swapped in ${P(v).name}`, false); }
  },
  benchP: async () => {
    const { where, id } = U.sheet, onCourt = where[0] === 'c', i = +where.slice(1);
    const ok = await mutate(s => {
      if (onCourt) {
        const m = s.courts[i]; if (!m) return;
        const inNext = new Set((s.next || []).flatMap(n => [...n.a, ...n.b]));
        const e = s.q.find(x => !inNext.has(x.id)) || s.q[0];
        if (!e) { s.q.unshift(...[...m.a, ...m.b].filter(Boolean).map(x => ({ id: x, tag: '', since: new Date().toISOString() }))); s.courts[i] = null; }
        else { const rep = arr => arr.map(x => (x === id ? e.id : x)); s.courts[i] = { ...m, a: rep(m.a), b: rep(m.b) }; s.q = s.q.filter(x => x.id !== e.id); s.q.push({ id, tag: '', since: new Date().toISOString() }); }
      } else {
        const ent = s.q.find(x => x.id === id); s.q = s.q.filter(x => x.id !== id); if (ent) s.q.push(ent);
        s.next = (s.next || []).filter((_, k) => k !== i);
      }
      fill(s, ratings());
    });
    if (ok) { closeSheet(); toast(onCourt ? `${P(id).name} is back in the queue` : `${P(id).name} skips this round`, false); }
  },
  dropP: async () => {
    const { where, id } = U.sheet, onCourt = where[0] === 'c', i = +where.slice(1);
    if (!confirm(`Remove ${P(id).name} from tonight’s session?`)) return;
    const ok = await mutate(s => { removeFromState(s, id); fill(s, ratings()); });
    if (ok) { closeSheet(); toast(`${P(id).name} removed from the session`, false); }
  },
  geW: v => { const ws = $('#ws')?.value, ls = $('#ls')?.value; U.sheet.w = v; sheetRerender(); if (ws) $('#ws').value = ws; if (ls) $('#ls').value = ls; },
  geSave: async () => {
    const g = D.games.find(x => x.id === U.sheet.gid); if (!g) return;
    const w = U.sheet.w || (g.score_a > g.score_b ? 'a' : 'b'), ws = parseInt($('#ws').value, 10), ls = parseInt($('#ls').value, 10);
    if (!Number.isInteger(ws) || !Number.isInteger(ls) || ws <= ls) return err('Winners need a higher score than losers.');
    const upd = w === 'a' ? { score_a: ws, score_b: ls } : { score_a: ls, score_b: ws };
    const { error } = await sb.from('games').update(upd).eq('id', g.id);
    if (error) return err(error.message);
    await loadAll(); closeSheet(); toast('Game updated, standings recalculated', false);
  },
  geDel: async () => { if (!confirm('Delete this game? Standings and ratings update right away.')) return; const { error } = await sb.from('games').delete().eq('id', U.sheet.gid); if (error) return err(error.message); await loadAll(); closeSheet(); toast('Game deleted', false); },
  // admin: club
  rosRemove: async v => {
    const sid = U.sheet.sid, x = sessById(sid);
    if (!confirm(`Remove ${P(v).name} from “${x.title}”?\n\nThey can be added back anytime.`)) return;
    if (await mutate(s => { removeFromState(s, v); if (sid === D.session.id) fill(s, ratings()); }, sid)) { sheetRerender(); toast(`${P(v).name} removed`, false); }
  },
  rosBack: async v => { if (await mutate(s => { if (!s.q.some(e => e.id === v)) s.q.push({ id: v, tag: '', since: new Date().toISOString() }); fill(s, ratings()); })) { sheetRerender(); toast(`${P(v).name} is back in the queue`, false); } },
  ciPaid: async v => {
    const x = sessById(v), ids = paidNotIn(x); if (!ids.length) return;
    if (await mutate(s => { ids.forEach(id => { if (s.started === false) { if (!s.checked.includes(id)) s.checked.push(id); } else checkIn(s, id); }); if (v === D.session.id) fill(s, ratings()); }, v)) { play('success'); if (U.sheet) sheetRerender(); update(false); toast(`${ids.length} paid player${ids.length === 1 ? '' : 's'} checked in`, false); }
  },
  rosAdd: async v => {
    const sid = U.sheet.sid, x = sessById(sid);
    if ((x.state.checked || []).length >= x.cap && !confirm('This open play is full. Add anyway?')) return;
    if (await mutate(s => { if (s.started === false || !started({ state: s })) { if (!s.checked.includes(v)) s.checked.push(v); } else checkIn(s, v); if (sid === D.session.id) fill(s, ratings()); }, sid)) { sheetRerender(); update(false); toast(started(x) ? `${P(v).name} checked in` : `${P(v).name} added to the list`, false); }
  },
  leave: async v => {
    const x = sessById(v);
    if (!confirm(`Leave “${x.title}” on ${fmtDate(x.starts_at, { weekday: 'short', month: 'short', day: 'numeric' })}?\n\nYour spot will open up for someone else. If you already paid, you can rejoin from this list.`)) return;
    const { error } = await sb.rpc('leave_session', { sid: v });
    if (error) return toast(error.message, true);
    await loadAll(); sheetRerender(); update(false); toast('You left this open play', false);
  },
  rejoin: async v => { const { error } = await sb.rpc('rejoin_session', { sid: v }); if (error) return toast(error.message, true); await loadAll(); sheetRerender(); update(false); play('success'); toast('You’re back in!', false); },
  createGo: v => act.sheet(v),
  imgOpen: v => imgOverlay(v),
  poStart: () => { Object.assign(U.sheet, { step: 'form', items: [{ cut: '', size: '', name: '' }] }); sheetRerender(); },
  poAddItem: () => { const l = U.sheet.items[U.sheet.items.length - 1] || {}; U.sheet.items.push({ cut: l.cut || '', size: '', name: '' }); sheetRerender(); },
  poDelItem: v => { U.sheet.items.splice(+v, 1); sheetRerender(); },
  poSet: v => { const [i, f, val] = v.split('|'); U.sheet.items[+i][f] = val; sheetRerender(); },
  poToPay: () => {
    const bad = U.sheet.items.findIndex(j => !j.cut || !j.size);
    if (bad >= 0) return toast(`Pick a cut and size for item ${bad + 1}.`, true);
    U.sheet.step = 'pay'; sheetRerender(); $('.sheet').scrollTop = 0;
  },
  poBack: () => { U.sheet.ref = $('#mRef')?.value || ''; U.sheet.step = 'form'; sheetRerender(); },
  poM: v => { U.sheet.ref = $('#mRef')?.value || ''; U.sheet.m = v; sheetRerender(); },
  poSend: async (v, b) => {
    const o = U.sheet, ref = ($('#mRef')?.value || '').replace(/\s+/g, '').toUpperCase();
    if (ref.length < 4) return toast('Enter the reference number from your receipt.', true);
    if (!o.file) return toast('Add a screenshot of your receipt.', true);
    b.disabled = true; b.textContent = 'Sending…';
    try {
      const m = o.m && D.club['qr_' + o.m] ? o.m : payAvail()[0][0];
      const path = await uploadPhoto(o.file, `${D.user.id}/order-${Date.now()}.jpg`, 1400, 'proofs');
      const { error } = await sb.from('orders').insert({ preorder_id: o.id, player_id: D.me.id, items: o.items.map(j => ({ cut: j.cut, size: j.size, name: (j.name || '').trim().toUpperCase() })), method: m, ref, proof_path: path });
      if (error) throw new Error(error.code === '23505' ? 'That reference number was already used.' : error.message);
      await loadAll(); Object.assign(U.sheet, { step: 'view', items: null, file: null, ref: '' }); sheetRerender(); play('success'); toast('Order sent! We’ll notify you once it’s confirmed', false);
    } catch (x) { b.disabled = false; b.textContent = 'Send order and proof'; toast(x.message || 'Couldn’t send. Try again.', true); }
  },
  poCancel: async v => { if (!confirm('Cancel this order?')) return; const { error } = await sb.from('orders').delete().eq('id', v); if (error) return toast(error.message, true); await loadAll(); sheetRerender(); toast('Order cancelled', false); },
  poKind: v => { poDraft(); if (v === 'Other') { U.sheet.kindO = true; U.sheet.kind = ''; } else { U.sheet.kindO = false; U.sheet.kind = v; } sheetRerender(); if (v === 'Other') $('#pKo')?.focus(); },
  poImgDel: v => { poDraft(); U.sheet.imgs.splice(+v, 1); sheetRerender(); },
  poChartDel: () => { poDraft(); U.sheet.chart = null; sheetRerender(); },
  poShape: v => { poDraft(); U.sheet.shape = v; sheetRerender(); },
  poSave: async () => {
    const o = U.sheet, title = $('#pT').value.trim(), price = parseInt($('#pP').value, 10), cd = $('#pC').value;
    const cuts = $('#pCuts').value.split(',').map(t => t.trim()).filter(Boolean), sizes = $('#pSz').value.split(',').map(t => t.trim()).filter(Boolean);
    if (title.length < 2) return err('Give it a name.');
    const x0 = o.id ? D.preorders.find(y => y.id === o.id) : null, kRaw = o.kind !== undefined ? o.kind : (x0?.kind || '');
    const kind = (o.kindO || (kRaw && !PO_KINDS.includes(kRaw))) ? (($('#pKo')?.value || '').trim()) : kRaw;
    if (!kind) return err('Pick a type (polo shirt, T-shirt, shorts…) or type your own under Other.');
    if (!(price > 0)) return err('Enter a price.');
    if (!cuts.length || !sizes.length) return err('Add at least one cut and one size.');
    const row = { kind, title, description: $('#pD').value.trim() || null, price, cuts, sizes, images: o.imgs, photo_shape: o.shape || D.preorders.find(y => y.id === o.id)?.photo_shape || '4/5', size_chart: o.chart, closes_at: cd ? pht(cd, '23:59').toISOString() : null };
    const { error } = o.id ? await sb.from('preorders').update(row).eq('id', o.id) : await sb.from('preorders').insert(row);
    if (error) return err(error.message);
    await loadAll(); closeSheet(); toast(o.id ? 'Pre-order updated' : 'Pre-order posted', false);
  },
  poDel: async () => {
    const n = (D.orders || []).filter(k => k.preorder_id === U.sheet.id && k.status !== 'rejected').length;
    if (!confirm(`Delete this pre-order${n ? ` and its ${n} order${n === 1 ? '' : 's'}? Refund anyone who paid first.` : '?'}`)) return;
    const { error } = await sb.from('preorders').delete().eq('id', U.sheet.id); if (error) return err(error.message);
    await loadAll(); closeSheet(); toast('Pre-order deleted', false);
  },
  poToggle: async () => { const x = D.preorders.find(y => y.id === U.sheet.id), open = x.status === 'open'; if (open && !confirm('Close orders? Members won’t be able to order anymore.')) return; const { error } = await sb.from('preorders').update({ status: open ? 'closed' : 'open' }).eq('id', x.id); if (error) return toast(error.message, true); await loadAll(); sheetRerender(); toast(open ? 'Orders closed' : 'Orders reopened', false); },
  ordOk: async (v, b) => { b.disabled = true; const { error } = await sb.rpc('decide_order', { oid: v, ok: true }); if (error) { b.disabled = false; return toast(error.message, true); } await loadAll(); sheetRerender(); play('success'); update(false); toast('Order confirmed', false); },
  ordNo: async v => { const why = prompt('Reason for rejecting (they’ll see this):', 'Not received'); if (why === null) return; const { error } = await sb.rpc('decide_order', { oid: v, ok: false, why }); if (error) return toast(error.message, true); await loadAll(); sheetRerender(); update(false); toast('Order rejected. They’ve been notified.', false); },
  poCopy: async () => {
    const x = D.preorders.find(y => y.id === U.sheet.id), ok = D.orders.filter(o => o.preorder_id === x.id && o.status === 'confirmed');
    const tally = {}; ok.forEach(o => o.items.forEach(j => { const k = `${j.cut} ${j.size}`; tally[k] = (tally[k] || 0) + 1; }));
    let n = 0; const lines = ok.flatMap(o => o.items.map(j => `${++n}. ${j.cut} ${j.size} — ${j.name || '(no name)'}  [${P(o.player_id).name}]`));
    const txt = `${x.title} — ${n} pcs\n\n${x.cuts.flatMap(c => x.sizes.map(z => `${c} ${z}`)).filter(k => tally[k]).map(k => `${k}: ${tally[k]}`).join('\n')}\n\n${lines.join('\n')}`;
    try { await navigator.clipboard.writeText(txt); toast('List copied. Paste it to your printer', false); } catch (_) { prompt('Copy this list:', txt); }
  },
  delSess: async v => {
    const x = sessById(v); if (!x) return;
    if (D.games.some(g => g.session_id === v)) return toast('This open play already has games. Close it instead.', true);
    const n = (x.state?.checked || []).length;
    if (!confirm(`Delete “${x.title}” on ${fmtDate(x.starts_at, { weekday: 'short', month: 'short', day: 'numeric' })}?${n ? `\n\n${n} player${n === 1 ? ' is' : 's are'} already joined. Let them know, and refund anyone who paid.` : ''}`)) return;
    const { error } = await sb.from('sessions').delete().eq('id', v);
    if (error) return toast(error.message, true);
    await loadAll(); update(false); toast('Open play deleted', false);
  },
  locPick: v => { locKeep(); U.sheet.loc.pick = v; locRefresh(); if (v === '__o') setTimeout(() => { if (!matchMedia('(pointer: coarse)').matches) $('#locOther')?.focus(); }, 0); },
  cropAsp: (v, b) => { document.querySelectorAll('.casp button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#crop').style.aspectRatio = v; cropFit(); },
  cropCancel: () => cropClose(),
  evQuick: async v => { openSheet({ k: 'ev', id: +v, step: 'view' }); await evLoad(); if (U.sheet?.k === 'ev') { await act.evRegister(); } },
  asMember: async () => {
    U.asMember = !U.asMember; try { sessionStorage.setItem('asMember', U.asMember ? '1' : ''); } catch (x) { /* private mode */ }
    if (U.sheet) closeSheet();
    await loadAll(); U.tab = 'home'; render(true); window.scrollTo(0, 0);
    toast(U.asMember ? 'Viewing as a member' : 'Back to admin view', false);
  },
  schedF: v => { U.sched = v; const el = $('#sched'); if (el) el.innerHTML = schedList(); },
  dvPick: () => { evDraft(); U.sheet.dvPick = true; dvRefresh(); },
  dvAdd: v => { evDraft(); U.sheet.d.dv.push({ name: v, cap: 16 }); U.sheet.dvPick = false; dvRefresh(); if (!v) setTimeout(() => { const r = document.querySelectorAll('.dvrow .dvn'); r[r.length - 1]?.focus(); }, 0); },
  dvDel: v => { evDraft(); U.sheet.d.dv.splice(+v, 1); dvRefresh(); },
  dvStep: v => { evDraft(); const [i, k] = v.split(':').map(Number), x = U.sheet.d.dv[i]; const nc = Math.max(0, (parseInt(x.cap, 10) || 0) + k); x.cap = nc || ''; dvRefresh(); },
  nOpen: async v => {
    const n = (D.notifs || []).find(x => x.id === +v); if (!n) return;
    if (!n.read_at) { n.read_at = new Date().toISOString(); nBadge(); sb.from('notifications').update({ read_at: n.read_at }).eq('id', n.id).then(() => {}); }
    if (n.link) { stopPay(); U.sheet = null; $('#layer').innerHTML = ''; document.documentElement.classList.remove('lock'); openLink(n.link); } else sheetRerender();
  },
  nAll: async () => {
    const t = new Date().toISOString(); (D.notifs || []).forEach(n => { if (!n.read_at) n.read_at = t; });
    nBadge(); sheetRerender();
    await sb.from('notifications').update({ read_at: t }).is('read_at', null);
  },
  annPin: async v => {
    const a = D.ann.find(x => x.id === +v); if (!a) return;
    const { error } = await sb.from('announcements').update({ pinned: !a.pinned }).eq('id', a.id); if (error) return toast(error.message, true);
 await loadAll(); if (U.sheet?.k === 'ann') sheetRerender(); render(false); toast(a.pinned ? 'Unpinned' : 'Pinned to the top of Home', false);
  },
  more: v => { U.more[v] = !U.more[v]; if (v === 'sched') { const el = $('#sched'); if (el) { el.innerHTML = schedList(); return; } } render(false); },
  annHeart: async v => {
    const id = +v, mine = annHearts(id).some(h => h.user_id === D.user.id);
    const paint = () => { document.querySelectorAll(`[data-a=annHeart][data-v="${id}"]`).forEach(b => { b.outerHTML = heartBtn(id); }); const lb = $('#likedBy'); if (lb) lb.textContent = likedBy(id); };
    if (mine) D.ahearts = D.ahearts.filter(h => !(h.ann_id === id && h.user_id === D.user.id)); else D.ahearts.push({ ann_id: id, user_id: D.user.id, created_at: new Date().toISOString() });
    paint(); if (mine) play('unheart'); if (!mine) { play('heart'); document.querySelectorAll(`[data-a=annHeart][data-v="${id}"]`).forEach(b => b.classList.add('pop')); try { navigator.vibrate && navigator.vibrate(12); } catch (_) {} }
    const { error } = mine ? await sb.from('announcement_hearts').delete().eq('ann_id', id).eq('user_id', D.user.id) : await sb.from('announcement_hearts').insert({ ann_id: id });
    if (error && !/duplicate/i.test(error.message)) { toast('Couldn’t save: ' + error.message, true); await loadAll(); paint(); }
  },
  annSend: async () => {
    const t = ($('#acTxt')?.value || '').trim(); if (!t) return;
    $('#acTxt').value = ''; U.sheet.draft = '';
    if (!(await acPost({ kind: 'text', body: t.slice(0, 500) }))) { U.sheet.draft = t; const ta = $('#acTxt'); if (ta) ta.value = t; }
  },
  acPanel: v => { const ta = $('#acTxt'); if (ta) U.sheet.draft = ta.value; U.sheet.panel = U.sheet.panel === v ? null : v; sheetRerender(); if (U.sheet.panel === 'gif') acGifs(U.sheet.gq || ''); const p = $('.acpanel'); if (p) p.scrollIntoView({ block: 'nearest' }); },
  acSticker: async v => { U.sheet.panel = null; playSticker(v); await acPost({ kind: 'sticker', body: v }, false); },
  acStkPlay: v => playSticker(v),
  acGif: async v => { U.sheet.panel = null; await acPost({ kind: 'gif', gif_url: v }); },
  annDelC: async v => {
    if (!confirm('Delete this comment?')) return;
    const cm = (D.acom || []).find(c => c.id === +v);
    const { error } = await sb.from('announcement_comments').delete().eq('id', +v); if (error) return toast(error.message, true);
    if (cm?.media_path) sb.storage.from('comments').remove([cm.media_path]);
    await loadAll(); sheetRerender(); update(false);
  },
  cseg: v => { if (U.cseg === v) return; U.cseg = v; U.cedit = null; render(false); window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); },
  goSave: () => { closeSheet(); U.tab = 'courts'; U.cseg = 'live'; render(true); setTimeout(() => { const c = document.querySelector('.court.cc:not(.ready)'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 150); },
  seeAwards: () => { closeSheet(); U.awSess = (awSessions()[0] || {}).id || null; U.tab = 'awards'; render(true); window.scrollTo(0, 0); },
  startPlay: async (v, b) => {
    const x = D.session, S = x.state || {}, ids = [...new Set(S.checked || [])];
    if (!confirm(`Start “${x.title}” now?\n\nCourts open and ${ids.length ? `the ${ids.length} player${ids.length === 1 ? '' : 's'} who joined get a notification to check in` : 'players can start checking in'}.`)) return;
    b && b.classList.add('loading');
    const ok = await mutate(s => { s.started = true; s.startedAt = new Date().toISOString(); s.here = []; s.q = []; s.courts = []; s.next = []; ids.forEach(id => { if (!s.checked.includes(id)) s.checked.push(id); }); });
    b && b.classList.remove('loading');
    if (!ok) return;
    if (ids.length) await sendCall(ids, 'Open play has started', `${x.title}${x.venue ? ' · ' + x.venue : ''}. Tap “I’m here” when you’re at the court to join the line.`, true);
    play('start'); U.cseg = 'players'; update(false); window.scrollTo(0, 0); toast('Open play started. Check players in as they arrive.', false);
  },
  selfIn: async (v, b) => {
    b && b.classList.add('loading');
    const { data, error } = await sb.rpc('self_checkin', { sid: D.session.id });
    b && b.classList.remove('loading');
    if (error) return toast(error.message, true);
    await loadAll(); update(false); play('success'); toast(`You’re checked in! You’re #${data} in line`, false);
  },
  gAdjust: () => cropGroup(),
  gRemove: () => { U.groupFile = null; U.groupOrig = null; sheetRerender(); },
  awPick: v => { U.awSess = v; update(false); window.scrollTo(0, 0); },
  awDel: async (v, b) => {
    const x = awSessions().find(s => s.id === v); if (!x) return;
    const n = D.games.filter(g => g.session_id === v).length;
    if (!confirm(`Delete the awards for “${x.title || 'Open play'}” (${fmtDate(x.starts_at, { weekday: 'short', month: 'short', day: 'numeric' })})?\n\nThis also removes its ${n} game${n === 1 ? '' : 's'} from the standings and everyone’s ratings. It can’t be undone.`)) return;
    b && b.classList.add('loading');
    const { error } = await sb.from('games').delete().eq('session_id', v);
    b && b.classList.remove('loading');
    if (error) return toast(error.message, true);
    if (U.awSess === v) U.awSess = null;
    await loadAll(); update(false); toast('Awards deleted', false);
  },
  setG: async v => { const [id, g] = v.split(':'); const { error } = await sb.from('players').update({ gender: g }).eq('id', id); if (error) return toast(error.message, true); D.pm[id].gender = g; await loadAll(); await autoFill(); update(false); },
  linkGuest: async (v, b) => {
    const g = P(U.sheet.id), m = P(v);
    if (!confirm(`Link guest “${g.name}” to ${m.name}’s account?\n\nTheir games, spot on the list and standings move to ${m.name}, and the guest entry is removed. This can’t be undone.`)) return;
    b && b.classList.add('loading');
    const { error } = await sb.rpc('link_guest', { gid: g.id, mid: m.id });
    b && b.classList.remove('loading'); if (error) return toast(error.message, true);
    await loadAll(); render(false); openSheet({ k: 'members' }); play('success'); toast(`${g.name} is now linked to ${m.name}’s account`, false);
  },
  delMember: async (v, b) => {
    const x = P(v); if (!confirm(`Delete ${x.name}${D.emails[x.user_id]?.email ? ' (' + D.emails[x.user_id].email + ')' : ''}?\n\nTheir account, login, payments and chat are removed for good. This can’t be undone.`)) return;
    b && b.classList.add('loading');
    const { data, error } = await sb.rpc('delete_member', { pid: v });
    b && b.classList.remove('loading'); if (error) return toast(error.message, true);
    await loadAll(); openSheet({ k: 'members' }); toast(`${data || x.name} deleted`, false);
  },
  setupG: async v => { U.setupName = $('#sName')?.value; const { error } = await sb.from('players').update({ gender: v }).eq('id', D.me.id); if (error) return toast(error.message, true); await loadAll(); render(false); },
  setupDone: async (v, b) => {
    const nm = ($('#sName')?.value || '').trim().slice(0, 24), p = D.me, st = ratings(), lvLock = (st[p.id]?.g || 0) > 0 || p.rating_set != null, e = $('#setupErr');
    const miss = [!p.photo_url && 'a profile photo', nm.length < 2 && 'your display name', p.rating0 == null && !lvLock && 'your skill level', !p.gender && 'your gender'].filter(Boolean);
    if (miss.length) { if (e) e.textContent = 'Please add ' + miss.join(', ').replace(/, ([^,]*)$/, ' and $1') + '.'; return; }
    b && b.classList.add('loading');
    const { error } = await sb.from('players').update({ name: nm, profile_done: true }).eq('id', p.id);
    b && b.classList.remove('loading'); if (error) { if (e) e.textContent = error.message; return; }
    U.setupName = null; await loadAll(); U.tab = 'home'; render(true); window.scrollTo(0, 0); play('success'); toast(`You’re all set, ${nm.split(' ')[0]}!`, false);
  },
  myG: async v => { const g = D.me.gender === v ? null : v; const { error } = await sb.from('players').update({ gender: g }).eq('id', D.me.id); if (error) return toast(error.message, true); await loadAll(); update(false); toast(g ? 'Saved' : 'Cleared', false); },
  clvl: async v => { const [i, l] = [+v.split(':')[0], v.split(':').slice(1).join(':')];
    if (await mutate(s => { s.cl = s.cl || []; while (s.cl.length <= i) s.cl.push([]); const a = s.cl[i]; s.cl[i] = a.includes(l) ? a.filter(x => x !== l) : [...a, l]; const c = s.courts[i]; if (c && !c.t0) { s.q.unshift(...[...c.a, ...c.b].filter(Boolean).map(id => ({ id, tag: '', since: new Date().toISOString() }))); s.courts[i] = null; } fill(s, ratings()); })) update(false); },
  installApp: async () => { if (!INSTALL) return toast('Use your browser menu → Install app', false); INSTALL.prompt(); const r = await INSTALL.userChoice.catch(() => null); INSTALL = null; update(false); if (r && r.outcome === 'accepted') play('success'); },
  annAs: v => { U.sheet.as = v; U.sheet.t = $('#fT')?.value; U.sheet.b = $('#fB')?.value; sheetRerender(); },
  awBack: () => { U.awSess = null; update(false); window.scrollTo(0, 0); },
  cDel: async v => {
    const i = +v, S = D.session.state, c = S.courts[i], n = c ? [...c.a, ...c.b].filter(Boolean).length : 0;
    if (S.nc < 2) return toast('You need at least one court', true);
    if (!confirm(`Remove ${CN(i)}?${n ? `\n\nThe ${n} player${n === 1 ? '' : 's'} on it go back to the front of the queue.` : ''}`)) return;
    const name = CN(i);
    const ok = await mutate(s => { const cc = s.courts[i]; if (cc) s.q.unshift(...[...cc.a, ...cc.b].filter(Boolean).map(id => ({ id, tag: '', since: new Date().toISOString() }))); s.courts.splice(i, 1); if (s.cnames) s.cnames.splice(i, 1); if (s.cl) s.cl.splice(i, 1); s.nc = Math.max(1, s.nc - 1); fill(s, ratings()); });
    if (ok) { U.cedit = null; toast(`${name} removed`, false); update(false); }
  },
  cEdit: v => { U.cedit = U.cedit === +v ? null : +v; update(false); },
  cRemove: async v => {
    const [ci, t, pos] = v.split(':'), i = +ci, p = +pos, id = D.session.state.courts[i]?.[t]?.[p]; if (!id) return;
    const ok = await mutate(s => { const c = s.courts[i]; if (!c || c[t][p] !== id) return; const arr = c[t].slice(); arr[p] = null; s.courts[i] = { ...c, [t]: arr }; s.q.unshift({ id, tag: '', since: new Date().toISOString() }); planNext(s, ratings()); });
    if (ok) { toast(`${P(id).name} is back at the front of the queue`, false); update(false); }
  },
  cPick: async v => {
    const { ci, t, pos } = U.sheet;
    const ok = await mutate(s => { putIn(s, ci, t, pos, v); planNext(s, ratings()); });
    if (ok) { closeSheet(); toast(`${P(v).name} added to ${CN(ci)}`, false); }
  },
  cFill: async v => {
    const i = +v, st = ratings(); let n = 0;
    const ok = await mutate(s => { const c = s.courts[i]; if (!c) return; for (const t of ['a', 'b']) for (const p of [0, 1]) { const cur = s.courts[i]; if (!cur[t][p]) { const id = bestFor(s, cur, t, p, st); if (id) { putIn(s, i, t, p, id); n++; } } } planNext(s, st); });
    if (ok) { if (n) { toast(`Filled ${n} spot${n === 1 ? '' : 's'}`, false); } else toast('No one is waiting to fill the spot', true); if ([...D.session.state.courts[i].a, ...D.session.state.courts[i].b].every(Boolean)) U.cedit = null; update(false); }
  },
  demoIn: async () => {
    const ids = D.players.filter(p => p.demo && !D.session.state.checked.includes(p.id)).map(p => p.id); if (!ids.length) return;
    const ok = await mutate(s => { const t = new Date().toISOString(); ids.forEach(id => { if (!s.checked.includes(id)) { s.checked.push(id); s.q.push({ id, tag: '', since: t }); } }); fill(s, ratings()); });
    if (ok) { toast(`${ids.length} demo players checked in`, false); U.cseg = 'live'; render(false); }
  },
  locSave: async () => {
    locEditKeep(); const o = U.sheet, name = o.d.name.trim(), map_url = o.d.map.trim() || null;
    if (!name) return err('Type the location name.');
    if (map_url && !MAPRX.test(map_url)) return err('That doesn’t look like a Google Maps link. In Maps, tap Share, then Copy link.');
    const dup = (D.locs || []).find(x => x.id !== o.id && x.name.trim().toLowerCase() === name.toLowerCase());
    if (dup) return err('There’s already a location with that name.');
    const row = { name, map_url };
    if (o.blob) { try { row.photo = await uploadPhoto(o.blob, `${D.user.id}/loc-${o.id || 'n'}-${Date.now()}.jpg`, 1600); } catch (x) { return err('Photo upload failed: ' + (x.message || x)); } }
    const { error } = o.id ? await sb.from('locations').update(row).eq('id', o.id) : await sb.from('locations').insert(row);
    if (error) return err(error.message);
    if (o.prev) URL.revokeObjectURL(o.prev);
    await loadAll(); update(false); toast(o.id ? 'Location saved' : 'Location added', false); act.sheet('locs');
  },
  locDel: async v => {
    const l = (D.locs || []).find(x => x.id === +v); if (!l) return;
    if (!confirm(`Remove “${l.name}” from your locations?\n\nOpen plays and events already set there keep the location name, but its photo and map link won’t show anymore.`)) return;
    const { error } = await sb.from('locations').delete().eq('id', l.id); if (error) return toast(error.message, true);
    await loadAll(); update(false); toast('Location removed', false); act.sheet('locs');
  },
  qkCnt: () => { qkKeep(); U.sheet.cnt = !U.sheet.cnt; sheetRerender(); },
  qkAw: () => { qkKeep(); U.sheet.noaw = !U.sheet.noaw; sheetRerender(); },
  quickGo: async (v, b) => {
    if (live() && started(D.session)) return err(`“${D.session.title}” is already running. End it first.`);
    let venue; try { venue = await locResolve(); } catch (x) { return err('Couldn’t save the location: ' + (x.message || x)); }
    const title = $('#fTitle').value.trim() || 'Quick play', nc = Math.max(1, Math.min(6, parseInt($('#fCourts').value, 10) || 2));
    const T = Math.max(5, Math.min(21, parseInt($('#fTo').value, 10) || 11)), casual = !U.sheet.cnt, now = new Date().toISOString();
    const state = { nc, mode: 'balanced', T, wb2: true, started: true, startedAt: now, checked: [], here: [], q: [], courts: [], next: [], ...(casual && U.sheet.noaw ? { noAwards: true } : {}) };
    b && b.classList.add('loading');
    const { error } = await sb.from('sessions').insert({ title, venue: venue || D.club.venue || null, starts_at: now, ends_at: null, fee: 0, cap: 99, state, quick: true, casual, pay_venue: false, venue_cap: null });
    b && b.classList.remove('loading');
    if (error) return err(error.message);
    await loadAll(); closeSheet(); U.tab = 'courts'; U.cseg = 'players'; render(true); window.scrollTo(0, 0); play('start');
    toast(casual ? 'Quick play started. Check people in or add walk-ins by name.' : 'Quick play started. These games count toward ratings and awards.', false);
  },
  samePl: (v, b) => { U.samePl = !U.samePl; b.setAttribute('aria-checked', U.samePl); },
  nsPV: () => { const ex = U.sheet.sid ? sessById(U.sheet.sid) : null; U.sheet.vcap = $('#fVcap')?.value; const keep = ['fTitle', 'fDay', 'fCourts', 'fT0', 'fT1', 'fFee', 'fCap'].map(id => [id, $('#' + id)?.value]); locKeep(); U.sheet.pv = !(U.sheet.pv ?? !!ex?.pay_venue); sheetRerender(); keep.forEach(([id, v]) => { const el = $('#' + id); if (el && v != null) el.value = v; }); },
  saveSession: async () => {
    let venue; try { venue = await locResolve(); } catch (x) { return err('Couldn’t save the location: ' + (x.message || x)); }
    if (!venue) return err('Pick or type the location so players know where to go.');
    const title = $('#fTitle').value.trim() || 'Open play', day = $('#fDay').value, t0 = $('#fT0').value, t1 = $('#fT1').value;
    const nc = Math.max(1, Math.min(6, parseInt($('#fCourts').value, 10) || 4)), fee = Math.max(0, parseInt($('#fFee').value, 10) || 0), cap = Math.max(1, parseInt($('#fCap').value, 10) || 32);
    if (!day || !t0) return err('Pick a date and start time.');
    const starts = pht(day, t0); let ends = t1 ? pht(day, t1) : null; if (ends && ends <= starts) ends = new Date(ends.getTime() + 864e5);
    const sid = U.sheet.sid, ex = sid ? sessById(sid) : null;
    if (ex) {
      const isCur = D.session && sid === D.session.id;
      const upd = { title, venue, starts_at: starts.toISOString(), ends_at: ends && ends.toISOString(), fee, cap, ...pvVals() };
      if (!isCur && ex.state.nc !== nc) upd.state = { ...ex.state, nc };
      const { error } = await sb.from('sessions').update(upd).eq('id', sid);
      if (error) return err(error.message);
      await loadAll(); if (isCur && D.session.state.nc !== nc) await mutate(s => { s.nc = nc; fill(s, ratings()); });
    } else {
      let state = { nc, mode: 'balanced', T: 11, wb2: true, started: false, checked: [], q: [], courts: [], next: [] };
      if (U.samePl && (D.lastClosed || D.session)?.state) {
        const L = (D.lastClosed || D.session).state, ids = L.checked.filter(id => D.pm[id]).slice(0, cap), t = new Date().toISOString();
        state = { ...state, mode: L.mode || 'balanced', T: L.T || 11, wb2: L.wb2 !== false, checked: ids, q: [] };
      }
      const { error } = await sb.from('sessions').insert({ title, venue, starts_at: starts.toISOString(), ends_at: ends && ends.toISOString(), fee, cap, state, ...pvVals() });
      U.samePl = false;
      if (error) return err(error.message);
      await loadAll();
    }
    closeSheet(); toast('Open play saved');
  },
  closeSession: async (v, b) => {
    b.classList.add('loading');
    try {
      const f = U.groupFile, upd = { status: 'closed' };
      if (f) { try { upd.group_photo = await uploadPhoto(f, `${D.user.id}/session-${D.session.id}.jpg`); } catch (e) { return err('Photo upload failed: ' + (e.message || e)); } }
      const { error } = await sb.from('sessions').update(upd).eq('id', D.session.id);
      if (error) return err(error.message);
      const wasCasual = D.casual.has(D.session.id), endedId = D.session.id, skipAw = noAw(D.session);
      U.groupFile = null; U.groupOrig = null; U.cedit = null; U.nedit = null; await loadAll(); closeSheet();
      if (wasCasual && !D.games.some(g => g.session_id === endedId)) { U.tab = 'home'; render(true); window.scrollTo(0, 0); return toast('Quick play ended', false); }
      if (skipAw) { U.tab = 'stand'; U.stab = 'night'; render(true); window.scrollTo(0, 0); return toast('Quick play ended. Here’s how everyone did.', false); }
      U.awSess = awSessions().some(x => x.id === endedId) ? endedId : (awSessions()[0] || {}).id || null; U.tab = 'awards'; render(true); window.scrollTo(0, 0);
      play('success'); confetti(); setTimeout(() => openSheet({ k: 'wrap' }), 450);
    } finally { b.classList.remove('loading'); }
  },
  saveAnn: async () => { const t = $('#fT').value.trim(); if (!t) return err('Add a headline.'); const id = U.sheet?.id, x0 = id ? D.ann.find(z => z.id === id) : null, row = { title: t, body: $('#fB').value.trim() || null, as_club: (U.sheet.as || (x0 ? (x0.as_club ? 'club' : 'me') : 'club')) === 'club' };
    const { error } = id ? await sb.from('announcements').update({ ...row, edited_at: new Date().toISOString() }).eq('id', id) : await sb.from('announcements').insert(row);
    if (!error && id) { await loadAll(); closeSheet(); return toast('Update saved', false); } if (error) return err(error.message); await loadAll(); closeSheet(); toast('Update posted'); },
  delAnn: async v => { if (!confirm('Delete this update?')) return; const { error } = await sb.from('announcements').delete().eq('id', +v); if (error) return toast(error.message); await loadAll(); update(false); },
  saveEvent: async () => {
    evDraft(); const f = U.sheet.d, n = f.name.trim(), d = f.date; if (!n || !d) return err('Add a name and date.');
    try { f.loc = (await locResolve()) || ''; } catch (x) { return err('Couldn’t save the location: ' + (x.message || x)); }
    const divisions = f.reg === 'none' ? [] : (f.dv || []).map(x => ({ name: x.name.trim().slice(0, 40), cap: parseInt(x.cap, 10) > 0 ? parseInt(x.cap, 10) : null })).filter(x => x.name);
    if (new Set(divisions.map(x => x.name.toLowerCase())).size !== divisions.length) return err('Two divisions have the same name.');
    if (f.t1 && !f.t0) return err('Add a start time too.');
    const row = { name: n, info: f.info.trim() || null, location: f.loc.trim() || null, starts_on: d, start_time: f.t0 || null, end_time: f.t1 || null, fee: Math.max(0, parseInt(f.fee, 10) || 0), reg_type: f.reg, fee_per: f.per, divisions, pay_venue: f.reg !== 'none' && !!f.pv };
    const { error } = U.sheet.id ? await sb.from('events').update(row).eq('id', U.sheet.id) : await sb.from('events').insert(row);
    if (error) return err(error.message); await loadAll(); closeSheet(); toast(U.sheet?.id ? 'Event updated' : 'Event added', false);
  },
  evReg: v => { evDraft(); U.sheet.d.reg = v; sheetRerender(); },
  evPV: () => { evDraft(); U.sheet.d.pv = !U.sheet.d.pv; sheetRerender(); },
  evPer: v => { evDraft(); U.sheet.d.per = v; sheetRerender(); },
  evRegister: () => { const e = D.events.find(x => x.id === U.sheet.id); Object.assign(U.sheet, { step: 'form', div: (e.divisions[0] && e.divisions.length === 1) ? e.divisions[0].name : '', partner: null, pname: '', pq: '' }); sheetRerender(); },
  evDiv: v => { U.sheet.div = v; sheetRerender(); },
  evPartner: v => { U.sheet.partner = v; U.sheet.pname = ''; U.sheet.pq = ''; sheetRerender(); },
  evPartnerClear: () => { U.sheet.partner = null; sheetRerender(); },
  evNext: async (v, b) => {
    const o = U.sheet, e = D.events.find(x => x.id === o.id);
    o.pname = ($('#evPn')?.value || o.pname || '').trim();
    if (e.divisions.length && !o.div) return toast('Pick a division.', true);
    if (e.reg_type === 'pairs' && !o.partner && !o.pname) return toast('Add your partner: pick a member or type their name.', true);
    if (!(e.fee > 0)) {
      b.disabled = true;
      const { error } = await sb.rpc('register_free', { eid: e.id, div: o.div || null, partner: o.partner, pname: o.partner ? null : o.pname });
      if (error) { b.disabled = false; return toast(error.message, true); }
      await loadAll(); await evLoad(); o.step = 'view'; sheetRerender(); play('success'); return toast('You’re registered!', false);
    }
    o.step = 'pay'; sheetRerender(); $('.sheet').scrollTop = 0;
  },
  evBack: () => { U.sheet.ref = $('#mRef')?.value || ''; U.sheet.step = 'form'; sheetRerender(); },
  evM: v => { U.sheet.ref = $('#mRef')?.value || ''; U.sheet.m = v; sheetRerender(); },
  evSend: async (v, b) => {
    const o = U.sheet, ref = ($('#mRef')?.value || '').replace(/\s+/g, '').toUpperCase();
    if (ref.length < 4) return toast('Enter the reference number from your receipt.', true);
    if (!o.file) return toast('Add a screenshot of your receipt.', true);
    b.disabled = true; b.textContent = 'Sending…';
    try {
      const m = o.m && D.club['qr_' + o.m] ? o.m : payAvail()[0][0];
      const path = await uploadPhoto(o.file, `${D.user.id}/event-${Date.now()}.jpg`, 1400, 'proofs');
      const { error } = await sb.from('event_regs').insert({ event_id: o.id, division: o.div || null, player_id: D.me.id, partner_id: o.partner, partner_name: o.partner ? null : (o.pname || null), method: m, ref, proof_path: path });
      if (error) throw new Error(error.code === '23505' ? (/ref/.test(error.message) ? 'That reference number was already used.' : 'You’re already registered for this event.') : error.message);
      await loadAll(); await evLoad(); Object.assign(o, { step: 'view', file: null, ref: '' }); sheetRerender(); play('success'); toast('Registration sent! We’ll notify you once it’s confirmed', false);
    } catch (x) { b.disabled = false; b.textContent = 'Send registration'; toast(x.message || 'Couldn’t send. Try again.', true); }
  },
  evCancel: async v => { if (!confirm('Cancel your registration?')) return; const { error } = await sb.from('event_regs').delete().eq('id', v); if (error) return toast(error.message, true); await loadAll(); await evLoad(); sheetRerender(); toast('Registration cancelled', false); },
  regOk: async (v, b) => { b.disabled = true; const { error } = await sb.rpc('decide_reg', { rid: v, ok: true }); if (error) { b.disabled = false; return toast(error.message, true); } await loadAll(); sheetRerender(); play('success'); update(false); toast('Registration confirmed', false); },
  regNo: async v => { const why = prompt('Reason for rejecting (they’ll see this):', 'Not received'); if (why === null) return; const { error } = await sb.rpc('decide_reg', { rid: v, ok: false, why }); if (error) return toast(error.message, true); await loadAll(); sheetRerender(); update(false); toast('Registration rejected. They’ve been notified.', false); },
  regCopy: async () => {
    const e = D.events.find(x => x.id === U.sheet.id), ok = (D.regs || []).filter(r => r.event_id === e.id && r.status === 'confirmed');
    const groups = e.divisions.length ? e.divisions.map(d => d.name) : [null];
    const txt = `${e.name}\n` + groups.map(g => { const L = ok.filter(r => r.division === g); return `\n${g ? g + ' ' : ''}(${L.length})\n` + L.map((r, i) => `${i + 1}. ${entryName(r)}`).join('\n'); }).join('\n');
    try { await navigator.clipboard.writeText(txt); toast('List copied', false); } catch (_) { prompt('Copy this list:', txt); }
  },
  delEvent: async v => { const e = D.events.find(x => x.id === +v); if (!confirm(`Delete “${e ? e.name : 'this event'}”?`)) return; if (U.sheet) closeSheet(); const { error } = await sb.from('events').delete().eq('id', +v); if (error) return toast(error.message); await loadAll(); update(false); },
  // profile
  toggleAdmin: async v => {
    const p = D.players.find(x => x.user_id === v), on = D.admins.includes(v);
    if (!confirm(on ? `Remove admin access from ${p.name}?` : `Make ${p.name} an admin? They’ll be able to run sessions, enter scores and manage members.`)) return;
    const { error } = on ? await sb.from('admins').delete().eq('user_id', v) : await sb.from('admins').insert({ user_id: v });
    if (error) return toast(error.message, true);
    await loadAll(); const l = $('#mList'); if (l) l.innerHTML = memberRows();
    toast(on ? `${p.name} is no longer an admin` : `${p.name} is now an admin`, false);
  },
  saveCrop: async () => { $('#saveBtn').classList.add('loading'); try { await saveCrop(); } finally { const b = $('#saveBtn'); if (b) b.classList.remove('loading'); } },
  setlvl: async v => {
    if (needsSetup()) U.setupName = $('#sName')?.value;
    const L = LEVELS.find(l => l[0] === v), r0 = L[3];
    if (D.me.rating0 != null && Math.abs(+D.me.rating0 - r0) < 0.001) return;
    if (D.me.rating0 != null && !confirm(`Change your level to ${L[1]}?\n\nYou can still change it until your first game. After that, your games set your level.`)) return; const { error } = await sb.from('players').update({ rating0: r0 }).eq('id', D.me.id); if (error) return toast(error.message); await loadAll(); toast('Level updated'); render(false); },
  lvlLocked: v => { if (myLreq()) return toast('You already sent a request. Cancel it first to pick another level.', false); const st = ratings(); if (LEVELS.find(l => l[0] === v)[1] === lvlOf(st[D.me.id]?.r ?? 3.2)) return toast('That’s your level right now', false); openSheet({ k: 'lvlReq', lv: v }); },
  lrPick: v => { U.sheet.note = $('#lrNote')?.value || ''; U.sheet.lv = v; sheetRerender(); },
  lrSend: async () => {
    if (!U.sheet.lv) return; const b = $('[data-a=lrSend]'); b?.classList.add('loading');
    const { error } = await sb.rpc('request_level', { lvl: U.sheet.lv, why: $('#lrNote')?.value || null });
    b?.classList.remove('loading'); if (error) return err(error.message);
    await loadAll(); closeSheet(); play('success'); toast('Request sent. You can cancel it anytime before an admin decides.', false); render(false);
  },
  lrCancel: async v => {
    if (!confirm('Cancel your level request?')) return;
    const { error } = await sb.rpc('cancel_level_request', { rid: +v }); if (error) { await loadAll(); render(false); return toast(error.message, true); }
    await loadAll(); toast('Request cancelled', false); render(false);
  },
  lrOk: async v => { const r = (D.lreq || []).find(x => x.id === +v), L = LEVELS.find(l => l[0] === r?.level); if (!r || !confirm(`Approve ${P(r.player_id).name} as ${L[1]}?\n\nTheir rating starts at ${L[3].toFixed(2)} from now on. Past games don’t change.`)) return;
    const { error } = await sb.rpc('decide_level_request', { rid: +v, ok: true }); await loadAll(); render(false); if (error) return toast(error.message, true); play('success'); toast(`${P(r.player_id).name} is now ${L[1]}`, false); },
  lrNo: async v => { const r = (D.lreq || []).find(x => x.id === +v); if (!r || !confirm(`Decline ${P(r.player_id).name}’s request?`)) return;
    const { error } = await sb.rpc('decide_level_request', { rid: +v, ok: false }); await loadAll(); render(false); if (error) return toast(error.message, true); toast('Request declined', false); },
  plvlPick: async v => {
    const x = P(U.sheet.id), L = LEVELS.find(l => l[0] === v), st = ratings(), g = st[x.id]?.g || 0;
    if (!confirm(g ? `Set ${x.name} to ${L[1]}?\n\nTheir rating restarts at ${L[3].toFixed(2)} from now on. Past games and standings stay as they are.` : `Set ${x.name} to ${L[1]}?`)) return;
    const upd = g ? { rating_set: L[3], rating_set_at: new Date().toISOString() } : { rating0: L[3], rating_set: null, rating_set_at: null };
    const { error } = await sb.from('players').update(upd).eq('id', x.id); if (error) return toast(error.message, true);
    await loadAll(); play('tick'); toast(`${x.name} is now ${L[1]}`, false); openSheet({ k: 'members' }); update(false);
  },
  signOut: async () => { try { localStorage.removeItem(CKEY()); } catch (e) {} await sb.auth.signOut(); location.reload(); },
  // stories
  story: v => showStory(+v, deck()),
  smpAwards: () => { const L = sampleDeck(); L.length ? showStory(0, L) : toast('Needs at least 4 members', true); },
  myCard: () => showStory(0, [{ k: 'member', label: 'Member card', who: D.me.name, ids: [D.me.id], session: null }]),
  spiritOpen: v => { const x = [...(D.open || []), ...(D.closed || [])].find(y => y.id === v), sp = x && x.state && x.state.spirit; openSheet({ k: 'spirit', sid: v, pick: sp ? sp.id : null, why: sp ? sp.why : '', had: !!sp }); },
  monthOpen: v => { const L = monthDeck(v); if (L.length) showStory(0, L); },
  msOpen: v => showStory(+v, myCards()),
  spiritPick: v => { U.sheet.pick = v; sheetRerender(); },
  spiritWhy: v => { U.sheet.why = v; sheetRerender(); },
  spiritSave: async () => {
    const sid = U.sheet.sid, pick = U.sheet.pick, why = ($('#spWhy') && $('#spWhy').value.trim()) || U.sheet.why || 'Picked by the club';
    if (!pick) return toast('Pick a player first', false);
    const x = [...(D.open || []), ...(D.closed || [])].find(y => y.id === sid);
    const ok = await mutateRemote(st => { st.spirit = { id: pick, why: why.slice(0, 60) }; }, sid); if (!ok) return;
    if (x) x.state = { ...(x.state || {}), spirit: { id: pick, why: why.slice(0, 60) } };
    play('tick'); toast(`Club Favourite goes to ${P(pick).name}`, false); closeSheet(); update(false);
  },
  spiritClear: async () => {
    const sid = U.sheet.sid, x = [...(D.open || []), ...(D.closed || [])].find(y => y.id === sid);
    const ok = await mutateRemote(st => { delete st.spirit; }, sid); if (!ok) return;
    if (x && x.state) { const st = { ...x.state }; delete st.spirit; x.state = st; }
    toast('Club Favourite removed', false); closeSheet(); update(false);
  },
  storyNav: v => navStory(+v),
  storyVar: (v, b) => { SV = v; salReset(); const sv = b.closest('.svar'); sv.dataset.v = v; sv.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v)); drawStory('tweak'); },
  storyAcc: (v, b) => { SAC = v; salReset(); b.parentElement.querySelectorAll(':scope > button').forEach(x => x.setAttribute('aria-pressed', x === b)); drawStory('tweak'); },
  storySize: (v, b) => { SR = v; salReset(); const sv = b.closest('.svar'); sv.dataset.v = v === '916' ? 'light' : 'dark'; sv.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === v)); drawStory('tweak'); },
  storyX: () => { $('#story').innerHTML = ''; },
  storyClose: (v, b, e) => { if (e.target === b) $('#story').innerHTML = ''; },
  share: (v, b) => saveCard(b),
  saveAll: (v, b) => saveAll(b),
  invite: v => {
    const d = inviteData(v); if (!d) return toast('Couldn’t find that open play', true);
    // the full-photo poster needs a venue photo
    showStory(0, [['date', 'Invite'], ['photo', 'Invite photo'], ['head', 'Invite headline'], ['pass', 'Invite pass']].filter(x => d.photo || x[0] !== 'photo').map(([style, label]) => ({ k: 'poster', style, d, label, who: d.title })));
  },
  invShare: (v, b) => { const d = CUR[+($('.story-wrap')?.dataset.i || 0)]?.d; if (d) saveCard(b, `${d.title}, ${d.day} ${d.date}${d.time ? ', ' + d.time : ''}. ${d.open ? d.open + '. ' : ''}${d.cta}: ${location.origin}`); },
  // login
  google: async () => { const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } }); if (error) toast(error.message); },
  emailLink: async (v, b) => {
    const em = ($('#email')?.value || '').trim(); if (!/^\S+@\S+\.\S+$/.test(em)) return toast('Enter a valid email');
    b.classList.add('loading');
    const { error } = await sb.auth.signInWithOtp({ email: em, options: { emailRedirectTo: location.origin } });
    b.classList.remove('loading');
    if (error) return toast(error.message);
    U.email = em;
    $('#codeBox').hidden = false; $('#code').focus();
    $('#loginMsg').textContent = `We sent a 6-digit code to ${em}. Type it here, or open the link in the email.`;
  },
  verifyCode: async (v, b) => {
    const t = ($('#code')?.value || '').replace(/\D/g, '');
    if (t.length < 6) return toast('Enter the 6-digit code from the email');
    b.classList.add('loading');
    const { error } = await sb.auth.verifyOtp({ email: U.email, token: t, type: 'email' });
    b.classList.remove('loading');
    if (error) return toast(error.message.includes('expired') || error.message.includes('invalid') ? 'That code didn’t work. Check it or send a new one.' : error.message);
  }
};

document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.tap,.btn,.pill'); if (!b || RM) return;
  const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2, sp = document.createElement('span');
  sp.className = 'rip'; sp.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
  if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
  b.style.overflow = 'hidden'; b.append(sp); setTimeout(() => sp.remove(), 650);
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b || U.busy && b.dataset.a !== 'close') return;
  const fn = act[b.dataset.a]; if (!fn) return;

  // Any button whose action takes a moment shows a spinner, so taps never feel ignored
  const spin = b.classList.contains('btn') && !['close', 'scrim', 'cropCancel'].includes(b.dataset.a) ? setTimeout(() => { if (b.isConnected) b.classList.add('loading', 'auto'); }, 120) : 0;
  U.busy = true; try { await fn(b.dataset.v, b, e); } catch (x) { console.error(x); toast('Something went wrong'); } finally { U.busy = false; clearTimeout(spin); if (b.classList.contains('auto')) b.classList.remove('loading', 'auto'); }
});
document.addEventListener('input', e => {
  if (e.target.dataset.c === 'grow') { const t = e.target; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, innerHeight * .5) + 'px'; const c = document.getElementById(t.id + 'c'); if (c) c.textContent = `${t.value.length} / ${t.maxLength}`; }
  if (e.target.dataset.c === 'acGq') { U.sheet.gq = e.target.value; clearTimeout(U.gqT); U.gqT = setTimeout(() => acGifs(U.sheet.gq.trim()), 350); return; }
  if (e.target.dataset.c === 'lockQ') { U.sheet.q = e.target.value; const v = e.target.value; sheetRerender(); const i = $('[data-c=lockQ]'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } return; }
  if (e.target.dataset.c === 'nslotQ') { U.sheet.q = e.target.value; const v = e.target.value; sheetRerender(); const i = $('[data-c=nslotQ]'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } return; }
  if (e.target.dataset.c === 'cslotQ') { U.sheet.q = e.target.value; const v = e.target.value; sheetRerender(); const i = $('[data-c=cslotQ]'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } return; }
  if (e.target.dataset.c === 'svq') { U.sheet.q = e.target.value; const t = document.createElement('div'); t.innerHTML = sessViewHTML(); const n = t.querySelector('#svList'), l = $('#svList'); if (n && l) l.innerHTML = n.innerHTML; return; }
  if (e.target.dataset.c === 'lgq') { U.sheet.lq = e.target.value; const l = $('#lgL'); if (l) l.innerHTML = linkRows(U.sheet.id); }
  if (e.target.dataset.c === 'msearch') { U.mq = e.target.value; const l = $('#mList'); if (l) l.innerHTML = memberRows(); }
  if (e.target.dataset.c === 'evPq') { U.sheet.pq = e.target.value; const l = $('#evPl'); if (l) l.innerHTML = partnerList(); return; }
  if (e.target.dataset.c === 'evPn') { U.sheet.pname = e.target.value; return; }
  if (e.target.dataset.c === 'poName') { const i = +e.target.dataset.i; U.sheet.items[i].name = e.target.value.slice(0, 14); const card = e.target.closest('.poitem'); let pv = card.querySelector('.jprev'); if (!e.target.value) { pv?.remove(); return; } if (!pv) { pv = document.createElement('div'); pv.className = 'jprev'; pv.innerHTML = '<span></span>'; card.append(pv); } pv.firstChild.textContent = e.target.value.toUpperCase(); return; }
  if (e.target.dataset.c === 'rsearch') { U.rq = e.target.value; const x = sessById(U.sheet?.sid); const l = $('#rAdd'); if (l && x) { const q = U.rq.toLowerCase(); const ids = x.state.checked || []; l.innerHTML = ciRows(ids, q, 'rosAdd'); } return; }
  if (e.target.dataset.c === 'search') { U.q = e.target.value; const l = $('#ciList'); if (l && live()) l.innerHTML = checkinList(); }
});
document.addEventListener('change', async e => {
  const c = e.target.dataset.c;
  if (c === 'cname') { const i = +e.target.dataset.i, v = e.target.value.trim().slice(0, 24); if ((D.session.state.cnames?.[i] || '') === v) return; if (await mutate(s => { s.cnames = s.cnames || []; while (s.cnames.length <= i) s.cnames.push(''); s.cnames[i] = v; })) toast(v ? `Renamed to ${v}` : 'Name reset', false); return; }
  if (c === 'name') { const v = e.target.value.trim().slice(0, 24); if (!v) return; const { error } = await sb.from('players').update({ name: v }).eq('id', D.me.id); if (error) return toast(error.message); await loadAll(); toast('Name saved'); render(false); }
  if (c === 'dupr') { const { error } = await sb.from('players').update({ dupr_id: e.target.value.trim().slice(0, 12) || null }).eq('id', D.me.id); if (!error) toast('DUPR ID saved'); }
  if (c === 'photo') { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) await openCrop(f); }
  if (c === 'ig') {
    const v = e.target.value.trim().replace(/^@+/, '').replace(/[^A-Za-z0-9._]/g, '').slice(0, 30);
    const { error } = await sb.from('players').update({ instagram: v || null }).eq('id', D.me.id);
    if (error) return toast(error.message, true);
    e.target.value = v ? '@' + v : ''; await loadAll(); toast(v ? 'Instagram saved' : 'Instagram removed');
  }
  if (c === 'groupPhoto') { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; U.groupOrig = f; await cropGroup(); }
  if (c === 'proof') {
    const f = e.target.files && e.target.files[0]; if (!f || !['mpay', 'po', 'ev'].includes(U.sheet?.k)) return;
    U.sheet.file = f; U.sheet.prev = URL.createObjectURL(f); U.sheet.ref = $('#mRef')?.value || '';
    const pk = $('#mPick'); if (pk) { pk.querySelectorAll(':scope > :not(input)').forEach(x => x.remove()); const im = document.createElement('img'); im.alt = 'Receipt'; im.src = U.sheet.prev; pk.prepend(im); }
  }
  if (c === 'poImg' || c === 'poChart') {
    let fs = [...(e.target.files || [])]; e.target.value = ''; if (!fs.length || U.sheet?.k !== 'poNew') return; poDraft();
    if (c === 'poImg') { const room = 5 - U.sheet.imgs.length; if (fs.length > room) toast(`Only ${room} more photo${room === 1 ? '' : 's'} fit (5 max)`, false); fs = fs.slice(0, room); } else fs = fs.slice(0, 1);
    toast(fs.length > 1 ? `Uploading ${fs.length} photos…` : 'Uploading photo…', false);
    try {
      for (const f of fs) { const url = await uploadPhoto(f, `${D.user.id}/po-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`, 1600); poDraft(); if (c === 'poImg') U.sheet.imgs.push(url); else U.sheet.chart = url; if (U.sheet?.k === 'poNew') sheetRerender(); }
      toast(fs.length > 1 ? 'Photos added' : 'Photo added', false);
    } catch (x) { toast('Couldn’t upload: ' + (x.message || x), true); }
  }
  if (c === 'qrUp') {
    const f = e.target.files && e.target.files[0], m = e.target.dataset.m; e.target.value = ''; if (!f) return;
    toast('Uploading QR…', false);
    try {
      const url = await uploadPhoto(f, `${D.user.id}/club-qr-${m}.jpg`, 1400);
      const { error } = await sb.from('club_settings').upsert({ key: 'qr_' + m, value: url });
      if (error) throw error;
      await loadAll(); render(false); toast(payName(m) + ' QR saved', false);
    } catch (x) { toast('Couldn’t save the QR: ' + (x.message || x), true); }
  }
  if (c === 'locPhoto') {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    await openLocCrop(f, blob => { const s = U.sheet?.loc; if (!s) return; locKeep(); if (s.prev) URL.revokeObjectURL(s.prev); s.blob = blob; s.prev = URL.createObjectURL(blob); locRefresh(); });
  }
  if (c === 'acFile') {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f || U.sheet?.k !== 'ann') return;
    const isVid = f.type.startsWith('video/'), isImg = f.type.startsWith('image/');
    if (!isVid && !isImg) return toast('Only photos and videos can be added', true);
    if (isVid && f.size > 50 * 1024 * 1024) return toast('Video is too big. Keep it under 50 MB (about 1 minute).', true);
    const ta = $('#acTxt'); if (ta) U.sheet.draft = ta.value; U.sheet.sending = true; U.sheet.panel = null; sheetRerender();
    try {
      let blob = f, ext = (f.name.split('.').pop() || (isVid ? 'mp4' : 'jpg')).toLowerCase().replace(/[^a-z0-9]/g, '');
      if (isImg && f.type !== 'image/gif') { const u = URL.createObjectURL(f), im = new Image(); await new Promise(r => { im.onload = r; im.onerror = r; im.src = u; }); const k = Math.min(1, 1600 / Math.max(im.width || 1, im.height || 1)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .85)); ext = 'jpg'; }
      const path = `${D.user.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await sb.storage.from('comments').upload(path, blob, { contentType: isImg && ext === 'jpg' ? 'image/jpeg' : f.type });
      if (error) { toast('Upload failed: ' + error.message, true); return; }
      U.sheet.sending = false; await acPost({ kind: isVid ? 'video' : 'image', media_path: path });
    } finally { if (U.sheet) { U.sheet.sending = false; if (U.sheet.k === 'ann') sheetRerender(); } }
  }
  if (c === 'locEditPhoto') {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    await openLocCrop(f, blob => { const o = U.sheet; if (o?.k !== 'locEdit') return; if (o.prev) URL.revokeObjectURL(o.prev); o.blob = blob; o.prev = URL.createObjectURL(blob); const el = $('#lePh'); if (el) el.innerHTML = locEditPh(); });
  }
  if (c === 'locSetPhoto') {
    const f = e.target.files && e.target.files[0], id = +e.target.dataset.m; e.target.value = ''; if (!f) return;
    await openLocCrop(f, async blob => {
      toast('Uploading location photo…', false);
      try {
        const url = await uploadPhoto(blob, `${D.user.id}/loc-${id}-${Date.now()}.jpg`, 1600);
        const { error } = await sb.from('locations').update({ photo: url }).eq('id', id); if (error) throw error;
        await loadAll(); locRefresh(); update(false); toast('Location photo saved', false);
      } catch (x) { toast('Couldn’t save the photo: ' + (x.message || x), true); }
    });
  }
  if (c === 'courtPhoto') {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    toast('Uploading court photo…');
    try {
      const url = await uploadPhoto(f, `${D.user.id}/club-court.jpg`);
      const { error } = await sb.from('club_settings').upsert({ key: 'court_photo', value: url });
      if (error) throw error;
      await loadAll(); toast('Court photo saved'); render(false);
    } catch (x) { toast('Couldn’t save the photo: ' + (x.message || x), true); }
  }
});
// Pre-order photo carousel: keep the dots in step with the swipe
document.addEventListener('scroll', e => {
  const g = e.target; if (!g || g.id !== 'poGal') return;
  const i = Math.round(g.scrollLeft / Math.max(1, g.clientWidth));
  document.querySelectorAll('#poDots i').forEach((d, k) => d.classList.toggle('on', k === i));
}, { capture: true, passive: true });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if ($('#cropov')) { cropClose(); return; } if ($('#story').innerHTML) { $('#story').innerHTML = ''; return; } if (U.sheet) closeSheet(); }
  if (e.key === 'Enter' && U.sheet?.k === 'win') act.saveScore();
});

// ---------- refresh: pull down, and when the app comes back ----------
const STANDALONE = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
// Android / Chrome: keep the install prompt so the profile can offer an "Install app" button
let INSTALL = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); INSTALL = e; if (U.tab === 'me' && !U.sheet) update(false); });
addEventListener('appinstalled', () => { INSTALL = null; toast('Installed! Open Inside Out from your home screen', false); if (U.tab === 'me') update(false); });
async function newVersion() {
  try {
    const t = await (await fetch('/?v=' + Date.now(), { cache: 'no-store' })).text();
    const m = t.match(/assets\/index-[\w-]+\.js/), cur = [...document.scripts].map(x => x.src).find(x => x.includes('/assets/index-'));
    return !!(m && cur && !cur.includes(m[0]));
  } catch (e) { return false; }
}
async function refreshAll(showToast) {
  if (await newVersion()) { location.reload(); return; }
  if (!U.booted) return;
  try { await loadAll(); if (chat) await chat.loadList(); if (!U.sheet) render(false); if (showToast) { toast('Up to date', false); play('refresh'); } } catch (e) { toast('Couldn’t refresh. Check your connection.', true); }
}
(() => {
  const ind = document.createElement('div'); ind.className = 'ptr'; ind.innerHTML = `<svg class="pa" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg><svg class="ps" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="12" cy="12" r="8" opacity=".2"/><path d="M12 4a8 8 0 0 1 8 8"/></svg>`;
  document.body.append(ind);
  let y0 = null, pull = 0, busy = false;
  const EASE = 'cubic-bezier(.2,.8,.2,1)';
  const content = (off, anim) => { [$('#view'), document.querySelector('header')].forEach(el => { if (!el) return; el.style.transition = anim ? `transform .35s ${EASE}` : 'none'; el.style.transform = off ? `translateY(${off}px)` : ''; }); };
  const set = (p, anim) => {
    const off = p <= 0 ? 0 : 90 * (1 - Math.exp(-p / 90)) * 1.1; // rubber-band: resists more the further you pull
    content(off, anim);
    ind.style.transition = anim ? `transform .35s ${EASE}, opacity .25s` : 'none';
    ind.style.transform = `translate(-50%, ${Math.min(off, 62) - 50}px)`; ind.style.opacity = Math.min(1, p / 50);
    if (!anim && (p >= 70) !== ind.classList.contains('ready')) { if (p >= 70) play('tick'); try { navigator.vibrate && navigator.vibrate(8); } catch (e) { } } ind.classList.toggle('ready', p >= 70);
    ind.style.setProperty('--pr', Math.min(1, p / 70));
  };
  addEventListener('touchstart', e => { if (busy || scrollY > 0 || U.sheet || $('#story')?.innerHTML || $('#chatv') || !U.booted) { y0 = null; return; } y0 = e.touches[0].clientY; pull = 0; }, { passive: true });
  addEventListener('touchmove', e => {
    if (y0 == null) return; const dy = e.touches[0].clientY - y0;
    if (dy <= 0 || scrollY > 0) { pull = 0; set(0); return; }
    pull = dy * 0.6; set(pull); if (STANDALONE && e.cancelable) e.preventDefault();
  }, { passive: false });
  addEventListener('touchend', async () => {
    if (y0 == null) return; y0 = null;
    if (pull < 70) { set(0, true); return; }
    // let go: the page springs straight back (no gap), the spinner stays in place and turns until the refresh is done
    busy = true; content(0, true); ind.classList.remove('ready'); ind.classList.add('spin');
    ind.style.transition = `transform .35s ${EASE}, opacity .25s`; ind.style.transform = 'translate(-50%, 6px)'; ind.style.opacity = 1;
    await Promise.all([refreshAll(true), new Promise(r => setTimeout(r, 600))]);
    ind.style.transform = 'translate(-50%, 6px) scale(.6)'; ind.style.opacity = 0;
    setTimeout(() => { ind.classList.remove('spin'); ind.style.transition = 'none'; ind.style.transform = 'translate(-50%,-50px)'; busy = false; }, 260);
  });
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (Date.now() - hiddenAt > 20000 && !U.sheet && !(document.activeElement && document.activeElement.matches('input,textarea'))) refreshAll(false);
  });
})();

// Track the visible area so sheets and chat sit above the keyboard
(() => {
  const vv = window.visualViewport; if (!vv) return;
  const r = document.documentElement;
  // Only follow the visible area while the keyboard is up; otherwise page bounce would drag the chat around
  const upd = () => {
    const kb = innerHeight - vv.height > 120;
    r.classList.toggle('kb', kb);
    if (kb) { r.style.setProperty('--vvh', vv.height + 'px'); r.style.setProperty('--vvt', vv.offsetTop + 'px'); }
    else { r.style.removeProperty('--vvh'); r.style.removeProperty('--vvt'); }
  };
  // React only when the keyboard opens or closes (resize), not while scrolling, so nothing moves the wrong way
  vv.addEventListener('resize', upd); upd();
  document.addEventListener('focusin', e => {
    const f = e.target; if (!f.matches || !f.matches('input,textarea') || !f.closest('.sheet')) return;
    setTimeout(() => { upd(); f.scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' }); }, 350);
  });
})();

// ---------- boot ----------
function loginScreen(msg) {
  $('#root').innerHTML = `<div class="login"><div class="box">
   <span class="mk m-badge bdg" role="img" aria-label="Inside Out badge"></span><span class="mk m-word wm" role="img" aria-label="Inside Out Pickle Club"></span>
   <h1 class="title" style="margin:0">Welcome to <span style="white-space:nowrap">the <span class="ser">club</span></span></h1>
   <p>Sign in with your email to play, chat and keep up with the club.</p>
   <input id="email" type="email" inputmode="email" autocomplete="email" placeholder="you@email.com">
   <button class="btn tap" data-a="emailLink">Email me a sign-in code</button>
   <div id="codeBox" hidden style="width:100%;display:grid;gap:10px"><input id="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="6-digit code" style="text-align:center;font-size:22px;letter-spacing:.3em"><button class="btn tap" data-a="verifyCode">Sign in</button></div>
   ${import.meta.env.VITE_GOOGLE === '1' ? '<span class="or">or</span><button class="btn ghost tap" data-a="google">Continue with Google</button>' : ''}
   <p id="loginMsg" style="min-height:20px">${esc(msg || '')}</p></div></div>`;
}
function openFromUrl(u) {
  try {
    const op = new URL(u, location.origin).searchParams.get('open');
    if (op) { window.history.replaceState(null, '', '/'); (D.notifs || []).filter(n => n.link === op && !n.read_at).forEach(n => { n.read_at = new Date().toISOString(); sb.from('notifications').update({ read_at: n.read_at }).eq('id', n.id).then(() => {}); }); nBadge(); return openLink(op); }
    const cid = new URL(u, location.origin).searchParams.get('chat'); if (!cid || !chat) return;
    window.history.replaceState(null, '', '/');
    if (chat.isOpen()) chat.close();
    setTimeout(() => { if (U.tab !== 'chat') { U.tab = 'chat'; render(false); } chat.open(cid); }, chat.isOpen() ? 350 : 0);
  } catch (e) { }
}
async function boot(session) {
  if (!session) { U.booted = false; return loginScreen(); }
  D.user = session.user;
  if (!U.booted) { shell(); $('#view').innerHTML = `<div class="sk" style="height:40px;width:55%;margin:10px 0 22px"></div><div class="sk" style="height:200px;border-radius:28px"></div><div class="grid2"><div class="sk" style="height:104px"></div><div class="sk" style="height:104px"></div></div>`; }
  // Show what we had last time right away, then refresh quietly
  const cached = !U.booted && readCache();
  if (cached) { try { applyData(cached); if (D.me) { startUI(); loadAll().then(() => { if (!U.sheet) render(false); else update(false); }).catch(() => {}); return; } } catch (e) { } }
  try {
    await loadAll();
    if (!D.me) { await new Promise(r => setTimeout(r, 1200)); await loadAll(); }
    if (!D.me) throw new Error('Your player profile wasn’t created. Check the database setup.');
  } catch (x) { $('#view').innerHTML = `<div class="empty glass"><b>Couldn’t load the club data.</b><br>${esc(x.message || x)}</div>`; return; }
  if (!U.booted) startUI(); else render(false);
}
function startUI() {
  {
    U.booted = true; render(true);
    const ch = sb.channel('club');
    ['sessions', 'games', 'announcements', 'announcement_comments', 'announcement_hearts', 'events', 'players', 'payments', 'pay_claims', 'orders', 'preorders'].forEach(t => ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, scheduleReload));
    ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'calls' }, ({ new: c }) => {
      if (!D.me || !(c.player_ids || []).includes(D.me.id)) return;
      play('success'); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (_) {}
      callBanner(c.title, c.body);
    });
    ch.on('postgres_changes', { event: '*', schema: 'public', table: 'level_requests' }, async () => { const { data } = await sb.from('level_requests').select('*').order('created_at', { ascending: false }).limit(60); D.lreq = data || []; if (!U.sheet && (U.tab === 'home' || U.tab === 'me')) render(false); });
    ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${D.user.id}` }, ({ new: n }) => {
      if (!D.notifs || D.notifs.some(x => x.id === n.id)) return; D.notifs.unshift(n); nBadge(); play('ping');
      const b = $('#bell'); if (b) { b.classList.remove('jingle'); void b.offsetWidth; b.classList.add('jingle'); clearTimeout(b._jt); b._jt = setTimeout(() => b.classList.remove('jingle'), 2000); }
      if (U.sheet?.k === 'inbox') sheetRerender();
    });
    ch.subscribe();
    chat = createChat({ sb, D, U, P, av, esc, toast, $, RM, ic, I, render, openCrop });
    chat.subscribe(); chat.loadList().then(() => { if (U.tab === 'chat') render(false); openFromUrl(START_URL); }).catch(() => openFromUrl(START_URL));
    registerSW().then(() => syncPush(sb)); pushIsOn().then(on => { U.pushOn = on; });
    navigator.serviceWorker?.addEventListener('message', e => { if (e.data && e.data.type === 'open') openFromUrl(e.data.url); });
  }
}
if (!sb) {
  $('#root').innerHTML = `<div class="login"><div class="box"><h1 class="title">Setup needed</h1><p>Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel’s environment variables, then redeploy.</p></div></div>`;
} else {
  sb.auth.getSession().then(({ data }) => boot(data.session));
  sb.auth.onAuthStateChange((ev, session) => { if (ev === 'SIGNED_IN' && !U.booted) boot(session); if (ev === 'SIGNED_OUT') loginScreen(); });
}
