import { memo } from 'react';
import { ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';
import { ANIMATED_SUBS, ANIME_SUBS, CATEGORIES, REGIONS } from '../constants/archive';
import type { AnimatedSubId, AnimeSubId, CategoryId, RegionId } from '../types/archive';

interface ControlsBarProps {
  currentCategory: CategoryId;
  currentRegion: RegionId;
  currentAnimatedSub: AnimatedSubId;
  currentAnimeSub: AnimeSubId;
  onSelectRegion: (region: RegionId) => void;
  onSelectAnimatedSub: (sub: AnimatedSubId) => void;
  onSelectAnimeSub: (sub: AnimeSubId) => void;
  watchlistVisible: boolean;
  onToggleWatchlist: () => void;
}

export const ControlsBar = memo(function ControlsBar({
  currentCategory,
  currentRegion,
  currentAnimatedSub,
  currentAnimeSub,
  onSelectRegion,
  onSelectAnimatedSub,
  onSelectAnimeSub,
  watchlistVisible,
  onToggleWatchlist,
}: ControlsBarProps) {
  const categoryConfig = CATEGORIES.find((c) => c.id === currentCategory);
  const subFilter = categoryConfig?.subFilter ?? null;

  const subItems =
    subFilter === 'region'
      ? REGIONS.map((item) => ({
          id: item.id,
          label: item.label,
          active: currentRegion === item.id,
          onSelect: () => onSelectRegion(item.id),
        }))
      : subFilter === 'animated'
        ? ANIMATED_SUBS.map((item) => ({
            id: item.id,
            label: item.label,
            active: currentAnimatedSub === item.id,
            onSelect: () => onSelectAnimatedSub(item.id),
          }))
        : subFilter === 'anime'
          ? ANIME_SUBS.map((item) => ({
              id: item.id,
              label: item.label,
              active: currentAnimeSub === item.id,
              onSelect: () => onSelectAnimeSub(item.id),
            }))
          : [];

  return (
    <div className="mb-7 flex items-center justify-between gap-4">
      {/* Left: Sub-category tabs */}
      <div className="flex items-center gap-6" role="group" aria-label="Subcategory filter">
        {subItems.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.active}
            onClick={item.onSelect}
            className={`font-heading relative rounded-md px-0.5 pb-1.5 text-[15px] font-medium tracking-wide transition-colors cursor-pointer ${
              item.active ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            {item.label}
            {item.active && (
              <motion.span
                layoutId="subFilterUnderline"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-x-0 bottom-0 h-[1.5px] rounded-full"
                style={{ backgroundColor: 'var(--accent)' }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Right: Watchlist Toggle */}
      <button
        type="button"
        aria-expanded={watchlistVisible}
        aria-controls="watchlist-region"
        onClick={onToggleWatchlist}
        className="group flex items-center gap-2 rounded-lg px-1 py-1 text-xs font-semibold uppercase tracking-[0.16em] opacity-90 transition-[opacity,transform] hover:translate-x-0.5 hover:opacity-100 cursor-pointer"
        style={{ color: 'var(--accent)' }}
      >
        <span>{watchlistVisible ? 'Hide Watchlist' : 'Show Watchlist'}</span>
        <ChevronDown
          aria-hidden="true"
          className={`h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            watchlistVisible ? 'rotate-180' : ''
          }`}
        />
      </button>
    </div>
  );
});
