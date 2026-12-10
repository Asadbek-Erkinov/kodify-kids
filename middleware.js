// Locks the games behind a customer login.
// Until the Redis storage is connected in Vercel, nothing is locked (the site works as before).
import { configured, cmd, getCookie, status } from "./api/_lib/kv.js";

export const config = { matcher: ["/games/:path*"], runtime: "nodejs" };

export default async function middleware(request) {
  if (!configured()) return;
  const url = new URL(request.url);
  // Class games: students join with the teacher's code and need no account; shared helper scripts are open too.
  // Hosting a class game is checked in the page itself (/api/auth).
  if (url.pathname.startsWith("/games/sinf/") || url.pathname === "/games/sinf" || url.pathname.startsWith("/games/shared/")) return;
  let reason = "login";
  const sid = getCookie(request, "kk_s");
  if (sid) {
    try {
      const phone = await cmd("GET", "s:" + sid);
      if (phone) {
        const raw = await cmd("GET", "u:" + phone);
        const st = status(raw ? JSON.parse(raw) : null);
        if (st === "active") return; // let the request through
        if (st !== "none") reason = st;
      }
    } catch (e) {
      reason = "error";
    }
  }
  const isPage = url.pathname.endsWith("/") || /\.html?$/.test(url.pathname);
  if (!isPage) return new Response("Kirish talab qilinadi", { status: 401, headers: { "Cache-Control": "no-store" } });
  const to = new URL("/kirish.html", url);
  to.searchParams.set("next", url.pathname + url.search);
  if (reason !== "login") to.searchParams.set("r", reason);
  return new Response(null, { status: 302, headers: { Location: to.toString(), "Cache-Control": "no-store" } });
}
