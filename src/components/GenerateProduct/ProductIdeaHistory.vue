<template>
  <div class="py-10 md:py-14">
    <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div>
        <h1 class="text-[1.75rem] font-semibold tracking-[-0.02em] text-ink">Idea history</h1>
        <p class="mt-1 text-[15px] text-ink-muted">
          Expand a row for the full idea, or ask AI a follow-up question.
        </p>
      </div>
      <n-button type="primary" @click="router.push('/product-gen')">Generate an idea</n-button>
    </div>

    <n-data-table
      :columns="columns"
      :data="history"
      :loading="loading"
      :pagination="pagination"
      :scroll-x="1060"
      :bordered="false"
      class="rounded-xl border border-line overflow-hidden"
    >
      <template #empty>
        <div class="py-10 text-center">
          <div class="text-[15px] font-medium text-ink">No ideas yet</div>
          <div class="mt-1 text-sm text-ink-muted">
            Generate your first one and it will appear here.
          </div>
        </div>
      </template>
    </n-data-table>
  </div>

  <n-modal v-model:show="modalVisible">
    <AskAiModal :ideaData="selectedIdea" />
  </n-modal>

  <n-modal v-model:show="messageLogModalVisible">
    <MessageLogModal :messageLogs="messageLogs" :title="selectedIdea.product_name" />
  </n-modal>
</template>

<script setup>
import { ref, h, onMounted } from "vue";
import { useRouter } from "vue-router";
import { NButton, NDataTable, NModal } from "naive-ui";
import axios, { errorMessage } from "@/utils/axios.js";
import { message } from "@/utils/notify";
import { getCapitalizedCategory } from "@/helper/productCategory.js";
import AskAiModal from "./AskAiModal.vue";
import MessageLogModal from "./MessageLogModal.vue";
import { formatDate } from "@/helper/dateHelper.js";

const router = useRouter();
const modalVisible = ref(false);
const messageLogModalVisible = ref(false);
const loading = ref(true);

const money = (value) => `$${Number(value).toFixed(2)}`;

const detail = (label, value) =>
  h("div", null, [
    h("div", { class: "text-xs font-medium text-ink-muted" }, label),
    h("div", { class: "mt-0.5 text-sm leading-6 text-ink" }, value),
  ]);

const columns = [
  {
    type: "expand",
    expandable: (row) => row.product_name !== "",
    renderExpand: (row) =>
      h("div", { class: "py-2 px-1 grid gap-4 max-w-[720px]" }, [
        detail("Description", row.description),
        detail("Unique selling point", row.unique_selling_point),
        detail("Target market", row.target_market),
        detail("Created", formatDate(row.created_at)),
      ]),
  },
  {
    title: "Product",
    key: "product_name",
    width: 220,
    render: (row) => h("span", { class: "font-medium text-ink" }, row.product_name),
  },
  {
    title: "Category",
    key: "category",
    width: 160,
    render: (row) => getCapitalizedCategory(row.category),
  },
  { title: "Brand", key: "brand_name", width: 140 },
  {
    title: "Cost / unit",
    key: "estimated_cost",
    width: 110,
    align: "right",
    render: (row) => money(row.estimated_cost),
  },
  {
    title: "Price / unit",
    key: "estimated_selling_price",
    width: 110,
    align: "right",
    render: (row) => money(row.estimated_selling_price),
  },
  {
    title: "Units / month",
    key: "estimated_units_sold_per_month",
    width: 120,
    align: "right",
    render: (row) => Number(row.estimated_units_sold_per_month).toLocaleString(),
  },
  {
    title: "",
    key: "actions",
    width: 200,
    render: (row) =>
      h("div", { class: "flex justify-end gap-2" }, [
        h(
          NButton,
          { size: "small", secondary: true, type: "primary", onClick: () => openAskAi(row) },
          { default: () => "Ask AI" }
        ),
        h(
          NButton,
          { size: "small", onClick: () => showMessageLogs(row) },
          { default: () => "Message log" }
        ),
      ]),
  },
];

const selectedIdea = ref({});
function openAskAi(row) {
  selectedIdea.value = row;
  modalVisible.value = true;
}

const history = ref([]);
const pagination = ref({ pageSize: 10 });

const getHistory = async () => {
  loading.value = true;
  try {
    const response = await axios.get("/api/generated-product-ideas");
    history.value = response.data.map((item) => ({
      key: item.id,
      product_name: item.product_name,
      category: item.category,
      description: item.description,
      estimated_cost: item.estimated_cost,
      estimated_selling_price: item.estimated_selling_price,
      brand_name: item.brand_name || "-",
      unique_selling_point: item.unique_selling_point,
      estimated_units_sold_per_month: item.estimated_units_sold_per_month,
      target_market: item.target_market,
      created_at: item.created_at,
      generated_product_idea_id: item.id,
    }));
  } catch (err) {
    message.error(errorMessage(err));
  } finally {
    loading.value = false;
  }
};

const messageLogs = ref([]);
async function showMessageLogs(row) {
  selectedIdea.value = row;
  try {
    const response = await axios.get(
      `/api/generated-product-ideas/${row.generated_product_idea_id}/ai-message-logs`
    );
    messageLogs.value = response.data;
    messageLogModalVisible.value = true;
  } catch (err) {
    message.error(errorMessage(err));
  }
}

onMounted(getHistory);
</script>

<style>
.n-data-table-td {
  vertical-align: top;
}
.n-data-table-td--expand {
  vertical-align: middle !important;
}
</style>
