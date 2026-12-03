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
      'প্রথম ধ্বনি: "ভ..." দিয়ে শুরু হয়।',
      'কণ্ঠ ধাপ: শুরুতে "ফো · ফু" বলুন, সহজ হলে "ভো · ভা" থেকে "ভাত"।',
    ],
    hintsEn: [
      'Meaning clue: Staple cooked white grain served on a plate every day.',
      'First sound: Starts with "Bh..." (ভ).',
      'Voice ladder: Start with easy "ফো · ফু", move to "ভো · ভা", then "ভাত".',
    ],
    ladder: [
      {
        level: 1,
        badgeBn: 'ধাপ ১',
        badgeEn: 'Level 1',
        syllableBn: 'ফো · ফু',
        cueBn: 'ঠোঁট হালকা ছুঁয়ে বাতাস ছাড়ুন: ফো, ফু',
        cueEn: 'Touch lips lightly and release breath: Fo, Fu',
        audioSrc: '/audio/bn/ladder-fo-fu.mp3',
      },
      {
        level: 2,
        badgeBn: 'ধাপ ২',
        badgeEn: 'Level 2',
        syllableBn: 'ভো · ভা',
        cueBn: 'একইভাবে ঠোঁট থেকে আওয়াজ আনুন: ভো, ভা',
        cueEn: 'Add gentle voicing from the same lip shape: Bho, Bha',
        audioSrc: '/audio/bn/ladder-bho-bha.mp3',
      },
      {
        level: 3,
        badgeBn: 'চূড়ান্ত',
        badgeEn: 'Final',
        syllableBn: 'ভাত',
        cueBn: 'এবার "ভা" শেষে "-ত" জুড়ে বলুন: ভাত',
        cueEn: 'Attach the ending stop onto "Bha": Bhat',
        audioSrc: '/audio/bn/word-bhat.mp3',
      },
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
      'প্রথম ধ্বনি: "প..." বা আঞ্চলিকভাবে "জ..." বা "হ..."।',
      'কণ্ঠ ধাপ: সহজ "পো · পু" থেকে "পা", তারপর "পানি"।',
    ],
    hintsEn: [
      'Meaning clue: Clear drink poured into a glass when thirsty.',
      'First sound: "P..." (or regional "J..." / "H...").',
      'Voice ladder: Build from "পো · পু" to "পা", then "পানি".',
    ],
    ladder: [
      {
        level: 1,
        badgeBn: 'ধাপ ১',
        badgeEn: 'Level 1',
        syllableBn: 'পো · পু',
        cueBn: 'দুই ঠোঁট মিলিয়ে বাতাস ছাড়ুন: পো, পু',
        cueEn: 'Seal lips gently and release: Po, Pu',
        audioSrc: '/audio/bn/ladder-po-pu.mp3',
      },
      {
        level: 2,
        badgeBn: 'ধাপ ২',
        badgeEn: 'Level 2',
        syllableBn: 'পা · পা-নি',
        cueBn: 'দুই অংশ ভাগ করে বলুন: পা, পা-নি',
        cueEn: 'Link the open syllable smoothly: Pa, Pa-ni',
        audioSrc: '/audio/bn/ladder-pa.mp3',
      },
      {
        level: 3,
        badgeBn: 'চূড়ান্ত',
        badgeEn: 'Final',
        syllableBn: 'পানি',
        cueBn: 'পুরো শব্দ: পানি (জল বা হানি গ্রহণযোগ্য)',
        cueEn: 'Full target: Pani (Jol or Hani accepted)',
        audioSrc: '/audio/bn/word-pani.mp3',
      },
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
      'প্রথম ধ্বনি: "ও..." দিয়ে শুরু হয়।',
      'কণ্ঠ ধাপ: সহজ "ও · ওশু" থেকে পুরো শব্দ "ওষুধ"।',
    ],
    hintsEn: [
      'Meaning clue: Daily pills or syrup prescribed by the doctor.',
      'First sound: Starts with "O..." (ও).',
      'Voice ladder: Ease in with "ও · ওশু", then complete "ওষুধ".',
    ],
    ladder: [
      {
        level: 1,
        badgeBn: 'ধাপ ১',
        badgeEn: 'Level 1',
        syllableBn: 'ও · ওশু',
        cueBn: 'গোল ঠোঁটে স্বর শুরু করুন: ও, ওশু',
        cueEn: 'Start with rounded open vowel: O, Oshu',
        audioSrc: '/audio/bn/ladder-oshudh-o.mp3',
      },
      {
        level: 2,
        badgeBn: 'ধাপ ২',
        badgeEn: 'Level 2',
        syllableBn: 'ওশু · ধ',
        cueBn: 'দুই অংশ মিলিয়ে বলুন: ওশু, ধ',
        cueEn: 'Blend the two parts together: Oshu-dh',
        audioSrc: '/audio/bn/ladder-oshudh-mid.mp3',
      },
      {
        level: 3,
        badgeBn: 'চূড়ান্ত',
        badgeEn: 'Final',
        syllableBn: 'ওষুধ',
        cueBn: 'পুরো শব্দ বলুন: ওষুধ',
        cueEn: 'Full target word: Oshudh',
        audioSrc: '/audio/bn/word-oshudh.mp3',
      },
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
      'প্রথম ধ্বনি: "রি..." দিয়ে শুরু হয়।',
      'কণ্ঠ ধাপ: "রি · রিক" থেকে দুই অংশ "রিকশা"।',
    ],
    hintsEn: [
      'Meaning clue: Three-wheeled cycle transport seen on every street.',
      'First sound: Starts with "Ri..." (রি).',
      'Voice ladder: Step from "রি · রিক" to "রিকশা".',
    ],
    ladder: [
      {
        level: 1,
        badgeBn: 'ধাপ ১',
        badgeEn: 'Level 1',
        syllableBn: 'রি · রিক',
        cueBn: 'জিহ্বা আলতো ছুঁয়ে বলুন: রি, রিক',
        cueEn: 'Tap tongue tip lightly: Ri, Rik',
        audioSrc: '/audio/bn/ladder-rick-ri.mp3',
      },
      {
        level: 2,
        badgeBn: 'ধাপ ২',
        badgeEn: 'Level 2',
        syllableBn: 'রিক · শা',
        cueBn: 'দুই অংশ জুড়ে বলুন: রিক, শা',
        cueEn: 'Join both syllables cleanly: Rik, Sha',
        audioSrc: '/audio/bn/ladder-rick-mid.mp3',
      },
      {
        level: 3,
        badgeBn: 'চূড়ান্ত',
        badgeEn: 'Final',
        syllableBn: 'রিকশা',
        cueBn: 'পুরো শব্দ বলুন: রিকশা',
        cueEn: 'Full target word: Rickshaw',
        audioSrc: '/audio/bn/word-rickshaw.mp3',
      },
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
    ladder: [
      {
        level: 1,
        badgeBn: 'ধাপ ১',
        badgeEn: 'Level 1',
        syllableBn: 'খো · খু',
        cueBn: 'গলার পেছন থেকে বাতাস ছেড়ে: খো, খু',
        cueEn: 'Release back-tongue airflow: Kho, Khu',
        audioSrc: '/audio/bn/ladder-kho-khu.mp3',
      },
      {
        level: 2,
        badgeBn: 'ধাপ ২',
        badgeEn: 'Level 2',
        syllableBn: 'খা · খবর',
        cueBn: 'স্পষ্ট বাতাস রেখে বলুন: খা, খবর',
        cueEn: 'Keep the breath burst into the word: Kha, Khobor',
        audioSrc: '/audio/bn/ladder-kha.mp3',
      },
      {
        level: 3,
        badgeBn: 'চূড়ান্ত',
        badgeEn: 'Final',
        syllableBn: 'কলম · খবর',
        cueBn: 'দুই শব্দের পার্থক্য বলুন: কলম, খবর',
        cueEn: 'Contrast both targets: Kolom, Khobor',
        audioSrc: '/audio/bn/stop-k-kh.mp3',
      },
    ],
  },
  {
    id: 'stop-p-ph',
    pairBn: ['প', 'ফ'],
    pairLabelEn: 'Bilabial Stop Contrast (p vs ph)',
    sampleWordsBn: ['পাতা', 'ফল'],
    audioSrc: '/audio/bn/stop-p-ph.mp3',
    dialectNoteBn: 'সিলেটি ও চট্টগ্রামী ধারায় প থেকে ফ ধ্বনিগত মিল থেরাপিস্টের নিয়মে অনুমোদিত।',
    dialectNoteEn: 'Accounts for প to ফ shift in Sylheti and Chatgaiya dialect settings.',
    targetVotRangeMs: [22, 58],
    ladder: [
      {
        level: 1,
        badgeBn: 'ধাপ ১',
        badgeEn: 'Level 1',
        syllableBn: 'ফো · ফু',
        cueBn: 'হাতের উল্টো পিঠে বাতাস অনুভব করুন: ফো, ফু',
        cueEn: 'Feel gentle breath on back of hand: Fo, Fu',
        audioSrc: '/audio/bn/ladder-fo-fu.mp3',
      },
      {
        level: 2,
        badgeBn: 'ধাপ ২',
        badgeEn: 'Level 2',
        syllableBn: 'ফা · ফল',
        cueBn: 'হালকা বাতাস দিয়ে শব্দ বলুন: ফা, ফল',
        cueEn: 'Carry breath burst into the word: Fa, Fol',
        audioSrc: '/audio/bn/ladder-fo-burst.mp3',
      },
      {
        level: 3,
        badgeBn: 'চূড়ান্ত',
        badgeEn: 'Final',
        syllableBn: 'পাতা · ফল',
        cueBn: 'জোড়া উচ্চারণ করুন: পাতা, ফল',
        cueEn: 'Contrast the pair: Pata, Fol',
        audioSrc: '/audio/bn/stop-p-ph.mp3',
      },
    ],
  },
];

