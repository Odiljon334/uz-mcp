export interface ValidationResult<TDetails extends object> {
  valid: boolean;
  normalized?: string;
  details: TDetails;
  warnings: string[];
}

export interface PhoneDetails {
  type: "mobile" | "landline" | "unknown";
  code: string | null;
  operator: string | null;
  region: string | null;
}

export interface PinflDetails {
  sex: "male" | "female" | null;
  birthDate: string | null;
  century: 19 | 20 | 21 | null;
  regionCode: string | null;
  serial: string | null;
  checksumVerified: boolean;
  checksumValid: boolean;
}

export interface StirDetails {
  kind: "legal_entity" | null;
  checksumVerified: boolean;
}

export interface PassportDetails {
  series: string | null;
  number: string | null;
  convertedCyrillic: boolean;
}

interface PhoneCodeEntry {
  type: "mobile" | "landline" | "unknown";
  operator: string | null;
  region: string | null;
  warning?: string;
}

/*
 * Uzbekistan (+998) NDC / area & operator prefix table.
 * Sources verified:
 * - Google libphonenumber carrier metadata for +998:
 *   https://raw.githubusercontent.com/google/libphonenumber/master/resources/carrier/en/998.txt
 * - Uztelecom +998 70 mobile operator code announcement:
 *   https://uztelecom.uz/en/news/news/uztelecom-introduces-a-new-operator-code-plus998-70/
 * - ITU-T National Numbering Plan for Uzbekistan (+998):
 *   https://www.itu.int/dms_pub/itu-t/oth/02/02/T02020000E10002PDFE.pdf
 * - Ucell official dialing & operator prefix reference:
 *   https://ucell.uz/en/information/how_to_call
 */
const PHONE_CODES: Record<string, PhoneCodeEntry> = {
  "20": { type: "mobile", operator: "OQ (Beeline)", region: null },
  "33": { type: "mobile", operator: "Humans", region: null },
  "50": { type: "mobile", operator: "Ucell", region: null },
  "70": {
    type: "unknown",
    operator: "Uztelecom",
    region: null,
    warning: "code 70 is shared by mobile and Tashkent region landlines",
  },
  "77": { type: "mobile", operator: "Uzmobile", region: null },
  "80": { type: "mobile", operator: "Perfectum Mobile", region: null },
  "87": { type: "mobile", operator: "Mobiuz", region: null },
  "88": { type: "mobile", operator: "Mobiuz", region: null },
  "90": { type: "mobile", operator: "Beeline", region: null },
  "91": { type: "mobile", operator: "Beeline", region: null },
  "92": { type: "mobile", operator: "Beeline", region: null },
  "93": { type: "mobile", operator: "Ucell", region: null },
  "94": { type: "mobile", operator: "Ucell", region: null },
  "95": { type: "mobile", operator: "Uzmobile", region: null },
  "97": { type: "mobile", operator: "Mobiuz", region: null },
  "98": { type: "mobile", operator: "Perfectum Mobile", region: null },
  "99": { type: "mobile", operator: "Uzmobile", region: null },

  "61": { type: "landline", operator: null, region: "Republic of Karakalpakstan" },
  "62": { type: "landline", operator: null, region: "Khorezm Region" },
  "65": { type: "landline", operator: null, region: "Bukhara Region" },
  "66": { type: "landline", operator: null, region: "Samarkand Region" },
  "67": { type: "landline", operator: null, region: "Syrdarya Region" },
  "69": { type: "landline", operator: null, region: "Namangan Region" },
  "71": { type: "landline", operator: null, region: "Tashkent City" },
  "72": { type: "landline", operator: null, region: "Jizzakh Region" },
  "73": { type: "landline", operator: null, region: "Fergana Region" },
  "74": { type: "landline", operator: null, region: "Andijan Region" },
  "75": { type: "landline", operator: null, region: "Kashkadarya Region" },
  "76": { type: "landline", operator: null, region: "Surkhandarya Region" },
  "79": { type: "landline", operator: null, region: "Navoi Region" },

  "55": { type: "landline", operator: "Uztelecom", region: null },
  "78": { type: "landline", operator: "Fixed network operators", region: null },
};

