/**
 * Russian loanword transliteration is dictionary-based; contributions welcome.
 */

const LATIN_STEMS: Record<string, string> = {
  yanvar: "январ",
  fevral: "феврал",
  mart: "март",
  aprel: "апрел",
  may: "май",
  iyun: "июн",
  iyul: "июл",
  avgust: "август",
  sentabr: "сентябр",
  oktabr: "октябр",
  noyabr: "ноябр",
  dekabr: "декабр",
  sirk: "цирк",
  sirka: "сирка",
  sement: "цемент",
  atseton: "ацетон",
  sex: "цех",
  obyekt: "объект",
  subyekt: "субъект",
  militsiya: "милиция",
  litsey: "лицей",
  konsert: "концерт",
  sentner: "центнер",
  abzas: "абзац",
  aksiya: "акция",
  blits: "блиц",
  seksiya: "секция",
  podyezd: "подъезд",
  kompyuter: "компьютер",
  shpris: "шприц",
};

const CYRILLIC_STEMS: Record<string, string> = {
  сентябрь: "sentabr",
  сентябр: "sentabr",
  октябрь: "oktabr",
  октябр: "oktabr",
  блиц: "blits",
  секция: "seksiya",
  подъезд: "podyezd",
  абзац: "abzas",
  компьютер: "kompyuter",
  шприц: "shpris",
};

const LATIN_SUFFIXES: readonly string[] = [
  "chilik",
  "gacha",
  "ingiz",
  "mizda",
  "imiz",
  "ning",
  "lari",
  "dagi",
  "lash",
  "lar",
  "dan",
  "siz",
  "lik",
  "dek",
  "day",
  "miz",
  "dir",
  "cha",
  "chi",
  "ing",
  "ni",
  "ga",
  "ka",
  "da",
  "im",
  "si",
  "li",
  "la",
  "ku",
  "mi",
  "i",
];

const CYRILLIC_SUFFIXES: readonly string[] = [
  "чилик",
  "гача",
  "ингиз",
  "мизда",
  "имиз",
  "нинг",
  "лари",
  "даги",
  "лаш",
  "лар",
  "дан",
  "сиз",
  "лик",
  "дек",
  "дай",
  "миз",
  "дир",
  "ча",
  "чи",
  "инг",
  "ни",
  "га",
  "ка",
  "да",
  "им",
  "си",
  "ли",
  "ла",
  "ку",
  "ми",
  "и",
];

function isValidSuffixChain(restLower: string, suffixes: readonly string[]): boolean {
  if (restLower.length === 0) {
    return true;
  }
  const n = restLower.length;
  const reachable = new Array<boolean>(n + 1).fill(false);
  reachable[0] = true;
  for (let i = 0; i < n; i++) {
    if (!reachable[i]) {
      continue;
    }
    for (const suffix of suffixes) {
      if (restLower.startsWith(suffix, i)) {
        reachable[i + suffix.length] = true;
      }
    }
  }
  return reachable[n];
}

const SORTED_LATIN_STEMS = Object.entries(LATIN_STEMS).sort(
  (a, b) => b[0].length - a[0].length
);

const SORTED_CYRILLIC_STEMS = Object.entries(CYRILLIC_STEMS).sort(
  (a, b) => b[0].length - a[0].length
);

export interface StemMatch {
  cyrillicOrLatinStem: string;
  suffix: string;
  matchedStemLength: number;
}

function isUpper(c: string): boolean {
  return c !== c.toLowerCase() && c === c.toUpperCase();
}

const LATIN_TO_CYRILLIC_DIGRAPH_TARGETS: Record<string, string> = {
  sh: "ш",
  ch: "ч",
  ts: "ц",
  ye: "е",
  yo: "ё",
  yu: "ю",
  ya: "я",
};

const CYRILLIC_TO_LATIN_DIGRAPH_TARGETS: Record<string, string> = {
  ш: "sh",
  ч: "ch",
  ц: "ts",
  е: "ye",
  ё: "yo",
  ю: "yu",
  я: "ya",
};

