import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getHolidays, isWorkingDay } from "./lib/calendar.js";
import { convertCurrency, getRates } from "./lib/cbu.js";
import { numberToWordsUz } from "./lib/numberToWords.js";
import { findPlace, listDistricts, listRegions } from "./lib/regions.js";
import { cyrillicToLatin, latinToCyrillic } from "./lib/transliterate.js";
import {
  validatePassport,
  validatePhone,
  validatePinfl,
  validateStir,
} from "./lib/validate.js";

export interface CreateServerOptions {
  fetch?: typeof fetch;
}

type ToolTextResult = {
  content: [{ type: "text"; text: string }];
  isError?: true;
};

function jsonResult(data: unknown): ToolTextResult {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

function errorResult(error: unknown): ToolTextResult {
  const message =
    error instanceof Error && error.message
      ? error.message
      : typeof error === "string" && error.length > 0
        ? error
        : "Unexpected error";
  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}

function parseBigIntInput(input: number | string): number | bigint {
  if (typeof input === "number") {
    return input;
  }
  const trimmed = input.trim();
  if (!/^[+-]?\d+$/.test(trimmed)) {
    throw new RangeError(
      `Invalid integer string "${input}": expected base-10 digits with optional leading sign`
    );
  }
  return BigInt(trimmed);
}

function getTodayTashkent(): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tashkent",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) {
    throw new Error("Failed to resolve current date in Asia/Tashkent");
  }
  return `${year}-${month}-${day}`;
}

