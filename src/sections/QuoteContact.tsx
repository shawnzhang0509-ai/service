import { useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { processMediaFile } from '@/lib/processMedia';
import type { TKey } from '@/i18n/translations';
import type { SitePhotoPayload } from '@/types';

export interface Contact {
  name: string;
  phone: string;
  /** Suburb of the job; where from, for a move. */
  area: string;
  to: string;
  notes: string;
}

type Field = keyof Contact;

const MEDIA_ERRORS: Record<string, TKey> = {
  INVALID_TYPE: 'photo_err_type',
  NOT_IMAGE: 'photo_err_type',
  VIDEO_TOO_LARGE: 'photo_err_video',
};
const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/webm,video/quicktime';

function Row({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div className="border-b border-gray-100 last:border-0">
      <label className="flex min-h-[52px] items-center gap-3 px-4">
        <span className="w-14 shrink-0 text-[15px] text-gray-600">{label}</span>
        {children}
      </label>
      {error && <p className="px-4 pb-2 text-sm font-medium text-red-600">{error}</p>}
    </div>
  );
}

interface Props {
  /** The send button sits outside, in the bar at the bottom of the screen: it submits this form by id. */
  id: string;
  moving: boolean;
  contact: Contact;
  onChange: (contact: Contact) => void;
  media: SitePhotoPayload | null;
  onMedia: (media: SitePhotoPayload | null) => void;
  disabled: boolean;
  onSend: () => void;
}

/** The only typing in the quote: name, phone, suburb. A note and a photo are optional. */
export default function QuoteContact({ id, moving, contact, onChange, media, onMedia, disabled, onSend }: Props) {
  const { t } = useLanguage();
  const [errors, setErrors] = useState<Partial<Record<Field, TKey>>>({});
  const [mediaError, setMediaError] = useState<TKey | null>(null);
  const [opening, setOpening] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (opening) return; // or the photo would be left out
    const digits = contact.phone.replace(/\D/g, '').length;
    const wrong: Partial<Record<Field, TKey>> = {};
    if (!contact.name.trim()) wrong.name = 'err_name';
    if (digits < 7 || digits > 15) wrong.phone = 'err_phone';
    if (!contact.area.trim()) wrong.area = 'err_area';
    if (moving && !contact.to.trim()) wrong.to = 'err_area';
    setErrors(wrong);
    const first = Object.keys(wrong)[0];
    if (first) formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
    else onSend();
  };

  // Enter moves on to the next box; the last one sends. Enter that only confirms Chinese typing does neither.
  const onEnter = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing || !(e.target instanceof HTMLInputElement)) return;
    const boxes = [...e.currentTarget.querySelectorAll<HTMLInputElement>('input[name]')];
    const next = boxes[boxes.indexOf(e.target) + 1];
    if (next) {
      e.preventDefault();
      next.focus();
    }
  };

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setMediaError(null);
    setOpening(true);
    try {
      onMedia(await processMediaFile(file));
    } catch (err) {
      setMediaError(MEDIA_ERRORS[err instanceof Error ? err.message : ''] ?? 'photo_err_read');
    } finally {
      setOpening(false);
      input.value = '';
    }
  };

  const box = (name: Field, label: TKey, placeholder: TKey, more?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <Row label={t(label)} error={errors[name] && t(errors[name])}>
      <input
        name={name}
        value={contact[name]}
        onChange={(e) => {
          onChange({ ...contact, [name]: e.target.value });
          if (errors[name]) setErrors({ ...errors, [name]: undefined });
        }}
        placeholder={t(placeholder)}
        aria-invalid={!!errors[name]}
        enterKeyHint="next"
        className="min-w-0 flex-1 bg-transparent py-3 text-base text-gray-900 outline-none placeholder:text-gray-400"
        {...more}
      />
    </Row>
  );

  return (
    <form id={id} ref={formRef} onSubmit={send} onKeyDown={onEnter} noValidate>
      <fieldset disabled={disabled} className="ml-10 min-w-0 max-w-md overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200 focus-within:ring-teal-500">
        {box('name', 'f_name', 'ph_name', { autoComplete: 'name' })}
        {box('phone', 'f_phone', 'ph_phone', { type: 'tel', autoComplete: 'tel' })}
        {moving
          ? <>{box('area', 'f_from', 'ph_from')}{box('to', 'f_to', 'ph_to')}</>
          : box('area', 'f_area', 'ph_area', { autoComplete: 'address-level2' })}
        {box('notes', 'f_notes', 'ph_notes', { enterKeyHint: 'send' })}
        {media ? (
          <div className="flex items-center gap-3 px-4 py-3">
            {/* #t: without it a video is a black square on an iPhone */}
            {media.mediaKind === 'video'
              ? <video src={`${media.previewUrl}#t=0.001`} preload="metadata" muted playsInline className="h-14 w-14 rounded-lg bg-black object-cover" />
              : <img src={media.previewUrl} alt="" className="h-14 w-14 rounded-lg object-cover" />}
            <span className="min-w-0 flex-1 truncate text-[15px] text-gray-700">{media.fileName}</span>
            <button type="button" onClick={() => onMedia(null)} className="flex min-h-11 items-center gap-1 px-1 text-[15px] text-gray-600">
              <Trash2 className="h-4 w-4" aria-hidden /> {t('photo_remove')}
            </button>
          </div>
        ) : (
          <Row label={t('f_photo')} error={mediaError ? t(mediaError) : undefined}>
            <span className="flex flex-1 cursor-pointer items-center gap-2.5 py-2.5">
              <Camera className="h-5 w-5 shrink-0 text-teal-700" aria-hidden />
              <span className="leading-tight">
                <span className="block text-base font-medium text-teal-800">{t(opening ? 'photo_busy' : 'photo_add')}</span>
                <span className="block text-[13px] text-gray-500">{t('photo_tip')}</span>
              </span>
            </span>
            <input type="file" accept={ACCEPT} onChange={pick} disabled={opening} className="sr-only" />
          </Row>
        )}
      </fieldset>
    </form>
  );
}
