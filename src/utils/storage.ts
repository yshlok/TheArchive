import { TIERS } from '../constants/archive';
import type {
  ArchiveStateMap,
  FolderKey,
  PlacementId,
  PosterRecord,
  TierId,
  ToneId,
} from '../types/archive';

const STORAGE_KEY = 'absoluteCinemaState';
const UI_PREFS_KEY = 'theArchivePrefs';
const VALID_TIERS = new Set<string>(TIERS.map((t) => t.id));

export interface UiPreferences {
  lastCategory?: string;
  lastRegion?: string;
  lastAnimatedSub?: string;
  lastAnimeSub?: string;
  watchlistOpen?: boolean;
  tone?: ToneId;
}

export function makeItemKey(folderKey: FolderKey, filename: string): string {
  return `${folderKey}/${filename}`;
}

function stripExt(name: string): string {
  return name.replace(/\.[^/.]+$/, '');
}

export function sanitizeArchiveState(input: unknown): ArchiveStateMap | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const sanitized: ArchiveStateMap = {};

  for (const [key, value] of Object.entries(input)) {
    if (!key || !value || typeof value !== 'object' || Array.isArray(value)) continue;
    const record = value as Record<string, unknown>;
    if (record.status !== 'watched' && record.status !== 'unwatched') continue;

    const tier =
      record.status === 'watched' && typeof record.tier === 'string' && VALID_TIERS.has(record.tier)
        ? (record.tier as TierId)
        : null;

    if (record.status === 'watched' && !tier) continue;

    sanitized[key] = {
      status: record.status,
      tier,
      updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : undefined,
    };
  }

  return sanitized;
}

export function loadArchiveState(): ArchiveStateMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return sanitizeArchiveState(JSON.parse(raw)) ?? {};
  } catch {
    return {};
  }
}

export function saveArchiveState(state: ArchiveStateMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function getPosterRecord(
  state: ArchiveStateMap,
  folderKey: FolderKey,
  filename: string,
): PosterRecord {
  const exact = state[makeItemKey(folderKey, filename)];
  if (exact) return exact;

  const stem = stripExt(filename);
  const folderPrefix = `${folderKey}/${stem}.`;
  for (const key of Object.keys(state)) {
    if (key.startsWith(folderPrefix)) {
      return state[key];
    }
  }

  for (const key of Object.keys(state)) {
    if (!key.includes('/') && stripExt(key) === stem) {
      const legacy = state[key];
      if (legacy && (legacy.status === 'watched' || legacy.status === 'unwatched')) {
        return legacy;
      }
    }
  }

  return { status: 'unwatched', tier: null };
}

export function getPosterPlacement(
  state: ArchiveStateMap,
  folderKey: FolderKey,
  filename: string,
): PlacementId {
  const record = getPosterRecord(state, folderKey, filename);
  if (record.status === 'watched' && record.tier) {
    return record.tier;
  }
  return 'unwatched';
}

export function applyPosterPlacement(
  state: ArchiveStateMap,
  folderKey: FolderKey,
  filename: string,
  target: PlacementId,
): ArchiveStateMap {
  const itemKey = makeItemKey(folderKey, filename);

  const nextRecord: PosterRecord =
    target === 'unwatched'
      ? { status: 'unwatched', tier: null, updatedAt: Date.now() }
      : { status: 'watched', tier: target as TierId, updatedAt: Date.now() };

  const nextState: ArchiveStateMap = {
    ...state,
    [itemKey]: nextRecord,
  };

  const stem = stripExt(filename);
  for (const key of Object.keys(nextState)) {
    if (
      key !== itemKey &&
      (key.startsWith(`${folderKey}/${stem}.`) || (!key.includes('/') && stripExt(key) === stem))
    ) {
      delete nextState[key];
    }
  }

  return nextState;
}

export function loadUiPrefs(): UiPreferences {
  try {
    const raw = localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as UiPreferences;
  } catch {
    return {};
  }
}

export function saveUiPrefs(prefs: UiPreferences): void {
  try {
    localStorage.setItem(UI_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}
