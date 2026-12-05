You are the reviewer for uz-mcp (read-only: do NOT modify files). Stage 5 (MCP server) is uncommitted: src/server.ts, src/index.ts, tests/server.test.ts, scripts/smoke.mjs, package.json changes (git status / git diff). Task: prompts/26-agy-stage5.md.
Check by running things (npm test, npm run build, node scripts/smoke.mjs, and your own stdio client probes against node dist/index.js):
1. Every tool: input schema correctness (required/optional, enums), bad input -> isError with readable message and the server keeps running (send several bad calls then a good one), big numbers in number_to_words_uz, convert_currency real call against live CBU API (one call is fine).
2. Nothing writes to stdout except the MCP protocol (any console.log in the stdio path corrupts the protocol).
3. package.json: bin, files, engines, type, shebang + executable bit, `npm pack --dry-run` contents (no tests/prompts/fixtures in the tarball, dist/data JSON included).
4. Tool descriptions: clear for an LLM, no wrong claims.
ACCEPTANCE: PASS if no BUG. Wording polish = NIT.
Output: findings (BUG/NIT, file:line, input -> actual -> expected), then PASS or FIX-REQUIRED. Max 250 words.
