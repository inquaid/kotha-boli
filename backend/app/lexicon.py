"""Clinical 5-step SPT + Minimal-Pair + Mouth-Animation lexicon for the 32 Bangla sentences."""

from dataclasses import dataclass
import re

from app.compare import normalize_bangla_word, split_bangla_syllables, split_bangla_words

PREDEFINED_SENTENCES: list[dict[str, str]] = [
    {"id": "sent-01", "text": "আমি সকালে গরম ভাত খাই"},
    {"id": "sent-02", "text": "আমি ঠান্ডা পানি পান করি"},
    {"id": "sent-03", "text": "মা রান্নাঘরে ডাল রান্না করছেন"},
    {"id": "sent-04", "text": "বাবা বাজার থেকে ফল আনলেন"},
    {"id": "sent-05", "text": "ভাই নতুন খাতা কলম কিনল"},
    {"id": "sent-06", "text": "বোন সুন্দর ছবি আঁকতে পারে"},
    {"id": "sent-07", "text": "আমরা একসাথে বাড়ি ফিরে যাব"},
    {"id": "sent-08", "text": "দাদা বারান্দায় বসে চা খান"},
    {"id": "sent-09", "text": "দাদি বিকেলে মিষ্টি পান খান"},
    {"id": "sent-10", "text": "ছেলেটি লাল বল নিয়ে খেলছে"},
    {"id": "sent-11", "text": "মেয়েটি প্রতিদিন বাংলা বই পড়ে"},
    {"id": "sent-12", "text": "আমি সময়মতো ওষুধ খেয়ে নেব"},
    {"id": "sent-13", "text": "আজ আকাশ খুব পরিষ্কার দেখাচ্ছে"},
    {"id": "sent-14", "text": "বাইরে হালকা বাতাস বইতে শুরু"},
    {"id": "sent-15", "text": "গরম দুধ স্বাস্থ্যের জন্য ভালো"},
    {"id": "sent-16", "text": "টেবিলের ওপর একটি ঘড়ি আছে"},
    {"id": "sent-17", "text": "চেয়ারে বসে একটু বিশ্রাম নিন"},
    {"id": "sent-18", "text": "দরজা খুলে আলো ভেতরে আনো"},
    {"id": "sent-19", "text": "গাছে নতুন সবুজ পাতা গজিয়েছে"},
    {"id": "sent-20", "text": "নদীতে ছোট নৌকা ভেসে চলেছে"},
    {"id": "sent-21", "text": "সাদা বিড়ালটি ছাদে ঘুমিয়ে আছে"},
    {"id": "sent-22", "text": "সকালে পাখির ডাকে ঘুম ভাঙে"},
    {"id": "sent-23", "text": "রিকশায় করে স্কুলে যেতে হয়"},
    {"id": "sent-24", "text": "ফোন হাতে নিয়ে কথা বলো"},
    {"id": "sent-25", "text": "খাবার আগে ভালো করে হাত ধোও"},
    {"id": "sent-26", "text": "রাতে তাড়াতাড়ি ঘুমাতে যাওয়া ভালো"},
    {"id": "sent-27", "text": "পকেটে রাখা চাবি খুঁজে পাচ্ছি"},
    {"id": "sent-28", "text": "ফুলের বাগানে প্রজাপতি উড়ে বেড়ায়"},
    {"id": "sent-29", "text": "শীতের সকালে রোদ খুব মিষ্টি"},
    {"id": "sent-30", "text": "বৃষ্টি পড়লে ছাতা মাথায় দিও"},
    {"id": "sent-31", "text": "ধীরে ধীরে স্পষ্ট করে বলুন"},
    {"id": "sent-32", "text": "আমি প্রতিদিন বাংলা কথা বলি"},
]

