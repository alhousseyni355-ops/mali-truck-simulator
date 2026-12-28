'use strict';
/* La pluie : gouttes dans l'air, éclaboussures, flaques, brume derrière les roues, orage ; et l'eau sur le pare-brise, avec les essuie-glaces. */

/* chaque pare-brise, mesuré sur le camion : bas et haut (y), profondeur en bas et en haut (z), demi-largeur, bombé */
const PAREBRISES = {}; for (const k in GAMME) PAREBRISES[k] = GAMME[k].pare;
const mouille = { value: 0 };             // 0 sec, 1 détrempé : partagé avec le sol

/* ---- L'eau sur une vitre. q : mètres sur la vitre, y vers le haut ---- */
const EAU_V = 'attribute vec2 q;varying vec2 vq;varying float vb;attribute float bord;void main(){vq=q;vb=bord;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const EAU_F = `
  varying vec2 vq;varying float vb;uniform float t,eau,phase,per,arr,vit;uniform vec3 clair,sombre;uniform vec4 es[3];uniform vec2 ang;
  vec3 h3(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yxz+33.33);return fract((a.xxy+a.yzz)*a.zyx);}
  /* secondes depuis le dernier passage d'un balai */
  float depuis(vec2 q,out float bal){float d=90.;bal=0.;for(int i=0;i<3;i++){if(es[i].w<=0.)continue;vec2 r=q-es[i].xy;float R=length(r);if(R<es[i].z||R>es[i].w)continue;float a=atan(r.y,-r.x),u=(a-ang.x)/(ang.y-ang.x);if(u<0.||u>1.)continue;float p=acos(1.-2.*u)/6.2831853;d=min(d,min(fract(phase-p),fract(phase+p))*per);bal=max(bal,smoothstep(.0,.03,min(R-es[i].z,es[i].w-R)));}return d+arr;}
  /* une couche de gouttes : couleur et opacité */
  void couche(vec2 q,float T,float pas,float d,float gr,inout vec3 c,inout float a){
    vec2 g=q/T,id=floor(g),f=g-id-.5;vec3 h=h3(id+gr*17.3);float P=pas*(2.2+h.x*3.),k=t+h.y*P,cy=floor(k/P),age=k-cy*P;vec3 s=h3(id+gr*7.+cy*.73);
    float ne=s.z*pas;age=min(age,d-ne);if(age<=0.||s.x>eau*.92+.05)return;
    float r=(.11+.3*s.y*s.y)*smoothstep(0.,.09,age);vec2 o=(s.xy-.5)*(1.-r*2.);vec2 v=(f-o);v.y*=.86;v+=.014*vec2(sin(v.y*13.+s.x*9.),sin(v.x*15.+s.y*7.));float l=length(v)/r;if(l>1.)return;
    float n=v.y/r,m=v.x/r;vec3 e=mix(clair,sombre,smoothstep(-.35,.75,n+m*.12));e=mix(e,sombre*.55,smoothstep(.72,1.,l)*.75);e+=clair*.9*smoothstep(.3,.08,length(vec2(m+.34,n-.42)));
    float al=smoothstep(1.,.8,l)*.86;c=mix(c,e,al/(al+a*(1.-al)+1e-4));a=al+a*(1.-al);
  }
  void main(){
    float bal;float d=depuis(vq,bal);vec3 c=clair;float a=0.;
    /* film d'eau : trouble là où rien n'essuie */
    float sec=smoothstep(.2,5.5,d);a=.17*eau*sec;c=mix(clair,sombre,.3);
    couche(vq+vec2(0.,t*.0),.0125,1.5,d,1.,c,a);couche(vq*mat2(.8,.6,-.6,.8),.021,2.6,d,2.,c,a);
    #ifdef FIN
    couche(vq*mat2(.6,-.8,.8,.6),.0078,1.1,d,3.,c,a);
    #endif
    couche(vq*mat2(.96,.28,-.28,.96),.034,5.,d,4.,c,a);
    /* rigoles : elles coulent, puis remontent quand on roule vite */
    float X=vq.x/.062,ix=floor(X);vec3 h=h3(vec2(ix,3.));float sens=mix(-1.,1.,smoothstep(12.,21.,vit)),L=1.5,ph=t*(.16+.3*h.x)*(sens<0.?1.:1.6)*.6+h.y*9.,cy=floor(ph);h=h3(vec2(ix,cy));float te=(sens<0.?1.-fract(ph):fract(ph))*L-.2;
    if(h.z<eau*.62){float x=(fract(X)-.5)*.062-(h.x-.5)*.03-.006*sin(vq.y*31.+h.y*20.)-.003*sin(vq.y*73.),y=(vq.y-te)*sens,tr=smoothstep(-.42,-.01,y)*step(y,0.)*smoothstep(.15,.9,d),w=.0026*tr+.0046*smoothstep(.012,.0,abs(y));if(w>0.){float l=abs(x)/w;if(l<1.){vec3 e=mix(clair,sombre,smoothstep(-.9,.9,x/w*.8+.2));float al=smoothstep(1.,.55,l)*(.35+.45*smoothstep(-.06,0.,y));c=mix(c,e,al/(al+a*(1.-al)+1e-4));a=al+a*(1.-al);}}}
    /* juste derrière le balai : un voile qui sèche aussitôt */
    float v=smoothstep(.34,.0,d)*bal;if(v>0.){float q=h3(vec2(floor(length(vq-es[0].xy)*230.),1.)).x;a=max(a,v*(.05+.16*step(.72,q))*eau);}
    a*=smoothstep(0.,.02,vb);if(a<.004)discard;gl_FragColor=vec4(c,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

/* ---- Les essuie-glaces d'un camion ---- */
const Essuie = {
  /* les balais et leurs bras, posés sur la vraie vitre ; dedans : la vitre mouillée, vue du siège */
  pose(id, corps, int, K) {
    const P = PAREBRISES[id]; if (!P) return null; const [y0, y1, z0, z1, w, bombe] = P, H = hypot(y1 - y0, z1 - z0), pt = (x, s, e = 0) => { const k = s / H; return V3(x, mele(y0, y1, k) + e * (z0 - z1) / H, mele(z0, z1, k) - bombe * (x / w) ** 2 + e * (y1 - y0) / H); };
    const R = min(H * 1.02, w * .84), n = 2 * w / R > 2.75 ? 3 : 2, piv = n === 3 ? [w * .84, w * .24, -w * .36] : [w * .82, -w * .02], ang = [.05, 1.62], r0 = R * .24, G = new THREE.Group(), bras = [];
    const F = new Forge(), gx = (a, b, l, h, z, c, m = 'noir') => F.add(m, new THREE.BoxGeometry(b - a, l, h), { p: [-(a + b) / 2, 0, z], c }); gx(r0, R, .013, .02, .016, 0x0b0c0d); gx(r0 - .01, R + .01, .02, .009, .03, 0x24272a); gx(.0, (r0 + R) / 2, .026, .012, .047, 0x1a1d20); gx((r0 + R) / 2 - .05, (r0 + R) / 2 + .05, .034, .024, .042, 0x17191b); F.add('noir', new THREE.CylinderGeometry(.03, .036, .05, 14), { p: [0, 0, .03], r: [PI / 2, 0, 0], c: 0x111315 });
    const g0 = F.groupe({ noir: MC.noir2 }); for (const x of piv) { const g = new THREE.Group(); for (const m of g0.children) { const c = new THREE.Mesh(m.geometry, m.material); g.add(c); } g.userData.x = x; G.add(g); bras.push(g); } corps.add(G);
    /* la vitre : une nappe fine qui suit le bombé */
    const nx = 14, ny = 4, pos = [], q = [], bo = [], idx = [], W = w * 1.06; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = mele(-W, W, i / nx), s = mele(-.12, H + .06, j / ny), p = pt(x, s, -.004); pos.push(p.x, p.y, p.z); q.push(x, s); bo.push(1); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    /* les vitres des portes : elles prennent la pluie, sans balai */
    const [pz0, pz1, v0, v1, vx] = K.vitre, vy = [v0, v1]; for (const s of [1, -1]) { const b = pos.length / 3, x = (vx + .012) * s; for (const [z, y] of [[pz0, vy[0]], [pz1 + .06, vy[0]], [pz0, vy[1]], [pz1 + .06, vy[1]]]) { pos.push(x, y, z); q.push(z + 20 * s, y + 9); bo.push(1); } idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('bord', new THREE.Float32BufferAttribute(bo, 1)); g.setIndex(idx);
    const es = [0, 1, 2].map(i => new THREE.Vector4(piv[i] ?? 0, 0, r0, piv[i] === undefined ? 0 : R)), U = { t: temps, eau: { value: 0 }, phase: { value: 0 }, per: { value: 1.6 }, arr: { value: 90 }, vit: { value: 0 }, clair: { value: new THREE.Color() }, sombre: { value: new THREE.Color() }, es: { value: es }, ang: { value: new THREE.Vector2(...ang) } };
    const vitre = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: EAU_V, fragmentShader: EAU_F, defines: Opt.qualite === 'eco' ? {} : { FIN: 1 }, transparent: true, depthWrite: false, side: THREE.DoubleSide })); vitre.renderOrder = 4; vitre.visible = false; vitre.frustumCulled = false; int.add(vitre);
    const A = V3(), B = V3(), N = V3(), Xx = V3(), Y = V3(), M4 = new THREE.Matrix4(), regle = ph => { const u = (1 - cos(TAU * ph)) / 2, a = mele(ang[0], ang[1], u); for (const g of bras) { const x = g.userData.x; A.copy(pt(x, 0, .012)); B.copy(pt(x - cos(a) * R, sin(a) * R, .012)); N.set(0, z0 - z1, y1 - y0).normalize(); Xx.subVectors(A, B).normalize(); Y.crossVectors(N, Xx).normalize(); N.crossVectors(Xx, Y); M4.makeBasis(Xx, Y, N); g.position.copy(A); g.quaternion.setFromRotationMatrix(M4); } }; regle(0);
    return { ph: 0, arr: 90, eau: 0, mode: 0, regle, vitre, U, G };
  },
  noms: ['Essuie-glaces arrêtés', 'Essuie-glaces', 'Essuie-glaces rapides'],
  /* l'eau se dépose, les balais passent ; marche : le contact est mis */
  maj(E, dt, pluie, v, dedans, marche) {
    if (!E) return; const veut = E.mode && marche, per = E.mode === 2 ? .95 : 1.65; E.eau += ((pluie > .05 ? pluie : 0) - E.eau) * min(1, dt * (pluie > E.eau ? .9 : .16)); if (E.eau < .004) E.eau = 0;
    if (veut || E.ph > 0) { const a = E.ph; E.ph += dt / per; E.arr = 0; if (dedans && a < .5 && E.ph >= .5) Son.balai(1); if (E.ph >= 1) { E.ph = veut ? E.ph % 1 : 0; if (dedans) Son.balai(0); } E.regle(E.ph); } else E.arr = min(90, E.arr + dt);
    const U = E.U; E.vitre.visible = dedans && E.eau > .01; if (!E.vitre.visible) return; U.eau.value = E.eau; U.phase.value = E.ph; U.per.value = per; U.arr.value = E.arr; U.vit.value = abs(v); U.clair.value.copy(Ciel.U.horizon.value).multiplyScalar(1.12); U.sombre.value.copy(Ciel.U.horizon.value).multiplyScalar(.2);
  },
};

