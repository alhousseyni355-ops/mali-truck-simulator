'use strict';
/* Le ciel, le soleil, la nuit et la météo : clair, pluie, harmattan (vent de poussière), brume. */
const Ciel = {
  pluie: 0, sable: 0, brume: 0, nuit: 0, envT: -99,
  init(scene, rendu) {
    this.scene = scene; this.rendu = rendu; const U = this.U = { zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, lueur: { value: new THREE.Color() }, soleil: { value: V3(0, 1, 0) }, astre: { value: 1 }, etoiles: { value: 0 }, nuages: { value: .5 }, cn: { value: new THREE.Color(1, 1, 1) }, t: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=normalize(position);vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: `
      varying vec3 d;uniform vec3 zenith,horizon,lueur,soleil,cn;uniform float astre,etoiles,nuages,t;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(horizon,zenith,pow(smoothstep(0.,.75,y),.62));float s=max(dot(v,soleil),0.);
      c+=lueur*(pow(s,5.)*.32+pow(s,48.)*.6);c+=vec3(1.,.95,.85)*smoothstep(.99965,.99985,s)*astre*9.;
      if(etoiles>.01&&v.y>.02){vec2 q=v.xz/(v.y+.35)*95.;float r=h(floor(q));vec2 f=fract(q)-.5;c+=vec3(.9,.95,1.)*smoothstep(.985,1.,r)*smoothstep(.22,.0,length(f))*etoiles*smoothstep(.02,.25,v.y);}
      if(v.y>.015){vec2 q=v.xz/(v.y+.09)*1.15+t*.004;float k=fb(q),k2=fb(q+soleil.xz*.18);float a=smoothstep(.64-nuages*.34,.92-nuages*.2,k)*smoothstep(.015,.2,v.y);vec3 cc=cn*(.72+.5*clamp((k-k2)*3.+.45,0.,1.))+lueur*pow(s,6.)*.35;c=mix(c,cc,a*.88);}
      gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 20), m); this.dome.frustumCulled = false; this.dome.renderOrder = -10; scene.add(this.dome); this.sc = new THREE.Scene(); this.dome2 = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), m); this.sc.add(this.dome2); this.sol2 = new THREE.Mesh(new THREE.CircleGeometry(48, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x7a5a40 })); this.sol2.position.y = -1.2; this.sc.add(this.sol2); this.pm = new THREE.PMREMGenerator(rendu);
    this.sol = new THREE.DirectionalLight(0xffffff, 3); this.sol.castShadow = true; scene.add(this.sol, this.sol.target); this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0xa87850, 1.2); scene.add(this.hemi); scene.fog = new THREE.Fog(0xffffff, 120, 1700);
    Averse.init(scene);
  },
  ombres(taille, etendue = 46) { const s = this.sol.shadow; this.pxOmbre = taille ? 2 * etendue / taille : 1; this.rendu.shadowMap.enabled = taille > 0; this.sol.castShadow = taille > 0; if (!taille) return; if (s.map) { s.map.dispose(); s.map = null; } s.mapSize.set(taille, taille); const c = s.camera; c.left = c.bottom = -etendue; c.right = c.top = etendue; c.near = 10; c.far = 260; c.updateProjectionMatrix(); s.bias = -.0004; s.normalBias = .06; },
  /* heure en minutes, meteo : {type, force} */
  maj(heure, meteo, foyer, cam, dt, t, force) {
    const vers = (k, c) => { this[k] = force ? c : this[k] + (c - this[k]) * min(1, dt * .25); }; vers('pluie', meteo === 'pluie' ? 1 : 0); vers('sable', meteo === 'harmattan' ? 1 : 0); vers('brume', meteo === 'brume' ? 1 : 0);
    const a = (heure / 1440 - .25) * TAU, el = sin(a), S = V3(cos(a) * .9, el * .93 + .02, .34).normalize(), jour = lisse(-.12, .22, el), rouge = lisse(-.2, .02, el) * lisse(.42, .06, el), nuit = this.nuit = 1 - lisse(-.16, .1, el), U = this.U, C = (o, l) => o.setRGB(0, 0, 0) && l.forEach(([h, k]) => { const c = teinte(h); o.r += c[0] * k; o.g += c[1] * k; o.b += c[2] * k; });
    C(U.zenith.value, [[0x2f72c4, jour], [0x03060f, 1 - jour]]); C(U.horizon.value, [[0xc4dcec, jour * (1 - rouge)], [0xf59a55, rouge * .95], [0x090e1b, (1 - jour) * (1 - rouge * .6)]]); C(U.lueur.value, [[0xffe0b0, jour * .5], [0xff7a2e, rouge * .95]]); C(U.cn.value, [[0xffffff, jour * (1 - rouge * .5)], [0xff9e78, rouge * .5], [0x0c1120, 1 - jour]]);
    const gris = max(this.pluie * .85, this.brume * .7), k = .28 + jour * .5; for (const [u, p] of [[U.zenith, .92], [U.horizon, .9]]) { u.value.lerp(new THREE.Color(k * .62, k * .67, k * .74), gris * p); u.value.lerp(new THREE.Color(k * .95, k * .66, k * .4), this.sable * .85); } { const R = min(.8, paysDe(foyer.x, foyer.z).brume + Saison.q.voile); this.bru = force || this.bru === undefined ? R : this.bru + (R - this.bru) * min(1, dt * .12); const b = this.bru * (1 - this.sable), c = this.cBru ||= new THREE.Color(); c.setRGB(k * 1.02, k * .86, k * .66); U.horizon.value.lerp(c, min(.8, .12 + b * 2)); U.zenith.value.lerp(c, b * .7); } U.cn.value.lerp(new THREE.Color(k * .5, k * .54, k * .6), this.pluie * .85); U.lueur.value.multiplyScalar(1 - gris * .9 - this.sable * .08); U.astre.value = jour * (1 - gris) * (1 - this.sable * .7); U.etoiles.value = nuit * (1 - gris) * (1 - this.sable); U.nuages.value = .42 + this.pluie * .75 - this.sable * .2; U.t.value = t;
    const L = nuit > .85 ? V3(-S.x, max(.35, -S.y), S.z).normalize() : S; U.soleil.value.copy(S); this.sol.color.setRGB(1, mele(.93, .7, rouge), mele(.82, .46, rouge)); if (nuit > .85) this.sol.color.setRGB(.5, .65, 1); this.sol.intensity = nuit > .85 ? .25 * (nuit - .85) / .15 * (1 - gris * .7) : 3.6 * lisse(-.04, .25, el) * (1 - gris * .82) * (1 - this.sable * .55);
    /* le foyer avance par pixels entiers de l'ombre : elle ne tremble plus en roulant */ const D = this.D ||= V3(), H = this.H ||= V3(), f = this.F ||= V3(), px = this.pxOmbre || .06; D.set(L.z, 0, -L.x).normalize(); H.crossVectors(L, D).normalize(); f.copy(foyer); f.addScaledVector(D, round(foyer.dot(D) / px) * px - foyer.dot(D)).addScaledVector(H, round(foyer.dot(H) / px) * px - foyer.dot(H)); this.sol.position.copy(f).addScaledVector(L, 120); this.sol.target.position.copy(f); this.hemi.intensity = .34 + nuit * .36 + jour * 1.25 + rouge * 1.15; this.hemi.color.copy(U.zenith.value).lerp(U.horizon.value, .55).multiplyScalar(1.25); this.hemi.color.lerp(new THREE.Color(.95, .8, .72), rouge * .6); if (nuit > .5) this.hemi.color.lerp(new THREE.Color(.3, .4, .72), nuit * .6); this.hemi.groundColor.setHex(0xa8714a).multiplyScalar(.16 + jour * .69 + rouge * .5);
    const F = this.scene.fog; F.color.copy(U.horizon.value); F.near = mele(mele(mele(160, 14, this.pluie), 12, this.sable), 4, this.brume); F.far = mele(mele(mele(this.loin || 1900, 430, this.pluie), 330, this.sable), 230, this.brume); this.dome.position.copy(cam);
    Cite.jour(nuit, this.scene); MAT.ville.emissiveIntensity = nuit * 1.15; for (const m of NUITS) m.emissiveIntensity = nuit * m.userData.nuit; MAT.halo.opacity = nuit * .8; MAT.lampe.color.setRGB(.25 + nuit * 2.2, .24 + nuit * 1.7, .2 + nuit); const mo = mouille.value; for (const m of [MAT.route, MAT.avenue, MAT.bitume]) { m.roughness = mele(.96, .5, mo); m.color.setScalar(mele(1, .5, mo)); m.envMapIntensity = .5 + mo * .42; } MAT.sol2.color.setScalar(mele(1, .74, mo)); MAT.piste.color.setScalar(mele(1, .7, mo)); MAT.eau.normalMap.offset.set(0, t * .02); MAT.mer.normalMap.offset.set(t * .006, t * .01); temps.value = t;
    if (force || t - this.envT > (rouge > .1 ? 16 : 45)) { this.envT = t; this.sol2.material.color.setHex(0x7a5a40).multiplyScalar(.1 + jour * .6); const o = this.rendu.toneMapping; this.rendu.toneMapping = THREE.NoToneMapping; const e = this.pm.fromScene(this.sc, 0, 1, 100); this.rendu.toneMapping = o; if (this.env) this.env.dispose(); this.env = e; this.scene.environment = e.texture; }
    if (force) Averse.force_ = true;
  },
};

/* L'ombre douce sous les véhicules et les passants, dessinée d'un coup. Les ombres des maisons et des arbres, elles, sont redessinées seulement quand on a avancé : c'est ce qui chauffait le plus le téléphone. */
const Ombres = {
  n: 0, N: 110, t: 9, X: 1e9, Z: 0,
  init(scene) {
    const T = toile(64, 128, (g, w, h) => { const D = g.createImageData(w, h), d = D.data; if (!d || !d.length) return; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = abs((i + .5) / w * 2 - 1), y = abs((j + .5) / h * 2 - 1), a = (1 - lisse(.45, 1, x)) * (1 - lisse(.74, 1, y)); d[(j * w + i) * 4 + 3] = 255 * a * (.82 + .18 * lisse(0, .7, x)); } g.putImageData(D, 0, 0); });
    const m = this.mat = new THREE.MeshBasicMaterial({ map: T, color: 0x000000, transparent: true, opacity: .66, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }); this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), m, this.N); this.m.frustumCulled = false; this.m.renderOrder = 1; this.m.count = 0; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(this.m); this.M = new THREE.Matrix4(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.q = new THREE.Quaternion(); this.P = V3(); this.S = V3();
  },
  /* l'ombre glisse un peu du côté opposé au soleil, d'autant plus que l'objet est haut */
  debut() { this.n = 0; const p = Ciel.sol.position, q = Ciel.sol.target.position, a = p.x - q.x, b = p.y - q.y, c = p.z - q.z, k = -1 / max(b, hypot(a, c) * .8, 1); this.dx = a * k; this.dz = c * k; },
  met(x, y, z, th, p, w, l, h = .75) { if (this.n >= this.N || Options.vives) return; this.m.setMatrixAt(this.n++, this.M.compose(this.P.set(x + this.dx * h, y + .035, z + this.dz * h), this.q.setFromEuler(this.E.set(-p, th, 0)), this.S.set(w, 1, l))); },
  fin(dt, f, force) {
    this.m.count = this.n; this.m.visible = this.n > 0; if (this.n) this.m.instanceMatrix.needsUpdate = true; this.mat.opacity = mele(.66, .42, max(Ciel.nuit, Ciel.pluie * .6, Ciel.brume * .7));
    const O = rendu.shadowMap; if (Options.vives) { O.autoUpdate = true; return; } O.autoUpdate = false; this.t += dt; if (O.enabled && (force || hypot(f.x - this.X, f.z - this.Z) > 6 || this.t > (Ciel.nuit > .8 ? 20 : 4))) { this.t = 0; this.X = f.x; this.Z = f.z; O.needsUpdate = true; }
  },
  /* ce qui bouge ne porte pas d'ombre calculée quand elle est posée */
  regle(G) { const v = Options.vives, f = o => { if (o.castShadow || o.userData.vif) { o.userData.vif = 1; o.castShadow = v; } }; if (G) { G.traverse(f); return; } soleilCabine.value = v ? .42 : .17; for (const o of scene.children) if (o.userData.vif) o.castShadow = v; /* les passants aussi, et le chauffeur assis dans sa cabine */ for (const k in Gens.T) if (Gens.T[k].m) Gens.T[k].m[0].castShadow = v; if (Gens.bassine) Gens.bassine.castShadow = v; if (Jeu.m) { for (const m of [Jeu.m, Jeu.r, Jeu.mr, ...Jeu.parcR.values(), ...[...Jeu.parc.values()].map(q => q.m)]) if (m) m.G.traverse(f); } this.t = 99; if (!v) rendu.shadowMap.needsUpdate = true; else this.m.visible = false; },
};
/* sans ombre calculée, le toit ne protège plus la cabine du soleil : on baisse le soleil direct à l'intérieur */
const soleilCabine = { value: .42 };
/* le plafonnier : chaud, doux, seulement dans la cabine */
const plafondCabine = { value: new THREE.Vector3() };
