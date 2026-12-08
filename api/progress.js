// "Bilim eshiklari" progress: 4 seasons x 30 doors per subject, one new door per day per subject.
//   GET  /api/progress            -> { configured, today, progress }
//   POST /api/progress {a:"complete", subject, door, stars}
import { configured, cmd, json, sessionUser, status, today } from "./_lib/kv.js";

const SUBJECTS = ["math", "eng", "rus"];
const DOORS = 120;
const blank = () => ({ coins: 0, subj: Object.fromEntries(SUBJECTS.map((s) => [s, { done: 0, last: "", stars: [] }])) });

export default {
  async fetch(req) {
    if (!configured()) return json({ configured: false });
    try {
      const { user } = await sessionUser(req);
      if (!user || status(user) !== "active") return json({ error: "Kirish kerak" }, 401);
      const key = "pg:" + user.phone;
      const raw = await cmd("GET", key);
      const p = raw ? JSON.parse(raw) : blank();
      for (const s of SUBJECTS) p.subj[s] = p.subj[s] || { done: 0, last: "", stars: [] };
      const day = today();
      if (req.method === "GET") return json({ configured: true, today: day, progress: p });
      if (req.method !== "POST") return json({ error: "method" }, 405);
      const b = await req.json().catch(() => ({}));
      if (b.a !== "complete") return json({ error: "unknown" }, 400);
      const s = p.subj[b.subject];
      if (!s) return json({ error: "Fan noto'g'ri" }, 400);
      const door = Number(b.door), stars = Math.max(1, Math.min(3, Number(b.stars) || 1));
      if (door < s.done) { // replaying an old door: keep the best stars, no new coins
        s.stars[door] = Math.max(s.stars[door] || 0, stars);
        await cmd("SET", key, JSON.stringify(p));
        return json({ ok: true, replay: true, today: day, progress: p, coins: 0 });
      }
      if (door !== s.done || door >= DOORS) return json({ error: "Bu eshik hali yopiq" }, 409);
      if (s.last === day) return json({ error: "Bugungi eshik ochilgan. Keyingisi ertaga!", code: "tomorrow" }, 409);
      let coins = 10 + stars * 5;
      if ((door + 1) % 5 === 0) coins += 20;
      if ((door + 1) % 10 === 0) coins += 30;
      if ((door + 1) % 30 === 0) coins += 100;
      s.done = door + 1; s.last = day; s.stars[door] = stars; p.coins += coins;
      await cmd("SET", key, JSON.stringify(p));
      return json({ ok: true, today: day, progress: p, coins });
    } catch (e) {
      console.error(e);
      return json({ error: "Server xatosi" }, 500);
    }
  },
};
