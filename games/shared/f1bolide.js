/**
 * APEX-26 F1 Bolide: procedural three.js model (works with three.js r128, no external assets).
 *
 *   const f1 = createF1Bolide(THREE, { livery: 'ferrari', tyre: 'soft', lod: 'game', color: 0xd4001f });
 *   scene.add(f1.group);
 *   f1.update(dt, { speedKmh: 240, steerRad: 0.18, drsOpen: true, braking: false });
 *
 * Options
 *   livery  'ferrari' | 'redbull' | 'mercedes' | 'mclaren' | 'stealth'
 *   color   optional hex that replaces the livery's main paint colour
 *   metalness optional paint metalness; use a low value in scenes without an environment map
 *   srgb    true when the renderer uses outputEncoding = sRGBEncoding: hex colours are then read as sRGB
 *   tyre    'soft' | 'medium' | 'hard' | 'inter'
 *   lod     'ultra' | 'game' | 'mobile'
 *   merge   true (default for 'game' and 'mobile'): static parts are merged into one mesh per material,
 *           so a car costs a few dozen draw calls instead of a few hundred. The exploded view needs merge:false.
 *
 * Canvas textures and the materials that do not change per car are made once and shared by every car.
 * The car faces +Z, sits on y = 0 and is about 5 units long.
 */
