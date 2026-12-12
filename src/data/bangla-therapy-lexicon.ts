import type {
  ArticulationRigId,
  PhonationType,
  PracticeStepItem,
} from '@/types/kotha-boli';

export interface WordClinicalProfile {
  articulationRig: ArticulationRigId;
  phonation: PhonationType;
  articulationLabelBn: string;
  articulationLabelEn: string;
  placementCueBn: string;
  placementCueEn: string;
  carrierPhrase: string;
  leadConsonant: string;
  steps: PracticeStepItem[];
}

export const RIG_PROFILES: Record<
  ArticulationRigId,
  {
    labelBn: string;
    labelEn: string;
    cueBn: string;
    cueEn: string;
  }
> = {
  bilabial_oral: {
    labelBn: 'দুই ঠোঁট বন্ধ ও ছাড়া',
    labelEn: 'Bilabial lip closure',
    cueBn: 'দুই ঠোঁট একসাথে হালকা চেপে ধরে বাড়তি শ্বাস ছাড়াই পরিষ্কারভাবে খুলে বলুন।',
    cueEn: 'Press both lips gently together, then release crisply without a breath puff.',
  },
  bilabial_aspirated: {
    labelBn: 'দুই ঠোঁট + উষ্ণ শ্বাস',
    labelEn: 'Bilabial with breath release',
    cueBn: 'দুই ঠোঁট একসাথে বন্ধ করে খোলার সাথে সাথে হালকা উষ্ণ বাতাস বের করুন।',
    cueEn: 'Close both lips, then release with a clear warm puff of breath.',
  },
  bilabial_nasal: {
    labelBn: 'দুই ঠোঁট + নাকের অনুরণন',
    labelEn: 'Bilabial nasal hum',
    cueBn: 'দুই ঠোঁট বন্ধ রেখে নাক দিয়ে হালকা গুনগুন শব্দ তুলে বলুন।',
    cueEn: 'Keep both lips closed and let a soft hum resonate through the nose.',
  },
  dental_oral: {
    labelBn: 'জিভের ডগা + উপরের দাঁত',
    labelEn: 'Dental tongue-to-teeth',
    cueBn: 'জিভের ডগা উপরের সামনের দাঁতের ভেতরের দিকে ছুঁয়ে বাড়তি শ্বাস ছাড়াই ছাড়ুন।',
    cueEn: 'Touch the tongue tip lightly behind the upper front teeth, then release cleanly.',
  },
  dental_aspirated: {
    labelBn: 'দাঁতে জিভ + উষ্ণ শ্বাস',
    labelEn: 'Dental with breath release',
    cueBn: 'জিভের ডগা উপরের দাঁতের পেছনে লাগিয়ে শ্বাসের ঝাপটা সহ ছাড়ুন।',
    cueEn: 'Place tongue tip behind upper teeth and release with an audible breath.',
  },
  alveolar_liquid: {
    labelBn: 'জিভের ডগা + দাঁতের মাড়ি',
    labelEn: 'Alveolar ridge tap',
    cueBn: 'জিভের ডগা উপরের দাঁতের ঠিক পেছনের উঁচু মাড়িতে ছুঁয়ে মসৃণভাবে বলুন।',
    cueEn: 'Tap the tongue tip against the gum ridge right behind the upper teeth.',
  },
  alveolar_nasal: {
    labelBn: 'মাড়িতে জিভ + নাকের ধ্বনি',
    labelEn: 'Alveolar nasal resonance',
    cueBn: 'জিভের ডগা উপরের মাড়িতে লাগিয়ে নাক দিয়ে মসৃণ ধ্বনি বের করুন।',
    cueEn: 'Touch the alveolar ridge with the tongue tip while humming through the nose.',
  },
  alveolar_fricative: {
    labelBn: 'দাঁতের মাড়ি + মসৃণ শিস প্রবাহ',
    labelEn: 'Sibilant fricative airflow',
    cueBn: 'জিভের সামনের অংশ দাঁতের মাড়ির কাছে সরু ফাঁক রেখে টানা মসৃণ বাতাস বের করুন।',
    cueEn: 'Hold the tongue close to the upper ridge with a narrow groove for steady airflow.',
  },
  retroflex_oral: {
    labelBn: 'জিভ উল্টে শক্ত তালুতে',
    labelEn: 'Retroflex curled tongue (unaspirated)',
    cueBn: 'জিভের ডগা একটু পেছনে বাঁকিয়ে শক্ত তালুতে ছুঁয়ে শ্বাস ছাড়াই স্পষ্ট করে ছাড়ুন।',
    cueEn: 'Curl the tongue tip slightly back to touch the hard palate, then release cleanly.',
  },
  retroflex_aspirated: {
    labelBn: 'উল্টো জিভ + উষ্ণ শ্বাস',
    labelEn: 'Retroflex curled tongue + breath',
    cueBn: 'জিভের ডগা পেছনে বাঁকিয়ে শক্ত তালুতে ছুঁয়ে উষ্ণ শ্বাসের ঝাপটা সহ ছাড়ুন।',
    cueEn: 'Curl the tongue tip back to the hard palate and release with a warm breath puff.',
  },
  velar_oral: {
    labelBn: 'জিভের পেছন + নরম তালু',
    labelEn: 'Velar back-tongue lift (unaspirated)',
    cueBn: 'জিভের ডগা নিচে রেখে পেছনের অংশ নরম তালুতে ছুঁয়ে বাড়তি শ্বাস ছাড়াই বলুন।',
    cueEn: 'Keep the tongue tip low and lift the back of the tongue to the soft palate cleanly.',
  },
  velar_aspirated: {
    labelBn: 'নরম তালু + উষ্ণ শ্বাস',
    labelEn: 'Velar back-tongue lift + breath',
    cueBn: 'জিভের পেছনের অংশ উপরের নরম তালুতে তুলে খোলার সময় স্পষ্ট উষ্ণ শ্বাস ছাড়ুন।',
    cueEn: 'Lift the back of the tongue to the soft palate and release with a warm puff of air.',
  },
  palatal_oral: {
    labelBn: 'জিভের মাঝখান + শক্ত তালু',
    labelEn: 'Palatal affricate (unaspirated)',
    cueBn: 'জিভের মাঝখান উপরের শক্ত তালুতে হালকা ছুঁয়ে বাড়তি শ্বাস ছাড়াই স্পষ্ট করে ছাড়ুন।',
    cueEn: 'Touch the tongue blade lightly against the hard palate and release cleanly.',
  },
  palatal_aspirated: {
    labelBn: 'তালুতে জিভ + উষ্ণ শ্বাস',
    labelEn: 'Palatal affricate + breath',
    cueBn: 'জিভের মাঝখান উপরের শক্ত তালুতে ছুঁয়ে উষ্ণ শ্বাসের ঝাপটা সহ পরিষ্কারভাবে ছাড়ুন।',
    cueEn: 'Touch the tongue blade to the hard palate and release with an audible breath puff.',
  },
  glottal_open: {
    labelBn: 'খোলা মুখ + কণ্ঠের উষ্ণ শ্বাস',
    labelEn: 'Open glottal breathy flow',
    cueBn: 'জিভ ও ঠোঁট শিথিল রেখে বুক ও কণ্ঠ থেকে নরম উষ্ণ শ্বাসের সাথে ধ্বনিটি বের করুন।',
    cueEn: 'Keep tongue and lips relaxed while releasing a gentle warm breath from the throat.',
  },
  vowel_open: {
    labelBn: 'খোলা চোয়াল + স্পষ্ট স্বর',
    labelEn: 'Open-jaw vowel shape',
    cueBn: 'চোয়াল আরামদায়কভাবে নিচে নামিয়ে জিভ নিচু রেখে পরিষ্কার গলার স্বরে বলুন।',
    cueEn: 'Drop the jaw comfortably with the tongue low and produce a clear steady vowel.',
  },
  vowel_rounded: {
    labelBn: 'গোল ঠোঁট + মসৃণ স্বর',
    labelEn: 'Rounded-lip vowel shape',
    cueBn: 'দুই ঠোঁট সামনের দিকে গোল করে এগিয়ে এনে পরিষ্কার ও স্থির গলার স্বরে বলুন।',
    cueEn: 'Round and gently protrude both lips forward while voicing a clear steady vowel.',
  },
};

