/* Kodify Kids: shared 3D cars (from Bilim shahri). Use: KKCars.init(renderer); const g=KKCars.buildCar("coupe",0xC62828,{}); */
window.KKCars=(function(){
const pick=a=>a[Math.floor(Math.random()*a.length)];
let R=null;
const L=c=>new THREE.MeshLambertMaterial({color:c});
const VCM=new THREE.MeshLambertMaterial({vertexColors:true});
const PRIM={},_bm=new THREE.Matrix4(),_bq=new THREE.Quaternion(),_bs=new THREE.Vector3(),_bp=new THREE.Vector3(),_bv=new THREE.Vector3(),_bn=new THREE.Vector3(),_be=new THREE.Euler(),_bc=new THREE.Color(),_b3=new THREE.Matrix3();
const NI=g=>g.index?g.toNonIndexed():g;
const prim=(k,f)=>PRIM[k]||(PRIM[k]=NI(f()));
const GB=()=>prim("b",()=>new THREE.BoxGeometry(1,1,1));
const GC=(s,t)=>prim("c"+(s||12)+"_"+(t==null?1:t),()=>new THREE.CylinderGeometry(t==null?1:t,1,1,s||12));
const GK=s=>prim("k"+(s||8),()=>new THREE.ConeGeometry(1,1,s||8));
const GS=d=>prim("s"+(d||0),()=>new THREE.IcosahedronGeometry(1,d||0));
class Bake{constructor(){this.p=[];this.n=[];this.c=[]}
 add(geo,x,y,z,sx,sy,sz,col,ry,rx,rz){_be.set(rx||0,ry||0,rz||0,"YXZ");_bq.setFromEuler(_be);_bm.compose(_bp.set(x,y,z),_bq,_bs.set(sx,sy,sz));_b3.getNormalMatrix(_bm);_bc.set(col);
  const P=geo.attributes.position.array,N=geo.attributes.normal.array;
  for(let i=0;i<P.length;i+=3){_bv.set(P[i],P[i+1],P[i+2]).applyMatrix4(_bm);this.p.push(_bv.x,_bv.y,_bv.z);_bn.set(N[i],N[i+1],N[i+2]).applyMatrix3(_b3).normalize();this.n.push(_bn.x,_bn.y,_bn.z);this.c.push(_bc.r,_bc.g,_bc.b)}return this}
 box(w,h,d,x,y,z,col,ry,rx,rz){return this.add(GB(),x,y,z,w,h,d,col,ry,rx,rz)}
 cyl(r,h,x,y,z,col,seg,top,ry,rx,rz){return this.add(GC(seg,top),x,y,z,r,h,r,col,ry,rx,rz)}
 cone(r,h,x,y,z,col,seg,ry){return this.add(GK(seg),x,y,z,r,h,r,col,ry)}
 ball(r,x,y,z,col,d,sy,sx){return this.add(GS(d),x,y,z,r*(sx||1),r*(sy||1),r,col)}
 geo(){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(this.p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(this.n,3));g.setAttribute("color",new THREE.Float32BufferAttribute(this.c,3));g.computeBoundingSphere();return g}
 mesh(mat){return new THREE.Mesh(this.geo(),mat||VCM)}
 empty(){return!this.p.length}}
const shade=(c,k)=>{_bc.set(c);return new THREE.Color(_bc.r*k,_bc.g*k,_bc.b*k).getHex()};
function tex(c){const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
/* =================== cars: eight body styles, shiny paint, real wheels, lights, plates, a cabin inside =================== */
/* gh: window line from the front base to the rear base; ri: which gh points the roof runs between */
const CAR3={
 sedan:{L:3.6,W:1.62,wz:1.17,wr:.33,tr:.69,belt:.93,clr:.2,speed:19,head:"slim",grille:"bars",
  top:[[1.8,.54],[1.79,.66],[1.74,.74],[1.5,.8],[1.1,.86],[.82,.925],[-1.1,.95],[-1.5,.96],[-1.72,.92],[-1.79,.82],[-1.8,.54]],
  gh:[[.82,.93],[.22,1.29],[.06,1.36],[-.5,1.36],[-.68,1.3],[-1.12,.95]],ri:[2,3],door:[.7,-.22],rdoor:[-.26,-1.0],seatZ:-.1,rseatZ:-.84,drvX:.37,eyeZ:-.27,eye:1.17},
 hatch:{L:3.0,W:1.5,wz:.96,wr:.29,tr:.63,belt:.9,clr:.2,speed:16,head:"square",grille:"smile",
  top:[[1.5,.52],[1.49,.66],[1.42,.75],[1.0,.83],[.72,.89],[-1.2,.92],[-1.43,.92],[-1.5,.84],[-1.5,.52]],
  gh:[[.72,.9],[.16,1.32],[0,1.4],[-1.02,1.4],[-1.24,1.32],[-1.43,.93]],ri:[2,3],door:[.6,-.25],rdoor:[-.28,-.95],seatZ:-.14,rseatZ:-.8,drvX:.34,eyeZ:-.3,eye:1.19},
 suv:{L:3.8,W:1.72,wz:1.25,wr:.4,tr:.74,belt:1.08,clr:.3,speed:18,head:"slim",grille:"big",rails:1,clad:1,
  top:[[1.9,.62],[1.89,.82],[1.8,.92],[1.4,.99],[.9,1.05],[-1.6,1.1],[-1.86,1.08],[-1.9,.95],[-1.9,.62]],
  gh:[[.9,1.07],[.32,1.55],[.14,1.62],[-1.48,1.62],[-1.68,1.55],[-1.86,1.11]],ri:[2,3],door:[.78,-.2],rdoor:[-.24,-1.05],seatZ:-.06,rseatZ:-.86,drvX:.4,eyeZ:-.24,eye:1.42},
 coupe:{L:3.7,W:1.68,wz:1.2,wr:.35,tr:.72,belt:.86,clr:.15,speed:24,head:"slim",grille:"intake",spoiler:1,
  top:[[1.85,.46],[1.84,.58],[1.74,.67],[1.2,.77],[.55,.85],[-1.3,.9],[-1.66,.92],[-1.83,.85],[-1.85,.5]],
  gh:[[.55,.86],[-.04,1.14],[-.2,1.2],[-.62,1.2],[-.86,1.12],[-1.36,.9]],ri:[2,3],door:[.45,-.62],rdoor:null,seatZ:-.34,rseatZ:null,drvX:.38,eyeZ:-.52,eye:1.08,hs:.86},
 pickup:{L:4.0,W:1.74,wz:1.36,wr:.39,tr:.75,belt:1.06,clr:.3,speed:17,head:"square",grille:"big",bed:1,
  top:[[2.0,.62],[1.99,.84],[1.9,.93],[1.45,.99],[1.0,1.04],[-1.98,1.06],[-2.0,.62]],
  gh:[[1.0,1.05],[.46,1.5],[.3,1.57],[-.34,1.57],[-.42,1.5],[-.46,1.06]],ri:[2,3],door:[.9,-.36],rdoor:null,seatZ:-.02,rseatZ:null,drvX:.4,eyeZ:-.2,eye:1.42},
 retro:{L:3.5,W:1.56,wz:1.12,wr:.31,tr:.66,belt:.9,clr:.2,speed:15,head:"round",grille:"retro",chrome:1,
  top:[[1.75,.5],[1.75,.82],[1.7,.85],[.78,.88],[-1.1,.9],[-1.7,.88],[-1.75,.84],[-1.75,.5]],
  gh:[[.78,.9],[.4,1.34],[.32,1.38],[-.62,1.38],[-.7,1.34],[-1.05,.92]],ri:[2,3],door:[.66,-.22],rdoor:[-.26,-.98],seatZ:-.1,rseatZ:-.8,drvX:.36,eyeZ:-.27,eye:1.17},
 van:{L:3.3,W:1.5,wz:1.06,wr:.31,tr:.64,belt:1.0,clr:.2,speed:15,head:"square",grille:"smile",
  top:[[1.65,.5],[1.645,.72],[1.6,.84],[1.42,.95],[1.18,1.0],[-1.6,1.0],[-1.64,.92],[-1.65,.5]],
  gh:[[1.18,1.0],[.86,1.74],[.74,1.84],[-1.5,1.86],[-1.6,1.8],[-1.63,1.0]],ri:[2,3],door:[1.08,.3],rdoor:[.18,-.85],seatZ:.3,rseatZ:-.6,drvX:.34,eyeZ:.14,eye:1.52}};
const STYLE_OF={sedan:"sedan",taxi:"sedan",police:"sedan",hatch:"hatch",suv:"suv",coupe:"coupe",pickup:"pickup",retro:"retro",van:"van",amb:"van"};
const CARPAINT=[0xF4F6F8,0xB8C2CC,0x6B737C,0x1B1E23,0xC62828,0x1E4FA8,0x4FA3E0,0x2E7D4F,0xF2C230,0xE8732C,0x6A3FB5,0xD8C7A1,0x7ED3B2,0x7B1E2B,0x1F8A8A,0xE85D8F];
const CAR_STYLES=["sedan","hatch","suv","coupe","pickup","retro","van","sedan","hatch","suv"];
for(const k in CAR3){const S=CAR3[k];S.key=k;const pts=S.top.map(p=>new THREE.Vector2(p[0],p[1])),tab=new THREE.SplineCurve(pts).getPoints(120).map(v=>[v.x,v.y]);let m=1e9;S.tab=tab.map(p=>{m=Math.min(m,p[0]);return[Math.max(Math.min(m,S.L/2),-S.L/2),p[1]]})}
/* paint that reflects a soft sky */
let ENVT=null;
function envTex(){if(ENVT)return ENVT;const c=document.createElement("canvas");c.width=256;c.height=128;const g=c.getContext("2d"),gr=g.createLinearGradient(0,0,0,128);
 gr.addColorStop(0,"#5EA9F0");gr.addColorStop(.45,"#D7ECFF");gr.addColorStop(.5,"#FFFFFF");gr.addColorStop(.55,"#9DA6A0");gr.addColorStop(1,"#4C5A48");g.fillStyle=gr;g.fillRect(0,0,256,128);
 g.fillStyle="rgba(255,255,255,.9)";[[40,30],[120,22],[200,36]].forEach(([x,y])=>{g.beginPath();g.ellipse(x,y,26,8,0,0,7);g.fill()});
 const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.encoding=THREE.sRGBEncoding;
 try{const pm=new THREE.PMREMGenerator(R);ENVT=pm.fromEquirectangular(t).texture;pm.dispose()}catch(e){ENVT=t}return ENVT}
let PAINT=null,TINT=null,TIN2=null;const TINTIN=()=>TIN2||(TIN2=new THREE.MeshStandardMaterial({color:0x6E8796,metalness:.2,roughness:.1,transparent:true,opacity:.16,envMap:envTex(),envMapIntensity:.25,depthWrite:false,side:THREE.DoubleSide}));
function carMats(){if(PAINT)return;const env=envTex();
 PAINT=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.38,roughness:.3,envMap:env,envMapIntensity:1.1});
 TINT=new THREE.MeshStandardMaterial({color:0x22313B,metalness:.6,roughness:.06,transparent:true,opacity:.5,envMap:env,envMapIntensity:1.3,depthWrite:false,side:THREE.DoubleSide})}
const CHROME=0xE3E9EF,BLACK=0x16191D,TRIM=0x24282E;
const lerpTop=(S,z)=>{const T=S.tab;if(z>=T[0][0])return T[0][1];for(let i=0;i<T.length-1;i++){const a=T[i],b=T[i+1];if(z<=a[0]&&z>=b[0]){const k=a[0]===b[0]?0:(a[0]-z)/(a[0]-b[0]);return a[1]+(b[1]-a[1])*k}}return T[T.length-1][1]};
function botY(S,z){let y=S.clr;const e=Math.abs(z)-(S.L/2-.22);if(e>0)y+=e*1.15;for(const w of[S.wz,-S.wz]){const d=Math.abs(z-w),ar=S.wr+.075;if(d<ar)y=Math.max(y,S.wr+Math.sqrt(ar*ar-d*d))}return y}
function slice(S,z0,z1,w,bev){return prim("c3_"+S.key+"_"+z0.toFixed(3)+"_"+z1.toFixed(3)+"_"+w,()=>{const sh=new THREE.Shape(),st=.07;let first=true;const mv=(z,y)=>{if(first){sh.moveTo(z,y);first=false}else sh.lineTo(z,y)};
 for(let z=z1;z>z0-1e-6;z-=st)mv(Math.max(z,z0),lerpTop(S,Math.max(z,z0)));mv(z0,lerpTop(S,z0));
 for(let z=z0;z<z1+1e-6;z+=st)mv(Math.min(z,z1),botY(S,Math.min(z,z1)));mv(z1,botY(S,z1));sh.closePath();
 const g=new THREE.ExtrudeGeometry(sh,{depth:w,bevelEnabled:!!bev,bevelSize:bev||0,bevelThickness:bev||0,bevelSegments:1,curveSegments:1});g.translate(0,0,-w/2);g.rotateY(-Math.PI/2);return g})}
function polyGeo(key,pts,w,bev){return prim(key,()=>{const sh=new THREE.Shape();sh.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)sh.lineTo(pts[i][0],pts[i][1]);sh.closePath();
 const g=new THREE.ExtrudeGeometry(sh,{depth:w,bevelEnabled:!!bev,bevelSize:bev||0,bevelThickness:bev||0,bevelSegments:2,curveSegments:1});g.translate(0,0,-w/2);g.rotateY(-Math.PI/2);return g})}
