import React, { createContext, useContext, useEffect, useRef, useState } from 'react';

const AudioContext = createContext(null);

export function AudioProvider({ children }) {
  const audioRef = useRef(null);
  const [tracks, setTracks] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.75);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [keepPlayingAcrossPages, setKeepPlayingAcrossPages] = useState(true);

  const currentTrack = tracks[currentIndex] || null;

  useEffect(() => {
    const audio = new Audio();
    audio.volume = volume;
    audioRef.current = audio;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onLoadedMetadata = () => setDuration(audio.duration || 0);
    const onEnded = () => {
      setCurrentIndex((prev) => {
        if (tracks.length <= 1) {
          setIsPlaying(false);
          return prev;
        }
        return (prev + 1) % tracks.length;
      });
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  // Re-bind ended handler when tracks array changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onEnded = () => {
      if (tracks.length <= 1) {
        setIsPlaying(false);
        return;
      }
      setCurrentIndex((prev) => (prev + 1) % tracks.length);
    };
    audio.addEventListener('ended', onEnded);
    return () => audio.removeEventListener('ended', onEnded);
  }, [tracks.length]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack?.audio_url) {
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
      }
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      return;
    }

    if (audio.src !== currentTrack.audio_url) {
      audio.src = currentTrack.audio_url;
      audio.load();
    }

    if (isPlaying) {
      audio.play().catch(() => setIsPlaying(false));
    }
  }, [currentTrack?.audio_url]);

  const playTrack = async (indexOrTrack) => {
    const audio = audioRef.current;
    if (!audio) return;

    let targetIndex = currentIndex;
    if (typeof indexOrTrack === 'number') {
      targetIndex = indexOrTrack;
    } else if (indexOrTrack && typeof indexOrTrack === 'object') {
      const idx = tracks.findIndex((t) => t.id === indexOrTrack.id);
      if (idx >= 0) targetIndex = idx;
    }

    const track = tracks[targetIndex];
    if (!track?.audio_url) return;

    setCurrentIndex(targetIndex);
    if (audio.src !== track.audio_url) {
      audio.src = track.audio_url;
      audio.load();
    }

    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !currentTrack?.audio_url) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  const nextTrack = () => {
    if (tracks.length === 0) return;
    const nextIdx = (currentIndex + 1) % tracks.length;
    playTrack(nextIdx);
  };

  const prevTrack = () => {
    if (tracks.length === 0) return;
    const prevIdx = (currentIndex - 1 + tracks.length) % tracks.length;
    playTrack(prevIdx);
  };

  const seekTo = (seconds) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = seconds;
    setCurrentTime(seconds);
  };

  const stopPlayback = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setIsPlaying(false);
  };

  return (
    <AudioContext.Provider
      value={{
        tracks,
        setTracks,
        currentTrack,
        currentIndex,
        isPlaying,
        volume,
        setVolume,
        currentTime,
        duration,
        keepPlayingAcrossPages,
        setKeepPlayingAcrossPages,
        playTrack,
        togglePlay,
        nextTrack,
        prevTrack,
        seekTo,
        stopPlayback,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const ctx = useContext(AudioContext);
  if (!ctx) throw new Error('useAudio must be used inside AudioProvider');
  return ctx;
}