const DEFAULT_CONTRASTS: Record<string, string> = {
  ভ: 'ব',
  ফ: 'প',
  প: 'ফ',
  ব: 'ভ',
  ম: 'ব',
  ধ: 'দ',
  থ: 'ত',
  দ: 'ড',
  ত: 'ট',
  ড: 'দ',
  ঢ: 'ড',
  ট: 'ত',
  ঠ: 'ট',
  ড়: 'ল',
  ঢ়: 'ড',
  খ: 'ক',
  ঘ: 'গ',
  ক: 'খ',
  গ: 'ঘ',
  ল: 'ন',
  র: 'ল',
  ন: 'ল',
  ছ: 'চ',
  চ: 'ছ',
  জ: 'চ',
  য: 'চ',
  ঝ: 'জ',
  শ: 'স',
  ষ: 'স',
  স: 'হ',
  হ: 'স',
  অ: 'আ',
  আ: 'ও',
  ই: 'এ',
  ঈ: 'এ',
  উ: 'ও',
  ঊ: 'ও',
  ঋ: 'রি',
  এ: 'আ',
  ঐ: 'ও',
  ও: 'আ',
  ঔ: 'ও',
};

const REAL_WORD_CONTRASTS: Record<string, string> = Object.fromEntries(
  Object.entries({
    আঁকতে: 'ডাকতে',
    আকাশ: 'বাতাস',
    আগে: 'ভাগে',
    আছে: 'কাছে',
    আজ: 'কাজ',
    আনলেন: 'জানলেন',
    আনো: 'জানো',
    আমরা: 'তোমরা',
    আমি: 'তুমি',
    আলো: 'ভালো',
    উড়ে: 'ওড়ে',
    একটি: 'দুটি',
    একটু: 'এত',
    একসাথে: 'আলাদা',
    ওপর: 'নিচে',
    ওষুধ: 'সুধা',
    যাওয়া: 'খাওয়া',
    যাব: 'খাব',
    যেতে: 'খেতে',
    স্কুলে: 'কুলে',
    স্পষ্ট: 'পষ্ট',
    স্বাস্থ্যের: 'সাথের',
  }).map(([k, v]) => [k.normalize('NFC'), v.normalize('NFC')]),
);

