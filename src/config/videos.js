/**
 * Central configuration for LCAL Videos page and Home featured videos.
 * Edit this file to add a new season, update playlist IDs, or pick featured videos.
 */

/**
 * Season playlists in display order (newest season first).
 * To add Season 3: prepend { id: 'season-3', label: 'Season 3', playlistId: 'YOUR_PLAYLIST_ID' }.
 */
export const SEASONS = [
  {
    id: 'season-2',
    label: 'Season 2',
    playlistId: 'PLBgEOGxTY9caGxoDTO4OnW5ctyMQdT0CS',
  },
  {
    id: 'season-1',
    label: 'Season 1',
    playlistId: 'PLBgEOGxTY9cbbDM1-V3AYl8mK9ETaUV7t',
  },
];

/**
 * Home page featured video IDs (3–4 valid 11-character YouTube video IDs).
 * Leave empty ([]) to automatically show the 4 most recent videos.
 * Example: ['Pgo7sRdAqpM', 'hbGDiuoHAc0', '5zZ0Y1kaqO4', 'Uh7iSX1DIWo']
 */
export const FEATURED_VIDEO_IDS = [];

/** Maximum number of featured videos rendered in the Home page row. */
export const FEATURED_VIDEO_LIMIT = 4;

/**
 * Optional fallback rules used only for any unassigned videos that do not
 * come directly from a configured season playlist (e.g. mixed playlists or fallback data).
 * Unmatched videos go into the "Other" section with a console warning.
 */
export const SEASON_FALLBACK_RULES = {
  // 1. Title keyword match (case-insensitive)
  titleKeywords: {
    'season-2': ['Season 2', 'S2', 'LCAeason 2'],
    'season-1': ['Season 1', 'S1'],
  },
  // 2. Publish date cutoff (ISO date): videos published before this date fall into that season
  publishedBefore: {
    'season-1': '2026-01-01T00:00:00Z',
  },
  // 3. Manual video ID map per season
  manualMap: {
    'season-2': [],
    'season-1': [],
  },
};

/** Fallback section metadata for videos matching no season. */
export const OTHER_SEASON = {
  id: 'other',
  label: 'Other',
};

/** sessionStorage cache duration (5 minutes). */
export const VIDEO_CACHE_TTL_MS = 5 * 60 * 1000;