const MOBIUZ_CARRIER_PREFIXES: readonly string[] = [
  "61220", "61221", "6129", "6135", "6150", "6161", "617",
  "621", "6221", "62221", "6229", "625", "627",
  "651", "65227", "6529", "6530", "6559", "657",
  "66215", "66216", "66217", "66218", "66219", "66220", "66223", "66226",
  "66227", "66238", "66241", "66252", "66260", "6637", "6639", "66456",
  "66483", "6670", "66710", "66711", "66717", "66730", "66737", "66740",
  "66744", "66747", "66750", "66755", "66757", "66767", "6677", "66780",
  "66781", "66787", "66788", "66797", "66799", "6690", "6691", "6692",
  "6693",
  "67224", "67232", "67233", "67237", "67245", "67246", "67247", "67248",
  "67249", "67271", "67275", "67276", "67277", "67278", "675", "6770",
  "6773", "67790", "67797", "679",
  "72227", "72229", "7229", "7232", "7236", "7257", "727",
  "73210", "73211", "73212", "73213", "73214", "73215", "73216", "73221",
  "73234", "73236", "73239", "73271", "73275", "73279", "7333", "7350",
  "73555", "73557", "73559", "7359", "737", "739",
  "74229", "74250", "74252", "74255", "74257", "74260", "74261", "74262",
  "74263", "74264", "74265", "74266", "74267", "74271", "74272", "74273",
  "74274", "74275", "74277", "745", "7470", "74710", "74712", "74714",
  "74715", "74718", "74719", "74720", "74721", "74722", "74727", "74730",
  "74731", "74733", "74737", "74740", "74747", "74750", "74751", "74760",
  "74767", "74775", "74776", "74777", "74778", "74779", "74790", "74797",
  "74799", "749",
  "751", "7520", "75222", "75229", "7524", "7529", "753", "75526",
  "75527", "75528", "75529", "757",
  "79221", "79222", "79228", "793", "79570", "79572", "79575", "79576",
  "79579", "797",
];

const PHONE_PREFIX_TABLE: Record<string, PhoneCodeEntry> = {
  ...PHONE_CODES,
  ...Object.fromEntries(
    MOBIUZ_CARRIER_PREFIXES.map((prefix) => [
      prefix,
      { type: "mobile", operator: "Mobiuz", region: null } satisfies PhoneCodeEntry,
    ])
  ),
};

const MAX_PHONE_PREFIX_LEN = Math.max(
  ...Object.keys(PHONE_PREFIX_TABLE).map((k) => k.length)
);

const UNICODE_ND_ZERO_CODEPOINTS = [
  0x0030, 0x0660, 0x06f0, 0x07c0, 0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66,
  0x0be6, 0x0c66, 0x0ce6, 0x0d66, 0x0de6, 0x0e50, 0x0ed0, 0x0f20, 0x1040,
  0x1090, 0x17e0, 0x1810, 0x1946, 0x19d0, 0x1a80, 0x1a90, 0x1b50, 0x1bb0,
  0x1c40, 0x1c50, 0xa620, 0xa8d0, 0xa900, 0xa9d0, 0xa9f0, 0xaa50, 0xabf0,
  0xff10, 0x104a0, 0x10d30, 0x10d40, 0x11066, 0x110f0, 0x11136, 0x111d0,
  0x112f0, 0x11450, 0x114d0, 0x11650, 0x116c0, 0x116d0, 0x116da, 0x11730,
  0x118e0, 0x11950, 0x11bf0, 0x11c50, 0x11d50, 0x11da0, 0x11de0, 0x11f50,
  0x16130, 0x16a60, 0x16ac0, 0x16b50, 0x16d70, 0x1ccf0, 0x1d7ce, 0x1d7d8,
  0x1d7e2, 0x1d7ec, 0x1d7f6, 0x1e140, 0x1e2f0, 0x1e4f0, 0x1e5f1, 0x1e950,
  0x1fbf0,
] as const;

const FULLWIDTH_PHONE_SYMBOLS: Record<string, string> = {
  "\uFF0B": "+",
  "\uFF08": "(",
  "\uFF09": ")",
  "\uFF0E": ".",
};

