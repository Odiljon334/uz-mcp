import vm from "node:vm";
import { describe, expect, it } from "vitest";
import {
  validatePassport,
  validatePhone,
  validatePinfl,
  validateStir,
} from "../src/lib/validate.js";

describe("validatePhone", () => {
  it("normalizes international format with spaces", () => {
    const res = validatePhone("+998 90 123 45 67");
    expect(res).toEqual({
      valid: true,
      normalized: "+998901234567",
      details: {
        type: "mobile",
        code: "90",
        operator: "Beeline",
        region: null,
      },
      warnings: [],
    });
  });

  it("normalizes 12-digit format without plus", () => {
    const res = validatePhone("998931234567");
    expect(res.valid).toBe(true);
    expect(res.normalized).toBe("+998931234567");
    expect(res.details).toEqual({
      type: "mobile",
      code: "93",
      operator: "Ucell",
      region: null,
    });
  });

  it("normalizes 9-digit national format", () => {
    const res = validatePhone("901234567");
    expect(res.valid).toBe(true);
    expect(res.normalized).toBe("+998901234567");
    expect(res.details.operator).toBe("Beeline");
  });

  it("normalizes parenthesized and hyphenated local format", () => {
    const res = validatePhone("(97) 123-45-67");
    expect(res.valid).toBe(true);
    expect(res.normalized).toBe("+998971234567");
    expect(res.details).toEqual({
      type: "mobile",
      code: "97",
      operator: "Mobiuz",
      region: null,
    });
  });

  it("normalizes legacy trunk prefix 8 with 9 national digits", () => {
    const res = validatePhone("8 90 123 45 67");
    expect(res.valid).toBe(true);
    expect(res.normalized).toBe("+998901234567");
    expect(res.details.operator).toBe("Beeline");

    const res2 = validatePhone("8(99)123-45-67");
    expect(res2.valid).toBe(true);
    expect(res2.normalized).toBe("+998991234567");
    expect(res2.details.operator).toBe("Uzmobile");
  });

  it("distinguishes 9-digit code 80 (Perfectum) from 10-digit legacy prefix 8", () => {
    const direct80 = validatePhone("801234567");
    expect(direct80.valid).toBe(true);
    expect(direct80.normalized).toBe("+998801234567");
    expect(direct80.details).toEqual({
      type: "mobile",
      code: "80",
      operator: "Perfectum Mobile",
      region: null,
    });

    const trunk8With80 = validatePhone("8 80 123 45 67");
    expect(trunk8With80.valid).toBe(true);
    expect(trunk8With80.normalized).toBe("+998801234567");
    expect(trunk8With80.details.operator).toBe("Perfectum Mobile");
  });

  it("recognizes newer mobile operators (20, 33, 50, 77, 87, 88, 92)", () => {
    expect(validatePhone("+998201234567").details.operator).toBe("OQ (Beeline)");
    expect(validatePhone("+998331234567").details.operator).toBe("Humans");
    expect(validatePhone("+998501234567").details.operator).toBe("Ucell");
    expect(validatePhone("+998771234567").details.operator).toBe("Uzmobile");
    expect(validatePhone("+998871234567").details.operator).toBe("Mobiuz");
    expect(validatePhone("+998881234567").details.operator).toBe("Mobiuz");
    expect(validatePhone("+998921234567").details.operator).toBe("Beeline");
  });

  it("identifies geographic PSTN landline codes and regions", () => {
    const tashkent = validatePhone("+998 (71) 200-00-00");
    expect(tashkent).toEqual({
      valid: true,
      normalized: "+998712000000",
      details: {
        type: "landline",
        code: "71",
        operator: null,
        region: "Tashkent City",
      },
      warnings: [],
    });

    const samarkand = validatePhone("662345678");
    expect(samarkand.valid).toBe(true);
    expect(samarkand.details).toEqual({
      type: "landline",
      code: "66",
      operator: null,
      region: "Samarkand Region",
    });

    const sip = validatePhone("+998 55 500 00 00");
    expect(sip.valid).toBe(true);
    expect(sip.details).toEqual({
      type: "landline",
      code: "55",
      operator: "Uztelecom",
      region: null,
    });
  });

  it("normalizes 00 998 international prefix to +998", () => {
    const res = validatePhone("00 998 93 410 81 23");
    expect(res).toEqual({
      valid: true,
      normalized: "+998934108123",
      details: {
        type: "mobile",
        code: "93",
        operator: "Ucell",
        region: null,
      },
      warnings: [],
    });

    expect(validatePhone("00998901234567").normalized).toBe("+998901234567");
    expect(validatePhone("+00 998 93 410 81 23").valid).toBe(false);
    expect(validatePhone("00 7 900 123 45 67").valid).toBe(false);
  });

  it("normalizes Unicode decimal digits and dash/space separator variants", () => {
    const arabicIndic = validatePhone("+998 ٩٣ ٤١٠ ٨١ ٢٣");
    expect(arabicIndic).toEqual({
      valid: true,
      normalized: "+998934108123",
      details: {
        type: "mobile",
        code: "93",
        operator: "Ucell",
        region: null,
      },
      warnings: [],
    });

    const fullWidth = validatePhone("＋９９８（９３）４１０－８１－２３");
    expect(fullWidth.valid).toBe(true);
    expect(fullWidth.normalized).toBe("+998934108123");

    const unicodeSeps = validatePhone("+998\u00A093\u2011410\u201381\u201423");
    expect(unicodeSeps.valid).toBe(true);
    expect(unicodeSeps.normalized).toBe("+998934108123");

    const moreSeps = validatePhone(
      "00\u202F998\u200793\u2212410\u201081\u201123"
    );
    expect(moreSeps.valid).toBe(true);
    expect(moreSeps.normalized).toBe("+998934108123");
  });

  it("accepts country code wrapped in parentheses with or without +", () => {
    const withPlus = validatePhone("(+998) 70 202 01 99");
    expect(withPlus).toEqual({
      valid: true,
      normalized: "+998702020199",
      details: {
        type: "unknown",
        code: "70",
        operator: "Uztelecom",
        region: null,
      },
      warnings: ["code 70 is shared by mobile and Tashkent region landlines"],
    });

    const withoutPlus = validatePhone("(998) 90 123 45 67");
    expect(withoutPlus).toEqual({
      valid: true,
      normalized: "+998901234567",
      details: {
        type: "mobile",
        code: "90",
        operator: "Beeline",
        region: null,
      },
      warnings: [],
    });

    expect(validatePhone("(+00) 998 90 123 45 67").valid).toBe(false);
    expect(validatePhone("998 (+90) 123 45 67").valid).toBe(false);
  });

  it("treats code 70 as shared Uztelecom unknown type with warning and matches longer Mobiuz carrier prefixes", () => {
    const code70 = validatePhone("+998 70 070 07 70");
    expect(code70).toEqual({
      valid: true,
      normalized: "+998700700770",
      details: {
        type: "unknown",
        code: "70",
        operator: "Uztelecom",
        region: null,
      },
      warnings: ["code 70 is shared by mobile and Tashkent region landlines"],
    });

    const code70Landline = validatePhone("+998 70 935-13-50");
    expect(code70Landline).toEqual({
      valid: true,
      normalized: "+998709351350",
      details: {
        type: "unknown",
        code: "70",
        operator: "Uztelecom",
        region: null,
      },
      warnings: ["code 70 is shared by mobile and Tashkent region landlines"],
    });

    const mobiuzLong = validatePhone("+998 61 351 23 45");
    expect(mobiuzLong).toEqual({
      valid: true,
      normalized: "+998613512345",
      details: {
        type: "mobile",
        code: "61",
        operator: "Mobiuz",
        region: null,
      },
      warnings: [],
    });

    const mobiuzLong2 = validatePhone("+998 74 710 12 34");
    expect(mobiuzLong2.valid).toBe(true);
    expect(mobiuzLong2.details).toEqual({
      type: "mobile",
      code: "74",
      operator: "Mobiuz",
      region: null,
    });

    const karakalpakLandline = validatePhone("+998 61 200 00 00");
    expect(karakalpakLandline.valid).toBe(true);
    expect(karakalpakLandline.details).toEqual({
      type: "landline",
      code: "61",
      operator: null,
      region: "Republic of Karakalpakstan",
    });
  });

  it("accepts well-formed numbers with unknown operator codes and emits warning", () => {
    const res = validatePhone("+998 44 123 45 67");
    expect(res).toEqual({
      valid: true,
      normalized: "+998441234567",
      details: {
        type: "unknown",
        code: "44",
        operator: null,
        region: null,
      },
      warnings: ["unknown operator code"],
    });
  });

  it("rejects empty and whitespace-only inputs", () => {
    expect(validatePhone("").valid).toBe(false);
    expect(validatePhone("   \t\n ").valid).toBe(false);
  });

  it("rejects bad lengths", () => {
    expect(validatePhone("+998 90 123 45 6").valid).toBe(false);
    expect(validatePhone("+998 90 123 45 678").valid).toBe(false);
    expect(validatePhone("90123456").valid).toBe(false);
    expect(validatePhone("12345").valid).toBe(false);
  });

  it("rejects non-Uzbekistan prefixes, letters, and misplaced plus", () => {
    expect(validatePhone("+7 900 123 45 67").valid).toBe(false);
    expect(validatePhone("+8 90 123 45 67").valid).toBe(false);
    expect(validatePhone("+998 90 abc 45 67").valid).toBe(false);
    expect(validatePhone("998+901234567").valid).toBe(false);
  });
});

