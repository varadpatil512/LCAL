/**
 * Shared YouTube Data API v3 playlist loader, 5-minute sessionStorage cache,
 * deduplication, and fallback helper for Videos and Home pages.
 */

import {
  SEASONS,
  FEATURED_VIDEO_IDS,
  FEATURED_VIDEO_LIMIT,
  SEASON_FALLBACK_RULES,
  OTHER_SEASON,
  VIDEO_CACHE_TTL_MS,
} from '../config/videos';
import { videos as mockVideos } from '../data/videos';

const CACHE_KEY = 'lcal_youtube_videos_v1';
const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const CHESS_ICONS = ['♟', '♛', '♞', '♗', '♜', '♔', '♕', '♚'];
const MAX_PLAYLIST_PAGES = 20;
const VIDEOS_BATCH_SIZE = 50;

let inFlightPromise = null;

/** Validate an 11-character YouTube video ID. */
export function isValidYoutubeId(id) {
  return typeof id === 'string' && YOUTUBE_ID_RE.test(id.trim());
}

/** Build a safe privacy-enhanced YouTube embed URL for a validated ID. */
export function buildYoutubeEmbedUrl(videoId) {
  if (!isValidYoutubeId(videoId)) return null;
  return `https://www.youtube-nocookie.com/embed/${videoId.trim()}?autoplay=1&rel=0`;
}

/** Parse ISO 8601 duration (e.g. PT1H2M30S) into H:MM:SS or M:SS. */
function parseIsoDuration(iso) {
  if (!iso || typeof iso !== 'string') return '0:00';
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return '0:00';

  const hours = Number(match[1] || 0);
  const mins = Number(match[2] || 0);
  const secs = Number(match[3] || 0);

  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/** Format numeric view count into compact display text matching VideoCard. */
function formatViewCount(rawCount) {
  const num = Number(rawCount);
  if (!Number.isFinite(num) || num < 0) return '0 views';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M views`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K views`;
  return `${num} views`;
}

/** Derive a concise category badge from a stream/match title. */
function inferCategory(title) {
  const t = (title || '').toLowerCase();
  if (t.includes('final')) return 'Final';
  if (t.includes('playoff')) return 'Playoffs';
  if (t.includes('opening') || t.includes('opener') || t.includes('promo')) return 'Highlights';
  if (t.includes('960')) return 'Live 960';
  if (t.includes('bullet')) return 'Bullet';
  if (t.includes('blitz')) return 'Blitz';
  if (t.includes('rapid')) return 'Rapid';
  if (t.includes('u1600')) return 'U1600';
  return 'Match';
}

function getSeasonsFingerprint() {
  return SEASONS.map((s) => `${s.id}:${s.playlistId || ''}`).join('|');
}

function readCache() {
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      parsed.fingerprint !== getSeasonsFingerprint() ||
      !Array.isArray(parsed.sections) ||
      !Array.isArray(parsed.allVideos)
    ) {
      return null;
    }
    if (Date.now() - parsed.fetchedAt >= VIDEO_CACHE_TTL_MS) {
      return null;
    }
    return {
      sections: parsed.sections,
      allVideos: parsed.allVideos,
      error: null,
      isFallback: false,
    };
  } catch {
    return null;
  }
}

function writeCache(sections, allVideos) {
  try {
    window.sessionStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        fetchedAt: Date.now(),
        fingerprint: getSeasonsFingerprint(),
        sections,
        allVideos,
      }),
    );
  } catch {
    // Ignore storage quota or private-browsing errors.
  }
}

/** Assign an unassigned video to a season ID via SEASON_FALLBACK_RULES, or null for "Other". */
function matchFallbackSeasonId(video) {
  const titleLower = (video.title || '').toLowerCase();
  const { titleKeywords = {}, publishedBefore = {}, manualMap = {} } = SEASON_FALLBACK_RULES;

  for (const season of SEASONS) {
    const keywords = titleKeywords[season.id] || [];
    if (keywords.some((kw) => titleLower.includes(String(kw).toLowerCase()))) {
      return season.id;
    }
  }

  const pubTime = Date.parse(video.publishedAt || '');
  if (Number.isFinite(pubTime)) {
    for (const season of SEASONS) {
      const cutoff = publishedBefore[season.id];
      const cutoffTime = cutoff ? Date.parse(cutoff) : NaN;
      if (Number.isFinite(cutoffTime) && pubTime < cutoffTime) {
        return season.id;
      }
    }
  }

  for (const season of SEASONS) {
    const ids = manualMap[season.id] || [];
    if (ids.includes(video.id)) {
      return season.id;
    }
  }

  return null;
}

