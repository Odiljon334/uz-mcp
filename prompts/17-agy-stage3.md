You are the coder for uz-mcp. Read SPEC.md. Do ONLY stage 3: src/lib/cbu.ts + tests/cbu.test.ts.
Source: Central Bank of Uzbekistan public JSON API (no key):
- all rates today: https://cbu.uz/uz/arkhiv-kursov-valyut/json/
- one currency: https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/
- by date: https://cbu.uz/uz/arkhiv-kursov-valyut/json/all/YYYY-MM-DD/ and /json/USD/YYYY-MM-DD/
Fetch each URL once yourself to learn the exact response shape (fields like Ccy, Rate, Nominal, Diff, Date, CcyNm_UZ...). Save 2 small real responses as test fixtures in tests/fixtures/.
API:
1. getRates({ currency?: string, date?: string(YYYY-MM-DD), fetch?: typeof fetch }) -> { date, rates: [{ code, name_uz, name_ru, name_en, nominal, rate (UZS per 1 unit, i.e. Rate/Nominal as number), diff }] }. Validate date format and not in the future (Asia/Tashkent). Unknown currency -> clear error.
2. convertCurrency({ amount, from, to, date?, fetch? }) -> { amount, from, to, result, rate_date, rates_used }. UZS is the base (rate 1). Cross rates via UZS. Round result to 2 decimals.
3. Robustness: 10s timeout via AbortController, 1 retry on network error, in-memory cache keyed by URL (TTL 1h), parse numbers that may come as strings with commas, throw a typed CbuError with a clear message on non-200/invalid JSON. fetch is injectable; tests NEVER hit the network (use fixtures + mocked fetch).
Tests: at least 12 (happy path, specific currency, by date, nominal > 1 e.g. IDR/JPY style, cross conversion EUR->USD, UZS->USD, unknown currency, bad date, future date, HTTP 500, invalid JSON, timeout, cache hit).
Run npm test and npm run typecheck until both pass. Do NOT git commit. Do not touch SPEC.md, TODO_PLAN.md, KNOWN_ISSUES.md, prompts/. Print files, response shape you observed, test count, pass/fail.
