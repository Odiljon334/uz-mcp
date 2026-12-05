You are the coder for uz-mcp. Reviewer findings for stage 2: prompts/12-codex-review-stage2.out.txt. Fix all in src/lib/validate.ts with a regression test each:
1. validatePhone: accept international prefix 00 998 ... (normalize to +998...).
2. validatePhone: normalize any Unicode decimal digit (\p{Nd}: Arabic-Indic, full-width, etc.) to ASCII before parsing; treat nonbreaking hyphen/space and other dash/space variants as separators.
3. Code 70 = Uztelecom (UzMobile) MOBILE, not Tashkent landline. Re-derive mobile codes from Google libphonenumber 998 carrier data; where carrier data uses longer prefixes (e.g. 9986135), support longest-prefix match for operator naming.
4. validatePinfl: "today" must be computed in Asia/Tashkent (UTC+5); accept an optional injectable `now: Date` for tests; if now is null/invalid, fall back to current time — never throw, never skip the future check.
5. validatePassport: check length/characters AFTER per-character Cyrillic homoglyph mapping but BEFORE any toUpperCase that can change length; reject anything that is not exactly [A-Z]{2}\d{7} (ß1234567 must be invalid). Use per-char uppercase that preserves length.
Also fix the PINFL first-digit century mapping per the review (1/2 = 1800s, 3/4 = 1900s, 5/6 = 2000s) if the code differs.
Run npm test and npm run typecheck until both pass. Do NOT git commit. Do not touch SPEC.md, TODO_PLAN.md, KNOWN_ISSUES.md, prompts/. Print changes per item, test count, pass/fail.
