"""Bangla sentence normalization and DP word-sequence alignment for mismatch mapping."""

from dataclasses import dataclass
import re
import unicodedata

PUNCT_AND_ZW_RE = re.compile(r"[।,!?.;:\"'()\[\]{}—–\-_/\\|\u200b-\u200d\ufeff]+")
BANGLA_SYLLABLE_RE = re.compile(
    r"[\u0985-\u09B9\u09DC-\u09DF]\u09BC?"
    r"(?:\u09CD[\u0995-\u09B9\u09DC-\u09DF]\u09BC?)*"
    r"[\u09BE-\u09CC\u09D7\u0981-\u0983]*"
)

DELETE_COST = 1.15
INSERT_COST = 1.15


def normalize_bangla_word(word: str) -> str:
    """Normalize Bangla Unicode to NFC and strip punctuation and zero-width characters."""
    nfc = unicodedata.normalize("NFC", word)
    return PUNCT_AND_ZW_RE.sub("", nfc).strip()


def split_bangla_words(text: str) -> list[str]:
    """Tokenize Bangla text into normalized non-empty words."""
    nfc = unicodedata.normalize("NFC", text)
    cleaned = PUNCT_AND_ZW_RE.sub(" ", nfc)
    return [tok for tok in cleaned.split() if tok]


def split_bangla_syllables(word: str) -> list[str]:
    """Segment a Bangla word into readable akshara/syllable units."""
    matches = BANGLA_SYLLABLE_RE.findall(normalize_bangla_word(word))
    return matches if matches else list(word)


def _char_edit_distance(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)

    prev = list(range(len(b) + 1))
    for i, ch_a in enumerate(a, start=1):
        curr = [i]
        for j, ch_b in enumerate(b, start=1):
            cost = 0 if ch_a == ch_b else 1
            curr.append(min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    return prev[-1]


def _substitution_cost(expected: str, spoken: str) -> float:
    if expected == spoken:
        return 0.0
    max_len = max(len(expected), len(spoken), 1)
    norm_dist = _char_edit_distance(expected, spoken) / max_len
    return 0.45 + norm_dist


def detect_error_pattern(spoken: str, expected: str) -> str:
    """Summarize the first differing Bangla syllable pair between spoken and expected."""
    if not spoken:
        return f"{expected} → ∅"
    s_syls = split_bangla_syllables(spoken)
    e_syls = split_bangla_syllables(expected)
    for idx in range(max(len(s_syls), len(e_syls))):
        s_tok = s_syls[idx] if idx < len(s_syls) else None
        e_tok = e_syls[idx] if idx < len(e_syls) else None
        if s_tok != e_tok and e_tok:
            return f"{e_tok} → {s_tok or '∅'}"
    return f"{expected} ≠ {spoken}"


@dataclass(slots=True)
class AlignedWordToken:
    index: int
    spoken: str
    expected: str
    status: str  # matched | substituted | omitted | extra
    is_wrong: bool
    error_pattern: str | None = None


@dataclass(slots=True)
class ComparisonResult:
    desired_sentence: str
    spoken_transcript: str
    total_words: int
    matched_count: int
    wrong_count: int
    accuracy_pct: int
    easy_sounds: list[str]
    tokens: list[AlignedWordToken]


def align_bangla_sentences(desired_sentence: str, spoken_text: str) -> ComparisonResult:
    """Align spoken Bangla words to a desired sentence via character-weighted DP."""
    expected_words = split_bangla_words(desired_sentence)
    spoken_words = split_bangla_words(spoken_text)

    n = len(expected_words)
    m = len(spoken_words)

    dp = [[0.0] * (m + 1) for _ in range(n + 1)]
    back = [[""] * (m + 1) for _ in range(n + 1)]

    for i in range(1, n + 1):
        dp[i][0] = i * DELETE_COST
        back[i][0] = "O"  # omitted
    for j in range(1, m + 1):
        dp[0][j] = j * INSERT_COST
        back[0][j] = "E"  # extra

    for i in range(1, n + 1):
        exp = expected_words[i - 1]
        for j in range(1, m + 1):
            spk = spoken_words[j - 1]
            diag_cost = dp[i - 1][j - 1] + _substitution_cost(exp, spk)
            omit_cost = dp[i - 1][j] + DELETE_COST
            extra_cost = dp[i][j - 1] + INSERT_COST

            best = min(diag_cost, omit_cost, extra_cost)
            dp[i][j] = best
            if best == diag_cost:
                back[i][j] = "M" if exp == spk else "S"
            elif best == omit_cost:
                back[i][j] = "O"
            else:
                back[i][j] = "E"

    aligned_raw: list[tuple[str, str, str]] = []
    i, j = n, m
    while i > 0 or j > 0:
        op = back[i][j]
        if op in ("M", "S"):
            aligned_raw.append((op, spoken_words[j - 1], expected_words[i - 1]))
            i -= 1
            j -= 1
        elif op == "O":
            aligned_raw.append(("O", "", expected_words[i - 1]))
            i -= 1
        else:
            aligned_raw.append(("E", spoken_words[j - 1], ""))
            j -= 1

    aligned_raw.reverse()

    tokens: list[AlignedWordToken] = []
    easy_seen: list[str] = []
    matched_count = 0
    wrong_count = 0

    for idx, (op, spk, exp) in enumerate(aligned_raw):
        if op == "M":
            matched_count += 1
            for syl in split_bangla_syllables(exp):
                if syl and syl not in easy_seen:
                    easy_seen.append(syl)
            tokens.append(
                AlignedWordToken(
                    index=idx,
                    spoken=spk,
                    expected=exp,
                    status="matched",
                    is_wrong=False,
                )
            )
        elif op == "S":
            wrong_count += 1
            tokens.append(
                AlignedWordToken(
                    index=idx,
                    spoken=spk,
                    expected=exp,
                    status="substituted",
                    is_wrong=True,
                    error_pattern=detect_error_pattern(spk, exp),
                )
            )
        elif op == "O":
            wrong_count += 1
            tokens.append(
                AlignedWordToken(
                    index=idx,
                    spoken="",
                    expected=exp,
                    status="omitted",
                    is_wrong=True,
                    error_pattern=detect_error_pattern("", exp),
                )
            )
        else:
            tokens.append(
                AlignedWordToken(
                    index=idx,
                    spoken=spk,
                    expected="",
                    status="extra",
                    is_wrong=False,
                )
            )

    total_words = len(expected_words)
    accuracy_pct = int(round((matched_count / total_words) * 100)) if total_words > 0 else 100
    easy_sounds = easy_seen[:6] if easy_seen else ["মা", "মু", "মো"]

    return ComparisonResult(
        desired_sentence=" ".join(expected_words),
        spoken_transcript=" ".join(spoken_words),
        total_words=total_words,
        matched_count=matched_count,
        wrong_count=wrong_count,
        accuracy_pct=accuracy_pct,
        easy_sounds=easy_sounds,
        tokens=tokens,
    )