RIG_PROFILES: dict[str, dict[str, str]] = {
    "bilabial_oral": {
        "label_bn": "দুই ঠোঁট বন্ধ ও ছাড়া",
        "label_en": "Bilabial lip closure",
        "cue_bn": "দুই ঠোঁট একসাথে হালকা চেপে ধরে বাড়তি শ্বাস ছাড়াই পরিষ্কারভাবে খুলে বলুন।",
        "cue_en": "Press both lips gently together, then release crisply without a breath puff.",
    },
    "bilabial_aspirated": {
        "label_bn": "দুই ঠোঁট + উষ্ণ শ্বাস",
        "label_en": "Bilabial with breath release",
        "cue_bn": "দুই ঠোঁট একসাথে বন্ধ করে খোলার সাথে সাথে হালকা উষ্ণ বাতাস বের করুন।",
        "cue_en": "Close both lips, then release with a clear warm puff of breath.",
    },
    "bilabial_nasal": {
        "label_bn": "দুই ঠোঁট + নাকের অনুরণন",
        "label_en": "Bilabial nasal hum",
        "cue_bn": "দুই ঠোঁট বন্ধ রেখে নাক দিয়ে হালকা গুনগুন শব্দ তুলে বলুন।",
        "cue_en": "Keep both lips closed and let a soft hum resonate through the nose.",
    },
    "dental_oral": {
        "label_bn": "জিভের ডগা + উপরের দাঁত",
        "label_en": "Dental tongue-to-teeth",
        "cue_bn": "জিভের ডগা উপরের সামনের দাঁতের ভেতরের দিকে ছুঁয়ে বাড়তি শ্বাস ছাড়াই ছাড়ুন।",
        "cue_en": "Touch the tongue tip lightly behind the upper front teeth, then release cleanly.",
    },
    "dental_aspirated": {
        "label_bn": "দাঁতে জিভ + উষ্ণ শ্বাস",
        "label_en": "Dental with breath release",
        "cue_bn": "জিভের ডগা উপরের দাঁতের পেছনে লাগিয়ে শ্বাসের ঝাপটা সহ ছাড়ুন।",
        "cue_en": "Place tongue tip behind upper teeth and release with an audible breath.",
    },
    "alveolar_liquid": {
        "label_bn": "জিভের ডগা + দাঁতের মাড়ি",
        "label_en": "Alveolar ridge tap",
        "cue_bn": "জিভের ডগা উপরের দাঁতের ঠিক পেছনের উঁচু মাড়িতে ছুঁয়ে মসৃণভাবে বলুন।",
        "cue_en": "Tap the tongue tip against the gum ridge right behind the upper teeth.",
    },
    "alveolar_nasal": {
        "label_bn": "মাড়িতে জিভ + নাকের ধ্বনি",
        "label_en": "Alveolar nasal resonance",
        "cue_bn": "জিভের ডগা উপরের মাড়িতে লাগিয়ে নাক দিয়ে মসৃণ ধ্বনি বের করুন।",
        "cue_en": "Touch the alveolar ridge with the tongue tip while humming through the nose.",
    },
    "alveolar_fricative": {
        "label_bn": "দাঁতের মাড়ি + মসৃণ শিস প্রবাহ",
        "label_en": "Sibilant fricative airflow",
        "cue_bn": "জিভের সামনের অংশ দাঁতের মাড়ির কাছে সরু ফাঁক রেখে টানা মসৃণ বাতাস বের করুন।",
        "cue_en": "Hold the tongue close to the upper ridge with a narrow groove for steady airflow.",
    },
    "retroflex_oral": {
        "label_bn": "জিভ উল্টে শক্ত তালুতে",
        "label_en": "Retroflex curled tongue (unaspirated)",
        "cue_bn": "জিভের ডগা একটু পেছনে বাঁকিয়ে শক্ত তালুতে ছুঁয়ে শ্বাস ছাড়াই স্পষ্ট করে ছাড়ুন।",
        "cue_en": "Curl the tongue tip slightly back to touch the hard palate, then release cleanly.",
    },
    "retroflex_aspirated": {
        "label_bn": "উল্টো জিভ + উষ্ণ শ্বাস",
        "label_en": "Retroflex curled tongue + breath",
        "cue_bn": "জিভের ডগা পেছনে বাঁকিয়ে শক্ত তালুতে ছুঁয়ে উষ্ণ শ্বাসের ঝাপটা সহ ছাড়ুন।",
        "cue_en": "Curl the tongue tip back to the hard palate and release with a warm breath puff.",
    },
    "velar_oral": {
        "label_bn": "জিভের পেছন + নরম তালু",
        "label_en": "Velar back-tongue lift (unaspirated)",
        "cue_bn": "জিভের ডগা নিচে রেখে পেছনের অংশ নরম তালুতে ছুঁয়ে বাড়তি শ্বাস ছাড়াই বলুন।",
        "cue_en": "Keep the tongue tip low and lift the back of the tongue to the soft palate cleanly.",
    },
    "velar_aspirated": {
        "label_bn": "নরম তালু + উষ্ণ শ্বাস",
        "label_en": "Velar back-tongue lift + breath",
        "cue_bn": "জিভের পেছনের অংশ উপরের নরম তালুতে তুলে খোলার সময় স্পষ্ট উষ্ণ শ্বাস ছাড়ুন।",
        "cue_en": "Lift the back of the tongue to the soft palate and release with a warm puff of air.",
    },
    "palatal_oral": {
        "label_bn": "জিভের মাঝখান + শক্ত তালু",
        "label_en": "Palatal affricate (unaspirated)",
        "cue_bn": "জিভের মাঝখান উপরের শক্ত তালুতে হালকা ছুঁয়ে বাড়তি শ্বাস ছাড়াই স্পষ্ট করে ছাড়ুন।",
        "cue_en": "Touch the tongue blade lightly against the hard palate and release cleanly.",
    },
    "palatal_aspirated": {
        "label_bn": "তালুতে জিভ + উষ্ণ শ্বাস",
        "label_en": "Palatal affricate + breath",
        "cue_bn": "জিভের মাঝখান উপরের শক্ত তালুতে ছুঁয়ে উষ্ণ শ্বাসের ঝাপটা সহ পরিষ্কারভাবে ছাড়ুন।",
        "cue_en": "Touch the tongue blade to the hard palate and release with an audible breath puff.",
    },
    "glottal_open": {
        "label_bn": "খোলা মুখ + কণ্ঠের উষ্ণ শ্বাস",
        "label_en": "Open glottal breathy flow",
        "cue_bn": "জিভ ও ঠোঁট শিথিল রেখে বুক ও কণ্ঠ থেকে নরম উষ্ণ শ্বাসের সাথে ধ্বনিটি বের করুন।",
        "cue_en": "Keep tongue and lips relaxed while releasing a gentle warm breath from the throat.",
    },
    "vowel_open": {
        "label_bn": "খোলা চোয়াল + স্পষ্ট স্বর",
        "label_en": "Open-jaw vowel shape",
        "cue_bn": "চোয়াল আরামদায়কভাবে নিচে নামিয়ে জিভ নিচু রেখে পরিষ্কার গলার স্বরে বলুন।",
        "cue_en": "Drop the jaw comfortably with the tongue low and produce a clear steady vowel.",
    },
    "vowel_rounded": {
        "label_bn": "গোল ঠোঁট + মসৃণ স্বর",
        "label_en": "Rounded-lip vowel shape",
        "cue_bn": "দুই ঠোঁট সামনের দিকে গোল করে এগিয়ে এনে পরিষ্কার ও স্থির গলার স্বরে বলুন।",
        "cue_en": "Round and gently protrude both lips forward while voicing a clear steady vowel.",
    },
}

