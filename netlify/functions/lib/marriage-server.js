// Shared by the marriage-church-stripe functions: the database, Stripe's API and Stripe's signatures.
const crypto = require('crypto');

const SUPABASE_URL = 'https://onflrmiifjjjboeimnva.supabase.co';
const SUPABASE_KEY = 'sb_publishable_b0UyXTrDU7auO-eJHZEQmQ_fs2uZM-C';

// With a token, the database sees the signed-in person. Without one, it relies on p_secret.
async function rpc(name, args = {}, token) {
  const res = await fetch(`${process.env.MARRIAGE_SUPABASE_URL || SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(args)
  });
  const text = await res.text();
  if (res.ok) return text ? JSON.parse(text) : null;
  let said;
  try { said = JSON.parse(text); } catch (e) { /* not a database message */ }
  const err = new Error(said?.message || `${name} failed (${res.status})`);
  err.forPerson = said?.code === 'P0001'; // our own raise exception, written for the person to read
  throw err;
}

// {a:{b:1},c:[{d:2}]} becomes a[b]=1&c[0][d]=2, the way Stripe reads it.
function form(value, key, out = new URLSearchParams()) {
  if (value !== null && typeof value === 'object') for (const [k, v] of Object.entries(value)) form(v, key ? `${key}[${k}]` : k, out);
  else if (value !== undefined && value !== null) out.append(key, value);
  return out;
}
// Stripe's newer v2 addresses take JSON and need a newer version.
async function stripe(path, { body, account, once } = {}) {
  const v2 = path.startsWith('v2/');
  const res = await fetch(`${process.env.MARRIAGE_STRIPE_URL || 'https://api.stripe.com'}/${v2 ? '' : 'v1/'}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${process.env.MARRIAGE_CONNECT_KEY}`,
      'Stripe-Version': v2 ? '2026-12-16.endive' : '2026-01-28.clover',
      ...(account && { 'Stripe-Account': account }),
      ...(once && { 'Idempotency-Key': once }),
      ...(body && { 'Content-Type': v2 ? 'application/json' : 'application/x-www-form-urlencoded' })
    },
    ...(body && { body: v2 ? JSON.stringify(body) : form(body) })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Stripe ${path}: ${data.error?.message || res.status}`);
  return data;
}

// Stripe signs "timestamp.body". Old timestamps are refused so a copied request can't be sent again later.
function signedByStripe(body, header, secret) {
  const parts = String(header || '').split(',').map(p => p.split('='));
  const t = parts.find(p => p[0] === 't')?.[1];
  if (!t || !(Math.abs(Date.now() / 1000 - Number(t)) <= 300)) return false;
  const want = crypto.createHmac('sha256', secret).update(`${t}.`).update(body).digest();
  return parts.some(([k, v]) => {
    if (k !== 'v1') return false;
    const got = Buffer.from(v || '', 'hex');
    return got.length === want.length && crypto.timingSafeEqual(got, want);
  });
}

// Whether a church's Stripe account can take payments today. Asks Stripe each time, because its messages can arrive out of order.
async function checkReady(account, secret) {
  const ready = (await stripe(`accounts/${encodeURIComponent(account)}`)).charges_enabled === true;
  await rpc('mg_church_stripe_ready', { p_secret: secret, p_account: account, p_ready: ready });
  return ready;
}

module.exports = { rpc, stripe, signedByStripe, checkReady };
