// netlify/functions/marriage-church-stripe-webhook.js
//
// Stripe calls this about churches' own Stripe accounts: a couple paid their
// church for the Marriage Safeguards course, the church refunded them, or the
// account's setup changed. Payments straight to us go to marriage-stripe-webhook.js.
//
// Environment variables:
//   MARRIAGE_CONNECT_KEY, MARRIAGE_PAYMENT_FUNCTION_SECRET  see marriage-church-stripe.js
// Stripe's signing secret for this endpoint is in the database (mg_pay_settings.connect_signing),
// because this site's functions have little room left for environment variables.
//
// Stripe endpoint: events from connected accounts. Events to send: checkout.session.completed,
// checkout.session.async_payment_succeeded, charge.refunded, account.updated
const { rpc, stripe, signedByStripe, checkReady } = require('./lib/marriage-server');

let signing; // remembered while this copy of the function stays running
const reply = (statusCode, result) => ({ statusCode, body: JSON.stringify({ result }) });

exports.handler = async event => {
  if (event.httpMethod !== 'POST') return reply(405, 'Method not allowed');
  const { MARRIAGE_PAYMENT_FUNCTION_SECRET: secret, MARRIAGE_CONNECT_KEY: key } = process.env;
  if (!secret || !key) {
    console.error('marriage-church-stripe-webhook: environment variables are missing');
    return reply(500, 'Not set up');
  }
  try {
    signing ||= await rpc('mg_church_signing', { p_secret: secret });
  } catch (e) {
    console.error('marriage-church-stripe-webhook:', e.message);
    return reply(502, 'Could not check');
  }
  if (!signing) return reply(500, 'Not set up');
  const body = Buffer.from(event.body || '', event.isBase64Encoded ? 'base64' : 'utf8');
  if (!signedByStripe(body, event.headers['stripe-signature'], signing)) return reply(401, 'Bad signature');

  const { type, account, livemode, data } = JSON.parse(body.toString('utf8'));
  // Stripe also sends practice events from churches' accounts to live endpoints.
  if (!account || livemode !== true) return reply(200, 'ignored');
  const o = data.object;
  try {
    if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded') {
      if (o.payment_status === 'unpaid') return reply(200, 'ignored');
      const result = await rpc('mg_church_paid', { p_secret: secret, p_id: o.id, p_account: account, p_intent: o.payment_intent });
      if (result === 'unmatched' || result === 'paid twice') console.warn(`marriage-church-stripe-webhook: ${o.id} ${result}, needs a look`);
      return reply(200, result);
    }
    if (type === 'charge.refunded') {
      // A full refund closes the course and gives the church our $49 back. A partial one changes nothing.
      if (!o.refunded || !o.application_fee) return reply(200, 'ignored');
      const id = o.application_fee.id || o.application_fee;
      const fee = await stripe(`application_fees/${id}`);
      if (!fee.refunded) await stripe(`application_fees/${id}/refunds`, { body: { amount: fee.amount - fee.amount_refunded }, once: `mg-fee-${id}` });
      return reply(200, await rpc('mg_record_refund', { p_secret: secret, p_intent: o.payment_intent }) ? 'refunded' : 'ignored');
    }
    if (type === 'account.updated') return reply(200, await checkReady(account, secret) ? 'ready' : 'not ready');
    return reply(200, 'ignored');
  } catch (e) {
    // An error status makes Stripe try again later.
    console.error('marriage-church-stripe-webhook:', e.message);
    return reply(502, 'Could not save');
  }
};