DEFAULT_CONTRASTS: dict[str, str] = {
    "ভ": "ব",
    "ফ": "প",
    "প": "ফ",
    "ব": "ভ",
    "ম": "ব",
    "ধ": "দ",
    "থ": "ত",
    "দ": "ড",
    "ত": "ট",
    "ড": "দ",
    "ঢ": "ড",
    "ট": "ত",
    "ঠ": "ট",
    "ড়": "ল",
    "ঢ়": "ড",
    "খ": "ক",
    "ঘ": "গ",
    "ক": "খ",
    "গ": "ঘ",
    "ল": "ন",
    "র": "ল",
    "ন": "ল",
    "ছ": "চ",
    "চ": "ছ",
    "জ": "চ",
    "য": "চ",
    "ঝ": "জ",
    "শ": "স",
    "ষ": "স",
    "স": "হ",
    "হ": "স",
    "অ": "আ",
    "আ": "ও",
    "ই": "এ",
    "ঈ": "এ",
    "উ": "ও",
    "ঊ": "ও",
    "ঋ": "রি",
    "এ": "আ",
    "ঐ": "ও",
    "ও": "আ",
    "ঔ": "ও",
}

REAL_WORD_CONTRASTS: dict[str, str] = {
    normalize_bangla_word(k): normalize_bangla_word(v)
    for k, v in {
        "আঁকতে": "ডাকতে",
        "আকাশ": "বাতাস",
        "আগে": "ভাগে",
        "আছে": "কাছে",
        "আজ": "কাজ",
        "আনলেন": "জানলেন",
        "আনো": "জানো",
        "আমরা": "তোমরা",
        "আমি": "তুমি",
        "আলো": "ভালো",
        "উড়ে": "ওড়ে",
        "একটি": "দুটি",
        "একটু": "এত",
        "একসাথে": "আলাদা",
        "ওপর": "নিচে",
        "ওষুধ": "সুধা",
        "যাওয়া": "খাওয়া",
        "যাব": "খাব",
        "যেতে": "খেতে",
        "স্কুলে": "কুলে",
        "স্পষ্ট": "পষ্ট",
        "স্বাস্থ্যের": "সাথের",
    }.items()
}