describe("validatePinfl", () => {
  const fixedNow = new Date("2026-12-05T12:00:00Z");

  it("validates official PKM No. 177 example 1 (20th century male)", () => {
    const res = validatePinfl("31210932040247", fixedNow);
    expect(res).toEqual({
      valid: true,
      normalized: "31210932040247",
      details: {
        sex: "male",
        birthDate: "1993-10-12",
        century: 20,
        regionCode: "204",
        serial: "024",
        checksumVerified: true,
        checksumValid: true,
      },
      warnings: [],
    });
  });

  it("validates official PKM No. 177 example 2 (20th century female, check digit 0)", () => {
    const res = validatePinfl("40201902050010", fixedNow);
    expect(res).toEqual({
      valid: true,
      normalized: "40201902050010",
      details: {
        sex: "female",
        birthDate: "1990-01-02",
        century: 20,
        regionCode: "205",
        serial: "001",
        checksumVerified: true,
        checksumValid: true,
      },
      warnings: [],
    });
  });

  it("accepts spaces in PINFL and normalizes", () => {
    const res = validatePinfl(" 3 121063 204 024 4 ", fixedNow);
    expect(res.valid).toBe(true);
    expect(res.normalized).toBe("31210632040244");
    expect(res.details.birthDate).toBe("1963-10-12");
  });

  it("decodes 21st century male and female PINFLs including leap day 2000-02-29", () => {
    const maleLeap = validatePinfl("52902001230019", fixedNow);
    expect(maleLeap.valid).toBe(true);
    expect(maleLeap.details).toMatchObject({
      sex: "male",
      birthDate: "2000-02-29",
      century: 21,
      checksumVerified: true,
      checksumValid: true,
    });

    const female = validatePinfl("61505101000016", fixedNow);
    expect(female.valid).toBe(true);
    expect(female.details).toMatchObject({
      sex: "female",
      birthDate: "2010-05-15",
      century: 21,
      checksumVerified: true,
      checksumValid: true,
    });
  });

  it("decodes 19th century male and female PINFLs (digits 1 and 2)", () => {
    const male19 = validatePinfl("10103951000011", fixedNow);
    expect(male19.valid).toBe(true);
    expect(male19.details).toMatchObject({
      sex: "male",
      birthDate: "1895-03-01",
      century: 19,
    });

    const female19 = validatePinfl("21508991000018", fixedNow);
    expect(female19.valid).toBe(true);
    expect(female19.details).toMatchObject({
      sex: "female",
      birthDate: "1899-08-15",
      century: 19,
    });
  });

  it("rejects wrong check digit", () => {
    const res = validatePinfl("31210932040248", fixedNow);
    expect(res.valid).toBe(false);
    expect(res.normalized).toBeUndefined();
    expect(res.details.checksumVerified).toBe(true);
    expect(res.details.checksumValid).toBe(false);
  });

  it("rejects invalid century/sex first digits (0, 7, 8, 9)", () => {
    expect(validatePinfl("01210932040240", fixedNow).valid).toBe(false);
    expect(validatePinfl("71210932040240", fixedNow).valid).toBe(false);
    expect(validatePinfl("91210932040240", fixedNow).valid).toBe(false);
  });

  it("rejects invalid calendar dates (310299, 1900-02-29, month 13, day 00)", () => {
    expect(validatePinfl("33102991230012", fixedNow).valid).toBe(false);
    expect(validatePinfl("32902001230015", fixedNow).valid).toBe(false);
    expect(validatePinfl("31513901230010", fixedNow).valid).toBe(false);
    expect(validatePinfl("30001901230010", fixedNow).valid).toBe(false);
  });

  it("rejects future birth dates and allows birth date equal to today", () => {
    const farFuture = validatePinfl("50101991000011", fixedNow);
    expect(farFuture.valid).toBe(false);
    expect(farFuture.warnings[0]).toContain("future");

    const tomorrow = validatePinfl("50612261000018", fixedNow);
    expect(tomorrow.valid).toBe(false);
    expect(tomorrow.warnings[0]).toContain("future");

    expect(validatePinfl("50512261000017", fixedNow).valid).toBe(true);
  });

  it("works with default current date for past and far-future dates", () => {
    expect(validatePinfl("31210932040247").valid).toBe(true);
    expect(validatePinfl("50101991000011").valid).toBe(false);
  });

  it("computes today in Asia/Tashkent (UTC+5) and falls back on null or invalid Date", () => {
    const tashkentDec6 = validatePinfl(
      "50612261230011",
      new Date("2026-12-05T20:00:00Z")
    );
    expect(tashkentDec6.valid).toBe(true);
    expect(tashkentDec6.details.birthDate).toBe("2026-12-06");

    const tashkentDec5 = validatePinfl(
      "50612261230011",
      new Date("2026-12-05T18:59:59Z")
    );
    expect(tashkentDec5.valid).toBe(false);
    expect(tashkentDec5.warnings[0]).toContain("future");

    const nullFuture = validatePinfl("50101991000011", null);
    expect(nullFuture.valid).toBe(false);
    expect(nullFuture.warnings[0]).toContain("future");
    expect(validatePinfl("31210932040247", null).valid).toBe(true);

    const invalidDate = new Date("not-a-date");
    const invalidFuture = validatePinfl("50101991000011", invalidDate);
    expect(invalidFuture.valid).toBe(false);
    expect(invalidFuture.warnings[0]).toContain("future");
    expect(validatePinfl("31210932040247", invalidDate).valid).toBe(true);
  });

  it("honors cross-realm Date from node:vm and safely falls back on Proxy without throwing", () => {
    const vmPast = vm.runInNewContext('new Date("1993-10-11T18:00:00Z")') as Date;
    const rejectedAsFuture = validatePinfl("31210932040247", vmPast);
    expect(rejectedAsFuture.valid).toBe(false);
    expect(rejectedAsFuture.warnings[0]).toContain("future");

    const vmExactDay = vm.runInNewContext('new Date("1993-10-11T19:00:00Z")') as Date;
    expect(validatePinfl("31210932040247", vmExactDay).valid).toBe(true);

    const proxiedDate = new Proxy(new Date(), {});
    expect(() => validatePinfl("31210932040247", proxiedDate)).not.toThrow();
    expect(validatePinfl("31210932040247", proxiedDate).valid).toBe(true);
    expect(validatePinfl("50101991000011", proxiedDate).valid).toBe(false);
  });

  it("rejects empty, whitespace, bad lengths, and letters", () => {
    expect(validatePinfl("").valid).toBe(false);
    expect(validatePinfl("   \t ").valid).toBe(false);
    expect(validatePinfl("3121093204024").valid).toBe(false);
    expect(validatePinfl("312109320402471").valid).toBe(false);
    expect(validatePinfl("3121093204024a").valid).toBe(false);
    expect(validatePinfl("3-121093-2040247").valid).toBe(false);
  });
});

