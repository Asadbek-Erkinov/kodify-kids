/* Kodify Kids: XP, daily streak and weekly league reporting shared by all games.
   Games call KKXP(1) after each correct answer; answers are sent in small batches to /api/xp. */
(function () {
  var q = 0, t = null, game = (location.pathname.split("/")[2] || "").slice(0, 20);
  function toast(txt) {
    try {
      var d = document.createElement("div");
      d.textContent = txt;
      d.setAttribute("role", "status");
      d.style.cssText = "position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%) translateY(-20px);opacity:0;z-index:2147483000;background:#FF6A1A;color:#fff;font:800 17px/1.2 'Baloo 2','Nunito',system-ui,sans-serif;padding:10px 18px;border-radius:999px;box-shadow:0 8px 24px rgba(0,0,0,.25);transition:all .35s;pointer-events:none;white-space:nowrap";
      document.body.appendChild(d);
      requestAnimationFrame(function () { d.style.opacity = "1"; d.style.transform = "translateX(-50%) translateY(0)"; });
      setTimeout(function () { d.style.opacity = "0"; setTimeout(function () { d.remove(); }, 400); }, 2800);
    } catch (e) {}
  }
  function flush(keep) {
    clearTimeout(t); t = null;
    if (!q) return;
    var n = q; q = 0;
    try {
      fetch("/api/xp", { method: "POST", credentials: "same-origin", keepalive: !!keep, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ a: "xp", n: n, g: game }) })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j && j.streakUp) toast(j.streak > 1 ? "🔥 " + j.streak + " kunlik seriya! Barakalla!" : "🔥 Bugungi seriya boshlandi!"); })
        .catch(function () {});
    } catch (e) {}
  }
  window.KKXP = function (n) {
    q += Math.max(1, Math.min(5, (n | 0) || 1));
    if (q >= 10) return flush();
    if (!t) t = setTimeout(flush, q === 1 ? 1500 : 5000);
  };
  addEventListener("pagehide", function () { flush(true); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) flush(true); });
})();
