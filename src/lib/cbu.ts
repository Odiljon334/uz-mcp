const CBU_BASE_URL = "https://cbu.uz/uz/arkhiv-kursov-valyut/json";
const CACHE_TTL_MS = 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10_000;
const MAX_NETWORK_RETRIES = 1;

export type CbuErrorCode =
  | "INVALID_DATE"
  | "FUTURE_DATE"
  | "INVALID_CURRENCY"
  | "UNKNOWN_CURRENCY"
  | "INVALID_AMOUNT"
  | "TIMEOUT"
  | "NETWORK_ERROR"
  | "HTTP_ERROR"
  | "INVALID_JSON"
  | "INVALID_RESPONSE";

export class CbuError extends Error {
  readonly code: CbuErrorCode;
  readonly status?: number;
  readonly url?: string;

  constructor(
    code: CbuErrorCode,
    message: string,
    options?: { status?: number; url?: string; cause?: unknown }
  ) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = "CbuError";
    this.code = code;
    this.status = options?.status;
    this.url = options?.url;
  }
}

export interface CbuRate {
  code: string;
  name_uz: string;
  name_ru: string;
  name_en: string;
  nominal: number;
  rate: number;
  diff: number;
}

export interface GetRatesOptions {
  currency?: string;
  date?: string;
  fetch?: typeof fetch;
}

export interface GetRatesResult {
  date: string;
  rates: CbuRate[];
}

export interface ConvertCurrencyOptions {
  amount: number;
  from: string;
  to: string;
  date?: string;
  fetch?: typeof fetch;
}

export interface ConvertCurrencyResult {
  amount: number;
  from: string;
  to: string;
  result: number;
  rate_date: string;
  rates_used: Record<string, number>;
}

interface RawCbuRateItem {
  Ccy?: unknown;
  CcyNm_UZ?: unknown;
  CcyNm_RU?: unknown;
  CcyNm_EN?: unknown;
  Nominal?: unknown;
  Rate?: unknown;
  Diff?: unknown;
  Date?: unknown;
}

interface DecimalFraction {
  readonly num: bigint;
  readonly den: bigint;
}

interface ExactCbuRate {
  readonly rawRate: DecimalFraction;
  readonly nominal: DecimalFraction;
}

interface ParsedCbuPayload {
  result: GetRatesResult;
  exactByCode: Map<string, ExactCbuRate>;
}

interface CacheEntry {
  expiresAt: number;
  value: GetRatesResult;
  exactByCode: Map<string, ExactCbuRate>;
}

class BodyReadError {
  constructor(readonly cause: unknown) {}
}

const ONE_DECIMAL: DecimalFraction = { num: 1n, den: 1n };

const rateCache = new Map<string, CacheEntry>();

export function clearCbuCache(): void {
  rateCache.clear();
}

function getTodayTashkent(): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tashkent",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const byType: Record<string, string> = {};
  for (const part of parts) {
    byType[part.type] = part.value;
  }
  return `${byType.year}-${byType.month}-${byType.day}`;
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

function validateDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) {
    throw new CbuError("INVALID_DATE", `Invalid date format "${date}". Expected YYYY-MM-DD.`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!isValidCalendarDate(year, month, day)) {
    throw new CbuError("INVALID_DATE", `Invalid calendar date "${date}".`);
  }

  const today = getTodayTashkent();
  if (date > today) {
    throw new CbuError(
      "FUTURE_DATE",
      `Date "${date}" is in the future (today in Asia/Tashkent is ${today}).`
    );
  }

  return date;
}

function normalizeCurrency(currency: string): string {
  const normalized = currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(normalized)) {
    throw new CbuError(
      "INVALID_CURRENCY",
      `Invalid currency code "${currency}". Expected a 3-letter ISO code.`
    );
  }
  return normalized;
}

