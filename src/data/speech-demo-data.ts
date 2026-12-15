import { buildClinicalWordProfile } from '@/data/bangla-therapy-lexicon';
import type {
  ArticulationRigId,
  AttemptOutcome,
  DiagnosisEntitlement,
  KothaBoliAppState,
  MispronouncedWordItem,
  PatientProfile,
  PhonationType,
  PracticeStepItem,
  ReviewItem,
  SpeechInputMode,
  SpeechRecordingSummary,
  SubscriptionState,
  TherapistAdjustmentRule,
  TherapyStageType,
  WordScanToken,
} from '@/types/kotha-boli';

export interface SampleSpeechPreset {
  id: string;
  labelBn: string;
  labelEn: string;
  mode: SpeechInputMode;
  promptText: string;
  spokenText: string;
  intendedText: string;
}

export interface BackendTherapyPlanPayload {
  expected_word: string;
  spoken_word: string;
  mismatch_type: 'substituted' | 'omitted';
  articulation_rig: ArticulationRigId;
  phonation: PhonationType;
  articulation_label_bn: string;
  articulation_label_en: string;
  placement_cue_bn: string;
  placement_cue_en: string;
  carrier_phrase: string;
  steps: Array<{
    id: string;
    stage_type: TherapyStageType;
    syllable: string;
    contrast_text?: string | null;
    speech_rate: string;
    cue_bn: string;
    cue_en: string;
  }>;
}

export const DEFAULT_PROMPT_SENTENCES: { id: string; text: string }[] = [
  { id: 'sent-01', text: 'আমি সকালে গরম ভাত খাই' },
  { id: 'sent-02', text: 'আমি ঠান্ডা পানি পান করি' },
  { id: 'sent-03', text: 'মা রান্নাঘরে ডাল রান্না করছেন' },
  { id: 'sent-04', text: 'বাবা বাজার থেকে ফল আনলেন' },
  { id: 'sent-05', text: 'ভাই নতুন খাতা কলম কিনল' },
  { id: 'sent-06', text: 'বোন সুন্দর ছবি আঁকতে পারে' },
  { id: 'sent-07', text: 'আমরা একসাথে বাড়ি ফিরে যাব' },
  { id: 'sent-08', text: 'দাদা বারান্দায় বসে চা খান' },
  { id: 'sent-09', text: 'দাদি বিকেলে মিষ্টি পান খান' },
  { id: 'sent-10', text: 'ছেলেটি লাল বল নিয়ে খেলছে' },
  { id: 'sent-11', text: 'মেয়েটি প্রতিদিন বাংলা বই পড়ে' },
  { id: 'sent-12', text: 'আমি সময়মতো ওষুধ খেয়ে নেব' },
  { id: 'sent-13', text: 'আজ আকাশ খুব পরিষ্কার দেখাচ্ছে' },
  { id: 'sent-14', text: 'বাইরে হালকা বাতাস বইতে শুরু' },
  { id: 'sent-15', text: 'গরম দুধ স্বাস্থ্যের জন্য ভালো' },
  { id: 'sent-16', text: 'টেবিলের ওপর একটি ঘড়ি আছে' },
  { id: 'sent-17', text: 'চেয়ারে বসে একটু বিশ্রাম নিন' },
  { id: 'sent-18', text: 'দরজা খুলে আলো ভেতরে আনো' },
  { id: 'sent-19', text: 'গাছে নতুন সবুজ পাতা গজিয়েছে' },
  { id: 'sent-20', text: 'নদীতে ছোট নৌকা ভেসে চলেছে' },
  { id: 'sent-21', text: 'সাদা বিড়ালটি ছাদে ঘুমিয়ে আছে' },
  { id: 'sent-22', text: 'সকালে পাখির ডাকে ঘুম ভাঙে' },
  { id: 'sent-23', text: 'রিকশায় করে স্কুলে যেতে হয়' },
  { id: 'sent-24', text: 'ফোন হাতে নিয়ে কথা বলো' },
  { id: 'sent-25', text: 'খাবার আগে ভালো করে হাত ধোও' },
  { id: 'sent-26', text: 'রাতে তাড়াতাড়ি ঘুমাতে যাওয়া ভালো' },
  { id: 'sent-27', text: 'পকেটে রাখা চাবি খুঁজে পাচ্ছি' },
  { id: 'sent-28', text: 'ফুলের বাগানে প্রজাপতি উড়ে বেড়ায়' },
  { id: 'sent-29', text: 'শীতের সকালে রোদ খুব মিষ্টি' },
  { id: 'sent-30', text: 'বৃষ্টি পড়লে ছাতা মাথায় দিও' },
  { id: 'sent-31', text: 'ধীরে ধীরে স্পষ্ট করে বলুন' },
  { id: 'sent-32', text: 'আমি প্রতিদিন বাংলা কথা বলি' },
];

