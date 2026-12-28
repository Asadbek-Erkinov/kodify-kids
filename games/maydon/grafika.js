/* Kodify Kids, Poyga maydoni: the realistic look of all four tracks.
   Twelve techniques, all made in code (no downloaded pictures):
    1 procedural noise   snow, grass, sand, asphalt and mountains come from tileable noise
    2 normal maps        tyre ruts, cracks and tiles have real depth; cars leave fresh tracks
    3 roughness map      ice, puddles and water shine, the rest stays matt
    4 ambient occlusion  dark ground under trees and cars, dark inner branches
    5 HDRI sky           a sky baked in high range; it also lights everything (environment map)
    6 soft shadows       a low sun (or moon) throws long shadows over the road
    7 planar reflection  the lake, the ford, the oasis and the wet square are real mirrors
    8 subsurface scatter light glows through snow, grass and sand
    9 particles          wheels throw snow, dust, smoke or water
   10 volumetric light   beams from headlights and street lamps, sun rays in the air
   11 motion blur        from the camera's own movement; cars stay sharp
   12 colour grade       film-like colours at the very end
   LOOKS holds what differs between the tracks.
   const W = KKGfx.build(ctx); each frame W.update(dt, state) then W.render(); W.quality(0|1|2); W.dispose(). */
(function () {
  "use strict";
  /* sky: z top, m middle, h horizon, cd/cl dark and lit cloud, cov cloud cover (lower = more), sun, night
     snow light: sss/bk colours, spark; aoc occlusion colour; patch: second ground colour in large spots
     part: [shade, lit] for ground dust, water and tyre smoke; grade: exposure, shadows, lights, saturation, contrast, vignette */
  var LOOKS = {
    qish: { fog: 0xCDC3D6, sun: [.74, .4, .46], sky: { z: [.075, .19, .46], m: [.20, .42, .72], h: [.60, .52, .62], b: [.50, .50, .62], cd: [.40, .38, .56], cl: [1.12, .72, .64], cov: .46, sun: 1, night: 0 },
      sss: [.52, .23, .27], bk: [.85, .42, .40], spark: 1, aoc: [.30, .36, .52], patch: [1, 1, 1], patchK: 0, lamp: 0, head: .8, beam: [1.5, 2.2], ray: 0,
      part: [[.62, .66, .86], [1, .96, .94], [.62, .66, .86], [1, .96, .94], [.62, .66, .86], [1, .96, .94]], always: 1, dust: 1, wet: .3, grade: { ex: [.86, .87, .92], lo: [-.018, 0, .05], hi: [.02, .004, -.018], sat: 1.2, con: .42, vig: .42 } },
    vodiy: { fog: 0xC3D3DC, sun: [.62, .52, .59], sky: { z: [.07, .24, .62], m: [.24, .52, .88], h: [.72, .76, .80], b: [.40, .46, .38], cd: [.55, .60, .74], cl: [1.25, 1.12, .98], cov: .47, sun: 1, night: 0 },
      sss: [.20, .30, .03], bk: [.62, .85, .12], spark: 0, aoc: [.22, .30, .26], patch: [1.45, 1.12, .62], patchK: .75, lamp: 0, head: .1, beam: [.45, .6], ray: .5,
      part: [[.42, .33, .23], [.80, .68, .50], [.55, .72, .84], [1, 1, 1], [.62, .62, .66], [.92, .92, .95]], always: 0, dust: 1.2, wet: 1.5, grade: { ex: [.98, .97, .93], lo: [-.012, .004, .022], hi: [.028, .012, -.03], sat: 1.16, con: .4, vig: .36 } },
    chol: { fog: 0xEBC39A, sun: [.70, .36, .62], sky: { z: [.10, .25, .52], m: [.55, .58, .66], h: [1.0, .66, .40], b: [.72, .50, .32], cd: [.72, .46, .42], cl: [1.35, .86, .56], cov: .55, sun: 1.2, night: 0 },
      sss: [.42, .17, .05], bk: [.70, .36, .12], spark: .5, aoc: [.42, .28, .30], patch: [1.05, .86, .74], patchK: .8, lamp: 0, head: .2, beam: [.6, .8], ray: .6,
      part: [[.62, .42, .26], [1, .80, .55], [.55, .70, .80], [1, 1, .97], [.66, .58, .52], [.95, .88, .80]], always: 0, dust: 1.5, wet: 1.5, grade: { ex: [.96, .92, .88], lo: [-.004, -.004, .034], hi: [.034, .008, -.036], sat: 1.14, con: .42, vig: .42 } },
    shahar: { fog: 0x1D1838, sun: [-.52, .60, .60], sky: { z: [.006, .008, .035], m: [.018, .018, .075], h: [.13, .055, .19], b: [.03, .025, .06], cd: [.022, .018, .055], cl: [.12, .085, .19], cov: .5, sun: .0, night: 1 },
      sss: [0, 0, 0], bk: [0, 0, 0], spark: 0, aoc: [.35, .35, .5], patch: [.8, .8, 1], patchK: .3, lamp: 1, head: 1.6, beam: [.9, 1.3], ray: 0,
      part: [[.20, .18, .30], [.52, .48, .62], [.25, .28, .48], [.80, .85, 1], [.20, .20, .30], [.52, .52, .66]], always: 0, dust: 1, wet: .8, grade: { ex: [1.15, 1.1, 1.18], lo: [-.004, -.002, .022], hi: [.02, .0, .01], sat: 1.2, con: .3, vig: .5 } }
  };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var ss = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- noise that repeats every (px, py) cells ---------- */
  var LAT = new Float32Array(65536);
  (function () { var s = 1234567; for (var i = 0; i < 65536; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; LAT[i] = s / 0x7fffffff; } })();
  function vn(x, y, px, py) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    var x0 = ((ix % px) + px) % px, x1 = (x0 + 1) % px, y0 = (((iy % py) + py) % py) << 8, y1 = ((((iy + 1) % py) + py) % py) << 8;
    var a = LAT[y0 + x0], b = LAT[y0 + x1], c = LAT[y1 + x0], d = LAT[y1 + x1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function fbm(x, y, px, py, o) { var s = 0, a = .5, n = 0; for (var i = 0; i < o; i++) { s += a * vn(x, y, px, py); n += a; a *= .5; x *= 2; y *= 2; px *= 2; py *= 2; } return s / n; }

  /* paint(u, v, out): out = [height in metres, r, g, b, roughness]; gives colour, normal and roughness maps */
  function surface(w, h, mw, mh, strength, aniso, paint) {
    var H = new Float32Array(w * h), A = document.createElement("canvas"), B = document.createElement("canvas"), C = document.createElement("canvas"), o = [0, 0, 0, 0, 0], x, y, k;
    [A, B, C].forEach(function (c) { c.width = w; c.height = h; });
    var ga = A.getContext("2d"), gb = B.getContext("2d"), gc = C.getContext("2d"), a = ga.createImageData(w, h), b = gb.createImageData(w, h), c = gc.createImageData(w, h);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      paint(x / w, y / h, o); k = y * w + x; H[k] = o[0]; k *= 4;
      a.data[k] = o[1] * 255; a.data[k + 1] = o[2] * 255; a.data[k + 2] = o[3] * 255; c.data[k] = c.data[k + 1] = c.data[k + 2] = o[4] * 255; a.data[k + 3] = c.data[k + 3] = 255;
    }
    var sx = strength * w / mw / 2, sy = strength * h / mh / 2;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var dx = (H[y * w + (x + 1) % w] - H[y * w + (x + w - 1) % w]) * sx, dy = (H[((y + 1) % h) * w + x] - H[((y + h - 1) % h) * w + x]) * sy, l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      k = (y * w + x) * 4; b.data[k] = (-dx * l * .5 + .5) * 255; b.data[k + 1] = (-dy * l * .5 + .5) * 255; b.data[k + 2] = (l * .5 + .5) * 255; b.data[k + 3] = 255;
    }
    ga.putImageData(a, 0, 0); gb.putImageData(b, 0, 0); gc.putImageData(c, 0, 0);
    var mk = function (cv, srgb) { var t = new THREE.CanvasTexture(cv); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.encoding = THREE.sRGBEncoding; return t; };
    return { map: mk(A, 1), normalMap: mk(B), roughnessMap: mk(C) };
  }
  function snowSurface(n, an) {
    return surface(n, n, 11, 11, 1.5, an, function (u, v, o) {
      var a = fbm(u * 5, v * 5, 5, 5, 5), b = fbm(u * 9 + a * 2, v * 26, 9, 26, 3);
      o[0] = a * .55 + b * .12; var s = .87 + a * .1 + b * .03;
      o[1] = s * .985; o[2] = s * .992; o[3] = Math.min(1, s * 1.012); o[4] = .72 + b * .2;
    });
  }
  /* the road: packed snow, ruts with tread, ice patches. 18 m wide, 36 m long, repeats along the road */
  var RUTS = [[-6.3, .5, 1, .3, .8], [-4.8, .5, 1, .3, .8], [-2.5, .7, 1, 2.1, 1], [-1, .7, 1, 2.1, 1], [1.3, .6, 2, 4, 1], [2.8, .6, 2, 4, 1], [5, .45, 1, 5.2, .85], [6.5, .45, 1, 5.2, .85], [-3.6, 1.5, 1, 1, .55], [3.9, 1.6, 1, 3, .55]];
  function roadSurface(w, h, an) {
    var MW = 18, MH = 36;
    return surface(w, h, MW, MH, 1.25, an, function (u, v, o) {
      var x = (u - .5) * MW, y = v * MH, a = fbm(u * 9, v * 18, 9, 18, 4), wear = fbm(u * 3 + 7, v * 7, 3 * 16, 7, 3), rut = 0, tr = 0;
      for (var i = 0; i < RUTS.length; i++) {
        var R = RUTS[i], d = x - R[0] - R[1] * Math.sin(v * 6.2832 * R[2] + R[3]), ad = Math.abs(d);
        if (ad > .42) continue;
        var k = (1 - ss(.2, .27, ad)) * R[4] * ss(.3, .52, wear + (i % 3) * .05);
        if (k > rut) { rut = k; tr = (Math.sin((y * 100 / 36 + ad * 3.4) * 6.2832) > 0 ? 1 : 0) * (ad > .03 ? 1 : 0); }
        a += .16 * ss(.2, .29, ad) * (1 - ss(.29, .42, ad)) * R[4];
      }
      var ice = ss(.56, .64, fbm(u * 4 + 3, v * 9 + 5, 4 * 16, 9, 3)) * ss(0, .06, Math.min(u, 1 - u));
      o[0] = a * .2 * (1 - ice * .9) - rut * .05 + rut * tr * .035 * (1 - ice);
      var s = .86 + a * .12, r = s * .985, g = s * .992, b = Math.min(1, s * 1.01), m = rut * (.5 - tr * .22);
      r += (.4 - r) * m; g += (.44 - g) * m; b += (.53 - b) * m;
      m = ice * .72; r += (.5 - r) * m; g += (.68 - g) * m; b += (.83 - b) * m;
      o[1] = r; o[2] = g; o[3] = b; o[4] = (.86 - rut * .22) * (1 - ice) + .1 * ice;
    });
  }
  /* grass / sand / paving: each paints [height, r, g, b, roughness] */
  function grassSurface(n, an) {
    return surface(n, n, 11, 11, 1.1, an, function (u, v, o) {
      var a = fbm(u * 6, v * 6, 6, 6, 4), b = vn(u * 90 + a * 6, v * 34, 90, 34), c = vn(u * 40, v * 110 + a * 6, 40, 110), g = b * .55 + c * .45;
      o[0] = a * .22 + g * .16; var s = .62 + a * .35 + (g - .5) * .55; o[1] = clamp(.36 * s + (g > .72 ? .07 : 0), 0, 1); o[2] = clamp(.56 * s, 0, 1); o[3] = clamp(.20 * s, 0, 1); o[4] = .82 + g * .12;
    });
  }
  function sandSurface(n, an) {
    return surface(n, n, 11, 11, 1.25, an, function (u, v, o) {
      var a = fbm(u * 5, v * 5, 5, 5, 4), w = Math.sin((v * 22 + a * 3.2 + Math.sin(u * 12.566) * .35) * 6.2832), rp = Math.pow(w * .5 + .5, 1.6), gr = vn(u * 200, v * 200, 200, 200);
      o[0] = a * .3 + rp * .045 + gr * .012; var s = .86 + a * .16 + rp * .07 + (gr - .5) * .1; o[1] = Math.min(1, .90 * s); o[2] = .71 * s; o[3] = .47 * s; o[4] = .8 + gr * .1;
    });
  }
  function paveSurface(n, an) {
    return surface(n, n, 11, 11, 1.4, an, function (u, v, o) {
      var row = Math.floor(v * 14), x = u * 7 + (row % 2) * .5, fx = x - Math.floor(x), fy = v * 14 - row, e = Math.min(ss(0, .05, Math.min(fx, 1 - fx)), ss(0, .1, Math.min(fy, 1 - fy))), id = LAT[(row * 71 + ((Math.floor(x) + 7) % 7) * 13) & 65535], a = fbm(u * 8, v * 8, 8, 8, 3), wet = ss(.5, .66, fbm(u * 3 + 9, v * 3 + 4, 48, 48, 3));
      o[0] = e * .03 + a * .02 * (1 - wet); var s = (.25 + id * .08 + a * .08) * (.6 + e * .4) * (1 - wet * .4); o[1] = s * .95; o[2] = s * .98; o[3] = s * 1.12; o[4] = .72 - wet * .55;
    });
  }
  /* asphalt with worn lines, cracks, darker wheel lanes and (wet > 0) puddles */
  function asphaltSurface(w, h, an, line, wet) {
    var MW = 18, MH = 36;
    return surface(w, h, MW, MH, 1.3, an, function (u, v, o) {
      var x = (u - .5) * MW, y = v * MH, a = fbm(u * 6, v * 12, 6, 12, 4), g = vn(u * 200, v * 250, 200, 250), wear = fbm(u * 5 + 3, v * 11 + 8, 80, 11 * 16, 4), c = 1 - ss(.0, .022, Math.abs(fbm(u * 4 + 11, v * 8 + 3, 64, 8 * 16, 4) - .5)), cr = c * ss(.5, .62, wear);
      var lane = 0; [-4.6, -7.2, -1.3, 1.3, 4.6, 7.2].forEach(function (q) { lane = Math.max(lane, 1 - ss(.15, .65, Math.abs(x - q))); });
      var pud = wet * ss(.53, .62, fbm(u * 3 + 21, v * 7 + 2, 48, 7 * 16, 3)), s = .25 + a * .1 + (g - .5) * .13 - lane * .045 - cr * .12, R = s, G = s * 1.01, B = s * 1.05, ln = 0, dash = ((y / 9) % 1) < .55;
      if (Math.abs(Math.abs(x) - 8.45) < .15) ln = 1; else if (Math.abs(Math.abs(x) - 3) < .12 && dash) ln = 2;
      if (ln) { var k = ss(.68, .5, wear + (g - .5) * .3) * .95 + .05, C = ln === 2 ? line : [.93, .93, .90]; R += (C[0] - R) * k; G += (C[1] - G) * k; B += (C[2] - B) * k; }
      o[0] = (g * .022 + a * .02 - cr * .04 + (ln ? .006 : 0)) * (1 - pud * .95); var d = 1 - pud * .42; o[1] = Math.max(0, R * d); o[2] = Math.max(0, G * d); o[3] = Math.max(0, B * d); o[4] = (.8 - wet * .3 + g * .08) * (1 - pud) + .05 * pud;
    });
  }
  /* loose ground of the slow zones, with ruts */
  function dirtSurface(w, h, an, col) {
    var MW = 18, MH = 36;
    return surface(w, h, MW, MH, 1.3, an, function (u, v, o) {
      var x = (u - .5) * MW, y = v * MH, a = fbm(u * 9, v * 18, 9, 18, 4), g = vn(u * 150, v * 250, 150, 250), st = ss(.78, .86, vn(u * 60, v * 110, 60, 110)), rut = 0, tr = 0;
      for (var i = 0; i < RUTS.length; i++) { var R = RUTS[i], ad = Math.abs(x - R[0] - R[1] * Math.sin(v * 6.2832 * R[2] + R[3])); if (ad > .42) continue; var k = (1 - ss(.18, .3, ad)) * R[4]; if (k > rut) { rut = k; tr = Math.sin((y * 100 / 36 + ad * 3.4) * 6.2832) > 0 ? 1 : 0; } a += .12 * ss(.2, .29, ad) * (1 - ss(.29, .42, ad)); }
      o[0] = a * .2 + g * .02 + st * .04 - rut * .06 + rut * tr * .03; var s = .7 + a * .45 + (g - .5) * .25 - rut * .22 + rut * tr * .08 + st * .18; o[1] = clamp(col[0] * s, 0, 1); o[2] = clamp(col[1] * s, 0, 1); o[3] = clamp(col[2] * s, 0, 1); o[4] = .88;
    });
  }
  function waterSurface(n, an) {
    return surface(n, n, 16, 16, 1, an, function (u, v, o) {
      var a = fbm(u * 6, v * 6, 6, 6, 4), b = fbm(u * 15 + a * 2, v * 15, 15, 15, 3); o[0] = a * .3 + b * .14; o[1] = o[2] = o[3] = .75 + a * .25; o[4] = .06;
    });
  }
  function stripeMap(a, b, an) {
    var c = document.createElement("canvas"); c.width = 128; c.height = 256; var g = c.getContext("2d"), h = function (n) { return "#" + n.toString(16).padStart(6, "0"); };
    g.fillStyle = h(a); g.fillRect(0, 0, 128, 128); g.fillStyle = h(b); g.fillRect(0, 128, 128, 128); for (var i = 0; i < 900; i++) { g.fillStyle = "rgba(30,26,30," + (LAT[i * 5] * .09) + ")"; g.fillRect(LAT[i] * 128, LAT[i * 3 + 7] * 256, 3 + LAT[i + 9] * 16, 2); }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; t.encoding = THREE.sRGBEncoding; return t;
  }
  function treadSurface(an) {
    var W = .34, L = 1.2;
    return surface(64, 256, W, L, 1.4, an, function (u, v, o) {
      var d = Math.abs(u - .5), t = Math.sin((v * 5 + d * 1.6) * 6.2832) > 0 ? 1 : 0, e = ss(.5, .36, d);
      o[0] = -.05 * e + .03 * t * e; var s = .8 - e * (.34 - t * .16); o[1] = s * .92; o[2] = s * .96; o[3] = s * 1.05; o[4] = .7;
    });
  }
  function iceSurface(n, an) {
    var P = [], i, j, C = 7; for (i = 0; i < C; i++) for (j = 0; j < C; j++) P.push([i + LAT[i * 9 + j * 77], j + LAT[i * 31 + j * 5 + 900]]);
    return surface(n, n, 16, 16, .5, an, function (u, v, o) {
      var w = fbm(u * 6, v * 6, 6, 6, 3), x = u * C + (w - .5) * .7, y = v * C + (vn(u * 7 + 50, v * 7, 112, 7) - .5) * .4, f = 9, g = 9;
      for (var k = 0; k < P.length; k++) { var dx = Math.abs(x - P[k][0]), dy = Math.abs(y - P[k][1]); dx = Math.min(dx, Math.abs(C - dx)); dy = Math.min(dy, Math.abs(C - dy)); var d = Math.sqrt(dx * dx + dy * dy); if (d < f) { g = f; f = d; } else if (d < g) g = d; }
      var cr = 1 - ss(.0, .045, g - f), fr = ss(.52, .72, fbm(u * 4, v * 4 + 3, 4, 4 * 16, 4));
      o[0] = w * .03 - cr * .02 + fr * .03; var s = .16 + w * .12 + cr * .3 + fr * .5;
      o[1] = s * .8; o[2] = s * 1.0; o[3] = Math.min(1, s * 1.18 + .05); o[4] = .06 + fr * .55 + cr * .2;
    });
  }

  /* ---------- sky ---------- */
  var FSQ = "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}";
  var SKY = [
    "varying vec2 vUv;uniform vec3 uSun,uZ,uM,uH,uB,uCd,uCl;uniform vec3 uK;",
    "float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
    "float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}",
    "void main(){float ph=(vUv.x-.5)*6.2831853,th=(vUv.y-.5)*3.1415927;vec3 d=vec3(cos(ph)*cos(th),sin(th),sin(ph)*cos(th));",
    " float y=max(d.y,0.),s=max(dot(d,uSun),0.);",
    " vec3 c=mix(uH,uM,smoothstep(0.,.32,y));c=mix(c,uZ,smoothstep(.25,.95,y));",
    " c+=vec3(1.,.55,.28)*pow(s,5.)*.35*(1.-y)*uK.y;",
    " vec2 q=d.xz/(d.y+.22)*1.15;float w=fb(q*1.1),k=fb(q*1.5+w*1.3+3.),l=fb(q*1.5+w*1.3+3.+uSun.xz*.16);",
    " float m=smoothstep(uK.x,uK.x+.26,k)*smoothstep(.015,.16,d.y);float lit=clamp((k-l)*4.+.55,0.,1.);",
    " if(uK.z>0.){vec2 g=vec2(ph*cos(th),th)*95.;vec2 f=fract(g)-.5;float r=h(floor(g));vec2 o=vec2(h(floor(g)+7.),h(floor(g)+13.))*.6-.3;c+=vec3(.8,.88,1.)*step(.86,r)*smoothstep(.13,.02,length(f-o))*(r-.8)*5.*smoothstep(.04,.3,d.y);}",
    " vec3 cl=mix(uCd,uCl,lit)+vec3(1.4,.8,.45)*pow(s,8.)*uK.y;c=mix(c,cl,m*.92);",
    " c+=(vec3(9.,6.2,3.8)*smoothstep(.9988,.9996,dot(d,uSun))*(1.-m*.6)+vec3(1.6,.95,.55)*pow(s,90.))*uK.y;",
    " if(uK.z>0.){float e=dot(d,uSun);c+=(vec3(1.3,1.4,1.7)*smoothstep(.9982,.9988,e)*(.75+.25*n(d.xy*90.))+vec3(.16,.18,.34)*pow(s,60.))*(1.-m*.7);}",
    " if(d.y<0.)c=mix(uH,uB,smoothstep(0.,-.25,d.y));",
    " gl_FragColor=vec4(c,1.);}"].join("\n");

  /* ---------- snow material: ambient occlusion map, light through the snow, the player's headlights, sparkle ---------- */
  var SNOW_PARS = [
    "varying vec3 vWP;uniform sampler2D tAO;uniform vec3 uAOR;uniform vec3 uSun;uniform vec3 uHP;uniform vec3 uHD;uniform float uHI;uniform vec3 uSss,uBk,uAoc,uPat;uniform vec4 uMix;"].join("\n");
  var SNOW_COLOR = [
    "float lampL=0.;","#include <color_fragment>",
    "{vec2 aq=(vWP.xz-uAOR.xy)/uAOR.z;vec2 aol=texture2D(tAO,vec2(aq.x,1.-aq.y)).rg;lampL=aol.g*uMix.x;diffuseColor.rgb*=mix(uAoc,vec3(1.),aol.r);",
    " vec2 bq=vWP.xz;float mv=texture2D(tNoise,bq/83.).g*.6+texture2D(tNoise,bq.yx/29.).g*.4;diffuseColor.rgb*=.62+.42*mv;\n#ifdef PATCHY\n diffuseColor.rgb*=mix(vec3(1.),uPat,smoothstep(.915,.955,texture2D(tNoise,bq/61.+.37).g*.7+texture2D(tNoise,bq/17.).g*.3)*uMix.z);\n#endif\n}"].join("\n");
  var SNOW_LIGHT = [
    "#include <lights_fragment_end>",
    "{vec3 Ld=normalize((viewMatrix*vec4(uSun,0.)).xyz),Vd=normalize(vViewPosition);float nl=dot(normal,Ld);",
    " float up=normalize((vec4(normal,0.)*viewMatrix).xyz).y;",
    " float wr=smoothstep(-.7,.45,nl)-smoothstep(0.,.75,nl);float bk=pow(max(dot(Vd,-normalize(Ld+normal*.45)),0.),2.5);",
    " float th=clamp(1.25-up,.08,1.);",
    " reflectedLight.directDiffuse+=diffuseColor.rgb*(uSss*wr*(.25+th)+uBk*bk*(.18+th*.9))*.55;",
    " if(uHI>0.){vec3 hd=vWP-uHP;float hl=length(hd);hd/=hl;float sp=smoothstep(.86,.985,dot(hd,uHD))*smoothstep(.5,4.,hl)/(1.+hl*hl*.0045);",
    "  float hn=max(dot(normal,normalize((viewMatrix*vec4(-hd,0.)).xyz)),0.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.80,.46)*sp*(.35+hn*1.6)*uHI;}",
    " if(lampL>0.)reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.74,.42)*lampL*(.35+.75*up);",
    " vec2 g=floor(vWP.xz*42.);float r=fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453);",
    " reflectedLight.directSpecular+=vec3(1.,.93,.85)*step(.9965,r)*step(.6,fract(r*917.+dot(Vd,vec3(7.,11.,5.))*2.))*smoothstep(26.,4.,length(vViewPosition))*max(nl,0.)*.9*uMix.y;}"].join("\n");
  function snowMat(U, S, o) {
    var m = new THREE.MeshStandardMaterial(Object.assign({ map: S.map, normalMap: S.normalMap, roughnessMap: S.roughnessMap, metalness: 0, roughness: 1, envMapIntensity: .55 }, o || {}));
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D tNoise;\n" + SNOW_PARS).replace("#include <color_fragment>", SNOW_COLOR).replace("#include <lights_fragment_end>", SNOW_LIGHT);
    };
    return m;
  }

  /* ---------- a snowy fir: jagged layers, white tips, dark inside (baked occlusion) ---------- */
  function firGeo(layers, spikes, tip, inn) {
    var P = [], N = [], C = [], i, k;
    var v = function (x, y, z, nx, ny, nz, c) { var l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz); P.push(x, y, z); N.push(nx * l, ny * l, nz * l); C.push(c[0], c[1], c[2]); };
    for (i = 0; i < 5; i++) { var a = i / 5 * 6.2832, b = (i + 1) / 5 * 6.2832, br = [.16, .1, .08]; [[a, 0], [b, 1.6], [b, 0], [a, 0], [a, 1.6], [b, 1.6]].forEach(function (q) { v(Math.cos(q[0]) * .2, q[1], Math.sin(q[0]) * .2, Math.cos(q[0]), 0, Math.sin(q[0]), br); }); }
    for (i = 0; i < layers; i++) {
      var t = i / (layers - 1), r = 2.35 * Math.pow(1 - t, .85) + .32, yb = .9 + t * 7.6, yt = yb + 1.5 + (1 - t) * 1.1, n = spikes * 2, ring = [];
      for (k = 0; k < n; k++) { var j = LAT[i * 53 + k * 7], an = (k + (i % 2) * .5 + j * .5) / n * 6.2832, q = k % 2 ? .6 : .88 + j * .24, w = k % 2 ? .14 : .74 + j * .26; ring.push([Math.cos(an) * r * q, yb - (k % 2 ? -.2 : .28), Math.sin(an) * r * q, w]); }
      var dark = [inn[0] + t * .03, inn[1] + t * .04, inn[2] + t * .04];
      for (k = 0; k < n; k++) {
        var A = ring[k], B = ring[(k + 1) % n], cc = function (w) { return [dark[0] + (tip[0] - dark[0]) * w, dark[1] + (tip[1] - dark[1]) * w, dark[2] + (tip[2] - dark[2]) * w]; };
        v(0, yt, 0, (A[0] + B[0]) * .3, 1, (A[2] + B[2]) * .3, cc(t > .97 ? .8 : .1)); v(B[0], B[1], B[2], B[0], .75 * r, B[2], cc(B[3])); v(A[0], A[1], A[2], A[0], .75 * r, A[2], cc(A[3]));
      }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); return g;
  }

  /* small helpers for the other plants: collect coloured triangles */
  function geo3(f) { var P = [], N = [], C = []; f(function (p, n, c) { var l = 1 / (Math.hypot(n[0], n[1], n[2]) || 1); P.push(p[0], p[1], p[2]); N.push(n[0] * l, n[1] * l, n[2] * l); C.push(c[0], c[1], c[2]); }); var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); return g; }
  function tube(v, path, sides, col) { for (var i = 0; i < path.length - 1; i++) for (var k = 0; k < sides; k++) { var q = function (j, m) { var p = path[j], a = m / sides * 6.2832, rr = p[3] * (path.rib && m % 2 ? .8 : 1), c = col(j / (path.length - 1), m); return [[p[0] + Math.cos(a) * rr, p[1], p[2] + Math.sin(a) * rr], [Math.cos(a), j === path.length - 1 ? 1 : 0, Math.sin(a)], c]; }; [[i, k], [i + 1, k], [i, k + 1], [i, k + 1], [i + 1, k], [i + 1, k + 1]].forEach(function (e) { v.apply(null, q(e[0], e[1])); }); } }
  /* a lump: rounded ball pushed in and out by noise; darker low and inside (occlusion) */
  function lump(v, x, y, z, r, sy, det, lo, hi, rough, flat) {
    var g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, T = []; for (var i = 0; i < p.count; i++) { var a = [p.getX(i), p.getY(i), p.getZ(i)], h = 1 + (vn(a[0] * 2.3 + x * 3 + 50, a[1] * 2.3 + a[2] * 3.1 + z * 3 + 50, 256, 256) - .5) * rough; T.push([x + a[0] * r * h, y + a[1] * r * sy * h, z + a[2] * r * h, a]); }
    for (i = 0; i < T.length; i++) { var n = T[i][3]; if (flat) { var b = i - i % 3, A = T[b], B = T[b + 1], D = T[b + 2], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [D[0] - A[0], D[1] - A[1], D[2] - A[2]]; n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; } var k = clamp(T[i][3][1] * .5 + .5, 0, 1); k = clamp(k * k * .8 + .12 + (LAT[(Math.floor(T[i][0] * 40) * 31 + Math.floor(T[i][2] * 40) * 17) & 65535] - .5) * .22, 0, 1); v(T[i], n, [0, 1, 2].map(function (c) { return lo[c] + (hi[c] - lo[c]) * k; })); }
    g.dispose();
  }
  function leafGeo(det, n) { return geo3(function (v) { tube(v, [[0, 0, 0, .34], [.05, 1.6, 0, .22], [.12, 3.6, .05, .14]], 6, function (t) { return [.16 - t * .06, .10 - t * .04, .065]; }); var lo = [.03, .075, .022], hi = [.27, .43, .085]; [[0, 4.7, 0, 1.95], [1.15, 3.9, .5, 1.35], [-1.05, 4, .55, 1.4], [.1, 3.8, -1.2, 1.35], [.2, 6, .1, 1.25]].slice(0, n).forEach(function (b) { lump(v, b[0], b[1], b[2], b[3], .88, det, lo, hi, .5); }); }); }
  function rockGeo(det, lo, hi) { return geo3(function (v) { lump(v, 0, .45, 0, 1.3, .72, det, lo, hi, .75, 1); }); }
  function cactusGeo(s) { return geo3(function (v) { var col = function (t, m) { return m % 2 ? [.045, .12, .05] : [.17 + t * .05, .33 + t * .05, .13]; }, P = function (a) { a.rib = 1; return a; };
    tube(v, P([[0, 0, 0, .42], [0, 1, 0, .48], [0, 4, 0, .46], [0, 4.6, 0, .34], [0, 4.85, 0, .02]]), s, col); tube(v, P([[.3, 1.7, 0, .2], [1, 1.9, 0, .26], [1.2, 2.3, 0, .28], [1.2, 3.5, 0, .27], [1.2, 3.85, 0, .02]]), s, col); tube(v, P([[-.3, 2.3, 0, .18], [-.9, 2.5, 0, .24], [-1.05, 2.8, 0, .25], [-1.05, 3.7, 0, .24], [-1.05, 4, 0, .02]]), s, col); }); }
  function palmGeo(n) { return geo3(function (v) { var tp = [1.1, 7.2, 0]; tube(v, [[0, 0, 0, .34], [.15, 2, 0, .24], [.5, 4.6, 0, .19], [1.1, 7.2, 0, .16]], 7, function (t) { return [.26 - t * .05, .17 - t * .03, .10]; });
    for (var i = 0; i < n; i++) { var a = i / n * 6.2832 + (i % 2) * .2, ca = Math.cos(a), sa = Math.sin(a), up = .55 + (i % 3) * .28, S = 6, pt = function (k, w) { var t = k / S, r = t * 3.1, y = tp[1] + t * up * 2.2 - t * t * 2.9 * (1.3 - up * .4), wd = Math.sin(Math.min(1, t * 1.15) * 3.0) * .62 * w; return [tp[0] + ca * r - sa * wd, y - Math.abs(wd) * .55, sa * r + ca * wd]; };
      for (var k = 0; k < S; k++) [-1, 1].forEach(function (w) { [[k, 0], [k, w], [k + 1, 0], [k + 1, 0], [k, w], [k + 1, w]].forEach(function (e) { var t = e[0] / S; v(pt(e[0], e[1]), [ca * .3 + sa * e[1] * -.5, 1, sa * .3 + ca * e[1] * .5], e[1] ? [.20 + t * .10, .36 + t * .06, .07] : [.05 + t * .06, .12 + t * .1, .03]); }); }); } }); }
  function tuftGeo(n, lo, hi, dot) { return geo3(function (v) { for (var i = 0; i < n; i++) { var a = i * 2.4, x = Math.cos(a) * .28 * LAT[i * 3], z = Math.sin(a) * .28 * LAT[i * 3], h = .4 + LAT[i * 7 + 1] * .5, dx = Math.cos(a) * h * .5, dz = Math.sin(a) * h * .5, px = -Math.sin(a) * .045, pz = Math.cos(a) * .045, up = [dx * .4, 1, dz * .4]; v([x - px, 0, z - pz], up, lo); v([x + px, 0, z + pz], up, lo); v([x + dx, h, z + dz], up, hi);
    if (dot && i % 3 === 0) { var c = dot[(i / 3 | 0) % dot.length], X = x + dx, Z = z + dz, q = .085; v([X - q, h, Z], up, c); v([X, h + .05, Z + q], up, c); v([X + q, h, Z], up, c); v([X - q, h, Z], up, c); v([X + q, h, Z], up, c); v([X, h + .05, Z - q], up, c); } } }); }

  /* houses: every window is computed from the wall position; about half of them are lit */
  function houseMat(o) {
    var m = new THREE.MeshStandardMaterial(Object.assign({ roughness: .55, metalness: .1, envMapIntensity: .8 }, o));
    m.onBeforeCompile = function (s) {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vH;varying vec3 vHN;varying vec3 vHS;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvec3 hs=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vH=position*hs;vHN=normal;vHS=vec3(hs.y,floor(instanceMatrix[3].x*7.),floor(instanceMatrix[3].z*7.));");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vH;varying vec3 vHN;varying vec3 vHS;float hh(vec2 p){p=fract(p*vec2(.1031,.1137)+.37);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}")
        .replace("#include <emissivemap_fragment>", ["vec2 sd=floor(vHS.yz+.5);float hw=0.;if(abs(vHN.y)<.5){vec2 q=vec2(abs(vHN.x)>.5?vH.z+50.:vH.x+90.,vH.y)/vec2(2.1,3.1);vec2 id=floor(q),f=fract(q);vec2 aw=fwidth(q);float far=smoothstep(.25,.8,max(aw.x,aw.y));",
          " vec2 e=smoothstep(vec2(.16,.22)-aw,vec2(.16,.22)+aw,f)*(1.-smoothstep(vec2(.84,.80)-aw,vec2(.84,.80)+aw,f));hw=mix(e.x*e.y,.4,far);float r=hh(id+sd),k=hh(id*1.7+sd.yx+5.);float on=mix(step(.52,r),.45,far)*step(vH.y,vHS.x-1.6);",
          " vec3 wc=k<.6?vec3(1.,.68,.32):k<.8?vec3(.42,.78,1.):vec3(1.,.42,.72);totalEmissiveRadiance+=mix(wc,vec3(.9,.66,.52),far)*hw*on*(.35+.75*k)*(.75+.25*f.y);diffuseColor.rgb*=1.-hw*.7;",
          " float t=step(vHS.x-.55,vH.y)*step(.45,hh(sd));vec3 nc=hh(sd.yx)<.35?vec3(1.,.12,.42):hh(sd.yx)<.7?vec3(.12,.66,1.):vec3(1.,.62,.12);totalEmissiveRadiance+=nc*t*1.3;}"].join("\n"))
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor=roughness;").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>");
    };
    return m;
  }

  var BEAM_V = "attribute float aK;varying float vK;varying vec2 vQ;varying vec3 vW;varying vec3 vN2;varying vec3 vV;void main(){vK=aK;vQ=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 m=viewMatrix*w;vN2=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}";
  var BEAM_F = ["uniform float uT;uniform float uI;uniform float uG;uniform sampler2D tNoise;varying float vK;varying vec2 vQ;varying vec3 vW;varying vec3 vN2;varying vec3 vV;",
    "void main(){float z=vQ.y,a;if(vK<.5){float e=abs(dot(normalize(vN2),normalize(vV)));a=pow(e,2.)*.13*pow(1.-z,1.8);}else{float r=vQ.x;a=exp(-r*r*3.6)*(1.-r)*pow(1.-z,1.25)*uG;}",
    " float n=texture2D(tNoise,vW.xz*.045+vec2(uT*.03,vW.y*.06)).g;a*=.45+n*.75;a*=smoothstep(-.1,.7,vW.y-VG);gl_FragColor=vec4(vec3(1.,.80,.44)*a*uI,1.);}"].join("\n");
  var POST_F = [
    "varying vec2 vUv;uniform sampler2D tC;uniform sampler2D tD;uniform mat4 uInv;uniform mat4 uPrev;uniform vec2 uPx;uniform float uB;uniform vec4 uCar[4];uniform float uCarY[4];uniform float uT;uniform vec3 uEx,uLo,uHi2,uG,uRay;",
    "float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}",
    "vec3 aa(vec2 p){vec3 m=texture2D(tC,p).rgb;float a=lu(texture2D(tC,p+vec2(-.75,-.75)*uPx).rgb),b=lu(texture2D(tC,p+vec2(.75,-.75)*uPx).rgb),c=lu(texture2D(tC,p+vec2(-.75,.75)*uPx).rgb),d=lu(texture2D(tC,p+vec2(.75,.75)*uPx).rgb),e=lu(m);",
    " float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.04,hi*.12))return m;",
    " vec2 r=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=1./(min(abs(r.x),abs(r.y))+max((a+b+c+d)*.03,.008));r=clamp(r*k,-6.,6.)*uPx;",
    " vec3 A=.5*(texture2D(tC,p-r*.1667).rgb+texture2D(tC,p+r*.1667).rgb),B=A*.5+.25*(texture2D(tC,p-r*.5).rgb+texture2D(tC,p+r*.5).rgb);float l=lu(B);return l<lo||l>hi?A:B;}",
    "void main(){vec3 col=aa(vUv);",
    " if(uB>0.){float z=texture2D(tD,vUv).r;vec4 w=uInv*vec4(vUv*2.-1.,z*2.-1.,1.);w/=w.w;float car=0.;",
    "  for(int i=0;i<4;i++){vec2 d=w.xz-uCar[i].xy;vec2 l=vec2(d.x*uCar[i].w-d.y*uCar[i].z,d.x*uCar[i].z+d.y*uCar[i].w);if(abs(l.x)<1.35&&abs(l.y)<2.5&&w.y>uCarY[i]+.09&&w.y<uCarY[i]+2.6)car=1.;}",
    "  if(car<.5){vec4 q=uPrev*w;vec2 v=(vUv-(q.xy/q.w*.5+.5))*uB;float L=length(v);v*=min(1.,.03/max(L,1e-5));",
    "   if(q.w>0.&&L>.0012){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5,n=1.;",
    "    for(int i=0;i<TAPS;i++){vec2 p=vUv+v*((float(i)+.5+j)/float(TAPS)-.5);float zz=texture2D(tD,p).r;",
    "     float k=(1.-zz)>(1.-z)*1.6?0.:1.;col+=texture2D(tC,p).rgb*k;n+=k;}col/=n;}}}",
    /* sun rays: bright sky smeared away from the sun */
    " if(uRay.z>0.){vec2 v=(uRay.xy-vUv)*.8;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),a=0.;for(int i=0;i<TAPS;i++){float t=(float(i)+j)/float(TAPS);vec2 p=vUv+v*t;a+=step(.99999,texture2D(tD,p).r)*lu(texture2D(tC,p).rgb)*(1.-t*.4);}",
    "  float ds=length((uRay.xy-vUv)*vec2(1.,.7));col+=vec3(1.,.80,.52)*a/float(TAPS)*uRay.z*exp(-ds*2.6)*.55;}",
    /* colour grade: soft highlights, blue shade, warm light, a little more colour, darker corners */
    " col*=uEx;float y=lu(col);col=mix(col,col*col*(3.-2.*col),uG.y);col=mix(vec3(lu(col)),col,uG.x);",
    " col+=mix(uLo,uHi2,smoothstep(.18,.85,y));",
    " vec2 c=vUv-.5;col*=1.-dot(c,c)*uG.z;col+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;gl_FragColor=vec4(clamp(col,0.,1.),1.);}"].join("\n");

  function build(ctx) {
    var R = ctx.renderer, scene = ctx.scene, cam = ctx.camera, sun = ctx.sun, low = ctx.low, N = ctx.N, H = ctx.H, W = ctx.W, lake = ctx.lake, DS = ctx.DS, look = ctx.look, K = LOOKS[look], winter = look === "qish", city = look === "shahar", FOG = K.fog, SUN = new THREE.Vector3().fromArray(K.sun).normalize();
    var v3 = function (a) { return { value: new THREE.Vector3().fromArray(a) }; };
    var G = new THREE.Group(), res = [], keep = function (o) { res.push(o); return o; }, q = 0, T = 0, i, k;
    var gl2 = R.capabilities.isWebGL2, an = Math.min(low ? 4 : 8, R.capabilities.getMaxAnisotropy());
    var keepS = function (s) { keep(s.map); keep(s.normalMap); keep(s.roughnessMap); return s; };
    var wrap = function (n) { return ((n % N) + N) % N; };
    var onLake = function (n) { var p = ctx.posAt(wrap(n), 0); return Math.hypot(p[0] - lake.x, p[1] - lake.z) < ctx.lakeR(Math.atan2(p[1] - lake.z, p[0] - lake.x)); };
    var add = function (geo, mat, o) { var m = new THREE.Mesh(keep(geo), mat); if (o) Object.assign(m, o); G.add(m); return m; };

    /* sky, once, into a high range picture; the same picture becomes the environment light */
    var halfOk = gl2 && !!R.extensions.get("EXT_color_buffer_float") && !!R.extensions.get("OES_texture_float_linear") || gl2 && !!R.extensions.get("EXT_color_buffer_half_float");
    var skyRT = keep(new THREE.WebGLRenderTarget(2048, 1024, { type: halfOk ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, wrapS: THREE.RepeatWrapping, generateMipmaps: false }));
    var fsScene = new THREE.Scene(), fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fs = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), null); fs.frustumCulled = false; fsScene.add(fs);
    var oldRT = R.getRenderTarget();
    fs.material = keep(new THREE.ShaderMaterial({ uniforms: { uSun: { value: SUN }, uZ: v3(K.sky.z), uM: v3(K.sky.m), uH: v3(K.sky.h), uB: v3(K.sky.b), uCd: v3(K.sky.cd), uCl: v3(K.sky.cl), uK: v3([K.sky.cov, K.sky.sun, K.sky.night]) }, vertexShader: FSQ, fragmentShader: SKY, depthTest: false, depthWrite: false }));
    R.setRenderTarget(skyRT); R.render(fsScene, fsCam);
    var pm = new THREE.PMREMGenerator(R), env = keep(pm.fromEquirectangular(skyRT.texture)); pm.dispose(); R.setRenderTarget(oldRT);
    var dome = add(new THREE.SphereGeometry(1000, 32, 16), keep(new THREE.ShaderMaterial({ uniforms: { t: { value: skyRT.texture } }, side: THREE.BackSide, depthWrite: false,
      vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying vec3 d;uniform sampler2D t;void main(){vec3 n=normalize(d);vec3 c=texture2D(t,vec2(atan(n.z,n.x)*.15915494+.5,asin(clamp(n.y,-1.,1.))*.31830989+.5)).rgb;c=c/(1.+max(c-.8,0.)*.6);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.4545)),1.);}" })), { renderOrder: -10, frustumCulled: false });

    /* surfaces */
    var rw = low ? 512 : 1024, rh = rw * 2, gn = low ? 256 : 512, snow = keepS(winter ? snowSurface(gn, an) : look === "vodiy" ? grassSurface(low ? 512 : 1024, an) : look === "chol" ? sandSurface(low ? 512 : 1024, an) : paveSurface(low ? 512 : 1024, an));
    var road = keepS(winter ? roadSurface(rw, rh, an) : asphaltSurface(rw, rh, an, city ? [1, .80, .22] : [.93, .93, .90], city ? 1 : 0)), loose = winter ? snow : keepS(dirtSurface(512, 1024, an, look === "vodiy" ? [.62, .46, .30] : look === "chol" ? [.86, .62, .38] : [.44, .38, .34])), noiseT = winter ? snow.map : keepS(snowSurface(256, an)).map, tread = keepS(treadSurface(an));

    /* occlusion painted from above: every tree darkens the snow around it */
    var S2 = ctx.size, x0 = ctx.mx - S2 / 2, z0 = ctx.mz - S2 / 2, aoC = document.createElement("canvas"); aoC.width = aoC.height = low ? 1024 : 2048;
    var ag = aoC.getContext("2d"), px = aoC.width / S2; ag.fillStyle = "#f0f"; ag.fillRect(0, 0, aoC.width, aoC.width);
    var blob = document.createElement("canvas"); blob.width = blob.height = 64; (function () { var g = blob.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(0,0,0,.95)"); r.addColorStop(.45, "rgba(0,0,0,.55)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })();
    var AT = keep(new THREE.CanvasTexture(aoC));
    var U = { tAO: { value: AT }, tNoise: { value: noiseT }, uSss: v3(K.sss), uBk: v3(K.bk), uAoc: v3(K.aoc), uPat: v3(K.patch), uMix: { value: new THREE.Vector4(K.lamp * 2.4, K.spark, K.patchK, 0) }, uAOR: { value: new THREE.Vector3(x0, z0, S2) }, uSun: { value: SUN }, uHP: { value: new THREE.Vector3() }, uHD: { value: new THREE.Vector3(0, 0, 1) }, uHI: { value: 0 } };

    /* plants and rocks: thick near the road, thinner further away; in blocks, so only visible ones are drawn */
    var CELL = low ? (winter ? 110 : 140) : winter ? 80 : 105, cells = {}, trees = 0, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color(), blocks = [];
    var plantM = keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), dimC = function () { var b = .82 + Math.random() * .22; return [b, b, b]; };
    var fir = function (tip, inn) { return { hi: keep(low ? firGeo(6, 6, tip, inn) : firGeo(8, 8, tip, inn)), lo: keep(firGeo(4, 5, tip, inn)), ao: 3.4, sy: 1.12, tint: dimC }; }, KIND = {};
    if (winter) KIND.fir = fir([.84, .9, .98], [.035, .075, .07]);
    if (look === "vodiy") {
      KIND.fir = fir([.17, .32, .10], [.012, .045, .022]); KIND.leaf = { hi: keep(leafGeo(low ? 1 : 2, low ? 4 : 5)), lo: keep(leafGeo(1, 2)), ao: 3.6, sy: 1, tint: function () { var a = Math.random(), b = .8 + Math.random() * .3; return a < .14 ? [b * 2.1, b * 1.05, b * .7] : a < .35 ? [b * 1.35, b * 1.08, b * .7] : [b, b, b]; } };
      KIND.tuft = { hi: keep(tuftGeo(low ? 9 : 15, [.035, .085, .02], [.30, .46, .10])), ao: 0, sy: 1, near: 70, tint: dimC }; KIND.flower = { hi: keep(tuftGeo(12, [.035, .085, .02], [.22, .38, .08], [[.95, .85, .75], [.95, .62, .08], [.85, .16, .25], [.45, .25, .85]])), ao: 0, sy: 1, near: 70, tint: function () { return [1, 1, 1]; } };
      KIND.rock = { hi: keep(rockGeo(1, [.10, .11, .12], [.46, .46, .45])), ao: 1.9, sy: 1, tint: dimC };
    }
    if (look === "chol") {
      KIND.cactus = { hi: keep(cactusGeo(low ? 8 : 12)), lo: keep(cactusGeo(6)), ao: 1.5, sy: 1, tint: dimC }; KIND.rock = { hi: keep(rockGeo(low ? 1 : 2, [.20, .075, .045], [.72, .38, .22])), ao: 2.1, sy: 1, tint: dimC };
      KIND.palm = { hi: keep(palmGeo(low ? 9 : 12)), ao: 2.4, sy: 1, tint: dimC }; KIND.tuft = { hi: keep(tuftGeo(low ? 9 : 14, [.18, .12, .05], [.62, .48, .22])), ao: 0, sy: 1, near: 80, tint: dimC };
    }
    function plant(kind, x, z, s) { var k = KIND[kind], key = kind + "," + Math.floor(x / CELL) + "," + Math.floor(z / CELL); (cells[key] || (cells[key] = [])).push([x, ctx.terrH(x, z) - (k.ao ? .25 * Math.min(1, s) : .04), z, s]); trees++; if (k.ao) { var ar = k.ao * s * px; ag.drawImage(blob, (x - x0) * px - ar, (z - z0) * px - ar, ar * 2, ar * 2); } }
    /* mix: [kind, share]; near: how many of them stand by the road; from..from+wide: distance to the road's edge */
    function scatter(want, near, from, wide, mix, size, big) {
      var n = 0, tries = 0; while (n < want && tries++ < want * 6) {
        var x, z; if (n < want * near) { var p = ctx.posAt((Math.random() * N) | 0, (W / 2 + from + Math.pow(Math.random(), 1.8) * wide) * (Math.random() < .5 ? 1 : -1)); x = p[0]; z = p[1]; } else { x = ctx.mx + (Math.random() - .5) * S2 * .9; z = ctx.mz + (Math.random() - .5) * S2 * .9; }
        var d = ctx.roadDist(x, z); if (d < W / 2 + from - .5) continue; if (Math.hypot(x - lake.x, z - lake.z) < lake.r * 1.2 + 6 || ctx.blocked(x, z)) continue;
        var r = Math.random(), i = 0; while (i < mix.length - 1 && (r -= mix[i][1]) > 0) i++;
        plant(mix[i][0], x, z, (size[0] + Math.random() * size[1]) * (d > 40 ? big : 1)); n++;
      }
    }
    if (winter) scatter(low ? 1150 : 2700, .8, 10.5, 50, [["fir", 1]], [.75, .75], 1.2);
    if (look === "vodiy") { scatter(low ? 750 : 1600, .78, 11, 55, [["leaf", .55], ["fir", .45]], [.8, .75], 1.25); scatter(low ? 90 : 220, .7, 6.5, 40, [["rock", 1]], [.35, .8], 1.5); scatter(low ? 900 : 3600, 1, 4.6, 24, [["tuft", .72], ["flower", .28]], [.7, .8], 1); }
    if (look === "chol") { scatter(low ? 260 : 520, .75, 10.5, 60, [["cactus", 1]], [.7, .7], 1.2); scatter(low ? 220 : 520, .6, 7, 60, [["rock", 1]], [.4, 1.5], 1.7); scatter(low ? 500 : 1700, 1, 4.8, 30, [["tuft", 1]], [.6, .9], 1);
      for (i = 0; i < (low ? 46 : 90); i++) { var pa = Math.random() * 6.2832, pr = ctx.lakeR(pa) + 5 + Math.pow(Math.random(), 1.6) * 26, wx = lake.x + Math.cos(pa) * pr, wz = lake.z + Math.sin(pa) * pr; if (ctx.roadDist(wx, wz) > W / 2 + 7) plant("palm", wx, wz, .8 + Math.random() * .55); } }
    /* street lamps light the ground (second channel of the same picture) */
    if (K.lamp) { ag.globalCompositeOperation = "lighter"; ctx.lamps.forEach(function (l) { var r = 11 * px, x = (l[0] - x0) * px, y = (l[2] - z0) * px, g = ag.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(0,255,0,.85)"); g.addColorStop(.35, "rgba(0,255,0,.42)"); g.addColorStop(1, "rgba(0,255,0,0)"); ag.fillStyle = g; ag.fillRect(x - r, y - r, r * 2, r * 2); }); ag.globalCompositeOperation = "source-over"; }
    AT.needsUpdate = true;
    Object.keys(cells).forEach(function (key) {
      var L = cells[key], ks = key.split(","), kd = KIND[ks[0]], c = [(+ks[1] + .5) * CELL, (+ks[2] + .5) * CELL], y0 = 1e9, y1 = -1e9; L.forEach(function (t) { y0 = Math.min(y0, t[1]); y1 = Math.max(y1, t[1] + (kd.ao ? 15 : 2)); });
      var cy = (y0 + y1) / 2, share = function (g) { var n = new THREE.BufferGeometry(); for (var a in g.attributes) n.setAttribute(a, g.attributes[a]); n.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(CELL / 2 + 4, CELL / 2 + 4, (y1 - y0) / 2)); return keep(n); };
      var hi = new THREE.InstancedMesh(share(kd.hi), plantM, L.length), lo = kd.lo ? new THREE.InstancedMesh(share(kd.lo), plantM, L.length) : null, both = lo ? [hi, lo] : [hi];
      L.forEach(function (t, n) { M4.compose(V.set(t[0] - c[0], t[1] - cy, t[2] - c[1]), Q.setFromAxisAngle(Y, Math.random() * 6.28), S.set(t[3] * (.85 + Math.random() * .3), t[3] * kd.sy, t[3])); var b = kd.tint(); C.setRGB(b[0], b[1], b[2]); both.forEach(function (m) { m.setMatrixAt(n, M4); m.setColorAt(n, C); }); });
      both.forEach(function (m) { m.position.set(c[0], cy, c[1]); m.castShadow = kd.ao > (low ? 2.2 : 0); keep(m); G.add(m); }); if (lo) lo.visible = false; blocks.push({ hi: hi, lo: lo, x: c[0], z: c[1], near: kd.near });
    });
    /* the city: houses along the road and a skyline behind them */
    if (city) (function () {
      var g = keep(new THREE.BoxGeometry(1, 1, 1)), L = [], n = 0, tries = 0, want = low ? 260 : 460; g.translate(0, .5, 0);
      while (n < want && tries++ < want * 9) { var p, near = n < want * .62, w = 9 + Math.random() * 9, d = 9 + Math.random() * 9, i = (Math.random() * N) | 0; if (near) p = ctx.posAt(i, (W / 2 + 19 + Math.pow(Math.random(), 1.5) * 48) * (Math.random() < .5 ? 1 : -1)); else p = [ctx.mx + (Math.random() - .5) * S2 * .9, ctx.mz + (Math.random() - .5) * S2 * .9];
        if (ctx.roadDist(p[0], p[1]) < W / 2 + 6 + Math.hypot(w, d) / 2 || ctx.blocked(p[0], p[1]) || Math.hypot(p[0] - lake.x, p[1] - lake.z) < lake.r * 1.2 + 12) continue; L.push([p[0], ctx.terrH(p[0], p[1]) - 2, p[1], w, 13 + Math.pow(Math.random(), 1.7) * 44, d, near ? ctx.headAt(i) : Math.random() * 3]); n++; }
      for (i = 0; i < 90; i++) { var a = i / 90 * 6.2832 + Math.random() * .05, r = ctx.R * (1.42 + Math.random() * .4); L.push([ctx.mx + Math.cos(a) * r, -20, ctx.mz + Math.sin(a) * r, 18 + Math.random() * 26, 60 + Math.pow(Math.random(), 2) * 120, 18 + Math.random() * 26, a]); }
      var m = keep(new THREE.InstancedMesh(g, keep(houseMat()), L.length)); m.frustumCulled = false; m.castShadow = !low; L.forEach(function (l, n) { M4.compose(V.set(l[0], l[1], l[2]), Q.setFromAxisAngle(Y, l[6]), S.set(l[3], l[4], l[5])); m.setMatrixAt(n, M4); var b = .10 + Math.random() * .14; C.setRGB(b * (.9 + Math.random() * .3), b * .95, b * 1.25); m.setColorAt(n, C); }); G.add(m); trees = L.length;
    })();

    /* ground */
    (function () {
      var n = low ? 120 : 190, g = new THREE.PlaneGeometry(S2, S2, n, n); g.rotateX(-Math.PI / 2); var ps = g.attributes.position, uv = g.attributes.uv;
      for (var v = 0; v < ps.count; v++) { var x = ps.getX(v), z = ps.getZ(v), e = Math.max(Math.abs(x), Math.abs(z)) / (S2 / 2), y = ctx.terrH(x + ctx.mx, z + ctx.mz); if (e > .94) y -= (e - .94) * 500; ps.setY(v, y); uv.setXY(v, x / 11, z / 11); }
      g.computeVertexNormals(); add(g, keep(snowMat(U, snow, winter ? null : { defines: { PATCHY: 1, STANDARD: "" } })), { receiveShadow: true }).position.set(ctx.mx, 0, ctx.mz);
    })();

    /* the road; it ends softly at the lake, where cars drive on the ice itself */
    var a0 = lake.i, a1 = lake.i; while (onLake(a0 - 1)) a0--; while (onLake(a1 + 1)) a1++;
    var FADE = 16, roadM = keep(snowMat(U, road)), roadF = keep(snowMat(U, road, { transparent: true, vertexColors: true, depthWrite: false }));
    /* a strip along the road: cross points [lat, height], sample range, uv scale */
    function strip(pts, i0, i1, step, uvf, hf, cf) {
      var P = [], UV = [], CO = [], I = [], m = pts.length, row = 0, i;
      for (i = i0; ; i = Math.min(i1, i + step)) {
        var w = wrap(i); pts.forEach(function (p) { var q = ctx.posAt(w, p[0]); P.push(q[0], H[w] + (hf ? hf(p, i) : p[1]), q[1]); var t = uvf(p, i); UV.push(t[0], t[1]); if (cf) { var c = cf(p, i); CO.push(c[0], c[1], c[2], c[3]); } });
        if (row) for (var j = 0; j < m - 1; j++) { var o = (row - 1) * m + j; I.push(o, o + m, o + 1, o + 1, o + m, o + m + 1); }
        row++; if (i === i1) break;
      }
      var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); if (cf) g.setAttribute("color", new THREE.Float32BufferAttribute(CO, 4)); g.setIndex(I); g.computeVertexNormals(); return g;
    }
    /* whole number of repeats around the lap, so there is no seam at the start line */
    var rep = Math.round(N * DS / 36) / N, ruv = function (p, i) { return [p[0] / W + .5, i * rep]; }, flat = [[-W / 2 - .4, .02], [0, .02], [W / 2 + .4, .02]];
    add(strip(flat, a1 + FADE, a0 - FADE + N, 1, ruv), roadM, { receiveShadow: true });
    [[a0 - FADE, a0], [a1, a1 + FADE]].forEach(function (r, n) { add(strip(flat, r[0], r[1], 1, ruv, null, function (p, i) { var t = (i - r[0]) / (r[1] - r[0]); return [1, 1, 1, n ? t : 1 - t]; }), roadF, { receiveShadow: true, renderOrder: 1 }); });
    /* fresh, deeper snow in the slow zones */
    var deepM = keep(snowMat(U, loose, { transparent: true, vertexColors: true, depthWrite: false }));
    ctx.zones.forEach(function (r) { add(strip([[-W / 2, .05], [-W / 4, .05], [0, .05], [W / 4, .05], [W / 2, .05]], r[0], r[1], 2, function (p, i) { return winter ? [p[0] / 11, i * DS / 11] : ruv(p, i); }, null, function (p, i) { return [1, 1, 1, (winter ? .8 : 1) * ss(0, 14, Math.min(i - r[0], r[1] - i))]; }), deepM, { receiveShadow: true, renderOrder: 1 }); });

    /* kerbs dusted with snow, then a ploughed bank instead of the plain barrier */
    var kerbM = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, envMapIntensity: .7 })), k1 = new THREE.Color(ctx.kerb[0]), k2 = new THREE.Color(ctx.kerb[1]);
    if (!winter) (function () {
      /* striped kerb, a solid barrier with a flat top, then the verge */
      var km = keep(stripeMap(ctx.kerb[0], ctx.kerb[1], an)), bm = keep(stripeMap(ctx.bar[0], ctx.bar[1], an)), kM = keep(new THREE.MeshStandardMaterial({ map: km, roughness: city ? .35 : .65, envMapIntensity: .7 })), bM = keep(new THREE.MeshStandardMaterial({ map: bm, roughness: .5, envMapIntensity: .7, side: THREE.DoubleSide })), vM = keep(snowMat(U, snow, { defines: { PATCHY: 1, STANDARD: "" } })), SEG = low ? 16 : 24;
      if (city) { bM.emissiveMap = bm; bM.emissive = new THREE.Color(1, 1, 1); bM.emissiveIntensity = .55; }
      var kr = Math.round(N * DS / 6) / N, br = Math.round(N * DS / 8) / N;
      [1, -1].forEach(function (s) {
        var P = function (a) { a = a.map(function (p) { return [s * (W / 2 + p[0]), p[1]]; }); if (s < 0) a.reverse(); return a; };
        for (var b = 0; b < SEG; b++) { var i0 = b * N / SEG, i1 = i0 + N / SEG;
          add(strip(P([[0, .03], [.25, .09], [1.15, .09], [1.4, .02]]), i0, i1, 1, function (p, i) { return [p[0], i * kr]; }), kM, { receiveShadow: true });
          add(strip(P([[3.0, -.1], [3.08, .55], [3.14, 1.05], [3.42, 1.05], [3.48, .55], [3.56, -.3]]), i0, i1, 1, function (p, i) { return [p[0], i * br]; }), bM, { receiveShadow: true, castShadow: !low });
          add(strip(P([[1.3, -.02], [3.1, .02]]), i0, i1, 2, function (p, i) { return [p[0] / 11, i * DS / 11]; }), vM, { receiveShadow: true });
          add(strip(P(city ? [[3.5, .1], [6, .1], [8, .05], [9.4, -.8]] : [[3.5, .1], [5, .32], [7, .22], [9.4, -.75]]), i0, i1, 2, function (p, i) { return [p[0] / 11, i * DS / 11]; }, function (p, i) { return p[1] + (p[1] > .15 ? (vn(wrap(i) * .09, p[0] * .3 + 90, 256, 256) - .5) * .5 : 0); }), vM, { receiveShadow: true }); }
      });
    })();
    if (winter) [1, -1].forEach(function (s) {
      var e = s > 0 ? [[W / 2, .04], [W / 2 + 1.4, .05]] : [[-W / 2 - 1.4, .05], [-W / 2, .04]];
      add(strip(e, a1 + 2, a0 - 2 + N, 1, function (p, i) { return [0, 0]; }, null, function (p, i) { var c = ((i * DS / 3) | 0) % 2 ? k1 : k2, n = ss(.42, .66, vn(i * .16, p[0] * .7 + 40, 256, 256)); return [c.r + (.9 - c.r) * n, c.g + (.92 - c.g) * n, c.b + (.96 - c.b) * n, 1]; }), kerbM, { receiveShadow: true });
      var pr = [[1.3, 0], [2, .42], [2.9, 1.02], [3.9, 1.3], [5.1, 1.12], [6.8, .45], [9.4, -.75]].map(function (p) { return [s * (W / 2 + p[0]), p[1]]; }); if (s < 0) pr.reverse();
      var SEG = low ? 16 : 24, bankM = roadM.bank || (roadM.bank = keep(snowMat(U, snow)));
      for (var b = 0; b < SEG; b++) {
        add(strip(pr, b * N / SEG, (b + 1) * N / SEG, low ? 3 : 2, function (p, i) { return [p[0] / 11, i * DS / 11]; }, function (p, i) {
          var w = wrap(i), l = ss(a0 - 14, a0 + 4, w) * (1 - ss(a1 - 4, a1 + 14, w)), n = vn(i * .11, p[0] * .35 + 90, 256, 256) - .5 + (vn(w * .37, p[0] * .8 + 20, 256, 256) - .5) * .5;
          return p[1] * (1 - l * .62) + (p[1] > .3 ? n * .75 * (1 - l * .7) : 0) - l * (p[1] < .3 ? .25 : 0);
        }), bankM, { receiveShadow: true, castShadow: !low });
      }
    });
    /* marker poles: the edge of the road stays easy to see */
    if (winter) (function () {
      var g = keep(new THREE.CylinderGeometry(.07, .07, 1.5, 6)), L = []; g.translate(0, .75, 0); for (i = 0; i < N; i += 12) [1, -1].forEach(function (s) { L.push([i, s]); });
      var pm = keep(new THREE.InstancedMesh(g, keep(new THREE.MeshStandardMaterial({ roughness: .5 })), L.length)); pm.frustumCulled = false;
      L.forEach(function (l, n) { var p = ctx.posAt(l[0], l[1] * (W / 2 + 2.3)); M4.makeTranslation(p[0], H[l[0]] + .35 - (onLake(l[0]) ? .3 : 0), p[1]); pm.setMatrixAt(n, M4); pm.setColorAt(n, C.setHex((l[0] / 12) % 2 ? 0xE5482F : 0x2B78C2)); }); G.add(pm);
    })();

    /* mountains around the map */
    var mCol = { qish: null, vodiy: [[.16, .27, .10], [.36, .36, .36], [.88, .90, .94]], chol: [[.62, .30, .17], [.44, .17, .10], [.78, .46, .28]] }[look];
    if (city) add(new THREE.CircleGeometry(1100, 40).rotateX(-Math.PI / 2), keep(new THREE.MeshLambertMaterial({ color: 0x141226 }))).position.set(ctx.mx, -34, ctx.mz); else (function () {
      var A = low ? 340 : 460, B = low ? 24 : 32, P = [], CO = [], I = [], hz = new THREE.Color(FOG).convertSRGBToLinear(), r0 = ctx.R * 1.42, r1 = Math.min(ctx.R * 2.05, 860), a, b;
      var hgt = [], rid = function (x, y) { var s = 0, am = .55, f = 1; for (var o = 0; o < 5; o++) { var n = 1 - Math.abs(vn(x * f + 31 * o, y * f + 7, 256, 256) * 2 - 1); s += am * n * n; am *= .5; f *= 2; } return s; };
      for (b = 0; b <= B; b++) for (a = 0; a <= A; a++) {
        var t = b / B, an2 = (a % A) / A * 6.2832, r = r0 + (r1 - r0) * t, x = Math.cos(an2) * r, z = Math.sin(an2) * r, h = (Math.pow(rid(x / 230 + 40, z / 230 + 40), 1.5) * 200 + (vn(x / 14 + 9, z / 14 + 9, 256, 256) - .5) * 9) * ss(0, .62, t) * (1 - ss(.8, 1, t) * .6) - 26; if (look === "chol") { var st = 30, f = (h + 26) / st, fl = Math.floor(f); h = (fl + ss(.55, .95, f - fl)) * st * .8 - 26; } hgt.push(h); P.push(x + ctx.mx, h, z + ctx.mz);
      }
      for (b = 0; b <= B; b++) for (a = 0; a <= A; a++) {
        var o = b * (A + 1) + a, up = b < B ? hgt[o + A + 1] - hgt[o] : 0, sd = a < A ? hgt[o + 1] - hgt[o] : 0, sl = Math.hypot(up / ((r1 - r0) / B), sd / (6.2832 * r1 / A)), rock = ss(1.25, 1.75, sl + (vn(a * .9, b * .9, 256, 256) - .5) * 1.5), hzk = (winter ? .34 : .42) + .3 * ss(40, -20, hgt[o]);
        if (mCol) { var hs = hgt[o] + (vn(a * .5, b * .7, 256, 256) - .5) * 26, w = look === "chol" ? ss(.3, .5, vn(hgt[o] * .16 + 3, 5, 256, 256)) : ss(70, 105, hs), w2 = look === "chol" ? ss(.5, 1.2, sl) * .6 : ss(15, 55, hs + sl * 12); [0, 1, 2].forEach(function (n) { var v = mCol[0][n]; v += (mCol[1][n] - v) * w2; v += (mCol[2][n] - v) * w * (look === "chol" ? .7 : 1 - rock * .6); CO.push(v + ([hz.r, hz.g, hz.b][n] - v) * hzk); }); } else
        [[.88, .13], [.9, .13], [.97, .17]].forEach(function (c, n) { var v = c[0] + (c[1] - c[0]) * rock, f = [hz.r, hz.g, hz.b][n]; CO.push(v + (f - v) * hzk); });
        if (a < A && b < B) I.push(o, o + 1, o + A + 1, o + 1, o + A + 2, o + A + 1);
      }
      var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(CO, 3)); g.setIndex(I); g.computeVertexNormals();
      add(g, keep(new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })), { frustumCulled: false });
      add(new THREE.CircleGeometry(1100, 40).rotateX(-Math.PI / 2), keep(new THREE.MeshLambertMaterial({ color: winter ? 0xE6EAF4 : look === "chol" ? 0xE2B66B : 0x7C9A5C }))).position.set(ctx.mx, -34, ctx.mz);
    })();

    /* the frozen lake: ice with cracks, and a mirror picture drawn from under the surface */
    var mir = keep(new THREE.WebGLRenderTarget(4, 4, { encoding: THREE.sRGBEncoding, generateMipmaps: false })), mCam = new THREE.PerspectiveCamera(), RM = new THREE.Matrix4(), ice = keepS(winter ? iceSurface(low ? 256 : 512, an) : city ? asphaltSurface(512, 1024, an, [1, .8, .22], 1) : waterSurface(low ? 256 : 512, an)), LY = lake.y - .03, water = !winter && !city;
    var IU = { tMir: { value: mir.texture }, uRM: { value: RM }, uMir: { value: 0 } }, iceM = keep(new THREE.MeshStandardMaterial({ map: ice.map, normalMap: ice.normalMap, normalScale: new THREE.Vector2(.5, .5), roughnessMap: ice.roughnessMap, roughness: 1, metalness: 0 }));
    if (water) { iceM.color.setHex(look === "vodiy" ? 0x2C7F92 : 0x2F9C96); iceM.normalScale.set(.35, .35); } if (city) { iceM.defines = { STANDARD: "", WET: 1 }; iceM.normalScale.set(1, 1); }
    iceM.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, IU);
      s.fragmentShader = "#ifdef WET\n#define GLOSS .5\n#else\n#define GLOSS .8\n#endif\n" + s.fragmentShader;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uRM;varying vec4 vR;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvR=uRM*modelMatrix*vec4(position,1.);");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D tMir;uniform float uMir;varying vec4 vR;").replace("gl_FragColor = vec4( outgoingLight, diffuseColor.a );", [
        "vec3 iV=normalize(vViewPosition);vec3 iU=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec2 mu=vR.xy/vR.w+(normal-iU).xy*.05;",
        "vec3 mc=texture2D(tMir,mu).rgb;mc=mc*mc*(mc*.305+.695);float fr=.34+.62*pow(1.-max(dot(iV,iU),0.),3.);\n#ifdef WET\n fr=.5+.45*fr;\n#endif",
        "outgoingLight=mix(outgoingLight,mc,uMir*fr*(1.-smoothstep(.1,.5,roughnessFactor)*GLOSS));gl_FragColor=vec4(outgoingLight,diffuseColor.a);"].join("\n"));
    };
    var lakeM = (function () {
      var P = [lake.x, LY, lake.z], us = city ? 18 : 16, vs = city ? 36 : 16, UV = [lake.x / us, lake.z / vs], I = [], n = 96; for (k = 0; k < n; k++) { var a = k / n * 6.2832, r = ctx.lakeR(a) + 7, x = lake.x + Math.cos(a) * r, z = lake.z + Math.sin(a) * r; P.push(x, LY, z); UV.push(x / us, z / vs); I.push(0, 1 + (k + 1) % n, 1 + k); }
      var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return add(g, iceM, { receiveShadow: true });
    })();
    var lakeS = new THREE.Sphere(new THREE.Vector3(lake.x, LY, lake.z), lake.r * 1.25), FR = new THREE.Frustum(), PV = new THREE.Matrix4(), pl = new THREE.Plane(), qv = new THREE.Vector4(), cp = new THREE.Vector4(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), nUp = new THREE.Vector3(0, 1, 0), turn = 0;
    var bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
    function mirror() {
      IU.uMir.value = 0; if (q > 1 || cam.position.y < LY + .05) return;
      if (cam.position.distanceTo(lakeS.center) > lake.r + 170) return;
      FR.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (!FR.intersectsSphere(lakeS)) return;
      IU.uMir.value = 1; if (q > 0 && (turn = !turn)) return;
      var sz = R.getDrawingBufferSize(new THREE.Vector2()), k = low || q ? .4 : .6, w = Math.max(2, sz.x * k | 0), h = Math.max(2, sz.y * k | 0); if (mir.width !== w || mir.height !== h) mir.setSize(w, h);
      mCam.position.copy(cam.position); mCam.position.y = 2 * LY - cam.position.y; cam.getWorldDirection(v1); v1.y *= -1; v2.set(0, 1, 0).applyQuaternion(cam.quaternion); v2.y *= -1; mCam.up.copy(v2).negate();
      mCam.lookAt(v1.add(mCam.position)); mCam.projectionMatrix.copy(cam.projectionMatrix); mCam.updateMatrixWorld(); mCam.matrixWorldInverse.copy(mCam.matrixWorld).invert();
      RM.copy(bias).multiply(mCam.projectionMatrix).multiply(mCam.matrixWorldInverse);
      /* cut away everything under the ice (oblique near plane) */
      pl.setFromNormalAndCoplanarPoint(nUp, v2.set(0, LY + .02, 0)).applyMatrix4(mCam.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); var e = mCam.projectionMatrix.elements;
      qv.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(qv)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
      var off = [lakeM, pts, trail, beamG].concat(ctx.hide()), vis = off.map(function (o) { var v = o.visible; o.visible = false; return v; }), au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
      R.setRenderTarget(mir); R.clear(); R.render(scene, mCam); R.setRenderTarget(null); R.shadowMap.autoUpdate = au; off.forEach(function (o, n) { o.visible = vis[n]; });
    }

    /* fresh tracks pressed by the rear wheels */
    var TQ = low ? 700 : 1800, tP = new Float32Array(TQ * 12), tN = new Float32Array(TQ * 12), tU = new Float32Array(TQ * 8), tI = [], tn = 0, tg = keep(new THREE.BufferGeometry());
    for (i = 0; i < TQ; i++) { tI.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); for (k = 0; k < 4; k++) tN[i * 12 + k * 3 + 1] = 1; }
    var tpA = new THREE.BufferAttribute(tP, 3).setUsage(THREE.DynamicDrawUsage), tuA = new THREE.BufferAttribute(tU, 2).setUsage(THREE.DynamicDrawUsage); tg.setAttribute("position", tpA); tg.setAttribute("normal", new THREE.BufferAttribute(tN, 3)); tg.setAttribute("uv", tuA); tg.setIndex(tI);
    var trail = new THREE.Mesh(tg, keep(new THREE.MeshStandardMaterial({ map: tread.map, normalMap: tread.normalMap, color: winter ? 0xffffff : look === "chol" ? 0x6B5040 : look === "vodiy" ? 0x4A4038 : 0x2A2A34, normalScale: new THREE.Vector2(1.2, 1.2), roughness: .7, transparent: true, opacity: winter ? .72 : .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: .7 }))); trail.frustumCulled = false; trail.receiveShadow = true; trail.renderOrder = 2; G.add(trail);
    function track(c) {
      var fx = Math.sin(c.h), fz = Math.cos(c.h), bx = c.x - fx * 1.15, bz = c.z - fz * 1.15, t = c.wTrk, y = (c.gy || 0) + .05, d = t ? Math.hypot(bx - t.x, bz - t.z) : 0;
      if (t && d < .7) return; if (onIce(c) || c.spin > 0 || !(K.always || c.dirt || c.brk || Math.abs(c.steer) > .7 && Math.abs(c.v) > 22)) { c.wTrk = null; return; }
      /* slope: the rear axle sits lower or higher than the middle of the car */
      y += Math.sin(c.g.rotation.x) * 1.15;
      var n = { x: bx, z: bz, u: (t ? t.u : 0) + d / 1.2, p: [] }; [-.72, -.42, .42, .72].forEach(function (l) { n.p.push(bx + fz * l, y, bz - fx * l); });
      if (t && d < 5) for (var w = 0; w < 2; w++) { var o = tn * 12, a = w * 6, s = tn * 8; for (var j = 0; j < 6; j++) { tP[o + j] = t.p[a + j]; tP[o + 6 + j] = n.p[a + j]; } tU[s] = 0; tU[s + 1] = t.u; tU[s + 2] = 1; tU[s + 3] = t.u; tU[s + 4] = 0; tU[s + 5] = n.u; tU[s + 6] = 1; tU[s + 7] = n.u; tn = (tn + 1) % TQ; tpA.needsUpdate = tuA.needsUpdate = true; }
      c.wTrk = n;
    }
    var onIce = function (c) { var n = c.idx | 0; return n >= a0 && n <= a1; };

    /* snow thrown by the wheels: one draw call */
    var PN = low ? 600 : 1500, pP = new Float32Array(PN * 3), pA = new Float32Array(PN * 4), pv = new Float32Array(PN * 7), pn = 0, pg = keep(new THREE.BufferGeometry()), ppA = new THREE.BufferAttribute(pP, 3).setUsage(THREE.DynamicDrawUsage), paA = new THREE.BufferAttribute(pA, 4).setUsage(THREE.DynamicDrawUsage);
    pg.setAttribute("position", ppA); pg.setAttribute("aS", paA);
    var ptU = { uH: { value: 500 }, uP: { value: K.part.map(function (a) { return new THREE.Vector3().fromArray(a); }) } }, pts = new THREE.Points(pg, keep(new THREE.ShaderMaterial({ uniforms: ptU, transparent: true, depthWrite: false,
      vertexShader: "attribute vec4 aS;uniform float uH;uniform vec3 uP[6];varying vec3 vS;varying vec3 vA;varying vec3 vB;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float z=-m.z,ch=mod(aS.z+.1,2.)-.1;vA=aS.z<1.5?uP[0]:aS.z<3.5?uP[2]:uP[4];vB=aS.z<1.5?uP[1]:aS.z<3.5?uP[3]:uP[5];vS=vec3(aS.y*smoothstep(.8,3.2,z),ch,aS.w);gl_PointSize=min(aS.x*uH*projectionMatrix[1][1]*.5/max(z,.1),uH*.4);gl_Position=projectionMatrix*m;}",
      fragmentShader: "varying vec3 vS;varying vec3 vA;varying vec3 vB;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.||vS.x<.004)discard;float a=vS.y>.5?smoothstep(1.,.35,r):exp(-r*2.6)*(1.-r);float l=clamp(.62-p.y*.3+vS.z*.12,0.,1.);gl_FragColor=vec4(mix(vA,vB,l),a*vS.x);}" }))); pts.frustumCulled = false; pts.renderOrder = 4; G.add(pts);
    function spit(x, y, z, vx, vy, vz, size, life, chunk, kind) { var i = pn; pn = (pn + 1) % PN; pP[i * 3] = x; pP[i * 3 + 1] = y; pP[i * 3 + 2] = z; pv.set([vx, vy, vz, 0, life, size, chunk], i * 7); pA[i * 4 + 2] = chunk + kind * 2; pA[i * 4 + 3] = Math.random(); }
    function spray(c, me, dt) {
      var v = Math.abs(c.v); if (v < 5) return; var f = clamp(v / 38, 0, 1.3), slip = Math.min(1, Math.abs(c.steer) + (c.brk ? .8 : 0) + (c.dirt ? .7 : 0) + (c.boost > 0 ? .6 : 0)), lk = onIce(c), kind = winter ? 0 : lk ? 1 : c.dirt ? 0 : 2, ic = lk ? K.wet : kind === 2 ? (c.brk || Math.abs(c.steer) > .75 && v > 24 || c.boost > 0 ? .55 : city ? .16 : 0) : K.dust, fx = Math.sin(c.h), fz = Math.cos(c.h), y = (c.gy || 0) + .12;
      var rate = (me ? 130 : 60) * (low ? .5 : 1) * (q ? .6 : 1) * f * ic * (.45 + slip);
      for (var w = 0; w < 4; w++) {
        var n = rate * dt * (w < 2 ? 1 : .4), l = w % 2 ? .62 : -.62, b = w < 2 ? -1.3 : 1.15; n = Math.floor(n + Math.random());
        while (n-- > 0) { var ch = kind < 2 && Math.random() < .45 ? 1 : 0, sd = l * (1 + slip * 2.4) + (Math.random() - .5) * 1.6 + c.steer * 1.6, bk = v * (.9 - Math.random() * .4), up = ch ? 1.6 + Math.random() * 3.2 * f : .5 + Math.random() * 1.1;
          spit(c.x + fx * b + fz * l, y, c.z + fz * b - fx * l, fx * bk + fz * sd, up, fz * bk - fx * sd, ch ? .05 + Math.random() * .08 : .75 + Math.random() * .7, ch ? .5 + Math.random() * .4 : .55 + Math.random() * .5, ch, kind); }
      }
    }
    function simPts(dt) {
      for (var i = 0; i < PN; i++) { var o = i * 7, L = pv[o + 4]; if (!L) continue; var t = pv[o + 3] += dt, k = t / L; if (k >= 1) { pv[o + 4] = 0; pA[i * 4 + 1] = 0; continue; }
        var ch = pv[o + 6], dr = Math.pow(ch ? .55 : .12, dt); pv[o] *= dr; pv[o + 2] *= dr; pv[o + 1] -= (ch ? 9 : .5) * dt; pP[i * 3] += pv[o] * dt; pP[i * 3 + 1] += pv[o + 1] * dt; pP[i * 3 + 2] += pv[o + 2] * dt;
        pA[i * 4] = ch ? pv[o + 5] : pv[o + 5] * (.7 + k * 2.6); pA[i * 4 + 1] = ch ? .95 * (1 - k * k) : .8 * (1 - k) * ss(0, .1, k); }
      ppA.needsUpdate = paA.needsUpdate = true;
    }

    /* headlight beams (side of the cone + slices, so they glow from every angle) and the dark patch under each car */
    var beamG = new THREE.Group(), LB = 24, bg = (function () {
      var P = [], NN = [], UV = [], K = [], I = [], n = low ? 14 : 22, sl = low ? 7 : 13; [-.58, .58].forEach(function (ox) {
        var r = function (z) { return .1 + z * 3.4; }, b = P.length / 3, a, j, c0; for (j = 0; j < 2; j++) for (a = 0; a <= n; a++) { var t = a / n * 6.2832; P.push(ox + Math.cos(t) * r(j), Math.sin(t) * r(j), j * LB); NN.push(Math.cos(t), Math.sin(t), -.12); UV.push(1, j); K.push(0); }
        for (a = 0; a < n; a++) I.push(b + a, b + a + n + 1, b + a + 1, b + a + 1, b + a + n + 1, b + a + n + 2);
        for (j = 1; j <= sl; j++) { var z = j / (sl + 1), R2 = r(z) * 1.25; c0 = P.length / 3; P.push(ox, 0, z * LB); NN.push(0, 0, 1); UV.push(0, z); K.push(1); for (a = 0; a < n; a++) { var u = a / n * 6.2832; P.push(ox + Math.cos(u) * R2, Math.sin(u) * R2, z * LB); NN.push(0, 0, 1); UV.push(1, z); K.push(1); I.push(c0, c0 + 1 + a, c0 + 1 + (a + 1) % n); } }
      }); var g = keep(new THREE.BufferGeometry()); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute("aK", new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g; })();
    var FAR = low ? 520 : 1e9, beams = [], shades = [], NB = low ? 4 : 8, shT = keep(new THREE.CanvasTexture(blob)), shG = keep(new THREE.PlaneGeometry(3.1, 5.3).rotateX(-Math.PI / 2)), shM = keep(new THREE.MeshBasicMaterial({ map: shT, color: 0x1B2546, transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    for (i = 0; i < 9; i++) {
      var sh = new THREE.Mesh(shG, shM); sh.renderOrder = 3; sh.visible = false; sh.rotation.order = "YXZ"; G.add(sh); shades.push(sh); if (i >= NB) continue;
      var bm = new THREE.Mesh(bg, keep(new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uI: { value: 1 }, uG: { value: low ? .19 : .105 }, uY: { value: 0 }, tNoise: U.tNoise }, vertexShader: BEAM_V, fragmentShader: "uniform float uY;\n" + BEAM_F.replace("VG", "uY"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })));
      bm.renderOrder = 5; bm.visible = false; bm.rotation.order = "YXZ"; beamG.add(bm); beams.push(bm);
    }
    /* street lamps: one mesh with a soft cone of light under every lamp */
    if (K.lamp) (function () { var P = [], NN = [], UV = [], KK = [], I = [], n = low ? 8 : 12, HL = 6.6; ctx.lamps.forEach(function (l) { var b = P.length / 3, j, a; for (j = 0; j < 2; j++) for (a = 0; a <= n; a++) { var t = a / n * 6.2832, r = j ? 3.6 : .35; P.push(l[0] + Math.cos(t) * r, l[1] - j * HL, l[2] + Math.sin(t) * r); NN.push(Math.cos(t), .4, Math.sin(t)); UV.push(1, j * .92); KK.push(0); } for (a = 0; a < n; a++) I.push(b + a, b + a + 1, b + a + n + 1, b + a + 1, b + a + n + 2, b + a + n + 1); });
      var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute("aK", new THREE.Float32BufferAttribute(KK, 1)); g.setIndex(I);
      var m = keep(beams[0].material.clone()); m.uniforms.uY.value = -99; m.uniforms.uI.value = 3.2; m.uniforms.tNoise = U.tNoise; add(g, m, { renderOrder: 5, frustumCulled: false }); })();
    G.add(beamG);

    /* last pass: motion blur, smooth edges, colour grade */
    var post = null; if (gl2) {
      var rt = keep(new THREE.WebGLRenderTarget(4, 4, { encoding: THREE.sRGBEncoding, generateMipmaps: false })); rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
      var pU = { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, uInv: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uB: { value: 0 }, uT: { value: 0 }, uEx: v3(K.grade.ex), uLo: v3(K.grade.lo), uHi2: v3(K.grade.hi), uG: v3([K.grade.sat, K.grade.con, K.grade.vig]), uRay: { value: new THREE.Vector3() }, uCar: { value: [0, 1, 2, 3].map(function () { return new THREE.Vector4(1e6, 1e6, 0, 1); }) }, uCarY: { value: [0, 0, 0, 0] } };
      post = { rt: rt, u: pU, m: keep(new THREE.ShaderMaterial({ defines: { TAPS: low ? 6 : 10 }, uniforms: pU, vertexShader: FSQ, fragmentShader: POST_F, depthTest: false, depthWrite: false })), pp: new THREE.Vector3(), pd: new THREE.Vector3(), ok: false };
    }

    scene.add(G); scene.environment = env.texture; if (scene.background && scene.background.dispose) scene.background.dispose(); scene.background = new THREE.Color(FOG);
    var oldS = { m: sun.shadow.mapSize.x, r: sun.shadow.camera.right, b: sun.shadow.bias, nb: sun.shadow.normalBias, f: sun.shadow.camera.far };
    function shadowBox(r, m, bias, nb, far) { Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, far: far }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = bias; sun.shadow.normalBias = nb; if (sun.shadow.mapSize.x !== m) { sun.shadow.mapSize.set(m, m); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } }
    var SR = low ? 42 : 58; shadowBox(SR, low ? 1024 : 2048, -.0006, .05, 260);
    var sx = new THREE.Vector3().crossVectors(Y, SUN).normalize(), sy = new THREE.Vector3().crossVectors(SUN, sx), st = new THREE.Vector3(), cd = new THREE.Vector3(), last = 1 / 60, calm = 1;

    return {
      /* st: {cars, me} */
      update: function (dt, o) {
        T += dt; if (water) ice.normalMap.offset.set(T * .012, T * .019); last = Math.max(dt, .004); dome.position.copy(cam.position); cam.getWorldDirection(cd);
        for (i = 0; i < blocks.length; i++) { var b = blocks[i], far2 = Math.hypot(b.x - cam.position.x, b.z - cam.position.z), far = far2 > (low || q ? 105 : 130); if (b.near) b.hi.visible = far2 < b.near + CELL * .6; else if (!b.lo) b.hi.visible = far2 < FAR; else { b.hi.visible = !far; b.lo.visible = far && far2 < FAR; } }
        /* shadows are drawn ahead of the camera, and move in whole shadow pixels so they do not shimmer */
        var me = o.me; calm = me && me.spin > 0 ? .2 : Math.min(1, calm + dt); st.copy(me ? v1.set(me.x, me.gy || 0, me.z) : cam.position); st.addScaledVector(v2.set(cd.x, 0, cd.z).normalize(), SR * .55);
        var tx = SR * 2 / sun.shadow.mapSize.x, a = Math.round(st.dot(sx) / tx) * tx, c = Math.round(st.dot(sy) / tx) * tx, e = st.dot(SUN); st.set(0, 0, 0).addScaledVector(sx, a).addScaledVector(sy, c).addScaledVector(SUN, e); sun.target.position.copy(st); sun.position.copy(st).addScaledVector(SUN, 130);
        U.uHI.value = 0; var L = o.cars.map(function (c) { return [Math.hypot(c.x - cam.position.x, c.z - cam.position.z), c]; }).sort(function (a, b) { return a[0] - b[0]; });
        shades.forEach(function (s, n) { var l = L[n]; s.visible = !!l && l[0] < 120; if (!s.visible) return; var c = l[1]; s.position.set(c.x, (c.gy || 0) + .05, c.z); s.rotation.set(c.g.rotation.x, c.h, 0); });
        beams.forEach(function (m, n) { var l = L[n]; m.visible = !!l && l[0] < 190; if (!m.visible) return; var c = l[1], u = m.material.uniforms; m.position.set(c.x + Math.sin(c.h) * 1.85, (c.gy || 0) + .62, c.z + Math.cos(c.h) * 1.85); m.rotation.set(c.g.rotation.x - .02, c.h, 0); u.uT.value = T; u.uY.value = c.gy || 0; u.uI.value = K.beam[c === me ? 0 : 1]; });
        if (me) { U.uHI.value = K.head; U.uHD.value.set(Math.sin(me.h), -.075 - Math.tan(me.g.rotation.x), Math.cos(me.h)).normalize(); U.uHP.value.set(me.x + Math.sin(me.h) * 1.7, (me.gy || 0) + .75, me.z + Math.cos(me.h) * 1.7); }
        L.forEach(function (l) { if (l[0] < 160) track(l[1]); else l[1].wTrk = null; if (l[0] < 75) spray(l[1], l[1] === me, dt); }); simPts(dt);
        if (post) for (i = 0; i < 4; i++) { var y = L[i] && L[i][1]; if (y) { post.u.uCar.value[i].set(y.x, y.z, Math.sin(y.h), Math.cos(y.h)); post.u.uCarY.value[i] = y.gy || 0; } else post.u.uCar.value[i].set(1e6, 1e6, 0, 1); }
      },
      render: function () {
        cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); var sz = R.getDrawingBufferSize(new THREE.Vector2()); ptU.uH.value = sz.y;
        mirror();
        if (!post) { R.render(scene, cam); return; }
        if (post.rt.width !== sz.x || post.rt.height !== sz.y) post.rt.setSize(sz.x, sz.y);
        R.setRenderTarget(post.rt); R.render(scene, cam); R.setRenderTarget(null);
        var u = post.u; u.uPx.value.set(1 / sz.x, 1 / sz.y); u.uT.value = T % 10; PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); u.uInv.value.copy(PV).invert();
        /* no blur on the frame where the view jumps (rear view, new race) */
        var cut = !post.ok || post.pp.distanceTo(cam.position) > 6 || post.pd.dot(cd) < .97; u.uB.value = q > 1 || cut ? 0 : .7 * calm * clamp(1 / 60 / last, .3, 1.6);
        v1.copy(SUN).multiplyScalar(900).add(cam.position); v2.copy(v1).project(cam); u.uRay.value.set(v2.x * .5 + .5, v2.y * .5 + .5, K.ray && q < 2 && cd.dot(SUN) > .1 ? K.ray * ss(.1, .5, cd.dot(SUN)) : 0);
        fs.material = post.m; R.render(fsScene, fsCam); u.uPrev.value.copy(PV); post.pp.copy(cam.position); post.pd.copy(cd); post.ok = true;
      },
      quality: function (n) { q = n; },
      stats: function () { return { trees: trees, blocks: blocks.length, mirror: IU.uMir.value, q: q, lake: [a0, a1], post: !!post, half: halfOk, blur: post ? post.u.uB.value : 0 }; },
      dispose: function () {
        scene.remove(G); scene.environment = null; shadowBox(oldS.r, oldS.m, oldS.b, oldS.nb, oldS.f);
        res.forEach(function (r) { if (r && r.dispose) r.dispose(); }); if (post) post.rt.depthTexture.dispose();
      }
    };
  }
  window.KKGfx = { build: build, LOOKS: LOOKS };
})();
