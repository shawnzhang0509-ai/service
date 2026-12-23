import { useRef, useState, type ChangeEvent, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Check, CircleCheck, FileText, Loader2, Trash2, Upload } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { usePageHead } from '@/hooks/use-page-head';
import { services } from '@/data/services';
import { EMAIL } from '@/data/site';
import { compressImageFile } from '@/lib/compressImage';
import { submitToGoogleSheet } from '@/lib/submitForm';
import type { TKey } from '@/i18n/translations';
import type { SitePhotoSubmitPayload } from '@/types';

const PDF_MAX_BYTES = 8 * 1024 * 1024;

const WORK = services.map((s) => s.name);
const EXPERIENCE: TKey[] = ['exp_1_3', 'exp_3_5', 'exp_5_10', 'exp_10'];
const INSURANCE: TKey[] = ['ins_yes', 'ins_no', 'ins_applying'];
const LICENCES: TKey[] = ['lic_elec', 'lic_plumb', 'lic_lbp', 'lic_other', 'lic_none'];
const HOURS: TKey[] = ['hours_weekday', 'hours_evening', 'hours_weekend', 'hours_any'];

function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** A PDF as it is, a photo made smaller. Throws on anything else, and on a photo this browser cannot open. */
async function toUpload(file: File): Promise<SitePhotoSubmitPayload> {
  if (file.type === 'application/pdf' && file.size <= PDF_MAX_BYTES) {
    return { base64: await readAsBase64(file), mimeType: file.type, fileName: file.name };
  }
  const { base64, mimeType, fileName } = await compressImageFile(file);
  return { base64, mimeType, fileName };
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-6 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-gray-200 sm:p-7">
      <h2 className="text-xl font-bold text-gray-900">{title}</h2>
      {children}
    </section>
  );
}

