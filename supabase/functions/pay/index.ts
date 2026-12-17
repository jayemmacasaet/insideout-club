// QR Ph payments to join open play, through PayMongo.
// Actions (signed-in members): start -> make a QR for the current session; status -> check if it's paid.
// PayMongo webhooks also post here. We never trust the webhook body: we always ask PayMongo for the real status.
import { createClient } from 'npm:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const SELF = Deno.env.get('SUPABASE_URL') + '/functions/v1/pay';
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST,OPTIONS' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'content-type': 'application/json' } });

const key = () => Deno.env.get('PAYMONGO_SECRET_KEY') || '';
async function pm(path: string, body?: unknown) {
  const r = await fetch('https://api.paymongo.com/v1' + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', authorization: 'Basic ' + btoa(key() + ':') },
    body: body ? JSON.stringify({ data: { attributes: body } }) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.errors?.[0]?.detail || 'PayMongo error ' + r.status);
  return j.data;
}

// Register our webhook with PayMongo once, so payments go through even if the member closes the app
async function ensureWebhook() {
  const { data } = await db.from('app_private').select('value').eq('key', 'paymongo_webhook').maybeSingle();
  if (data?.value === key().slice(0, 8) + SELF) return;
  try {
    const list = await pm('/webhooks');
    const mine = (list || []).find((w: any) => w.attributes.url === SELF);
    if (!mine) await pm('/webhooks', { url: SELF, events: ['payment.paid'] });
    else if (mine.attributes.status !== 'enabled') await fetch(`https://api.paymongo.com/v1/webhooks/${mine.id}/enable`, { method: 'POST', headers: { authorization: 'Basic ' + btoa(key() + ':') } });
    await db.from('app_private').upsert({ key: 'paymongo_webhook', value: key().slice(0, 8) + SELF });
  } catch (e) { console.error('webhook setup', e); }
}

// Ask PayMongo what happened, and record it
async function sync(intentId: string) {
  const it = await pm('/payment_intents/' + intentId);
  const st = it.attributes.status;
  if (st === 'succeeded') { await db.rpc('mark_paid', { intent: intentId }); return 'paid'; }
  const { data: p } = await db.from('payments').select('status,expires_at').eq('intent_id', intentId).maybeSingle();
  if (p?.status === 'pending' && p.expires_at && new Date(p.expires_at) < new Date()) {
    await db.from('payments').update({ status: 'expired', qr: null }).eq('intent_id', intentId).eq('status', 'pending');
    return 'expired';
  }
  return p?.status || 'pending';
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const body = await req.json().catch(() => ({}));

  // Webhook from PayMongo
  if (body?.data?.type === 'event') {
    try {
      const res = body.data.attributes?.data;
      const intentId = res?.attributes?.payment_intent_id || (String(res?.id || '').startsWith('pi_') ? res.id : null);
      if (intentId) await sync(intentId);
    } catch (e) { console.error('webhook', e); }
    return json({ ok: true });
  }

  // Member requests
  if (!key()) return json({ error: 'Payments are not set up yet. Pay at the desk for now.' }, 503);
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: u } = await db.auth.getUser(token);
  if (!u?.user) return json({ error: 'Please sign in again.' }, 401);
  const uid = u.user.id;

  try {
    if (body.action === 'status') {
      const { data: p } = await db.from('payments').select('intent_id,user_id').eq('id', body.payment_id).maybeSingle();
      if (!p || p.user_id !== uid) return json({ error: 'Not found' }, 404);
      return json({ status: await sync(p.intent_id) });
    }

    if (body.action === 'start') {
      const { data: me } = await db.from('players').select('id,name').eq('user_id', uid).maybeSingle();
      if (!me) return json({ error: 'Finish your profile first.' }, 400);
      const { data: s } = await db.from('sessions').select('*').eq('id', body.session_id).maybeSingle();
      if (!s || s.status !== 'open') return json({ error: 'This open play is closed.' }, 400);
      if (!(s.fee > 0)) return json({ error: 'This open play is free. Ask an admin to check you in.' }, 400);
      const checked: string[] = s.state?.checked || [];
      if (checked.includes(me.id)) return json({ status: 'paid' });
      if (checked.length >= s.cap) return json({ error: 'This open play is full.' }, 400);

      // Reuse an unexpired QR so tapping twice doesn't make two
      const { data: open } = await db.from('payments').select('*').eq('session_id', s.id).eq('player_id', me.id).eq('status', 'pending')
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (open) {
        const st = await sync(open.intent_id);
        if (st === 'paid') return json({ status: 'paid' });
        if (st === 'pending' && open.qr && open.amount === s.fee * 100 && new Date(open.expires_at).getTime() - Date.now() > 60000)
          return json({ status: 'pending', payment_id: open.id, qr: open.qr, amount: open.amount, expires_at: open.expires_at });
        await db.from('payments').update({ status: 'expired', qr: null }).eq('id', open.id).eq('status', 'pending');
      }

      ensureWebhook();
      const amount = s.fee * 100; // centavos
      const intent = await pm('/payment_intents', {
        amount, currency: 'PHP', payment_method_allowed: ['qrph'], capture_type: 'automatic',
        description: `${s.title} · ${me.name}`, statement_descriptor: 'Inside Out Pickle',
        metadata: { session_id: s.id, player_id: me.id },
      });
      const method = await pm('/payment_methods', { type: 'qrph', expiry_seconds: 900, billing: { name: me.name, email: u.user.email } });
      const att = await pm(`/payment_intents/${intent.id}/attach`, { payment_method: method.id, client_key: intent.attributes.client_key });
      let qr: string = att.attributes.next_action?.code?.image_url || '';
      if (!qr) throw new Error('No QR returned');
      if (!qr.startsWith('data:')) qr = 'data:image/png;base64,' + qr;
      const expires_at = new Date(Date.now() + 900 * 1000).toISOString();
      const { data: row, error } = await db.from('payments').insert({ session_id: s.id, player_id: me.id, user_id: uid, amount, intent_id: intent.id, qr, expires_at }).select('id').single();
      if (error) throw error;
      return json({ status: 'pending', payment_id: row.id, qr, amount, expires_at });
    }
    return json({ error: 'Unknown action' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message || 'Something went wrong' }, 500);
  }
});
