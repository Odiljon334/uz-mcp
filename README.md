# uz-mcp

Verified Uzbekistan data and utility tools for AI agents over the Model Context Protocol (MCP).

[O'zbekcha](#ozbekcha)

## Why

LLMs routinely hallucinate Uzbekistan-specific facts: outdated SOATO administrative codes, guessed Hayit holiday dates, wrong presidential day-off transfers, invalid PINFL checksums, broken Uzbek Latin/Cyrillic digraph transliteration (`o'`, `g'`, `sh`, `ch`, `ts`), and stale UZS exchange rates. `uz-mcp` gives agents deterministic tools backed by official Central Bank of Uzbekistan (CBU) APIs, MHOBT/SOATO classifiers, and Labor Code / `lex.uz` decree datasets.

## Installation

Requires Node.js `>=20.10`.

### Claude Code

Per the [Claude Code MCP documentation](https://code.claude.com/docs/en/mcp):

```bash
claude mcp add uz -- npx -y uz-mcp
```

### Cursor

Add to `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global) per the [Cursor MCP guide](https://cursor.com/guides/coding-agent-mcp):

```json
{
  "mcpServers": {
    "uz": {
      "command": "npx",
      "args": ["-y", "uz-mcp"]
    }
  }
}
```

### OpenAI Codex CLI

Add to `~/.codex/config.toml` per the [OpenAI Codex MCP documentation](https://developers.openai.com/codex/mcp):

```toml
[mcp_servers.uz]
command = "npx"
args = ["-y", "uz-mcp"]
```

### Gemini CLI

Add to `~/.gemini/settings.json` (global) or `.gemini/settings.json` (project) per the [Gemini CLI MCP documentation](https://geminicli.com/docs/tools/mcp-server/):

```json
{
  "mcpServers": {
    "uz": {
      "command": "npx",
      "args": ["-y", "uz-mcp"]
    }
  }
}
```

## Tools

All 7 tools are read-only and communicate over stdio. Every example output below was captured directly from running `node dist/index.js`.

| Tool | Arguments | Example Call | Example Output |
| --- | --- | --- | --- |
| `cbu_exchange_rates` | `currency?: string`, `date?: string` (`YYYY-MM-DD`) | `{"currency":"USD","date":"2025-03-01"}` | `{"date":"2025-02-28","rates":[{"code":"USD","name_uz":"AQSH dollari","name_ru":"Доллар США","name_en":"US Dollar","nominal":1,"rate":12877.37,"diff":-2.58}]}` |
| `convert_currency` | `amount: number`, `from: string`, `to: string`, `date?: string` | `{"amount":100,"from":"USD","to":"UZS","date":"2025-03-01"}` | `{"amount":100,"from":"USD","to":"UZS","result":1287737,"rate_date":"2025-02-28","rates_used":{"USD":12877.37,"UZS":1}}` |
| `transliterate` | `text: string`, `to: "cyrillic" \| "latin"` | `{"text":"O'zbekiston","to":"cyrillic"}` | `{"to":"cyrillic","result":"Ўзбекистон"}` |
| `number_to_words_uz` | `number: number \| string`, `script?: "latin" \| "cyrillic"`, `currency?: boolean` | `{"number":1250000,"currency":true}` | `{"input":1250000,"script":"latin","currency":true,"words":"bir million ikki yuz ellik ming so'm"}` |
| `validate_id` | `kind: "phone" \| "pinfl" \| "stir" \| "passport"`, `value: string` | `{"kind":"pinfl","value":"31210932040247"}` | `{"kind":"pinfl","valid":true,"normalized":"31210932040247","details":{"sex":"male","birthDate":"1993-10-12","century":20,"regionCode":"204","serial":"024","checksumVerified":true,"checksumValid":true},"warnings":[]}` |
| `uz_regions` | `query?: string`, `region?: string` | `{"query":"Chilonzor"}` | `{"mode":"search","query":"Chilonzor","count":1,"results":[{"soato":"1726294","name_uz":"Chilonzor tumani","name_uz_cyrl":"Чилонзор тумани","name_ru":"Чиланзарский район","type":"district","parent_soato":"1726","score":0.96}]}` |
| `uz_calendar` | `date?: string` (`YYYY-MM-DD`), `year?: number`, `week?: 5 \| 6` | `{"date":"2025-03-21"}` | `{"date":"2025-03-21","week":5,"working":false,"reason":"Navro'z bayrami (Mehnat kodeksi 208-modda)","verified":true}` |

## Data Sources and Verification Policy

All bundled datasets and primary source URLs are documented in [src/data/SOURCES.md](https://github.com/Odiljon334/uz-mcp/blob/main/src/data/SOURCES.md).

**Unknown instead of guessing**:

- `uz_calendar` verifies fixed statutory holidays from `2000-01-01` (Labor Code Art. 131 before `2023-04-30`, Art. 208 from `2023-04-30`), and verifies movable Hayit dates, presidential decree transfers/additional days, and weekend rollovers for `2023–2026`. Outside `2023–2026` (from `2000` onward), year queries still include fixed holidays while `known`, `movable.known`, and `decrees.known` are `false`, and date checks return `verified: true` for fixed holidays and `verified: false` (`working: null`) for other dates. Before `2000-01-01`, all date checks return `verified: false` (`working: null`) and year queries return `known: false` with empty lists.
- `uz_regions` covers the 14 top-level administrative units and 208 districts/cities (`tuman` and `shahar`). Unissued SOATO codes (such as Yangi Toshkent) are omitted rather than invented.
- `validate_id` returns `valid: false` with failure reasons in `warnings` for invalid inputs, and returns `valid: true` with non-empty `warnings` for ambiguous or unassigned phone codes (for example shared `+998 70` codes or unknown 2-digit codes) instead of guessing.
- `cbu_exchange_rates` and `convert_currency` fetch live/historical official rates from `cbu.uz` (`date` / `rate_date` reflects the effective CBU rate date, e.g. `2025-02-28` for a weekend query on `2025-03-01`); the sole exception is `UZS`↔`UZS` in `convert_currency`, which uses rate `1` for the requested date (or current Tashkent date) without contacting CBU.

## Known Limitations

See [KNOWN_ISSUES.md](https://github.com/Odiljon334/uz-mcp/blob/main/KNOWN_ISSUES.md) for current edge cases (including adjacent quote transliteration, dictionary-based Russian loanword coverage, phone parenthesis parsing, and shared `+998 70` handling).

## Contributing

See [CONTRIBUTING.md](https://github.com/Odiljon334/uz-mcp/blob/main/CONTRIBUTING.md) for local setup, PR checklist, and rules for adding transliteration exceptions, regions, or holiday years with required source links.

## License

[MIT](https://github.com/Odiljon334/uz-mcp/blob/main/LICENSE) © 2026 Odiljon334

---

## O'zbekcha

AI agentlar uchun O'zbekiston bo'yicha tekshirilgan ma'lumotlar va yordamchi vositalar taqdim etuvchi MCP (Model Context Protocol) serveri.

### Nima uchun kerak

AI agentlar O'zbekistonga oid faktlarni ko'pincha taxmin qiladi: eskirgan SOATO kodlari, noto'g'ri Hayit sanalari, ko'chirilgan dam olish kunlari, tekshirilmagan JSHSHIR (PINFL) nazorat raqamlari, `o'`, `g'`, `sh`, `ch`, `ts` harflarida xato transliteratsiya va eskirgan valyuta kurslari. `uz-mcp` agentlarga Markaziy bank (`cbu.uz`), rasmiy SOATO/MHOBT klassifikatori va Mehnat kodeksi / `lex.uz` farmonlariga asoslangan aniq vositalarni beradi.

### O'rnatish

Node.js `>=20.10` talab qilinadi.

**Claude Code** ([rasmiy hujjat](https://code.claude.com/docs/en/mcp)):

```bash
claude mcp add uz -- npx -y uz-mcp
```

**Cursor** (`.cursor/mcp.json` yoki `~/.cursor/mcp.json`, [rasmiy qo'llanma](https://cursor.com/guides/coding-agent-mcp)):

```json
{
  "mcpServers": {
    "uz": {
      "command": "npx",
      "args": ["-y", "uz-mcp"]
    }
  }
}
```

**OpenAI Codex CLI** (`~/.codex/config.toml`, [rasmiy hujjat](https://developers.openai.com/codex/mcp)):

```toml
[mcp_servers.uz]
command = "npx"
args = ["-y", "uz-mcp"]
```

**Gemini CLI** (`~/.gemini/settings.json` yoki `.gemini/settings.json`, [rasmiy hujjat](https://geminicli.com/docs/tools/mcp-server/)):

```json
{
  "mcpServers": {
    "uz": {
      "command": "npx",
      "args": ["-y", "uz-mcp"]
    }
  }
}
```

### Vositalar (7 ta MCP tool)

Barcha vositalar faqat o'qish rejimida (`readOnlyHint: true`) stdio orqali ishlaydi. Quyidagi chiqish namunalari `node dist/index.js` ni bevosita ishga tushirish orqali olingan.

| Vosita | Parametrlar | So'rov namunasi | Natija namunasi |
| --- | --- | --- | --- |
| `cbu_exchange_rates` | `currency?: string`, `date?: string` (`YYYY-MM-DD`) | `{"currency":"USD","date":"2025-03-01"}` | `{"date":"2025-02-28","rates":[{"code":"USD","name_uz":"AQSH dollari","name_ru":"Доллар США","name_en":"US Dollar","nominal":1,"rate":12877.37,"diff":-2.58}]}` |
| `convert_currency` | `amount: number`, `from: string`, `to: string`, `date?: string` | `{"amount":100,"from":"USD","to":"UZS","date":"2025-03-01"}` | `{"amount":100,"from":"USD","to":"UZS","result":1287737,"rate_date":"2025-02-28","rates_used":{"USD":12877.37,"UZS":1}}` |
| `transliterate` | `text: string`, `to: "cyrillic" \| "latin"` | `{"text":"O'zbekiston","to":"cyrillic"}` | `{"to":"cyrillic","result":"Ўзбекистон"}` |
| `number_to_words_uz` | `number: number \| string`, `script?: "latin" \| "cyrillic"`, `currency?: boolean` | `{"number":1250000,"currency":true}` | `{"input":1250000,"script":"latin","currency":true,"words":"bir million ikki yuz ellik ming so'm"}` |
| `validate_id` | `kind: "phone" \| "pinfl" \| "stir" \| "passport"`, `value: string` | `{"kind":"pinfl","value":"31210932040247"}` | `{"kind":"pinfl","valid":true,"normalized":"31210932040247","details":{"sex":"male","birthDate":"1993-10-12","century":20,"regionCode":"204","serial":"024","checksumVerified":true,"checksumValid":true},"warnings":[]}` |
| `uz_regions` | `query?: string`, `region?: string` | `{"query":"Chilonzor"}` | `{"mode":"search","query":"Chilonzor","count":1,"results":[{"soato":"1726294","name_uz":"Chilonzor tumani","name_uz_cyrl":"Чилонзор тумани","name_ru":"Чиланзарский район","type":"district","parent_soato":"1726","score":0.96}]}` |
| `uz_calendar` | `date?: string` (`YYYY-MM-DD`), `year?: number`, `week?: 5 \| 6` | `{"date":"2025-03-21"}` | `{"date":"2025-03-21","week":5,"working":false,"reason":"Navro'z bayrami (Mehnat kodeksi 208-modda)","verified":true}` |

### Ma'lumot manbalari va tekshiruv siyosati

Barcha ma'lumotlar bazasi va rasmiy manba havolalari [src/data/SOURCES.md](https://github.com/Odiljon334/uz-mcp/blob/main/src/data/SOURCES.md) faylida keltirilgan.

**Taxmin o'rniga "noma'lum" qaytarish siyosati**:

- `uz_calendar` qat'iy belgilangan bayramlarni `2000-01-01` dan boshlab tekshiradi, ko'chma Hayit sanalari, Prezident farmoni bilan ko'chirilgan/qo'shimcha kunlar hamda dam olish kuniga to'g'ri kelgan bayram ko'chishlarini (weekend rollovers) esa `2023–2026` yillar uchun tasdiqlaydi. `2023–2026` yillardan tashqarida (`2000`-yildan boshlab) yillik so'rovlarda faqat ko'chma va farmon qismlari uchun `known: false` qaytadi (qat'iy bayramlar ro'yxati qaytariladi); sana tekshiruvida esa qat'iy bayramlar `verified: true` (`working: false`), boshqa sanalar `verified: false` (`working: null`) qaytaradi. `2000-01-01` dan oldingi barcha sanalar va yillar uchun `verified: false` (`working: null`) hamda `known: false` qaytariladi.
- `uz_regions` 14 ta hudud va 208 ta tuman/shaharni qamrab oladi; rasman berilmagan SOATO kodlari (masalan, Yangi Toshkent) qo'shilmaydi.
- `validate_id` noto'g'ri qiymatlarda `valid: false` va `warnings` da rad etish sababini qaytaradi; noaniq yoki noma'lum operator kodlarida esa (masalan, `+998 70` umumiy kodi) taxmin qilish o'rniga `valid: true` bilan birga `warnings` qaytaradi.
- `cbu_exchange_rates` va `convert_currency` amaldagi sana uchun rasmiy kurslarni `cbu.uz` orqali oladi (`date` / `rate_date` CBU kursining amaldagi sanasini ko'rsatadi); faqat `convert_currency` dagi `UZS`↔`UZS` juftligi CBU ga murojaat qilmasdan `1` kursini va so'ralgan (yoki Toshkent bo'yicha joriy) sanani ishlatadi.

### Ma'lum cheklovlar

Hozirgi ma'lum cheklovlar ro'yxati [KNOWN_ISSUES.md](https://github.com/Odiljon334/uz-mcp/blob/main/KNOWN_ISSUES.md) faylida keltirilgan.

### Hissa qo'shish

O'rnatish, testlarni ishga tushirish va manba havolasi bilan yangi transliteratsiya istisnolari, hududlar yoki bayram yillarini qo'shish qoidalari uchun [CONTRIBUTING.md](https://github.com/Odiljon334/uz-mcp/blob/main/CONTRIBUTING.md) ga qarang.

### Litsenziya

[MIT](https://github.com/Odiljon334/uz-mcp/blob/main/LICENSE) © 2026 Odiljon334
