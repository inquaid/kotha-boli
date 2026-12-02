import * as React from 'react';
import { Volume2, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface AudioCueButtonProps {
  src: string;
  label: string;
  playingLabel: string;
  size?: 'default' | 'lg';
  className?: string;
}

export function AudioCueButton({
  src,
  label,
  playingLabel,
  size = 'lg',
  className,
}: AudioCueButtonProps) {
  const [isPlaying, setIsPlaying] = React.useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  React.useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, [src]);

  function handleToggle() {
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      return;
    }

    audioRef.current?.pause();
    const audio = new Audio(src);
    audioRef.current = audio;

    audio.onended = () => setIsPlaying(false);
    audio.onerror = () => setIsPlaying(false);

    setIsPlaying(true);
    audio.play().catch(() => setIsPlaying(false));
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={size}
      onClick={handleToggle}
      aria-pressed={isPlaying}
      className={className}
    >
      {isPlaying ? (
        <Square data-icon="inline-start" aria-hidden="true" />
      ) : (
        <Volume2 data-icon="inline-start" aria-hidden="true" />
      )}
      <span>{isPlaying ? playingLabel : label}</span>
    </Button>
  );
}