/* window panes: windscreen and rear strips plus the two side windows; no faces inside the cabin */
function paneGeo(S,gw){return prim("panes"+S.key,()=>{const p=[],x=gw/2,gh=S.gh,[i0,i1]=S.ri,P=(sx,v)=>[sx*x,v[1],v[0]],q=(a,b,c,d)=>p.push(...a,...b,...c,...a,...c,...d);
 for(let i=0;i<gh.length-1;i++){if(i>=i0&&i<i1)continue;q(P(-1,gh[i]),P(1,gh[i]),P(1,gh[i+1]),P(-1,gh[i+1]))}
 [-1,1].forEach(sx=>{for(let i=1;i<gh.length-1;i++)p.push(...P(sx,gh[0]),...P(sx,gh[i]),...P(sx,gh[i+1]))});
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return g})}
/* stickers: number plates, TAXI, ambulance and police writing */
let ATLAS=null;const PLATES=12;
function atlas(){if(ATLAS)return ATLAS;const c=document.createElement("canvas");c.width=512;c.height=512;const g=c.getContext("2d");g.textBaseline="middle";g.textAlign="center";
 const L="ABEKMHOPTXYZ";for(let i=0;i<PLATES;i++){const x=(i%2)*256,y=Math.floor(i/2)*56;g.fillStyle="#fff";g.fillRect(x,y,256,56);g.strokeStyle="#111";g.lineWidth=4;g.strokeRect(x+2,y+2,252,52);g.fillStyle="#111";g.fillRect(x+56,y+6,3,44);
  g.font="800 34px 'Nunito',Arial,sans-serif";g.fillText(["01","10","20","30","40","50","60","70","75","80","90","95"][i],x+30,y+30);
  g.fillText(`${L[i%12]} ${100+((i*137)%900)} ${L[(i*5+3)%12]}${L[(i*7+1)%12]}`,x+148,y+30);
  [["#1EB5E9",0],["#fff",1],["#1EB53A",2]].forEach(([c0,k])=>{g.fillStyle=c0;g.fillRect(x+220,y+10+k*7,26,7)});g.strokeStyle="#bbb";g.lineWidth=1;g.strokeRect(x+220,y+10,26,21);g.fillStyle="#1565C0";g.font="800 13px Arial";g.fillText("UZ",x+233,y+42)}
 g.fillStyle="#FFC531";g.fillRect(0,340,256,56);g.fillStyle="#111";g.font="900 40px Arial";g.fillText("TAXI",128,366);
 for(let i=0;i<16;i++)for(let j=0;j<2;j++){g.fillStyle=(i+j)%2?"#111":"#fff";g.fillRect(256+i*16,340+j*16,16,16)}
 g.fillStyle="#fff";g.fillRect(0,400,512,56);g.fillStyle="#D32F2F";g.font="900 38px Arial";g.fillText("TEZ YORDAM 103",256,430);
 g.fillStyle="#fff";g.fillRect(0,460,512,52);g.fillStyle="#1E4FA8";g.font="900 38px Arial";g.fillText("POLITSIYA",256,488);
 const t=tex(c);ATLAS=new THREE.MeshLambertMaterial({map:t,transparent:true});return ATLAS}
