// Multi-currency price display.
//
// Tool prices in the library are recorded in USD. For display we
// convert USD -> the visitor's chosen currency using live rates from
// open.er-api.com (free, no key, daily updates, includes MOP).
// Rates are fetched client-side and cached in localStorage for 12h;
// rendering never waits on the fetch. If the fetch fails (offline,
// API down), bundled approximate rates are used and labelled as
// approximate — conversions are always "approx", the tool's own
// pricing page is final.

import { useEffect, useState } from "react";

export type CurrencyCode =
  | "USD"
  | "CNY"
  | "HKD"
  | "MOP"
  | "EUR"
  | "GBP"
  | "JPY"
  | "TWD"
  | "SGD"
  | "AUD"
  | "CAD"
  | "KRW"
  | "INR";

export interface Currency {
  code: CurrencyCode;
  label: string;
  labelZh: string;
  symbol: string;
  decimals: number;
}

export const CURRENCIES: Currency[] = [
  { code: "USD", label: "USD — US dollar", labelZh: "USD — 美元", symbol: "$", decimals: 2 },
  { code: "CNY", label: "CNY — Chinese yuan", labelZh: "CNY — 人民币", symbol: "¥", decimals: 0 },
  { code: "HKD", label: "HKD — Hong Kong dollar", labelZh: "HKD — 港币", symbol: "HK$", decimals: 0 },
  { code: "MOP", label: "MOP — Macanese pataca", labelZh: "MOP — 澳门币", symbol: "MOP$", decimals: 0 },
  { code: "EUR", label: "EUR — Euro", labelZh: "EUR — 欧元", symbol: "€", decimals: 2 },
  { code: "GBP", label: "GBP — British pound", labelZh: "GBP — 英镑", symbol: "£", decimals: 2 },
  { code: "JPY", label: "JPY — Japanese yen", labelZh: "JPY — 日元", symbol: "¥", decimals: 0 },
  { code: "TWD", label: "TWD — Taiwan dollar", labelZh: "TWD — 新台币", symbol: "NT$", decimals: 0 },
  { code: "SGD", label: "SGD — Singapore dollar", labelZh: "SGD — 新加坡元", symbol: "S$", decimals: 2 },
  { code: "AUD", label: "AUD — Australian dollar", labelZh: "AUD — 澳元", symbol: "A$", decimals: 2 },
  { code: "CAD", label: "CAD — Canadian dollar", labelZh: "CAD — 加元", symbol: "C$", decimals: 2 },
  { code: "KRW", label: "KRW — South Korean won", labelZh: "KRW — 韩元", symbol: "₩", decimals: 0 },
  { code: "INR", label: "INR — Indian rupee", labelZh: "INR — 印度卢比", symbol: "₹", decimals: 0 },
];

export const DEFAULT_CURRENCY: CurrencyCode = "CNY";

export type Rates = Record<CurrencyCode, number>;

// Approx fallback rates (USD base), Dec 2026. Used only until live
// rates load, or if the rates API is unreachable. CNY 7.2 matches the
// rate the tool library's RMB figures were verified at.
export const FALLBACK_RATES: Rates = {
  USD: 1,
  CNY: 7.2,
  HKD: 7.8,
  MOP: 8.0,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 155,
  TWD: 31,
  SGD: 1.34,
  AUD: 1.52,
  CAD: 1.36,
  KRW: 1400,
  INR: 84,
};

const RATES_API_URL = "https://open.er-api.com/v6/latest/USD";
const RATES_CACHE_KEY = "trialcover.rates";
const CURRENCY_STORAGE_KEY = "trialcover.currency";
const RATES_MAX_AGE_MS = 12 * 60 * 60 * 1000;

export interface RatesState {
  rates: Rates;
  // "live" = from the API (possibly from the 12h cache);
  // "approx" = bundled fallback rates.
  source: "live" | "approx";
  // When the live rates were last updated by the provider, if known.
  updatedAt: string | null;
}

const FALLBACK_STATE: RatesState = {
  rates: FALLBACK_RATES,
  source: "approx",
  updatedAt: null,
};

interface CachedRates {
  rates: Rates;
  fetchedAt: number;
  updatedAt: string | null;
}

function readCachedRates(): CachedRates | null {
  try {
    const raw = window.localStorage.getItem(RATES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedRates>;
    if (!parsed.rates || typeof parsed.fetchedAt !== "number") return null;
    // Merge over fallback so a cache missing a currency still works.
    const rates = { ...FALLBACK_RATES };
    for (const { code } of CURRENCIES) {
      const value = parsed.rates[code];
      if (typeof value === "number" && value > 0) rates[code] = value;
    }
    return {
      rates,
      fetchedAt: parsed.fetchedAt,
      updatedAt: parsed.updatedAt ?? null,
    };
  } catch {
    return null;
  }
}

async function fetchLiveRates(): Promise<CachedRates> {
  const response = await fetch(RATES_API_URL);
  if (!response.ok) throw new Error(`Rates API ${response.status}`);
  const data = (await response.json()) as {
    result?: string;
    rates?: Record<string, unknown>;
    time_last_update_utc?: string;
  };
  if (data.result !== "success" || !data.rates) {
    throw new Error("Rates API returned no rates");
  }
  const rates = { ...FALLBACK_RATES };
  for (const { code } of CURRENCIES) {
    const value = data.rates[code];
    if (typeof value === "number" && value > 0) rates[code] = value;
  }
  const cached: CachedRates = {
    rates,
    fetchedAt: Date.now(),
    updatedAt: data.time_last_update_utc ?? null,
  };
  try {
    window.localStorage.setItem(RATES_CACHE_KEY, JSON.stringify(cached));
  } catch {
    // Storage unavailable: live rates still apply for this session.
  }
  return cached;
}

// Currency choice + rates for the finder. Starts on the default
// currency with fallback rates (matches the prerendered HTML), then
// restores the saved choice and swaps in live rates when they arrive.
export function useCurrency(): {
  currency: Currency;
  setCurrency: (code: CurrencyCode) => void;
  ratesState: RatesState;
} {
  const [code, setCode] = useState<CurrencyCode>(DEFAULT_CURRENCY);
  const [ratesState, setRatesState] = useState<RatesState>(FALLBACK_STATE);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved && CURRENCIES.some((c) => c.code === saved)) {
        setCode(saved as CurrencyCode);
      }
    } catch {
      // Keep the default.
    }

    let cancelled = false;
    const cached = readCachedRates();
    if (cached) {
      setRatesState({
        rates: cached.rates,
        source: "live",
        updatedAt: cached.updatedAt,
      });
      if (Date.now() - cached.fetchedAt < RATES_MAX_AGE_MS) {
        return () => {
          cancelled = true;
        };
      }
    }
    fetchLiveRates()
      .then((fresh) => {
        if (cancelled) return;
        setRatesState({
          rates: fresh.rates,
          source: "live",
          updatedAt: fresh.updatedAt,
        });
      })
      .catch(() => {
        // Offline or API down: cached/fallback rates stay in place,
        // labelled accordingly.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function setCurrency(next: CurrencyCode) {
    setCode(next);
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      // Choice still applies for this session.
    }
  }

  const currency =
    CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[1];
  return { currency, setCurrency, ratesState };
}

// Format a USD amount converted into the chosen currency,
// e.g. formatConverted(49.99, HKD, 7.8) -> "HK$390".
export function formatConverted(
  usd: number,
  currency: Currency,
  rate: number
): string {
  const value = usd * rate;
  const formatted = value.toLocaleString("en-US", {
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  });
  return `${currency.symbol}${formatted}`;
}
