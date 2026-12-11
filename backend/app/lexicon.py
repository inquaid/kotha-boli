"""Clinical 5-step SPT + Minimal-Pair + Mouth-Animation lexicon for the 32 Bangla sentences."""

from dataclasses import dataclass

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
        "cue_bn": "দুই ঠোঁট একসাথে হালকা চেপে ধরে পরিষ্কারভাবে খুলে বলুন।",
        "cue_en": "Press both lips gently together, then release crisply.",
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
        "cue_bn": "জিভের ডগা উপরের সামনের দাঁতের ভেতরের দিকে ছুঁয়ে পরিষ্কারভাবে ছাড়ুন।",
        "cue_en": "Touch the tongue tip lightly behind the upper front teeth, then release.",
    },
    "dental_aspirated": {
        "label_bn": "দাঁতে জিভ + উষ্ণ শ্বাস",
        "label_en": "Dental with breath release",
        "cue_bn": "জিভের ডগা উপরের দাঁতের পেছনে লাগিয়ে শ্বাসের ঝাপটা সহ ছাড়ুন।",
        "cue_en": "Place tongue tip behind upper teeth and release with an audible breath.",
    },
    "alveolar_liquid": {
        "label_bn": "জিভের ডগা + দাঁতের মাড়ি",
        "label_en": "Alveolar ridge contact",
        "cue_bn": "জিভের ডগা উপরের দাঁতের ঠিক পেছনের উঁচু মাড়িতে ছুঁয়ে মসৃণভাবে বলুন।",
        "cue_en": "Tap the tongue tip against the gum ridge right behind the upper teeth.",
    },
    "alveolar_nasal": {
        "label_bn": "মাড়িতে জিভ + নাকের ধ্বনি",
        "label_en": "Alveolar nasal resonance",
        "cue_bn": "জিভের ডগা উপরের মাড়িতে লাগিয়ে নাক দিয়ে মসৃণ ধ্বনি বের করুন।",
        "cue_en": "Touch the alveolar ridge with the tongue tip while humming through the nose.",
    },
    "retroflex": {
        "label_bn": "জিভ হালকা উল্টে তালুতে",
        "label_en": "Retroflex curled tongue tip",
        "cue_bn": "জিভের ডগা একটু পেছনে বাঁকিয়ে শক্ত তালুর সামনের অংশে ছুঁয়ে ছাড়ুন।",
        "cue_en": "Curl the tongue tip slightly back to touch the front hard palate, then release.",
    },
    "velar": {
        "label_bn": "জিভের পেছন + নরম তালু",
        "label_en": "Velar back-tongue lift",
        "cue_bn": "জিভের ডগা নিচে রেখে পেছনের অংশ উপরের নরম তালুতে তুলে বলুন।",
        "cue_en": "Keep the tongue tip low and lift the back of the tongue to the soft palate.",
    },
    "palatal_open": {
        "label_bn": "খোলা মুখ ও মসৃণ শ্বাস",
        "label_en": "Palatal / open airflow",
        "cue_bn": "মুখ আরামদায়কভাবে খুলে জিভের মাঝখান তালুর কাছে রেখে মসৃণ শ্বাসে বলুন।",
        "cue_en": "Open the mouth comfortably and release a steady, smooth airflow.",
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
    "ঝ": "জ",
    "শ": "স",
    "স": "হ",
    "হ": "স",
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
    "ঝ": "ঝড়",
    "শ": "শীত",
    "স": "সাদা",
    "হ": "হাত",
}


def unique_lexicon_words() -> list[str]:
    """Return sorted unique NFC-normalized Bangla words across all 32 sentences."""
    words: set[str] = set()
    for item in PREDEFINED_SENTENCES:
        for tok in split_bangla_words(item["text"]):
            words.add(tok)
    return sorted(words)


def classify_bangla_articulation(word: str) -> tuple[str, str, str]:
    """Return (rig_id, phonation, lead_consonant) for a Bangla target word."""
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
    if lead in ("ল", "র", "স"):
        return ("alveolar_liquid", "voiceless" if lead == "স" else "modal", lead)
    if lead == "ন":
        return ("alveolar_nasal", "nasal", lead)
    if lead in ("ট", "ঠ", "ড", "ঢ", "ড়", "ঢ়"):
        phon = "breathy" if lead in ("ঢ", "ঢ়") else ("voiceless" if lead in ("ট", "ঠ") else "modal")
        return ("retroflex", phon, lead)
    if lead in ("ক", "খ", "গ", "ঘ"):
        phon = "breathy" if lead == "ঘ" else ("voiceless" if lead in ("ক", "খ") else "modal")
        return ("velar", phon, lead)
    if lead in ("চ", "ছ", "জ", "ঝ", "শ", "ষ", "হ"):
        phon = "breathy" if lead == "ঝ" else ("voiceless" if lead in ("চ", "ছ", "শ", "ষ", "হ") else "modal")
        return ("palatal_open", phon, lead)
    return ("palatal_open", "modal", lead)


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
    alt = DEFAULT_CONTRASTS.get(lead)
    if alt and len(clean_expected) >= 2:
        return alt + clean_expected[1:]
    return "হাত" if clean_expected != "হাত" else "ভাত"


def _build_position_anchor(expected_word: str, lead: str) -> tuple[str, str, str]:
    clean = normalize_bangla_word(expected_word)
    syls = split_bangla_syllables(clean)
    anchor_word = REAL_ANCHOR_BY_CONSONANT.get(lead, "মা")
    if anchor_word == clean:
        anchor_word = "আমি" if clean != "আমি" else "মা"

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
            speech_rate="-20%",
            cue_bn=profile["cue_bn"],
            cue_en=profile["cue_en"],
        ),
        ClinicalStep(
            id=f"step-2-anchor-{clean_expected}",
            stage_type="anchor_position",
            syllable=position_drill,
            contrast_text=None,
            speech_rate="-15%",
            cue_bn=pos_cue_bn,
            cue_en=pos_cue_en,
        ),
        ClinicalStep(
            id=f"step-3-target-{clean_expected}",
            stage_type="target_word",
            syllable=clean_expected,
            contrast_text=None,
            speech_rate="-15%",
            cue_bn=f"প্রথমে ধীরে একসাথে বলুন, তারপর নিজে স্পষ্ট করে বলুন: '{clean_expected}'।",
            cue_en=f"Speak slowly with the guide, then independently: '{clean_expected}'.",
        ),
        ClinicalStep(
            id=f"step-4-carrier-{clean_expected}",
            stage_type="carrier_phrase",
            syllable=carrier,
            contrast_text=None,
            speech_rate="+0%",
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
        placement_cue_bn=profile["cue_bn"],
        placement_cue_en=profile["cue_en"],
        carrier_phrase=carrier,
        steps=steps,
    )
