<template>
  <div class="mx-auto w-full max-w-[640px] py-10 md:py-14">
    <template v-if="!fullPromptResponse">
      <n-spin :show="loading" size="large">
        <template #description>
          <div class="text-center">
            <div class="text-sm font-medium text-ink">Generating your idea…</div>
            <div class="text-[13px] text-ink-muted">This usually takes a few seconds.</div>
          </div>
        </template>

        <h1
          class="text-[1.75rem] md:text-[2rem] font-semibold leading-tight tracking-[-0.02em] text-ink"
        >
          Generate a product idea
        </h1>
        <p class="mt-1 mb-8 text-[15px] text-ink-muted">
          Describe it in a sentence or two. innoBAT.ai fills in the rest.
        </p>

        <div class="flex items-start gap-4 py-1">
          <div>
            <div class="text-[15px] font-semibold text-ink">Use a brand profile</div>
            <div class="mt-1 text-[13px] leading-5 text-ink-muted">
              Tailor the idea to one of your brands and its existing products.
            </div>
          </div>
          <n-switch v-model:value="useBrandProfile" class="ms-auto mt-0.5" />
        </div>

        <n-collapse-transition :show="useBrandProfile">
          <div class="mt-3">
            <n-select
              v-model:value="selectedBrand"
              :options="brandOptions"
              placeholder="Choose a brand"
            />
            <div
              v-if="brandsLoaded && brandOptions.length === 0"
              class="mt-2 text-[13px] text-ink-muted"
            >
              You don't have any brands yet. Create one to get started.
            </div>
            <n-button secondary type="primary" size="small" class="mt-3" @click="showModal">
              + New brand
            </n-button>

            <n-collapse-transition :show="selectedBrand != null && hasBrand">
              <BrandProductsInfo
                :brand-products="brandProducts"
                @update-successful="getProducts"
              />
            </n-collapse-transition>
          </div>
        </n-collapse-transition>

        <div class="mt-6">
          <div class="text-[15px] font-semibold text-ink">What do you want to create?</div>
          <div class="mt-1 mb-2.5 text-[13px] leading-5 text-ink-muted">
            Keep it short: the problem, who it's for and any must-have features.
          </div>
          <n-input
            v-model:value="userPrompt"
            type="textarea"
            :autosize="{ minRows: 4, maxRows: 10 }"
            maxlength="1000"
            show-count
            placeholder="e.g. A reusable water bottle for hikers that tracks how much you drink"
          />
        </div>

        <div class="mt-6">
          <div class="text-[15px] font-semibold text-ink">Category</div>
          <div class="mt-1 mb-2.5 text-[13px] leading-5 text-ink-muted">
            Pick the category that fits your brand, or try a new one.
          </div>
          <n-select
            v-model:value="selectedProductCategory"
            :options="productTypeOptions"
            placeholder="Choose a category"
            clearable
          ></n-select>
        </div>

        <n-button
          type="primary"
          size="large"
          class="mt-8"
          block
          :loading="loading"
          :disabled="!canGenerate"
          @click="handleGenerateIdea"
          >Generate idea
        </n-button>
        <div v-if="!canGenerate" class="mt-2 text-center text-[13px] text-ink-muted">
          {{
            useBrandProfile
              ? "Choose a brand, add a description and pick a category to continue."
              : "Add a description and choose a category to continue."
          }}
        </div>
      </n-spin>
    </template>
    <template v-else>
      <FinalResponse :response="aiResponse" :imageUrl="pollinationUrl" @reset="reset" />
    </template>
  </div>

  <n-modal v-model:show="modalVisible">
    <CreateNewBrandModal
      @create-brand-success="handleCreateBrandSuccess"
      @cancel="modalVisible = false"
    />
  </n-modal>
</template>

<script setup>
import { ref, onMounted, watch, computed } from "vue";
import {
  NSelect,
  NButton,
  NModal,
  NInput,
  NSwitch,
  NCollapseTransition,
  NSpin,
} from "naive-ui";
import axios, { errorMessage } from "@/utils/axios.js";
import { message } from "@/utils/notify";
import CreateNewBrandModal from "./CreateNewBrandModal.vue";
import BrandProductsInfo from "./BrandProductsInfo.vue";
import FinalResponse from "./FinalResponse.vue";

