// Teacher quiz library for Sinf jangi (Kahoot-style creator).
//   GET  /api/quiz            -> { configured, list:[{id,title,subj,n,updated,cover}] }
//   GET  /api/quiz?id=...     -> { quiz }
//   POST /api/quiz {a:"save", quiz}  -> { id }
//   POST /api/quiz {a:"delete", id}
// Stored per teacher in a Redis hash "qz:<phone>" (field = quiz id, value = JSON).
import { configured, cmd, json, sessionUser, status, limited } from "./_lib/kv.js";

const MAX_QUIZZES = 200, MAX_BYTES = 900_000, MAX_Q = 60;
const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

function sanitize(q) {
  const out = {
    id: /^[a-z0-9]{6,20}$/.test(q.id || "") ? q.id : Math.random().toString(36).slice(2, 12),
    title: clean(q.title, 90) || "Nomsiz test",
    subj: clean(q.subj, 30), age: clean(q.age, 10),
    theme: ["sinf", "kosmos", "tabiat", "okean", "quyosh"].includes(q.theme) ? q.theme : "sinf",
    updated: Date.now(),
    questions: [],
  };
  for (const x of (Array.isArray(q.questions) ? q.questions : []).slice(0, MAX_Q)) {
    const type = x.type === "tf" ? "tf" : "quiz";
    const o = (Array.isArray(x.o) ? x.o : []).slice(0, 4).map((s) => clean(s, 90));
    const img = typeof x.img === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x.img) && x.img.length < 160_000 ? x.img : "";
    out.questions.push({
      t: clean(x.t, 220), type, o, a: Math.max(0, Math.min(o.length - 1, x.a | 0)),
      time: [5, 10, 20, 30, 60, 90, 120].includes(+x.time) ? +x.time : 20,
      pts: [0, 1, 2].includes(+x.pts) ? +x.pts : 1, img,
    });
  }
  return out;
}

export default {
  async fetch(req) {
    if (!configured()) return json({ configured: false });
    try {
      const { user } = await sessionUser(req);
      if (!user || status(user) !== "active") return json({ error: "Kirish kerak" }, 401);
      const key = "qz:" + user.phone, url = new URL(req.url);
      if (req.method === "GET") {
        const id = url.searchParams.get("id");
        if (id) {
          const raw = await cmd("HGET", key, id);
          return raw ? json({ quiz: JSON.parse(raw) }) : json({ error: "Topilmadi" }, 404);
        }
        const all = (await cmd("HVALS", key)) || [];
        const list = all.map((r) => { try { const q = JSON.parse(r); return { id: q.id, title: q.title, subj: q.subj, age: q.age, theme: q.theme, n: q.questions.length, updated: q.updated, cover: (q.questions.find((x) => x.img) || {}).img ? 1 : 0 }; } catch (e) { return null; } })
          .filter(Boolean).sort((a, b) => b.updated - a.updated);
        return json({ configured: true, list });
      }
      if (req.method !== "POST") return json({ error: "method" }, 405);
      if (await limited("qz:" + user.phone, 60, 600)) return json({ error: "Juda ko'p so'rov" }, 429);
      const b = await req.json().catch(() => ({}));
      if (b.a === "save") {
        const q = sanitize(b.quiz || {});
        if (!q.questions.length) return json({ error: "Kamida bitta savol kerak" }, 400);
        const s = JSON.stringify(q);
        if (s.length > MAX_BYTES) return json({ error: "Test juda katta: rasmlarni kamaytiring" }, 413);
        const exists = await cmd("HEXISTS", key, q.id);
        if (!exists && Number(await cmd("HLEN", key)) >= MAX_QUIZZES) return json({ error: "Testlar soni chegarasiga yetdi" }, 400);
        await cmd("HSET", key, q.id, s);
        return json({ ok: true, id: q.id, updated: q.updated });
      }
      if (b.a === "delete") { await cmd("HDEL", key, String(b.id || "")); return json({ ok: true }); }
      return json({ error: "unknown" }, 400);
    } catch (e) {
      console.error(e);
      return json({ error: "Server xatosi" }, 500);
    }
  },
};
