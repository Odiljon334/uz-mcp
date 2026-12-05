import regionsJson from "../data/regions.json" with { type: "json" };

export type PlaceType = "region" | "district" | "city";

export interface PlaceRecord {
  soato: string;
  name_uz: string;
  name_uz_cyrl: string;
  name_ru: string;
  type: PlaceType;
  parent_soato?: string;
  admin_center?: string;
}

export interface PlaceMatch extends PlaceRecord {
  score: number;
}

export interface FindPlaceOptions {
  limit?: number;
  type?: PlaceType;
}

const PLACES: readonly PlaceRecord[] = regionsJson as PlaceRecord[];
const REGIONS: readonly PlaceRecord[] = PLACES.filter((p) => p.type === "region");

const APOSTROPHE_RE = /['ʻ‘’`ʼʹˈ]/g;
const SUFFIX_RE =
  /(?<!\p{L})(?:viloyati|viloyat|tumani|tuman|shahri|shahar|respublikasi|respublika|sh\.|a\.p\.|shaharchasi|shaharcha|область|район|город|республика|вилояти|вилоят|тумани|туман|шаҳри|шаҳар|республикаси|республика|шаҳарчаси|шаҳарча)(?!\p{L})/gu;

const CYRILLIC_YO_RE = /ё/g;

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(APOSTROPHE_RE, "'")
    .replace(CYRILLIC_YO_RE, "е")
    .replace(/[-–—]/g, " ")
    .replace(/\s+/g, " ");
}

function stripApostrophes(value: string): string {
  return value.replace(/'/g, "");
}

function stripSuffixes(value: string): string {
  return value.replace(SUFFIX_RE, " ").replace(/\s+/g, " ").trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const del = prev[j] + 1;
      const ins = curr[j - 1] + 1;
      const sub = prev[j - 1] + cost;
      curr[j] = Math.min(del, ins, sub);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[n];
}

function scoreSingleField(queryNorm: string, targetRaw: string): number {
  const targetNorm = normalizeText(targetRaw);
  if (!targetNorm) return 0;

  if (queryNorm === targetNorm) return 1.0;

  const qCore = stripSuffixes(queryNorm);
  const tCore = stripSuffixes(targetNorm);

  if (qCore && tCore) {
    if (qCore === tCore) return 0.96;
    if (queryNorm === tCore || qCore === targetNorm) return 0.97;
  }

  const qNoApos = stripApostrophes(qCore || queryNorm);
  const tNoApos = stripApostrophes(tCore || targetNorm);
  const qFullNoApos = stripApostrophes(queryNorm);
  const tFullNoApos = stripApostrophes(targetNorm);

  if (qFullNoApos === tFullNoApos) return 0.95;
  if (qNoApos && tNoApos && qNoApos === tNoApos) return 0.93;

  if (tCore.startsWith(qCore) && qCore.length >= 2) {
    return 0.85 + 0.08 * (qCore.length / tCore.length);
  }
  if (tFullNoApos.startsWith(qFullNoApos) && qFullNoApos.length >= 2) {
    return 0.84 + 0.08 * (qFullNoApos.length / tFullNoApos.length);
  }
  if (tNoApos.startsWith(qNoApos) && qNoApos.length >= 2) {
    return 0.82 + 0.08 * (qNoApos.length / tNoApos.length);
  }

  if (qCore.length >= 3 && tCore.includes(qCore)) {
    return 0.72 + 0.1 * (qCore.length / tCore.length);
  }
  if (qNoApos.length >= 3 && tNoApos.includes(qNoApos)) {
    return 0.7 + 0.1 * (qNoApos.length / tNoApos.length);
  }

  const maxLen = Math.max(qNoApos.length, tNoApos.length);
  if (maxLen === 0) return 0;
  const dist = levenshtein(qNoApos, tNoApos);
  const sim = 1 - dist / maxLen;

  let bestSim = sim;
  if (!qCore || !tCore) {
    const maxFullLen = Math.max(qFullNoApos.length, tFullNoApos.length);
    const simFull = 1 - levenshtein(qFullNoApos, tFullNoApos) / maxFullLen;
    bestSim = Math.max(bestSim, simFull);
  }

  return bestSim >= 0.55 ? Number((bestSim * 0.88).toFixed(4)) : 0;
}

function scorePlace(queryNorm: string, place: PlaceRecord): number {
  if (queryNorm === place.soato) return 1.0;

  const scores = [
    scoreSingleField(queryNorm, place.name_uz),
    scoreSingleField(queryNorm, place.name_uz_cyrl),
    scoreSingleField(queryNorm, place.name_ru),
  ];

  if (place.admin_center) {
    const centerScore = scoreSingleField(queryNorm, place.admin_center);
    scores.push(centerScore * 0.85);
  }

  return Number(Math.max(...scores).toFixed(4));
}

const MIN_MATCH_SCORE = 0.55;

export function listRegions(): PlaceRecord[] {
  return REGIONS.map((r) => ({ ...r }));
}

export function listDistricts(regionQuery: string): PlaceRecord[] {
  if (typeof regionQuery !== "string") return [];
  const queryNorm = normalizeText(regionQuery);
  if (!queryNorm) return [];

  let matchedRegion: PlaceRecord | undefined = PLACES.find(
    (p) => (p.type === "region" || p.soato === "1714401") && p.soato === queryNorm
  );

  if (!matchedRegion) {
    let bestScore = 0;
    for (const region of REGIONS) {
      const score = scorePlace(queryNorm, region);
      if (score > bestScore) {
        bestScore = score;
        matchedRegion = region;
      }
    }
    if (!matchedRegion || bestScore < MIN_MATCH_SCORE) {
      return [];
    }
  }

  const prefix = matchedRegion.soato;
  return PLACES.filter((p) => p.soato !== prefix && p.soato.startsWith(prefix)).map(
    (p) => ({ ...p })
  );
}

export function findPlace(
  query: string,
  options: FindPlaceOptions = {}
): PlaceMatch[] {
  if (typeof query !== "string") return [];
  const queryNorm = normalizeText(query);
  if (!queryNorm) return [];

  const limit = options.limit !== undefined && options.limit > 0 ? options.limit : 10;
  const candidates = options.type
    ? PLACES.filter((p) => p.type === options.type)
    : PLACES;

  const matches: PlaceMatch[] = [];
  for (const place of candidates) {
    const score = scorePlace(queryNorm, place);
    if (score >= MIN_MATCH_SCORE) {
      matches.push({ ...place, score });
    }
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.type !== b.type) {
      if (a.type === "region") return -1;
      if (b.type === "region") return 1;
    }
    return a.soato.localeCompare(b.soato);
  });

  return matches.slice(0, limit);
}
