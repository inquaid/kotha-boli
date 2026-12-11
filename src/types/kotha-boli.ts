export type Locale = 'bn' | 'en';

export type SpeechInputMode = 'free' | 'prompted';

export type AttemptOutcome = 'comfortable' | 'struggling' | 'mastered';

export type WordTokenStatus = 'matched' | 'substituted' | 'omitted' | 'extra';

export interface WordScanToken {
  index: number;
  spoken: string;
  expected: string;
  status: WordTokenStatus;
  isWrong: boolean;
  errorPattern?: string;
}

export interface PracticeStepItem {
  id: string;
  syllable: string;
  cueBn: string;
  cueEn: string;
  audioSrc?: string;
  status: 'pending' | 'current' | 'passed' | 'recalibrated';
}

export interface MispronouncedWordItem {
  id: string;
  patientId: string;
  recordingId: string;
  spokenWord: string;
  expectedWord: string;
  mismatchType: 'substituted' | 'omitted';
  errorPattern: string;
  confidence: number;
  easySoundAnchor: string;
  repsTarget: number;
  repsCompleted: number;
  mastered: boolean;
  therapistAdjusted: boolean;
  lastRecalibrationBn?: string;
  lastRecalibrationEn?: string;
  practices: PracticeStepItem[];
  currentStepIndex: number;
  updatedAt: string;
}

export interface SpeechRecordingSummary {
  id: string;
  patientId: string;
  mode: SpeechInputMode;
  promptText?: string;
  spokenTranscript: string;
  intendedTranscript: string;
  totalWords: number;
  matchedCount: number;
  wrongCount: number;
  accuracyPct: number;
  easySounds: string[];
  tokens: WordScanToken[];
  createdAt: string;
}

export interface TherapistAdjustmentRule {
  id: string;
  patientId: string;
  errorPattern: string;
  spokenOverride?: string;
  expectedOverride: string;
  preferredSyllables: string[];
  preferredReps: number;
  note: string;
  createdAt: string;
}

export interface PatientProfile {
  id: string;
  name: string;
  nameBn: string;
  totalSessions: number;
  totalAttempts: number;
}

export interface KothaBoliAppState {
  version: number;
  activePatientId: string;
  patients: PatientProfile[];
  recordings: SpeechRecordingSummary[];
  words: MispronouncedWordItem[];
  learnedRules: TherapistAdjustmentRule[];
}