describe("validateStir", () => {
  it("validates 9-digit legal entity STIR starting with 2", () => {
    const res = validateStir("201234567");
    expect(res).toEqual({
      valid: true,
      normalized: "201234567",
      details: {
        kind: "legal_entity",
        checksumVerified: false,
      },
      warnings: [
        "STIR checksum algorithm is not publicly documented; validated format only",
      ],
    });
  });

  it("validates 9-digit legal entity STIR starting with 3", () => {
    const res = validateStir("305551234");
    expect(res.valid).toBe(true);
    expect(res.normalized).toBe("305551234");
    expect(res.details.kind).toBe("legal_entity");
    expect(res.details.checksumVerified).toBe(false);
  });

  it("strips spaces and normalizes valid STIR", () => {
    const res = validateStir(" 201 234 567 ");
    expect(res.valid).toBe(true);
    expect(res.normalized).toBe("201234567");
    expect(res.details.kind).toBe("legal_entity");
  });

  it("returns kind null for non-2/3 leading digits without rejecting", () => {
    const res4 = validateStir("401234567");
    expect(res4.valid).toBe(true);
    expect(res4.details.kind).toBeNull();
    expect(res4.details.checksumVerified).toBe(false);

    const res8 = validateStir("801234567");
    expect(res8.valid).toBe(true);
    expect(res8.details.kind).toBeNull();
  });

  it("does not reject on unverified checksum for any 9-digit number", () => {
    const res = validateStir("200000000");
    expect(res.valid).toBe(true);
    expect(res.details.checksumVerified).toBe(false);
    expect(res.warnings.length).toBeGreaterThan(0);
  });

  it("rejects empty and whitespace-only inputs", () => {
    expect(validateStir("").valid).toBe(false);
    expect(validateStir("   \n\t ").valid).toBe(false);
  });

  it("rejects short inputs", () => {
    expect(validateStir("20123456").valid).toBe(false);
    expect(validateStir("123").valid).toBe(false);
  });

  it("rejects long inputs", () => {
    expect(validateStir("2012345678").valid).toBe(false);
    expect(validateStir("20123456789012").valid).toBe(false);
  });

  it("rejects letters and punctuation", () => {
    expect(validateStir("20123456a").valid).toBe(false);
    expect(validateStir("201-234-567").valid).toBe(false);
    expect(validateStir("AB1234567").valid).toBe(false);
  });

  it("accepts leading digit 0, 1, 9 as 9-digit format with kind null", () => {
    expect(validateStir("012345678").valid).toBe(true);
    expect(validateStir("012345678").details.kind).toBeNull();
    expect(validateStir("987654321").valid).toBe(true);
    expect(validateStir("987654321").details.kind).toBeNull();
  });

  it("rejects Unicode digits or mixed symbols", () => {
    expect(validateStir("20123456№").valid).toBe(false);
    expect(validateStir("+201234567").valid).toBe(false);
  });
});

