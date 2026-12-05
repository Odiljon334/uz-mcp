# Known issues (GitHub issue candidates — good first issue)
1. transliterate: adjacent quotes without space — `‘bobo’‘bola’` -> `‘бобўъбола’` (expected `‘бобо’‘бола’`). Source: Codex review round 5.
2. transliterate: double apostrophe — `aʼ'lo` -> `аъъло` (expected `аъ'ло`). Source: Codex review round 5.
3. transliterate: Russian loanword coverage is dictionary-based (src/lib/translitExceptions.ts) — add entries.
