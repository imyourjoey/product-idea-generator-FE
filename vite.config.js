import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { cloudflare } from "@cloudflare/vite-plugin";
import { fileURLToPath } from "node:url";

/**
 * One app: Vite builds the Vue site, and the Cloudflare plugin runs the API Worker
 * (worker/index.ts) with a local D1 database during `npm run dev`.
 * @see https://developers.cloudflare.com/workers/vite-plugin/
 */
export default defineConfig({
  plugins: [vue(), cloudflare()],
  resolve: {
    alias: [
      {
        find: "@",
        replacement: fileURLToPath(new URL("./src", import.meta.url)),
      },
    ],
  },
});
