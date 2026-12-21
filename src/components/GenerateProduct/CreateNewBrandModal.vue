<template>
  <div class="card w-[min(560px,calc(100vw-2rem))] max-h-[90vh] overflow-y-auto">
    <h2 class="text-xl font-semibold tracking-[-0.01em] text-ink">New brand</h2>
    <p class="mt-1 mb-5 text-sm text-ink-muted">
      Ideas generated with this brand will fit its style and range.
    </p>

    <n-form ref="formRef" :model="formModel" :rules="rules">
      <n-form-item label="Brand name" path="name">
        <n-input v-model:value="formModel.name" placeholder="e.g. Northpeak Outdoors" />
      </n-form-item>

      <n-form-item label="Description" path="description">
        <n-input
          type="textarea"
          v-model:value="formModel.description"
          placeholder="What the brand sells and who it's for"
          :autosize="{ minRows: 3, maxRows: 6 }"
        />
      </n-form-item>

      <div class="text-[15px] font-semibold text-ink">Products</div>
      <div class="mt-1 mb-3 text-[13px] leading-5 text-ink-muted">
        Optional: add your current products so new ideas fit your range.
      </div>

      <div
        v-for="(product, index) in formModel.products"
        :key="index"
        class="mb-3 rounded-xl border border-line p-4"
      >
        <div class="flex justify-between items-center mb-2">
          <div class="text-[15px] font-semibold text-ink">Product {{ index + 1 }}</div>
          <n-button
            quaternary
            size="small"
            aria-label="Remove product"
            @click="removeProduct(index)"
          >
            <IconTrash />
          </n-button>
        </div>

        <n-form-item label="Name" :show-feedback="false" class="mb-3">
          <n-input v-model:value="product.name" placeholder="Product name" />
        </n-form-item>

        <n-form-item label="Description" :show-feedback="false">
          <n-input
            type="textarea"
            v-model:value="product.description"
            placeholder="What it is and who it's for"
            :autosize="{ minRows: 2, maxRows: 4 }"
          />
        </n-form-item>
      </div>

      <n-button size="small" @click="addProduct">+ Add product</n-button>
    </n-form>

    <div class="mt-6 flex justify-end gap-2">
      <n-button size="large" @click="emits('cancel')">Cancel</n-button>
      <n-button type="primary" size="large" :loading="loading" @click="submitForm">
        Create brand
      </n-button>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import axios, { errorMessage } from "@/utils/axios.js";
import { message } from "@/utils/notify";
import { NForm, NFormItem, NInput, NButton } from "naive-ui";
import IconTrash from "../../svgicons/IconTrash.vue";

const emits = defineEmits(["create-brand-success", "cancel"]);

const formModel = ref({ name: "", description: "", products: [] });
const formRef = ref(null);
const loading = ref(false);

const rules = {
  name: { required: true, message: "Enter a brand name.", trigger: "blur" },
  description: { required: true, message: "Add a short description.", trigger: "blur" },
};

const addProduct = () => {
  formModel.value.products.push({ name: "", description: "" });
};

const removeProduct = (index) => {
  formModel.value.products.splice(index, 1);
};

const submitForm = () => {
  if (loading.value) return;
  const hasEmptyFields = formModel.value.products.some(
    (product) => !product.name?.trim() || !product.description?.trim()
  );
  if (hasEmptyFields) {
    message.warning("Fill in each product's name and description, or remove it.");
    return;
  }

  formRef.value.validate(async (errors) => {
    if (errors) return;
    loading.value = true;
    try {
      const response = await axios.post("/api/brands", formModel.value);
      message.success("Brand created");
      emits("create-brand-success", response.data.brand?.id);
      formModel.value = { name: "", description: "", products: [] };
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      loading.value = false;
    }
  }).catch(() => {});
};
</script>
