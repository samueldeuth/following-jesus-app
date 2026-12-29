// Temporary: checks what the Stripe key for churches' accounts may do. It creates nothing: the
// country "ZZ" doesn't exist, so Stripe refuses it once past the permission check.
const crypto = require('crypto');
exports.handler = async event => {
  if (crypto.createHash('sha256').update(event.headers['x-check'] || '').digest('hex') !== 'd64653e086433e109b1cb463f9a9023e493579647550e708fb579bba556c082d') return { statusCode: 404, body: '' };
  const out = {};
  const ask = async (name, path, version, body) => {
    const v2 = path.startsWith('v2');
    const res = await fetch('https://api.stripe.com/' + path, { method: body ? 'POST' : 'GET', body,
      headers: { Authorization: 'Bearer ' + process.env.MARRIAGE_CONNECT_KEY, 'Stripe-Version': version, ...(body && { 'Content-Type': v2 ? 'application/json' : 'application/x-www-form-urlencoded' }) } });
    const e = (await res.json()).error;
    out[name] = [res.status, e?.code, e?.message?.replace(/[rs]k_live_\S+/g, '(key)')];
  };
  await ask('v1 read', 'v1/accounts?limit=1', '2026-01-28.clover');
  await ask('v2 read', 'v2/core/accounts?limit=1', '2026-12-16.endive');
  await ask('v1 create', 'v1/accounts', '2026-01-28.clover', 'country=ZZ&controller[fees][payer]=account&controller[losses][payments]=stripe&controller[requirement_collection]=stripe&controller[stripe_dashboard][type]=full');
  await ask('v2 create', 'v2/core/accounts', '2026-12-16.endive', JSON.stringify({ display_name: 'Check', dashboard: 'full', identity: { country: 'ZZ' }, configuration: { merchant: { capabilities: { card_payments: { requested: true } } } }, defaults: { responsibilities: { fees_collector: 'stripe', losses_collector: 'stripe' } } }));
  await ask('account link', 'v1/account_links', '2026-01-28.clover', 'account=acct_0000000000000000&type=account_onboarding&refresh_url=https://followingjesus.com&return_url=https://followingjesus.com');
  await ask('fees read', 'v1/application_fees?limit=1', '2026-01-28.clover');
  return { statusCode: 200, body: JSON.stringify(out, null, 1) };
};
