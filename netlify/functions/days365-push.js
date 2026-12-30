// The "Send a message" box on 365-admin.html. Super admin only.
const store = require('./lib/push-store');
const { getCallerInfo, triggerBackground } = require('./lib/push-admin');

const reply = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

function check({ title, body, url, localAt }) {
  title = String(title || '').trim(); body = String(body || '').trim(); url = String(url || '').trim();
  if (!title || !body) return { error: 'Add a title and a message.' };
  if (title.length > 80) return { error: 'Keep the title under 80 characters.' };
  if (body.length > 300) return { error: 'Keep the message under 300 characters.' };
  if (url && !/^#\/[a-z0-9/]{1,40}$/.test(url) && !/^https:\/\/[^\s"'<>]{4,500}$/.test(url)) return { error: 'The link needs to start with https://' };
  if (localAt && (!/^20\d\d-\d\d-\d\dT[0-2]\d:[0-5]\d$/.test(localAt) || isNaN(new Date(localAt + 'Z')))) return { error: 'Pick a date and time.' };
  return { row: { title, body, url: url || null, local_at: localAt || null } };
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
  const { role, userId } = await getCallerInfo(event);
  if (role !== 'super_admin') return reply(403, { error: 'Not authorized.' });
  let input;
  try { input = JSON.parse(event.body || '{}'); } catch (e) { return reply(400, { error: 'Something went wrong. Please try again.' }); }
  const { error, row } = check(input);
  if (error) return reply(400, { error });
  const test = input.test === true;
  if (test) row.local_at = null;
  try {
    const phones = await store.count(`days365_devices${test ? `?user_id=eq.${userId}` : ''}`);
    if (!phones) return reply(200, { phones: 0, error: test ? 'Your phone isn’t set up for messages yet. Open the 365 app on it and turn messages on in Profile.' : 'No phones have messages turned on yet.' });
    // Something scheduled for a time that has already passed everywhere would never go out
    if (row.local_at && new Date(row.local_at + ':00Z').getTime() + 12 * 3600000 < Date.now()) return reply(400, { error: 'That time has already passed.' });
    const m = await store.insert('days365_messages', { ...row, only_user: test ? userId : null, created_by: userId, status: row.local_at ? 'scheduled' : 'sending' });
    if (!row.local_at) {
      try { await triggerBackground({ days365MessageId: m.id }); }
      catch (e) {
        await store.patch(`days365_messages?id=eq.${m.id}`, { status: 'canceled', finished_at: new Date().toISOString() }).catch(() => {});
        console.error('[365 push] start failed:', e.message);
        return reply(502, { error: 'The message didn’t send. Please try again.' });
      }
    }
    return reply(200, { id: m.id, phones, scheduled: !!row.local_at });
  } catch (e) { console.error('[365 push]', e); return reply(502, { error: 'The message didn’t send. Please try again.' }); }
};
exports.check = check;
