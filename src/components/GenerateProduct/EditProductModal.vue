<template>
  <div class="card w-[min(480px,calc(100vw-2rem))]">
    <h2 class="text-xl font-semibold tracking-[-0.01em] text-ink">Edit product</h2>

    <div class="mt-5 mb-1.5 text-[13px] font-medium text-ink">Name</div>
    <n-input v-model:value="input.name" placeholder="Product name" />

    <div class="mt-4 mb-1.5 text-[13px] font-medium text-ink">Description</div>
    <n-input
      v-model:value="input.description"
      type="textarea"
      :autosize="{ minRows: 3, maxRows: 6 }"
      placeholder="What it is and who it's for"
    />

    <div class="mt-6 flex justify-end gap-2">
      <n-button @click="emits('cancel')">Cancel</n-button>
      <n-button
        type="primary"
        :loading="loading"
        :disabled="!changed || !input.name.trim() || !input.description.trim()"
        @click="editProductDetail"
        >Save changes</n-button
      >
    </div>
  </div>
</template>

<script setup>
import { NInput, NButton } from "naive-ui";
import axios, { errorMessage } from "@/utils/axios.js";
import { message } from "@/utils/notify";
import { ref, watch, computed } from "vue";

const props = defineProps({
  productInfo: { type: Object, default: () => ({}) },
});
const emits = defineEmits(["update-successful", "cancel"]);

const input = ref({ name: "", description: "" });
const loading = ref(false);

watch(
  () => props.productInfo,
  (info) => {
    input.value = { name: info.name || "", description: info.description || "" };
  },
  { immediate: true }
);

const changed = computed(
  () =>
    input.value.name !== props.productInfo.name ||
    input.value.description !== props.productInfo.description
);

const editProductDetail = async () => {
  if (loading.value) return;
  loading.value = true;
  try {
    const response = await axios.put("/api/products/" + props.productInfo.id, input.value);
    if (response.data.success) {
      message.success("Product updated");
      emits("update-successful");
    }
  } catch (error) {
    message.error(errorMessage(error));
  } finally {
    loading.value = false;
  }
};
</script>
