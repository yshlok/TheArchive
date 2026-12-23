import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import rawManifest from '../data/posters.json';
import {
  CATEGORIES,
  TIERS,
  TONE_OPTIONS,
  getCategoryTotalCount,
  resolveFolderKey,
} from '../constants/archive';
import type {
  AnimatedSubId,
  AnimeSubId,
  ArchiveStateMap,
  CategoryId,
  ContextMenuState,
  FolderKey,
  PlacementId,
  PosterManifest,
  RegionId,
  TierId,
  ToastMessage,
  ToneId,
} from '../types/archive';
import { formatPosterTitle, getPlacementLabel } from '../utils/format';
import {
  applyPosterPlacement,
  getPosterPlacement,
  loadArchiveState,
  loadUiPrefs,
  sanitizeArchiveState,
  saveArchiveState,
  saveUiPrefs,
} from '../utils/storage';

const manifest = rawManifest as PosterManifest;

interface UndoEntry {
  folderKey: FolderKey;
  file: string;
  previousPlacement: PlacementId;
}

function getInitialCategory(): CategoryId {
  const prefs = loadUiPrefs();
  if (prefs.lastCategory === 'animemovies') {
    return 'anime';
  }
  if (prefs.lastCategory && CATEGORIES.some((c) => c.id === prefs.lastCategory)) {
    return prefs.lastCategory as CategoryId;
  }
  const firstPopulated = CATEGORIES.find((c) => getCategoryTotalCount(manifest, c.id) > 0);
  return firstPopulated?.id ?? 'movies';
}

function getInitialRegion(): RegionId {
  const prefs = loadUiPrefs();
  return prefs.lastRegion === 'indian' ? 'indian' : 'global';
}

function getInitialAnimatedSub(): AnimatedSubId {
  const prefs = loadUiPrefs();
  return prefs.lastAnimatedSub === 'series' ? 'series' : 'movies';
}

function getInitialAnimeSub(): AnimeSubId {
  const prefs = loadUiPrefs();
  if (prefs.lastCategory === 'animemovies' || prefs.lastAnimeSub === 'movies') {
    return 'movies';
  }
  return 'series';
}

function getInitialTone(): ToneId {
  const prefs = loadUiPrefs();
  if (prefs.tone && TONE_OPTIONS.some((t) => t.id === prefs.tone)) {
    return prefs.tone;
  }
  return 'mono';
}

