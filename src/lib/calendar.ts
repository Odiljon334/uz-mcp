import calendarJson from "../data/calendar.json" with { type: "json" };

export type WorkWeek = 5 | 6;

export interface FixedHoliday {
  date: string;
  month: number;
  day: number;
  name_uz: string;
  name_uz_cyrl: string;
  name_ru: string;
  name_en: string;
  article: string;
  sourceUrl: string;
}

export interface MovableHoliday {
  date: string;
  kind: "ramazon_hayiti" | "qurbon_hayiti";
  name_uz: string;
  name_uz_cyrl: string;
  name_ru: string;
  name_en: string;
  decree: string;
  sourceUrl: string;
}

export interface AdditionalNonWorkingDay {
  date: string;
  week: "all" | 5 | 6;
  decree: string;
  sourceUrl: string;
}

export interface WorkingDayTransfer {
  from: string;
  to: string;
  week: 5 | 6;
  decree: string;
  sourceUrl: string;
}

export interface RolloverDay {
  from: string;
  to: string;
  week: 5 | 6;
  holidayName: string;
  article: string;
}

export type CombinedHoliday =
  | (FixedHoliday & { kind: "fixed" })
  | MovableHoliday;

export interface HolidaysResult {
  year: number;
  known: boolean;
  laborCodeArticle: string;
  laborCodeUrl: string;
  fixed: FixedHoliday[];
  movable: {
    known: boolean;
    holidays: MovableHoliday[];
  };
  decrees: {
    known: boolean;
    additionalDays: AdditionalNonWorkingDay[];
    transfers: WorkingDayTransfer[];
    rollovers: RolloverDay[];
  };
  holidays: CombinedHoliday[];
}

export interface IsWorkingDayOptions {
  week?: WorkWeek;
}

export interface WorkingDayResult {
  date: string;
  week: WorkWeek;
  working: boolean | null;
  reason: string;
  verified: boolean;
}

interface VerifiedYearData {
  movableHolidays: MovableHoliday[];
  additionalDays: AdditionalNonWorkingDay[];
  transfers: WorkingDayTransfer[];
}

interface CalendarData {
  laborCode: {
    article: string;
    effectiveDate: string;
    sourceUrl: string;
  };
  previousLaborCode: {
    article: string;
    verifiedFrom: string;
    endDate: string;
    sourceUrl: string;
  };
  fixedHolidays: Array<{
    month: number;
    day: number;
    name_uz: string;
    name_uz_cyrl: string;
    name_ru: string;
    name_en: string;
    article: string;
  }>;
  verifiedYears: Record<string, VerifiedYearData>;
}

const DATA: CalendarData = calendarJson as CalendarData;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatDateUtc(d: Date): string {
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function parseIsoDate(input: string | Date): { year: number; month: number; day: number; iso: string; utcDate: Date } {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      throw new Error("Invalid Date instance");
    }
    const year = input.getUTCFullYear();
    const month = input.getUTCMonth() + 1;
    const day = input.getUTCDate();
    const iso = `${year}-${pad2(month)}-${pad2(day)}`;
    return { year, month, day, iso, utcDate: new Date(Date.UTC(year, month - 1, day)) };
  }

  if (typeof input !== "string") {
    throw new Error("Date must be a YYYY-MM-DD string or Date instance");
  }

  const trimmed = input.trim();
  const match = DATE_RE.exec(trimmed);
  if (!match) {
    throw new Error(`Invalid date format "${input}": expected YYYY-MM-DD`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() + 1 !== month ||
    utcDate.getUTCDate() !== day
  ) {
    throw new Error(`Non-existent calendar date "${input}"`);
  }

  return { year, month, day, iso: trimmed, utcDate };
}

function validateYear(year: number): void {
  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    throw new Error(`Invalid year "${year}": expected an integer between 1900 and 2100`);
  }
}

function resolveLaborCodeForDate(iso: string): { article: string; sourceUrl: string } | null {
  if (iso >= DATA.laborCode.effectiveDate) {
    return {
      article: DATA.laborCode.article,
      sourceUrl: DATA.laborCode.sourceUrl,
    };
  }
  if (iso >= DATA.previousLaborCode.verifiedFrom) {
    return {
      article: DATA.previousLaborCode.article,
      sourceUrl: DATA.previousLaborCode.sourceUrl,
    };
  }
  return null;
}

