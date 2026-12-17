/* Kodify Kids: umumiy savol generatori (matematika, ingliz tili, mantiq).
   KQ.next({d, n, mix}) -> {t: savol matni, o: [variantlar], a: to'g'ri variant indeksi, k: tur}
   d: qiyinlik 0..10, n: variantlar soni (2..4), mix: "all" | "math" | "eng" | "rus"
   mix berilmasa (yoki "all") Sozlamalardagi "Fan" tanlovi (localStorage kodify-subj) ishlatiladi. */
(function () {
  var LS = "kodify-age", LSS = "kodify-subj", SUBJP = "all";
  try { SUBJP = localStorage.getItem(LSS) || "all"; } catch (e) {}
  var AGE = "8";
  try { AGE = localStorage.getItem(LS) || "8"; } catch (e) {}
  var R = Math.random;
  function mulberry(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ri(a, b) { return a + Math.floor(R() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(R() * a.length)]; }
  function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  var NOPT = 3;
  var WORDS = [["apple","olma"],["cat","mushuk"],["dog","it"],["bird","qush"],["fish","baliq"],["horse","ot"],["cow","sigir"],["red","qizil"],["blue","ko'k"],["green","yashil"],["yellow","sariq"],["white","oq"],["black","qora"],["book","kitob"],["pen","ruchka"],["school","maktab"],["teacher","o'qituvchi"],["friend","do'st"],["mother","ona"],["father","ota"],["water","suv"],["bread","non"],["milk","sut"],["house","uy"],["sun","quyosh"],["moon","oy"],["star","yulduz"],["tree","daraxt"],["flower","gul"],["big","katta"],["small","kichik"],["happy","xursand"],["fast","tez"],["cold","sovuq"],["hot","issiq"],["one","bir"],["two","ikki"],["three","uch"],["five","besh"],["ten","o'n"],["head","bosh"],["hand","qo'l"],["eye","ko'z"],["rain","yomg'ir"],["snow","qor"],["car","mashina"],["ball","to'p"],["window","deraza"],["door","eshik"],["chair","stul"]];
  var VERBS = [["go","went"],["see","saw"],["eat","ate"],["run","ran"],["write","wrote"],["have","had"],["make","made"],["take","took"],["come","came"],["drink","drank"],["swim","swam"],["sing","sang"]];
  var SENT = [["I ___ a student.","am",["is","are","be"]],["She ___ my sister.","is",["am","are","be"]],["They ___ my friends.","are",["is","am","be"]],["He ___ football every day.","plays",["play","playing","to play"]],["We ___ to school yesterday.","went",["go","goes","going"]],["There ___ two cats.","are",["is","am","be"]],["My dog ___ very fast.","runs",["run","running","to run"]],["I can ___ English.","speak",["speaks","speaking","spoke"]]];

  function numQ(t, ans, kind) {
    var spread = Math.max(3, Math.ceil(Math.abs(ans) * 0.15));
    var c = [];
    for (var i = 1; i <= spread; i++) { c.push(ans + i); if (ans - i >= 0) c.push(ans - i); }
    var o = [String(ans)];
    shuf(c).forEach(function (v) { if (o.length < NOPT && o.indexOf(String(v)) < 0) o.push(String(v)); });
    o = shuf(o);
    return { t: t, o: o, a: o.indexOf(String(ans)), k: kind || "math" };
  }
  function txtQ(t, ans, wrong, kind) {
    var w = [];
    shuf(wrong).forEach(function (x) { if (x !== ans && w.indexOf(x) < 0 && w.length < NOPT - 1) w.push(x); });
    var o = shuf([ans].concat(w));
    return { t: t, o: o, a: o.indexOf(ans), k: kind };
  }
  function math(d) {
    var t = R();
    if (AGE === "6") {
      var m = 5 + Math.min(15, Math.floor(d * 1.5));
      if (t < 0.45) { var a = ri(1, m - 1), b = ri(1, Math.max(1, m - a)); return numQ(a + " + " + b + " = ?", a + b); }
      if (t < 0.85) { var a2 = ri(2, m + 2), b2 = ri(1, a2); return numQ(a2 + " − " + b2 + " = ?", a2 - b2); }
      var x = ri(1, 9), y = ri(1, 9); if (x === y) y = x === 9 ? 8 : x + 1;
      return txtQ("Qaysi son katta: " + x + " yoki " + y + "?", String(Math.max(x, y)), [String(Math.min(x, y)), String(x + y), String(Math.abs(x - y) + 10), String(x * y + 2), "0"], "logic");
    }
    if (AGE === "8") {
      if (t < 0.3) { var p = ri(10, 40 + d * 6), q = ri(5, 30 + d * 5); return R() < 0.5 ? numQ(p + " + " + q + " = ?", p + q) : numQ((p + q) + " − " + q + " = ?", p); }
      if (t < 0.75) { var top = Math.min(10, 3 + Math.ceil(d / 1.5)), f = ri(2, top), g = ri(2, 10); return numQ(f + " × " + g + " = ?", f * g); }
      var dv = ri(2, 9), qu = ri(2, 9); return numQ((dv * qu) + " : " + dv + " = ?", qu);
    }
    if (t < 0.2) { var s1 = ri(100, 500), s2 = ri(50, 400); return R() < 0.5 ? numQ(s1 + " + " + s2 + " = ?", s1 + s2) : numQ((s1 + s2) + " − " + s2 + " = ?", s1); }
    if (t < 0.38) { var m1 = ri(11, 25), m2 = ri(3, 12); return numQ(m1 + " × " + m2 + " = ?", m1 * m2); }
    if (t < 0.54) { var xx = ri(3, 20), bb = ri(2, 30); return numQ("x + " + bb + " = " + (xx + bb) + ".   x = ?", xx); }
    if (t < 0.7) { var pc = pick([10, 20, 25, 50]), nn = pick([20, 40, 60, 80, 100, 120, 200]); return numQ(nn + " ning " + pc + "% i = ?", nn * pc / 100); }
    if (t < 0.85) { var den = pick([2, 3, 4, 5]), whole = den * ri(2, 12); return numQ(whole + " ning 1/" + den + " qismi = ?", whole / den); }
    var a3 = ri(2, 9), b3 = ri(2, 9), c3 = ri(1, 9); return numQ(a3 + " + " + b3 + " × " + c3 + " = ?", a3 + b3 * c3);
  }
  function eng() {
    if (AGE === "11" && R() < 0.5) {
      if (R() < 0.5) { var v = pick(VERBS); return txtQ("\"" + v[0] + "\" fe'lining o'tgan zamon shakli?", v[1], VERBS.filter(function (z) { return z !== v; }).map(function (z) { return z[1]; }).concat([v[0] + "ed"]), "eng"); }
      var s = pick(SENT); return txtQ(s[0], s[1], s[2], "eng");
    }
    var w = pick(WORDS), others = WORDS.filter(function (z) { return z !== w; });
    if (R() < 0.5) return txtQ("\"" + w[0] + "\" o'zbekchasi nima?", w[1], others.map(function (z) { return z[1]; }), "eng");
    return txtQ("\"" + w[1] + "\" inglizchasi nima?", w[0], others.map(function (z) { return z[0]; }), "eng");
  }
  var RUW = [["мама","ona","👩"],["папа","ota","👨"],["кошка","mushuk","🐱"],["собака","it","🐶"],["дом","uy","🏠"],["школа","maktab","🏫"],["книга","kitob","📕"],["яблоко","olma","🍎"],["вода","suv","💧"],["хлеб","non","🍞"],["солнце","quyosh","☀️"],["машина","mashina","🚗"],["мяч","to'p","⚽"],["птица","qush","🐦"],["рыба","baliq","🐟"],["молоко","sut","🥛"],["цветок","gul","🌸"],["дерево","daraxt","🌳"],["луна","oy","🌙"],["ручка","ruchka","🖊️"],["друг","do'st","🤝"],["стол","stol","🍽️"]];
  var RUN = ["ноль","один","два","три","четыре","пять","шесть","семь","восемь","девять","десять"];
  var RUC = [["красный","qizil"],["синий","ko'k"],["зелёный","yashil"],["жёлтый","sariq"],["белый","oq"],["чёрный","qora"]];
  var RUP = [["Привет!","Salom!"],["Спасибо!","Rahmat!"],["Пока!","Xayr!"],["Как дела?","Ishlar qalay?"],["Доброе утро!","Xayrli tong!"],["Пожалуйста.","Marhamat."],["Извините.","Kechirasiz."],["Как тебя зовут?","Isming nima?"],["Я люблю маму.","Men onamni yaxshi ko'raman."],["Сколько стоит?","Qancha turadi?"]];
  var RUG = [["Я ___ в школу.","иду",["идёт","идут","идём"]],["Он ___ книгу.","читает",["читаю","читают","читаем"]],["Мы ___ в футбол.","играем",["играет","играю","играют"]],["Они ___ песню.","поют",["поёт","пою","поём"]],["Ты ___ по-русски?","говоришь",["говорю","говорит","говорим"]],["Она ___ молоко.","пьёт",["пью","пьют","пьём"]]];
  var RUGEN = [["мама","моя"],["папа","мой"],["кошка","моя"],["дом","мой"],["книга","моя"],["яблоко","моё"],["солнце","моё"],["друг","мой"],["машина","моя"],["молоко","моё"],["мяч","мой"],["дерево","моё"]];
  function rus() {
    var t = R(), w = pick(RUW), oth = RUW.filter(function (z) { return z !== w; });
    if (AGE === "6") {
      if (t < 0.4) return txtQ(w[2] + " — ruschasi qanday?", w[0], oth.map(function (z) { return z[0]; }), "rus");
      if (t < 0.7) return txtQ("«" + w[0] + "» qaysi rasm?", w[2], oth.map(function (z) { return z[2]; }), "rus");
      var n = ri(1, 10); return txtQ(n + " — ruschasi qanday?", RUN[n], RUN.slice(1).filter(function (z) { return z !== RUN[n]; }), "rus");
    }
    if (AGE === "11" && t < 0.35) { var g = pick(RUG); return txtQ(g[0], g[1], g[2], "rus"); }
    if (t < 0.25) return txtQ("«" + w[0] + "» o'zbekchasi nima?", w[1], oth.map(function (z) { return z[1]; }), "rus");
    if (t < 0.45) return txtQ(w[2] + " «" + w[1] + "» — ruschasi qanday?", w[0], oth.map(function (z) { return z[0]; }), "rus");
    if (t < 0.6) { var p = pick(RUP); return R() < 0.5 ? txtQ("«" + p[0] + "» — nima degani?", p[1], RUP.map(function (z) { return z[1]; }), "rus") : txtQ("«" + p[1] + "» — ruscha qanday?", p[0], RUP.map(function (z) { return z[0]; }), "rus"); }
    if (t < 0.75) { var c = pick(RUC); return txtQ("«" + c[0] + "» qaysi rang?", c[1], RUC.map(function (z) { return z[1]; }), "rus"); }
    if (t < 0.88) { var ge = pick(RUGEN); return txtQ("___ " + ge[0] + " — qaysi so'z mos?", ge[1], ["мой", "моя", "моё"], "rus"); }
    var m = ri(1, 10); return txtQ(m + " — ruschasi qanday?", RUN[m], RUN.slice(1).filter(function (z) { return z !== RUN[m]; }), "rus");
  }
  function logic() {
    var st = ri(1, 9), step = AGE === "6" ? ri(1, 3) : ri(2, 9);
    var seq = [0, 1, 2, 3].map(function (i) { return st + i * step; });
    return numQ(seq.slice(0, 3).join(", ") + ", ?", seq[3], "logic");
  }
  window.KQ = {
    ages: [["6", "6–7 yosh"], ["8", "8–10 yosh"], ["11", "11–12 yosh"]],
    age: function () { return AGE; },
    setAge: function (a) { AGE = String(a); try { localStorage.setItem(LS, AGE); } catch (e) {} },
    seed: function (s) { R = s == null ? Math.random : mulberry(s); },
    subjects: [["all", "Aralash"], ["math", "Matematika"], ["eng", "Ingliz tili"], ["rus", "Rus tili"]],
    subj: function () { return SUBJP; },
    setSubj: function (v) { SUBJP = String(v || "all"); try { localStorage.setItem(LSS, SUBJP); } catch (e) {} },
    next: function (o) {
      o = o || {}; NOPT = Math.max(2, Math.min(4, o.n || 3));
      var saved = AGE; if (o.age) AGE = String(o.age);
      try {
        var d = o.d || 0, mix = o.mix && o.mix !== "all" ? o.mix : SUBJP, r = R();
        if (mix === "math") return math(d);
        if (mix === "eng") return eng(d);
        if (mix === "rus") return rus(d);
        return r < 0.5 ? math(d) : r < 0.75 ? eng(d) : r < 0.9 ? rus(d) : logic(d);
      } finally { AGE = saved; }
    }
  };
})();
