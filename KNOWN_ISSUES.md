# Known issues (GitHub issue candidates — good first issue)
1. transliterate: adjacent quotes without space — `‘bobo’‘bola’` -> `‘бобўъбола’` (expected `‘бобо’‘бола’`). Source: Codex review round 5.
2. transliterate: double apostrophe — `aʼ'lo` -> `аъъло` (expected `аъ'ло`). Source: Codex review round 5.
3. transliterate: Russian loanword coverage is dictionary-based (src/lib/translitExceptions.ts) — add entries.
4. validatePhone is lenient with odd parenthesis placement: `(+99) 8 90 123 45 67` is accepted as `+998901234567` (should require exactly `(+998)`). Source: Codex stage-2 final review.
5. validatePinfl: an injected `now` far beyond year 9999 (e.g. `+010000-01-01`) breaks the future-date check. Out of scope.
6. validatePhone code 70 is shared (Uztelecom mobile + Tashkent-region landlines) -> returned as type 'unknown' with a warning.
