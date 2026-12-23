import { Wrench } from 'lucide-react';

/** The wrench mark; also the "face" of the quote chat. */
export default function Logo({ className = 'h-8 w-8 rounded-lg' }: { className?: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-teal-500 to-cyan-600 ${className}`}>
      <Wrench className="h-4 w-4 text-white" aria-hidden />
    </span>
  );
}
