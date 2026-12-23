import { memo, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Database, Download, Search, Trash2, Upload, X } from 'lucide-react';
import { CATEGORIES, TONE_OPTIONS } from '../constants/archive';
import type { CategoryId, ToneId } from '../types/archive';

interface HeaderProps {
  tone: ToneId;
  onChangeTone: (tone: ToneId) => void;
  currentCategory: CategoryId;
  onSelectCategory: (category: CategoryId) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onResetAll: () => void;
}

const ScrollProgressBar = memo(function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const sync = () => {
      raf = 0;
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      const ratio = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0;
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${ratio})`;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div className="h-[1px] w-full bg-white/[0.06]">
      <div
        ref={barRef}
        className="h-full w-full origin-left will-change-transform"
        style={{
          transform: 'scaleX(0)',
          backgroundColor: 'var(--accent)',
        }}
      />
    </div>
  );
});

export const Header = memo(function Header({
  tone,
  onChangeTone,
  currentCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  onExport,
  onImport,
  onResetAll,
}: HeaderProps) {
  const [wheelSpins, setWheelSpins] = useState(0);
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dataMenuRef = useRef<HTMLDivElement>(null);

  const handleCategoryClick = (category: CategoryId) => {
    if (category !== currentCategory) {
      setWheelSpins((s) => s + 1);
    }
    onSelectCategory(category);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDataMenuOpen(false);
        setConfirmReset(false);
      }
      if (e.key === '/' && document.activeElement !== searchInputRef.current) {
        const tag = document.activeElement?.tagName.toLowerCase();
        if (tag !== 'input' && tag !== 'textarea') {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    };
    const onOutsideClick = (e: MouseEvent) => {
      if (dataMenuRef.current && !dataMenuRef.current.contains(e.target as Node)) {
        setDataMenuOpen(false);
        setConfirmReset(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onOutsideClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onOutsideClick);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-gradient-to-b from-[#050505]/95 via-[#050505]/88 to-[#050505]/70 backdrop-blur-md">
      <div className="mx-auto flex w-[min(94%,1600px)] flex-col gap-4 py-5 xl:flex-row xl:items-center xl:justify-between xl:gap-5">
        {/* Brand */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setWheelSpins((s) => s + 1)}
            className="flex shrink-0 items-center gap-3.5 rounded-xl text-left cursor-pointer"
            aria-label="The Archive"
          >
            <motion.img
              src="./assets/mahoraga.png"
              alt=""
              aria-hidden="true"
              animate={{ rotate: wheelSpins * 180 }}
              whileHover={{ rotate: wheelSpins * 180 + 360 }}
              transition={{ type: 'spring', stiffness: 85, damping: 14 }}
              className="h-12 w-12 shrink-0 object-contain sm:h-13 sm:w-13"
            />
            <span className="font-brand whitespace-nowrap text-[1.9rem] font-bold tracking-[-0.03em] text-white sm:text-[2.15rem]">
              The Archive
            </span>
          </button>

          {/* Mobile Tone Selector */}
          <div className="flex items-center gap-2.5 xl:hidden" role="group" aria-label="Accent color">
            {TONE_OPTIONS.map((item) => {
              const active = tone === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-label={`Accent ${item.label}`}
                  aria-pressed={active}
                  onClick={() => onChangeTone(item.id)}
                  className={`h-4 w-4 cursor-pointer rounded-full transition-transform duration-150 ${
                    active
                      ? 'scale-125 ring-2 ring-white/60 ring-offset-2 ring-offset-[#050505]'
                      : 'opacity-50 hover:opacity-95'
                  }`}
                  style={{ backgroundColor: item.hex }}
                />
              );
            })}
          </div>
        </div>

        {/* Category Navigation */}
        <nav
          aria-label="Categories"
          className="flex items-center gap-2.5 overflow-x-auto pb-1 sm:gap-3.5 2xl:gap-5 xl:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {CATEGORIES.map((category) => {
            const isActive = currentCategory === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleCategoryClick(category.id)}
                className={`font-heading relative shrink-0 rounded-lg px-2 py-2 text-[15px] font-semibold tracking-wide transition-colors duration-200 sm:text-base cursor-pointer ${
                  isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <span className="relative z-10 whitespace-nowrap">{category.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="activeNavUnderline"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-x-2 bottom-0 h-[2px] rounded-full"
                    style={{ backgroundColor: 'var(--accent)' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Search + Backup + Selectable Accent Dots */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-48 xl:w-40 2xl:w-52 sm:flex-initial">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search titles"
              placeholder="Search (/)"
              className="w-full rounded-full border border-white/14 bg-white/[0.03] py-2 pl-9 pr-8 text-xs text-zinc-100 placeholder:text-zinc-400 transition-[border-color,background-color] focus:border-white/40 focus:bg-white/[0.06] [&::-webkit-search-cancel-button]:hidden"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Backup dropdown */}
          <div ref={dataMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setDataMenuOpen((v) => !v);
                setConfirmReset(false);
              }}
              aria-haspopup="menu"
              aria-expanded={dataMenuOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/14 bg-white/[0.03] text-zinc-300 transition-[border-color,background-color,color] hover:border-white/35 hover:bg-white/[0.07] hover:text-white cursor-pointer"
              title="Backup & Restore"
              aria-label="Backup and restore menu"
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <AnimatePresence>
              {dataMenuOpen && (
                <motion.div
                  role="menu"
                  aria-label="Backup and restore options"
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.96 }}
                  transition={{ duration: 0.14 }}
                  className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-white/14 bg-[#0b0b0d] p-1.5 shadow-2xl"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onExport();
                      setDataMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.07] hover:text-white cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                    <span>Export backup</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      fileInputRef.current?.click();
                      setDataMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-white/[0.07] hover:text-white cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                    <span>Import backup</span>
                  </button>
                  <div className="my-1 h-px bg-white/[0.07]" />
                  {!confirmReset ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => setConfirmReset(true)}
                      className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-xs font-medium text-rose-400 transition-colors hover:bg-rose-500/12 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset all rankings</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onResetAll();
                        setConfirmReset(false);
                        setDataMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[10px] bg-rose-500/20 px-3 py-2 text-left text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/35 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Confirm reset</span>
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImport(file);
                e.target.value = '';
              }}
            />
          </div>

          {/* Desktop 6-Color Selectable Accent Selector */}
          <div className="hidden items-center gap-2.5 pl-1 xl:flex" role="group" aria-label="Accent color">
            {TONE_OPTIONS.map((item) => {
              const active = tone === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-label={`Accent ${item.label}`}
                  aria-pressed={active}
                  onClick={() => onChangeTone(item.id)}
                  className={`h-3.5 w-3.5 cursor-pointer rounded-full transition-all duration-150 ${
                    active
                      ? 'scale-125 ring-2 ring-white/60 ring-offset-2 ring-offset-[#050505]'
                      : 'opacity-50 hover:scale-110 hover:opacity-95'
                  }`}
                  style={{ backgroundColor: item.hex }}
                />
              );
            })}
          </div>
        </div>
      </div>

      <ScrollProgressBar />
    </header>
  );
});
