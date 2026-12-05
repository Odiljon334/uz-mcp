export type NumberScript = "latin" | "cyrillic";

export interface NumberToWordsOptions {
  script?: NumberScript;
  currency?: boolean;
}

const MAX_ABS_VALUE = 999_999_999_999_999n;

interface ScriptWords {
  zero: string;
  minus: string;
  hundred: string;
  currency: string;
  units: readonly string[];
  tens: readonly string[];
  scales: readonly string[];
}

const WORDS: Record<NumberScript, ScriptWords> = {
  latin: {
    zero: "nol",
    minus: "minus",
    hundred: "yuz",
    currency: "so'm",
    units: [
      "",
      "bir",
      "ikki",
      "uch",
      "to'rt",
      "besh",
      "olti",
      "yetti",
      "sakkiz",
      "to'qqiz",
    ],
    tens: [
      "",
      "o'n",
      "yigirma",
      "o'ttiz",
      "qirq",
      "ellik",
      "oltmish",
      "yetmish",
      "sakson",
      "to'qson",
    ],
    scales: ["", "ming", "million", "milliard", "trillion"],
  },
  cyrillic: {
    zero: "нол",
    minus: "минус",
    hundred: "юз",
    currency: "сўм",
    units: [
      "",
      "бир",
      "икки",
      "уч",
      "тўрт",
      "беш",
      "олти",
      "етти",
      "саккиз",
      "тўққиз",
    ],
    tens: [
      "",
      "ўн",
      "йигирма",
      "ўттиз",
      "қирқ",
      "эллик",
      "олтмиш",
      "етмиш",
      "саксон",
      "тўқсон",
    ],
    scales: ["", "минг", "миллион", "миллиард", "триллион"],
  },
};

function convertHundredsGroup(group: number, dict: ScriptWords): string[] {
  const parts: string[] = [];
  const hundreds = Math.floor(group / 100);
  const remainder = group % 100;
  const tens = Math.floor(remainder / 10);
  const ones = remainder % 10;

  if (hundreds > 0) {
    parts.push(dict.units[hundreds], dict.hundred);
  }
  if (tens > 0) {
    parts.push(dict.tens[tens]);
  }
  if (ones > 0) {
    parts.push(dict.units[ones]);
  }

  return parts;
}

export function numberToWordsUz(
  n: number | bigint,
  opts?: NumberToWordsOptions
): string {
  const script: NumberScript = opts?.script ?? "latin";
  const currency = opts?.currency ?? false;
  const dict = WORDS[script];

  let value: bigint;
  if (typeof n === "number") {
    if (!Number.isFinite(n) || !Number.isInteger(n)) {
      throw new RangeError("Input must be a finite integer");
    }
    value = BigInt(n);
  } else if (typeof n === "bigint") {
    value = n;
  } else {
    throw new RangeError("Input must be a number or bigint");
  }

  const absValue = value < 0n ? -value : value;
  if (absValue > MAX_ABS_VALUE) {
    throw new RangeError("Input exceeds supported range (up to 999 trillion)");
  }

  if (value === 0n) {
    return currency ? `${dict.zero} ${dict.currency}` : dict.zero;
  }

  const parts: string[] = [];
  if (value < 0n) {
    parts.push(dict.minus);
  }

  const groups: number[] = [];
  let remaining = absValue;
  while (remaining > 0n) {
    groups.push(Number(remaining % 1000n));
    remaining /= 1000n;
  }

  for (let scaleIndex = groups.length - 1; scaleIndex >= 0; scaleIndex--) {
    const group = groups[scaleIndex];
    if (group === 0) {
      continue;
    }
    parts.push(...convertHundredsGroup(group, dict));
    if (scaleIndex > 0) {
      parts.push(dict.scales[scaleIndex]);
    }
  }

  if (currency) {
    parts.push(dict.currency);
  }

  return parts.join(" ");
}