export const SAMPLE_SPEECH_PRESETS: SampleSpeechPreset[] = [
  {
    id: 'sample-bhat-hat',
    labelBn: 'নমুনা: ৫ শব্দ (হাত → ভাত)',
    labelEn: 'Sample: 5 words (হাত → ভাত)',
    mode: 'prompted',
    promptText: 'আমি সকালে গরম ভাত খাই',
    spokenText: 'আমি সকালে গরম হাত খাই',
    intendedText: 'আমি সকালে গরম ভাত খাই',
  },
  {
    id: 'sample-lal-bol',
    labelBn: 'নমুনা: লাল বল (নাল → লাল)',
    labelEn: 'Sample: লাল বল (নাল → লাল)',
    mode: 'prompted',
    promptText: 'ছেলেটি লাল বল নিয়ে খেলছে',
    spokenText: 'ছেলেটি নাল বল নিয়ে খেলছে',
    intendedText: 'ছেলেটি লাল বল নিয়ে খেলছে',
  },
  {
    id: 'sample-khata-kolom',
    labelBn: 'নমুনা: খাতা কলম (কাতা → খাতা)',
    labelEn: 'Sample: খাতা কলম (কাতা → খাতা)',
    mode: 'prompted',
    promptText: 'ভাই নতুন খাতা কলম কিনল',
    spokenText: 'ভাই নতুন কাতা কলম কিনল',
    intendedText: 'ভাই নতুন খাতা কলম কিনল',
  },
];

const STATIC_AUDIO_BY_TEXT: Record<string, string> = {
  ভাত: '/audio/bn/word-bhat.mp3',
  পানি: '/audio/bn/word-pani.mp3',
  ওষুধ: '/audio/bn/word-oshudh.mp3',
  রিকশা: '/audio/bn/word-rickshaw.mp3',
  ফো: '/audio/bn/ladder-fo-fu.mp3',
  ফু: '/audio/bn/ladder-fo-fu.mp3',
  ভো: '/audio/bn/ladder-bho-bha.mp3',
  ভা: '/audio/bn/ladder-bho-bha.mp3',
  পো: '/audio/bn/ladder-po-pu.mp3',
  পু: '/audio/bn/ladder-po-pu.mp3',
  পা: '/audio/bn/ladder-pa.mp3',
  খো: '/audio/bn/ladder-kho-khu.mp3',
  খু: '/audio/bn/ladder-kho-khu.mp3',
  খা: '/audio/bn/ladder-kha.mp3',
  ও: '/audio/bn/ladder-oshudh-o.mp3',
  ওশু: '/audio/bn/ladder-oshudh-mid.mp3',
  রি: '/audio/bn/ladder-rick-ri.mp3',
  রিক: '/audio/bn/ladder-rick-mid.mp3',
};

const KNOWN_CORRECTIONS: Record<string, string> = {
  হাত: 'ভাত',
  ধাত: 'ভাত',
  বাত: 'ভাত',
  নাল: 'লাল',
  দাল: 'ডাল',
  গিলাসে: 'গ্লাসে',
  হানি: 'পানি',
  ওসুদ: 'ওষুধ',
  পল: 'ফল',
  কাতা: 'খাতা',
  কাবার: 'খাবার',
  বারি: 'বাড়ি',
  লিশা: 'রিকশা',
};

