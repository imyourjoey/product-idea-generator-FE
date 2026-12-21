<template>
  <n-config-provider :theme-overrides="themeOverrides">
    <Navbar :key="currentRouteKey" />
    <main :class="containerClass" class="min-h-[calc(100vh-3.5rem-4.5rem)]">
      <router-view></router-view>
    </main>
    <footer class="border-t border-black/[0.06]">
      <div
        class="mx-auto max-w-[1200px] h-[4.5rem] px-5 md:px-8 flex items-center text-[13px] text-ink-subtle"
      >
        <span>
          © {{ year }} innoBAT.ai · Built by
          <a href="https://joeylim.my" target="_blank" rel="noopener" class="text-ink-muted hover:text-ink">Joey Lim</a>
        </span>
      </div>
    </footer>
  </n-config-provider>
</template>

<script setup>
import { NConfigProvider } from "naive-ui";
import { useRoute } from "vue-router";
import { computed } from "vue";
import Navbar from "@/components/Navbar/Index.vue";
import { themeOverrides } from "@/theme";

const route = useRoute();
const year = new Date().getFullYear();
const currentRouteKey = computed(() => route.path);
const containerClass = computed(() =>
  route.path === "/history" ? "container container--wide" : "container"
);
</script>

<style scoped>
.container {
  max-width: 1040px;
  margin: 0 auto;
  padding: 0 1.25rem;
}
.container--wide {
  max-width: 1200px;
}
@media (min-width: 768px) {
  .container {
    padding: 0 2rem;
  }
}
</style>
