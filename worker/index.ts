// InnoBAT API. Replaces the Laravel backend with the same paths and response shapes the
// Vue site already uses. Every query is scoped to the signed-in user.
import { Hono, type Context } from "hono";
import { DUMMY_HASH, authenticate, hashPassword, issueToken, verifyPassword, type AuthUser } from "./auth";
import { AiError, askAboutIdea, generateIdea, generateImage, reviewIdea, type IdeaForReview, type Review } from "./ai";
import { compute, legacyEconomics, sanitizeEconomics, type Economics } from "./economics";

type AppEnv = { Bindings: Env; Variables: { user: AuthUser } };
type Ctx = Context<AppEnv>;

const app = new Hono<AppEnv>();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DAY_MS = 24 * 60 * 60 * 1000;

// ---------- helpers ----------

async function body(c: Ctx): Promise<Record<string, unknown>> {
  try {
    const data = await c.req.json();
    return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function str(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  return v && v.length <= max ? v : null;
}

function optionalStr(value: unknown, max: number): string | null {
  if (value === null || value === undefined || value === "") return null;
  return typeof value === "string" ? value.trim().slice(0, max) || null : null;
}

function id(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

const fail = (c: Ctx, message: string, status: 400 | 401 | 404 | 409 | 422 | 429 | 500 | 502) =>
  c.json({ success: false, message }, status);

const since24h = () => new Date(Date.now() - DAY_MS).toISOString();

const limit = (env: Env, key: "DAILY_IDEA_LIMIT" | "DAILY_QUESTION_LIMIT", fallback: number) =>
  Number(env[key]) > 0 ? Number(env[key]) : fallback;

// ---------- errors ----------

app.onError((err, c) => {
  if (err instanceof AiError) return c.json({ success: false, message: err.message }, 502);
  console.error(err);
  return c.json({ success: false, message: "Something went wrong. Please try again." }, 500);
});

// ---------- auth (public) ----------

app.post("/api/register", async (c) => {
  const b = await body(c);
  const name = str(b.name, 100);
  const email = str(b.email, 254)?.toLowerCase() ?? null;
  const password = typeof b.password === "string" ? b.password : "";
  if (!name) return fail(c, "Please enter your name.", 422);
  if (!email || !EMAIL_RE.test(email)) return fail(c, "Please enter a valid email address.", 422);
  if (password.length < 8 || password.length > 200) return fail(c, "Password must be at least 8 characters.", 422);
  if (b.c_password !== password) return fail(c, "The passwords don't match.", 422);

  const existing = await c.env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  if (existing) return fail(c, "Email has already been used, Please try again!", 409);

  const user = await c.env.DB.prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?) RETURNING id")
    .bind(name, email, await hashPassword(password))
    .first<{ id: number }>();
  const token = await issueToken(c.env.DB, user!.id);
  return c.json({ success: true, data: { token, name }, message: "User register successfully." });
});

app.post("/api/login", async (c) => {
  const b = await body(c);
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  const password = typeof b.password === "string" ? b.password : "";
  const user = await c.env.DB.prepare("SELECT id, name, password_hash FROM users WHERE email = ?")
    .bind(email)
    .first<{ id: number; name: string; password_hash: string }>();
  // Always run the hash check so a wrong email takes as long as a wrong password.
  const ok = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) return fail(c, "Unauthorised.", 401);
  const token = await issueToken(c.env.DB, user.id);
  return c.json({ success: true, data: { token, name: user.name }, message: "User login successfully." });
});

// Concept images. Public so <img> tags can load them; the key is a random UUID per image.
app.get("/api/images/:key", async (c) => {
  const image = await c.env.DB.prepare("SELECT content_type, data FROM idea_images WHERE public_key = ?")
    .bind(c.req.param("key"))
    .first<{ content_type: string; data: ArrayBuffer | number[] }>();
  if (!image) return fail(c, "Not found.", 404);
  return new Response(new Uint8Array(image.data), {
    headers: { "Content-Type": image.content_type, "Cache-Control": "public, max-age=31536000, immutable" },
  });
});

// ---------- everything below needs a valid token ----------

app.use("/api/*", async (c, next) => {
  const user = await authenticate(c.env.DB, c.req.header("Authorization"));
  if (!user) return c.json({ status: false, message: "Unauthenticated. Please login first" }, 401);
  c.set("user", user);
  await next();
});

app.post("/api/logout", async (c) => {
  await c.env.DB.prepare("DELETE FROM tokens WHERE token_hash = ?").bind(c.var.user.tokenHash).run();
  return c.json({ success: true, data: [], message: "User logged out successfully." });
});

// ---------- brands and products ----------

app.get("/api/brands", async (c) => {
  const { results } = await c.env.DB.prepare(
    "SELECT id, name FROM brands WHERE user_id = ? ORDER BY created_at DESC, id DESC",
  )
    .bind(c.var.user.id)
    .all<{ id: number; name: string }>();
  return c.json({ status: "success", message: "Brands retrieved successfully.", data: results });
});

app.post("/api/brands", async (c) => {
  const b = await body(c);
  const name = str(b.name, 255);
  if (!name) return fail(c, "Please enter a brand name.", 422);
  const description = optionalStr(b.description, 2000);
  const rawProducts = Array.isArray(b.products) ? b.products : [];
  if (rawProducts.length > 50) return fail(c, "A brand can have at most 50 products.", 422);
  const products: { name: string; description: string | null }[] = [];
  for (const p of rawProducts) {
    const pName = str((p as Record<string, unknown>)?.name, 255);
    if (!pName) return fail(c, "Every product needs a name.", 422);
    products.push({ name: pName, description: optionalStr((p as Record<string, unknown>)?.description, 2000) });
  }

  const brand = await c.env.DB.prepare(
    "INSERT INTO brands (user_id, name, description) VALUES (?, ?, ?) RETURNING id, name, description, user_id, created_at, updated_at",
  )
    .bind(c.var.user.id, name, description)
    .first<{ id: number }>();
  if (products.length) {
    try {
      await c.env.DB.batch(
        products.map((p) =>
          c.env.DB.prepare("INSERT INTO products (brand_id, name, description) VALUES (?, ?, ?)").bind(
            brand!.id,
            p.name,
            p.description,
          ),
        ),
      );
    } catch (err) {
      // Don't leave a half-created brand behind.
      await c.env.DB.prepare("DELETE FROM brands WHERE id = ?").bind(brand!.id).run();
      throw err;
    }
  }
  return c.json({ status: "success", message: "Brand created successfully.", brand }, 201);
});

app.get("/api/products", async (c) => {
  const userId = c.var.user.id;
  const brandIdParam = c.req.query("brand_id");
  if (brandIdParam) {
    const brandId = id(brandIdParam);
    const brand = brandId
      ? await c.env.DB.prepare("SELECT id, name, description FROM brands WHERE id = ? AND user_id = ?")
          .bind(brandId, userId)
          .first<{ id: number; name: string; description: string | null }>()
      : null;
    if (!brand) return fail(c, "Brand not found.", 404);
    const { results } = await c.env.DB.prepare(
      "SELECT id, name, description FROM products WHERE brand_id = ? ORDER BY id",
    )
      .bind(brand.id)
      .all();
    return c.json({
      success: true,
      data: { brand: { brand_id: brand.id, name: brand.name, description: brand.description }, products: results },
      message: "Products retrieved successfully.",
    });
  }
  const { results } = await c.env.DB.prepare(
    `SELECT products.id, products.name, products.description FROM products
     JOIN brands ON brands.id = products.brand_id WHERE brands.user_id = ? ORDER BY products.id`,
  )
    .bind(userId)
    .all();
  return c.json({ success: true, data: { products: results }, message: "All products retrieved successfully." });
});

app.put("/api/products/:id", async (c) => {
  const productId = id(c.req.param("id"));
  const b = await body(c);
  const name = str(b.name, 255);
  const description = str(b.description, 2000);
  if (!name || !description) return fail(c, "Please fill in the product name and description.", 422);
  const updated = productId
    ? await c.env.DB.prepare(
        `UPDATE products SET name = ?, description = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ? AND brand_id IN (SELECT id FROM brands WHERE user_id = ?)
         RETURNING id, name, description`,
      )
        .bind(name, description, productId, c.var.user.id)
        .first()
    : null;
  if (!updated) return fail(c, "Product not found.", 404);
  return c.json({ success: true, data: updated, message: "Product updated successfully." });
});

// ---------- AI ----------

type IdeaDbRow = {
  id: number;
  user_id: number;
  brand_id: number | null;
  product_name: string;
  category: string;
  description: string;
  unique_selling_point: string;
  target_market: string;
  estimated_cost: number;
  estimated_selling_price: number;
  estimated_units_sold_per_month: number;
  image_prompt: string | null;
  search_keywords: string | null;
  economics: string | null;
  review: string | null;
  done_steps: string;
  created_at: string;
  brand_name: string;
  image_key: string | null;
};

const IDEA_SELECT = `SELECT ideas.*, COALESCE(brands.name, '-') AS brand_name, idea_images.public_key AS image_key
  FROM generated_product_ideas AS ideas
  LEFT JOIN brands ON brands.id = ideas.brand_id
  LEFT JOIN idea_images ON idea_images.idea_id = ideas.id`;

function parseJson<T>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function economicsOf(row: IdeaDbRow): Economics {
  return (
    sanitizeEconomics(parseJson(row.economics)) ?? legacyEconomics(row.estimated_cost, row.estimated_selling_price)
  );
}

function forReview(row: IdeaDbRow): IdeaForReview {
  return { ...row, economics: economicsOf(row) };
}

async function ownedIdea(c: Ctx): Promise<IdeaDbRow | null> {
  const ideaId = id(c.req.param("id"));
  return ideaId
    ? await c.env.DB.prepare(`${IDEA_SELECT} WHERE ideas.id = ? AND ideas.user_id = ?`)
        .bind(ideaId, c.var.user.id)
        .first<IdeaDbRow>()
    : null;
}

/** The single numbers kept on the row, so History can sort and show them without parsing JSON. */
function summaryNumbers(e: Economics) {
  const r = compute(e);
  return [r.unitCost, e.price, r.unitsPerMonth] as const;
}

app.post("/api/prompt", async (c) => {
  const userId = c.var.user.id;
  const b = await body(c);
  const category = str(b.selectedProductCategory, 100);
  const userPrompt = str(b.userPrompt, 1000);
  if (!category) return fail(c, "Please choose a product category.", 422);
  if (!userPrompt) return fail(c, "Please describe the product you want (up to 1,000 characters).", 422);

  // Brand details come from the database, not the request, so users can only use their own brands.
  let brand: { id: number; name: string; description: string | null } | null = null;
  let products: { name: string; description: string | null }[] = [];
  if (b.useBrandProfile === true) {
    const brandId = id((b.brandProducts as { brand?: { brand_id?: unknown } } | undefined)?.brand?.brand_id);
    brand = brandId
      ? await c.env.DB.prepare("SELECT id, name, description FROM brands WHERE id = ? AND user_id = ?")
          .bind(brandId, userId)
          .first()
      : null;
    if (!brand) return fail(c, "Please choose one of your brands.", 422);
    products = (
      await c.env.DB.prepare("SELECT name, description FROM products WHERE brand_id = ? ORDER BY id LIMIT 50")
        .bind(brand.id)
        .all<{ name: string; description: string | null }>()
    ).results;
  }

  const max = limit(c.env, "DAILY_IDEA_LIMIT", 20);
  const used = await c.env.DB.prepare(
    "SELECT COUNT(*) AS n FROM generated_product_ideas WHERE user_id = ? AND created_at > ?",
  )
    .bind(userId, since24h())
    .first<number>("n");
  if ((used ?? 0) >= max) return fail(c, `You've reached the limit of ${max} ideas a day. Please try again tomorrow.`, 429);

  const idea = await generateIdea(c.env, { category, userPrompt, brand, products });
  const saved = await c.env.DB.prepare(
    `INSERT INTO generated_product_ideas (user_id, brand_id, product_name, category, description,
       unique_selling_point, target_market, estimated_cost, estimated_selling_price,
       estimated_units_sold_per_month, image_prompt, search_keywords, economics)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
  )
    .bind(
      userId,
      brand?.id ?? null,
      idea.productName,
      category,
      idea.pitch,
      idea.uniqueSellingPoint,
      idea.targetMarket,
      ...summaryNumbers(idea.economics),
      idea.imagePrompt,
      idea.searchKeywords,
      JSON.stringify(idea.economics),
    )
    .first<{ id: number }>();

  return c.json({ id: saved!.id, productName: idea.productName });
});

// One idea with everything the detail page needs.
app.get("/api/generated-product-ideas/:id", async (c) => {
  const row = await ownedIdea(c);
  if (!row) return fail(c, "Idea not found.", 404);
  const { results: messages } = await c.env.DB.prepare(
    "SELECT id, question, answer, created_at FROM ai_message_logs WHERE generated_product_idea_id = ? ORDER BY created_at, id",
  )
    .bind(row.id)
    .all();
  return c.json({
    id: row.id,
    productName: row.product_name,
    category: row.category,
    brandName: row.brand_name,
    pitch: row.description,
    targetMarket: row.target_market,
    uniqueSellingPoint: row.unique_selling_point,
    searchKeywords: row.search_keywords || row.product_name,
    hasImagePrompt: !!row.image_prompt,
    imageUrl: row.image_key ? `/api/images/${row.image_key}` : null,
    economics: economicsOf(row),
    review: parseJson<Review>(row.review),
    doneSteps: parseJson<number[]>(row.done_steps) ?? [],
    messages,
    createdAt: row.created_at,
  });
});

// Saves the user's edits to the calculator.
app.put("/api/generated-product-ideas/:id/economics", async (c) => {
  const row = await ownedIdea(c);
  if (!row) return fail(c, "Idea not found.", 404);
  const economics = sanitizeEconomics((await body(c)).economics);
  if (!economics) return fail(c, "Some of the numbers aren't valid. Please check them and try again.", 422);
  await c.env.DB.prepare(
    `UPDATE generated_product_ideas SET economics = ?, estimated_cost = ?, estimated_selling_price = ?,
       estimated_units_sold_per_month = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`,
  )
    .bind(JSON.stringify(economics), ...summaryNumbers(economics), row.id)
    .run();
  return c.json({ success: true, results: compute(economics) });
});

// The second AI call: risks, stop signals, scorecard and test plan. Runs once per idea.
app.post("/api/generated-product-ideas/:id/review", async (c) => {
  const row = await ownedIdea(c);
  if (!row) return fail(c, "Idea not found.", 404);
  const existing = parseJson<Review>(row.review);
  const idea = forReview(row);
  const basedOn = JSON.stringify(idea.economics);
  // A review is only redone when asked, and only if the numbers changed since the last one.
  if (existing && (c.req.query("refresh") !== "1" || existing.basedOn === basedOn)) {
    return c.json({ review: existing, doneSteps: parseJson<number[]>(row.done_steps) ?? [] });
  }
  const review = { ...(await reviewIdea(c.env, idea)), basedOn };
  // A new review brings a new test plan, so progress starts again.
  await c.env.DB.prepare("UPDATE generated_product_ideas SET review = ?, done_steps = '[]' WHERE id = ?")
    .bind(JSON.stringify(review), row.id)
    .run();
  return c.json({ review, doneSteps: [] });
});

app.put("/api/generated-product-ideas/:id/progress", async (c) => {
  const row = await ownedIdea(c);
  if (!row) return fail(c, "Idea not found.", 404);
  const raw = (await body(c)).doneSteps;
  const doneSteps = Array.isArray(raw)
    ? [...new Set(raw.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 10))].sort()
    : null;
  if (!doneSteps) return fail(c, "Invalid progress.", 422);
  await c.env.DB.prepare("UPDATE generated_product_ideas SET done_steps = ? WHERE id = ?")
    .bind(JSON.stringify(doneSteps), row.id)
    .run();
  return c.json({ doneSteps });
});

// Creates the concept image once, then serves it from the database.
app.post("/api/generated-product-ideas/:id/image", async (c) => {
  const row = await ownedIdea(c);
  if (!row) return fail(c, "Idea not found.", 404);
  if (row.image_key) return c.json({ imageUrl: `/api/images/${row.image_key}` });
  const image = await generateImage(c.env, row.image_prompt || `${row.product_name}, ${row.target_market}`);
  const key = crypto.randomUUID();
  await c.env.DB.prepare(
    "INSERT OR IGNORE INTO idea_images (idea_id, public_key, content_type, data) VALUES (?, ?, 'image/jpeg', ?)",
  )
    .bind(row.id, key, image)
    .run();
  // If two requests raced, keep whichever image was saved first.
  const saved = await c.env.DB.prepare("SELECT public_key FROM idea_images WHERE idea_id = ?")
    .bind(row.id)
    .first<string>("public_key");
  return c.json({ imageUrl: `/api/images/${saved ?? key}` });
});

app.post("/api/ask-ai", async (c) => {
  const userId = c.var.user.id;
  const b = await body(c);
  const question = str(b.userInput, 500);
  if (!question) return fail(c, "Please type a question (up to 500 characters).", 422);
  const ideaId = id((b.ideaData as { generated_product_idea_id?: unknown } | undefined)?.generated_product_idea_id);
  const idea = ideaId
    ? await c.env.DB.prepare(`${IDEA_SELECT} WHERE ideas.id = ? AND ideas.user_id = ?`)
        .bind(ideaId, userId)
        .first<IdeaDbRow>()
    : null;
  if (!idea) return fail(c, "Idea not found.", 404);

  const max = limit(c.env, "DAILY_QUESTION_LIMIT", 50);
  const used = await c.env.DB.prepare(
    `SELECT COUNT(*) AS n FROM ai_message_logs JOIN generated_product_ideas AS ideas
       ON ideas.id = ai_message_logs.generated_product_idea_id
     WHERE ideas.user_id = ? AND ai_message_logs.created_at > ?`,
  )
    .bind(userId, since24h())
    .first<number>("n");
  if ((used ?? 0) >= max) return fail(c, `You've reached the limit of ${max} questions a day. Please try again tomorrow.`, 429);

  const { results: recent } = await c.env.DB.prepare(
    "SELECT question, answer FROM ai_message_logs WHERE generated_product_idea_id = ? ORDER BY created_at DESC, id DESC LIMIT 6",
  )
    .bind(idea.id)
    .all<{ question: string; answer: string }>();
  const answer = await askAboutIdea(c.env, forReview(idea), parseJson<Review>(idea.review), recent.reverse(), question);
  const log = await c.env.DB.prepare(
    "INSERT INTO ai_message_logs (generated_product_idea_id, question, answer) VALUES (?, ?, ?) RETURNING id, question, answer, created_at",
  )
    .bind(idea.id, question, answer)
    .first();
  return c.json({ response: answer, message: log });
});

// ---------- history ----------

app.get("/api/generated-product-ideas", async (c) => {
  const { results } = await c.env.DB.prepare(
    `${IDEA_SELECT} WHERE ideas.user_id = ? ORDER BY ideas.created_at DESC, ideas.id DESC`,
  )
    .bind(c.var.user.id)
    .all<IdeaDbRow>();
  return c.json(
    results.map((row) => {
      const e = economicsOf(row);
      const r = compute(e);
      return {
        id: row.id,
        product_name: row.product_name,
        category: row.category,
        brand_name: row.brand_name,
        price: e.price,
        unit_cost: r.unitCost,
        margin_percent: r.marginPercent,
        reviewed: !!row.review,
        done_steps: (parseJson<number[]>(row.done_steps) ?? []).length,
        total_steps: parseJson<Review>(row.review)?.testSteps.length ?? 0,
        created_at: row.created_at,
      };
    }),
  );
});

app.get("/api/generated-product-ideas/:id/ai-message-logs", async (c) => {
  const row = await ownedIdea(c);
  if (!row) return fail(c, "Idea not found.", 404);
  const { results } = await c.env.DB.prepare(
    "SELECT id, question, answer, generated_product_idea_id, created_at FROM ai_message_logs WHERE generated_product_idea_id = ? ORDER BY created_at, id",
  )
    .bind(row.id)
    .all();
  return c.json(results);
});

app.all("/api/*", (c) => fail(c, "Not found.", 404));

export default app;
