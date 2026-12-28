// Parents' page data and settings.
//   GET  /api/parent                         -> { days: [{d, xp, t, c:{subj}, a:{subj}, g:{game}}] (last 14 days, oldest first), limit, hasPin, child }
//   POST /api/parent {a:"limit", pin, minutes} -> sets the daily play-time limit (0 = no limit); the first call also sets the PIN
//   POST /api/parent {a:"consent", yes:true}   -> records the parent's consent (accounts opened before the consent box existed)
//   POST /api/parent {a:"pin", old, pin}       -> changes the PIN
// The PIN keeps children from changing the limit themselves. It is stored hashed (scrypt).
import { configured, cmd, pipe, json, sessionUser, status, today, limited, hashPassword, checkPassword, saveUser, newConsent } from "./_lib/kv.js";

const dayNum = (d) => Math.floor(Date.parse(d + "T00:00:00Z") / 864e5);
const dayStr = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
const goodPin = (p) => /^\d{4}$/.test(String(p || ""));

async function settings(phone) {
  const raw = await cmd("GET", "pp:" + phone);
  return raw ? JSON.parse(raw) : {};
}

export default {
  async fetch(req) {
    if (!configured()) return json({ configured: false });
    try {
      const { user } = await sessionUser(req);
      if (!user || status(user) !== "active") return json({ error: "Kirish kerak" }, 401);
      const phone = user.phone, day = today();
      if (req.method === "GET") {
        const n0 = dayNum(day), list = [];
        for (let i = 13; i >= 0; i--) list.push(dayStr(n0 - i));
        const res = await pipe(list.flatMap((d) => [["HGETALL", `st:${phone}:${d}`], ["GET", `xd:${phone}:${d}`]]));
        const days = list.map((d, i) => {
          const h = res[i * 2] || [], o = { d, xp: Number(res[i * 2 + 1]) || 0, t: 0, c: {}, a: {}, g: {} };
          for (let k = 0; k < h.length; k += 2) {
            const f = String(h[k]), v = Number(h[k + 1]) || 0;
            if (f === "t") o.t = v;
            else if (f.startsWith("c:")) o.c[f.slice(2)] = v;
            else if (f.startsWith("a:")) o.a[f.slice(2)] = v;
            else if (f.startsWith("g:")) o.g[f.slice(2)] = v;
          }
          return o;
        });
        const p = await settings(phone);
        return json({ configured: true, today: day, days, limit: Number(p.limit) || 0, hasPin: !!p.pin, consent: user.consent || null, child: user.child || "", childAge: user.childAge || null });
      }
      if (req.method !== "POST") return json({ error: "method" }, 405);
      const b = await req.json().catch(() => ({}));
      if (b.a === "consent") {
        if (b.yes !== true) return json({ error: "Rozilikni belgilang" }, 400);
        if (!user.consent) { user.consent = newConsent(); await saveUser(user); }
        return json({ ok: true, consent: user.consent });
      }
      if (await limited("pin:" + phone, 8, 600)) return json({ error: "Juda ko'p urinish. 10 daqiqadan keyin qayta urinib ko'ring." }, 429);
      const p = await settings(phone);
      if (b.a === "limit") {
        if (!goodPin(b.pin)) return json({ error: "PIN 4 ta raqam bo'lishi kerak" }, 400);
        if (p.pin) { if (!checkPassword(String(b.pin), p.pin)) return json({ error: "PIN noto'g'ri" }, 403) }
        else p.pin = hashPassword(String(b.pin));
        p.limit = Math.max(0, Math.min(600, Math.floor(Number(b.minutes) || 0)));
        await cmd("SET", "pp:" + phone, JSON.stringify(p));
        return json({ ok: true, limit: p.limit, hasPin: true });
      }
      if (b.a === "pin") {
        if (!goodPin(b.pin)) return json({ error: "Yangi PIN 4 ta raqam bo'lishi kerak" }, 400);
        if (p.pin && !checkPassword(String(b.old || ""), p.pin)) return json({ error: "Eski PIN noto'g'ri" }, 403);
        p.pin = hashPassword(String(b.pin));
        await cmd("SET", "pp:" + phone, JSON.stringify(p));
        return json({ ok: true, hasPin: true });
      }
      return json({ error: "unknown" }, 400);
    } catch (e) {
      console.error(e);
      return json({ error: "Server xatosi" }, 500);
    }
  },
};
