/**
 * BlogCard.jsx — External link-out card for LCAL blog/announcement posts
 */
import { useState, useEffect } from 'react';
import './BlogCard.css';

// Chess pieces cycle for default cover placeholders
const PIECES = ['♟', '♛', '♞', '♗', '♜', '♔'];

function formatPublishedDate(publishedAt) {
  if (!publishedAt) return '';
  const parsed = new Date(publishedAt);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

const BlogCard = ({ blog, index = 0 }) => {
  const { title, summary, source, coverImage, publishedAt, url } = blog;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [coverImage]);

  const formattedDate = formatPublishedDate(publishedAt);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="blog-card"
      aria-label={`${title} — opens in a new tab`}
    >
      <div className="blog-card__thumb">
        {coverImage && !imgFailed ? (
          <img
            src={coverImage}
            alt=""
            className="blog-card__img"
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span className="blog-card__piece" aria-hidden="true">
            {PIECES[index % PIECES.length]}
          </span>
        )}
      </div>

      <div className="blog-card__body">
        {source && <span className="badge badge-gold">{source}</span>}

        {formattedDate && (
          <div className="blog-card__meta">
            <span className="blog-card__date">{formattedDate}</span>
          </div>
        )}

        <h3 className="blog-card__title">{title}</h3>
        <p className="blog-card__excerpt">{summary}</p>
        <span className="blog-card__read-more">Read the post →</span>
      </div>
    </a>
  );
};

export default BlogCard;