/** Group fallback/unassigned videos into season sections + optional "Other". */
export function buildFallbackSections() {
  const buckets = new Map(SEASONS.map((s) => [s.id, []]));
  const other = [];
  const otherIds = [];

  mockVideos.forEach((video, index) => {
    const normalized = {
      ...video,
      thumbnail: video.thumbnail || null,
      position: index + 1,
    };
    const matchedSeasonId = matchFallbackSeasonId(normalized);
    if (matchedSeasonId && buckets.has(matchedSeasonId)) {
      buckets.get(matchedSeasonId).push({ ...normalized, seasonId: matchedSeasonId });
    } else {
      other.push({ ...normalized, seasonId: OTHER_SEASON.id });
      otherIds.push(normalized.id);
    }
  });

  if (otherIds.length > 0) {
    console.warn('[LCAL Videos] Videos matched no season rule and were placed in "Other":', otherIds);
  }

  const sections = SEASONS.map((s) => ({
    id: s.id,
    label: s.label,
    videos: buckets.get(s.id) || [],
  })).filter((s) => s.videos.length > 0);

  if (other.length > 0) {
    sections.push({
      id: OTHER_SEASON.id,
      label: OTHER_SEASON.label,
      videos: other,
    });
  }

  const allVideos = sections.flatMap((s) => s.videos);
  return { sections, allVideos };
}

async function fetchPlaylistItems(playlistId, apiKey) {
  const items = [];
  let pageToken = '';

  for (let page = 0; page < MAX_PLAYLIST_PAGES; page += 1) {
    const params = new URLSearchParams({
      part: 'snippet,contentDetails',
      maxResults: '50',
      playlistId,
      key: apiKey,
    });
    if (pageToken) params.set('pageToken', pageToken);

    const res = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?${params.toString()}`);
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        detail = errJson?.error?.message || detail;
      } catch {
        // Keep HTTP status detail.
      }
      throw new Error(`YouTube playlist request failed (${detail}).`);
    }

    const data = await res.json();
    for (const item of data.items || []) {
      const snippet = item.snippet || {};
      const videoId = item.contentDetails?.videoId || snippet.resourceId?.videoId;
      const title = snippet.title || '';

      if (!isValidYoutubeId(videoId)) continue;
      if (title === 'Deleted video' || title === 'Private video') continue;

      const thumbs = snippet.thumbnails || {};
      const thumbnail =
        thumbs.medium?.url ||
        thumbs.high?.url ||
        thumbs.standard?.url ||
        thumbs.default?.url ||
        null;

      items.push({
        id: videoId.trim(),
        title,
        thumbnail,
        publishedAt: item.contentDetails?.videoPublishedAt || snippet.publishedAt || '',
        position: typeof snippet.position === 'number' ? snippet.position + 1 : items.length + 1,
      });
    }

    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  return items;
}

async function fetchVideoDetailsMap(videoIds, apiKey) {
  const detailsMap = new Map();

  for (let i = 0; i < videoIds.length; i += VIDEOS_BATCH_SIZE) {
    const batch = videoIds.slice(i, i + VIDEOS_BATCH_SIZE);
    const params = new URLSearchParams({
      part: 'contentDetails,statistics',
      id: batch.join(','),
      key: apiKey,
    });

    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`YouTube video details request failed (HTTP ${res.status}).`);
    }

    const data = await res.json();
    for (const entry of data.items || []) {
      if (!isValidYoutubeId(entry.id)) continue;
      detailsMap.set(entry.id, {
        duration: parseIsoDuration(entry.contentDetails?.duration),
        views: formatViewCount(entry.statistics?.viewCount),
      });
    }
  }

  return detailsMap;
}

async function fetchLiveSeasons(apiKey) {
  const playlistResults = await Promise.all(
    SEASONS.filter((s) => Boolean(s.playlistId?.trim())).map(async (season) => {
      const items = await fetchPlaylistItems(season.playlistId.trim(), apiKey);
      return { season, items };
    }),
  );

  // Deduplicate across seasons in config order (first matching season wins).
  const seenIds = new Set();
  const dedupedBySeason = playlistResults.map(({ season, items }) => {
    const uniqueItems = [];
    for (const item of items) {
      if (seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      uniqueItems.push(item);
    }
    uniqueItems.sort((a, b) => a.position - b.position);
    return { season, items: uniqueItems };
  });

  const allIds = dedupedBySeason.flatMap((group) => group.items.map((item) => item.id));
  const detailsMap = allIds.length > 0 ? await fetchVideoDetailsMap(allIds, apiKey) : new Map();

  let iconCounter = 0;
  const sections = dedupedBySeason
    .map(({ season, items }) => ({
      id: season.id,
      label: season.label,
      videos: items.map((item) => {
        const stats = detailsMap.get(item.id);
        const icon = CHESS_ICONS[iconCounter % CHESS_ICONS.length];
        iconCounter += 1;
        return {
          id: item.id,
          icon,
          title: item.title,
          views: stats?.views || '0 views',
          duration: stats?.duration || '0:00',
          category: inferCategory(item.title),
          youtubeUrl: `https://www.youtube.com/watch?v=${item.id}`,
          thumbnail: item.thumbnail,
          publishedAt: item.publishedAt,
          position: item.position,
          seasonId: season.id,
        };
      }),
    }))
    .filter((s) => s.videos.length > 0);

  const allVideos = sections.flatMap((s) => s.videos);
  return { sections, allVideos };
}

