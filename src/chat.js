// Chat: General, Admins and direct messages, with stickers, GIFs, photos and videos.
import { STICKERS, STICKER_IDS } from './stickers.js';
import { play, playSticker } from './sfx.js';
import { pushState, enablePush } from './push.js';

export function createChat(ctx) {
  const { sb, D, U, P, av, esc, toast, $, RM } = ctx;
  const GIPHY = import.meta.env.VITE_GIPHY_KEY || '';
  const C = { list: [], open: null, msgs: [], hides: new Set(), urls: {}, more: false, panel: null, sending: 0, ment: [], rx: {} };
  const RX = ['❤️', '😂', '😮', '😢', '😡', '👍'];
  // chat themes: my bubbles + a background tint. null = follow the app's color
  const THEMES = [[null, 'Default', 'var(--acc)'], ['club', 'Club', 'linear-gradient(135deg,#0b5a3a,#c8e62b)'], ['pink', 'Pink', 'linear-gradient(135deg,#e0306e,#ff8fb8)'], ['ocean', 'Ocean', 'linear-gradient(135deg,#1167b1,#5cc8ff)'], ['purple', 'Purple', 'linear-gradient(135deg,#5b33b0,#b89bff)'], ['sunset', 'Sunset', 'linear-gradient(135deg,#ff6a3d,#ffb347)'], ['mint', 'Mint', 'linear-gradient(135deg,#0f9b8e,#7ee8c6)'], ['berry', 'Berry', 'linear-gradient(135deg,#7b1fa2,#ff4f8b)'], ['black', 'Black', 'linear-gradient(135deg,#0d0d0d,#5a5a5a)']];
  const themeName = t => (THEMES.find(x => x[0] === (t === 'default' ? null : t)) || THEMES[0])[1];
  const canTheme = c => c.kind === 'dm' || D.admin;
  const uidName = uid => { const p = D.players.find(x => x.user_id === uid); return p ? p.name : 'Member'; };
  const uidPlayer = uid => D.players.find(x => x.user_id === uid);
  const avU = (uid, sz) => { const p = uidPlayer(uid); return p ? av(p.id, sz) : `<span class="av" style="width:${sz}px;height:${sz}px;background:#0b5136">?</span>`; };
  const TZ = 'Asia/Manila', ymdM = v => new Date(v).toLocaleDateString('en-CA', { timeZone: TZ });
  const fmtT = d => new Date(d).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
  const dayLabel = d => { const k = ymdM(d); return k === ymdM(Date.now()) ? 'Today' : k === ymdM(Date.now() - 864e5) ? 'Yesterday' : new Date(d).toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', timeZone: TZ }); };
  const title = c => c.kind === 'general' ? 'General' : c.kind === 'admins' ? 'Admins' : uidName(c.other);
  const preview = c => {
    if (!c.last_at) return c.kind === 'general' ? 'Say hi to the club 👋' : c.kind === 'admins' ? 'Admins only' : 'No messages yet';
    const who = c.last_sender === D.user.id ? 'You: ' : c.kind !== 'dm' ? uidName(c.last_sender).split(' ')[0] + ': ' : '';
    if (c.last_kind === 'theme') return `🎨 ${c.last_sender === D.user.id ? 'You' : uidName(c.last_sender).split(' ')[0]} changed the theme`;
    if (c.last_kind === 'joined') return c.last_sender === D.user.id ? '🎉 You joined the club' : `🎉 ${uidName(c.last_sender).split(' ')[0]} just joined`;
    if (c.last_deleted) return who + 'Message deleted';
    return who + ({ sticker: 'Sticker', gif: 'GIF', image: '📷 Photo', video: '🎬 Video' }[c.last_kind] || (c.last_body || ''));
  };
  const groupIcon = (c, sz) => c.photo_url
    ? `<span class="av chico" style="width:${sz}px;height:${sz}px;background:url('${esc(c.photo_url)}') center/cover"></span>`
    : `<span class="av chico${c.kind === 'admins' ? ' adm' : ''}" style="width:${sz}px;height:${sz}px">${ctx.ic(c.kind === 'general' ? ctx.I.users : ctx.I.bolt)}</span>`;
  const unreadTotal = () => C.list.reduce((a, c) => a + (c.muted && !c.mentioned ? 0 : (c.unread || 0)), 0);
  function notifBanner() {
    const s = pushState();
    if (s === 'granted' || s === 'denied' || s === 'unsupported') return '';
    try { if (localStorage.getItem('iopc-nb') === 'x') return ''; } catch (e) { }
    return s === 'install'
      ? `<div class="nbn glass"><b>Get chat notifications</b><span>On iPhone, add the app to your Home Screen first: tap Share, then “Add to Home Screen”. Open it from there and turn notifications on.</span><button class="tap nbx" data-ca="nbx" aria-label="Dismiss">✕</button></div>`
      : `<div class="nbn glass"><b>Get chat notifications</b><span>Know when someone messages or @mentions you.</span><button class="btn sm tap" data-ca="pushOn">Turn on</button><button class="tap nbx" data-ca="nbx" aria-label="Dismiss">✕</button></div>`;
  }

  async function loadList() {
    const [{ data, error }, th] = await Promise.all([sb.rpc('chat_overview'), sb.from('conversations').select('id,theme')]);
    if (!error) C.list = data || [];
    const tm = Object.fromEntries((th.data || []).map(r => [r.id, r.theme]));
    C.list.forEach(c => { c.theme = tm[c.id] || null; });
    badge();
  }
  function badge() {
    const b = document.querySelector('nav.tabs button[data-v=chat]'); if (!b) return;
    let d = b.querySelector('.nb'); const n = unreadTotal();
    if (!n) { d && d.remove(); return; }
    if (!d) { d = document.createElement('span'); d.className = 'nb'; b.append(d); }
    d.textContent = n > 99 ? '99+' : n;
  }

  // ---------- list screen ----------
  function listHTML() {
    const icn = c => groupIcon(c, 48);
    return `<h1 class="title">Club <span class="ser">Chat</span></h1>
    <p class="sub">General for everyone${D.admin ? ', Admins for the team' : ''}, and direct messages</p>
    <button class="btn wide tap" data-ca="newDm" style="margin-bottom:14px">${ctx.ic(ctx.I.plus).replace('<svg', '<svg width="18" height="18"')} New message</button>
    ${notifBanner()}
    <div class="list">${C.list.map(c => `<button class="item glass tap chrow" data-ca="open" data-v="${c.id}">${c.kind === 'dm' ? avU(c.other, 48) : icn(c)}
      <span class="tx"><b>${esc(title(c))}${c.muted ? `<svg class="mut" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 8a6 6 0 0 1 10.5-4M18 10v4l2 3H7M3 3l18 18M10 20a2 2 0 0 0 4 0"/></svg>` : ''}</b><span>${esc(preview(c))}</span></span>
      <span class="chmeta">${c.last_at ? `<small>${dayLabel(c.last_at) === 'Today' ? fmtT(c.last_at) : dayLabel(c.last_at)}</small>` : ''}${c.unread ? `<em class="${c.muted && !c.mentioned ? 'mu' : ''}">${c.mentioned ? '@ ' : ''}${c.unread > 99 ? '99+' : c.unread}</em>` : ''}</span></button>`).join('') || '<p class="sub">Loading…</p>'}</div>`;
  }

  // ---------- conversation ----------
  const subline = c => (c.muted ? '🔕 Muted · ' : '') + (c.kind === 'general' ? 'Everyone in the club' : c.kind === 'admins' ? 'Admins only' : 'Direct message');
  async function open(cid) {
    const c = C.list.find(x => x.id === cid) || (await loadList(), C.list.find(x => x.id === cid));
    if (!c) return toast('That chat isn’t available', true);
    $('#chatv')?.remove();
    C.open = c; C.msgs = []; C.more = false; C.panel = null; C.ment = [];
    document.querySelectorAll('.chrow').forEach(r => r.classList.toggle('on', r.dataset.v === cid));
    const wrap = document.createElement('div'); wrap.id = 'chatv'; wrap.className = 'chatv'; if (c.theme) wrap.dataset.ct = c.theme;
    wrap.innerHTML = `<div class="chd glass"><button class="tap chback" data-ca="close" aria-label="Back"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button>
      ${c.kind === 'dm' ? avU(c.other, 36) : D.admin ? `<label class="gpic tap" id="gpic" aria-label="Change group photo">${groupIcon(c, 36)}<span class="gcam"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg></span><input type="file" accept="image/*" hidden id="gfile"></label>` : `<span id="gpic">${groupIcon(c, 36)}</span>`}
      <div class="tx"><b>${esc(title(c))}</b><span id="chsub">${subline(c)}</span></div><button class="tap chmore" data-ca="menu" aria-label="Chat options"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button></div>
      <div class="mlist glass" id="mlist" hidden></div>
      <div class="cms" id="cms"><p class="sub" style="text-align:center">Loading…</p></div>
      <div class="cpanel" id="cpanel" hidden></div>
      <div class="cbar glass">
        <label class="cbtn tap" aria-label="Send a photo or video"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><input type="file" accept="image/*,video/*" hidden id="cfile"></label>
        <button class="cbtn tap" data-ca="panel" data-v="stickers" aria-label="Stickers"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></svg></button>
        ${GIPHY ? `<button class="cbtn tap gifb" data-ca="panel" data-v="gif" aria-label="GIFs">GIF</button>` : ''}
        <textarea id="ctext" rows="1" maxlength="2000" placeholder="Message"></textarea>
        <button class="csend tap" data-ca="send" aria-label="Send"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M3 20l18-8L3 4v6l12 2-12 2z"/></svg></button>
      </div>`;
    document.body.append(wrap); document.documentElement.classList.add('lock');
    const wide = matchMedia('(min-width: 760px)').matches;
    if (!RM) wrap.animate(wide ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: wide ? 200 : 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
    const ta = $('#ctext');
    ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; mentionPick(); });
    ta.addEventListener('click', mentionPick);
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); send(); } });
    $('#gfile')?.addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) ctx.openCrop(f, { cid: c.id }); });
    $('#cfile').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) sendFile(f); });
    await loadMsgs();
    markRead();
  }
  function close(now) {
    const w = $('#chatv'); C.open = null; document.documentElement.classList.remove('lock'); if (!w) return;
    if (now) { w.remove(); return; }
    const done = () => { w.remove(); loadList().then(() => { if (U.tab === 'chat') ctx.render(false); }); };
    if (RM) return done();
    w.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 300, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).onfinish = done;
  }
  async function loadMsgs(before) {
    const c = C.open; if (!c) return;
    let q = sb.from('messages').select('*').eq('conversation_id', c.id).order('created_at', { ascending: false }).limit(60);
    if (before) q = q.lt('created_at', before);
    if (c.cleared_at) q = q.gt('created_at', c.cleared_at);
    const [{ data, error }, h] = await Promise.all([q, C.hides.size ? { data: null } : sb.from('message_hides').select('message_id')]);
    if (h.data) h.data.forEach(r => C.hides.add(r.message_id));
    if (error) { $('#cms').innerHTML = `<p class="sub">Couldn’t load messages.</p>`; return; }
    const got = (data || []).reverse();
    C.more = (data || []).length === 60;
    C.msgs = before ? [...got, ...C.msgs] : got;
    await Promise.all([signUrls(), loadRx(got.map(m => m.id))]);
    paint(!before);
  }
  async function loadRx(ids) {
    if (!ids.length) return;
    const { data } = await sb.from('message_reactions').select('message_id,user_id,emoji').in('message_id', ids);
    ids.forEach(id => { C.rx[id] = []; });
    (data || []).forEach(r => (C.rx[r.message_id] = C.rx[r.message_id] || []).push(r));
  }
  function rxPill(m) {
    const L = (C.rx[m.id] || []); if (!L.length || m.deleted_for_all) return '';
    const kinds = [...new Set(L.map(r => r.emoji))].slice(0, 3).join(''), mine = L.some(r => r.user_id === D.user.id);
    return `<button class="rxp tap ${mine ? 'mine' : ''}" data-ca="rxWho" data-v="${m.id}" aria-label="See reactions">${kinds}${L.length > 1 ? `<b>${L.length}</b>` : ''}</button>`;
  }
  async function react(mid, emoji) {
    $('#cact')?.remove();
    const m = C.msgs.find(x => x.id === mid); if (!m || m.deleted_for_all) return;
    const L = C.rx[mid] = C.rx[mid] || [], cur = L.find(r => r.user_id === D.user.id);
    if (cur && cur.emoji === emoji) { C.rx[mid] = L.filter(r => r !== cur); paint(false); const { error } = await sb.from('message_reactions').delete().eq('message_id', mid).eq('user_id', D.user.id); if (error) toast(error.message, true); return; }
    if (cur) cur.emoji = emoji; else L.push({ message_id: mid, user_id: D.user.id, emoji });
    paint(false); play('heart');
    const { error } = await sb.from('message_reactions').upsert({ message_id: mid, user_id: D.user.id, emoji }, { onConflict: 'message_id,user_id' });
    if (error) toast(error.message, true);
  }
  function rxWho(mid) {
    const L = C.rx[mid] || []; if (!L.length) return;
    const el = document.createElement('div'); el.className = 'scrim'; el.id = 'cact';
    el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><h2>Reactions</h2><div class="list rxl">${L.map(r => `<div class="qrow"><span class="rxe">${r.emoji}</span>${avU(r.user_id, 30)}<div class="tx"><b>${r.user_id === D.user.id ? 'You' : esc(uidName(r.user_id))}</b>${r.user_id === D.user.id ? '<span>Tap your reaction to remove it</span>' : ''}</div>${r.user_id === D.user.id ? `<button class="btn sm ghost tap" data-ca="rx" data-v="${r.emoji}" data-m="${mid}">Remove</button>` : ''}</div>`).join('')}</div><button class="btn wide ghost tap" data-ca="actx">Close</button></div>`;
    el.addEventListener('click', e => { if (e.target === el) el.remove(); });
    document.body.append(el);
  }
  async function signUrls() {
    const need = C.msgs.filter(m => m.media_path && !C.urls[m.media_path]).map(m => m.media_path);
    if (!need.length) return;
    const { data } = await sb.storage.from('chat').createSignedUrls(need, 60 * 60 * 6);
    (data || []).forEach(r => { if (r.signedUrl) C.urls[r.path] = r.signedUrl; });
  }
  const mentionsMe = m => m.sender !== D.user.id && (m.mention_all || (m.mentions || []).includes(D.user.id));
  function hl(m) {
    let h = esc(m.body || '');
    const names = (m.mentions || []).map(u => [u, uidName(u)]).sort((a, b) => b[1].length - a[1].length);
    names.forEach(([u, n]) => { h = h.split(esc('@' + n)).join(`<span class="men${u === D.user.id ? ' me' : ''}">@${esc(n)}</span>`); });
    if (m.mention_all) h = h.replace(/@everyone\b/gi, '<span class="men me">@everyone</span>');
    return h;
  }
  // ---------- @mentions ----------
  function mentionCands() {
    const c = C.open; if (!c || c.kind === 'dm') return [];
    const ppl = D.players.filter(p => p.user_id && p.user_id !== D.user.id && (c.kind === 'general' || D.admins.includes(p.user_id)));
    return ppl.map(p => ({ uid: p.user_id, name: p.name, pid: p.id }));
  }
  function mentionPick() {
    const ta = $('#ctext'), box = $('#mlist'); if (!ta || !box) return;
    const before = ta.value.slice(0, ta.selectionStart), mm = before.match(/(^|\s)@([^\s@]{0,24})$/);
    if (!mm || !C.open || C.open.kind === 'dm') { box.hidden = true; return; }
    const q = mm[2].toLowerCase();
    const list = mentionCands().filter(p => p.name.toLowerCase().split(/\s+/).some(w => w.startsWith(q)) || p.name.toLowerCase().startsWith(q)).slice(0, 6);
    const all = D.admin && 'everyone'.startsWith(q);
    if (!list.length && !all) { box.hidden = true; return; }
    box.innerHTML = (all ? `<button class="tap mrow" data-ca="ment" data-v="*"><span class="av chico sm">@</span><span class="tx"><b>everyone</b><span>Notify everyone in this chat</span></span></button>` : '')
      + list.map(p => `<button class="tap mrow" data-ca="ment" data-v="${p.uid}">${av(p.pid, 32)}<span class="tx"><b>${esc(p.name)}</b></span></button>`).join('');
    box.hidden = false;
  }
  function insertMention(uid) {
    const ta = $('#ctext'), pos = ta.selectionStart, before = ta.value.slice(0, pos), after = ta.value.slice(pos);
    const name = uid === '*' ? 'everyone' : uidName(uid);
    const nb = before.replace(/@([^\s@]{0,24})$/, '@' + name + ' ');
    ta.value = nb + after; ta.focus(); ta.setSelectionRange(nb.length, nb.length);
    if (uid !== '*' && !C.ment.find(x => x.uid === uid)) C.ment.push({ uid, name });
    $('#mlist').hidden = true;
  }
  function bubble(m) {
    if (m.deleted_for_all) return `<div class="bub del"><i>This message was deleted</i></div>`;
    if (m.kind === 'sticker') return `<div class="stk tap" data-ca="stk" data-v="${esc(m.body)}">${STICKERS[m.body] || ''}</div>`;
    if (m.kind === 'gif') return `<div class="bub media"><img src="${esc(m.gif_url)}" alt="GIF" loading="lazy"></div>`;
    if (m.kind === 'image') return `<div class="bub media">${C.urls[m.media_path] ? `<img src="${esc(C.urls[m.media_path])}" alt="Photo" loading="lazy" data-ca="view" data-v="${m.id}">` : '<div class="mload">Photo</div>'}${m.body ? `<p>${esc(m.body)}</p>` : ''}</div>`;
    if (m.kind === 'video') return `<div class="bub media">${C.urls[m.media_path] ? `<video src="${esc(C.urls[m.media_path])}" controls playsinline preload="metadata"></video>` : '<div class="mload">Video</div>'}</div>`;
    return `<div class="bub${mentionsMe(m) ? ' atme' : ''}">${hl(m).replace(/\n/g, '<br>')}</div>`;
  }
  function paint(toBottom) {
    const box = $('#cms'); if (!box) return;
    const group = C.open.kind !== 'dm', mine = uid => uid === D.user.id;
    const ms = C.msgs.filter(m => !C.hides.has(m.id));
    let html = C.more ? `<button class="btn sm ghost tap lmore" data-ca="more">Load earlier messages</button>` : '';
    let lastDay = '', lastSender = null, lastT = 0;
    if (!ms.length) html += `<div class="cempty">${C.open.kind === 'general' ? 'This is the start of the club chat. Say hi! 👋' : 'No messages yet. Say hello!'}</div>`;
    ms.forEach(m => {
      const d = dayLabel(m.created_at), t = +new Date(m.created_at);
      if (d !== lastDay) { html += `<div class="cday"><span>${d}</span></div>`; lastDay = d; lastSender = null; }
      if (m.kind === 'theme') { html += `<div class="cjoin cthm" data-mid="${m.id}"><span>🎨 <b>${mine(m.sender) ? 'You' : esc(uidName(m.sender).split(' ')[0])}</b> changed the theme to <b>${esc(themeName(m.body))}</b></span></div>`; lastSender = null; return; }
      if (m.kind === 'joined') { html += `<div class="cjoin" data-mid="${m.id}">${avU(m.sender, 24)}<span>${mine(m.sender) ? '🎉 <b>You</b> joined Inside Out. Welcome!' : `🎉 <b>${esc(uidName(m.sender))}</b> just joined Inside Out. Say hi! 👋`}</span></div>`; lastSender = null; return; }
      const head = group && !mine(m.sender) && (m.sender !== lastSender || t - lastT > 5 * 60e3);
      html += `<div class="cm ${mine(m.sender) ? 'me' : 'them'}${head ? ' head' : ''}" data-mid="${m.id}">
        ${group && !mine(m.sender) ? `<div class="cav">${head ? avU(m.sender, 30) : ''}</div>` : ''}
        <div class="cbody">${head ? `<span class="cname">${esc(uidName(m.sender))}</span>` : ''}${bubble(m)}${rxPill(m)}<span class="ctime">${fmtT(m.created_at)}</span></div></div>`;
      lastSender = m.sender; lastT = t;
    });
    if (C.sending) html += `<div class="cm me"><div class="cbody"><div class="bub sending">Sending ${C.sending > 1 ? C.sending + ' files' : '…'}</div></div></div>`;
    const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    const prevH = box.scrollHeight;
    box.innerHTML = html;
    if (toBottom || atBottom) box.scrollTop = box.scrollHeight; else box.scrollTop += box.scrollHeight - prevH;
    box.querySelectorAll('.cm, .cjoin').forEach(el => bindPress(el));
  }
  function bindPress(el) {
    let t = null;
    const start = () => { t = setTimeout(() => { t = null; actions(+el.dataset.mid); try { navigator.vibrate && navigator.vibrate(12); } catch (e) { } }, 480); };
    const stop = () => { if (t) clearTimeout(t); t = null; };
    el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('touchend', stop); el.addEventListener('touchmove', stop, { passive: true });
    el.addEventListener('contextmenu', e => { e.preventDefault(); actions(+el.dataset.mid); });
    let lastTap = 0;
    el.addEventListener('touchend', e => { if (e.target.closest('button, a, video, [data-ca]')) return; const n = Date.now(); if (n - lastTap < 300) { lastTap = 0; react(+el.dataset.mid, '❤️'); } else lastTap = n; });
    el.addEventListener('dblclick', e => { if (e.target.closest('button, a, video, [data-ca]')) return; e.preventDefault(); react(+el.dataset.mid, '❤️'); });
  }
  let readT = null;
  function markRead() {
    clearTimeout(readT);
    readT = setTimeout(async () => {
      if (!C.open) return;
      await sb.from('conversation_reads').upsert({ conversation_id: C.open.id, user_id: D.user.id, last_read_at: new Date().toISOString() });
      const c = C.list.find(x => x.id === C.open?.id); if (c) c.unread = 0; badge();
    }, 300);
  }

  // ---------- sending ----------
  async function insert(row) {
    const { data, error } = await sb.from('messages').insert({ conversation_id: C.open.id, ...row }).select().single();
    if (error) { toast('Couldn’t send: ' + error.message, true); return null; }
    if (!C.msgs.find(m => m.id === data.id)) C.msgs.push(data);
    return data;
  }
  async function send() {
    const ta = $('#ctext'), t = ta.value.trim(); if (!t || !C.open) return;
    const mentions = C.ment.filter(x => t.includes('@' + x.name)).map(x => x.uid);
    const mention_all = D.admin && C.open.kind !== 'dm' && /(^|\s)@everyone\b/i.test(t);
    ta.value = ''; ta.style.height = 'auto'; C.ment = []; $('#mlist').hidden = true;
    play('send');
    if (await insert({ kind: 'text', body: t, mentions, mention_all })) { paint(true); markRead(); }
  }
  async function sendSticker(id) { togglePanel(null); playSticker(id); if (await insert({ kind: 'sticker', body: id })) { paint(true); markRead(); } }
  async function sendGif(url) { togglePanel(null); play('send'); if (await insert({ kind: 'gif', gif_url: url })) { paint(true); markRead(); } }
  async function sendFile(f) {
    const isVid = f.type.startsWith('video/'), isImg = f.type.startsWith('image/');
    if (!isVid && !isImg) return toast('Only photos and videos can be sent', true);
    if (isVid && f.size > 50 * 1024 * 1024) return toast('Video is too big. Keep it under 50 MB (about 1 minute).', true);
    C.sending++; paint(true);
    try {
      let blob = f, ext = (f.name.split('.').pop() || (isVid ? 'mp4' : 'jpg')).toLowerCase().replace(/[^a-z0-9]/g, '');
      if (isImg && f.type !== 'image/gif') { blob = await shrink(f); ext = 'jpg'; }
      const path = `${C.open.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await sb.storage.from('chat').upload(path, blob, { contentType: isImg && ext === 'jpg' ? 'image/jpeg' : f.type });
      if (error) { toast('Upload failed: ' + error.message, true); return; }
      const m = await insert({ kind: isVid ? 'video' : 'image', media_path: path });
      if (m) { await signUrls(); markRead(); }
    } finally { C.sending--; paint(true); }
  }
  async function shrink(f) {
    const u = URL.createObjectURL(f), im = new Image();
    await new Promise(r => { im.onload = r; im.onerror = r; im.src = u; });
    const k = Math.min(1, 1600 / Math.max(im.width || 1, im.height || 1)), cv = document.createElement('canvas');
    cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u);
    return await new Promise(r => cv.toBlob(r, 'image/jpeg', .85));
  }

  // ---------- panels: stickers & GIFs ----------
  function togglePanel(which) {
    const p = $('#cpanel'); if (!p) return;
    if (!which || C.panel === which) { C.panel = null; p.hidden = true; return; }
    C.panel = which; p.hidden = false;
    if (which === 'stickers') p.innerHTML = `<div class="stgrid">${STICKER_IDS.map(id => `<button class="tap" data-ca="sticker" data-v="${id}" aria-label="${id} sticker">${STICKERS[id]}</button>`).join('')}</div>`;
    else { p.innerHTML = `<input class="search" id="gq" type="search" placeholder="Search GIFs" autocomplete="off"><div class="gifgrid" id="gg"></div><small class="gpow">Powered by GIPHY</small>`; gifs(''); let t; $('#gq').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => gifs(e.target.value.trim()), 350); }); }
  }
  async function gifs(q) {
    const g = $('#gg'); if (!g) return; g.innerHTML = '<p class="sub">Loading…</p>';
    try {
      const u = q ? `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY}&q=${encodeURIComponent(q)}&limit=24&rating=pg-13` : `https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY}&limit=24&rating=pg-13`;
      const j = await (await fetch(u)).json();
      g.innerHTML = (j.data || []).map(x => `<button class="tap" data-ca="gif" data-v="${esc(x.images.fixed_height.url)}"><img src="${esc(x.images.fixed_width_small.url)}" alt="${esc(x.title || 'GIF')}" loading="lazy"></button>`).join('') || '<p class="sub">No GIFs found.</p>';
    } catch (e) { g.innerHTML = '<p class="sub">GIFs couldn’t load.</p>'; }
  }

  // ---------- message actions ----------
  function canDeleteAll(m) {
    if (m.deleted_for_all) return false;
    if (m.sender === D.user.id && Date.now() - new Date(m.created_at) < 48 * 3600e3) return true;
    return D.admin && C.open.kind !== 'dm';
  }
  function actions(mid) {
    const m = C.msgs.find(x => x.id === mid); if (!m) return;
    const opts = [];
    if (m.kind === 'text' && !m.deleted_for_all) opts.push(['copy', 'Copy text']);
    opts.push(['hide', 'Delete for me']);
    if (canDeleteAll(m)) opts.push(['all', 'Delete for everyone', true]);
    const L = document.createElement('div'); L.className = 'scrim'; L.id = 'cact';
    const myRx = (C.rx[mid] || []).find(r => r.user_id === D.user.id)?.emoji;
    L.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${m.deleted_for_all ? '' : `<div class="rxbar">${RX.map(x => `<button class="tap ${myRx === x ? 'on' : ''}" data-ca="rx" data-v="${x}" data-m="${mid}" aria-label="React ${x}">${x}</button>`).join('')}</div>`}${opts.map(o => `<button class="btn wide ${o[2] ? 'danger' : 'ghost'} tap" data-ca="act" data-v="${o[0]}" data-m="${mid}">${o[1]}</button>`).join('')}<button class="btn wide ghost tap" data-ca="actx">Cancel</button></div>`;
    L.addEventListener('click', e => { if (e.target === L) L.remove(); });
    document.body.append(L);
  }
  async function doAction(kind, mid) {
    $('#cact')?.remove();
    const m = C.msgs.find(x => x.id === mid); if (!m) return;
    if (kind === 'copy') { try { await navigator.clipboard.writeText(m.body || ''); toast('Copied', false); } catch (e) { toast('Couldn’t copy', true); } return; }
    if (kind === 'hide') {
      const { error } = await sb.from('message_hides').insert({ message_id: mid, user_id: D.user.id });
      if (error && !String(error.message).includes('duplicate')) return toast(error.message, true);
      C.hides.add(mid); paint(false); toast('Deleted for you', false); return;
    }
    if (kind === 'all') {
      if (!confirm('Delete this message for everyone? It will show as “This message was deleted”.')) return;
      if (m.media_path && m.sender === D.user.id) await sb.storage.from('chat').remove([m.media_path]);
      const { error } = await sb.rpc('delete_for_all', { mid });
      if (error) return toast(error.message, true);
      Object.assign(m, { deleted_for_all: true, body: null, gif_url: null, media_path: null }); paint(false); toast('Deleted for everyone', false);
    }
  }
  function viewer(mid) {
    const m = C.msgs.find(x => x.id === mid); const u = m && C.urls[m.media_path]; if (!u) return;
    const v = document.createElement('div'); v.className = 'pview'; v.innerHTML = `<img src="${esc(u)}" alt="Photo"><button class="tap" aria-label="Close">✕</button>`;
    v.addEventListener('click', () => v.remove()); document.body.append(v);
  }

  // ---------- chat options: mute, delete, clear ----------
  function menu() {
    const c = C.open; if (!c) return;
    const opts = [...(canTheme(c) ? [['theme', `Theme · ${themeName(c.theme)}`]] : []), ['mute', c.muted ? 'Unmute notifications' : 'Mute notifications']];
    if (c.kind === 'dm') opts.push(['delchat', 'Delete chat', true]);
    else if (D.owner) opts.push(['clear', 'Clear chat for everyone', true]);
    const L = document.createElement('div'); L.className = 'scrim'; L.id = 'cact';
    L.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><h2>${esc(title(c))}</h2>
      ${c.kind === 'dm' ? '<p>Deleting removes this chat and its messages for you only. The other person keeps their copy.</p>' : D.owner ? '<p>Clearing removes every message and file in this chat for all members. This can’t be undone.</p>' : ''}
      ${opts.map(o => `<button class="btn wide ${o[2] ? 'danger' : 'ghost'} tap" data-ca="copt" data-v="${o[0]}">${o[1]}</button>`).join('')}<button class="btn wide ghost tap" data-ca="actx">Cancel</button></div>`;
    L.addEventListener('click', e => { if (e.target === L) L.remove(); });
    document.body.append(L);
  }
  function themePicker() {
    const c = C.open; if (!c) return;
    const L = document.createElement('div'); L.className = 'scrim'; L.id = 'cact';
    L.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><h2>Chat <span class="ser">theme</span></h2><p>${c.kind === 'dm' ? 'You both see the new theme.' : 'Everyone in this chat sees the new theme.'}</p>
      <div class="thgrid">${THEMES.map(([k, l, g]) => `<button class="thopt tap" aria-pressed="${(c.theme || null) === k}" data-ca="setTheme" data-v="${k || ''}"><span class="thsw" style="background:${g}"><i></i><i></i></span><span>${l}</span></button>`).join('')}</div>
      <button class="btn wide ghost tap" data-ca="actx">Cancel</button></div>`;
    L.addEventListener('click', e => { if (e.target === L) L.remove(); });
    document.body.append(L);
  }
  async function setTheme(v) {
    const c = C.open; if (!c) return; const t = v || null;
    $('#cact')?.remove();
    if ((c.theme || null) === t) return;
    const { error } = await sb.rpc('set_chat_theme', { cid: c.id, t });
    if (error) return toast(error.message, true);
    c.theme = t; const w = $('#chatv'); if (w) { if (t) w.dataset.ct = t; else delete w.dataset.ct; }
    play('tick'); toast(`Theme: ${themeName(t)}`, false); loadMsgs();
  }
  async function chatOpt(v) {
    $('#cact')?.remove(); const c = C.open; if (!c) return;
    if (v === 'theme') return themePicker();
    if (v === 'mute') {
      const { error } = c.muted ? await sb.from('chat_mutes').delete().eq('conversation_id', c.id).eq('user_id', D.user.id)
        : await sb.from('chat_mutes').insert({ conversation_id: c.id, user_id: D.user.id });
      if (error) return toast(error.message, true);
      c.muted = !c.muted; const l = C.list.find(x => x.id === c.id); if (l) l.muted = c.muted;
      $('#chsub').textContent = subline(c); badge();
      toast(c.muted ? 'Muted. You’ll still be notified when someone @mentions you.' : 'Notifications on for this chat', false);
    }
    if (v === 'delchat') {
      if (!confirm('Delete this chat? Its messages will be removed for you only.')) return;
      const { error } = await sb.from('chat_clears').upsert({ conversation_id: c.id, user_id: D.user.id, cleared_at: new Date().toISOString() });
      if (error) return toast(error.message, true);
      toast('Chat deleted', false); close();
    }
    if (v === 'clear') {
      if (!confirm('Clear ' + title(c) + ' for everyone? All messages, photos and videos will be removed for every member. This can’t be undone.')) return;
      const files = []; let off = 0;
      for (; ;) { const { data } = await sb.storage.from('chat').list(c.id, { limit: 100, offset: off }); if (!data || !data.length) break; files.push(...data.map(f => `${c.id}/${f.name}`)); if (data.length < 100) break; off += 100; }
      for (let i = 0; i < files.length; i += 100) await sb.storage.from('chat').remove(files.slice(i, i + 100));
      const { error } = await sb.rpc('clear_group_chat', { cid: c.id });
      if (error) return toast(error.message, true);
      C.msgs = []; paint(true); toast('Chat cleared for everyone', false);
    }
  }

  // ---------- new DM ----------
  function newDm() {
    const L = document.createElement('div'); L.className = 'scrim'; L.id = 'cnew';
    const rows = q => D.players.filter(p => p.user_id && p.user_id !== D.user.id && p.name.toLowerCase().includes(q.toLowerCase()))
      .map(p => `<button class="qrow tap" style="width:100%;text-align:left;padding:8px 0;border-bottom:1px solid var(--hair);border-radius:0" data-ca="dm" data-v="${p.user_id}">${av(p.id, 40)}<span class="tx"><b>${esc(p.name)}</b></span></button>`).join('') || '<p class="sub">No members found.</p>';
    L.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div><h2>New <span class="ser">message</span></h2><p>Pick a member to message privately.</p>
      <input class="search" id="dmq" type="search" placeholder="Search members"><div class="list" id="dml" style="max-height:50vh;overflow:auto">${rows('')}</div>
      <button class="btn wide ghost tap" data-ca="newx">Cancel</button></div>`;
    L.addEventListener('click', e => { if (e.target === L) L.remove(); });
    document.body.append(L);
    $('#dmq').addEventListener('input', e => { $('#dml').innerHTML = rows(e.target.value); });
  }
  async function startDm(uid) {
    $('#cnew')?.remove();
    const { data, error } = await sb.rpc('start_dm', { other: uid });
    if (error) return toast(error.message, true);
    await loadList(); open(data);
  }

  // ---------- events ----------
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-ca]'); if (!b) return;
    const a = b.dataset.ca, v = b.dataset.v;
    if (a === 'open') open(v);
    else if (a === 'close') close();
    else if (a === 'send') send();
    else if (a === 'panel') togglePanel(v);
    else if (a === 'sticker') sendSticker(v);
    else if (a === 'gif') sendGif(v);
    else if (a === 'more') { const first = C.msgs[0]; if (first) loadMsgs(first.created_at); }
    else if (a === 'view') viewer(+v);
    else if (a === 'act') doAction(v, +b.dataset.m);
    else if (a === 'rx') react(+b.dataset.m, v);
    else if (a === 'setTheme') setTheme(v);
    else if (a === 'rxWho') rxWho(+v);
    else if (a === 'actx') $('#cact')?.remove();
    else if (a === 'newDm') newDm();
    else if (a === 'newx') $('#cnew')?.remove();
    else if (a === 'dm') startDm(v);
    else if (a === 'stk') { playSticker(v); const sv = b.querySelector('svg'); if (sv && !matchMedia('(prefers-reduced-motion: reduce)').matches) sv.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1.4)' }); }
    else if (a === 'ment') insertMention(v);
    else if (a === 'menu') menu();
    else if (a === 'copt') chatOpt(v);
    else if (a === 'nbx') { try { localStorage.setItem('iopc-nb', 'x'); } catch (e) { } b.closest('.nbn')?.remove(); }
    else if (a === 'pushOn') {
      b.disabled = true;
      try { await enablePush(sb); toast('Notifications are on', false); play('success'); b.closest('.nbn')?.remove(); }
      catch (err) { toast(err.message || 'Couldn’t turn on notifications', true); b.disabled = false; }
    }
  });

  // ---------- realtime ----------
  let listT = null;
  function onChange(payload) {
    if (payload.eventType === 'DELETE') { if (C.open) loadMsgs(); clearTimeout(listT); listT = setTimeout(() => loadList().then(() => { if (U.tab === 'chat' && !C.open) ctx.render(false); }), 400); return; }
    const m = payload.new; if (!m || !m.conversation_id) return;
    if (payload.eventType === 'INSERT' && m.kind === 'theme' && C.open && C.open.id === m.conversation_id) { C.open.theme = m.body === 'default' ? null : m.body; const w = $('#chatv'); if (w) { if (C.open.theme) w.dataset.ct = C.open.theme; else delete w.dataset.ct; } }
    if (payload.eventType === 'INSERT' && m.sender !== D.user.id && m.kind !== 'joined' && m.kind !== 'theme') {
      const l = C.list.find(x => x.id === m.conversation_id);
      if ((C.open && C.open.id === m.conversation_id) || !(l && l.muted) || m.mention_all || (m.mentions || []).includes(D.user.id)) { if (m.kind === 'sticker' && C.open && C.open.id === m.conversation_id) playSticker(m.body); else play('receive'); }
    }
    if (C.open && m.conversation_id === C.open.id) {
      const i = C.msgs.findIndex(x => x.id === m.id);
      if (i >= 0) C.msgs[i] = m; else C.msgs.push(m);
      signUrls().then(() => paint(false));
      if (!document.hidden) markRead();
    }
    clearTimeout(listT);
    listT = setTimeout(() => loadList().then(() => { if (U.tab === 'chat' && !C.open) ctx.render(false); }), 400);
  }
  function subscribe() {
    sb.channel('chat').on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reactions' }, p => {
        const r = p.new && p.new.message_id ? p.new : p.old; if (!r || !r.message_id || !(r.message_id in C.rx)) return;
        if (r.user_id === D.user.id) return; // own reactions are already shown
        const L = (C.rx[r.message_id] || []).filter(x => x.user_id !== r.user_id);
        if (p.eventType !== 'DELETE') L.push(p.new);
        C.rx[r.message_id] = L; if (C.open) paint(false);
      }).subscribe();
  }

  function setGroupPhoto(cid, url) {
    const c = C.list.find(x => x.id === cid); if (c) c.photo_url = url;
    const g = $('#gpic'); if (g && C.open && C.open.id === cid) { C.open.photo_url = url; const s = g.querySelector('.chico'); if (s) s.outerHTML = groupIcon(C.open, 36); }
  }
  const openFirst = () => { const c = C.list[0]; if (c) open(c.id); };
  return { openFirst, open, setGroupPhoto, listHTML, loadList, badge, subscribe, isOpen: () => !!C.open, close };
}
