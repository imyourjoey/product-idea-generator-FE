<template>
  <h1
    class="text-[1.75rem] md:text-[2rem] font-semibold leading-tight tracking-[-0.02em] text-ink"
  >
    Your product idea
  </h1>
  <p class="mt-1 mb-6 text-[15px] text-ink-muted">
    Saved to your history. Open it there to ask AI follow-up questions.
  </p>

  <div class="card">
    <div class="mb-6">
      <div
        v-if="isLoadingImage"
        class="flex justify-center items-center aspect-[4/3] w-full rounded-xl bg-surface"
      >
        <n-spin size="large">
          <template #description>
            <div class="text-sm text-ink-muted">Creating a concept image…</div>
          </template>
        </n-spin>
      </div>
      <div
        v-else-if="imageFailed"
        class="flex justify-center items-center text-center aspect-[2/1] w-full rounded-xl bg-surface px-6 text-sm text-ink-muted"
      >
        We couldn't create an image this time. Your idea is still saved.
      </div>
      <img
        v-show="!isLoadingImage && !imageFailed"
        :src="imageUrl"
        :alt="'Concept image of ' + response.productName"
        class="w-full aspect-[4/3] object-cover rounded-xl"
        @load="isLoadingImage = false"
        @error="handleImageError"
      />
    </div>

    <h2 class="text-xl font-semibold tracking-[-0.01em] text-ink mb-5">
      {{ response.productName }}
    </h2>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
      <div v-for="stat in stats" :key="stat.label" class="rounded-xl bg-surface p-4">
        <div class="text-xs text-ink-muted">{{ stat.label }}</div>
        <div class="mt-1 text-[17px] font-semibold tabular-nums text-ink">
          {{ stat.value }}
        </div>
      </div>
    </div>

    <div v-for="field in fields" :key="field.label" class="mb-5 last:mb-0">
      <div class="text-[13px] font-medium text-ink-muted">{{ field.label }}</div>
      <div class="mt-0.5 text-[15px] leading-6 text-ink">{{ field.value }}</div>
    </div>
  </div>

  <div class="mt-6 flex flex-col sm:flex-row gap-3">
    <n-button type="primary" size="large" class="sm:flex-1" @click="emits('reset')">
      Generate another idea
    </n-button>
    <n-button size="large" class="sm:flex-1" @click="router.push('/history')">
      View in history
    </n-button>
  </div>
</template>

<script setup>
import { NButton, NSpin } from "naive-ui";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";

const emits = defineEmits(["reset"]);
const router = useRouter();

const props = defineProps({
  response: { type: Object, default: () => ({}) },
  imageUrl: { type: String, default: "" },
});

const stats = computed(() => [
  { label: "Estimated cost per unit", value: `$${props.response.estimatedCost}` },
  { label: "Suggested price per unit", value: `$${props.response.estimatedSellingPrice}` },
  {
    label: "Estimated sales per month",
    value: `${Number(props.response.estimatedUnitsSoldPerMonth).toLocaleString()} units`,
  },
]);

const fields = computed(() => [
  { label: "Description", value: props.response.description },
  { label: "Unique selling point", value: props.response.uniqueSellingPoint },
  { label: "Target market", value: props.response.targetMarket },
]);

const isLoadingImage = ref(true);
const imageFailed = ref(false);

function handleImageError() {
  isLoadingImage.value = false;
  imageFailed.value = true;
}
</script>
