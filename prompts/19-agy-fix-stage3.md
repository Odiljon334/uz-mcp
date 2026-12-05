You are the coder for uz-mcp. Reviewer findings for stage 3: prompts/18-codex-review-stage3.out.txt. Fix all in src/lib/cbu.ts with a regression test each (mocked fetch only):
1. Timeout must cover the WHOLE request including reading/parsing the body: keep the AbortController timer alive until JSON is fully parsed, then clear it. Stalled body -> CbuError code TIMEOUT.
2. A network error while reading the body (stream reset / TypeError from response.text()/json()) counts as a network error -> retry once. Only real parse failures of a fully received body -> INVALID_JSON. Still no retry on HTTP 4xx.
3. Money math must be exact decimal: do NOT multiply floats. Represent amounts and rates as scaled BigInt (or a tiny decimal helper) and round HALF-UP to 2 decimals. 1.50 USD @ 12084.47 -> 18126.71. Same-currency conversion returns the amount unchanged (no Infinity for Number.MAX_VALUE). Reject non-finite amount input.
4. Rate <= 0, NaN or Nominal <= 0 in an API row -> CbuError INVALID_RESPONSE (never Infinity).
5. If a row lacks a parseable Date, do NOT fall back to the requested date: throw CbuError INVALID_RESPONSE ('effective rate date missing').
Run npm test and npm run typecheck until both pass. Do NOT git commit. Do not touch SPEC.md, TODO_PLAN.md, KNOWN_ISSUES.md, prompts/. Print changes, test count, pass/fail.
