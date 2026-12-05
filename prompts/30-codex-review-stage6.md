You are the reviewer for uz-mcp (read-only: do NOT modify files). Stage 6 (docs/CI/packaging) is uncommitted: README.md, CONTRIBUTING.md, CHANGELOG.md, LICENSE, .github/, package.json (git status/diff). Task: prompts/29-agy-stage6.md.
Check:
1. README accuracy: every example call/output matches what the server REALLY returns (run node dist/index.js via an SDK stdio client, or read src/server.ts carefully); tool names/args match schemas; no claim the code does not back (coverage years, sources, verification). Uzbek section is correct Uzbek Latin.
2. Install snippets: Claude Code, Cursor, Codex CLI, Gemini CLI config formats are correct per their current official docs.
3. CI workflow will actually pass on GitHub (node matrix vs engines >=20.10, npm ci needs lockfile, smoke script works headless, action versions exist).
4. package.json publish-readiness (files, bin, prepublishOnly, repository URLs consistent).
ACCEPTANCE: PASS if no wrong claim / broken snippet / CI that would fail. Wording = NIT.
Output: findings (BUG/NIT, file:line, issue -> fix), then PASS or FIX-REQUIRED. Max 250 words.
