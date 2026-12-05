# Data Sources

Retrieved: 2026-12-05

## 1. Regions, Districts, Cities, and SOATO/MHOBT Codes (`src/data/regions.json`)

- **Primary Official SOATO/MHOBT Classifier** (Uzinfocom / Ministry of Health Digital Health Implementation Guide, derived from Uzbekistan State Statistics Agency MHOBT/SOATO classifier):
  - `https://raw.githubusercontent.com/uzinfocom-org/digital-health-ig/main/input/excel/Profil_and_ValueSet_Patient_25.05.2026_v5.csv/RegionsCS%20-%20RegionsCS.csv` (SOATO codes, Uzbek Latin names, Russian names)
  - `https://raw.githubusercontent.com/uzinfocom-org/digital-health-ig/main/input/excel/Profil_and_ValueSet_Patient_25.05.2026_v5.csv/RegionVS%20-%20RegionVS.csv` (14 top-level regional units)
  - `https://raw.githubusercontent.com/uzinfocom-org/digital-health-ig/main/input/manual-fsh/RegionsCS.fsh` (standardized district/city Latin & Russian designations)
  - `https://raw.githubusercontent.com/uzinfocom-org/digital-health-ig/main/input/excel/Profil%20and%20ValueSet_Location_050325.csv/CodeSystem%D0%A1%D0%9E%D0%90%D0%A2%D0%9E.csv` (Toshkent shahri designation)
  - Stat.uz MHOBT/SOATO reference: `https://stat.uz/` and `https://siat.stat.uz/`
- **Uzbek Cyrillic (`name_uz_cyrl`) Cross-Reference**:
  - `https://raw.githubusercontent.com/MIMAXUZ/uzbekistan-regions-data/master/JSON/regions.json`
  - `https://raw.githubusercontent.com/MIMAXUZ/uzbekistan-regions-data/master/JSON/districts.json`
  - Updated Cyrillic designations aligned with current SOATO entries (e.g., Bo'ston tumani, Sharof Rashidov tumani, G'ozg'on shahri, Davlatobod tumani, Yangi Namangan tumani) and Latin-`p` homoglyphs in raw Russian strings normalized to Cyrillic `р`.
- **Omitted fields**:
  - `parent_soato` is omitted on top-level 14 regions.
  - `admin_center` is included only for the 14 top-level regions and omitted for all district-level entries (`district` and `city`), as district administrative centers are subject to frequent changes.
  - Dataset scope is restricted to the 14 top-level regions, `tuman` districts, and district-level cities (`shahar`); `shaharcha` settlements (e.g., Yettitom) are excluded.
  - Unassigned/unissued SOATO codes (such as Yangi Toshkent) are not invented and omitted.

## 2. Public Holidays, Hayit Dates, and Working-Day Transfers (`src/data/calendar.json`)

- **Labor Code of the Republic of Uzbekistan** (effective 2023-04-30), **Article 208** (*Ishlanmaydigan bayram kunlari*):
  - `https://lex.uz/docs/6257288`
  - Establishes the 7 fixed non-working public holidays (Jan 1, Mar 8, Mar 21, May 9, Sep 1, Oct 1, Dec 8) plus the 1st day of Ramazon hayiti and the 1st day of Qurbon hayiti, as well as the rest-day rollover rule when a public holiday falls on a weekly rest day.
  - December 31 is **not** a statutory fixed holiday in Article 208 (only designated in specific years via Presidential Decree). September 1 is 1 statutory day (additional days around it are set by annual decree).

- **Previous Labor Code of the Republic of Uzbekistan** (**Article 131**, *Bayram (ishlanmaydigan) kunlari*, cited for `2000-01-01` through `2023-04-29`):
  - `https://lex.uz/docs/142859`
  - Governs statutory fixed public holidays from `2000-01-01` through `2023-04-29` (including Jan 1, Mar 8, and Mar 21 of 2023). Dates prior to `2000-01-01` are never verified and return `verified: false` without claiming a holiday name.

- **2023 Decrees**:
  - PF-270 (2022-12-23) & PF-58 (2023-04-20): `https://lex.uz/uz/docs/6324664` (and `https://lex.uz/docs/-6324664?ONDATE2=20.04.2023&action=compare`) — includes `2023-06-30` (all) and `2023-07-01` (6-day) as amended by PF-58.
  - PQ-125 (2023-04-20, Ramazon hayiti — 2023-04-21): `https://lex.uz/uz/docs/-6438129`
  - PQ-195 (2023-06-19, Qurbon hayiti — 2023-06-28): `https://lex.uz/uz/docs/-6505605`
  - PF-100 (2023-06-19, Qurbon hayiti additional day `2023-06-29`): `https://www.lex.uz/en/docs/-6505614?ONDATE=20.06.2023%2000`

- **2024 Decrees**:
  - PF-213 (2023-12-22): `https://lex.uz/uz/docs/-6704048`
  - PQ-154 (2024-04-08, Ramazon hayiti — 2024-04-10): `https://lex.uz/uz/docs/-6873340`
  - PQ-216 (2024-06-11, Qurbon hayiti — 2024-06-16): `https://lex.uz/docs/-6965698`

- **2025 Decrees**:
  - PQ-452 (2024-12-24, New Year 2025 transfer & additional day): `https://lex.uz/uz/docs/-7275687?ONDATE=24.12.2025`
  - PQ-124 (2025-03-26, Ramazon hayiti — 2025-03-30): `https://lex.uz/uz/docs/-7447449`
  - PQ-195 (2025-05-30, Qurbon hayiti — 2025-06-06 & 2025-06-07 6-day additional off): `https://lex.uz/uz/docs/-7549345`
  - PF-257 (2025-12-24, 2025-12-31 additional off for all employees): `https://www.lex.uz/ru/docs/-7938920`

- **2026 Decrees**:
  - PF-257 (2025-12-24): `https://www.lex.uz/ru/docs/-7938920`
  - PQ-106 (2026-03-17, Ramazon hayiti — 2026-03-20): `https://lex.uz/uz/doc-passport/-8090629`
  - PQ-194 (2026-05-20, Qurbon hayiti — 2026-05-27): `https://lex.uz/uz/docs/-8212928`

- **Unverified years**: Years outside 2023–2026 have no bundled decree/Hayit verification and return `known: false` / `verified: false` without guessing.
