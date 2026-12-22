<template>
  <section>
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold tracking-[-0.01em] text-ink">The numbers</h2>
        <p class="mt-1 text-[15px] text-ink-muted">
          Every figure says where it came from. Change anything and the results update.
        </p>
      </div>
      <div class="text-[13px] text-ink-subtle" aria-live="polite">{{ saveLabel }}</div>
    </div>

    <div class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
      <span class="inline-flex items-center gap-1.5"><SourceTag source="ai" /> the AI's estimate</span>
      <span class="inline-flex items-center gap-1.5"
        ><SourceTag source="benchmark" /> a typical published figure</span
      >
      <span class="inline-flex items-center gap-1.5"><SourceTag source="you" /> set by you</span>
    </div>

    <div
      v-if="e.fallbacks.length"
      class="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
    >
      The AI didn't give a usable {{ fallbackText }}, so a placeholder was used. Replace it with your
      own figure.
    </div>

    <div class="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] items-start">
      <!-- Inputs -->
      <div class="card !p-0 divide-y divide-line">
        <div class="p-5">
          <div class="flex items-baseline justify-between gap-3">
            <h3 class="text-[15px] font-semibold text-ink">Cost to make and deliver one unit</h3>
            <ConfidenceNote :level="e.confidence.cost" :show="hasAi(e.costLines)" />
          </div>
          <div class="mt-3 grid gap-2">
            <div
              v-for="(line, i) in e.costLines"
              :key="i"
              class="grid grid-cols-[minmax(0,1fr)_7.5rem_auto] items-center gap-2"
            >
              <n-input
                :value="line.item"
                size="small"
                maxlength="80"
                aria-label="Cost item"
                @update:value="(v) => updateLine(i, { item: v })"
              />
              <n-input-number
                :value="line.amount"
                size="small"
                :min="0"
                :precision="2"
                :show-button="false"
                aria-label="Amount in dollars"
                @update:value="(v) => updateLine(i, { amount: v ?? 0 })"
              >
                <template #prefix>$</template>
              </n-input-number>
              <div class="flex items-center gap-1">
                <SourceTag :source="line.source" />
                <button
                  v-if="e.costLines.length > 1"
                  class="h-7 w-7 rounded-md text-ink-subtle hover:bg-surface hover:text-ink"
                  :aria-label="'Remove ' + line.item"
                  @click="removeLine(i)"
                >
                  ×
                </button>
              </div>
            </div>
          </div>
          <div class="mt-3 flex items-center justify-between">
            <button
              v-if="e.costLines.length < 12"
              class="text-[13px] font-medium text-accent hover:underline"
              @click="addLine"
            >
              + Add a cost
            </button>
            <div class="text-sm text-ink">
              Total <span class="font-semibold tabular-nums">{{ money(r.unitCost) }}</span>
            </div>
          </div>
        </div>

        <div class="p-5 grid gap-4 sm:grid-cols-2">
          <Field label="Selling price" :source="e.priceSource">
            <n-input-number
              :value="e.price"
              :min="0"
              :precision="2"
              :show-button="false"
              @update:value="(v) => set({ price: v ?? 0, priceSource: 'you' })"
            >
              <template #prefix>$</template>
            </n-input-number>
            <template #hint>
              <ConfidenceNote :level="e.confidence.price" :show="e.priceSource === 'ai'" />
            </template>
          </Field>

          <Field label="Upfront cost to launch" :source="e.upfrontSource">
            <n-input-number
              :value="e.upfrontCost"
              :min="0"
              :precision="0"
              :show-button="false"
              @update:value="(v) => set({ upfrontCost: v ?? 0, upfrontSource: 'you' })"
            >
              <template #prefix>$</template>
            </n-input-number>
            <template #hint>{{ e.upfrontNote }}</template>
          </Field>

          <Field label="Where it sells" class="sm:col-span-2">
            <div class="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
              <n-select :value="e.channel" :options="channelOptions" @update:value="setChannel" />
              <n-input-number
                :value="e.feePercent"
                :min="0"
                :max="100"
                :precision="1"
                :show-button="false"
                aria-label="Channel fee percent"
                @update:value="(v) => set({ feePercent: v ?? 0, feeSource: 'you' })"
              >
                <template #suffix>% fee</template>
              </n-input-number>
            </div>
            <template #hint>
              <SourceTag :source="e.feeSource" class="mr-1" />{{ CHANNELS[e.channel].note }}
            </template>
          </Field>
        </div>

        <div class="p-5">
          <h3 class="text-[15px] font-semibold text-ink">Demand</h3>
          <p class="mt-1 text-[13px] leading-5 text-ink-muted">
            The AI doesn't guess sales. These start at typical figures for a new product: replace
            them with what you know.
          </p>
          <div class="mt-3 grid gap-4 sm:grid-cols-3">
            <Field label="Monthly visitors" :source="e.visitorsSource">
              <n-input-number
                :value="e.monthlyVisitors"
                :min="0"
                :precision="0"
                :show-button="false"
                @update:value="(v) => set({ monthlyVisitors: v ?? 0, visitorsSource: 'you' })"
              />
            </Field>
            <Field label="% who buy" :source="e.conversionSource">
              <n-input-number
                :value="e.conversionPercent"
                :min="0"
                :max="100"
                :precision="1"
                :show-button="false"
                @update:value="(v) => set({ conversionPercent: v ?? 0, conversionSource: 'you' })"
              >
                <template #suffix>%</template>
              </n-input-number>
            </Field>
            <Field label="Monthly marketing" :source="e.marketingSource">
              <n-input-number
                :value="e.marketingPerMonth"
                :min="0"
                :precision="0"
                :show-button="false"
                @update:value="(v) => set({ marketingPerMonth: v ?? 0, marketingSource: 'you' })"
              >
                <template #prefix>$</template>
              </n-input-number>
            </Field>
          </div>
        </div>
      </div>

      <!-- Results -->
      <div class="lg:sticky lg:top-20 grid gap-4">
        <div class="card">
          <div class="grid grid-cols-2 gap-4">
            <Stat label="Profit per unit" :value="money(r.profitPerUnit)" :bad="r.profitPerUnit <= 0">
              {{ r.marginPercent }}% margin after a {{ money(r.feePerUnit) }} fee
            </Stat>
            <Stat label="Monthly profit" :value="money(r.monthlyProfit)" :bad="r.monthlyProfit < 0">
              {{ r.unitsPerMonth.toLocaleString() }} units a month
            </Stat>
          </div>
          <div class="mt-4 rounded-xl px-4 py-3 text-sm" :class="breakEven.bad ? 'bg-red-50 text-red-800' : 'bg-surface text-ink'">
            <div class="font-semibold">{{ breakEven.title }}</div>
            <div class="mt-0.5" :class="breakEven.bad ? '' : 'text-ink-muted'">{{ breakEven.detail }}</div>
          </div>

          <table class="mt-4 w-full text-sm">
            <caption class="sr-only">Monthly profit if sales are half, as expected or double</caption>
            <thead>
              <tr class="text-left text-xs text-ink-muted">
                <th class="font-medium pb-1.5">If sales are…</th>
                <th class="font-medium pb-1.5 text-right">Units</th>
                <th class="font-medium pb-1.5 text-right">Profit a month</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in scenarioRows" :key="s.label" class="border-t border-line">
                <td class="py-1.5 text-ink">{{ s.label }}</td>
                <td class="py-1.5 text-right tabular-nums text-ink">{{ s.units.toLocaleString() }}</td>
                <td
                  class="py-1.5 text-right tabular-nums font-medium"
                  :class="s.monthlyProfit < 0 ? 'text-red-700' : 'text-ink'"
                >
                  {{ money(s.monthlyProfit) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="card">
          <h3 class="text-[15px] font-semibold text-ink">Try a what-if</h3>
          <div class="mt-3 flex flex-wrap gap-2">
            <button
              v-for="w in whatIfs"
              :key="w.label"
              class="rounded-full border border-line px-3 py-1.5 text-[13px] font-medium text-ink hover:border-accent hover:text-accent transition-colors"
              @click="w.apply"
            >
              {{ w.label }}
            </button>
            <button
              v-if="changed"
              class="rounded-full px-3 py-1.5 text-[13px] font-medium text-ink-muted hover:text-ink"
              @click="emit('change', clone(original))"
            >
              Undo my changes
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Market check -->
    <div class="card mt-5">
      <h3 class="text-[15px] font-semibold text-ink">Check the price against the market</h3>
      <p class="mt-1 text-[13px] leading-5 text-ink-muted">
        The AI's price is an estimate. Look up what similar products really sell for, then add a few
        below.
      </p>
      <div class="mt-3 flex flex-wrap gap-2">
        <a
          v-for="link in marketLinks"
          :key="link.label"
          :href="link.href"
          target="_blank"
          rel="noopener noreferrer"
          class="rounded-full bg-surface px-3 py-1.5 text-[13px] font-medium text-ink hover:bg-black/[0.07] transition-colors"
          >{{ link.label }} ↗</a
        >
      </div>

      <div class="mt-4 grid gap-2">
        <div
          v-for="(c, i) in e.competitorPrices"
          :key="i"
          class="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2 text-sm"
        >
          <span class="text-ink truncate">{{ c.name }}</span>
          <span class="flex items-center gap-2">
            <span class="tabular-nums font-medium text-ink">{{ money(c.price) }}</span>
            <button
              class="h-6 w-6 rounded-md text-ink-subtle hover:bg-surface hover:text-ink"
              :aria-label="'Remove ' + c.name"
              @click="removeCompetitor(i)"
            >
              ×
            </button>
          </span>
        </div>
      </div>
      <div v-if="e.competitorPrices.length < 10" class="mt-3 grid grid-cols-[minmax(0,1fr)_7.5rem_auto] gap-2">
        <n-input v-model:value="newCompetitor.name" placeholder="Product you found" maxlength="80" />
        <n-input-number
          v-model:value="newCompetitor.price"
          placeholder="Price"
          :min="0"
          :precision="2"
          :show-button="false"
        >
          <template #prefix>$</template>
        </n-input-number>
        <n-button :disabled="!newCompetitor.name.trim() || newCompetitor.price == null" @click="addCompetitor">
          Add
        </n-button>
      </div>
      <p v-if="priceComparison" class="mt-3 text-sm text-ink">{{ priceComparison }}</p>
    </div>
  </section>
</template>

<script setup>
import { computed, h, reactive } from "vue";
import { NButton, NInput, NInputNumber, NSelect } from "naive-ui";
import { CHANNELS, CHANNEL_IDS, compute } from "@/../worker/economics";

const props = defineProps({
  economics: { type: Object, required: true },
  original: { type: Object, required: true },
  searchKeywords: { type: String, default: "" },
  saveStatus: { type: String, default: "saved" },
});
const emit = defineEmits(["change"]);

const e = computed(() => props.economics);
const r = computed(() => compute(props.economics));

const clone = (v) => JSON.parse(JSON.stringify(v));
const money = (n) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Math.abs(n) >= 1000 ? 0 : 2,
  });