const REAL_ANCHOR_BY_CONSONANT: Record<string, string> = {
  ভ: 'ভাই',
  ফ: 'ফুল',
  প: 'পাতা',
  ব: 'বাবা',
  ম: 'মা',
  ধ: 'ধান',
  থ: 'থালা',
  দ: 'দাদা',
  ত: 'তারা',
  ড: 'ডাক',
  ঢ: 'ঢাক',
  ট: 'টাকা',
  ঠ: 'ঠোঁট',
  ড়: 'বাড়ি',
  ঢ়: 'আষাঢ়',
  খ: 'খালা',
  ঘ: 'ঘর',
  ক: 'কাকা',
  গ: 'গান',
  ল: 'লাঠি',
  র: 'রাত',
  ন: 'নাম',
  চ: 'চা',
  ছ: 'ছবি',
  জ: 'জল',
  য: 'যাও',
  ঝ: 'ঝড়',
  শ: 'শীত',
  ষ: 'ষোলো',
  স: 'সাদা',
  হ: 'হাত',
  অ: 'অনেক',
  আ: 'আম',
  ই: 'ইট',
  ঈ: 'ঈদ',
  উ: 'উট',
  ঊ: 'ঊষা',
  ঋ: 'ঋতু',
  এ: 'এক',
  ঐ: 'ঐক্য',
  ও: 'ওই',
  ঔ: 'ঔষধ',
};