const AT={plate:i=>[(i%2)*.5,Math.floor(i/2)*56/512,(i%2)*.5+.5,(Math.floor(i/2)*56+56)/512],taxi:[0,340/512,.5,396/512],check:[.5,340/512,1,372/512],amb:[0,400/512,1,456/512],pol:[0,460/512,1,512/512]};
class Decal{constructor(){this.p=[];this.n=[];this.u=[]}
 quad(w,h,x,y,z,ry,r){const c=Math.cos(ry),s=Math.sin(ry),hw=w/2,hh=h/2,P=(lx,ly)=>[x+lx*c,y+ly,z-lx*s],bl=P(-hw,-hh),br=P(hw,-hh),tr=P(hw,hh),tl=P(-hw,hh),U=[[r[0],1-r[3]],[r[2],1-r[3]],[r[2],1-r[1]],[r[0],1-r[1]]];
  [[bl,0],[br,1],[tr,2],[bl,0],[tr,2],[tl,3]].forEach(([v,i])=>{this.p.push(...v);this.n.push(s,0,c);this.u.push(...U[i])});return this}
 mesh(){const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(this.p,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(this.n,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(this.u,2));g.computeBoundingSphere();return new THREE.Mesh(g,atlas())}}
/* wheels: tyre in M (matte), rim in B (shiny). style: spokes count or "steel" */
const RIMS=[{n:5,c:0xC9D1DA},{n:6,c:0x2B2F35},{n:10,c:0xD8DEE5},{n:5,c:0xB8A06A},{n:7,c:0xE9EDF1},{steel:1,c:0x9AA2AA}];
function wheelParts(B,M,x,y,z,wr,side,rim,lo){const fx=x+side*wr*.2,C=n=>GC(lo?Math.max(8,n>>1):n);
 M.add(lo?NI(prim("tyreLo",()=>new THREE.TorusGeometry(1,.25,5,14))):NI(prim("tyre2",()=>new THREE.TorusGeometry(1,.25,10,28))),x,y,z,wr*.8,wr*.8,wr*1.2,0x1C1D20,Math.PI/2);
 M.add(C(20),x,y,z,wr*.62,wr*.5,wr*.62,0x26282C,0,0,Math.PI/2);M.add(C(16),x+side*wr*.06,y,z,wr*.44,.02,wr*.44,0x6B7077,0,0,Math.PI/2);
 if(rim.steel){B.add(C(20),fx,y,z,wr*.58,.03,wr*.58,rim.c,0,0,Math.PI/2);B.add(C(20),fx+side*.02,y,z,wr*.4,.02,wr*.4,shade(rim.c,1.15),0,0,Math.PI/2);for(let k=0;k<4;k++){const a=k*Math.PI/2+.4;B.ball(.018,fx+side*.035,y+Math.cos(a)*wr*.28,z+Math.sin(a)*wr*.28,0x5B6168)}return}
 M.add(C(20),fx,y,z,wr*.6,.02,wr*.6,0x30343A,0,0,Math.PI/2);B.add(C(24),fx+side*.006,y,z,wr*.6,.01,wr*.6,rim.c,0,0,Math.PI/2);M.add(C(20),fx+side*.012,y,z,wr*.5,.008,wr*.5,0x30343A,0,0,Math.PI/2);
 const n=lo?Math.min(rim.n,5):rim.n,th=n>=10?.028:n>=7?.045:.07;for(let k=0;k<n;k++){const a=k*Math.PI*2/n;B.box(.02,wr*.47,th,fx+side*.018,y+Math.cos(a)*wr*.27,z+Math.sin(a)*wr*.27,rim.c,0,a)}
 B.add(C(12),fx+side*.03,y,z,wr*.13,.03,wr*.13,shade(rim.c,.8),0,0,Math.PI/2)}
const WHEEL3={};
function wheelGeo(S,side,ri){const k=S.key+side+ri;if(WHEEL3[k])return WHEEL3[k];const B=new Bake(),M=new Bake();wheelParts(B,M,0,0,0,S.wr,side,RIMS[ri]);return WHEEL3[k]={b:B.geo(),m:M.geo()}}
/* gauges and the screen for the car you drive */
let GAUGET=null,SCREENT=null;
function gaugeTex(){if(GAUGET)return GAUGET;const c=document.createElement("canvas");c.width=256;c.height=128;const g=c.getContext("2d");g.fillStyle="#0E1116";g.fillRect(0,0,256,128);
 [[64,"km/h",12],[192,"x1000",8]].forEach(([cx,lab,n])=>{g.strokeStyle="#2E3440";g.lineWidth=6;g.beginPath();g.arc(cx,64,54,0,7);g.stroke();
  for(let i=0;i<=n;i++){const a=Math.PI*.75+i/n*Math.PI*1.5;g.strokeStyle=i>n*.8&&n===8?"#FF5252":"#E8ECF2";g.lineWidth=i%2?1.5:3;g.beginPath();g.moveTo(cx+Math.cos(a)*48,64+Math.sin(a)*48);g.lineTo(cx+Math.cos(a)*(i%2?42:38),64+Math.sin(a)*(i%2?42:38));g.stroke();
   if(i%2===0){g.fillStyle="#E8ECF2";g.font="bold 11px Arial";g.textAlign="center";g.textBaseline="middle";g.fillText(n===12?i*10:i,cx+Math.cos(a)*29,64+Math.sin(a)*29)}}
  g.fillStyle="#7FD3FF";g.font="bold 10px Arial";g.fillText(lab,cx,96)});return GAUGET=tex(c)}
function screenTex(){if(SCREENT)return SCREENT;const c=document.createElement("canvas");c.width=256;c.height=144;const g=c.getContext("2d");g.fillStyle="#BFE3B4";g.fillRect(0,0,256,144);
 g.fillStyle="#9ED69A";g.fillRect(150,10,90,60);g.fillStyle="#7FC3F0";g.beginPath();g.ellipse(60,110,40,20,0,0,7);g.fill();g.strokeStyle="#fff";g.lineWidth=12;g.beginPath();g.moveTo(0,72);g.lineTo(256,72);g.moveTo(128,0);g.lineTo(128,144);g.stroke();
 g.strokeStyle="#5A2DFF";g.lineWidth=5;g.beginPath();g.moveTo(128,140);g.lineTo(128,72);g.lineTo(220,72);g.stroke();g.fillStyle="#5A2DFF";g.beginPath();g.moveTo(128,96);g.lineTo(118,116);g.lineTo(138,116);g.fill();
 g.fillStyle="rgba(14,17,22,.82)";g.fillRect(0,0,256,26);g.fillStyle="#fff";g.font="bold 14px Arial";g.textBaseline="middle";g.fillText("Kodify FM  ♪  Bilim shahri",8,13);return SCREENT=tex(c)}

/* build a car. kind: a style or taxi/police/amb. o.ride: the car you sit in. o.door: an opening driver's door */
function buildCar(kind,col,o){o=o||{};carMats();const S=CAR3[STYLE_OF[kind]||"sedan"],L2=S.L/2,W2=S.W/2,g=new THREE.Group(),B=new Bake(),M=new Bake(),D=new Decal();
 const gh=S.gh,gf=gh[0][0],gr=gh[gh.length-1][0],belt=S.belt,amb=kind==="amb",taxi=kind==="taxi",pol=kind==="police",rf=gh[S.ri[0]],rb=gh[S.ri[1]],gw=S.W-.16;
 const rim=RIMS[o.rim!=null?o.rim:S.key==="retro"||S.key==="van"?5:(Math.random()*5)|0],twoTone=(S.key==="hatch"||S.key==="suv")&&(o.two!=null?o.two:Math.random()<.4)&&col!==BLACK,roofC=twoTone?0x1B1E23:col,trimC=S.chrome?CHROME:BLACK;
 /* body: front, rear, two sides, floor; the cabin stays open inside */
 B.add(slice(S,gf-.02,L2,S.W,.03),0,0,0,1,1,1,col);
 if(S.bed){[-1,1].forEach(sx=>B.add(slice(S,-L2,gr+.02,.07,.01),sx*(W2-.035),0,0,1,1,1,col));B.box(S.W-.12,.05,L2+gr-.05,0,.66,(-L2+gr)/2,0x2A2D31);B.box(S.W-.08,belt-.62,.06,0,(belt+.62)/2,-L2+.03,col);B.box(S.W-.08,belt-.62,.05,0,(belt+.62)/2,gr-.02,col);
  B.box(S.W-.06,.03,.04,0,belt+.02,-L2+.03,trimC);for(let i=0;i<3;i++){const z=-L2+.45+i*.38,x=(i-1)*.25;M.ball(.17,x,.82,z,0x2E7D32,1,.82,1.25);M.box(.02,.26,.38,x,.82,z,0x1B5E20)}}
 else if(L2+gr>.06)B.add(slice(S,-L2,gr+.02,S.W,.03),0,0,0,1,1,1,col);else B.box(S.W,belt-.3,.06,0,(belt+.3)/2,-L2+.03,col);
 [-1,1].forEach(sx=>B.add(slice(S,gr,gf,.06,0),sx*(W2-.03),0,0,1,1,1,col));
 M.box(S.W-.08,.04,gf-gr,0,S.clr+.13,(gf+gr)/2,0x2B2E33);M.box(S.W-.1,belt-S.clr-.14,.03,0,(belt+S.clr+.14)/2,gf-.03,0x23262B);
 /* roof and pillars */
 const rpts=[];for(let i=S.ri[0];i<=S.ri[1];i++)rpts.push([gh[i][0],gh[i][1]+.045]);for(let i=S.ri[1];i>=S.ri[0];i--)rpts.push([gh[i][0]+(i===S.ri[0]?-.03:i===S.ri[1]?.03:0),gh[i][1]-.015]);
 B.add(polyGeo("roof"+S.key,rpts,gw+.04,.02),0,0,0,1,1,1,roofC);
 if(o.sunroof&&!S.rails)M.box(gw*.55,.012,(rf[0]-rb[0])*.42,0,rf[1]+.052,(rf[0]+rb[0])/2+.05,0x101418);
 if(S.rails)[-1,1].forEach(sx=>{B.box(.04,.04,rf[0]-rb[0]-.1,sx*(gw/2-.06),rf[1]+.1,(rf[0]+rb[0])/2,CHROME);[rf[0]-.1,rb[0]+.1].forEach(z=>M.box(.04,.06,.06,sx*(gw/2-.06),rf[1]+.07,z,BLACK))});
 const pil=(X,x,a,b,c0,th)=>{const dz=b[0]-a[0],dy=b[1]-a[1];X.box(.06,Math.hypot(dz,dy),th||.07,x,(a[1]+b[1])/2,(a[0]+b[0])/2,c0,0,Math.atan2(dz,dy))};
 [-1,1].forEach(sx=>{const x=sx*(gw/2-.005);for(let i=0;i<S.ri[0];i++)pil(B,x,gh[i],gh[i+1],roofC,.08);for(let i=S.ri[1];i<gh.length-1;i++)pil(B,x,gh[i],gh[i+1],roofC,S.key==="sedan"||S.key==="coupe"||S.key==="retro"?.2:.09);
  M.box(.06,rf[1]-belt,.09,x,(rf[1]+belt)/2,S.door[1],BLACK);if(S.rdoor)M.box(.06,rf[1]-belt,.08,x,(rf[1]+belt)/2,S.rdoor[1],BLACK);
  (S.chrome?B:M).box(.04,.025,gf-gr,sx*(gw/2+.01),belt+.012,(gf+gr)/2,trimC);
  const xs=sx*(W2+.004),seam=shade(col,.5);[S.door[0],S.door[1]].concat(S.rdoor?[S.rdoor[1]]:[]).forEach(z=>M.box(.008,belt-S.clr-.18,.012,xs,(belt+S.clr+.18)/2,z,seam));
  [S.door[1]+.14].concat(S.rdoor?[S.rdoor[1]+.14]:[]).forEach(z=>B.box(.02,.035,.13,sx*(W2+.012),belt-.12,z,CHROME));
  B.box(.012,.018,S.L-.6,sx*(W2+.003),belt-.2,0,shade(col,.82));
  M.box(.03,.07,gf-gr+.5,sx*(W2+.005),S.clr+.1,(gf+gr)/2,S.clad?0x22252A:TRIM);
  if(S.clad)[S.wz,-S.wz].forEach(z=>{for(let k=0;k<7;k++){const a=Math.PI*(.12+k*.76/6),ar=S.wr+.1;M.box(.03,.06,.13,sx*(W2+.012),S.wr+Math.sin(a)*ar,z+Math.cos(a)*ar,0x22252A,0,-(a-Math.PI/2))}});
  const mz=gf-.06;M.box(.14,.04,.05,sx*(W2+.05),belt+.04,mz,BLACK);B.box(.2,.12,.1,sx*(W2+.15),belt+.09,mz,S.chrome?CHROME:col);M.box(.16,.09,.01,sx*(W2+.15),belt+.09,mz-.055,0x9FB7C9);
  /* head and tail lights by style */
  const hz=L2-.03,hy=lerpTop(S,hz)-.1;
  if(S.head==="round"){B.add(GC(16),sx*.5,hy,hz,.1,.06,.1,CHROME,0,Math.PI/2);B.add(GC(16),sx*.5,hy,hz+.02,.08,.03,.08,0xFFF6D8,0,Math.PI/2);B.add(GC(12),sx*.3,hy,hz+.01,.06,.03,.06,0xFFF6D8,0,Math.PI/2)}
  else if(S.head==="square"){B.box(.3,.14,.08,sx*.5,hy,hz-.01,CHROME);B.box(.26,.1,.03,sx*.5,hy,hz+.03,0xFFF7DE);B.box(.08,.06,.02,sx*.66,hy-.02,hz+.035,0xFFA000)}
  else{B.box(.4,.09,.12,sx*.53,hy,hz-.03,0xEEF3F8,0,0,sx*.1);B.box(.3,.05,.03,sx*.52,hy,hz+.035,0xFFF7D6);B.box(.34,.016,.02,sx*.53,hy-.05,hz+.03,0xFFFFFF)}
  M.box(.12,.06,.03,sx*.56,S.clr+.14,L2+.005,0xFFF3C4);
  const tz=-L2+.02,ty=(S.bed?belt-.12:lerpTop(S,-L2+.06)-.13);
  if(S.key==="suv"||S.key==="coupe"){B.box(.42,.07,.05,sx*.5,ty,tz,0xB71C1C);B.box(.32,.025,.02,sx*.5,ty,tz-.025,0xFF6B6B)}
  else if(S.bed||S.key==="van"){B.box(.12,.32,.05,sx*(W2-.12),ty-.1,tz,0xB71C1C);B.box(.08,.08,.02,sx*(W2-.12),ty-.2,tz-.025,0xFFA000)}
  else{B.box(.38,.13,.05,sx*.52,ty,tz,0xB71C1C);B.box(.28,.05,.02,sx*.52,ty,tz-.025,0xFF5252);B.box(.08,.06,.02,sx*.66,ty,tz-.026,0xFFA000)}});
 if(S.key==="suv"||S.key==="coupe")B.box(.6,.025,.02,0,lerpTop(S,-L2+.06)-.13,-L2+.02,0xB71C1C);
 if(!o.ride)[-1,1].forEach(sx=>[S.wz,-S.wz].forEach(z=>wheelParts(B,M,sx*S.tr,S.wr,z,S.wr,sx,rim,1)));
 /* grille and bumpers by style */
 const gy=lerpTop(S,L2-.03)-.2;
 if(S.grille==="big"){M.box(.95,.26,.04,0,gy,L2-.005,0x121417);B.box(1.0,.03,.03,0,gy+.14,L2+.01,CHROME);B.box(1.0,.03,.03,0,gy-.14,L2+.01,CHROME);for(let i=0;i<4;i++)B.box(.92,.014,.01,0,gy-.09+i*.06,L2+.02,0xA9B2BB)}
 else if(S.grille==="intake"){M.box(1.1,.12,.04,0,S.clr+.18,L2-.01,0x0F1113);M.box(.5,.04,.03,0,gy+.05,L2-.005,0x0F1113)}
 else if(S.grille==="retro"){B.box(.8,.16,.03,0,gy+.02,L2+.005,CHROME);for(let i=0;i<6;i++)M.box(.01,.13,.01,-.3+i*.12,gy+.02,L2+.025,0x2B2F35);for(let i=0;i<2;i++)M.box(.76,.01,.01,0,gy-.02+i*.06,L2+.025,0x2B2F35)}
 else if(S.grille==="smile"){M.box(.6,.07,.04,0,gy-.04,L2-.005,0x15181C);B.box(.62,.015,.02,0,gy,L2+.015,CHROME)}
 else{M.box(.72,.15,.04,0,gy+.02,L2-.005,0x15181C);for(let i=0;i<3;i++)B.box(.7,.012,.01,0,gy-.03+i*.045,L2+.02,CHROME)}
 B.add(GC(14),0,gy+(S.grille==="intake"?.05:.03),L2+.03,.045,.01,.045,CHROME,0,Math.PI/2);
 const by=S.clr+.1;(S.chrome?B:M).box(S.W-.06,.1,.06,0,by,L2+.01,S.chrome?CHROME:TRIM);(S.chrome?B:M).box(S.W-.06,.1,.06,0,by,-L2-.01,S.chrome?CHROME:TRIM);
 M.add(GC(10),-.42,S.clr+.05,-L2-.05,.04,.14,.04,0x7E858C,0,Math.PI/2);
 if(S.spoiler){B.box(S.W-.3,.03,.18,0,lerpTop(S,-L2+.1)+.12,-L2+.12,col);[-.5,.5].forEach(x=>M.box(.04,.1,.04,x,lerpTop(S,-L2+.1)+.06,-L2+.12,BLACK))}
 const pl=o.plate!=null?o.plate:(Math.random()*PLATES)|0;D.quad(.44,.096,0,S.clr+.24,L2+.04,0,AT.plate(pl));D.quad(.44,.096,0,S.bed?belt-.3:S.clr+.32,-L2-.04,Math.PI,AT.plate(pl));
 if(S.key==="sedan"||S.key==="hatch")M.box(.05,.05,.14,0,rb[1]+.07,rb[0]+.12,BLACK);
 if(taxi){const z=(rf[0]+rb[0])/2;B.box(.5,.17,.22,0,rf[1]+.13,z,0xFFC531);D.quad(.48,.13,0,rf[1]+.13,z+.112,0,AT.taxi);D.quad(.48,.13,0,rf[1]+.13,z-.112,Math.PI,AT.taxi);
  [-1,1].forEach(sx=>D.quad(gf-gr+.4,.07,sx*(W2+.012),belt-.2,(gf+gr)/2,sx>0?Math.PI/2:-Math.PI/2,AT.check))}
 if(pol){[-1,1].forEach(sx=>{B.box(.01,.1,S.L-.4,sx*(W2+.006),belt-.2,0,0x1E4FA8);D.quad(1.3,.16,sx*(W2+.014),belt-.38,0,sx>0?Math.PI/2:-Math.PI/2,AT.pol)});const z=(rf[0]+rb[0])/2+.1;B.box(.86,.08,.2,0,rf[1]+.08,z,0x22252A);B.box(.38,.07,.18,-.22,rf[1]+.14,z,0xE53935);B.box(.38,.07,.18,.22,rf[1]+.14,z,0x1E88E5)}
 if(amb){[-1,1].forEach(sx=>{B.box(.01,.12,S.L-.3,sx*(W2+.006),belt-.22,0,0xD32F2F);D.quad(1.9,.21,sx*(W2+.014),belt-.45,-.2,sx>0?Math.PI/2:-Math.PI/2,AT.amb)});
  B.box(.9,.1,.22,0,rf[1]+.07,rf[0]-.18,0xECEFF1);B.box(.4,.09,.2,-.23,rf[1]+.13,rf[0]-.18,0xE53935);B.box(.4,.09,.2,.23,rf[1]+.13,rf[0]-.18,0x1E88E5)}
 if(S.key==="van"&&!amb)B.box(.012,.02,(S.door[1]-S.rdoor[1])*.9,W2+.006,belt,(S.door[1]+S.rdoor[1])/2-.1,CHROME);
 /* cabin */
 if(o.ride){const hl=new THREE.Mesh(GB(),HEADL);hl.scale.set(gw-.06,.02,rf[0]-rb[0]);hl.position.set(0,rf[1]-.035,(rf[0]+rb[0])/2);g.add(hl)}else M.box(gw-.06,.02,rf[0]-rb[0],0,rf[1]-.035,(rf[0]+rb[0])/2,0xC9C1B3);
 const IN=buildInterior(g,S,o,M),spin=IN.spin,dz0=IN.dz0,dashY=IN.dashY;
 /* meshes */
 const body=B.mesh(PAINT);body.castShadow=true;body.receiveShadow=true;g.add(body);const matte=M.mesh(VCM);g.add(matte);if(D.p.length)g.add(D.mesh());
 const glass=new THREE.Mesh(paneGeo(S,gw),o.ride?TINTIN():TINT);glass.renderOrder=3;g.add(glass);
 const U=g.userData;Object.assign(U,{spec:S,key:S.key,spin,body:[],cock:new THREE.Group(),eye:S.eye,eyeZ:S.eyeZ,drvX:S.drvX,seatZ:S.seatZ,seat:{x:S.drvX,y:S.clr+.16,z:S.seatZ-.06},hs:S.hs||1});
 /* the driver's door (driver sits on +x) */
 if(o.door||o.ride){const doorPiv=new THREE.Group();doorPiv.position.set(W2+.012,0,S.door[0]);const DB=new Bake(),dl=S.door[0]-S.door[1];DB.add(slice(S,S.door[1],S.door[0],.035,0),0,0,-S.door[0],1,1,1,col);DB.box(.025,.035,.13,.02,belt-.12,-dl+.14,CHROME);DB.box(.025,belt-.4,dl*.9,-.03,(belt+.4)/2,-dl/2,0x3A3F47);
  doorPiv.add(DB.mesh(PAINT));const dgh=(rf[1]-belt)*.78,dglass=new THREE.Mesh(new THREE.PlaneGeometry(dl*.78,dgh),TINT);dglass.rotation.y=Math.PI/2;dglass.position.set(-.02,belt+dgh/2+.01,-dl*.56);doorPiv.add(dglass);g.add(doorPiv);
  const hole=new THREE.Mesh(new THREE.PlaneGeometry(dl*.96,belt-S.clr-.16),new THREE.MeshBasicMaterial({color:0x1E2126}));hole.rotation.y=Math.PI/2;hole.position.set(W2+.002,(belt+S.clr+.16)/2,(S.door[0]+S.door[1])/2);hole.visible=false;g.add(hole);
  Object.assign(U,{doorPiv,doorHole:hole,doorSign:-1})}
 if(o.ride){const wheels=[],fw=[],ri=RIMS.indexOf(rim);[-1,1].forEach(sx=>[S.wz,-S.wz].forEach(z=>{const w=new THREE.Group();w.rotation.order="YXZ";w.position.set(sx*S.tr,S.wr,z);const wgeo=wheelGeo(S,sx,ri);const a=new THREE.Mesh(wgeo.b,PAINT),b2=new THREE.Mesh(wgeo.m,VCM);a.castShadow=b2.castShadow=true;w.add(a,b2);g.add(w);wheels.push(w);if(z>0)fw.push(w)}));U.wheels=wheels;U.fw=fw;
  const cl=clusterScreen(IN.theme),cp=new THREE.Mesh(new THREE.PlaneGeometry(.34,.117),new THREE.MeshBasicMaterial({map:cl.t}));cp.position.set(S.drvX,dashY+.07,dz0-.392);cp.rotation.order="YXZ";cp.rotation.set(-.35,Math.PI,0);g.add(cp);U.cluster=cl.draw;U.nd=new THREE.Object3D();U.nd2=new THREE.Object3D();
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(.31,.174),new THREE.MeshBasicMaterial({map:screenTex()}));scr.position.set(0,dashY+.13,dz0-.358);scr.rotation.order="YXZ";scr.rotation.set(.3,Math.PI,0);g.add(scr);
  const charm=new THREE.Group();charm.position.set(0,rf[1]-.16,rf[0]-.05);const s1=new THREE.Mesh(GB(),new THREE.MeshLambertMaterial({color:0xffffff}));s1.scale.set(.005,.09,.005);s1.position.y=-.045;charm.add(s1);const st=new THREE.Mesh(new THREE.OctahedronGeometry(.035),new THREE.MeshLambertMaterial({color:0xFFC531}));st.position.y=-.1;charm.add(st);g.add(charm);U.charm=charm}
 else U.wheels=[];
 return g}
