// Customer login for Kodify Kids games.
//   GET  /api/auth?a=me            -> { configured, user }
//   POST /api/auth {a:"login", phone, password}
//   POST /api/auth {a:"logout"}
import {
  configured, cmd, json, withCookies, cookie, normPhone, getUser, saveUser, checkPassword, openSession,
  sessionUser, publicUser, status, limited, ip, getCookie, SESSION_DAYS, fmtPhone,
} from "./_lib/kv.js";

export default {
  async fetch(req) {
    if (!configured()) return json({ configured: false, user: null });
    const url = new URL(req.url);
    try {
      if (req.method === "GET") {
        if (url.searchParams.get("a") !== "me") return json({ error: "unknown" }, 400);
        const { user } = await sessionUser(req);
        return json({ configured: true, user: user ? publicUser(user) : null });
      }
      if (req.method !== "POST") return json({ error: "method" }, 405);
      const b = await req.json().catch(() => ({}));

      if (b.a === "logout") {
        const sid = getCookie(req, "kk_s");
        if (sid) {
          const phone = await cmd("GET", "s:" + sid);
          await cmd("DEL", "s:" + sid);
          if (phone) await cmd("LREM", "us:" + phone, 0, sid);
        }
        return withCookies(json({ ok: true }), [cookie("kk_s", "", 0)]);
      }

      if (b.a === "login") {
        const phone = normPhone(b.phone);
        const pw = String(b.password || "");
        if (!phone || !pw) return json({ error: "Telefon raqam va parolni kiriting." }, 400);
        if (await limited("ip:" + ip(req), 30, 900) || await limited("p:" + phone, 8, 900))
          return json({ error: "Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring." }, 429);
        const u = await getUser(phone);
        if (!u || !checkPassword(pw, u.pass)) return json({ error: "Telefon raqam yoki parol noto'g'ri." }, 401);
        const st = status(u);
        if (st === "blocked") return json({ error: "Bu hisob vaqtincha to'xtatilgan. Biz bilan bog'laning.", code: "blocked" }, 403);
        if (st === "expired") return json({ error: `Obuna muddati ${u.until.split("-").reverse().join(".")} kuni tugagan. Davom ettirish uchun biz bilan bog'laning.`, code: "expired" }, 403);
        const sid = await openSession(u);
        u.lastLogin = new Date().toISOString();
        u.logins = (u.logins || 0) + 1;
        await saveUser(u);
        await cmd("DEL", "rl:p:" + phone);
        return withCookies(json({ ok: true, user: publicUser(u) }), [cookie("kk_s", sid, SESSION_DAYS * 86400)]);
      }
      return json({ error: "unknown" }, 400);
    } catch (e) {
      console.error(e);
      return json({ error: "Server xatosi. Birozdan keyin qayta urinib ko'ring." }, 500);
    }
  },
};
