import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CbuError,
  clearCbuCache,
  convertCurrency,
  getRates,
} from "../src/lib/cbu.js";

const cbuAllFixture = JSON.parse(
  readFileSync(new URL("./fixtures/cbu-all.json", import.meta.url), "utf8")
) as unknown[];

const cbuUsdDateFixture = JSON.parse(
  readFileSync(new URL("./fixtures/cbu-usd-2024-11-15.json", import.meta.url), "utf8")
) as unknown[];

function jsonResponse(body: unknown, status = 200, statusText = "OK"): Response {
  return new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { "content-type": "application/json" },
  });
}

describe("cbu exchange rates and conversion", () => {
  beforeEach(() => {
    clearCbuCache();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("fetches and normalizes all rates (happy path)", async () => {
    const mockFetch = vi.fn<typeof fetch>(async () => jsonResponse(cbuAllFixture));

    const res = await getRates({ fetch: mockFetch });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0]?.[0]).toBe(
      "https://cbu.uz/uz/arkhiv-kursov-valyut/json/"
    );
    expect(res.date).toBe("2026-12-05");
    expect(res.rates).toHaveLength(5);
    expect(res.rates[0]).toEqual({
      code: "USD",
      name_uz: "AQSH dollari",
      name_ru: "Доллар США",
      name_en: "US Dollar",
      nominal: 1,
      rate: 12084.47,
      diff: 27.44,
    });
  });

  it("fetches a specific currency and normalizes lowercase code", async () => {
    const usdOnly = cbuAllFixture.filter(
      (item) => (item as { Ccy: string }).Ccy === "USD"
    );
    const mockFetch = vi.fn<typeof fetch>(async () => jsonResponse(usdOnly));

    const res = await getRates({ currency: "usd", fetch: mockFetch });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch.mock.calls[0]?.[0]).toBe(
      "https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/"
    );
    expect(res.date).toBe("2026-12-05");
    expect(res.rates).toHaveLength(1);
    expect(res.rates[0]?.code).toBe("USD");
    expect(res.rates[0]?.rate).toBe(12084.47);
  });

  it("fetches historical rates by date for one currency and all currencies", async () => {
    const mockFetch = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.endsWith("/json/USD/2024-11-15/")) {
        return jsonResponse(cbuUsdDateFixture);
      }
      return jsonResponse(cbuAllFixture);
    });

    const single = await getRates({
      currency: "USD",
      date: "2024-11-15",
      fetch: mockFetch,
    });
    expect(mockFetch.mock.calls[0]?.[0]).toBe(
      "https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/2024-11-15/"
    );
    expect(single.date).toBe("2024-11-15");
    expect(single.rates[0]?.rate).toBe(12800.13);
    expect(single.rates[0]?.diff).toBe(-7.9);

    await getRates({ date: "2024-11-15", fetch: mockFetch });
    expect(mockFetch.mock.calls[1]?.[0]).toBe(
      "https://cbu.uz/uz/arkhiv-kursov-valyut/json/all/2024-11-15/"
    );
  });

  it("divides Rate by Nominal when nominal > 1 (IDR)", async () => {
    const mockFetch = vi.fn<typeof fetch>(async () => jsonResponse(cbuAllFixture));

    const res = await getRates({ currency: "IDR", fetch: mockFetch });

    expect(res.rates[0]).toMatchObject({
      code: "IDR",
      nominal: 10,
      rate: 0.657,
      diff: 0.02,
    });

    const converted = await convertCurrency({
      amount: 1000,
      from: "IDR",
      to: "UZS",
      fetch: mockFetch,
    });
    expect(converted.result).toBe(657);
    expect(converted.rates_used).toEqual({ IDR: 0.657, UZS: 1 });
  });

  it("computes cross conversion EUR -> USD via UZS rounded to 2 decimals", async () => {
    const mockFetch = vi.fn<typeof fetch>(async () => jsonResponse(cbuAllFixture));

    const res = await convertCurrency({
      amount: 100,
      from: "eur",
      to: "usd",
      fetch: mockFetch,
    });

    const expected = Math.round(((100 * 13059.69) / 12084.47) * 100) / 100;
    expect(res).toEqual({
      amount: 100,
      from: "EUR",
      to: "USD",
      result: expected,
      rate_date: "2026-12-05",
      rates_used: {
        EUR: 13059.69,
        USD: 12084.47,
      },
    });
  });

  it("converts UZS -> USD using UZS base rate 1", async () => {
    const usdOnly = cbuAllFixture.filter(
      (item) => (item as { Ccy: string }).Ccy === "USD"
    );
    const mockFetch = vi.fn<typeof fetch>(async () => jsonResponse(usdOnly));

    const res = await convertCurrency({
      amount: 1_000_000,
      from: "UZS",
      to: "USD",
      fetch: mockFetch,
    });

    expect(res).toEqual({
      amount: 1_000_000,
      from: "UZS",
      to: "USD",
      result: 82.75,
      rate_date: "2026-12-05",
      rates_used: {
        UZS: 1,
        USD: 12084.47,
      },
    });
  });

  it("throws CbuError on unknown currency", async () => {
    const mockFetch = vi.fn<typeof fetch>(async () => jsonResponse([]));

    const err = await getRates({ currency: "XYZ", fetch: mockFetch }).catch(
      (e: unknown) => e
    );
    expect(err).toBeInstanceOf(CbuError);
    expect((err as CbuError).code).toBe("UNKNOWN_CURRENCY");
    expect((err as CbuError).message).toContain("XYZ");

    const allFetch = vi.fn<typeof fetch>(async () => jsonResponse(cbuAllFixture));
    const crossErr = await convertCurrency({
      amount: 10,
      from: "EUR",
      to: "XYZ",
      fetch: allFetch,
    }).catch((e: unknown) => e);
    expect(crossErr).toBeInstanceOf(CbuError);
    expect((crossErr as CbuError).code).toBe("UNKNOWN_CURRENCY");
  });

  it("rejects malformed and invalid calendar dates without calling fetch", async () => {
    const mockFetch = vi.fn<typeof fetch>();

    for (const badDate of ["15.11.2024", "2024-2-5", "2024-02-30", "2023-02-29"]) {
      const err = await getRates({ date: badDate, fetch: mockFetch }).catch(
        (e: unknown) => e
      );
      expect(err).toBeInstanceOf(CbuError);
      expect((err as CbuError).code).toBe("INVALID_DATE");
    }

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("rejects future dates according to Asia/Tashkent timezone", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-05T18:59:59Z"));
    const mockFetch = vi.fn<typeof fetch>(async () => jsonResponse(cbuAllFixture));

    const futureErr = await getRates({ date: "2026-12-06", fetch: mockFetch }).catch(
      (e: unknown) => e
    );
    expect(futureErr).toBeInstanceOf(CbuError);
    expect((futureErr as CbuError).code).toBe("FUTURE_DATE");
    expect(mockFetch).not.toHaveBeenCalled();

    vi.setSystemTime(new Date("2026-12-05T19:00:01Z"));
    const validOnTashkentNextDay = await getRates({
      date: "2026-12-06",
      fetch: mockFetch,
    });
    expect(validOnTashkentNextDay.rates).toHaveLength(5);
  });

  it("throws typed CbuError on HTTP 500 without retrying", async () => {
    const mockFetch = vi.fn<typeof fetch>(
      async () => new Response("Internal Server Error", { status: 500, statusText: "Internal Server Error" })
    );

    const err = await getRates({ fetch: mockFetch }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(CbuError);
    expect((err as CbuError).code).toBe("HTTP_ERROR");
    expect((err as CbuError).status).toBe(500);
    expect((err as CbuError).message).toContain("500");
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("throws typed CbuError on invalid JSON", async () => {
    const mockFetch = vi.fn<typeof fetch>(
      async () =>
        new Response("<html>not json</html>", {
          status: 200,
          headers: { "content-type": "text/html" },
        })
    );

    const err = await getRates({ fetch: mockFetch }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(CbuError);
    expect((err as CbuError).code).toBe("INVALID_JSON");
  });

  it("aborts after 10s timeout via AbortController", async () => {
    vi.useFakeTimers();

    const mockFetch = vi.fn<typeof fetch>((_input, init) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("The operation was aborted.", "AbortError"));
        });
      });
    });

    const promise = getRates({ fetch: mockFetch }).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(10_000);
    const err = await promise;

    expect(err).toBeInstanceOf(CbuError);
    expect((err as CbuError).code).toBe("TIMEOUT");
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("serves cached responses within 1h TTL and refetches after expiry", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-05T10:00:00Z"));
    const mockFetch = vi.fn<typeof fetch>(async () => jsonResponse(cbuAllFixture));

    const first = await getRates({ fetch: mockFetch });
    const second = await getRates({ fetch: mockFetch });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(second).toEqual(first);

    first.rates[0]!.rate = 99999;
    const third = await getRates({ fetch: mockFetch });
    expect(third.rates[0]?.rate).toBe(12084.47);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(60 * 60 * 1000 + 1);
    await getRates({ fetch: mockFetch });
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("retries once on network error and throws NETWORK_ERROR if retry fails", async () => {
    const recoveringFetch = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(jsonResponse(cbuAllFixture));

    const recovered = await getRates({ fetch: recoveringFetch });
    expect(recoveringFetch).toHaveBeenCalledTimes(2);
    expect(recovered.rates).toHaveLength(5);

    clearCbuCache();

    const failingFetch = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new TypeError("ECONNRESET"));

    const err = await getRates({ fetch: failingFetch }).catch((e: unknown) => e);
    expect(failingFetch).toHaveBeenCalledTimes(2);
    expect(err).toBeInstanceOf(CbuError);
    expect((err as CbuError).code).toBe("NETWORK_ERROR");
  });

  it("parses numbers formatted with commas as decimals or thousands separators", async () => {
    const commaFixture = [
      {
        Ccy: "USD",
        CcyNm_UZ: "AQSH dollari",
        CcyNm_RU: "Доллар США",
        CcyNm_EN: "US Dollar",
        Nominal: "1",
        Rate: "12,084.47",
        Diff: "-0,48",
        Date: "05.12.2026",
      },
      {
        Ccy: "EUR",
        CcyNm_UZ: "EVRO",
        CcyNm_RU: "Евро",
        CcyNm_EN: "Euro",
        Nominal: "1",
        Rate: "13059,69",
        Diff: "12,50",
        Date: "05.12.2026",
      },
    ];
    const mockFetch = vi.fn<typeof fetch>(async () => jsonResponse(commaFixture));

    const res = await getRates({ fetch: mockFetch });
    expect(res.rates[0]).toMatchObject({ code: "USD", rate: 12084.47, diff: -0.48 });
    expect(res.rates[1]).toMatchObject({ code: "EUR", rate: 13059.69, diff: 12.5 });
  });

  it("aborts stalled HTTP 200 body after 10s with TIMEOUT and clears timer once JSON is parsed", async () => {
    vi.useFakeTimers();

    let capturedSignal: AbortSignal | undefined;
    const stalledStream = new ReadableStream<Uint8Array>({
      start() {},
    });
    const stalledFetch = vi.fn<typeof fetch>(async (_input, init) => {
      capturedSignal = init?.signal;
      return new Response(stalledStream, { status: 200 });
    });

    const promise = getRates({ fetch: stalledFetch }).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(9_999);
    expect(capturedSignal?.aborted).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    const err = await promise;
    expect(capturedSignal?.aborted).toBe(true);
    expect(err).toBeInstanceOf(CbuError);
    expect((err as CbuError).code).toBe("TIMEOUT");
    expect(stalledFetch).toHaveBeenCalledTimes(1);

    clearCbuCache();

    let completedSignal: AbortSignal | undefined;
    const fastFetch = vi.fn<typeof fetch>(async (_input, init) => {
      completedSignal = init?.signal;
      return jsonResponse(cbuAllFixture);
    });
    await getRates({ fetch: fastFetch });
    await vi.advanceTimersByTimeAsync(15_000);
    expect(completedSignal?.aborted).toBe(false);
  });

  it("retries once on stream reset while reading body, never retries INVALID_JSON or HTTP 4xx", async () => {
    const bodyErrorStream = () =>
      new ReadableStream<Uint8Array>({
        start(controller) {
          controller.error(new TypeError("terminated"));
        },
      });

    const recoveringFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(bodyErrorStream(), { status: 200 }))
      .mockResolvedValueOnce(jsonResponse(cbuAllFixture));

    const recovered = await getRates({ fetch: recoveringFetch });
    expect(recoveringFetch).toHaveBeenCalledTimes(2);
    expect(recovered.rates).toHaveLength(5);

    clearCbuCache();

    const failingBodyFetch = vi
      .fn<typeof fetch>()
      .mockImplementation(async () => new Response(bodyErrorStream(), { status: 200 }));

    const netErr = await getRates({ fetch: failingBodyFetch }).catch((e: unknown) => e);
    expect(failingBodyFetch).toHaveBeenCalledTimes(2);
    expect(netErr).toBeInstanceOf(CbuError);
    expect((netErr as CbuError).code).toBe("NETWORK_ERROR");

    clearCbuCache();

    const badJsonFetch = vi.fn<typeof fetch>(
      async () => new Response("{bad json", { status: 200 })
    );
    const jsonErr = await getRates({ fetch: badJsonFetch }).catch((e: unknown) => e);
    expect(badJsonFetch).toHaveBeenCalledTimes(1);
    expect(jsonErr).toBeInstanceOf(CbuError);
    expect((jsonErr as CbuError).code).toBe("INVALID_JSON");

    clearCbuCache();

    const notFoundFetch = vi.fn<typeof fetch>(
      async () => new Response("Not Found", { status: 404, statusText: "Not Found" })
    );
    const httpErr = await getRates({ fetch: notFoundFetch }).catch((e: unknown) => e);
    expect(notFoundFetch).toHaveBeenCalledTimes(1);
    expect(httpErr).toBeInstanceOf(CbuError);
    expect((httpErr as CbuError).code).toBe("HTTP_ERROR");
    expect((httpErr as CbuError).status).toBe(404);
  });

  it("uses exact decimal HALF-UP math, preserves Number.MAX_VALUE on same-currency, and rejects non-finite amounts", async () => {
    const usdOnly = cbuAllFixture.filter(
      (item) => (item as { Ccy: string }).Ccy === "USD"
    );
    const mockFetch = vi.fn<typeof fetch>(async () => jsonResponse(usdOnly));

    const halfUp = await convertCurrency({
      amount: 1.5,
      from: "USD",
      to: "UZS",
      fetch: mockFetch,
    });
    expect(halfUp.result).toBe(18126.71);

    const uzsSameMax = await convertCurrency({
      amount: Number.MAX_VALUE,
      from: "UZS",
      to: "UZS",
      fetch: mockFetch,
    });
    expect(uzsSameMax.result).toBe(Number.MAX_VALUE);

    const usdSameMax = await convertCurrency({
      amount: Number.MAX_VALUE,
      from: "USD",
      to: "USD",
      fetch: mockFetch,
    });
    expect(usdSameMax.result).toBe(Number.MAX_VALUE);

    for (const badAmount of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const err = await convertCurrency({
        amount: badAmount,
        from: "USD",
        to: "UZS",
        fetch: mockFetch,
      }).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(CbuError);
      expect((err as CbuError).code).toBe("INVALID_AMOUNT");
    }
  });

  it("rejects Rate <= 0, NaN, or Nominal <= 0 with INVALID_RESPONSE", async () => {
    const baseItem = {
      Ccy: "USD",
      CcyNm_UZ: "AQSH dollari",
      CcyNm_RU: "Доллар США",
      CcyNm_EN: "US Dollar",
      Nominal: "1",
      Rate: "12084.47",
      Diff: "0",
      Date: "05.12.2026",
    };

    const invalidCases = [
      { ...baseItem, Rate: "0" },
      { ...baseItem, Rate: "-100" },
      { ...baseItem, Rate: "NaN" },
      { ...baseItem, Nominal: "0" },
      { ...baseItem, Nominal: "-1" },
    ];

    for (const badRow of invalidCases) {
      clearCbuCache();
      const mockFetch = vi.fn<typeof fetch>(async () => jsonResponse([badRow]));
      const rateErr = await getRates({ currency: "USD", fetch: mockFetch }).catch(
        (e: unknown) => e
      );
      expect(rateErr).toBeInstanceOf(CbuError);
      expect((rateErr as CbuError).code).toBe("INVALID_RESPONSE");

      const convErr = await convertCurrency({
        amount: 1000,
        from: "UZS",
        to: "USD",
        fetch: mockFetch,
      }).catch((e: unknown) => e);
      expect(convErr).toBeInstanceOf(CbuError);
      expect((convErr as CbuError).code).toBe("INVALID_RESPONSE");
    }
  });

  it("rejects rows missing a parseable Date instead of falling back to requested date", async () => {
    const baseItem = {
      Ccy: "USD",
      CcyNm_UZ: "AQSH dollari",
      CcyNm_RU: "Доллар США",
      CcyNm_EN: "US Dollar",
      Nominal: "1",
      Rate: "12084.47",
      Diff: "0",
    };

    const missingDateRows = [
      baseItem,
      { ...baseItem, Date: "" },
      { ...baseItem, Date: "invalid-date" },
      { ...baseItem, Date: "31.02.2026" },
    ];

    for (const row of missingDateRows) {
      clearCbuCache();
      const mockFetch = vi.fn<typeof fetch>(async () => jsonResponse([row]));
      const err = await getRates({
        currency: "USD",
        date: "2026-12-05",
        fetch: mockFetch,
      }).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(CbuError);
      expect((err as CbuError).code).toBe("INVALID_RESPONSE");
      expect((err as CbuError).message.toLowerCase()).toContain(
        "effective rate date missing"
      );
    }
  });
});
