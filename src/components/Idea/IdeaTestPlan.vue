<template>
  <section>
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold tracking-[-0.01em] text-ink">Test it before you build it</h2>
        <p class="mt-1 text-[15px] text-ink-muted">Cheapest first. Tick each test off as you run it.</p>
      </div>
      <div v-if="steps.length" class="text-[13px] font-medium text-ink-muted">
        {{ doneSteps.length }} of {{ steps.length }} done
      </div>
    </div>

    <div v-if="status !== 'ready' || !review" class="card mt-5">
      <div v-if="status === 'error'" class="text-sm text-ink-muted">
        The test plan comes with the review above. Try the review again.
      </div>
      <template v-else>
        <div class="text-sm text-ink-muted">Planning cheap tests…</div>
        <n-skeleton text class="mt-4" :repeat="4" />
      </template>
    </div>

    <template v-else>
      <ol class="card !p-0 mt-5 divide-y divide-line">
        <li v-for="(step, i) in steps" :key="i" class="flex gap-4 p-5">
          <n-checkbox
            class="mt-0.5"
            :checked="doneSteps.includes(i)"
            :aria-label="'Mark ' + step.title + ' as done'"
            @update:checked="emit('toggle', i)"
          />
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <div
                class="text-[15px] font-semibold"
                :class="doneSteps.includes(i) ? 'text-ink-muted line-through' : 'text-ink'"
              >
                {{ step.title }}
              </div>
              <div class="text-[13px] tabular-nums text-ink-muted">{{ step.cost }} · {{ step.time }}</div>
            </div>
            <div class="mt-1 text-sm leading-6 text-ink">{{ step.how }}</div>
            <div class="mt-1.5 text-sm leading-6 text-ink-muted">
              <span class="font-medium text-emerald-700">Pass if:</span> {{ step.passIf }}
            </div>
          </div>
        </li>
      </ol>

      <div v-if="review.supplierSearchTerms.length || review.supplierQuestion" class="card mt-4">
        <h3 class="text-[15px] font-semibold text-ink">Find a supplier</h3>
        <div v-if="review.supplierSearchTerms.length" class="mt-3 flex flex-wrap gap-2">
          <a
            v-for="term in review.supplierSearchTerms"
            :key="term"
            :href="'https://www.alibaba.com/trade/search?SearchText=' + encodeURIComponent(term)"
            target="_blank"
            rel="noopener noreferrer"
            class="rounded-full bg-surface px-3 py-1.5 text-[13px] font-medium text-ink hover:bg-black/[0.07] transition-colors"
            >{{ term }} ↗</a
          >
        </div>
        <p v-if="review.supplierQuestion" class="mt-3 text-sm leading-6 text-ink">
          <span class="font-medium">Ask them:</span> {{ review.supplierQuestion }}
        </p>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed } from "vue";
import { NCheckbox, NSkeleton } from "naive-ui";

const props = defineProps({
  review: { type: Object, default: null },
  status: { type: String, default: "idle" },
  doneSteps: { type: Array, default: () => [] },
});
const emit = defineEmits(["toggle"]);

const steps = computed(() => props.review?.testSteps ?? []);
</script>
