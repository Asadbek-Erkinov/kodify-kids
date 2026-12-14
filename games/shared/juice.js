/* Kodify Kids: shared "juice" effects for the games.
   KKJ.good(el)  correct answer: confetti + stars from the element, "+10" floating, green glow, combo counter
   KKJ.bad(el)   wrong answer: red flash at the edges, the element shakes
   KKJ.win(text) big celebration: confetti rain, fireworks, banner
   KKJ.lose(text) soft "try again" banner
   KKJ.burst(x,y,opts) / KKJ.float(x,y,text,color) / KKJ.shake(el) / KKJ.pop(el)
   One full-screen canvas, drawn only while particles are alive. Respects prefers-reduced-motion. */
(function () {
  if (window.KKJ) return;
  var RM = window.KK_RM || (matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var cv, cx, P = [], raf = 0, last = 0, combo = 0, comboT = 0, DPR = Math.min(2, window.devicePixelRatio || 1);
  var COLS = ["#FFC531", "#FF6A1A", "#5A2DFF", "#22C55E", "#38B6FF", "#FF4FA3", "#FFFFFF"];

  var css = "" +
    ".kkj-float{position:fixed;z-index:2147483001;pointer-events:none;font:900 30px/1 'Baloo 2','Nunito',system-ui,sans-serif;color:#FFC531;-webkit-text-stroke:5px #2A0F7A;paint-order:stroke fill;text-shadow:0 4px 0 #2A0F7A;transform:translate(-50%,-50%);animation:kkjF 1.1s cubic-bezier(.2,.8,.2,1) forwards;white-space:nowrap}" +
    "@keyframes kkjF{0%{opacity:0;transform:translate(-50%,-30%) scale(.4)}18%{opacity:1;transform:translate(-50%,-70%) scale(1.25)}30%{transform:translate(-50%,-80%) scale(1)}100%{opacity:0;transform:translate(-50%,-260%) scale(.9)}}" +
    ".kkj-edge{position:fixed;inset:0;z-index:2147482999;pointer-events:none;animation:kkjE .6s ease-out forwards}" +
    "@keyframes kkjE{0%{opacity:1}100%{opacity:0}}" +
    ".kkj-shake{animation:kkjS .42s cubic-bezier(.36,.07,.19,.97) both!important}" +
    "@keyframes kkjS{10%,90%{transform:translateX(-2px)}20%,80%{transform:translateX(4px)}30%,50%,70%{transform:translateX(-8px) rotate(-1deg)}40%,60%{transform:translateX(8px) rotate(1deg)}}" +
    ".kkj-pop{animation:kkjP .5s cubic-bezier(.2,1.6,.4,1) both!important}" +
    "@keyframes kkjP{0%{transform:scale(1)}35%{transform:scale(1.14)}100%{transform:scale(1)}}" +
    ".kkj-glow{box-shadow:0 0 0 4px #22C55E,0 0 26px 6px rgba(34,197,94,.7)!important;transition:box-shadow .2s}" +
    ".kkj-ban{position:fixed;left:50%;top:38%;z-index:2147483002;pointer-events:none;transform:translate(-50%,-50%);text-align:center;font:900 min(64px,12vw)/1 'Baloo 2','Nunito',system-ui,sans-serif;width:max-content;max-width:94vw;color:#FFD23F;-webkit-text-stroke:10px #2A0F7A;paint-order:stroke fill;text-shadow:0 8px 0 #2A0F7A,0 14px 30px rgba(0,0,0,.4);animation:kkjB 2.6s cubic-bezier(.2,1.4,.3,1) forwards;white-space:normal}" +
    ".kkj-ban small{display:block;font-size:28px;color:#fff;-webkit-text-stroke:6px #2A0F7A;margin-top:10px}" +
    "@keyframes kkjB{0%{opacity:0;transform:translate(-50%,-50%) scale(.2) rotate(-12deg)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.1) rotate(3deg)}25%{transform:translate(-50%,-50%) scale(1) rotate(-2deg)}85%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-70%) scale(.9)}}" +
    ".kkj-combo{position:fixed;right:14px;top:calc(50% - 40px);z-index:2147483001;pointer-events:none;font:900 34px/1 'Baloo 2','Nunito',sans-serif;color:#FF6A1A;-webkit-text-stroke:6px #fff;paint-order:stroke fill;filter:drop-shadow(0 4px 8px rgba(0,0,0,.3));animation:kkjC .9s ease-out forwards}" +
    "@keyframes kkjC{0%{opacity:0;transform:scale(.3) rotate(-20deg)}25%{opacity:1;transform:scale(1.3) rotate(6deg)}40%{transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:translateY(-30px)}}" +
    /* nicer feedback on common answer button classes */
    "button.ok{animation:kkjOk .55s cubic-bezier(.2,1.5,.4,1)}" +
    "@keyframes kkjOk{0%{transform:scale(1)}40%{transform:scale(1.08)}100%{transform:scale(1)}}" +
    "button.no,button.bad{animation:kkjS .42s cubic-bezier(.36,.07,.19,.97) both}" +
    ".kkj-in{animation:kkjIn .45s cubic-bezier(.2,1.5,.4,1) both}" +
    "@keyframes kkjIn{0%{opacity:0;transform:translateY(18px) scale(.85)}100%{opacity:1;transform:none}}" +
    "@media (prefers-reduced-motion:reduce){.kkj-float,.kkj-ban,.kkj-combo,.kkj-shake,.kkj-pop,button.ok,button.no,button.bad{animation-duration:.01s!important}}";

  function init() {
    if (cv) return;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483000;pointer-events:none";
    document.body.appendChild(cv); cx = cv.getContext("2d"); size();
    addEventListener("resize", size);
  }
  function size() { if (!cv) return; cv.width = innerWidth * DPR; cv.height = innerHeight * DPR; }
  function center(el) {
    if (el && el.getBoundingClientRect) { var r = el.getBoundingClientRect(); if (r.width || r.height) return [r.left + r.width / 2, r.top + r.height / 2]; }
    return [innerWidth / 2, innerHeight * .45];
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }

  /* kinds: c confetti, s star, d dot/sparkle, r ring */
  function add(p) { if (P.length < 600) P.push(p); }
  function burst(x, y, o) {
    o = o || {}; init();
    var n = RM ? 0 : (o.n || 40), sp = o.speed || 9, cols = o.colors || COLS;
    for (var i = 0; i < n; i++) {
      var a = rnd(0, Math.PI * 2), v = rnd(sp * .35, sp), k = o.kind || (i % 5 === 0 ? "s" : i % 3 === 0 ? "d" : "c");
      add({ k: k, x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 4), g: o.g == null ? .32 : o.g, r: rnd(0, 6), vr: rnd(-.3, .3),
        s: k === "s" ? rnd(7, 12) : k === "d" ? rnd(2.5, 4.5) : rnd(6, 10), c: pick(cols), life: rnd(.9, 1.5) * (o.life || 1), t: 0, w: rnd(.5, 1) });
    }
    if (o.ring !== false && !RM) add({ k: "r", x: x, y: y, c: o.ringColor || "#FFD23F", life: .55, t: 0, s: o.ringSize || 90 });
    go();
  }
  function rain(sec) {
    init(); if (RM) return;
    var end = performance.now() + (sec || 2.5) * 1000;
    (function drop() {
      for (var i = 0; i < 6; i++) add({ k: Math.random() < .2 ? "s" : "c", x: rnd(0, innerWidth), y: -20, vx: rnd(-1.5, 1.5), vy: rnd(2, 5), g: .06, r: rnd(0, 6), vr: rnd(-.2, .2), s: rnd(7, 12), c: pick(COLS), life: 4, t: 0, w: rnd(.5, 1), sway: rnd(0, 6) });
      if (performance.now() < end) setTimeout(drop, 60);
    })();
    go();
  }
  function firework(x, y) {
    var c = pick(["#FFC531", "#FF4FA3", "#38B6FF", "#22C55E", "#FF6A1A"]);
    burst(x, y, { n: 46, speed: 8, kind: "d", colors: [c, "#fff"], g: .12, up: 0, life: 1.1, ringColor: c, ringSize: 120 });
  }
  function go() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function star(x, y, r) {
    cx.beginPath();
    for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    cx.closePath(); cx.fill();
  }
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000) * 60; last = now;
    cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i]; p.t += dt / 60; var q = p.t / p.life;
      if (q >= 1) { P.splice(i, 1); continue; }
      if (p.k === "r") {
        cx.globalAlpha = (1 - q) * .9; cx.strokeStyle = p.c; cx.lineWidth = 8 * (1 - q) + 1;
        cx.beginPath(); cx.arc(p.x, p.y, p.s * (.2 + q), 0, Math.PI * 2); cx.stroke(); continue;
      }
      p.vy += p.g * dt; p.vx *= Math.pow(.985, dt); p.x += p.vx * dt + (p.sway ? Math.sin(p.t * 3 + p.sway) * .8 : 0); p.y += p.vy * dt; p.r += p.vr * dt;
      cx.globalAlpha = q > .7 ? (1 - q) / .3 : 1; cx.fillStyle = p.c;
      if (p.k === "c") { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.scale(1, Math.cos(p.t * 8 * p.w)); cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore(); }
      else if (p.k === "s") { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); star(0, 0, p.s); cx.restore(); }
      else { cx.beginPath(); cx.arc(p.x, p.y, p.s, 0, Math.PI * 2); cx.fill(); cx.globalAlpha *= .35; cx.beginPath(); cx.arc(p.x, p.y, p.s * 2.6, 0, Math.PI * 2); cx.fill(); }
    }
    cx.globalAlpha = 1;
    if (P.length) raf = requestAnimationFrame(frame); else { raf = 0; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function float(x, y, text, color) {
    init(); var d = document.createElement("div"); d.className = "kkj-float"; d.textContent = text;
    if (color) d.style.color = color; d.style.left = x + "px"; d.style.top = y + "px";
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1150);
  }
  function edge(col) {
    init(); var d = document.createElement("div"); d.className = "kkj-edge";
    d.style.boxShadow = "inset 0 0 0 6px " + col + ",inset 0 0 90px 10px " + col;
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 650);
  }
  function cls(el, c, ms) { if (!el || !el.classList) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(function () { el.classList.remove(c); }, ms); }
  function shake(el) { if (el) cls(el, "kkj-shake", 450); }
  function pop(el) { cls(el, "kkj-pop", 520); }
  function banner(text, sub) {
    init(); var d = document.createElement("div"); d.className = "kkj-ban"; d.textContent = text;
    if (sub) { var s = document.createElement("small"); s.textContent = sub; d.appendChild(s); }
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2650);
  }
  var PRAISE = ["Zo'r!", "Barakalla!", "Ajoyib!", "Super!", "Daho!", "Olov!"];
  function good(el, o) {
    o = o || {}; init();
    var c = center(el), now = performance.now();
    combo = now - comboT < 9000 ? combo + 1 : 1; comboT = now;
    burst(c[0], c[1], { n: o.n || 34, speed: 9 });
    float(c[0], c[1] - 10, o.text || "+10");
    if (el && el.classList) { pop(el); cls(el, "kkj-glow", 700); }
    edge("rgba(34,197,94,.55)");
    if (combo >= 3) {
      var d = document.createElement("div"); d.className = "kkj-combo"; d.textContent = "x" + combo + " " + pick(PRAISE);
      document.body.appendChild(d); setTimeout(function () { d.remove(); }, 950);
      if (combo % 5 === 0) setTimeout(function () { firework(c[0], c[1] - 60); }, 150);
    }
  }
  function bad(el, o) {
    o = o || {}; init(); combo = 0;
    edge("rgba(239,68,68,.6)");
    shake(el && el.classList ? el : (o.shake || null));
    if (o.shakeScreen) shake(o.shakeScreen);
    if (el && el.getBoundingClientRect) { var c = center(el); burst(c[0], c[1], { n: 10, speed: 4, kind: "d", colors: ["#EF4444", "#FCA5A5"], ring: false, g: .2 }); }
  }
  function win(text, sub) {
    init(); rain(3);
    var k = 0; (function fw() { if (k++ < 5) { firework(rnd(innerWidth * .2, innerWidth * .8), rnd(innerHeight * .15, innerHeight * .45)); setTimeout(fw, 380); } })();
    banner(text || "G'ALABA!", sub);
  }
  function lose(text, sub) { banner(text || "Yana urinib ko'r!", sub); }
  /* new answer buttons bounce in one after another */
  function watch() {
    ["ans", "opts"].forEach(function (id) {
      var box = document.getElementById(id); if (!box || RM) return;
      init();
      new MutationObserver(function (ms) {
        var added = ms.some(function (m) { return m.addedNodes.length; }); if (!added) return;
        [].forEach.call(box.children, function (b, i) { if (b.tagName !== "BUTTON") return; b.classList.remove("kkj-in"); void b.offsetWidth; b.style.animationDelay = (i * 70) + "ms"; b.classList.add("kkj-in"); setTimeout(function () { b.classList.remove("kkj-in"); b.style.animationDelay = ""; }, 500 + i * 70); });
      }).observe(box, { childList: true });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch); else watch();
  window.KKJ = { good: good, bad: bad, win: win, lose: lose, burst: burst, rain: rain, firework: firework, float: float, shake: shake, pop: pop, banner: banner, edge: edge };
})();
