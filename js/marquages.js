'use strict';
/* Le marquage au sol des carrefours et des ronds-points : bords, flèches, cédez-le-passage, stops, îlots, zébras, trottoirs. */
const BLANC = [.86, .84, .78], JAUNE_R = [.93, .66, .08], ANNEAU = { ile: 9.6, pave: 14.4, bord: 25.7, voie: 19.8 };

const Peinture = {
  /* un triangle à plat, tourné vers le ciel */
  tri(F, mat, a, b, c, k, kb = k, kc = k) {
    const M = F.m[mat] ||= { p: [], n: [], u: [], c: [] }; if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) { [b, c] = [c, b]; [kb, kc] = [kc, kb]; }
    for (const [p, q] of [[a, k], [b, kb], [c, kc]]) { M.p.push(p[0], p[1], p[2]); M.n.push(0, 1, 0); M.u.push(p[0] / 2, p[2] / 2); M.c.push(q[0], q[1], q[2]); }
  },
  quad(F, mat, a, b, c, d, k) { this.tri(F, mat, a, b, c, k); this.tri(F, mat, a, c, d, k); },
  /* une bande de largeur w le long d'une ligne de points [x, y, z] ; tirets : [plein, vide] */
  bande(F, P, w, k = BLANC, tirets = null, mat = 'marque') {
    if (tirets) { const [a, b] = tirets, L = this.pas(P, a < 1 ? a / 4 : a < 2 ? .25 : .5); let q = [], d = 0; for (let i = 0; i < L.length; i++) { if (i) d += hypot(L[i][0] - L[i - 1][0], L[i][2] - L[i - 1][2]); if (d % (a + b) < a) q.push(L[i]); else if (q.length) { if (q.length > 1) this.bande(F, q, w, k, null, mat); q = []; } } if (q.length > 1) this.bande(F, q, w, k, null, mat); return; }
    let av = null; for (let i = 0; i < P.length; i++) { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = (b[2] - a[2]) / l * w / 2, nz = -(b[0] - a[0]) / l * w / 2, q = [[P[i][0] + nx, P[i][1], P[i][2] + nz], [P[i][0] - nx, P[i][1], P[i][2] - nz]]; if (av) this.quad(F, mat, av[0], av[1], q[1], q[0], k); av = q; }
  },
  /* redécoupe une ligne tous les p mètres */
  pas(P, p) { const L = [P[0]]; let r = p; for (let i = 1; i < P.length; i++) { let a = P[i - 1]; const b = P[i]; let l = hypot(b[0] - a[0], b[2] - a[2]); while (l >= r) { const t = r / l; a = [mele(a[0], b[0], t), mele(a[1], b[1], t), mele(a[2], b[2], t)]; L.push(a); l -= r; r = p; } r -= l; } L.push(P[P.length - 1]); return L; },
  /* une forme dessinée en mètres (v en avant, u à droite), posée par f(u, v) */
  forme(F, pts, f, k = BLANC, mat = 'marque') { const T = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []); for (const [a, b, c] of T) this.tri(F, mat, f(...pts[a]), f(...pts[b]), f(...pts[c]), k); },
  /* flèches réglementaires : tout droit, à droite, à gauche, ou deux directions */
  fleche(F, sens, f, k) {
    const D = (s, v0 = 0) => [[-.09, v0], [.09, v0], [.09, 3.4], [.34, 3.4], [0, 5], [-.34, 3.4], [-.09, 3.4]], T = s => { const P = [[-.09, 0], [.09, 0], [.09, 2.2], [.3, 2.75], [.62, 2.95], [.62, 2.55], [1.5, 3.1], [.62, 3.65], [.62, 3.25], [.16, 3], [-.09, 2.3]]; return s > 0 ? P : P.map(([u, v]) => [-u, v]).reverse(); };
    if (sens.includes('d')) this.forme(F, D(), f, k); if (sens.includes('r')) this.forme(F, T(1), f, k); if (sens.includes('g')) this.forme(F, T(-1), f, k);
  },
  STOP: { S: [[0, 0, .5, 0], [.5, 0, .5, .9], [.5, .9, 0, .9], [0, .9, 0, 1.8], [0, 1.8, .5, 1.8]], T: [[.25, 0, .25, 1.8], [0, 1.8, .5, 1.8]], O: [[0, 0, .5, 0], [.5, 0, .5, 1.8], [.5, 1.8, 0, 1.8], [0, 1.8, 0, 0]], P: [[0, 0, 0, 1.8], [0, 1.8, .5, 1.8], [.5, 1.8, .5, .9], [.5, .9, 0, .9]] },
  mot(F, t, f, k) { let u = -(t.length * .78 - .28) / 2; for (const c of t) { for (const [a, b, p, q] of this.STOP[c]) { const h = abs(b - q) < .01; this.forme(F, h ? [[u + min(a, p) - .07, b - .11], [u + max(a, p) + .07, b - .11], [u + max(a, p) + .07, b + .11], [u + min(a, p) - .07, b + .11]] : [[u + a - .07, min(b, q)], [u + a + .07, min(b, q)], [u + a + .07, max(b, q)], [u + a - .07, max(b, q)]], f, k); } u += .78; } },
};

