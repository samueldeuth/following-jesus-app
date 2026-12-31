// netlify/functions/marriage-church-link.js
//
// marriagesafeguards.com/awaken opens that church's sign-up, the same page as /?church=awaken.
// _redirects sends every one-word address there that isn't a page of ours. What follows the "?",
// such as a campus, comes along. A word that isn't a church shows the home page as "not found".
// Needs no environment variables.
const SITE = 'https://marriagesafeguards.com';
const SUPABASE_URL = 'https://onflrmiifjjjboeimnva.supabase.co';
const SUPABASE_KEY = 'sb_publishable_b0UyXTrDU7auO-eJHZEQmQ_fs2uZM-C';

// The same shape the database allows, see mg_church_set_name.
const nameFrom = path => {
  const n = String(path || '').replace(/^\/+|\/+$/g, '').toLowerCase();
  return n.length >= 3 && n.length <= 30 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(n) ? n : null;
};

async function isChurch(name) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/mg_church_peek`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_code: name })
  });
  if (!res.ok) throw new Error(`mg_church_peek failed (${res.status})`);
  return (await res.json())?.kind === 'couple';
}

exports.handler = async event => {
  const name = nameFrom(event.path);
  let found = false;
  if (name) {
    // If the database doesn't answer, go on to the sign-up page, which can try again.
    try { found = await isChurch(name); } catch (e) { found = true; console.error('marriage-church-link:', e.message); }
  }
  if (found) {
    const q = new URLSearchParams(event.rawQuery || '');
    q.set('church', name);
    return { statusCode: 302, headers: { Location: `${SITE}/?${q}`, 'Cache-Control': 'no-store' }, body: '' };
  }
  const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' };
  try {
    return { statusCode: 404, headers, body: await (await fetch(`${SITE}/`)).text() };
  } catch (e) {
    return { statusCode: 404, headers, body: `<!DOCTYPE html><title>Page not found</title><p>Page not found. <a href="${SITE}/">Go to Marriage Safeguards</a></p>` };
  }
};