function buildCbuUrl(currency?: string, date?: string): string {
  if (currency && date) {
    return `${CBU_BASE_URL}/${currency}/${date}/`;
  }
  if (currency) {
    return `${CBU_BASE_URL}/${currency}/`;
  }
  if (date) {
    return `${CBU_BASE_URL}/all/${date}/`;
  }
  return `${CBU_BASE_URL}/`;
}

function parseDecimalToFraction(decimalStr: string): DecimalFraction | null {
  const match = /^([+-])?(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/.exec(decimalStr);
  if (!match) {
    return null;
  }

  const negative = match[1] === "-";
  const intPart = match[2] ?? "";
  const fracPart = match[3] ?? match[4] ?? "";
  const exp = match[5] ? Number.parseInt(match[5], 10) : 0;
  if (!Number.isSafeInteger(exp)) {
    return null;
  }

  const digits = `${intPart}${fracPart}`;
  const rawCoeff = BigInt(digits);
  const coeff = negative ? -rawCoeff : rawCoeff;
  if (coeff === 0n) {
    return { num: 0n, den: 1n };
  }

  const scale = exp - fracPart.length;
  if (scale >= 0) {
    return { num: coeff * 10n ** BigInt(scale), den: 1n };
  }
  return { num: coeff, den: 10n ** BigInt(-scale) };
}

function divFractions(a: DecimalFraction, b: DecimalFraction): DecimalFraction {
  return {
    num: a.num * b.den,
    den: a.den * b.num,
  };
}

function mulDivFractions(
  amount: DecimalFraction,
  fromRate: DecimalFraction,
  toRate: DecimalFraction
): DecimalFraction {
  return {
    num: amount.num * fromRate.num * toRate.den,
    den: amount.den * fromRate.den * toRate.num,
  };
}

function roundFractionHalfUpToTwoDecimals(frac: DecimalFraction): number {
  if (frac.num === 0n) {
    return 0;
  }
  const negative = frac.num < 0n;
  const absNum = negative ? -frac.num : frac.num;
  const scaled = absNum * 100n;
  let cents = scaled / frac.den;
  const rem = scaled % frac.den;
  if (rem * 2n >= frac.den) {
    cents += 1n;
  }
  if (cents === 0n) {
    return 0;
  }
  const digits = cents.toString();
  let formatted: string;
  if (digits.length === 1) {
    formatted = `0.0${digits}`;
  } else if (digits.length === 2) {
    formatted = `0.${digits}`;
  } else {
    formatted = `${digits.slice(0, -2)}.${digits.slice(-2)}`;
  }
  return Number(negative ? `-${formatted}` : formatted);
}

function parseCbuDecimal(
  value: unknown,
  fieldName: string
): { value: number; fraction: DecimalFraction } {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new CbuError("INVALID_RESPONSE", `Invalid numeric value for ${fieldName}.`);
    }
    const fraction = parseDecimalToFraction(String(value));
    if (!fraction) {
      throw new CbuError("INVALID_RESPONSE", `Invalid numeric value for ${fieldName}.`);
    }
    return { value, fraction };
  }
  if (typeof value !== "string") {
    throw new CbuError("INVALID_RESPONSE", `Expected string or number for ${fieldName}.`);
  }

  const trimmed = value.replace(/\s+/g, "");
  if (trimmed.length === 0) {
    throw new CbuError("INVALID_RESPONSE", `Empty numeric value for ${fieldName}.`);
  }

  let normalized = trimmed;
  const hasComma = trimmed.includes(",");
  const hasDot = trimmed.includes(".");
  if (hasComma && hasDot) {
    if (trimmed.lastIndexOf(",") < trimmed.lastIndexOf(".")) {
      normalized = trimmed.replace(/,/g, "");
    } else {
      normalized = trimmed.replace(/\./g, "").replace(",", ".");
    }
  } else if (hasComma) {
    const commaCount = trimmed.split(",").length - 1;
    normalized = commaCount > 1 ? trimmed.replace(/,/g, "") : trimmed.replace(",", ".");
  }

  const fraction = parseDecimalToFraction(normalized);
  const parsed = Number(normalized);
  if (!fraction || !Number.isFinite(parsed)) {
    throw new CbuError(
      "INVALID_RESPONSE",
      `Invalid numeric format for ${fieldName}: "${value}".`
    );
  }
  return { value: parsed, fraction };
}

