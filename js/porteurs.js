'use strict';
/* Les bennes qui basculent : le camion ou la remorque lève sa caisse, le hayon s'ouvre, la charge coule et fait un tas au sol. */
const TAS_C = { gravier: 0x6a645a, minerai: 0x8a4c2a, sable: 0xc9a56a, laterite: 0xa4532c, cimentvrac: 0x9b9d9e };
const Vidage = {
  N: 150, o: null, tas: null, t: 0,
  init() {
    const g = new THREE.IcosahedronGeometry(1, 0), m = this.m = new THREE.InstancedMesh(g, MC.terre, this.N), k = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(k, 3)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = true; m.visible = false; this.P = Array.from({ length: this.N }, () => ({ v: 0 })); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = V3(); scene.add(m);
  },
  /* quoi : { m : modèle qui sait se lever, bas : [y, z] du bord arrière, w : demi-largeur, c : couleur } ; rend une promesse tenue quand tout est vidé */
  lance(q) {
    if (!MC.terre) MC.terre = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: true }); if (!this.m) this.init(); this.jette(); this.o = q; this.t = 0; this.n = 0; const C = new THREE.Color(q.c), T = new THREE.Color(), r = hasard(11); for (let i = 0; i < this.N; i++) { this.P[i].v = 0; T.copy(C).multiplyScalar(.7 + r() * .5); this.m.setColorAt(i, T); } this.m.instanceColor.needsUpdate = true; this.m.visible = true;
    const R = q.w * 1.15, g = new THREE.CircleGeometry(1, 30, 0, TAU); { const h = new THREE.PlaneGeometry(2 * R, 3, 18, 22).rotateX(-PI / 2), P = h.attributes.position, k = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const x = P.getX(i) / R, z = P.getZ(i) / 1.5, d = max(0, 1 - hypot(x, z)); P.setY(i, d > 0 ? d ** .8 * 1.05 * (.86 + r() * .25) : -.05); T.copy(C).multiplyScalar(.7 + r() * .5).toArray(k, i * 3); } h.setAttribute('color', new THREE.BufferAttribute(k, 3)); h.computeVertexNormals(); g.dispose(); this.tas = new THREE.Mesh(h, MC.terre); } this.tas.castShadow = this.tas.receiveShadow = true; this.tas.visible = false; const G = q.m.G; G.updateMatrixWorld(true); const p = V3(0, 0, q.bas[1] - 1.25).applyMatrix4(G.matrixWorld); this.sol = sol(p.x, p.z, p.y + 1); this.tas.position.set(p.x, this.sol, p.z); this.tas.rotation.y = G.rotation.y; scene.add(this.tas); this.vieux = 0; Son.souffle(3.2, 420, .07, 'bandpass'); Son.souffle(3.4, 130, .12, 'lowpass');
    return new Promise(f => { this.fini = f; });
  },
  jette() { if (this.tas) { this.tas.removeFromParent(); this.tas.geometry.dispose(); this.tas = null; } if (this.m) this.m.visible = false; if (this.o) { this.o.m.leve(0); this.o = null; } },
  get bloque() { return !!this.fini; },
  maj(dt) {
    if (this.tas && !this.o) { this.vieux += dt; const c = Jeu.c; if (this.vieux > 45 && hypot(c.x - this.tas.position.x, c.z - this.tas.position.z) > 60 || this.vieux > 400) this.jette(); } const q = this.o; if (!q) return; const T = this.t += dt, G = q.m.G; q.m.leve(T < 5.2 ? lisse(.1, 3.6, T) : 1 - lisse(5.2, 8.6, T));
    if (T > 1.5 && T < 4.7) { this.reste = (this.reste || 0) + dt * 75; G.updateMatrixWorld(true); while (this.reste > 1) { this.reste--; const p = this.P[this.n = (this.n + 1) % this.N], a = Math.random; p.p = V3((a() * 2 - 1) * q.w * .85, q.bas[0] + a() * .35, q.bas[1] - .1).applyMatrix4(G.matrixWorld); const s = -(1.1 + a() * .9); p.V = V3(sin(G.rotation.y) * s + (a() - .5) * .5, -.3, cos(G.rotation.y) * s + (a() - .5) * .5); p.v = 1; p.r = .035 + a() * a() * .085; p.a = a() * 6; } if (T - (this.bruitT || 0) > .28 || T < (this.bruitT || 0)) { this.bruitT = T; Son.souffle(.4, 900 + Math.random() * 700, .1, 'bandpass'); } }
    const k = lisse(1.9, 4.7, T); this.tas.visible = k > .02; this.tas.scale.set(.45 + .55 * k, max(.02, k), .45 + .55 * k); let vif = 0; for (let i = 0; i < this.N; i++) { const p = this.P[i]; if (p.v) { p.V.y -= 9.8 * dt; p.p.addScaledVector(p.V, dt); p.a += dt * 7; if (p.p.y < this.sol + .12 + k * .5) p.v = 0; else vif++; } this.E.setScalar(p.v ? p.r : 0); this.Q.setFromAxisAngle(V3(.6, .5, .62), p.a || 0); this.m.setMatrixAt(i, this.M.compose(p.p || V3(), this.Q, this.E)); } this.m.instanceMatrix.needsUpdate = true;
    if (T > 5 && this.fini) { const f = this.fini; this.fini = null; f(); } if (T > 8.7) { q.m.leve(0); if (q.m.charge) q.m.charge(null); this.m.visible = false; this.o = null; }
  },
};