/* ---- L'averse autour de la caméra ---- */
const Averse = {
  pret: false, eclair: 0, prochain: 12,
  init(scene) {
    this.scene = scene; const quad = n => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.instanceCount = n; return g; }, r = hasard(4), S = this.S = { t: temps, force: { value: 0 }, vent: { value: V3() }, cou: { value: new THREE.Color() }, px: { value: .002 }, pres: { value: 1 } };
    /* gouttes : un trait de la longueur parcourue pendant l'image, penché par la vitesse du camion */
    const N = 2600, g = quad(N), a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = r(); g.setAttribute('gr', new THREE.InstancedBufferAttribute(a, 4)); this.N = N;
    const m = new THREE.ShaderMaterial({ uniforms: S, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `
      attribute vec4 gr;uniform float t,force,px,pres;uniform vec3 vent;varying float a;varying vec2 v;
      void main(){float R=mix(9.,30.,step(.42,gr.w)),vy=7.6+gr.w*2.;vec3 L=vec3(R*2.,R*.95,R*2.),b=gr.xyz*L+vec3(1.4*t+sin(t*.6+gr.w*9.)*.12,-vy*t,.8*t),p=cameraPosition+mod(b-cameraPosition,L)-L*vec3(.5,.4,.5);
      vec3 rel=vec3(1.4,-vy,.8)-vent;float l=length(rel);vec3 dir=rel/l,e=cameraPosition-p;float D=length(e);vec3 c=normalize(cross(dir,e));float w=max(.0026+gr.w*.002,D*px);v=position.xy;
      p+=c*position.x*w+dir*position.y*l*.034;a=force*smoothstep(pres,pres+1.6,D)*smoothstep(R,R*.62,D)*min(1.,(.0026+gr.w*.002)/(D*px)+.25)*(gr.w<.42?.8:.7);if(gr.x>force*1.05)a=0.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: 'uniform vec3 cou;varying float a;varying vec2 v;void main(){float k=(1.-v.x*v.x)*smoothstep(0.,.25,v.y)*smoothstep(1.,.6,v.y);gl_FragColor=vec4(cou,a*k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.traits = new THREE.Mesh(g, m); this.traits.renderOrder = 6;
    /* au loin : deux rideaux qui descendent */
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const c = pinceau(cv); for (let i = 0; i < 1500; i++) { const x = r() * 512, y = r() * 512, l = 26 + r() * 60, d = c.createLinearGradient(0, y, 0, y + l), o = .1 + r() * .34; d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(.6, `rgba(255,255,255,${o})`); d.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = d; for (const dy of [0, -512]) { c.save(); c.translate(0, dy); c.fillRect(x, y, .8 + r() * .5, l); c.restore(); } }
    const T = this.T = new THREE.CanvasTexture(cv); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.generateMipmaps = true; T.anisotropy = 4;
    this.rideaux = [[24, 16, 9, 2.1], [52, 34, 12, 1.5]].map(([R, H, n, v]) => { const q = new THREE.CylinderGeometry(R, R, H, 40, 1, true), u = { ...S, map: { value: T }, rep: { value: new THREE.Vector2(n, H / 11) }, vv: { value: v } }, e = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.BackSide, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D map;uniform vec2 rep;uniform float t,force,vv;uniform vec3 cou;varying vec2 u;void main(){vec2 q=u*rep;q.x+=q.y*.05;float a=texture2D(map,q+vec2(0.,t*vv)).a*.75+texture2D(map,q*1.7+vec2(.37,t*vv*1.5)).a*.5;a*=smoothstep(0.,.18,u.y)*smoothstep(1.,.55,u.y)*force*.95;gl_FragColor=vec4(cou,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); e.renderOrder = 5; e.userData.dy = H * .24; return e; });
    /* éclaboussures : un rond qui s'ouvre au sol et une petite couronne */
    const n = this.n = 190, s = new THREE.InstancedBufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1, -1, 0, 9, 1, 0, 9, -1, 1, 9, 1, 1, 9], 3)); s.setIndex([0, 2, 1, 1, 2, 3, 4, 5, 6, 6, 5, 7]); s.instanceCount = n; this.ou = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(-99), 4); this.ou.setUsage(THREE.DynamicDrawUsage); s.setAttribute('ou', this.ou);
    this.ronds = new THREE.Mesh(s, new THREE.ShaderMaterial({ uniforms: S, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `
      attribute vec4 ou;uniform float t,force;varying vec3 v;varying float a;void main(){float k=(t-ou.w)/.34;a=k<0.||k>1.?0.:force;vec3 p=ou.xyz;if(position.z<5.){float r=.03+.13*sqrt(max(k,0.));p+=vec3(position.x*r,.012,position.z*r);v=vec3(position.xz,k);}else{vec3 e=normalize(cross(vec3(0.,1.,0.),cameraPosition-p));float h=.075*sin(min(1.,k*1.35)*3.1416);p+=e*position.x*(.016+.035*k)+vec3(0.,position.y*h+.01,0.);v=vec3(position.x,position.y,10.+k);}a*=smoothstep(26.,12.,distance(cameraPosition,ou.xyz));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: 'uniform vec3 cou;varying vec3 v;varying float a;void main(){float b;if(v.z<5.){float l=length(v.xy);b=smoothstep(.62,.86,l)*smoothstep(1.,.88,l)*(1.-v.z)*.5;}else{float k=v.z-10.;b=(smoothstep(.25,.85,abs(v.x))*smoothstep(1.,.86,abs(v.x))*.8+smoothstep(.22,0.,length(vec2(v.x,(v.y-.75)*.5)))*.6)*smoothstep(1.,.5,v.y)*(1.-k)*.62;}b*=a;if(b<.01)discard;gl_FragColor=vec4(cou*1.1,b);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.ronds.renderOrder = 5; this.ir = 0;
    /* la brume d'eau que soulèvent les roues */
    const B = this.B = 220, b = quad(B); b.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); this.bp = new THREE.InstancedBufferAttribute(new Float32Array(B * 4).fill(-99), 4); this.bv = new THREE.InstancedBufferAttribute(new Float32Array(B * 4), 4); this.bp.setUsage(THREE.DynamicDrawUsage); this.bv.setUsage(THREE.DynamicDrawUsage); b.setAttribute('ou', this.bp); b.setAttribute('ve', this.bv); this.ib = 0; this.reste = 0;
    this.embrun = new THREE.Mesh(b, new THREE.ShaderMaterial({ uniforms: S, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 ou,ve;uniform float t;varying vec2 v;varying float a;void main(){float k=(t-ou.w)/1.15;a=k<0.||k>1.?0.:ve.w*(1.-k)*smoothstep(0.,.12,k);float g=.35+1.9*sqrt(max(k,0.));vec3 p=ou.xyz+ve.xyz*k*1.15*(1.-.35*k)+vec3(0.,g*.32,0.);v=position.xy;vec4 q=viewMatrix*vec4(p,1.);q.xy+=position.xy*g*vec2(1.,.72);a*=smoothstep(1.5,5.,-q.z);gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform vec3 cou;varying vec2 v;varying float a;void main(){float l=1.-dot(v,v);if(l<=0.||a<=.002)discard;gl_FragColor=vec4(cou,a*l*l);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.embrun.renderOrder = 5;
    /* l'éclair au loin */
    const ec = toile(128, 512, (g, w, h) => { const z = hasard(11), trait = (x, y, l, e) => { g.beginPath(); g.moveTo(x, y); const pts = []; while (l-- > 0 && y < h) { x += (z() - .5) * 26; y += 12 + z() * 16; g.lineTo(x, y); pts.push([x, y]); } g.lineWidth = e; g.stroke(); return pts; }; g.strokeStyle = '#eef2ff'; g.shadowColor = '#9fb4ff'; g.shadowBlur = 14; const p = trait(w / 2, 0, 40, 3.4); for (const i of [6, 11, 16]) if (p[i]) trait(p[i][0], p[i][1], 7, 1.6); });
    this.bolt = new THREE.Mesh(new THREE.PlaneGeometry(90, 330), new THREE.MeshBasicMaterial({ map: ec, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.bolt.visible = false; this.bolt.renderOrder = -5;
    this.tout = [this.traits, ...this.rideaux, this.ronds, this.embrun]; for (const o of this.tout) { o.frustumCulled = false; o.visible = false; scene.add(o); } scene.add(this.bolt); this.pret = true;
  },
  /* une roue qui passe dans l'eau */
  gerbe(x, y, z, vx, vz, f) { const i = this.ib++ % this.B; this.bp.setXYZW(i, x + (Math.random() - .5) * .5, y + .15, z + (Math.random() - .5) * .5, temps.value - Math.random() * .03); this.bv.setXYZW(i, vx * .25 + (Math.random() - .5) * 1.2, .5 + Math.random() * .8, vz * .25 + (Math.random() - .5) * 1.2, f); this.bp.needsUpdate = this.bv.needsUpdate = true; },
  maj(dt, cam, pluie, vent, dedans, c, m) {
    mouille.value += ((pluie > .1 ? 1 : 0) - mouille.value) * min(1, dt * (pluie > .1 ? .12 : .018)); if (this.force_) { mouille.value = pluie > .1 ? 1 : 0; this.force_ = false; }
    const S = this.S, on = pluie > .04, mou = mouille.value; for (const o of this.tout) o.visible = on; this.embrun.visible = mou > .3; if (!on && mou < .3) { this.bolt.visible = false; return; }
    S.force.value = pluie; S.vent.value.set(vent[0], 0, vent[1]); S.cou.value.copy(Ciel.U.horizon.value).multiplyScalar(1.18).addScalar(.02); S.px.value = Math.tan(cam.fov * PI / 360) * 1.15 / Cadre.h; S.pres.value = dedans ? 2.2 : .5; this.traits.geometry.instanceCount = round(this.N * (Opt.qualite === 'eco' ? .35 : Opt.qualite === 'hd' ? 1 : .7));
    const p = cam.position; for (const o of this.rideaux) o.position.set(p.x, p.y + o.userData.dy, p.z);
    if (on) { const D = this.D ||= V3(); cam.getWorldDirection(D); const th = atan2(D.x, D.z), n = this.n * pluie * dt / .36, k = floor(n + Math.random()); for (let i = 0; i < k; i++) { const a = th + (Math.random() - .5) * 2.1, d = 2.5 + 19 * Math.pow(Math.random(), 1.35), x = p.x + sin(a) * d, z = p.z + cos(a) * d; this.ou.setXYZW(this.ir++ % this.n, x, sol(x, z, p.y - 1), z, temps.value + Math.random() * dt); } if (k) this.ou.needsUpdate = true; }
    /* brume des roues : ton camion et les voitures proches */
    if (mou > .3 && dt > 0) { this.reste += dt; if (this.reste > .045) { this.reste = 0; const f = lisse(5, 22, abs(c.v)) * mou; if (f > .02 && c.sens >= 0) for (const s of [-1, 1]) { const [x, z] = c.avant(-.9); this.gerbe(x + cos(c.th) * s * 1.02, c.y, z - sin(c.th) * s * 1.02, sin(c.th) * c.v, cos(c.th) * c.v, .3 * f); } let n = 0; for (const a of Trafic.autos) { if (n > 5 || a.v < 6 || hypot(a.x - p.x, a.z - p.z) > 62) continue; n++; this.gerbe(a.x - sin(a.th) * 1.7, a.y || 0, a.z - cos(a.th) * 1.7, sin(a.th) * a.v, cos(a.th) * a.v, .2 * lisse(5, 20, a.v) * mou); } } }
    /* l'orage : un éclair de temps en temps, le tonnerre arrive après */
    if (pluie > .6 && dt > 0) { this.prochain -= dt; if (this.prochain < 0) { this.prochain = 14 + Math.random() * 34; this.eclair = .42; const d = .8 + Math.random() * 3.4, a = Math.random() * TAU; this.bolt.position.set(p.x + sin(a) * 620, p.y + 130, p.z + cos(a) * 620); this.bolt.rotation.y = a + PI; this.bolt.scale.x = Math.random() < .5 ? -1 : 1; Son.tonnerre(d); } } if (this.eclair > 0) { this.eclair -= dt; const e = this.eclair, on = e > .34 || e > .12 && e < .24; this.bolt.visible = on; if (on) Ciel.hemi.intensity += 1.7 + Ciel.nuit * 2; } else this.bolt.visible = false;
  },
};