REAL_ANCHOR_BY_CONSONANT: dict[str, str] = {
    "ভ": "ভাই",
    "ফ": "ফুল",
    "প": "পাতা",
    "ব": "বাবা",
    "ম": "মা",
    "ধ": "ধান",
    "থ": "থালা",
    "দ": "দাদা",
    "ত": "তারা",
    "ড": "ডাক",
    "ঢ": "ঢাক",
    "ট": "টাকা",
    "ঠ": "ঠোঁট",
    "ড়": "বাড়ি",
    "ঢ়": "আষাঢ়",
    "খ": "খালা",
    "ঘ": "ঘর",
    "ক": "কাকা",
    "গ": "গান",
    "ল": "লাঠি",
    "র": "রাত",
    "ন": "নাম",
    "চ": "চা",
    "ছ": "ছবি",
    "জ": "জল",
    "য": "যাও",
    "ঝ": "ঝড়",
    "শ": "শীত",
    "ষ": "ষোলো",
    "স": "সাদা",
    "হ": "হাত",
    "অ": "অনেক",
    "আ": "আম",
    "ই": "ইট",
    "ঈ": "ঈদ",
    "উ": "উট",
    "ঊ": "ঊষা",
    "ঋ": "ঋতু",
    "এ": "এক",
    "ঐ": "ঐক্য",
    "ও": "ওই",
    "ঔ": "ঔষধ",
}

CONJUNCT_RE = re.compile(r"([\u0995-\u09B9\u09DC-\u09DF]\u09BC?\u09CD[\u0995-\u09B9\u09DC-\u09DF]\u09BC?)")


def unique_lexicon_words() -> list[str]:
    """Return sorted unique NFC-normalized Bangla words across all 32 sentences."""
    words: set[str] = set()
    for item in PREDEFINED_SENTENCES:
        for tok in split_bangla_words(item["text"]):
            words.add(tok)
    return sorted(words)


def classify_bangla_articulation(word: str) -> tuple[str, str, str]:
    """Return (rig_id, phonation, lead_char) for a Bangla target word."""
    clean = normalize_bangla_word(word)
    lead = clean[0] if clean else "আ"
    if lead in ("প", "ব"):
        return ("bilabial_oral", "voiceless" if lead == "প" else "modal", lead)
    if lead in ("ফ", "ভ"):
        return ("bilabial_aspirated", "voiceless" if lead == "ফ" else "breathy", lead)
    if lead == "ম":
        return ("bilabial_nasal", "nasal", lead)
    if lead in ("ত", "দ"):
        return ("dental_oral", "voiceless" if lead == "ত" else "modal", lead)
    if lead in ("থ", "ধ"):
        return ("dental_aspirated", "voiceless" if lead == "থ" else "breathy", lead)
    if lead in ("ল", "র"):
        return ("alveolar_liquid", "modal", lead)
    if lead == "ন":
        return ("alveolar_nasal", "nasal", lead)
    if lead in ("স", "শ", "ষ"):
        return ("alveolar_fricative", "voiceless", lead)
    if lead in ("ট", "ড", "ড়"):
        return ("retroflex_oral", "voiceless" if lead == "ট" else "modal", lead)
    if lead in ("ঠ", "ঢ", "ঢ়"):
        return ("retroflex_aspirated", "voiceless" if lead == "ঠ" else "breathy", lead)
    if lead in ("ক", "গ"):
        return ("velar_oral", "voiceless" if lead == "ক" else "modal", lead)
    if lead in ("খ", "ঘ"):
        return ("velar_aspirated", "voiceless" if lead == "খ" else "breathy", lead)
    if lead in ("চ", "জ", "য"):
        return ("palatal_oral", "voiceless" if lead == "চ" else "modal", lead)
    if lead in ("ছ", "ঝ"):
        return ("palatal_aspirated", "voiceless" if lead == "ছ" else "breathy", lead)
    if lead == "হ":
        return ("glottal_open", "breathy", lead)
    if lead in ("উ", "ঊ", "ও", "ঔ"):
        return ("vowel_rounded", "modal", lead)
    return ("vowel_open", "modal", lead)


