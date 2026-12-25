// Sends push notifications for new chat messages.
// Called by the database (notify_push trigger) with a shared secret; GET returns the public VAPID key.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'content-type': 'application/json' } });

async function setting(key: string) {
  const { data } = await db.from('app_private').select('value').eq('key', key).maybeSingle();
  return data?.value as string | undefined;
}
async function vapid() {
  let pub = await setting('vapid_public'), priv = await setting('vapid_private');
  if (!pub || !priv) {
    const k = webpush.generateVAPIDKeys();
    await db.from('app_private').upsert([{ key: 'vapid_public', value: k.publicKey }, { key: 'vapid_private', value: k.privateKey }], { onConflict: 'key', ignoreDuplicates: true });
    pub = await setting('vapid_public'); priv = await setting('vapid_private');
  }
  return { pub: pub!, priv: priv! };
}

// Send one notification to a list of users, and keep a copy in their in-app inbox (link = what to open in the app)
async function pushTo(users: string[], title: string, body: string, tag: string, url: string, urgent = false, link = '', kind = 'info') {
  users = [...new Set(users.filter(Boolean))];
  if (!users.length) return 0;
  await db.from('notifications').insert(users.map(user_id => ({ user_id, title, body, link: link || null, kind })));
  if (link) url = '/?open=' + encodeURIComponent(link);
  const { data: subs } = await db.from('push_subscriptions').select('*').in('user_id', users);
  const k = await vapid();
  webpush.setVapidDetails('mailto:insideoutpickleclub@gmail.com', k.pub, k.priv);
  let sent = 0;
  await Promise.all((subs || []).map(async s => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ title, body, tag, url }), { TTL: 60 * 60 * 24, urgency: urgent ? 'high' : 'normal' });
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
    }
  }));
  return sent;
}

