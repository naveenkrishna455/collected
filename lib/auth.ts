const COOKIE_NAME = "collected_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET is not set in your environment variables.");
  }
  return secret;
}

function toHex(buf: ArrayBuffer) {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Uses Web Crypto (not Node's `crypto` module) so this works in both the
// Node.js runtime (API routes) and the Edge runtime (middleware).
async function sign(value: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return toHex(sig);
}

/** Creates a signed cookie value: "<expiry>.<signature>" */
export async function createSessionToken(): Promise<string> {
  const expiry = Date.now() + SESSION_TTL_MS;
  const payload = `${expiry}`;
  const sig = await sign(payload);
  return `${payload}.${sig}`;
}

export async function isValidSessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  if ((await sign(payload)) !== sig) return false;
  const expiry = Number(payload);
  if (Number.isNaN(expiry) || Date.now() > expiry) return false;
  return true;
}

export function checkCredentials(username: string, password: string): boolean {
  const expectedUser = process.env.APP_USERNAME;
  const expectedPass = process.env.APP_PASSWORD;
  if (!expectedUser || !expectedPass) {
    throw new Error("APP_USERNAME / APP_PASSWORD are not set in your environment variables.");
  }
  return username === expectedUser && password === expectedPass;
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
