// Shared helpers for the Kodify Kids subscription system.
// Storage: Upstash Redis over its REST API (added from the Vercel Marketplace, which sets
// KV_REST_API_URL / KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).
import crypto from "node:crypto";

const env = (k) => (typeof process !== "undefined" && process.env ? process.env[k] : undefined);
// Accept any prefix the Vercel integration was given (KV_, STORAGE_, UPSTASH_REDIS_ ...).
const findEnv = (suffix) => {
  try { const k = Object.keys(process.env).find((x) => x.endsWith(suffix) && !x.includes("READ_ONLY")); return k ? process.env[k] : undefined; } catch (e) { return undefined; }
};
const kvUrl = () => env("KV_REST_API_URL") || env("UPSTASH_REDIS_REST_URL") || findEnv("_REST_API_URL") || findEnv("_REDIS_REST_URL");
const kvTok = () => env("KV_REST_API_TOKEN") || env("UPSTASH_REDIS_REST_TOKEN") || findEnv("_REST_API_TOKEN") || findEnv("_REDIS_REST_TOKEN");

export const configured = () => !!(kvUrl() && kvTok());
export const adminPassword = () => env("ADMIN_PASSWORD") || "";

export async function cmd(...args) {
  const r = await fetch(kvUrl(), {
    method: "POST",
    headers: { Authorization: `Bearer ${kvTok()}`, "Content-Type": "application/json" },
    body: JSON.stringify(args.map(String)),
  });
  const j = await r.json().catch(() => ({ error: "bad response " + r.status }));
  if (j.error) throw new Error("kv: " + j.error);
  return j.result;
}

