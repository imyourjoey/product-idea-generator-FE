<template>
  <div class="py-8 md:py-12">
    <router-link to="/history" class="text-sm text-ink-muted hover:text-ink transition-colors">
      ← Idea history
    </router-link>

    <div v-if="loading" class="mt-6 grid gap-8 md:grid-cols-2">
      <n-skeleton class="aspect-[4/3] rounded-2xl" />
      <div>
        <n-skeleton text :repeat="2" />
        <n-skeleton text class="mt-4" :repeat="4" />
      </div>
    </div>

    <div v-else-if="notFound" class="mt-16 text-center">
      <div class="text-lg font-semibold text-ink">This idea doesn't exist</div>
      <p class="mt-1 text-ink-muted">It may have been removed, or the link is wrong.</p>
      <n-button class="mt-5" type="primary" @click="router.push('/history')">Back to history</n-button>
    </div>

    <template v-else-if="idea">
      <!-- Overview -->
      <section class="mt-5 grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start">
        <div class="rounded-2xl overflow-hidden bg-surface aspect-[4/3] flex items-center justify-center">
          <img
            v-if="imageUrl"
            :src="imageUrl"
            :alt="'Concept image of ' + idea.productName"
            class="w-full h-full object-cover"
          />
          <div v-else-if="imageStatus === 'error'" class="px-8 text-center text-sm text-ink-muted">
            We couldn't create a concept image.
            <button class="ml-1 text-accent hover:underline" @click="loadImage">Try again</button>
          </div>
          <n-spin v-else size="medium">
            <template #description>
              <span class="text-sm text-ink-muted">Creating a concept image…</span>
            </template>
          </n-spin>
        </div>

        <div>
          <div class="text-[13px] text-ink-muted">
            {{ categoryLabel }}<span v-if="idea.brandName !== '-'"> · {{ idea.brandName }}</span> ·
            {{ formatDate(idea.createdAt) }}
          </div>
          <h1
            class="mt-1 text-[1.75rem] md:text-[2rem] font-semibold leading-tight tracking-[-0.02em] text-ink"
          >
            {{ idea.productName }}
          </h1>
          <p class="mt-3 text-[15px] leading-7 text-ink">{{ idea.pitch }}</p>

          <dl class="mt-6 grid gap-4">
            <div>
              <dt class="text-[13px] font-medium text-ink-muted">Who it's for</dt>
              <dd class="mt-0.5 text-[15px] text-ink">{{ idea.targetMarket }}</dd>
            </div>
            <div>
              <dt class="text-[13px] font-medium text-ink-muted">What sets it apart</dt>
              <dd class="mt-0.5 text-[15px] leading-6 text-ink">{{ idea.uniqueSellingPoint }}</dd>
            </div>
            <div>
              <dt class="text-[13px] font-medium text-ink-muted">Versus what people buy today</dt>
              <dd v-if="review?.differentiator" class="mt-0.5 text-[15px] leading-6 text-ink">
                {{ review.differentiator }}
              </dd>
              <dd v-else-if="reviewStatus === 'loading'" class="mt-1.5">
                <n-skeleton text :repeat="2" />
              </dd>
              <dd v-else class="mt-0.5 text-[15px] text-ink-muted">Not available yet.</dd>
            </div>
          </dl>

          <nav class="mt-7 flex flex-wrap gap-2" aria-label="Sections">
            <a
              v-for="s in sections"
              :key="s.id"
              :href="'#' + s.id"
              class="rounded-full border border-line px-3.5 py-1.5 text-[13px] font-medium text-ink hover:bg-surface transition-colors"
              @click.prevent="scrollTo(s.id)"
              >{{ s.label }}</a
            >
          </nav>
        </div>
      </section>

      <IdeaEconomics
        id="numbers"
        class="mt-14 scroll-mt-20"
        :economics="economics"
        :original="originalEconomics"
        :search-keywords="idea.searchKeywords"
        :save-status="saveStatus"
        @change="onEconomicsChange"
      />

      <IdeaReview
        id="risks"
        class="mt-14 scroll-mt-20"
        :review="review"
        :status="reviewStatus"
        :outdated="reviewOutdated"
        @retry="loadReview"
        @refresh="refreshReview"
      />

      <IdeaTestPlan
        id="test-plan"
        class="mt-14 scroll-mt-20"
        :review="review"
        :status="reviewStatus"
        :done-steps="doneSteps"
        @toggle="toggleStep"
      />

      <IdeaChat
        id="ask"
        class="mt-14 scroll-mt-20"
        :idea-id="idea.id"
        :initial-messages="idea.messages"
        :before-ask="flushSave"
      />
    </template>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { NButton, NSkeleton, NSpin } from "naive-ui";
