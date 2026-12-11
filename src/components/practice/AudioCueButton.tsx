import { useEffect, useRef, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AudioCueButtonProps {
  src?: string;
  speechText?: string;
  label: string;
  stopLabel?: string;
  size?: 'default' | 'sm' | 'lg' | 'xs';
  variant?: 'default' | 'outline' | 'secondary' | 'ghost';
  className?: string;
}

export function AudioCueButton({
  src,
  speechText,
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

  const speakFallback = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !speechText) {
      setPlaying(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(speechText);
    utterance.lang = 'bn-BD';
    utterance.rate = 0.85;
    utterance.onend = () => setPlaying(false);
    utterance.onerror = () => setPlaying(false);
    setPlaying(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleToggle = () => {
    if (playing) {
      stopPlayback();
      return;
    }

    if (src) {
      const audio = new Audio(src);
      audioRef.current = audio;
      audio.onended = () => setPlaying(false);
      audio.onerror = () => {
        audioRef.current = null;
        speakFallback();
      };
      setPlaying(true);
      audio.play().catch(() => {
        audioRef.current = null;
        speakFallback();
      });
      return;
    }

    speakFallback();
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