function unicodeNdToAscii(ch: string): string {
  const cp = ch.codePointAt(0);
  if (cp === undefined) return ch;
  if (cp >= 0x30 && cp <= 0x39) return ch;
  let lo = 0;
  let hi = UNICODE_ND_ZERO_CODEPOINTS.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const base = UNICODE_ND_ZERO_CODEPOINTS[mid];
    if (cp < base) {
      hi = mid - 1;
    } else if (cp >= base + 10) {
      lo = mid + 1;
    } else {
      return String(cp - base);
    }
  }
  let offset = 0;
  while (
    offset < 9 &&
    /^\p{Nd}$/u.test(String.fromCodePoint(cp - offset - 1))
  ) {
    offset++;
  }
  return String(offset);
}

function normalizePhoneInput(input: string): string {
  return input
    .replace(/\p{Nd}/gu, unicodeNdToAscii)
    .replace(/[\p{Pd}\u2212]/gu, "-")
    .replace(/\s/g, " ")
    .replace(
      /[\uFF0B\uFF08\uFF09\uFF0E]/g,
      (ch) => FULLWIDTH_PHONE_SYMBOLS[ch] ?? ch
    )
    .trim();
}

function lookupPhoneEntry(national9: string): PhoneCodeEntry | undefined {
  for (let len = MAX_PHONE_PREFIX_LEN; len >= 2; len--) {
    const entry = PHONE_PREFIX_TABLE[national9.slice(0, len)];
    if (entry) return entry;
  }
  return undefined;
}

export function validatePhone(
  input: string
): ValidationResult<PhoneDetails> {
  const invalid = (warning: string): ValidationResult<PhoneDetails> => ({
    valid: false,
    details: { type: "unknown", code: null, operator: null, region: null },
    warnings: [warning],
  });

  if (typeof input !== "string") {
    return invalid("input must be a string");
  }

  const trimmed = normalizePhoneInput(input);
  if (trimmed.length === 0) {
    return invalid("empty phone number");
  }

  if (!/^[+\d\s().-]+$/.test(trimmed)) {
    return invalid("phone number contains invalid characters");
  }

  const hasLeadingPlus = trimmed.startsWith("+");
  const hasParenthesizedPlus = /^\(\s*\+\d+\s*\)/.test(trimmed);
  const plusCount = (trimmed.match(/\+/g) ?? []).length;
  if (
    plusCount > 1 ||
    (plusCount === 1 && !hasLeadingPlus && !hasParenthesizedPlus)
  ) {
    return invalid("invalid '+' placement");
  }

  const digits = trimmed.replace(/\D/g, "");

  let national9: string | null = null;
  if (hasLeadingPlus || hasParenthesizedPlus) {
    if (digits.length === 12 && digits.startsWith("998")) {
      national9 = digits.slice(3);
    }
  } else if (digits.length === 14 && digits.startsWith("00998")) {
    national9 = digits.slice(5);
  } else if (digits.length === 12 && digits.startsWith("998")) {
    national9 = digits.slice(3);
  } else if (digits.length === 10 && digits.startsWith("8")) {
    national9 = digits.slice(1);
  } else if (digits.length === 9) {
    national9 = digits;
  }

  if (national9 === null) {
    return invalid("expected 9 national digits for Uzbekistan (+998)");
  }

  const code = national9.slice(0, 2);
  const entry = lookupPhoneEntry(national9);

  if (!entry) {
    return {
      valid: true,
      normalized: `+998${national9}`,
      details: {
        type: "unknown",
        code,
        operator: null,
        region: null,
      },
      warnings: ["unknown operator code"],
    };
  }

  return {
    valid: true,
    normalized: `+998${national9}`,
    details: {
      type: entry.type,
      code,
      operator: entry.operator,
      region: entry.region,
    },
    warnings: entry.warning ? [entry.warning] : [],
  };
}

interface CenturySexMeta {
  sex: "male" | "female";
  century: 19 | 20 | 21;
  baseYear: number;
}

const PINFL_CENTURY_SEX: Record<string, CenturySexMeta> = {
  "1": { sex: "male", century: 19, baseYear: 1800 },
  "2": { sex: "female", century: 19, baseYear: 1800 },
  "3": { sex: "male", century: 20, baseYear: 1900 },
  "4": { sex: "female", century: 20, baseYear: 1900 },
  "5": { sex: "male", century: 21, baseYear: 2000 },
  "6": { sex: "female", century: 21, baseYear: 2000 },
};

const PINFL_WEIGHTS = [7, 3, 1] as const;

