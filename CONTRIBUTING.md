# Contributing to uz-mcp

## Development Setup

Requirements: Node.js `^20.19.0 || >=22.12.0` and npm for development tooling (Vitest 3 / Vite 7); runtime users of the published package require Node.js `>=20.10`.

```bash
git clone https://github.com/Odiljon334/uz-mcp.git
cd uz-mcp
npm ci
npm run typecheck
npm test
npm run build
node scripts/smoke.mjs
```

## Verification Policy

Every data addition or correction requires a verifiable primary or official source URL (for example `lex.uz`, `stat.uz`, `cbu.uz`, or an official Ministry/Uzinfocom classifier). Do not guess, extrapolate, or invent unissued codes or future decrees.

## Adding Data or Rules

### 1. Transliteration Exceptions (`src/lib/translitExceptions.ts`)

1. Provide a source link (official Uzbek orthography dictionary, `imlo.uz`, or Cabinet of Ministers resolution) in your PR description.
2. Add the stem mapping to `LATIN_STEMS` and/or `CYRILLIC_STEMS` in `src/lib/translitExceptions.ts` (if the word takes Uzbek suffixes, check `LATIN_SUFFIXES` / `CYRILLIC_SUFFIXES` as well).
3. Add test cases covering both base and inflected forms in `tests/transliterate.test.ts`.
4. Run `npm test`.

### 2. Regions, Districts, Cities, and SOATO Codes (`src/data/regions.json`)

1. Provide an official source link (Stat.uz MHOBT/SOATO classifier, Uzinfocom Digital Health IG, or `lex.uz` administrative-territorial resolution).
2. Update `src/data/regions.json` preserving the entry schema:
   - Top-level region (`type: "region"`): `soato` (4 digits), `name_uz`, `name_uz_cyrl`, `name_ru`, `type`, `admin_center` (no `parent_soato`).
   - District or district-level city (`type: "district" | "city"`): `soato` (7 digits), `name_uz`, `name_uz_cyrl`, `name_ru`, `type`, `parent_soato` (no `admin_center`).
   - Exclude `shaharcha` settlements and unissued SOATO codes.
3. Document the source URL and retrieval date in `src/data/SOURCES.md`.
4. Add or update assertions in `tests/regions.test.ts` and run `npm test`.

### 3. Holiday Years and Decrees (`src/data/calendar.json`)

1. Wait until the official Presidential Decree(s) (`PF-*`, `PQ-*`) for that year are published on `lex.uz`. Do not add estimated lunar/Hayit dates or assumed transfers.
2. Add the year entry under `verifiedYears` in `src/data/calendar.json` with:
   - `movableHolidays`: `date`, `kind` (`"ramazon_hayiti"` or `"qurbon_hayiti"`), localized names (`name_uz`, `name_uz_cyrl`, `name_ru`, `name_en`), `decree`, and `sourceUrl`.
   - `additionalDays`: `date`, `week` (`"all"`, `5`, or `6`), `decree`, and `sourceUrl`.
   - `transfers`: `from`, `to`, `week` (`5` or `6`), `decree`, and `sourceUrl`.
3. Add the decree references and `lex.uz` URLs to `src/data/SOURCES.md`.
4. Add unit tests for the new year's holidays, transfers, and rollovers in `tests/calendar.test.ts` and run `npm test`.

## Pull Request Checklist

- [ ] Official source URL is included in the PR (and in `src/data/SOURCES.md` for dataset changes).
- [ ] Tests added or updated for the change.
- [ ] `npm run typecheck` passes.
- [ ] `npm test` passes.
- [ ] `npm run build` succeeds.
- [ ] `node scripts/smoke.mjs` succeeds.