export function useArchiveState() {
  const [archiveState, setArchiveState] = useState<ArchiveStateMap>(() => loadArchiveState());
  const [tone, setTone] = useState<ToneId>(getInitialTone);
  const [currentCategory, setCurrentCategory] = useState<CategoryId>(getInitialCategory);
  const [currentRegion, setCurrentRegion] = useState<RegionId>(getInitialRegion);
  const [currentAnimatedSub, setCurrentAnimatedSub] =
    useState<AnimatedSubId>(getInitialAnimatedSub);
  const [currentAnimeSub, setCurrentAnimeSub] = useState<AnimeSubId>(getInitialAnimeSub);
  const [searchQuery, setSearchQuery] = useState('');
  const [manualWatchlistOverride, setManualWatchlistOverride] = useState<boolean | null>(() => {
    const prefs = loadUiPrefs();
    return typeof prefs.watchlistOpen === 'boolean' ? prefs.watchlistOpen : null;
  });

  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    isOpen: false,
    x: 0,
    y: 0,
    file: '',
    folderKey: 'shows',
  });

  const [draggedItem, setDraggedItem] = useState<{
    file: string;
    folderKey: FolderKey;
  } | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const undoStackRef = useRef<UndoEntry[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const menuReturnFocusRef = useRef<HTMLElement | null>(null);

  const activeFolderKey = useMemo(
    () => resolveFolderKey(currentCategory, currentRegion, currentAnimatedSub, currentAnimeSub),
    [currentCategory, currentRegion, currentAnimatedSub, currentAnimeSub],
  );

  const currentFiles = useMemo(() => manifest[activeFolderKey] ?? [], [activeFolderKey]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredFiles = useMemo(() => {
    if (!normalizedQuery) return currentFiles;
    return currentFiles.filter((file) =>
      formatPosterTitle(file).toLowerCase().includes(normalizedQuery),
    );
  }, [currentFiles, normalizedQuery]);

  const groupedPosters = useMemo(() => {
    const unwatched: string[] = [];
    const byTier: Record<TierId, string[]> = {
      'absolute-cinema': [],
      'peak-fiction': [],
      watchable: [],
      'waste-of-time': [],
    };

    for (const file of filteredFiles) {
      const placement = getPosterPlacement(archiveState, activeFolderKey, file);
      if (placement === 'unwatched') {
        unwatched.push(file);
      } else {
        byTier[placement].push(file);
      }
    }

    return { unwatched, byTier };
  }, [archiveState, activeFolderKey, filteredFiles]);

  const folderStats = useMemo(() => {
    let watchedCount = 0;
    let unwatchedCount = 0;
    for (const file of currentFiles) {
      const placement = getPosterPlacement(archiveState, activeFolderKey, file);
      if (placement === 'unwatched') unwatchedCount += 1;
      else watchedCount += 1;
    }
    return {
      total: currentFiles.length,
      watched: watchedCount,
      unwatched: unwatchedCount,
    };
  }, [archiveState, activeFolderKey, currentFiles]);

  const watchlistVisible = useMemo(() => {
    if (normalizedQuery.length > 0 && groupedPosters.unwatched.length > 0) {
      return true;
    }
    if (manualWatchlistOverride !== null) {
      return manualWatchlistOverride;
    }
    return folderStats.watched === 0 && folderStats.unwatched > 0;
  }, [
    normalizedQuery,
    groupedPosters.unwatched.length,
    manualWatchlistOverride,
    folderStats.watched,
    folderStats.unwatched,
  ]);

  useEffect(() => {
    saveArchiveState(archiveState);
  }, [archiveState]);

  useEffect(() => {
    document.documentElement.setAttribute('data-tone', tone);
  }, [tone]);

  useEffect(() => {
    saveUiPrefs({
      lastCategory: currentCategory,
      lastRegion: currentRegion,
      lastAnimatedSub: currentAnimatedSub,
      lastAnimeSub: currentAnimeSub,
      watchlistOpen: manualWatchlistOverride ?? undefined,
      tone,
    });
  }, [
    currentCategory,
    currentRegion,
    currentAnimatedSub,
    currentAnimeSub,
    manualWatchlistOverride,
    tone,
  ]);

  const showToast = useCallback((title: string, targetLabel: string, canUndo: boolean) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({
      id: Date.now(),
      title,
      targetLabel,
      canUndo,
    });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3400);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const movePoster = useCallback(
    (folderKey: FolderKey, file: string, target: PlacementId, recordUndo = true) => {
      if (manualWatchlistOverride === null && watchlistVisible) {
        setManualWatchlistOverride(true);
      }

      setArchiveState((prev) => {
        const previousPlacement = getPosterPlacement(prev, folderKey, file);
        if (previousPlacement === target) return prev;

        if (recordUndo) {
          undoStackRef.current.push({ folderKey, file, previousPlacement });
          if (undoStackRef.current.length > 30) {
            undoStackRef.current.shift();
          }
        }

        return applyPosterPlacement(prev, folderKey, file, target);
      });

      showToast(formatPosterTitle(file), getPlacementLabel(target), recordUndo);
    },
    [manualWatchlistOverride, watchlistVisible, showToast],
  );

  const undoLastMove = useCallback(() => {
    const entry = undoStackRef.current.pop();
    if (!entry) return;

    setArchiveState((prev) =>
      applyPosterPlacement(prev, entry.folderKey, entry.file, entry.previousPlacement),
    );
    showToast(
      formatPosterTitle(entry.file),
      `Restored to ${getPlacementLabel(entry.previousPlacement)}`,
      false,
    );
  }, [showToast]);

  const selectCategory = useCallback((category: CategoryId) => {
    setCurrentCategory(category);
    setContextMenu((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const selectRegion = useCallback((region: RegionId) => {
    setCurrentRegion(region);
    setContextMenu((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
  }, []);

  const selectAnimatedSub = useCallback((sub: AnimatedSubId) => {
    setCurrentAnimatedSub(sub);
    setContextMenu((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
  }, []);

  const selectAnimeSub = useCallback((sub: AnimeSubId) => {
    setCurrentAnimeSub(sub);
    setContextMenu((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
  }, []);

  const toggleWatchlist = useCallback(() => {
    setManualWatchlistOverride((prev) => {
      const current = prev !== null ? prev : folderStats.watched === 0 && folderStats.unwatched > 0;
      return !current;
    });
  }, [folderStats.watched, folderStats.unwatched]);

  const openContextMenu = useCallback(
    (
      clientX: number,
      clientY: number,
      folderKey: FolderKey,
      file: string,
      returnFocusEl?: HTMLElement | null,
    ) => {
      menuReturnFocusRef.current = returnFocusEl ?? null;
      const menuWidth = 224;
      const menuHeight = 256;
      const padding = 14;

      const x =
        clientX + menuWidth > window.innerWidth
          ? Math.max(padding, window.innerWidth - menuWidth - padding)
          : Math.max(padding, clientX);
      const y =
        clientY + menuHeight > window.innerHeight
          ? Math.max(padding, window.innerHeight - menuHeight - padding)
          : Math.max(padding, clientY);

      setContextMenu({
        isOpen: true,
        x,
        y,
        file,
        folderKey,
      });
    },
    [],
  );

  const closeContextMenu = useCallback((restoreFocus = false) => {
    setContextMenu((prev) => (prev.isOpen ? { ...prev, isOpen: false } : prev));
    if (restoreFocus && menuReturnFocusRef.current?.isConnected) {
      const el = menuReturnFocusRef.current;
      requestAnimationFrame(() => el.focus());
    }
    if (!restoreFocus) {
      menuReturnFocusRef.current = null;
    }
  }, []);

  const handleDragStartItem = useCallback((folderKey: FolderKey, file: string) => {
    setDraggedItem({ folderKey, file });
  }, []);

  const handleDragEndItem = useCallback(() => {
    setDraggedItem(null);
  }, []);

  const exportBackup = useCallback(() => {
    const payload = {
      app: 'The Archive',
      version: 2,
      exportedAt: new Date().toISOString(),
      state: archiveState,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `the-archive-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Archive Backup', 'Exported JSON', false);
  }, [archiveState, showToast]);

  const importBackup = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          const candidate =
            parsed?.state && typeof parsed.state === 'object' ? parsed.state : parsed;
          const sanitized = sanitizeArchiveState(candidate);
          if (!sanitized) {
            showToast('Import Failed', 'Invalid backup format', false);
            return;
          }
          setArchiveState(sanitized);
          undoStackRef.current = [];
          showToast('Archive Backup', 'Restored successfully', false);
        } catch {
          showToast('Import Failed', 'Could not read JSON file', false);
        }
      };
      reader.readAsText(file);
    },
    [showToast],
  );

  const resetAllRankings = useCallback(() => {
    setArchiveState({});
    undoStackRef.current = [];
    showToast('All Rankings', 'Reset to Watchlist', false);
  }, [showToast]);

  const getPlacement = useCallback(
    (folderKey: FolderKey, file: string) => getPosterPlacement(archiveState, folderKey, file),
    [archiveState],
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeContextMenu(true);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        const activeTag = document.activeElement?.tagName.toLowerCase();
        if (activeTag !== 'input' && activeTag !== 'textarea') {
          e.preventDefault();
          undoLastMove();
        }
      }
    };

    const clearInterruptedDrag = () => setDraggedItem(null);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('blur', clearInterruptedDrag);
    window.addEventListener('dragend', clearInterruptedDrag);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('blur', clearInterruptedDrag);
      window.removeEventListener('dragend', clearInterruptedDrag);
    };
  }, [closeContextMenu, undoLastMove]);

  return {
    tiers: TIERS,
    tone,
    setTone,
    currentCategory,
    currentRegion,
    currentAnimatedSub,
    currentAnimeSub,
    activeFolderKey,
    searchQuery,
    setSearchQuery,
    filteredFiles,
    groupedPosters,
    folderStats,
    watchlistVisible,
    contextMenu,
    draggedItem,
    toast,
    dismissToast,
    selectCategory,
    selectRegion,
    selectAnimatedSub,
    selectAnimeSub,
    toggleWatchlist,
    openContextMenu,
    closeContextMenu,
    handleDragStartItem,
    handleDragEndItem,
    movePoster,
    undoLastMove,
    exportBackup,
    importBackup,
    resetAllRankings,
    getPlacement,
  };
}
