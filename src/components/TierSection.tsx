import { memo, useState, type DragEvent, type MouseEvent } from 'react';
import type { TierConfig } from '../constants/archive';
import type { FolderKey, PlacementId } from '../types/archive';
import { PosterCard } from './PosterCard';

interface TierSectionProps {
  tier: TierConfig;
  folderKey: FolderKey;
  files: string[];
  isDraggingAny: boolean;
  onContextMenu: (
    e: MouseEvent<HTMLElement>,
    folderKey: FolderKey,
    file: string,
    returnFocusEl?: HTMLElement | null,
  ) => void;
  onDragStartItem: (folderKey: FolderKey, file: string) => void;
  onDragEndItem: () => void;
  onDropPoster: (target: PlacementId) => void;
}

export const TierSection = memo(function TierSection({
  tier,
  folderKey,
  files,
  isDraggingAny,
  onContextMenu,
  onDragStartItem,
  onDragEndItem,
  onDropPoster,
}: TierSectionProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    onDropPoster(tier.id);
  };

  return (
    <section
      aria-label={tier.title}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`grid grid-cols-1 gap-6 border-t border-white/[0.06] pt-10 transition-colors duration-200 first:border-t-0 first:pt-2 lg:grid-cols-[240px_1fr] lg:gap-12 ${
        isDragOver ? `rounded-2xl border-t-transparent px-5 py-6 ${tier.dropHighlight}` : ''
      }`}
    >
      {/* Left Sticky Tier Heading */}
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h2 className="font-display text-3xl font-semibold leading-[0.96] tracking-tight text-white sm:text-4xl">
          {tier.title}
        </h2>

        <div className="mt-4 flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className={`h-2 w-2 shrink-0 rounded-full ${tier.dotColor} ${tier.dotGlow}`}
          />
          <div className={`h-px w-full bg-gradient-to-r ${tier.accentLine}`} />
        </div>
      </div>

      {/* Right Poster Grid */}
      <div>
        {files.length > 0 ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-4 sm:grid-cols-[repeat(auto-fill,minmax(144px,1fr))]">
            {files.map((file) => (
              <PosterCard
                key={`${folderKey}/${file}`}
                folderKey={folderKey}
                file={file}
                hoverBorderClass={tier.hoverBorder}
                hoverGlowClass={tier.hoverGlow}
                onContextMenu={onContextMenu}
                onDragStartItem={onDragStartItem}
                onDragEndItem={onDragEndItem}
              />
            ))}
          </div>
        ) : (
          <div className="flex min-h-[84px] items-center">
            {isDragOver ? (
              <span className="text-xs font-medium text-zinc-100">
                Drop to place in {tier.title}
              </span>
            ) : isDraggingAny ? (
              <span className="text-xs text-zinc-400">Drag here for {tier.title}</span>
            ) : (
              <span className="h-px w-10 bg-white/[0.1]" aria-hidden="true" />
            )}
          </div>
        )}
      </div>
    </section>
  );
});
