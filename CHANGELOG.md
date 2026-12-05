# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-05

### Added

- Stdio MCP server (`uz-mcp`) exposing 7 Uzbekistan data and utility tools:
  - `cbu_exchange_rates`: live and historical Central Bank of Uzbekistan (CBU) exchange rates with in-memory TTL caching.
  - `convert_currency`: conversions between UZS and CBU-listed currencies (and cross-rates via UZS).
  - `transliterate`: bidirectional Uzbek Latin <-> Cyrillic script conversion with digraphs, modifier apostrophes, iotated vowels, and Russian loanword stem exceptions.
  - `number_to_words_uz`: integer-to-words converter up to +/-999 trillion in Latin or Cyrillic script with optional `so'm` / `сўм` currency suffix.
  - `validate_id`: validation and normalization for Uzbekistan phone numbers (`+998`), PINFL/JSHSHIR (14-digit checksum, birth date, sex, region code), STIR/INN (9-digit), and biometric passports / ID cards.
  - `uz_regions`: lookup and fuzzy search across 14 top-level regions and 208 districts/cities with official SOATO codes in Uzbek Latin, Uzbek Cyrillic, and Russian.
  - `uz_calendar`: working-day checks (5-day and 6-day workweeks) and public holidays under Labor Code Article 208 (and Article 131 for 2000–2023-04-29), including verified 2023–2026 Hayit dates, presidential decree transfers, and rollovers.
- Bundled datasets (`src/data/regions.json`, `src/data/calendar.json`) with documented official sources in `src/data/SOURCES.md`.
- Unit test suite (`vitest`) and end-to-end stdio MCP smoke test (`scripts/smoke.mjs`).
