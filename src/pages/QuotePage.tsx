import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowUp, Check, Globe, RotateCcw, Undo2, Wrench } from 'lucide-react';
import { baseCategories, getFieldSpecs, type FieldSpec } from '@/data/services';
import { useLanguage } from '@/context/LanguageContext';
import { estimate, formatRange } from '@/lib/estimate';
import { processMediaFile } from '@/lib/processMedia';
import { submitToGoogleSheet } from '@/lib/submitForm';
import { uploadVideoInChunks } from '@/lib/uploadVideo';
import type { SitePhotoPayload } from '@/types';

/** Option keys for choice fields, typed text otherwise; '' means skipped. */
type Answer = string | string[];
type Answers = Record<string, Answer>;

type Step =
  | { id: 'category'; kind: 'category' }
  | { id: string; kind: 'field'; field: FieldSpec }
  | { id: 'contact_name' | 'contact_phone' | 'contact_location'; kind: 'contact' }
  | { id: 'photo'; kind: 'photo' };

const CAT_EMOJI: Record<string, string> = {
  fence: '🪵', painting: '🎨', cleaning: '🧹', plumbing: '🚰', electrical: '💡', moving: '🚚', furniture: '🛋️',
};

const CONTACT_QUESTION: Record<string, string> = {
  contact_name: 'chat_ask_name',
  contact_phone: 'chat_ask_phone',
  contact_location: 'chat_ask_location',
};

const isChoice = (f: FieldSpec) => f.type === 'select' || f.type === 'radio' || f.type === 'checkbox';

/** The questions to ask, in order. Optional fields are only asked when they are a quick tap. */
function buildSteps(answers: Answers): Step[] {
  const steps: Step[] = [{ id: 'category', kind: 'category' }];
  const catId = answers.category;
  if (typeof catId !== 'string') return steps;
  for (const field of getFieldSpecs(catId)) {
    if (!field.required && !isChoice(field)) continue;
    const cond = field.visibleWhen;
    if (cond) {
      const dep = answers[cond.field];
      if (typeof dep !== 'string' || !cond.anyOfOptionKeys.includes(dep)) continue;
    }
    steps.push({ id: field.name, kind: 'field', field });
  }
  steps.push(
    { id: 'contact_name', kind: 'contact' },
    { id: 'contact_phone', kind: 'contact' },
    { id: 'contact_location', kind: 'contact' },
    { id: 'photo', kind: 'photo' },
  );
  return steps;
}

/** Field answers as translated labels — the shape the estimate and the sheet expect. */
function translatedFields(steps: Step[], answers: Answers, t: (key: string) => string) {
  const out: Record<string, string | string[]> = {};
  for (const step of steps) {
    if (step.kind !== 'field') continue;
    const value = answers[step.id];
    if (value === undefined || value === '' || (Array.isArray(value) && value.length === 0)) continue;
    if (!isChoice(step.field)) out[step.id] = value;
    else out[step.id] = Array.isArray(value) ? value.map(t) : t(value);
  }
  return out;
}

