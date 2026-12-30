// Is the 365 Days app in the stores yet? /365 and the landing page ask this, so download
// buttons turn on by themselves the day each store publishes the app. Public, no keys.
const IOS = '6853965246', ANDROID = 'com.followingjesus.days365';
const get = (u) => fetch(u, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; followingjesus.com)' }, signal: AbortSignal.timeout(6000) });

async function ios() {
  const r = await get(`https://itunes.apple.com/lookup?id=${IOS}&country=us`);
  const j = await r.json();
  return r.ok && j.resultCount > 0 ? `https://apps.apple.com/app/id${IOS}` : null;
}
async function android() {
  const url = `https://play.google.com/store/apps/details?id=${ANDROID}`;
  const r = await get(url + '&hl=en&gl=US');
  return r.status === 200 && (await r.text()).includes(ANDROID) ? url : null;
}

exports.handler = async () => {
  const [a, b] = await Promise.allSettled([ios(), android()]);
  const v = (x) => (x.status === 'fulfilled' ? x.value : null);
  const failed = a.status === 'rejected' || b.status === 'rejected';
  if (failed) console.error('days365-stores', a.reason || '', b.reason || '');
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=300',
      'Netlify-CDN-Cache-Control': `public, s-maxage=${failed ? 60 : 1800}`,
    },
    body: JSON.stringify({ ios: v(a), android: v(b) }),
  };
};
