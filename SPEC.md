# uz-mcp — Uzbekistan data hub for AI agents (MCP server)
One `npx uz-mcp` gives Claude/Cursor/Codex/Gemini reliable tools for Uzbekistan-specific data. Public sources only, no API keys. MIT.

## Tools (v0.1)
1. `cbu_exchange_rates` — official Central Bank rates (https://cbu.uz/uz/arkhiv-kursov-valyut/json/ , by date: /json/all/YYYY-MM-DD/). Args: currency? date?
2. `convert_currency` — amount from/to UZS using CBU rate for date.
3. `transliterate` — Uzbek Latin <-> Cyrillic (correct rules: sh/ch/ng/o'/g', ц, ё/ю/я, е at word start -> ye, ъ -> ').
4. `number_to_words_uz` — 1250000 -> "bir million ikki yuz ellik ming" (+ optional "so'm"), for contracts/invoices. Latin and Cyrillic.
5. `validate_id` — phone (+998 operators), STIR/INN (9 digits), PINFL/JSHSHIR (14 digits, checksum), passport series; returns {valid, normalized, details}.
6. `uz_regions` — viloyatlar/tumanlar list with SOATO codes (bundled static JSON), search by name.
7. `uz_calendar` — official public holidays & working-day check for a date.

## Rules
- TypeScript, Node >=20, @modelcontextprotocol/sdk, stdio transport. Zero runtime deps beyond SDK + zod.
- Pure functions in src/lib/*, MCP wiring in src/server.ts. Every lib fn has vitest tests. Network fns: fetch injected, tests mock it.
- README in English + Uzbek section. Install snippets for Claude Code, Cursor, Codex, Gemini.
