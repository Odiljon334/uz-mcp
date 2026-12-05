You are the coder for uz-mcp. Read SPEC.md. Do ONLY stage 4. Static bundled data, no network at runtime.
A. src/data/regions.json + src/lib/regions.ts:
- All 14 top-level units (12 viloyat + Qoraqalpog'iston Respublikasi + Toshkent shahri) and ALL their tumanlar/shaharlar (district-level), each with: soato code (official SOATO/MHOBT), name_uz (Latin), name_uz_cyrl, name_ru, type ('region'|'district'|'city'), parent soato, admin center where known.
- Build the dataset from an authoritative source you actually fetch (e.g. stat.uz SOATO classifier, lex.uz, or a well-maintained open dataset whose source you cite). Record source URLs + retrieval date in src/data/SOURCES.md. Do NOT invent codes: if a field cannot be sourced, omit it.
- API: listRegions(), listDistricts(regionQuery), findPlace(query) — fuzzy, case-insensitive, matches Latin/Cyrillic/Russian and apostrophe variants (o' oʻ o‘), returns best matches with score.
B. src/lib/calendar.ts:
- Fixed public holidays per Labor Code of Uzbekistan (cite article): Jan 1, Mar 8, Mar 21 (Navro'z), May 9, Sep 1, Oct 1, Dec 8 (+ Dec 31? only if the law says so) — verify the exact list and day counts (e.g. Sep 1 Independence may span days) from lex.uz.
- Movable: Ramazon hayiti and Qurbon hayiti dates ONLY for years you can verify from official decrees (aim 2023-2026); store in data with source URLs. For other years return { known: false } instead of guessing.
- Working-day transfers by annual decree: include only verified years; otherwise do not claim.
- API: getHolidays(year), isWorkingDay(date) -> { working: boolean|null, reason, verified: boolean } (Sat/Sun off for 5-day week; note 6-day week exists — add option week: 5|6).
Tests: >=12 for regions (counts per region sane, all 14 tops present, lookups in 3 scripts, apostrophe variants, unknown -> empty), >=12 for calendar (each fixed holiday, a verified hayit date, unverified year -> known:false, weekend, 6-day week).
Run npm test and npm run typecheck until both pass. Do NOT git commit. Do not touch SPEC.md, TODO_PLAN.md, KNOWN_ISSUES.md, prompts/. Print files, sources, counts (regions/districts), what is verified vs unknown, test count, pass/fail.
