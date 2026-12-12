import { useEffect, useState } from 'react';
import { Gauge, Pause, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { translate } from '@/i18n';
import type {
  ArticulationRigId,
  Locale,
  PhonationType,
} from '@/types/kotha-boli';

interface MouthAnimationGuideProps {
  locale: Locale;
  rig: ArticulationRigId;
  phonation: PhonationType;
  labelBn: string;
  labelEn: string;
  cueBn: string;
  cueEn: string;
  targetText: string;
  initialSlow?: boolean;
}

interface RigGeometry {
  tongueRest: string;
  tongueActive: string;
  lowerLipDy: number;
  velumOpen: boolean;
  hasBreathPuff: boolean;
  hasFricativeStream?: boolean;
  lipsRounded?: boolean;
  contactDot: { cx: number; cy: number; labelBn: string; labelEn: string };
}

const RIG_GEOMETRY: Record<ArticulationRigId, RigGeometry> = {
  bilabial_oral: {
    tongueRest: 'M 100 156 Q 145 148 195 148 Q 222 152 225 186 L 106 186 Z',
    tongueActive: 'M 102 158 Q 145 150 194 150 Q 222 154 225 186 L 106 186 Z',
    lowerLipDy: -16,
    velumOpen: false,
    hasBreathPuff: false,
    contactDot: { cx: 64, cy: 122, labelBn: 'দুই ঠোঁট', labelEn: 'Both lips' },
  },
  bilabial_aspirated: {
    tongueRest: 'M 100 156 Q 145 148 195 148 Q 222 152 225 186 L 106 186 Z',
    tongueActive: 'M 102 158 Q 145 150 194 150 Q 222 154 225 186 L 106 186 Z',
    lowerLipDy: -16,
    velumOpen: false,
    hasBreathPuff: true,
    contactDot: { cx: 64, cy: 122, labelBn: 'ঠোঁট + শ্বাস', labelEn: 'Lips + breath' },
  },
  bilabial_nasal: {
    tongueRest: 'M 100 156 Q 145 148 195 148 Q 222 152 225 186 L 106 186 Z',
    tongueActive: 'M 102 158 Q 145 150 194 150 Q 222 154 225 186 L 106 186 Z',
    lowerLipDy: -16,
    velumOpen: true,
    hasBreathPuff: false,
    contactDot: { cx: 64, cy: 122, labelBn: 'ঠোঁট + নাক', labelEn: 'Lips + nasal' },
  },
  dental_oral: {
    tongueRest: 'M 102 156 Q 146 148 195 148 Q 222 152 225 186 L 106 186 Z',
    tongueActive: 'M 88 124 Q 128 134 190 144 Q 222 150 225 186 L 106 186 Z',
    lowerLipDy: -3,
    velumOpen: false,
    hasBreathPuff: false,
    contactDot: { cx: 88, cy: 122, labelBn: 'উপরের দাঁত', labelEn: 'Upper teeth' },
  },
  dental_aspirated: {
    tongueRest: 'M 102 156 Q 146 148 195 148 Q 222 152 225 186 L 106 186 Z',
    tongueActive: 'M 88 124 Q 128 134 190 144 Q 222 150 225 186 L 106 186 Z',
    lowerLipDy: -3,
    velumOpen: false,
    hasBreathPuff: true,
    contactDot: { cx: 88, cy: 122, labelBn: 'দাঁত + শ্বাস', labelEn: 'Teeth + breath' },
  },
  alveolar_liquid: {
    tongueRest: 'M 102 156 Q 146 148 195 148 Q 222 152 225 186 L 106 186 Z',
    tongueActive: 'M 104 112 Q 138 130 192 144 Q 222 150 225 186 L 106 186 Z',
    lowerLipDy: -2,
    velumOpen: false,
    hasBreathPuff: false,
    contactDot: { cx: 105, cy: 109, labelBn: 'দাঁতের মাড়ি', labelEn: 'Alveolar ridge' },
  },
  alveolar_nasal: {
    tongueRest: 'M 102 156 Q 146 148 195 148 Q 222 152 225 186 L 106 186 Z',
    tongueActive: 'M 104 112 Q 138 130 192 144 Q 222 150 225 186 L 106 186 Z',
    lowerLipDy: -2,
    velumOpen: true,
    hasBreathPuff: false,
    contactDot: { cx: 105, cy: 109, labelBn: 'মাড়ি + নাক', labelEn: 'Ridge + nasal' },
  },
  alveolar_fricative: {
    tongueRest: 'M 102 156 Q 146 148 195 148 Q 222 152 225 186 L 106 186 Z',
    tongueActive: 'M 100 120 Q 138 126 190 144 Q 222 150 225 186 L 106 186 Z',
    lowerLipDy: -4,
    velumOpen: false,
    hasBreathPuff: false,
    hasFricativeStream: true,
    contactDot: { cx: 105, cy: 115, labelBn: 'সরু শিস ফাঁক', labelEn: 'Narrow groove' },
  },
  retroflex_oral: {
    tongueRest: 'M 102 156 Q 146 148 195 148 Q 222 152 225 186 L 106 186 Z',
    tongueActive: 'M 134 100 Q 124 128 188 142 Q 222 148 225 186 L 106 186 Z',
    lowerLipDy: -2,
    velumOpen: false,
    hasBreathPuff: false,
    contactDot: { cx: 132, cy: 98, labelBn: 'উল্টো জিভ', labelEn: 'Hard palate' },
  },
  retroflex_aspirated: {
    tongueRest: 'M 102 156 Q 146 148 195 148 Q 222 152 225 186 L 106 186 Z',
    tongueActive: 'M 134 100 Q 124 128 188 142 Q 222 148 225 186 L 106 186 Z',
    lowerLipDy: -2,
    velumOpen: false,
    hasBreathPuff: true,
    contactDot: { cx: 132, cy: 98, labelBn: 'উল্টো জিভ + শ্বাস', labelEn: 'Retroflex + breath' },
  },
  velar_oral: {
    tongueRest: 'M 102 156 Q 146 148 195 148 Q 222 152 225 186 L 106 186 Z',
    tongueActive: 'M 104 162 Q 158 148 194 98 Q 220 120 225 186 L 106 186 Z',
    lowerLipDy: 0,
    velumOpen: false,
    hasBreathPuff: false,
    contactDot: { cx: 192, cy: 96, labelBn: 'নরম তালু', labelEn: 'Soft palate' },
  },
  velar_aspirated: {
    tongueRest: 'M 102 156 Q 146 148 195 148 Q 222 152 225 186 L 106 186 Z',
    tongueActive: 'M 104 162 Q 158 148 194 98 Q 220 120 225 186 L 106 186 Z',
    lowerLipDy: 0,
    velumOpen: false,
    hasBreathPuff: true,
    contactDot: { cx: 192, cy: 96, labelBn: 'নরম তালু + শ্বাস', labelEn: 'Velar + breath' },
  },
  palatal_oral: {
    tongueRest: 'M 102 158 Q 148 150 195 150 Q 222 154 225 186 L 106 186 Z',
    tongueActive: 'M 104 142 Q 152 96 192 132 Q 222 148 225 186 L 106 186 Z',
    lowerLipDy: -1,
    velumOpen: false,
    hasBreathPuff: false,
    contactDot: { cx: 152, cy: 98, labelBn: 'শক্ত তালু', labelEn: 'Hard palate' },
  },
  palatal_aspirated: {
    tongueRest: 'M 102 158 Q 148 150 195 150 Q 222 154 225 186 L 106 186 Z',
    tongueActive: 'M 104 142 Q 152 96 192 132 Q 222 148 225 186 L 106 186 Z',
    lowerLipDy: -1,
    velumOpen: false,
    hasBreathPuff: true,
    contactDot: { cx: 152, cy: 98, labelBn: 'তালু + শ্বাস', labelEn: 'Palatal + breath' },
  },
  glottal_open: {
    tongueRest: 'M 102 162 Q 148 156 196 156 Q 222 158 225 186 L 106 186 Z',
    tongueActive: 'M 104 164 Q 150 158 196 158 Q 222 160 225 186 L 106 186 Z',
    lowerLipDy: 6,
    velumOpen: false,
    hasBreathPuff: true,
    contactDot: { cx: 232, cy: 184, labelBn: 'কণ্ঠ + শ্বাস', labelEn: 'Glottis + breath' },
  },
  vowel_open: {
    tongueRest: 'M 102 160 Q 148 154 195 154 Q 222 158 225 186 L 106 186 Z',
    tongueActive: 'M 102 168 Q 148 164 196 160 Q 222 162 225 186 L 106 186 Z',
    lowerLipDy: 10,
    velumOpen: false,
    hasBreathPuff: false,
    contactDot: { cx: 146, cy: 162, labelBn: 'খোলা চোয়াল', labelEn: 'Open jaw' },
  },
  vowel_rounded: {
    tongueRest: 'M 102 158 Q 148 150 195 150 Q 222 154 225 186 L 106 186 Z',
    tongueActive: 'M 108 160 Q 156 146 194 128 Q 220 140 225 186 L 106 186 Z',
    lowerLipDy: -6,
    velumOpen: false,
    hasBreathPuff: false,
    lipsRounded: true,
    contactDot: { cx: 56, cy: 127, labelBn: 'গোল ঠোঁট', labelEn: 'Rounded lips' },
  },
};

export function MouthAnimationGuide({
  locale,
  rig,
  phonation,
  labelBn,
  labelEn,
  cueBn,
  cueEn,
  targetText,
  initialSlow = false,
}: MouthAnimationGuideProps) {
  const [playing, setPlaying] = useState(true);
  const [slowMode, setSlowMode] = useState(initialSlow);
  const [phase, setPhase] = useState<'prepare' | 'contact' | 'release'>('contact');

  useEffect(() => {
    setSlowMode(initialSlow);
  }, [initialSlow, rig]);

  useEffect(() => {
    if (!playing) {
      setPhase('contact');
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setPhase('contact');
      return;
    }

    const cycleMs = slowMode ? 1250 : 750;
    const phases: Array<'prepare' | 'contact' | 'release'> = [
      'prepare',
      'contact',
      'release',
    ];
    let idx = 1;
    const timer = window.setInterval(() => {
      idx = (idx + 1) % phases.length;
      setPhase(phases[idx]!);
    }, cycleMs);

    return () => window.clearInterval(timer);
  }, [playing, slowMode, rig]);

  const geom = RIG_GEOMETRY[rig] ?? RIG_GEOMETRY.vowel_open;
  const isContact = phase === 'contact';
  const isRelease = phase === 'release';
  const showBreath = isRelease && (geom.hasBreathPuff || phonation === 'breathy');
  const showFricative = Boolean(geom.hasFricativeStream && (isContact || isRelease));
  const showNasal = geom.velumOpen && (isContact || isRelease);
  const lipRoundDx = geom.lipsRounded && (isContact || isRelease) ? -6 : 0;

  const phonationLabel =
    phonation === 'breathy'
      ? translate(locale, 'mouth.phonation.breathy')
      : phonation === 'nasal'
        ? translate(locale, 'mouth.phonation.nasal')
        : phonation === 'voiceless'
          ? translate(locale, 'mouth.phonation.voiceless')
          : translate(locale, 'mouth.phonation.modal');

  const phaseText =
    phase === 'prepare'
      ? translate(locale, 'mouth.phase.prepare')
      : phase === 'contact'
        ? translate(locale, 'mouth.phase.contact')
        : translate(locale, 'mouth.phase.release');

  const transitionStyle = {
    transition: `all ${slowMode ? '520ms' : '280ms'} ease-in-out`,
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="font-bengali">
            {locale === 'bn' ? labelBn : labelEn}
          </Badge>
          <Badge
            variant="outline"
            className={
              phonation === 'breathy'
                ? 'border-cue/45 bg-cue-surface text-cue-foreground'
                : phonation === 'nasal'
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'text-muted-foreground'
            }
          >
            {phonationLabel}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="xs"
            variant={slowMode ? 'default' : 'outline'}
            aria-pressed={slowMode}
            onClick={() => setSlowMode((prev) => !prev)}
          >
            <Gauge data-icon="inline-start" aria-hidden="true" />
            <span>{translate(locale, 'mouth.slowToggle')}</span>
          </Button>
          <Button
            type="button"
            size="xs"
            variant="outline"
            aria-pressed={playing}
            onClick={() => setPlaying((prev) => !prev)}
          >
            {playing ? (
              <Pause data-icon="inline-start" aria-hidden="true" />
            ) : (
              <Play data-icon="inline-start" aria-hidden="true" />
            )}
            <span>
              {playing
                ? translate(locale, 'mouth.pauseBtn')
                : translate(locale, 'mouth.playBtn')}
            </span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
        <div className="rounded-xl border border-border bg-muted/20 p-2 sm:col-span-7">
          <svg
            viewBox="0 0 320 226"
            role="img"
            aria-label={`${locale === 'bn' ? labelBn : labelEn}: ${targetText}`}
            className="mx-auto h-auto w-full max-w-[320px]"
          >
            {/* Soft sagittal head profile */}
            <path
              d="M 76 22 Q 44 62 46 86 Q 32 96 46 106 L 62 110 L 62 126 Q 48 142 58 164 Q 70 198 110 206 L 268 206 L 268 22 Z"
              fill="var(--card)"
              stroke="var(--border)"
              strokeWidth="2"
            />

            {/* Nasal cavity */}
            <path
              d="M 88 68 Q 146 34 218 56 Q 232 64 232 86 L 210 88 Q 158 70 98 84 Z"
              fill={
                showNasal
                  ? 'color-mix(in oklch, var(--primary) 22%, transparent)'
                  : 'var(--muted)'
              }
              stroke="var(--border)"
              strokeWidth="1.5"
              style={transitionStyle}
            />

            {/* Oral & pharyngeal airway cavity */}
            <path
              d="M 68 112 L 96 102 Q 145 78 204 86 Q 236 90 242 128 L 242 204 L 222 204 L 222 186 L 106 186 L 68 150 Z"
              fill="var(--muted)"
              opacity="0.55"
            />

            {/* Hard palate + alveolar ridge */}
            <path
              d="M 94 114 Q 104 102 118 100 Q 152 82 192 86"
              fill="none"
              stroke="var(--foreground)"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Soft palate / Velum (morphs open for nasal, closed for oral) */}
            <path
              d={
                geom.velumOpen
                  ? 'M 192 86 Q 208 98 206 122'
                  : 'M 192 86 Q 214 90 232 104'
              }
              fill="none"
              stroke="var(--primary)"
              strokeWidth="4"
              strokeLinecap="round"
              style={transitionStyle}
            />

            {/* Distinct Upper Lip (protrudes slightly for rounded vowels) */}
            <g transform={`translate(${lipRoundDx}, 0)`} style={transitionStyle}>
              <path
                d="M 52 106 Q 68 102 78 114 Q 70 120 56 116 Z"
                fill="color-mix(in oklch, var(--primary) 30%, var(--card))"
                stroke="var(--foreground)"
                strokeWidth="1.5"
              />
            </g>

            {/* Distinct Upper Front Incisors */}
            <rect
              x="81"
              y="112"
              width="10"
              height="18"
              rx="3"
              fill="var(--card)"
              stroke="var(--foreground)"
              strokeWidth="1.6"
            />

            {/* Active Movable Lower Lip & Jaw */}
            <g
              transform={`translate(${lipRoundDx}, ${isContact ? geom.lowerLipDy : isRelease ? Math.max(4, geom.lowerLipDy * 0.5) : 0})`}
              style={transitionStyle}
            >
              <path
                d="M 52 146 Q 68 150 78 138 Q 70 132 56 136 Z"
                fill="color-mix(in oklch, var(--primary) 30%, var(--card))"
                stroke="var(--foreground)"
                strokeWidth="1.5"
              />
              <rect
                x="82"
                y="138"
                width="9"
                height="15"
                rx="3"
                fill="var(--card)"
                stroke="var(--foreground)"
                strokeWidth="1.4"
              />
            </g>

            {/* Rounded Lip Aperture Ring (for উ / ও) */}
            {geom.lipsRounded && (isContact || isRelease) ? (
              <ellipse
                cx="49"
                cy="127"
                rx="6"
                ry="9"
                fill="none"
                stroke="var(--primary)"
                strokeWidth="2"
                strokeDasharray="3 2"
                style={transitionStyle}
              />
            ) : null}

            {/* Active Tongue Contour */}
            <path
              d={isContact ? geom.tongueActive : geom.tongueRest}
              fill="color-mix(in oklch, var(--cue) 36%, var(--card))"
              stroke="var(--foreground)"
              strokeWidth="2"
              strokeLinejoin="round"
              style={transitionStyle}
            />

            {/* Target Contact / Focus Point Highlight */}
            <circle
              cx={geom.contactDot.cx}
              cy={geom.contactDot.cy}
              r={isContact ? 7 : 4}
              fill={isContact ? 'var(--primary)' : 'var(--muted-foreground)'}
              opacity={isContact ? 0.85 : 0.35}
              style={transitionStyle}
            />

            {/* Nasal Airflow Dots (for ম / ন) */}
            {showNasal ? (
              <path
                d="M 206 72 Q 146 50 96 68"
                fill="none"
                stroke="var(--primary)"
                strokeWidth="2.5"
                strokeDasharray="5 4"
              />
            ) : null}

            {/* Steady Sibilant Fricative Airflow Stream (for স / শ / ষ) */}
            {showFricative ? (
              <g>
                <path
                  d="M 108 115 Q 84 118 54 123 Q 36 126 16 124"
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="2.4"
                  strokeDasharray="4 3"
                  strokeLinecap="round"
                />
                <path
                  d="M 102 121 Q 78 125 50 129 Q 34 132 18 131"
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="1.8"
                  strokeDasharray="3 3"
                  strokeLinecap="round"
                  opacity="0.75"
                />
              </g>
            ) : null}

            {/* Animated Aspiration / Breathy Release Waves (ONLY Aspirated / হ) */}
            {showBreath ? (
              <g>
                <path
                  d="M 46 122 L 16 114"
                  stroke="var(--cue-foreground)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <path
                  d="M 46 127 L 10 127"
                  stroke="var(--cue-foreground)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <path
                  d="M 46 132 L 16 140"
                  stroke="var(--cue-foreground)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </g>
            ) : null}

            {/* Larynx / Vocal Fold Indicator */}
            <g transform="translate(232, 184)">
              <circle
                r="10"
                fill={
                  phonation === 'breathy'
                    ? 'var(--cue-surface)'
                    : phonation === 'voiceless'
                      ? 'var(--card)'
                      : 'var(--positive-surface)'
                }
                stroke={
                  phonation === 'breathy'
                    ? 'var(--cue-foreground)'
                    : phonation === 'voiceless'
                      ? 'var(--muted-foreground)'
                      : 'var(--positive-foreground)'
                }
                strokeWidth="1.6"
              />
              {phonation === 'voiceless' ? (
                <path
                  d="M -4 -4 L 0 4 L 4 -4"
                  fill="none"
                  stroke="var(--muted-foreground)"
                  strokeWidth="1.6"
                />
              ) : (
                <path
                  d="M -5 0 Q -2.5 -4 0 0 T 5 0"
                  fill="none"
                  stroke={
                    phonation === 'breathy'
                      ? 'var(--cue-foreground)'
                      : 'var(--positive-foreground)'
                  }
                  strokeWidth="1.8"
                />
              )}
            </g>

            {/* Minimal Anatomical Labels */}
            <text x="122" y="54" fill="var(--muted-foreground)" fontSize="9.5">
              {locale === 'bn' ? 'নাক' : 'Nasal'}
            </text>
            <text x="148" y="79" fill="var(--muted-foreground)" fontSize="9.5">
              {locale === 'bn' ? 'তালু' : 'Palate'}
            </text>
            <text
              x="146"
              y="176"
              fill="var(--foreground)"
              fontSize="10"
              fontWeight="600"
            >
              {locale === 'bn' ? 'জিভ' : 'Tongue'}
            </text>
            <text x="198" y="220" fill="var(--muted-foreground)" fontSize="9.5">
              {locale === 'bn' ? 'স্বরযন্ত্র' : 'Voice'}
            </text>
          </svg>
        </div>

        <div className="flex flex-col gap-3 sm:col-span-5">
          <div className="flex items-center gap-2">
            <span className="font-bengali rounded-lg bg-primary/10 px-3 py-1 text-2xl font-bold text-primary">
              {targetText}
            </span>
            <Badge variant="outline" className="text-xs">
              {phaseText}
            </Badge>
          </div>
          <p className="font-bengali text-sm leading-relaxed text-foreground">
            {locale === 'bn' ? cueBn : cueEn}
          </p>
          <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
            <span className="rounded-md border border-border bg-muted/40 px-2 py-0.5">
              {locale === 'bn'
                ? geom.contactDot.labelBn
                : geom.contactDot.labelEn}
            </span>
            {geom.hasBreathPuff || phonation === 'breathy' ? (
              <span className="rounded-md bg-cue-surface px-2 py-0.5 text-cue-foreground">
                {translate(locale, 'mouth.breathCue')}
              </span>
            ) : null}
            {geom.hasFricativeStream ? (
              <span className="rounded-md bg-primary/10 px-2 py-0.5 text-primary">
                {translate(locale, 'mouth.fricativeCue')}
              </span>
            ) : null}
            {geom.lipsRounded ? (
              <span className="rounded-md bg-primary/10 px-2 py-0.5 text-primary">
                {translate(locale, 'mouth.roundedCue')}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
