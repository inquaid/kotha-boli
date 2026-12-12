import { useEffect, useRef, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { lookupStaticTtsAudio } from '@/data/static-tts-manifest';

const ASR_API_BASE = (
  import.meta.env.PUBLIC_ASR_API_URL || 'http://localhost:8000'
).replace(/\/$/, '');

interface AudioCueButtonProps {
  src?: string;
  speechText?: string;
  speechRate?: string;
  label: string;
  stopLabel?: string;
  size?: 'default' | 'sm' | 'lg' | 'xs';
  variant?: 'default' | 'outline' | 'secondary' | 'ghost';
  className?: string;
}

export function AudioCueButton({
  src,
  speechText,
  speechRate = '-10%',
  label,
  stopLabel,
  size = 'sm',
  variant = 'outline',
  className,
}: AudioCueButtonProps) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlaying(false);
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakSynthesisFallback = () => {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      !speechText
    ) {
      setPlaying(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.lang = 'bn-BD';
    utterance.rate = speechRate.startsWith('-2') ? 0.68 : 0.88;
    utterance.onend = () => setPlaying(false);
    utterance.onerror = () => setPlaying(false);
    setPlaying(true);
    window.speechSynthesis.speak(utterance);
  };

  const playUrl = (url: string, playbackRate: number, onFail: () => void) => {
    const audio = new Audio(url);
    audio.playbackRate = playbackRate;
    if ('preservesPitch' in audio) {
      audio.preservesPitch = true;
    }
    audioRef.current = audio;
    audio.onended = () => setPlaying(false);
    audio.onerror = () => {
      audioRef.current = null;
      onFail();
    };
    setPlaying(true);
    audio.play().catch(() => {
      audioRef.current = null;
      onFail();
    });
  };

  const handleToggle = () => {
    if (playing) {
      stopPlayback();
      return;
    }

    const isSlowRequested = speechRate.startsWith('-2');
    const cleanText = speechText?.trim();

    if (cleanText) {
      const staticMatch = lookupStaticTtsAudio(cleanText, speechRate);
      const tryLiveTts = () => {
        const ttsUrl = `${ASR_API_BASE}/api/tts?text=${encodeURIComponent(cleanText)}&rate=${encodeURIComponent(speechRate)}`;
        playUrl(ttsUrl, 1.0, () => {
          if (src && !isSlowRequested) {
            playUrl(src, 1.0, speakSynthesisFallback);
          } else {
            speakSynthesisFallback();
          }
        });
      };

      if (staticMatch) {
        playUrl(staticMatch.url, staticMatch.playbackRate, tryLiveTts);
        return;
      }

      tryLiveTts();
      return;
    }

    if (src) {
      playUrl(src, 1.0, speakSynthesisFallback);
      return;
    }

    speakSynthesisFallback();
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleToggle}
      aria-pressed={playing}
      className={className}
    >
      {playing ? (
        <Square data-icon="inline-start" aria-hidden="true" />
      ) : (
        <Volume2 data-icon="inline-start" aria-hidden="true" />
      )}
      <span>{playing && stopLabel ? stopLabel : label}</span>
    </Button>
  );
}