export function createServer(options: CreateServerOptions = {}): McpServer {
  const server = new McpServer({
    name: "uz-mcp",
    version: "0.1.0",
  });

  const injectedFetch = options.fetch;

  server.registerTool(
    "cbu_exchange_rates",
    {
      title: "CBU Exchange Rates",
      description:
        "Fetch official Central Bank of Uzbekistan (CBU) exchange rates against UZS (Uzbekistan soum). Use this when the user asks for current or historical official UZS exchange rates (e.g. USD/UZS, EUR/UZS, RUB/UZS). Examples: { currency: 'USD' }, { currency: 'EUR', date: '2025-03-01' }, {} (all currencies for the latest date).",
      inputSchema: z
        .object({
          currency: z
            .string()
            .optional()
            .describe(
              "Optional 3-letter ISO currency code (e.g. 'USD', 'EUR', 'RUB'). Omit to return all currencies."
            ),
          date: z
            .string()
            .optional()
            .describe(
              "Optional date in YYYY-MM-DD format (e.g. '2025-03-01'). Omit for the latest available rates."
            ),
        })
        .strict(),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true,
      },
    },
    async ({ currency, date }) => {
      try {
        const result = await getRates({
          currency,
          date,
          fetch: injectedFetch,
        });
        return jsonResult(result);
      } catch (error) {
        return errorResult(error);
      }
    }
  );

  server.registerTool(
    "convert_currency",
    {
      title: "Convert Currency (CBU)",
      description:
        "Convert a monetary amount between UZS and any CBU-listed foreign currency (or cross-convert between two foreign currencies via UZS) using official Central Bank of Uzbekistan rates. Use this for Uzbek invoices, salary conversions, or historical currency calculations. Examples: { amount: 100, from: 'USD', to: 'UZS' }, { amount: 5000000, from: 'UZS', to: 'EUR', date: '2025-03-01' }.",
      inputSchema: z
        .object({
          amount: z
            .number()
            .describe("Finite numeric amount to convert (e.g. 100 or 2500000)."),
          from: z
            .string()
            .describe("Source 3-letter currency code (e.g. 'USD', 'UZS', 'EUR')."),
          to: z
            .string()
            .describe("Target 3-letter currency code (e.g. 'UZS', 'USD', 'RUB')."),
          date: z
            .string()
            .optional()
            .describe(
              "Optional rate date in YYYY-MM-DD format. Omit for the latest available CBU rate."
            ),
        })
        .strict(),
      annotations: {
        readOnlyHint: true,
        openWorldHint: true,
      },
    },
    async ({ amount, from, to, date }) => {
      try {
        const result = await convertCurrency({
          amount,
          from,
          to,
          date,
          fetch: injectedFetch,
        });
        return jsonResult(result);
      } catch (error) {
        return errorResult(error);
      }
    }
  );

  server.registerTool(
    "transliterate",
    {
      title: "Uzbek Transliterate",
      description:
        "Transliterate Uzbek text accurately between Latin and Cyrillic scripts. Handles digraphs (sh, ch, ng), modifier apostrophes (o', g'), iotated Cyrillic vowels (ye, yo, yu, ya), ts (ц), hard/soft signs, and stem exceptions. Use this when converting Uzbek documents, names, or messages between scripts. Examples: { text: \"O'zbekiston Respublikasi\", to: 'cyrillic' }, { text: 'Тошкент шаҳри', to: 'latin' }.",
      inputSchema: z
        .object({
          text: z.string().describe("Uzbek text to transliterate."),
          to: z
            .enum(["cyrillic", "latin"])
            .describe(
              "Target script: 'cyrillic' (Latin to Cyrillic) or 'latin' (Cyrillic to Latin)."
            ),
        })
        .strict(),
      annotations: {
        readOnlyHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ text, to }) => {
      try {
        const result =
          to === "cyrillic" ? latinToCyrillic(text) : cyrillicToLatin(text);
        return jsonResult({ to, result });
      } catch (error) {
        return errorResult(error);
      }
    }
  );

  server.registerTool(
    "number_to_words_uz",
    {
      title: "Uzbek Number to Words",
      description:
        "Spell out an integer in Uzbek words (up to 999 trillion), optionally with the 'so'm' / 'сўм' currency suffix, in Latin or Cyrillic script. Use this for Uzbek contracts, invoices, payment orders, and legal documents. Pass a string for large integers to preserve exact digits. Examples: { number: 1250000, currency: true }, { number: '999999999999999', script: 'cyrillic' }.",
      inputSchema: z
        .object({
          number: z
            .union([z.number(), z.string()])
            .describe(
              "Integer as a number or base-10 string (supports negative and large values up to +/-999999999999999, e.g. 1250000 or '999999999999999')."
            ),
          script: z
            .enum(["latin", "cyrillic"])
            .optional()
            .describe("Output script: 'latin' (default) or 'cyrillic'."),
          currency: z
            .boolean()
            .optional()
            .describe(
              "If true, appends 'so'm' (Latin) or 'сўм' (Cyrillic). Defaults to false."
            ),
        })
        .strict(),
      annotations: {
        readOnlyHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ number, script, currency }) => {
      try {
        const parsed = parseBigIntInput(number);
        const words = numberToWordsUz(parsed, { script, currency });
        return jsonResult({
          input: typeof number === "number" ? number : number.trim(),
          script: script ?? "latin",
          currency: currency ?? false,
          words,
        });
      } catch (error) {
        return errorResult(error);
      }
    }
  );

  server.registerTool(
    "validate_id",
    {
      title: "Validate Uzbekistan ID",
      description:
        "Validate and normalize Uzbekistan identifiers: phone numbers (+998 mobile operators and regional landlines), PINFL/JSHSHIR (14-digit personal ID with checksum, birth date, sex, region code), STIR/INN (9-digit tax ID), and biometric passport / ID card numbers (2 Latin letters + 7 digits, normalizing Cyrillic look-alikes). Returns valid:false with reasons for invalid input; isError is only for malformed requests. Use this when verifying Uzbek user or company records. Examples: { kind: 'phone', value: '+998901234567' }, { kind: 'pinfl', value: '31210932040247' }, { kind: 'stir', value: '201122334' }, { kind: 'passport', value: 'AA 1234567' }.",
      inputSchema: z
        .object({
          kind: z
            .enum(["phone", "pinfl", "stir", "passport"])
            .describe("Identifier type: 'phone', 'pinfl', 'stir', or 'passport'."),
          value: z
            .string()
            .describe("Raw identifier string to validate and normalize."),
        })
        .strict(),
      annotations: {
        readOnlyHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ kind, value }) => {
      try {
        switch (kind) {
          case "phone":
            return jsonResult({ kind, ...validatePhone(value) });
          case "pinfl":
            return jsonResult({ kind, ...validatePinfl(value) });
          case "stir":
            return jsonResult({ kind, ...validateStir(value) });
          case "passport":
            return jsonResult({ kind, ...validatePassport(value) });
        }
      } catch (error) {
        return errorResult(error);
      }
    }
  );

  server.registerTool(
    "uz_regions",
    {
      title: "Uzbekistan Regions & Districts",
      description:
        "Browse and search Uzbekistan's administrative divisions (14 regions/Republic of Karakalpakstan/Tashkent city and 208 districts/cities) with official SOATO codes and names in Uzbek Latin, Uzbek Cyrillic, and Russian. Call with no arguments to list all 14 regions; pass 'region' to list all districts/cities in that region; pass 'query' to fuzzy-search places by name or SOATO code (optionally scoped by 'region'). Examples: {}, { region: 'Samarqand' }, { query: 'Chilonzor' }, { query: 'Urgut', region: '1718' }.",
      inputSchema: z
        .object({
          query: z
            .string()
            .optional()
            .describe(
              "Optional place name (Latin, Cyrillic, or Russian) or SOATO code to search."
            ),
          region: z
            .string()
            .optional()
            .describe(
              "Optional region name or SOATO code (e.g. 'Toshkent shahri', 'Фарғона', '1718') to list its districts or scope a search."
            ),
        })
        .strict(),
      annotations: {
        readOnlyHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ query, region }) => {
      try {
        if (query === undefined && region === undefined) {
          const regions = listRegions();
          return jsonResult({
            mode: "regions",
            count: regions.length,
            results: regions,
          });
        }

        if (region !== undefined && query === undefined) {
          if (region.trim().length === 0) {
            return errorResult("Region query must be a non-empty string.");
          }
          const districts = listDistricts(region);
          if (districts.length === 0) {
            return errorResult(
              `No region found matching "${region}". Call uz_regions with no arguments to list all 14 regions.`
            );
          }
          return jsonResult({
            mode: "districts",
            region,
            count: districts.length,
            results: districts,
          });
        }

        if (query !== undefined && region === undefined) {
          if (query.trim().length === 0) {
            return errorResult("Search query must be a non-empty string.");
          }
          const matches = findPlace(query);
          return jsonResult({
            mode: "search",
            query,
            count: matches.length,
            results: matches,
          });
        }

        if (region!.trim().length === 0) {
          return errorResult("Region query must be a non-empty string.");
        }
        if (query!.trim().length === 0) {
          return errorResult("Search query must be a non-empty string.");
        }

        const districts = listDistricts(region!);
        if (districts.length === 0) {
          return errorResult(
            `No region found matching "${region}". Call uz_regions with no arguments to list all 14 regions.`
          );
        }

        const districtCodes = new Set(districts.map((district) => district.soato));
        const matches = findPlace(query!, { limit: 250 }).filter((match) =>
          districtCodes.has(match.soato)
        );
        return jsonResult({
          mode: "region_search",
          region,
          query,
          count: matches.length,
          results: matches,
        });
      } catch (error) {
        return errorResult(error);
      }
    }
  );

  server.registerTool(
    "uz_calendar",
    {
      title: "Uzbekistan Public Calendar",
      description:
        "Check Uzbekistan's official working days, weekends, public holidays, presidential decree transfers, and Labor Code Article 208 rollovers. Coverage: fixed statutory holidays are verified from 2000; movable holidays (Ramazon/Qurbon Hayit) and presidential decree transfers/rollovers are verified only for 2023-2026. Outside 2023-2026, year queries return known:false for movable/decree parts (fixed statutory holidays only), and non-holiday date checks return verified:false with working:null. Pass 'date' (YYYY-MM-DD) to check a specific date (5-day or 6-day workweek), pass 'year' to list holidays for that year, or omit both to check today's date in Tashkent time (Asia/Tashkent). Examples: { date: '2025-03-21' }, { date: '2025-03-22', week: 6 }, { year: 2025 }.",
      inputSchema: z
        .object({
          date: z
            .string()
            .optional()
            .describe(
              "Optional date in YYYY-MM-DD format to check working-day status. Mutually exclusive with 'year'."
            ),
          year: z
            .number()
            .int()
            .optional()
            .describe(
              "Optional year (1900-2100) to list public holidays (fixed statutory holidays from 2000; movable Hayit dates, decree transfers, and rollovers verified only for 2023-2026, otherwise known:false). Mutually exclusive with 'date'."
            ),
          week: z
            .union([z.literal(5), z.literal(6)])
            .optional()
            .describe(
              "Workweek schedule for working-day checks: 5 (Mon-Fri, default) or 6 (Mon-Sat)."
            ),
        })
        .strict(),
      annotations: {
        readOnlyHint: true,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ date, year, week }) => {
      try {
        if (date !== undefined && year !== undefined) {
          return errorResult(
            "Provide either 'date' (to check a specific day) or 'year' (to list holidays for a year), not both."
          );
        }

        if (year !== undefined) {
          return jsonResult(getHolidays(year));
        }

        const targetDate = date ?? getTodayTashkent();
        return jsonResult(isWorkingDay(targetDate, { week }));
      } catch (error) {
        return errorResult(error);
      }
    }
  );

  return server;
}