export async function pipe(cmds) {
  if (!cmds.length) return [];
  const r = await fetch(kvUrl().replace(/\/$/, "") + "/pipeline", {
    method: "POST",
    headers: { Authorization: `Bearer ${kvTok()}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds.map((c) => c.map(String))),
  });
  const j = await r.json();
  if (!Array.isArray(j)) throw new Error("kv: " + (j.error || "pipeline"));
  return j.map((x) => (x.error ? null : x.result));
}

/* ---------- small utils ---------- */
export const SESSION_DAYS = 30;
export const ADMIN_HOURS = 12;

export function normPhone(p) {
  let d = String(p || "").replace(/\D/g, "");
  if (d.length === 9) d = "998" + d;
  if (d.length === 12 && d.startsWith("998")) return d;
  return "";
}
export const fmtPhone = (d) => (d && d.length === 12 ? `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}` : d);

// Dates are calendar days in Tashkent (UTC+5). A subscription "until" day is valid through its end.
export const today = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
export function addMonths(day, m) {
  const [y, mo, d] = day.split("-").map(Number);
  const t = new Date(Date.UTC(y, mo - 1 + m, d));
  if (t.getUTCDate() !== d) t.setUTCDate(0); // e.g. 31 Jan + 1 month -> 28/29 Feb
  return t.toISOString().slice(0, 10);
}
export const daysLeft = (until) => Math.round((Date.parse(until + "T00:00:00Z") - Date.parse(today() + "T00:00:00Z")) / 864e5);
export const validDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(Date.parse(s + "T00:00:00Z"));

export function status(u) {
  if (!u) return "none";
  if (u.pending) return "pending";
  if (u.blocked) return "blocked";
  if (daysLeft(u.until) < 0) return "expired";
  return "active";
}

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(String(pw), salt, 32, { N: 16384, r: 8, p: 1 });
  return `s1$${salt.toString("hex")}$${h.toString("hex")}`;
}
export function checkPassword(pw, stored) {
  const [v, salt, hash] = String(stored || "").split("$");
  if (v !== "s1" || !salt || !hash) return false;
  const h = crypto.scryptSync(String(pw), Buffer.from(salt, "hex"), 32, { N: 16384, r: 8, p: 1 });
  const want = Buffer.from(hash, "hex");
  return want.length === h.length && crypto.timingSafeEqual(h, want);
}
export function sameSecret(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest();
  const y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y) && String(b).length > 0;
}
export function genPassword() {
  const L = "abdefghkmnprstuvxyz", D = "23456789";
  const r = crypto.randomBytes(8);
  let s = "";
  for (let i = 0; i < 3; i++) s += L[r[i] % L.length];
  for (let i = 3; i < 7; i++) s += D[r[i] % D.length];
  return s;
}
export const newSid = () => crypto.randomBytes(24).toString("base64url");

export function getCookie(req, name) {
  const c = req.headers.get("cookie") || "";
  for (const part of c.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1));
  }
  return "";
}
export function cookie(name, value, maxAge, sameSite = "Lax") {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=${sameSite}; Max-Age=${maxAge}`;
}
export const ip = (req) => (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";

export function json(data, status = 200, headers = {}) {
  const h = new Headers({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers });
  return new Response(JSON.stringify(data), { status, headers: h });
}
export function withCookies(res, cookies) {
  for (const c of cookies) res.headers.append("Set-Cookie", c);
  return res;
}

// Rate limit: at most `max` hits per `win` seconds for a key.
export async function limited(key, max, win) {
  const [, n] = await pipe([["SET", "rl:" + key, 0, "EX", win, "NX"], ["INCR", "rl:" + key]]);
  return Number(n) > max;
}

/* ---------- users and sessions ---------- */
export async function getUser(phone) {
  const s = await cmd("GET", "u:" + phone);
  return s ? JSON.parse(s) : null;
}
export const saveUser = (u) => pipe([["SET", "u:" + u.phone, JSON.stringify(u)], ["SADD", "users", u.phone]]);

export async function killSessions(phone) {
  const sids = (await cmd("LRANGE", "us:" + phone, 0, -1)) || [];
  await pipe([...sids.map((s) => ["DEL", "s:" + s]), ["DEL", "us:" + phone]]);
  return sids.length;
}

// Create a session, keeping at most maxDev devices (the oldest ones are signed out).
export async function openSession(u) {
  const sid = newSid();
  const ttl = SESSION_DAYS * 86400;
  await pipe([["SET", "s:" + sid, u.phone, "EX", ttl], ["LPUSH", "us:" + u.phone, sid], ["EXPIRE", "us:" + u.phone, ttl]]);
  const sids = (await cmd("LRANGE", "us:" + u.phone, 0, -1)) || [];
  const max = Math.max(1, Number(u.maxDev) || 2);
  // drop sessions that already expired, then the oldest over the limit
  const alive = await pipe(sids.map((s) => ["EXISTS", "s:" + s]));
  const live = sids.filter((s, i) => Number(alive[i]) === 1);
  const drop = live.slice(max);
  const keep = live.slice(0, max);
  const ops = [...drop.map((s) => ["DEL", "s:" + s]), ["DEL", "us:" + u.phone]];
  if (keep.length) ops.push(["RPUSH", "us:" + u.phone, ...keep], ["EXPIRE", "us:" + u.phone, ttl]);
  await pipe(ops);
  return sid;
}

export async function countSessions(phone) {
  const sids = (await cmd("LRANGE", "us:" + phone, 0, -1)) || [];
  if (!sids.length) return 0;
  const alive = await pipe(sids.map((s) => ["EXISTS", "s:" + s]));
  return alive.filter((x) => Number(x) === 1).length;
}

export async function sessionUser(req) {
  const sid = getCookie(req, "kk_s");
  if (!sid) return { sid: "", user: null };
  const phone = await cmd("GET", "s:" + sid);
  if (!phone) return { sid, user: null };
  return { sid, user: await getUser(phone) };
}

/* parents' consent to keep the child's data; the version changes when the text of /maxfiylik.html changes in substance */
export const CONSENT_V = "2026-12-28";
export const newConsent = () => ({ v: CONSENT_V, at: new Date().toISOString() });

export const publicUser = (u) => u && ({ phone: u.phone, phoneFmt: fmtPhone(u.phone), name: u.name || "", surname: u.surname || "", child: u.child || "", childAge: u.childAge || null, until: u.until, days: daysLeft(u.until), status: status(u) });
