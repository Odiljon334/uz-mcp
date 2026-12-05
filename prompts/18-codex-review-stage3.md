You are the reviewer for uz-mcp (read-only: do NOT modify files). Stage 3 is new and uncommitted: src/lib/cbu.ts, tests/cbu.test.ts, tests/fixtures/ (git status). Task: prompts/17-agy-stage3.md. Coder report incl. observed API shape: prompts/17-agy-stage3.out.txt.
Check, probing real behaviour (you may call the live CBU API a few times to confirm shapes):
1. Correctness: rate = Rate/Nominal; cross conversion math (EUR->USD, USD->JPY, UZS<->X), rounding, weekend/holiday dates (API returns previous business date — is rate_date reported honestly?), unknown currency (API returns [] with 200), date in the future in Asia/Tashkent.
2. Robustness: timeout really aborts, retry only once and only on network errors (not on 4xx), cache key/TTL correct and does not leak across dates/currencies, typed CbuError messages, no unhandled promise rejections.
3. Tests hit no network.
ACCEPTANCE: PASS if no BUG (wrong numbers, crash, network in tests, broken retry/timeout). Style = NIT.
Output: findings (BUG/NIT, file:line, input -> actual -> expected), then PASS or FIX-REQUIRED. Max 250 words.