function parseCbuResponseDate(rawDate: unknown, url: string): string {
  if (typeof rawDate === "string") {
    const trimmed = rawDate.trim();
    const ddmmyyyy = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(trimmed);
    if (ddmmyyyy) {
      const day = Number(ddmmyyyy[1]);
      const month = Number(ddmmyyyy[2]);
      const year = Number(ddmmyyyy[3]);
      if (isValidCalendarDate(year, month, day)) {
        return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
      }
    }
    const yyyymmdd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (yyyymmdd) {
      const year = Number(yyyymmdd[1]);
      const month = Number(yyyymmdd[2]);
      const day = Number(yyyymmdd[3]);
      if (isValidCalendarDate(year, month, day)) {
        return trimmed;
      }
    }
  }
  throw new CbuError(
    "INVALID_RESPONSE",
    "CBU API response effective rate date missing or invalid.",
    { url }
  );
}

function cloneResult(result: GetRatesResult): GetRatesResult {
  return {
    date: result.date,
    rates: result.rates.map((rate) => ({ ...rate })),
  };
}

function parseCbuPayload(
  payload: unknown,
  url: string,
  requestedCurrency: string | undefined
): ParsedCbuPayload {
  if (!Array.isArray(payload)) {
    throw new CbuError("INVALID_RESPONSE", "Expected CBU API response to be a JSON array.", {
      url,
    });
  }

  if (payload.length === 0) {
    if (requestedCurrency) {
      throw new CbuError("UNKNOWN_CURRENCY", `Unknown currency code: ${requestedCurrency}.`, {
        url,
      });
    }
    throw new CbuError("INVALID_RESPONSE", "CBU API returned an empty rates array.", { url });
  }

  const parsedRates: CbuRate[] = [];
  const exactByCode = new Map<string, ExactCbuRate>();
  let effectiveDate = "";

  for (let i = 0; i < payload.length; i++) {
    const item = payload[i] as RawCbuRateItem;
    if (typeof item !== "object" || item === null) {
      throw new CbuError("INVALID_RESPONSE", "Malformed rate entry in CBU API response.", { url });
    }

    const code = typeof item.Ccy === "string" ? item.Ccy.trim().toUpperCase() : "";
    if (!code) {
      throw new CbuError("INVALID_RESPONSE", "Missing Ccy field in CBU API response.", { url });
    }

    const nominalParsed = parseCbuDecimal(item.Nominal, "Nominal");
    if (nominalParsed.value <= 0 || nominalParsed.fraction.num <= 0n) {
      throw new CbuError(
        "INVALID_RESPONSE",
        `Invalid Nominal (${nominalParsed.value}) for ${code}.`,
        { url }
      );
    }

    const rawRateParsed = parseCbuDecimal(item.Rate, "Rate");
    if (rawRateParsed.value <= 0 || rawRateParsed.fraction.num <= 0n) {
      throw new CbuError(
        "INVALID_RESPONSE",
        `Invalid Rate (${rawRateParsed.value}) for ${code}.`,
        { url }
      );
    }

    const rate = rawRateParsed.value / nominalParsed.value;
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new CbuError(
        "INVALID_RESPONSE",
        `Invalid normalized rate for ${code}.`,
        { url }
      );
    }

    const diff =
      item.Diff === undefined || item.Diff === "" ? 0 : parseCbuDecimal(item.Diff, "Diff").value;

    const rowDate = parseCbuResponseDate(item.Date, url);
    if (i === 0) {
      effectiveDate = rowDate;
    }

    exactByCode.set(code, {
      rawRate: rawRateParsed.fraction,
      nominal: nominalParsed.fraction,
    });

    parsedRates.push({
      code,
      name_uz: typeof item.CcyNm_UZ === "string" ? item.CcyNm_UZ : "",
      name_ru: typeof item.CcyNm_RU === "string" ? item.CcyNm_RU : "",
      name_en: typeof item.CcyNm_EN === "string" ? item.CcyNm_EN : "",
      nominal: nominalParsed.value,
      rate,
      diff,
    });
  }

  if (requestedCurrency) {
    const match = parsedRates.find((r) => r.code === requestedCurrency);
    if (!match) {
      throw new CbuError("UNKNOWN_CURRENCY", `Unknown currency code: ${requestedCurrency}.`, {
        url,
      });
    }
    return {
      result: { date: effectiveDate, rates: [match] },
      exactByCode,
    };
  }

  return {
    result: { date: effectiveDate, rates: parsedRates },
    exactByCode,
  };
}

