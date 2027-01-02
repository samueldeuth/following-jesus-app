// followingjesus.com/samuel: the page behind the "Connect with Samuel" QR code on the back of the books.
// The links come from the database, edited at /qr-codes. If it doesn't answer, the BACKUP list below is shown.
const SUPABASE_URL = 'https://onflrmiifjjjboeimnva.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_b0UyXTrDU7auO-eJHZEQmQ_fs2uZM-C';
const BACKUP = {
  social: [
    { n: 'Samuel', u: 'https://www.instagram.com/samueldeuth' }, { n: 'Katie', u: 'https://www.instagram.com/katiedeuth' },
    { n: 'YouTube', u: 'https://www.youtube.com/samueldeuthofficial' }, { n: 'Facebook', u: 'https://www.facebook.com/samueldeuth' }, { n: 'X', u: 'https://x.com/samueldeuth' },
  ],
  links: [
    { n: 'Following Jesus app', u: '/get-app' }, { n: 'Following Jesus books for churches', u: 'https://followingjesusbook.com/' },
    { n: 'All our books on Amazon', u: 'https://www.amazon.com/Samuel-Deuth/e/B0190PGFMM' }, { n: 'Latest blog and resources', u: 'https://www.samueldeuth.com/blog' },
    { n: 'Awaken Church', u: 'https://awakenchurch.com/' },
  ],
};
// Social icons from Simple Icons (CC0). "web" is for any other address.
const ICON = { ...{"instagram":"M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077","youtube":"M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z","facebook":"M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z","x":"M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z","tiktok":"M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"}, web: 'M10.600 13.400a1 1 0 0 1-1.400 1.400 5 5 0 0 1 0-7.100l3.500-3.500a5 5 0 0 1 7.100 7.100l-1.500 1.500a7 7 0 0 0-.4-2.400l.4-.5a3 3 0 0 0-4.200-4.200l-3.500 3.500a3 3 0 0 0 0 4.200zm2.800-4.200a1 1 0 0 1 1.400 0 5 5 0 0 1 0 7.100l-3.500 3.500a5 5 0 0 1-7.100-7.100l1.500-1.500c0 .8.1 1.600.4 2.400l-.4.5a3 3 0 0 0 4.200 4.200l3.500-3.500a3 3 0 0 0 0-4.200 1 1 0 0 1 0-1.400z' };
const PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Connect with Samuel & Katie Deuth</title><meta name="description" content="We’re passionate about seeing the Good News about Jesus preached and the whole world discipled.">
<link rel="canonical" href="https://followingjesus.com/samuel"><meta name="theme-color" content="#1c1c1c"><link rel="icon" href="/favicon.ico">
<meta property="og:title" content="Connect with Samuel & Katie Deuth"><meta property="og:description" content="Books, resources, and ways to connect."><meta property="og:image" content="https://followingjesus.com/assets/samuel-katie-deuth.jpg"><meta property="og:url" content="https://followingjesus.com/samuel">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Arimo:wght@700&family=Inter:wght@400;600&display=swap">
<style>
*{box-sizing:border-box}body{margin:0;background:#1c1c1c;color:#111;font:400 17px/1.5 Inter,system-ui,sans-serif}
main{max-width:560px;margin:auto;background:#fff;min-height:100vh;min-height:100svh}main>img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover}
header{background:#1c1c1c;color:#fff;padding:26px 24px 28px}h1{font:700 36px/1.05 Arimo,Arial,sans-serif;letter-spacing:-.045em;margin:0 0 12px;text-wrap:balance}header p{margin:0;color:#d5d5d5}
.so{display:flex;flex-wrap:wrap;gap:14px 2px;margin:24px -8px 0}.so a{width:66px;color:#fff;text-decoration:none;font-size:13px;font-weight:600;text-align:center;line-height:1.3;overflow-wrap:anywhere}.so span{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:#fff;color:#1c1c1c;margin:0 auto 7px}.so svg{width:25px;height:25px;fill:currentColor}.so a:hover span{background:#e0b455}
nav{padding:6px 24px calc(40px + env(safe-area-inset-bottom))}
nav a{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:66px;padding:10px 0;border-bottom:1px solid #d9d9d9;color:#111;text-decoration:none;font-weight:600;overflow-wrap:anywhere}nav a:after{content:"";flex:none;width:9px;height:9px;border:solid #111;border-width:2px 2px 0 0;transform:rotate(45deg);margin-right:4px}
nav a:hover{text-decoration:underline;text-underline-offset:4px}:focus-visible{outline:3px solid #c89b3c;outline-offset:2px}
@media(max-width:350px){.so{gap:14px 0}.so a{width:57px;font-size:11.5px}.so span{width:46px;height:46px}}
</style></head><body><main>
<img src="/assets/samuel-katie-deuth.jpg" alt="Samuel and Katie Deuth" width="755" height="424">
<header><h1>Connect with Samuel & Katie Deuth</h1><p>We’re passionate about seeing the Good News about Jesus preached and the whole world discipled!</p>__SOCIAL__</header>
<nav aria-label="Links">__LINKS__</nav></main><script src="/fj-track.js" defer></script></body></html>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const good = (x) => x && typeof x.n === 'string' && x.n && /^(https:\/\/|\/(?!\/))/.test(x.u || '');
const SITES = [['instagram', /(^|\.)instagram\.com$/, 'Instagram'], ['youtube', /(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'], ['facebook', /(^|\.)(facebook|fb)\.com$/, 'Facebook'], ['x', /(^|\.)(x|twitter)\.com$/, 'X'], ['tiktok', /(^|\.)tiktok\.com$/, 'TikTok']];
function site(u) { let h = ''; try { h = new URL(u, 'https://followingjesus.com').hostname; } catch {} return SITES.find(([, r]) => r.test(h)) || ['web']; }
export function build(d) {
  const social = (d?.social || []).filter(good).map((x) => {
    const [k, , say] = site(x.u), full = !say || x.n.toLowerCase().includes(say.toLowerCase()) ? x.n : `${x.n} on ${say}`;
    return `<a href="${esc(x.u)}" aria-label="${esc(full)}" data-track="Bio: ${esc(full)}"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg></span>${esc(x.n)}</a>`;
  }).join('');
  const links = (d?.links || []).filter(good).map((x) => `<a href="${esc(x.u)}" data-track="Bio: ${esc(x.n)}">${esc(x.n)}</a>`).join('\n');
  return PAGE.replace('__SOCIAL__', () => (social ? `<div class="so">${social}</div>` : '')).replace('__LINKS__', () => links);
}
export default async () => {
  let d = null;
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/bio_links`, { method: 'POST', signal: AbortSignal.timeout(3000), headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY }, body: '{}' });
    if (!r.ok) throw new Error('database ' + r.status);
    d = await r.json();
  } catch (e) { console.error('samuel', e.message); }
  return new Response(build(d || BACKUP), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
};
export const config = { path: '/samuel' };
