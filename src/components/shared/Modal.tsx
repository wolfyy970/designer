import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { DialogViewport } from './DialogViewport';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  size?: 'md' | 'md+' | 'lg' | 'xl' | '2xl';
  /** Overlay + panel stacking (e.g. z-[60] above another modal). */
  zIndexClass?: string;
  /** Panel max height; inner area scrolls. */
  maxHeightClass?: string;
}

const SIZE_CLASSES = {
  md: 'max-w-lg',
  'md+': 'max-w-2xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
  '2xl': 'max-w-6xl',
};

export default function Modal({
  open,
  onClose,
  title,
  children,
  size = 'md',
  zIndexClass = 'z-50',
  maxHeightClass = 'max-h-[var(--max-height-modal)]',
}: ModalProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.focus();

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('keydown', handleEsc);
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <DialogViewport zIndexClass={zIndexClass} onBackdropClick={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative z-10 mx-4 flex ${maxHeightClass} w-full min-h-0 flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface-raised shadow-2xl outline-none ${SIZE_CLASSES[size]}`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface-raised px-5 py-3">
          <h2 id={titleId} className="text-base font-semibold text-fg">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="inline-flex size-7 items-center justify-center rounded text-fg-muted transition-colors hover:bg-surface hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </DialogViewport>
  );
}
