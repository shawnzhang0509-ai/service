import type { ReactNode } from 'react';
import { Pencil } from 'lucide-react';
import Logo from '@/sections/Logo';
import { useLanguage } from '@/context/LanguageContext';
import { priceLines, priceText, type Estimate } from '@/lib/estimate';

const appear = 'animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none';

export function BotBubble({ children }: { children: ReactNode }) {
  return (
    <div className={`flex items-end gap-2 ${appear}`}>
      <Logo className="h-8 w-8 rounded-full" />
      <div className="max-w-[80%] rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-base leading-relaxed text-gray-900 shadow-sm">{children}</div>
    </div>
  );
}

/** The customer's answer. Tapping it goes back to that question. */
export function UserBubble({ children, onEdit }: { children: ReactNode; onEdit?: () => void }) {
  const { t } = useLanguage();
  return (
    <div className={`flex justify-end ${appear}`}>
      <button
        type="button"
        onClick={onEdit}
        disabled={!onEdit}
        className="group flex max-w-[80%] items-center gap-2 rounded-2xl rounded-br-md bg-teal-600 px-4 py-2.5 text-left text-base leading-relaxed text-white"
      >
        <span className="min-w-0 break-words">{children}</span>
        {onEdit && <Pencil className="h-3.5 w-3.5 shrink-0 text-teal-200 group-hover:text-white" aria-label={t('change')} />}
      </button>
    </div>
  );
}

export function TypingBubble() {
  const { t } = useLanguage();
  return (
    <BotBubble>
      <span className="flex h-6 items-center gap-1" role="img" aria-label={t('typing')}>
        {[0, 150, 300].map((ms) => (
          <span key={ms} className="h-2 w-2 animate-bounce rounded-full bg-gray-400" style={{ animationDelay: `${ms}ms` }} />
        ))}
      </span>
    </BotBubble>
  );
}

export function PriceCard({ estimate }: { estimate: Estimate | null }) {
  const { t } = useLanguage();
  if (!estimate) return <BotBubble>{t('price_none')}</BotBubble>;
  return (
    <div className={`ml-10 max-w-md rounded-2xl bg-gradient-to-br from-teal-600 to-cyan-700 px-5 py-4 text-white shadow-md ${appear}`}>
      <p className="text-[15px] font-medium">
        {t('price_title')}
        {estimate.per && ` · ${t(estimate.per)}`}
      </p>
      <p className="mt-1 text-[clamp(24px,7.8vw,32px)] font-bold leading-tight tabular-nums">{priceText(estimate, t)}</p>
      {priceLines(estimate, t).map((line) => <p key={line} className="mt-1 break-keep text-[15px] font-medium">{line}</p>)}
      <p className="mt-2 text-sm leading-relaxed text-teal-50">
        {estimate.per === 'per_callout' && `${t('price_note_callout')} `}
        {t('price_note')}
      </p>
    </div>
  );
}
