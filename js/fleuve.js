'use strict';
/* Le paysage de Bamako d'après les photos : les trois ponts, chacun avec ses piles, les rapides et les rochers noirs, les bancs de sable,
   la colline à sommet plat avec sa falaise rouge, et les grands bâtiments qu'on reconnaît de loin. */

/* le muret au milieu du deuxième et du troisième pont : la chaussée s'écarte de 50 cm */
const styleDuPont = q => { const e = q.e; if (e.ville !== BKO || !e.k) return Fleuve.STYLES.simple; const x = q.x - BKO.x; return Fleuve.STYLES[x > 1000 ? 'amit' : x < -600 ? 'fahd' : 'mart']; };
const Fleuve = {
  STYLES: {
    mart: { pile: 'p_mart', pas: 15.5, rail: 0x6b4630, dalle: 0xb8a288, bas: 0xa08a70, trottoir: 0xa08c78, lampes: 'cote' },
    fahd: { pile: 'p_fahd', pas: 30, rail: 0xc9cfd1, dalle: 0xd0cabd, bas: 0xbdb6a8, trottoir: 0xb9b2a4, muret: 1, lampes: 'milieu' },
    amit: { pile: 'p_amit', pas: 24, rail: 0x70422a, dalle: 0xd3c6b2, bas: 0xc2b49e, trottoir: 0xb3a794, muret: 1, lampes: 'milieu', rapides: 1 },
    simple: { pile: 'p_amit', pas: 22, rail: 0xd2d6d6, dalle: 0xc9c3b6, bas: 0xb5afa4, trottoir: 0xb0aa9e, lampes: 'cote' },
  },
  quad(F, mat, a, b, c, d, n, k, uv) { const M = F.m[mat] ||= { p: [], n: [], u: [], c: [] }, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], ok = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] > 0, P = [a, b, c, d], U = uv || [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of ok ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { M.p.push(P[i][0], P[i][1], P[i][2]); M.n.push(n[0], n[1], n[2]); M.u.push(U[i][0], U[i][1]); M.c.push(k[0], k[1], k[2]); } },
  /* un profil [côté, hauteur] promené le long de la route ; K : la couleur de chaque face, rien = face cachée */
  balaye(F, e, S, prof, K) {
    let av = null; for (const s of S) {
      const p = surRoute(e, s), C = cos(p.th), T = sin(p.th), Q = prof(s), P = Q.map(([l, y]) => [p.x + C * l, p.h + y, p.z - T * l]); if (av) { let A = 0; Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length]; A += a[0] * b[1] - b[0] * a[1]; }); const g = A > 0 ? 1 : -1; Q.forEach((a, i) => { const k = K[i]; if (!k) return; const j = (i + 1) % Q.length, b = Q[j], dl = b[0] - a[0], dy = b[1] - a[1], L = hypot(dl, dy) || 1, nl = dy / L * g, ny = -dl / L * g; this.quad(F, 'uni', av[i], P[i], P[j], av[j], [C * nl, ny, -T * nl], k); }); } av = P;
    }
  },
  /* des modèles de la ville posés ailleurs que dans une parcelle : piles, rochers, pirogues */
  lot(z, nom, L) {
    if (!L.length || !Cite.pret) return; const g = Cite.par[nom].geo.clone(), M = new THREE.InstancedMesh(g, Cite.mat, L.length), t = new Float32Array(L.length * 4).fill(1); g.setAttribute('tI', new THREE.InstancedBufferAttribute(t, 4)); L.forEach((o, i) => { const C = cos(o.th), S = sin(o.th), [a, b, c] = o.e || [1, 1, 1]; M.instanceMatrix.array.set([C * a, 0, -S * a, 0, 0, b, 0, 0, S * c, 0, C * c, 0, o.x, o.y, o.z, 1], i * 16); if (o.t) t.set(o.t, i * 4); }); M.castShadow = M.receiveShadow = true; M.computeBoundingSphere(); z.g.add(M);
  },
  *attend() { let n = 0; while (!Cite.pret && n++ < 900) yield 'attend'; },

  /* ---- Un pont ---- */
  *pont(q) {
    yield* Fleuve.attend(); const z = this.zone(), { F } = z, e = q.e, T = styleDuPont(q), W = s => 7.1 + e.k + med(e, s), a0 = q.a - 12, b0 = q.b + 12, n = max(6, round((b0 - a0) / 5)), S = [], c = k => teinte(k), kd = c(T.dalle), kb = c(T.bas), kt = c(T.trottoir), kr = c(T.rail), ko = kd.map(v => v * .8); for (let i = 0; i <= n; i++) S.push(mele(a0, b0, i / n));
    /* le tablier : trottoirs, corniche, dessous */
    Fleuve.balaye(F, e, S, s => { const w = W(s); return [[w - 1.05, -.1], [w - 1.05, .2], [w + .36, .2], [w + .36, -.42], [w - .5, -1], [-w + .5, -1], [-w - .36, -.42], [-w - .36, .2], [-w + 1.05, .2], [-w + 1.05, -.1]]; }, [ko, kt, kd, kb, kb, kb, kd, kt, ko, null]); yield;
    /* les garde-corps : main courante, barreaux, poteaux */
    for (const d of [1, -1]) {
      Fleuve.balaye(F, e, S, s => { const w = (W(s) + .12) * d; return [[w - .06, 1.18], [w + .06, 1.18], [w + .06, 1.28], [w - .06, 1.28]]; }, [kr, kr, kr, kr]); Fleuve.balaye(F, e, S, s => { const w = (W(s) + .12) * d; return [[w - .03, .32], [w + .03, .32], [w + .03, .38], [w - .03, .38]]; }, [null, kr, kr, kr]);
      let av = null; S.forEach((s, i) => { const p = surRoute(e, s), w = (W(s) + .12) * d, x = p.x + cos(p.th) * w, y = p.z - sin(p.th) * w, o = [[x, p.h + .36, y], [x, p.h + 1.2, y]]; if (av) Fleuve.quad(F, 'barreaux', av[0], o[0], o[1], av[1], [cos(p.th) * d, 0, -sin(p.th) * d], kr, [[i * 5, 0], [i * 5 + 5, 0], [i * 5 + 5, 1], [i * 5, 1]]); av = o; });
      const m = round((b0 - a0) / 2.5); for (let i = 0; i <= m; i++) { const s = mele(a0, b0, i / m), p = surRoute(e, s), w = (W(s) + .12) * d; F.add('uni', boite(.1, 1.08, .1), { p: [p.x + cos(p.th) * w, p.h + .7, p.z - sin(p.th) * w], r: [0, p.th, 0], c: T.rail }); } yield;
    }
    /* on ne traverse pas les bords */
    for (let i = 0; i < n; i++) for (const d of T.muret ? [1, -1, 0] : [1, -1]) { const g = surRoute(e, S[i]), h = surRoute(e, S[i + 1]), wa = W(S[i]) * d, wb = W(S[i + 1]) * d, xa = g.x + cos(g.th) * wa, za = g.z - sin(g.th) * wa, xb = h.x + cos(h.th) * wb, zb = h.z - sin(h.th) * wb, th = atan2(xb - xa, zb - za), l = hypot(xb - xa, zb - za) / 2 + .1; if (!d && (S[i] < q.a - 6 || S[i + 1] > q.b + 6)) continue; z.o.push({ x: (xa + xb) / 2, z: (za + zb) / 2, c: cos(th), s: sin(th), w: d ? .15 : .26, l }); }
    if (T.muret) { const S2 = S.filter(s => s > q.a - 8 && s < q.b + 8); Fleuve.balaye(F, e, S2, () => [[.3, -.02], [.3, .16], [.17, .56], [-.17, .56], [-.3, .16], [-.3, -.02]], [kd, kd, kd, kd, kd, null]); for (const s of [S2[0], S2[S2.length - 1]]) { const p = surRoute(e, s); F.add('uni', bloc(.56, .6, .5, .08, 1), { p: [p.x, p.h + .27, p.z], r: [0, p.th, 0], c: 0xe8c21f }); } }
    /* les culées, puis les piles */
    for (const s of [q.a - 8, q.b + 8]) { const p = surRoute(e, s); F.add('uni', boite(W(s) * 2 + .4, 8, 5), { p: [p.x, p.h - 4.9, p.z], r: [0, p.th, 0], c: T.bas }); }
    { const L = [], m = max(1, round((q.b - q.a) / T.pas)); for (let i = 0; i < m; i++) { const s = mele(q.a, q.b, (i + .5) / m), p = surRoute(e, s); L.push({ x: p.x, y: p.h - .98, z: p.z, th: p.th, e: [(W(s) * 2 - .6) / 20.6, 1, 1] }); } Fleuve.lot(z, T.pile, L); } yield;
    if (T.lampes === 'milieu') { const m = round((q.b - q.a) / 34); for (let i = 0; i < m; i++) { const p = surRoute(e, mele(q.a, q.b, (i + .5) / m)); Rues.lampe2(z, F, p.x, p.h + .3, p.z, p.th - PI / 2); } }
    else { const m = max(1, round((q.b - q.a) / 36)); for (let i = 0; i < m; i++) for (const d of [1, -1]) { const s = mele(q.a, q.b, (i + (d > 0 ? .3 : .7)) / m), p = surRoute(e, s), w = (W(s) - .35) * d; this.lampadaire2(F, p.x + cos(p.th) * w, p.h + .2, p.z - sin(p.th) * w, p.th - d * PI / 2); } } yield;
    const r = hasard(floor(q.x)), m = surRoute(e, q.s), lib = (x, zz) => rive(x, zz) < -12 && ile(x, zz) < -1.6 && !this.surLaRoute(x, zz, 13); if (T.rapides) Fleuve.rapides(z, F, e, q, r); yield;
    for (let i = 0; i < 26; i++) { const x = m.x + (r() - .5) * 460, zz = m.z + (r() - .5) * 460; if (!lib(x, zz) || T.rapides && hypot(x - m.x, zz - m.z) < 190) continue; this.pirogue(F, x, zz, m.th + PI / 2 + (r() - .5) * .9, r() < .22 ? 1.7 : 1, r); }
    for (const [s, d] of [[q.a - 26, 1], [q.b + 26, -1]]) { const p = surRoute(e, s), a = { x: p.x - cos(p.th) * (9.4 + e.k + med(e, s)) * d, z: p.z + sin(p.th) * (9.4 + e.k + med(e, s)) * d }; if (surLot(a.x, a.z)) continue; const M = panneauTexte(768, 192, (g, W, H) => { g.fillStyle = '#7a3f1d'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(10, 10, W - 20, H - 20); ecrire(g, q.nom, W / 2, 66, 66, '#fff', W - 50); const f = eauSous(q.x, q.z); if (!q.nom.includes(f.replace(/^(Fleuve|Rivière) /, ''))) ecrire(g, f, W / 2, 140, 50, '#ffe2b8', W - 50, 'center', 700); }); this.poteau(z, a, p.th + (d > 0 ? PI : 0), 4.2, 1.05, p.h - .3, M, F, 1.5); z.textes.push({ material: M }); }
    yield; yield* this.televerse(); this.fin(z, F); return z;
  },
  /* les rapides : rochers noirs et eau blanche, sous le troisième pont */
  rapides(z, F, e, q, r) {
    const m = surRoute(e, q.s), dx = sin(m.th), dz = cos(m.th), fx = cos(m.th), fz = -sin(m.th), L = [[], [], [], []], k = teinte(0xf4f7f6), plat = (x, y, l, w, a) => { const C = cos(a), S = sin(a), P = (u, v) => [x + C * u + S * v, .05 + r() * .03, y - S * u + C * v], v = r() < .5 ? 0 : .5, u = r() < .5 ? 0 : 1; Fleuve.quad(F, 'ecume', P(-l, -w), P(l, -w), P(l, w), P(-l, w), [0, 1, 0], k, [[u, v], [1 - u, v], [1 - u, v + .5], [u, v + .5]]); };
    for (let i = 0, n = 0; i < 1500 && n < 190; i++) { const u = (r() - .5) * (q.b - q.a + 20), v = (r() < .7 ? 1 : -1) * r() * 170, x = m.x + dx * u + fx * v, y = m.z + dz * u + fz * v; if (rive(x, y) > -3 || bruit(x / 34 + 7, y / 34) < .5) continue; const g = .45 + r() * r() * 1.7; n++; L[floor(r() * 4)].push({ x, y: -.28 * g, z: y, th: r() * TAU, e: [g, g * (.8 + r() * .5), g] }); if (g > .7) plat(x + fx * g * 2.6, y + fz * g * 2.6, g * 5.2, g * 3.6, m.th + (r() - .5) * .4); }
    for (let i = 0; i < 170; i++) { const u = (r() - .5) * (q.b - q.a), v = (r() - .35) * 210, x = m.x + dx * u + fx * v, y = m.z + dz * u + fz * v; if (rive(x, y) > -7 || bruit(x / 34 + 7, y / 34) < .4) continue; plat(x, y, 6 + r() * 10, 2.6 + r() * 3.4, m.th + (r() - .5) * .5); }
    L.forEach((l, i) => Fleuve.lot(z, 'rap' + (i + 1), l));
  },
  /* les pirogues, rangées par modèle à la fin de chaque zone */
  pirogue(F, x, z, th, k, r) { const a = r(); (F.barques ||= [[], [], []])[k > 1.4 ? 2 : a < .7 ? 0 : 1].push({ x, y: .02, z, th: th - PI / 2, e: [.92 + a * .2, 1, 1] }); },

  /* ---- La colline à sommet plat ---- */
  prete: false,
  /* un grand maillage coupé en carreaux de 900 m : on ne dessine que ceux qu'on regarde */
  tuiles(g, P, I) {
    const G = new Map(); for (let i = 0; i < I.length; i += 3) { const k = floor(P[I[i] * 3] / 900) * 1000 + floor(P[I[i] * 3 + 2] / 900); let l = G.get(k); if (!l) G.set(k, l = []); l.push(I[i], I[i + 1], I[i + 2]); }
    return [...G.values()].map(l => { const V = new Map(), id = [], J = l.map(i => { let n = V.get(i); if (n === undefined) { V.set(i, n = id.length); id.push(i); } return n; }), h = new THREE.BufferGeometry(); for (const n in g.attributes) { const a = g.attributes[n], s = a.itemSize, A = new Float32Array(id.length * s); id.forEach((i, j) => { for (let k = 0; k < s; k++) A[j * s + k] = a.array[i * s + k]; }); h.setAttribute(n, new THREE.BufferAttribute(A, s)); } h.setIndex(J); h.computeBoundingSphere(); return h; });
  },
  *colline() {
    const D = Decor, z = D.zone(), X0 = BKO.x - 3150, Z0 = BKO.z - 3150, LX = 3810, LZ = 3900, o = [0, 0, 0, 0, 0];
    { /* le relief fin, là où le sol lointain est trop grossier */
      const q = 32, nx = Math.ceil(LX / q), nz = Math.ceil(LZ / q), nl = nx + 1, H = new Float32Array(nl * (nz + 1)); for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) H[j * nl + i] = hauteur(X0 + i * q, Z0 + j * q); if (j % 4 === 3) yield; }
      const V = new Int32Array(nl * (nz + 1)).fill(-1), P = [], N = [], C = [], U = [], ME = [], I = [], pt = (i, j) => { const k = j * nl + i; if (V[k] < 0) { V[k] = P.length / 3; const x = X0 + i * q, y = Z0 + j * q, h = (a, b) => H[serre(b, 0, nz) * nl + serre(a, 0, nx)], gx = h(i - 1, j) - h(i + 1, j), gz = h(i, j - 1) - h(i, j + 1), l = hypot(gx, 2 * q, gz); P.push(x, H[k] - 1.1, y); N.push(gx / l, 2 * q / l, gz / l); D.couleurSol(x, y, 0, null, o); D.penteSol(2 * q / l, x, y, o); C.push(o[0], o[1], o[2]); ME.push(o[3], o[4]); U.push(x / 9, y / 9); } return V[k]; };
      for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) { const k = j * nl + i; if (max(H[k], H[k + 1], H[k + nl], H[k + nl + 1]) < 26) continue; const a = pt(i, j), b = pt(i + 1, j), c = pt(i, j + 1), d = pt(i + 1, j + 1); I.push(a, c, b, b, c, d); } if (j % 5 === 4) yield; }
      const g = new THREE.BufferGeometry(); for (const [k, A, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['mel', ME, 2], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(A, n)); for (const h of this.tuiles(g, P, I)) { const m = new THREE.Mesh(h, D.loin.material); m.name = 'colline'; z.g.add(m); }
    }
    yield;
    { /* la falaise : une paroi le long de la ligne où la pente casse */
      const q = 22, nx = Math.ceil(LX / q), nz = Math.ceil(LZ / q), nl = nx + 1, H = new Float32Array(nl * (nz + 1)), val = (x, y) => mesaN(relief(x, y), x, y) - 48; for (let j = 0; j <= nz; j++) { for (let i = 0; i <= nx; i++) H[j * nl + i] = val(X0 + i * q, Z0 + j * q); if (j % 6 === 5) yield; }
      const pts = new Map(), lie = (a, b) => { for (const [u, v] of [[a, b], [b, a]]) (pts.get(u).l ||= []).push(v); }, bord = (i, j, v) => { const k = (j * nl + i) * 2 + v; if (!pts.has(k)) { const a = H[j * nl + i], b = v ? H[(j + 1) * nl + i] : H[j * nl + i + 1], t = a / (a - b); pts.set(k, { x: X0 + (i + (v ? 0 : t)) * q, z: Z0 + (j + (v ? t : 0)) * q }); } return k; };
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = H[j * nl + i] > 0, b = H[j * nl + i + 1] > 0, c = H[(j + 1) * nl + i + 1] > 0, d = H[(j + 1) * nl + i] > 0, E = []; if (a !== b) E.push(bord(i, j, 0)); if (b !== c) E.push(bord(i + 1, j, 1)); if (c !== d) E.push(bord(i, j + 1, 0)); if (d !== a) E.push(bord(i, j, 1)); if (E.length > 1) lie(E[0], E[1]); if (E.length > 3) lie(E[2], E[3]); }
      yield; const vus = new Set(), P = [], U = [], I = []; const suite = k0 => { const l = []; let k = k0, av = null; while (k !== undefined && !vus.has(k)) { vus.add(k); const p = pts.get(k); l.push(p); const s = p.l.filter(v => v !== av && !vus.has(v)); av = k; k = s[0]; } return l; };
      const OFF = [10.5, 8.2, 6.8, 5.4, -10], HT = [0, .33, .7, 1, 1]; let nb = 0; for (const tour of [1, 2]) for (const [k, p] of pts) {
        if (vus.has(k) || tour === 1 && p.l.length > 1) continue; const l = suite(k), ferme = tour === 2 && l.length > 3; if (l.length < 4) continue; if (ferme) l.push(l[0]); for (let t = 0; t < 2; t++) for (let i = 1; i < l.length - 1; i++) l[i] = { ...l[i], x: l[i].x * .5 + (l[i - 1].x + l[i + 1].x) * .25, z: l[i].z * .5 + (l[i - 1].z + l[i + 1].z) * .25 }; if (ferme) l[l.length - 1] = l[0];
        /* la colline est à gauche en avançant */ { const m = l.length >> 1, a = l[m - 1], b = l[m], dx = b.x - a.x, dz = b.z - a.z, L = hypot(dx, dz) || 1; if (val((a.x + b.x) / 2 - dz / L * 5, (a.z + b.z) / 2 + dx / L * 5) > 0) l.reverse(); }
        let s = 0, av = -1; l.forEach((p, i) => { const a = l[max(0, i - 1)], b = l[min(l.length - 1, i + 1)], L = hypot(b.x - a.x, b.z - a.z) || 1, ox = -(b.z - a.z) / L, oz = (b.x - a.x) / L; if (i) s += hypot(p.x - l[i - 1].x, p.z - l[i - 1].z); const hi = max(hauteur(p.x - ox * 15, p.z - oz * 15), hauteur(p.x - ox * 9, p.z - oz * 9)), lo = min(hauteur(p.x + ox * 15, p.z + oz * 15), hauteur(p.x + ox * 11, p.z + oz * 11)); if (hi - lo < 7) { av = -1; return; } const o0 = P.length / 3; for (let j = 0; j < 5; j++) { const c = j < 4 ? (bruit(p.x / 17 + j * 1.7, p.z / 17 + 9) - .5) * (j === 3 ? 3.4 : 5.4) : 0, f = OFF[j] + c, y = j < 4 ? mele(lo - 1.6, hi + .5 + (bruit(p.x / 9, p.z / 9) - .5) * 1.6, HT[j]) : hi - .3; P.push(p.x + ox * f, y, p.z + oz * f); U.push(s / 46, j < 4 ? HT[j] * .93 : .985); } if (av >= 0) for (let j = 0; j < 4; j++) { const u = av + j, v = o0 + j; I.push(u, v, u + 1, u + 1, v, v + 1); } av = o0; }); if (++nb % 3 === 0) yield;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); for (const h of this.tuiles(g, P, I)) { const m = new THREE.Mesh(h, MAT.falaise); m.name = 'falaise'; z.g.add(m); }
    }
    yield;
    { /* la verdure du plateau et des pentes, vue de loin */
      const r = hasard(77), E = ['neem', 'manguier', 'karite'], L = [[], [], []], R = paysDe(BKO.x - 1500, BKO.z - 1200); for (let i = 0, n = 0; i < 9000 && n < 1500; i++) { const x = X0 + r() * LX, y = Z0 + r() * LZ, h = relief(x, y); if (h < 24 || distRoute(x, y) < 130 || bruit(x / 130 + 2, y / 130) < .42) continue; const v = val2(x, y); if (abs(v) < 3) continue; L[floor(r() * 3)].push([x, hauteur(x, y) - .5, y, .55 + r() * .5, r() * TAU, .85 + r() * .3]); if (++n % 90 === 0) yield; }
      E.forEach((k, j) => { const l = L[j], S = D.esp[k].loin, g = S.geometry.clone(), M = new THREE.InstancedMesh(g, MAT.natureLoin, l.length), c = new THREE.Color(); l.forEach(([x, h, y, e, a, t], i) => { const C = cos(a) * e, s = sin(a) * e; M.instanceMatrix.array.set([C, 0, -s, 0, 0, e, 0, 0, s, 0, C, 0, x, h, y, 1], i * 16); M.setColorAt(i, c.setRGB(R.TV[0] * t, R.TV[1] * t, R.TV[2] * t)); }); M.computeBoundingSphere(); z.g.add(M); });
    }
    D.fin(z, z.F); this.prete = true; D.loin.userData.x = 1e9; z.enleve = () => { this.prete = false; D.loin.userData.x = 1e9; }; return z;
  },

  /* ---- Les grands bâtiments : place exacte autour de l'Indépendance et au bord du fleuve ---- */
  GRANDS: [['r_ail', -750.6, -422.7, -1.113, 26, 14, 9], ['r_hot', -756.1, -116.6, .406, 34, 15, 15], ['r_col', -476, -257.6, .814, 40, 18, 3], ['r_tour', -607.8, -234.8, 5.182, 24, 24, 20]],
  reserve() {
    for (const [mod, x, z, th, w, d, n] of this.GRANDS) {
      const q = { type: 'grand', mod, n, x: BKO.x + x, z: BKO.z + z, th, c: cos(th), s: sin(th), w: w / 2 + 1, l: d / 2 + 1 }; (this.G ||= []).push(q); if (mod === 'r_tour') continue; const p = proche(q.x + q.s * (d / 2 + 11), q.z + q.c * (d / 2 + 11)); q.h = p ? p.h : relief(q.x, q.z); const R = hypot(q.w, q.l) + 62;
      for (let i = floor((q.x - R) / 128); i <= floor((q.x + R) / 128); i++) for (let j = floor((q.z - R) / 128); j <= floor((q.z + R) / 128); j++) { const k = cle(i, j); sitesCases.has(k) ? sitesCases.get(k).push(q) : sitesCases.set(k, [q]); }
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = CARRES.get(cleC(floor(q.x / T_CARRE) + i, floor(q.z / T_CARRE) + j)); if (c) c.m = c.m.filter(h => { const a = h.x - q.x, b = h.z - q.z, r = min(h.w, h.d) / 2 + 1.5; return abs(a * q.c - b * q.s) > q.w + r || abs(a * q.s + b * q.c) > q.l + r; }); }
    }
  },
  *grand(q) { const z = this.zone(), m = { x: q.x, z: q.z, th: q.th, w: q.w * 2 - 2, d: q.l * 2 - 2, n: q.n, mod: q.mod, c: 0xf4efe4 }; yield* Fleuve.attend(); yield* Cite.hameau(z, q.x, q.z, [m], paysDe(q.x, q.z)); z.o.push({ x: q.x, z: q.z, c: q.c, s: q.s, w: q.w - 1, l: q.l - 1 }); this.fin(z, z.F); return z; },
};
const val2 = (x, z) => mesaN(relief(x, z), x, z) - 48;
Fleuve.reserve();
for (const e of ARETES) if (e.ville === BKO && e.k) for (const q of e.sites) if (q.type === 'pont' && styleDuPont(q).muret) (e.ilots ||= []).push({ s: q.s, m: .5, l: (q.b - q.a) / 2 + 10, t: 25, pont: 1 });
{ /* branchement dans le décor */
  const pont0 = Decor.pont, pir0 = Decor.pirogue, fin0 = Decor.fin, rep0 = Decor.initReperes;
  Decor.pont = function* (q) { if (BAC && q.e === BAC.e) return yield* pont0.call(this, q); return yield* Fleuve.pont.call(this, q); };
  Decor.pirogue = function (F, x, z, th, k, r) { if (Cite.pret) Fleuve.pirogue(F, x, z, th, k, r); else pir0.call(this, F, x, z, th, k, r); };
  Decor.fin = function (z, F) { if (F.barques) F.barques.forEach((l, i) => Fleuve.lot(z, 'pir' + (i + 1), l)); return fin0.call(this, z, F); };
  Decor.initReperes = function () {
    MAT.barreaux = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, map: toile(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; for (let i = 0; i < 2; i++) g.fillRect(8 + i * 32, 0, 11, h); }) }); MAT.barreaux.map.wrapS = THREE.RepeatWrapping;
    const F = new THREE.TextureLoader(); MAT.falaise = new THREE.MeshLambertMaterial({ color: new THREE.Color(1.25, 1.16, 1.08), map: F.load(Cite.base + 'falaise2.webp') }); MAT.falaise.map.wrapS = THREE.RepeatWrapping; MAT.falaise.map.colorSpace = THREE.SRGBColorSpace; MAT.falaise.map.anisotropy = 4;
    MAT.ecume = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, map: F.load(Cite.base + 'ecume.webp') }); 
    this.creePlaques(); rep0.call(this); this.zones.push({ x: BKO.x - 1300, z: BKO.z - 1200, r: 4300, fait: () => Fleuve.colline() }); for (const q of Fleuve.G) this.zones.push({ x: q.x, z: q.z, r: q.n > 8 ? 2900 : 1500, fait: () => Fleuve.grand.call(this, q) });
  };
}
