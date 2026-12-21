import { bindings, defineConfig } from "cf/config";

// The live D1 database (created once with `cf d1 create`). Local dev uses a separate,
// fixed ID so `npm run dev` never touches live data.
export const PROD_DB_ID = "3aa47934-dd0f-46f8-be95-6fd3f46ba78c";
const LOCAL_DB_ID = "00000000000040008000000000000001";

// One Worker serves the built Vue site as static assets and runs the API (worker/index.ts)
// for /api/*. Any other unknown path falls back to index.html so Vue Router can handle it.
export default defineConfig(({ mode }) => ({
  worker: {
    name: "innobat",
    compatibilityDate: "2026-12-01",
    entrypoint: "worker/index.ts",
    // Served at this subdomain; Cloudflare creates the DNS record and certificate on deploy.
    domains: ["innobat.joeylim.my"],
    observability: {
      enabled: true,
    },
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    env: {
      // D1 (SQLite) database. The db:* npm scripts pass these IDs to `cf d1`.
      DB: bindings.d1({ name: "innobat", id: mode === "development" ? LOCAL_DB_ID : PROD_DB_ID }),
      // Groq API key: in .dev.vars locally, and a Cloudflare secret in production.
      GROQ_API_KEY: bindings.secret(),
      GROQ_MODEL: bindings.text("llama-3.1-8b-instant"),
      DAILY_IDEA_LIMIT: bindings.text("20"),
      DAILY_QUESTION_LIMIT: bindings.text("50"),
      // Canned AI answers for testing without a Groq key. Only possible in local dev:
      // run `INNOBAT_AI_MOCK=1 npm run dev`. Always off in a production build.
      AI_MOCK: bindings.text(mode === "development" && process.env.INNOBAT_AI_MOCK === "1" ? "1" : "0"),
    },
  },
}));
