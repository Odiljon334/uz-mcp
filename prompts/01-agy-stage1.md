You are the coder for uz-mcp. Read SPEC.md and TODO_PLAN.md first.
Do ONLY stage 1:
1. Scaffold: package.json (name uz-mcp, type module, bin uz-mcp -> dist/index.js, scripts: build=tsc, test=vitest run, typecheck=tsc --noEmit), tsconfig (strict, NodeNext, outDir dist, exclude tests from build), .gitignore (node_modules, dist). Deps: @modelcontextprotocol/sdk, zod. Dev: typescript, vitest, @types/node. Run npm install.
2. src/lib/transliterate.ts: export latinToCyrillic(s), cyrillicToLatin(s). Correct Uzbek rules: sh/ch digraphs, o' g' (accept apostrophe variants ' ʻ ’ ` ʼ) <-> ў ғ, ts <-> ц where appropriate, ё/ю/я/е (Cyrillic е at word start or after vowel/ъ/ь -> ye), ъ <-> ', ь dropped, ҳ<->h, қ<->q. Preserve case (SH, Sh, sh). Apostrophe separating s and h (e.g. Is'hoq) must NOT become ш. Normalize all apostrophe variants in output to the ASCII ' by default.
3. src/lib/numberToWords.ts: numberToWordsUz(n: number|bigint, opts?: {script?: 'latin'|'cyrillic', currency?: boolean}) up to 999 trillion; throw RangeError beyond or for non-integers. 0 -> nol, negatives -> minus ..., currency appends so'm / сўм. Examples: 1250000 -> bir million ikki yuz ellik ming; 101 -> bir yuz bir; 2026 -> ikki ming yigirma olti; 1000 -> bir ming.
4. Vitest tests in tests/: at least 15 cases each, including edge cases (empty string, mixed case, punctuation, digits inside text, 0, 1000, 1000000, 999999999999, negative, non-integer).
5. Run npm test and npm run typecheck until both pass.
Do NOT build the MCP server yet. Do NOT git commit. Do not touch SPEC.md, TODO_PLAN.md, prompts/.
At the end print: files created, test count, pass/fail.
