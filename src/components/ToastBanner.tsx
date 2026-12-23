import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, X } from 'lucide-react';
import type { ToastMessage } from '../types/archive';

interface ToastBannerProps {
  toast: ToastMessage | null;
  onUndo: () => void;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onUndo, onDismiss }: ToastBannerProps) {
  return (
    <div role="status" aria-live="polite" aria-atomic="true">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-full border border-white/14 bg-[#0b0b0d] px-4 py-2.5 shadow-2xl"
          >
            <div className="text-xs">
              <span className="font-semibold text-white">{toast.title}</span>
              <span className="mx-1.5 text-zinc-400" aria-hidden="true">
                →
              </span>
              <span style={{ color: 'var(--accent)' }}>{toast.targetLabel}</span>
            </div>

            {toast.canUndo && (
              <button
                type="button"
                onClick={onUndo}
                className="flex items-center gap-1 rounded-full border border-white/16 px-2.5 py-0.5 text-[11px] font-medium text-zinc-200 transition-colors hover:border-white/40 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Undo</span>
              </button>
            )}

            <button
              type="button"
              onClick={onDismiss}
              className="rounded-full p-1 text-zinc-400 transition-colors hover:text-white cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
