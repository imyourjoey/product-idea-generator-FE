// Unit economics for an idea. Shared by the Worker (validation, history numbers, AI context)
// and the Vue calculator, so both always compute the same results.
//
// Where each input comes from is tracked, so the UI can say so:
// - "ai": the model's estimate (cost lines, price, upfront cost). Physical costs are the
//   kind of thing a model roughly knows.
// - "benchmark": a published, typical figure (channel fees, conversion rates, a modest
//   traffic level). Demand is never guessed by the model.
// - "you": the user set it.

export type Source = "ai" | "benchmark" | "you";
export type Level = "low" | "medium" | "high";

export const CHANNELS = {
  website: { label: "Your own online store", fee: 3, conversion: 2, note: "Card fees of about 3%. Typical store conversion is 2–3%." },
  amazon: { label: "Amazon", fee: 15, conversion: 5, note: "15% referral fee in most categories. Established listings convert 10–15%; new ones usually far less." },
  etsy: { label: "Etsy", fee: 10, conversion: 3, note: "6.5% transaction fee plus about 3% payment processing. Typical conversion is 1–3%." },
  retail: { label: "Shops (wholesale)", fee: 50, conversion: 2, note: "Shops usually buy at about half the shelf price." },
  appstore: { label: "App stores", fee: 15, conversion: 3, note: "15% small-business rate (30% above $1M a year)." },
  direct: { label: "Direct sales", fee: 3, conversion: 5, note: "Payment processing only. Assumes about 1 in 20 leads buys." },
} as const;

export type ChannelId = keyof typeof CHANNELS;
export const CHANNEL_IDS = Object.keys(CHANNELS) as ChannelId[];

/** A modest month of visitors for a new product. Deliberately low, and clearly labelled. */
export const DEFAULT_VISITORS = 1000;

export type CostLine = { item: string; amount: number; source: Source };

export type Economics = {
  costLines: CostLine[];
  price: number;
  priceSource: Source;
  channel: ChannelId;
  feePercent: number;
  feeSource: Source;
  upfrontCost: number;
  upfrontNote: string;
  upfrontSource: Source;
  monthlyVisitors: number;
  visitorsSource: Source;
  conversionPercent: number;
  conversionSource: Source;
  marketingPerMonth: number;
  marketingSource: Source;
  competitorPrices: { name: string; price: number }[];
  /** How sure the model was about its own estimates. */
  confidence: { cost: Level; price: Level; upfront: Level };
  /** Fields where the model's value was missing or impossible and a placeholder was used. */
  fallbacks: ("cost" | "price" | "upfront")[];
};

