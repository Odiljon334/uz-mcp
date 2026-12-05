You are the coder for uz-mcp. Reviewer findings for stage 6 docs: prompts/30-codex-review-stage6.out.txt. Fix ALL 6 BUGs and the NIT, docs only (README.md both languages, CONTRIBUTING.md). Specifically:
1. Calendar coverage wording (EN + UZ): fixed statutory holidays verified from 2000; Hayit + decree transfers + weekend rollovers verified for 2023-2026; outside that only those movable parts are known:false; before 2000 verified:false.
2. validate_id: describe `warnings` (e.g. shared code 70 -> valid:true + warning) separately from `valid:false` failures.
3. convert_currency: UZS<->UZS uses rate 1 without calling CBU; all other pairs use the CBU rate for the effective date.
4. Cursor link -> https://cursor.com/guides/coding-agent-mcp (keep snippet).
5. CONTRIBUTING: contributors need Node ^20.19.0 || >=22.12.0 (dev tooling); runtime users need >=20.10.
6. All links to SOURCES.md, KNOWN_ISSUES.md, CONTRIBUTING.md etc. -> absolute https://github.com/Odiljon334/uz-mcp/blob/main/... in both languages.
7. NIT: Uzbek opening phrase.
Verify: npm test, npm run build, npm pack --dry-run unchanged contents. Do NOT git commit. Do not touch SPEC.md, TODO_PLAN.md, KNOWN_ISSUES.md, prompts/. Print changes, pass/fail.