const PUNCT_AND_ZW_RE = /[।,!?.;:"'()[\]{}—–\-_/\\|\u200b-\u200d\ufeff]+/g;
const DELETE_COST = 1.15;
const INSERT_COST = 1.15;

export function normalizeBanglaWord(word: string): string {
  return word.normalize('NFC').replace(PUNCT_AND_ZW_RE, '').trim();
}

export function splitBanglaWords(text: string): string[] {
  return text
    .normalize('NFC')
    .replace(PUNCT_AND_ZW_RE, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function splitBanglaSyllables(word: string): string[] {
  const clean = normalizeBanglaWord(word);
  const matches = clean.match(
    /[\u0985-\u09B9\u09DC-\u09DF]\u09BC?(?:\u09CD[\u0995-\u09B9\u09DC-\u09DF]\u09BC?)*[\u09BE-\u09CC\u09D7\u0981-\u0983]*/g,
  );
  if (matches && matches.length > 0) return matches;
  return Array.from(clean);
}

function charEditDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a) return b.length;
  if (!b) return a.length;

  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const curr = [i];
    const chA = a[i - 1]!;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = chA === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1]! + 1, prev[j]! + 1, prev[j - 1]! + cost);
    }
    prev = curr;
  }
  return prev[b.length]!;
}

function substitutionCost(expected: string, spoken: string): number {
  if (expected === spoken) return 0;
  const maxLen = Math.max(expected.length, spoken.length, 1);
  return 0.45 + charEditDistance(expected, spoken) / maxLen;
}

export function inferEasySounds(tokens: WordScanToken[]): string[] {
  const found = new Set<string>();
  for (const tok of tokens) {
    if (tok.status === 'matched' && tok.expected) {
      for (const syl of splitBanglaSyllables(tok.expected)) {
        if (syl.trim()) {
          found.add(syl);
        }
      }
    }
  }
  if (found.size === 0) {
    return ['মা', 'আ', 'মি'];
  }
  return Array.from(found).slice(0, 6);
}

export function detectErrorPattern(spoken: string, expected: string): string {
  const cleanSpoken = normalizeBanglaWord(spoken);
  const cleanExpected = normalizeBanglaWord(expected);
  if (!cleanSpoken) {
    return `${cleanExpected} → ∅`;
  }
  const sSyls = splitBanglaSyllables(cleanSpoken);
  const eSyls = splitBanglaSyllables(cleanExpected);
  const maxLen = Math.max(sSyls.length, eSyls.length);
  for (let i = 0; i < maxLen; i += 1) {
    const s = sSyls[i];
    const e = eSyls[i];
    if (s !== e && e) {
      return `${e} → ${s ?? '∅'}`;
    }
  }
  return `${cleanExpected} ≠ ${cleanSpoken}`;
}

export function alignBanglaWords(
  expectedWords: string[],
  spokenWords: string[],
): WordScanToken[] {
  const n = expectedWords.length;
  const m = spokenWords.length;

  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    Array<number>(m + 1).fill(0),
  );
  const back: string[][] = Array.from({ length: n + 1 }, () =>
    Array<string>(m + 1).fill(''),
  );

  for (let i = 1; i <= n; i += 1) {
    dp[i]![0] = i * DELETE_COST;
    back[i]![0] = 'O';
  }
  for (let j = 1; j <= m; j += 1) {
    dp[0]![j] = j * INSERT_COST;
    back[0]![j] = 'E';
  }

  for (let i = 1; i <= n; i += 1) {
    const exp = expectedWords[i - 1]!;
    for (let j = 1; j <= m; j += 1) {
      const spk = spokenWords[j - 1]!;
      const diagCost = dp[i - 1]![j - 1]! + substitutionCost(exp, spk);
      const omitCost = dp[i - 1]![j]! + DELETE_COST;
      const extraCost = dp[i]![j - 1]! + INSERT_COST;

      const best = Math.min(diagCost, omitCost, extraCost);
      dp[i]![j] = best;
      if (best === diagCost) {
        back[i]![j] = exp === spk ? 'M' : 'S';
      } else if (best === omitCost) {
        back[i]![j] = 'O';
      } else {
        back[i]![j] = 'E';
      }
    }
  }

  const raw: Array<{ op: string; spoken: string; expected: string }> = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const op = back[i]![j]!;
    if (op === 'M' || op === 'S') {
      raw.push({ op, spoken: spokenWords[j - 1]!, expected: expectedWords[i - 1]! });
      i -= 1;
      j -= 1;
    } else if (op === 'O') {
      raw.push({ op: 'O', spoken: '', expected: expectedWords[i - 1]! });
      i -= 1;
    } else {
      raw.push({ op: 'E', spoken: spokenWords[j - 1]!, expected: '' });
      j -= 1;
    }
  }

  raw.reverse();

  return raw.map((item, idx) => {
    if (item.op === 'M') {
      return {
        index: idx,
        spoken: item.spoken,
        expected: item.expected,
        status: 'matched',
        isWrong: false,
      };
    }
    if (item.op === 'S') {
      return {
        index: idx,
        spoken: item.spoken,
        expected: item.expected,
        status: 'substituted',
        isWrong: true,
        errorPattern: detectErrorPattern(item.spoken, item.expected),
      };
    }
    if (item.op === 'O') {
      return {
        index: idx,
        spoken: '',
        expected: item.expected,
        status: 'omitted',
        isWrong: true,
        errorPattern: detectErrorPattern('', item.expected),
      };
    }
    return {
      index: idx,
      spoken: item.spoken,
      expected: '',
      status: 'extra',
      isWrong: false,
    };
  });
}

