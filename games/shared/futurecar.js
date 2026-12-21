/* Kodify Kids: NOVA-2080 concept car, the "Kelajak" car in Poyga maydoni (three.js r128, no external assets).
 *   const car = createFutureCar(THREE, { livery: 'neon', lod: 'game', color: 0x0ea5e9, srgb: true });
 *   car.update(dt, { speedKmh, steerRad, braking, boost });
 * Extra options for the game: color (main paint), metalness (paint, low without an env map),
 * srgb (renderer uses sRGB output, so hex colours are converted). Canvas textures are shared by all cars.
 */
(function () {
  let texCache = null;

/*
 * Usage example (Three.js r128):
 *   const car = createFutureCar(THREE, { livery: 'neon', lod: 'game' });
 *   scene.add(car.group);
 *   // In your animation loop:
 *   car.update(dt, { speedKmh: 185, steerRad: 0.15, braking: false, boost: true });
 *   // Switch color scheme anytime:
 *   car.setLivery('galaxy');
 *   // Clean up on scene unload:
 *   car.dispose();
 */
function createFutureCar(THREE, opts) {
  const cfg = Object.assign({ livery: 'neon', lod: 'game' }, opts || {});

  const LOD = {
    ultra:  { hullSegs: 28, wheelSegs: 36, tubeSegs: 24, radialSegs: 10 },
    game:   { hullSegs: 18, wheelSegs: 24, tubeSegs: 16, radialSegs: 7  },
    mobile: { hullSegs: 12, wheelSegs: 16, tubeSegs: 10, radialSegs: 5  }
  };
  const Q = LOD[cfg.lod] || LOD.game;

  const LIVERIES = {
    neon:   { name: 'Neon Pulse',  primary: 0x0ea5e9, secondary: 0x1e1b4b, glow: 0x00f5ff },
    ice:    { name: 'Ice Glacier', primary: 0xe2e8f0, secondary: 0x1e3a5f, glow: 0x38bdf8 },
    sunset: { name: 'Sunset Pop',  primary: 0xff6b4a, secondary: 0x3b1d5e, glow: 0xffc837 },
    lime:   { name: 'Hyper Lime',  primary: 0x84cc16, secondary: 0x0f172a, glow: 0x4ade80 },
    galaxy: { name: 'Galaxy Star', primary: 0x9333ea, secondary: 0x17153b, glow: 0xf472b6 }
  };
  const liv = Object.assign({}, LIVERIES[cfg.livery] || LIVERIES.neon);
  if (cfg.color != null) liv.primary = cfg.color;

  // --- Lightweight BufferGeometry Merger (keeps draw calls < 25 on mobile) ---
  function mergeGeos(geometries) {
    let totalVerts = 0;
    const prepared = geometries.map(function (g) {
      const ni = g.index ? g.toNonIndexed() : g;
      if (!ni.attributes.normal) ni.computeVertexNormals();
      totalVerts += ni.attributes.position.count;
      return ni;
    });
    const pos = new Float32Array(totalVerts * 3);
    const norm = new Float32Array(totalVerts * 3);
    const uv = new Float32Array(totalVerts * 2);
    let offset = 0;
    for (let i = 0; i < prepared.length; i++) {
      const g = prepared[i];
      const count = g.attributes.position.count;
      pos.set(g.attributes.position.array, offset * 3);
      norm.set(g.attributes.normal.array, offset * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, offset * 2);
      offset += count;
      if (g !== geometries[i]) g.dispose();
      geometries[i].dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return out;
  }

  // --- Smooth Lofted Hull Builder from Cross-Section Rings ---
  function createLoftedHull(rings, capStart, capEnd) {
    const ringLen = rings[0].length;
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let r = 0; r < rings.length; r++) {
      const v = r / (rings.length - 1);
      for (let i = 0; i < ringLen; i++) {
        const p = rings[r][i];
        positions.push(p[0], p[1], p[2]);
        uvs.push(i / (ringLen - 1), v);
      }
    }
    for (let r = 0; r < rings.length - 1; r++) {
      for (let i = 0; i < ringLen - 1; i++) {
        const a = r * ringLen + i;
        const b = r * ringLen + i + 1;
        const c = (r + 1) * ringLen + i + 1;
        const d = (r + 1) * ringLen + i;
        indices.push(a, c, b, a, d, c);
      }
    }
    if (capStart) {
      const ci = positions.length / 3;
      let cx = 0, cy = 0, cz = 0;
      for (let i = 0; i < ringLen - 1; i++) { cx += rings[0][i][0]; cy += rings[0][i][1]; cz += rings[0][i][2]; }
      cx /= (ringLen - 1); cy /= (ringLen - 1); cz /= (ringLen - 1);
      positions.push(cx, cy, cz); uvs.push(0.5, 0);
      for (let i = 0; i < ringLen - 1; i++) indices.push(ci, i, i + 1);
    }
    if (capEnd) {
      const last = rings.length - 1;
      const base = last * ringLen;
      const ci = positions.length / 3;
      let cx = 0, cy = 0, cz = 0;
      for (let i = 0; i < ringLen - 1; i++) { cx += rings[last][i][0]; cy += rings[last][i][1]; cz += rings[last][i][2]; }
      cx /= (ringLen - 1); cy /= (ringLen - 1); cz /= (ringLen - 1);
      positions.push(cx, cy, cz); uvs.push(0.5, 1);
      for (let i = 0; i < ringLen - 1; i++) indices.push(ci, base + i + 1, base + i);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function makeRing(z, halfW, yBot, yTop, topPow, botPow, segs) {
    const ring = [];
    const cy = (yBot + yTop) * 0.5;
    const ry = (yTop - yBot) * 0.5;
    for (let i = 0; i <= segs; i++) {
      const t = (i / segs) * Math.PI * 2;
      const ct = Math.cos(t);
      const st = Math.sin(t);
      const x = Math.sign(ct) * Math.pow(Math.abs(ct), 0.78) * halfW;
      const y = cy + Math.sign(st) * Math.pow(Math.abs(st), st >= 0 ? topPow : botPow) * ry;
      ring.push([x, y, z]);
    }
    return ring;
  }

  // --- Procedural CanvasTextures (Zero External Assets) ---
  function makeTreadTexture() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#181c26';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#0d1018';
    ctx.lineWidth = 5;
    for (let y = -16; y < 144; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(64, y + 14);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(60, 0, 8, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 10);
    return tex;
  }

  function makeBodyStripeTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 256);
    // Subtle playful tech-grid hex sheen
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 256; i += 32) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  // made once and shared by every car
  if (!texCache) texCache = { tread: makeTreadTexture(), body: makeBodyStripeTexture() };
  const treadTex = texCache.tread;
  const bodyTex = texCache.body;

  // --- Shared Material Palette ---
  const mats = {
    primary: new THREE.MeshPhysicalMaterial({
      color: liv.primary,
      map: bodyTex,
      metalness: 0.22,
      roughness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08
    }),
    secondary: new THREE.MeshPhysicalMaterial({
      color: liv.secondary,
      metalness: 0.35,
      roughness: 0.28,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16
    }),
    canopy: new THREE.MeshPhysicalMaterial({
      color: 0x0b172a,
      metalness: 0.15,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.72
    }),
    interior: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.65,
      metalness: 0.2
    }),
    neon: new THREE.MeshStandardMaterial({
      color: liv.glow,
      emissive: new THREE.Color(liv.glow),
      emissiveIntensity: 2.2,
      roughness: 0.15,
      metalness: 0.1
    }),
    tailLight: new THREE.MeshStandardMaterial({
      color: 0xff2a55,
      emissive: new THREE.Color(0xff1e4d),
      emissiveIntensity: 1.8,
      roughness: 0.15
    }),
    thruster: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x00b4ff),
      emissiveIntensity: 2.0,
      roughness: 0.1
    }),
    tyre: new THREE.MeshStandardMaterial({
      map: treadTex,
      color: 0x262c3a,
      roughness: 0.78,
      metalness: 0.08
    }),
    wheelGlow: new THREE.MeshStandardMaterial({
      color: liv.glow,
      emissive: new THREE.Color(liv.glow),
      emissiveIntensity: 2.4,
      roughness: 0.2
    })
  };

  if (cfg.metalness != null) mats.primary.metalness = cfg.metalness;
  // the renderer uses sRGB output: read the hex colours as sRGB
  if (cfg.srgb) Object.keys(mats).forEach(function (k) {
    const m = mats[k];
    if (m.color) m.color.convertSRGBToLinear();
    if (m.emissive) m.emissive.convertSRGBToLinear();
    if (m.map) m.map.encoding = THREE.sRGBEncoding;
  });

  // --- Root & Animated Hierarchy ---
  const root = new THREE.Group();
  root.name = 'FutureCar2080_Root';

  const bodyGroup = new THREE.Group(); // Gently bobs for electric/hover feel
  root.add(bodyGroup);

  const spoilerGroup = new THREE.Group();
  bodyGroup.add(spoilerGroup);

  const primaryGeos = [];
  const secondaryGeos = [];
  const neonGeos = [];
  const tailGeos = [];
  const thrusterGeos = [];
  const interiorGeos = [];

  // =========================================================================
  // 1. SMOOTH TEARDROP AERODYNAMIC LOFTED HULL (Length ~4.5, Width ~1.9)
  // =========================================================================
  const hullSpecs = [
    // [z, halfW, yBot, yTop, topPow, botPow]
    [ 2.25, 0.22, 0.28, 0.36, 0.85, 0.75], // Friendly rounded nose tip
    [ 2.08, 0.58, 0.20, 0.48, 0.85, 0.65],
    [ 1.72, 0.84, 0.18, 0.64, 0.82, 0.55], // Front wheel arches flare
    [ 1.15, 0.94, 0.17, 0.76, 0.78, 0.50], // Wide front shoulders
    [ 0.45, 0.91, 0.16, 0.80, 0.76, 0.50], // Cockpit beltline
    [-0.35, 0.93, 0.16, 0.82, 0.78, 0.50], // Rear haunch swell
    [-1.15, 0.95, 0.18, 0.84, 0.80, 0.52], // Wide rear fender skirts
    [-1.78, 0.82, 0.22, 0.78, 0.82, 0.60], // Teardrop taper
    [-2.22, 0.56, 0.30, 0.66, 0.85, 0.70]  // Clean electric tail
  ];
  const hullRings = hullSpecs.map(function (s) {
    return makeRing(s[0], s[1], s[2], s[3], s[4], s[5], Q.hullSegs);
  });
  primaryGeos.push(createLoftedHull(hullRings, true, true));

  // Sculpted lower rocker chassis & diffuser tray (secondary)
  const floorGeo = new THREE.BoxGeometry(1.52, 0.12, 3.85);
  floorGeo.translate(0, 0.17, -0.02);
  secondaryGeos.push(floorGeo);

  // Sleek Fender Skirts partly covering the hubless wheels
  const skirtCoords = [
    { x:  0.88, z:  1.34, s:  1 },
    { x: -0.88, z:  1.34, s: -1 },
    { x:  0.89, z: -1.32, s:  1 },
    { x: -0.89, z: -1.32, s: -1 }
  ];
  const skirtShape = new THREE.Shape();
  skirtShape.moveTo(-0.46, 0.0);
  skirtShape.quadraticCurveTo(-0.42, 0.34, 0.0, 0.36);
  skirtShape.quadraticCurveTo(0.42, 0.34, 0.46, 0.0);
  skirtShape.lineTo(0.38, -0.04);
  skirtShape.quadraticCurveTo(0.0, 0.12, -0.38, -0.04);
  skirtShape.closePath();

  skirtCoords.forEach(function (sc) {
    // Sleek sculpted aero fender skirt partly covering upper half of hubless wheel
    const sg = new THREE.ExtrudeGeometry(skirtShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 2 });
    sg.translate(0, 0, -0.03);
    sg.rotateY(Math.PI / 2);
    sg.translate(sc.x + sc.s * 0.11, 0.44, sc.z);
    primaryGeos.push(sg);

    // Glowing fender accent rim along arch
    const archTrim = new THREE.TorusGeometry(0.41, 0.014, Q.radialSegs, Math.max(12, Q.wheelSegs / 2), Math.PI);
    archTrim.rotateY(Math.PI / 2);
    archTrim.translate(sc.x + sc.s * 0.145, 0.38, sc.z);
    secondaryGeos.push(archTrim);
  });

  // Friendly Small Twin Rear Aero Fins (ExtrudeGeometry)
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.85, 0);
  finShape.quadraticCurveTo(0.92, 0.26, 0.78, 0.34);
  finShape.quadraticCurveTo(0.38, 0.24, 0, 0.04);
  finShape.closePath();

  for (const s of [-1, 1]) {
    const fg = new THREE.ExtrudeGeometry(finShape, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
    fg.translate(0, 0, -0.0225);
    fg.rotateY(Math.PI / 2); // +X -> -Z
    fg.rotateZ(-0.16 * s);
    fg.translate(0.56 * s, 0.74, -1.25);
    primaryGeos.push(fg);

    // Glowing fin edge accent
    const finStrip = new THREE.BoxGeometry(0.025, 0.032, 0.62);
    finStrip.rotateX(0.24);
    finStrip.translate(0.59 * s, 0.92, -1.72);
    neonGeos.push(finStrip);
  }

  // =========================================================================
  // 2. GLASS BUBBLE CANOPY & PLAYFUL COCKPIT INTERIOR
  // =========================================================================
  const canopySpecs = [
    [ 1.32, 0.34, 0.66, 0.74, 0.9, 0.9],
    [ 0.90, 0.58, 0.70, 1.00, 0.82, 0.85],
    [ 0.25, 0.64, 0.72, 1.14, 0.82, 0.85], // High friendly bubble dome
    [-0.45, 0.60, 0.72, 1.10, 0.82, 0.85],
    [-1.12, 0.44, 0.74, 0.94, 0.85, 0.85],
    [-1.55, 0.22, 0.74, 0.80, 0.90, 0.90]
  ];
  const canopyRings = canopySpecs.map(function (s) {
    return makeRing(s[0], s[1], s[2], s[3], s[4], s[5], Q.hullSegs);
  });
  const canopyMesh = new THREE.Mesh(createLoftedHull(canopyRings, true, true), mats.canopy);
  canopyMesh.castShadow = true;
  bodyGroup.add(canopyMesh);

  // Subtle cockpit seats & glowing HUD console visible through glass
  for (const s of [-1, 1]) {
    const seat = new THREE.BoxGeometry(0.32, 0.36, 0.36);
    seat.rotateX(-0.22);
    seat.translate(0.24 * s, 0.78, -0.18);
    interiorGeos.push(seat);
  }
  const consoleDash = new THREE.BoxGeometry(0.86, 0.14, 0.30);
  consoleDash.translate(0, 0.76, 0.62);
  interiorGeos.push(consoleDash);

  const hudGlow = new THREE.BoxGeometry(0.62, 0.045, 0.04);
  hudGlow.translate(0, 0.84, 0.68);
  neonGeos.push(hudGlow);

  // =========================================================================
  // 3. GLOWING NEON LIGHT STRIPS (Headlight, Tail Bar, Side Underglow)
  // =========================================================================
  // Curved Front Headlight Bar (CatmullRomCurve3 + TubeGeometry)
  const frontLightCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.76, 0.44, 1.84),
    new THREE.Vector3(-0.48, 0.38, 2.12),
    new THREE.Vector3( 0.0,  0.34, 2.255),
    new THREE.Vector3( 0.48, 0.38, 2.12),
    new THREE.Vector3( 0.76, 0.44, 1.84)
  ]);
  neonGeos.push(new THREE.TubeGeometry(frontLightCurve, Q.tubeSegs, 0.026, Q.radialSegs, false));

  // Side Underglow Neon Strips (Left & Right)
  for (const s of [-1, 1]) {
    const underCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.82 * s, 0.16,  0.84),
      new THREE.Vector3(0.86 * s, 0.15,  0.0),
      new THREE.Vector3(0.84 * s, 0.16, -0.82)
    ]);
    neonGeos.push(new THREE.TubeGeometry(underCurve, Math.max(8, Q.tubeSegs - 6), 0.024, Q.radialSegs, false));
  }

  // Curved Rear Tail Light Bar (Brightens on braking)
  const tailLightCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.72, 0.66, -1.96),
    new THREE.Vector3(-0.42, 0.62, -2.19),
    new THREE.Vector3( 0.0,  0.60, -2.235),
    new THREE.Vector3( 0.42, 0.62, -2.19),
    new THREE.Vector3( 0.72, 0.66, -1.96)
  ]);
  tailGeos.push(new THREE.TubeGeometry(tailLightCurve, Q.tubeSegs, 0.032, Q.radialSegs, false));

  // =========================================================================
  // 4. ELECTRIC / HOVER BLUE THRUSTERS (No Exhaust — Brightens on Speed/Boost)
  // =========================================================================
  for (const s of [-1, 1]) {
    // Outer thruster nozzle housing (secondary)
    const housing = new THREE.CylinderGeometry(0.16, 0.19, 0.22, Q.wheelSegs, 1, true);
    housing.rotateX(Math.PI / 2);
    housing.translate(0.32 * s, 0.41, -2.16);
    secondaryGeos.push(housing);

    // Glowing plasma core & inner thruster ring
    const core = new THREE.CylinderGeometry(0.13, 0.06, 0.18, Q.wheelSegs);
    core.rotateX(Math.PI / 2);
    core.translate(0.32 * s, 0.41, -2.20);
    thrusterGeos.push(core);

    const ring = new THREE.TorusGeometry(0.145, 0.022, Q.radialSegs, Q.wheelSegs);
    ring.translate(0.32 * s, 0.41, -2.26);
    thrusterGeos.push(ring);
  }
  // Central hover diffuser glow bar
  const hoverBar = new THREE.BoxGeometry(0.36, 0.06, 0.06);
  hoverBar.translate(0, 0.29, -2.18);
  thrusterGeos.push(hoverBar);

  // Merge all static parts by material (huge draw-call win for cheap Android GPUs!)
  const primaryMesh = new THREE.Mesh(mergeGeos(primaryGeos), mats.primary);
  primaryMesh.castShadow = true;
  primaryMesh.receiveShadow = true;
  bodyGroup.add(primaryMesh);

  const secondaryMesh = new THREE.Mesh(mergeGeos(secondaryGeos), mats.secondary);
  secondaryMesh.castShadow = true;
  secondaryMesh.receiveShadow = true;
  bodyGroup.add(secondaryMesh);

  const interiorMesh = new THREE.Mesh(mergeGeos(interiorGeos), mats.interior);
  bodyGroup.add(interiorMesh);

  const neonMesh = new THREE.Mesh(mergeGeos(neonGeos), mats.neon);
  bodyGroup.add(neonMesh);

  const tailMesh = new THREE.Mesh(mergeGeos(tailGeos), mats.tailLight);
  bodyGroup.add(tailMesh);

  const thrusterMesh = new THREE.Mesh(mergeGeos(thrusterGeos), mats.thruster);
  bodyGroup.add(thrusterMesh);

  // =========================================================================
  // 5. ACTIVE REAR SPOILER (Smoothly rises above 150 km/h)
  // =========================================================================
  spoilerGroup.position.set(0, 0.74, -1.96);

  const wingGeo = new THREE.BoxGeometry(1.16, 0.042, 0.28);
  const wingMesh = new THREE.Mesh(wingGeo, mats.primary);
  wingMesh.castShadow = true;
  spoilerGroup.add(wingMesh);

  const wingNeonGeo = new THREE.BoxGeometry(1.18, 0.02, 0.035);
  wingNeonGeo.translate(0, 0.015, -0.14);
  spoilerGroup.add(new THREE.Mesh(wingNeonGeo, mats.neon));

  const struts = [];
  for (const s of [-1, 1]) {
    const st = new THREE.BoxGeometry(0.04, 0.24, 0.08);
    st.translate(0.34 * s, -0.12, 0.02);
    struts.push(st);
  }
  spoilerGroup.add(new THREE.Mesh(mergeGeos(struts), mats.secondary));

  // =========================================================================
  // 6. HUBLESS GLOWING WHEELS (Ring Tyre + Emissive Inner Rim, Sit on y = 0)
  // =========================================================================
  const wheelRadius = 0.36;
  const wheelHalfW = 0.145;

  // Hollow ring tyre profile via LatheGeometry (open center for hubless look!)
  function createHublessTyreGeo() {
    const rOuter = wheelRadius;
    const rInner = wheelRadius * 0.66;
    const pts = [
      new THREE.Vector2(rInner, -wheelHalfW * 0.78),
      new THREE.Vector2(rOuter * 0.90, -wheelHalfW),
      new THREE.Vector2(rOuter, -wheelHalfW * 0.65),
      new THREE.Vector2(rOuter,  wheelHalfW * 0.65),
      new THREE.Vector2(rOuter * 0.90,  wheelHalfW),
      new THREE.Vector2(rInner,  wheelHalfW * 0.78),
      new THREE.Vector2(rInner * 0.97, 0.0),
      new THREE.Vector2(rInner, -wheelHalfW * 0.78)
    ];
    const g = new THREE.LatheGeometry(pts, Q.wheelSegs);
    g.rotateZ(Math.PI / 2);
    return g;
  }

  const sharedTyreGeo = createHublessTyreGeo();
  const sharedRimGlowGeo = new THREE.TorusGeometry(wheelRadius * 0.65, 0.030, Q.radialSegs, Q.wheelSegs);
  sharedRimGlowGeo.rotateY(Math.PI / 2);

  const wheelDefs = [
    { name: 'FL', x:  0.86, z:  1.34, isFront: true  },
    { name: 'FR', x: -0.86, z:  1.34, isFront: true  },
    { name: 'RL', x:  0.87, z: -1.32, isFront: false },
    { name: 'RR', x: -0.87, z: -1.32, isFront: false }
  ];

  const wheelPivots = [];
  const frontSteerPivots = [];
  const wheelSpinMeshes = [];

  wheelDefs.forEach(function (wd) {
    const pivot = new THREE.Group();
    pivot.position.set(wd.x, wheelRadius, wd.z); // Bottom of wheel sits exactly on y = 0

    const spinGroup = new THREE.Group();
    const tyreMesh = new THREE.Mesh(sharedTyreGeo, mats.tyre);
    tyreMesh.castShadow = true;
    spinGroup.add(tyreMesh);

    // Emissive hubless inner neon ring (visible on both outer and inner sides)
    const rimRing = new THREE.Mesh(sharedRimGlowGeo, mats.wheelGlow);
    spinGroup.add(rimRing);

    pivot.add(spinGroup);
    root.add(pivot);

    wheelPivots.push(pivot);
    wheelSpinMeshes.push(spinGroup);
    if (wd.isFront) frontSteerPivots.push(pivot);
  });

  // --- Animation State & Public API ---
  let spoilerLift = 0;
  let thrusterGlow = 2.0;
  let brakeGlow = 1.8;
  let hoverTime = 0;

  function update(dt, state) {
    const s = state || {};
    const speedKmh = s.speedKmh || 0;
    const steerRad = s.steerRad || 0;
    const braking = !!s.braking;
    const boost = !!s.boost;

    // 1. Spin hubless wheels proportionally to speed
    const speedMs = speedKmh / 3.6;
    const angVel = speedMs / wheelRadius;
    for (let i = 0; i < wheelSpinMeshes.length; i++) {
      wheelSpinMeshes[i].rotation.x = (wheelSpinMeshes[i].rotation.x + angVel * dt) % (Math.PI * 2);
    }

    // 2. Steer front wheels
    for (let i = 0; i < frontSteerPivots.length; i++) {
      frontSteerPivots[i].rotation.y = steerRad;
    }

    // 3. Active rear spoiler smoothly rises above 150 km/h
    const targetSpoiler = (speedKmh > 150 || boost) ? 1 : 0;
    spoilerLift += (targetSpoiler - spoilerLift) * Math.min(1, dt * 6.5);
    spoilerGroup.position.y = 0.74 + spoilerLift * 0.22;
    spoilerGroup.rotation.x = spoilerLift * 0.20;

    // 4. Blue thruster glow intensifies with speed & boost
    const speedFactor = Math.min(1, speedKmh / 280);
    const targetThruster = 1.2 + speedFactor * 2.2 + (boost ? 3.4 : 0);
    thrusterGlow += (targetThruster - thrusterGlow) * Math.min(1, dt * 9);
    mats.thruster.emissiveIntensity = thrusterGlow + (boost ? Math.sin(hoverTime * 35) * 0.55 : 0);

    // 5. Rear tail lights brighten clearly when braking
    const targetBrake = braking ? 5.2 : 1.6;
    brakeGlow += (targetBrake - brakeGlow) * Math.min(1, dt * 12);
    mats.tailLight.emissiveIntensity = brakeGlow;

    // 6. Small friendly hover bob on body
    hoverTime += dt;
    bodyGroup.position.y = Math.sin(hoverTime * 3.6) * 0.018;
    bodyGroup.rotation.z = -steerRad * 0.06;
  }

  function setLivery(key) {
    const l = LIVERIES[key];
    if (!l) return;
    mats.primary.color.setHex(l.primary);
    mats.secondary.color.setHex(l.secondary);
    mats.neon.color.setHex(l.glow);
    mats.neon.emissive.setHex(l.glow);
    mats.wheelGlow.color.setHex(l.glow);
    mats.wheelGlow.emissive.setHex(l.glow);
    if (cfg.srgb) ['primary', 'secondary', 'neon', 'wheelGlow'].forEach(function (k) {
      mats[k].color.convertSRGBToLinear();
      if (mats[k].emissive) mats[k].emissive.convertSRGBToLinear();
    });
  }

  function dispose() {
    const disposedGeos = new Set();
    root.traverse(function (obj) {
      if (obj.isMesh && obj.geometry && !disposedGeos.has(obj.geometry)) {
        obj.geometry.dispose();
        disposedGeos.add(obj.geometry);
      }
    });
    Object.keys(mats).forEach(function (k) { mats[k].dispose(); });
    // the canvas textures are shared with the other cars, so they stay
  }

  return {
    group: root,
    parts: {
      body: bodyGroup,
      spoiler: spoilerGroup,
      wheels: wheelPivots,
      wheelSpinGroups: wheelSpinMeshes,
      frontSteerPivots: frontSteerPivots,
      canopy: canopyMesh,
      thrusters: thrusterMesh
    },
    update: update,
    setLivery: setLivery,
    dispose: dispose
  };
}

  window.createFutureCar = createFutureCar;
})();
