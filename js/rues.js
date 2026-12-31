'use strict';
/* Les grandes rues comme sur les photos de Bamako : terre-plein planté au milieu des avenues, bordures peintes, trottoirs en pavés, lampadaires doubles et feux tricolores. */

/* ---- Le terre-plein : la chaussée s'écarte de 1,30 m de chaque côté, sauf devant les entrées, les ponts, les échangeurs et les carrefours ---- */
const TP = 1.3; for (const e of ARETES) if (e.ville && e.k && e.cl < 3 && !e.piste && !e.larges) {
  const non = [[-9, e.ta + 30], [e.L - e.tb - 30, e.L + 9]]; for (const [a, b] of e.ponts) non.push([a - 46, b + 46]); if (e.vols) for (const q of e.vols) { const s = q.sens > 0 ? q.d : e.L - q.d; non.push(q.sens > 0 ? [-9, s + 62] : [s - 62, e.L + 9]); }
  for (const l of e.ville.lieux) if (l.e === e && l.type !== 'marche') { const r = l.type in TERRAINS_VILLE ? 13 : 60; non.push([l.s - r, l.s + r]); } for (const q of e.ilots || []) non.push([q.s - q.l - q.t - 12, q.s + q.l + q.t + 12]); for (const q of e.sites) if (q.type !== 'pont') non.push([q.s - 70, q.s + 70]);
  non.sort((a, b) => a[0] - b[0]); let s = 0; const met = (a, b) => { if (b - a < 46) return; /* une coupure tous les 230 mètres pour faire demi-tour */ const n = max(1, round((b - a) / 230)), l = (b - a - (n - 1) * 24) / n; for (let i = 0; i < n; i++) { const u = a + i * (l + 24); (e.ilots ||= []).push({ s: u + l / 2, m: TP, l: l / 2 - 13, t: 13, tp: 1 }); } };
  for (const [a, b] of non) { if (a > s) met(s, a); s = max(s, b); }
}
const Rues = {
  /* un quadrilatère à plat ou debout, avec sa normale */
  face(F, mat, P, n, k, u = 2) { const M = F.m[mat] ||= { p: [], n: [], u: [], c: [] }, [a, b, c, d] = P, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], bon = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] > 0; for (const q of bon ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) { M.p.push(q[0], q[1], q[2]); M.n.push(n[0], n[1], n[2]); M.u.push(q[0] / u, (n[1] ? q[2] : q[1]) / u); M.c.push(k[0], k[1], k[2]); } },
  NB: [[.84, .81, .73], [.06, .062, .066]].map(k => k), RB: [[.84, .81, .73], [.55, .045, .03]],
  /* la bordure peinte le long de la route : dos vers le trottoir (c = 1 à gauche, -1 à droite), blocs d'un mètre */
  bordure(F, e, s0, s1, w, c, h, k, ep = .2) { const n = max(1, round((s1 - s0) / 1.05)); let a = null; for (let i = 0; i <= n; i++) { const s = mele(s0, s1, i / n), p = surRoute(e, s), C = cos(p.th), S = sin(p.th), W = w(s) * c, V = W + c * ep, b = [[p.x + C * W, p.h + h, p.z - S * W], [p.x + C * V, p.h + h, p.z - S * V], [p.x + C * W, p.h - .32, p.z - S * W]]; if (a) { const q = k[(floor(s0 / 1.05) + i) & 1]; this.face(F, 'uni', [a[2], b[2], b[0], a[0]], ep > 0 ? [-C * c, 0, S * c] : [C * c, 0, -S * c], q.map(v => v * .86)); this.face(F, 'uni', [a[0], b[0], b[1], a[1]], [0, 1, 0], q); } a = b; } },
  peinte(e, s) { const p = surRoute(e, s); for (const [n, q] of RONDS) if (q.k === 'independance' && hypot(n.x - p.x, n.z - p.z) < 260) return this.RB; return this.NB; },
  /* le terre-plein d'un morceau de route */
  terrePlein(g, F, e, a, b) {
    for (const q of e.ilots) {
      if (!q.tp) continue; const s0 = max(a, q.s - q.l - q.t + 3.4), s1 = min(b, q.s + q.l + q.t - 3.4); if (s1 - s0 < 1) continue; const k = this.peinte(e, q.s), W = s => max(.12, med(e, s) - .3); for (const c of [1, -1]) this.bordure(F, e, s0, s1, W, c, .2, k, -.2);
      const R = paysDe(surRoute(e, q.s).x, surRoute(e, q.s).z), sec = R.sab > .45, v = teinte(sec ? R.a : 0x7f9450), t = teinte(sec ? R.l : 0x8d7b4c), P = [], N = [], K = [], M = [], I = [], n = max(1, round((s1 - s0) / 3)); for (let i = 0; i <= n; i++) { const s = mele(s0, s1, i / n), p = surRoute(e, s), C = cos(p.th), S = sin(p.th), w = max(.02, W(s) - .18); for (const c of [1, 0, -1]) { P.push(p.x + C * w * c, p.h + (c ? .16 : .27), p.z - S * w * c); N.push(0, 1, 0); const j = des(s, c * 3 + e.i); K.push(...(j < .3 ? t : v)); M.push(sec ? 0 : 1, sec ? 1 : 0); } if (i < n) for (const o of [0, 1]) { const u = i * 3 + o; I.push(u, u + 1, u + 3, u + 1, u + 4, u + 3); } }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); G.setAttribute('mel', new THREE.Float32BufferAttribute(M, 2)); G.setIndex(I); const m = new THREE.Mesh(G, MAT.sol2); m.receiveShadow = true; g.add(m);
    }
  },
  /* ce qui pousse dessus : un palmier, un neem, des buissons taillés entre les deux */
  plante(e, s, met, R) { if (!e.ilots || med(e, s) < TP - .05) return; const p = surRoute(e, s), i = floor(s / 9), y = p.h + .1, a = des(i, e.i), sec = R.sab > .45; if (floor(s / 9) === floor((s - 8) / 9)) return; if (i % 3 === 0) met(sec ? 'dattier' : 'palmier', p.x, p.z, .62 + a * .16, 1, y); else if (i % 3 === 1) met(R.rue(.1), p.x, p.z, .46 + a * .12, 1, y); else if (!sec) for (const d of [-2.4, 0, 2.4]) met('buisson2', p.x + sin(p.th) * d, p.z + cos(p.th) * d, .42, .95, y); },
  /* le lampadaire double, au milieu */
  lampe2(z, F, x, y, zz, th) { F.add('uni', rond(.11, 8.8, 8, .07), { p: [x, y + 4.4, zz], c: 0x8b9094 }); F.add('uni', rond(.2, .5, 8), { p: [x, y + .3, zz], c: 0x6d7276 }); for (const k of [0, PI]) { const s = sin(th + k), c = cos(th + k); F.add('uni', rond(.045, 2.3, 6), { p: [x + s * 1.05, y + 9.02, zz + c * 1.05], r: [PI / 2 - .22, th + k, 0], c: 0x8b9094 }); F.add('uni', bloc(.34, .13, .78, .05, 1), { p: [x + s * 2.35, y + 9.32, zz + c * 2.35], r: [-.12, th + k, 0], c: 0xb9bdbf }); F.add('lampe', boite(.26, .05, .6), { p: [x + s * 2.35, y + 9.23, zz + c * 2.35], r: [-.12, th + k, 0] }); F.add('halo', new THREE.PlaneGeometry(26, 26), { p: [x + s * 4.4, y + .3, zz + c * 4.4], r: [-PI / 2, 0, 0] }); } z.o.push({ x, z: zz, c: 1, s: 0, w: .14, l: .14 }); },
};

