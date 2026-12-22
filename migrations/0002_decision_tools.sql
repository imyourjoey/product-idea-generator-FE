-- Turns a generated idea into something you can decide with.
-- The old feasibility score was a random number, so it goes.
ALTER TABLE generated_product_ideas DROP COLUMN feasibility_score;

-- `description` now holds the short pitch. These hold the rest, as JSON where noted.
ALTER TABLE generated_product_ideas ADD COLUMN image_prompt TEXT;
ALTER TABLE generated_product_ideas ADD COLUMN search_keywords TEXT;
-- The editable cost and profit inputs (see worker/economics.ts). NULL for ideas made before
-- this, which fall back to their single cost and price.
ALTER TABLE generated_product_ideas ADD COLUMN economics TEXT;
-- Risks, stop signals, scorecard and test plan from the second AI call. NULL until it runs.
ALTER TABLE generated_product_ideas ADD COLUMN review TEXT;
-- Indexes of test-plan steps the user has ticked off, e.g. [0,2].
ALTER TABLE generated_product_ideas ADD COLUMN done_steps TEXT NOT NULL DEFAULT '[]';

-- Concept images from Workers AI, about 300 KB each. Served at /api/images/:public_key so
-- an <img> tag can load them without the sign-in header; the key is random and unguessable.
CREATE TABLE idea_images (
  idea_id INTEGER PRIMARY KEY REFERENCES generated_product_ideas(id) ON DELETE CASCADE,
  public_key TEXT NOT NULL UNIQUE,
  content_type TEXT NOT NULL,
  data BLOB NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