function set(patch) {
  emit("change", { ...clone(props.economics), ...patch });
}

function updateLine(i, patch) {
  const next = clone(props.economics);
  next.costLines[i] = { ...next.costLines[i], ...patch, source: "you" };
  emit("change", next);
}
function addLine() {
  const next = clone(props.economics);
  next.costLines.push({ item: "New cost", amount: 0, source: "you" });
  emit("change", next);
}
function removeLine(i) {
  const next = clone(props.economics);
  next.costLines.splice(i, 1);
  emit("change", next);
}

const channelOptions = CHANNEL_IDS.map((id) => ({ value: id, label: CHANNELS[id].label }));

// Switching channel brings that channel's typical fee and conversion, unless you've set your own.
function setChannel(channel) {
  const patch = { channel };
  if (e.value.feeSource !== "you") Object.assign(patch, { feePercent: CHANNELS[channel].fee, feeSource: "benchmark" });
  if (e.value.conversionSource !== "you") {
    Object.assign(patch, { conversionPercent: CHANNELS[channel].conversion, conversionSource: "benchmark" });
  }
  set(patch);
}

const hasAi = (lines) => lines.some((l) => l.source === "ai");

const fallbackText = computed(() => {
  const names = { cost: "cost estimate", price: "price", upfront: "upfront cost" };
  return e.value.fallbacks.map((f) => names[f]).join(" or ");
});

