import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { PLACEMENT_OPTIONS } from '../constants/archive';
import type { ContextMenuState, PlacementId } from '../types/archive';
import { formatPosterTitle } from '../utils/format';

interface ContextMenuProps {
  menu: ContextMenuState;
  currentPlacement: PlacementId;
  onSelectPlacement: (target: PlacementId) => void;
  onClose: (restoreFocus?: boolean) => void;
}

export function ContextMenu({
  menu,
  currentPlacement,
  onSelectPlacement,
  onClose,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!menu.isOpen) return;

    // Move keyboard focus into the menu cleanly when opened
    const selectedIndex = Math.max(
      0,
      PLACEMENT_OPTIONS.findIndex((opt) => opt.id === currentPlacement),
    );
    const frame = requestAnimationFrame(() => {
      itemRefs.current[selectedIndex]?.focus();
    });

    const handleMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose(false);
      }
    };

    const handleScroll = () => onClose(false);

    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [menu.isOpen, currentPlacement, onClose]);

  const handleMenuKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const count = PLACEMENT_OPTIONS.length;
    const currentIndex = itemRefs.current.findIndex((el) => el === document.activeElement);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (currentIndex + 1) % count;
      itemRefs.current[next]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (currentIndex - 1 + count) % count;
      itemRefs.current[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      itemRefs.current[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      itemRefs.current[count - 1]?.focus();
    } else if (e.key === 'Tab') {
      onClose(false);
    }
  };

  const title = menu.file ? formatPosterTitle(menu.file) : '';

  return (
    <AnimatePresence>
      {menu.isOpen && (
        <motion.div
          ref={menuRef}
          role="menu"
          aria-label={`Move ${title} to tier`}
          onKeyDown={handleMenuKeyDown}
          initial={{ opacity: 0, scale: 0.94, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -4 }}
          transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          style={{ left: menu.x, top: menu.y }}
          className="fixed z-50 w-56 overflow-hidden rounded-2xl border border-white/14 bg-[#0b0b0d] p-1.5 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.95)]"
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="border-b border-white/[0.08] px-3 py-2">
            <div className="truncate text-xs font-semibold text-zinc-100">{title}</div>
          </div>

          <div className="mt-1 flex flex-col gap-0.5">
            {PLACEMENT_OPTIONS.map((option, index) => {
              const isSelected = currentPlacement === option.id;
              return (
                <button
                  key={option.id}
                  ref={(el) => {
                    itemRefs.current[index] = el;
                  }}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => {
                    onSelectPlacement(option.id);
                    onClose(true);
                  }}
                  className={`flex w-full items-center justify-between rounded-[10px] px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white/[0.1] text-white'
                      : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={`h-2 w-2 rounded-full ${option.dotColor}`} aria-hidden="true" />
                    <span>{option.label}</span>
                  </span>

                  {isSelected && (
                    <Check
                      className="h-3.5 w-3.5"
                      style={{ color: 'var(--accent)' }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
