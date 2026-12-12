/* Bilim shahri · English mode (10+): school speaking lessons with teacher Miss Lily,
   an English-speaking shop, and English small talk with friends in town.
   The "AI" here is a scripted dialogue engine: it listens (browser speech recognition),
   checks the answer against sentence patterns, remembers the child's name and gently
   corrects one-word answers into full sentences. No paid API, works offline-ish. */
(function () {
  const C = window.KCITY; if (!C) return;
  const $ = (id) => document.getElementById(id);
  const esc = C.esc, pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const LS = "kk_en_v1";
  let S = { on: null, unit: 0, name: "", full: "", age: "", from: "", day: "", talks: 0, talked: [] };
  try { Object.assign(S, JSON.parse(localStorage.getItem(LS)) || {}); } catch (e) {}
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} };
  const today = () => new Date(Date.now() + 5 * 36e5).toISOString().slice(0, 10);
  if (S.on === null) S.on = C.age() === "11";
  const isOn = () => !!S.on;

  /* ---------------- voice ---------------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canListen = !!SR;
  let voice = null;
  function pickVoice() { try { const vs = speechSynthesis.getVoices(); voice = vs.find((v) => /en-(US|GB)/i.test(v.lang) && /female|samantha|google us|zira|jenny|aria/i.test(v.name)) || vs.find((v) => /^en/i.test(v.lang)) || null; } catch (e) {} }
  try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; } catch (e) {}
  function speak(t, rate) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/[🎉👋😊🙂⭐]/gu, "")); u.lang = "en-US"; u.rate = rate || 0.9; if (voice) u.voice = voice; speechSynthesis.speak(u); } catch (e) {} }
  let rec = null;
  function listen(onPartial) {
    return new Promise((res) => {
      if (!canListen) return res(null);
      try { speechSynthesis.cancel(); } catch (e) {}
      let done = false, best = "";
      const r = rec = new SR(); r.lang = "en-US"; r.interimResults = true; r.maxAlternatives = 3; r.continuous = false;
      const fin = (v) => { if (done) return; done = true; clearTimeout(tm); try { r.stop(); } catch (e) {} rec = null; res(v); };
      const tm = setTimeout(() => fin(best || ""), 9000);
      r.onresult = (e) => { let t = ""; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; best = t; onPartial && onPartial(t); if (e.results[e.results.length - 1].isFinal) { const alts = [...e.results[e.results.length - 1]].map((a) => a.transcript); fin({ text: t, alts }); } };
      r.onerror = (e) => fin(e.error === "not-allowed" || e.error === "service-not-allowed" ? { denied: true } : (best || ""));
      r.onend = () => fin(best || "");
      try { r.start(); } catch (e) { fin(null); }
    });
  }
  const stopListen = () => { try { rec && rec.abort(); } catch (e) {} rec = null; };

  /* ---------------- tiny language engine ---------------- */
  const NUMW = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50 };
  function norm(t) {
    return " " + String(t || "").toLowerCase().replace(/[’`]/g, "'")
      .replace(/\bi'm\b/g, "i am").replace(/\bname's\b/g, "name is").replace(/\bit's\b/g, "it is").replace(/\bthat's\b/g, "that is")
      .replace(/\bdon't\b/g, "do not").replace(/\bcan't\b/g, "can not").replace(/\bcannot\b/g, "can not").replace(/\bwhat's\b/g, "what is")
      .replace(/\bfavourite\b/g, "favorite").replace(/\bcolour\b/g, "color").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim() + " ";
  }
  function numIn(t) {
    const n = norm(t); const d = n.match(/\b\d+\b/); if (d) return +d[0];
    let v = null; n.trim().split(" ").forEach((w, i, a) => { if (NUMW[w] != null) { const x = NUMW[w]; if (v != null && v >= 20 && x < 10) v += x; else if (v == null) v = x; } });
    return v;
  }
  const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
  const wordsAfter = (n, re) => { const m = n.match(re); return m ? m[1].trim() : ""; };
  // overlap of target words in what was said (for "repeat after me")
  function overlap(said, target) { const a = new Set(norm(said).trim().split(" ")), b = norm(target).trim().split(" ").filter((w) => w.length > 1); if (!b.length) return 0; return b.filter((w) => a.has(w)).length / b.length; }

  /* ---------------- school: lessons ---------------- */
  // each turn: q (teacher), uz (help), model(ctx) sample answer, test(n,raw) -> {ok, part, save}
  const yes = (n) => / yes /.test(n), no = (n) => / no /.test(n);
  const UNITS = [
    { t: "Introduce yourself", uz: "O'zingni tanishtir", turns: [
      { q: () => "Hello! I'm Miss Lily, your English teacher. What's your name?", uz: "Isming nima? «My name is ...» deb javob ber.", model: () => `My name is ${S.name || "Ali"}.`,
        test: (n, raw) => { const w = wordsAfter(n, / (?:my name is|i am|call me) ([a-z']+)/); if (w && !NUMW[w]) return { ok: 1, save: { name: cap(w) } }; const one = n.trim().split(" "); if (one.length <= 2 && one[0] && !/^(yes|no|hello|hi)$/.test(one[0])) return { part: 1, save: { name: cap(one[one.length - 1]) }, fix: () => `Good! Now say a full sentence: "My name is ${cap(one[one.length - 1])}."` }; return {}; },
        reply: () => `Nice to meet you, ${S.name}!` },
      { q: () => `${S.name || "Dear"}, what's your full name?`, uz: "To'liq ism-familiyang? «My full name is ... ...»", model: () => `My full name is ${S.name || "Ali"} Karimov.`,
        test: (n) => { const w = wordsAfter(n, / (?:my full name is|my name is|i am) ([a-z' ]+)/); if (w && w.split(" ").length >= 2) return { ok: 1, save: { full: w.split(" ").slice(0, 3).map(cap).join(" ") } }; if (w || n.trim().split(" ").length <= 3) return { part: 1, fix: () => `Almost! Say your name and surname: "My full name is ${S.name || "Ali"} Karimov."` }; return {}; },
        reply: () => `${S.full || S.name}. What a beautiful name!` },
      { q: () => "How old are you?", uz: "Necha yoshdasan? «I am ten years old.»", model: () => "I am ten years old.",
        test: (n, raw) => { const k = numIn(raw); if (k != null && / i am /.test(n)) return { ok: 1, save: { age: k } }; if (k != null) return { part: 1, save: { age: k }, fix: () => `Good! Now a full sentence: "I am ${k} years old."` }; return {}; },
        reply: () => `${S.age} years old? Super!` },
      { q: () => "Where are you from?", uz: "Qayerdansan? «I am from Uzbekistan.»", model: () => "I am from Uzbekistan.",
        test: (n) => { const w = wordsAfter(n, / (?:i am from|i come from|from) ([a-z]+)/); if (w && / (i am|i come) from /.test(n)) return { ok: 1, save: { from: cap(w) } }; if (w || / (uzbekistan|tashkent|samarkand|bukhara|andijan|fergana|namangan) /.test(n)) return { part: 1, fix: () => `Nice! Say: "I am from ${w ? cap(w) : "Uzbekistan"}."` }; return {}; },
        reply: () => `${S.from || "Uzbekistan"} is a great place!` },
    ]},
    { t: "My family", uz: "Mening oilam", turns: [
      { q: () => "Tell me about your family. How many people are in your family?", uz: "Oilangda necha kishi bor? «There are five people in my family.»", model: () => "There are five people in my family.",
        test: (n, raw) => { const k = numIn(raw); if (k != null && / (there are|we are|in my family) /.test(n)) return { ok: 1 }; if (k != null) return { part: 1, fix: () => `Good! Say: "There are ${k} people in my family."` }; return {}; }, reply: () => "That's a nice family!" },
      { q: () => "Do you have a brother or a sister?", uz: "Aka-uka yoki opa-singling bormi? «Yes, I have a brother.» / «No, I don't.»", model: () => "Yes, I have a brother.",
        test: (n) => { if (/ i have (a|one|two|three|\d+) (brother|sister|brothers|sisters) /.test(n) || / no i do not /.test(n) || / yes i do /.test(n)) return { ok: 1 }; if (yes(n) || no(n) || / (brother|sister) /.test(n)) return { part: 1, fix: () => `OK! Say a full sentence: "Yes, I have a sister." or "No, I don't."` }; return {}; }, reply: () => "Great!" },
      { q: () => "What's your mother's name?", uz: "Onangning ismi nima? «My mother's name is Malika.»", model: () => "My mother's name is Malika.",
        test: (n) => { if (/ (my mother'?s? name is|her name is|my mom'?s? name is) [a-z]+/.test(n)) return { ok: 1 }; if (n.trim().split(" ").length <= 2) return { part: 1, fix: () => `Lovely! Now: "My mother's name is ${cap(n.trim().split(" ").pop())}."` }; return {}; }, reply: () => "What a lovely name!" },
    ]},
    { t: "Things I like", uz: "Men yoqtiradigan narsalar", turns: [
      { q: () => "What's your favourite colour?", uz: "Sevimli rangingchi? «My favourite colour is blue.»", model: () => "My favourite colour is blue.",
        test: (n) => { const c = n.match(/ (red|blue|green|yellow|black|white|orange|purple|pink|brown|gray|grey) /); if (c && / (my favorite color is|i like) /.test(n)) return { ok: 1 }; if (c) return { part: 1, fix: () => `Good! Say: "My favourite colour is ${c[1]}."` }; return {}; }, reply: () => "Nice colour!" },
      { q: () => "What food do you like?", uz: "Qaysi taomni yaxshi ko'rasan? «I like plov.»", model: () => "I like plov.",
        test: (n) => { if (/ i (like|love) [a-z]+/.test(n)) return { ok: 1 }; if (n.trim().split(" ").length <= 2 && n.trim()) return { part: 1, fix: () => `Yummy! Say: "I like ${n.trim()}."` }; return {}; }, reply: () => "Yummy! I like it too." },
      { q: () => "What do you like to do after school?", uz: "Darsdan keyin nima qilishni yoqtirasan? «I like to play football.»", model: () => "I like to play football.",
        test: (n) => { if (/ i (like|love) (to )?[a-z]+/.test(n) || / i (play|read|draw|swim|watch|ride) /.test(n)) return { ok: 1 }; if (/ (football|games|draw|read|swim|play) /.test(n)) return { part: 1, fix: () => `Cool! Say: "I like to play football."` }; return {}; }, reply: () => "That sounds fun!" },
    ]},
    { t: "My day", uz: "Mening kunim", turns: [
      { q: () => "What time do you get up?", uz: "Soat nechada turasan? «I get up at seven o'clock.»", model: () => "I get up at seven o'clock.",
        test: (n, raw) => { const k = numIn(raw); if (/ i (get up|wake up) at /.test(n) && k != null) return { ok: 1 }; if (k != null) return { part: 1, fix: () => `Good! Say: "I get up at ${k} o'clock."` }; return {}; }, reply: () => "Early bird!" },
      { q: () => "How do you go to school?", uz: "Maktabga qanday borasan? «I go to school on foot.» / «by bus»", model: () => "I go to school by bus.",
        test: (n) => { if (/ i (go|get) to school (by|on) [a-z]+/.test(n) || / i walk to school /.test(n)) return { ok: 1 }; if (/ (bus|car|foot|bike|walk|taxi|metro) /.test(n)) return { part: 1, fix: () => `Right! Say: "I go to school by bus."` }; return {}; }, reply: () => "Good!" },
      { q: () => "What do you do in the evening?", uz: "Kechqurun nima qilasan? «I do my homework.»", model: () => "In the evening I do my homework.",
        test: (n) => { if (/ i [a-z]+ /.test(n) && n.trim().split(" ").length >= 3) return { ok: 1 }; if (n.trim()) return { part: 1, fix: () => `Say a full sentence, like: "I do my homework."` }; return {}; }, reply: () => "Very good!" },
    ]},
    { t: "Weather and seasons", uz: "Ob-havo va fasllar", turns: [
      { q: () => "What's the weather like today?", uz: "Bugun havo qanday? «It is sunny.»", model: () => "It is sunny today.",
        test: (n) => { const w = n.match(/ (sunny|rainy|cold|hot|warm|cloudy|snowy|windy|nice) /); if (w && / it is /.test(n)) return { ok: 1 }; if (w) return { part: 1, fix: () => `Yes! Say: "It is ${w[1]}."` }; return {}; }, reply: () => "Thank you!" },
      { q: () => "What's your favourite season?", uz: "Sevimli faslingchi? «My favourite season is summer.»", model: () => "My favourite season is summer.",
        test: (n) => { const w = n.match(/ (spring|summer|autumn|fall|winter) /); if (w && / (my favorite season is|i like) /.test(n)) return { ok: 1, save: { season: w[1] } }; if (w) return { part: 1, save: { season: w[1] }, fix: () => `Nice! Say: "My favourite season is ${w[1]}."` }; return {}; }, reply: () => "Me too!" },
      { q: () => "Why do you like it?", uz: "Nega? «Because I can swim.»", model: () => "Because I can swim.",
        test: (n) => { if (/ because /.test(n) && n.trim().split(" ").length >= 3) return { ok: 1 }; if (n.trim()) return { part: 1, fix: () => `Start with "because": "Because I can play outside."` }; return {}; }, reply: () => "Great answer!" },
    ]},
    { t: "I can, I want", uz: "Qila olaman, istayman", turns: [
      { q: () => "Can you swim?", uz: "Suza olasanmi? «Yes, I can.» / «No, I can't.»", model: () => "Yes, I can.",
        test: (n) => { if (/ (yes i can|no i can not|i can swim|i can not swim) /.test(n)) return { ok: 1 }; if (yes(n) || no(n)) return { part: 1, fix: () => `Good! Say: "Yes, I can." or "No, I can't."` }; return {}; }, reply: () => "OK!" },
      { q: () => "What can you do very well?", uz: "Nimani juda yaxshi qila olasan? «I can draw very well.»", model: () => "I can draw very well.",
        test: (n) => { if (/ i can [a-z]+/.test(n) && !/ i can not /.test(n)) return { ok: 1 }; if (n.trim()) return { part: 1, fix: () => `Say: "I can ... very well." For example: "I can sing very well."` }; return {}; }, reply: () => "Wow, that's cool!" },
      { q: () => "What do you want to be in the future?", uz: "Kelajakda kim bo'lmoqchisan? «I want to be a doctor.»", model: () => "I want to be a doctor.",
        test: (n) => { if (/ i want to be (a|an) [a-z]+/.test(n) || / i want to be [a-z]+/.test(n)) return { ok: 1 }; if (/ (doctor|teacher|pilot|programmer|engineer|driver|cook|artist|footballer|police) /.test(n)) return { part: 1, fix: () => `Great! Say: "I want to be a ${n.match(/ (doctor|teacher|pilot|programmer|engineer|driver|cook|artist|footballer|police) /)[1]}."` }; return {}; }, reply: () => "You can do it! I believe in you." },
    ]},
  ];

  /* ---------------- shared conversation panel ---------------- */
  const CSS = `
.en-chip{background:#fff;color:#22106E;border:0;font-weight:800}
.en-chip[aria-pressed=true]{background:#22106E;color:#fff}
.enc{display:flex;flex-direction:column;gap:10px}
.enc .who{display:flex;gap:10px;align-items:flex-end}
.enc .who svg{flex:none;width:64px;height:64px}
.enc .bub{flex:1}
.enc .bub.me{background:#DCFCE7;color:#14532D;margin-left:40px}
.enc .uz{font-size:14px;color:#5B5680;font-weight:700;margin:-2px 0 0}
.enc .model{background:#FFF7D6;border:2px dashed #F59E0B;border-radius:14px;padding:8px 12px;font:800 19px 'Baloo 2',sans-serif;color:#7C4A03}
.enc .ctl{display:flex;gap:8px;flex-wrap:wrap}
.enc .mic{flex:1 1 100%;min-height:64px;border-radius:20px;background:#5A2DFF;color:#fff;font:800 22px 'Baloo 2',sans-serif;box-shadow:0 5px 0 #3A1BB0;display:flex;align-items:center;justify-content:center;gap:10px}
.enc .mic.on{background:#E11D48;box-shadow:0 5px 0 #9F1239;animation:enp 1s infinite}
@keyframes enp{50%{transform:scale(1.03)}}
.enc .sm{flex:1;min-height:46px;border-radius:14px;background:#F2EEFF;color:#22106E;font-weight:800;font-size:15px}
.enc .heard{min-height:24px;font-weight:800;color:#5A2DFF;text-align:center}
.enc .typ{display:flex;gap:8px}.enc .typ input{flex:1}
.enc .typ button{border-radius:14px;background:#16A34A;color:#fff;font-weight:800;padding:0 16px}
.enc .ch{display:grid;gap:8px}
.enc .ch button{min-height:52px;border-radius:16px;background:#fff;border:3px solid #E6E0FA;color:#22106E;font:800 18px/1.15 'Baloo 2',sans-serif;padding:6px 10px;text-align:left}
.enc .ch button.ok{background:#DCFCE7;border-color:#16A34A}.enc .ch button.no{background:#FEE2E2;border-color:#DC2626}
.enc .steps{display:flex;gap:5px}.enc .steps i{flex:1;height:8px;border-radius:4px;background:#EEEAFB}.enc .steps i.ok{background:#16A34A}.enc .steps i.half{background:#F59E0B}.enc .steps i.cur{background:#5A2DFF}
.enc .price{display:flex;gap:8px;flex-wrap:wrap}.enc .price span{background:#F2EEFF;border-radius:12px;padding:6px 10px;font-weight:800;color:#22106E}
#enTalk{background:#0EA5E9}
`;
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);

  const TEACHER = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#FFE7F1"/><path d="M14 30c0-14 8-20 18-20s18 6 18 20v14H14z" fill="#8D5A2B"/><circle cx="32" cy="32" r="13" fill="#F4C29C"/><circle cx="27" cy="31" r="1.8" fill="#1D1442"/><circle cx="37" cy="31" r="1.8" fill="#1D1442"/><path d="M27 37q5 4 10 0" stroke="#C2410C" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="22" y="27" width="9" height="7" rx="3" fill="none" stroke="#5A2DFF" stroke-width="1.6"/><rect x="33" y="27" width="9" height="7" rx="3" fill="none" stroke="#5A2DFF" stroke-width="1.6"/><path d="M18 64c0-10 6-15 14-15s14 5 14 15" fill="#5A2DFF"/></svg>`;
  const MIC = `<svg width="26" height="26" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

  // A conversation: steps = [{who, line, uz, model, test, reply, choices}]
  function convo(kind, o) {
    const self = {
      kind, i: 0, res: [], tries: 0, typing: false, heard: "", listening: false,
      open() { this.i = 0; this.res = []; this.tries = 0; this.steps = o.steps(); this.ask(); },
      cur() { return this.steps[this.i]; },
      ask(extra) {
        if (this.i >= this.steps.length) return this.end();
        const s = this.cur(); this.line = extra || s.line(); this.heard = ""; this.typing = !canListen && !s.choices;
        this.render(); setTimeout(() => speak(this.line), 150);
      },
      render(me, showModel) {
        const s = this.cur();
        const steps = this.steps.map((_, k) => `<i class="${k < this.res.length ? (this.res[k] === 1 ? "ok" : "half") : k === this.i ? "cur" : ""}"></i>`).join("");
        let ctl = "";
        if (s.choices && !s.voice) {
          ctl = `<div class="ch" id="enCh">${s.choices.map((c, k) => `<button data-act="enpick" data-i="${k}">${esc(c)}</button>`).join("")}</div>`;
        } else if (this.typing) {
          ctl = `<div class="typ"><input id="enIn" autocomplete="off" autocapitalize="sentences" placeholder="Inglizcha yoz..." aria-label="Javob"><button data-act="ensend">OK</button></div><div class="ctl">${canListen ? `<button class="sm" data-act="enmode">🎤 Ovoz bilan</button>` : ""}<button class="sm" data-act="enhint">💡 Yordam</button><button class="sm" data-act="enagain">🔊 Qayta eshit</button></div>`;
        } else {
          ctl = `<button class="mic${this.listening ? " on" : ""}" data-act="enmic">${MIC}${this.listening ? "Gapir, eshityapman..." : "Bos va inglizcha gapir"}</button><div class="ctl"><button class="sm" data-act="enhint">💡 Yordam</button><button class="sm" data-act="enagain">🔊 Qayta eshit</button>${s.choices ? `<button class="sm" data-act="enchoices">📋 Variantlar</button>` : `<button class="sm" data-act="enmode">⌨️ Yozish</button>`}</div>`;
        }
        C.openPop(kind, `<div class="ph"><h2>${esc(o.title)}</h2><span class="pill">${this.i + 1}/${this.steps.length}</span></div>
          <div class="enc"><div class="steps">${steps}</div>
          <div class="who">${o.face(this.i)}<div class="bub en">${esc(this.line)}</div></div>
          ${s.uz && (showModel || this.tries > 0) ? `<p class="uz">${esc(s.uz)}</p>` : ""}
          ${s.math ? `<div class="price"><span>${esc(s.math)}</span></div>` : ""}
          ${showModel ? `<div class="model">${esc(s.model())}</div>` : ""}
          ${me ? `<div class="who"><div class="bub me">${esc(me)}</div></div>` : ""}
          <div class="heard" id="enHeard">${esc(this.heard)}</div>
          ${ctl}
          <button class="ghost" data-act="close">${esc(o.exit)}</button></div>`);
        const inp = $("enIn"); if (inp) { inp.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") this.submit(inp.value); }); inp.addEventListener("keyup", (e) => e.stopPropagation()); setTimeout(() => inp.focus(), 50); }
      },
      async click(act, b) {
        if (act === "again") return this.open();
        if (act === "enagain") return speak(this.line, 0.8);
        if (act === "enhint") { this.render(null, true); speak(this.cur().model(), 0.85); return; }
        if (act === "enchoices") { this.cur().voice = false; return this.render(); }
        if (act === "enmode") { this.typing = !this.typing; return this.render(); }
        if (act === "ensend") { const v = ($("enIn") || {}).value; return this.submit(v); }
        if (act === "enpick") { const s = this.cur(), k = +b.dataset.i; [...$("enCh").children].forEach((x, j) => { x.disabled = true; if (j === s.answer) x.classList.add("ok"); else if (j === k) x.classList.add("no"); }); return this.submit(s.choices[k], k === s.answer); }
        if (act === "enmic") {
          if (this.listening) { stopListen(); return; }
          this.listening = true; this.render();
          const r = await listen((t) => { this.heard = t; const h = $("enHeard"); if (h) h.textContent = t; });
          this.listening = false;
          if (C.st().popKind !== kind) return;
          if (r && r.denied) { this.typing = true; C.toast("Mikrofonga ruxsat berilmadi. Javobni yozib yubor.", 3200); return this.render(); }
          const text = r && (r.text || (typeof r === "string" ? r : "")) || "";
          if (!text.trim()) { this.heard = "Eshitmadim. Yana bir bor bos va balandroq gapir."; return this.render(); }
          let use = text;
          if (r.alts) { for (const a of r.alts) { if (this.cur().test(norm(a), a).ok) { use = a; break; } } }
          return this.submit(use);
        }
      },
      submit(text, forced) {
        text = String(text || "").trim(); if (!text) return;
        const s = this.cur(); const n = norm(text);
        let r = forced === true ? { ok: 1 } : forced === false ? {} : s.test(n, text);
        if (this.repeat) { r = overlap(text, s.model()) >= 0.6 || r.ok ? { ok: 1, repeated: 1 } : {}; }
        if (r.save) Object.assign(S, r.save), save();
        if (r.ok) {
          const score = this.tries === 0 && !this.repeat ? 1 : 0.5;
          this.res.push(score); C.ding(); window.KKXP && KKXP(1,"eng"); const coin = score === 1 ? o.coin : Math.ceil(o.coin / 2); C.addCoins(coin);
          const rep = (s.reply ? s.reply() : pick(["Great!", "Well done!", "Excellent!"])) + (score === 1 ? "" : "");
          this.tries = 0; this.repeat = false; this.line = rep;
          this.render(text); const h = $("enHeard"); if (h) { h.textContent = pick(["Barakalla! ", "Zo'r! ", "Ajoyib! "]) + "+" + coin + " tanga"; h.style.color = "#15803D"; }
          const ctl = document.querySelector(".enc .mic, .enc .ch, .enc .typ"); if (ctl) ctl.style.visibility = "hidden";
          speak(rep); const at = this.i;
          setTimeout(() => { if (C.st().popKind !== kind || this.i !== at) return; this.i++; this.ask(this.i < this.steps.length ? rep + " " + this.cur().line() : null); }, 1700);
          return;
        }
        C.buzz(); this.tries++;
        if (r.part && r.fix) { this.line = r.fix(); this.render(text); speak(this.line); return; }
        if (s.choices && s.voice && this.tries >= 2) { s.voice = false; this.line = "Choose the right answer: " + s.line(); this.render(text); speak(this.line); return; }
        if (this.tries >= 2 || (s.choices && !s.voice)) {
          if (s.choices && !s.voice) { this.res.push(0); this.tries = 0; this.line = "The right answer is: " + s.choices[s.answer]; this.render(text); speak(this.line); const at = this.i; setTimeout(() => { if (C.st().popKind !== kind || this.i !== at) return; this.i++; this.ask(); }, 2600); return; }
          this.repeat = true; this.line = `Listen and repeat after me: "${s.model()}"`; this.render(text, true); speak(this.line, 0.85); return;
        }
        this.line = pick(["Hmm, try again, please.", "Sorry, I didn't understand. Can you say it again?", "Almost! Try one more time."]) + " " + s.line();
        this.render(text); speak(this.line);
      },
      end() {
        stopListen();
        const sc = this.res.reduce((a, b) => a + b, 0), max = this.steps.length, pass = sc >= max * 0.6;
        o.done && o.done(pass, sc, max);
        const msg = o.endMsg(pass, sc, max);
        C.openPop(kind, `<h2>${esc(msg.t)}</h2><p class="sub">${esc(msg.s)}</p><button class="big org" data-act="again">${esc(o.again)}</button><button class="ghost" data-act="close">Shaharga qaytish</button>`);
        if (pass) C.confetti();
        speak(msg.en || "Well done!");
      },
    };
    return self;
  }

  /* ---------------- school ---------------- */
  C.PL.en_school = convo("en_school", {
    title: "English class · Miss Lily", exit: "Darsdan chiqish", coin: 8, again: "Keyingi dars", face: () => TEACHER,
    steps() { const U = UNITS[S.unit % UNITS.length]; this.title = `English class · ${U.t}`; return U.turns.map((t) => ({ line: t.q, uz: t.uz, model: t.model, test: t.test, reply: t.reply })); },
    done(pass) { if (pass) { S.unit++; save(); C.progress("school"); } },
    endMsg(pass, sc, max) { const nm = S.name ? ", " + S.name : ""; return pass ? { t: "Speaking topshirildi!", s: `${Math.round(sc * 10) / 10} / ${max} ball. Keyingi darsda yangi mavzu: «${UNITS[S.unit % UNITS.length].t}».`, en: `Excellent work${nm}! See you in the next lesson.` } : { t: "Yana bir urinish!", s: `${Math.round(sc * 10) / 10} / ${max} ball. Dars o'tilishi uchun ko'proq to'liq gap bilan javob ber.`, en: `Good try${nm}! Let's practise again.` }; },
  });

  /* ---------------- shop ---------------- */
  const GOODS = [["apple", "apples", "🍎", 2], ["banana", "bananas", "🍌", 3], ["orange", "oranges", "🍊", 2], ["bottle of water", "bottles of water", "💧", 4], ["ice cream", "ice creams", "🍦", 5], ["sandwich", "sandwiches", "🥪", 6], ["cake", "cakes", "🍰", 7], ["pencil", "pencils", "✏️", 3], ["notebook", "notebooks", "📒", 5]];
  const CUSTOMERS = ["Tom", "Emma", "Jack", "Lucy", "Sam", "Mia"];
  function shopSteps() {
    const [one, many, ic, price] = pick(GOODS), k = 2 + Math.floor(Math.random() * 3), tot = k * price, nm = pick(CUSTOMERS), you = S.name ? ` ${S.name}` : "";
    const shopStep = (line, uz, model, test, choices, answer) => ({ line: () => line, uz, model: () => model, test, choices, answer, voice: !!(canListen && Math.random() < 0.0) });
    const greetOpts = shuf(["Hello! How can I help you?", "Goodbye! See you!", "I am ten years old."]);
    const haveOpts = shuf([`Yes, we have ${many}. How many do you want?`, `No, I am a ${one}.`, `Yes, I like football.`]);
    const priceOpts = shuf([`That's ${tot} coins, please.`, `That's ${tot + price} coins, please.`, `That's ${Math.max(1, tot - price)} coins, please.`]);
    const byeOpts = shuf(["Thank you! Have a nice day!", "Nice to meet you too!", "Yes, I can swim."]);
    const steps = [
      { line: () => `Hi${you}! Good morning!`, uz: "Xaridor salom berdi. Salomlash va yordam taklif qil: «Hello! How can I help you?»", model: () => "Hello! How can I help you?",
        test: (n) => / (hello|hi|good morning) /.test(n) && / (help|can i) /.test(n) ? { ok: 1 } : / (hello|hi|good morning) /.test(n) ? { part: 1, fix: () => `Hello! (Add: "How can I help you?")` } : {}, choices: greetOpts, answer: greetOpts.indexOf("Hello! How can I help you?") },
      { line: () => `Do you have ${many}?`, uz: `Xaridor ${ic} so'rayapti. «Yes, we have ${many}. How many do you want?»`, model: () => `Yes, we have ${many}. How many do you want?`,
        test: (n) => yes(n) && / how many /.test(n) ? { ok: 1 } : yes(n) ? { part: 1, fix: () => `Good. Now ask: "How many do you want?"` } : {}, choices: haveOpts, answer: haveOpts.indexOf(`Yes, we have ${many}. How many do you want?`) },
      { line: () => `${cap(Object.keys(NUMW)[k])} ${many}, please. How much is it?`, uz: `${k} ta × ${price} tanga = ? «That's ... coins, please.»`, model: () => `That's ${tot} coins, please.`,
        test: (n, raw) => { const v = numIn(raw); return v === tot ? { ok: 1 } : v != null ? {} : {}; }, choices: priceOpts, answer: priceOpts.indexOf(`That's ${tot} coins, please.`), math: `${ic} ${one}: ${price} tanga` },
      { line: () => `Here you are. Thank you!`, uz: "Xayrlash: «Thank you! Have a nice day!»", model: () => "Thank you! Have a nice day!",
        test: (n) => / (thank|thanks) /.test(n) && / (nice day|goodbye|bye|see you|come again) /.test(n) ? { ok: 1 } : / (thank|thanks|bye|goodbye) /.test(n) ? { ok: 1 } : {}, choices: byeOpts, answer: byeOpts.indexOf("Thank you! Have a nice day!") },
    ];
    steps.customer = nm; steps.goods = { one, many, ic, price };
    return steps;
  }
  let shopMode = "voice";
  const shopC = convo("en_shop", {
    title: "Shop · cashier", exit: "Do'kondan chiqish", coin: 5, again: "Keyingi xaridor", face: (i) => C.face(3 + i),
    steps() { const s = shopSteps(); this.title = `Shop · ${s.customer} (${s.goods.ic} ${s.goods.price} coins)`; if (canListen && shopMode === "voice") s.forEach((x) => (x.voice = true)); return s; },
    done(pass) { if (pass) C.progress("shop"); },
    endMsg(pass, sc, max) { return pass ? { t: "Customer is happy!", s: `Xaridor xursand ketdi. ${Math.round(sc * 10) / 10} / ${max} ball.`, en: "Thank you! Goodbye!" } : { t: "Xaridor hayron qoldi", s: `${Math.round(sc * 10) / 10} / ${max}. Yana urinib ko'r: inglizcha to'liq gap bilan javob ber.`, en: "Hmm. Let's try again." }; },
  });
  C.PL.en_shop = shopC;

  /* ---------------- friends in town ---------------- */
  const SMALL = [
    () => ({ q: `Hi! I'm ${pick(["Aziz", "Lola", "Tom", "Emma", "Sardor", "Mia"])}. What's your name?`, o: [`Hi! My name is ${S.name || "Ali"}.`, "I am eight o'clock.", "Yes, it is a cat."], a: 0 }),
    () => ({ q: "How are you today?", o: ["I'm fine, thank you. And you?", "I'm from a banana.", "It is a pencil."], a: 0 }),
    () => ({ q: "Do you want to play football with us?", o: ["Yes, let's play!", "My name is blue.", "I am a apple."], a: 0 }),
    () => ({ q: "What's your favourite game?", o: ["My favourite game is hide and seek.", "I have two brothers.", "It is Monday morning."], a: 0 }),
    () => ({ q: "Where are you going?", o: ["I'm going to the park.", "I am ten years.", "Yes, I do bananas."], a: 0 }),
    () => ({ q: "Can you help me, please? I can't find the school.", o: ["Sure! The school is over there.", "No, thank you, I'm full.", "My mother is a doctor."], a: 0 }),
    () => ({ q: "I like your hat! Where did you buy it?", o: ["Thank you! I bought it at the shop.", "I am from my hat.", "Good night!"], a: 0 }),
    () => ({ q: "Let's go to the cafe! Are you hungry?", o: ["Yes, I'm hungry. Let's go!", "Yes, I am a cafe.", "No, it is raining apples."], a: 0 }),
  ];
  function friendSteps(nm) {
    const a = pick(SMALL)(), b = pick(SMALL.filter((x) => x !== a))();
    return [a, b].map((x) => { const o = shuf(x.o); return { line: () => x.q, uz: "Do'stingga inglizcha javob ber.", model: () => x.o[0], test: (n) => overlap(n, x.o[0]) >= 0.5 ? { ok: 1 } : {}, choices: o, answer: o.indexOf(x.o[0]), voice: canListen }; });
  }
  let friendNpc = null;
  const friendC = convo("en_friend", {
    title: "Friend", exit: "Xayr deyish", coin: 3, again: "Yana gaplashish", face: (i) => C.face(i + 1),
    steps() { const nm = friendNpc ? friendNpc.name : "Friend"; this.title = `${nm} bilan suhbat`; return friendSteps(nm); },
    done(pass) { daily(); S.talks++; if (friendNpc) S.talked.push(friendNpc.id); save(); },
    endMsg(pass) { return pass ? { t: "New friend!", s: "Inglizcha suhbat zo'r chiqdi! Shaharda boshqa bolalar bilan ham gaplash.", en: "See you later!" } : { t: "See you!", s: "Keyingi safar to'g'ri javob tanla yoki gapir.", en: "Bye!" }; },
  });
  C.PL.en_friend = friendC;
  function daily() { if (S.day !== today()) { S.day = today(); S.talks = 0; S.talked = []; save(); } }

  /* ---------------- routing: English mode replaces school & shop ---------------- */
  const orig = { school: C.PL.school, shop: C.PL.shop };
  C.PL.school = { open() { if (isOn()) { shopMode = "voice"; return C.PL.en_school.open(); } return orig.school.open(); }, click(a, b) { return orig.school.click(a, b); } };
  C.PL.shop = { open() { if (isOn()) return shopC.open(); return orig.shop.open(); }, click(a, b) { return orig.shop.click(a, b); } };

  /* ---------------- chat phrases with other players ---------------- */
  const EN_PHR = ["Hello!", "How are you?", "Follow me!", "Let's race!", "Thank you!", "Goodbye!", "Nice to meet you!", "Let's play!"];
  const base = C.PHR.length; EN_PHR.forEach((p) => C.PHR.push(p));
  function buildPhr() { const idx = isOn() ? EN_PHR.map((_, i) => base + i) : [...Array(base).keys()]; $("phr").innerHTML = idx.map((i) => `<button data-i="${i}">${esc(C.PHR[i])}</button>`).join(""); }

  /* ---------------- HUD toggle ---------------- */
  const chip = document.createElement("button"); chip.className = "chip en-chip"; chip.id = "cEn"; chip.type = "button";
  const setChip = () => { chip.setAttribute("aria-pressed", isOn()); chip.textContent = isOn() ? "EN · English" : "EN"; chip.title = "English rejimi"; };
  const coinsEl = $("cCoins"); coinsEl.parentNode.insertBefore(chip, coinsEl.nextSibling);
  chip.onclick = () => { S.on = !S.on; save(); setChip(); buildPhr(); C.toast(S.on ? "English rejimi: maktab, do'kon va do'stlar inglizcha gapiradi!" : "English rejimi o'chirildi.", 3000); };
  setChip(); buildPhr();

  /* ---------------- talk to people nearby ---------------- */
  const talk = document.createElement("button"); talk.className = "act"; talk.id = "enTalk"; talk.hidden = true;
  const act = $("act"); act.parentNode.insertBefore(talk, act);
  let nearNpc = null, greetT = 0;
  setInterval(() => {
    const s = C.st();
    if (!isOn() || s.paused || !s.started || s.near) { if (!talk.hidden) talk.hidden = true; nearNpc = null; return; }
    daily();
    let best = null, bd = 4.2;
    for (const n of C.NPCS) { if (!n.C || !n.C.g || !n.C.g.visible) continue; const d = Math.hypot(n.C.g.position.x - C.P.pos.x, n.C.g.position.z - C.P.pos.z); if (d < bd) { bd = d; best = n; } }
    if (best !== nearNpc) {
      nearNpc = best;
      if (!best) talk.hidden = true;
      else {
        talk.hidden = false; const said = S.talked.includes(best.id);
        talk.innerHTML = `Gaplashish<small>${esc(best.name)}${said ? "" : " · inglizcha"}</small>`;
        if (performance.now() - greetT > 6000) { greetT = performance.now(); C.bubble("en" + best.id, best.C.g, pick(["Hi!", "Hello!", "Hey, how are you?", "Hi! Let's talk!"]), 2500); }
      }
    }
  }, 300);
  talk.onclick = () => { if (!nearNpc) return; friendNpc = nearNpc; if (S.talks >= 12) { C.toast("Bugun juda ko'p suhbatlashding! Ertaga yana gaplash.", 2800); return; } friendC.open(); };

  if (/[?&]test/.test(location.search)) window.__en = { S: () => S, on: (v) => { S.on = v; setChip(); buildPhr(); }, norm, numIn, UNITS, test: (u, t, txt) => UNITS[u].turns[t].test(norm(txt), txt), school: () => C.PL.school.open(), shop: () => C.PL.shop.open(), friend: () => { friendNpc = C.NPCS[0]; friendC.open(); }, cur: () => C.st().popKind, submit: (t) => C.PL[C.st().popKind].submit(t), canListen };
})();
