// Prints SQL that creates the demo account (tester@gmail.com / password) and a sample
// brand, if they don't exist yet. Used by `npm run db:seed`.
// The password hash uses the same PBKDF2 format as worker/auth.ts.
import { webcrypto as crypto } from "node:crypto";

const EMAIL = "tester@gmail.com";
const PASSWORD = "password";
const ITERATIONS = 100_000;

const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(PASSWORD), "PBKDF2", false, ["deriveBits"]);
const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS }, key, 256);
const b64 = (u8) => Buffer.from(u8).toString("base64");
const hash = `pbkdf2$${ITERATIONS}$${b64(salt)}$${b64(new Uint8Array(bits))}`;

const user = `(SELECT id FROM users WHERE email = '${EMAIL}')`;
const brand = `(SELECT id FROM brands WHERE user_id = ${user} AND name = 'Brew & Co')`;

console.log(`
INSERT INTO users (name, email, password_hash)
  SELECT 'Tester', '${EMAIL}', '${hash}'
  WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = '${EMAIL}');

INSERT INTO brands (user_id, name, description)
  SELECT ${user}, 'Brew & Co', 'A small specialty coffee brand selling beans and brewing gear online.'
  WHERE NOT EXISTS (SELECT 1 FROM brands WHERE user_id = ${user} AND name = 'Brew & Co');

INSERT INTO products (brand_id, name, description)
  SELECT ${brand}, 'House Blend Beans', 'Medium roast whole beans, 250 g bag.'
  WHERE (SELECT COUNT(*) FROM products WHERE brand_id = ${brand}) = 0;
INSERT INTO products (brand_id, name, description)
  SELECT ${brand}, 'Pour-Over Kit', 'Ceramic dripper, filters and a gooseneck kettle.'
  WHERE (SELECT COUNT(*) FROM products WHERE brand_id = ${brand}) = 1;
`);
