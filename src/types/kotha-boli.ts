export type Locale = 'bn' | 'en';

export type SpeechInputMode = 'free' | 'prompted';

export type AttemptOutcome = 'comfortable' | 'struggling' | 'mastered';

export type WordTokenStatus = 'matched' | 'substituted' | 'omitted' | 'extra';

export type TherapyStageType =
  | 'minimal_pair'
  | 'mouth_placement'
  | 'anchor_position'
  | 'target_word'
  | 'carrier_phrase';

export type ArticulationRigId =
  | 'bilabial_oral'
  | 'bilabial_aspirated'
  | 'bilabial_nasal'
  | 'dental_oral'
  | 'dental_aspirated'
  | 'alveolar_liquid'
  | 'alveolar_nasal'
  | 'alveolar_fricative'
  | 'retroflex_oral'
  | 'retroflex_aspirated'
  | 'velar_oral'
  | 'velar_aspirated'
  | 'palatal_oral'
  | 'palatal_aspirated'
  | 'glottal_open'
  | 'vowel_open'
  | 'vowel_rounded';

export type PhonationType = 'voiceless' | 'modal' | 'breathy' | 'nasal';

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
  stageType: TherapyStageType;
  syllable: string;
  contrastText?: string;
  speechRate?: string;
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
  articulationRig: ArticulationRigId;
  phonation: PhonationType;
  articulationLabelBn: string;
  articulationLabelEn: string;
  placementCueBn: string;
  placementCueEn: string;
  carrierPhrase: string;
  repsTarget: number;
  repsCompleted: number;
  mastered: boolean;
  therapistAdjusted: boolean;
  slowModeSuggested?: boolean;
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

export type UserRole = 'patient' | 'therapist' | 'admin';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type PasswordResetStatus = 'pending' | 'resolved' | 'dismissed';

export interface PasswordResetItem {
  id: string;
  userId: string;
  username: string;
  userName: string;
  role: UserRole;
  phone?: string | null;
  email?: string | null;
  identifierSubmitted: string;
  userNote?: string | null;
  status: PasswordResetStatus;
  adminNote?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
}

export type SubscriptionStatus = 'inactive' | 'active' | 'expired';

export type MobileBankingMethod = 'bkash' | 'nagad' | 'rocket';

export type PaymentPackageType = 'diagnosis' | 'subscription';

export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentRequestItem {
  id: string;
  userId: string;
  username: string;
  userName: string;
  phone?: string | null;
  email?: string | null;
  packageType: PaymentPackageType;
  amountBdt: number;
  paymentMethod: MobileBankingMethod;
  merchantNumber: string;
  senderNumber?: string | null;
  txId: string;
  status: PaymentStatus;
  adminNote?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
}

export type ReviewRole = 'patient' | 'caregiver' | 'therapist';

export interface UserAccount {
  id: string;
  username: string;
  email?: string | null;
  phone?: string | null;
  role: UserRole;
  requestedRole?: 'patient' | 'therapist';
  approvalStatus?: ApprovalStatus;
  approvalNote?: string | null;
  patientId: string;
  name: string;
  nameBn: string;
  createdAt?: string;
  reviewedAt?: string | null;
}

export interface RegisterPendingResult {
  status: 'pending';
  message: string;
  user: UserAccount;
}

export interface AdminUserRecord {
  user: UserAccount;
  diagnosis: DiagnosisEntitlement;
  subscription: SubscriptionState;
}

export interface AdminSessionLog {
  id: string;
  userId: string;
  username: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  wordText: string;
  sessionKey: string;
  createdAt: string;
}

export interface AdminSummary {
  totalUsers: number;
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  pendingPaymentsCount: number;
  pendingResetsCount: number;
  diagnosisPaidCount: number;
  diagnosisRevenueBdt: number;
  activeSubscriptionsCount: number;
  subscriptionRevenueBdt: number;
  totalSessionsUsed: number;
  totalReviews: number;
}

export interface AdminOverviewData {
  summary: AdminSummary;
  users: AdminUserRecord[];
  paymentRequests: PaymentRequestItem[];
  passwordResets: PasswordResetItem[];
  sessionLogs: AdminSessionLog[];
  reviews: ReviewItem[];
}

export interface AuthSession {
  token: string | null;
  user: UserAccount | null;
}

export interface DiagnosisEntitlement {
  paid: boolean;
  feeBdt: number;
  paidAt?: string | null;
  txRef?: string | null;
  latestPayment?: PaymentRequestItem | null;
}

export interface SubscriptionState {
  status: SubscriptionStatus;
  planId: 'pack_60_monthly';
  priceBdt: number;
  sessionsLimit: number;
  sessionsUsed: number;
  sessionsRemaining: number;
  startedAt?: string | null;
  expiresAt?: string | null;
  txRef?: string | null;
  latestPayment?: PaymentRequestItem | null;
}

export interface ReviewItem {
  id: string;
  author: string;
  authorBn: string;
  role: ReviewRole;
  rating: number;
  commentEn: string;
  commentBn: string;
  createdAt: string;
}

export interface KothaBoliAppState {
  version: number;
  activePatientId: string;
  patients: PatientProfile[];
  recordings: SpeechRecordingSummary[];
  words: MispronouncedWordItem[];
  learnedRules: TherapistAdjustmentRule[];
  auth: AuthSession;
  diagnosis: DiagnosisEntitlement;
  subscription: SubscriptionState;
  consumedSessionKeys: string[];
  reviews: ReviewItem[];
}
