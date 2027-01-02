// followingjesus.com/go/<name>: the addresses inside Samuel's printed QR codes.
// Counts the scan, then sends the person to wherever the code points today (changed at /qr-codes, kept in qr_links).
// These are printed in books, so this must ALWAYS send people somewhere, even if the database is down.
const SUPABASE_URL = 'https://onflrmiifjjjboeimnva.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_b0UyXTrDU7auO-eJHZEQmQ_fs2uZM-C';
const SITE = 'https://followingjesus.com';
// Used only when the database doesn't answer. Add each newly printed code here too.
const BACKUP = {
  app: '/get-app', samuel: '/samuel', 365: '/365', baptism: '/downloads/Water-Baptism-Certificate.pdf',
  miracles: 'https://www.youtube.com/playlist?list=PLvSrHleKJ3ddi6jLg9hOK9ymlZZcNVLT5',
  wealth: 'https://www.youtube.com/playlist?list=PL8VcbgoapgDjZglbMLv-vpSJ56C6eNBXl',
};
// The app code skips the page in between: phones go straight to their own store. Computers still get /get-app.
const STORE = {
  iphone: 'https://apps.apple.com/us/app/following-jesus/id1460179217',
  android: 'https://play.google.com/store/apps/details?id=com.customchurchapps.appazzfb19a',
};
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|whatsapp|monitor|uptime|curl|wget|python/i;

export default async (req, context) => {
  const slug = decodeURIComponent((context.params && context.params.slug) || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40);
  const ua = req.headers.get('user-agent') || '', g = context.geo || {};
  const count = req.method === 'GET' && !BOT.test(ua) && !/prefetch/i.test(req.headers.get('sec-purpose') || req.headers.get('purpose') || '');
  const device = /iphone|ipad|ipod/i.test(ua) ? 'iphone' : /android/i.test(ua) ? 'android' : /windows|macintosh|linux|cros/i.test(ua) ? 'computer' : 'other';
  let to = null;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/qr_open`, {
      method: 'POST', signal: AbortSignal.timeout(3000),
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify({
        p_slug: slug, p_count: count, p_country: g.country?.code || null,
        p_region: g.subdivision?.name || g.subdivision?.code || null, p_city: g.city || null,
        p_device: device,
      }),
    });
    if (!r.ok) throw new Error('database ' + r.status);
    to = await r.json();
  } catch (e) {
    console.error('go', slug, e.message);
    to = Object.hasOwn(BACKUP, slug) ? BACKUP[slug] : null;
  }
  if (to === '/get-app' && STORE[device]) to = STORE[device];
  return new Response(null, { status: 302, headers: { Location: new URL(to || '/', SITE).href, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
};
export const config = { path: '/go/:slug' };
