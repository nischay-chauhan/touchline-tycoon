import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

let bodyScrollLocks = 0;
let previousBodyOverflow = '';

interface ModalProps {
  children: ReactNode;
  labelledBy?: string;
  onClose?: () => void;
  closeLabel?: string;
  width?: number | string;
  className?: string;
  top?: boolean;
  soft?: boolean;
}

export function Modal({
  children,
  labelledBy,
  onClose,
  closeLabel = 'Close',
  width,
  className = '',
  top = false,
  soft = false,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const timer = window.setTimeout(() => panel?.focus({ preventScroll: true }), 30);
    return () => {
      window.clearTimeout(timer);
      previous?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (!onClose) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const backdrops = document.querySelectorAll('.modal-backdrop');
      const topmost = backdrops[backdrops.length - 1];
      if (topmost && panelRef.current && !topmost.contains(panelRef.current)) return;
      onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  useEffect(() => {
    if (bodyScrollLocks === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    bodyScrollLocks += 1;
    return () => {
      bodyScrollLocks = Math.max(0, bodyScrollLocks - 1);
      if (bodyScrollLocks === 0) document.body.style.overflow = previousBodyOverflow;
    };
  }, []);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null || element === document.activeElement);
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || active === panel || !panel.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !panel.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };
    panel.addEventListener('keydown', handleKey);
    return () => panel.removeEventListener('keydown', handleKey);
  }, []);

  const style =
    width !== undefined
      ? ({ '--modal-w': typeof width === 'number' ? `${width}px` : width } as CSSProperties)
      : undefined;

  return createPortal(
    <div
      className={`modal-backdrop${top ? ' modal-backdrop--top' : ''}${soft ? ' modal-backdrop--soft' : ''}`}
      onMouseDown={(event) => {
        if (onClose && event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={`modal ${className}`}
        style={style}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
      >
        {onClose && (
          <button type="button" className="icon-btn modal__close" onClick={onClose} aria-label={closeLabel}>
            <X />
          </button>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}
