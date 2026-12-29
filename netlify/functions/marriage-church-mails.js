// netlify/functions/marriage-church-mails.js
//
// Sends the follow-up emails for couples who connected with a church: a welcome, an introduction to
// their facilitators, and a reminder after ten quiet days. Runs every 5 minutes (see netlify.toml).
// The database decides who gets what, and sends nothing until mg_pay_settings.church_mails is true.
// The words are in assets/marriage/mail.js, which the church dashboard also uses for its preview.
//
// Environment variables, both already used by marriage-church-alert.js. Don't add new ones.
const { rpc } = require('./lib/marriage-server');
const { write } = require('../../assets/marriage/mail.js');

async function send(a, key) {
  const m = write(a), from = a.church.replace(/[^\p{L}\p{N} .&'-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  const res = await fetch(process.env.MARRIAGE_EMAIL_URL || 'https://api.resend.com/emails', {
    method: 'POST',
    // The key stops a second copy if we have to try this email again.
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `mgm-${a.id}` },
    body: JSON.stringify({
      from: `"Marriage Safeguards for ${from || 'your church'}" <approvals@mail.followingjesus.com>`,
      to: a.email, reply_to: a.reply || 'info@followingjesusbook.com', subject: m.subject, html: m.html, text: m.text,
      ...(m.stop && { headers: { 'List-Unsubscribe': `<${m.stop}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } })
    })
  });
  if (!res.ok) throw new Error(`Email refused (${res.status})`);
}

exports.handler = async () => {
  const { RESEND_API_KEY: key, MARRIAGE_PAYMENT_FUNCTION_SECRET: p_secret } = process.env;
  if (!key || !p_secret) {
    console.error('marriage-church-mails: environment variables are missing');
    return { statusCode: 500, body: 'Not set up' };
  }
  let sent = 0, failed = 0;
  for (const a of await rpc('mg_church_mails_due', { p_secret })) {
    try {
      await send(a, key);
      await rpc('mg_church_mail_sent', { p_secret, p_id: a.id });
      sent++;
    } catch (e) {
      failed++;
      console.error('marriage-church-mails:', a.id, e.message);
    }
    await new Promise(r => setTimeout(r, 120)); // Stay under the email service's rate limit.
  }
  return { statusCode: 200, body: JSON.stringify({ sent, failed }) };
};
