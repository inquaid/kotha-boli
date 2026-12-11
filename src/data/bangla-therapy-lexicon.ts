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
    cueBn: 'দুই ঠোঁট একসাথে হালকা চেপে ধরে পরিষ্কারভাবে খুলে বলুন।',
    cueEn: 'Press both lips gently together, then release crisply.',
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
    cueBn: 'জিভের ডগা উপরের সামনের দাঁতের ভেতরের দিকে ছুঁয়ে পরিষ্কারভাবে ছাড়ুন।',
    cueEn: 'Touch the tongue tip lightly behind the upper front teeth, then release.',
  },
  dental_aspirated: {
    labelBn: 'দাঁতে জিভ + উষ্ণ শ্বাস',
    labelEn: 'Dental with breath release',
    cueBn: 'জিভের ডগা উপরের দাঁতের পেছনে লাগিয়ে শ্বাসের ঝাপটা সহ ছাড়ুন।',
    cueEn: 'Place tongue tip behind upper teeth and release with an audible breath.',
  },
  alveolar_liquid: {
    labelBn: 'জিভের ডগা + দাঁতের মাড়ি',
    labelEn: 'Alveolar ridge contact',
    cueBn: 'জিভের ডগা উপরের দাঁতের ঠিক পেছনের উঁচু মাড়িতে ছুঁয়ে মসৃণভাবে বলুন।',
    cueEn: 'Tap the tongue tip against the gum ridge right behind the upper teeth.',
  },
  alveolar_nasal: {
    labelBn: 'মাড়িতে জিভ + নাকের ধ্বনি',
    labelEn: 'Alveolar nasal resonance',
    cueBn: 'জিভের ডগা উপরের মাড়িতে লাগিয়ে নাক দিয়ে মসৃণ ধ্বনি বের করুন।',
    cueEn: 'Touch the alveolar ridge with the tongue tip while humming through the nose.',
  },
  retroflex: {
    labelBn: 'জিভ হালকা উল্টে তালুতে',
    labelEn: 'Retroflex curled tongue tip',
    cueBn: 'জিভের ডগা একটু পেছনে বাঁকিয়ে শক্ত তালুর সামনের অংশে ছুঁয়ে ছাড়ুন।',
    cueEn: 'Curl the tongue tip slightly back to touch the front hard palate, then release.',
  },
  velar: {
    labelBn: 'জিভের পেছন + নরম তালু',
    labelEn: 'Velar back-tongue lift',
    cueBn: 'জিভের ডগা নিচে রেখে পেছনের অংশ উপরের নরম তালুতে তুলে বলুন।',
    cueEn: 'Keep the tongue tip low and lift the back of the tongue to the soft palate.',
  },
  palatal_open: {
    labelBn: 'খোলা মুখ ও মসৃণ শ্বাস',
    labelEn: 'Palatal / open airflow',
    cueBn: 'মুখ আরামদায়কভাবে খুলে জিভের মাঝখান তালুর কাছে রেখে মসৃণ শ্বাসে বলুন।',
    cueEn: 'Open the mouth comfortably and release a steady, smooth airflow.',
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
  ঝ: 'জ',
  শ: 'স',
  স: 'হ',
  হ: 'স',
};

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
  ঝ: 'ঝড়',
  শ: 'শীত',
  স: 'সাদা',
  হ: 'হাত',
};

const PUNCT_RE = /[।,!?.;:"'()[\]{}—–\-_/\\|\u200b-\u200d\ufeff]+/g;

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
  if (lead === 'ল' || lead === 'র' || lead === 'স') {
    return {
      rig: 'alveolar_liquid',
      phonation: lead === 'স' ? 'voiceless' : 'modal',
      lead,
    };
  }
  if (lead === 'ন') {
    return { rig: 'alveolar_nasal', phonation: 'nasal', lead };
  }
  if (['ট', 'ঠ', 'ড', 'ঢ', 'ড়', 'ঢ়'].includes(lead)) {
    const phonation: PhonationType =
      lead === 'ঢ' || lead === 'ঢ়'
        ? 'breathy'
        : lead === 'ট' || lead === 'ঠ'
          ? 'voiceless'
          : 'modal';
    return { rig: 'retroflex', phonation, lead };
  }
  if (['ক', 'খ', 'গ', 'ঘ'].includes(lead)) {
    const phonation: PhonationType =
      lead === 'ঘ'
        ? 'breathy'
        : lead === 'ক' || lead === 'খ'
          ? 'voiceless'
          : 'modal';
    return { rig: 'velar', phonation, lead };
  }
  if (['চ', 'ছ', 'জ', 'ঝ', 'শ', 'ষ', 'হ'].includes(lead)) {
    const phonation: PhonationType =
      lead === 'ঝ'
        ? 'breathy'
        : ['চ', 'ছ', 'শ', 'ষ', 'হ'].includes(lead)
          ? 'voiceless'
          : 'modal';
    return { rig: 'palatal_open', phonation, lead };
  }
  return { rig: 'palatal_open', phonation: 'modal', lead };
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

  const contrastWord =
    cleanSpoken && cleanSpoken !== cleanExpected
      ? cleanSpoken
      : DEFAULT_CONTRASTS[lead] && cleanExpected.length >= 2
        ? `${DEFAULT_CONTRASTS[lead]}${cleanExpected.slice(1)}`
        : cleanExpected !== 'হাত'
          ? 'হাত'
          : 'ভাত';

  const syls = splitSyllables(cleanExpected);
  const firstSyl = syls[0] ?? cleanExpected;
  let anchorWord = REAL_ANCHOR_BY_CONSONANT[lead] ?? 'মা';
  if (anchorWord === cleanExpected) {
    anchorWord = cleanExpected !== 'আমি' ? 'আমি' : 'মা';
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
      speechRate: '-20%',
      cueBn: rigInfo.cueBn,
      cueEn: rigInfo.cueEn,
      audioSrc: params.staticAudioMap[lead],
      status: 'pending',
    },
    {
      id: `step-2-anchor-${cleanExpected}`,
      stageType: 'anchor_position',
      syllable: positionDrill,
      speechRate: '-15%',
      cueBn: posCueBn,
      cueEn: posCueEn,
      status: 'pending',
    },
    {
      id: `step-3-target-${cleanExpected}`,
      stageType: 'target_word',
      syllable: cleanExpected,
      speechRate: '-15%',
      cueBn: `প্রথমে ধীরে একসাথে বলুন, তারপর নিজে স্পষ্ট করে বলুন: '${cleanExpected}'।`,
      cueEn: `Speak slowly with the guide, then independently: '${cleanExpected}'.`,
      audioSrc: params.staticAudioMap[cleanExpected],
      status: 'pending',
    },
    {
      id: `step-4-carrier-${cleanExpected}`,
      stageType: 'carrier_phrase',
      syllable: carrierPhrase,
      speechRate: '+0%',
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
    placementCueBn: rigInfo.cueBn,
    placementCueEn: rigInfo.cueEn,
    carrierPhrase,
    leadConsonant: lead,
    steps,
  };
}
