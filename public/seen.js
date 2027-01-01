// Visit numbers on brain's 网站访问 card: which page, where the visit came from, which button. Only day totals are kept:
// no cookie, no visitor id, no IP. A plain file, because the price pages (seo/) don't load the app: they name themselves
// with data-page, the app calls window.seen. The key is public, the same as the form's (src/lib/submitForm.ts).
// Open /?team once to leave a device out (/?team=0 counts it again).
(() => {
  const SITE = { url: 'https://brain.protontech.co.nz/api/webhooks/web/17', key: 'z6gf7AoL2g_ErCfvl-ozYhyn_CTgFAwu' };
  // storage can be blocked; the page works without it
  const store = (s, k, v) => {
    try { return v === undefined ? s().getItem(k) : s().setItem(k, v); } catch { return null; }
  };
  const local = () => localStorage, session = () => sessionStorage;

  const here = new URL(location.href);
  if (here.searchParams.has('team')) {
    store(local, 'nzth.team', here.searchParams.get('team') === '0' ? '' : '1');
    here.searchParams.delete('team');
    history.replaceState(history.state, '', here.pathname + here.search + here.hash);
  }
  const off = location.hostname !== 'www.nztradehub.com' || window.top !== window || navigator.webdriver || store(local, 'nzth.team');

  function cameFrom() {
    const utm = (here.searchParams.get('utm_source') || '').replace(/[^\w.-]+/g, ' ').replace(/^[^a-z0-9]+/i, '').trim();
    if (utm) return utm.toLowerCase();
    if (here.searchParams.has('fbclid')) return 'facebook.com';
    try {
      const host = new URL(document.referrer).hostname.replace(/^(www|m|l|lm)\./, '');
      return host === 'nztradehub.com' ? 'direct' : host;
    } catch {
      return 'direct';
    }
  }

  let last = '';
  window.seen = (b) => {
    if (off || (b.page && b.page === last)) return;
    let from;
    if (b.page) {
      last = b.page;
      if (!store(session, 'nzth.visit')) {
        from = cameFrom();
        store(session, 'nzth.visit', '1');
      }
    }
    fetch(`${SITE.url}/seen`, {
      method: 'POST', keepalive: true, credentials: 'omit', body: JSON.stringify({ key: SITE.key, ...b, from }),
    }).catch(() => {});
  };

  const page = document.currentScript.dataset.page;
  if (page) window.seen({ page });
})();
