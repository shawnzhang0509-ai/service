import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowUp, Check, ChevronLeft, CircleCheck, Loader2 } from 'lucide-react';
import Header from '@/sections/Header';
import QuoteContact, { type Contact } from '@/sections/QuoteContact';
import { BotBubble, PriceCard, TypingBubble, UserBubble } from '@/sections/QuoteChat';
import { useLanguage } from '@/context/LanguageContext';
import { usePageHead } from '@/hooks/use-page-head';
import { getService, questionsFor, services, TIPS, WHEN, type Answers, type Question } from '@/data/services';
import { EMAIL } from '@/data/site';
import { estimate, priceLines, priceText } from '@/lib/estimate';
import { submitForm } from '@/lib/submitForm';
import type { TKey } from '@/i18n/translations';
import type { SitePhotoPayload } from '@/types';

interface Draft {
  answers: Answers;
  contact: Contact;
  /** The price page that sent them here, "painting/mt-eden". */
  from?: string;
}

/** New name when an answer is renamed or taken out: an old draft would show it as code. */
const DRAFT = 'nz-trade-hub-quote-3';
const FORM = 'quote-contact';
const NOBODY: Contact = { name: '', phone: '', area: '', to: '', notes: '' };
const COLS = { 3: 'grid-cols-3', 4: 'grid-cols-4', 5: 'grid-cols-5' };

/** Where they left off in this tab, unless a link asks for another service (/?category=moving&from=moving/ponsonby). */
function openDraft(asked: string | null, link: string | null): Draft {
  let saved: Draft = { answers: {}, contact: NOBODY };
  try {
    const old = JSON.parse(sessionStorage.getItem(DRAFT) ?? '{}');
    if (getService(old.answers?.category)) saved = { ...old, contact: { ...NOBODY, ...old.contact } };
  } catch {
    // nothing saved, or a private window
  }
  if (link && /^[a-z]+\/[a-z-]+$/.test(link)) saved.from = link;
  return getService(asked) && saved.answers.category !== asked ? { ...saved, answers: { category: asked! } } : saved;
}

const primary = 'flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-teal-600 px-4 text-[17px] font-semibold text-white hover:bg-teal-700 disabled:opacity-70';

/** The buttons (or the text box) for one question. Remounted for each question, so nothing carries over. */
function AnswerBar({ q, onAnswer }: { q: Question; onAnswer: (value: string | string[]) => void }) {
  const { t } = useLanguage();
  const [picked, setPicked] = useState<TKey[]>([]);
  const [text, setText] = useState('');

  if (!q.options) {
    const send = (e: FormEvent | KeyboardEvent) => {
      e.preventDefault();
      if (text.trim()) onAnswer(text.trim());
    };
    return (
      <form onSubmit={send} className="space-y-2">
        <div className="flex items-end gap-2 rounded-3xl border border-gray-300 bg-white py-1.5 pl-3 pr-1.5 focus-within:border-teal-500">
          <textarea
            autoFocus
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
            }}
            placeholder={q.placeholder && t(q.placeholder)}
            aria-label={t(q.ask)}
            enterKeyHint="send"
            className="min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-base outline-none placeholder:text-gray-400"
          />
          <button type="submit" disabled={!text.trim()} aria-label={t('send')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white disabled:bg-gray-300">
            <ArrowUp className="h-5 w-5" />
          </button>
        </div>
        {!q.required && (
          <button type="button" onClick={() => onAnswer('')} className="min-h-11 w-full text-[15px] font-medium text-gray-600">{t('skip')}</button>
        )}
      </form>
    );
  }

  const grid = q.cols ? COLS[q.cols] : 'grid-cols-2 [&>:last-child:nth-child(odd)]:col-span-2';
  return (
    <div className="space-y-2">
      <div className={`grid gap-2 ${grid}`}>
        {q.options.map((o) => {
          const on = picked.includes(o);
          return (
            <button
              key={o}
              type="button"
              aria-pressed={q.many ? on : undefined}
              onClick={() => (q.many ? setPicked(on ? picked.filter((p) => p !== o) : [...picked, o]) : onAnswer(o))}
              className={`flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl border px-3 py-2 text-center text-base font-medium leading-tight transition active:scale-[.98] ${
                on ? 'border-teal-600 bg-teal-600 text-white' : 'border-teal-200 bg-white text-teal-900 hover:border-teal-500 active:bg-teal-50'
              }`}
            >
              {on && <Check className="h-4 w-4 shrink-0" aria-hidden />}
              {t(o)}
            </button>
          );
        })}
      </div>
      {q.many && (
        <button type="button" onClick={() => onAnswer(picked)} className={primary}>
          {t(picked.length ? 'chosen' : 'none_needed')}
        </button>
      )}
    </div>
  );
}

