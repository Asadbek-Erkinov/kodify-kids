// TURN relay credentials for the online games (Sinf jangi, duel, Poyga maydoni).
// Without TURN, some phones on mobile data cannot connect to each other directly.
// Set ONE of these in Vercel → Settings → Environment Variables:
//   Cloudflare Realtime TURN (first 1000 GB a month free):  CF_TURN_KEY_ID, CF_TURN_API_TOKEN
//   Any TURN server with fixed credentials:                  TURN_URLS (comma separated), TURN_USER, TURN_PASS
// Returns { iceServers: [...] }; an empty list means the browser keeps its built-in defaults.
import { json, limited } from "./_lib/kv.js";

let cache = null; // { at, servers }
const TTL = 6 * 3600;

async function cloudflare() {
  const id = process.env.CF_TURN_KEY_ID, tok = process.env.CF_TURN_API_TOKEN;
  if (!id || !tok) return null;
  const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(id)}/credentials/generate-ice-servers`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ttl: TTL * 2 }),
  });
  if (!r.ok) throw new Error("cloudflare turn " + r.status);
  const j = await r.json();
  const list = Array.isArray(j.iceServers) ? j.iceServers : j.iceServers ? [j.iceServers] : [];
  /* browsers wait on port 53 candidates that are often blocked; drop them */
  return list.map((s) => ({ ...s, urls: [].concat(s.urls).filter((u) => !/:53(\?|$)/.test(u)) })).filter((s) => s.urls.length);
}

function fixed() {
  const urls = (process.env.TURN_URLS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!urls.length) return null;
  return [{ urls, username: process.env.TURN_USER || "", credential: process.env.TURN_PASS || "" }];
}

export default {
  async fetch(req) {
    try {
      const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "x";
      if (await limited("turn:" + ip, 30, 600).catch(() => false)) return json({ iceServers: [] }, 429);
      if (!cache || Date.now() - cache.at > TTL * 1000) {
        const servers = (await cloudflare()) || fixed() || [];
        cache = { at: Date.now(), servers };
      }
      return new Response(JSON.stringify({ iceServers: cache.servers }), {
        headers: { "Content-Type": "application/json", "Cache-Control": "private, max-age=3600" },
      });
    } catch (e) {
      console.error(e);
      return json({ iceServers: [] });
    }
  },
};
