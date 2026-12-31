/**
 * Videos.jsx — Season-tabbed video library with modal player and deep links (?v=VIDEO_ID)
 */
import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import VideoCard from '../components/VideoCard';
import VideoModal from '../components/VideoModal';
import { YOUTUBE_STREAMS_URL } from '../data/videos';
import { useVideos } from '../hooks/useVideos';
import { isValidYoutubeId } from '../services/youtubeVideos';
import './Videos.css';

const Videos = () => {
  const { sections, allVideos, loading, error, retry } = useVideos();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedSeasonId, setSelectedSeasonId] = useState(null);
  const [fallbackModalVideo, setFallbackModalVideo] = useState(null);
  const returnFocusRef = useRef(null);
  const tabRefs = useRef([]);

  useEffect(() => {
    document.title = 'Videos | LCAL';
  }, []);

  const rawParamId = searchParams.get('v');
  const deepLinkedVideoId = isValidYoutubeId(rawParamId) ? rawParamId.trim() : null;
  const deepLinkedVideo = useMemo(
    () =>
      deepLinkedVideoId
        ? allVideos.find((v) => v.id === deepLinkedVideoId) || { id: deepLinkedVideoId, title: 'LCAL Video' }
        : null,
    [allVideos, deepLinkedVideoId],
  );

  // Keep active tab synced to the deep-linked video's season on load when valid.
  useEffect(() => {
    if (deepLinkedVideo?.seasonId && !selectedSeasonId) {
      setSelectedSeasonId(deepLinkedVideo.seasonId);
    }
  }, [deepLinkedVideo, selectedSeasonId]);

  const activeSection =
    sections.find((s) => s.id === selectedSeasonId) || sections[0] || null;

  const activeModalVideo = deepLinkedVideo || fallbackModalVideo;
  const activeModalVideoId = deepLinkedVideoId;

  const handleSelectVideo = useCallback(
    (video, triggerEl) => {
      returnFocusRef.current = triggerEl || null;
      if (isValidYoutubeId(video.id)) {
        setFallbackModalVideo(null);
        setSearchParams({ v: video.id });
      } else {
        setFallbackModalVideo(video);
      }
    },
    [setSearchParams],
  );

  const handleCloseModal = useCallback(() => {
    setFallbackModalVideo(null);
    if (searchParams.has('v')) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleTabKeyDown = (e, index) => {
    if (sections.length <= 1) return;
    let nextIndex = null;
    if (e.key === 'ArrowRight') {
      nextIndex = (index + 1) % sections.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + sections.length) % sections.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = sections.length - 1;
    }
    if (nextIndex !== null) {
      e.preventDefault();
      setSelectedSeasonId(sections[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <>
      <div className="page-header">
        <div className="container">
          <p className="page-header__breadcrumb">
            <Link to="/">Home</Link>
            <span> &rsaquo; Videos</span>
          </p>
          <h1 className="page-header__title">Videos</h1>
        </div>
      </div>

      {/* Streams feature strip */}
      <div className="videos-streams-strip">
        <div className="container">
          <div className="videos-streams-inner">
            <div>
              <h2>Watch the live streams</h2>
              <p>All LCAL rounds are streamed live on YouTube. Subscribe so you never miss a move.</p>
            </div>
            <a
              href={YOUTUBE_STREAMS_URL}
              className="btn btn-primary"
              target="_blank"
              rel="noopener noreferrer"
              id="btn-streams-youtube"
            >
              ▶ YouTube Channel ↗
            </a>
          </div>
        </div>
      </div>

      {/* Season-tabbed video library */}
      <section className="section section--bg" aria-label="Video library">
        <div className="container">
          {error && (
            <div className="videos-status" role="status">
              <span>{error}</span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={retry}
                disabled={loading}
              >
                {loading ? 'Retrying…' : 'Retry'}
              </button>
            </div>
          )}

          {loading && sections.length === 0 ? (
            <div className="videos-status videos-status--empty" role="status" aria-live="polite">
              Loading LCAL playlists…
            </div>
          ) : !activeSection ? (
            <div className="videos-status videos-status--empty" role="status">
              <p>No videos available right now.</p>
              <button type="button" className="btn btn-outline btn-sm" onClick={retry}>
                Retry
              </button>
            </div>
          ) : (
            <>
              <div className="videos-tabs" role="tablist" aria-label="Seasons">
                {sections.map((section, index) => {
                  const isActive = section.id === activeSection.id;
                  return (
                    <button
                      key={section.id}
                      ref={(el) => { tabRefs.current[index] = el; }}
                      type="button"
                      role="tab"
                      id={`tab-${section.id}`}
                      aria-selected={isActive}
                      aria-controls={`panel-${section.id}`}
                      tabIndex={isActive ? 0 : -1}
                      className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setSelectedSeasonId(section.id)}
                      onKeyDown={(e) => handleTabKeyDown(e, index)}
                    >
                      {section.label}
                    </button>
                  );
                })}
              </div>

              <div
                key={activeSection.id}
                role="tabpanel"
                id={`panel-${activeSection.id}`}
                aria-labelledby={`tab-${activeSection.id}`}
                className="videos-season videos-season--panel"
              >
                <div className="section-header">
                  <div className="section-header__left">
                    <h2 className="section-title" id={`${activeSection.id}-heading`}>
                      {activeSection.label}
                    </h2>
                    <div className="section-divider" />
                  </div>
                  <span className="videos-season__count">
                    {activeSection.videos.length}{' '}
                    {activeSection.videos.length === 1 ? 'video' : 'videos'}
                  </span>
                </div>

                <div className="videos-grid">
                  {activeSection.videos.map((v) => (
                    <VideoCard key={v.id} video={v} onSelect={handleSelectVideo} />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {activeModalVideo && (
        <VideoModal
          video={activeModalVideo}
          videoId={activeModalVideoId}
          onClose={handleCloseModal}
          returnFocusRef={returnFocusRef}
        />
      )}
    </>
  );
};

export default Videos;
