'use strict';
/* ---- Éclats d'un accident : morceaux de verre et de tôle, étincelles ---- */
const Debris = {
  n: 60, i: 0, L: [],
  prepare() { const g = new THREE.TetrahedronGeometry(.026); this.v = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .2, metalness: .3 }), this.n); this.v.frustumCulled = false; const s = new THREE.InstancedMesh(new THREE.BoxGeometry(.006, .006, .09), new THREE.MeshBasicMaterial({ color: 0xffc35a }), this.n); s.frustumCulled = false; this.e = s; for (let i = 0; i < this.n; i++) { this.L.push({ t: 0 }); this.v.setColorAt(i, new THREE.Color([0xdfeaf0, 0x9aa3a8, 0x1a1c1e, 0xf08a1c, 0xc8d6de][i % 5])); } scene.add(this.v, s); this.o = new THREE.Object3D(); },
  jette(p, y, c, f) {
    if (!this.v) this.prepare(); const n = min(this.n, round(10 + f * 50)), q = [sin(c.th), cos(c.th)]; this.sol = c.y; for (let k = 0; k < n; k++) { const e = this.L[this.i = (this.i + 1) % this.n], a = Math.random() * TAU, v = 1 + Math.random() * (2 + f * 5); Object.assign(e, { x: p[0], y: y + (Math.random() - .5) * .5, z: p[1], vx: sin(a) * v + q[0] * f * 2, vy: 1 + Math.random() * (2 + f * 3), vz: cos(a) * v + q[1] * f * 2, r: Math.random() * 6, t: 2.4, h: .5 + Math.random() * .5, k: .4 + Math.random() }); } this.vit = 1;
  },
  maj(dt) {
    if (!this.vit) return; let reste = 0; const o = this.o; this.L.forEach((e, i) => { if (e.t > 0) { e.t -= dt; e.h -= dt; reste++; e.vy -= 9.8 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; if (e.y < this.sol + .03) { e.y = this.sol + .03; e.vy *= -.25; e.vx *= .5; e.vz *= .5; } } o.position.set(e.x || 0, e.y || 0, e.z || 0); o.rotation.set((e.r || 0) + e.t * 7, (e.r || 0) * 2 + e.t * 5, 0); o.scale.setScalar(e.t > 0 ? e.k * min(1, e.t * 2) : 0); o.updateMatrix(); this.v.setMatrixAt(i, o.matrix); o.scale.setScalar(e.h > 0 ? 1 : 0); if (e.h > 0) o.lookAt(e.x + e.vx, e.y + e.vy, e.z + e.vz); o.updateMatrix(); this.e.setMatrixAt(i, o.matrix); }); this.v.instanceMatrix.needsUpdate = this.e.instanceMatrix.needsUpdate = true; this.v.visible = this.e.visible = reste > 0; if (!reste) this.vit = 0;
  },
};
