import type { SitePhotoSubmitPayload } from '@/types';
import { promo } from '@/lib/promo';

export interface SheetFormPayload {
  type: 'quote' | 'provider';
  category?: string;
  createdAt: string;
  fields?: Record<string, unknown>;
  contact?: Record<string, string>;
  /** Annotated site photo or video (image base64 or pre-uploaded video URL). */
  sitePhoto?: SitePhotoSubmitPayload;
}

const GOOGLE_SCRIPT_URL =
  import.meta.env.VITE_GOOGLE_SCRIPT_URL ??
  'https://script.google.com/macros/s/AKfycbzRFtg2TDJ-YXr8svJfb7aYzec3BlSVMe6zVJqAN01xALCUOCASdaJstv2C5c-HageJ/exec';

/** brain's 收件箱 (connect_web, workspace NZ Trade Hub): the key is public, it only says which form. */
const BRAIN = { url: 'https://brain.protontech.co.nz/api/webhooks/web/17', key: 'z6gf7AoL2g_ErCfvl-ozYhyn_CTgFAwu' };

const line = (k: string, v: unknown) => {
  const s = Array.isArray(v) ? v.filter(Boolean).join(', ') : String(v ?? '').trim();
  return s ? `${k}: ${s}` : '';
};

/** The same form, laid out as text, to brain so the team sees it together. Never fails the customer's submission. */
async function sendToBrain(p: SheetFormPayload): Promise<void> {
  const c = p.contact ?? {};
  const message = [
    line('Category', p.category),
    ...Object.entries(p.fields ?? {}).map(([k, v]) => line(k, v)),
    line('Phone', c.phone),
    line('Location', c.location),
    line('Preferred date', c.preferredDate),
    line('Notes', c.notes),
    p.sitePhoto ? `Site photo / video: ${'url' in p.sitePhoto ? p.sitePhoto.url : 'see the Google Sheet'}` : '',
  ].filter(Boolean).join('\n');
  try {
    await fetch(BRAIN.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...promo(),
        key: BRAIN.key,
        kind: p.type === 'provider' ? 'service' : 'quote',
        name: c.name ?? '',
        email: c.email ?? '',
        whatsapp: c.phone ?? '',
        message: message || '(no details)',
        page: location.href,
      }),
    });
  } catch {
    // brain down: the Sheet still has it
  }
}

/** So the Sheet keeps the phone as text: a bare 0211234567 turns into a number and loses its 0, and a + can start a formula. */
const sheetPhone = (phone = '') =>
  phone.replace(/^\+64[\s(-]*0?[\s)]*/, '0').replace(/^\+/, '00 ').replace(/^(0[34679]|\d{3})(?=\d)/, '$1 ');

/** POST JSON to Google Apps Script web app (writes a row to the linked Sheet), and a copy to brain. */
export async function submitToGoogleSheet(payload: SheetFormPayload): Promise<void> {
  void sendToBrain(payload);
  const response = await fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, contact: { ...payload.contact, phone: sheetPhone(payload.contact?.phone) } }),
  });

  const text = await response.text();
  try {
    const data = JSON.parse(text) as { ok?: boolean; error?: string };
    if (data.ok === false) {
      throw new Error(data.error || 'Submission failed');
    }
  } catch (err) {
    if (err instanceof SyntaxError) {
      if (!response.ok) {
        throw new Error('Submission failed');
      }
      return;
    }
    throw err;
  }
}
