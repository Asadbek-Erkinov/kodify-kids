/* Kodify Kids loading screen ("Raketa"): logo drops in, letters pop, a rocket flies along the bar.
   Put <script src="/splash.js"></script> at the top of <head>. It stays until the page has loaded
   (at least ~1.6 s so the animation can play, at most 9 s). On app.html it shows once per visit. */
/* no pinch / double-tap zoom, like a real app (Instagram, Telegram) */
(function () {
  var d = document, m = d.querySelector('meta[name="viewport"]');
  if (!m) { m = d.createElement("meta"); m.name = "viewport"; (d.head || d.documentElement).appendChild(m); }
  m.content = "width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover";
  var st = d.createElement("style");
  st.textContent = "html,body{touch-action:pan-x pan-y;-webkit-text-size-adjust:100%;text-size-adjust:100%}";
  (d.head || d.documentElement).appendChild(st);
  var o = { passive: false };
  ["gesturestart", "gesturechange", "gestureend"].forEach(function (t) { d.addEventListener(t, function (e) { e.preventDefault(); }, o); });
  d.addEventListener("touchmove", function (e) { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, o);
  addEventListener("wheel", function (e) { if (e.ctrlKey) e.preventDefault(); }, o);
  addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && /^(\+|-|=|0)$/.test(e.key)) e.preventDefault(); });
})();
/* device settings from the Settings tab, applied on every page before it draws */
(function () {
  function g(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var html = document.documentElement, th = g("kk-theme");
  if (th === "dark" || th === "light") html.setAttribute("data-theme", th);
  else if (/\/app\.html$/.test(location.pathname) && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches) html.setAttribute("data-theme", "dark");
  if (g("kk-motion") === "reduce") { html.classList.add("kk-rm"); window.KK_RM = true; }
  if (g("kk-vib") === "off") try { navigator.vibrate = function () { return false; }; } catch (e) {}
  if (g("kk-sound") === "off") {
    /* games play sound through Web Audio, speech and <audio>: route all of it to silence */
    ["AudioContext", "webkitAudioContext"].forEach(function (n) {
      var A = window[n]; if (!A) return;
      var W = function () { var c = new (Function.prototype.bind.apply(A, [null].concat([].slice.call(arguments))))(); try { var gn = c.createGain(); gn.gain.value = 0; gn.connect(c.destination); Object.defineProperty(c, "destination", { value: gn }); } catch (e) {} return c; };
      W.prototype = A.prototype; window[n] = W;
    });
    try { if (window.speechSynthesis) window.speechSynthesis.speak = function () {}; } catch (e) {}
    document.addEventListener("play", function (e) { if (e.target && e.target.muted === false) e.target.muted = true; }, true);
  }
})();
(function () {
  try {
    var path = location.pathname;
    if (/[?&]test\b/.test(location.search)) return;
    if (/\/app\.html$/.test(path)) { if (sessionStorage.getItem("kk-splash")) return; sessionStorage.setItem("kk-splash", "1"); }
  } catch (e) {}
  var RM = window.KK_RM || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var MIN = RM ? 400 : 1700, t0 = Date.now(), done = false;
  var css = "#kks{position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;" +
    "background:radial-gradient(120% 70% at 80% 0%,#9B6BFF,transparent 60%),linear-gradient(165deg,#6A3BFF,#3A14C9);color:#fff;font-family:'Baloo 2','Nunito',system-ui,sans-serif;transition:opacity .45s,transform .45s}" +
    "#kks.out{opacity:0;transform:scale(1.06);pointer-events:none}" +
    "#kks img{width:104px;height:104px;border-radius:28px;box-shadow:0 14px 30px rgba(0,0,0,.3);animation:kksDrop .9s cubic-bezier(.2,1.6,.4,1) both}" +
    "#kks .w{font-weight:800;font-size:38px;line-height:1;white-space:nowrap}#kks .w i{display:inline-block;font-style:normal;animation:kksL .5s cubic-bezier(.2,1.6,.4,1) both}#kks .w .y{color:#FFC531}" +
    "#kks .t{font:700 14px 'Nunito',system-ui,sans-serif;color:#E2D8FF;animation:kksF .6s 1.1s both}" +
    "#kks .b{position:relative;width:190px;height:14px;border-radius:99px;background:rgba(255,255,255,.18);margin-top:22px}" +
    "#kks .f{position:absolute;inset:0 auto 0 0;width:0;border-radius:99px;background:linear-gradient(90deg,#FFC531,#FF6A1A);transition:width .35s ease-out}" +
    "#kks .r{position:absolute;top:-9px;left:-8px;width:32px;height:32px;transform:rotate(90deg);transition:left .35s ease-out;filter:drop-shadow(0 3px 4px rgba(0,0,0,.3))}" +
    "#kks .r .fl{transform-origin:12px 17px;animation:kksFl .12s infinite alternate}" +
    "@keyframes kksDrop{0%{transform:translateY(-55vh) rotate(-30deg)}100%{transform:none}}" +
    "@keyframes kksL{0%{opacity:0;transform:translateY(30px) scale(.4)}100%{opacity:1;transform:none}}" +
    "@keyframes kksF{from{opacity:0;transform:translateY(8px)}}" +
    "@keyframes kksFl{to{transform:scaleY(1.35)}}" +
    "@media (prefers-reduced-motion:reduce){#kks *{animation:none!important}}";
  var word = function (s, cls, d) { var h = ""; for (var i = 0; i < s.length; i++) h += '<i class="' + cls + '" style="animation-delay:' + (d + i * .07).toFixed(2) + 's">' + s[i] + "</i>"; return h; };
  var el = document.createElement("div");
  el.id = "kks"; el.setAttribute("role", "status"); el.setAttribute("aria-label", "Yuklanmoqda");
  el.innerHTML = '<style>' + css + '</style><img src="/icons/icon-192.png" alt="">' +
    '<div class="w">' + word("Kodify", "", .35) + "&nbsp;" + word("Kids", "y", .85) + '</div><div class="t">O\'ynab o\'rgan!</div>' +
    '<div class="b"><div class="f"></div><svg class="r" viewBox="0 0 24 24" aria-hidden="true"><path class="fl" d="M10 17h4l-2 5z" fill="#FFC531"/><path d="M12 2c3 2 5 6 5 10l-2 4H9l-2-4c0-4 2-8 5-10z" fill="#fff"/><circle cx="12" cy="9" r="2" fill="#5A2DFF"/><path d="M9 16l-2 4 3-1M15 16l2 4-3-1" fill="#FF6A1A"/></svg></div>';
  (document.body || document.documentElement).appendChild(el);
  var f = el.querySelector(".f"), r = el.querySelector(".r"), p = 0, W = 190;
  function set(v) { p = Math.max(p, Math.min(1, v)); f.style.width = (p * 100) + "%"; r.style.left = (p * W - 16) + "px"; }
  /* creep towards 90% while the page loads */
  var tick = setInterval(function () { if (!done) set(p + (0.9 - p) * 0.07); }, 120);
  setTimeout(function () { set(.12); }, 300);
  function finish() {
    if (done) return; done = true; clearInterval(tick);
    var wait = Math.max(0, MIN - (Date.now() - t0));
    setTimeout(function () {
      set(1);
      setTimeout(function () { el.classList.add("out"); setTimeout(function () { el.remove(); }, 500); }, 380);
    }, wait);
  }
  if (document.readyState === "complete") finish(); else addEventListener("load", finish);
  setTimeout(finish, 9000);
  window.KKSplash = { done: finish };
})();
