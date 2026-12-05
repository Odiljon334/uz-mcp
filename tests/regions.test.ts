import { describe, expect, it } from "vitest";
import { findPlace, listDistricts, listRegions } from "../src/lib/regions.js";

describe("regions", () => {
  it("lists all 14 top-level regions with unique SOATO codes", () => {
    const regions = listRegions();
    expect(regions).toHaveLength(14);
    const codes = new Set(regions.map((r) => r.soato));
    expect(codes.size).toBe(14);
    expect(regions.every((r) => r.type === "region")).toBe(true);
    expect(regions.some((r) => r.soato === "1735" && r.name_uz.includes("Qoraqalpog'iston"))).toBe(true);
    expect(regions.some((r) => r.soato === "1726" && r.name_uz === "Toshkent shahri")).toBe(true);
  });

  it("has sane district/city counts across all 14 regions", () => {
    const regions = listRegions();
    const expectedCounts: Record<string, number> = {
      "1703": 16,
      "1706": 13,
      "1708": 13,
      "1710": 16,
      "1712": 11,
      "1714": 14,
      "1718": 16,
      "1722": 15,
      "1724": 11,
      "1726": 12,
      "1727": 22,
      "1730": 19,
      "1733": 13,
      "1735": 17,
    };

    let totalDistricts = 0;
    for (const region of regions) {
      const children = listDistricts(region.soato);
      expect(children.length).toBe(expectedCounts[region.soato]);
      for (const child of children) {
        expect(child.parent_soato).toBeDefined();
        expect(child.name_uz.length).toBeGreaterThan(0);
        expect(child.name_uz_cyrl.length).toBeGreaterThan(0);
        expect(child.name_ru.length).toBeGreaterThan(0);
        expect(child.type === "district" || child.type === "city").toBe(true);
      }
      totalDistricts += children.length;
    }
    expect(totalDistricts).toBe(208);
  });

  it("includes admin_center only on the 14 top-level regions and omits it on all district-level entries", () => {
    const regions = listRegions();
    for (const r of regions) {
      expect(r.parent_soato).toBeUndefined();
      expect(r.admin_center).toBeDefined();
      const children = listDistricts(r.soato);
      for (const child of children) {
        expect(child.admin_center).toBeUndefined();
        expect(child.name_uz).not.toContain("Yettitom");
        expect(child.name_ru).not.toContain("Еттитом");
        if (child.type === "city") {
          expect(child.name_uz).toMatch(/shahri$/);
          expect(child.soato).toMatch(/^17\d{2}4\d{2}$/);
        }
      }
    }
    expect(findPlace("Yettitom")).toEqual([]);
  });

  it("lists districts by region name in Latin, Cyrillic, and Russian", () => {
    const lat = listDistricts("Farg'ona viloyati");
    const cyr = listDistricts("Фарғона вилояти");
    const ru = listDistricts("Ферганская область");
    expect(lat).toHaveLength(19);
    expect(cyr.map((d) => d.soato)).toEqual(lat.map((d) => d.soato));
    expect(ru.map((d) => d.soato)).toEqual(lat.map((d) => d.soato));
  });

  it("handles apostrophe variants in listDistricts", () => {
    const a = listDistricts("Qoraqalpog'iston Respublikasi");
    const b = listDistricts("Qoraqalpogʻiston Respublikasi");
    const c = listDistricts("Qoraqalpog‘iston");
    const d = listDistricts("Qoraqalpog’iston");
    expect(a).toHaveLength(17);
    expect(b.map((x) => x.soato)).toEqual(a.map((x) => x.soato));
    expect(c.map((x) => x.soato)).toEqual(a.map((x) => x.soato));
    expect(d.map((x) => x.soato)).toEqual(a.map((x) => x.soato));
  });

  it("distinguishes Toshkent shahri vs Toshkent viloyati in listDistricts", () => {
    const cityDistricts = listDistricts("Toshkent shahri");
    const regionDistricts = listDistricts("Toshkent viloyati");
    expect(cityDistricts).toHaveLength(12);
    expect(regionDistricts).toHaveLength(22);
    expect(cityDistricts.some((d) => d.soato === "1726294")).toBe(true);
    expect(regionDistricts.some((d) => d.soato === "1727401")).toBe(true);
  });

  it("returns empty array for unknown or empty regionQuery in listDistricts", () => {
    expect(listDistricts("")).toEqual([]);
    expect(listDistricts("   ")).toEqual([]);
    expect(listDistricts("Atlantis viloyati")).toEqual([]);
    expect(listDistricts("9999")).toEqual([]);
  });

  it("finds places by Uzbek Latin with case-insensitivity and fuzzy matching", () => {
    const exact = findPlace("chilonzor tumani");
    expect(exact.length).toBeGreaterThan(0);
    expect(exact[0].soato).toBe("1726294");
    expect(exact[0].score).toBe(1);

    const fuzzy = findPlace("Samarqnd");
    expect(fuzzy.length).toBeGreaterThan(0);
    expect(fuzzy.some((m) => m.soato === "1718" || m.soato === "1718401")).toBe(true);
    expect(fuzzy[0].score).toBeGreaterThan(0.55);
  });

  it("finds places in Uzbek Cyrillic script", () => {
    const qoqon = findPlace("Қўқон");
    expect(qoqon.length).toBeGreaterThan(0);
    expect(qoqon[0].soato).toBe("1730405");

    const andijon = findPlace("Андижон вилояти");
    expect(andijon[0].soato).toBe("1703");
    expect(andijon[0].score).toBe(1);
  });

  it("finds places in Russian including cleaned Cyrillic names", () => {
    const buxoro = findPlace("Бухарская область");
    expect(buxoro[0].soato).toBe("1706");
    expect(buxoro[0].score).toBe(1);

    const chirchiq = findPlace("Чирчик");
    expect(chirchiq[0].soato).toBe("1727419");

    const shirin = findPlace("Ширин");
    expect(shirin[0].soato).toBe("1724410");
  });

  it("uses official '<adjective> район' Russian forms and strips Cyrillic/Latin qualifiers in any position", () => {
    for (const r of listRegions()) {
      for (const child of listDistricts(r.soato)) {
        if (child.type === "district") {
          expect(child.name_ru).toMatch(/(?:ский|цкий|ный|ой|ий) район$/);
        }
      }
    }

    expect(findPlace("Сох")[0].soato).toBe("1730226");
    expect(findPlace("Сохский район")[0].soato).toBe("1730226");
    expect(findPlace("Сохский район")[0].name_ru).toBe("Сохский район");
    expect(findPlace("район Сох")[0].soato).toBe("1730226");

    expect(findPlace("Самаркандский район")[0].soato).toBe("1718233");
    expect(findPlace("район Самарканд", { type: "district" })[0].soato).toBe("1718233");

    expect(findPlace("город Ташкент")[0].soato).toBe("1726");
    expect(findPlace("Ташкент город")[0].soato).toBe("1726");
    expect(findPlace("область Бухарская")[0].soato).toBe("1706");
    expect(findPlace("тумани Чилонзор")[0].soato).toBe("1726294");
    expect(findPlace("tumani Chilonzor")[0].soato).toBe("1726294");
    expect(findPlace("Шаҳрисабз шаҳри")[0].soato).toBe("1710405");
  });

  it("finds places across all apostrophe variants and missing apostrophes", () => {
    const variants = ["Qo'qon", "Qoʻqon", "Qo‘qon", "Qo’qon", "Qo`qon", "Qoqon"];
    for (const v of variants) {
      const res = findPlace(v);
      expect(res.length).toBeGreaterThan(0);
      expect(res[0].soato).toBe("1730405");
    }

    const orta = findPlace("Oʻrta Chirchiq");
    expect(orta[0].soato).toBe("1727253");
  });

  it("includes recently established and renamed administrative units", () => {
    expect(findPlace("Ko'kdala")[0].soato).toBe("1710240");
    expect(findPlace("Yangihayot")[0].soato).toBe("1726292");
    expect(findPlace("Bo'ston tumani")[0].soato).toBe("1703209");
    expect(findPlace("G'ozg'on")[0].soato).toBe("1712412");
    expect(findPlace("Davlatobod")[0].soato).toBe("1714401365");
    expect(findPlace("Tuproqqal'a")[0].soato).toBe("1733221");
  });

  it("returns empty array for unknown or empty queries in findPlace and respects options", () => {
    expect(findPlace("")).toEqual([]);
    expect(findPlace("   ")).toEqual([]);
    expect(findPlace("NonexistentPlaceXYZ999")).toEqual([]);

    const limited = findPlace("Toshkent", { limit: 2, type: "region" });
    expect(limited.length).toBeLessThanOrEqual(2);
    expect(limited.every((m) => m.type === "region")).toBe(true);
    for (let i = 1; i < limited.length; i++) {
      expect(limited[i - 1].score).toBeGreaterThanOrEqual(limited[i].score);
    }
  });
});
