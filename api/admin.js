// Admin API for issuing and managing customer logins.
//   GET  /api/admin?a=me    -> { configured, adminSet, ok }
//   GET  /api/admin?a=list  -> { users:[...] }
//   POST /api/admin {a:"login"|"logout"|"create"|"update"|"extend"|"reset"|"kick"|"delete", ...}
import {
  configured, adminPassword, cmd, pipe, json, withCookies, cookie, getCookie, normPhone, fmtPhone, getUser, saveUser,
  hashPassword, genPassword, sameSecret, killSessions, countSessions, limited, ip, newSid, today, addMonths, validDay,
  daysLeft, status, ADMIN_HOURS,
} from "./_lib/kv.js";

async function isAdmin(req) {
  const sid = getCookie(req, "kk_a");
  return !!sid && (await cmd("GET", "as:" + sid)) === "1";
}

const view = (u, devices) => ({
  phone: u.phone, phoneFmt: fmtPhone(u.phone), name: u.name || "", surname: u.surname || "", child: u.child || "", childAge: u.childAge || null, note: u.note || "",
  pending: !!u.pending, requested: u.requested || null, source: u.source || "admin", consent: u.consent || null,
  until: u.until, days: daysLeft(u.until), status: status(u), blocked: !!u.blocked, maxDev: u.maxDev || 2,
  created: u.created, lastLogin: u.lastLogin || null, logins: u.logins || 0, devices: devices ?? null,
});

const clean = (s, n = 80) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