def _enrich_placement_cues(word: str, base_bn: str, base_en: str) -> tuple[str, str]:
    """Append concise transition cues for consonant clusters (যুক্তবর্ণ) and medial ড়/ঢ় flaps."""
    clean = normalize_bangla_word(word)
    conjunct = CONJUNCT_RE.search(clean)
    if conjunct:
        cluster = conjunct.group(1)
        return (
            f"{base_bn} যুক্তবর্ণ '{cluster}' ভেঙে না ফেলে মসৃণভাবে একসাথে বলুন।",
            f"{base_en} Blend the cluster '{cluster}' smoothly without pausing.",
        )

    tail = clean[1:]
    if "\u09a1\u09bc" in tail or "\u09a2\u09bc" in tail or "ড়" in tail or "ঢ়" in tail:
        return (
            f"{base_bn} শব্দের ভেতরের 'ড়' ধ্বনিতে জিভের ডগা হালকা উল্টে তালুতে ছুঁয়ে ছাড়ুন।",
            f"{base_en} For the internal 'ড়' flap, briefly curl the tongue tip back against the palate.",
        )

    return base_bn, base_en


def _find_carrier_phrase(expected_word: str, sentence_text: str | None) -> str:
    """Build a natural 2-word carrier phrase containing expected_word from its sentence."""
    clean_expected = normalize_bangla_word(expected_word)
    candidate_sentences: list[str] = []
    if sentence_text:
        candidate_sentences.append(sentence_text)
    for item in PREDEFINED_SENTENCES:
        candidate_sentences.append(item["text"])

    for sent in candidate_sentences:
        toks = split_bangla_words(sent)
        if clean_expected in toks:
            idx = toks.index(clean_expected)
            if idx > 0:
                return f"{toks[idx - 1]} {clean_expected}"
            if idx + 1 < len(toks):
                return f"{clean_expected} {toks[idx + 1]}"
    return f"এটি {clean_expected}"


def _build_contrast_word(expected_word: str, spoken_word: str, lead: str) -> str:
    clean_spoken = normalize_bangla_word(spoken_word)
    clean_expected = normalize_bangla_word(expected_word)
    if clean_spoken and clean_spoken != clean_expected:
        return clean_spoken
    curated = REAL_WORD_CONTRASTS.get(clean_expected)
    if curated:
        return curated
    alt = DEFAULT_CONTRASTS.get(lead)
    if alt and len(clean_expected) >= 2:
        return alt + clean_expected[1:]
    return "হাত" if clean_expected != "হাত" else "ভাত"


def _build_position_anchor(expected_word: str, lead: str) -> tuple[str, str, str]:
    clean = normalize_bangla_word(expected_word)
    syls = split_bangla_syllables(clean)
    anchor_word = REAL_ANCHOR_BY_CONSONANT.get(lead, "আম")
    if anchor_word == clean:
        anchor_word = "আমি" if clean != "আমি" else "আম"

    first_syl = syls[0] if syls else clean
    has_final_same = len(clean) >= 2 and clean[-1] == lead
    if has_final_same:
        drill = f"{first_syl} → আ{lead} → {anchor_word} → {clean}"
        cue_bn = f"শুরু ও শেষ উভয় অবস্থানে '{lead}' ধ্বনি অনুশীলন করুন: {drill}"
        cue_en = f"Practice '{lead}' in both initial and final position: {drill}"
        return drill, cue_bn, cue_en

    drill = f"{first_syl} → {anchor_word} → {clean}"
    cue_bn = f"পরিচিত সহজ শব্দ '{anchor_word}' দিয়ে শুরু করে '{clean}' বলুন।"
    cue_en = f"Bridge from familiar word '{anchor_word}' into '{clean}'."
    return drill, cue_bn, cue_en