/** Quote by chat: tap a service, tap a few answers, see a rough price, then leave a phone number. */
export default function QuotePage() {
  const { t, lang } = useLanguage();
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState<Draft>(() => openDraft(params.get('category'), params.get('from')));
  const [media, setMedia] = useState<SitePhotoPayload | null>(null);
  const [typing, setTyping] = useState(false);
  const [status, setStatus] = useState<'asking' | 'sending' | 'failed' | 'sent'>('asking');
  const [uploaded, setUploaded] = useState<number | null>(null);
  const [fileLost, setFileLost] = useState(false);
  const timer = useRef<number>(undefined);
  const chatRef = useRef<HTMLDivElement>(null);
  const priceRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  usePageHead(t('title_quote'), '/');

  const { answers, contact } = draft;
  const service = getService(answers.category);
  const questions = questionsFor(answers);
  const next = questions.find((q) => !(q.name in answers));
  const answered = next ? questions.slice(0, questions.indexOf(next)) : questions;
  const price = service && (!next || next === WHEN) ? estimate(service.id, answers) : null;
  const locked = status === 'sending' || status === 'sent';

  // The link has done its job: a refresh should come back to the answers, not start over.
  useEffect(() => {
    if (!params.has('category')) return;
    params.delete('category');
    params.delete('from');
    setParams(params, { replace: true });
  }, [params, setParams]);

  useEffect(() => {
    try {
      if (status === 'sent') sessionStorage.removeItem(DRAFT);
      else sessionStorage.setItem(DRAFT, JSON.stringify(draft));
    } catch {
      // private window: a refresh starts over
    }
  }, [draft, status]);

  // Down to the newest line, but never past the price: on a small phone its card fills the chat.
  useEffect(() => {
    const chat = chatRef.current;
    if (chat) {
      const end = chat.scrollHeight - chat.clientHeight;
      chat.scrollTop = priceRef.current ? Math.min(end, priceRef.current.offsetTop - chat.offsetTop - 12) : end;
    }
    if (!typing && next?.options) barRef.current?.focus({ preventScroll: true });
  }, [answers, typing, status, next]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const answer = (name: string, value: string | string[]) => {
    setDraft((d) => ({ ...d, answers: { ...d.answers, [name]: value } }));
    setTyping(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setTyping(false), 400);
  };

  /** Ask this question again. What came after it depends on it, so that goes too. */
  const askAgain = (name: string) => {
    const names = ['category', ...questions.map((q) => q.name)];
    setDraft((d) => ({ ...d, answers: Object.fromEntries(names.slice(0, names.indexOf(name)).map((n) => [n, d.answers[n]])) }));
    setStatus('asking');
  };

  const show = (q: Question, value: string | string[]): string => {
    if (Array.isArray(value)) return value.length ? value.map((v) => t(v as TKey)).join(lang === 'zh' ? '、' : ', ') : t('none_needed');
    return q.options ? t(value as TKey) : value || t('skip');
  };

  const changeMedia = (m: SitePhotoPayload | null) => {
    if (media) URL.revokeObjectURL(media.previewUrl);
    setMedia(m);
  };

  const send = async () => {
    setStatus('sending');
    try {
      const fields: Record<string, unknown> = {};
      for (const q of answered) {
        const value = answers[q.name];
        if (q === WHEN || !value.length) continue;
        fields[q.name] = Array.isArray(value) ? value.map((v) => t(v as TKey)) : show(q, value);
      }
      const moving = service!.id === 'moving';
      if (moving) Object.assign(fields, { fromAddress: contact.area.trim(), toAddress: contact.to.trim() });
      const covers = price && (price.per ? t(price.per) : priceLines(price, t).join(' · '));
      if (price) fields.estimate = priceText(price, t) + (covers ? ` (${covers})` : '');
      if (draft.from) fields.pricePage = draft.from;
      fields.language = lang === 'zh' ? '中文' : 'English';

      const saved = await submitForm({
        type: 'quote',
        category: service!.id,
        fields,
        contact: {
          name: contact.name.trim(),
          phone: contact.phone.trim(),
          email: '',
          location: moving ? `${contact.area.trim()} → ${contact.to.trim()}` : contact.area.trim(),
          preferredDate: show(WHEN, answers.when),
          budget: '',
          notes: contact.notes.trim(),
        },
        createdAt: new Date().toISOString(),
      }, media, setUploaded);
      setFileLost(!saved);
      setStatus('sent');
    } catch {
      setStatus('failed');
    } finally {
      setUploaded(null);
    }
  };

  const restart = () => {
    changeMedia(null);
    setDraft({ ...draft, answers: {}, contact: { ...contact, notes: '' } });
    setStatus('asking');
  };

  const step = answered.length + 2;
  const steps = questions.length + 2;

  return (
    <div className="flex h-dvh flex-col bg-gray-50">
      <Header />
      {service && (
        <div className="h-1 shrink-0 bg-gray-200" role="progressbar" aria-valuemin={0} aria-valuemax={steps} aria-valuenow={status === 'sent' ? steps : step - 1}>
          <div className="h-full bg-teal-500 transition-[width] duration-500" style={{ width: `${(100 * (status === 'sent' ? steps : step - 1)) / steps}%` }} />
        </div>
      )}

      <div ref={chatRef} className="flex-1 overflow-y-auto overscroll-contain motion-safe:scroll-smooth">
        <div className="mx-auto flex min-h-full max-w-2xl flex-col px-4 py-5">
          {!service ? (
            <div className="my-auto">
              <h1 className="text-center text-[27px] font-bold leading-tight text-gray-900 sm:text-4xl">{t('start_title')}</h1>
              <p className="mt-2 text-balance text-center text-base text-gray-600 sm:text-lg">{t('start_sub')}</p>
              <div className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:grid-cols-4 sm:gap-3">
                {services.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => answer('category', s.id)}
                    className="flex min-h-[68px] items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-left text-[17px] font-semibold leading-tight text-gray-900 shadow-sm transition hover:border-teal-500 active:scale-[.98] active:bg-teal-50 max-[350px]:gap-2.5 max-[350px]:px-3 max-[350px]:text-[15px] sm:min-h-32 sm:flex-col sm:justify-center sm:text-center"
                  >
                    <span className="text-[28px] leading-none sm:text-4xl" aria-hidden>{s.emoji}</span>
                    {t(s.name)}
                  </button>
                ))}
              </div>
              <p className="mt-6 flex justify-center gap-6 text-[15px] text-gray-600">
                <Link to="/home#faq" className="py-2 underline-offset-4 hover:underline">{t('nav_faq')}</Link>
                <Link to="/privacy" className="py-2 underline-offset-4 hover:underline">{t('nav_privacy')}</Link>
              </p>
            </div>
          ) : (
            <div className="mt-auto space-y-3" aria-live="polite">
              <BotBubble>{t('q_category')}</BotBubble>
              <UserBubble onEdit={locked ? undefined : () => askAgain('category')}>{t(service.name)}</UserBubble>
              {answered.map((q) => {
                const tip = TIPS[answers[q.name] as TKey];
                return (
                  <div key={q.name} className="space-y-3">
                    {q === WHEN && <PriceCard estimate={price} />}
                    <BotBubble>{t(q.ask)}</BotBubble>
                    <UserBubble onEdit={locked ? undefined : () => askAgain(q.name)}>{show(q, answers[q.name])}</UserBubble>
                    {tip && <BotBubble>⚠️ {t(tip)}</BotBubble>}
                  </div>
                );
              })}
              {typing && <TypingBubble />}
              {!typing && next && (
                <div key={next.name} className="space-y-3">
                  {next === WHEN && <div ref={priceRef}><PriceCard estimate={price} /></div>}
                  <BotBubble>{t(next.ask)}</BotBubble>
                </div>
              )}
              {!typing && !next && status !== 'sent' && (
                <>
                  <BotBubble>{t('ask_contact')}</BotBubble>
                  <QuoteContact
                    id={FORM}
                    moving={service.id === 'moving'}
                    contact={contact}
                    onChange={(c) => setDraft((d) => ({ ...d, contact: c }))}
                    media={media}
                    onMedia={changeMedia}
                    disabled={status === 'sending'}
                    onSend={send}
                  />
                </>
              )}
              {status === 'sent' && (
                <div className="rounded-3xl bg-white px-6 py-8 text-center shadow-sm ring-1 ring-gray-200" role="status">
                  <CircleCheck className="mx-auto h-14 w-14 text-teal-600" aria-hidden />
                  <h2 className="mt-3 text-2xl font-bold text-gray-900">{t('done_title')}</h2>
                  <p className="mt-2 break-keep text-base leading-relaxed text-gray-700 text-balance [overflow-wrap:anywhere]">{t('done_body')}</p>
                  <p className="mt-1 text-xl font-bold text-gray-900">{contact.phone}</p>
                  {fileLost && <p className="mt-4 rounded-2xl break-keep bg-amber-50 px-3 py-3 text-base text-amber-900 [overflow-wrap:anywhere]">{t('file_lost')}</p>}
                  <p className="mt-4 text-sm text-gray-600">
                    {t('done_more')} <a href={`mailto:${EMAIL}`} className="inline-block font-medium text-teal-700 underline">{EMAIL}</a>
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {service && (
        <div className="shrink-0 border-t border-gray-200 bg-white">
          <div ref={barRef} tabIndex={-1} className="mx-auto max-w-2xl px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-1 outline-none">
            {status === 'sent' ? (
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={restart} className={primary}>{t('done_again')}</button>
                <Link to="/home" className="flex min-h-[52px] w-full items-center justify-center rounded-2xl border border-gray-300 px-4 text-center text-[17px] font-semibold text-gray-800">
                  {t('done_home')}
                </Link>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-[15px] text-gray-600">
                  <button
                    type="button"
                    onClick={() => askAgain(answered.at(-1)?.name ?? 'category')}
                    disabled={status === 'sending'}
                    className="-ml-2 flex min-h-11 items-center gap-1 rounded-lg px-2 font-medium hover:bg-gray-100 disabled:opacity-50"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden /> {t('back')}
                  </button>
                  <span className="tabular-nums">{step} / {steps}</span>
                </div>
                <div className={typing ? 'invisible' : 'animate-in fade-in duration-200 motion-reduce:animate-none'}>
                  {next ? (
                    <AnswerBar key={next.name} q={next} onAnswer={(value) => answer(next.name, value)} />
                  ) : (
                    <>
                      {status === 'failed' && (
                        <p className="pb-2 text-[15px] font-medium text-red-600" role="alert">
                          {t('err_send')} {t('err_still')} <a href={`mailto:${EMAIL}`} className="inline-block underline">{EMAIL}</a>
                        </p>
                      )}
                      <button type="submit" form={FORM} disabled={status === 'sending'} className={primary}>
                        {status === 'sending' && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
                        {status !== 'sending' ? t('submit') : uploaded === null || uploaded === 100 ? t('sending') : `${t('uploading')} ${uploaded}%`}
                      </button>
                      <p className="pt-2 text-center text-[13px] text-gray-600">
                        {t('only_for_quote')} <Link to="/privacy" className="underline">{t('nav_privacy')}</Link>
                      </p>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