const PUNCT_RE = /[।,!?.;:"'()[\]{}—–\-_/\\|\u200b-\u200d\ufeff]+/g;
const CONJUNCT_RE =
  /([\u0995-\u09B9\u09DC-\u09DF]\u09BC?\u09CD[\u0995-\u09B9\u09DC-\u09DF]\u09BC?)/;

function normalizeWord(word: string): string {
  return word.normalize('NFC').replace(PUNCT_RE, '').trim();
}

function splitSyllables(word: string): string[] {
  const clean = normalizeWord(word);
  const matches = clean.match(
    /[\u0985-\u09B9\u09DC-\u09DF]\u09BC?(?:\u09CD[\u0995-\u09B9\u09DC-\u09DF]\u09BC?)*[\u09BE-\u09CC\u09D7\u0981-\u0983]*/g,
  );
  return matches && matches.length > 0 ? matches : Array.from(clean);
}

export function classifyBanglaArticulation(word: string): {
  rig: ArticulationRigId;
  phonation: PhonationType;
  lead: string;
} {
  const clean = normalizeWord(word);
  const lead = clean[0] ?? 'আ';

  if (lead === 'প' || lead === 'ব') {
    return {
      rig: 'bilabial_oral',
      phonation: lead === 'প' ? 'voiceless' : 'modal',
      lead,
    };
  }
  if (lead === 'ফ' || lead === 'ভ') {
    return {
      rig: 'bilabial_aspirated',
      phonation: lead === 'ফ' ? 'voiceless' : 'breathy',
      lead,
    };
  }
  if (lead === 'ম') {
    return { rig: 'bilabial_nasal', phonation: 'nasal', lead };
  }
  if (lead === 'ত' || lead === 'দ') {
    return {
      rig: 'dental_oral',
      phonation: lead === 'ত' ? 'voiceless' : 'modal',
      lead,
    };
  }
  if (lead === 'থ' || lead === 'ধ') {
    return {
      rig: 'dental_aspirated',
      phonation: lead === 'থ' ? 'voiceless' : 'breathy',
      lead,
    };
  }
  if (lead === 'ল' || lead === 'র') {
    return { rig: 'alveolar_liquid', phonation: 'modal', lead };
  }
  if (lead === 'ন') {
    return { rig: 'alveolar_nasal', phonation: 'nasal', lead };
  }
  if (lead === 'স' || lead === 'শ' || lead === 'ষ') {
    return { rig: 'alveolar_fricative', phonation: 'voiceless', lead };
  }
  if (lead === 'ট' || lead === 'ড' || lead === 'ড়') {
    return {
      rig: 'retroflex_oral',
      phonation: lead === 'ট' ? 'voiceless' : 'modal',
      lead,
    };
  }
  if (lead === 'ঠ' || lead === 'ঢ' || lead === 'ঢ়') {
    return {
      rig: 'retroflex_aspirated',
      phonation: lead === 'ঠ' ? 'voiceless' : 'breathy',
      lead,
    };
  }
  if (lead === 'ক' || lead === 'গ') {
    return {
      rig: 'velar_oral',
      phonation: lead === 'ক' ? 'voiceless' : 'modal',
      lead,
    };
  }
  if (lead === 'খ' || lead === 'ঘ') {
    return {
      rig: 'velar_aspirated',
      phonation: lead === 'খ' ? 'voiceless' : 'breathy',
      lead,
    };
  }
  if (lead === 'চ' || lead === 'জ' || lead === 'য') {
    return {
      rig: 'palatal_oral',
      phonation: lead === 'চ' ? 'voiceless' : 'modal',
      lead,
    };
  }
  if (lead === 'ছ' || lead === 'ঝ') {
    return {
      rig: 'palatal_aspirated',
      phonation: lead === 'ছ' ? 'voiceless' : 'breathy',
      lead,
    };
  }
  if (lead === 'হ') {
    return { rig: 'glottal_open', phonation: 'breathy', lead };
  }
  if (lead === 'উ' || lead === 'ঊ' || lead === 'ও' || lead === 'ঔ') {
    return { rig: 'vowel_rounded', phonation: 'modal', lead };
  }
  return { rig: 'vowel_open', phonation: 'modal', lead };
}

function enrichPlacementCues(
  word: string,
  baseBn: string,
  baseEn: string,
): { cueBn: string; cueEn: string } {
  const clean = normalizeWord(word);
  const conjunct = clean.match(CONJUNCT_RE);
  if (conjunct?.[1]) {
    const cluster = conjunct[1];
    return {
      cueBn: `${baseBn} যুক্তবর্ণ '${cluster}' ভেঙে না ফেলে মসৃণভাবে একসাথে বলুন।`,
      cueEn: `${baseEn} Blend the cluster '${cluster}' smoothly without pausing.`,
    };
  }
  const tail = clean.slice(1);
  if (
    tail.includes('\u09a1\u09bc') ||
    tail.includes('\u09a2\u09bc') ||
    tail.includes('ড়') ||
    tail.includes('ঢ়')
  ) {
    return {
      cueBn: `${baseBn} শব্দের ভেতরের 'ড়' ধ্বনিতে জিভের ডগা হালকা উল্টে তালুতে ছুঁয়ে ছাড়ুন।`,
      cueEn: `${baseEn} For the internal 'ড়' flap, briefly curl the tongue tip back against the palate.`,
    };
  }
  return { cueBn: baseBn, cueEn: baseEn };
}

function findCarrierPhrase(
  expectedWord: string,
  sentences: string[],
): string {
  const clean = normalizeWord(expectedWord);
  for (const sent of sentences) {
    const toks = sent
      .normalize('NFC')
      .replace(PUNCT_RE, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const idx = toks.indexOf(clean);
    if (idx >= 0) {
      if (idx > 0) return `${toks[idx - 1]} ${clean}`;
      if (idx + 1 < toks.length) return `${clean} ${toks[idx + 1]}`;
    }
  }
  return `এটি ${clean}`;
}

export function buildClinicalWordProfile(params: {
  expectedWord: string;
  spokenWord: string;
  sentencePool: string[];
  staticAudioMap: Record<string, string>;
}): WordClinicalProfile {
  const cleanExpected = normalizeWord(params.expectedWord);
  const cleanSpoken = normalizeWord(params.spokenWord);
  const { rig, phonation, lead } = classifyBanglaArticulation(cleanExpected);
  const rigInfo = RIG_PROFILES[rig];
  const { cueBn, cueEn } = enrichPlacementCues(
    cleanExpected,
    rigInfo.cueBn,
    rigInfo.cueEn,
  );

  const contrastWord =
    cleanSpoken && cleanSpoken !== cleanExpected
      ? cleanSpoken
      : REAL_WORD_CONTRASTS[cleanExpected] ??
        (DEFAULT_CONTRASTS[lead] && cleanExpected.length >= 2
          ? `${DEFAULT_CONTRASTS[lead]}${cleanExpected.slice(1)}`
          : cleanExpected !== 'হাত'
            ? 'হাত'
            : 'ভাত');

  const syls = splitSyllables(cleanExpected);
  const firstSyl = syls[0] ?? cleanExpected;
  let anchorWord = REAL_ANCHOR_BY_CONSONANT[lead] ?? 'আম';
  if (anchorWord === cleanExpected) {
    anchorWord = cleanExpected !== 'আমি' ? 'আমি' : 'আম';
  }

  const hasFinalSame =
    cleanExpected.length >= 2 && cleanExpected[cleanExpected.length - 1] === lead;
  const positionDrill = hasFinalSame
    ? `${firstSyl} → আ${lead} → ${anchorWord} → ${cleanExpected}`
    : `${firstSyl} → ${anchorWord} → ${cleanExpected}`;
  const posCueBn = hasFinalSame
    ? `শুরু ও শেষ উভয় অবস্থানে '${lead}' ধ্বনি অনুশীলন করুন: ${positionDrill}`
    : `পরিচিত সহজ শব্দ '${anchorWord}' দিয়ে শুরু করে '${cleanExpected}' বলুন।`;
  const posCueEn = hasFinalSame
    ? `Practice '${lead}' in both initial and final position: ${positionDrill}`
    : `Bridge from familiar word '${anchorWord}' into '${cleanExpected}'.`;

  const carrierPhrase = findCarrierPhrase(cleanExpected, params.sentencePool);

  const steps: PracticeStepItem[] = [
    {
      id: `step-0-pair-${cleanExpected}`,
      stageType: 'minimal_pair',
      syllable: cleanExpected,
      contrastText: contrastWord,
      speechRate: '-10%',
      cueBn: `পার্থক্য শুনুন ও বলুন: '${contrastWord}' নয়, '${cleanExpected}'।`,
      cueEn: `Hear and contrast: not '${contrastWord}', say '${cleanExpected}'.`,
      audioSrc: params.staticAudioMap[cleanExpected],
      status: 'current',
    },
    {
      id: `step-1-mouth-${cleanExpected}`,
      stageType: 'mouth_placement',
      syllable: lead,
      speechRate: '-25%',
      cueBn,
      cueEn,
      audioSrc: params.staticAudioMap[lead],
      status: 'pending',
    },
    {
      id: `step-2-anchor-${cleanExpected}`,
      stageType: 'anchor_position',
      syllable: positionDrill,
      speechRate: '-10%',
      cueBn: posCueBn,
      cueEn: posCueEn,
      status: 'pending',
    },
    {
      id: `step-3-target-${cleanExpected}`,
      stageType: 'target_word',
      syllable: cleanExpected,
      speechRate: '-10%',
      cueBn: `প্রথমে ধীরে একসাথে বলুন, তারপর নিজে স্পষ্ট করে বলুন: '${cleanExpected}'।`,
      cueEn: `Speak slowly with the guide, then independently: '${cleanExpected}'.`,
      audioSrc: params.staticAudioMap[cleanExpected],
      status: 'pending',
    },
    {
      id: `step-4-carrier-${cleanExpected}`,
      stageType: 'carrier_phrase',
      syllable: carrierPhrase,
      speechRate: '-10%',
      cueBn: `ছোট বাক্যাংশে স্বাভাবিক গতিতে ব্যবহার করুন: '${carrierPhrase}'।`,
      cueEn: `Transfer into a short natural phrase: '${carrierPhrase}'.`,
      status: 'pending',
    },
  ];

  return {
    articulationRig: rig,
    phonation,
    articulationLabelBn: rigInfo.labelBn,
    articulationLabelEn: rigInfo.labelEn,
    placementCueBn: cueBn,
    placementCueEn: cueEn,
    carrierPhrase,
    leadConsonant: lead,
    steps,
  };
}