/*
 * Uzbekistan PINFL / JSHSHIR (14 digits) validation.
 * Official regulation verified:
 * - Cabinet of Ministers Resolution No. 177 of 12.04.2022
 *   ("О дальнейшем совершенствовании порядка определения и выдачи персонального
 *   идентификационного номера физического лица в Республике Узбекистан"):
 *   https://lex.uz/docs/5955669
 * - Structure:
 *   - Digit 1: sex and century of birth (1-2: 1800-1899, 3-4: 1900-1999, 5-6: 2000-2099)
 *   - Digits 2-7: birth date DDMMYY
 *   - Digits 8-10: district/city code (000-999)
 *   - Digits 11-13: serial number (000-999)
 *   - Digit 14: check digit = sum(digits[0..12] * weights[7,3,1 repeating]) mod 10
 *   (Verified against official examples in PKM No. 177: 31210932040247, 40201902050010)
 */
const TASHKENT_UTC_OFFSET_MS = 5 * 60 * 60 * 1000;

export function validatePinfl(
  input: string,
  now?: Date | null
): ValidationResult<PinflDetails> {
  const invalidBase = (
    warning: string,
    partial: Partial<PinflDetails> = {}
  ): ValidationResult<PinflDetails> => ({
    valid: false,
    details: {
      sex: null,
      birthDate: null,
      century: null,
      regionCode: null,
      serial: null,
      checksumVerified: true,
      checksumValid: false,
      ...partial,
    },
    warnings: [warning],
  });

  if (typeof input !== "string") {
    return invalidBase("input must be a string");
  }

  const digits = input.trim().replace(/\s+/g, "");
  if (!/^\d{14}$/.test(digits)) {
    return invalidBase("invalid PINFL format: expected 14 digits");
  }

  const meta = PINFL_CENTURY_SEX[digits[0]];
  if (!meta) {
    return invalidBase("invalid PINFL first digit: expected 1-6", {
      regionCode: digits.slice(7, 10),
      serial: digits.slice(10, 13),
    });
  }

  let sum = 0;
  for (let i = 0; i < 13; i++) {
    sum += Number(digits[i]) * PINFL_WEIGHTS[i % 3];
  }
  const expectedCheck = sum % 10;
  const checksumValid = expectedCheck === Number(digits[13]);

  const day = Number(digits.slice(1, 3));
  const month = Number(digits.slice(3, 5));
  const year = meta.baseYear + Number(digits.slice(5, 7));

  const regionCode = digits.slice(7, 10);
  const serial = digits.slice(10, 13);

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const isRealDate =
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= 31 &&
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day;

  if (!isRealDate) {
    return invalidBase("invalid birth date in PINFL", {
      sex: meta.sex,
      century: meta.century,
      regionCode,
      serial,
      checksumValid,
    });
  }

  const birthDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  let nowMs = Number.NaN;
  if (now != null) {
    try {
      nowMs = Date.prototype.getTime.call(now);
    } catch {
      nowMs = Number.NaN;
    }
  }
  const tashkentNow = new Date(
    (Number.isFinite(nowMs) ? nowMs : Date.now()) + TASHKENT_UTC_OFFSET_MS
  );
  const todayIso = `${tashkentNow.getUTCFullYear()}-${String(tashkentNow.getUTCMonth() + 1).padStart(2, "0")}-${String(tashkentNow.getUTCDate()).padStart(2, "0")}`;

  if (birthDate > todayIso) {
    return invalidBase("birth date in PINFL is in the future", {
      sex: meta.sex,
      birthDate,
      century: meta.century,
      regionCode,
      serial,
      checksumValid,
    });
  }

  if (!checksumValid) {
    return invalidBase("invalid PINFL check digit", {
      sex: meta.sex,
      birthDate,
      century: meta.century,
      regionCode,
      serial,
      checksumValid: false,
    });
  }

  return {
    valid: true,
    normalized: digits,
    details: {
      sex: meta.sex,
      birthDate,
      century: meta.century,
      regionCode,
      serial,
      checksumVerified: true,
      checksumValid: true,
    },
    warnings: [],
  };
}