export default {
  async fetch(req) {
    const url = new URL(req.url);
    if (!configured()) return json({ configured: false, adminSet: !!adminPassword(), ok: false });
    try {
      if (req.method === "GET") {
        const a = url.searchParams.get("a");
        if (a === "me") return json({ configured: true, adminSet: !!adminPassword(), ok: await isAdmin(req) });
        if (!(await isAdmin(req))) return json({ error: "Kirish kerak" }, 401);
        if (a === "list") {
          const phones = (await cmd("SMEMBERS", "users")) || [];
          const raw = phones.length ? await pipe(phones.map((p) => ["GET", "u:" + p])) : [];
          const users = raw.filter(Boolean).map((s) => JSON.parse(s));
          const dev = await Promise.all(users.map((u) => countSessions(u.phone)));
          return json({ today: today(), users: users.map((u, i) => view(u, dev[i])).sort((x, y) => (y.created || "").localeCompare(x.created || "")) });
        }
        return json({ error: "unknown" }, 400);
      }
      if (req.method !== "POST") return json({ error: "method" }, 405);
      const b = await req.json().catch(() => ({}));

      if (b.a === "login") {
        if (!adminPassword()) return json({ error: "ADMIN_PASSWORD hali o'rnatilmagan (Vercel → Settings → Environment Variables)." }, 400);
        if (await limited("adm:" + ip(req), 10, 900)) return json({ error: "Juda ko'p urinish. 15 daqiqadan keyin urinib ko'ring." }, 429);
        if (!sameSecret(String(b.password || ""), adminPassword())) return json({ error: "Parol noto'g'ri." }, 401);
        const sid = newSid();
        await cmd("SET", "as:" + sid, "1", "EX", ADMIN_HOURS * 3600);
        return withCookies(json({ ok: true }), [cookie("kk_a", sid, ADMIN_HOURS * 3600, "Strict")]);
      }
      if (b.a === "logout") {
        const sid = getCookie(req, "kk_a");
        if (sid) await cmd("DEL", "as:" + sid);
        return withCookies(json({ ok: true }), [cookie("kk_a", "", 0, "Strict")]);
      }
      if (!(await isAdmin(req))) return json({ error: "Kirish kerak" }, 401);

      if (b.a === "create") {
        const phone = normPhone(b.phone);
        if (!phone) return json({ error: "Telefon raqam noto'g'ri. Masalan: 90 123 45 67" }, 400);
        if (await getUser(phone)) return json({ error: "Bu raqam bilan mijoz allaqachon bor." }, 409);
        const pw = clean(b.password, 40) || genPassword();
        if (pw.length < 6) return json({ error: "Parol kamida 6 ta belgidan iborat bo'lsin." }, 400);
        let until = validDay(b.until) ? b.until : addMonths(today(), Math.max(1, Number(b.months) || 1));
        const u = {
          phone, name: clean(b.name), surname: clean(b.surname), child: clean(b.child), childAge: Math.round(Number(b.childAge)) || null, note: clean(b.note, 200), until,
          maxDev: Math.min(5, Math.max(1, Number(b.maxDev) || 2)), blocked: false, pass: hashPassword(pw),
          created: new Date().toISOString(), logins: 0,
        };
        await saveUser(u);
        return json({ ok: true, user: view(u, 0), password: pw });
      }

      const phone = normPhone(b.phone);
      const u = phone && (await getUser(phone));
      if (!u) return json({ error: "Mijoz topilmadi." }, 404);

      if (b.a === "update") {
        const f = b.fields || {};
        if ("name" in f) u.name = clean(f.name);
        if ("child" in f) u.child = clean(f.child);
        if ("surname" in f) u.surname = clean(f.surname);
        if ("childAge" in f) u.childAge = Math.round(Number(f.childAge)) || null;
        if ("note" in f) u.note = clean(f.note, 200);
        if ("until" in f) { if (!validDay(f.until)) return json({ error: "Sana noto'g'ri." }, 400); u.until = f.until; }
        if ("maxDev" in f) u.maxDev = Math.min(5, Math.max(1, Number(f.maxDev) || 2));
        if ("blocked" in f) { u.blocked = !!f.blocked; if (u.blocked) await killSessions(u.phone); }
        await saveUser(u);
        return json({ ok: true, user: view(u, await countSessions(u.phone)) });
      }
      if (b.a === "approve") {
        const m = Math.max(1, Math.min(24, Number(b.months) || 1));
        u.pending = false; u.blocked = false;
        u.until = validDay(b.until) ? b.until : addMonths(today(), m);
        u.approved = new Date().toISOString();
        await saveUser(u);
        await cmd("SREM", "requests", u.phone);
        return json({ ok: true, user: view(u, await countSessions(u.phone)) });
      }
      if (b.a === "extend") {
        const m = Math.max(1, Math.min(24, Number(b.months) || 1));
        const base = daysLeft(u.until) >= 0 ? u.until : today();
        u.until = addMonths(base, m);
        await saveUser(u);
        return json({ ok: true, user: view(u, await countSessions(u.phone)) });
      }
      if (b.a === "reset") {
        const pw = clean(b.password, 40) || genPassword();
        if (pw.length < 6) return json({ error: "Parol kamida 6 ta belgidan iborat bo'lsin." }, 400);
        u.pass = hashPassword(pw);
        await saveUser(u);
        await killSessions(u.phone);
        return json({ ok: true, user: view(u, 0), password: pw });
      }
      if (b.a === "kick") {
        const n = await killSessions(u.phone);
        return json({ ok: true, user: view(u, 0), kicked: n });
      }
      if (b.a === "delete") {
        await killSessions(u.phone);
        const p = u.phone, ago = (n) => new Date(Date.parse(today() + "T00:00:00Z") - n * 864e5).toISOString().slice(0, 10);
        const days = Array.from({ length: 72 }, (_, i) => ago(i)), monday = (new Date(today() + "T00:00:00Z").getUTCDay() + 6) % 7;
        await pipe([["DEL", "u:" + p], ["SREM", "users", p], ["SREM", "requests", p], ["HDEL", "lgk", p], ["HDEL", "lgn", p],
          ...["cl:", "cri:", "cr:", "qz:", "pg:", "pp:", "sk:", "lgu:"].map((k) => ["DEL", k + p]),
          ...days.map((d) => ["DEL", `st:${p}:${d}`]), ...days.slice(0, 5).map((d) => ["DEL", `xd:${p}:${d}`]),
          ...[0, 7, 14, 21].flatMap((w) => [0, 1, 2, 3].map((t) => ["ZREM", `lg:${ago(monday + w)}:${t}`, p]))]);
        return json({ ok: true });
      }
      return json({ error: "unknown" }, 400);
    } catch (e) {
      console.error(e);
      return json({ error: "Server xatosi: " + e.message }, 500);
    }
  },
};