/* ---------- car interiors: rounded stitched seats, curved two-tone dash, digital cluster, screen, vents, console, door cards, ambient light ---------- */
let INTM=null,GLOWM=null;const HEADL=new THREE.MeshBasicMaterial({color:0xC9C1B3});
function intMats(){if(INTM)return;const env=envTex();INTM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.06,envMap:env,envMapIntensity:.45});GLOWM=new THREE.MeshBasicMaterial({vertexColors:true})}
/* rounded box (w,h,d) with edge radius r */
function rbox(w,h,d,r,q){r=Math.min(r,w/2-.002,h/2-.002,d/2-.002);q=q==null?2:q;const k=[w,h,d,r].map(v=>v.toFixed(3)).join("_")+"q"+q;return prim("rb"+k,()=>{const iw=w/2-r,ih=h/2-r,c=Math.min(iw,ih)*.5,sh=new THREE.Shape();
 sh.moveTo(-iw+c,-ih);sh.lineTo(iw-c,-ih);sh.quadraticCurveTo(iw,-ih,iw,-ih+c);sh.lineTo(iw,ih-c);sh.quadraticCurveTo(iw,ih,iw-c,ih);sh.lineTo(-iw+c,ih);sh.quadraticCurveTo(-iw,ih,-iw,ih-c);sh.lineTo(-iw,-ih+c);sh.quadraticCurveTo(-iw,-ih,-iw+c,-ih);
 const g=new THREE.ExtrudeGeometry(sh,{depth:Math.max(.001,d-2*r),bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:q>1?3:1,curveSegments:q>1?3:1});g.translate(0,0,-(d-2*r)/2);return g})}
