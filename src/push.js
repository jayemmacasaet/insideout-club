// Push notification setup: service worker, permission, subscription saved in Supabase.
const FN = import.meta.env.VITE_SUPABASE_URL + '/functions/v1/chat-push';
export const STANDALONE = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// iPhone only allows notifications for apps added to the home screen
export const needsInstall = () => IOS && !STANDALONE;
export const pushState = () => !pushSupported() ? (needsInstall() ? 'install' : 'unsupported') : Notification.permission; // default | granted | denied

let reg = null;
export async function registerSW() {
  if (!('serviceWorker' in navigator)) return null;
  try { reg = await navigator.serviceWorker.register('/sw.js'); } catch (e) { reg = null; }
  return reg;
}
const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };

async function subscribe(sb) {
  const r = reg || await registerSW(); if (!r) throw new Error('Notifications aren’t available here');
  await navigator.serviceWorker.ready;
  let sub = await r.pushManager.getSubscription();
  if (!sub) {
    const { publicKey } = await (await fetch(FN)).json();
    sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(publicKey) });
  }
  const j = sub.toJSON();
  const { error } = await sb.from('push_subscriptions').upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
  if (error) throw error;
}
// Ask for permission (must be called from a tap)
export async function enablePush(sb) {
  if (!pushSupported()) throw new Error(needsInstall() ? 'Add the app to your Home Screen first' : 'This browser doesn’t support notifications');
  const p = await Notification.requestPermission();
  if (p !== 'granted') throw new Error(p === 'denied' ? 'Notifications are blocked in your settings' : 'Notifications not turned on');
  await subscribe(sb);
}
// Keep the subscription fresh on each launch if already allowed
export async function syncPush(sb) {
  if (pushSupported() && Notification.permission === 'granted') { try { await subscribe(sb); } catch (e) { } }
}
export async function disablePush(sb) {
  const r = reg || (await navigator.serviceWorker?.getRegistration()); const sub = r && await r.pushManager.getSubscription();
  if (sub) { await sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); }
}
export async function pushIsOn() {
  if (pushState() !== 'granted') return false;
  const r = reg || (await navigator.serviceWorker?.getRegistration()); return !!(r && await r.pushManager.getSubscription());
}