export default function QuotePage() {
  const [searchParams] = useSearchParams();
  const { lang, setLang, t } = useLanguage();
  const [answers, setAnswers] = useState<Answers>((): Answers => {
    const preset = searchParams.get('category');
    return preset && baseCategories.some((c) => c.id === preset) ? { category: preset } : {};
  });
  const [draft, setDraft] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [inputError, setInputError] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [photo, setPhoto] = useState<SitePhotoPayload | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const steps = useMemo(() => buildSteps(answers), [answers]);
  const current = steps.find((s) => !(s.id in answers));
  const catId = typeof answers.category === 'string' ? answers.category : null;
  const fields = useMemo(() => translatedFields(steps, answers, t), [steps, answers, t]);
  const price = catId ? estimate(catId, fields, t) : null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [answers, typing, status, photoBusy]);

  const submit = async (all: Answers, media: SitePhotoPayload | null) => {
    if (!catId) return;
    setStatus('sending');
    try {
      let sitePhoto;
      if (media?.mediaKind === 'video' && media.file) {
        setUploadProgress(0);
        const url = await uploadVideoInChunks(media.file, setUploadProgress);
        sitePhoto = { url, mimeType: media.mimeType, fileName: media.fileName };
      } else if (media?.base64) {
        sitePhoto = { base64: media.base64, mimeType: media.mimeType, fileName: media.fileName };
      }
      const allFields = translatedFields(buildSteps(all), all, t);
      const range = estimate(catId, allFields, t);
      await submitToGoogleSheet({
        type: 'quote',
        category: catId,
        fields: range ? { ...allFields, estimate: formatRange(range) } : allFields,
        contact: {
          name: String(all.contact_name ?? ''),
          phone: String(all.contact_phone ?? ''),
          email: '',
          location: String(all.contact_location ?? ''),
          preferredDate: '',
          budget: '',
          notes: '',
        },
        createdAt: new Date().toISOString(),
        sitePhoto,
      });
      setStatus('done');
    } catch {
      setStatus('error');
    } finally {
      setUploadProgress(null);
    }
  };

  const answer = (stepId: string, value: Answer, media: SitePhotoPayload | null = photo) => {
    const next = { ...answers, [stepId]: value };
    setAnswers(next);
    setDraft('');
    setPicked([]);
    setInputError(null);
    setTyping(true);
    setTimeout(() => setTyping(false), 450);
    if (stepId === 'photo') submit(next, media);
  };

  const undo = () => {
    const answered = steps.filter((s) => s.id in answers);
    const last = answered[answered.length - 1];
    if (!last) return;
    const next = { ...answers };
    delete next[last.id];
    setAnswers(next);
    setDraft('');
    setPicked([]);
    setInputError(null);
  };

  const restart = () => {
    if (photo?.previewUrl) URL.revokeObjectURL(photo.previewUrl);
    setAnswers({});
    setPhoto(null);
    setStatus('idle');
  };

  const sendText = () => {
    if (!current) return;
    const text = draft.trim();
    if (!text) return;
    if (current.id === 'contact_phone' && text.replace(/\D/g, '').length < 6) {
      setInputError(t('chat_bad_phone'));
      return;
    }
    answer(current.id, text);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setInputError(null);
    setPhotoBusy(true);
    try {
      const media = await processMediaFile(file);
      setPhoto(media);
      answer('photo', media.fileName, media);
    } catch (err) {
      const code = err instanceof Error ? err.message : '';
      if (code === 'INVALID_TYPE' || code === 'NOT_IMAGE') setInputError(t('quote_site_photo_type_error'));
      else if (code === 'TOO_LARGE') setInputError(t('quote_site_photo_size_error'));
      else if (code === 'VIDEO_TOO_LARGE') setInputError(t('quote_site_photo_video_size_error'));
      else setInputError(t('quote_site_photo_upload_error'));
    } finally {
      setPhotoBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const questionFor = (step: Step): { text: string; hint?: string }[] => {
    switch (step.kind) {
      case 'category':
        return [{ text: t('chat_hello') }, { text: t('chat_pick_service') }];
      case 'field':
        return [{ text: t(step.field.labelKey), hint: step.field.helperKey && t(step.field.helperKey) }];
      case 'contact':
        return [{ text: t(CONTACT_QUESTION[step.id]) }];
      case 'photo':
        return [{ text: t('chat_ask_photo'), hint: t(`quote_site_photo_hint_${catId}`) }];
    }
  };

  const answerLabel = (step: Step, value: Answer): string => {
    if (step.kind === 'photo' && value === '') return t('chat_no_photo');
    if (value === '' || (Array.isArray(value) && value.length === 0)) return t('chat_skipped');
    if (step.kind === 'category') {
      const cat = baseCategories.find((c) => c.id === value);
      return cat ? `${CAT_EMOJI[cat.id]} ${t(cat.nameKey)}` : String(value);
    }
    if (step.kind === 'field' && isChoice(step.field)) {
      return Array.isArray(value) ? value.map(t).join('、') : t(value);
    }
    return Array.isArray(value) ? value.join(', ') : value;
  };

  // ---- transcript ----
  const transcript: React.ReactNode[] = [];
  for (const step of steps) {
    const answered = step.id in answers;
    if (!answered && (typing || step !== current)) break;
    if (step.id === 'contact_name' && price) {
      transcript.push(
        <BotBubble key="estimate">
          <p className="font-semibold">{t('chat_estimate')}</p>
          <p className="text-2xl font-bold text-teal-700 my-1">{formatRange(price)}</p>
          <p className="text-xs text-gray-500">{t('est_note')}</p>
        </BotBubble>,
      );
    }
    questionFor(step).forEach((q, i) =>
      transcript.push(
        <BotBubble key={`${step.id}-q${i}`}>
          <p>{q.text}</p>
          {q.hint && <p className="mt-1 text-xs text-gray-500">{q.hint}</p>}
        </BotBubble>,
      ),
    );
    if (answered) {
      transcript.push(
        <UserBubble key={`${step.id}-a`}>
          {step.kind === 'photo' && photo && answers.photo ? (
            photo.mediaKind === 'video'
              ? <span>🎬 {photo.fileName}</span>
              : <img src={photo.previewUrl} alt="" className="max-h-40 rounded-lg" />
          ) : (
            answerLabel(step, answers[step.id])
          )}
        </UserBubble>,
      );
    }
  }
  if (typing) transcript.push(<TypingBubble key="typing" />);
  if (!typing && status === 'sending') {
    transcript.push(
      <BotBubble key="sending">
        {uploadProgress !== null ? `${t('quote_site_photo_uploading_video')} ${uploadProgress}%` : t('chat_sending')}
      </BotBubble>,
    );
  }
  if (!typing && status === 'error') transcript.push(<BotBubble key="error">{t('quote_submit_error')}</BotBubble>);
  if (!typing && status === 'done') transcript.push(<BotBubble key="done">{t('chat_done')}</BotBubble>);

  // ---- composer ----
  let composer: React.ReactNode = null;
  if (status === 'done') {
    composer = (
      <button onClick={restart} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-600 py-3.5 text-base font-semibold text-white">
        <RotateCcw className="h-5 w-5" /> {t('chat_restart')}
      </button>
    );
  } else if (status === 'error') {
    composer = (
      <button onClick={() => submit(answers, photo)} className="w-full rounded-2xl bg-teal-600 py-3.5 text-base font-semibold text-white">
        {t('chat_retry')}
      </button>
    );
  } else if (status === 'sending' || typing || !current) {
    composer = null;
  } else if (current.kind === 'category') {
    composer = (
      <div className="grid grid-cols-2 gap-2">
        {baseCategories.map((cat) => (
          <Chip key={cat.id} onClick={() => answer('category', cat.id)} className="justify-start text-left">
            <span className="text-lg">{CAT_EMOJI[cat.id]}</span> {t(cat.nameKey)}
          </Chip>
        ))}
      </div>
    );
  } else if (current.kind === 'field' && current.field.type === 'checkbox') {
    const field = current.field;
    composer = (
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          {field.optionKeys?.map((key) => {
            const on = picked.includes(key);
            return (
              <Chip key={key} active={on} onClick={() => setPicked(on ? picked.filter((k) => k !== key) : [...picked, key])}>
                {on && <Check className="h-4 w-4" />} {t(key)}
              </Chip>
            );
          })}
        </div>
        <button
          onClick={() => answer(field.name, picked)}
          disabled={field.required && picked.length === 0}
          className="w-full rounded-2xl bg-teal-600 py-3 text-base font-semibold text-white disabled:opacity-40"
        >
          {picked.length === 0 ? t('chat_skip') : t('chat_confirm')}
        </button>
      </div>
    );
  } else if (current.kind === 'field' && isChoice(current.field)) {
    const field = current.field;
    composer = (
      <div className="flex flex-wrap gap-2">
        {field.optionKeys?.map((key) => (
          <Chip key={key} onClick={() => answer(field.name, key)}>{t(key)}</Chip>
        ))}
        {!field.required && <Chip muted onClick={() => answer(field.name, '')}>{t('chat_skip')}</Chip>}
      </div>
    );
  } else if (current.kind === 'photo') {
    composer = (
      <div className="grid grid-cols-2 gap-2">
        <label className={`flex cursor-pointer items-center justify-center rounded-2xl bg-teal-600 py-3.5 text-base font-semibold text-white ${photoBusy ? 'opacity-60' : ''}`}>
          {photoBusy ? t('quote_site_photo_processing') : t('chat_add_photo')}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/webm,video/quicktime"
            className="sr-only"
            disabled={photoBusy}
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </label>
        <button onClick={() => answer('photo', '', null)} disabled={photoBusy}
          className="rounded-2xl border border-gray-300 bg-white py-3.5 text-base font-semibold text-gray-700">
          {t('chat_no_photo')}
        </button>
      </div>
    );
  } else {
    const field = current.kind === 'field' ? current.field : null;
    const multiline = field?.type === 'textarea';
    const inputProps = {
      value: draft,
      autoFocus: true,
      placeholder: field?.placeholderKey ? t(field.placeholderKey) : t('chat_type'),
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(e.target.value),
      className: 'min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-base outline-none placeholder:text-gray-400',
    };
    composer = (
      <form onSubmit={(e) => { e.preventDefault(); sendText(); }}
        className="flex items-end gap-2 rounded-3xl border border-gray-300 bg-white py-1.5 pl-3 pr-1.5 focus-within:border-teal-500">
        {multiline ? (
          <textarea {...inputProps} rows={2} />
        ) : (
          <input
            {...inputProps}
            type={field?.type === 'date' ? 'date' : current.id === 'contact_phone' ? 'tel' : 'text'}
            inputMode={field?.type === 'number' ? 'decimal' : current.id === 'contact_phone' ? 'tel' : undefined}
            autoComplete={{ contact_name: 'name', contact_phone: 'tel', contact_location: 'address-level2' }[current.id]}
            enterKeyHint="send"
          />
        )}
        <button type="submit" disabled={!draft.trim()} aria-label="Send"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white disabled:bg-gray-300">
          <ArrowUp className="h-5 w-5" />
        </button>
      </form>
    );
  }

  const canUndo = status === 'idle' && !typing && Object.keys(answers).length > 0;

  return (
    <div className="flex h-dvh flex-col bg-gray-50">
      <header className="shrink-0 border-b border-gray-200 bg-white">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <Link to="/home" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-cyan-600">
              <Wrench className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-gray-900">NZ Trade Hub</span>
          </Link>
          <button onClick={() => setLang(lang === 'en' ? 'zh' : 'en')}
            className="flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1.5 text-sm font-semibold text-gray-700">
            <Globe className="h-4 w-4" /> {lang === 'en' ? '中文' : 'EN'}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl space-y-3 px-4 py-5">
          {transcript}
          <div ref={endRef} />
        </div>
      </div>

      <div className="shrink-0 border-t border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-2xl space-y-2 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),12px)]">
          {canUndo && (
            <button onClick={undo} className="flex items-center gap-1 text-sm text-gray-500">
              <Undo2 className="h-4 w-4" /> {t('chat_undo')}
            </button>
          )}
          {inputError && <p className="text-sm text-red-600">{inputError}</p>}
          {composer}
        </div>
      </div>
    </div>
  );
}

function BotBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-end gap-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-cyan-600">
        <Wrench className="h-4 w-4 text-white" />
      </div>
      <div className="max-w-[80%] rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-[15px] leading-relaxed text-gray-900 shadow-sm">
        {children}
      </div>
    </div>
  );
}

function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[80%] rounded-2xl rounded-br-md bg-teal-600 px-4 py-2.5 text-[15px] leading-relaxed text-white">
        {children}
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <BotBubble>
      <span className="flex gap-1 py-1.5">
        {[0, 150, 300].map((d) => (
          <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: `${d}ms` }} />
        ))}
      </span>
    </BotBubble>
  );
}

function Chip({ children, onClick, active, muted, className = '' }: {
  children: React.ReactNode; onClick: () => void; active?: boolean; muted?: boolean; className?: string;
}) {
  const tone = active
    ? 'border-teal-600 bg-teal-600 text-white'
    : muted
      ? 'border-gray-200 bg-gray-100 text-gray-500'
      : 'border-teal-200 bg-white text-teal-800 active:bg-teal-50';
  return (
    <button type="button" onClick={onClick}
      className={`flex min-h-11 items-center gap-1.5 rounded-2xl border px-4 py-2 text-[15px] font-medium ${tone} ${className}`}>
      {children}
    </button>
  );
}
