// netlify/functions/notify-reading-invite.js
//
// Sends a push notification when someone invites you to read a plan together.
// The app calls this right after the invite is created, with the signed-in person's token.
//
// Safety: the caller's token is verified, the caller must be a joined member of the group, and a push only goes
// to people with a real pending invitation, once each (reading_group_members.notified_at).
//
// Uses env vars that already exist: FIREBASE_SERVICE_ACCOUNT_JSON (project_id, private_key, client_email)
// and SUPABASE_SERVICE_ROLE_KEY. No new secrets.

const crypto = require('crypto');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://onflrmiifjjjboeimnva.supabase.co';
const ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9uZmxybWlpZmpqamJvZWltbnZhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODczNTQ3NDUsImV4cCI6MjEwMjkzMDc0NX0.CeHfkR5PIH1dLW6JUPAoHSwx_AcQkFg0HtFQXV9jk5A';
const OPEN_URL = 'https://followingjesus.com/app#friends';

const json = (code, body) => ({ statusCode: code, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const b64u = b => Buffer.from(b).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

async function sb(path, opts = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const r = await fetch(SUPABASE_URL + '/rest/v1/' + path, Object.assign({}, opts, {
    headers: Object.assign({ apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' }, opts.headers || {})
  }));
  const t = await r.text();
  if (!r.ok) throw new Error('db ' + r.status + ' ' + t.slice(0, 200));
  return t ? JSON.parse(t) : null;
}

async function callerFromToken(token) {
  const r = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: ANON_KEY, Authorization: 'Bearer ' + token } });
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? u.id : null;
}

async function fcmAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64u(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3000 }));
  const sig = crypto.createSign('RSA-SHA256').update(head + '.' + claim).sign(sa.private_key);
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + head + '.' + claim + '.' + b64u(sig)
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('fcm auth failed');
  return j.access_token;
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'POST only' });
  try {
    const auth = (event.headers.authorization || event.headers.Authorization || '').replace(/^Bearer\s+/i, '');
    const caller = auth ? await callerFromToken(auth) : null;
    if (!caller) return json(401, { error: 'Sign in first' });
    let body = {}; try { body = JSON.parse(event.body || '{}'); } catch (e) {}
    const group = String(body.group || '');
    if (!/^[0-9a-f-]{36}$/i.test(group)) return json(400, { error: 'Bad request' });

    // 1) the caller must be a joined member of this group
    const me = await sb('reading_group_members?group_id=eq.' + group + '&user_id=eq.' + caller + '&status=eq.joined&select=user_id');
    if (!me || !me.length) return json(200, { sent: 0, reason: 'not a member' });
    const grp = await sb('reading_groups?id=eq.' + group + '&ended_at=is.null&select=title,start_date');
    if (!grp || !grp.length) return json(200, { sent: 0, reason: 'no group' });

    // 2) invitations from this caller that have not been announced yet (marked in the same step so it only goes once)
    const rows = await sb('reading_group_members?group_id=eq.' + group + '&invited_by=eq.' + caller + '&status=eq.invited&notified_at=is.null',
      { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ notified_at: new Date().toISOString() }) });
    if (!rows || !rows.length) return json(200, { sent: 0, reason: 'nothing to announce' });

    const prof = await sb('profiles?id=eq.' + caller + '&select=full_name');
    const name = (prof && prof[0] && prof[0].full_name) || 'A friend';
    const title = 'Read together';
    const text = name + ' invited you to read ' + grp[0].title + ' together.';

    const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '{}');
    if (!sa.private_key) return json(500, { error: 'Push is not configured' });
    const access = await fcmAccessToken(sa);
    let sent = 0;
    for (const row of rows) {
      const devices = await sb('push_devices?user_id=eq.' + row.user_id + '&enabled=eq.true&select=token');
      for (const d of (devices || [])) {
        const r = await fetch('https://fcm.googleapis.com/v1/projects/' + sa.project_id + '/messages:send', {
          method: 'POST', headers: { Authorization: 'Bearer ' + access, 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: { token: d.token, notification: { title, body: text }, data: { targetUrl: OPEN_URL },
            apns: { payload: { aps: { sound: 'default' } } }, android: { priority: 'HIGH' } } })
        });
        if (r.ok) sent++;
      }
    }
    return json(200, { sent });
  } catch (e) {
    console.error('notify-reading-invite', e);
    return json(500, { error: 'Could not send' });
  }
};
