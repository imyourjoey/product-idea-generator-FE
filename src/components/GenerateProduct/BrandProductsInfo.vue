<template>
  <div class="mt-4 rounded-2xl border border-line bg-[#fafafa] p-5">
    <div class="text-xs font-medium uppercase tracking-wide text-ink-muted">Brand profile</div>
    <div class="mt-1 text-[17px] font-semibold text-ink">{{ brandProducts.brand.name }}</div>
    <div v-if="brandProducts.brand.description" class="mt-1 text-sm leading-6 text-ink-muted">
      {{ brandProducts.brand.description }}
    </div>

    <div
      v-for="product in brandProducts.products"
      :key="product.id"
      class="mt-3 rounded-xl border border-line bg-white p-4"
    >
      <div class="flex justify-between items-start gap-3">
        <div>
          <div class="text-[15px] font-semibold text-ink">{{ product.name }}</div>
          <div class="mt-0.5 text-[13px] leading-5 text-ink-muted">
            {{ product.description }}
          </div>
        </div>
        <n-button
          text
          size="small"
          aria-label="Edit product"
          class="shrink-0 text-ink-muted"
          @click="editProduct(product)"
        >
          <IconPen class="me-1" /> Edit
        </n-button>
      </div>
    </div>

    <div v-if="brandProducts.products.length === 0" class="mt-3 text-[13px] text-ink-muted">
      No products yet. Ideas will be based on the brand description.
    </div>
  </div>

  <n-modal v-model:show="modalVisible">
    <EditProductModal
      :productInfo="selectedProduct"
      @update-successful="handleUpdateSuccessful"
      @cancel="modalVisible = false"
    />
  </n-modal>
</template>

<script setup>
import { ref } from "vue";
import { NButton, NModal } from "naive-ui";
import IconPen from "../../svgicons/IconPen.vue";
import EditProductModal from "./EditProductModal.vue";

defineProps({
  brandProducts: { type: Object, default: () => ({ brand: {}, products: [] }) },
});
const emits = defineEmits(["update-successful"]);

const modalVisible = ref(false);
const selectedProduct = ref({});

const editProduct = (product) => {
  selectedProduct.value = product;
  modalVisible.value = true;
};

function handleUpdateSuccessful() {
  modalVisible.value = false;
  emits("update-successful");
}
</script>
