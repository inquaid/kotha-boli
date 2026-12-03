export type Locale = 'bn' | 'en';

export type DialectId = 'standard' | 'sylheti' | 'chatgaiya';

export type PracticeStep =
  | 'join'
  | 'setup'
  | 'safety'
  | 'noise'
  | 'baseline'
  | 'session'
  | 'complete';

export type HintLevel = 0 | 1 | 2 | 3;

export type LadderLevel = 1 | 2 | 3;

export type AttemptSimulation =
  | 'clear'
  | 'weak-airflow'
  | 'dropped-ending'
  | 'hesitant'
  | 'dialect'
  | 'low-volume'
  | 'silent';

export type ExceptionSeverity =
  | 'urgent-safety'
  | 'silent-pivot'
  | 'stalled-trend'
  | 'pending-approval'
  | 'review-clip';

export type DrillMode = 'standard-drill' | 'repetition-yes-no';

export type WordIconId = 'rice' | 'glass' | 'medicine' | 'rickshaw' | 'water';

export interface PronunciationLadderStep {
  level: LadderLevel;
  badgeBn: string;
  badgeEn: string;
  syllableBn: string;
  cueBn: string;
  cueEn: string;
  audioSrc: string;
}

export interface WordDrillItem {
  id: string;
  wordBn: string;
  translit: string;
  wordEn: string;
  acceptedSynonyms: string[];
  iconId: WordIconId;
  audioSrc: string;
  hintsBn: [string, string, string];
  hintsEn: [string, string, string];
  ladder: [PronunciationLadderStep, PronunciationLadderStep, PronunciationLadderStep];
}

export interface ClarityDrillItem {
  id: string;
  pairBn: [string, string];
  pairLabelEn: string;
  sampleWordsBn: [string, string];
  audioSrc: string;
  dialectNoteBn: string;
  dialectNoteEn: string;
  targetVotRangeMs: [number, number];
  ladder: [PronunciationLadderStep, PronunciationLadderStep, PronunciationLadderStep];
}

export interface VowelDrillItem {
  id: string;
  vowelBn: string;
  instructionBn: string;
  instructionEn: string;
  targetSeconds: number;
  audioSrc: string;
}

export interface SimulatedAcousticFeedback {
  promptId: string;
  targetWord: string;
  matchedForm: string;
  onsetLatencyMs: number;
  pauseRatio: number;
  speechRateSps: number;
  cppDb: number;
  votMs: number | null;
  recommendedLevel?: LadderLevel;
  trackNote: string;
  praiseBn: string;
  praiseEn: string;
}

export interface ClassCohort {
  code: string;
  name: string;
  nameBn: string;
  dialect: DialectId;
  pauseWindowSec: 8 | 10;
  packId: 'core-home' | 'rural-daily' | 'stop-clarity';
  therapistName: string;
  hasCustomReferenceClip: boolean;
  createdAt: string;
}

export interface TrendPoint {
  week: string;
  wordLatencySec: number;
  pauseRatioPct: number;
  cppDb: number;
  votContrastMs: number;
}

export interface PatientRecord {
  id: string;
  displayName: string;
  displayNameBn: string;
  age: number;
  cohortCode: string;
  dialect: DialectId;
  mode: DrillMode;
  startingTier: string;
  day1Approved: boolean;
  silentStreak: number;
  swallowingFlag: boolean;
  swallowingReason?: string;
  stalledWeek1: boolean;
  completionRatePct: number;
  week1LatencySec: number;
  currentLatencySec: number;
  consentedClipsCount: number;
  clipExpiryDays?: number;
  trends: TrendPoint[];
}

export interface DemoState {
  version: number;
  cohorts: ClassCohort[];
  patients: PatientRecord[];
  activeCohortCode: string;
  lastSafetyAlertAt: string | null;
}
