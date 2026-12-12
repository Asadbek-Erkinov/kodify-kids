// Daily streak + weekly leagues (Duolingo-style).
//   POST /api/xp {a:"xp", n, g}  -> n correct answers in game g (10 XP each); updates streak and the weekly league
//   GET  /api/xp                 -> { configured, streak, best, todayXp, weekXp, tier, rank, size, top[], weekEnds, ... }
// Leagues: every child is in a tier (Bronza, Kumush, Oltin, Brilliant) and competes with everyone in the same tier
// for the week (Monday–Sunday, Tashkent time). In the first activity of a new week the top 10 of last week move up
// one tier, and the bottom 5 (when at least 15 played) move down.
import { configured, cmd, pipe, json, sessionUser, status, today, limited } from "./_lib/kv.js";

/* per-day stats for the parents' page: st:<phone>:<day> hash
   c:<subj> correct answers, a:<subj> questions shown, g:<game> correct answers in a game, t seconds played, t:<game> */
const SUBJ = ["math", "eng", "logic", "rus"];
const stKey = (phone, day) => `st:${phone}:${day}`;
const ST_TTL = 70 * 86400;
async function timeInfo(phone, day) {
  const [used, pp] = await pipe([["HGET", stKey(phone, day), "t"], ["GET", "pp:" + phone]]);
  const p = pp ? JSON.parse(pp) : {};
  return { used: Number(used) || 0, limit: (Number(p.limit) || 0) * 60 };
}

const XP_PER_ANSWER = 10;
const DAY_CAP = 3000;            // XP per day, so a stuck auto-clicker can't run away with the league
const TIERS = ["Bronza", "Kumush", "Oltin", "Brilliant"];
const UP = 10, DOWN = 5, DOWN_MIN = 15, TOP = 30;

const dayNum = (d) => Math.floor(Date.parse(d + "T00:00:00Z") / 864e5);
const dayStr = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
function weekOf(d) {               // Monday of the week, as YYYY-MM-DD
  const n = dayNum(d), dow = (new Date(n * 864e5).getUTCDay() + 6) % 7;
  return dayStr(n - dow);
}
const lgKey = (week, tier) => `lg:${week}:${tier}`;

async function league(phone, week) {
  const raw = await cmd("GET", "lgu:" + phone);
  const st = raw ? JSON.parse(raw) : { tier: 0, week: "" };
  if (st.week === week) return st;
  if (st.week) {
    const prev = dayStr(dayNum(week) - 7);
    if (st.week !== prev) st.tier = Math.max(0, st.tier - 1);       // skipped a whole week
    else {
      const [rank, size] = await pipe([["ZREVRANK", lgKey(st.week, st.tier), phone], ["ZCARD", lgKey(st.week, st.tier)]]);
      const r = rank == null ? null : Number(rank), s = Number(size) || 0;
      if (r != null && r < UP) st.tier = Math.min(TIERS.length - 1, st.tier + 1), st.moved = "up";
      else if (r != null && s >= DOWN_MIN && r >= s - DOWN) st.tier = Math.max(0, st.tier - 1), st.moved = "down";
      else st.moved = "";
    }
  }
  st.week = week;
  await cmd("SET", "lgu:" + phone, JSON.stringify(st));
  return st;
}

function childName(u) {
  const n = String(u.child || u.name || "O'quvchi").trim().split(/\s+/)[0].slice(0, 14);
  return u.childAge ? `${n}, ${u.childAge}` : n;
}

async function view(u, day) {
  const week = weekOf(day), st = await league(u.phone, week), key = lgKey(week, st.tier);
  const [skRaw, td, wk, rank, size, top] = await pipe([
    ["GET", "sk:" + u.phone], ["GET", `xd:${u.phone}:${day}`], ["ZSCORE", key, u.phone],
    ["ZREVRANK", key, u.phone], ["ZCARD", key], ["ZREVRANGE", key, 0, TOP - 1, "WITHSCORES"]]);
  const sk = skRaw ? JSON.parse(skRaw) : { s: 0, best: 0, last: "" };
  const alive = sk.last === day || sk.last === dayStr(dayNum(day) - 1);
  const ids = []; for (let i = 0; i < (top || []).length; i += 2) ids.push([top[i], Number(top[i + 1])]);
  const names = ids.length ? await cmd("HMGET", "lgn", ...ids.map((x) => x[0])) : [];
  return {
    configured: true, today: day,
    streak: alive ? sk.s : 0, best: sk.best || 0, playedToday: sk.last === day, last7: sk.days || [],
    todayXp: Number(td) || 0, weekXp: Number(wk) || 0,
    tier: st.tier, tierName: TIERS[st.tier], tiers: TIERS, moved: st.moved || "",
    rank: rank == null ? null : Number(rank) + 1, size: Number(size) || 0,
    up: UP, down: Number(size) >= DOWN_MIN ? DOWN : 0,
    weekEnds: dayStr(dayNum(week) + 6),
    top: ids.map(([p, xp], i) => ({ name: (names && names[i]) || "O'quvchi", xp, me: p === u.phone })),
  };
}

