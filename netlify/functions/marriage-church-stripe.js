// netlify/functions/marriage-church-stripe.js
//
// For churches that set their own price for the Marriage Safeguards course.
// Couples pay the church, in the church's own Stripe account (Stripe Connect,
// "direct charges"). Our $49 comes out of each payment as an application fee.
// Stripe's card fee comes out of the church's part.
//
// The page calls this with the signed-in person's token. The database decides
// what they may do. Actions:
//   connect  a central admin opens, or goes on with, the church's Stripe account
//   status   checks whether that account can take payments yet
//   pay      a partner gets a payment page for their church's price
//
// Environment variables:
//   MARRIAGE_CONNECT_KEY  restricted Stripe key with write access to only: Accounts v2 Merchant
//                         Configuration (creates accounts), Connected accounts, Account links,
//                         Application fees, and Checkout Sessions on connected accounts
//   MARRIAGE_PAYMENT_FUNCTION_SECRET  see marriage-stripe-webhook.js
const crypto = require('crypto');
const { rpc, stripe, checkReady } = require('./lib/marriage-server');

const SITE = process.env.MARRIAGE_SITE_URL || 'https://followingjesus.com';
const hash = text => crypto.createHash('sha256').update(text).digest('hex');
const reply = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(body) });

async function connect(token, secret) {
  let { id, name, account } = await rpc('mg_church_stripe', {}, token);
  if (!account) {
    // The database has just checked this token, so its email can be trusted.
    const { email } = JSON.parse(Buffer.from(token.split('.')[1] || '', 'base64url').toString() || '{}');
    // Stripe collects its card fees from the church and carries any losses. We never do.
    const body = {
      ...(email && { contact_email: email }),
      display_name: name,
      dashboard: 'full',
      identity: { country: 'US' },
      configuration: { merchant: { capabilities: { card_payments: { requested: true } } } },
      defaults: {
        responsibilities: { fees_collector: 'stripe', losses_collector: 'stripe' },
        profile: { doing_business_as: name, product_description: 'A marriage and pre-marriage course for couples in our church.' }
      },
      metadata: { church: id }
    };
    // Two quick taps get the same account, because Stripe answers a repeated key with its first answer.
    const once = `mg-church-${id}-${hash(JSON.stringify(body))}`;
    account = (await stripe('v2/core/accounts', { once, body })).id;
    await rpc('mg_church_stripe_save', { p_secret: secret, p_church: id, p_account: account });
  }
  const link = await stripe('account_links', {
    body: { account, type: 'account_onboarding', refresh_url: `${SITE}/marriagedashboard?stripe=again#settings`, return_url: `${SITE}/marriagedashboard?stripe=back#settings`, collection_options: { fields: 'eventually_due' } }
  });
  return { url: link.url };
}

async function status(token, secret) {
  const { account } = await rpc('mg_church_stripe', {}, token);
  return { ready: account ? await checkReady(account, secret) : false };
}

async function pay(token, secret) {
  const p = await rpc('mg_church_checkout', {}, token);
  const body = {
    mode: 'payment',
    client_reference_id: p.couple,
    line_items: [{ quantity: 1, price_data: { currency: 'usd', unit_amount: p.price_cents, product_data: { name: `${p.track === 'engaged' ? 'Pre-Marriage' : 'Marriage'} course for two` } } }],
    payment_intent_data: { application_fee_amount: p.fee_cents, description: `Marriage Safeguards course, ${p.church}` },
    success_url: `${SITE}/marriage?paid=1#start`,
    cancel_url: `${SITE}/marriage#start`
  };
  // Both partners get the same page for the rest of the hour, so they can't easily pay twice.
  const once = `mg-pay-${Math.floor(Date.now() / 36e5)}-${hash(p.account + JSON.stringify(body))}`;
  const page = await stripe('checkout/sessions', { account: p.account, once, body });
  await rpc('mg_church_checkout_save', { p_secret: secret, p_id: page.id, p_couple: p.couple, p_account: p.account, p_price: p.price_cents, p_fee: p.fee_cents });
  return { url: page.url };
}

const actions = { connect, status, pay };
exports.handler = async event => {
  if (event.httpMethod !== 'POST') return reply(405, { message: 'Method not allowed' });
  const secret = process.env.MARRIAGE_PAYMENT_FUNCTION_SECRET;
  const token = /^Bearer (.+)$/.exec(event.headers.authorization || '')?.[1];
  if (!token) return reply(401, { message: 'Please sign in first.' });
  let action;
  try { action = JSON.parse(event.body || '{}').action; } catch (e) { /* answered below */ }
  if (!Object.hasOwn(actions, action)) return reply(400, { message: 'Unknown request' });
  if (!secret || !process.env.MARRIAGE_CONNECT_KEY) {
    console.error('marriage-church-stripe: environment variables are missing');
    return reply(500, { message: 'Payments are not set up yet.' });
  }
  try {
    return reply(200, await actions[action](token, secret));
  } catch (e) {
    if (e.forPerson) return reply(400, { message: e.message });
    console.error(`marriage-church-stripe ${action}:`, e.message);
    return reply(502, { message: 'We couldn\'t reach Stripe. Please try again in a minute.' });
  }
};
