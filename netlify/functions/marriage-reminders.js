// netlify/functions/marriage-reminders.js, at /marriage-reminders?id=...
//
// The "Stop these reminders" link in a reminder email. Opening it shows one button, because mail
// scanners open links by themselves. Pressing it, or the mail app's own Unsubscribe button, stops them.
const { rpc } = require('./lib/marriage-server');
const page = (title, body, statusCode = 200) => ({
  statusCode,
  headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' },
  body: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><link rel="icon" href="/assets/marriage/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/marriage/touch-icon.png"><link rel="stylesheet" href="/assets/marriage/marriage.css"></head><body><header><a class="brand lockup" href="/"><span>Marriage</span><b>Safeguards</b></a></header><main><h1>${title}</h1>${body}</main></body></html>`
});
exports.handler = async event => {
  const id = event.queryStringParameters?.id || '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return page('This link is not complete', '<p>Open it again from your email. You can also turn reminders off inside your course.</p>', 400);
  if (event.httpMethod !== 'POST') return page('Stop reminder emails?', `<p>We won't remind you about your next step any more. You still get a note if your church introduces someone to walk with you.</p><form method="post" action="/marriage-reminders?id=${id}"><button type="submit">Stop reminders</button></form>`);
  try {
    await rpc('mg_church_mail_stop', { p_id: id });
  } catch (e) {
    console.error('marriage-reminders:', e.message);
    return page('That did not work', '<p>Please try again in a minute. You can also turn reminders off inside your course.</p>', 500);
  }
  return page('Reminders are off', '<p>You can turn them on again inside your course, under Your church.</p><p><a class="btn" href="/#start">Open your course</a></p>');
};
