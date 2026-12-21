<template>
  <div class="card w-[min(520px,calc(100vw-2rem))]">
    <h2 class="text-xl font-semibold tracking-[-0.01em] text-ink">Message log</h2>
    <p v-if="title" class="mt-1 text-sm text-ink-muted">{{ title }}</p>

    <div
      v-if="messageLogs.length === 0"
      class="mt-5 rounded-xl bg-surface px-6 py-10 text-center text-sm text-ink-muted"
    >
      No questions yet. Use Ask AI to ask about this idea.
    </div>
    <n-scrollbar v-else style="max-height: 60vh" class="mt-4">
      <div v-for="log in messageLogs" :key="log.id" class="mb-3 rounded-xl bg-surface p-4">
        <div class="text-xs font-medium text-ink-muted">Question</div>
        <div class="mt-0.5 text-sm text-ink">{{ log.question }}</div>

        <div class="mt-3 text-xs font-medium text-ink-muted">Answer</div>
        <div class="mt-0.5 text-sm leading-6 text-ink whitespace-pre-line">{{ log.answer }}</div>

        <div class="mt-3 text-xs text-end text-ink-subtle">
          {{ formatDate(log.created_at) }}
        </div>
      </div>
    </n-scrollbar>
  </div>
</template>

<script setup>
import { NScrollbar } from "naive-ui";
import { formatDate } from "@/helper/dateHelper.js";

defineProps({
  messageLogs: { type: Array, default: () => [] },
  title: { type: String, default: "" },
});
</script>