import axios, { errorMessage } from "@/utils/axios.js";
import { message } from "@/utils/notify";
import { formatDate } from "@/helper/dateHelper.js";
import { getCapitalizedCategory } from "@/helper/productCategory.js";
import IdeaEconomics from "./IdeaEconomics.vue";
import IdeaReview from "./IdeaReview.vue";
import IdeaTestPlan from "./IdeaTestPlan.vue";
import IdeaChat from "./IdeaChat.vue";

const route = useRoute();
const router = useRouter();

const sections = [
  { id: "numbers", label: "The numbers" },
  { id: "risks", label: "Why it could fail" },
  { id: "test-plan", label: "Test plan" },
  { id: "ask", label: "Ask AI" },
];

const loading = ref(true);
const notFound = ref(false);
const idea = ref(null);
const economics = ref(null);
const originalEconomics = ref(null);
const review = ref(null);
const reviewStatus = ref("idle");
const doneSteps = ref([]);
const imageUrl = ref(null);
const imageStatus = ref("idle");

const categoryLabel = computed(() => getCapitalizedCategory(idea.value?.category ?? ""));

const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

async function load() {
  loading.value = true;
  try {
    const { data } = await axios.get(`/api/generated-product-ideas/${route.params.id}`);
    idea.value = data;
    economics.value = data.economics;
    originalEconomics.value = JSON.parse(JSON.stringify(data.economics));
    review.value = data.review;
    reviewStatus.value = data.review ? "ready" : "idle";
    doneSteps.value = data.doneSteps;
    imageUrl.value = data.imageUrl;
    document.title = `${data.productName} · innoBAT.ai`;
  } catch (err) {
    if (err?.response?.status === 404) notFound.value = true;
    else message.error(errorMessage(err));
  } finally {
    loading.value = false;
  }
  // The image and the review are slower AI calls, so they load after the page shows.
  if (idea.value && !imageUrl.value) loadImage();
  if (idea.value && !review.value) loadReview();
}

async function loadImage() {
  imageStatus.value = "loading";
  try {
    const { data } = await axios.post(`/api/generated-product-ideas/${idea.value.id}/image`);
    imageUrl.value = data.imageUrl;
    imageStatus.value = "ready";
  } catch {
    imageStatus.value = "error";
  }
}

const reviewOutdated = computed(
  () => !!review.value?.basedOn && review.value.basedOn !== JSON.stringify(economics.value)
);

async function refreshReview() {
  await flushSave();
  loadReview(true);
}

async function loadReview(refresh = false) {
  reviewStatus.value = "loading";
  try {
    const { data } = await axios.post(
      `/api/generated-product-ideas/${idea.value.id}/review`,
      null,
      refresh ? { params: { refresh: 1 } } : undefined
    );
    review.value = data.review;
    if (data.doneSteps) doneSteps.value = data.doneSteps;
    reviewStatus.value = "ready";
  } catch (err) {
    reviewStatus.value = "error";
    message.error(errorMessage(err));
  }
}

// ---------- saving calculator edits (debounced) ----------

const saveStatus = ref("saved");
let saveTimer = null;
let savePromise = Promise.resolve();

function onEconomicsChange(next) {
  economics.value = next;
  saveStatus.value = "pending";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 700);
}

function save() {
  saveTimer = null;
  saveStatus.value = "saving";
  savePromise = axios
    .put(`/api/generated-product-ideas/${idea.value.id}/economics`, { economics: economics.value })
    .then(() => {
      if (!saveTimer) saveStatus.value = "saved";
    })
    .catch((err) => {
      saveStatus.value = "error";
      message.error(errorMessage(err));
    });
  return savePromise;
}

/** Ask AI calls this first, so answers always use the latest numbers. */
async function flushSave() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    await save();
  } else {
    await savePromise;
  }
}

async function toggleStep(index) {
  const previous = doneSteps.value;
  const next = previous.includes(index) ? previous.filter((i) => i !== index) : [...previous, index].sort();
  doneSteps.value = next;
  try {
    await axios.put(`/api/generated-product-ideas/${idea.value.id}/progress`, { doneSteps: next });
  } catch (err) {
    doneSteps.value = previous;
    message.error(errorMessage(err));
  }
}

onMounted(load);
watch(
  () => route.params.id,
  (id, old) => {
    if (id && id !== old) load();
  }
);
onBeforeUnmount(() => {
  if (saveTimer) {
    clearTimeout(saveTimer);
    save();
  }
});
</script>
