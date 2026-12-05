/**
 * Uzbek Latin <-> Cyrillic transliteration.
 *
 * Deterministic contract for Latin -> Cyrillic apostrophe-like chars (' ‘ ’ ` ʻ ʼ):
 * A. ʻ (U+02BB) and ʼ (U+02BC): always letter modifiers (after o/g -> ў/ғ; after other letters -> ъ),
 *    except the s/S + apostrophe + h/H separator rule below.
 * B. Inside a word (letter before AND letter after, or after an o'/g' modifier before a letter):
 *    modifier (o -> ў, g -> ғ, otherwise ъ), except the s/S + apostrophe + h/H separator rule below.
 * A/B Exception (s–h separator): an apostrophe-like char between s/S and h/H (e.g., Is'hoq, Isʼhoq)
 *    acts as a separator producing nothing (-> Исҳоқ), preventing sh -> ш.
 * C. At word end after g/G: unconditional modifier -> ғ/Ғ (tog‘, ulug‘, yog'), regardless of quoteOpen.
 * D. Quote state (one boolean per input, quoteOpen, initially false; reset to false at a blank line
 *    such as \n\n or \r\n\r\n, NOT at a single \n):
 *    - At word start (before a letter, not after a letter or modifier): opens a quote (quoteOpen = true),
 *      output unchanged.
 *    - At word end after o/O: if quoteOpen is true and the char is closing-capable (' or ’), closes the
 *      quote (quoteOpen = false, output unchanged); otherwise modifier -> ў/Ў (obro' -> обрў, mo' -> мў).
 *    - Other word-end or non-adjacent cases: if quoteOpen is true (and for non-adjacent chars, the char
 *      is ' or ’), closes the quote (quoteOpen = false); output unchanged.
 *
 * Known limitations / out of scope:
 * - Ambiguous quoting immediately after g/G (e.g. ‘TOG’) is treated as a g/G modifier under rule C.
 * - Inside an open quote, a word ending in o' with a closing-capable apostrophe (e.g. 'obro') closes
 *   the quote ('обро') because quote closing wins.
 * - Mixed-script input (e.g. O'збекистон) is out of scope.
 */
import {
  matchCyrillicException,
  matchLatinException,
} from "./translitExceptions.js";

const APOSTROPHES = new Set(["'", "ʻ", "’", "`", "ʼ", "‘"]);
const MODIFIER_ONLY_APOSTROPHES = new Set(["ʻ", "ʼ"]);
const CLOSING_QUOTE_APOSTROPHES = new Set(["'", "’"]);

const LATIN_TO_CYRILLIC_SINGLE: Record<string, string> = {
  a: "а",
  b: "б",
  d: "д",
  f: "ф",
  g: "г",
  h: "ҳ",
  i: "и",
  j: "ж",
  k: "к",
  l: "л",
  m: "м",
  n: "н",
  o: "о",
  p: "п",
  q: "қ",
  r: "р",
  s: "с",
  t: "т",
  u: "у",
  v: "в",
  x: "х",
  y: "й",
  z: "з",
};

const CYRILLIC_TO_LATIN_SINGLE: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  ж: "j",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "x",
  э: "e",
  қ: "q",
  ҳ: "h",
};

const CYRILLIC_VOWELS = new Set([
  "а",
  "е",
  "ё",
  "и",
  "о",
  "у",
  "э",
  "ю",
  "я",
  "ў",
]);

const CYRILLIC_IOTATED_VOWELS = new Set(["е", "ё", "ю", "я"]);
const LATIN_VOWELS = new Set(["a", "e", "i", "o", "u"]);

const CYRILLIC_LETTER_RE = /^[А-Яа-яЁёЎўҚқҒғҲҳ]$/;
const LATIN_LETTER_RE = /^[A-Za-z]$/;

type PrevKind = "boundary" | "vowel" | "consonant" | "sign";

function isUpperChar(c: string): boolean {
  return c !== c.toLowerCase() && c === c.toUpperCase();
}

function matchCase(baseLower: string, upper: boolean): string {
  return upper ? baseLower.toUpperCase() : baseLower;
}

function isCyrillicLetter(c: string): boolean {
  return c.length === 1 && CYRILLIC_LETTER_RE.test(c);
}