// Payment proofs: new one -> all admins; confirmed/rejected -> the member
async function claimPush(id: string, event: string) {
  const { data: c } = await db.from('pay_claims').select('*').eq('id', id).maybeSingle();
  if (!c) return json({ skipped: true });
  const { data: p } = await db.from('players').select('name').eq('id', c.player_id).maybeSingle();
  const who = p?.name || 'A member', how = ({ gcash: 'GCash', maya: 'Maya', maribank: 'MariBank' } as Record<string, string>)[c.method] || 'QR';
  let sent = 0;
  if (event === 'new') {
    const admins = ((await db.from('admins').select('user_id')).data || []).map(r => r.user_id).filter(u => u !== c.user_id);
    sent = await pushTo(admins, 'Payment to confirm', `${who} paid ₱${c.amount} via ${how} · Ref ${c.ref}`, 'claim-' + c.id, '/?pay=review', true, 'claim:' + c.id, 'pay');
  } else if (event === 'confirmed') {
    sent = await pushTo([c.user_id], 'You’re in! 🎉', 'Your payment was confirmed. You’re in the queue.', 'claim-' + c.id, '/', false, 'tab:home', 'pay');
  } else if (event === 'rejected') {
    sent = await pushTo([c.user_id], 'Payment not confirmed', c.reason ? `Reason: ${c.reason}. Tap to try again.` : 'Tap to see why and try again.', 'claim-' + c.id, '/', false, 'tab:home', 'pay');
  }
  return json({ sent });
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method === 'GET') return json({ publicKey: (await vapid()).pub });

  const secret = await setting('push_hook_secret');
  if (!secret || req.headers.get('x-hook-secret') !== secret) return json({ error: 'unauthorized' }, 401);
  const payload = await req.json();
  if (payload.claim_id) return claimPush(payload.claim_id, payload.event);
  if (payload.order_id) {
    const { data: o } = await db.from('orders').select('*').eq('id', payload.order_id).maybeSingle();
    if (!o) return json({ skipped: true });
    const { data: po } = await db.from('preorders').select('title').eq('id', o.preorder_id).maybeSingle();
    const { data: p } = await db.from('players').select('name').eq('id', o.player_id).maybeSingle();
    const n = (o.items || []).length, what = `${n} × ${po?.title || 'item'}`;
    if (payload.event === 'new') {
      const admins = ((await db.from('admins').select('user_id')).data || []).map(r => r.user_id).filter(u => u !== o.user_id);
      return json({ sent: await pushTo(admins, 'Order to confirm', `${p?.name || 'A member'} ordered ${what} · \u20b1${o.amount} · Ref ${o.ref}`, 'order-' + o.id, '/?tab=home', true, 'poAdmin:' + o.preorder_id, 'order') });
    }
    if (payload.event === 'confirmed') return json({ sent: await pushTo([o.user_id], 'Order confirmed ✓', `Your ${what} order is confirmed. We’ll let you know when it’s ready.`, 'order-' + o.id, '/', false, 'po:' + o.preorder_id, 'order') });
    if (payload.event === 'rejected') return json({ sent: await pushTo([o.user_id], 'Order not confirmed', o.reason ? `Reason: ${o.reason}. Tap to try again.` : 'Tap to see why and try again.', 'order-' + o.id, '/', false, 'po:' + o.preorder_id, 'order') });
    return json({ skipped: true });
  }
  if (payload.reg_id) {
    const { data: r } = await db.from('event_regs').select('*').eq('id', payload.reg_id).maybeSingle();
    if (!r) return json({ skipped: true });
    const { data: e } = await db.from('events').select('name').eq('id', r.event_id).maybeSingle();
    const { data: p } = await db.from('players').select('name').eq('id', r.player_id).maybeSingle();
    let partner = r.partner_name || '';
    if (r.partner_id) partner = ((await db.from('players').select('name').eq('id', r.partner_id).maybeSingle()).data?.name) || partner;
    const who = (p?.name || 'A member') + (partner ? ' & ' + partner : ''), ev = e?.name || 'the event';
    if (payload.event === 'new') {
      const admins = ((await db.from('admins').select('user_id')).data || []).map(x => x.user_id).filter(u => u !== r.user_id);
      return json({ sent: await pushTo(admins, 'Registration to confirm', `${who} · ${ev}${r.division ? ' · ' + r.division : ''} · \u20b1${r.amount} · Ref ${r.ref}`, 'reg-' + r.id, '/?tab=home', true, 'evAdmin:' + r.event_id, 'event') });
    }
    if (payload.event === 'confirmed') return json({ sent: await pushTo([r.user_id], 'You’re registered! 🏆', `${ev}${r.division ? ' · ' + r.division : ''}. See you there!`, 'reg-' + r.id, '/', false, 'ev:' + r.event_id, 'event') });
    if (payload.event === 'rejected') return json({ sent: await pushTo([r.user_id], 'Registration not confirmed', r.reason ? `Reason: ${r.reason}. Tap to try again.` : 'Tap to see why and try again.', 'reg-' + r.id, '/', false, 'ev:' + r.event_id, 'event') });
    return json({ skipped: true });
  }
  if (payload.session_closed) {
    const { data: se } = await db.from('sessions').select('id,title,state').eq('id', payload.session_closed).maybeSingle();
    if (!se) return json({ skipped: true });
    const { data: gs } = await db.from('games').select('team_a,team_b').eq('session_id', se.id);
    if (!gs || !gs.length) return json({ skipped: true, reason: 'no games' });
    const ids = [...new Set([...((se.state && se.state.checked) || []), ...gs.flatMap((g: any) => [...g.team_a, ...g.team_b])])];
    const users = ((await db.from('players').select('user_id').in('id', ids)).data || []).map(r => r.user_id).filter(u => u && u !== payload.by);
    return json({ sent: await pushTo(users, '🏆 That’s a wrap!', `${se.title || 'Open play'} awards are in. See who won tonight and grab your cards.`, 'wrap-' + se.id, '/?tab=awards', true, 'tab:awards', 'award') });
  }
  if (payload.reaction_msg) {
    const { data: m } = await db.from('messages').select('id,sender,conversation_id,kind,body,deleted_for_all').eq('id', payload.reaction_msg).maybeSingle();
    if (!m || m.deleted_for_all || m.sender === payload.reactor) return json({ skipped: true });
    if (!(await db.from('message_reactions').select('emoji').eq('message_id', m.id).eq('user_id', payload.reactor).maybeSingle()).data) return json({ skipped: true, reason: 'removed' });
    const { data: rp } = await db.from('players').select('name').eq('user_id', payload.reactor).maybeSingle();
    const what = m.kind === 'text' ? `“${(m.body || '').replace(/\s+/g, ' ').slice(0, 60)}${(m.body || '').length > 60 ? '…' : ''}”` : ({ sticker: 'your sticker', gif: 'your GIF', image: 'your photo', video: 'your video' } as Record<string, string>)[m.kind] || 'your message';
    const { data: subs } = await db.from('push_subscriptions').select('*').eq('user_id', m.sender);
    const k = await vapid(); webpush.setVapidDetails('mailto:insideoutpickleclub@gmail.com', k.pub, k.priv);
    let sent = 0;
    await Promise.all((subs || []).map(async s => {
      try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: `${rp?.name || 'Someone'} reacted ${payload.emoji}`, body: `to ${what}`, tag: 'react-' + m.id, url: `/?chat=${m.conversation_id}` }), { TTL: 60 * 60 * 6, urgency: 'normal' }); sent++; }
      catch (e) { const code = (e as { statusCode?: number }).statusCode; if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint); }
    }));
    return json({ sent });
  }
  if (payload.call_id) {
    const { data: c } = await db.from('calls').select('*').eq('id', payload.call_id).maybeSingle();
    if (!c) return json({ skipped: true });
    const users = ((await db.from('players').select('user_id').in('id', c.player_ids)).data || []).map(r => r.user_id).filter(Boolean);
    return json({ sent: await pushTo(users, c.title, c.body || '', 'call-' + c.id, '/?tab=courts', true, 'tab:courts', 'call') });
  }
  // Monthly awards (sent by the pg_cron job at 9:00 AM PH time on the 1st): tell everyone last month's awards are out
  if (payload.monthly) {
    const ym = String(payload.monthly); if (!/^\d{4}-\d{2}$/.test(ym) || ym < '2027-01') return json({ skipped: true, reason: 'before monthly awards started' });
    const key = 'monthly_sent_' + ym; if (await setting(key)) return json({ skipped: true, reason: 'already sent' });
    const [y, m] = ym.split('-').map(Number), from = new Date(Date.UTC(y, m - 1, 1, -8)).toISOString(), to = new Date(Date.UTC(y, m, 1, -8)).toISOString();
    const { count } = await db.from('games').select('id', { count: 'exact', head: true }).gte('created_at', from).lt('created_at', to);
    if (!count) return json({ skipped: true, reason: 'no games that month' });
    await db.from('app_private').upsert({ key, value: new Date().toISOString() }, { onConflict: 'key' });
    const name = new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
    const users = ((await db.from('players').select('user_id').not('user_id', 'is', null)).data || []).map(r => r.user_id);
    return json({ sent: await pushTo(users, `🏆 ${name}’s monthly awards are out`, 'See who’s Player of the month and Most improved.', 'monthly-' + ym, '/?tab=awards', true, 'tab:awards', 'award') });
  }
  if (payload.ann_id) {
    const { data: a } = await db.from('announcements').select('*').eq('id', payload.ann_id).maybeSingle();
    if (!a) return json({ skipped: true });
    const users = ((await db.from('players').select('user_id').not('user_id', 'is', null)).data || []).map(r => r.user_id).filter(u => u !== a.created_by);
    const body = (a.body || '').replace(/\s+/g, ' ').slice(0, 140);
    return json({ sent: await pushTo(users, '📢 ' + a.title, body || 'New update from the club', 'ann-' + a.id, '/', true, 'ann:' + a.id, 'update') });
  }
  if (payload.comment_id) {
    const { data: c } = await db.from('announcement_comments').select('*').eq('id', payload.comment_id).maybeSingle();
    if (!c) return json({ skipped: true });
    const { data: a } = await db.from('announcements').select('id,title,created_by').eq('id', c.ann_id).maybeSingle();
    if (!a) return json({ skipped: true });
    const others = ((await db.from('announcement_comments').select('user_id').eq('ann_id', a.id)).data || []).map(r => r.user_id);
    const users = [a.created_by, ...others].filter(u => u && u !== c.user_id);
    const { data: p } = await db.from('players').select('name').eq('user_id', c.user_id).maybeSingle();
    const what = c.kind === 'text' ? (c.body || '') : ({ sticker: 'sent a sticker', gif: 'sent a GIF', image: '📷 sent a photo', video: '🎬 sent a video' } as Record<string, string>)[c.kind] || 'commented';
    return json({ sent: await pushTo(users, `${p?.name || 'A member'} commented on “${a.title}”`, what.slice(0, 140), 'ann-' + a.id, '/', false, 'ann:' + a.id, 'comment') });
  }
  const { message_id } = payload;

  const { data: m } = await db.from('messages').select('*').eq('id', message_id).maybeSingle();
  if (!m || m.deleted_for_all) return json({ skipped: true });
  const { data: c } = await db.from('conversations').select('*').eq('id', m.conversation_id).single();

  let users: string[] = [];
  if (c.kind === 'dm') users = ((await db.from('conversation_members').select('user_id').eq('conversation_id', c.id)).data || []).map(r => r.user_id);
  else if (c.kind === 'admins') users = ((await db.from('admins').select('user_id')).data || []).map(r => r.user_id);
  else users = ((await db.from('players').select('user_id').not('user_id', 'is', null)).data || []).map(r => r.user_id);
  users = [...new Set(users)].filter(u => u && u !== m.sender);
  if (!users.length) return json({ sent: 0 });

  const muted = new Set(((await db.from('chat_mutes').select('user_id').eq('conversation_id', c.id)).data || []).map(r => r.user_id));
  const mentioned = (u: string) => m.mention_all || (m.mentions || []).includes(u);
  users = users.filter(u => !muted.has(u) || mentioned(u));
  if (!users.length) return json({ sent: 0 });

  const { data: sp } = await db.from('players').select('name').eq('user_id', m.sender).maybeSingle();
  const who = sp?.name || 'A member';
  const group = c.kind === 'general' ? 'General' : c.kind === 'admins' ? 'Admins' : '';
  const what = m.kind === 'text' ? (m.body || '') : ({ sticker: 'Sent a sticker', gif: 'Sent a GIF', image: '📷 Sent a photo', video: '🎬 Sent a video' } as Record<string, string>)[m.kind] || 'New message';
  const text = what.length > 140 ? what.slice(0, 137) + '…' : what;

  const { data: subs } = await db.from('push_subscriptions').select('*').in('user_id', users);
  const k = await vapid();
  webpush.setVapidDetails('mailto:insideoutpickleclub@gmail.com', k.pub, k.priv);
  let sent = 0;
  await Promise.all((subs || []).map(async s => {
    const men = mentioned(s.user_id);
    const title = c.kind === 'dm' ? who : men ? `${who} mentioned ${m.mention_all ? 'everyone' : 'you'} in ${group}` : group;
    const body = c.kind === 'dm' || men ? text : `${who}: ${text}`;
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ title, body, tag: c.id, url: `/?chat=${c.id}` }), { TTL: 60 * 60 * 24, urgency: men ? 'high' : 'normal' });
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
    }
  }));
  return json({ sent });
});
