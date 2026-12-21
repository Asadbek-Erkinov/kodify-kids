/* Kodify Kids: Kenney "Car Kit" cars (CC0, kenney.nl) for the games.
   KKToy.load() -> Promise; KKToy.ready; KKToy.build(kind, color) (kind "race" is the procedural F1 from f1bolide.js, kind "future" the NOVA-2080 from futurecar.js) -> THREE.Group facing +Z, about KKToy.LEN long,
   with userData.wheels (spin on x) / userData.front (steer on y) / userData.L (length).
   The body colour comes from a palette texture, so a colour is made by moving the paint UVs to another palette cell. */
(function () {
  var BASE = "/models/cars/";
  var KINDS = {
    sedan: "sedan", sports: "sedan-sports", hatch: "hatchback-sports", suv: "suv", luxury: "suv-luxury",
    race: "race", future: "race-future", van: "van", taxi: "taxi", police: "police"
  };
  /* older names that other players may still send */
  var ALIAS = { coupe: "sports", pickup: "suv", retro: "hatch" };
  var FIXED = { taxi: 1, police: 1 };
  /* palette cells (column pair 0..7, row 0..3) and their colours */
  var PAINT = [
    [6, 2, 0xFFFFFF], [1, 2, 0x38383D], [2, 3, 0xDE433E], [7, 1, 0x6794D9], [1, 3, 0xFFC214],
    [5, 1, 0xFF7E44], [3, 1, 0x61CB8B], [1, 0, 0xA878E8], [4, 3, 0x61C8AF], [7, 3, 0xFF8AAE],
    [6, 1, 0xCF534F], [4, 1, 0xFFC044], [5, 3, 0xC7B6FF], [6, 3, 0xFABA2D]
  ];
  var COLORS = PAINT.slice(0, 10).map(function (p) { return p[2]; });
  var LEN = 3.9, src = {}, paintOf = {}, ready = false, loading = null;

  function nearestCell(col) {
    var r = (col >> 16) & 255, g = (col >> 8) & 255, b = col & 255, best = PAINT[0], bd = 1e9;
    PAINT.forEach(function (p) {
      var c = p[2], d = Math.pow(((c >> 16) & 255) - r, 2) * 1.2 + Math.pow(((c >> 8) & 255) - g, 2) * 1.5 + Math.pow((c & 255) - b, 2);
      if (d < bd) { bd = d; best = p; }
    });
    return best;
  }
  /* the body's paint is the most used coloured cell (rows 0, 1, 3) */
  function findPaint(body) {
    var cnt = {};
    body.traverse(function (m) {
      if (!m.isMesh) return;
      var uv = m.geometry.attributes.uv; if (!uv) return;
      for (var i = 0; i < uv.count; i++) {
        var cx = Math.floor(uv.getX(i) * 8), cy = Math.floor(uv.getY(i) * 4);
        if (cy === 2) continue;
        var k = cx + "," + cy; cnt[k] = (cnt[k] || 0) + 1;
      }
    });
    var best = null, n = 0;
    for (var k in cnt) if (cnt[k] > n) { n = cnt[k]; best = k; }
    return best ? best.split(",").map(Number) : null;
  }
  function load() {
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      if (!THREE.GLTFLoader) { rej(new Error("GLTFLoader missing")); return; }
      var ld = new THREE.GLTFLoader(), names = Object.keys(KINDS), left = names.length, failed = false;
      names.forEach(function (k) {
        ld.load(BASE + KINDS[k] + ".glb", function (g) {
          var root = g.scene;
          root.traverse(function (m) {
            if (m.isMesh) {
              m.castShadow = true;
              if (m.material && m.material.map) { m.material.map.encoding = THREE.sRGBEncoding; m.material.map.anisotropy = 4; }
              if (m.material) { m.material.metalness = 0; m.material.roughness = .55; }
            }
          });
          src[k] = root;
          var body = root.getObjectByName("body");
          if (body && !FIXED[k]) paintOf[k] = findPaint(body);
          if (--left === 0) { ready = !failed; ready ? res() : rej(new Error("load")); window.KKToy.ready = ready; }
        }, undefined, function () { failed = true; if (--left === 0) rej(new Error("load")); });
      });
    });
    return loading;
  }
  /* the Formula car is the procedural APEX-26 F1 model (f1bolide.js), scaled to the same length as the other cars */
  function buildF1(col) {
    var lod = window.matchMedia && matchMedia("(pointer:coarse)").matches ? "mobile" : "game";
    var f1 = window.createF1Bolide(THREE, { livery: "ferrari", tyre: "soft", lod: lod, metalness: .08, srgb: true, color: col != null ? col : 0xd4001f });
    var g = new THREE.Group(), inner = f1.group;
    var box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3()), s = LEN / Math.max(size.z, .01);
    inner.scale.setScalar(s);
    inner.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
    g.add(inner);
    g.userData = { wheels: f1.parts.wheelSpinGroups, front: f1.parts.frontSteerPivots, L: LEN, W: size.x * s, H: size.y * s, kind: "race", r: .358 * s, f1: f1, s: s };
    return g;
  }
  /* the Kelajak car is the procedural NOVA-2080 concept car (futurecar.js) */
  function buildFuture(col) {
    var lod = window.matchMedia && matchMedia("(pointer:coarse)").matches ? "mobile" : "game";
    var car = window.createFutureCar(THREE, { livery: "neon", lod: lod, metalness: .1, srgb: true, color: col != null ? col : 0x0ea5e9 });
    var g = new THREE.Group(), inner = car.group;
    var box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3()), s = LEN / Math.max(size.z, .01);
    inner.scale.setScalar(s);
    inner.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
    g.add(inner);
    g.userData = { wheels: car.parts.wheelSpinGroups, front: car.parts.frontSteerPivots, L: LEN, W: size.x * s, H: size.y * s, kind: "future", r: .36 * s, proc: car, s: s };
    return g;
  }
  function build(kind, col) {
    kind = ALIAS[kind] || kind;
    if (kind === "race" && window.createF1Bolide) return buildF1(col);
    if (kind === "future" && window.createFutureCar) return buildFuture(col);
    if (!src[kind]) kind = "sedan";
    var g = new THREE.Group(), inner = src[kind].clone(true);
    /* recolour: move paint UVs from the model's own cell to the chosen cell */
    var from = paintOf[kind];
    if (from && col != null) {
      var to = nearestCell(col);
      if (to[0] !== from[0] || to[1] !== from[1]) {
        var du = (to[0] - from[0]) / 8, dv = (to[1] - from[1]) / 4, body = inner.getObjectByName("body");
        body.traverse(function (m) {
          if (!m.isMesh || !m.geometry.attributes.uv) return;
          m.geometry = m.geometry.clone();
          var uv = m.geometry.attributes.uv;
          for (var i = 0; i < uv.count; i++) {
            var u = uv.getX(i), v = uv.getY(i);
            if (Math.floor(u * 8) === from[0] && Math.floor(v * 4) === from[1]) uv.setXY(i, u + du, v + dv);
          }
          uv.needsUpdate = true;
        });
      }
    }
    var box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3()), s = LEN / Math.max(size.z, .01);
    inner.scale.setScalar(s);
    inner.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
    g.add(inner);
    var wheels = [], front = [];
    inner.traverse(function (o) { if (/^wheel/.test(o.name)) { wheels.push(o); if (/front/.test(o.name)) front.push(o); } });
    /* front wheels turn around their own centre: put each one in a pivot at the wheel's middle */
    g.updateMatrixWorld(true);
    front = front.map(function (o) {
      var p = o.parent, c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
      p.worldToLocal(c); var pv = new THREE.Group(); pv.position.copy(c); p.add(pv);
      o.position.sub(c); pv.add(o); return pv;
    });
    g.userData = { wheels: wheels, front: front, L: LEN, W: size.x * s, H: size.y * s, kind: kind, r: .3 * s };
    return g;
  }
  /* spin wheels by speed, turn the front ones by steering */
  function animate(g, v, steer, dt, braking, boost) {
    var u = g.userData; if (!u || !u.wheels) return;
    var car = u.f1 || u.proc;
    if (car) { car.update(dt, { speedKmh: v / u.s * 3.6, steerRad: -steer * .4, braking: !!braking, boost: !!boost }); return; }
    var a = v * dt / (u.r || .4);
    for (var i = 0; i < u.wheels.length; i++) u.wheels[i].rotation.x = (u.wheels[i].rotation.x + a) % (Math.PI * 2);
    for (var j = 0; j < u.front.length; j++) u.front[j].rotation.y = -steer * .4;
  }
  window.KKToy = { load: load, build: build, animate: animate, ready: false, COLORS: COLORS, LEN: LEN, ALIAS: ALIAS,
    pic: function (kind) { kind = ALIAS[kind] || kind; return "/thumbs/cars/" + (KINDS[kind] || "sedan") + ".png"; } };
})();