const DEFAULT_STAGE_ORDER: TherapyStageType[] = [
  'minimal_pair',
  'mouth_placement',
  'anchor_position',
  'target_word',
  'carrier_phrase',
];

export function makePracticeSteps(
  syllables: string[],
  targetWord: string,
): PracticeStepItem[] {
  return syllables.map((syl, idx) => {
    const stageType =
      DEFAULT_STAGE_ORDER[Math.min(idx, DEFAULT_STAGE_ORDER.length - 1)]!;
    const isFinal = syl === targetWord && idx === syllables.length - 1;
    return {
      id: `step-${idx}-${syl}`,
      stageType,
      syllable: syl,
      speechRate: idx <= 2 ? '-15%' : '+0%',
      cueBn: isFinal
        ? `পুরো শব্দটি স্পষ্টভাবে বলুন: "${syl}"`
        : `থেরাপিস্ট নির্ধারিত ধাপ অনুশীলন করুন: "${syl}"`,
      cueEn: isFinal
        ? `Speak the complete word clearly: "${syl}"`
        : `Practice therapist-calibrated step: "${syl}"`,
      audioSrc: STATIC_AUDIO_BY_TEXT[syl],
      status: idx === 0 ? 'current' : 'pending',
    };
  });
}

export function generateWordItem(params: {
  patientId: string;
  recordingId: string;
  spokenWord: string;
  expectedWord: string;
  mismatchType: 'substituted' | 'omitted';
  easySounds: string[];
  learnedRules: TherapistAdjustmentRule[];
  sentenceText?: string;
  backendPlan?: BackendTherapyPlanPayload;
  confidence?: number;
}): MispronouncedWordItem {
  const {
    patientId,
    recordingId,
    spokenWord,
    expectedWord,
    mismatchType,
    easySounds,
    learnedRules,
    sentenceText,
    backendPlan,
  } = params;

  const rawPattern = detectErrorPattern(spokenWord, expectedWord);
  const matchedRule =
    learnedRules.find(
      (r) =>
        (r.patientId === patientId || r.patientId === 'all') &&
        (r.spokenOverride === spokenWord ||
          r.errorPattern === rawPattern ||
          r.expectedOverride === expectedWord),
    ) ?? null;

  const finalExpected = matchedRule?.expectedOverride ?? expectedWord;
  const finalPattern = detectErrorPattern(spokenWord, finalExpected);

  const sentencePool = [
    ...(sentenceText ? [sentenceText] : []),
    ...DEFAULT_PROMPT_SENTENCES.map((s) => s.text),
  ];

  const localProfile = buildClinicalWordProfile({
    expectedWord: finalExpected,
    spokenWord,
    sentencePool,
    staticAudioMap: STATIC_AUDIO_BY_TEXT,
  });

  const baseSteps: PracticeStepItem[] =
    backendPlan && !matchedRule
      ? backendPlan.steps.map((s, idx) => ({
          id: s.id,
          stageType: s.stage_type,
          syllable: s.syllable,
          contrastText: s.contrast_text ?? undefined,
          speechRate: s.speech_rate,
          cueBn: s.cue_bn,
          cueEn: s.cue_en,
          audioSrc: STATIC_AUDIO_BY_TEXT[s.syllable],
          status: idx === 0 ? 'current' : 'pending',
        }))
      : matchedRule && matchedRule.preferredSyllables.length > 0
        ? makePracticeSteps(matchedRule.preferredSyllables, finalExpected)
        : localProfile.steps;

  return {
    id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    patientId,
    recordingId,
    spokenWord,
    expectedWord: finalExpected,
    mismatchType,
    errorPattern: finalPattern,
    confidence: params.confidence ?? 0.56,
    easySoundAnchor: easySounds.slice(0, 3).join(', '),
    articulationRig: backendPlan?.articulation_rig ?? localProfile.articulationRig,
    phonation: backendPlan?.phonation ?? localProfile.phonation,
    articulationLabelBn:
      backendPlan?.articulation_label_bn ?? localProfile.articulationLabelBn,
    articulationLabelEn:
      backendPlan?.articulation_label_en ?? localProfile.articulationLabelEn,
    placementCueBn:
      backendPlan?.placement_cue_bn ?? localProfile.placementCueBn,
    placementCueEn:
      backendPlan?.placement_cue_en ?? localProfile.placementCueEn,
    carrierPhrase: backendPlan?.carrier_phrase ?? localProfile.carrierPhrase,
    repsTarget: baseSteps.length,
    repsCompleted: 0,
    mastered: false,
    therapistAdjusted: Boolean(matchedRule),
    slowModeSuggested: false,
    practices: baseSteps,
    currentStepIndex: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function buildRecordingFromComparison(params: {
  patientId: string;
  mode: SpeechInputMode;
  promptText?: string;
  desiredSentence: string;
  spokenTranscript: string;
  totalWords: number;
  matchedCount: number;
  wrongCount: number;
  accuracyPct: number;
  easySounds: string[];
  tokens: WordScanToken[];
  therapyPlans?: BackendTherapyPlanPayload[];
  learnedRules: TherapistAdjustmentRule[];
}): { recording: SpeechRecordingSummary; newWords: MispronouncedWordItem[] } {
  const recordingId = `rec-${Date.now()}`;
  const wrongTokens = params.tokens.filter(
    (t) => t.status === 'substituted' || t.status === 'omitted',
  );

  const newWords = wrongTokens.map((t, idx) =>
    generateWordItem({
      patientId: params.patientId,
      recordingId,
      spokenWord: t.spoken,
      expectedWord: t.expected,
      mismatchType: t.status === 'omitted' ? 'omitted' : 'substituted',
      easySounds: params.easySounds,
      learnedRules: params.learnedRules,
      sentenceText: params.desiredSentence,
      backendPlan: params.therapyPlans?.[idx],
    }),
  );

  const recording: SpeechRecordingSummary = {
    id: recordingId,
    patientId: params.patientId,
    mode: params.mode,
    promptText: params.mode === 'prompted' ? params.promptText : undefined,
    spokenTranscript: params.spokenTranscript,
    intendedTranscript: params.desiredSentence,
    totalWords: params.totalWords,
    matchedCount: params.matchedCount,
    wrongCount: newWords.length,
    accuracyPct: params.accuracyPct,
    easySounds: params.easySounds,
    tokens: params.tokens,
    createdAt: new Date().toISOString(),
  };

  return { recording, newWords };
}

export function analyzeUtterance(params: {
  patientId: string;
  mode: SpeechInputMode;
  spokenText: string;
  promptText?: string;
  learnedRules: TherapistAdjustmentRule[];
}): { recording: SpeechRecordingSummary; newWords: MispronouncedWordItem[] } {
  const spokenWords = splitBanglaWords(params.spokenText);
  const expectedWords =
    params.promptText && params.promptText.trim()
      ? splitBanglaWords(params.promptText)
      : spokenWords.map((w) => {
          const learned = params.learnedRules.find((r) => r.spokenOverride === w);
          if (learned) return learned.expectedOverride;
          return KNOWN_CORRECTIONS[w] ?? w;
        });

  const tokens = alignBanglaWords(expectedWords, spokenWords);
  const easySounds = inferEasySounds(tokens);
  const matchedCount = tokens.filter((t) => t.status === 'matched').length;
  const wrongCount = tokens.filter(
    (t) => t.status === 'substituted' || t.status === 'omitted',
  ).length;
  const totalWords = expectedWords.length;
  const accuracyPct =
    totalWords > 0 ? Math.round((matchedCount / totalWords) * 100) : 100;

  return buildRecordingFromComparison({
    patientId: params.patientId,
    mode: params.mode,
    promptText: params.promptText,
    desiredSentence: expectedWords.join(' '),
    spokenTranscript: spokenWords.join(' '),
    totalWords,
    matchedCount,
    wrongCount,
    accuracyPct,
    easySounds,
    tokens,
    learnedRules: params.learnedRules,
  });
}

export function recalibrateWordSession(
  word: MispronouncedWordItem,
  outcome: AttemptOutcome,
): MispronouncedWordItem {
  const nextPractices = word.practices.map((p) => ({ ...p }));
  let idx = word.currentStepIndex;

  if (outcome === 'mastered') {
    const completed = nextPractices.map((p) => ({ ...p, status: 'passed' as const }));
    return {
      ...word,
      practices: completed,
      currentStepIndex: Math.max(0, completed.length - 1),
      repsCompleted: completed.length,
      repsTarget: completed.length,
      mastered: true,
      slowModeSuggested: false,
      lastRecalibrationBn: `অভিনন্দন! "${word.expectedWord}" শব্দটি সফলভাবে আয়ত্ত হয়েছে।`,
      lastRecalibrationEn: `Mastered! "${word.expectedWord}" pronounced clearly.`,
      updatedAt: new Date().toISOString(),
    };
  }

  if (outcome === 'struggling') {
    const current = nextPractices[idx];
    if (current) {
      current.status = 'recalibrated';
      const slowStep: PracticeStepItem = {
        id: `recal-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        stageType: 'mouth_placement',
        syllable: word.expectedWord,
        speechRate: '-25%',
        cueBn: `ধীরগতি সমন্বয়: মুখের অ্যানিমেশন ০.৬× গতিতে দেখে একসাথে ধীরে বলুন: ${word.placementCueBn}`,
        cueEn: `Slow SPT scaffold: follow the 0.6x mouth animation slowly: ${word.placementCueEn}`,
        audioSrc: STATIC_AUDIO_BY_TEXT[word.expectedWord],
        status: 'current',
      };
      nextPractices.splice(idx + 1, 0, slowStep);
      idx = idx + 1;
    }
    return {
      ...word,
      practices: nextPractices,
      currentStepIndex: idx,
      repsTarget: nextPractices.length,
      repsCompleted: word.repsCompleted + 1,
      slowModeSuggested: true,
      lastRecalibrationBn: `অসুবিধা নেই: এআই ধীরগতির (-২৫%) অডিও ও ০.৬× মুখের অবস্থান গাইড চালু করে ধাপ সহজ করেছে।`,
      lastRecalibrationEn: `No rush: AI switched to slow (-25%) audio and 0.6x mouth placement guidance before retrying.`,
      updatedAt: new Date().toISOString(),
    };
  }

  if (nextPractices[idx]) {
    nextPractices[idx]!.status = 'passed';
  }
  const nextIdx = idx + 1;
  if (nextIdx >= nextPractices.length) {
    return {
      ...word,
      practices: nextPractices,
      currentStepIndex: nextPractices.length - 1,
      repsCompleted: nextPractices.length,
      repsTarget: nextPractices.length,
      mastered: true,
      slowModeSuggested: false,
      lastRecalibrationBn: `চমৎকার! "${word.expectedWord}" এর সব ক্লিনিকাল ধাপ সম্পন্ন হয়েছে।`,
      lastRecalibrationEn: `Great! Completed all clinical therapy stages for "${word.expectedWord}".`,
      updatedAt: new Date().toISOString(),
    };
  }

  nextPractices[nextIdx]!.status = 'current';
  return {
    ...word,
    practices: nextPractices,
    currentStepIndex: nextIdx,
    repsCompleted: word.repsCompleted + 1,
    slowModeSuggested: false,
    lastRecalibrationBn: `সুন্দর হয়েছে! পরের ধাপে এগিয়ে নেওয়া হলো।`,
    lastRecalibrationEn: `Clear production! Advancing to the next clinical step.`,
    updatedAt: new Date().toISOString(),
  };
}

const SEED_PATIENTS: PatientProfile[] = [
  {
    id: 'pat-karim',
    name: 'Md. Karim Uddin',
    nameBn: 'মো. করিম উদ্দিন',
    totalSessions: 4,
    totalAttempts: 18,
  },
  {
    id: 'pat-halima',
    name: 'Halima Begum',
    nameBn: 'হালিমা বেগম',
    totalSessions: 2,
    totalAttempts: 9,
  },
];

const SEED_LEARNED_RULES: TherapistAdjustmentRule[] = [];

const SEED_ANALYSIS = analyzeUtterance({
  patientId: 'pat-karim',
  mode: 'prompted',
  spokenText: SAMPLE_SPEECH_PRESETS[0]!.spokenText,
  promptText: SAMPLE_SPEECH_PRESETS[0]!.promptText,
  learnedRules: SEED_LEARNED_RULES,
});

export const DEFAULT_DIAGNOSIS_ENTITLEMENT: DiagnosisEntitlement = {
  paid: false,
  feeBdt: 50,
  paidAt: null,
  txRef: null,
};

export const DEFAULT_SUBSCRIPTION_STATE: SubscriptionState = {
  status: 'inactive',
  planId: 'pack_60_monthly',
  priceBdt: 299,
  sessionsLimit: 60,
  sessionsUsed: 0,
  sessionsRemaining: 0,
  startedAt: null,
  expiresAt: null,
  txRef: null,
};

export const SEED_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-01',
    author: 'Farhana Yasmin',
    authorBn: 'ফারহানা ইয়াসমিন',
    role: 'caregiver',
    rating: 5,
    commentEn:
      "My father could not say 'ভাত' clearly after his stroke. Breaking it down step by step from easy sounds helped him speak confidently in two weeks.",
    commentBn:
      "স্ট্রোকের পর আমার বাবা 'ভাত' শব্দটি স্পষ্ট বলতে পারতেন না। সহজ ধ্বনি থেকে ধাপে ধাপে অনুশীলন করে দুই সপ্তাহে আত্মবিশ্বাসের সাথে কথা বলছেন।",
    createdAt: '2026-12-08T10:00:00.000Z',
  },
  {
    id: 'rev-02',
    author: 'Md. Tariqul Islam',
    authorBn: 'মো. তারিকুল ইসলাম',
    role: 'patient',
    rating: 5,
    commentEn:
      'The 50 taka diagnosis showed my exact consonant mistakes immediately, and 60 sessions per month is more than enough for daily practice at home.',
    commentBn:
      'মাত্র ৫০ টাকার ডায়াগনোসিসে আমার ভুল উচ্চারণ সাথে সাথে ধরা পড়েছে, আর মাসে ৬০টি সেশন দিয়ে বাসায় নিয়মিত অনুশীলন করতে পারছি।',
    createdAt: '2026-12-10T14:30:00.000Z',
  },
  {
    id: 'rev-03',
    author: 'Dr. Mahmudul Hasan',
    authorBn: 'ডা. মাহমুদুল হাসান',
    role: 'therapist',
    rating: 5,
    commentEn:
      'Slow 0.6x mouth placement guidance combined with Bangla Conformer word checks bridges the clinical gap between weekly therapy visits.',
    commentBn:
      '০.৬× ধীরগতির মুখের অবস্থান গাইড এবং বাংলা স্পিচ যাচাই রোগীদের সাপ্তাহিক থেরাপি ভিজিটের মাঝের শূন্যতা পূরণ করে।',
    createdAt: '2026-12-12T09:15:00.000Z',
  },
];

export const INITIAL_APP_STATE: KothaBoliAppState = {
  version: 8,
  activePatientId: 'pat-karim',
  patients: SEED_PATIENTS,
  recordings: [SEED_ANALYSIS.recording],
  words: SEED_ANALYSIS.newWords,
  learnedRules: SEED_LEARNED_RULES,
  auth: {
    token: null,
    user: null,
  },
  diagnosis: DEFAULT_DIAGNOSIS_ENTITLEMENT,
  subscription: DEFAULT_SUBSCRIPTION_STATE,
  consumedSessionKeys: [],
  reviews: SEED_REVIEWS,
};
