// netlify/functions/marriage-church-alert.js
//
// Emails a church's admins when a new couple connects with their church in the
// Marriage Safeguards course, so they can assign a facilitator. Runs every 5
// minutes (see netlify.toml). The database picks who hears about each couple:
// admins for the whole church, and the admins of the couple's campus.
//
// The email has first names and the campus only. No answers, results or progress.
//
// Environment variables, both already used by other functions:
//   RESEND_API_KEY                    sends the email
//   MARRIAGE_PAYMENT_FUNCTION_SECRET  lets the database know it is us (see marriage-stripe-webhook.js)
const SUPABASE_URL = 'https://onflrmiifjjjboeimnva.supabase.co';
const SUPABASE_KEY = 'sb_publishable_b0UyXTrDU7auO-eJHZEQmQ_fs2uZM-C';
const FROM_EMAIL = 'Marriage Safeguards <approvals@mail.followingjesus.com>';
const DASHBOARD = 'https://marriagesafeguards.com/marriagedashboard';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

async function rpc(name, args) {
  const res = await fetch(`${process.env.MARRIAGE_SUPABASE_URL || SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args)
  });
  if (!res.ok) throw new Error(`${name} failed (${res.status})`);
  return res.status === 204 ? null : res.json();
}

function email(a, person) {
  const where = a.campus ? `${a.church}, ${a.campus}` : a.church;
  const todo = [a.has_leader ? 'Check that the right facilitator is assigned' : 'Assign a facilitator', a.church_pays && 'Pay for their course so they can start'].filter(Boolean);
  const wedding = a.track === 'engaged' && a.wedding_date ? ` Their wedding is ${day(a.wedding_date)}.` : '';
  return {
    subject: `A new couple is starting at ${where}`.replace(/[\r\n]+/g, ' '),
    html: `<!DOCTYPE html><html><head><meta charset="UTF-8"></head><body style="margin:0;background:#eeefea;color:#2b2622"><div style="font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;max-width:520px;margin:0 auto;padding:28px 20px">
<p style="font-size:22px;margin:0 0 20px"><span style="font-family:Georgia,serif;color:#66564d">Marriage</span> <strong style="color:#c04126">Safeguards</strong></p>
<div style="background:#fff;border:1px solid #d8d3cb;border-radius:6px;padding:24px"><p style="margin-top:0">Hi ${esc(person.name)},</p>
<p>${esc(a.names)} just connected with ${esc(where)} for ${a.plan ? esc(a.plan) : `the ${a.track === 'engaged' ? 'Pre-Marriage' : 'Marriage'} course`}.${wedding}</p>
<p style="margin-bottom:4px"><strong>What to do next</strong></p><ul style="margin-top:0;padding-left:20px">${todo.map(t => `<li>${t}</li>`).join('')}</ul>
<p style="margin:24px 0 0"><a href="${DASHBOARD}" style="background:#c04126;color:#fff;padding:12px 24px;text-decoration:none;border-radius:30px;display:inline-block;font-weight:bold">Open your dashboard</a></p></div>
<p style="color:#66564d;font-size:14px">You get this because you help run the marriage course at ${esc(a.church)}.</p></div></body></html>`
  };
}

async function send(a, person, key) {
  const res = await fetch(process.env.MARRIAGE_EMAIL_URL || 'https://api.resend.com/emails', {
    method: 'POST',
    // The key stops a second copy if we have to try this couple's alert again.
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `mg-${a.id}-${person.email}` },
    body: JSON.stringify({ from: FROM_EMAIL, to: person.email, reply_to: 'info@followingjesusbook.com', ...email(a, person) })
  });
  if (!res.ok) throw new Error(`Email refused (${res.status})`);
}

exports.handler = async () => {
  const { RESEND_API_KEY: key, MARRIAGE_PAYMENT_FUNCTION_SECRET: secret } = process.env;
  if (!key || !secret) {
    console.error('marriage-church-alert: environment variables are missing');
    return { statusCode: 500, body: 'Not set up' };
  }
  let sent = 0, failed = 0;
  for (const a of await rpc('mg_church_alerts_due', { p_secret: secret })) {
    try {
      for (const person of a.to) await send(a, person, key);
      await rpc('mg_church_alert_sent', { p_secret: secret, p_id: a.id });
      sent++;
    } catch (e) {
      failed++;
      console.error('marriage-church-alert:', a.id, e.message);
    }
  }
  return { statusCode: 200, body: JSON.stringify({ sent, failed }) };
};
exports.email = email;
