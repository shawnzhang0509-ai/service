import type { Attachment } from '@/types';
import { promo } from '@/lib/promo';
import { uploadFile } from '@/lib/uploadFile';

export interface FormPayload {
  type: 'quote' | 'provider';
  category?: string;
  createdAt: string;
  fields?: Record<string, unknown>;
  contact?: Record<string, string>;
}

const GOOGLE_SCRIPT_URL =
  import.meta.env.VITE_GOOGLE_SCRIPT_URL ??
  'https://script.google.com/macros/s/AKfycbzRFtg2TDJ-YXr8svJfb7aYzec3BlSVMe6zVJqAN01xALCUOCASdaJstv2C5c-HageJ/exec';

/** brain's 客户 page (connect_web, workspace NZ Trade Hub): the key is public, it only says which form. */
const BRAIN = {
  url: import.meta.env.VITE_BRAIN_URL ?? 'https://brain.protontech.co.nz/api/webhooks/web/17',
  key: import.meta.env.VITE_BRAIN_KEY ?? 'z6gf7AoL2g_ErCfvl-ozYhyn_CTgFAwu',
};

declare global {
  interface Window {
    /** public/seen.js: a page looked at or a button tapped, for brain's visit numbers. */
    seen?: (b: { page?: string; act?: string }) => void;
  }
}

/** brain answers in a blink. If it doesn't, the customer isn't kept waiting for the sake of a photo. */
const TICKET_MS = 15_000;

const line = (k: string, v: unknown) => {
  const s = Array.isArray(v) ? v.filter(Boolean).join(', ') : String(v ?? '').trim();
  return s ? `${k}: ${s}` : '';
};

/** The same form, laid out as text, to brain so the team sees it together. Never fails the customer's submission.
 *  Gives the ticket that lets its file in, or '' when brain didn't take the form. */
async function sendToBrain(p: FormPayload): Promise<string> {
  const c = p.contact ?? {};
  const message = [
    line('Category', p.category),
    ...Object.entries(p.fields ?? {}).map(([k, v]) => line(k, v)),
    line('Phone', c.phone),
    line('Location', c.location),
    line('Preferred date', c.preferredDate),
    line('Notes', c.notes),
  ].filter(Boolean).join('\n');
  try {
    const response = await fetch(BRAIN.url, {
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
    const data = await response.json() as { ticket?: string };
    return data.ticket ?? '';
  } catch {
    return ''; // brain down: the Sheet still has it
  }
}

/** The file to brain, where it shows under the form it came with. */
async function sendFile(ticket: Promise<string>, { file, fileName }: Attachment, onUpload?: (percent: number) => void): Promise<boolean> {
  const late = new Promise<string>((resolve) => { window.setTimeout(resolve, TICKET_MS, ''); });
  const got = await Promise.race([ticket, late]);
  return !!got && uploadFile(`${BRAIN.url}/files?${new URLSearchParams({ ticket: got, name: fileName })}`, file, onUpload);
}

/** So the Sheet keeps the phone as text: a bare 0211234567 turns into a number and loses its 0, and a + can start a formula. */
const sheetPhone = (phone = '') =>
  phone.replace(/^\+64[\s(-]*0?[\s)]*/, '0').replace(/^\+/, '00 ').replace(/^(0[34679]|\d{3})(?=\d)/, '$1 ');

/** POST JSON to Google Apps Script web app (writes a row to the linked Sheet). */
async function sendToSheet(p: FormPayload): Promise<void> {
  const response = await fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...p, contact: { ...p.contact, phone: sheetPhone(p.contact?.phone) } }),
  });

  // Google's own error pages are not JSON, so they throw here too
  const data = await response.json() as { ok?: boolean; error?: string };
  if (!data.ok) throw new Error(data.error || 'Submission failed');
}

/** The words go to the Sheet and to brain at once and never wait for the file. False: the form is in, its file isn't. */
export async function submitForm(form: FormPayload, file?: Attachment | null, onUpload?: (percent: number) => void): Promise<boolean> {
  // written before the file goes up, so it says how to tell; first, as brain keeps 2,000 characters
  const named = (where: string): FormPayload =>
    file ? { ...form, fields: { attachment: `${file.fileName}（${where}没有就是没传上，请客人再发）`, ...form.fields } } : form;
  const ticket = sendToBrain(named('下面'));
  const uploaded = !file || sendFile(ticket, file, onUpload);
  await sendToSheet(named('在 brain「客户」看，那里'));
  window.seen?.({ act: form.type === 'provider' ? '师傅报名成功' : '报价发出成功' });
  return uploaded;
}
