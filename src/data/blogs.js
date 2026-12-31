/**
 * blogs.js — External LCAL announcements and community stories.
 *
 * To add a new post: append an entry to RAW_BLOGS with { id, title, summary, source, coverImage, publishedAt, url }.
 * Allowed url hosts: chess.com, www.chess.com, linkedin.com, www.linkedin.com (https only).
 */

const ALLOWED_HOSTS = new Set([
  'chess.com',
  'www.chess.com',
  'linkedin.com',
  'www.linkedin.com',
]);

const RAW_BLOGS = [
  {
    id: 's2-wrap-up',
    title: 'LCAL Season 2: Official Wrap-Up and Awards',
    summary: 'A look back at the close of Season 2, with the official awards announcement.',
    source: 'Chess.com',
    coverImage: '/images/blogs/s2-wrap-up.jpg',
    publishedAt: '',
    url: 'https://www.chess.com/announcements/view/lcal-season-2-official-wrap-up-awards',
  },
  {
    id: 'png-olympiad-story',
    title: 'An LCAL Story by Tiania Kukula, Papua New Guinea',
    summary: "A post about LCAL from Papua New Guinea women's chess player Tiania Kukula, who represented PNG at the Olympiad in Samarkand, Uzbekistan in 2026.",
    source: 'LinkedIn',
    coverImage: '',
    publishedAt: '',
    url: 'https://www.linkedin.com/posts/tiania-kukula_ugcPost-7503004621980770304-wQkP',
  },
  {
    id: 's2-format',
    title: 'Season 2: All Leagues, Divisions and Format',
    summary: 'How Season 2 is organized, including every league, its divisions, and the format of play.',
    source: 'Chess.com',
    coverImage: '/images/blogs/s2-format.jpg',
    publishedAt: '',
    url: 'https://www.chess.com/announcements/view/season-2-all-leagues-divisions-format',
  },
  {
    id: 'verified',
    title: 'LCAL Is Officially Verified on Chess.com',
    summary: "LCAL's official verification on Chess.com.",
    source: 'Chess.com',
    coverImage: '/images/blogs/verified.jpg',
    publishedAt: '',
    url: 'https://www.chess.com/announcements/view/lcal-officially-verified-on-chess-com',
  },
  {
    id: 'goes-social',
    title: 'LCAL Goes Social: Official Launch Announcement',
    summary: "The launch of LCAL's official social media accounts.",
    source: 'Chess.com',
    coverImage: '/images/blogs/goes-social.jpg',
    publishedAt: '',
    url: 'https://www.chess.com/announcements/view/lcal-goes-social-official-launch-announcement',
  },
  {
    id: 's1-prizes',
    title: 'Season 1 Official Prize Distribution Announcement',
    summary: 'The official announcement of how Season 1 prizes were distributed.',
    source: 'Chess.com',
    coverImage: '/images/blogs/s1-prizes.jpg',
    publishedAt: '',
    url: 'https://www.chess.com/announcements/view/official-prize-distribution-announcement',
  },
];

function isAllowedBlogUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' && ALLOWED_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function parsePublishedTime(publishedAt) {
  if (typeof publishedAt !== 'string' || !publishedAt.trim()) return null;
  const ts = Date.parse(publishedAt.trim());
  return Number.isFinite(ts) ? ts : null;
}

/**
 * Return validated blog entries sorted by publishedAt descending when dated;
 * entries without a date follow in their original order.
 */
export function getBlogs() {
  const validEntries = [];

  RAW_BLOGS.forEach((entry, index) => {
    if (!entry || !isAllowedBlogUrl(entry.url)) {
      console.warn(
        `[LCAL Blogs] Skipping entry "${entry?.id || 'unknown'}" due to invalid or disallowed URL:`,
        entry?.url,
      );
      return;
    }

    validEntries.push({
      entry: {
        ...entry,
        url: entry.url.trim(),
        coverImage: typeof entry.coverImage === 'string' ? entry.coverImage.trim() : '',
        publishedAt: typeof entry.publishedAt === 'string' ? entry.publishedAt.trim() : '',
      },
      index,
      publishedTime: parsePublishedTime(entry.publishedAt),
    });
  });

  validEntries.sort((a, b) => {
    if (a.publishedTime !== null && b.publishedTime !== null) {
      return b.publishedTime - a.publishedTime || a.index - b.index;
    }
    if (a.publishedTime !== null) return -1;
    if (b.publishedTime !== null) return 1;
    return a.index - b.index;
  });

  return validEntries.map((item) => item.entry);
}
