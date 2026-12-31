/**
 * VideoCard.jsx — Video thumbnail card with YouTube thumbnail + chess piece fallback.
 * Supports modal trigger (onSelect), internal router navigation (to), or external link (youtubeUrl).
 */
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './VideoCard.css';

const VideoCard = ({ video, onSelect, to }) => {
  const { icon, title, views, duration, category, youtubeUrl, thumbnail } = video;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [thumbnail]);

  const cardContent = (
    <>
      <div className="video-card__thumb">
        {thumbnail && !imgFailed ? (
          <img
            src={thumbnail}
            alt=""
            className="video-card__img"
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span className="video-card__piece" aria-hidden="true">{icon || '♟'}</span>
        )}
        {duration && <span className="video-card__duration">{duration}</span>}
        <div className="video-card__play" aria-hidden="true">
          <div className="video-card__play-icon">▶</div>
        </div>
      </div>

      <div className="video-card__info">
        {category && <span className="badge badge-gold">{category}</span>}
        <h3 className="video-card__title">{title}</h3>
        {views && <span className="video-card__views">👁 {views}</span>}
      </div>
    </>
  );

  if (typeof onSelect === 'function') {
    return (
      <button
        type="button"
        className="video-card"
        onClick={(e) => onSelect(video, e.currentTarget)}
        aria-label={`Watch: ${title}`}
      >
        {cardContent}
      </button>
    );
  }

  if (to) {
    return (
      <Link
        to={to}
        className="video-card"
        aria-label={`Watch: ${title}`}
      >
        {cardContent}
      </Link>
    );
  }

  return (
    <a
      href={youtubeUrl || '#'}
      className="video-card"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Watch: ${title}`}
    >
      {cardContent}
    </a>
  );
};

export default VideoCard;
