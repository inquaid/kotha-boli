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
    id: 'sent-daily',
    text: 'আমি সকালে গরম ভাত আর ডাল খাই তারপর গ্লাসে পানি পান করে ওষুধ খাই',
  },
  {
    id: 'sent-family',
    text: 'বাবা বাজারে গিয়ে নতুন ফল কলম খাতা আর খাবার নিয়ে রিকশায় বাড়ি ফিরলেন',
  },
];

export const SAMPLE_SPEECH_PRESETS: SampleSpeechPreset[] = [
  {
    id: 'sample-15-words',
    labelBn: 'নমুনা: ১৫ শব্দের বাক্য (৫টি ভুল)',
    labelEn: 'Sample: 15-word voice (5 wrong)',
    mode: 'free',
    promptText: 'আমি সকালে গরম ভাত আর ডাল খাই তারপর গ্লাসে পরিষ্কার পানি পান করে ওষুধ খাই',
    spokenText: 'আমি সকালে গরম ধাত আর দাল খাই তারপর গিলাসে পরিষ্কার হানি পান করে ওসুদ খাই',
    intendedText: 'আমি সকালে গরম ভাত আর ডাল খাই তারপর গ্লাসে পরিষ্কার পানি পান করে ওষুধ খাই',
  },
  {
    id: 'sample-market',
    labelBn: 'নমুনা: বাজারের কথা (৪টি ভুল)',
    labelEn: 'Sample: Market speech (4 wrong)',
    mode: 'free',
    promptText: 'বাবা বাজার থেকে তাজা ফল কলম খাতা আর মিষ্টি খাবার নিয়ে বাড়ি এলেন',
    spokenText: 'বাবা বাজার থেকে তাজা পল কলম কাতা আর মিষ্টি কাবার নিয়ে বারি এলেন',
    intendedText: 'বাবা বাজার থেকে তাজা ফল কলম খাতা আর মিষ্টি খাবার নিয়ে বাড়ি এলেন',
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
  ধাত: 'ভাত',
  বাত: 'ভাত',
  দাল: 'ডাল',
  গিলাসে: 'গ্লাসে',
  হানি: 'পানি',
  ওসুদ: 'ওষুধ',
  পল: 'ফল',
  কাতা: 'খাতা',
  কাবার: 'খাবার',
  বারি: 'বাড়ি',
  কলোম: 'কলম',
};

const BANGLA_CONSONANTS = new Set(
  'কখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহড়ঢ়য়'.split('')
);

const BANGLA_VOWEL_SIGNS = ['ু', 'ো', 'া', 'ি', 'ে'] as const;

function splitWords(text: string): string[] {
  return text
    .replace(/[।,.!?]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function splitBanglaSyllables(word: string): string[] {
  const matches = word.match(
    /[\u0985-\u09B9\u09DC-\u09DF](?:\u09CD[\u0995-\u09B9\u09DC-\u09DF])*[\u09BE-\u09CC\u09D7\u0981-\u0983]*/g,
  );
  if (matches && matches.length > 0) return matches;
  return Array.from(word);
}

function firstConsonant(word: string): string {
  for (const ch of word) {
    if (BANGLA_CONSONANTS.has(ch)) return ch;
  }
  return splitBanglaSyllables(word)[0] ?? 'আ';
}

export function inferEasySounds(tokens: WordScanToken[]): string[] {
  const found = new Set<string>();
  for (const tok of tokens) {
    if (!tok.isWrong) {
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
  const sSyls = splitBanglaSyllables(spoken);
  const eSyls = splitBanglaSyllables(expected);
  const maxLen = Math.max(sSyls.length, eSyls.length);
  for (let i = 0; i < maxLen; i++) {
    const s = sSyls[i];
    const e = eSyls[i];
    if (s !== e && e) {
      return `${e} → ${s ?? '∅'}`;
    }
  }
  return `${expected} ≠ ${spoken}`;
}

function buildDynamicSyllables(
  expected: string,
  easySounds: string[],
  targetReps: number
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

  // Expand or trim to requested reps count (between 5 and 10)
  const count = Math.max(4, Math.min(10, targetReps));
  if (baseRungs.length >= count) {
    return [...baseRungs.slice(0, count - 1), expected];
  }

  const expanded: string[] = [];
  let idx = 0;
  while (expanded.length < count - 1) {
    expanded.push(baseRungs[idx % (baseRungs.length - 1)]!);
    idx++;
  }
  expanded.push(expected);
  return expanded;
}

export function makePracticeSteps(syllables: string[], targetWord: string): PracticeStepItem[] {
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
  easySounds: string[];
  learnedRules: TherapistAdjustmentRule[];
  confidence?: number;
}): MispronouncedWordItem {
  const { patientId, recordingId, spokenWord, expectedWord, easySounds, learnedRules } = params;

  // Check if therapist saved a learned override for this spoken word or error pattern
  const rawPattern = detectErrorPattern(spokenWord, expectedWord);
  const matchedRule =
    learnedRules.find(
      (r) =>
        (r.patientId === patientId || r.patientId === 'all') &&
        (r.spokenOverride === spokenWord || r.errorPattern === rawPattern || r.expectedOverride === expectedWord)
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

export function analyzeUtterance(params: {
  patientId: string;
  mode: SpeechInputMode;
  spokenText: string;
  promptText?: string;
  learnedRules: TherapistAdjustmentRule[];
}): { recording: SpeechRecordingSummary; newWords: MispronouncedWordItem[] } {
  const spokenWords = splitWords(params.spokenText);

  const expectedWords =
    params.mode === 'prompted' && params.promptText?.trim()
      ? splitWords(params.promptText)
      : spokenWords.map((w) => {
          const learned = params.learnedRules.find((r) => r.spokenOverride === w);
          if (learned) return learned.expectedOverride;
          return KNOWN_CORRECTIONS[w] ?? w;
        });

  const length = Math.max(spokenWords.length, expectedWords.length);
  const tokens: WordScanToken[] = [];

  for (let i = 0; i < length; i++) {
    const spoken = spokenWords[i] ?? '...';
    const expected = expectedWords[i] ?? spoken;
    const isWrong = spoken !== expected;
    tokens.push({
      index: i,
      spoken,
      expected,
      isWrong,
      errorPattern: isWrong ? detectErrorPattern(spoken, expected) : undefined,
    });
  }

  const easySounds = inferEasySounds(tokens);
  const recordingId = `rec-${Date.now()}`;
  const wrongTokens = tokens.filter((t) => t.isWrong && t.spoken !== '...');

  const newWords = wrongTokens.map((t) =>
    generateWordItem({
      patientId: params.patientId,
      recordingId,
      spokenWord: t.spoken,
      expectedWord: t.expected,
      easySounds,
      learnedRules: params.learnedRules,
    })
  );

  const recording: SpeechRecordingSummary = {
    id: recordingId,
    patientId: params.patientId,
    mode: params.mode,
    promptText: params.mode === 'prompted' ? params.promptText : undefined,
    spokenTranscript: spokenWords.join(' '),
    intendedTranscript: expectedWords.join(' '),
    totalWords: spokenWords.length,
    wrongCount: newWords.length,
    easySounds,
    tokens,
    createdAt: new Date().toISOString(),
  };

  return { recording, newWords };
}

export function recalibrateWordSession(
  word: MispronouncedWordItem,
  outcome: AttemptOutcome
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
      lastRecalibrationBn: `অসুবিধা নেই—AI সহজ "${nextPractices[idx]?.syllable}" অনুশীলন যোগ করে ধাপ পুনর্বিন্যাস করেছে।`,
      lastRecalibrationEn: `No rush—AI inserted an easier "${nextPractices[idx]?.syllable}" warmup and recalibrated upcoming steps.`,
      updatedAt: new Date().toISOString(),
    };
  }

  // outcome === 'comfortable'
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
    errorPattern: 'ভ → ধ',
    spokenOverride: 'ধাত',
    expectedOverride: 'ভাত',
    preferredSyllables: ['ভ', 'ভু', 'ভো', 'ভা', 'ভাত'],
    preferredReps: 5,
    note: 'Start with rounded ভু/ভো before final -ত closure',
    createdAt: '2026-12-10T10:00:00.000Z',
  },
];

const SEED_ANALYSIS = analyzeUtterance({
  patientId: 'pat-karim',
  mode: 'free',
  spokenText: SAMPLE_SPEECH_PRESETS[0]!.spokenText,
  learnedRules: SEED_LEARNED_RULES,
});

export const INITIAL_APP_STATE: KothaBoliAppState = {
  version: 4,
  activePatientId: 'pat-karim',
  patients: SEED_PATIENTS,
  recordings: [SEED_ANALYSIS.recording],
  words: SEED_ANALYSIS.newWords,
  learnedRules: SEED_LEARNED_RULES,
};