/**
 * Load all season playlists using the shared 5-minute sessionStorage cache.
 * Falls back to mock data in src/data/videos.js with an error message if the
 * API key is missing or the network request fails.
 */
export async function loadVideos({ forceRefresh = false } = {}) {
  if (!forceRefresh) {
    const cached = readCache();
    if (cached) return cached;
  }

  if (inFlightPromise && !forceRefresh) {
    return inFlightPromise;
  }

  const run = (async () => {
    const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY?.trim();
    if (!apiKey) {
      const fallback = buildFallbackSections();
      return {
        ...fallback,
        error: 'YouTube API key (VITE_YOUTUBE_API_KEY) is not configured. Showing sample videos.',
        isFallback: true,
      };
    }

    try {
      const live = await fetchLiveSeasons(apiKey);
      writeCache(live.sections, live.allVideos);
      return {
        ...live,
        error: null,
        isFallback: false,
      };
    } catch (err) {
      const fallback = buildFallbackSections();
      return {
        ...fallback,
        error: err instanceof Error ? err.message : 'Unable to load YouTube playlists.',
        isFallback: true,
      };
    }
  })();

  inFlightPromise = run;
  try {
    return await run;
  } finally {
    if (inFlightPromise === run) {
      inFlightPromise = null;
    }
  }
}

/** Select up to FEATURED_VIDEO_LIMIT videos from config IDs, or fall back to most recent. */
export function selectFeaturedVideos(allVideos) {
  if (!Array.isArray(allVideos) || allVideos.length === 0) return [];

  const byId = new Map(allVideos.map((v) => [v.id, v]));
  const picked = (FEATURED_VIDEO_IDS || [])
    .filter((id) => isValidYoutubeId(id) && byId.has(id.trim()))
    .map((id) => byId.get(id.trim()))
    .slice(0, FEATURED_VIDEO_LIMIT);

  if (picked.length > 0) return picked;

  return [...allVideos]
    .sort((a, b) => {
      const timeA = Date.parse(a.publishedAt || '') || 0;
      const timeB = Date.parse(b.publishedAt || '') || 0;
      return timeB - timeA;
    })
    .slice(0, FEATURED_VIDEO_LIMIT);
}
