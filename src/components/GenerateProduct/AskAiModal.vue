<template>
  <div class="card w-[min(520px,calc(100vw-2rem))]">
    <h2 class="text-xl font-semibold tracking-[-0.01em] text-ink">
      {{ ideaData.product_name }}
    </h2>
    <p class="mt-1 text-sm text-ink-muted">
      Ask anything about this idea: pricing, competitors, marketing or risks.
    </p>

    <div class="mt-5 flex gap-2">
      <n-input
        v-model:value="userInput"
        placeholder="e.g. How should I price this at launch?"
        maxlength="500"
        @keyup.enter="handleSubmit"
      />
      <n-button
        type="primary"
        :loading="loading"
        :disabled="!userInput.trim()"
        @click="handleSubmit"
        >Ask</n-button
      >
    </div>

    <div v-if="aiResponse" class="mt-5">
      <div class="flex items-baseline justify-between gap-3">
        <div class="text-[15px] font-semibold text-ink">Answer</div>
        <div class="text-xs text-ink-subtle">Saved to this idea's message log</div>
      </div>
      <div class="mt-1 text-[13px] text-ink-muted">{{ lastQuestion }}</div>
      <n-scrollbar style="max-height: 240px" class="mt-2 rounded-xl bg-surface">
        <div class="p-4 text-sm leading-6 text-ink whitespace-pre-line">{{ aiResponse }}</div>
      </n-scrollbar>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { NInput, NButton, NScrollbar } from "naive-ui";
import axios, { errorMessage } from "@/utils/axios.js";
import { message } from "@/utils/notify";

const props = defineProps({
  ideaData: { type: Object, default: () => ({}) },
});

const userInput = ref("");
const lastQuestion = ref("");
const aiResponse = ref("");
const loading = ref(false);

const handleSubmit = async () => {
  const question = userInput.value.trim();
  if (!question || loading.value) return;
  loading.value = true;
  try {
    const response = await axios.post("/api/ask-ai", {
      userInput: question,
      ideaData: props.ideaData,
    });
    aiResponse.value = response.data.response;
    lastQuestion.value = question;
    userInput.value = "";
  } catch (error) {
    message.error(errorMessage(error));
  } finally {
    loading.value = false;
  }
};
</script>