function isCyrillicUpper(c: string): boolean {
  return isCyrillicLetter(c) && isUpperChar(c);
}

function isCyrillicLower(c: string): boolean {
  return isCyrillicLetter(c) && c === c.toLowerCase() && c !== c.toUpperCase();
}

function isCyrillicVowel(c: string): boolean {
  return c.length === 1 && CYRILLIC_VOWELS.has(c.toLowerCase());
}

function isModifierForOG(s: string, ogIndex: number, quoteOpen: boolean): boolean {
  const ap = ogIndex + 1 < s.length ? s[ogIndex + 1] : "";
  if (!APOSTROPHES.has(ap)) {
    return false;
  }
  if (MODIFIER_ONLY_APOSTROPHES.has(ap)) {
    return true;
  }
  const after = ogIndex + 2 < s.length ? s[ogIndex + 2] : "";
  if (LATIN_LETTER_RE.test(after)) {
    return true;
  }
  const after2 = ogIndex + 3 < s.length ? s[ogIndex + 3] : "";
  if (APOSTROPHES.has(after) && LATIN_LETTER_RE.test(after2)) {
    return true;
  }
  if (s[ogIndex].toLowerCase() === "g") {
    return true;
  }
  return !(quoteOpen && CLOSING_QUOTE_APOSTROPHES.has(ap));
}

function extractLatinWordEnd(s: string, start: number): number {
  let j = start;
  while (j < s.length) {
    const c = s[j];
    if (LATIN_LETTER_RE.test(c)) {
      j += 1;
      continue;
    }
    if (APOSTROPHES.has(c) && j > start) {
      const next = j + 1 < s.length ? s[j + 1] : "";
      if (LATIN_LETTER_RE.test(next) || MODIFIER_ONLY_APOSTROPHES.has(c)) {
        j += 1;
        continue;
      }
      if (s[j - 1].toLowerCase() === "g") {
        j += 1;
        continue;
      }
    }
    break;
  }
  return j;
}

