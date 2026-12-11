# Design System: Kotha Boli (Clinical Paper)

## Palette & Surfaces

- **Clinical Paper Ground**: Warm off-white background (`--background`), crisp elevated cards (`--card`), deep forest clinical primary (`--primary`), and high-legibility dark ink (`--foreground`).
- **Semantic Cues**: Calm amber cue tokens (`--cue-surface`, `--cue-foreground`) highlight mispronounced words and live AI recalibrations without harsh red X failure marks. Positive emerald (`--positive-surface`, `--positive-foreground`) marks detected easy sounds and mastered words.

## Typography & Hierarchy

- **Display**: `Figtree` (`--font-display`)
- **UI Body**: `Atkinson Hyperlegible` (`--font-sans`) with `tabular-nums` on all numeric counts
- **Bangla Script**: `Noto Sans Bengali` (`--font-bengali`) with generous line height

## Layout Principles

- **Two Direct Entry Paths**: `/` presents Patient (`/practice`) and Therapist (`/therapist`) without intermediate onboarding wizards or marketing fluff.
- **No Nested Cards**: Inner panels use subtle bordered regions (`bg-muted/25`, `border-border`) inside parent `Card` containers.
- **Gap-Only Spacing**: Uses `flex` and `grid` with explicit `gap-*` utilities instead of margin-based spacing helpers.
- **Zero Em-Dashes in UI Copy**: UI strings use clean punctuation (`·`, `:`, parentheses) without em-dashes or eyebrow kickers.