function resolveLaborCodeForYear(year: number): { article: string; sourceUrl: string } {
  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;
  if (yearStart >= DATA.laborCode.effectiveDate) {
    return {
      article: DATA.laborCode.article,
      sourceUrl: DATA.laborCode.sourceUrl,
    };
  }
  if (yearEnd < DATA.previousLaborCode.verifiedFrom) {
    return {
      article: "Unverified (pre-2000)",
      sourceUrl: "",
    };
  }
  if (yearEnd < DATA.laborCode.effectiveDate) {
    return {
      article: DATA.previousLaborCode.article,
      sourceUrl: DATA.previousLaborCode.sourceUrl,
    };
  }
  return {
    article: `${DATA.previousLaborCode.article} / ${DATA.laborCode.article}`,
    sourceUrl: DATA.laborCode.sourceUrl,
  };
}

function buildFixedHolidays(year: number): FixedHoliday[] {
  const result: FixedHoliday[] = [];
  for (const h of DATA.fixedHolidays) {
    const date = `${year}-${pad2(h.month)}-${pad2(h.day)}`;
    const code = resolveLaborCodeForDate(date);
    if (!code) continue;
    result.push({
      date,
      month: h.month,
      day: h.day,
      name_uz: h.name_uz,
      name_uz_cyrl: h.name_uz_cyrl,
      name_ru: h.name_ru,
      name_en: h.name_en,
      article: code.article,
      sourceUrl: code.sourceUrl,
    });
  }
  return result;
}

function isNominalRestDay(dayOfWeek: number, week: WorkWeek, iso: string, transferredFromSet: Set<string>): boolean {
  if (dayOfWeek === 0) return true;
  if (week === 5 && dayOfWeek === 6 && !transferredFromSet.has(iso)) return true;
  return false;
}

function computeRolloversForWeek(
  year: number,
  week: WorkWeek,
  fixed: FixedHoliday[],
  yearData: VerifiedYearData
): RolloverDay[] {
  const holidayMap = new Map<string, string>();
  for (const h of fixed) {
    holidayMap.set(h.date, h.name_uz);
  }
  for (const m of yearData.movableHolidays) {
    holidayMap.set(m.date, m.name_uz);
  }

  const transferredFromSet = new Set<string>(
    yearData.transfers.filter((t) => t.week === week).map((t) => t.from)
  );
  const nonWorkingDecreeSet = new Set<string>();
  for (const a of yearData.additionalDays) {
    if (a.week === "all" || a.week === week) {
      nonWorkingDecreeSet.add(a.date);
    }
  }
  for (const t of yearData.transfers) {
    if (t.week === week) {
      nonWorkingDecreeSet.add(t.to);
    }
  }

  const rollovers: RolloverDay[] = [];
  const rolloverTargets = new Set<string>();
  const sortedDates = Array.from(holidayMap.keys()).sort();

  for (const hDate of sortedDates) {
    if (hDate < DATA.laborCode.effectiveDate) continue;

    const parsed = parseIsoDate(hDate);
    const dow = parsed.utcDate.getUTCDay();
    if (!isNominalRestDay(dow, week, hDate, transferredFromSet)) continue;

    let cursor = new Date(parsed.utcDate.getTime());
    for (let step = 0; step < 14; step++) {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      const candidateIso = formatDateUtc(cursor);
      const candidateDow = cursor.getUTCDay();

      if (isNominalRestDay(candidateDow, week, candidateIso, transferredFromSet)) continue;
      if (holidayMap.has(candidateIso)) continue;
      if (nonWorkingDecreeSet.has(candidateIso)) continue;
      if (rolloverTargets.has(candidateIso)) continue;

      rolloverTargets.add(candidateIso);
      rollovers.push({
        from: hDate,
        to: candidateIso,
        week,
        holidayName: holidayMap.get(hDate) ?? "",
        article: DATA.laborCode.article,
      });
      break;
    }
  }

  return rollovers;
}

