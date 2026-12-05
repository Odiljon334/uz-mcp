import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearCbuCache } from "../src/lib/cbu.js";
import { createServer } from "../src/server.js";

const cbuAllFixture = JSON.parse(
  readFileSync(new URL("./fixtures/cbu-all.json", import.meta.url), "utf8")
) as Array<{ Ccy: string }>;

const cbuUsdDateFixture = JSON.parse(
  readFileSync(
    new URL("./fixtures/cbu-usd-2024-11-15.json", import.meta.url),
    "utf8"
  )
) as unknown[];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    statusText: status === 200 ? "OK" : "Error",
    headers: { "content-type": "application/json" },
  });
}

type ToolCallResponse = Awaited<ReturnType<Client["callTool"]>>;

function parseToolJson<T = Record<string, unknown>>(result: ToolCallResponse): T {
  expect(result.isError).not.toBe(true);
  const content = result.content as Array<{ type: string; text?: string }>;
  expect(content.length).toBeGreaterThan(0);
  expect(content[0].type).toBe("text");
  return JSON.parse(content[0].text ?? "") as T;
}

function getErrorText(result: ToolCallResponse): string {
  expect(result.isError).toBe(true);
  const content = result.content as Array<{ type: string; text?: string }>;
  expect(content.length).toBeGreaterThan(0);
  expect(content[0].type).toBe("text");
  const text = content[0].text ?? "";
  expect(text.length).toBeGreaterThan(0);
  return text;
}

async function setupClientServer(customFetch?: typeof fetch) {
  const server = createServer(customFetch ? { fetch: customFetch } : {});
  const client = new Client({ name: "uz-mcp-test-client", version: "0.1.0" });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();

  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);

  return {
    client,
    server,
    async cleanup() {
      await Promise.all([client.close(), server.close()]);
    },
  };
}