const breakEven = computed(() => {
  const { breakEvenUnits, monthsToBreakEven, profitPerUnit } = r.value;
  if (profitPerUnit <= 0) {
    return {
      bad: true,
      title: "You lose money on every sale",
      detail: "Raise the price, lower the cost or pick a channel with a smaller fee.",
    };
  }
  if (e.value.upfrontCost === 0) {
    return { bad: false, title: "No upfront cost to pay back", detail: "Every sale is profit from day one." };
  }
  return {
    bad: monthsToBreakEven === null,
    title: `Break even after ${breakEvenUnits.toLocaleString()} units`,
    detail:
      monthsToBreakEven === null
        ? "At this level of sales you never pay back the upfront cost."
        : `About ${monthsToBreakEven} months at the expected sales level.`,
  };
});

const scenarioRows = computed(() =>
  r.value.scenarios.map((s) => ({
    ...s,
    label: { Slow: "Half as expected", Expected: "As expected", Strong: "Double" }[s.label] ?? s.label,
  }))
);

const changed = computed(() => JSON.stringify(props.economics) !== JSON.stringify(props.original));

const scaleCosts = (factor) => {
  const next = clone(props.economics);
  next.costLines = next.costLines.map((l) => ({
    ...l,
    amount: Math.round(l.amount * factor * 100) / 100,
    source: "you",
  }));
  emit("change", next);
};

