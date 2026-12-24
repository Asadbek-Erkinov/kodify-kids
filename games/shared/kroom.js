/* Kodify Kids: internet orqali ulanish (sinf va duel o'yinlari uchun).
   Claude ichida sahifa o'zining "room" imkoniyatidan foydalanadi; oddiy saytda (Vercel)
   esa shu fayl o'sha API'ni PeerJS (WebRTC) orqali taqlid qiladi:
     const room = await claude.use("room");
     const rm = await room.join("nom", {hub:true});   // ustoz yoki o'yin ochuvchi hub bo'ladi
     rm.presence({...}); rm.peers(); rm.onPeers(fn); rm.leave();
   Ma'lumotlar qurilmalar orasida to'g'ridan-to'g'ri yuboriladi; PeerJS serveri faqat
   ularni bir-biriga tanishtiradi. Har 2.5 soniyada "tirikman" signali yuboriladi, shuning
   uchun kimdir sahifani yopsa, boshqalar buni ~10 soniyada biladi. */
(function () {
  if (window.claude && window.claude.use) return;
  var PFX = "kodifykids-v1-";
  var ICE = { config: { iceServers: [
    { urls: ["stun:stun.l.google.com:19302", "stun:global.stun.twilio.com:3478"] },
    { urls: ["turn:openrelay.metered.ca:80", "turn:openrelay.metered.ca:443", "turn:openrelay.metered.ca:443?transport=tcp"], username: "openrelayproject", credential: "openrelayproject" }
  ] } };
  var BEAT = 2500, DEAD = 9000;
  var loading = null;
  function lib() {
    if (window.Peer) return Promise.resolve();
    if (!loading) loading = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";
      s.onload = function () { res(); };
      s.onerror = function () { loading = null; rej(new Error("peerjs")); };
      document.head.appendChild(s);
    });
    return loading;
  }
  /* paid/own TURN relay from /api/turn (set in Vercel), added in front of the free ones */
  var turnP = null;
  function turn() {
    if (!turnP) turnP = new Promise(function (res) {
      var t = setTimeout(res, 2500);
      try {
        fetch("/api/turn", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
          if (j && Array.isArray(j.iceServers) && j.iceServers.length) ICE.config.iceServers = j.iceServers.concat(ICE.config.iceServers);
        }).catch(function () {}).then(function () { clearTimeout(t); res(); });
      } catch (e) { clearTimeout(t); res(); }
    });
    return turnP;
  }
  /* new clients say v:2 and then get only the players that changed ("d"); old pages keep getting the full list */
  function un(d) { if (typeof d === "string") { try { return JSON.parse(d); } catch (e) { return null; } } return d; }
  function put(c, o) { if (c && c.open) c.send(o); }
  function peerOpts() { var o = {}, k; for (k in ICE) o[k] = ICE[k]; var x = window.KROOM_PEER || {}; for (k in x) o[k] = x[k]; return o; }
  function join(name, opts) {
    opts = opts || {};
    return Promise.all([lib(), turn()]).then(function () {
      return new Promise(function (resolve, reject) {
        var hubId = PFX + String(name).replace(/[^a-zA-Z0-9-]/g, "-");
        var me = null, hub = false, peer = null, hubConn = null, closed = false, tries = 0, bt = 0, done = false, retryT = 0, lastAll = 0, hb = 0;
        var pres = new Map(), conns = new Set(), subs = new Set(), mine = {}, dirty = new Set(), left = new Set(), nt = 0;
        function list() { var out = []; pres.forEach(function (p, id) { out.push({ peer: id, isMe: id === me, sameTab: id === me, presence: p }); }); return out; }
        /* many updates can arrive in one moment: tell the game once */
        function notify() { if (nt) return; nt = setTimeout(function () { nt = 0; var L = list(); subs.forEach(function (f) { try { f(L); } catch (e) {} }); }, 0); }
        function allMsg() { var all = {}; pres.forEach(function (p, id) { all[id] = p; }); return { t: "all", all: all }; }
        /* full state: every few seconds and to newcomers */
        function sendAll() {
          var o = allMsg(); dirty.clear(); left.clear();
          conns.forEach(function (c) { try { put(c, o); } catch (e) {} });
        }
        /* in between, only the players whose state changed */
        function sendDelta() {
          if (!dirty.size && !left.size) return;
          var d = {}; dirty.forEach(function (id) { if (pres.has(id)) d[id] = pres.get(id); });
          var o = { t: "d", d: d, x: Array.from(left) }, full = null; dirty.clear(); left.clear();
          conns.forEach(function (c) { try { if (c._v2) put(c, o); else put(c, full || (full = allMsg())); } catch (e) {} });
        }
        function bcast() { if (bt) return; bt = setTimeout(function () { bt = 0; sendDelta(); }, conns.size > 8 ? 120 : 80); }
        function dropOthers() { Array.from(pres.keys()).forEach(function (k) { if (k !== me) pres.delete(k); }); notify(); }
        var room = {
          peers: list,
          onPeers: function (fn) { subs.add(fn); setTimeout(function () { fn(list()); }, 0); return function () { subs.delete(fn); }; },
          presence: function (patch) {
            mine = Object.assign({}, mine, patch);
            if (me) pres.set(me, mine);
            if (hub) { dirty.add(me); bcast(); } else if (hubConn && hubConn.open) { try { put(hubConn, { t: "p", p: mine, v: 2 }); } catch (e) {} }
            notify(); return Promise.resolve();
          },
          leave: function () { closed = true; clearInterval(hb); clearTimeout(retryT); try { if (peer) peer.destroy(); } catch (e) {} pres.clear(); notify(); return Promise.resolve(); },
          isHub: function () { return hub; }
        };
        function ok() { if (!done) { done = true; resolve(room); } }
        function fail(e) { if (!done) { done = true; closed = true; clearInterval(hb); try { if (peer) peer.destroy(); } catch (x) {} reject(e); } }
        function asHub() {
          peer = new Peer(hubId, peerOpts());
          peer.on("open", function (id) { me = id; hub = true; pres.set(me, mine); ok(); notify(); });
          peer.on("connection", function (c) {
            conns.add(c); c._seen = Date.now();
            function gone() {
              if (!conns.has(c)) return; conns.delete(c);
              var still = false; conns.forEach(function (o) { if (o.peer === c.peer) still = true; });
              if (!still) { pres.delete(c.peer); dirty.delete(c.peer); left.add(c.peer); }
              bcast(); notify();
            }
            c._gone = gone;
            c.on("open", function () { try { put(c, allMsg()); } catch (e) {} });
            c.on("data", function (d) { c._seen = Date.now(); d = un(d); if (d && d.t === "p") { if (d.v === 2) c._v2 = true; pres.set(c.peer, d.p); dirty.add(c.peer); left.delete(c.peer); bcast(); notify(); } });
            c.on("close", gone); c.on("error", gone);
          });
          peer.on("error", function (e) {
            if (e && e.type === "unavailable-id") { try { peer.destroy(); } catch (x) {} asClient(); }
            else if (!me) fail(e);
          });
          peer.on("disconnected", function () { if (!closed) { try { peer.reconnect(); } catch (e) {} } });
        }
        function asClient() {
          peer = new Peer(undefined, peerOpts());
          peer.on("open", function (id) { me = id; pres.set(me, mine); ok(); notify(); connect(); });
          peer.on("error", function (e) { if (e && e.type === "peer-unavailable") retry(); else if (!me) fail(e); });
          peer.on("disconnected", function () { if (!closed) { try { peer.reconnect(); } catch (e) {} } });
        }
        function connect() {
          if (closed) return;
          if (hubConn) { var old = hubConn; hubConn = null; try { old.close(); } catch (e) {} }
          var c = peer.connect(hubId, { reliable: true });
          hubConn = c;
          c.on("open", function () { if (c !== hubConn) return; tries = 0; lastAll = Date.now(); try { put(c, { t: "p", p: mine, v: 2 }); } catch (e) {} });
          c.on("data", function (d) {
            if (c !== hubConn) return;
            d = un(d);
            if (d && d.t === "d") {
              lastAll = Date.now();
              Object.keys(d.d || {}).forEach(function (k) { if (k !== me) pres.set(k, d.d[k]); });
              (d.x || []).forEach(function (k) { if (k !== me) pres.delete(k); });
              notify();
            } else if (d && d.t === "all") {
              lastAll = Date.now();
              pres.clear();
              Object.keys(d.all).forEach(function (k) { pres.set(k, d.all[k]); });
              if (me) pres.set(me, mine);
              notify();
            }
          });
          c.on("close", function () { if (closed || c !== hubConn) return; dropOthers(); retry(); });
        }
        function retry() { if (closed || retryT || tries > 40) return; tries++; retryT = setTimeout(function () { retryT = 0; connect(); }, 2500); }
        hb = setInterval(function () {
          if (closed) { clearInterval(hb); return; }
          var now = Date.now();
          if (hub) {
            conns.forEach(function (c) { if (now - (c._seen || now) > DEAD) { try { c.close(); } catch (e) {} if (c._gone) c._gone(); } });
            sendAll();
          } else if (hubConn) {
            if (hubConn.open) { try { put(hubConn, { t: "ping" }); } catch (e) {} }
            if (lastAll && now - lastAll > DEAD) { lastAll = 0; dropOthers(); retry(); }
          }
        }, BEAT);
        if (opts.hub) asHub(); else asClient();
        setTimeout(function () { fail(new Error("timeout")); }, 15000);
      });
    });
  }
  window.claude = { use: function (n) { return Promise.resolve(n === "room" ? { join: join } : null); } };
})();