describe("validatePassport", () => {
  it("validates standard uppercase passport/ID series", () => {
    expect(validatePassport("AA1234567")).toEqual({
      valid: true,
      normalized: "AA1234567",
      details: {
        series: "AA",
        number: "1234567",
        convertedCyrillic: false,
      },
      warnings: [],
    });

    const idCard = validatePassport("AD1234567");
    expect(idCard.valid).toBe(true);
    expect(idCard.normalized).toBe("AD1234567");
  });

  it("accepts spaces and lowercase letters and normalizes to uppercase without spaces", () => {
    const res = validatePassport("  ad 123 45 67 ");
    expect(res).toEqual({
      valid: true,
      normalized: "AD1234567",
      details: {
        series: "AD",
        number: "1234567",
        convertedCyrillic: false,
      },
      warnings: [],
    });
  });

  it("converts uppercase and lowercase Cyrillic look-alike letters to Latin", () => {
    const cyrUpper = validatePassport("АВ1234567"); // Cyrillic А, В
    expect(cyrUpper).toEqual({
      valid: true,
      normalized: "AB1234567",
      details: {
        series: "AB",
        number: "1234567",
        convertedCyrillic: true,
      },
      warnings: ["Cyrillic look-alike letters normalized to Latin"],
    });

    const cyrLower = validatePassport("се 7654321"); // Cyrillic с, е
    expect(cyrLower.valid).toBe(true);
    expect(cyrLower.normalized).toBe("CE7654321");
    expect(cyrLower.details.convertedCyrillic).toBe(true);

    const cyrMixed = validatePassport("КМ1112233"); // Cyrillic К, М
    expect(cyrMixed.valid).toBe(true);
    expect(cyrMixed.normalized).toBe("KM1112233");

    expect(validatePassport("РХ0000001").normalized).toBe("PX0000001");
    expect(validatePassport("ТН0000002").normalized).toBe("TH0000002");
    expect(validatePassport("ОУ0000003").normalized).toBe("OY0000003");
  });

  it("supports mixed Latin and Cyrillic look-alike letters", () => {
    const res = validatePassport("АD 1234567"); // Cyrillic А + Latin D
    expect(res.valid).toBe(true);
    expect(res.normalized).toBe("AD1234567");
    expect(res.details.convertedCyrillic).toBe(true);
  });

  it("supports extended Cyrillic look-alikes І, Ј, Ѕ", () => {
    expect(validatePassport("ІЈ1234567").normalized).toBe("IJ1234567");
    expect(validatePassport("ЅА1234567").normalized).toBe("SA1234567");
  });

  it("rejects non-look-alike Cyrillic letters", () => {
    expect(validatePassport("ДБ1234567").valid).toBe(false);
    expect(validatePassport("АД1234567").valid).toBe(false);
    expect(validatePassport("ЖЗ1234567").valid).toBe(false);
  });

  it("rejects Cyrillic letters in the 7-digit number portion", () => {
    expect(validatePassport("AA123456О").valid).toBe(false);
    expect(validatePassport("AA123456А").valid).toBe(false);
  });

  it("rejects empty and whitespace-only inputs", () => {
    expect(validatePassport("").valid).toBe(false);
    expect(validatePassport("   \t\n ").valid).toBe(false);
  });

  it("rejects bad lengths (too short or too long)", () => {
    expect(validatePassport("AA123456").valid).toBe(false);
    expect(validatePassport("AA12345678").valid).toBe(false);
    expect(validatePassport("A1234567").valid).toBe(false);
    expect(validatePassport("AAA1234567").valid).toBe(false);
  });

  it("rejects all-digit, all-letter, or punctuation-containing inputs", () => {
    expect(validatePassport("123456789").valid).toBe(false);
    expect(validatePassport("ABCDEFGHI").valid).toBe(false);
    expect(validatePassport("AA-1234567").valid).toBe(false);
    expect(validatePassport("12AA34567").valid).toBe(false);
  });

  it("rejects non-ASCII Latin diacritics in series", () => {
    expect(validatePassport("ÖÄ1234567").valid).toBe(false);
    expect(validatePassport("Oʻ1234567").valid).toBe(false);
  });

  it("rejects characters whose uppercasing expands or maps into ASCII", () => {
    expect(validatePassport("ß1234567").valid).toBe(false);
    expect(validatePassport("ﬁ1234567").valid).toBe(false);
    expect(validatePassport("ıA1234567").valid).toBe(false);
    expect(validatePassport("ſA1234567").valid).toBe(false);
    expect(validatePassport("Аß1234567").valid).toBe(false);
  });
});
