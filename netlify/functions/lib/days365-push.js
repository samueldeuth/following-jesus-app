// Push messages for the 365 Days with Jesus app. Uses its own days365_* tables,
// so the Following Jesus app's phones and messages are never touched.
const PAGE = 2000;
const slot = (now) => new Date(Math.floor(now.getTime() / 900000) * 900000).toISOString();

async function sendMessage(m, { now = new Date(), store, fcm, deadlineMs, log = console.log }) {
  const out = { id: m.id, sent: 0, failed: 0, dead: 0 };
  if (!(await store.rpc('push_claim_run', { p_key: `365:${m.id}:${slot(now)}` }))) return { ...out, skipped: true };
  let after = 0;
  let reachedAll = false;
  for (;;) {
    if (deadlineMs && Date.now() > deadlineMs) break;
    const phones = await store.rpc('days365_due', { p_message: m.id, p_now: now.toISOString(), p_after: after, p_limit: PAGE });
    if (!Array.isArray(phones) || !phones.length) { reachedAll = true; break; }
    after = phones[phones.length - 1].device_id;
    const r = await fcm.sendMany(
      phones.map((p) => ({ token: p.token, title: m.title, body: m.body, data: { targetUrl: m.url || undefined, kind: '365_message' }, ref: p.device_id })),
      { concurrency: 50, deadlineMs, rememberImpl: async () => {} });
    out.sent += r.sent; out.failed += r.failed; out.dead += r.dead.length;
    if (r.sample) out.error = r.sample;
    if (r.okRefs.length) await store.rpc('days365_record', { p_message: m.id, p_devices: r.okRefs, p_ok: true });
    if (r.failedRefs.length) await store.rpc('days365_record', { p_message: m.id, p_devices: r.failedRefs, p_ok: false });
    for (let i = 0; i < r.dead.length; i += 50) {
      await store.remove(`days365_devices?token=in.(${r.dead.slice(i, i + 50).map((t) => encodeURIComponent(`"${t}"`)).join(',')})`)
        .catch((e) => log('[365 push] cleanup failed:', e.message));
    }
    if (r.skipped) break;
    if (phones.length < PAGE) { reachedAll = true; break; }
  }
  if (reachedAll) out.finished = await store.rpc('days365_finish', { p_message: m.id, p_now: now.toISOString() });
  return out;
}

// onlyId: a "send now" message. Without it: everything scheduled or unfinished.
async function run365({ onlyId, now = new Date(), store, fcm, budgetMs = 10 * 60 * 1000, log = console.log } = {}) {
  const deadlineMs = Date.now() + budgetMs;
  const rows = await store.select(`days365_messages?${onlyId ? `id=eq.${onlyId}&` : ''}status=in.(scheduled,sending)&select=*&order=created_at.asc`);
  const results = [];
  for (const m of rows || []) {
    try { results.push(await sendMessage(m, { now, store, fcm, deadlineMs, log })); }
    catch (e) { log(`[365 push] ${m.id} failed:`, e.message); results.push({ id: m.id, error: e.message }); }
  }
  return results;
}
module.exports = { run365, sendMessage };
