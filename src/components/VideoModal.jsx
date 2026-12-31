/**
 * VideoModal.jsx — Accessible YouTube privacy-enhanced (youtube-nocookie) modal player.
 */
import React, { useEffect, useRef } from 'react';
import { buildYoutubeEmbedUrl } from '../services/youtubeVideos';
import './VideoModal.css';

const VideoModal = ({ video, videoId, onClose, returnFocusRef }) => {
  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const embedUrl = buildYoutubeEmbedUrl(videoId);

  useEffect(() => {
    const previousActive = returnFocusRef?.current || document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move keyboard focus into the dialog.
    closeBtnRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll(
          'button, a[href], iframe, [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousActive && typeof previousActive.focus === 'function') {
        previousActive.focus();
      }
    };
  }, [onClose, returnFocusRef]);

  if (!video && !embedUrl) return null;

  const title = video?.title || 'LCAL Video';

  return (
    <div
      className="video-modal__backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="video-modal__dialog"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="video-modal-title"
      >
        <div className="video-modal__header">
          <h2 className="video-modal__title" id="video-modal-title">
            {title}
          </h2>
          <button
            type="button"
            ref={closeBtnRef}
            className="video-modal__close"
            onClick={onClose}
            aria-label="Close video player"
          >
            ✕
          </button>
        </div>

        <div className="video-modal__player">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={title}
              className="video-modal__iframe"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="video-modal__fallback">
              <span className="video-card__piece" aria-hidden="true">{video?.icon || '♟'}</span>
              <p>Live embed preview requires a YouTube video ID.</p>
              {video?.youtubeUrl && (
                <a
                  href={video.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  ▶ Watch on YouTube ↗
                </a>
              )}
            </div>
          )}
        </div>

        {(video?.views || video?.duration || video?.category) && (
          <div className="video-modal__meta">
            {video.category && <span className="badge badge-gold">{video.category}</span>}
            {video.duration && <span>Duration: {video.duration}</span>}
            {video.views && <span>{video.views}</span>}
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoModal;