function shouldConvertTsToTse(s: string, index: number, prevKind: PrevKind): boolean {
  if (prevKind === "boundary") {
    return true;
  }
  const rest = s.slice(index + 2);
  const wordTailMatch = rest.match(/^[A-Za-z'ʻ’`ʼ‘]*/);
  const wordTail = (wordTailMatch ? wordTailMatch[0] : "").toLowerCase();
  if (wordTail.length === 0) {
    return true;
  }
  if (/^(iy|io|ia|ie|ey|ent|ept|ess|enz|ikl|ist|izm|it|er|um)/.test(wordTail)) {
    return true;
  }
  if (/^(ina|ins)/.test(wordTail)) {
    return true;
  }
  return false;
}

interface QuoteState {
  quoteOpen: boolean;
}

function latinToCyrillicInternal(
  s: string,
  initialPrevKind: PrevKind,
  initialPrevChar: string,
  state: QuoteState
): string {
  let out = "";
  let prevKind: PrevKind = initialPrevKind;
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    const lower = ch.toLowerCase();
    const upper = isUpperChar(ch);
    const prevChar = i > 0 ? s[i - 1] : initialPrevChar;
    const next = i + 1 < s.length ? s[i + 1] : "";
    const nextLower = next.toLowerCase();
    const next2 = i + 2 < s.length ? s[i + 2] : "";
    const next2Lower = next2.toLowerCase();

    if (prevKind === "boundary" && LATIN_LETTER_RE.test(ch)) {
      const wordEnd = extractLatinWordEnd(s, i);
      const word = s.slice(i, wordEnd);
      const match = matchLatinException(word);
      if (match) {
        const stemLastChar = word[match.matchedStemLength - 1];
        const stemEndKind: PrevKind = LATIN_VOWELS.has(stemLastChar.toLowerCase())
          ? "vowel"
          : "consonant";
        out +=
          match.cyrillicOrLatinStem +
          (match.suffix.length > 0
            ? latinToCyrillicInternal(match.suffix, stemEndKind, stemLastChar, state)
            : "");
        const wordLastChar = word[word.length - 1].toLowerCase();
        prevKind = LATIN_VOWELS.has(wordLastChar) ? "vowel" : "consonant";
        i = wordEnd;
        continue;
      }
    }

    if (
      (lower === "o" || lower === "g") &&
      APOSTROPHES.has(next) &&
      isModifierForOG(s, i, state.quoteOpen)
    ) {
      if (lower === "o") {
        out += matchCase("ў", upper);
        prevKind = "vowel";
      } else {
        out += matchCase("ғ", upper);
        prevKind = "consonant";
      }
      i += 2;
      continue;
    }

    if (lower === "s" && APOSTROPHES.has(next) && next2Lower === "h") {
      out += matchCase("с", upper) + matchCase("ҳ", isUpperChar(next2));
      prevKind = "consonant";
      i += 3;
      continue;
    }

    if (lower === "s" && nextLower === "h") {
      out += matchCase("ш", upper);
      prevKind = "consonant";
      i += 2;
      continue;
    }

    if (lower === "c" && nextLower === "h") {
      out += matchCase("ч", upper);
      prevKind = "consonant";
      i += 2;
      continue;
    }

    if (lower === "t" && nextLower === "s" && shouldConvertTsToTse(s, i, prevKind)) {
      out += matchCase("ц", upper);
      prevKind = "consonant";
      i += 2;
      continue;
    }

    if (lower === "y") {
      if (
        nextLower === "o" &&
        !(APOSTROPHES.has(next2) && isModifierForOG(s, i + 1, state.quoteOpen))
      ) {
        out += matchCase("ё", upper);
        prevKind = "vowel";
        i += 2;
        continue;
      }
      if (nextLower === "u") {
        out += matchCase("ю", upper);
        prevKind = "vowel";
        i += 2;
        continue;
      }
      if (nextLower === "a") {
        out += matchCase("я", upper);
        prevKind = "vowel";
        i += 2;
        continue;
      }
      if (nextLower === "e") {
        if (prevKind === "consonant") {
          out += "ь" + matchCase("е", upper);
        } else {
          out += matchCase("е", upper);
        }
        prevKind = "vowel";
        i += 2;
        continue;
      }
    }

    if (lower === "e") {
      const cyr = prevKind === "boundary" || prevKind === "vowel" ? "э" : "е";
      out += matchCase(cyr, upper);
      prevKind = "vowel";
      i += 1;
      continue;
    }

    if (APOSTROPHES.has(ch)) {
      const prevIsLetter = LATIN_LETTER_RE.test(prevChar);
      const nextIsLetter = LATIN_LETTER_RE.test(next);
      if (prevIsLetter && (MODIFIER_ONLY_APOSTROPHES.has(ch) || nextIsLetter)) {
        const upperSign = isUpperChar(prevChar) && isUpperChar(next);
        out += matchCase("ъ", upperSign);
        prevKind = "sign";
      } else if (prevKind !== "boundary" && nextIsLetter) {
        const prevLetter = prevIsLetter ? prevChar : i >= 2 ? s[i - 2] : "";
        const upperSign = isUpperChar(prevLetter) && isUpperChar(next);
        out += matchCase("ъ", upperSign);
        prevKind = "sign";
      } else if (!prevIsLetter && nextIsLetter) {
        state.quoteOpen = true;
        out += ch;
        prevKind = "boundary";
      } else {
        if (
          state.quoteOpen &&
          (prevIsLetter || CLOSING_QUOTE_APOSTROPHES.has(ch))
        ) {
          state.quoteOpen = false;
        }
        out += ch;
        prevKind = "boundary";
      }
      i += 1;
      continue;
    }

    if (lower in LATIN_TO_CYRILLIC_SINGLE) {
      const cyr = LATIN_TO_CYRILLIC_SINGLE[lower];
      out += matchCase(cyr, upper);
      prevKind =
        lower === "a" || lower === "i" || lower === "o" || lower === "u"
          ? "vowel"
          : "consonant";
      i += 1;
      continue;
    }

    if (ch === "\n" && /^[ \t]*\r?\n/.test(s.slice(i + 1))) {
      state.quoteOpen = false;
    }

    out += ch;
    prevKind = "boundary";
    i += 1;
  }

  return out;
}

export function latinToCyrillic(s: string): string {
  return latinToCyrillicInternal(s, "boundary", "", { quoteOpen: false });
}

function cyrillicToLatinInternal(s: string, initialPrevChar: string): string {
  let out = "";
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    const lower = ch.toLowerCase();
    const upper = isUpperChar(ch);
    const prev = i > 0 ? s[i - 1] : initialPrevChar;
    const next = i + 1 < s.length ? s[i + 1] : "";

    if (
      isCyrillicLetter(ch) &&
      !isCyrillicLetter(prev) &&
      !LATIN_LETTER_RE.test(prev)
    ) {
      let wordEnd = i;
      while (wordEnd < s.length && isCyrillicLetter(s[wordEnd])) {
        wordEnd += 1;
      }
      const word = s.slice(i, wordEnd);
      const match = matchCyrillicException(word);
      if (match) {
        const stemLastChar = word[match.matchedStemLength - 1];
        out +=
          match.cyrillicOrLatinStem +
          (match.suffix.length > 0
            ? cyrillicToLatinInternal(match.suffix, stemLastChar)
            : "");
        i = wordEnd;
        continue;
      }
    }

    if (lower === "с" && next.toLowerCase() === "ҳ") {
      out += (upper ? "S" : "s") + "'" + (isCyrillicUpper(next) ? "H" : "h");
      i += 2;
      continue;
    }

    const allCaps =
      upper &&
      (isCyrillicUpper(next) || (isCyrillicUpper(prev) && !isCyrillicLower(next)));

    if (lower === "ц" && next.toLowerCase() === "ц") {
      out += allCaps ? "TS" : upper ? "Ts" : "ts";
      i += 2;
      continue;
    }

    if (lower === "ц") {
      const afterVowel = isCyrillicVowel(prev) || prev.toLowerCase() === "й";
      const insideWord = isCyrillicLetter(next);
      if (afterVowel && insideWord) {
        out += allCaps ? "TS" : upper ? "Ts" : "ts";
      } else {
        out += upper ? "S" : "s";
      }
      i += 1;
      continue;
    }

    if (lower === "е") {
      const isWordStartOrAfterVowelOrSign =
        (!isCyrillicLetter(prev) && !LATIN_LETTER_RE.test(prev)) ||
        isCyrillicVowel(prev) ||
        prev.toLowerCase() === "ъ" ||
        prev.toLowerCase() === "ь";
      if (isWordStartOrAfterVowelOrSign) {
        out += allCaps ? "YE" : upper ? "Ye" : "ye";
      } else {
        out += upper ? "E" : "e";
      }
      i += 1;
      continue;
    }

    if (lower === "ё") {
      out += allCaps ? "YO" : upper ? "Yo" : "yo";
      i += 1;
      continue;
    }

    if (lower === "ю") {
      out += allCaps ? "YU" : upper ? "Yu" : "yu";
      i += 1;
      continue;
    }

    if (lower === "я") {
      out += allCaps ? "YA" : upper ? "Ya" : "ya";
      i += 1;
      continue;
    }

    if (lower === "ш") {
      out += allCaps ? "SH" : upper ? "Sh" : "sh";
      i += 1;
      continue;
    }

    if (lower === "ч") {
      out += allCaps ? "CH" : upper ? "Ch" : "ch";
      i += 1;
      continue;
    }

    if (lower === "щ") {
      out += allCaps ? "SHCH" : upper ? "Shch" : "shch";
      i += 1;
      continue;
    }

    if (lower === "ў") {
      out += upper ? "O'" : "o'";
      i += 1;
      continue;
    }

    if (lower === "ғ") {
      out += upper ? "G'" : "g'";
      i += 1;
      continue;
    }

    if (lower === "ъ") {
      const prevIsConsonant = isCyrillicLetter(prev) && !isCyrillicVowel(prev);
      if (prevIsConsonant && CYRILLIC_IOTATED_VOWELS.has(next.toLowerCase())) {
        i += 1;
        continue;
      }
      out += "'";
      i += 1;
      continue;
    }

    if (lower === "ь") {
      i += 1;
      continue;
    }

    if (lower === "ы") {
      out += upper ? "I" : "i";
      i += 1;
      continue;
    }

    if (lower in CYRILLIC_TO_LATIN_SINGLE) {
      out += matchCase(CYRILLIC_TO_LATIN_SINGLE[lower], upper);
      i += 1;
      continue;
    }

    if (APOSTROPHES.has(ch)) {
      out += "'";
      i += 1;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

export function cyrillicToLatin(s: string): string {
  return cyrillicToLatinInternal(s, "");
}
