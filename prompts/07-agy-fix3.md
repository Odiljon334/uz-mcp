You are the coder for uz-mcp. Reviewer round 3: prompts/06-codex-review3.out.txt. The lookahead-based quote logic keeps producing edge-case bugs. REPLACE it (delete the lookahead + word list) with this simple deterministic contract for Latin->Cyrillic apostrophe-like chars (' ‘ ’ ` ʻ ʼ):
A. ʻ (U+02BB) and ʼ (U+02BC): always letter modifiers (after o/g -> ў/ғ; after other letters -> ъ).
B. Inside a word (letter before AND letter after): modifier (o->ў, g->ғ, otherwise ъ).
C. At word end after g/G: modifier -> ғ/Ғ (tog‘, ulug‘, yog').
D. At word end after o/O, or at word start, or not adjacent to a letter: punctuation, keep the char unchanged.
E. Line breaks/whitespace reset everything; no state carried across words.
Expected: ‘tog‘ yonbag‘ri’ -> ‘тоғ ёнбағри’; ‘ulug‘ zot’ -> ‘улуғ зот’; ‘bobo\nva bobo’ -> ‘бобо\nва бобо’; 'bobo' -> 'бобо'; togʻ -> тоғ; O'zbekiston -> Ўзбекистон; ta'lim -> таълим.
Also fix:
F. translitExceptions suffix matching: allow CHAINS of known suffixes (recursive), plus add suffixes miz, imiz, ingiz, dir, dagi, mizda, si, ni, lari. aksiyamizda -> акциямизда, obyektimizdir -> объектимиздир.
G. Hard sign case: ъ is uppercase only if BOTH neighbours are uppercase (podYezd -> подъЕзд, MAS'UL -> МАСЪУЛ).
H. Add dictionary entries kompyuter<->компьютер, shpris<->шприц.
I. Add a doc comment at top of transliterate.ts stating contract A-E and that genuinely ambiguous quoting like ‘TOG’ is a known limitation.
Regression tests for every expected line above. Run npm test and npm run typecheck until both pass. Do NOT git commit. Do not touch SPEC.md, TODO_PLAN.md, prompts/. Print changes per item, test count, pass/fail.