export function applyStemCase(sourceStem: string, targetLower: string): string {
  if (sourceStem.length === 0) {
    return targetLower;
  }
  if (sourceStem === sourceStem.toUpperCase() && sourceStem !== sourceStem.toLowerCase()) {
    return targetLower.toUpperCase();
  }
  if (sourceStem === sourceStem.toLowerCase()) {
    return targetLower;
  }
  if (
    isUpper(sourceStem[0]) &&
    sourceStem.slice(1) === sourceStem.slice(1).toLowerCase()
  ) {
    return targetLower[0].toUpperCase() + targetLower.slice(1);
  }

  const srcLower = sourceStem.toLowerCase();
  const chars: string[] = [];
  const isSignPlaceholder: boolean[] = [];
  let si = 0;
  let ti = 0;

  while (ti < targetLower.length) {
    const tCh = targetLower[ti];
    if ((tCh === "ъ" || tCh === "ь") && si < sourceStem.length && srcLower[si] !== tCh) {
      chars.push(tCh);
      isSignPlaceholder.push(true);
      ti += 1;
      continue;
    }

    while (
      si < sourceStem.length &&
      (srcLower[si] === "ъ" || srcLower[si] === "ь") &&
      tCh !== srcLower[si]
    ) {
      si += 1;
    }

    if (si >= sourceStem.length) {
      chars.push(tCh);
      isSignPlaceholder.push(false);
      ti += 1;
      continue;
    }

    const sCh = sourceStem[si];
    const sLow = srcLower[si];
    const sUpper = isUpper(sCh);

    if (si + 1 < sourceStem.length) {
      const sPair = srcLower.slice(si, si + 2);
      if (LATIN_TO_CYRILLIC_DIGRAPH_TARGETS[sPair] === tCh) {
        chars.push(sUpper ? tCh.toUpperCase() : tCh);
        isSignPlaceholder.push(false);
        si += 2;
        ti += 1;
        continue;
      }
    }

    if (ti + 1 < targetLower.length) {
      const tPair = targetLower.slice(ti, ti + 2);
      if (CYRILLIC_TO_LATIN_DIGRAPH_TARGETS[sLow] === tPair) {
        const nextSrcUpper = si + 1 < sourceStem.length && isUpper(sourceStem[si + 1]);
        chars.push(sUpper ? tPair[0].toUpperCase() : tPair[0]);
        isSignPlaceholder.push(false);
        chars.push(sUpper && nextSrcUpper ? tPair[1].toUpperCase() : tPair[1]);
        isSignPlaceholder.push(false);
        si += 1;
        ti += 2;
        continue;
      }
    }

    chars.push(sUpper ? tCh.toUpperCase() : tCh);
    isSignPlaceholder.push(false);
    si += 1;
    ti += 1;
  }

  for (let k = 0; k < chars.length; k++) {
    if (isSignPlaceholder[k]) {
      const leftUpper = k > 0 && isUpper(chars[k - 1]);
      const rightUpper = k + 1 < chars.length && isUpper(chars[k + 1]);
      chars[k] = leftUpper && rightUpper ? chars[k].toUpperCase() : chars[k];
    }
  }

  return chars.join("");
}

function matchStem(
  word: string,
  sortedStems: Array<[string, string]>,
  suffixes: readonly string[],
  rejectMayVowelSuffix: boolean
): StemMatch | null {
  const lower = word.toLowerCase();
  for (const [stem, target] of sortedStems) {
    if (!lower.startsWith(stem)) {
      continue;
    }
    const suffix = word.slice(stem.length);
    if (rejectMayVowelSuffix && stem === "may" && /^[aoue]/i.test(suffix)) {
      continue;
    }
    if (!isValidSuffixChain(suffix.toLowerCase(), suffixes)) {
      continue;
    }
    return {
      cyrillicOrLatinStem: applyStemCase(word.slice(0, stem.length), target),
      suffix,
      matchedStemLength: stem.length,
    };
  }
  return null;
}

export function matchLatinException(word: string): StemMatch | null {
  return matchStem(word, SORTED_LATIN_STEMS, LATIN_SUFFIXES, true);
}

export function matchCyrillicException(word: string): StemMatch | null {
  return matchStem(word, SORTED_CYRILLIC_STEMS, CYRILLIC_SUFFIXES, false);
}