async function raceWithAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    throw signal.reason ?? new DOMException("The operation was aborted.", "AbortError");
  }
  return await new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      reject(signal.reason ?? new DOMException("The operation was aborted.", "AbortError"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener("abort", onAbort);
        reject(err);
      }
    );
  });
}

async function fetchJsonWithRetry(url: string, fetchFn: typeof fetch): Promise<unknown> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_NETWORK_RETRIES; attempt++) {
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
      const response = await raceWithAbort(
        fetchFn(url, { signal: controller.signal }),
        controller.signal
      );

      if (!response.ok || response.status !== 200) {
        throw new CbuError(
          "HTTP_ERROR",
          `CBU API returned HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ""}.`,
          { status: response.status, url }
        );
      }

      if (typeof response.text === "function") {
        let bodyText: string;
        try {
          bodyText = await raceWithAbort(response.text(), controller.signal);
        } catch (err) {
          throw new BodyReadError(err);
        }

        try {
          return JSON.parse(bodyText) as unknown;
        } catch (err) {
          throw new CbuError("INVALID_JSON", "Invalid JSON received from CBU API.", {
            url,
            cause: err,
          });
        }
      }

      try {
        return await raceWithAbort(response.json(), controller.signal);
      } catch (err) {
        if (err instanceof SyntaxError && !timedOut) {
          throw new CbuError("INVALID_JSON", "Invalid JSON received from CBU API.", {
            url,
            cause: err,
          });
        }
        throw new BodyReadError(err);
      }
    } catch (err) {
      if (err instanceof CbuError) {
        throw err;
      }
      const rawError = err instanceof BodyReadError ? err.cause : err;
      if (timedOut) {
        throw new CbuError(
          "TIMEOUT",
          `CBU API request timed out after ${REQUEST_TIMEOUT_MS}ms.`,
          { url, cause: rawError }
        );
      }
      lastError = rawError;
      if (attempt < MAX_NETWORK_RETRIES) {
        continue;
      }
      const detail = rawError instanceof Error ? rawError.message : String(rawError);
      throw new CbuError("NETWORK_ERROR", `Network error fetching CBU API: ${detail}`, {
        url,
        cause: rawError,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  throw new CbuError("NETWORK_ERROR", "Failed to fetch CBU API.", { url, cause: lastError });
}

async function getRatesInternal(
  options: GetRatesOptions = {}
): Promise<{ result: GetRatesResult; exactByCode: Map<string, ExactCbuRate> }> {
  const requestedCurrency =
    options.currency !== undefined ? normalizeCurrency(options.currency) : undefined;
  const validatedDate = options.date !== undefined ? validateDate(options.date) : undefined;
  const url = buildCbuUrl(requestedCurrency, validatedDate);

  const cached = rateCache.get(url);
  if (cached && Date.now() < cached.expiresAt) {
    return {
      result: cloneResult(cached.value),
      exactByCode: cached.exactByCode,
    };
  }
  if (cached) {
    rateCache.delete(url);
  }

  const fetchFn = options.fetch ?? globalThis.fetch;
  const payload = await fetchJsonWithRetry(url, fetchFn);
  const parsed = parseCbuPayload(payload, url, requestedCurrency);

  rateCache.set(url, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    value: cloneResult(parsed.result),
    exactByCode: parsed.exactByCode,
  });

  return parsed;
}

export async function getRates(options: GetRatesOptions = {}): Promise<GetRatesResult> {
  const { result } = await getRatesInternal(options);
  return result;
}

export async function convertCurrency(
  options: ConvertCurrencyOptions
): Promise<ConvertCurrencyResult> {
  if (typeof options.amount !== "number" || !Number.isFinite(options.amount)) {
    throw new CbuError("INVALID_AMOUNT", "Amount must be a finite number.");
  }

  const amountFraction = parseDecimalToFraction(String(options.amount));
  if (!amountFraction) {
    throw new CbuError("INVALID_AMOUNT", "Amount must be a finite number.");
  }

  const from = normalizeCurrency(options.from);
  const to = normalizeCurrency(options.to);
  const validatedDate = options.date !== undefined ? validateDate(options.date) : undefined;
  const normalizedSameAmount = options.amount === 0 ? 0 : options.amount;

  if (from === "UZS" && to === "UZS") {
    return {
      amount: options.amount,
      from,
      to,
      result: normalizedSameAmount,
      rate_date: validatedDate ?? getTodayTashkent(),
      rates_used: { UZS: 1 },
    };
  }

  if (from === to) {
    const { result } = await getRatesInternal({
      currency: from,
      date: validatedDate,
      fetch: options.fetch,
    });
    const rate = result.rates[0].rate;
    return {
      amount: options.amount,
      from,
      to,
      result: normalizedSameAmount,
      rate_date: result.date,
      rates_used: { [from]: rate },
    };
  }

  if (from === "UZS" || to === "UZS") {
    const foreign = from === "UZS" ? to : from;
    const { result, exactByCode } = await getRatesInternal({
      currency: foreign,
      date: validatedDate,
      fetch: options.fetch,
    });
    const foreignRate = result.rates[0].rate;
    const foreignExact = exactByCode.get(foreign)!;
    const foreignFraction = divFractions(foreignExact.rawRate, foreignExact.nominal);
    const fromRate = from === "UZS" ? 1 : foreignRate;
    const toRate = to === "UZS" ? 1 : foreignRate;
    const fromFraction = from === "UZS" ? ONE_DECIMAL : foreignFraction;
    const toFraction = to === "UZS" ? ONE_DECIMAL : foreignFraction;

    return {
      amount: options.amount,
      from,
      to,
      result: roundFractionHalfUpToTwoDecimals(
        mulDivFractions(amountFraction, fromFraction, toFraction)
      ),
      rate_date: result.date,
      rates_used: {
        [from]: fromRate,
        [to]: toRate,
      },
    };
  }

  const { result, exactByCode } = await getRatesInternal({
    date: validatedDate,
    fetch: options.fetch,
  });

  const fromEntry = result.rates.find((r) => r.code === from);
  if (!fromEntry) {
    throw new CbuError("UNKNOWN_CURRENCY", `Unknown currency code: ${from}.`);
  }
  const toEntry = result.rates.find((r) => r.code === to);
  if (!toEntry) {
    throw new CbuError("UNKNOWN_CURRENCY", `Unknown currency code: ${to}.`);
  }

  const fromExact = exactByCode.get(from)!;
  const toExact = exactByCode.get(to)!;
  const fromFraction = divFractions(fromExact.rawRate, fromExact.nominal);
  const toFraction = divFractions(toExact.rawRate, toExact.nominal);

  return {
    amount: options.amount,
    from,
    to,
    result: roundFractionHalfUpToTwoDecimals(
      mulDivFractions(amountFraction, fromFraction, toFraction)
    ),
    rate_date: result.date,
    rates_used: {
      [from]: fromEntry.rate,
      [to]: toEntry.rate,
    },
  };
}