/*
 * Uzbekistan STIR / INN (9-digit Taxpayer Identification Number) validation.
 * Sources verified:
 * - Cabinet of Ministers Resolution No. 130 of 11.03.1997 (as amended through 27.12.2021):
 *   https://lex.uz/docs/499477
 * - Tax Code of Uzbekistan, Art. 127 (individuals use 14-digit PINFL; 9-digit STIR is for legal entities):
 *   https://lex.uz/acts/4674893
 * - Cabinet of Ministers Resolution No. 480 of 05.08.2024:
 *   https://lex.uz/docs/7053329
 * - LookupTax Uzbekistan VAT/TIN Guide (ranges 20000000X-39999999X for legal entities):
 *   https://www.lookuptax.com/docs/docs/tax-identification-number/uzbekistan-tax-id-guide
 * - Halpii Uzbekistan INN Check (notes check digit algorithm is not publicly published):
 *   https://taxid.halpii.com/uzbekistan-inn-check
 *
 * Because the State Tax Committee's 9th check-digit algorithm is not publicly documented,
 * only format validation is enforced and checksumVerified is false.
 */
export function validateStir(input: string): ValidationResult<StirDetails> {
  if (typeof input !== "string") {
    return {
      valid: false,
      details: { kind: null, checksumVerified: false },
      warnings: ["input must be a string"],
    };
  }

  const digits = input.trim().replace(/\s+/g, "");
  if (!/^\d{9}$/.test(digits)) {
    return {
      valid: false,
      details: { kind: null, checksumVerified: false },
      warnings: ["invalid STIR format: expected 9 digits"],
    };
  }

  const first = digits[0];
  const kind: "legal_entity" | null =
    first === "2" || first === "3" ? "legal_entity" : null;

  return {
    valid: true,
    normalized: digits,
    details: {
      kind,
      checksumVerified: false,
    },
    warnings: [
      "STIR checksum algorithm is not publicly documented; validated format only",
    ],
  };
}

const CYRILLIC_LOOKALIKES: Record<string, string> = {
  А: "A",
  а: "a",
  В: "B",
  в: "b",
  С: "C",
  с: "c",
  Е: "E",
  е: "e",
  Н: "H",
  н: "h",
  І: "I",
  і: "i",
  Ј: "J",
  ј: "j",
  К: "K",
  к: "k",
  М: "M",
  м: "m",
  О: "O",
  о: "o",
  Р: "P",
  р: "p",
  Ѕ: "S",
  ѕ: "s",
  Т: "T",
  т: "t",
  Х: "X",
  х: "x",
  У: "Y",
  у: "y",
};

/*
 * Uzbekistan biometric passport / ID card number validation.
 * Sources verified:
 * - Presidential Decree No. UP-6065 of 22.09.2020 (ID cards in Uzbekistan):
 *   https://lex.uz/docs/5015117
 * - Format: 2 uppercase Latin series letters + 7 digits (e.g. AA1234567, AD1234567).
 */
function toAsciiUpperPreservingLength(value: string): string {
  let result = "";
  for (const ch of value) {
    const code = ch.charCodeAt(0);
    result +=
      ch.length === 1 && code >= 0x61 && code <= 0x7a
        ? String.fromCharCode(code - 32)
        : ch;
  }
  return result;
}

export function validatePassport(
  input: string
): ValidationResult<PassportDetails> {
  if (typeof input !== "string") {
    return {
      valid: false,
      details: { series: null, number: null, convertedCyrillic: false },
      warnings: ["input must be a string"],
    };
  }

  const compact = input.trim().replace(/\s+/g, "");
  let convertedCyrillic = false;
  let mapped = "";
  for (const ch of compact) {
    const replacement = CYRILLIC_LOOKALIKES[ch];
    if (replacement !== undefined) {
      mapped += replacement;
      convertedCyrillic = true;
    } else {
      mapped += ch;
    }
  }

  if (!/^[A-Za-z]{2}\d{7}$/.test(mapped)) {
    return {
      valid: false,
      details: { series: null, number: null, convertedCyrillic },
      warnings: [
        "invalid passport/ID format: expected 2 Latin letters followed by 7 digits",
      ],
    };
  }

  const normalized = toAsciiUpperPreservingLength(mapped);

  return {
    valid: true,
    normalized,
    details: {
      series: normalized.slice(0, 2),
      number: normalized.slice(2),
      convertedCyrillic,
    },
    warnings: convertedCyrillic
      ? ["Cyrillic look-alike letters normalized to Latin"]
      : [],
  };
}
