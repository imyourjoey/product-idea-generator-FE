<template>
  <div class="py-10 md:py-14">
    <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div>
        <h1 class="text-[1.75rem] font-semibold tracking-[-0.02em] text-ink">Idea history</h1>
        <p class="mt-1 text-[15px] text-ink-muted">
          Open an idea to adjust its numbers, review its risks, track tests and ask AI.
        </p>
      </div>
      <n-button type="primary" @click="router.push('/product-gen')">Generate an idea</n-button>
    </div>

    <n-data-table
      :columns="columns"
      :data="history"
      :loading="loading"
      :pagination="pagination"
      :row-props="rowProps"
      :scroll-x="900"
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
</template>

<script setup>
import { ref, h, onMounted } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { NButton, NDataTable } from "naive-ui";
import axios, { errorMessage } from "@/utils/axios.js";
import { message } from "@/utils/notify";
import { getCapitalizedCategory } from "@/helper/productCategory.js";
import { formatDate } from "@/helper/dateHelper.js";

const router = useRouter();
const loading = ref(true);

const money = (value) => `$${Number(value).toFixed(2)}`;
const open = (row) => router.push(`/ideas/${row.id}`);

const columns = [
  {
    title: "Product",
    key: "product_name",
    width: 240,
    render: (row) =>
      h(
        RouterLink,
        { to: `/ideas/${row.id}`, class: "font-medium text-ink hover:text-accent", onClick: (e) => e.stopPropagation() },
        { default: () => row.product_name }
      ),
  },
  {
    title: "Category",
    key: "category",
    width: 150,
    render: (row) => getCapitalizedCategory(row.category),
  },
  { title: "Brand", key: "brand_name", width: 130 },
  {
    title: "Price",
    key: "price",
    width: 100,
    align: "right",
    render: (row) => money(row.price),
  },
  {
    title: "Margin",
    key: "margin_percent",
    width: 90,
    align: "right",
    render: (row) =>
      h(
        "span",
        { class: row.margin_percent <= 0 ? "text-red-700 font-medium" : "" },
        `${row.margin_percent}%`
      ),
  },
  {
    title: "Tests done",
    key: "tests",
    width: 110,
    align: "right",
    render: (row) =>
      row.total_steps
        ? `${row.done_steps} of ${row.total_steps}`
        : h("span", { class: "text-ink-subtle" }, "Not reviewed"),
  },
  {
    title: "Created",
    key: "created_at",
    width: 160,
    render: (row) => h("span", { class: "text-ink-muted" }, formatDate(row.created_at)),
  },
];

const rowProps = (row) => ({ class: "cursor-pointer", onClick: () => open(row) });

const history = ref([]);
const pagination = ref({ pageSize: 10 });

async function getHistory() {
  loading.value = true;
  try {
    const response = await axios.get("/api/generated-product-ideas");
    history.value = response.data.map((item) => ({ key: item.id, ...item }));
  } catch (err) {
    message.error(errorMessage(err));
  } finally {
    loading.value = false;
  }
}

onMounted(getHistory);
</script>
