# Moving InnoBAT to Cloudflare

Goal: run the whole app (Vue site and API) as one Cloudflare Worker from this repo,
replacing the Laravel backend. Built and tested locally first; no deploy until approved.

## Shape

- `src/`: the existing Vue site, almost unchanged.
- `worker/`: a new Hono API in TypeScript, served at `/api/*` on the same address as the site.
- `migrations/`: the D1 (SQLite) schema.
- `cloudflare.config.ts`: one Worker that serves the built site as static assets (single-page app
  fallback) and runs the Worker first for `/api/*`.
- `npm run dev` runs both through Vite with Cloudflare's Vite plugin, with a local D1 database.
  This needs Vite 7 or later, so Vite and the Vue plugin are upgraded.

## API (same paths and response shapes as Laravel, so the Vue code keeps working)

| Route | Notes |
|---|---|
| `POST /api/register` | name, email, password, c_password. Duplicate email → 409. |
| `POST /api/login` | Returns `{ success, data: { token, name } }`. Wrong details → 401. |
| `POST /api/logout` | Revokes the current token. |
| `GET /api/brands` | The signed-in user's brands, newest first. |
| `POST /api/brands` | Brand plus optional products, in one batch. |
| `GET /api/products?brand_id=` | Brand and its products (only if the user owns the brand). |
| `PUT /api/products/:id` | Edit name and description (owner only). |
| `POST /api/prompt` | Generate an idea. **One Workers AI call returning JSON** instead of nine. |
| `POST /api/ask-ai` | Question about a saved idea (owner only); the answer is logged. |
| `GET /api/generated-product-ideas` | The user's idea history with brand names. |
| `GET /api/generated-product-ideas/:id/ai-message-logs` | Questions asked about one idea (owner only). |

Routes Laravel had but the site never calls are left out.

## Fixes over the Laravel version

- Every query is scoped to the signed-in user. Laravel let any signed-in user read or edit
  other users' brands, products and question logs by ID.
- Passwords: PBKDF2-SHA256 with a random salt (Web Crypto). Tokens: random 32 bytes; only
  their SHA-256 hash is stored. Tokens expire after 30 days.
- Daily limits per account: 20 ideas and 50 questions, so strangers can't drain the Workers AI allowance.
- The model's numbers are checked and cleaned (selling price is always above cost).
- The site signs you out and sends you to the login page if your token is no longer valid.
- The Pollinations image URL is URL-encoded, so descriptions with `?`, `#` or `/` no longer
  break the image.
- `fullResponse` becomes a plain-text summary. The site only checks that it exists (to switch
  to the results view) and never renders it, so it no longer needs to be HTML.

## Data

D1 tables: users, tokens, brands, products, generated_product_ideas, ai_message_logs.
Foreign keys cascade on delete like the Laravel schema. The demo account
(tester@gmail.com / password) is created by `npm run db:seed`. Existing data on the old
server is not migrated.

## Secrets and config

- `AI`: a Workers AI binding on the same Cloudflare account, so there is no API key to manage.
- `AI_MODEL`: plain config, default `@cf/google/gemma-4-26b-a4b-it`.
- `npm run dev:mock` (local only, sets `INNOBAT_AI_MOCK=1`): returns a canned idea and answer so the app can be tested without
  calling the model.

## Verification

1. Type-check and build.
2. Local run with mock AI: register, log in, create a brand with products, edit a product,
   generate an idea with and without the brand profile, view history, ask a question, view the
   question log, log out.
3. Security checks: a second account can't see or edit the first account's data; calls with
   no token or a revoked token get 401.
4. With Workers AI (runs on Cloudflare even in local dev): generate an idea and ask a question.

## Not in this step

Deploying, the `innobat.joeylim.my` domain, and updating the portfolio link.
