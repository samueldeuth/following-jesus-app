// netlify/functions/marriage-stripe-webhook.js
//
// Stripe calls this when a couple pays for the Marriage Safeguards course,
// or when that payment is refunded. The payment link carries the couple's
// id (client_reference_id), so one payment opens the course for both people
// no matter which email address they paid with.
//
// No service-role key, same pattern as shopify-order-webhook.js: it calls
// functions in the database that check a shared secret.
//
// Environment variables:
//   MARRIAGE_STRIPE_WEBHOOK_SECRET  Stripe's signing secret for this endpoint (whsec_...)
//   MARRIAGE_PAYMENT_LINK_ID        the course's payment link (plink_...). Other sales on the account are ignored.
//   MARRIAGE_PAYMENT_FUNCTION_SECRET  a long random value. The database keeps only its sha256 (mg_pay_settings.webhook_hash).
//
// Stripe events to send: checkout.session.completed,
// checkout.session.async_payment_succeeded, charge.refunded
const crypto = require('crypto');

const SUPABASE_URL = 'https://onflrmiifjjjboeimnva.supabase.co';
const SUPABASE_KEY = 'sb_publishable_b0UyXTrDU7auO-eJHZEQmQ_fs2uZM-C';
// A second link, for churches that pay for a couple. It returns to the church dashboard. Not a secret, and kept
// here because this site's functions have little room left for environment variables (4 KB for all of them).
const CHURCH_LINK_ID = 'plink_1Us4oyJhrFrR7VDFlfyz3hrb';
const reply = (statusCode, result) => ({ statusCode, body: JSON.stringify({ result }) });

// Stripe signs "timestamp.body". Old timestamps are refused so a copied request can't be sent again later.
function signedByStripe(body, header, secret) {
  const parts = String(header || '').split(',').map(p => p.split('='));
  const t = parts.find(p => p[0] === 't')?.[1];
  if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const want = crypto.createHmac('sha256', secret).update(`${t}.`).update(body).digest();
  return parts.some(([k, v]) => {
    if (k !== 'v1') return false;
    const got = Buffer.from(v || '', 'hex');
    return got.length === want.length && crypto.timingSafeEqual(got, want);
  });
}

async function rpc(name, args) {
  const res = await fetch(`${process.env.MARRIAGE_SUPABASE_URL || SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  });
  if (!res.ok) throw new Error(`${name} failed (${res.status}): ${await res.text()}`);
  return res.json();
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return reply(405, 'Method not allowed');
  const { MARRIAGE_STRIPE_WEBHOOK_SECRET: signing, MARRIAGE_PAYMENT_LINK_ID: link, MARRIAGE_PAYMENT_FUNCTION_SECRET: secret } = process.env;
  if (!signing || !link || !secret) {
    console.error('marriage-stripe-webhook: environment variables are missing');
    return reply(500, 'Not set up');
  }
  const body = Buffer.from(event.body || '', event.isBase64Encoded ? 'base64' : 'utf8');
  if (!signedByStripe(body, event.headers['stripe-signature'], signing)) return reply(401, 'Bad signature');

  const { type, data } = JSON.parse(body.toString('utf8'));
  const o = data.object;
  try {
    if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded') {
      // Bank payments complete first and are paid days later, in the second event.
      const church = !!o.payment_link && o.payment_link === CHURCH_LINK_ID;
      if ((o.payment_link !== link && !church) || o.payment_status === 'unpaid') return reply(200, 'ignored');
      const result = await rpc('mg_record_payment', {
        p_secret: secret, p_id: o.id, p_couple: o.client_reference_id, p_amount: o.amount_total, p_intent: o.payment_intent,
        ...(church && { p_source: 'church' })
      });
      if (result === 'unmatched' || result === 'paid twice') console.warn(`marriage-stripe-webhook: ${o.id} ${result}, needs a look`);
      return reply(200, result);
    }
    if (type === 'charge.refunded') {
      // A partial refund leaves the course open.
      if (!o.refunded || !o.payment_intent) return reply(200, 'ignored');
      return reply(200, await rpc('mg_record_refund', { p_secret: secret, p_intent: o.payment_intent }) ? 'refunded' : 'ignored');
    }
    return reply(200, 'ignored');
  } catch (e) {
    // An error status makes Stripe try again later.
    console.error('marriage-stripe-webhook:', e.message);
    return reply(502, 'Could not save');
  }
};
