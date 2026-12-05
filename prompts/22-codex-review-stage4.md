You are the reviewer for uz-mcp (read-only: do NOT modify files). Stage 4 is new and uncommitted: src/data/*, src/lib/regions.ts, src/lib/calendar.ts, tests/regions.test.ts, tests/calendar.test.ts. Task: prompts/21-agy-stage4.md. Coder report + sources: prompts/21-agy-stage4.out.txt and src/data/SOURCES.md.
This stage is DATA-heavy; wrong facts are the main risk. FACT-CHECK against the cited sources / web:
1. Region and district counts per region (current 2025-2026 administrative division), a sample of 15 SOATO codes across regions, recently created districts (e.g. Yangihayot, Davlatobod, Yangi Namangan, Bo'zatov, Tuproqqal'a, Bandixon).
2. Labor Code Art. 208 holiday list; Ramazon/Qurbon hayiti dates and transfer days for 2023-2026 vs the cited decrees (check that each decree actually concerns the year it is used for — e.g. a decree dated Dec 2025 used for 2025?).
3. Code: fuzzy search quality (Latin/Cyrillic/Russian, apostrophe variants), isWorkingDay for 5- vs 6-day weeks, unknown years -> known:false and never a guess; JSON data actually loads when built (tsc output / import path; does dist/ include the json?).
ACCEPTANCE: PASS if no wrong fact in shipped data and no BUG. Missing optional fields = NIT.
Output: findings (WRONG-FACT/BUG/NIT, file:line, claim -> actual, source), then PASS or FIX-REQUIRED. Max 300 words.
