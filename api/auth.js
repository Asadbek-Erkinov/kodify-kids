// Customer login for Kodify Kids games.
//   GET  /api/auth?a=me            -> { configured, user }
//   POST /api/auth {a:"login", phone, password}
//   POST /api/auth {a:"logout"}
import {
  configured, cmd, json, withCookies, cookie, normPhone, getUser, saveUser, checkPassword, openSession,
  sessionUser, publicUser, status, limited, ip, getCookie, SESSION_DAYS, fmtPhone, hashPassword, today, newConsent,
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

      if (b.a === "register") {
        const phone = normPhone(b.phone);
        const clean = (x, n = 60) => String(x ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
        const name = clean(b.name), surname = clean(b.surname), child = clean(b.child);
        const age = Math.round(Number(b.childAge));
        const pw = String(b.password || "");
        if (!phone) return json({ error: "Telefon raqam noto'g'ri. Masalan: 90 123 45 67" }, 400);
        if (name.length < 2 || surname.length < 2) return json({ error: "Ism va familiyani kiriting." }, 400);
        if (!(age >= 4 && age <= 14)) return json({ error: "Bolaning yoshini kiriting (4–14)." }, 400);
        if (pw.length < 6) return json({ error: "Parol kamida 6 ta belgidan iborat bo'lsin." }, 400);
        if (b.consent !== true) return json({ error: "Davom etish uchun ota-ona roziligini belgilang." }, 400);
        // One school Wi-Fi or one mobile operator can put a whole class behind a single IP address,
        // so the per-IP limits are generous; each request still waits for the admin's approval.
        if (await limited("reg:" + ip(req), 100, 3600) || await limited("regd:" + ip(req), 400, 86400))
          return json({ error: "Juda ko'p so'rov. Birozdan keyin urinib ko'ring yoki Telegram'da yozing: @kodify_admin" }, 429);
        if (await getUser(phone)) return json({ error: "Bu raqam allaqachon ro'yxatdan o'tgan. Kirish sahifasidan kiring." }, 409);
        const u = { phone, name, surname, child, childAge: age, pending: true, blocked: false, until: today(), maxDev: 2,
          pass: hashPassword(pw), created: new Date().toISOString(), requested: new Date().toISOString(), logins: 0, source: "site", consent: newConsent() };
        await saveUser(u);
        await cmd("SADD", "requests", phone);
        const sid = await openSession(u);
        return withCookies(json({ ok: true, user: publicUser(u) }), [cookie("kk_s", sid, SESSION_DAYS * 86400)]);
      }

      if (b.a === "login") {
        const phone = normPhone(b.phone);
        const pw = String(b.password || "");
        if (!phone || !pw) return json({ error: "Telefon raqam va parolni kiriting." }, 400);
        if (await limited("ip:" + ip(req), 300, 900) || await limited("p:" + phone, 8, 900))
          return json({ error: "Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring." }, 429);
        const u = await getUser(phone);
        if (!u || !checkPassword(pw, u.pass)) return json({ error: "Telefon raqam yoki parol noto'g'ri." }, 401);
        const st = status(u);
        if (st === "pending") return json({ error: "So'rovingiz qabul qilingan va ko'rib chiqilmoqda. Ruxsat berilgach o'yinlar ochiladi.", code: "pending" }, 403);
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
