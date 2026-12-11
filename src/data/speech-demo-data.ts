import type {
  AttemptOutcome,
  KothaBoliAppState,
  MispronouncedWordItem,
  PatientProfile,
  PracticeStepItem,
  SpeechInputMode,
  SpeechRecordingSummary,
  TherapistAdjustmentRule,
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

export const DEFAULT_PROMPT_SENTENCES: { id: string; text: string }[] = [
  {
    id: 'sent-short',
    text: 'আমি সকালে গরম ভাত খাই',
  },
  {
    id: 'sent-daily',
    text: 'আমি সকালে গরম ভাত আর ডাল খাই তারপর গ্লাসে পরিষ্কার পানি পান করে ওষুধ খাই',
  },
  {
    id: 'sent-family',
    text: 'বাবা বাজারে গিয়ে নতুন ফল কলম খাতা আর খাবার নিয়ে রিকশায় বাড়ি ফিরলেন',
  },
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
    id: 'sample-15-words',
    labelBn: 'নমুনা: ১৫ শব্দ (৫টি ভুল)',
    labelEn: 'Sample: 15 words (5 wrong)',
    mode: 'prompted',
    promptText: 'আমি সকালে গরম ভাত আর ডাল খাই তারপর গ্লাসে পরিষ্কার পানি পান করে ওষুধ খাই',
    spokenText: 'আমি সকালে গরম ধাত আর দাল খাই তারপর গিলাসে পরিষ্কার হানি পান করে ওসুদ খাই',
    intendedText: 'আমি সকালে গরম ভাত আর ডাল খাই তারপর গ্লাসে পরিষ্কার পানি পান করে ওষুধ খাই',
  },
  {
    id: 'sample-market',
    labelBn: 'নমুনা: বাজারের কথা (৪টি ভুল)',
    labelEn: 'Sample: Market speech (4 wrong)',
    mode: 'prompted',
    promptText: 'বাবা বাজারে গিয়ে নতুন ফল কলম খাতা আর খাবার নিয়ে রিকশায় বাড়ি ফিরলেন',
    spokenText: 'বাবা বাজারে গিয়ে নতুন পল কলম কাতা আর কাবার নিয়ে রিকশায় বারি ফিরলেন',
    intendedText: 'বাবা বাজারে গিয়ে নতুন ফল কলম খাতা আর খাবার নিয়ে রিকশায় বাড়ি ফিরলেন',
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

const BANGLA_CONSONANTS = new Set([
  'ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ', 'ছ', 'জ', 'ঝ', 'ট', 'ঠ', 'ড', 'ঢ', 'ণ',
  'ত', 'থ', 'দ', 'ধ', 'ন', 'প', 'ফ', 'ব', 'ভ', 'ম', 'য', 'র', 'ল', 'শ',
  'ষ', 'স', 'হ', 'ড়', 'ঢ়', 'য়',
]);

const BANGLA_VOWEL_SIGNS = ['ু', 'ো', 'া', 'ি', 'ে'];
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

function firstConsonant(word: string): string {
  const clean = normalizeBanglaWord(word);
  for (const ch of clean) {
    if (BANGLA_CONSONANTS.has(ch)) return ch;
  }
  return splitBanglaSyllables(clean)[0] ?? 'আ';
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
    return ['মা', 'মু', 'মো'];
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

function buildDynamicSyllables(
  expected: string,
  easySounds: string[],
  targetReps: number,
): string[] {
  const c = firstConsonant(expected);
  const preferredVowels = BANGLA_VOWEL_SIGNS.filter((v) =>
    easySounds.some((s) => s.includes(v)),
  );
  const vowels = preferredVowels.length > 0 ? preferredVowels : ['ু', 'ো', 'া'];

  const baseRungs: string[] = [c];
  for (const v of vowels.slice(0, 3)) {
    baseRungs.push(`${c}${v}`);
  }
  if (!baseRungs.includes(`${c}া`)) {
    baseRungs.push(`${c}া`);
  }
  const syls = splitBanglaSyllables(expected);
  if (syls.length >= 2) {
    const mid = syls.slice(0, syls.length - 1).join('');
    if (mid && !baseRungs.includes(mid)) baseRungs.push(mid);
  }
  baseRungs.push(expected);

  const count = Math.max(5, Math.min(10, targetReps));
  if (baseRungs.length >= count) {
    return [...baseRungs.slice(0, count - 1), expected];
  }

  const expanded: string[] = [];
  let idx = 0;
  while (expanded.length < count - 1) {
    expanded.push(baseRungs[idx % (baseRungs.length - 1)]!);
    idx += 1;
  }
  expanded.push(expected);
  return expanded;
}

export function makePracticeSteps(
  syllables: string[],
  targetWord: string,
): PracticeStepItem[] {
  return syllables.map((syl, idx) => {
    const isFinal = syl === targetWord && idx === syllables.length - 1;
    return {
      id: `step-${idx}-${syl}`,
      syllable: syl,
      cueBn: isFinal
        ? `পুরো শব্দটি স্পষ্টভাবে বলুন: "${syl}"`
        : `সহজ ধ্বনি থেকে শুরু করুন: "${syl}"`,
      cueEn: isFinal
        ? `Speak the complete word clearly: "${syl}"`
        : `Start comfortably from this syllable: "${syl}"`,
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
  const reps = matchedRule?.preferredReps ?? (finalExpected.length >= 4 ? 7 : 5);
  const syllables =
    matchedRule && matchedRule.preferredSyllables.length > 0
      ? matchedRule.preferredSyllables
      : buildDynamicSyllables(finalExpected, easySounds, reps);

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
    repsTarget: syllables.length,
    repsCompleted: 0,
    mastered: false,
    therapistAdjusted: Boolean(matchedRule),
    practices: makePracticeSteps(syllables, finalExpected),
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
  learnedRules: TherapistAdjustmentRule[];
}): { recording: SpeechRecordingSummary; newWords: MispronouncedWordItem[] } {
  const recordingId = `rec-${Date.now()}`;
  const wrongTokens = params.tokens.filter(
    (t) => t.status === 'substituted' || t.status === 'omitted',
  );

  const newWords = wrongTokens.map((t) =>
    generateWordItem({
      patientId: params.patientId,
      recordingId,
      spokenWord: t.spoken,
      expectedWord: t.expected,
      mismatchType: t.status === 'omitted' ? 'omitted' : 'substituted',
      easySounds: params.easySounds,
      learnedRules: params.learnedRules,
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
      lastRecalibrationBn: `অভিনন্দন! "${word.expectedWord}" শব্দটি সফলভাবে আয়ত্ত হয়েছে।`,
      lastRecalibrationEn: `Mastered! "${word.expectedWord}" pronounced clearly.`,
      updatedAt: new Date().toISOString(),
    };
  }

  if (outcome === 'struggling') {
    const current = nextPractices[idx];
    if (current) {
      current.status = 'recalibrated';
      const comfortAnchor = firstConsonant(word.expectedWord);
      const warmupSyllable = `${comfortAnchor}ু`;
      const inserted: PracticeStepItem = {
        id: `recal-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        syllable: current.syllable === warmupSyllable ? comfortAnchor : warmupSyllable,
        cueBn: `সহজ বিরতি: আগে "${current.syllable === warmupSyllable ? comfortAnchor : warmupSyllable}" হালকাভাবে বলুন`,
        cueEn: `Comfort warmup: ease into "${current.syllable === warmupSyllable ? comfortAnchor : warmupSyllable}" first`,
        audioSrc: STATIC_AUDIO_BY_TEXT[warmupSyllable],
        status: 'current',
      };
      nextPractices.splice(idx + 1, 0, inserted);
      idx = idx + 1;
    }
    return {
      ...word,
      practices: nextPractices,
      currentStepIndex: idx,
      repsTarget: nextPractices.length,
      repsCompleted: word.repsCompleted + 1,
      lastRecalibrationBn: `অসুবিধা নেই: এআই সহজ "${nextPractices[idx]?.syllable}" অনুশীলন যোগ করে ধাপ পুনর্বিন্যাস করেছে।`,
      lastRecalibrationEn: `No rush: AI inserted an easier "${nextPractices[idx]?.syllable}" warmup and recalibrated upcoming steps.`,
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
      lastRecalibrationBn: `চমৎকার! "${word.expectedWord}" সব ধাপ শেষ করে আয়ত্ত হয়েছে।`,
      lastRecalibrationEn: `Great! Completed all adaptive steps and mastered "${word.expectedWord}".`,
      updatedAt: new Date().toISOString(),
    };
  }

  nextPractices[nextIdx]!.status = 'current';
  return {
    ...word,
    practices: nextPractices,
    currentStepIndex: nextIdx,
    repsCompleted: word.repsCompleted + 1,
    lastRecalibrationBn: `সুন্দর হয়েছে! পরবর্তী ধাপ "${nextPractices[nextIdx]!.syllable}"-এ এগিয়ে নেওয়া হলো।`,
    lastRecalibrationEn: `Comfortable! AI advanced the session to "${nextPractices[nextIdx]!.syllable}".`,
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

const SEED_LEARNED_RULES: TherapistAdjustmentRule[] = [
  {
    id: 'rule-seed-1',
    patientId: 'pat-karim',
    errorPattern: 'ভা → হা',
    spokenOverride: 'হাত',
    expectedOverride: 'ভাত',
    preferredSyllables: ['ভ', 'ভু', 'ভো', 'ভা', 'ভাত'],
    preferredReps: 5,
    note: 'Start with rounded ভু/ভো before final -ত closure',
    createdAt: '2026-12-10T10:00:00.000Z',
  },
];

const SEED_ANALYSIS = analyzeUtterance({
  patientId: 'pat-karim',
  mode: 'prompted',
  spokenText: SAMPLE_SPEECH_PRESETS[0]!.spokenText,
  promptText: SAMPLE_SPEECH_PRESETS[0]!.promptText,
  learnedRules: SEED_LEARNED_RULES,
});

export const INITIAL_APP_STATE: KothaBoliAppState = {
  version: 5,
  activePatientId: 'pat-karim',
  patients: SEED_PATIENTS,
  recordings: [SEED_ANALYSIS.recording],
  words: SEED_ANALYSIS.newWords,
  learnedRules: SEED_LEARNED_RULES,
};
