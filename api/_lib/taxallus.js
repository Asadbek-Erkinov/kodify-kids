// Nicknames for the weekly league. Other families see the league table, so a child's real name and age
// must never appear there. Each account gets one random nickname, kept in the Redis hash "lgk" (field = phone).
import crypto from "node:crypto";
import { cmd, pipe } from "./kv.js";

const COLORS = ["Yashil", "Moviy", "Oltin", "Kumush", "Qizil", "Sariq", "Binafsha", "Pushti", "Zangori", "Firuza"];
const ANIMALS = ["Burgut", "Lochin", "Sher", "Yo'lbars", "Qoplon", "Delfin", "Panda", "Kiyik", "Quyon", "Olmaxon",
  "Kapalak", "Tulpor", "Pingvin", "Koala", "Toshbaqa", "Tovus", "Laylak", "Bulbul", "Kit", "Jirafa"];

export function randomNick() {
  return `${COLORS[crypto.randomInt(COLORS.length)]} ${ANIMALS[crypto.randomInt(ANIMALS.length)]} ${crypto.randomInt(10, 100)}`;
}

// Nicknames of the given accounts, in the same order; accounts without one get it now.
export async function nicks(phones) {
  if (!phones.length) return [];
  const have = (await cmd("HMGET", "lgk", ...phones)) || [];
  const miss = phones.filter((p, i) => !have[i]);
  if (!miss.length) return have;
  await pipe(miss.map((p) => ["HSETNX", "lgk", p, randomNick()]));
  return (await cmd("HMGET", "lgk", ...phones)) || [];
}