const loading = ref(false);

const productTypeOptions = [
  { label: "Physical products", value: "physical products" },
  { label: "Digital products", value: "digital products" },
  { label: "Services", value: "services" },
  { label: "Food and beverage", value: "food and beverage" },
  { label: "Automotive", value: "automotive" },
  { label: "Home and garden", value: "home and garden" },
  { label: "Health and wellness", value: "health and wellness" },
  { label: "Pet products", value: "pet products" },
  { label: "Leisure and entertainment", value: "leisure and entertainment" },
  { label: "Sports", value: "sports" },
];

const emptyBrandProducts = () => ({
  brand: { brand_id: "", name: "", description: "" },
  products: [],
});

const brandOptions = ref([]);
const brandsLoaded = ref(false);

// User selection
const useBrandProfile = ref(false);
const selectedBrand = ref(null);
const selectedProductCategory = ref(null);
const userPrompt = ref("");
const brandProducts = ref(emptyBrandProducts());

const hasBrand = computed(() => !!brandProducts.value.brand?.brand_id);

const canGenerate = computed(() => {
  const basics = selectedProductCategory.value != null && !!userPrompt.value?.trim();
  return useBrandProfile.value ? basics && hasBrand.value : basics;
});

const pollinationUrl = computed(
  () => "https://image.pollinations.ai/prompt/" + encodeURIComponent(shortPromptResponse.value)
);

const modalVisible = ref(false);
const showModal = () => {
  modalVisible.value = true;
};

const getBrands = async () => {
  try {
    const response = await axios.get("/api/brands");
    brandOptions.value = response.data.data.map((brand) => ({
      value: brand.id,
      label: brand.name,
    }));
  } catch (err) {
    message.error(errorMessage(err));
  } finally {
    brandsLoaded.value = true;
  }
};

const getProducts = async () => {
  try {
    const response = await axios.get("/api/products", {
      params: { brand_id: selectedBrand.value },
    });
    brandProducts.value = response.data.data;
  } catch (err) {
    message.error(errorMessage(err));
  }
};

watch(selectedBrand, (newValue) => {
  if (newValue != null) getProducts();
});

watch(useBrandProfile, (newValue) => {
  if (!newValue) {
    brandProducts.value = emptyBrandProducts();
    selectedBrand.value = null;
  }
});

onMounted(getBrands);

async function handleCreateBrandSuccess(brandId) {
  modalVisible.value = false;
  await getBrands();
  if (brandId) {
    useBrandProfile.value = true;
    selectedBrand.value = brandId;
  }
}

const fullPromptResponse = ref("");
const shortPromptResponse = ref("");

const aiResponse = ref({
  description: "",
  estimatedCost: 0,
  estimatedSellingPrice: 0,
  estimatedUnitsSoldPerMonth: 0,
  productName: "",
  targetMarket: "",
  uniqueSellingPoint: "",
});

async function handleGenerateIdea() {
  if (loading.value || !canGenerate.value) return;
  loading.value = true;
  try {
    const response = await axios.post("/api/prompt", {
      useBrandProfile: useBrandProfile.value,
      selectedProductCategory: selectedProductCategory.value,
      userPrompt: userPrompt.value.trim(),
      brandProducts: brandProducts.value,
    });

    aiResponse.value = {
      description: response.data.description,
      estimatedCost: response.data.estimatedCost,
      estimatedSellingPrice: response.data.estimatedSellingPrice,
      estimatedUnitsSoldPerMonth: response.data.estimatedUnitsSoldPerMonth,
      productName: response.data.productName,
      targetMarket: response.data.targetMarket,
      uniqueSellingPoint: response.data.uniqueSellingPoint,
    };
    shortPromptResponse.value = response.data.shortResponse;
    fullPromptResponse.value = response.data.fullResponse;
    window.scrollTo({ top: 0 });
  } catch (error) {
    message.error(errorMessage(error));
  } finally {
    loading.value = false;
  }
}

// Back to the form, keeping the brief so it can be tweaked and run again.
function reset() {
  fullPromptResponse.value = "";
  shortPromptResponse.value = "";
  window.scrollTo({ top: 0 });
}
</script>
