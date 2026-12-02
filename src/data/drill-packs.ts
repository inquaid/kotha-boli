import type {
  AttemptSimulation,
  ClarityDrillItem,
  DialectId,
  SimulatedAcousticFeedback,
  VowelDrillItem,
  WordDrillItem,
} from '@/types/kotha-boli';

export const WORD_DRILLS: WordDrillItem[] = [
  {
    id: 'word-bhat',
    wordBn: 'ভাত',
    translit: 'Bhat',
    wordEn: 'Cooked Rice',
    acceptedSynonyms: ['ভাত', 'অন্ন'],
    iconId: 'rice',
    audioSrc: '/audio/bn/word-bhat.mp3',
    hintsBn: [
      'অর্থের ইঙ্গিত: দুপুর ও রাতে আমরা থালায় যে সাদা খাবার খাই।',
      'প্রথম ধ্বনি: “ভ…” দিয়ে শুরু হয়।',
      'পুরো শব্দ: “ভাত” — ধীরে বলুন, ভাত।',
    ],
    hintsEn: [
      'Meaning clue: Staple cooked white grain served on a plate every day.',
      'First sound: Starts with “Bh…” (ভ).',
      'Full cue: “Bhat” (ভাত) — repeat gently.',
    ],
  },
  {
    id: 'word-pani',
    wordBn: 'পানি',
    translit: 'Pani / Jol / Hani',
    wordEn: 'Drinking Water',
    acceptedSynonyms: ['পানি', 'জল', 'হানি'],
    iconId: 'water',
    audioSrc: '/audio/bn/word-pani.mp3',
    hintsBn: [
      'অর্থের ইঙ্গিত: তৃষ্ণা পেলে গ্লাসে করে যেটা পান করি।',
      'প্রথম ধ্বনি: “প…” বা আঞ্চলিকভাবে “জ…” / “হ…”।',
      'পুরো শব্দ: “পানি” (অথবা জল / হানি — সবই গ্রহণযোগ্য)।',
    ],
    hintsEn: [
      'Meaning clue: Clear drink poured into a glass when thirsty.',
      'First sound: “P…” (or regional “J…” / “H…”).',
      'Full cue: “Pani” — regional forms জল and হানি are accepted.',
    ],
  },
  {
    id: 'word-oshudh',
    wordBn: 'ওষুধ',
    translit: 'Oshudh',
    wordEn: 'Medicine',
    acceptedSynonyms: ['ওষুধ', 'দাওয়াই', 'ট্যাবলেট'],
    iconId: 'medicine',
    audioSrc: '/audio/bn/word-oshudh.mp3',
    hintsBn: [
      'অর্থের ইঙ্গিত: সুস্থ থাকার জন্য ডাক্তারের দেওয়া বড়ি বা সিরাপ।',
      'প্রথম ধ্বনি: “ও…” দিয়ে শুরু হয়।',
      'পুরো শব্দ: “ওষুধ” — ধীরে বলুন, ওষুধ।',
    ],
    hintsEn: [
      'Meaning clue: Daily pills or syrup prescribed by the doctor.',
      'First sound: Starts with “O…” (ও).',
      'Full cue: “Oshudh” (ওষুধ).',
    ],
  },
  {
    id: 'word-rickshaw',
    wordBn: 'রিকশা',
    translit: 'Rickshaw',
    wordEn: 'Rickshaw',
    acceptedSynonyms: ['রিকশা', 'রিক্সা'],
    iconId: 'rickshaw',
    audioSrc: '/audio/bn/word-rickshaw.mp3',
    hintsBn: [
      'অর্থের ইঙ্গিত: পাড়ার রাস্তায় তিন চাকার পরিচিত বাহন।',
      'প্রথম ধ্বনি: “রি…” দিয়ে শুরু হয়।',
      'পুরো শব্দ: “রিকশা” — ধীরে বলুন, রিকশা।',
    ],
    hintsEn: [
      'Meaning clue: Three-wheeled cycle transport seen on every street.',
      'First sound: Starts with “Ri…” (রি).',
      'Full cue: “Rickshaw” (রিকশা).',
    ],
  },
];

export const CLARITY_DRILLS: ClarityDrillItem[] = [
  {
    id: 'stop-k-kh',
    pairBn: ['ক', 'খ'],
    pairLabelEn: 'Velar Stop Contrast (k vs kh)',
    sampleWordsBn: ['কলম', 'খবর'],
    audioSrc: '/audio/bn/stop-k-kh.mp3',
    dialectNoteBn: 'প্রমিত বাংলায় খ-তে বাতাসের জোর বেশি; সিলেটিতে মৃদু বাতাসও গ্রহণযোগ্য।',
    dialectNoteEn: 'Measures aspiration burst gap (VOT); Sylheti deaspiration tolerances apply.',
    targetVotRangeMs: [28, 68],
  },
  {
    id: 'stop-p-ph',
    pairBn: ['প', 'ফ'],
    pairLabelEn: 'Bilabial Stop Contrast (p vs ph)',
    sampleWordsBn: ['পাতা', 'ফল'],
    audioSrc: '/audio/bn/stop-p-ph.mp3',
    dialectNoteBn: 'সিলেটি ও চট্টগ্রামী ধারায় প → ফ ধ্বনিগত মিল থেরাপিস্টের নিয়মে অনুমোদিত।',
    dialectNoteEn: 'Accounted for প to ফ shift in Sylheti and Chatgaiya dialect settings.',
    targetVotRangeMs: [22, 58],
  },
];

