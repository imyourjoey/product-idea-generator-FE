// Password hashing and bearer tokens, using only Web Crypto (available in Workers).

// Workers caps PBKDF2 at 100,000 iterations.
const PBKDF2_ITERATIONS = 100_000;
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const enc = new TextEncoder();

function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromBase64(b64: string): Uint8Array {
  return Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
}

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

/** Returns "pbkdf2$<iterations>$<salt b64>$<hash b64>". scripts/seed-demo.mjs uses the same format. */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iter, saltB64, hashB64] = stored.split("$");
  if (scheme !== "pbkdf2" || !iter || !saltB64 || !hashB64) return false;
  const actual = await pbkdf2(password, fromBase64(saltB64), Number(iter));
  return timingSafeEqual(actual, fromBase64(hashB64));
}

// A fixed hash to compare against when the email doesn't exist, so a failed login takes
// the same time whether or not the account exists.
export const DUMMY_HASH = "pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

export async function sha256Hex(value: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(value)));
}

/** Creates a token for the user and stores its hash. Returns the plain token for the client. */
export async function issueToken(db: D1Database, userId: number): Promise<string> {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS).toISOString();
  await db
    .prepare("INSERT INTO tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)")
    .bind(userId, await sha256Hex(token), expiresAt)
    .run();
  return token;
}

export type AuthUser = { id: number; name: string; tokenHash: string };

/** Looks up the user for an Authorization header, or null if missing, unknown or expired. */
export async function authenticate(db: D1Database, header: string | undefined): Promise<AuthUser | null> {
  const match = header?.match(/^Bearer\s+([0-9a-f]{64})$/i);
  if (!match) return null;
  const tokenHash = await sha256Hex(match[1].toLowerCase());
  const row = await db
    .prepare(
      `SELECT users.id AS id, users.name AS name FROM tokens
       JOIN users ON users.id = tokens.user_id
       WHERE tokens.token_hash = ? AND tokens.expires_at > ?`,
    )
    .bind(tokenHash, new Date().toISOString())
    .first<{ id: number; name: string }>();
  return row ? { ...row, tokenHash } : null;
}