(function () {
  var cache = {};

  /* srgb: the renderer uses outputEncoding = sRGBEncoding, so hex colours are turned into linear values */
  function sharedAssets(THREE, srgb) {
    var key = srgb ? 'srgb' : 'linear';
    if (cache[key]) return cache[key];
    var shared;

    function makeCarbonTexture() {
      var c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#14171e';
      ctx.fillRect(0, 0, 128, 128);
      var step = 8;
      for (var y = 0; y < 128; y += step) {
        for (var x = 0; x < 128; x += step) {
          var diag = ((x + y) / step) % 2 === 0;
          var grad = ctx.createLinearGradient(x, y, x + step, y + step);
          if (diag) {
            grad.addColorStop(0, '#2a303c'); grad.addColorStop(0.5, '#191d26'); grad.addColorStop(1, '#0e1117');
          } else {
            grad.addColorStop(0, '#0f1218'); grad.addColorStop(0.5, '#232834'); grad.addColorStop(1, '#12151c');
          }
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, step, step);
        }
      }
      var tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(14, 14);
      tex.anisotropy = 4;
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function makeSteeringDisplayTexture() {
      var c = document.createElement('canvas');
      c.width = 256; c.height = 128;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#070a10';
      ctx.fillRect(0, 0, 256, 128);
      ['#22c55e', '#22c55e', '#22c55e', '#22c55e', '#ef4444', '#ef4444', '#ef4444', '#a855f7', '#a855f7', '#a855f7'].forEach(function (col, i) {
        ctx.fillStyle = col;
        ctx.fillRect(18 + i * 22, 8, 16, 10);
      });
      ctx.fillStyle = '#38bdf8';
      ctx.font = '700 16px monospace';
      ctx.fillText('DRS', 16, 48);
      ctx.fillStyle = '#facc15';
      ctx.fillText('ERS 88%', 165, 48);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 54px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('7', 128, 96);
      ctx.fillStyle = '#22c55e';
      ctx.font = '600 15px monospace';
      ctx.fillText('-0.241  LAP 14', 128, 120);
      var tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    function makeBrakeDiscTexture() {
      var c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#2b2d33';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#181a1f';
      ctx.lineWidth = 2;
      for (var r = 45; r < 120; r += 8) { ctx.beginPath(); ctx.arc(128, 128, r, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#090a0d';
      for (var a = 0; a < 24; a++) {
        var ang = (a / 24) * Math.PI * 2;
        for (var rr = 64; rr <= 106; rr += 14) {
          ctx.beginPath();
          ctx.arc(128 + Math.cos(ang + rr * 0.01) * rr, 128 + Math.sin(ang + rr * 0.01) * rr, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      var tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    var carbonTex = makeCarbonTexture();
    var tyreTex = {};

    shared = {
      brakeTex: makeBrakeDiscTexture(),
      tyreTexture: function (color) {
        if (tyreTex[color]) return tyreTex[color];
        var c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#141519';
        ctx.fillRect(0, 0, 512, 512);
        for (var r = 135; r < 252; r += 3) {
          ctx.beginPath();
          ctx.arc(256, 256, r, 0, Math.PI * 2);
          ctx.strokeStyle = r % 6 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.22)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 11;
        ctx.beginPath(); ctx.arc(256, 256, 204, 0.25, Math.PI - 0.25); ctx.stroke();
        ctx.beginPath(); ctx.arc(256, 256, 204, Math.PI + 0.25, Math.PI * 2 - 0.25); ctx.stroke();
        ctx.save();
        ctx.translate(256, 256);
        ctx.fillStyle = color;
        ctx.font = '800 22px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('P ZERO', 0, -172);
        ctx.rotate(Math.PI);
        ctx.fillText('PIRELLI', 0, -172);
        ctx.restore();
        var tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 4;
        tex.encoding = THREE.sRGBEncoding;
        tyreTex[color] = tex;
        return tex;
      },
      tyreMats: {},
      mats: {
        carbon: new THREE.MeshStandardMaterial({ color: 0xffffff, map: carbonTex, bumpMap: carbonTex, bumpScale: 0.004, metalness: 0.28, roughness: 0.36 }),
        carbonGloss: new THREE.MeshPhysicalMaterial({ color: 0xd0d6e2, map: carbonTex, metalness: 0.25, roughness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.12 }),
        rubber: new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.84, metalness: 0.05 }),
        titanium: new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.22 }),
        caliper: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.55, roughness: 0.28 }),
        visor: new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.95, roughness: 0.06, clearcoat: 1.0 }),
        dash: new THREE.MeshBasicMaterial({ map: makeSteeringDisplayTexture() }),
        darkMesh: new THREE.MeshStandardMaterial({ color: 0x07090d, roughness: 0.95, metalness: 0.1 })
      }
    };
    if (srgb) Object.keys(shared.mats).forEach(function (k) { linearize(shared.mats[k]); });
    cache[key] = shared;
    return shared;
  }

  function linearize(m) {
    if (m.color) m.color.convertSRGBToLinear();
    if (m.emissive) m.emissive.convertSRGBToLinear();
    return m;
  }

  /* bake every mesh under `root` (except the subtrees in `skip`) into one mesh per material, added to `into` */
  function mergeByMaterial(THREE, root, skip, into) {
    root.updateMatrixWorld(true);
    var inv = new THREE.Matrix4().copy(into.matrixWorld).invert();
    var buckets = new Map(), found = [];
    (function walk(o) {
      o.children.forEach(function (ch) {
        if (skip.indexOf(ch) >= 0) return;
        if (ch.isMesh) found.push(ch);
        walk(ch);
      });
    })(root);
    found.forEach(function (m) {
      var g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!buckets.has(m.material)) buckets.set(m.material, []);
      buckets.get(m.material).push(g);
      m.parent.remove(m);
      m.geometry.dispose();
    });
    buckets.forEach(function (geos, mat) {
      var n = 0;
      geos.forEach(function (g) { n += g.attributes.position.count; });
      var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), o = 0;
      geos.forEach(function (g) {
        var c = g.attributes.position.count;
        pos.set(g.attributes.position.array, o * 3);
        nor.set(g.attributes.normal.array, o * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
        o += c;
        g.dispose();
      });
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.computeBoundingSphere();
      var mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = mat.type !== 'MeshBasicMaterial';
      mesh.receiveShadow = true;
      into.add(mesh);
    });
  }

  function createF1Bolide(THREE, opts) {
    var config = Object.assign({ livery: 'ferrari', tyre: 'soft', lod: 'ultra' }, opts || {});

    var LOD_PRESETS = {
      ultra:  { wheelSegs: 40, tubeSegs: 28, radialSegs: 12, loftSteps: 14, details: true,  wheelDetails: true },
      game:   { wheelSegs: 24, tubeSegs: 18, radialSegs: 8,  loftSteps: 9,  details: true,  wheelDetails: true },
      mobile: { wheelSegs: 16, tubeSegs: 12, radialSegs: 6,  loftSteps: 6,  details: false, wheelDetails: false }
    };
    var Q = LOD_PRESETS[config.lod] || LOD_PRESETS.ultra;
    var merge = config.merge != null ? !!config.merge : config.lod !== 'ultra';

    var LIVERIES = {
      ferrari:  { name: 'Scuderia Qizil',  primary: 0xd4001f, secondary: 0x111318, accent: 0xfacc15, number: '16', clearcoat: 1.0, metalness: 0.35, roughness: 0.18 },
      redbull:  { name: 'Midnight Bull',   primary: 0x0e1a3a, secondary: 0xdc143c, accent: 0xfacc15, number: '1',  clearcoat: 0.65, metalness: 0.45, roughness: 0.32 },
      mercedes: { name: 'Silver Arrow',    primary: 0xcbd5e1, secondary: 0x0b0f17, accent: 0x00d2be, number: '44', clearcoat: 1.0, metalness: 0.78, roughness: 0.16 },
      mclaren:  { name: 'Papaya Aero',     primary: 0xff6b00, secondary: 0x12141a, accent: 0x38bdf8, number: '4',  clearcoat: 0.9, metalness: 0.25, roughness: 0.22 },
      stealth:  { name: 'Stealth Carbon',  primary: 0x14171f, secondary: 0x090b10, accent: 0xeab308, number: '26', clearcoat: 0.85, metalness: 0.5, roughness: 0.24 }
    };
    var TYRES = {
      soft:   { name: 'Soft (C5)',   color: '#ef4444' },
      medium: { name: 'Medium (C3)', color: '#facc15' },
      hard:   { name: 'Hard (C1)',   color: '#f8fafc' },
      inter:  { name: 'Inter (Wet)', color: '#22c55e' }
    };

    // --- Geometry helper: smooth lofted hull from cross-section rings ---
    function createLoftedGeometry(rings, capStart, capEnd) {
      var ringLen = rings[0].length, positions = [], uvs = [], indices = [], r, i, cx, cy, cz;
      for (r = 0; r < rings.length; r++) {
        var v = r / (rings.length - 1);
        for (i = 0; i < ringLen; i++) {
          var pt = rings[r][i];
          positions.push(pt[0], pt[1], pt[2]);
          uvs.push(i / (ringLen - 1), v);
        }
      }
      for (r = 0; r < rings.length - 1; r++) {
        for (i = 0; i < ringLen - 1; i++) {
          var a = r * ringLen + i, b = r * ringLen + i + 1, c = (r + 1) * ringLen + i + 1, d = (r + 1) * ringLen + i;
          indices.push(a, b, c, a, c, d);
        }
      }
      function cap(ri, flip, vCoord) {
        var base = ri * ringLen, centerIdx = positions.length / 3;
        cx = 0; cy = 0; cz = 0;
        for (i = 0; i < ringLen - 1; i++) { cx += rings[ri][i][0]; cy += rings[ri][i][1]; cz += rings[ri][i][2]; }
        positions.push(cx / (ringLen - 1), cy / (ringLen - 1), cz / (ringLen - 1));
        uvs.push(0.5, vCoord);
        for (i = 0; i < ringLen - 1; i++) {
          if (flip) indices.push(centerIdx, base + i + 1, base + i);
          else indices.push(centerIdx, base + i, base + i + 1);
        }
      }
      if (capStart) cap(0, true, 0);
      if (capEnd) cap(rings.length - 1, false, 1);
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    // Elliptical / squircle cross-section ring at z: flat bottom, rounded top
    function makeSectionRing(z, halfW, yBottom, yTop, topFlatness, segments) {
      var ring = [], cy = (yBottom + yTop) * 0.5, ry = (yTop - yBottom) * 0.5;
      for (var i = 0; i <= segments; i++) {
        var theta = (i / segments) * Math.PI * 2, cosT = Math.cos(theta), sinT = Math.sin(theta);
        var sx = Math.sign(cosT) * Math.pow(Math.abs(cosT), 0.78) * halfW;
        var sy = sinT < 0 ? cy + Math.sign(sinT) * Math.pow(Math.abs(sinT), 0.52) * ry : cy + Math.pow(sinT, topFlatness) * ry;
        ring.push([sx, sy, z]);
      }
      return ring;
    }

    // --- Materials: shared ones come from the cache, the livery and animated ones belong to this car ---
    var S = sharedAssets(THREE, !!config.srgb);
    var liv = Object.assign({}, LIVERIES[config.livery] || LIVERIES.ferrari);
    if (config.color != null) liv.primary = config.color;
    if (config.metalness != null) liv.metalness = config.metalness;
    var tyreDef = TYRES[config.tyre] || TYRES.soft;
    var tyreKey = tyreDef.color;
    function tyreMat(color) {
      if (!S.tyreMats[color]) S.tyreMats[color] = new THREE.MeshStandardMaterial({ map: S.tyreTexture(color), roughness: 0.72, metalness: 0.08 });
      return S.tyreMats[color];
    }

    /* the accent must stand out from the paint: a yellow car gets a dark accent */
    function near(a, b) {
      var dr = ((a >> 16) & 255) - ((b >> 16) & 255), dg = ((a >> 8) & 255) - ((b >> 8) & 255), db = (a & 255) - (b & 255);
      return dr * dr + dg * dg + db * db < 110 * 110;
    }
    var accent = near(liv.accent, liv.primary) ? (near(0xffffff, liv.primary) ? 0x111318 : 0xffffff) : liv.accent;

    var mats = Object.assign({}, S.mats, {
      paint: new THREE.MeshPhysicalMaterial({ color: liv.primary, metalness: liv.metalness, roughness: liv.roughness, clearcoat: liv.clearcoat, clearcoatRoughness: 0.08 }),
      secondary: new THREE.MeshPhysicalMaterial({ color: liv.secondary, metalness: 0.35, roughness: 0.28, clearcoat: 0.65, clearcoatRoughness: 0.14 }),
      accent: new THREE.MeshStandardMaterial({ color: accent, metalness: 0.3, roughness: 0.25 }),
      tyreSide: tyreMat(tyreKey),
      brakeDisc: new THREE.MeshStandardMaterial({ map: S.brakeTex, color: 0x8a8f9a, emissive: new THREE.Color(0xff3b00), emissiveIntensity: 0.0, metalness: 0.65, roughness: 0.42 }),
      rainLight: new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: new THREE.Color(0xff1111), emissiveIntensity: 2.2, roughness: 0.2 })
    });
    var ownMats = ['paint', 'secondary', 'accent', 'brakeDisc', 'rainLight'];
    if (config.srgb) ownMats.forEach(function (k) { linearize(mats[k]); });

    var root = new THREE.Group();
    root.name = 'F1_Bolide_Root';

    var parts = {
      chassis: new THREE.Group(),
      frontWing: new THREE.Group(),
      rearWing: new THREE.Group(),
      floor: new THREE.Group(),
      halo: new THREE.Group(),
      engineCover: new THREE.Group(),
      drsFlap: new THREE.Group(),
      steeringWheel: new THREE.Group(),
      body: null,
      wheels: [],
      frontSteerPivots: [],
      wheelSpinGroups: []
    };
    ['chassis', 'frontWing', 'rearWing', 'floor', 'halo', 'engineCover'].forEach(function (k) { root.add(parts[k]); });

    function shadowCast(mesh) { mesh.castShadow = true; mesh.receiveShadow = true; return mesh; }
    function box(w, h, d, mat) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); }

    // =========================================================================
    // 1. SCULPTED MONOCOQUE, NOSE CONE & ENGINE COVER (lofted aero hull)
    // =========================================================================
    var hullSegs = Q.loftSteps * 2;
    var monocoqueSpecs = [
      // [z, halfW, yBottom, yTop, topFlatness]
      [2.72, 0.055, 0.19, 0.24, 0.8],   // nose tip
      [2.45, 0.115, 0.19, 0.30, 0.82],
      [2.05, 0.175, 0.20, 0.39, 0.85],
      [1.55, 0.235, 0.18, 0.49, 0.82],  // front bulkhead
      [1.05, 0.285, 0.14, 0.56, 0.78],  // front cockpit rim
      [0.55, 0.315, 0.13, 0.58, 0.72],  // cockpit sides
      [-0.05, 0.320, 0.13, 0.62, 0.75], // behind cockpit
      [-0.55, 0.295, 0.14, 0.74, 0.82], // engine spine
      [-1.15, 0.240, 0.15, 0.64, 0.85], // coke bottle taper
      [-1.70, 0.165, 0.17, 0.49, 0.88],
      [-2.18, 0.105, 0.21, 0.37, 0.90]  // rear crash structure
    ];
    var monoRings = monocoqueSpecs.map(function (s) { return makeSectionRing(s[0], s[1], s[2], s[3], s[4], hullSegs); });
    parts.chassis.add(shadowCast(new THREE.Mesh(createLoftedGeometry(monoRings, true, true), mats.paint)));

    var noseStripe = box(0.065, 0.016, 1.55, mats.accent);
    noseStripe.position.set(0, 0.42, 1.82);
    noseStripe.rotation.x = 0.165;
    parts.chassis.add(noseStripe);

    if (Q.details) {
      var pitotBase = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.011, 0.08, 8), mats.titanium);
      pitotBase.position.set(0, 0.47, 1.72);
      pitotBase.rotation.x = -0.25;
      parts.chassis.add(pitotBase);
      var pitotCross = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 6), mats.titanium);
      pitotCross.rotation.z = Math.PI / 2;
      pitotCross.position.set(0, 0.505, 1.71);
      parts.chassis.add(pitotCross);
    }

    // =========================================================================
    // 2. SCULPTED UNDERCUT SIDEPODS
    // =========================================================================
    function buildSidepod(s) {
      var grp = new THREE.Group();
      var podSpecs = [
        // [z, innerX, outerX, yBot, yTop]
        [0.58, 0.24, 0.66, 0.24, 0.56],
        [0.35, 0.25, 0.72, 0.17, 0.58],
        [-0.10, 0.25, 0.73, 0.15, 0.56],
        [-0.55, 0.24, 0.66, 0.15, 0.51],
        [-1.05, 0.20, 0.50, 0.16, 0.42],
        [-1.45, 0.15, 0.30, 0.18, 0.34],
        [-1.78, 0.11, 0.17, 0.20, 0.29]
      ];
      var segs = Math.max(10, Q.loftSteps);
      var rings = podSpecs.map(function (p) {
        var cx = (p[1] + p[2]) * 0.5 * s, rx = (p[2] - p[1]) * 0.5, cy = (p[3] + p[4]) * 0.5, ry = (p[4] - p[3]) * 0.5, ring = [];
        for (var i = 0; i <= segs; i++) {
          var theta = (i / segs) * Math.PI * 2, cosT = Math.cos(theta), sinT = Math.sin(theta);
          var px = cx + Math.sign(cosT) * Math.pow(Math.abs(cosT), 0.72) * rx * (s > 0 ? 1 : -1);
          var py = cy + Math.sign(sinT) * Math.pow(Math.abs(sinT), sinT < 0 ? 0.65 : 0.85) * ry;
          ring.push([px, py, p[0]]);
        }
        if (s < 0) ring.reverse();
        return ring;
      });
      grp.add(shadowCast(new THREE.Mesh(createLoftedGeometry(rings, true, true), mats.paint)));

      var intake = box(0.32, 0.18, 0.04, mats.darkMesh);
      intake.position.set(0.45 * s, 0.40, 0.565);
      intake.rotation.y = -0.10 * s;
      grp.add(intake);

      var lip = shadowCast(box(0.38, 0.022, 0.14, mats.carbonGloss));
      lip.position.set(0.45 * s, 0.53, 0.58);
      lip.rotation.y = -0.10 * s;
      grp.add(lip);

      var stripe = box(0.025, 0.045, 1.35, mats.accent);
      stripe.position.set(0.715 * s, 0.39, -0.15);
      stripe.rotation.y = -0.11 * s;
      grp.add(stripe);

      if (Q.details) {
        for (var i = 0; i < 6; i++) {
          var gill = box(0.11, 0.012, 0.025, mats.darkMesh);
          gill.position.set((0.46 - i * 0.022) * s, 0.54 - i * 0.018, -0.15 - i * 0.14);
          gill.rotation.x = -0.18;
          gill.rotation.y = 0.2 * s;
          grp.add(gill);
        }
      }

      var stalk = box(0.14, 0.014, 0.03, mats.carbon);
      stalk.position.set(0.41 * s, 0.58, 0.68);
      stalk.rotation.z = 0.25 * s;
      grp.add(stalk);
      var mirror = shadowCast(box(0.11, 0.048, 0.075, mats.paint));
      mirror.position.set(0.50 * s, 0.615, 0.67);
      grp.add(mirror);
      return grp;
    }
    parts.engineCover.add(buildSidepod(1));
    parts.engineCover.add(buildSidepod(-1));

    // =========================================================================
    // 3. AIRBOX, SHARK FIN, T-CAM & EXHAUST
    // =========================================================================
    var airboxGeo = new THREE.CylinderGeometry(0.105, 0.145, 0.58, Q.radialSegs);
    airboxGeo.rotateX(Math.PI / 2);
    var airbox = shadowCast(new THREE.Mesh(airboxGeo, mats.paint));
    airbox.position.set(0, 0.80, -0.22);
    airbox.scale.set(0.92, 1.05, 1.0);
    parts.engineCover.add(airbox);

    var airboxHole = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.05, Q.radialSegs), mats.darkMesh);
    airboxHole.rotation.x = Math.PI / 2;
    airboxHole.position.set(0, 0.81, 0.06);
    parts.engineCover.add(airboxHole);

    var finShape = new THREE.Shape();
    finShape.moveTo(0.0, 0.84);
    finShape.lineTo(0.42, 0.85);
    finShape.lineTo(1.38, 0.69);
    finShape.lineTo(1.52, 0.42);
    finShape.lineTo(0.10, 0.58);
    finShape.closePath();
    var finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.022, bevelEnabled: false });
    finGeo.translate(0, 0, -0.011);
    finGeo.rotateY(Math.PI / 2);
    var sharkFin = shadowCast(new THREE.Mesh(finGeo, mats.secondary));
    sharkFin.position.set(0, 0, -0.26);
    parts.engineCover.add(sharkFin);

    var tcamStem = box(0.026, 0.09, 0.05, mats.carbon);
    tcamStem.position.set(0, 0.94, -0.14);
    parts.engineCover.add(tcamStem);
    var tcamBar = shadowCast(box(0.24, 0.024, 0.042, mats.accent));
    tcamBar.position.set(0, 0.99, -0.14);
    parts.engineCover.add(tcamBar);

    var exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.24, 14, 1, true), mats.titanium);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0, 0.34, -2.22);
    parts.chassis.add(exhaust);

    var rainLightHousing = box(0.068, 0.105, 0.05, mats.carbon);
    rainLightHousing.position.set(0, 0.26, -2.23);
    parts.chassis.add(rainLightHousing);
    var rainLightLED = box(0.046, 0.082, 0.015, mats.rainLight);
    rainLightLED.position.set(0, 0.26, -2.256);
    parts.chassis.add(rainLightLED);

    // =========================================================================
    // 4. COCKPIT, DRIVER HELMET, STEERING WHEEL & TITANIUM HALO
    // =========================================================================
    var cockpitRecess = box(0.36, 0.14, 0.78, mats.darkMesh);
    cockpitRecess.position.set(0, 0.49, 0.32);
    parts.chassis.add(cockpitRecess);

    var headrest = shadowCast(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.12, 16, 1, false, Math.PI * 0.65, Math.PI * 0.7), mats.carbonGloss));
    headrest.position.set(0, 0.60, 0.10);
    parts.chassis.add(headrest);

    var helmetGroup = new THREE.Group();
    var helmetShell = shadowCast(new THREE.Mesh(new THREE.SphereGeometry(0.135, Q.details ? 18 : 12, Q.details ? 14 : 9), mats.accent));
    helmetShell.scale.set(0.92, 1.0, 1.12);
    helmetGroup.add(helmetShell);
    var visor = new THREE.Mesh(new THREE.SphereGeometry(0.138, 16, 10, -Math.PI * 0.32, Math.PI * 0.64, Math.PI * 0.32, Math.PI * 0.26), mats.visor);
    visor.scale.set(0.93, 1.0, 1.13);
    helmetGroup.add(visor);
    helmetGroup.position.set(0, 0.64, 0.08);
    parts.chassis.add(helmetGroup);

    // Rectangular steering wheel (turns with steering)
    parts.steeringWheel.add(box(0.24, 0.125, 0.028, mats.carbonGloss));
    var wheelScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.058), mats.dash);
    wheelScreen.position.set(0, 0.01, -0.015);
    wheelScreen.rotation.y = Math.PI;
    parts.steeringWheel.add(wheelScreen);
    var gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.11, 8), mats.rubber);
    gripL.position.set(-0.115, 0, 0);
    var gripR = gripL.clone();
    gripR.position.x = 0.115;
    parts.steeringWheel.add(gripL, gripR);
    parts.steeringWheel.position.set(0, 0.555, 0.62);
    parts.steeringWheel.rotation.x = 0.22;
    parts.chassis.add(parts.steeringWheel);

    var haloCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.27, 0.60, -0.04),
      new THREE.Vector3(-0.29, 0.72, 0.22),
      new THREE.Vector3(-0.18, 0.74, 0.62),
      new THREE.Vector3(0.0, 0.74, 0.78),
      new THREE.Vector3(0.18, 0.74, 0.62),
      new THREE.Vector3(0.29, 0.72, 0.22),
      new THREE.Vector3(0.27, 0.60, -0.04)
    ]);
    parts.halo.add(shadowCast(new THREE.Mesh(new THREE.TubeGeometry(haloCurve, Q.tubeSegs, 0.028, Q.radialSegs, false), mats.carbonGloss)));
    var haloPillarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.735, 0.77),
      new THREE.Vector3(0, 0.65, 0.87),
      new THREE.Vector3(0, 0.55, 0.94)
    ]);
    parts.halo.add(shadowCast(new THREE.Mesh(new THREE.TubeGeometry(haloPillarCurve, 10, 0.022, Q.radialSegs, false), mats.carbonGloss)));

    // =========================================================================
    // 5. GROUND-EFFECT FLOOR, VENTURI FENCES & REAR DIFFUSER
    // =========================================================================
    var floorShape = new THREE.Shape();
    floorShape.moveTo(0.28, 1.15);
    floorShape.lineTo(0.84, 0.72);
    floorShape.lineTo(0.86, -0.95);
    floorShape.lineTo(0.68, -1.68);
    floorShape.lineTo(0.56, -2.18);
    floorShape.lineTo(-0.56, -2.18);
    floorShape.lineTo(-0.68, -1.68);
    floorShape.lineTo(-0.86, -0.95);
    floorShape.lineTo(-0.84, 0.72);
    floorShape.lineTo(-0.28, 1.15);
    floorShape.closePath();
    var floorGeo = new THREE.ExtrudeGeometry(floorShape, Q.details
      ? { depth: 0.026, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }
      : { depth: 0.026, bevelEnabled: false });
    floorGeo.rotateX(Math.PI / 2);
    var floorMesh = shadowCast(new THREE.Mesh(floorGeo, mats.carbon));
    floorMesh.position.y = 0.115;
    parts.floor.add(floorMesh);

    [-1, 1].forEach(function (s) {
      var edgeWing = shadowCast(box(0.05, 0.018, 1.55, mats.accent));
      edgeWing.position.set(0.855 * s, 0.12, -0.15);
      parts.floor.add(edgeWing);
      if (Q.details) {
        for (var f = 0; f < 3; f++) {
          var fence = box(0.012, 0.11, 0.36, mats.carbonGloss);
          fence.position.set((0.36 + f * 0.16) * s, 0.16, 0.82 - f * 0.06);
          fence.rotation.y = (0.14 + f * 0.05) * s;
          parts.floor.add(fence);
        }
      }
    });

    var diffRamp = shadowCast(box(1.06, 0.024, 0.56, mats.carbon));
    diffRamp.position.set(0, 0.165, -2.02);
    diffRamp.rotation.x = 0.24;
    parts.floor.add(diffRamp);
    for (var si = -3; si <= 3; si++) {
      var strake = box(0.014, 0.15, 0.48, mats.carbon);
      strake.position.set(si * 0.15, 0.15, -2.05);
      parts.floor.add(strake);
    }

    // =========================================================================
    // 6. MULTI-ELEMENT FRONT WING
    // =========================================================================
    var fwSpan = 1.98;
    [-1, 1].forEach(function (s) {
      var mainPlane = shadowCast(box(fwSpan * 0.5, 0.022, 0.28, mats.carbonGloss));
      mainPlane.position.set(0.49 * s, 0.115, 2.52);
      mainPlane.rotation.y = -0.14 * s;
      parts.frontWing.add(mainPlane);

      var flapMats = [mats.paint, mats.paint, mats.accent];
      for (var i = 0; i < 3; i++) {
        var flap = shadowCast(box(0.86 - i * 0.05, 0.015, 0.13, flapMats[i]));
        flap.position.set((0.49 + i * 0.01) * s, 0.148 + i * 0.036, 2.38 - i * 0.085);
        flap.rotation.y = -0.14 * s;
        flap.rotation.x = 0.18 + i * 0.09;
        parts.frontWing.add(flap);
      }

      var epShape = new THREE.Shape();
      epShape.moveTo(0, 0);
      epShape.lineTo(0.54, 0);
      epShape.lineTo(0.50, 0.27);
      epShape.quadraticCurveTo(0.22, 0.29, 0.03, 0.11);
      epShape.closePath();
      var epGeo = new THREE.ExtrudeGeometry(epShape, { depth: 0.018, bevelEnabled: false, curveSegments: Q.details ? 12 : 5 });
      epGeo.translate(0, 0, -0.009);
      epGeo.rotateY(Math.PI / 2);
      var ep = shadowCast(new THREE.Mesh(epGeo, mats.paint));
      ep.position.set(0.96 * s, 0.102, 2.58);
      ep.rotation.z = -0.06 * s;
      parts.frontWing.add(ep);

      var dive = box(0.055, 0.012, 0.28, mats.carbonGloss);
      dive.position.set(1.015 * s, 0.21, 2.40);
      dive.rotation.x = 0.18;
      parts.frontWing.add(dive);

      var pylon = box(0.018, 0.13, 0.18, mats.carbon);
      pylon.position.set(0.095 * s, 0.175, 2.48);
      parts.frontWing.add(pylon);
    });

    // =========================================================================
    // 7. REAR WING WITH DRS FLAP & BEAM WING
    // =========================================================================
    [-1, 1].forEach(function (s) {
      var pylonCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.075 * s, 0.36, -1.96),
        new THREE.Vector3(0.08 * s, 0.65, -2.06),
        new THREE.Vector3(0.085 * s, 0.84, -2.14)
      ]);
      parts.rearWing.add(shadowCast(new THREE.Mesh(new THREE.TubeGeometry(pylonCurve, 12, 0.014, 6, false), mats.carbon)));

      var rwEpShape = new THREE.Shape();
      rwEpShape.moveTo(0, 0);
      rwEpShape.lineTo(0.46, 0);
      rwEpShape.lineTo(0.48, 0.56);
      rwEpShape.lineTo(0.06, 0.54);
      rwEpShape.quadraticCurveTo(-0.04, 0.28, 0, 0);
      var rwEpGeo = new THREE.ExtrudeGeometry(rwEpShape, { depth: 0.018, bevelEnabled: false, curveSegments: Q.details ? 12 : 5 });
      rwEpGeo.translate(0, 0, -0.009);
      rwEpGeo.rotateY(Math.PI / 2);
      var rwEp = shadowCast(new THREE.Mesh(rwEpGeo, mats.secondary));
      rwEp.position.set(0.512 * s, 0.41, -1.94);
      parts.rearWing.add(rwEp);
    });

    var beamWing = shadowCast(box(0.96, 0.018, 0.16, mats.carbonGloss));
    beamWing.position.set(0, 0.45, -2.16);
    beamWing.rotation.x = 0.25;
    parts.rearWing.add(beamWing);

    var rwMain = shadowCast(box(1.01, 0.028, 0.24, mats.paint));
    rwMain.position.set(0, 0.81, -2.16);
    rwMain.rotation.x = 0.16;
    parts.rearWing.add(rwMain);

    var drsPod = box(0.055, 0.095, 0.14, mats.carbonGloss);
    drsPod.position.set(0, 0.87, -2.15);
    parts.rearWing.add(drsPod);

    parts.drsFlap.position.set(0, 0.935, -2.29);
    var drsBlade = shadowCast(box(1.00, 0.022, 0.17, mats.accent));
    drsBlade.position.set(0, -0.02, 0.075);
    drsBlade.rotation.x = 0.42;
    parts.drsFlap.add(drsBlade);
    parts.rearWing.add(parts.drsFlap);

    // =========================================================================
    // 8. DOUBLE-WISHBONE SUSPENSION
    // =========================================================================
    var UP = new THREE.Vector3(0, 1, 0);
    function addWishboneArm(p1, p2, radius) {
      var dir = new THREE.Vector3().subVectors(p2, p1), len = dir.length();
      var geo = new THREE.CylinderGeometry(radius, radius, len, 6);
      geo.scale(1.0, 1.0, 2.2);
      var mesh = new THREE.Mesh(geo, mats.carbon);
      mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
      parts.chassis.add(mesh);
    }
    function V(x, y, z) { return new THREE.Vector3(x, y, z); }
    [-1, 1].forEach(function (s) {
      addWishboneArm(V(0.20 * s, 0.44, 1.88), V(0.75 * s, 0.43, 1.72), 0.011);
      addWishboneArm(V(0.23 * s, 0.43, 1.46), V(0.75 * s, 0.43, 1.72), 0.011);
      addWishboneArm(V(0.18 * s, 0.21, 1.86), V(0.75 * s, 0.24, 1.72), 0.012);
      addWishboneArm(V(0.22 * s, 0.21, 1.44), V(0.75 * s, 0.24, 1.72), 0.012);
      addWishboneArm(V(0.21 * s, 0.47, 1.60), V(0.72 * s, 0.26, 1.72), 0.009);
      addWishboneArm(V(0.14 * s, 0.43, -1.55), V(0.73 * s, 0.44, -1.78), 0.012);
      addWishboneArm(V(0.11 * s, 0.42, -1.98), V(0.73 * s, 0.44, -1.78), 0.012);
      addWishboneArm(V(0.15 * s, 0.22, -1.52), V(0.73 * s, 0.24, -1.78), 0.013);
      addWishboneArm(V(0.12 * s, 0.22, -1.96), V(0.73 * s, 0.24, -1.78), 0.013);
      addWishboneArm(V(0.14 * s, 0.34, -1.78), V(0.74 * s, 0.34, -1.78), 0.015);
    });

    // =========================================================================
    // 9. 18" WHEELS, SLICKS & GLOWING BRAKES
    // =========================================================================
    function createTyreLatheGeometry(radius, halfWidth) {
      var rIn = radius * 0.56;
      var pts = [
        new THREE.Vector2(rIn, -halfWidth * 0.92),
        new THREE.Vector2(radius * 0.90, -halfWidth),
        new THREE.Vector2(radius * 0.985, -halfWidth * 0.86),
        new THREE.Vector2(radius, -halfWidth * 0.55),
        new THREE.Vector2(radius, halfWidth * 0.55),
        new THREE.Vector2(radius * 0.985, halfWidth * 0.86),
        new THREE.Vector2(radius * 0.90, halfWidth),
        new THREE.Vector2(rIn, halfWidth * 0.92)
      ];
      var geo = new THREE.LatheGeometry(pts, Q.wheelSegs);
      geo.rotateZ(Math.PI / 2);
      return geo;
    }

    var frontTyreGeo = createTyreLatheGeometry(0.355, 0.165);
    var rearTyreGeo = createTyreLatheGeometry(0.362, 0.215);
    var frontSideGeo = new THREE.RingGeometry(0.20, 0.348, Q.wheelSegs);
    var rearSideGeo = new THREE.RingGeometry(0.20, 0.355, Q.wheelSegs);
    var rimCoverGeo = new THREE.CylinderGeometry(0.21, 0.205, 0.04, Q.wheelSegs);
    rimCoverGeo.rotateZ(Math.PI / 2);
    var brakeDiscGeo = new THREE.CylinderGeometry(0.168, 0.168, 0.032, Q.details ? 24 : 12);
    brakeDiscGeo.rotateZ(Math.PI / 2);
    var caliperGeo = new THREE.BoxGeometry(0.055, 0.13, 0.085);
    var ductGeo = new THREE.BoxGeometry(0.05, 0.18, 0.22);
    var rimAccentGeo = Q.wheelDetails ? new THREE.TorusGeometry(0.195, 0.008, 8, Q.wheelSegs) : null;
    var lockNutGeo = Q.wheelDetails ? new THREE.CylinderGeometry(0.036, 0.044, 0.045, 6) : null;

    [
      { x: 0.84, y: 0.355, z: 1.72, isFront: true, side: 1 },
      { x: -0.84, y: 0.355, z: 1.72, isFront: true, side: -1 },
      { x: 0.84, y: 0.362, z: -1.78, isFront: false, side: 1 },
      { x: -0.84, y: 0.362, z: -1.78, isFront: false, side: -1 }
    ].forEach(function (wc) {
      var pivot = new THREE.Group();
      pivot.position.set(wc.x, wc.y, wc.z);
      pivot.userData.basePos = pivot.position.clone();
      pivot.userData.side = wc.side;
      pivot.userData.isFront = wc.isFront;

      var caliper = new THREE.Mesh(caliperGeo, mats.caliper);
      caliper.position.set(-0.11 * wc.side, -0.02, wc.isFront ? -0.10 : 0.10);
      pivot.add(caliper);
      if (Q.wheelDetails) {
        var duct = new THREE.Mesh(ductGeo, mats.carbon);
        duct.position.set(-0.14 * wc.side, 0.02, 0.0);
        pivot.add(duct);
      }

      var spin = new THREE.Group();
      spin.add(shadowCast(new THREE.Mesh(wc.isFront ? frontTyreGeo : rearTyreGeo, mats.rubber)));

      var hw = wc.isFront ? 0.166 : 0.216;
      var outerSide = new THREE.Mesh(wc.isFront ? frontSideGeo : rearSideGeo, mats.tyreSide);
      outerSide.rotation.y = wc.side > 0 ? Math.PI / 2 : -Math.PI / 2;
      outerSide.position.x = hw * wc.side;
      spin.add(outerSide);

      var cover = new THREE.Mesh(rimCoverGeo, mats.carbonGloss);
      cover.position.x = (hw - 0.028) * wc.side;
      spin.add(cover);

      if (Q.wheelDetails) {
        var rimAccent = new THREE.Mesh(rimAccentGeo, mats.accent);
        rimAccent.rotation.y = Math.PI / 2;
        rimAccent.position.x = (hw - 0.005) * wc.side;
        spin.add(rimAccent);
        var lockNut = new THREE.Mesh(lockNutGeo, mats.titanium);
        lockNut.rotation.z = Math.PI / 2;
        lockNut.position.x = (hw - 0.002) * wc.side;
        spin.add(lockNut);
      }

      var disc = new THREE.Mesh(brakeDiscGeo, mats.brakeDisc);
      disc.position.x = -0.085 * wc.side;
      spin.add(disc);

      pivot.add(spin);
      root.add(pivot);
      parts.wheels.push(pivot);
      parts.wheelSpinGroups.push(spin);
      if (wc.isFront) parts.frontSteerPivots.push(pivot);
    });

    /* game build: everything that never moves on its own becomes one mesh per material */
    if (merge) {
      parts.body = new THREE.Group();
      parts.body.name = 'F1_Body';
      root.add(parts.body);
      mergeByMaterial(THREE, root, parts.wheels.concat([parts.steeringWheel, parts.drsFlap, parts.body]), parts.body);
    }

    // --- Public API ---
    var drsCurrent = 0, explodeCurrent = 0, brakeHeat = 0, rainClock = 0;

    function update(dt, state) {
      var s = state || {}, i;
      var kmh = s.speedKmh || 0, wheelAngVel = kmh / 3.6 / 0.358;

      for (i = 0; i < parts.wheelSpinGroups.length; i++) {
        var w = parts.wheelSpinGroups[i];
        w.rotation.x = (w.rotation.x + wheelAngVel * dt) % (Math.PI * 2);
      }

      var steer = s.steerRad || 0;
      for (i = 0; i < parts.frontSteerPivots.length; i++) parts.frontSteerPivots[i].rotation.y = steer;
      parts.steeringWheel.rotation.z = -steer * 2.4;

      drsCurrent += ((s.drsOpen ? 1 : 0) - drsCurrent) * Math.min(1, dt * 10);
      parts.drsFlap.rotation.x = -drsCurrent * 0.42;

      brakeHeat += ((s.braking ? 1 : 0) - brakeHeat) * Math.min(1, dt * (s.braking ? 6 : 2.2));
      mats.brakeDisc.emissiveIntensity = brakeHeat * 3.4;

      rainClock += dt;
      mats.rainLight.emissiveIntensity = (Math.sin(rainClock * 11) > 0) ? 2.6 : 0.35;

      var aeroSquat = -Math.min(0.022, Math.abs(kmh) * 0.00006);
      var vib = Math.abs(kmh) > 5 ? Math.sin(rainClock * 42) * 0.0018 : 0;
      parts.chassis.position.y = aeroSquat + vib;
      if (parts.body) { parts.body.position.y = aeroSquat + vib; return; }

      explodeCurrent += ((s.exploded ? 1 : 0) - explodeCurrent) * Math.min(1, dt * 5.5);
      parts.frontWing.position.z = explodeCurrent * 0.95;
      parts.rearWing.position.z = -explodeCurrent * 0.85;
      parts.rearWing.position.y = explodeCurrent * 0.32;
      parts.halo.position.y = explodeCurrent * 0.58;
      parts.engineCover.position.y = explodeCurrent * 0.44;
      parts.floor.position.y = -explodeCurrent * 0.24;
      parts.wheels.forEach(function (w) {
        w.position.x = w.userData.basePos.x + w.userData.side * explodeCurrent * 0.52;
      });
    }

    function setLivery(key) {
      var l = LIVERIES[key];
      if (!l) return;
      mats.paint.color.setHex(l.primary);
      mats.paint.metalness = l.metalness;
      mats.paint.roughness = l.roughness;
      mats.paint.clearcoat = l.clearcoat;
      mats.secondary.color.setHex(l.secondary);
      mats.accent.color.setHex(l.accent);
      if (config.srgb) ['paint', 'secondary', 'accent'].forEach(function (k) { mats[k].color.convertSRGBToLinear(); });
    }

    function setTyre(key) {
      var t = TYRES[key];
      if (!t) return;
      mats.tyreSide = tyreMat(t.color);
      parts.wheelSpinGroups.forEach(function (sp) {
        sp.children.forEach(function (o) { if (o.isMesh && o.geometry.type === 'RingGeometry') o.material = mats.tyreSide; });
      });
    }

    function setWireframe(enabled) {
      ownMats.forEach(function (k) { mats[k].wireframe = !!enabled; });
    }

    /* frees this car's geometry and own materials; the shared textures and materials stay for other cars */
    function dispose() {
      root.traverse(function (obj) { if (obj.isMesh && obj.geometry) obj.geometry.dispose(); });
      ownMats.forEach(function (k) { mats[k].dispose(); });
    }

    return { group: root, parts: parts, update: update, setLivery: setLivery, setTyre: setTyre, setWireframe: setWireframe, dispose: dispose, LIVERIES: LIVERIES, TYRES: TYRES };
  }

  window.createF1Bolide = createF1Bolide;
})();
