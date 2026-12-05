import { describe, expect, it } from "vitest";
import { getHolidays, isWorkingDay } from "../src/lib/calendar.js";

describe("calendar", () => {
  it("returns all 7 fixed Labor Code Art. 208 holidays and excludes Dec 31 as a fixed holiday", () => {
    const res = getHolidays(2025);
    expect(res.laborCodeArticle).toBe("Mehnat kodeksi 208-modda");
    expect(res.fixed).toHaveLength(7);
    expect(res.fixed.map((h) => h.date)).toEqual([
      "2025-01-01",
      "2025-03-08",
      "2025-03-21",
      "2025-05-09",
      "2025-09-01",
      "2025-10-01",
      "2025-12-08",
    ]);
    expect(res.fixed.some((h) => h.date.endsWith("-12-31"))).toBe(false);
  });

  it("marks each of the 7 fixed public holidays as non-working and verified", () => {
    const fixedDates = [
      "2025-01-01",
      "2025-03-08",
      "2025-03-21",
      "2025-05-09",
      "2025-09-01",
      "2025-10-01",
      "2025-12-08",
    ];
    for (const d of fixedDates) {
      const check = isWorkingDay(d);
      expect(check.working).toBe(false);
      expect(check.verified).toBe(true);
      expect(check.reason).toContain("208-modda");
    }
  });

  it("returns verified Ramazon hayiti and Qurbon hayiti dates for 2023-2026 with lex.uz sources", () => {
    const expected: Record<number, [string, string]> = {
      2023: ["2023-04-21", "2023-06-28"],
      2024: ["2024-04-10", "2024-06-16"],
      2025: ["2025-03-30", "2025-06-06"],
      2026: ["2026-03-20", "2026-05-27"],
    };
    for (const [yearStr, [ramazon, qurbon]] of Object.entries(expected)) {
      const res = getHolidays(Number(yearStr));
      expect(res.known).toBe(true);
      expect(res.movable.known).toBe(true);
      expect(res.movable.holidays).toHaveLength(2);
      expect(res.movable.holidays[0].date).toBe(ramazon);
      expect(res.movable.holidays[1].date).toBe(qurbon);
      expect(res.movable.holidays[0].sourceUrl).toContain("lex.uz");
      expect(res.movable.holidays[1].sourceUrl).toContain("lex.uz");
    }
  });

  it("marks verified Hayit dates as non-working in isWorkingDay", () => {
    const check2024 = isWorkingDay("2024-04-10");
    expect(check2024).toMatchObject({
      working: false,
      verified: true,
    });
    expect(check2024.reason).toContain("Ramazon hayiti");

    const check2026 = isWorkingDay("2026-05-27");
    expect(check2026).toMatchObject({
      working: false,
      verified: true,
    });
    expect(check2026.reason).toContain("Qurbon hayiti");
  });

  it("returns known: false without guessing for unverified years", () => {
    for (const year of [2022, 2027, 2030]) {
      const res = getHolidays(year);
      expect(res.known).toBe(false);
      expect(res.movable.known).toBe(false);
      expect(res.movable.holidays).toEqual([]);
      expect(res.decrees.known).toBe(false);
      expect(res.fixed).toHaveLength(7);
    }
  });

  it("returns working: null and verified: false for non-fixed dates in unverified years", () => {
    const res = isWorkingDay("2027-05-12");
    expect(res.working).toBeNull();
    expect(res.verified).toBe(false);

    const fixedInUnverified = isWorkingDay("2027-01-01");
    expect(fixedInUnverified.working).toBe(false);
    expect(fixedInUnverified.verified).toBe(true);
  });

  it("treats regular Saturdays and Sundays as off in 5-day workweek", () => {
    const sat = isWorkingDay("2026-04-11");
    const sun = isWorkingDay("2026-04-12");
    expect(sat).toMatchObject({ working: false, verified: true, week: 5 });
    expect(sun).toMatchObject({ working: false, verified: true, week: 5 });
  });

  it("treats regular Saturdays as working and Sundays as off in 6-day workweek", () => {
    const sat = isWorkingDay("2026-04-11", { week: 6 });
    const sun = isWorkingDay("2026-04-12", { week: 6 });
    expect(sat).toMatchObject({ working: true, verified: true, week: 6 });
    expect(sun).toMatchObject({ working: false, verified: true, week: 6 });
  });

  it("handles 2024 PF-213 Saturday transfers and additional non-working days", () => {
    expect(isWorkingDay("2024-12-14", { week: 5 }).working).toBe(true);
    expect(isWorkingDay("2024-12-30", { week: 5 }).working).toBe(false);
    expect(isWorkingDay("2024-12-30", { week: 6 }).working).toBe(false);
    expect(isWorkingDay("2024-12-31", { week: 5 }).working).toBe(false);
    expect(isWorkingDay("2024-12-31", { week: 6 }).working).toBe(false);
  });

  it("handles 2026 PF-257 Saturday transfer (Dec 12 -> Dec 31) and extra holidays", () => {
    expect(isWorkingDay("2026-12-12", { week: 5 }).working).toBe(true);
    expect(isWorkingDay("2026-12-12", { week: 6 }).working).toBe(true);
    expect(isWorkingDay("2026-12-31", { week: 5 }).working).toBe(false);
    expect(isWorkingDay("2026-12-31", { week: 6 }).working).toBe(false);
    expect(isWorkingDay("2026-08-31", { week: 6 }).working).toBe(false);
    expect(isWorkingDay("2026-05-30", { week: 6 }).working).toBe(false);
  });

  it("applies Labor Code Art. 208 Saturday holiday rollover only to 5-day workweek", () => {
    expect(isWorkingDay("2025-03-10", { week: 5 }).working).toBe(false);
    expect(isWorkingDay("2025-03-10", { week: 6 }).working).toBe(true);

    expect(isWorkingDay("2026-03-23", { week: 5 }).working).toBe(false);
    expect(isWorkingDay("2026-03-23", { week: 6 }).working).toBe(true);

    expect(isWorkingDay("2026-05-11", { week: 5 }).working).toBe(false);
    expect(isWorkingDay("2026-05-11", { week: 6 }).working).toBe(true);
  });

  it("applies Labor Code Art. 208 Sunday holiday rollover to both 5-day and 6-day weeks", () => {
    expect(isWorkingDay("2024-09-02", { week: 5 }).working).toBe(false);
    expect(isWorkingDay("2024-09-02", { week: 6 }).working).toBe(false);
    expect(isWorkingDay("2025-03-31", { week: 5 }).working).toBe(false);
    expect(isWorkingDay("2025-03-31", { week: 6 }).working).toBe(false);
  });

  it("handles 2023 PF-58 cancellation of Apr 29 Saturday transfer and 2025 PQ-452 Jan 4 transfer", () => {
    expect(isWorkingDay("2023-04-24", { week: 6 }).working).toBe(false);
    expect(isWorkingDay("2023-04-29", { week: 5 }).working).toBe(false);
    expect(isWorkingDay("2023-04-29", { week: 6 }).working).toBe(true);

    expect(isWorkingDay("2025-01-04", { week: 5 }).working).toBe(true);
    expect(isWorkingDay("2025-01-02", { week: 5 }).working).toBe(false);
    expect(isWorkingDay("2025-01-02", { week: 6 }).working).toBe(false);
  });

  it("attributes 2023-06-29 to PF-100 and 2023-06-30 / 2023-07-01 to PF-270 as amended by PF-58", () => {
    const res2023 = getHolidays(2023);
    const jun29 = res2023.decrees.additionalDays.find((d) => d.date === "2023-06-29");
    const jun30 = res2023.decrees.additionalDays.find((d) => d.date === "2023-06-30");
    const jul01 = res2023.decrees.additionalDays.find((d) => d.date === "2023-07-01");

    expect(jun29?.decree).toContain("PF-100");
    expect(jun29?.sourceUrl).toContain("-6505614");
    expect(jun30?.decree).toContain("PF-270");
    expect(jun30?.decree).toContain("PF-58");
    expect(jun30?.sourceUrl).toContain("6324664");
    expect(jul01?.decree).toContain("PF-270");
    expect(jul01?.decree).toContain("PF-58");
    expect(jul01?.sourceUrl).toContain("6324664");
  });

  it("cites Labor Code Art. 131 for 2000-01-01..2023-04-29, Art. 208 from 2023-04-30, and leaves pre-2000 dates unverified", () => {
    const res2023 = getHolidays(2023);
    const jan1_2023 = res2023.fixed.find((h) => h.date === "2023-01-01");
    const mar8_2023 = res2023.fixed.find((h) => h.date === "2023-03-08");
    const mar21_2023 = res2023.fixed.find((h) => h.date === "2023-03-21");
    const may9_2023 = res2023.fixed.find((h) => h.date === "2023-05-09");

    expect(jan1_2023).toMatchObject({ article: "Mehnat kodeksi 131-modda", sourceUrl: "https://lex.uz/docs/142859" });
    expect(mar8_2023).toMatchObject({ article: "Mehnat kodeksi 131-modda", sourceUrl: "https://lex.uz/docs/142859" });
    expect(mar21_2023).toMatchObject({ article: "Mehnat kodeksi 131-modda", sourceUrl: "https://lex.uz/docs/142859" });
    expect(may9_2023).toMatchObject({ article: "Mehnat kodeksi 208-modda", sourceUrl: "https://lex.uz/docs/6257288" });

    expect(isWorkingDay("2023-01-01")).toMatchObject({ working: false, verified: true });
    expect(isWorkingDay("2023-01-01").reason).toContain("131-modda");
    expect(isWorkingDay("2023-03-21").reason).toContain("131-modda");
    expect(isWorkingDay("2023-05-09").reason).toContain("208-modda");

    const res2022 = getHolidays(2022);
    expect(res2022.laborCodeArticle).toBe("Mehnat kodeksi 131-modda");
    expect(res2022.laborCodeUrl).toBe("https://lex.uz/docs/142859");
    expect(res2022.fixed.every((h) => h.article === "Mehnat kodeksi 131-modda" && h.sourceUrl === "https://lex.uz/docs/142859")).toBe(true);
    expect(isWorkingDay("2022-09-01")).toMatchObject({ working: false, verified: true });
    expect(isWorkingDay("2022-09-01").reason).toContain("131-modda");

    const res2000 = getHolidays(2000);
    expect(res2000.laborCodeArticle).toBe("Mehnat kodeksi 131-modda");
    expect(res2000.fixed).toHaveLength(7);
    expect(isWorkingDay("2000-01-01")).toMatchObject({ working: false, verified: true });
    expect(isWorkingDay("2000-01-01").reason).toContain("131-modda");

    for (const pre2000Date of ["1990-09-01", "1995-01-01", "1996-09-01", "1999-09-01", "1999-12-31"]) {
      const check = isWorkingDay(pre2000Date);
      expect(check.working).toBeNull();
      expect(check.verified).toBe(false);
    }
    for (const pre2000Year of [1990, 1996, 1999]) {
      const res = getHolidays(pre2000Year);
      expect(res.known).toBe(false);
      expect(res.fixed).toEqual([]);
      expect(res.holidays).toEqual([]);
    }
  });

  it("returns verified: false and no holiday name for 1997-05-09", () => {
    const check = isWorkingDay("1997-05-09");
    expect(check.verified).toBe(false);
    expect(check.working).toBeNull();
    expect(check.reason).not.toContain("Xotira");
    expect(check.reason).not.toContain("Remembrance");
    expect(check.reason).not.toContain("Victory");

    const res1997 = getHolidays(1997);
    expect(res1997.known).toBe(false);
    expect(res1997.fixed).toEqual([]);
    expect(res1997.holidays).toEqual([]);
  });

  it("accepts Date objects and rejects invalid dates, years, or week options", () => {
    const wed = isWorkingDay(new Date("2026-04-15"));
    expect(wed).toMatchObject({ date: "2026-04-15", working: true, verified: true });

    expect(() => isWorkingDay("2024-02-30")).toThrow();
    expect(() => isWorkingDay("not-a-date")).toThrow();
    expect(() => getHolidays(1800)).toThrow();
    expect(() => isWorkingDay("2026-04-15", { week: 7 as 5 })).toThrow();
  });
});
