// Streak rules. A streak counts the days a child played. Up to 2 rest days in any 7 days do not break it,
// so an illness or a day off does not take everything away.
export const REST_MAX = 2;
const num = (d) => Math.floor(Date.parse(d + "T00:00:00Z") / 864e5);
const str = (n) => new Date(n * 864e5).toISOString().slice(0, 10);

// Rest days if the child plays on `day`: the list to store, or null when the streak is broken.
function rests(sk, day) {
  const from = num(sk.last), to = num(day);
  if (to - from - 1 > REST_MAX) return null;
  const list = (sk.rest || []).map(num).filter((n) => n > to - 14);
  for (let n = from + 1; n < to; n++) {
    list.push(n);
    if (list.filter((r) => r > n - 7 && r <= n).length > REST_MAX) return null;
  }
  return list.map(str);
}

// The stored streak after the child plays on `day`.
export function played(sk, day) {
  if (sk.last === day) return sk;
  const rest = sk.last ? rests(sk, day) : null, s = rest ? sk.s + 1 : 1;
  return { ...sk, s, best: Math.max(sk.best || 0, s), last: day, rest: rest || [],
    days: [...(sk.days || []).filter((d) => num(day) - num(d) < 7), day] };
}

// What to show on `day`: the streak, whether today can be a rest day, and the rest days already used.
export function seriya(sk, day) {
  if (!sk.last) return { streak: 0, canRest: false, rest: [] };
  const now = sk.last === day ? sk.rest || [] : rests(sk, day);
  if (!now) return { streak: 0, canRest: false, rest: [] };
  return { streak: sk.s, canRest: sk.last === day || !!rests(sk, str(num(day) + 1)), rest: now.filter((d) => num(day) - num(d) < 7) };
}