@dataclass(slots=True)
class ClinicalStep:
    id: str
    stage_type: str
    syllable: str
    contrast_text: str | None
    speech_rate: str
    cue_bn: str
    cue_en: str


@dataclass(slots=True)
class WordTherapyPlan:
    expected_word: str
    spoken_word: str
    mismatch_type: str
    articulation_rig: str
    phonation: str
    articulation_label_bn: str
    articulation_label_en: str
    placement_cue_bn: str
    placement_cue_en: str
    carrier_phrase: str
    steps: list[ClinicalStep]


def build_word_therapy_plan(
    expected_word: str,
    spoken_word: str,
    mismatch_type: str,
    sentence_text: str | None = None,
) -> WordTherapyPlan:
    """Create the 5-step clinical SPT + Minimal-Pair + Mouth-Cue therapy sequence."""
    clean_expected = normalize_bangla_word(expected_word)
    clean_spoken = normalize_bangla_word(spoken_word)
    rig_id, phonation, lead = classify_bangla_articulation(clean_expected)
    profile = RIG_PROFILES[rig_id]
    cue_bn, cue_en = _enrich_placement_cues(
        clean_expected,
        profile["cue_bn"],
        profile["cue_en"],
    )

    contrast_word = _build_contrast_word(clean_expected, clean_spoken, lead)
    position_drill, pos_cue_bn, pos_cue_en = _build_position_anchor(clean_expected, lead)
    carrier = _find_carrier_phrase(clean_expected, sentence_text)

    steps = [
        ClinicalStep(
            id=f"step-0-pair-{clean_expected}",
            stage_type="minimal_pair",
            syllable=clean_expected,
            contrast_text=contrast_word,
            speech_rate="-10%",
            cue_bn=f"পার্থক্য শুনুন ও বলুন: '{contrast_word}' নয়, '{clean_expected}'।",
            cue_en=f"Hear and contrast: not '{contrast_word}', say '{clean_expected}'.",
        ),
        ClinicalStep(
            id=f"step-1-mouth-{clean_expected}",
            stage_type="mouth_placement",
            syllable=lead,
            contrast_text=None,
            speech_rate="-25%",
            cue_bn=cue_bn,
            cue_en=cue_en,
        ),
        ClinicalStep(
            id=f"step-2-anchor-{clean_expected}",
            stage_type="anchor_position",
            syllable=position_drill,
            contrast_text=None,
            speech_rate="-10%",
            cue_bn=pos_cue_bn,
            cue_en=pos_cue_en,
        ),
        ClinicalStep(
            id=f"step-3-target-{clean_expected}",
            stage_type="target_word",
            syllable=clean_expected,
            contrast_text=None,
            speech_rate="-10%",
            cue_bn=f"প্রথমে ধীরে একসাথে বলুন, তারপর নিজে স্পষ্ট করে বলুন: '{clean_expected}'।",
            cue_en=f"Speak slowly with the guide, then independently: '{clean_expected}'.",
        ),
        ClinicalStep(
            id=f"step-4-carrier-{clean_expected}",
            stage_type="carrier_phrase",
            syllable=carrier,
            contrast_text=None,
            speech_rate="-10%",
            cue_bn=f"ছোট বাক্যাংশে স্বাভাবিক গতিতে ব্যবহার করুন: '{carrier}'।",
            cue_en=f"Transfer into a short natural phrase: '{carrier}'.",
        ),
    ]

    return WordTherapyPlan(
        expected_word=clean_expected,
        spoken_word=clean_spoken,
        mismatch_type=mismatch_type,
        articulation_rig=rig_id,
        phonation=phonation,
        articulation_label_bn=profile["label_bn"],
        articulation_label_en=profile["label_en"],
        placement_cue_bn=cue_bn,
        placement_cue_en=cue_en,
        carrier_phrase=carrier,
        steps=steps,
    )
