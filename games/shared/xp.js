/* Kodify Kids: XP, daily streak and weekly league reporting shared by all games.
   Games call KKXP(1) after each correct answer (KKXP(1, "eng") names the subject); answers go in small batches to /api/xp.
   It also counts which subjects the questions were in, the time spent in games, and stops play when the
   daily limit a parent set on the parents' page is reached. */
(function () {
  var q = 0, t = null, game = (location.pathname.split("/")[2] || "").slice(0, 20), inGame = location.pathname.indexOf("/games/") === 0;
  var corr = {}, asked = {}, lastSubj = "math", visSince = document.hidden ? 0 : Date.now(), visSec = 0, blocked = false;
  var SUBJ = { math: 1, eng: 1, logic: 1, rus: 1 };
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
  function post(body, keep) {
    try {
      return fetch("/api/xp", { method: "POST", credentials: "same-origin", keepalive: !!keep, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
        .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  function flush(keep) {
    clearTimeout(t); t = null;
    if (!q) return;
    var n = q, c = corr; q = 0; corr = {};
    post({ a: "xp", n: n, g: game, c: c }, keep).then(function (j) { if (j && j.streakUp) toast(j.streak > 1 ? "🔥 " + j.streak + " kunlik seriya! Barakalla!" : "🔥 Bugungi seriya boshlandi!"); else if (j && j.full) toast("⭐ Bugungi " + j.dayCap + " XP yig'ildi. Zo'r!"); });
  }
  window.KKXP = function (n, subj) {
    var k = Math.max(1, Math.min(5, (n | 0) || 1)), s = SUBJ[subj] ? subj : lastSubj;
    q += k; corr[s] = (corr[s] || 0) + k;
    if (q >= 10) return flush();
    if (!t) t = setTimeout(flush, q === 1 ? 1500 : 5000);
  };
  /* a question was shown (games that make their own questions call this; KQ questions are counted automatically) */
  window.KKXP.ask = function (subj) { if (SUBJ[subj]) { asked[subj] = (asked[subj] || 0) + 1; lastSubj = subj; } };
  var hooked = false;
  function hookKQ() {
    if (hooked || !window.KQ || !window.KQ.next) return;
    var orig = window.KQ.next;
    window.KQ.next = function (o) { var r = orig.apply(this, arguments); try { var s = r && r.k; if (SUBJ[s]) { asked[s] = (asked[s] || 0) + 1; lastSubj = s; } } catch (e) {} return r; };
    hooked = true;
  }
  var hk = setInterval(function () { hookKQ(); if (hooked) clearInterval(hk); }, 300);
  setTimeout(function () { clearInterval(hk); }, 20000);

  /* ---------- play time and the daily limit ---------- */
  function seenSec() { var s = visSec + (visSince ? (Date.now() - visSince) / 1000 : 0); return s; }
  function tick(keep) {
    if (!inGame) return;
    var sec = Math.round(seenSec()); visSec = 0; visSince = document.hidden ? 0 : Date.now();
    var a = asked; asked = {};
    if (sec < 1 && !Object.keys(a).length) return;
    post({ a: "tick", sec: Math.min(90, sec), g: game, s: a }, keep).then(check);
  }
  function check(j) { if (j && j.limit > 0 && j.used >= j.limit) stop(); }
  function stop() {
    if (blocked) return; blocked = true; flush(true);
    try {
      var d = document.createElement("div");
      d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true");
      d.style.cssText = "position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;padding:24px;background:linear-gradient(160deg,#2A1A7A,#140B3D);color:#fff;text-align:center;font-family:'Baloo 2','Nunito',system-ui,sans-serif";
      d.innerHTML = '<div style="max-width:420px"><svg width="84" height="84" style="color:#FFC531"><use href="/icons/ui.svg#d-alarm"/></svg><h2 style="font-size:34px;margin:14px 0 8px">Bugungi o\'yin vaqti tugadi</h2><p style="font:700 18px/1.4 Nunito,system-ui,sans-serif;color:#D9D2FF;margin:0 0 22px">Ota-onang belgilagan vaqt tugadi. Ertaga yana o\'ynab, yangi narsalarni o\'rganasan!</p><a href="/app.html" style="display:inline-block;background:#FF6A1A;color:#fff;text-decoration:none;font-weight:800;font-size:20px;padding:14px 26px;border-radius:16px">Bosh sahifaga</a></div>';
      document.body.appendChild(d);
      try { document.querySelectorAll("audio,video").forEach(function (m) { m.pause(); }); } catch (e) {}
      /* keep the page still: stop game loops that use requestAnimationFrame */
      window.requestAnimationFrame = function () { return 0; };
    } catch (e) {}
  }
  if (inGame) {
    fetch("/api/xp?a=time", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : null; }).then(check).catch(function () {});
    setInterval(function () { if (!document.hidden) tick(); }, 60000);
  }
  addEventListener("pagehide", function () { flush(true); tick(true); });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { if (visSince) { visSec += (Date.now() - visSince) / 1000; visSince = 0; } flush(true); tick(true); }
    else visSince = Date.now();
  });
})();