const whatIfs = computed(() => {
  const list = [
    { label: "Price −10%", apply: () => set({ price: Math.round(e.value.price * 90) / 100, priceSource: "you" }) },
    { label: "Price +10%", apply: () => set({ price: Math.round(e.value.price * 110) / 100, priceSource: "you" }) },
    { label: "Costs −15%", apply: () => scaleCosts(0.85) },
    {
      label: "Double the visitors",
      apply: () => set({ monthlyVisitors: e.value.monthlyVisitors * 2, visitorsSource: "you" }),
    },
  ];
  if (e.value.channel !== "amazon") list.push({ label: "Sell on Amazon", apply: () => setChannel("amazon") });
  if (e.value.channel !== "website") list.push({ label: "Sell on my own site", apply: () => setChannel("website") });
  return list;
});

const q = computed(() => encodeURIComponent(props.searchKeywords));
const marketLinks = computed(() => [
  { label: "Amazon", href: `https://www.amazon.com/s?k=${q.value}` },
  { label: "Google Shopping", href: `https://www.google.com/search?tbm=shop&q=${q.value}` },
  { label: "Etsy", href: `https://www.etsy.com/search?q=${q.value}` },
]);

const newCompetitor = reactive({ name: "", price: null });
function addCompetitor() {
  const next = clone(props.economics);
  next.competitorPrices.push({ name: newCompetitor.name.trim(), price: newCompetitor.price });
  newCompetitor.name = "";
  newCompetitor.price = null;
  emit("change", next);
}
function removeCompetitor(i) {
  const next = clone(props.economics);
  next.competitorPrices.splice(i, 1);
  emit("change", next);
}

const priceComparison = computed(() => {
  const prices = e.value.competitorPrices.map((c) => c.price).sort((a, b) => a - b);
  if (!prices.length) return "";
  const mid = Math.floor(prices.length / 2);
  const median = prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
  if (!median) return "";
  const diff = Math.round(((e.value.price - median) / median) * 100);
  const what = prices.length === 1 ? "the product you found" : `the middle of the ${prices.length} products you found`;
  if (Math.abs(diff) < 3) return `Your price is in line with ${what} (${money(median)}).`;
  return `Your price is ${Math.abs(diff)}% ${diff > 0 ? "above" : "below"} ${what} (${money(median)}).`;
});

const saveLabel = computed(
  () =>
    ({ pending: "Unsaved changes", saving: "Saving…", saved: changed.value ? "Saved" : "", error: "Couldn't save" })[
      props.saveStatus
    ] ?? ""
);

// ---------- small presentational pieces ----------

const SOURCE_STYLES = {
  ai: ["AI", "bg-accent-soft text-accent"],
  benchmark: ["Typical", "bg-black/[0.05] text-ink-muted"],
  you: ["You", "bg-emerald-50 text-emerald-700"],
};

const SourceTag = (p) => {
  const [label, cls] = SOURCE_STYLES[p.source] ?? SOURCE_STYLES.you;
  return h(
    "span",
    { class: `inline-block rounded px-1.5 py-px text-[11px] font-semibold leading-4 ${cls}` },
    label
  );
};
SourceTag.props = ["source"];

const ConfidenceNote = (p) =>
  p.show
    ? h("span", { class: "text-xs text-ink-muted" }, `AI is ${{ low: "unsure", medium: "fairly sure", high: "confident" }[p.level] ?? "unsure"}`)
    : null;
ConfidenceNote.props = ["level", "show"];

const Field = (p, { slots }) =>
  h("div", { class: "block" }, [
    h("span", { class: "flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-ink-muted mb-1.5" }, [
      p.label,
      p.source ? h(SourceTag, { source: p.source }) : null,
    ]),
    slots.default?.(),
    slots.hint ? h("span", { class: "mt-1 block text-xs leading-4 text-ink-muted" }, slots.hint()) : null,
  ]);
Field.props = ["label", "source"];

const Stat = (p, { slots }) =>
  h("div", null, [
    h("div", { class: "text-xs text-ink-muted" }, p.label),
    h(
      "div",
      { class: `mt-1 text-2xl font-semibold tabular-nums tracking-[-0.01em] ${p.bad ? "text-red-700" : "text-ink"}` },
      p.value
    ),
    h("div", { class: "mt-0.5 text-xs text-ink-muted" }, slots.default?.()),
  ]);
Stat.props = ["label", "value", "bad"];
</script>