/** Buttons to tap: one answer, or as many as fit. Tapping again takes it back. */
function Choices({ label, options, picked, onPick, many, emoji }: {
  label: string;
  options: TKey[];
  picked: TKey[];
  onPick: (picked: TKey[]) => void;
  many?: boolean;
  emoji?: string[];
}) {
  const { t } = useLanguage();
  return (
    <fieldset>
      <legend className="text-base font-medium text-gray-900">{label}</legend>
      <div className={`mt-2.5 gap-2 ${emoji ? 'grid grid-cols-2 sm:grid-cols-4' : 'flex flex-wrap'}`}>
        {options.map((o, i) => {
          const on = picked.includes(o);
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(on ? picked.filter((p) => p !== o) : many ? [...picked, o] : [o])}
              className={`flex min-h-12 items-center gap-2 rounded-2xl border px-4 py-2 text-left text-base font-medium leading-tight transition active:scale-[.98] max-[350px]:gap-1.5 max-[350px]:px-2.5 max-[350px]:text-[15px] ${
                on ? 'border-teal-600 bg-teal-600 text-white' : 'border-gray-300 bg-white text-gray-800 hover:border-teal-500'
              }`}
            >
              {on ? <Check className="h-5 w-5 shrink-0" aria-hidden /> : emoji && <span className="w-5 text-center text-xl leading-none" aria-hidden>{emoji[i]}</span>}
              {t(o)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

const NOTHING = { detail: '', name: '', phone: '', area: '', email: '', notes: '' };
type Field = keyof typeof NOTHING;

/** Tradie sign-up: one page, mostly tapping. Needs the kind of work, a name, a phone number and the areas. */
export default function ProviderPage() {
  const { t } = useLanguage();
  const [work, setWork] = useState<TKey[]>([]);
  const [experience, setExperience] = useState<TKey[]>([]);
  const [insurance, setInsurance] = useState<TKey[]>([]);
  const [licences, setLicences] = useState<TKey[]>([]);
  const [hours, setHours] = useState<TKey[]>([]);
  const [text, setText] = useState(NOTHING);
  const [file, setFile] = useState<SitePhotoSubmitPayload | null>(null);
  const [opening, setOpening] = useState(false);
  const [fileError, setFileError] = useState(false);
  const [fileLost, setFileLost] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field | 'work', TKey>>>({});
  const [status, setStatus] = useState<'filling' | 'sending' | 'failed' | 'sent'>('filling');
  const formRef = useRef<HTMLFormElement>(null);
  usePageHead(t('title_provider'), '/provider');

  const pickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    setFileError(false);
    setOpening(true);
    try {
      setFile(await toUpload(picked));
    } catch {
      setFileError(true);
    } finally {
      setOpening(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (opening) return; // or the file would be left out
    const digits = text.phone.replace(/\D/g, '').length;
    const wrong: typeof errors = {};
    if (!work.length) wrong.work = 'pro_err_work';
    if (!text.name.trim()) wrong.name = 'err_name';
    if (digits < 7 || digits > 15) wrong.phone = 'err_phone';
    if (!text.area.trim()) wrong.area = 'pro_err_area';
    setErrors(wrong);
    const first = Object.keys(wrong)[0];
    if (first) {
      const at = formRef.current?.querySelector<HTMLElement>(first === 'work' ? '#work button' : `[name="${first}"]`);
      at?.focus({ preventScroll: true });
      at?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setStatus('sending');
    try {
      const saved = await submitToGoogleSheet({
        type: 'provider',
        category: services.filter((s) => work.includes(s.name)).map((s) => s.id).join(', '),
        createdAt: new Date().toISOString(),
        fields: {
          categories: work.map((k) => t(k)),
          experience: experience.map((k) => t(k)).join(),
          insurance: insurance.map((k) => t(k)).join(),
          licences: licences.map((k) => t(k)),
          serviceDetail: text.detail.trim(),
          workHours: hours.map((k) => t(k)),
        },
        contact: {
          name: text.name.trim(), phone: text.phone.trim(), email: text.email.trim(), location: text.area.trim(),
          preferredDate: '', budget: '', notes: text.notes.trim(),
        },
        sitePhoto: file ?? undefined,
      });
      setFileLost(!saved);
      setStatus('sent');
      window.scrollTo(0, 0);
    } catch {
      setStatus('failed');
    }
  };

  const box = (name: Field, label: TKey, placeholder: TKey | '', more?: InputHTMLAttributes<HTMLInputElement>) => (
    <label className="block">
      <span className="text-base font-medium text-gray-900">{t(label)}</span>
      <input
        name={name}
        value={text[name]}
        onChange={(e) => {
          setText({ ...text, [name]: e.target.value });
          if (errors[name]) setErrors({ ...errors, [name]: undefined });
        }}
        placeholder={placeholder && t(placeholder)}
        aria-invalid={!!errors[name]}
        className="mt-2 min-h-[52px] w-full rounded-2xl border border-gray-300 bg-white px-4 text-base outline-none placeholder:text-gray-400 focus:border-teal-600 focus:ring-1 focus:ring-teal-600 aria-[invalid=true]:border-red-500"
        {...more}
      />
      {errors[name] && <span className="mt-1.5 block text-sm font-medium text-red-600">{t(errors[name])}</span>}
    </label>
  );

  if (status === 'sent') {
    return (
      <div className="bg-gray-50 px-4 py-12 sm:py-20" role="status">
        <div className="mx-auto max-w-lg rounded-3xl bg-white px-6 py-10 text-center shadow-sm ring-1 ring-gray-200">
          <CircleCheck className="mx-auto h-14 w-14 text-teal-600" aria-hidden />
          <h1 className="mt-3 text-2xl font-bold text-gray-900">{t('pro_done')}</h1>
          <p className="mt-2 break-keep text-base text-gray-700 text-balance [overflow-wrap:anywhere]">{t('pro_done_body')}</p>
          <p className="mt-1 text-xl font-bold text-gray-900">{text.phone}</p>
          {fileLost && <p className="mt-4 rounded-2xl break-keep bg-amber-50 px-3 py-3 text-base text-amber-900 [overflow-wrap:anywhere]">{t('file_lost')}</p>}
          <p className="mt-4 text-sm text-gray-600">
            {t('done_more')} <a href={`mailto:${EMAIL}`} className="inline-block font-medium text-teal-700 underline">{EMAIL}</a>
          </p>
          <Link to="/home" className="mt-6 inline-flex min-h-[52px] items-center rounded-2xl bg-teal-600 px-8 text-[17px] font-semibold text-white hover:bg-teal-700">
            {t('pro_done_home')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 px-4 py-8 sm:py-12">
      <form ref={formRef} onSubmit={submit} noValidate className="mx-auto max-w-2xl">
        <h1 className="text-[28px] font-bold leading-tight text-gray-900 sm:text-4xl">{t('pro_title')}</h1>
        <p className="mt-2 text-base text-gray-600 sm:text-lg">{t('pro_sub')}</p>

        <fieldset disabled={status === 'sending'} className="mt-6 space-y-4">
          <Card title={`1. ${t('pro_work')}`}>
            <div id="work">
              <Choices
                label={t('pro_work_hint')}
                options={WORK}
                picked={work}
                onPick={(picked) => {
                  setWork(picked);
                  setErrors({ ...errors, work: undefined });
                }}
                many
                emoji={services.map((s) => s.emoji)}
              />
              {errors.work && <p className="mt-2 text-sm font-medium text-red-600">{t(errors.work)}</p>}
            </div>
            {box('detail', 'pro_detail', 'ph_pro_detail')}
          </Card>

          <Card title={`2. ${t('pro_about')}`}>
            <Choices label={t('pro_exp')} options={EXPERIENCE} picked={experience} onPick={setExperience} />
            <Choices label={t('pro_ins')} options={INSURANCE} picked={insurance} onPick={setInsurance} />
            <Choices label={t('pro_lic')} options={LICENCES} picked={licences} onPick={setLicences} many />
            <Choices label={t('pro_hours')} options={HOURS} picked={hours} onPick={setHours} many />
            <div>
              {file ? (
                <div className="flex items-center gap-3 rounded-2xl border border-gray-300 px-4 py-2">
                  <FileText className="h-5 w-5 shrink-0 text-teal-700" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-base text-gray-800">{file.fileName}</span>
                  <button type="button" onClick={() => setFile(null)} className="flex min-h-11 items-center gap-1 text-[15px] text-gray-600">
                    <Trash2 className="h-4 w-4" aria-hidden /> {t('photo_remove')}
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-gray-400 px-4 py-3 focus-within:border-teal-600 hover:border-teal-600">
                  <Upload className="h-5 w-5 shrink-0 text-teal-700" aria-hidden />
                  <span className="leading-snug">
                    <span className="block text-base font-medium text-teal-800">{t(opening ? 'photo_busy' : 'pro_file')}</span>
                    <span className="block text-sm text-gray-600">{t('pro_file_hint')}</span>
                  </span>
                  <input type="file" accept="image/*,application/pdf" onChange={pickFile} disabled={opening} className="sr-only" />
                </label>
              )}
              {fileError && <p className="mt-2 text-sm font-medium text-red-600" role="alert">{t('pro_file_err')}</p>}
            </div>
          </Card>

          <Card title={`3. ${t('pro_contact')}`}>
            {box('name', 'pro_name', 'ph_pro_name', { autoComplete: 'name' })}
            {box('phone', 'f_phone', 'ph_phone', { type: 'tel', autoComplete: 'tel' })}
            {box('area', 'pro_area', 'ph_pro_area')}
            {box('email', 'pro_email', 'optional', { type: 'email', autoComplete: 'email' })}
            {box('notes', 'pro_notes', 'ph_pro_notes')}
          </Card>
        </fieldset>

        {status === 'failed' && (
          <p className="mt-5 text-[15px] font-medium text-red-600" role="alert">
            {t('err_send')} {t('err_still')} <a href={`mailto:${EMAIL}`} className="inline-block underline">{EMAIL}</a>
          </p>
        )}
        <button
          type="submit"
          disabled={status === 'sending'}
          className="mt-5 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-teal-600 text-lg font-semibold text-white hover:bg-teal-700 disabled:opacity-70"
        >
          {status === 'sending' && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
          {t(status === 'sending' ? 'sending' : 'pro_submit')}
        </button>
        <p className="mt-3 text-center text-sm text-gray-600">
          {t('pro_only_for')} <Link to="/privacy" className="underline">{t('nav_privacy')}</Link>
        </p>
      </form>
    </div>
  );
}