export const VOWEL_DRILL: VowelDrillItem = {
  id: 'vowel-aa',
  vowelBn: 'আ',
  instructionBn: 'এক নিঃশ্বাসে শান্তভাবে ৫ সেকেন্ড ধরে বলুন: "আ..."',
  instructionEn: 'Hold a steady, comfortable "Aaa..." on one breath for 5 seconds.',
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

  const isPani = promptId === 'word-pani';
  const isVelar = promptId === 'stop-k-kh';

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
        recommendedLevel: 3,
        trackNote: 'Track 1 soft CTC match 0.94 · Track 2 raw 80Hz HPF CPP nominal',
        praiseBn: 'খুব স্পষ্ট বলেছেন! চূড়ান্ত ধাপটি সুন্দরভাবে সম্পন্ন হয়েছে।',
        praiseEn: 'Clear onset and full target match. Final level complete.',
      };
    case 'weak-airflow':
      return {
        promptId,
        targetWord,
        matchedForm: isPani ? 'অ...' : isVelar ? 'ক...' : 'বাত',
        onsetLatencyMs: 3240,
        pauseRatio: 0.28,
        speechRateSps: 2.0,
        cppDb: 11.4,
        votMs: 14,
        recommendedLevel: 1,
        trackNote: 'Track 1 onset airflow gap · Track 2 low burst (14 ms) · Routed to Level 1',
        praiseBn: isPani
          ? 'শুরুতে ঠোঁটের বাতাস কম ছিল। চলুন সহজ "পো · পু" ধাপ দিয়ে শুরু করি।'
          : isVelar
            ? 'বাতাসের চাপ কম ছিল। চলুন সহজ "খো · খু" ধাপ থেকে শুরু করি।'
            : 'শুরুতে ঠোঁটের বাতাস কম ছিল। চলুন সহজ "ফো · ফু" ধাপ দিয়ে শুরু করি।',
        praiseEn: isPani
          ? 'Weak lip burst at onset. Stepped down to Level 1 (পো · পু).'
          : isVelar
            ? 'Low aspiration burst. Stepped down to Level 1 (খো · খু).'
            : 'Weak lip airflow at onset. Stepped down to Level 1 (ফো · ফু).',
      };
    case 'dropped-ending':
      return {
        promptId,
        targetWord,
        matchedForm: isPani ? 'পা' : isVelar ? 'খ' : 'ভা',
        onsetLatencyMs: 2620,
        pauseRatio: 0.22,
        speechRateSps: 2.3,
        cppDb: 13.4,
        votMs: 36,
        recommendedLevel: 2,
        trackNote: 'Track 1 CV onset hit · missing final stop · Routed to Level 2',
        praiseBn: isPani
          ? 'শুরুটা দারুণ হয়েছে! এখন "পা · পা-নি" ধাপ থেকে শেষ অংশ জুড়ে দিন।'
          : isVelar
            ? 'বাতাস ঠিক আছে! এখন "খা · খবর" ধাপে শব্দটি জুড়ুন।'
            : 'শুরুটা দারুণ হয়েছে! এখন "ভো · ভা" ধাপ থেকে শেষ "-ত" জুড়ে দিন।',
        praiseEn: isPani
          ? 'Strong opening syllable. Stepped to Level 2 (পা · পা-নি) to attach the ending.'
          : isVelar
            ? 'Burst is clear. Stepped to Level 2 (খা · খবর).'
            : 'Strong opening syllable. Stepped to Level 2 (ভো · ভা) before adding "-ত".',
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
        recommendedLevel: 3,
        trackNote: '8 to 10s onset window preserved hesitant start · soft CTC aligned',
        praiseBn: 'চমৎকার চেষ্টা! সময় নিয়ে হলেও আপনি সঠিক শব্দটি বলেছেন।',
        praiseEn: 'Strong effort! The 8 to 10s window captured your full word cleanly.',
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
        recommendedLevel: 3,
        trackNote: `Accepted regional candidate "${dialectWord}" via ${dialect} dialect lexicon`,
        praiseBn: `দারুণ! আপনার আঞ্চলিক শব্দ "${dialectWord}" সঠিকভাবে গৃহীত হয়েছে।`,
        praiseEn: `Well spoken! Regional variant "${dialectWord}" accepted by dialect rules.`,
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
        recommendedLevel: 1,
        trackNote: 'Track 1 DeepFilterNet denoised speech · Track 2 raw CPP noted room fan',
        praiseBn: 'ভালো হয়েছে! মাইক্রোফোনের কাছে সহজ ধাপ থেকে বললে আরও পরিষ্কার হবে।',
        praiseEn: 'Nice attempt! Practice close to the mic from Level 1 when fan noise is high.',
      };
    case 'silent':
      return {
        promptId,
        targetWord,
        matchedForm: '-',
        onsetLatencyMs: 9800,
        pauseRatio: 0.92,
        speechRateSps: 0.0,
        cppDb: 4.1,
        votMs: null,
        recommendedLevel: 1,
        trackNote: 'silero-vad detected no speech onset within 10s window',
        praiseBn: 'কোনো চিন্তা নেই। ধাপ ১ শুনে সহজ অংশ থেকে একসাথে বলুন।',
        praiseEn: 'No pressure. Play Level 1 and repeat the easy syllable whenever ready.',
      };
  }
}