/* ---- Les feux tricolores des grands carrefours. Les voitures s'arrêtent, et une caméra note celui qui passe au rouge. ---- */
const Feux = {
  t: 0, N: NOEUDS.filter(n => n.ville && n.R && n.type !== 'rond' && n.type !== 'porte' && !n.vol && n.bras.filter(b => b.e.k).length > 2 && !n.bras.some(b => (b.e.vols || []).some(v => v.sens > 0 ? b.sens > 0 : b.sens < 0))),
  init() { for (const n of this.N) { const a = n.bras.find(b => b.e.k).th; n.feux = { dec: n.i * 7 % 38, g: new Map(n.bras.map(b => [b, abs(cos(b.th - a)) > .7 ? 0 : 1])) }; } },
  /* 0 rouge, 1 orange, 2 vert */
  couleur(n, b) { const u = (this.t + n.feux.dec + n.feux.g.get(b) * 19) % 38; return u < 14 ? 2 : u < 17 ? 1 : 0; },
  bras: (e, n) => n.bras.find(b => b.e === e),
  /* pour le trafic : la distance avant la ligne, si on doit s'y arrêter */
  arret(a, n, reste) { const b = n.bras.find(q => q.e === a.e && q.sens === -a.sens); if (!b) return 1e9; const c = this.couleur(n, b), d = reste - LONGS[a.k] / 2 - 6.6; return c === 2 || d < -2.5 || c === 1 && d < a.v * a.v / 9 ? 1e9 : max(0, d); },
  pose(z, n) {
    const { F } = z, L = []; for (const b of n.bras) {
      const e = b.e, t = b.trim + 6.4; if (e.L < t + 30 || e.piste) continue; const s = b.sens > 0 ? t : e.L - t, p = surRoute(e, s), K = e.k + med(e, s), C = cos(p.th) * b.sens, S = sin(p.th) * b.sens, X = w => p.x + C * w, Z = w => p.z - S * w, y = p.h - .1, th = p.th + (b.sens > 0 ? 0 : PI), fx = sin(th), fz = cos(th), w = 8.75 + K; /* face aux voitures qui arrivent */
      if (Decor.surLaRoute(X(w), Z(w), 6)) continue; F.add('uni', rond(.1, 6.1, 8, .075), { p: [X(w), y + 3.05, Z(w)], c: 0x3c4043 }); F.add('uni', rond(.17, .4, 8), { p: [X(w), y + .2, Z(w)], c: 0xe0b020 }); const l = 3.9; F.add('uni', rond(.06, l, 6), { p: [X(w - l / 2), y + 6.02, Z(w - l / 2)], r: [0, th, PI / 2], c: 0x3c4043 }); z.o.push({ x: X(w), z: Z(w), c: 1, s: 0, w: .14, l: .14 });
      for (const [u, h, k] of [[w, 2.75, 1], [w - l, 5.55, 1.3]]) { F.add('uni', bloc(.36 * k, 1.02 * k, .24, .05, 1), { p: [X(u), y + h, Z(u)], r: [0, th, 0], c: 0x17191a }); for (let i = 0; i < 3; i++) { const Y = y + h + (1 - i) * .31 * k, x = X(u) + fx * .135, zz = Z(u) + fz * .135; F.add('uni', new THREE.CylinderGeometry(.135 * k, .135 * k, .16, 10, 1, true, PI / 2, PI), { p: [x + fx * .06, Y + .01, zz + fz * .06], r: [PI / 2, th, 0], c: 0x17191a }); L.push([x, Y, zz, th, k, b, i]); } }
    }
    if (!L.length) return; const M = new THREE.InstancedMesh(new THREE.CircleGeometry(.12, 14), MAT.feu ||= new THREE.MeshBasicMaterial({ toneMapped: false }), L.length), o = new THREE.Object3D(), c = new THREE.Color(0, 0, 0); L.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.y = q[3]; o.scale.setScalar(q[4]); o.updateMatrix(); M.setMatrixAt(i, o.matrix); M.setColorAt(i, c); }); M.computeBoundingSphere(); z.g.add(M); n.feux.L = L; n.feux.M = M; n.feux.v = '';
  },
  COUL: [[1, .06, .03], [1, .55, .02], [.05, .95, .3]],
  maj(dt, p, c, jeu) {
    this.t += dt; if (++this.k % 6 === 0) for (const n of this.N) { const q = n.feux; if (!q.M || !q.M.parent) continue; const v = n.bras.map(b => this.couleur(n, b)).join(''); if (v === q.v) continue; q.v = v; const k = this.c ||= new THREE.Color(); q.L.forEach((l, i) => { const e = this.couleur(n, l[5]), on = e === l[6]; k.setRGB(...this.COUL[l[6]].map(x => on ? x : x * .07 + .012)); q.M.setColorAt(i, k); }); q.M.instanceColor.needsUpdate = true; }
    if (!p || !c || p.d > 9) { this.av = null; return; } /* le joueur passe-t-il la ligne au rouge ? */
    const sens = cos(c.th - p.th) > 0 ? 1 : -1, n = sens > 0 ? p.e.b : p.e.a; if (!n.feux || c.v < 1) { this.av = null; return; } const b = n.bras.find(q => q.e === p.e && q.sens === -sens); if (!b) return; const d = (sens > 0 ? p.e.L - p.s : p.s) - b.trim - 5.9 - 2.5, a = this.av; this.av = [n, d]; if (a && a[0] === n && a[1] > 0 && d <= 0) { const u = this.couleur(n, b); if (!u && (this.der || 0) < this.t - 20 && (this.t + n.feux.dec + n.feux.g.get(b) * 19) % 38 > 18.2) { this.der = this.t; Partie.amende('feu rouge grillé', 15000); if (jeu.flash !== undefined) jeu.flash = jeu.t + 2; } }
  }, k: 0,
};
Feux.init();