export type Results = {
  unitCost: number;
  feePerUnit: number;
  profitPerUnit: number;
  marginPercent: number;
  unitsPerMonth: number;
  monthlyProfit: number;
  breakEvenUnits: number | null;
  monthsToBreakEven: number | null;
  scenarios: { label: string; units: number; monthlyProfit: number }[];
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function compute(e: Economics): Results {
  const unitCost = round2(e.costLines.reduce((sum, l) => sum + l.amount, 0));
  const feePerUnit = round2((e.price * e.feePercent) / 100);
  const profitPerUnit = round2(e.price - feePerUnit - unitCost);
  const marginPercent = e.price > 0 ? Math.round((profitPerUnit / e.price) * 1000) / 10 : 0;
  const unitsFor = (visitors: number) => Math.round((visitors * e.conversionPercent) / 100);
  const profitFor = (units: number) => round2(units * profitPerUnit - e.marketingPerMonth);
  const unitsPerMonth = unitsFor(e.monthlyVisitors);
  const monthlyProfit = profitFor(unitsPerMonth);
  return {
    unitCost,
    feePerUnit,
    profitPerUnit,
    marginPercent,
    unitsPerMonth,
    monthlyProfit,
    breakEvenUnits: profitPerUnit > 0 ? Math.ceil(e.upfrontCost / profitPerUnit) : null,
    monthsToBreakEven: monthlyProfit > 0 ? Math.round((e.upfrontCost / monthlyProfit) * 10) / 10 : null,
    scenarios: [
      { label: "Slow", units: unitsFor(e.monthlyVisitors / 2), monthlyProfit: profitFor(unitsFor(e.monthlyVisitors / 2)) },
      { label: "Expected", units: unitsPerMonth, monthlyProfit },
      { label: "Strong", units: unitsFor(e.monthlyVisitors * 2), monthlyProfit: profitFor(unitsFor(e.monthlyVisitors * 2)) },
    ],
  };
}

// ---------- validation (for anything that comes from the model or the browser) ----------

const SOURCES: Source[] = ["ai", "benchmark", "you"];
const LEVELS: Level[] = ["low", "medium", "high"];
const MAX_MONEY = 10_000_000;

export function num(value: unknown, max = MAX_MONEY): number | null {
  // Missing or blank is "no value", never 0: a dropped input must not become a free product.
  const cleaned = typeof value === "string" ? value.replace(/[^0-9.-]/g, "") : value;
  if (typeof cleaned !== "number" && !cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 && n <= max ? round2(n) : null;
}

const source = (v: unknown, fallback: Source): Source => (SOURCES.includes(v as Source) ? (v as Source) : fallback);
const level = (v: unknown): Level => (LEVELS.includes(v as Level) ? (v as Level) : "low");
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

export function isChannel(v: unknown): v is ChannelId {
  return typeof v === "string" && v in CHANNELS;
}

/** Benchmark-based demand inputs for a channel, used for new ideas and when switching channel. */
export function channelDefaults(channel: ChannelId) {
  return { feePercent: CHANNELS[channel].fee, conversionPercent: CHANNELS[channel].conversion };
}

/** Cleans an economics object sent by the browser. Returns null if it isn't usable. */
export function sanitizeEconomics(raw: unknown): Economics | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const lines = Array.isArray(r.costLines) ? r.costLines.slice(0, 12) : [];
  const costLines: CostLine[] = [];
  for (const l of lines) {
    const line = l as Record<string, unknown>;
    const amount = num(line?.amount);
    const item = text(line?.item, 80);
    if (amount === null || !item) return null;
    costLines.push({ item, amount, source: source(line.source, "you") });
  }
  const price = num(r.price);
  const feePercent = num(r.feePercent, 100);
  const upfrontCost = num(r.upfrontCost);
  const monthlyVisitors = num(r.monthlyVisitors, 100_000_000);
  const conversionPercent = num(r.conversionPercent, 100);
  const marketingPerMonth = num(r.marketingPerMonth);
  if (
    !costLines.length ||
    price === null ||
    feePercent === null ||
    upfrontCost === null ||
    monthlyVisitors === null ||
    conversionPercent === null ||
    marketingPerMonth === null ||
    !isChannel(r.channel)
  ) {
    return null;
  }
  const competitors = Array.isArray(r.competitorPrices) ? r.competitorPrices.slice(0, 10) : [];
  const confidence = (r.confidence ?? {}) as Record<string, unknown>;
  const fallbacks = Array.isArray(r.fallbacks)
    ? (r.fallbacks.filter((f) => f === "cost" || f === "price" || f === "upfront") as Economics["fallbacks"])
    : [];
  return {
    costLines,
    price,
    priceSource: source(r.priceSource, "you"),
    channel: r.channel,
    feePercent,
    feeSource: source(r.feeSource, "you"),
    upfrontCost,
    upfrontNote: text(r.upfrontNote, 200),
    upfrontSource: source(r.upfrontSource, "you"),
    monthlyVisitors: Math.round(monthlyVisitors),
    visitorsSource: source(r.visitorsSource, "you"),
    conversionPercent,
    conversionSource: source(r.conversionSource, "you"),
    marketingPerMonth,
    marketingSource: source(r.marketingSource, "you"),
    competitorPrices: competitors
      .map((c) => ({ name: text((c as Record<string, unknown>)?.name, 80), price: num((c as Record<string, unknown>)?.price) }))
      .filter((c): c is { name: string; price: number } => !!c.name && c.price !== null),
    confidence: { cost: level(confidence.cost), price: level(confidence.price), upfront: level(confidence.upfront) },
    fallbacks,
  };
}

/** For ideas saved before the calculator existed: only a single cost and price were stored. */
export function legacyEconomics(cost: number, price: number): Economics {
  return {
    costLines: [{ item: "Cost per unit", amount: cost, source: "ai" }],
    price,
    priceSource: "ai",
    channel: "website",
    ...channelDefaults("website"),
    feeSource: "benchmark",
    upfrontCost: 0,
    upfrontNote: "",
    upfrontSource: "you",
    monthlyVisitors: DEFAULT_VISITORS,
    visitorsSource: "benchmark",
    conversionSource: "benchmark",
    marketingPerMonth: 0,
    marketingSource: "you",
    competitorPrices: [],
    confidence: { cost: "low", price: "low", upfront: "low" },
    fallbacks: [],
  };
}
