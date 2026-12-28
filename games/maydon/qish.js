/* Kodify Kids, Poyga maydoni: the realistic winter zone ("Qishki tog'").
   Twelve techniques, all made in code (no downloaded pictures):
    1 procedural noise   snow, ice and mountains come from tileable noise
    2 normal maps        tyre ruts with tread are pressed into the road; cars leave fresh tracks
    3 roughness map      ice shines, snow and rubber marks stay matt
    4 ambient occlusion  dark snow under trees and cars, dark inner branches
    5 HDRI sky           an evening sky baked in high range; it also lights everything (environment map)
    6 soft shadows       a low sun throws the forest's shadow over the road
    7 planar reflection  the frozen lake is a real mirror
    8 subsurface scatter light glows through the snow banks
    9 particles          every wheel throws snow
   10 volumetric light   beams from the headlights
   11 motion blur        from the camera's own movement; cars stay sharp
   12 colour grade       film-like colours at the very end
   const W = KKQish.build(ctx); each frame W.update(dt, state) then W.render(); W.quality(0|1|2); W.dispose(). */
(function () {
  "use strict";
  var SUN = new THREE.Vector3(.74, .4, .46).normalize(), FOG = 0xCDC3D6;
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
    "varying vec2 vUv;uniform vec3 uSun;",
    "float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}",
    "float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}",
    "void main(){float ph=(vUv.x-.5)*6.2831853,th=(vUv.y-.5)*3.1415927;vec3 d=vec3(cos(ph)*cos(th),sin(th),sin(ph)*cos(th));",
    " float y=max(d.y,0.),s=max(dot(d,uSun),0.);",
    " vec3 c=mix(vec3(.60,.52,.62),vec3(.20,.42,.72),smoothstep(0.,.32,y));c=mix(c,vec3(.075,.19,.46),smoothstep(.25,.95,y));",
    " c+=vec3(1.,.55,.28)*pow(s,5.)*.35*(1.-y);",
    " vec2 q=d.xz/(d.y+.22)*1.15;float w=fb(q*1.1),k=fb(q*1.5+w*1.3+3.),l=fb(q*1.5+w*1.3+3.+uSun.xz*.16);",
    " float m=smoothstep(.46,.72,k)*smoothstep(.015,.16,d.y);float lit=clamp((k-l)*4.+.55,0.,1.);",
    " vec3 cl=mix(vec3(.40,.38,.56),vec3(1.12,.72,.64),lit)+vec3(1.4,.8,.45)*pow(s,8.);c=mix(c,cl,m*.92);",
    " c+=vec3(9.,6.2,3.8)*smoothstep(.9988,.9996,dot(d,uSun))*(1.-m*.6)+vec3(1.6,.95,.55)*pow(s,90.);",
    " if(d.y<0.)c=mix(vec3(.60,.52,.62),vec3(.50,.50,.62),smoothstep(0.,-.25,d.y));",
    " gl_FragColor=vec4(c,1.);}"].join("\n");

  /* ---------- snow material: ambient occlusion map, light through the snow, the player's headlights, sparkle ---------- */
  var SNOW_PARS = [
    "varying vec3 vWP;uniform sampler2D tAO;uniform vec3 uAOR;uniform vec3 uSun;uniform vec3 uHP;uniform vec3 uHD;uniform float uHI;"].join("\n");
  var SNOW_COLOR = [
    "#include <color_fragment>",
    "{vec2 aq=(vWP.xz-uAOR.xy)/uAOR.z;float ao=texture2D(tAO,vec2(aq.x,1.-aq.y)).r;diffuseColor.rgb*=mix(vec3(.30,.36,.52),vec3(1.),ao);",
    " vec2 bq=vWP.xz;float mv=texture2D(tNoise,bq/83.).g*.6+texture2D(tNoise,bq.yx/29.).g*.4;diffuseColor.rgb*=.62+.42*mv;}"].join("\n");
  var SNOW_LIGHT = [
    "#include <lights_fragment_end>",
    "{vec3 Ld=normalize((viewMatrix*vec4(uSun,0.)).xyz),Vd=normalize(vViewPosition);float nl=dot(normal,Ld);",
    " float up=normalize((vec4(normal,0.)*viewMatrix).xyz).y;",
    " float wr=smoothstep(-.7,.45,nl)-smoothstep(0.,.75,nl);float bk=pow(max(dot(Vd,-normalize(Ld+normal*.45)),0.),2.5);",
    " float th=clamp(1.25-up,.08,1.);",
    " reflectedLight.directDiffuse+=diffuseColor.rgb*(vec3(.52,.23,.27)*wr*(.25+th)+vec3(.85,.42,.40)*bk*(.18+th*.9))*.55;",
    " if(uHI>0.){vec3 hd=vWP-uHP;float hl=length(hd);hd/=hl;float sp=smoothstep(.86,.985,dot(hd,uHD))*smoothstep(.5,4.,hl)/(1.+hl*hl*.0045);",
    "  float hn=max(dot(normal,normalize((viewMatrix*vec4(-hd,0.)).xyz)),0.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.80,.46)*sp*(.35+hn*1.6)*uHI;}",
    " vec2 g=floor(vWP.xz*42.);float r=fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453);",
    " reflectedLight.directSpecular+=vec3(1.,.93,.85)*step(.9965,r)*step(.6,fract(r*917.+dot(Vd,vec3(7.,11.,5.))*2.))*smoothstep(26.,4.,length(vViewPosition))*max(nl,0.)*.9;}"].join("\n");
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
  function firGeo(layers, spikes) {
    var P = [], N = [], C = [], i, k;
    var v = function (x, y, z, nx, ny, nz, c) { var l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz); P.push(x, y, z); N.push(nx * l, ny * l, nz * l); C.push(c[0], c[1], c[2]); };
    for (i = 0; i < 5; i++) { var a = i / 5 * 6.2832, b = (i + 1) / 5 * 6.2832, br = [.16, .1, .08]; [[a, 0], [b, 1.6], [b, 0], [a, 0], [a, 1.6], [b, 1.6]].forEach(function (q) { v(Math.cos(q[0]) * .2, q[1], Math.sin(q[0]) * .2, Math.cos(q[0]), 0, Math.sin(q[0]), br); }); }
    for (i = 0; i < layers; i++) {
      var t = i / (layers - 1), r = 2.35 * Math.pow(1 - t, .85) + .32, yb = .9 + t * 7.6, yt = yb + 1.5 + (1 - t) * 1.1, n = spikes * 2, ring = [];
      for (k = 0; k < n; k++) { var j = LAT[i * 53 + k * 7], an = (k + (i % 2) * .5 + j * .5) / n * 6.2832, q = k % 2 ? .6 : .88 + j * .24, w = k % 2 ? .14 : .74 + j * .26; ring.push([Math.cos(an) * r * q, yb - (k % 2 ? -.2 : .28), Math.sin(an) * r * q, w]); }
      var dark = [.035 + t * .03, .075 + t * .04, .07 + t * .04];
      for (k = 0; k < n; k++) {
        var A = ring[k], B = ring[(k + 1) % n], cc = function (w) { return [dark[0] + (.84 - dark[0]) * w, dark[1] + (.9 - dark[1]) * w, dark[2] + (.98 - dark[2]) * w]; };
        v(0, yt, 0, (A[0] + B[0]) * .3, 1, (A[2] + B[2]) * .3, cc(t > .97 ? .8 : .1)); v(B[0], B[1], B[2], B[0], .75 * r, B[2], cc(B[3])); v(A[0], A[1], A[2], A[0], .75 * r, A[2], cc(A[3]));
      }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); return g;
  }

  var BEAM_V = "attribute float aK;varying float vK;varying vec2 vQ;varying vec3 vW;varying vec3 vN2;varying vec3 vV;void main(){vK=aK;vQ=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 m=viewMatrix*w;vN2=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}";
  var BEAM_F = ["uniform float uT;uniform float uI;uniform float uG;uniform sampler2D tNoise;varying float vK;varying vec2 vQ;varying vec3 vW;varying vec3 vN2;varying vec3 vV;",
    "void main(){float z=vQ.y,a;if(vK<.5){float e=abs(dot(normalize(vN2),normalize(vV)));a=pow(e,2.)*.13*pow(1.-z,1.8);}else{float r=vQ.x;a=exp(-r*r*3.6)*(1.-r)*pow(1.-z,1.25)*uG;}",
    " float n=texture2D(tNoise,vW.xz*.045+vec2(uT*.03,vW.y*.06)).g;a*=.45+n*.75;a*=smoothstep(-.1,.7,vW.y-VG);gl_FragColor=vec4(vec3(1.,.80,.44)*a*uI,1.);}"].join("\n");
  var POST_F = [
    "varying vec2 vUv;uniform sampler2D tC;uniform sampler2D tD;uniform mat4 uInv;uniform mat4 uPrev;uniform vec2 uPx;uniform float uB;uniform vec4 uCar[4];uniform float uCarY[4];uniform float uT;",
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
    /* colour grade: soft highlights, blue shade, warm light, a little more colour, darker corners */
    " col*=vec3(.86,.87,.92);float y=lu(col);col=mix(col,col*col*(3.-2.*col),.42);col=mix(vec3(lu(col)),col,1.2);",
    " col+=mix(vec3(-.018,.0,.05),vec3(.02,.004,-.018),smoothstep(.18,.85,y));",
    " vec2 c=vUv-.5;col*=1.-dot(c,c)*.42;col+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;gl_FragColor=vec4(clamp(col,0.,1.),1.);}"].join("\n");

  function build(ctx) {
    var R = ctx.renderer, scene = ctx.scene, cam = ctx.camera, sun = ctx.sun, low = ctx.low, N = ctx.N, H = ctx.H, W = ctx.W, lake = ctx.lake, DS = ctx.DS;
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
    fs.material = keep(new THREE.ShaderMaterial({ uniforms: { uSun: { value: SUN } }, vertexShader: FSQ, fragmentShader: SKY, depthTest: false, depthWrite: false }));
    R.setRenderTarget(skyRT); R.render(fsScene, fsCam);
    var pm = new THREE.PMREMGenerator(R), env = keep(pm.fromEquirectangular(skyRT.texture)); pm.dispose(); R.setRenderTarget(oldRT);
    var dome = add(new THREE.SphereGeometry(1000, 32, 16), keep(new THREE.ShaderMaterial({ uniforms: { t: { value: skyRT.texture } }, side: THREE.BackSide, depthWrite: false,
      vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying vec3 d;uniform sampler2D t;void main(){vec3 n=normalize(d);vec3 c=texture2D(t,vec2(atan(n.z,n.x)*.15915494+.5,asin(clamp(n.y,-1.,1.))*.31830989+.5)).rgb;c=c/(1.+max(c-.8,0.)*.6);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.4545)),1.);}" })), { renderOrder: -10, frustumCulled: false });

    /* surfaces */
    var snow = keepS(snowSurface(low ? 256 : 512, an)), road = keepS(low ? roadSurface(512, 1024, an) : roadSurface(1024, 2048, an)), tread = keepS(treadSurface(an));

    /* occlusion painted from above: every tree darkens the snow around it */
    var S2 = ctx.size, x0 = ctx.mx - S2 / 2, z0 = ctx.mz - S2 / 2, aoC = document.createElement("canvas"); aoC.width = aoC.height = low ? 1024 : 2048;
    var ag = aoC.getContext("2d"), px = aoC.width / S2; ag.fillStyle = "#fff"; ag.fillRect(0, 0, aoC.width, aoC.width);
    var blob = document.createElement("canvas"); blob.width = blob.height = 64; (function () { var g = blob.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(0,0,0,.95)"); r.addColorStop(.45, "rgba(0,0,0,.55)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })();
    var AT = keep(new THREE.CanvasTexture(aoC));
    var U = { tAO: { value: AT }, tNoise: { value: snow.map }, uAOR: { value: new THREE.Vector3(x0, z0, S2) }, uSun: { value: SUN }, uHP: { value: new THREE.Vector3() }, uHD: { value: new THREE.Vector3(0, 0, 1) }, uHI: { value: 0 } };

    /* trees: thick forest near the road, thinner further away; in blocks, so only visible ones are drawn */
    var CELL = low ? 110 : 80, cells = {}, want = low ? 1150 : 2700, trees = 0, tries = 0;
    while (trees < want && tries++ < want * 6) {
      var x, z, lat = 0;
      if (trees < want * .8) { i = (Math.random() * N) | 0; lat = (W / 2 + 10.5 + Math.pow(Math.random(), 1.8) * 50) * (Math.random() < .5 ? 1 : -1); var p = ctx.posAt(i, lat); x = p[0]; z = p[1]; }
      else { x = ctx.mx + (Math.random() - .5) * S2 * .9; z = ctx.mz + (Math.random() - .5) * S2 * .9; }
      var d = ctx.roadDist(x, z); if (d < W / 2 + 10) continue;
      if (Math.hypot(x - lake.x, z - lake.z) < lake.r * 1.2 + 6 || ctx.blocked(x, z)) continue;
      var s = (.75 + Math.random() * .75) * (d > 40 ? 1.2 : 1), key = Math.floor(x / CELL) + "," + Math.floor(z / CELL);
      (cells[key] || (cells[key] = [])).push([x, ctx.terrH(x, z) - .25, z, s]); trees++;
      var ar = 3.4 * s * px; ag.drawImage(blob, (x - x0) * px - ar, (z - z0) * px - ar, ar * 2, ar * 2);
    }
    AT.needsUpdate = true;
    var gHi = keep(low ? firGeo(6, 6) : firGeo(8, 8)), gLo = keep(firGeo(4, 5)), firM = keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), blocks = [];
    var M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
    Object.keys(cells).forEach(function (key) {
      var L = cells[key], c = key.split(",").map(function (n) { return (+n + .5) * CELL; }), y0 = 1e9, y1 = -1e9; L.forEach(function (t) { y0 = Math.min(y0, t[1]); y1 = Math.max(y1, t[1] + 15); });
      var cy = (y0 + y1) / 2, share = function (g) { var n = new THREE.BufferGeometry(); for (var a in g.attributes) n.setAttribute(a, g.attributes[a]); n.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(CELL / 2 + 4, CELL / 2 + 4, (y1 - y0) / 2)); return keep(n); };
      var hi = new THREE.InstancedMesh(share(gHi), firM, L.length), lo = new THREE.InstancedMesh(share(gLo), firM, L.length);
      L.forEach(function (t, n) { M4.compose(V.set(t[0] - c[0], t[1] - cy, t[2] - c[1]), Q.setFromAxisAngle(Y, Math.random() * 6.28), S.set(t[3] * (.85 + Math.random() * .3), t[3] * 1.12, t[3])); var b = .82 + Math.random() * .22; C.setRGB(b, b, b); hi.setMatrixAt(n, M4); lo.setMatrixAt(n, M4); hi.setColorAt(n, C); lo.setColorAt(n, C); });
      [hi, lo].forEach(function (m) { m.position.set(c[0], cy, c[1]); m.castShadow = true; keep(m); G.add(m); }); lo.visible = false; blocks.push({ hi: hi, lo: lo, x: c[0], z: c[1] });
    });

    /* ground */
    (function () {
      var n = low ? 120 : 190, g = new THREE.PlaneGeometry(S2, S2, n, n); g.rotateX(-Math.PI / 2); var ps = g.attributes.position, uv = g.attributes.uv;
      for (var v = 0; v < ps.count; v++) { var x = ps.getX(v), z = ps.getZ(v), e = Math.max(Math.abs(x), Math.abs(z)) / (S2 / 2), y = ctx.terrH(x + ctx.mx, z + ctx.mz); if (e > .94) y -= (e - .94) * 500; ps.setY(v, y); uv.setXY(v, x / 11, z / 11); }
      g.computeVertexNormals(); add(g, keep(snowMat(U, snow)), { receiveShadow: true }).position.set(ctx.mx, 0, ctx.mz);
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
    var deepM = keep(snowMat(U, snow, { transparent: true, vertexColors: true, depthWrite: false }));
    ctx.zones.forEach(function (r) { add(strip([[-W / 2, .05], [-W / 4, .05], [0, .05], [W / 4, .05], [W / 2, .05]], r[0], r[1], 2, function (p, i) { return [p[0] / 11, i * DS / 11]; }, null, function (p, i) { return [1, 1, 1, .8 * ss(0, 14, Math.min(i - r[0], r[1] - i))]; }), deepM, { receiveShadow: true, renderOrder: 1 }); });

    /* kerbs dusted with snow, then a ploughed bank instead of the plain barrier */
    var kerbM = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, envMapIntensity: .7 })), k1 = new THREE.Color(ctx.kerb[0]), k2 = new THREE.Color(ctx.kerb[1]);
    [1, -1].forEach(function (s) {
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
    (function () {
      var g = keep(new THREE.CylinderGeometry(.07, .07, 1.5, 6)), L = []; g.translate(0, .75, 0); for (i = 0; i < N; i += 12) [1, -1].forEach(function (s) { L.push([i, s]); });
      var pm = keep(new THREE.InstancedMesh(g, keep(new THREE.MeshStandardMaterial({ roughness: .5 })), L.length)); pm.frustumCulled = false;
      L.forEach(function (l, n) { var p = ctx.posAt(l[0], l[1] * (W / 2 + 2.3)); M4.makeTranslation(p[0], H[l[0]] + .35 - (onLake(l[0]) ? .3 : 0), p[1]); pm.setMatrixAt(n, M4); pm.setColorAt(n, C.setHex((l[0] / 12) % 2 ? 0xE5482F : 0x2B78C2)); }); G.add(pm);
    })();

    /* mountains around the map */
    (function () {
      var A = low ? 340 : 460, B = low ? 24 : 32, P = [], CO = [], I = [], hz = new THREE.Color(FOG).convertSRGBToLinear(), r0 = ctx.R * 1.42, r1 = Math.min(ctx.R * 2.05, 860), a, b;
      var hgt = [], rid = function (x, y) { var s = 0, am = .55, f = 1; for (var o = 0; o < 5; o++) { var n = 1 - Math.abs(vn(x * f + 31 * o, y * f + 7, 256, 256) * 2 - 1); s += am * n * n; am *= .5; f *= 2; } return s; };
      for (b = 0; b <= B; b++) for (a = 0; a <= A; a++) {
        var t = b / B, an2 = (a % A) / A * 6.2832, r = r0 + (r1 - r0) * t, x = Math.cos(an2) * r, z = Math.sin(an2) * r, h = (Math.pow(rid(x / 230 + 40, z / 230 + 40), 1.5) * 200 + (vn(x / 14 + 9, z / 14 + 9, 256, 256) - .5) * 9) * ss(0, .62, t) * (1 - ss(.8, 1, t) * .6) - 26; hgt.push(h); P.push(x + ctx.mx, h, z + ctx.mz);
      }
      for (b = 0; b <= B; b++) for (a = 0; a <= A; a++) {
        var o = b * (A + 1) + a, up = b < B ? hgt[o + A + 1] - hgt[o] : 0, sd = a < A ? hgt[o + 1] - hgt[o] : 0, sl = Math.hypot(up / ((r1 - r0) / B), sd / (6.2832 * r1 / A)), rock = ss(1.25, 1.75, sl + (vn(a * .9, b * .9, 256, 256) - .5) * 1.5), hzk = .34 + .3 * ss(40, -20, hgt[o]);
        [[.88, .13], [.9, .13], [.97, .17]].forEach(function (c, n) { var v = c[0] + (c[1] - c[0]) * rock, f = [hz.r, hz.g, hz.b][n]; CO.push(v + (f - v) * hzk); });
        if (a < A && b < B) I.push(o, o + 1, o + A + 1, o + 1, o + A + 2, o + A + 1);
      }
      var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(CO, 3)); g.setIndex(I); g.computeVertexNormals();
      add(g, keep(new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })), { frustumCulled: false });
      add(new THREE.CircleGeometry(1100, 40).rotateX(-Math.PI / 2), keep(new THREE.MeshLambertMaterial({ color: 0xE6EAF4 }))).position.set(ctx.mx, -34, ctx.mz);
    })();

    /* the frozen lake: ice with cracks, and a mirror picture drawn from under the surface */
    var mir = keep(new THREE.WebGLRenderTarget(4, 4, { encoding: THREE.sRGBEncoding, generateMipmaps: false })), mCam = new THREE.PerspectiveCamera(), RM = new THREE.Matrix4(), ice = keepS(iceSurface(low ? 256 : 512, an)), LY = lake.y - .03;
    var IU = { tMir: { value: mir.texture }, uRM: { value: RM }, uMir: { value: 0 } }, iceM = keep(new THREE.MeshStandardMaterial({ map: ice.map, normalMap: ice.normalMap, normalScale: new THREE.Vector2(.5, .5), roughnessMap: ice.roughnessMap, roughness: 1, metalness: 0 }));
    iceM.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, IU);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform mat4 uRM;varying vec4 vR;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvR=uRM*modelMatrix*vec4(position,1.);");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D tMir;uniform float uMir;varying vec4 vR;").replace("gl_FragColor = vec4( outgoingLight, diffuseColor.a );", [
        "vec3 iV=normalize(vViewPosition);vec3 iU=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec2 mu=vR.xy/vR.w+(normal-iU).xy*.05;",
        "vec3 mc=texture2D(tMir,mu).rgb;mc=mc*mc*(mc*.305+.695);float fr=.34+.62*pow(1.-max(dot(iV,iU),0.),3.);",
        "outgoingLight=mix(outgoingLight,mc,uMir*fr*(1.-smoothstep(.1,.5,roughnessFactor)*.8));gl_FragColor=vec4(outgoingLight,diffuseColor.a);"].join("\n"));
    };
    var lakeM = (function () {
      var P = [lake.x, LY, lake.z], UV = [lake.x / 16, lake.z / 16], I = [], n = 96; for (k = 0; k < n; k++) { var a = k / n * 6.2832, r = ctx.lakeR(a) + 7, x = lake.x + Math.cos(a) * r, z = lake.z + Math.sin(a) * r; P.push(x, LY, z); UV.push(x / 16, z / 16); I.push(0, 1 + (k + 1) % n, 1 + k); }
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
    var trail = new THREE.Mesh(tg, keep(new THREE.MeshStandardMaterial({ map: tread.map, normalMap: tread.normalMap, normalScale: new THREE.Vector2(1.2, 1.2), roughness: .7, transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: .7 }))); trail.frustumCulled = false; trail.receiveShadow = true; trail.renderOrder = 2; G.add(trail);
    function track(c) {
      var fx = Math.sin(c.h), fz = Math.cos(c.h), bx = c.x - fx * 1.15, bz = c.z - fz * 1.15, t = c.wTrk, y = (c.gy || 0) + .05, d = t ? Math.hypot(bx - t.x, bz - t.z) : 0;
      if (t && d < .7) return; if (onIce(c) || c.spin > 0) { c.wTrk = null; return; }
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
    var ptU = { uH: { value: 500 } }, pts = new THREE.Points(pg, keep(new THREE.ShaderMaterial({ uniforms: ptU, transparent: true, depthWrite: false,
      vertexShader: "attribute vec4 aS;uniform float uH;varying vec3 vS;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float z=-m.z;vS=vec3(aS.y*smoothstep(.8,3.2,z),aS.z,aS.w);gl_PointSize=min(aS.x*uH*projectionMatrix[1][1]*.5/max(z,.1),uH*.4);gl_Position=projectionMatrix*m;}",
      fragmentShader: "varying vec3 vS;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.||vS.x<.004)discard;float a=vS.y>.5?smoothstep(1.,.35,r):exp(-r*2.6)*(1.-r);float l=clamp(.62-p.y*.3+vS.z*.12,0.,1.);gl_FragColor=vec4(mix(vec3(.62,.66,.86),vec3(1.,.96,.94),l),a*vS.x);}" }))); pts.frustumCulled = false; pts.renderOrder = 4; G.add(pts);
    function spit(x, y, z, vx, vy, vz, size, life, chunk) { var i = pn; pn = (pn + 1) % PN; pP[i * 3] = x; pP[i * 3 + 1] = y; pP[i * 3 + 2] = z; pv.set([vx, vy, vz, 0, life, size, chunk], i * 7); pA[i * 4 + 2] = chunk; pA[i * 4 + 3] = Math.random(); }
    function spray(c, me, dt) {
      var v = Math.abs(c.v); if (v < 5) return; var f = clamp(v / 38, 0, 1.3), slip = Math.min(1, Math.abs(c.steer) + (c.brk ? .8 : 0) + (c.dirt ? .7 : 0) + (c.boost > 0 ? .6 : 0)), ic = onIce(c) ? .3 : 1, fx = Math.sin(c.h), fz = Math.cos(c.h), y = (c.gy || 0) + .12;
      var rate = (me ? 130 : 60) * (low ? .5 : 1) * (q ? .6 : 1) * f * ic * (.45 + slip);
      for (var w = 0; w < 4; w++) {
        var n = rate * dt * (w < 2 ? 1 : .4), l = w % 2 ? .62 : -.62, b = w < 2 ? -1.3 : 1.15; n = Math.floor(n + Math.random());
        while (n-- > 0) { var ch = Math.random() < .45 ? 1 : 0, sd = l * (1 + slip * 2.4) + (Math.random() - .5) * 1.6 + c.steer * 1.6, bk = v * (.9 - Math.random() * .4), up = ch ? 1.6 + Math.random() * 3.2 * f : .5 + Math.random() * 1.1;
          spit(c.x + fx * b + fz * l, y, c.z + fz * b - fx * l, fx * bk + fz * sd, up, fz * bk - fx * sd, ch ? .05 + Math.random() * .08 : .75 + Math.random() * .7, ch ? .5 + Math.random() * .4 : .55 + Math.random() * .5, ch); }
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
    G.add(beamG);

    /* last pass: motion blur, smooth edges, colour grade */
    var post = null; if (gl2) {
      var rt = keep(new THREE.WebGLRenderTarget(4, 4, { encoding: THREE.sRGBEncoding, generateMipmaps: false })); rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
      var pU = { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, uInv: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() }, uB: { value: 0 }, uT: { value: 0 }, uCar: { value: [0, 1, 2, 3].map(function () { return new THREE.Vector4(1e6, 1e6, 0, 1); }) }, uCarY: { value: [0, 0, 0, 0] } };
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
        T += dt; last = Math.max(dt, .004); dome.position.copy(cam.position); cam.getWorldDirection(cd);
        for (i = 0; i < blocks.length; i++) { var b = blocks[i], far2 = Math.hypot(b.x - cam.position.x, b.z - cam.position.z), far = far2 > (low || q ? 105 : 130); b.hi.visible = !far; b.lo.visible = far && far2 < FAR; }
        /* shadows are drawn ahead of the camera, and move in whole shadow pixels so they do not shimmer */
        var me = o.me; calm = me && me.spin > 0 ? .2 : Math.min(1, calm + dt); st.copy(me ? v1.set(me.x, me.gy || 0, me.z) : cam.position); st.addScaledVector(v2.set(cd.x, 0, cd.z).normalize(), SR * .55);
        var tx = SR * 2 / sun.shadow.mapSize.x, a = Math.round(st.dot(sx) / tx) * tx, c = Math.round(st.dot(sy) / tx) * tx, e = st.dot(SUN); st.set(0, 0, 0).addScaledVector(sx, a).addScaledVector(sy, c).addScaledVector(SUN, e); sun.target.position.copy(st); sun.position.copy(st).addScaledVector(SUN, 130);
        U.uHI.value = 0; var L = o.cars.map(function (c) { return [Math.hypot(c.x - cam.position.x, c.z - cam.position.z), c]; }).sort(function (a, b) { return a[0] - b[0]; });
        shades.forEach(function (s, n) { var l = L[n]; s.visible = !!l && l[0] < 120; if (!s.visible) return; var c = l[1]; s.position.set(c.x, (c.gy || 0) + .05, c.z); s.rotation.set(c.g.rotation.x, c.h, 0); });
        beams.forEach(function (m, n) { var l = L[n]; m.visible = !!l && l[0] < 190; if (!m.visible) return; var c = l[1], u = m.material.uniforms; m.position.set(c.x + Math.sin(c.h) * 1.85, (c.gy || 0) + .62, c.z + Math.cos(c.h) * 1.85); m.rotation.set(c.g.rotation.x - .02, c.h, 0); u.uT.value = T; u.uY.value = c.gy || 0; u.uI.value = c === me ? 1.5 : 2.2; });
        if (me) { U.uHI.value = .8; U.uHD.value.set(Math.sin(me.h), -.075 - Math.tan(me.g.rotation.x), Math.cos(me.h)).normalize(); U.uHP.value.set(me.x + Math.sin(me.h) * 1.7, (me.gy || 0) + .75, me.z + Math.cos(me.h) * 1.7); }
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
  window.KKQish = { build: build, SUN: SUN, FOG: FOG };
})();
