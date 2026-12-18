import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';
import { copyTextToClipboard } from '../utils/clipboardAndDownload';

interface SkillCopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  ariaLabel?: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md';
  className?: string;
}

let lastStatusAnnouncement = '';

export default function SkillCopyButton({
  text,
  label = 'Sao chép',
  copiedLabel = 'Đã sao chép',
  ariaLabel,
  variant = 'secondary',
  size = 'sm',
  className = ''
}: SkillCopyButtonProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [liveMessage, setLiveMessage] = useState('');
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }

    const ok = await copyTextToClipboard(text);
    const nextStatus = ok ? 'copied' : 'failed';
    let nextMessage = ok ? copiedLabel : 'Không thể sao chép';

    // Append NBSP on repeated identical status so VoiceOver announces repeat copies
    if (nextMessage === lastStatusAnnouncement) {
      nextMessage += '\u00A0';
    }
    lastStatusAnnouncement = nextMessage;

    setStatus(nextStatus);
    setLiveMessage(nextMessage);

    timeoutRef.current = window.setTimeout(() => {
      setStatus('idle');
      setLiveMessage('');
      timeoutRef.current = null;
    }, 2200);
  };

  const variantClasses =
    variant === 'primary'
      ? 'bg-[#1E293B] text-white hover:bg-[#0F172A] border border-[#1E293B]'
      : variant === 'ghost'
        ? 'bg-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
        : 'bg-white text-slate-800 hover:bg-slate-50 border border-slate-300 hover:border-slate-400';

  const sizeClasses =
    size === 'md'
      ? 'min-h-10 px-3.5 py-2 text-xs sm:text-sm'
      : 'min-h-9 px-3 py-1.5 text-xs';

  const statusClasses =
    status === 'copied'
      ? 'border-emerald-500/80 text-emerald-700 bg-emerald-50 hover:bg-emerald-50'
      : status === 'failed'
        ? 'border-rose-400 text-rose-700 bg-rose-50 hover:bg-rose-50'
        : variantClasses;

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={ariaLabel}
        data-copied={status === 'copied' ? '' : undefined}
        data-failed={status === 'failed' ? '' : undefined}
        className={`inline-flex items-center justify-center gap-1.5 min-w-9 rounded-xl font-bold transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F05A28] ${sizeClasses} ${statusClasses} ${className}`}
      >
        {status === 'copied' ? (
          <Check size={14} aria-hidden="true" className="shrink-0" />
        ) : status === 'failed' ? (
          <AlertCircle size={14} aria-hidden="true" className="shrink-0" />
        ) : (
          <Copy size={14} aria-hidden="true" className="shrink-0" />
        )}
        <span>{status === 'copied' ? copiedLabel : status === 'failed' ? 'Lỗi copy' : label}</span>
      </button>

      {/* Live region kept outside the button and hidden via opacity (stays in a11y tree) */}
      <span
        role="status"
        data-visible={status !== 'idle' ? 'true' : 'false'}
        className="skill-copy-tip sr-only"
      >
        {liveMessage}
      </span>
    </span>
  );
}
