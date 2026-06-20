"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchTts } from "@/lib/api";

/**
 * Lightweight TTS player. Keeps a single <audio> element, so only one
 * read-aloud runs at a time. Auto-stops on unmount.
 */
export function useTtsPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cleanup = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    setPlaying(false);
  }, []);

  const stop = useCallback(() => {
    cleanup();
    setLoading(false);
  }, [cleanup]);

  const play = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      // Stop anything currently playing first.
      cleanup();
      setError(null);
      setLoading(true);
      try {
        const url = await fetchTts(clean, 0.95);
        blobUrlRef.current = url;
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onplay = () => {
          setPlaying(true);
          setLoading(false);
        };
        audio.onended = () => {
          setPlaying(false);
          cleanup();
        };
        audio.onerror = () => {
          setPlaying(false);
          setLoading(false);
          setError("Could not play audio.");
          cleanup();
        };
        await audio.play();
      } catch (e) {
        setLoading(false);
        setPlaying(false);
        setError(e instanceof Error ? e.message : "Audio failed");
      }
    },
    [cleanup]
  );

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    };
  }, []);

  return { play, stop, playing, loading, error };
}
