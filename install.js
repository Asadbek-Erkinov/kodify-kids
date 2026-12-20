/* Kodify Kids: "Ilovani yuklab olish" for every device, logged in or not.
   Any element with [data-install] opens it. window.KKInstall.open() does too.
   - Chrome / Edge / Samsung Internet / Opera / Yandex (Android, Windows, Mac, ChromeOS): the browser's own install prompt
   - iPhone / iPad (Safari and other iOS browsers): step-by-step "Add to Home Screen" guide
   - Instagram / Telegram / Facebook / TikTok in-app browsers: they cannot install apps, so open the site in a real browser
   - Browsers without install support (Firefox desktop etc.): guide to open in Chrome/Edge, or a bookmark */
(function () {
  if (window.KKInstall) return;
  var ua = navigator.userAgent || "", deferred = null, listeners = [];
  var isIPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var isIOS = /iPhone|iPod/.test(ua) || isIPad;
  var isAndroid = /Android/i.test(ua);
  var inApp = !/KodifyKidsApp/.test(ua) && /Instagram|FBAN|FBAV|FB_IAB|Telegram|TikTok|musical_ly|Line\/|Snapchat|Twitter|LinkedInApp|; wv\)|WebView|MicroMessenger|OKApp|VKClient/i.test(ua);
  var isSamsung = /SamsungBrowser/i.test(ua), isFirefox = /Firefox|FxiOS/i.test(ua), isYandex = /YaBrowser/i.test(ua);
  var isMacSafari = !isIOS && /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox/.test(ua);
  var inOurApp = /KodifyKidsApp/.test(ua);
  var APK = "/download/KodifyKids.apk";
  var standalone = function () { return inOurApp || matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true; };
  var SITE = location.origin + "/";

  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; fire(); });
  addEventListener("appinstalled", function () { deferred = null; try { localStorage.setItem("kk-installed", "1"); } catch (x) {} close(); fire(); toast("Ilova o'rnatildi! Telefon ekranidagi Kodify Kids belgisini bosing."); });
  function fire() { listeners.forEach(function (f) { try { f(state()); } catch (e) {} }); }
  function state() { return { installed: standalone(), canPrompt: !!deferred, ios: isIOS, inApp: inApp }; }

  var css = ".kki-bg{position:fixed;inset:0;z-index:2147483600;background:rgba(20,10,60,.55);display:flex;align-items:flex-end;justify-content:center;animation:kkiF .2s}" +
    "@media(min-width:640px){.kki-bg{align-items:center}}" +
    ".kki{background:#fff;color:#1D1442;width:100%;max-width:460px;border-radius:26px 26px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));font:16px/1.45 Nunito,system-ui,sans-serif;max-height:92vh;overflow:auto;animation:kkiU .28s cubic-bezier(.2,.8,.2,1)}" +
    "@media(min-width:640px){.kki{border-radius:26px}}" +
    ".kki h3{font:800 26px/1.1 'Baloo 2',system-ui,sans-serif;color:#22106E;margin:0 0 6px;display:flex;align-items:center;gap:10px}" +
    ".kki h3 img{width:44px;height:44px;border-radius:12px}" +
    ".kki p{margin:0 0 14px;color:#5B5680;font-weight:700}" +
    ".kki ol{margin:0 0 16px;padding:0;list-style:none;counter-reset:s;display:grid;gap:10px}" +
    ".kki li{counter-increment:s;display:flex;gap:12px;align-items:flex-start;background:#F2EEFF;border-radius:16px;padding:12px 14px;font-weight:700}" +
    ".kki li:before{content:counter(s);flex:none;width:28px;height:28px;border-radius:50%;background:#5A2DFF;color:#fff;display:grid;place-items:center;font:800 15px Nunito,sans-serif}" +
    ".kki li b{color:#22106E}.kki .k{display:inline-flex;align-items:center;justify-content:center;min-width:26px;height:26px;padding:0 6px;border-radius:8px;background:#fff;border:2px solid #E6E0FA;vertical-align:middle;margin:0 2px;color:#0A84FF}" +
    ".kki .k svg{width:18px;height:18px}" +
    ".kki .bt{display:flex;width:100%;align-items:center;justify-content:center;gap:8px;min-height:54px;border:0;border-radius:16px;font:800 18px Nunito,sans-serif;cursor:pointer;text-decoration:none;margin-top:10px}" +
    ".kki .or{background:#FF6A1A;color:#fff;box-shadow:0 4px 0 #A93C05}.kki .sf{background:#F2EEFF;color:#5A2DFF}" +
    ".kki .url{display:block;background:#F6F4FF;border:2px dashed #CFC4FF;border-radius:14px;padding:10px 12px;font-weight:800;color:#22106E;text-align:center;word-break:break-all;margin:6px 0}" +
    ".kki-arrow{position:fixed;z-index:2147483601;font:800 15px Nunito,sans-serif;color:#fff;background:#FF6A1A;padding:8px 12px;border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,.3);animation:kkiB 1s infinite alternate}" +
    ".kki-t{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483602;background:#22106E;color:#fff;font:800 15px Nunito,sans-serif;padding:12px 18px;border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.3);max-width:90vw;text-align:center}" +
    "@keyframes kkiF{from{opacity:0}}@keyframes kkiU{from{transform:translateY(40px);opacity:0}}@keyframes kkiB{to{transform:translateY(-6px)}}";
  var SHARE = '<span class="k"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg></span>';
  var PLUS = '<span class="k" style="color:#22106E"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg></span>';
  var DOTS = '<span class="k" style="color:#22106E"><b style="font-size:18px;line-height:0">⋮</b></span>';
  var DOTSH = '<span class="k" style="color:#22106E"><b style="font-size:16px;line-height:0">⋯</b></span>';
  var BARS = '<span class="k" style="color:#22106E"><b style="font-size:16px;line-height:0">≡</b></span>';
  var bg = null, arrow = null;

  function el(html) { var d = document.createElement("div"); d.innerHTML = html; return d.firstChild; }
  function toast(t) { var d = el('<div class="kki-t" role="status"></div>'); d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 4200); }
  function close() { if (bg) { bg.remove(); bg = null; } if (arrow) { arrow.remove(); arrow = null; } }
  function sheet(title, body) {
    close();
    if (!document.getElementById("kki-css")) { var s = document.createElement("style"); s.id = "kki-css"; s.textContent = css; document.head.appendChild(s); }
    bg = el('<div class="kki-bg" role="dialog" aria-modal="true" aria-label="Ilovani o\'rnatish"><div class="kki"><h3><img src="/icons/icon-192.png" alt="">' + title + '</h3>' + body + '<button class="bt sf" data-kki-close>Yopish</button></div></div>');
    bg.addEventListener("click", function (e) { if (e.target === bg || e.target.closest("[data-kki-close]")) close(); });
    document.body.appendChild(bg);
    var cp = bg.querySelector("[data-kki-copy]");
    if (cp) cp.onclick = function () {
      var done = function () { cp.textContent = "Nusxa olindi ✓"; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(SITE).then(done, function () { prompt("Manzilni nusxalang:", SITE); });
      else prompt("Manzilni nusxalang:", SITE);
    };
    return bg;
  }
  function pointTo(where, text) {
    arrow = el('<div class="kki-arrow"></div>'); arrow.textContent = text;
    var s = arrow.style;
    if (where === "top-right") { s.top = "calc(10px + env(safe-area-inset-top))"; s.right = "10px"; }
    else if (where === "bottom") { if (bg) bg.querySelector(".kki").style.paddingBottom = "calc(74px + env(safe-area-inset-bottom))"; s.bottom = "calc(12px + env(safe-area-inset-bottom))"; s.left = "50%"; s.transform = "translateX(-50%)"; }
    else { s.top = "10px"; s.right = "60px"; }
    document.body.appendChild(arrow);
  }

  function open() {
    if (standalone()) { toast("Ilova allaqachon o'rnatilgan — siz hozir uning ichidasiz!"); return; }
    if (inApp) {
      var app = /Instagram/i.test(ua) ? "Instagram" : /Telegram/i.test(ua) ? "Telegram" : /FBAN|FBAV|FB_IAB/i.test(ua) ? "Facebook" : /TikTok|musical_ly/i.test(ua) ? "TikTok" : "Bu ilova";
      var steps;
      if (isAndroid) {
        var intent = "intent://" + location.host + "/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(SITE) + ";end";
        steps = '<p>' + app + ' ichida yuklab olish ishlamasligi mumkin. Saytni Chrome\'da oching — u yerda bitta bosishda yuklanadi.</p>' +
          '<a class="bt or" href="' + intent + '">Chrome\'da ochish</a>' +
          '<ol style="margin-top:14px"><li><span>Tugma ishlamasa: tepada o\'ngdagi ' + DOTS + ' belgisini bosing</span></li><li><span><b>«Brauzerda ochish»</b> yoki <b>«Open in Chrome»</b> ni tanlang</span></li><li><span>Ochilgan sahifada yana <b>«Ilovani yuklab olish»</b> tugmasini bosing</span></li></ol>';
        pointTo("top-right", "↗ shu yerda ⋮");
      } else {
        steps = '<p>' + app + ' ichidagi brauzer ilova o\'rnata olmaydi. Saytni Safari\'da oching.</p>' +
          '<ol><li><span>Pastda yoki tepada ' + DOTSH + ' yoki ' + SHARE + ' belgisini bosing</span></li><li><span><b>«Safari\'da ochish»</b> (Open in Safari / Open in browser) ni tanlang</span></li><li><span>Safari\'da yana <b>«Ilovani yuklab olish»</b> tugmasini bosing</span></li></ol>';
        pointTo("top-right", "↗ ⋯ ni bosing");
      }
      sheet("Brauzerda oching", steps + '<p style="margin:10px 0 0">Yoki manzilni nusxalab, brauzerga qo\'ying:</p><span class="url">' + SITE.replace(/^https:\/\//, "") + '</span><button class="bt sf" data-kki-copy>Manzilni nusxalash</button>');
      return;
    }
    if (deferred && !isAndroid) {
      var d = deferred; deferred = null;
      d.prompt();
      d.userChoice.then(function (c) { if (c && c.outcome === "accepted") toast("O'rnatilmoqda… Bir necha soniyada ekranda belgi paydo bo'ladi."); fire(); }).catch(function () {});
      return;
    }
    if (isIOS) {
      var notSafari = /CriOS|FxiOS|EdgiOS|OPiOS|YaBrowser/i.test(ua);
      sheet("iPhone/iPad'ga o'rnatish",
        '<p>Atigi 3 qadam — App Store kerak emas.</p><ol>' +
        '<li><span>Pastdagi (iPad\'da tepadagi) ' + SHARE + ' <b>«Ulashish»</b> tugmasini bosing' + (notSafari ? " (Chrome\'da: manzil satridagi " + SHARE + ")" : "") + '</span></li>' +
        '<li><span>Ro\'yxatni pastga suring va ' + PLUS + ' <b>«Bosh ekranga qo\'shish»</b> (Add to Home Screen) ni tanlang</span></li>' +
        '<li><span>Tepada o\'ngdagi <b>«Qo\'shish»</b> (Add) ni bosing. Tayyor — ekranda Kodify Kids belgisi paydo bo\'ladi!</span></li></ol>' +
        '<p style="margin:0">«Bosh ekranga qo\'shish» ko\'rinmasa, saytni <b>Safari</b>\'da oching.</p>');
      pointTo(isIPad ? "top-right" : "bottom", isIPad ? "↗ Ulashish" : "↓ Ulashish tugmasi");
      return;
    }
    if (isAndroid) { apk(); return; }
    if (false) {
      var menu = isSamsung ? BARS + " (pastda)" : DOTS + " (tepada o'ngda)";
      sheet("Telefonga o'rnatish",
        '<ol><li><span>Brauzer menyusini oching: ' + menu + '</span></li>' +
        '<li><span><b>«Ilovani o\'rnatish»</b> / <b>«Bosh ekranga qo\'shish»</b> (Install app / Add to Home screen) ni bosing</span></li>' +
        '<li><span><b>«O\'rnatish»</b> ni tasdiqlang. Ekranda Kodify Kids belgisi paydo bo\'ladi</span></li></ol>' +
        (isFirefox || isYandex ? "" : '<p style="margin:0">Menyuda bunday band bo\'lmasa, saytni <b>Google Chrome</b>\'da oching.</p>') +
        '<a class="bt or" href="intent://' + location.host + '/#Intent;scheme=https;package=com.android.chrome;end">Chrome\'da ochish</a>');
      pointTo(isSamsung ? "bottom" : "top-right", isSamsung ? "↓ ≡ menyu" : "↗ ⋮ menyu");
      return;
    }
    if (isMacSafari) {
      sheet("Mac'ga o'rnatish", '<ol><li><span>Yuqori menyuda <b>File (Fayl)</b> ni bosing</span></li><li><span><b>«Add to Dock» (Dock\'ka qo\'shish)</b> ni tanlang</span></li><li><span><b>Add</b> ni bosing — Kodify Kids Dock\'da ilova bo\'lib turadi</span></li></ol>');
      return;
    }
    if (isFirefox) {
      sheet("Kompyuterga o'rnatish", '<p>Firefox ilova o\'rnatishni qo\'llamaydi. Saytni <b>Google Chrome</b> yoki <b>Microsoft Edge</b>\'da oching va shu tugmani yana bosing.</p><span class="url">' + SITE.replace(/^https:\/\//, "") + '</span><button class="bt sf" data-kki-copy>Manzilni nusxalash</button>');
      return;
    }
    sheet("Kompyuterga o'rnatish",
      '<ol><li><span>Manzil satrining o\'ng tomonidagi ' + PLUS.replace("rect", "rect") + ' <b>«O\'rnatish»</b> belgisini bosing — yoki menyu ' + DOTS + ' → <b>«Saqlash va ulashish» → «Ilovani o\'rnatish»</b></span></li>' +
      '<li><span><b>«O\'rnatish» (Install)</b> ni tasdiqlang</span></li><li><span>Kodify Kids alohida oynada ochiladi, ish stolida belgisi paydo bo\'ladi</span></li></ol>' +
      '<p style="margin:0">Bunday band bo\'lmasa, sahifani yangilang (F5) yoki <b>Chrome / Edge</b>\'da oching.</p>');
  }

  function apk() {
    var a = document.createElement("a"); a.href = APK; a.download = "KodifyKids.apk"; document.body.appendChild(a); a.click(); a.remove();
    sheet("Yuklanmoqda…",
      '<p>Kodify Kids ilovasi (APK, juda kichik fayl) telefoningizga yuklanmoqda.</p><ol>' +
      '<li><span>Yuklab bo\'lingach, pastdagi xabarnomada yoki «Yuklanmalar»da <b>KodifyKids.apk</b> ni bosing</span></li>' +
      '<li><span>Telefon so\'rasa: <b>«Sozlamalar»</b> → <b>«Shu manbadan ruxsat berish»</b> ni yoqing (bir marta)</span></li>' +
      '<li><span><b>«O\'rnatish»</b> ni bosing. «Play Protect» ogohlantirsa: <b>«Batafsil» → «Baribir o\'rnatish»</b></span></li></ol>' +
      '<p style="margin:0 0 4px;font-size:14px">«Ilova o\'rnatilmadi» chiqsa: eski Kodify Kids ilovasini o\'chirib, qayta o\'rnating. Fayl ochilmasa, saytni <b>Chrome</b>\'da oching.</p>' +
      '<div style="background:#FFF4E5;border-radius:14px;padding:10px 12px;margin:8px 0;font-size:14px;line-height:1.4"><b>Samsung</b>da «Заблокировано неизвестное приложение» (<b>Автоблокировщик</b>) chiqsa:<br>' +
      '<b>Sozlamalar → Xavfsizlik va maxfiylik → Avtoblokirovka</b> (Настройки → Безопасность и конфиденциальность → Автоблокировщик) ni vaqtincha o\'chiring, ilovani o\'rnating va keyin qayta yoqing.<br>' +
      'Yoki o\'chirmasdan pastdagi <b>«Brauzer orqali o\'rnatish»</b> ni tanlang.</div>' +
      '<a class="bt or" href="' + APK + '" download>Qayta yuklab olish</a>' +
      (deferred ? '<button class="bt sf" data-kki-pwa>Brauzer orqali o\'rnatish (APK\'siz)</button>'
                : '<p style="margin:8px 0 0;font-size:14px"><b>Brauzer orqali o\'rnatish (APK\'siz):</b> Chrome menyusi <b>⋮</b> → <b>«Ilovani o\'rnatish»</b> yoki <b>«Bosh ekranga qo\'shish»</b>. Samsung Internet\'da: <b>☰ → «Добавить страницу на» → «Главный экран»</b>.</p>'));
    var b = bg && bg.querySelector("[data-kki-pwa]");
    if (b) b.onclick = function () { var d = deferred; deferred = null; close(); if (d) d.prompt(); };
  }

  window.KKInstall = { open: open, state: state, onChange: function (f) { listeners.push(f); try { f(state()); } catch (e) {} } };
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-install]"); if (b) { e.preventDefault(); open(); } });
  /* hide install buttons inside the installed app */
  function sync() { if (standalone()) document.querySelectorAll("[data-install]").forEach(function (b) { b.hidden = true; }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync); else sync();
})();