describe("uz-mcp MCP server", () => {
  let activeCleanup: (() => Promise<void>) | null = null;

  beforeEach(() => {
    clearCbuCache();
  });

  afterEach(async () => {
    if (activeCleanup) {
      await activeCleanup();
      activeCleanup = null;
    }
    vi.restoreAllMocks();
  });

  it("lists all 7 tools with descriptions and input schemas", async () => {
    const ctx = await setupClientServer();
    activeCleanup = ctx.cleanup;

    const { tools } = await ctx.client.listTools();
    expect(tools).toHaveLength(7);

    const expectedNames = [
      "cbu_exchange_rates",
      "convert_currency",
      "transliterate",
      "number_to_words_uz",
      "validate_id",
      "uz_regions",
      "uz_calendar",
    ];
    expect(tools.map((t) => t.name)).toEqual(expectedNames);

    for (const tool of tools) {
      expect(typeof tool.description).toBe("string");
      expect(tool.description!.length).toBeGreaterThan(20);
      expect(tool.inputSchema).toBeDefined();
      expect(tool.inputSchema.type).toBe("object");
      expect(tool.inputSchema.properties).toBeDefined();
      expect(tool.inputSchema.additionalProperties).toBe(false);
    }

    const numWordsTool = tools.find((t) => t.name === "number_to_words_uz")!;
    expect(numWordsTool.description).toContain("'so'm'");
    expect(numWordsTool.description).not.toContain("so\\'m");
    const currencyProp = numWordsTool.inputSchema.properties?.currency as
      | { description?: string }
      | undefined;
    expect(currencyProp?.description).toContain("'so'm'");
    expect(currencyProp?.description).not.toContain("so\\'m");

    const validateTool = tools.find((t) => t.name === "validate_id")!;
    expect(validateTool.description?.toLowerCase()).toContain(
      "returns valid:false with reasons for invalid input; iserror is only for malformed requests"
    );

    const calendarTool = tools.find((t) => t.name === "uz_calendar")!;
    expect(calendarTool.description).toContain("2023-2026");
    expect(calendarTool.description).toContain("known:false");
  });

  it("rejects unknown fields with isError:true naming the unknown field for every tool", async () => {
    const mockFetch = vi.fn<typeof fetch>(async () => jsonResponse(cbuAllFixture));
    const ctx = await setupClientServer(mockFetch);
    activeCleanup = ctx.cleanup;

    const cases: Array<{
      name: string;
      args: Record<string, unknown>;
      unknownKey: string;
    }> = [
      {
        name: "cbu_exchange_rates",
        args: { curreny: "USD" },
        unknownKey: "curreny",
      },
      {
        name: "convert_currency",
        args: { amount: 100, from: "USD", to: "UZS", extra: true },
        unknownKey: "extra",
      },
      {
        name: "transliterate",
        args: { text: "Salom", to: "cyrillic", mode: "strict" },
        unknownKey: "mode",
      },
      {
        name: "number_to_words_uz",
        args: { number: 10, curr: true },
        unknownKey: "curr",
      },
      {
        name: "validate_id",
        args: { kind: "phone", value: "+998901234567", strict: true },
        unknownKey: "strict",
      },
      {
        name: "uz_regions",
        args: { qurey: "Urgut" },
        unknownKey: "qurey",
      },
      {
        name: "uz_calendar",
        args: { year: 2025, workweek: 5 },
        unknownKey: "workweek",
      },
    ];

    for (const testCase of cases) {
      const res = await ctx.client.callTool({
        name: testCase.name,
        arguments: testCase.args,
      });
      const errText = getErrorText(res);
      expect(errText).toContain(testCase.unknownKey);
    }
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("handles cbu_exchange_rates with mocked fetch and returns error on bad input/HTTP failure", async () => {
    const mockFetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes("/2024-11-15/")) {
        return jsonResponse(cbuUsdDateFixture);
      }
      if (url.includes("/json/")) {
        return jsonResponse(cbuAllFixture);
      }
      return jsonResponse({ error: "Not found" }, 404);
    });

    const ctx = await setupClientServer(mockFetch);
    activeCleanup = ctx.cleanup;

    const allRes = await ctx.client.callTool({
      name: "cbu_exchange_rates",
      arguments: {},
    });
    const allData = parseToolJson<{ date: string; rates: Array<{ code: string }> }>(
      allRes
    );
    expect(allData.date).toBe("2026-12-05");
    expect(allData.rates.length).toBe(5);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const usdRes = await ctx.client.callTool({
      name: "cbu_exchange_rates",
      arguments: { currency: "usd", date: "2024-11-15" },
    });
    const usdData = parseToolJson<{
      date: string;
      rates: Array<{ code: string; rate: number }>;
    }>(usdRes);
    expect(usdData.date).toBe("2024-11-15");
    expect(usdData.rates).toHaveLength(1);
    expect(usdData.rates[0].code).toBe("USD");

    const badDateRes = await ctx.client.callTool({
      name: "cbu_exchange_rates",
      arguments: { date: "2025/01/01" },
    });
    expect(getErrorText(badDateRes)).toContain("YYYY-MM-DD");

    const unknownCurrencyRes = await ctx.client.callTool({
      name: "cbu_exchange_rates",
      arguments: { currency: "XYZ" },
    });
    expect(getErrorText(unknownCurrencyRes)).toContain("XYZ");
  });

  it("handles convert_currency with mocked fetch and returns error on invalid currency/date", async () => {
    const mockFetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes("/json/all/2024-11-15/")) {
        return jsonResponse(cbuUsdDateFixture);
      }
      return jsonResponse(cbuAllFixture);
    });

    const ctx = await setupClientServer(mockFetch);
    activeCleanup = ctx.cleanup;

    const usdToUzs = await ctx.client.callTool({
      name: "convert_currency",
      arguments: { amount: 100, from: "USD", to: "UZS" },
    });
    const converted = parseToolJson<{
      amount: number;
      from: string;
      to: string;
      result: number;
      rate_date: string;
    }>(usdToUzs);
    expect(converted.from).toBe("USD");
    expect(converted.to).toBe("UZS");
    expect(converted.result).toBe(1208447);
    expect(converted.rate_date).toBe("2026-12-05");

    const badConvert = await ctx.client.callTool({
      name: "convert_currency",
      arguments: { amount: 100, from: "USD", to: "XYZ" },
    });
    expect(getErrorText(badConvert)).toContain("XYZ");
  });

  it("handles transliterate in both directions and returns error on invalid target script", async () => {
    const ctx = await setupClientServer();
    activeCleanup = ctx.cleanup;

    const toCyrl = await ctx.client.callTool({
      name: "transliterate",
      arguments: { text: "O'zbekiston Respublikasi", to: "cyrillic" },
    });
    expect(parseToolJson<{ to: string; result: string }>(toCyrl)).toEqual({
      to: "cyrillic",
      result: "Ўзбекистон Республикаси",
    });

    const toLat = await ctx.client.callTool({
      name: "transliterate",
      arguments: { text: "Тошкент шаҳри", to: "latin" },
    });
    expect(parseToolJson<{ to: string; result: string }>(toLat)).toEqual({
      to: "latin",
      result: "Toshkent shahri",
    });

    const badTo = await ctx.client.callTool({
      name: "transliterate",
      arguments: { text: "Salom", to: "arabic" },
    });
    expect(getErrorText(badTo).length).toBeGreaterThan(0);
  });

  it("handles number_to_words_uz for numbers and big integer strings and returns error on invalid input", async () => {
    const ctx = await setupClientServer();
    activeCleanup = ctx.cleanup;

    const numRes = await ctx.client.callTool({
      name: "number_to_words_uz",
      arguments: { number: 1250000, currency: true },
    });
    expect(parseToolJson<{ words: string }>(numRes).words).toBe(
      "bir million ikki yuz ellik ming so'm"
    );

    const bigStrRes = await ctx.client.callTool({
      name: "number_to_words_uz",
      arguments: {
        number: "999999999999999",
        script: "cyrillic",
        currency: false,
      },
    });
    expect(parseToolJson<{ words: string }>(bigStrRes).words).toContain(
      "триллион"
    );

    const badStr = await ctx.client.callTool({
      name: "number_to_words_uz",
      arguments: { number: "12.34" },
    });
    expect(getErrorText(badStr)).toContain("Invalid integer string");

    const emptyStr = await ctx.client.callTool({
      name: "number_to_words_uz",
      arguments: { number: "   " },
    });
    expect(getErrorText(emptyStr)).toContain("Invalid integer string");

    const outOfRange = await ctx.client.callTool({
      name: "number_to_words_uz",
      arguments: { number: "1000000000000000" },
    });
    expect(getErrorText(outOfRange)).toContain("999 trillion");
  });

  it("handles validate_id for phone, pinfl, stir, passport and returns error on invalid kind", async () => {
    const ctx = await setupClientServer();
    activeCleanup = ctx.cleanup;

    const phone = parseToolJson<{
      valid: boolean;
      normalized: string;
      details: { operator: string };
    }>(
      await ctx.client.callTool({
        name: "validate_id",
        arguments: { kind: "phone", value: "90 123-45-67" },
      })
    );
    expect(phone.valid).toBe(true);
    expect(phone.normalized).toBe("+998901234567");
    expect(phone.details.operator).toBe("Beeline");

    const pinfl = parseToolJson<{ valid: boolean; details: { sex: string } }>(
      await ctx.client.callTool({
        name: "validate_id",
        arguments: { kind: "pinfl", value: "31210932040247" },
      })
    );
    expect(pinfl.valid).toBe(true);
    expect(pinfl.details.sex).toBe("male");

    const stir = parseToolJson<{ valid: boolean; normalized: string }>(
      await ctx.client.callTool({
        name: "validate_id",
        arguments: { kind: "stir", value: "201122334" },
      })
    );
    expect(stir.valid).toBe(true);
    expect(stir.normalized).toBe("201122334");

    const passport = parseToolJson<{ valid: boolean; normalized: string }>(
      await ctx.client.callTool({
        name: "validate_id",
        arguments: { kind: "passport", value: "АА 1234567" },
      })
    );
    expect(passport.valid).toBe(true);
    expect(passport.normalized).toBe("AA1234567");

    const badKind = await ctx.client.callTool({
      name: "validate_id",
      arguments: { kind: "ssn", value: "123" },
    });
    expect(getErrorText(badKind).length).toBeGreaterThan(0);

    const invalidPhone = parseToolJson<{ valid: boolean; warnings: string[] }>(
      await ctx.client.callTool({
        name: "validate_id",
        arguments: { kind: "phone", value: "abc" },
      })
    );
    expect(invalidPhone.valid).toBe(false);
    expect(Array.isArray(invalidPhone.warnings)).toBe(true);
    expect(invalidPhone.warnings.length).toBeGreaterThan(0);
  });

  it("handles uz_regions for list, districts, search, scoped search and returns error on unknown region", async () => {
    const ctx = await setupClientServer();
    activeCleanup = ctx.cleanup;

    const regions = parseToolJson<{
      mode: string;
      count: number;
      results: Array<{ soato: string }>;
    }>(
      await ctx.client.callTool({
        name: "uz_regions",
        arguments: {},
      })
    );
    expect(regions.mode).toBe("regions");
    expect(regions.count).toBe(14);

    const districts = parseToolJson<{
      mode: string;
      count: number;
      results: Array<{ soato: string }>;
    }>(
      await ctx.client.callTool({
        name: "uz_regions",
        arguments: { region: "Samarqand" },
      })
    );
    expect(districts.mode).toBe("districts");
    expect(districts.count).toBe(16);

    const search = parseToolJson<{
      mode: string;
      results: Array<{ soato: string }>;
    }>(
      await ctx.client.callTool({
        name: "uz_regions",
        arguments: { query: "Chilonzor" },
      })
    );
    expect(search.mode).toBe("search");
    expect(search.results[0].soato).toBe("1726294");

    const scoped = parseToolJson<{
      mode: string;
      results: Array<{ soato: string; name_uz: string }>;
    }>(
      await ctx.client.callTool({
        name: "uz_regions",
        arguments: { region: "1718", query: "Urgut" },
      })
    );
    expect(scoped.mode).toBe("region_search");
    expect(scoped.results.some((r) => r.name_uz.includes("Urgut"))).toBe(true);

    const unknownRegion = await ctx.client.callTool({
      name: "uz_regions",
      arguments: { region: "Atlantis" },
    });
    expect(getErrorText(unknownRegion)).toContain("No region found");
  });

  it("handles uz_calendar for date, year, default today and returns error on invalid date or conflicting args", async () => {
    const ctx = await setupClientServer();
    activeCleanup = ctx.cleanup;

    const navroz = parseToolJson<{
      date: string;
      working: boolean | null;
      reason: string;
    }>(
      await ctx.client.callTool({
        name: "uz_calendar",
        arguments: { date: "2025-03-21", week: 5 },
      })
    );
    expect(navroz.working).toBe(false);
    expect(navroz.reason).toContain("Navro'z");

    const sat6 = parseToolJson<{ working: boolean | null; week: number }>(
      await ctx.client.callTool({
        name: "uz_calendar",
        arguments: { date: "2025-03-15", week: 6 },
      })
    );
    expect(sat6.week).toBe(6);
    expect(sat6.working).toBe(true);

    const year2025 = parseToolJson<{
      year: number;
      known: boolean;
      holidays: unknown[];
    }>(
      await ctx.client.callTool({
        name: "uz_calendar",
        arguments: { year: 2025 },
      })
    );
    expect(year2025.year).toBe(2025);
    expect(year2025.known).toBe(true);
    expect(year2025.holidays).toHaveLength(9);

    const year2030 = parseToolJson<{
      year: number;
      known: boolean;
      movable: { known: boolean; holidays: unknown[] };
      decrees: { known: boolean };
      fixed: unknown[];
    }>(
      await ctx.client.callTool({
        name: "uz_calendar",
        arguments: { year: 2030 },
      })
    );
    expect(year2030.year).toBe(2030);
    expect(year2030.known).toBe(false);
    expect(year2030.movable.known).toBe(false);
    expect(year2030.decrees.known).toBe(false);
    expect(year2030.fixed).toHaveLength(7);

    const todayDefault = parseToolJson<{ date: string; week: number }>(
      await ctx.client.callTool({
        name: "uz_calendar",
        arguments: {},
      })
    );
    expect(todayDefault.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(todayDefault.week).toBe(5);

    const badDate = await ctx.client.callTool({
      name: "uz_calendar",
      arguments: { date: "2025-02-30" },
    });
    expect(getErrorText(badDate)).toContain("Non-existent calendar date");

    const bothArgs = await ctx.client.callTool({
      name: "uz_calendar",
      arguments: { date: "2025-03-21", year: 2025 },
    });
    expect(getErrorText(bothArgs)).toContain("not both");
  });
});
