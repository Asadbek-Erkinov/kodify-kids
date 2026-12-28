// Classes and lesson reports for Sinf jangi.
//   GET  /api/class                        -> { configured, classes:[{id,name,pupils:[{id,name}],updated,reports:[summary]}] }
//   GET  /api/class?r=<report id>          -> { report }
//   POST /api/class {a:"save", cls}        -> { cls }
//   POST /api/class {a:"delete", id}       -> removes the class and its reports
//   POST /api/class {a:"report", report}   -> { summary }   (sending the same report id again replaces it)
//   POST /api/class {a:"delreport", id, cid}
// Stored per teacher: "cl:<phone>" hash (class id -> class), "cri:<phone>" hash (class id -> report summaries),
// "cr:<phone>" hash (report id -> full report). Reports older than a year are removed.
import { configured, cmd, pipe, json, sessionUser, status, limited } from "./_lib/kv.js";

const MAX_CLASSES = 20, MAX_PUPILS = 45, MAX_REPORTS = 60, MAX_ROWS = 80, MAX_Q = 60, KEEP_MS = 365 * 864e5;
const MODES = ["kahoot", "rope", "land", "boss"];
const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const isId = (s) => typeof s === "string" && /^[a-z0-9]{4,20}$/.test(s);
const newId = () => Math.random().toString(36).slice(2, 12).padEnd(6, "0");
const arr = (x) => (Array.isArray(x) ? x : []);
const parse = (s, d) => { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } };

function cleanClass(c) {
  const seen = new Set(), pupils = [];
  for (const p of arr(c.pupils).slice(0, MAX_PUPILS)) {
    const name = clean(p && p.name, 14);
    if (!name) continue;
    const id = isId(p.id) && !seen.has(p.id) ? p.id : newId();
    seen.add(id); pupils.push({ id, name });
  }
  return { id: isId(c.id) ? c.id : newId(), name: clean(c.name, 30) || "Sinf", pupils, updated: Date.now() };
}

/* an answer is the index of the chosen option, -1 = in the game but no answer, null = not in the game yet */
const cleanAns = (v) => (v === null || v === undefined ? null : Number.isInteger(v) && v >= 0 && v < 4 ? v : -1);

function cleanReport(r) {
  const q = arr(r.q).slice(0, MAX_Q).map((x) => {
    const o = arr(x && x.o).slice(0, 4).map((s) => clean(s, 90));
    return { t: clean(x && x.t, 220), o, a: Math.max(0, Math.min(o.length - 1, (x && x.a) | 0)) };
  });
  const p = arr(r.p).slice(0, MAX_ROWS).map((x) => {
    const a = arr(x && x.r);
    return { id: x && isId(x.id) ? x.id : "", name: clean(x && x.name, 14) || "O'quvchi", r: q.map((_, i) => cleanAns(a[i])) };
  });
  const now = Date.now(), at = Number(r.at);
  return { id: r.id, cid: r.cid, at: at > now - 30 * 864e5 && at <= now ? at : now, title: clean(r.title, 90) || "Test", subj: clean(r.subj, 30),
    mode: MODES.includes(r.mode) ? r.mode : "kahoot", q, p };
}

export function summary(r) {
  let ok = 0, all = 0, here = 0; const by = {};
  for (const p of r.p) {
    const seen = p.r.filter((v) => v !== null).length;
    if (!seen) continue;
    const good = p.r.filter((v, i) => v === r.q[i].a).length;
    here++; ok += good; all += seen;
    if (p.id) by[p.id] = Math.round((good / seen) * 100);
  }
  return { id: r.id, at: r.at, title: r.title, subj: r.subj, mode: r.mode, n: r.q.length, here, pct: all ? Math.round((ok / all) * 100) : 0, by };
}

export default {
  async fetch(req) {
    if (!configured()) return json({ configured: false });
    try {
      const { user } = await sessionUser(req);
      if (!user || status(user) !== "active") return json({ error: "Kirish kerak" }, 401);
      const K = "cl:" + user.phone, KI = "cri:" + user.phone, KR = "cr:" + user.phone;
      if (req.method === "GET") {
        const rid = new URL(req.url).searchParams.get("r");
        if (rid) {
          const raw = await cmd("HGET", KR, rid);
          return raw ? json({ report: JSON.parse(raw) }) : json({ error: "Hisobot topilmadi" }, 404);
        }
        const list = ((await cmd("HVALS", K)) || []).map((s) => parse(s, null)).filter(Boolean);
        const idx = list.length ? await cmd("HMGET", KI, ...list.map((c) => c.id)) : [];
        list.forEach((c, i) => { c.reports = parse(idx[i], []); });
        return json({ configured: true, classes: list.sort((a, b) => a.name.localeCompare(b.name, "uz", { numeric: true })) });
      }
      if (req.method !== "POST") return json({ error: "method" }, 405);
      if (await limited("cl:" + user.phone, 60, 600)) return json({ error: "Juda ko'p so'rov" }, 429);
      const b = await req.json().catch(() => ({}));

      if (b.a === "save") {
        const c = cleanClass(b.cls || {});
        if (!c.pupils.length) return json({ error: "Kamida bitta o'quvchi yozing" }, 400);
        if (!(await cmd("HEXISTS", K, c.id)) && Number(await cmd("HLEN", K)) >= MAX_CLASSES) return json({ error: "Sinflar soni chegarasiga yetdi" }, 400);
        await cmd("HSET", K, c.id, JSON.stringify(c));
        return json({ ok: true, cls: c });
      }
      if (b.a === "delete") {
        const id = String(b.id || ""), old = parse(await cmd("HGET", KI, id), []);
        await pipe([["HDEL", K, id], ["HDEL", KI, id], ...old.map((s) => ["HDEL", KR, s.id])]);
        return json({ ok: true });
      }
      if (b.a === "report") {
        const src = b.report || {};
        if (!isId(src.id) || !isId(src.cid)) return json({ error: "Hisobot noto'g'ri" }, 400);
        const r = cleanReport(src);
        if (!r.q.length || !r.p.length) return json({ error: "Hisobot bo'sh" }, 400);
        const [cls, raw] = await pipe([["HGET", K, r.cid], ["HGET", KI, r.cid]]);
        if (!cls) return json({ error: "Sinf topilmadi" }, 404);
        const sum = summary(r), all = [sum, ...parse(raw, []).filter((s) => s.id !== r.id)].sort((x, y) => y.at - x.at);
        const keep = all.filter((s, i) => i < MAX_REPORTS && s.at > Date.now() - KEEP_MS), kept = new Set(keep.map((s) => s.id));
        await pipe([["HSET", KR, r.id, JSON.stringify(r)], ["HSET", KI, r.cid, JSON.stringify(keep)],
          ...all.filter((s) => !kept.has(s.id)).map((s) => ["HDEL", KR, s.id])]);
        return json({ ok: true, summary: sum });
      }
      if (b.a === "delreport") {
        const cid = String(b.cid || ""), id = String(b.id || ""), list = parse(await cmd("HGET", KI, cid), []);
        await pipe([["HDEL", KR, id], ["HSET", KI, cid, JSON.stringify(list.filter((s) => s.id !== id))]]);
        return json({ ok: true });
      }
      return json({ error: "unknown" }, 400);
    } catch (e) {
      console.error(e);
      return json({ error: "Server xatosi" }, 500);
    }
  },
};