export const VOWEL_DRILL: VowelDrillItem = {
  id: 'vowel-aa',
  vowelBn: 'আ—',
  instructionBn: 'এক নিঃশ্বাসে শান্তভাবে ৫ সেকেন্ড ধরে বলুন: “আ…”',
  instructionEn: 'Hold a steady, comfortable “Aaa…” on one breath for 5 seconds.',
  targetSeconds: 5,
  audioSrc: '/audio/bn/vowel-aa.mp3',
};

export function simulateAcousticFeedback(
  promptId: string,
  targetWord: string,
  dialect: DialectId,
  simulation: AttemptSimulation
): SimulatedAcousticFeedback {
  const dialectWord =
    targetWord === 'পানি' && dialect === 'sylheti'
      ? 'হানি'
      : targetWord === 'পানি'
        ? 'জল'
        : targetWord;

  switch (simulation) {
    case 'clear':
      return {
        promptId,
        targetWord,
        matchedForm: targetWord,
        onsetLatencyMs: 2150,
        pauseRatio: 0.14,
        speechRateSps: 2.8,
        cppDb: 14.6,
        votMs: promptId.startsWith('stop') ? 54 : null,
        trackNote: 'Track 1 soft CTC match 0.94 · Track 2 raw 80Hz HPF CPP nominal',
        praiseBn: 'খুব স্পষ্ট বলেছেন! প্রথম সপ্তাহের চেয়ে দ্রুত শুরু করতে পেরেছেন।',
        praiseEn: 'Very clear onset! Faster word retrieval than your Week-1 baseline.',
      };
    case 'hesitant':
      return {
        promptId,
        targetWord,
        matchedForm: targetWord,
        onsetLatencyMs: 7420,
        pauseRatio: 0.34,
        speechRateSps: 1.9,
        cppDb: 13.1,
        votMs: promptId.startsWith('stop') ? 46 : null,
        trackNote: '8–10s onset window preserved hesitant start · soft-window CTC aligned',
        praiseBn: 'চমৎকার চেষ্টা! সময় নিয়ে হলেও আপনি সঠিক শব্দটি বলেছেন।',
        praiseEn: 'Strong effort! The 8–10s window captured your full target word cleanly.',
      };
    case 'dialect':
      return {
        promptId,
        targetWord,
        matchedForm: dialectWord,
        onsetLatencyMs: 2900,
        pauseRatio: 0.18,
        speechRateSps: 2.6,
        cppDb: 14.1,
        votMs: promptId.startsWith('stop') ? 39 : null,
        trackNote: `Accepted regional candidate "${dialectWord}" via ${dialect} dialect lexicon`,
        praiseBn: `দারুণ! আপনার আঞ্চলিক শব্দ “${dialectWord}” সঠিকভাবে গৃহীত হয়েছে।`,
        praiseEn: `Well spoken! Regional variant “${dialectWord}” was accepted by dialect rules.`,
      };
    case 'low-volume':
      return {
        promptId,
        targetWord,
        matchedForm: targetWord,
        onsetLatencyMs: 3800,
        pauseRatio: 0.25,
        speechRateSps: 2.2,
        cppDb: 9.8,
        votMs: promptId.startsWith('stop') ? 31 : null,
        trackNote: 'Track 1 DeepFilterNet denoised speech · Track 2 raw CPP flagged mild room fan',
        praiseBn: 'ভালো হয়েছে! পরের বার মাইক্রোফোনের আরেকটু কাছে থেকে চেষ্টা করলে আরও ভালো শোনা যাবে।',
        praiseEn: 'Nice attempt! Keep practicing steadily—room noise slightly softened raw CPP.',
      };
    case 'silent':
      return {
        promptId,
        targetWord,
        matchedForm: '—',
        onsetLatencyMs: 9800,
        pauseRatio: 0.92,
        speechRateSps: 0.0,
        cppDb: 4.1,
        votMs: null,
        trackNote: 'silero-vad detected no speech onset within 10s window',
        praiseBn: 'কোনো চিন্তা নেই। চাইলে পরের সহজ সহায়তা বা পুনরাবৃত্তি শুনে একসাথে বলুন।',
        praiseEn: 'No pressure—use the spoken cue to repeat gently whenever ready.',
      };
  }
}
