import { memo, useState, type DragEvent, type MouseEvent } from 'react';
import { MoreHorizontal } from 'lucide-react';
import type { FolderKey } from '../types/archive';
import { formatPosterTitle, getPosterImageUrl } from '../utils/format';

interface PosterCardProps {
  folderKey: FolderKey;
  file: string;
  compact?: boolean;
  hoverBorderClass?: string;
  hoverGlowClass?: string;
  onContextMenu: (
    e: MouseEvent<HTMLElement>,
    folderKey: FolderKey,
    file: string,
    returnFocusEl?: HTMLElement | null,
  ) => void;
  onDragStartItem: (folderKey: FolderKey, file: string) => void;
  onDragEndItem: () => void;
}

export const PosterCard = memo(function PosterCard({
  folderKey,
  file,
  compact = false,
  hoverBorderClass,
  hoverGlowClass,
  onContextMenu,
  onDragStartItem,
  onDragEndItem,
}: PosterCardProps) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);
  const title = formatPosterTitle(file);
  const src = getPosterImageUrl(folderKey, file);

  const handleDragStart = (e: DragEvent<HTMLDivElement>) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', `${folderKey}/${file}`);
    onDragStartItem(folderKey, file);
  };

  const tierHoverClasses =
    hoverBorderClass && hoverGlowClass
      ? `${hoverBorderClass} ${hoverGlowClass}`
      : 'card-accent-hover';

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={onDragEndItem}
      onContextMenu={(e) => {
        e.preventDefault();
        onContextMenu(e, folderKey, file, null);
      }}
      className={`poster-card-surface group relative aspect-[2/3] w-full cursor-grab overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0a0c] active:cursor-grabbing ${tierHoverClasses}`}
    >
      {/* Shimmer skeleton while image decodes */}
      {!loaded && !errored && (
        <div className="poster-skeleton absolute inset-0 flex items-end p-2.5">
          <span className="line-clamp-2 text-[11px] font-medium text-zinc-400">{title}</span>
        </div>
      )}

      {/* Poster artwork */}
      {!errored ? (
        <img
          src={src}
          alt={title}
          loading="lazy"
          decoding="async"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
          className={`poster-card-img h-full w-full object-cover ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-zinc-950 p-2.5 text-center text-xs text-zinc-400">
          {title}
        </div>
      )}

      {/* Subtle inner edge */}
      <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/[0.05]" />

      {/* Accessible rank menu trigger (always visible on touch & keyboard focus) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          const btn = e.currentTarget;
          const rect = btn.getBoundingClientRect();
          onContextMenu(
            {
              ...e,
              clientX: rect.left,
              clientY: rect.bottom + 6,
            } as MouseEvent<HTMLElement>,
            folderKey,
            file,
            btn,
          );
        }}
        aria-haspopup="menu"
        aria-label={`Move ${title} to tier`}
        title="Move to tier (or right-click)"
        className={`absolute right-1.5 top-1.5 z-10 flex items-center justify-center rounded-full border border-white/25 bg-black/85 text-zinc-200 opacity-0 transition-opacity duration-200 hover:border-white/60 hover:text-white group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-90 cursor-pointer ${
          compact ? 'h-7 w-7' : 'h-8 w-8'
        }`}
      >
        <MoreHorizontal className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
      </button>

      {/* Bottom title gradient (uniform band height across rows) */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-end bg-gradient-to-t from-black/95 via-black/65 to-transparent ${
          compact ? 'h-16 px-2 pb-2' : 'h-20 px-2.5 pb-2.5'
        }`}
      >
        <div
          className={`line-clamp-2 font-semibold leading-tight text-white/90 transition-colors duration-200 group-hover:text-white ${
            compact ? 'text-[11px]' : 'text-[12px]'
          }`}
        >
          {title}
        </div>
      </div>
    </div>
  );
});