Object.assign(Decor, {
  matieresMarquage() {
    /* la peinture s'écaille et prend la poussière ; les pavés sont autobloquants */
    MAT.marque = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); MAT.marque.onBeforeCompile = s => { s.uniforms.murs = { value: IMG.murs }; s.uniforms.mouille = mouille; s.vertexShader = 'varying vec2 vPx;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPx=position.xz;'); s.fragmentShader = 'varying vec2 vPx;uniform sampler2D murs;uniform float mouille;\n' + s.fragmentShader.replace('#include <map_fragment>', 'float us=texture2D(murs,vPx*.33).b*.6+texture2D(murs,vPx.yx*.071+.4).b*.4,fi=texture2D(murs,vPx*1.7).b;diffuseColor.a*=mix(.55,.96,smoothstep(.26,.5,us))*smoothstep(.12,.34,fi+us*.3);diffuseColor.rgb*=.8+.35*us;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.22,mouille);'); };
    const pv = toile(512, 512, (g, w, h) => { const r = hasard(12); g.fillStyle = '#6d6459'; g.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const v = 168 + r() * 46 | 0; g.fillStyle = `rgb(${v},${v * .93 | 0},${v * .84 | 0})`; g.fillRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28); } grain(g, w, h, 9000, .16, r, 1.6); }, { rep: 1, ani: 4 });
    MAT.pave = new THREE.MeshLambertMaterial({ map: pv, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  },
  /* une bordure de béton, blanche et noire ou grise, le long d'une ligne ; dedans : côté où monte le trottoir */
  bordure(F, P, h, l, damier) { const L = Peinture.pas(P, 1), n = L.length; for (let i = 0; i + 1 < n; i++) { const a = L[i], b = L[i + 1], d = hypot(b[0] - a[0], b[2] - a[2]); if (d < .08) continue; F.add('uni', boite(l, h + .3, d + .02), { p: [(a[0] + b[0]) / 2, a[1] + h / 2 - .15, (a[2] + b[2]) / 2], r: [0, atan2(b[0] - a[0], b[2] - a[2]), 0], c: damier ? (i % 2 ? 0x2a2b2c : 0xe9e5da) : i % 3 ? 0xb9b2a5 : 0xaea79a }); } },
  panneauRond(z, x, y, zz, th, k, h = 2.4) { const F = z.F; F.add('uni', rond(.04, h, 6), { p: [x, y + h / 2, zz], c: 0x8b8e90 }); MAT['pn_' + k] ||= new THREE.MeshLambertMaterial({ map: toile(128, 128, g => { g.clearRect(0, 0, 128, 128); g.beginPath(); if (k === 'cedez') { g.moveTo(8, 14); g.lineTo(120, 14); g.lineTo(64, 118); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 15; g.lineJoin = 'round'; g.strokeStyle = '#c8261c'; g.stroke(); return; } g.arc(64, 64, 60, 0, 7); g.fillStyle = '#1f55b0'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.beginPath(); g.arc(64, 64, 55, 0, 7); g.stroke(); g.strokeStyle = g.fillStyle = '#fff'; if (k === 'tourne') { for (let i = 0; i < 3; i++) { g.save(); g.translate(64, 64); g.rotate(-i * TAU / 3); g.lineWidth = 11; g.beginPath(); g.arc(0, 0, 29, .5, 1.95, false); g.stroke(); g.save(); g.rotate(.42); g.translate(29, 0); g.beginPath(); g.moveTo(-15, 4); g.lineTo(15, 4); g.lineTo(0, -19); g.fill(); g.restore(); g.restore(); } } else { g.translate(64, 64); g.rotate(PI * .75); g.fillRect(-6, -14, 12, 42); g.beginPath(); g.moveTo(-22, -8); g.lineTo(22, -8); g.lineTo(0, -38); g.fill(); } }), alphaTest: .5, side: THREE.DoubleSide }); const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), MAT['pn_' + k]); m.position.set(x + sin(th) * .05, y + h, zz + cos(th) * .05); m.rotation.y = th; z.g.add(m); },

  /* ---- Un rond-point complet ---- */
  marqueRond(z, n) {
    const { F } = z, y = n.h + .03, Y = y + .02, B = n.bras.filter(b => !b.e.piste).slice().sort((a, b) => (a.th + TAU * 2) % TAU - (b.th + TAU * 2) % TAU), at = (a, r, h = Y) => [n.x + sin(a) * r, h, n.z + cos(a) * r], arc = (r, a, b, h = Y) => { const k = max(2, Math.ceil(abs(b - a) * r / .8)), L = []; for (let i = 0; i <= k; i++) L.push(at(mele(a, b, i / k), r, h)); return L; }, G = ANNEAU, demi = b => 3.55 + this.largeur(b.e, b.sens > 0 ? 33 : b.e.L - 33) + med(b.e, b.sens > 0 ? 33 : b.e.L - 33);
    /* l'anneau pavé que les remorques peuvent mordre, sa bordure et ses lignes */
    for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, b = (i + 1) / 72 * TAU; Peinture.quad(F, 'pave', at(a, G.ile - .3, y + .1), at(b, G.ile - .3, y + .1), at(b, G.pave, y + .07), at(a, G.pave, y + .07), [.52, .3, .22]); } this.bordure(F, arc(G.ile, 0, TAU, y + .02), .42, .32, true); this.bordure(F, arc(G.pave, 0, TAU, y - .02), .1, .26, false);
    Peinture.bande(F, arc(G.pave + .55, 0, TAU), .16); Peinture.bande(F, arc(G.voie, 0, TAU), .14, BLANC, [2.6, 3.2]);
    if (!B.length) return; const m = B.length;
    for (let i = 0; i < m; i++) {
      const b = B[i], c = B[(i + 1) % m]; let g = c.th - b.th; while (g <= .01) g += TAU; if (m === 1) g = TAU; const h0 = demi(b), h1 = demi(c), d0 = asin((h0 + .5) / 31), d1 = asin((h1 + .5) / 31), e0 = d0 + .36, e1 = d1 + .36;
      /* le trottoir entre deux rues : il s'évase pour laisser entrer et sortir */
      const R = a => { const u = a - d0, v = g - d1 - a, f = (q, l) => 5.7 * Math.pow(1 - serre(q / l, 0, 1), 1.9); return min(31.4, G.bord + f(u, e0 - d0) + f(v, e1 - d1)); }, k = max(6, Math.ceil((g - d0 - d1) * 28)), P = [], X = []; if (g - d0 - d1 > .12) { for (let j = 0; j <= k; j++) { const a = mele(d0, g - d1, j / k); P.push(at(b.th + a, R(a), y)); X.push(at(b.th + a, 33.6, y + .1)); }
        for (let j = 0; j < k; j++) { const h = p => [p[0], y + .13, p[2]]; Peinture.quad(F, 'pave', h(P[j]), h(P[j + 1]), X[j + 1], X[j], [.74, .66, .56]); const q = p => [p[0] + (p[0] - n.x) * .035, y - .5, p[2] + (p[2] - n.z) * .035]; Peinture.quad(F, 'pave', X[j], X[j + 1], q(X[j + 1]), q(X[j]), [.5, .42, .34]); }
        this.bordure(F, P.map(p => [p[0], y, p[2]]), .15, .28, g > 1.2); Peinture.bande(F, P.map(p => { const l = hypot(p[0] - n.x, p[2] - n.z), t = (l - .75) / l; return [n.x + (p[0] - n.x) * t, Y, n.z + (p[2] - n.z) * t]; }), .16);
        /* arbres et lampadaires sur les grands trottoirs */ if (g > 1.5) for (const t of [.5]) { const a = b.th + mele(e0, g - e1, t), q = at(a, 30.2, y + .1); if (!this.surLaRoute(q[0], q[2], 4)) this.lampadaire(z, F, q[0], q[1], q[2], a + PI); } }
      /* flèches de l'anneau, au milieu de chaque arc */
      for (const [r, q] of [[17.35, -.1], [22.6, .1]]) { const a0 = b.th + g / 2 + q - 2.4 / r; if (g > .9) Peinture.fleche(F, 'd', (u, v) => at(a0 + v / r, r + u), BLANC); }
    }
    for (const b of B) {
      const e = b.e, s0 = b.sens > 0 ? 34 : e.L - 34, M = med(e, s0), h = demi(b), gros = e.k > 0 && M === 0, D = d => surRoute(e, b.sens > 0 ? d : e.L - d), S = b.sens, au = (d, l, dy = .02) => { if (d < 31) { const c = cos(b.th), q = sin(b.th); return [n.x + q * d + c * l, Y, n.z + c * d - q * l]; } const p = D(d); return [p.x + cos(p.th) * l * S, p.h + dy, p.z - sin(p.th) * l * S]; };
      /* entrée : large pointillé du cédez-le-passage ; sortie : fin pointillé */
      const a0 = asin(min(.9, (gros ? 1.7 : .7) / 26)) + (M ? asin(M / 26) : 0), a1 = asin((h + .4) / 31) + .3; Peinture.bande(F, arc(G.bord + .1, b.th + a0, b.th + a1), .5, BLANC, [.55, .5]); Peinture.bande(F, arc(G.bord + .1, b.th - a1, b.th - a0), .14, BLANC, [.9, 1.1]);
      if (e.L < 60) continue;
      /* îlot séparateur : deux morceaux de part et d'autre du passage piéton */
      if (!M) { const w = gros ? 1.5 : .62, L = [[26.7, w * 1.35], [31, w]], L2 = [[36.4, w * .8], [gros ? 45 : 42, .12]]; for (const T of [L, L2]) { const [[d0, w0], [d1, w1]] = T, q = [au(d0, -w0), au(d0, w0), au(d1, w1), au(d1, -w1)]; Peinture.bande(F, [...q, q[0]], .14); if (gros) { const up = p => [p[0], p[1] + .11, p[2]], i = (d, l) => up(au(d, l)); this.bordure(F, [au(d0 + .3, -w0 + .3), au(d0 + .3, w0 - .3), au(d1 - .3, max(.05, w1 - .3)), au(d1 - .3, -max(.05, w1 - .3)), au(d0 + .3, -w0 + .3)], .14, .2, true); Peinture.quad(F, 'pave', i(d0 + .3, -w0 + .3), i(d0 + .3, w0 - .3), i(d1 - .3, max(.05, w1 - .3)), i(d1 - .3, -max(.05, w1 - .3)), [.72, .64, .54]); } else for (let d = d0 + .5; d < d1 - .7; d += 1.15) { const w = mele(w0, w1, (d - d0) / (d1 - d0)) - .1; Peinture.bande(F, [au(d + .5, -w), au(d, 0), au(d + .5, w)], .2); } }
        if (gros) { const p = au(44.2, 0); this.panneauRond(z, p[0], p[1], p[2], b.th, 'contourne', 1.5); } }
      /* sur la rue : triangle peint, flèches des files, panneaux */
      const l = gros || M ? [1.85, 5.25] : [1.75]; for (const q of l) { const f = d0 => (u, v) => au(d0 - v, (q + M) + u); Peinture.bande(F, [[-.55, 2.6], [.55, 2.6], [0, 0], [-.55, 2.6]].map(([u, v]) => f(48.5)(u, v)), .17); if (e.L > 90 && l.length > 1) Peinture.fleche(F, q < 3 ? 'dg' : 'dr', f(63), BLANC); }
      if (e.cl < 4) { const w = h + 2.6 + (e.k ? 0 : .6), p = au(37.6, w), pp = au(33.2, w); if (!this.surLaRoute(p[0], p[2], 5.2)) { this.panneauRond(z, p[0], p[1] - .2, p[2], b.th, 'cedez', 2.5); } if (!this.surLaRoute(pp[0], pp[2], 5.2)) this.panneauRond(z, pp[0], pp[1] - .2, pp[2], b.th, 'tourne', 2.5); }
    }
  },

  /* ---- Un carrefour : bords arrondis, axes, flèches, stop ou cédez-le-passage ---- */
  marqueCroix(z, n) {
    const { F } = z, B = n.bras.filter(b => !b.e.piste).slice().sort((a, b) => (a.th + TAU * 2) % TAU - (b.th + TAU * 2) % TAU); if (B.length < 3) return; const Y = n.h + .026, rang = b => b.e.cl - (b.e.k ? .5 : 0), I = new Map();
    for (const b of B) { const e = b.e, S = b.sens, t = b.trim, s = S > 0 ? t : e.L - t, M = med(e, s), h = 3.2 + this.largeur(e, s), au = (d, l) => { const p = surRoute(e, S > 0 ? d : e.L - d); return [p.x + cos(p.th) * l * S, d <= t + .1 ? Y : p.h + .02, p.z - sin(p.th) * l * S]; }, p0 = au(t, 0), p1 = au(t + 1, 0); I.set(b, { M, h, au, t, dir: [p1[0] - p0[0], p1[2] - p0[2]] }); }
    /* le bord blanc suit l'arrondi, d'une rue à la suivante */
    const courbe = (a, da, b, db) => { const l = hypot(b[0] - a[0], b[2] - a[2]) * .42, L = []; for (let i = 0; i <= 12; i++) { const t = i / 12, u = 1 - t, f = j => u * u * u * a[j] + 3 * u * u * t * (a[j] - da[j ? 1 : 0] * l) + 3 * u * t * t * (b[j] - db[j ? 1 : 0] * l) + t * t * t * b[j]; L.push([f(0), Y, f(2)]); } return L; };
    for (let i = 0; i < B.length; i++) { const b = B[i], c = B[(i + 1) % B.length], p = I.get(b), q = I.get(c); let g = c.th - b.th; if (g <= 0) g += TAU; if (g < .35) continue; const A = p.au(p.t, p.h + p.M), Z = q.au(q.t, -q.h - q.M); Peinture.bande(F, courbe(A, p.dir, Z, q.dir), .14); if (g > 4.2) continue;
      /* le coin de rue : bordure et pavés qui recouvrent le goudron en trop */
      const n1 = [p.dir[1], -p.dir[0]], n2 = [q.dir[1], -q.dir[0]], ex = (r, m, w) => [r[0] + m[0] * w, r[1], r[2] + m[1] * w], C1 = courbe(ex(A, n1, .5), p.dir, ex(Z, n2, -.5), q.dir), X = C1.map((r, j) => { const a = C1[max(0, j - 1)], b = C1[min(C1.length - 1, j + 1)], l = hypot(b[0] - a[0], b[2] - a[2]) || 1, w = j === 0 || j === C1.length - 1 ? 2.4 : 3.1; let nx = (b[2] - a[2]) / l, nz = -(b[0] - a[0]) / l; if (nx * (r[0] - n.x) + nz * (r[2] - n.z) < 0) { nx = -nx; nz = -nz; } return [r[0] + nx * w, r[1] + .05, r[2] + nz * w]; });
      this.bordure(F, C1, .12, .26, false); for (let j = 0; j + 1 < C1.length; j++) { const h = r => [r[0], r[1] + .115, r[2]], bas = r => [r[0], r[1] - .5, r[2]]; Peinture.quad(F, 'pave', h(C1[j]), h(C1[j + 1]), h(X[j + 1]), h(X[j]), [.74, .66, .56]); if (j === 0) Peinture.quad(F, 'pave', h(C1[0]), h(X[0]), bas(X[0]), bas(C1[0]), [.5, .42, .34]); if (j === C1.length - 2) Peinture.quad(F, 'pave', h(X[j + 1]), h(C1[j + 1]), bas(C1[j + 1]), bas(X[j + 1]), [.5, .42, .34]); Peinture.quad(F, 'pave', h(X[j]), h(X[j + 1]), bas(X[j + 1]), bas(X[j]), [.5, .42, .34]); } }
    /* la voie principale garde son axe ; les autres s'arrêtent */
    let axe = null; for (const a of B) for (const c of B) { if (a === c) continue; const v = abs(tourne(c.th - a.th - PI)), s = rang(a) + rang(c) + v * 1.6; if (v < .75 && (!axe || s < axe.s)) axe = { a, c, s }; } const prio = b => axe && (b === axe.a || b === axe.c);
    if (axe) { const p = I.get(axe.a), q = I.get(axe.c); if (!p.M && !q.M) { const L = courbe(p.au(p.t, 0), p.dir, q.au(q.t, 0), q.dir); if (axe.a.e.k && axe.c.e.k) { for (const o of [-3.66, 3.66]) Peinture.bande(F, courbe(p.au(p.t, o), p.dir, q.au(q.t, -o), q.dir), .12, BLANC, [1.2, 1.6]); } Peinture.bande(F, L, .13, BLANC, [1, 1]); } }
    /* grande avenue contre grande avenue : le quadrillage jaune qu'il ne faut pas bloquer */
    if (B.length === 4 && B.every(b => b.e.k) && B.every(b => !I.get(b).M) && n.poly) { const R = 5.6, a0 = B[0].th; const f = (u, v) => [n.x + cos(a0) * u + sin(a0) * v, Y, n.z - sin(a0) * u + cos(a0) * v]; Peinture.bande(F, [f(-R, -R), f(R, -R), f(R, R), f(-R, R), f(-R, -R)], .16, JAUNE_R); for (let k = -R * 2 + 1.6; k < R * 2; k += 1.6) { const u0 = max(-R, k - R), u1 = min(R, k + R); Peinture.bande(F, [f(u0, k - u0), f(u1, k - u1)], .1, JAUNE_R); Peinture.bande(F, [f(u0, u0 - k), f(u1, u1 - k)], .1, JAUNE_R); } }
    for (const b of B) {
      const e = b.e, { M, h, au, t } = I.get(b); if (e.L < t + 44 || e.L < e.ta + e.tb + 46) continue; const files = e.k || M ? [1.85, 5.25] : [1.7], sorties = { d: 0, g: 0, r: 0 }; for (const c of B) if (c !== b) { const v = tourne(c.th - b.th - PI); sorties[abs(v) < .6 ? 'd' : v > 0 ? 'g' : 'r'] = 1; } const pose = (d0, q) => (u, v) => au(d0 - v, q + M + u);
      files.forEach((q, i) => { let s = files.length === 1 ? Object.keys(sorties).filter(k => sorties[k]).join('') : i ? (sorties.d ? 'd' : '') + (sorties.r ? 'r' : '') : (sorties.d ? 'd' : '') + (sorties.g ? 'g' : ''); if (!s) s = Object.keys(sorties).filter(k => sorties[k]).join(''); if (e.cl < 3 || files.length > 1) for (const d of e.L > t + 70 ? [t + 14.5, t + 32] : [t + 14.5]) Peinture.fleche(F, s, pose(d, q), BLANC); });
      if (!prio(b)) { if (e.cl >= 2 || !axe) for (const q of files) Peinture.mot(F, 'STOP', pose(t + 8.4, q), BLANC); else Peinture.bande(F, [au(t + .5, .3 + M), au(t + .5, h + M)], .45, BLANC, [.55, .5]); }
    }
  },
});
