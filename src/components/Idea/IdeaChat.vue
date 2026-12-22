<template>
  <section>
    <h2 class="text-xl font-semibold tracking-[-0.01em] text-ink">Ask AI</h2>
    <p class="mt-1 text-[15px] text-ink-muted">
      Answers use your latest numbers and remember this conversation.
    </p>

    <div class="card mt-5">
      <ol v-if="messages.length" class="grid gap-5">
        <li v-for="m in messages" :key="m.id">
          <div class="flex justify-end">
            <div class="max-w-[85%] rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-sm leading-6 text-white">
              {{ m.question }}
            </div>
          </div>
          <div class="mt-2 max-w-[92%] rounded-2xl rounded-bl-md bg-surface px-4 py-3 text-sm leading-6 text-ink whitespace-pre-line">
            {{ m.answer }}
          </div>
        </li>
      </ol>
      <div v-else class="text-sm text-ink-muted">
        No questions yet. Try one of these, or write your own.
      </div>

      <div v-if="pendingQuestion" class="mt-5">
        <div class="flex justify-end">
          <div class="max-w-[85%] rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-sm leading-6 text-white">
            {{ pendingQuestion }}
          </div>
        </div>
        <div class="mt-2 inline-flex items-center gap-2 rounded-2xl bg-surface px-4 py-3 text-sm text-ink-muted">
          <n-spin size="small" /> Thinking…
        </div>
      </div>

      <div class="mt-5 flex flex-wrap gap-2">
        <button
          v-for="s in suggestions"
          :key="s"
          class="rounded-full border border-line px-3 py-1.5 text-[13px] text-ink hover:border-accent hover:text-accent transition-colors disabled:opacity-50"
          :disabled="loading"
          @click="ask(s)"
        >
          {{ s }}
        </button>
      </div>

      <div class="mt-4 flex gap-2">
        <n-input
          v-model:value="input"
          placeholder="e.g. What if I sold it as a bundle with a refill pack?"
          maxlength="500"
          aria-label="Your question"
          @keyup.enter="ask(input)"
        />
        <n-button type="primary" :loading="loading" :disabled="!input.trim()" @click="ask(input)">
          Ask
        </n-button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref } from "vue";
import { NButton, NInput, NSpin } from "naive-ui";
import axios, { errorMessage } from "@/utils/axios.js";
import { message } from "@/utils/notify";

const props = defineProps({
  ideaId: { type: Number, required: true },
  initialMessages: { type: Array, default: () => [] },
  beforeAsk: { type: Function, default: async () => {} },
});

const messages = ref([...props.initialMessages]);
const input = ref("");
const loading = ref(false);
const pendingQuestion = ref("");

const suggestions = [
  "How could I lower the cost per unit?",
  "Is my price right for this market?",
  "Which test should I run first, and how?",
  "What would make this fail fastest?",
];

async function ask(text) {
  const question = text.trim();
  if (!question || loading.value) return;
  loading.value = true;
  pendingQuestion.value = question;
  input.value = "";
  try {
    await props.beforeAsk();
    const { data } = await axios.post("/api/ask-ai", {
      userInput: question,
      ideaData: { generated_product_idea_id: props.ideaId },
    });
    messages.value.push(data.message ?? { id: Date.now(), question, answer: data.response });
  } catch (err) {
    input.value = question;
    message.error(errorMessage(err));
  } finally {
    loading.value = false;
    pendingQuestion.value = "";
  }
}
</script>
