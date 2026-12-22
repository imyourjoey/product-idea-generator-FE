<template>
  <header
    class="sticky top-0 z-50 h-14 bg-white/80 backdrop-blur-xl backdrop-saturate-150 border-b border-black/[0.06]"
  >
    <div class="mx-auto h-full max-w-[1200px] px-4 md:px-8 flex items-center justify-between">
      <router-link
        :to="userName ? '/product-gen' : '/'"
        class="flex items-center gap-2 select-none"
        aria-label="innoBAT.ai home"
      >
        <img :src="logo" alt="" width="38" height="28" class="h-7 w-auto" />
        <span class="text-[17px] font-semibold tracking-[-0.02em] text-ink">
          innoBAT<span class="text-accent">.ai</span>
        </span>
      </router-link>

      <nav class="flex items-center gap-1 sm:gap-2">
        <template v-if="userName">
          <router-link
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="px-2.5 sm:px-3 py-1.5 rounded-lg text-[13px] sm:text-sm transition-colors"
            :class="
              (route.path === link.to || (link.to === '/history' && route.path.startsWith('/ideas/')))
                ? 'text-ink font-medium bg-black/[0.05]'
                : 'text-ink-muted hover:text-ink'
            "
            >{{ link.label }}</router-link
          >

          <div class="mx-1 sm:mx-2 h-5 w-px bg-black/10"></div>

          <n-dropdown
            trigger="click"
            placement="bottom-end"
            :options="accountOptions"
            :show-arrow="false"
            @select="onAccountSelect"
          >
            <button
              class="flex items-center gap-2 rounded-full py-1 pl-1 md:pr-2.5 hover:bg-black/[0.04] transition-colors"
              :aria-label="`Account menu for ${userName}`"
            >
              <span
                class="flex h-7 w-7 items-center justify-center rounded-full bg-accent-soft text-[12px] font-semibold text-accent"
                >{{ initials }}</span
              >
              <span class="hidden md:inline text-sm font-medium text-ink max-w-[140px] truncate">{{
                userName
              }}</span>
              <IconChevronDown class="hidden md:inline h-3.5 w-3.5 text-ink-subtle" />
            </button>
          </n-dropdown>
        </template>

        <template v-else>
          <router-link
            v-if="route.path !== '/login'"
            to="/login"
            class="px-3 py-1.5 text-sm text-ink-muted hover:text-ink transition-colors"
            >Sign in</router-link
          >
          <router-link
            v-if="route.path !== '/register'"
            to="/register"
            class="h-8 inline-flex items-center rounded-full bg-ink px-4 text-[13px] font-medium text-white hover:bg-black transition-colors"
            >Create account</router-link
          >
        </template>
      </nav>
    </div>
  </header>
</template>

<script setup>
import { ref, computed, h, onMounted } from "vue";
import { useRoute } from "vue-router";
import { NDropdown } from "naive-ui";
import logo from "@/assets/icons/innobat-removebg-logo.png";
import useNavigateTo from "../../utils/router";
import axios from "@/utils/axios.js";
import { message } from "@/utils/notify";
import IconChevronDown from "@/svgicons/IconChevronDown.vue";

const navigateTo = useNavigateTo();
const route = useRoute();

const links = [
  { to: "/product-gen", label: "Generate" },
  { to: "/history", label: "History" },
];

const userName = ref(null);
const userEmail = ref(null);

onMounted(() => {
  userName.value = localStorage.getItem("name");
  userEmail.value = localStorage.getItem("email");
});

const initials = computed(() =>
  (userName.value || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
);

const accountOptions = computed(() => [
  {
    key: "header",
    type: "render",
    render: () =>
      h("div", { class: "px-3 pt-2 pb-2.5 min-w-[200px]" }, [
        h("div", { class: "text-[11px] uppercase tracking-wide text-ink-subtle" }, "Signed in as"),
        h("div", { class: "mt-0.5 text-sm font-semibold text-ink" }, userName.value),
        userEmail.value
          ? h("div", { class: "text-[13px] text-ink-muted truncate max-w-[220px]" }, userEmail.value)
          : null,
      ]),
  },
  { type: "divider", key: "d1" },
  { label: "Sign out", key: "logout" },
]);

const onAccountSelect = (key) => {
  if (key === "logout") logout();
};

const logout = async () => {
  try {
    await axios.post("/api/logout");
  } catch {
    // Signing out locally is enough if the server call fails.
  } finally {
    ["token", "name", "email"].forEach((k) => localStorage.removeItem(k));
    userName.value = null;
    message.success("You've signed out.");
    navigateTo("/");
  }
};
</script>
