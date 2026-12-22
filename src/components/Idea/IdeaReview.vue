<template>
  <section>
    <h2 class="text-xl font-semibold tracking-[-0.01em] text-ink">Why it could fail</h2>
    <p class="mt-1 text-[15px] text-ink-muted">
      A second AI pass that looks for problems, not selling points.
    </p>

    <div v-if="status === 'loading' || status === 'idle'" class="card mt-5">
      <div class="text-sm text-ink-muted">Looking for weak spots. This takes about 20 seconds…</div>
      <n-skeleton text class="mt-4" :repeat="5" />
    </div>

    <div v-else-if="status === 'error'" class="card mt-5 text-sm text-ink">
      The review didn't finish.
      <n-button size="small" class="ml-2" @click="emit('retry')">Try again</n-button>
    </div>

    <template v-else-if="review">
      <div
        v-if="outdated"
        class="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm text-ink"
      >
        <span>You've changed the numbers since this review was written.</span>
        <n-button size="small" secondary type="primary" @click="emit('refresh')">
          Review again with my numbers
        </n-button>
      </div>
      <div class="mt-5 rounded-2xl bg-accent-soft px-5 py-4">
        <div class="text-[13px] font-semibold text-accent">The assumption to test first</div>
        <div class="mt-1 text-[15px] leading-6 text-ink">{{ review.riskiestAssumption }}</div>
      </div>

      <div class="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-start">
        <ol class="card !p-0 divide-y divide-line">
          <li v-for="(risk, i) in review.risks" :key="i" class="flex gap-4 p-5">
            <div
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-semibold text-ink"
            >
              {{ i + 1 }}
            </div>
            <div>
              <span class="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{{
                RISK_LABELS[risk.type] ?? risk.type
              }}</span>
              <div class="mt-0.5 text-[15px] leading-6 text-ink">{{ risk.risk }}</div>
              <div class="mt-1.5 text-sm leading-6 text-ink-muted">
                <span class="font-medium text-ink">What to do:</span> {{ risk.mitigation }}
              </div>
            </div>
          </li>
        </ol>

        <div class="grid gap-4">
          <div v-if="review.stopSignals.length" class="card">
            <h3 class="text-[15px] font-semibold text-ink">Stop if…</h3>
            <p class="mt-1 text-[13px] text-ink-muted">Results that mean it's time to drop the idea.</p>
            <ul class="mt-3 grid gap-2">
              <li v-for="(s, i) in review.stopSignals" :key="i" class="flex gap-2.5 text-sm leading-6 text-ink">
                <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" aria-hidden="true"></span>
                {{ s }}
              </li>
            </ul>
          </div>

          <div class="card">
            <h3 class="text-[15px] font-semibold text-ink">Scorecard</h3>
            <p class="mt-1 text-[13px] text-ink-muted">Higher means harder. No overall score, on purpose.</p>
            <ul class="mt-3 grid gap-3">
              <li v-for="row in review.scorecard" :key="row.criterion">
                <div class="flex items-center justify-between gap-3">
                  <span class="text-sm font-medium text-ink">{{ row.criterion }}</span>
                  <span>
                    <span
                      class="rounded-full px-2 py-0.5 text-xs font-semibold"
                      :class="LEVEL_STYLES[row.level]"
                      >{{ LEVEL_LABELS[row.level] }}</span
                    >
                  </span>
                </div>
                <div class="mt-0.5 text-[13px] leading-5 text-ink-muted">{{ row.reason }}</div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup>
import { NButton, NSkeleton } from "naive-ui";

defineProps({
  review: { type: Object, default: null },
  status: { type: String, default: "idle" },
  outdated: { type: Boolean, default: false },
});
const emit = defineEmits(["retry", "refresh"]);

const RISK_LABELS = {
  demand: "Demand",
  cost: "Cost",
  competition: "Competition",
  regulation: "Regulation",
  execution: "Execution",
};
const LEVEL_LABELS = { low: "Low", medium: "Medium", high: "High" };
const LEVEL_STYLES = {
  low: "bg-emerald-50 text-emerald-700",
  medium: "bg-amber-50 text-amber-800",
  high: "bg-red-50 text-red-700",
};
</script>