export function getHolidays(year: number): HolidaysResult {
  validateYear(year);

  const fixed = buildFixedHolidays(year);
  const yearCode = resolveLaborCodeForYear(year);
  const yearData = DATA.verifiedYears[String(year)];

  if (!yearData) {
    return {
      year,
      known: false,
      laborCodeArticle: yearCode.article,
      laborCodeUrl: yearCode.sourceUrl,
      fixed,
      movable: {
        known: false,
        holidays: [],
      },
      decrees: {
        known: false,
        additionalDays: [],
        transfers: [],
        rollovers: [],
      },
      holidays: fixed.map((h) => ({ ...h, kind: "fixed" as const })),
    };
  }

  const rollovers = [
    ...computeRolloversForWeek(year, 5, fixed, yearData),
    ...computeRolloversForWeek(year, 6, fixed, yearData),
  ];

  const combined: CombinedHoliday[] = [
    ...fixed.map((h) => ({ ...h, kind: "fixed" as const })),
    ...yearData.movableHolidays.map((m) => ({ ...m })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return {
    year,
    known: true,
    laborCodeArticle: yearCode.article,
    laborCodeUrl: yearCode.sourceUrl,
    fixed,
    movable: {
      known: true,
      holidays: yearData.movableHolidays.map((m) => ({ ...m })),
    },
    decrees: {
      known: true,
      additionalDays: yearData.additionalDays.map((a) => ({ ...a })),
      transfers: yearData.transfers.map((t) => ({ ...t })),
      rollovers,
    },
    holidays: combined,
  };
}

export function isWorkingDay(
  date: string | Date,
  options: IsWorkingDayOptions = {}
): WorkingDayResult {
  const week: WorkWeek = options.week ?? 5;
  if (week !== 5 && week !== 6) {
    throw new Error(`Invalid week option "${week}": expected 5 or 6`);
  }

  const { year, iso, utcDate } = parseIsoDate(date);
  validateYear(year);

  const fixed = buildFixedHolidays(year);
  const fixedMatch = fixed.find((h) => h.date === iso);
  if (fixedMatch) {
    return {
      date: iso,
      week,
      working: false,
      reason: `${fixedMatch.name_uz} (${fixedMatch.article})`,
      verified: true,
    };
  }

  const yearData = DATA.verifiedYears[String(year)];
  if (!yearData) {
    return {
      date: iso,
      week,
      working: null,
      reason: `Unverified year ${year}: movable holidays and annual presidential decree transfers are not verified`,
      verified: false,
    };
  }

  const movableMatch = yearData.movableHolidays.find((m) => m.date === iso);
  if (movableMatch) {
    return {
      date: iso,
      week,
      working: false,
      reason: `${movableMatch.name_uz} (${movableMatch.decree})`,
      verified: true,
    };
  }

  const transferFromMatch = yearData.transfers.find(
    (t) => t.from === iso && t.week === week
  );
  if (transferFromMatch) {
    return {
      date: iso,
      week,
      working: true,
      reason: `Transferred working day (rest day moved from ${transferFromMatch.from} to ${transferFromMatch.to}, ${transferFromMatch.decree})`,
      verified: true,
    };
  }

  const transferToMatch = yearData.transfers.find(
    (t) => t.to === iso && t.week === week
  );
  if (transferToMatch) {
    return {
      date: iso,
      week,
      working: false,
      reason: `Transferred rest day (moved from ${transferToMatch.from}, ${transferToMatch.decree})`,
      verified: true,
    };
  }

  const additionalMatch = yearData.additionalDays.find(
    (a) => a.date === iso && (a.week === "all" || a.week === week)
  );
  if (additionalMatch) {
    return {
      date: iso,
      week,
      working: false,
      reason: `Additional non-working day (${additionalMatch.decree})`,
      verified: true,
    };
  }

  const rollovers = computeRolloversForWeek(year, week, fixed, yearData);
  const rolloverMatch = rollovers.find((r) => r.to === iso);
  if (rolloverMatch) {
    return {
      date: iso,
      week,
      working: false,
      reason: `Rest day rolled over under ${rolloverMatch.article} (from ${rolloverMatch.from} — ${rolloverMatch.holidayName})`,
      verified: true,
    };
  }

  const dow = utcDate.getUTCDay();
  if (dow === 0) {
    return {
      date: iso,
      week,
      working: false,
      reason: "Sunday (weekly rest day)",
      verified: true,
    };
  }
  if (dow === 6 && week === 5) {
    return {
      date: iso,
      week,
      working: false,
      reason: "Saturday (5-day workweek rest day)",
      verified: true,
    };
  }

  return {
    date: iso,
    week,
    working: true,
    reason: `Regular working day (${week}-day workweek)`,
    verified: true,
  };
}
