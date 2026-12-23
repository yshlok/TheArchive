import type {
  AnimatedSubId,
  AnimeSubId,
  CategoryId,
  FolderKey,
  PlacementId,
  RegionId,
  TierId,
  ToneId,
} from '../types/archive';

export interface ToneOption {
  id: ToneId;
  label: string;
  hex: string;
}

export const TONE_OPTIONS: ToneOption[] = [
  { id: 'mono', label: 'White', hex: '#f4f4f5' },
  { id: 'amber', label: 'Gold', hex: '#f59e0b' },
  { id: 'crimson', label: 'Crimson', hex: '#f43f5e' },
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'cyan', label: 'Cyan', hex: '#38bdf8' },
  { id: 'violet', label: 'Violet', hex: '#8b5cf6' },
];

export type SubFilterKind = 'region' | 'animated' | 'anime' | null;

export interface CategoryConfig {
  id: CategoryId;
  label: string;
  subFilter: SubFilterKind;
}

export interface TierConfig {
  id: TierId;
  title: string;
  dotColor: string;
  dotGlow: string;
  hoverBorder: string;
  hoverGlow: string;
  accentLine: string;
  dropHighlight: string;
}

export const CATEGORIES: CategoryConfig[] = [
  { id: 'movies', label: 'Movies', subFilter: 'region' },
  { id: 'animated', label: 'Animated', subFilter: 'animated' },
  { id: 'shows', label: 'Shows', subFilter: 'region' },
  { id: 'anime', label: 'Anime', subFilter: 'anime' },
  { id: 'manhwa', label: 'Manhwa', subFilter: null },
  { id: 'games', label: 'Games', subFilter: null },
];

export const REGIONS: { id: RegionId; label: string }[] = [
  { id: 'global', label: 'Global' },
  { id: 'indian', label: 'Indian' },
];

export const ANIMATED_SUBS: { id: AnimatedSubId; label: string }[] = [
  { id: 'movies', label: 'Movies' },
  { id: 'series', label: 'Series' },
];

export const ANIME_SUBS: { id: AnimeSubId; label: string }[] = [
  { id: 'series', label: 'Series' },
  { id: 'movies', label: 'Movies' },
];

export const TIERS: TierConfig[] = [
  {
    id: 'absolute-cinema',
    title: 'Absolute Cinema',
    dotColor: 'bg-amber-400',
    dotGlow: 'shadow-[0_0_10px_rgba(251,191,36,0.65)]',
    hoverBorder: 'hover:border-amber-400/55',
    hoverGlow: 'hover:shadow-[0_14px_30px_-10px_rgba(251,191,36,0.28)]',
    accentLine: 'from-amber-400/75 via-amber-400/20 to-transparent',
    dropHighlight: 'bg-amber-500/[0.045] ring-1 ring-amber-400/45',
  },
  {
    id: 'peak-fiction',
    title: 'Peak Fiction',
    dotColor: 'bg-violet-400',
    dotGlow: 'shadow-[0_0_10px_rgba(167,139,250,0.65)]',
    hoverBorder: 'hover:border-violet-400/55',
    hoverGlow: 'hover:shadow-[0_14px_30px_-10px_rgba(139,92,246,0.3)]',
    accentLine: 'from-violet-400/75 via-violet-400/20 to-transparent',
    dropHighlight: 'bg-violet-500/[0.045] ring-1 ring-violet-400/45',
  },
  {
    id: 'watchable',
    title: 'Watchable',
    dotColor: 'bg-sky-400',
    dotGlow: 'shadow-[0_0_10px_rgba(56,189,248,0.6)]',
    hoverBorder: 'hover:border-sky-400/55',
    hoverGlow: 'hover:shadow-[0_14px_30px_-10px_rgba(56,189,248,0.26)]',
    accentLine: 'from-sky-400/70 via-sky-400/20 to-transparent',
    dropHighlight: 'bg-sky-500/[0.045] ring-1 ring-sky-400/45',
  },
  {
    id: 'waste-of-time',
    title: 'Waste Of Time',
    dotColor: 'bg-rose-400',
    dotGlow: 'shadow-[0_0_10px_rgba(251,113,133,0.6)]',
    hoverBorder: 'hover:border-rose-400/55',
    hoverGlow: 'hover:shadow-[0_14px_30px_-10px_rgba(244,63,94,0.26)]',
    accentLine: 'from-rose-400/70 via-rose-400/20 to-transparent',
    dropHighlight: 'bg-rose-500/[0.045] ring-1 ring-rose-400/45',
  },
];

export const PLACEMENT_OPTIONS: {
  id: PlacementId;
  label: string;
  dotColor: string;
}[] = [
  { id: 'unwatched', label: 'Watchlist', dotColor: 'bg-zinc-400' },
  ...TIERS.map((tier) => ({
    id: tier.id,
    label: tier.title,
    dotColor: tier.dotColor,
  })),
];

export function resolveFolderKey(
  category: CategoryId,
  region: RegionId,
  animatedSub: AnimatedSubId,
  animeSub: AnimeSubId,
): FolderKey {
  if (category === 'movies') {
    return region === 'indian' ? 'indianmovies' : 'movies';
  }
  if (category === 'shows') {
    return region === 'indian' ? 'indianshows' : 'shows';
  }
  if (category === 'animated') {
    return animatedSub === 'series' ? 'animatedseries' : 'animatedmovies';
  }
  if (category === 'anime') {
    return animeSub === 'movies' ? 'animemovies' : 'anime';
  }
  return category;
}

export function getCategoryTotalCount(
  manifest: Record<FolderKey, string[]>,
  category: CategoryId,
): number {
  if (category === 'movies') {
    return (manifest.movies?.length ?? 0) + (manifest.indianmovies?.length ?? 0);
  }
  if (category === 'shows') {
    return (manifest.shows?.length ?? 0) + (manifest.indianshows?.length ?? 0);
  }
  if (category === 'animated') {
    return (manifest.animatedmovies?.length ?? 0) + (manifest.animatedseries?.length ?? 0);
  }
  if (category === 'anime') {
    return (manifest.anime?.length ?? 0) + (manifest.animemovies?.length ?? 0);
  }
  return manifest[category]?.length ?? 0;
}