export default {
  async fetch(req) {
    if (!configured()) return json({ configured: false });
    try {
      const { user } = await sessionUser(req);
      if (!user || status(user) !== "active") return json({ error: "Kirish kerak" }, 401);
      const day = today();
      if (req.method === "GET") {
        if (new URL(req.url).searchParams.get("a") === "time") return json(await timeInfo(user.phone, day));
        return json(await view(user, day));
      }
      if (req.method !== "POST") return json({ error: "method" }, 405);
      const b = await req.json().catch(() => ({}));
      const game = String(b.g || "").replace(/[^a-z0-9]/g, "").slice(0, 20) || "other";
      if (b.a === "tick") {
        /* time spent in games: the page sends the seconds it was visible, at most once a minute */
        if (await limited("tk:" + user.phone, 6, 60)) return json(await timeInfo(user.phone, day));
        const sec = Math.max(0, Math.min(90, Math.floor(Number(b.sec) || 0))), k = stKey(user.phone, day);
        const asked = b.s && typeof b.s === "object" ? b.s : {}, cmds = [["HINCRBY", k, "t", sec], ["HINCRBY", k, "t:" + game, sec]];
        for (const sj of SUBJ) { const v = Math.max(0, Math.min(200, Math.floor(Number(asked[sj]) || 0))); if (v) cmds.push(["HINCRBY", k, "a:" + sj, v]) }
        cmds.push(["EXPIRE", k, ST_TTL]);
        await pipe(cmds);
        return json(await timeInfo(user.phone, day));
      }
      if (b.a !== "xp") return json({ error: "unknown" }, 400);
      if (await limited("xp:" + user.phone, 40, 60)) return json({ error: "Juda tez" }, 429);
      const n = Math.max(1, Math.min(20, Math.floor(Number(b.n) || 1)));
      const dk = `xd:${user.phone}:${day}`;
      const had = Number(await cmd("GET", dk)) || 0;
      const add = Math.max(0, Math.min(n * XP_PER_ANSWER, DAY_CAP - had));

      // streak: first activity of the day extends it (or restarts it after a missed day)
      const skRaw = await cmd("GET", "sk:" + user.phone);
      const sk = skRaw ? JSON.parse(skRaw) : { s: 0, best: 0, last: "", days: [] };
      let streakUp = false;
      if (sk.last !== day) {
        sk.s = sk.last === dayStr(dayNum(day) - 1) ? sk.s + 1 : 1;
        sk.best = Math.max(sk.best || 0, sk.s); sk.last = day;
        sk.days = [...(sk.days || []).filter((d) => dayNum(day) - dayNum(d) < 7), day];
        streakUp = true;
        await cmd("SET", "sk:" + user.phone, JSON.stringify(sk));
      }
      if (add > 0) {
        const week = weekOf(day), st = await league(user.phone, week);
        await pipe([["INCRBY", dk, add], ["EXPIRE", dk, 3 * 86400],
          ["ZINCRBY", lgKey(week, st.tier), add, user.phone], ["EXPIRE", lgKey(week, st.tier), 21 * 86400],
          ["HSET", "lgn", user.phone, childName(user)]]);
      }
      /* subjects of the correct answers (sent by the page), for the parents' page */
      {
        const k = stKey(user.phone, day), cs = b.c && typeof b.c === "object" ? b.c : {}, cmds = [["HINCRBY", k, "g:" + game, n]];
        let tagged = 0;
        for (const sj of SUBJ) { const v = Math.max(0, Math.min(20, Math.floor(Number(cs[sj]) || 0))); if (v) { cmds.push(["HINCRBY", k, "c:" + sj, v]); tagged += v } }
        if (n > tagged) cmds.push(["HINCRBY", k, "c:math", n - tagged]);
        cmds.push(["EXPIRE", k, ST_TTL]);
        await pipe(cmds);
      }
      return json({ ok: true, added: add, streak: sk.s, streakUp, todayXp: had + add });
    } catch (e) {
      console.error(e);
      return json({ error: "Server xatosi" }, 500);
    }
  },
};