const THEMES=[
 {n:"black",seat:0x26292E,ins:0x3A3E45,dash:0x1E2126,low:0x2E3238,trim:0xA9B2BC,stitch:0x6E757D,led:0x39C6FF,carpet:0x1A1C20},
 {n:"beige",seat:0xCDB896,ins:0xE2D3B6,dash:0x2A2724,low:0xC9B795,trim:0x7A4A2A,stitch:0xF3E7D0,led:0xFFB24A,carpet:0x2B2621},
 {n:"red",seat:0x9E1F25,ins:0x23262B,dash:0x1A1C20,low:0x24272C,trim:0x2B2B2B,stitch:0xE53935,led:0xFF3B3B,carpet:0x16181B},
 {n:"brown",seat:0x5B3A26,ins:0x7A5238,dash:0x22201E,low:0x3D3029,trim:0xC2CBD3,stitch:0xD9B48A,led:0xB388FF,carpet:0x1F1B18},
 {n:"blue",seat:0x2C3E5C,ins:0x5C7FB0,dash:0x1D2330,low:0x2C3445,trim:0xC9D3DD,stitch:0x9DB8E0,led:0x7CF2B0,carpet:0x181C24}];
function buildInterior(g,S,o,MB){intMats();const lvl=o.ride?2:0,I=lvl?new Bake():MB,G=new Bake(),hi=lvl===2,T=o.theme!=null?THEMES[o.theme]:S.key==="coupe"?THEMES[2]:S.key==="retro"?THEMES[1]:pick(THEMES);
 const W2=S.W/2,gh=S.gh,gf=gh[0][0],rf=gh[S.ri[0]],belt=S.belt,fl=S.clr+.15,dz0=gf-.04,dashY=belt+.06,R=(w,h,d,r,x,y,z,c,ry,rx,rz)=>lvl?I.add(rbox(w,h,d,r,lvl),x,y,z,1,1,1,c,ry,rx,rz):I.box(w,h,d,x,y,z,c,ry,rx,rz);
 /* floor, carpet and mats */
 I.box(S.W-.1,.03,gf-gh[gh.length-1][0],0,fl-.01,(gf+gh[gh.length-1][0])/2,T.carpet);
 /* seats */
 const seat=(x,z,w,rear)=>{if(!lvl){I.box(w,.13,.5,x,fl+.17,z,T.seat);I.box(w,.62,.13,x,fl+.52,z-.27,T.seat,0,-.12);I.box(.3,.2,.12,x,fl+.94,z-.35,T.seat);return}R(w,.13,.5,.05,x,fl+.17,z,T.seat);R(w*.62,.02,.38,.01,x,fl+.24,z+.01,T.ins);
  if(hi)for(let k=-1;k<=1;k++)I.box(w*.6,.006,.006,x,fl+.252,z+k*.1,T.stitch);
  [-1,1].forEach(b=>R(.08,.08,.46,.035,x+b*(w/2-.05),fl+.25,z,shade(T.seat,.9)));
  const bz=z-.27,tilt=rear?-.08:-.15;R(w,.62,.13,.05,x,fl+.52,bz,T.seat,0,tilt);R(w*.62,.46,.02,.01,x,fl+.52,bz+.07,T.ins,0,tilt);
  if(hi)for(let k=0;k<4;k++)I.box(w*.6,.006,.006,x,fl+.35+k*.11,bz+.083-k*.016,T.stitch,0,tilt);
  [-1,1].forEach(b=>R(.08,.56,.17,.035,x+b*(w/2-.05),fl+.51,bz+.02,shade(T.seat,.9),0,tilt));
  R(.3,.2,.12,.05,x,fl+.94,bz-.08,T.seat,0,tilt);[-.07,.07].forEach(px=>I.box(.018,.1,.018,x+px,fl+.82,bz-.06,0xB8C0C8));
  if(!rear)I.box(w*.8,.06,.46,x,fl+.08,z,0x16181B)};
 [-1,1].forEach(sx=>seat(sx*S.drvX,S.seatZ,.48));
 if(S.rseatZ!=null){[-1,1].forEach(sx=>seat(sx*(S.drvX+.02),S.rseatZ,.5,1));R(.18,.06,.3,.03,0,fl+.36,S.rseatZ-.05,T.seat)}
 /* seat belts */
 [-1,1].forEach(sx=>{I.box(.05,.66,.012,sx*(W2-.13),fl+.56,S.door[1]+.03,0x101214,0,0,sx*.42);I.box(.05,.03,.05,sx*.14,fl+.3,S.seatZ-.15,0xC9D1DA)});
 /* dashboard: curved, two-tone, trim strip, ambient light */
 const dc=[[dz0+.01,belt-.01],[dz0-.03,dashY+.01],[dz0-.16,dashY+.06],[dz0-.32,dashY+.045],[dz0-.43,dashY-.04],[dz0-.46,dashY-.16],[dz0-.42,belt-.26],[dz0-.2,belt-.34],[dz0-.02,belt-.36]];
 const sp=new THREE.SplineCurve(dc.slice(0,7).map(p=>new THREE.Vector2(p[0],p[1]))).getPoints(18).map(v=>[v.x,v.y]).concat(dc.slice(7));
 I.add(polyGeo("dash2"+S.key,sp,S.W-.1,.015),0,0,0,1,1,1,T.dash);
 I.box(S.W-.16,.16,.05,0,dashY-.17,dz0-.43,T.low);
 R(S.W-.22,.04,.025,.01,0,dashY-.075,dz0-.465,T.trim);if(lvl)G.box(S.W-.26,.008,.012,0,dashY-.048,dz0-.465,T.led);
 if(hi)I.box(S.W-.2,.004,.004,0,dashY+.03,dz0-.36,T.stitch);
 /* instrument hood + cluster screen */
 R(.44,.1,.17,.04,S.drvX,dashY+.1,dz0-.3,T.dash);(lvl?G:I).box(.36,.12,.006,S.drvX,dashY+.07,dz0-.385,0x0B0E14,0,.35);
 /* floating centre screen */
 R(.36,.22,.03,.015,0,dashY+.13,dz0-.33,0x0D0F12,0,-.3);(lvl?G:I).box(.32,.18,.005,0,dashY+.13,dz0-.35,0x1C3A5E,0,-.3);
if(lvl){ /* vents */
 [-.1,.1].forEach(vx=>{R(.15,.06,.03,.012,vx,dashY-.02,dz0-.455,T.trim);for(let k=0;k<3;k++)I.box(.13,.006,.02,vx,dashY-.035+k*.015,dz0-.46,0x0E1013)});
 [-1,1].forEach(sx=>{I.add(GC(16),sx*(W2-.16),dashY-.02,dz0-.44,.055,.03,.055,T.trim,0,Math.PI/2);I.add(GC(14),sx*(W2-.16),dashY-.02,dz0-.452,.042,.012,.042,0x0E1013,0,Math.PI/2)});
 /* climate controls */
 const cy=dashY-.13;[-.11,.11].forEach(kx=>{I.add(GC(16),kx,cy,dz0-.47,.03,.03,.03,T.trim,0,Math.PI/2);I.add(GC(12),kx,cy,dz0-.487,.022,.01,.022,0x1B1E22,0,Math.PI/2)});
 for(let k=0;k<4;k++){R(.035,.022,.012,.004,-.045+k*.03,cy,dz0-.47,0x2A2D32);G.box(.012,.004,.003,-.045+k*.03,cy+.006,dz0-.477,[0xFF7043,0x39C6FF,0x7CF2B0,0xFFC531][k])}
 I.add(GC(14),S.drvX+.2,dashY-.07,dz0-.45,.02,.012,.02,0xC62828,0,Math.PI/2);
 /* glovebox line */
 I.box(.36,.004,.004,-S.drvX,dashY-.2,dz0-.445,0x111316);I.box(.004,.14,.004,-S.drvX-.18,dashY-.13,dz0-.445,0x111316);
}
  /* centre console with gear selector, cupholders, armrest */
 R(.26,.24,.86,.05,0,fl+.12,S.seatZ+.12,T.low);R(.2,.02,.5,.01,0,fl+.245,S.seatZ+.22,T.dash);
 I.add(GC(16),0,fl+.26,S.seatZ+.32,.04,.02,.04,T.trim);R(.05,.09,.07,.02,0,fl+.31,S.seatZ+.32,0x1A1C20);I.box(.03,.004,.04,0,fl+.357,S.seatZ+.32,T.trim);
 [-.05,.05].forEach(cx=>I.add(GC(14),cx,fl+.255,S.seatZ+.14,.032,.01,.032,0x0D0F12));
 R(.22,.08,.38,.04,0,fl+.3,S.seatZ-.2,T.seat);if(hi)I.box(.2,.005,.005,0,fl+.343,S.seatZ-.2,T.stitch);
 if(S.key==="retro")I.box(.04,.04,.22,.07,fl+.27,S.seatZ-.02,0x2A2D32,0,.35);
 /* door cards */
 if(lvl)[-1,1].forEach(sx=>{const dzm=(S.door[0]+S.door[1])/2,dlen=Math.abs(S.door[0]-S.door[1])*.9,xi=sx*(W2-.075);
  R(.04,.34,dlen,.015,xi,belt-.27,dzm,T.low);R(.03,.16,dlen*.7,.012,xi-sx*.012,belt-.17,dzm,T.ins);
  R(.09,.05,dlen*.5,.02,sx*(W2-.11),belt-.31,dzm-.03,T.seat);R(.02,.035,.12,.008,sx*(W2-.097),belt-.12,S.door[0]-.2,T.trim);
  R(.03,.03,.1,.008,sx*(W2-.11),belt-.27,dzm-.12,0x16181B);G.box(.004,.004,dlen*.8,sx*(W2-.1),belt-.08,dzm,T.led);
  I.add(GC(18),sx*(W2-.088),belt-.45,dzm+.14,.075,.012,.075,T.trim,0,0,Math.PI/2);I.add(GC(16),sx*(W2-.092),belt-.45,dzm+.14,.062,.01,.062,0x15171A,0,0,Math.PI/2)});
if(lvl){ /* pedals */
 R(.06,.11,.02,.008,S.drvX+.08,fl+.12,dz0-.34,0xB8C0C8,0,.6);R(.1,.07,.02,.008,S.drvX-.07,fl+.13,dz0-.33,0xB8C0C8,0,.6);
 /* headliner, visors, grab handles, dome light, mirror */
 [-1,1].forEach(sx=>{R(.34,.02,.17,.008,sx*S.drvX,rf[1]-.06,rf[0]-.1,0xE6DED0,0,-.25);R(.16,.02,.03,.01,sx*(W2-.16),rf[1]-.07,S.seatZ+.05,0x3A3F47)});
 R(.16,.02,.08,.01,0,rf[1]-.045,rf[0]-.2,0xD8D0C2);G.box(.1,.004,.04,0,rf[1]-.057,rf[0]-.2,0xFFF6DC);
 I.box(.03,.06,.03,0,rf[1]-.08,rf[0]-.04,0x2B2F36);R(.23,.07,.03,.015,0,rf[1]-.13,rf[0]-.05,0x1B1E22);I.box(.2,.05,.004,0,rf[1]-.13,rf[0]-.067,0xAFC4D3);
}
  /* steering wheel: leather rim, three spokes, buttons, hub with emblem */
 if(!lvl){I.add(NI(prim("swtorLo",()=>new THREE.TorusGeometry(1,.17,4,12))),S.drvX,dashY-.07,dz0-.47,.146,.146,.146,0x141619,0,.42);I.box(.26,.03,.02,S.drvX,dashY-.08,dz0-.47,0x1E2125,0,.42);return{spin:new THREE.Group(),theme:T,dashY,dz0}}
 const wg=new THREE.Group();wg.position.set(S.drvX,dashY-.07,dz0-.47);wg.rotation.x=.42;wg.scale.setScalar(.86);const spin=new THREE.Group();wg.add(spin);
 const SB=new Bake();SB.add(lvl?NI(prim("swtor2",()=>new THREE.TorusGeometry(1,.17,10,36))):NI(prim("swtorLo",()=>new THREE.TorusGeometry(1,.17,4,12))),0,0,0,.17,.17,.17,0x141619);
 if(lvl){SB.add(rbox(.14,.12,.05,.02),0,-.01,.006,1,1,1,0x1E2125);SB.add(GC(16),0,-.005,.033,.022,.006,.022,T.trim,0,Math.PI/2);
 [-1,1].forEach(s=>{SB.add(rbox(.09,.035,.025,.01),s*.1,-.01,0,1,1,1,0x1E2125);SB.box(.05,.012,.004,s*.1,-.01,.015,T.trim);[-.012,.012].forEach(by=>SB.box(.012,.008,.004,s*.085,-.01+by,.017,s>0?0x39C6FF:0xFFFFFF))});
 SB.add(rbox(.04,.09,.025,.01),0,-.1,0,1,1,1,0x1E2125);SB.box(.006,.03,.004,0,-.17,.012,T.stitch);
 if(S.key==="coupe")[-1,1].forEach(s=>SB.box(.04,.06,.006,s*.13,.02,-.03,T.trim))}else{SB.box(.3,.03,.02,0,-.01,0,0x1E2125);SB.box(.12,.1,.04,0,-.01,0,0x1E2125)}
 spin.add(SB.mesh(lvl?INTM:VCM));g.add(wg);R(.08,.08,.2,.03,S.drvX,dashY-.11,dz0-.4,0x16181B,0,1.15);
 const im=I.mesh(INTM);g.add(im);if(!G.empty())g.add(G.mesh(GLOWM));
 return{spin,theme:T,dashY,dz0}}
