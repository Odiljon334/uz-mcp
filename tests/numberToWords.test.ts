import { describe, expect, it } from "vitest";
import { numberToWordsUz } from "../src/lib/numberToWords.js";

describe("numberToWordsUz", () => {
  it("converts 0 to nol in latin and нол in cyrillic", () => {
    expect(numberToWordsUz(0)).toBe("nol");
    expect(numberToWordsUz(-0)).toBe("nol");
    expect(numberToWordsUz(0n)).toBe("nol");
    expect(numberToWordsUz(0, { script: "cyrillic" })).toBe("нол");
  });

  it("handles currency option for 0", () => {
    expect(numberToWordsUz(0, { currency: true })).toBe("nol so'm");
    expect(numberToWordsUz(0, { script: "cyrillic", currency: true })).toBe(
      "нол сўм"
    );
  });

  it("converts single-digit numbers", () => {
    expect(numberToWordsUz(1)).toBe("bir");
    expect(numberToWordsUz(4)).toBe("to'rt");
    expect(numberToWordsUz(9)).toBe("to'qqiz");
    expect(numberToWordsUz(9, { script: "cyrillic" })).toBe("тўққиз");
  });

  it("converts tens and compound two-digit numbers", () => {
    expect(numberToWordsUz(10)).toBe("o'n");
    expect(numberToWordsUz(15)).toBe("o'n besh");
    expect(numberToWordsUz(20)).toBe("yigirma");
    expect(numberToWordsUz(99)).toBe("to'qson to'qqiz");
  });

  it("converts 101 to bir yuz bir", () => {
    expect(numberToWordsUz(101)).toBe("bir yuz bir");
    expect(numberToWordsUz(101, { script: "cyrillic" })).toBe("бир юз бир");
  });

  it("converts 1000 to bir ming", () => {
    expect(numberToWordsUz(1000)).toBe("bir ming");
    expect(numberToWordsUz(1000, { script: "cyrillic" })).toBe("бир минг");
  });

  it("converts 2026 to ikki ming yigirma olti", () => {
    expect(numberToWordsUz(2026)).toBe("ikki ming yigirma olti");
    expect(numberToWordsUz(2026, { script: "cyrillic" })).toBe(
      "икки минг йигирма олти"
    );
  });

  it("converts 1000000 to bir million", () => {
    expect(numberToWordsUz(1000000)).toBe("bir million");
    expect(numberToWordsUz(1000000, { script: "cyrillic" })).toBe(
      "бир миллион"
    );
  });

  it("converts 1250000 with and without currency", () => {
    expect(numberToWordsUz(1250000)).toBe("bir million ikki yuz ellik ming");
    expect(numberToWordsUz(1250000, { currency: true })).toBe(
      "bir million ikki yuz ellik ming so'm"
    );
    expect(
      numberToWordsUz(1250000, { script: "cyrillic", currency: true })
    ).toBe("бир миллион икки юз эллик минг сўм");
  });

  it("converts 999999999999 accurately", () => {
    expect(numberToWordsUz(999999999999)).toBe(
      "to'qqiz yuz to'qson to'qqiz milliard to'qqiz yuz to'qson to'qqiz million to'qqiz yuz to'qson to'qqiz ming to'qqiz yuz to'qson to'qqiz"
    );
  });

  it("supports bigint values up to 999 trillion", () => {
    expect(numberToWordsUz(1_000_000_000_000n)).toBe("bir trillion");
    expect(numberToWordsUz(999_999_999_999_999n)).toBe(
      "to'qqiz yuz to'qson to'qqiz trillion to'qqiz yuz to'qson to'qqiz milliard to'qqiz yuz to'qson to'qqiz million to'qqiz yuz to'qson to'qqiz ming to'qqiz yuz to'qson to'qqiz"
    );
  });

  it("skips zero intermediate groups cleanly", () => {
    expect(numberToWordsUz(1_000_001)).toBe("bir million bir");
    expect(numberToWordsUz(1_000_000_001)).toBe("bir milliard bir");
    expect(numberToWordsUz(1_000_000_000_005n)).toBe("bir trillion besh");
  });

  it("handles negative integers in latin and cyrillic with optional currency", () => {
    expect(numberToWordsUz(-1)).toBe("minus bir");
    expect(numberToWordsUz(-2026)).toBe("minus ikki ming yigirma olti");
    expect(numberToWordsUz(-500, { currency: true })).toBe(
      "minus besh yuz so'm"
    );
    expect(numberToWordsUz(-1000, { script: "cyrillic", currency: true })).toBe(
      "минус бир минг сўм"
    );
    expect(numberToWordsUz(-999_999_999_999_999n)).toContain(
      "minus to'qqiz yuz to'qson to'qqiz trillion"
    );
  });

  it("throws RangeError for non-integers", () => {
    expect(() => numberToWordsUz(1.5)).toThrow(RangeError);
    expect(() => numberToWordsUz(-0.1)).toThrow(RangeError);
    expect(() => numberToWordsUz(Number.NaN)).toThrow(RangeError);
    expect(() => numberToWordsUz(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => numberToWordsUz(Number.NEGATIVE_INFINITY)).toThrow(RangeError);
  });

  it("throws RangeError beyond 999 trillion", () => {
    expect(() => numberToWordsUz(1_000_000_000_000_000)).toThrow(RangeError);
    expect(() => numberToWordsUz(1_000_000_000_000_000n)).toThrow(RangeError);
    expect(() => numberToWordsUz(-1_000_000_000_000_000n)).toThrow(RangeError);
  });
});
