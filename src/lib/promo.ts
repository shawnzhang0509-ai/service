// 推广链接 (brain's docs/design.md): ?r= is one of our team's links. The browser keeps it (first one wins, 30 days)
// and a random visitor id, takes it out of the address bar and tells brain it was opened, once.
const KEY = 'brain.promo';
const SEEN = 'https://brain.protontech.co.nz/api/promo/seen';

export function promo(): { r: string; v: string } | null {
  try {
    const k = JSON.parse(localStorage.getItem(KEY) || 'null') as { r: string; v: string; at: number } | null;
    return k && Date.now() - k.at < 30 * 864e5 ? { r: k.r, v: k.v } : null;
  } catch {
    return null;
  }
}

export function promoOpen() {
  const u = new URL(location.href);
  const r = u.searchParams.get('r');
  if (!r) return;
  u.searchParams.delete('r');
  history.replaceState(history.state, '', u.pathname + u.search + u.hash);
  if (promo() || !/^[a-z0-9]{8}$/.test(r)) return;
  const v = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
  try {
    localStorage.setItem(KEY, JSON.stringify({ r, v, at: Date.now() }));
  } catch {
    return;
  }
  fetch(SEEN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ r, v, kind: 'open' }) }).catch(() => {});
}
