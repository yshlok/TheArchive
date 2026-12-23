import { memo, useState, type DragEvent, type MouseEvent } from 'react';
import type { FolderKey, PlacementId } from '../types/archive';
import { PosterCard } from './PosterCard';

interface WatchlistSectionProps {
  visible: boolean;
  folderKey: FolderKey;
  files: string[];
  totalFolderFiles: number;
  searchQuery: string;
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

export const WatchlistSection = memo(function WatchlistSection({
  visible,
  folderKey,
  files,
  totalFolderFiles,
  searchQuery,
  isDraggingAny,
  onContextMenu,
  onDragStartItem,
  onDragEndItem,
  onDropPoster,
}: WatchlistSectionProps) {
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
    onDropPoster('unwatched');
  };

  return (
    <section
      id="watchlist-region"
      aria-label="Watchlist"
      aria-hidden={!visible}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`watchlist-collapse ${visible ? 'is-open' : 'pointer-events-none'}`}
    >
      <div className="watchlist-inner">
        <div
          className={`border-b border-white/[0.06] pb-10 pt-2 transition-colors duration-200 ${
            isDragOver ? 'rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/30' : ''
          }`}
        >
          {files.length > 0 ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(106px,1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(120px,1fr))]">
              {files.map((file) => (
                <PosterCard
                  key={`${folderKey}/${file}`}
                  folderKey={folderKey}
                  file={file}
                  compact
                  onContextMenu={onContextMenu}
                  onDragStartItem={onDragStartItem}
                  onDragEndItem={onDragEndItem}
                />
              ))}
            </div>
          ) : totalFolderFiles === 0 ? (
            <p className="py-5 text-xs text-zinc-400">Nothing in this watchlist yet.</p>
          ) : (
            <p className="py-5 text-xs text-zinc-400">
              {searchQuery
                ? `No matching posters for "${searchQuery}".`
                : isDraggingAny
                  ? 'Drop here to move back to Watchlist.'
                  : 'All posters here are ranked.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
});
