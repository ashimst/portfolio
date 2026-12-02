import { forwardRef, useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m, useIsPresent, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { dur, ease } from '../../motion/tokens';

// Full-view image dialog. Opens from the thumbnail that was clicked (origin is
// that thumbnail's centre), traps focus, locks page scroll, Esc closes, arrow
// keys step through, and focus returns to the thumbnail on close.
export default function Lightbox({ images, index, origin, onClose, onIndex }) {
  const open = index != null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <Dialog key="lightbox" images={images} index={index} origin={origin} onClose={onClose} onIndex={onIndex} />
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Dialog({ images, index, origin, onClose, onIndex }) {
  const reduce = useReducedMotion();
  // while exiting, the fading layer must not catch clicks or keys
  const present = useIsPresent();
  const ref = useRef(null);
  const closeRef = useRef(null);
  const count = images.length;
  const img = images[index];

  const step = useCallback((d) => onIndex((index + d + count) % count), [index, count, onIndex]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevPad = document.body.style.paddingRight;
    const bar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (bar > 0) document.body.style.paddingRight = `${bar}px`;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPad;
    };
  }, []);

  useEffect(() => {
    if (!present) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' && count > 1) {
        step(1);
      } else if (e.key === 'ArrowLeft' && count > 1) {
        step(-1);
      } else if (e.key === 'Tab') {
        const nodes = ref.current?.querySelectorAll(
          'button:not([disabled]):not([tabindex="-1"]), [href], [tabindex]:not([tabindex="-1"])',
        );
        if (!nodes?.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, step, count, present]);

  const ox = origin ? `${origin.x}px` : '50%';
  const oy = origin ? `${origin.y}px` : '50%';

  return (
    <m.div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={img.caption || `Image ${index + 1} of ${count}`}
      className="fixed inset-0 z-[90] flex flex-col"
      style={present ? undefined : { pointerEvents: 'none' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: dur.fast, ease: ease.out } }}
      transition={{ duration: dur.base, ease: ease.out }}
    >
      <div aria-hidden onClick={onClose} className="absolute inset-0 bg-[rgb(4_5_7/0.82)]" />

      <m.figure
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-4 pt-20 sm:px-20 sm:pb-6"
        style={{ transformOrigin: `${ox} ${oy}` }}
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={
          reduce
            ? { opacity: 0, transition: { duration: dur.fast, ease: ease.out } }
            : { opacity: 0, scale: 0.96, transition: { duration: dur.fast, ease: ease.out } }
        }
        transition={{ duration: dur.page, ease: ease.out }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <m.img
            key={img.src}
            src={img.src}
            alt={img.caption || ''}
            className="relative max-h-full max-w-full rounded-[14px] object-contain shadow-[0_30px_80px_-30px_rgb(0_0_0/0.8)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: dur.fast, ease: ease.out }}
          />
        </AnimatePresence>
      </m.figure>

      <div className="relative flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="glass flex w-full max-w-[56rem] items-center gap-3 rounded-[20px] p-2 pl-5">
          <p className="min-w-0 flex-1 py-2 text-[14.5px] leading-[1.45] text-text-secondary">
            {img.caption || ' '}
          </p>
          {count > 1 && (
            <>
              <span className="font-mono text-[13px] text-text-tertiary tabular">
                {index + 1}/{count}
              </span>
              <IconButton label="Previous image" onClick={() => step(-1)}>
                <ChevronLeft size={20} />
              </IconButton>
              <IconButton label="Next image" onClick={() => step(1)}>
                <ChevronRight size={20} />
              </IconButton>
            </>
          )}
          <IconButton ref={closeRef} label="Close" onClick={onClose}>
            <X size={20} />
          </IconButton>
        </div>
      </div>
    </m.div>
  );
}

const IconButton = forwardRef(function IconButton({ label, onClick, children }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-primary transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[rgb(var(--particle)/0.08)] active:scale-[0.95]"
    >
      {children}
    </button>
  );
});