/* digital cluster for the car you drive: speed number, rings, gear */
function clusterScreen(T){const c=document.createElement("canvas");c.width=320;c.height=110;const t=tex(c);let last=-1;
 const draw=spd=>{const v=Math.round(Math.abs(spd)*6.3);if(v===last)return;last=v;const g=c.getContext("2d");
  const gr=g.createLinearGradient(0,0,0,110);gr.addColorStop(0,"#0F1522");gr.addColorStop(1,"#05070B");g.fillStyle=gr;g.fillRect(0,0,320,110);
  const ring=(cx,k,col)=>{g.lineWidth=7;g.strokeStyle="#1E2636";g.beginPath();g.arc(cx,58,40,Math.PI*.75,Math.PI*2.25);g.stroke();g.strokeStyle=col;g.beginPath();g.arc(cx,58,40,Math.PI*.75,Math.PI*(.75+1.5*Math.min(1,k)));g.stroke()};
  const hex="#"+(T.led>>>0).toString(16).padStart(6,"0");ring(60,v/140,hex);ring(260,.15+v/180,"#FF8A3D");
  g.fillStyle="#fff";g.textAlign="center";g.textBaseline="middle";g.font="800 30px Arial";g.fillText(v,60,56);g.font="bold 10px Arial";g.fillStyle="#8FA3BF";g.fillText("km/h",60,80);
  g.font="800 22px Arial";g.fillStyle="#fff";g.fillText(spd<-.2?"R":Math.abs(spd)<.2?"P":"D",260,56);g.font="bold 10px Arial";g.fillStyle="#8FA3BF";g.fillText("x1000",260,80);
  g.fillStyle="#7CF2B0";g.font="bold 12px Arial";g.fillText("Kodify",160,22);g.fillStyle="#1E2636";g.fillRect(120,86,80,8);g.fillStyle="#39C6FF";g.fillRect(120,86,62,8);g.fillStyle="#8FA3BF";g.font="bold 9px Arial";g.fillText("YOQILG'I",160,74);
  t.needsUpdate=true};draw(0);return{t,draw}}

const CARNAME={sedan:"sedan",hatch:"kichik mashina",suv:"jip",coupe:"sport mashina",pickup:"pikap",retro:"retro mashina",van:"Damas",taxi:"taksi",amb:"tez yordam",police:"politsiya"};
return{init(r){R=r},buildCar,CAR3,CARPAINT,CAR_STYLES,CARNAME,STYLE_OF,Bake,prim,GB,GC,GS,GK,NI,shade,tex,VCM}})();
