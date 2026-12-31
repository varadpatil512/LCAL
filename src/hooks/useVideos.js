/**
 * Shared React hook for loading LCAL season videos on Home and Videos pages.
 */

import { useState, useEffect, useCallback } from 'react';
import { loadVideos } from '../services/youtubeVideos';

export function useVideos() {
  const [state, setState] = useState({
    sections: [],
    allVideos: [],
    loading: true,
    error: null,
    isFallback: false,
  });

  const fetchAll = useCallback(async (forceRefresh = false) => {
    setState((prev) => ({ ...prev, loading: true }));
    const result = await loadVideos({ forceRefresh });
    setState({
      sections: result.sections,
      allVideos: result.allVideos,
      loading: false,
      error: result.error,
      isFallback: result.isFallback,
    });
  }, []);

  useEffect(() => {
    let active = true;
    loadVideos().then((result) => {
      if (!active) return;
      setState({
        sections: result.sections,
        allVideos: result.allVideos,
        loading: false,
        error: result.error,
        isFallback: result.isFallback,
      });
    });
    return () => {
      active = false;
    };
  }, []);

  const retry = useCallback(() => fetchAll(true), [fetchAll]);

  return { ...state, retry };
}
