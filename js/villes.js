'use strict';
/* Les villes : maisons, trottoirs, lampadaires, passants, panneaux, monuments, ponts et port. Tout vient des vraies rues de js/mali.js. */
const aspect = (m, v) => { if (!m.c) { const a = des(m.x * 10, m.z * 10), b = des(m.z * 10, m.x * 10); const R = v.terroir ||= paysDe(v.x, v.z), q = des(m.x * 3 + 7, m.z * 5); m.R = R; m.banco = m.n < 3 && a < R.banco * (m.rang ? 1.12 : .75); m.c = m.n > 5 ? [0xe8ecee, 0xd9c7a8, 0xc9d6de][floor(b * 3)] : m.banco ? R.murs[floor(b * R.murs.length)] : R.crepis[floor(b * R.crepis.length)]; m.pente = !m.banco && m.n === 1 && q < R.tole ? [0xc9cdd0, 0xb5704a, 0xd9dcdc, 0x9c5a3c][floor(a * 97) % 4] : 0; m.pics = m.banco && q < R.pics; } return m; };
/* la première rangée de cases du rez-de-chaussée : boutique, terre ou crépi */
const rezDe = (m, k) => m.banco && !(!m.rang && k < .38) ? FAC.banco : !m.rang && k < .84 ? FAC.boutique : FAC.maison;
const PLAQUES = MALI.noms.filter(Boolean);
/* quel cours d'eau passe ici : l'ouest c'est le bassin du Sénégal, le sud-est le Bani, le reste le Niger */
const eauSous = (x, z) => { const v = VILLES.reduce((a, b) => hypot(b.x - x, b.z - z) < hypot(a.x - x, a.z - z) ? b : a).id; return { kayes: 'Fleuve Sénégal', kita: 'Rivière Bakoye', bougouni: 'Rivière Baoulé', san: 'Rivière Bani', bla: 'Rivière Bani', sevare: 'Rivière Bani', dioila: 'Rivière Baoulé', koutiala: 'Rivière Banifing', sikasso: 'Rivière Banifing', nioro: 'Rivière Kolimbiné', diema: 'Rivière Baoulé' }[v] || 'Fleuve Niger'; };
const surLot = (x, z) => lieuxPres(x, z).some(l => { const [u, w] = l.uw(x, z); return abs(u) < (l.demi || 38) && w > 0 && w < (l.fond || 97); });
Object.assign(Decor, {
  rayonVille: 400, rayonLoin: 1150,
  initVilles() {
    for (const c of CARRES.values()) if (c.ville) this.zones.push({ x: c.x, z: c.z, r: 'ville', fait: () => this.carre(c), c });
    const G = new Map(); for (const c of CARRES.values()) if (c.m.length) { const k = cleC(c.i >> 1, c.j >> 1); G.has(k) ? G.get(k).push(c) : G.set(k, [c]); } for (const l of G.values()) { const x = (floor(l[0].i / 2) * 2 + 1) * T_CARRE, z = (floor(l[0].j / 2) * 2 + 1) * T_CARRE; this.zones.push({ x, z, r: 'loin', fait: () => this.maisonsLoin(l) }); }
    for (const l of TOUS_LIEUX) if (!l.route) this.zones.push({ x: l.x, z: l.z, r: 560, fait: () => this.lieu_(l) });
    for (const e of ARETES) for (const q of e.sites) this.zones.push({ x: q.x, z: q.z, r: q.type === 'radar' ? 400 : q.type in SERVICES && q.type !== 'station' ? 560 : q.type === 'pont' ? 1100 : 800, fait: () => this[q.type](q), q });
    for (const [v, type, x, z, th, w, d] of MALI.monuments) { const m = { ville: VILLES[v], type, x: x / 10, z: z / 10, th, w, d }; this.zones.push({ x: m.x, z: m.z, r: type === 'banco' ? 900 : 1500, fait: () => this.monument(m) }); }
    for (const v of VOLS) this.zones.push({ x: v.x, z: v.z, r: 1000, fait: () => this.echangeur(v) });
    for (const n of NOEUDS) { if ((n.type === 'porte' || n.entree) && n.ville) this.zones.push({ x: n.x, z: n.z, r: 420, fait: () => this.porte(n) }); else if (n.ville && n.bras.length > 2 && (n.type === 'rond' || n.bras.some(b => b.e.cl < 2))) this.zones.push({ x: n.x, z: n.z, r: 330, fait: () => this.directions(n) }); }
    for (const v of VILLES) this.port(v);
  },
  *lieu_(l) { const z = this.zone(), r = hasard(floor(l.x) * 7 + floor(l.z)); yield* etale(l.type === 'station' ? this.station(null, l, z) : this[l.type](z, l, l.h, r)); yield; yield* this.televerse(); this.fin(z, z.F); return z; },

  /* ---- Un carré de ville de 160 m, en détail ---- */
  *carre(c) {
    const z = this.zone(), { Q, F } = z, v = c.ville, r = hasard(Math.imul(c.i, 7919) ^ Math.imul(c.j, 104729) ^ 5); let k = 0;
    for (const m of c.m) {
      aspect(m, v); const S = sin(m.th), C = cos(m.th), h = (a, b) => hauteur(m.x + C * a + S * b, m.z - S * a + C * b), y = h(0, m.d / 2 + .6) - .05, bas = min(h(-m.w / 2, -m.d / 2), h(m.w / 2, -m.d / 2), h(-m.w / 2, m.d / 2), h(m.w / 2, m.d / 2)); if (bas < y - .12) Q.boite(m.x, bas - .5, m.z, m.th, m.w + .16, y - bas + .5, m.d + .16, FAC.parpaing, teinte(0xcfc6b8), .8);
      const front = !m.rang; if (!front && r() < .45) { const e = m.d / 2 + 2.6, q = m.w * .5 + .8; for (const [a, f, l] of [[0, e, q * 2], [q, 0, 0], [-q, 0, 0]]) { const X = m.x + C * a + S * f, Z = m.z - S * a + C * f; if (this.surLaRoute(X, Z, 8.6)) continue; Q.boite(X, y - .5, Z, m.th + (a ? PI / 2 : 0), a ? e * 2 : l, 2.3, .22, FAC.parpaing, teinte(m.banco ? m.c : m.R.crepis[floor(r() * m.R.crepis.length)]), .8); } }
      this.maison(z, Q, F, m.x, m.z, m.th, r, { y, w: m.w, d: m.d, n: m.n, c: m.c, banco: m.banco, pics: m.pics, pente: m.pente, rez: rezDe(m, des(m.x, m.z * 9)), etage: m.n > 5 ? FAC.bureau : m.banco ? FAC.banco : FAC.etage }); if (++k % 6 === 0) yield;
    }
    yield; let i = 0;
    for (const [e, s] of c.r) {
      if (++i % 12 === 0) yield; if (surPont(e, s, 7)) continue; const a = surRoute(e, s - 4), b = surRoute(e, s + 4), p = surRoute(e, s), C = cos(p.th), S = sin(p.th), V = e.ville, coeur = 1 - min(1, hypot(p.x - V.x, p.z - V.z) / V.r), dalle = e.cl < 3 || e.cl === 3 && V.t > 1, pas27 = floor(s / 27) !== floor((s - 8) / 27), entree = V.lieux.some(l => l.e === e && l.type !== 'marche' && abs(l.s - s) < (l.demi ? 66 : 54)), devant = entree && V.lieux.some(l => l.e === e && l.type !== 'marche' && abs(l.s - s) < 26);
      for (const c2 of [1, -1]) {
        const K = e.k + med(e, s), X = w => p.x + C * c2 * (w + K), Z = w => p.z - S * c2 * (w + K), x = X(9.7), zz = Z(9.7); if (surLot(x, zz) || carrefour(x, zz, 1.7) || this.surLaRoute(x, zz, 7.4)) continue;
        if (dalle) { const ka = e.k + med(e, s - 4), kb = e.k + med(e, s + 4), pt = (q, w, dy) => [q.x + cos(q.th) * c2 * (w + (q === a ? ka : kb)), q.h + dy, q.z - sin(q.th) * c2 * (w + (q === a ? ka : kb))], col = teinte(floor(s / 8) % 2 ? 0xd9cfc2 : 0xcfc4b5), [m, n] = c2 > 0 ? [a, b] : [b, a]; Q.quad(pt(m, 8.25, .04), pt(n, 8.25, .04), pt(n, 11.3, .04), pt(m, 11.3, .04), FAC.toit, col); Q.quad(pt(m, 8.25, -.4), pt(n, 8.25, -.4), pt(n, 8.25, .04), pt(m, 8.25, .04), FAC.toit, col, .75, .9); Q.quad(pt(n, 11.3, -.5), pt(m, 11.3, -.5), pt(m, 11.3, .04), pt(n, 11.3, .04), FAC.toit, col, .75, .9); }
        const y = p.h + (dalle ? .04 : -.22), q = { x: X(9.8), z: Z(9.8), y }; if (r() < .3 + .5 * coeur) this.gens_(z, q, p.th, r, 6); if (r() < .4 * coeur) this.gens_(z, q, p.th, r, 6);
        if (r() < .13 + .2 * coeur && !entree && (e.a.bras.length < 3 || s > e.pa + 34) && (e.b.bras.length < 3 || s < e.L - e.pb - 34)) z.voitures.push({ x: X(7), z: Z(7), y: p.h - .12, th: p.th + (c2 > 0 ? PI : 0), k: floor(r() * 3), c: floor(r() * 9) });
        if (r() < .05 + .1 * coeur && !devant && !reserve(X(10), Z(10), 7)) { const a = X(10), d = Z(10), k = [0xd8402c, 0xf0b429, 0x2b78b8, 0x3b9a5f, 0xf0ebe0][floor(r() * 5)]; F.add('uni', boite(1.1, .8, 2.2), { p: [a, y + .4, d], r: [0, p.th, 0], c: 0x8a6440 }); F.add('uni', rond(.04, 2.5, 5), { p: [a, y + 1.25, d], c: 0xb9b4a8 }); F.add('uni', new THREE.ConeGeometry(1.7, .6, 8), { p: [a, y + 2.6, d], c: k }); for (let q = 0; q < 6; q++) F.add('uni', new THREE.OctahedronGeometry(.17), { p: [a + (r() - .5) * .6, y + .9, d + (r() - .5) * 1.4], c: [0xe8912a, 0xc8321f, 0x7fa33a, 0xf0c93a][q % 4] }); }
        else if (e.cl < 4 && pas27 && !devant && (floor(s / 27) % 2 ? 1 : -1) === c2) this.lampadaire(z, F, X(8.6), p.h - .2, Z(8.6), p.th - c2 * PI / 2);
      }
    }
    yield; for (const n of c.n) this.milieu(z, n, r); if (Object.keys(F.m).length || Q.i.length) yield; this.fin(z, F); return z;
  },
  /* le milieu d'un rond-point, les passages piétons et les plaques de rue */
  milieu(z, n, r) {
    const { F, Q } = z, y = n.h;
    if (n.type === 'rond') { this.centreRond(z, n); if (n.bras.some(b => !b.e.piste)) this.marqueRond(z, n); } else this.marqueCroix(z, n);
    if (n.bras.length < 3) return;
    for (const b of n.bras) {
      const e = b.e, t = (n.type === 'rond' ? 31 : b.trim) + 1.6; if (e.L < t + 30) continue; const D = d => surRoute(e, b.sens > 0 ? d : e.L - d), M = med(e, b.sens > 0 ? t : e.L - t), L = 3.6 + this.largeur(e, b.sens > 0 ? t + 1.6 : e.L - t - 1.6);
      if (e.cl < 4 && e.ville) { const nb = round((2 * L - 1.3) / 1.15), pl = (2 * L - 1.3) / nb; for (let j = 0, l0 = -L + .65; j <= nb; j++, l0 += pl) { const p = D(t + 1.6), l = l0 + sign(l0) * M; F.add('marque', new THREE.PlaneGeometry(.55, 3), { p: [p.x + cos(p.th) * l, p.h + .02, p.z - sin(p.th) * l], r: [-PI / 2, p.th, 0], c: 0xe6e2d6 }); } if (n.type !== 'rond') { const p = D(t + 4.3), l = (L / 2 + .1 + M) * -b.sens * -1; F.add('marque', new THREE.PlaneGeometry(L - .5, .5), { p: [p.x + cos(p.th) * l, p.h + .02, p.z - sin(p.th) * l], r: [-PI / 2, p.th, 0], c: 0xe6e2d6 }); } }
      const i = PLAQUES.indexOf(e.nom); if (i < 0) continue; const p = D(t + 2), c = b.sens, w = (8.8 + e.k + M) * c, x = p.x + cos(p.th) * w, zz = p.z - sin(p.th) * w; if (carrefour(x, zz, .3) || this.surLaRoute(x, zz, 6.6)) continue; this.creePlaques();
      const u = floor(i / 32) / 2, v1 = 1 - (i % 32) / 32, uv = [u, v1 - 1 / 32, u + .5, v1 - 1 / 32, u + .5, v1, u, v1], Y = p.h + 2.75, H = .52, W = 2.1, S = sin(p.th), C = cos(p.th), P = (a, o, h) => [x + S * a + C * o, Y + h, zz + C * a - S * o]; z.P ||= new Quads(); z.P.quad(P(-W, .06, 0), P(W, .06, 0), P(W, .06, H * 2), P(-W, .06, H * 2), 0, [1, 1, 1], 1, 1, uv); z.P.quad(P(W, -.06, 0), P(-W, -.06, 0), P(-W, -.06, H * 2), P(W, -.06, H * 2), 0, [1, 1, 1], 1, 1, uv); for (const a of [-W * .7, W * .7]) F.add('uni', rond(.05, 3.8, 5), { p: [x + S * a, p.h + 1.8, zz + C * a], c: 0x8b8e90 });
    }
    if (z.P) { z.g.add(z.P.mesh(MAT.plaques, false)); z.P = null; }
  },
  creePlaques() {
    MAT.plaques ||= new THREE.MeshLambertMaterial({ map: toile(1024, 2048, g => { PLAQUES.forEach((n, i) => { const x = floor(i / 32) * 512, y = i % 32 * 64; g.fillStyle = '#143f8c'; g.fillRect(x, y, 512, 64); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x + 5, y + 5, 502, 54); ecrire(g, n, x + 256, y + 35, 40, '#fff', 470, 'center', 800); }); }, { ani: 8 }) }); if (!MAT.plaquesLa) { MAT.plaquesLa = 1; rendu.initTexture(MAT.plaques.map); }
  },

  /* ---- Les maisons vues de loin : quatre murs et un toit, sous les maisons détaillées ---- */
  maisonsLoin(l) {
    let n = 0; for (const c of l) for (const m of c.m) { aspect(m, c.ville); n += min(m.n, 12) * 4 + 1 + (m.pente ? 4 : 0); } const P = new Float32Array(n * 12), N = new Int8Array(n * 12), U = new Float32Array(n * 8), K = new Uint8Array(n * 12), I = new (n * 4 > 65535 ? Uint32Array : Uint16Array)(n * 6); let q = 0;
    const uv = (o, cell, a = 1) => { const e = .004, u = cell % 4 / 4 + e, w = .25 * a - 2 * e, v = 1 - floor(cell / 4) / 8 - e, h = .125 - 2 * e; U.set([u, v - h, u + w, v - h, u + w, v, u, v], o * 8); }, blanc = teinte(0xb0a698);
    for (const c of l) for (const m of c.m) {
      aspect(m, c.ville); const S = sin(m.th), C = cos(m.th), X = m.w / 2 - .12, Z = m.d / 2 - .12, y0 = hauteur(m.x + S * Z, m.z + C * Z) - .05, k = teinte(m.c), rnd = des(m.x * 7, m.z * 3), H = 3.3 * m.n + .5, J = [[-X, Z], [X, Z], [X, -Z], [-X, -Z]].map(([a, b]) => [m.x + a * C + b * S, m.z - a * S + b * C]);
      for (let f = 0; f < 4; f++) { const a = J[f], b = J[(f + 1) % 4], nx = f === 0 ? S : f === 1 ? C : f === 2 ? -S : -C, nz = f === 0 ? C : f === 1 ? -S : f === 2 ? -C : S; for (let e = 0; e < min(m.n, 12); e++) { const h0 = e ? y0 + 3.3 * e : y0 - 3, h1 = e === m.n - 1 ? y0 + H : y0 + 3.3 * (e + 1), t = e === 0 ? (f ? (m.banco ? FAC.banco : FAC.maison) : rezDe(m, des(m.x, m.z * 9))) : m.n > 5 ? FAC.bureau : m.banco ? FAC.banco : FAC.etage; P.set([a[0], h0, a[1], b[0], h0, b[1], b[0], h1, b[1], a[0], h1, a[1]], q * 12); for (let j = 0; j < 4; j++) { N[q * 12 + j * 3] = nx * 127; N[q * 12 + j * 3 + 2] = nz * 127; const g = j < 2 && !e ? .75 : 1; K[q * 12 + j * 3] = k[0] * g * 255; K[q * 12 + j * 3 + 1] = k[1] * g * 255; K[q * 12 + j * 3 + 2] = k[2] * g * 255; } uv(q, t[floor(rnd * 97 + f * 3 + e) % t.length]); I.set([0, 1, 2, 0, 2, 3].map(i => q * 4 + i), q * 6); q++; } }
      const h = y0 + H - .55; P.set([J[0][0], h, J[0][1], J[1][0], h, J[1][1], J[2][0], h, J[2][1], J[3][0], h, J[3][1]], q * 12); for (let j = 0; j < 4; j++) { N[q * 12 + j * 3 + 1] = 127; K.set((m.banco ? k : blanc).map((v, j) => v * [204, 184, 158][j]), q * 12 + j * 3); } uv(q, FAC.toit); I.set([0, 1, 2, 0, 2, 3].map(i => q * 4 + i), q * 6); q++;
      if (m.pente) { const g = teinte(m.pente), h0 = y0 + H + .1, h1 = h0 + m.d * .2, X2 = X + .4, Z2 = Z + .5, W = (a, b) => [m.x + a * C + b * S, m.z - a * S + b * C], pt = [W(-X2, Z2), W(X2, Z2), W(X2, -Z2), W(-X2, -Z2), W(-X2, 0), W(X2, 0), W(X, Z), W(X, -Z), W(X, 0), W(-X, -Z), W(-X, Z), W(-X, 0)], face = (L, nx, ny, nz, cell, col) => { L.forEach(([i, h], j) => { P.set([pt[i][0], h, pt[i][1]], q * 12 + j * 3); N.set([nx * 127, ny * 127, nz * 127], q * 12 + j * 3); K.set(col.map(v => v * 255), q * 12 + j * 3); }); uv(q, cell); I.set([0, 1, 2, 0, 2, 3].map(i => q * 4 + i), q * 6); q++; }; face([[0, h0], [1, h0], [5, h1], [4, h1]], S * .4, .9, C * .4, FAC.hangar, g); face([[2, h0], [3, h0], [4, h1], [5, h1]], -S * .4, .9, -C * .4, FAC.hangar, g); face([[6, h0], [7, h0], [8, h1], [8, h1]], C, 0, -S, FAC.crepi, k); face([[9, h0], [10, h0], [11, h1], [11, h1]], -C, 0, S, FAC.crepi, k); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(K, 3, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); const M = new THREE.Mesh(g, MAT.ville), z = { g: new THREE.Group(), o: [], gens: [], voitures: [], textes: [] }; z.g.add(M); this.scene.add(z.g); return z;
  },

  /* ---- Panneaux ---- */
  nomDeLieu(z, p, th, y, nom, F) { const m = panneauTexte(512, 128, (g, W, H) => { g.fillStyle = '#c9211b'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(10, 10, W - 20, H - 20); ecrire(g, nom.toUpperCase(), W / 2, H * .55, 64, '#111', W - 44); }); this.poteau(z, p, th, 3.6, .95, y, m, F, 1.6); z.textes.push({ material: m }); },
  panneauBleu(z, p, th, y, lignes, F, l = 4.6) {
    const n = lignes.length, m = panneauTexte(640, 128 * n, (g, W, H) => { g.fillStyle = '#0b4a9e'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(9, 9, W - 18, H - 18); lignes.forEach(([fl, nom, km], i) => { const y = 128 * i + 66; let x = 34; if (fl !== null) { g.save(); g.translate(62, y); g.rotate(fl); g.strokeStyle = '#fff'; g.lineWidth = 11; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, 30); g.lineTo(0, -28); g.moveTo(-20, -8); g.lineTo(0, -30); g.lineTo(20, -8); g.stroke(); g.restore(); x = 118; } ecrire(g, nom, x, y + 2, 66, '#fff', W - x - (km ? 150 : 34), 'left'); if (km) ecrire(g, km, W - 30, y + 2, 66, '#fff', 120, 'right'); }); });
    this.poteau(z, p, th, l, l * n / 5, y, m, F, 2.1); z.textes.push({ material: m });
  },
  /* où mène chaque rue d'un carrefour : villes voisines, centre, aéroport */
  menes(n) {
    const R = new Map(), va = (c, nom, km, rang) => { if (c === n) return; const P = plusCourt(n).P; let v = c, b = null; while (v && v !== n) { b = P[v.i]; if (!b) return; v = b.n; } if (!b) return; const l = R.get(b.e) || []; l.push([rang, nom, km]); R.set(b.e, l); };
    for (const v of VILLES) if (v !== n.ville) { const d = plusCourt(n).D[centreDe(v).i]; va(centreDe(v), v.nom, 0, d / (v.t > 1 ? 3 : 1)); } if (n.ville) { const c = centreDe(n.ville); if (plusCourt(n).D[c.i] > 420) va(c, 'Centre-ville', 0, 1); } for (const l of R.values()) l.sort((a, b) => a[0] - b[0]); return R;
  },
  *directions(n) {
    const z = this.zone(), { F } = z, R = this.menes(n); yield;
    for (const b of n.bras) {
      const e = b.e, t = (n.type === 'rond' ? 31 : b.trim) + 34; if (e.cl > 2 || e.L < t + 26) continue; const L = []; for (const q of n.bras) if (q !== b) { const l = R.get(q.e); if (l) for (const x of l.slice(0, 1)) L.push([-tourne(q.th - b.th - PI), x[1], x[0]]); } if (!L.length) continue; L.sort((a, b) => a[2] - b[2]);
      const s = b.sens > 0 ? t : e.L - t, p = surRoute(e, s), d = -b.sens, w = -(9.2 + e.k + med(e, s)) * d, q = { x: p.x + cos(p.th) * w, z: p.z - sin(p.th) * w }; if (surLot(q.x, q.z) || surPont(e, s, 5) || this.surLaRoute(q.x, q.z, 7)) continue; this.panneauBleu(z, q, p.th + (d > 0 ? PI : 0), p.h - .1, L.slice(0, 3).map(l => [l[0], l[1], '']), F, 3.9); yield;
    }
    yield* this.televerse(); this.fin(z, F); return z;
  },
  *porte(n) {        // l'entrée d'une ville
    const z = this.zone(), { F } = z, v = n.ville, b = n.bras.find(q => !q.e.ville), i = n.bras.find(q => q.e.ville);
    if (b) {
      const e = b.e, d0 = n.type === 'rond' ? 38 : 0, S = d => b.sens > 0 ? d + d0 : e.L - d - d0, p = surRoute(e, S(14)), out = b.sens, bord = (p, l, s) => ({ x: p.x + cos(p.th) * l * s, z: p.z - sin(p.th) * l * s });
      const a = bord(p, 10.6, out); this.poteau(z, a, p.th + (out > 0 ? 0 : PI), 4.4, 1.3, p.h - .25, (() => { const m = panneauTexte(704, 208, (g, W, H) => { g.fillStyle = '#c9211b'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.fillRect(16, 16, W - 32, H - 32); ecrire(g, v.nom.toUpperCase(), W / 2, H * .55, 110, '#111', W - 70); }); z.textes.push({ material: m }); return m; })(), F, 1.7); yield;
      const L = VILLES.filter(q => q !== v).map(q => { const c = centreDe(q), P = plusCourt(n).P; let w = c, r = null; while (w !== n) { r = P[w.i]; w = r.n; } return r.e === e && [q, itineraire(e, b.sens > 0 ? 1 : e.L - 1, c.bras[0].e, c.bras[0].sens > 0 ? 0 : c.bras[0].e.L).km]; }).filter(Boolean).sort((a, b) => a[1] - b[1]); if (L.length) { const loin = L.slice(1).sort((a, b) => b[0].t - a[0].t || a[1] - b[1])[0], p2 = surRoute(e, S(58)), q = bord(p2, 11, -out); this.panneauBleu(z, q, p2.th + (out > 0 ? PI : 0), p2.h - .25, [L[0], loin].filter(Boolean).map(([w, d]) => [null, w.nom, String(round(d))]), F, 5.6); } else if (e.nom) { const p2 = surRoute(e, S(30)), q = bord(p2, 11, -out); if (e.L > 60) this.panneauBleu(z, q, p2.th + (out > 0 ? PI : 0), p2.h - .25, [[null, e.nom, '']], F, 5); }
      if (e.L > 60) { this.limite(z, e, S(20), -out, 50, F); this.limite(z, e, S(34), out, 90, F); }
    }
    yield; yield* this.televerse(); this.fin(z, F); return z;
  },

  /* ---- Un échangeur : rampes pleines, tablier sur piliers, garde-corps, lampadaires et grands panneaux ---- */
  *echangeur(v) {
    const z = this.zone(), { Q, F } = z, n = max(8, round(v.L / 5)), G = s => { let i = 0; while (i < v.N - 1 && v.S[i + 1] < s) i++; const t = (s - v.S[i]) / (v.S[i + 1] - v.S[i]); return mele(v.G[i], v.G[i + 1], t); }, W = VOL_L, beton = teinte(0xcfc6b6), ocre = teinte(0xc77b45), sombre = teinte(0x9d9588);
    const pts = []; for (let i = 0; i <= n; i++) { const s = i / n * v.L, p = surVol(v, s); pts.push({ s, ...p, c: cos(p.th), i: sin(p.th), g: G(s) }); }
    const at = (p, l, y) => [p.x + p.c * l, y, p.z - p.i * l], P = [], U = [], N = [], I = [];
    pts.forEach((p, i) => { for (const l of [W, -W]) { const a = at(p, l, p.h + .012); P.push(...a); N.push(0, 1, 0); U.push(.5 - l / 16 * .98, p.s / 13); } if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const M = new THREE.Mesh(g, MAT.pont); M.receiveShadow = M.castShadow = true; z.g.add(M); yield;
    /* où le tablier devient assez haut pour passer dessous */
    const plein = p => p.h - p.g < 4.4; let cum = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[i + 1], bas = plein(a) || plein(b), pas = b.s - a.s, x = (a.x + b.x) / 2, zz = (a.z + b.z) / 2, y = (a.h + b.h) / 2, th = atan2(b.x - a.x, b.z - a.z), c = cos(th), s = sin(th), haut = min(a.h - a.g, b.h - b.g), rx = -atan2(b.h - a.h, pas);
      for (const k of [1, -1]) {
        const L = k * W, L2 = k * (W + .42), [m, q] = k > 0 ? [a, b] : [b, a], sous = p => bas ? p.g - .5 : p.h - 1.15;
        if (b.h - b.g > .25 || a.h - a.g > .25) {
          Q.quad(at(m, L2, sous(m)), at(q, L2, sous(q)), at(q, L2, q.h + .95), at(m, L2, m.h + .95), FAC.beton, beton, bas ? .72 : .9, 1);     // le mur vu d'en bas
          Q.quad(at(q, L, q.h - .05), at(m, L, m.h - .05), at(m, L, m.h + .95), at(q, L, q.h + .95), FAC.beton, beton, .85, 1);               // le garde-corps vu d'en haut
          Q.quad(at(m, L2, m.h + .95), at(q, L2, q.h + .95), at(q, L, q.h + .95), at(m, L, m.h + .95), FAC.blanc, teinte(0xf0ebe0));
          Q.quad(at(m, L2 + k * .03, m.h + .1), at(q, L2 + k * .03, q.h + .1), at(q, L2 + k * .03, q.h + .62), at(m, L2 + k * .03, m.h + .62), FAC.blanc, ocre);
          F.add('uni', rond(.045, pas + .05, 5), { p: [x + c * (L + k * .2), y + 1.42, zz - s * (L + k * .2)], r: [PI / 2 + rx, th, 0], c: 0xb8bcc0 }); F.add('uni', rond(.04, .5, 4), { p: [a.x + a.c * (L + k * .2), a.h + 1.18, a.z - a.i * (L + k * .2)], c: 0xb8bcc0 });
          const o = { x: x + c * (L + k * .21), z: zz - s * (L + k * .21), c, s, w: .21, l: pas / 2 + .12 }; if (!bas) o.y0 = y - 2.6; z.o.push(o);
        }
        if (floor(b.s / 30) !== floor(a.s / 30) && haut > .8 && (floor(b.s / 30) % 2 ? 1 : -1) === k) this.lampadaire2(F, x + c * (L + k * .2), y + .3, zz - s * (L + k * .2), th - k * PI / 2);
      }
      if (!bas) { Q.quad(at(b, W + .42, b.h - 1.15), at(a, W + .42, a.h - 1.15), at(a, -W - .42, a.h - 1.15), at(b, -W - .42, b.h - 1.15), FAC.beton, sombre, .55, .55); }
      else if (haut > .3 && (plein(a) !== plein(b))) { const e = plein(a) ? b : a, k = plein(a) ? 1 : -1, l = W + .4; const f = [at(e, l * k, e.g - .5), at(e, -l * k, e.g - .5), at(e, -l * k, e.h - .1), at(e, l * k, e.h - .1)]; Q.quad(f[1], f[0], f[3], f[2], FAC.beton, beton, .6, .85); }
      if (i % 12 === 11) yield;
    }
    /* les piliers : au milieu, jamais sur la chaussée de la rue qui passe dessous */
    const c0 = volA(v.n.x, v.n.z), sc = c0 ? c0.s : v.L / 2, libres = pts.filter(p => !plein(p)); if (libres.length) { const s0 = libres[0].s, s1 = libres[libres.length - 1].s; for (const d of [13.5, 33, 52, 71, 90]) for (const k of [1, -1]) { const s = sc + k * d; if (s < s0 + 7 || s > s1 - 7) continue; const p = surVol(v, s), y0 = G(s), H = p.h - 1.1 - y0; for (const l of [-2.1, 2.1]) F.add('uni', rond(.62, H + .6, 14), { p: [p.x + cos(p.th) * l, y0 + H / 2 - .3, p.z - sin(p.th) * l], c: 0xc4bbab }); F.add('uni', bloc(W * 2 - .6, .9, 1.5, .12, 1), { p: [p.x, p.h - 1.55, p.z], r: [0, p.th, 0], c: 0xb9b0a0 }); F.add('uni', bloc(6.6, .8, 2.4, .1, 1), { p: [p.x, y0 + .2, p.z], r: [0, p.th, 0], c: 0xe8d23c }); z.o.push({ x: p.x, z: p.z, c: cos(p.th), s: sin(p.th), w: 3.3, l: 1.2, y1: p.h - 2.6 }); } } yield;
    /* au pied des rampes : balises jaunes et noires, et le nom de l'échangeur */
    for (const [B, s0] of [[v.bouts[0], 0], [v.bouts[1], v.L]]) {
      const d = s0 ? -1 : 1; let s1 = s0; while ((surVol(v, s1).h - G(s1)) < .3 && abs(s1 - s0) < 40) s1 += d; const p = surVol(v, s1); for (const l of [-W - .2, W + .2]) { const x = p.x + cos(p.th) * l, zz = p.z - sin(p.th) * l; for (let i = 0; i < 4; i++) F.add('uni', boite(.5, .3, .5), { p: [x, G(s1) + .15 + i * .3, zz], r: [0, p.th, 0], c: i % 2 ? 0x18191b : 0xf2c21a }); z.o.push({ x, z: zz, c: 1, s: 0, w: .3, l: .3 }); }
      const e = B.e, u = B.d + 62, s = B.sens > 0 ? u : e.L - u; if (u > e.L - 10 || surPont(e, s, 5)) continue; const r = surRoute(e, s), D = -B.sens, w = -(9.4 + e.k + med(e, s)) * D, q = { x: r.x + cos(r.th) * w, z: r.z - sin(r.th) * w }; if (surLot(q.x, q.z)) continue; this.panneauBleu(z, q, r.th + (D > 0 ? PI : 0), r.h - .1, [[0, v.nom.replace(/^Échangeur (de l’|de la |du |de )/, '').replace(/^./, c => c.toUpperCase()), '']], F, 5.6); yield;
    }
    yield* this.televerse(); this.fin(z, F); return z;
  },
  /* ---- Les ponts sur le Niger et le Bani ---- */
  *pont(q) {
    if (BAC && q.e === BAC.e) return yield* this.quaiBac(q);
    const z = this.zone(), { F } = z, e = q.e, W0 = 7.1 + e.k, n = max(4, round((q.b - q.a + 12) / 6)), pas = (q.b - q.a + 12) / n;
    for (let i = 0; i < n; i++) {
      const s = q.a - 6 + (i + .5) * pas, p = surRoute(e, s), y = p.h, C = cos(p.th), S = sin(p.th), i0 = surRoute(e, s - pas / 2), i1 = surRoute(e, s + pas / 2), x = -atan2(i1.h - i0.h, pas), W = W0 + med(e, s), Wa = W0 + med(e, s - pas / 2), Wb = W0 + med(e, s + pas / 2);
      for (const c of [1, -1]) { /* la rambarde suit le bord de la chaussée, même quand elle s'élargit pour une rampe */ const xa = i0.x + cos(i0.th) * Wa * c, za = i0.z - sin(i0.th) * Wa * c, xb = i1.x + cos(i1.th) * Wb * c, zb = i1.z - sin(i1.th) * Wb * c, X = (xa + xb) / 2, Z = (za + zb) / 2, lg = hypot(xb - xa, zb - za), th = atan2(xb - xa, zb - za); for (const h of [.55, 1.05]) F.add('uni', boite(.1, .14, lg + .1), { p: [X, y + h, Z], r: [x, th, 0], c: 0xe9ebeb }); F.add('uni', boite(.18, 1.2, .18), { p: [X, y + .5, Z], c: 0xb9bdbf }); F.add('uni', boite(1.2, .2, lg + .05), { p: [X - C * .55 * c, y - .05, Z + S * .55 * c], r: [x, th, 0], c: 0xcac4b8 }); z.o.push({ x: X, z: Z, c: cos(th), s: sin(th), w: .15, l: lg / 2 + .1 }); if (i % 5 === 2 && (i % 10 === 2) === (c > 0)) this.lampadaire2(F, X, y, Z, p.th - c * PI / 2); }
      F.add('uni', boite(W * 2 + 1, 1.1, pas + .05), { p: [p.x, y - .9, p.z], r: [x, p.th, 0], c: 0xb5afa4 }); if (i % 4 === 2) { F.add('uni', bloc(W * 2 - 1.6, 1.2, 2, .1, 1), { p: [p.x, y - 2, p.z], r: [0, p.th, 0], c: 0xa39c90 }); for (const c of W > 9 ? [-.62, 0, .62] : [-.5, .5]) F.add('uni', rond(.95, 12, 12), { p: [p.x + C * W * c, y - 8.4, p.z - S * W * c], c: 0xa39c90 }); } if (i % 9 === 8) yield;
    }
    const r = hasard(floor(q.x)), m = surRoute(e, q.s); for (let i = 0; i < 22; i++) { const x = m.x + (r() - .5) * 460, zz = m.z + (r() - .5) * 460; if (rive(x, zz) > -14 || this.surLaRoute(x, zz, 14)) continue; this.pirogue(F, x, zz, r() * 6, r() < .3 ? 1.7 : 1, r); }
    for (const [s, d] of [[q.a - 26, 1], [q.b + 26, -1]]) { const p = surRoute(e, s), a = { x: p.x - cos(p.th) * (9.4 + e.k + med(e, s)) * d, z: p.z + sin(p.th) * (9.4 + e.k + med(e, s)) * d }; if (surLot(a.x, a.z)) continue; const M = panneauTexte(768, 192, (g, W, H) => { g.fillStyle = '#7a3f1d'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(10, 10, W - 20, H - 20); ecrire(g, q.nom, W / 2, 66, 66, '#fff', W - 50); const f = eauSous(q.x, q.z); if (!q.nom.includes(f.replace(/^(Fleuve|Rivière) /, ''))) ecrire(g, f, W / 2, 140, 50, '#ffe2b8', W - 50, 'center', 700); }); this.poteau(z, a, p.th + (d > 0 ? PI : 0), 4.2, 1.05, p.h - .3, M, F, 1.5); z.textes.push({ material: M }); }
    yield; yield* this.televerse(); this.fin(z, F); return z;
  },
  lampadaire2(F, x, y, z, th) { F.add('uni', rond(.09, 7.6, 6, .06), { p: [x, y + 3.8, z], c: 0x7d8286 }); F.add('uni', boite(.08, .08, 2), { p: [x + sin(th) * .9, y + 7.6, z + cos(th) * .9], r: [0, th, 0], c: 0x7d8286 }); F.add('lampe', boite(.32, .1, .7), { p: [x + sin(th) * 1.8, y + 7.52, z + cos(th) * 1.8], r: [0, th, 0] }); F.add('halo', new THREE.PlaneGeometry(22, 22), { p: [x + sin(th) * 5, y + .3, z + cos(th) * 5], r: [-PI / 2, 0, 0] }); },
  pirogue(F, x, z, th, k, r) { const c = [0x6a4027, 0x2c5f86, 0x9c3b2a, 0x3d3a34][floor(r() * 4)]; F.add('uni', new THREE.SphereGeometry(1, 12, 5, 0, TAU, PI / 2, PI / 2), { p: [x, .42 * k, z], s: [.75 * k, .6 * k, 4.6 * k], r: [0, th, 0], c }); F.add('uni', boite(1.2 * k, .05, 6.4 * k), { p: [x, .3 * k, z], r: [0, th, 0], c: 0x8a6a48 }); if (k > 1.4) { for (const u of [-3, 0, 3]) for (const w of [-.9, .9]) F.add('uni', rond(.04, 2, 4), { p: [x + sin(th) * u + cos(th) * w, 1.4, z + cos(th) * u - sin(th) * w], c: 0x7a5a3c }); F.add('uni', bloc(2.4, .22, 8.4, .1, 1), { p: [x, 2.45, z], r: [0, th, 0], c: [0xd9c9a0, 0x2b78b8, 0xc9912b][floor(r() * 3)] }); } },
  /* les pinasses au bord de l'eau, là où le fleuve touche la ville */
  port(v) {
    const L = [], r = hasard(v.i * 97 + 3); for (let i = 0; i < 2600 && L.length < (v.t > 1 || v.id === 'mopti' ? 60 : 8); i++) { const a = r() * TAU, d = sqrt(r()) * v.r * .9, x = v.x + sin(a) * d, z = v.z + cos(a) * d, q = rive(x, z); if (q > -3 || q < -16 || distRoute(x, z) < 26 || L.some(o => hypot(o[0] - x, o[1] - z) < 13)) continue; const gx = rive(x + 6, z) - rive(x - 6, z), gz = rive(x, z + 6) - rive(x, z - 6); L.push([x, z, atan2(gx, gz) + (r() - .5) * .5, r() < (v.id === 'mopti' ? .5 : .25) ? 1.7 : 1]); }
    const G = new Map(); for (const o of L) { const k = cleC(floor(o[0] / 320), floor(o[1] / 320)); G.has(k) ? G.get(k).push(o) : G.set(k, [o]); } for (const l of G.values()) this.zones.push({ x: l[0][0], z: l[0][1], r: 620, fait: () => { const z = this.zone(), q = hasard(floor(l[0][0])); for (const [x, y, th, k] of l) this.pirogue(z.F, x, y, th, k, q); this.fin(z, z.F); return z; } });
  },

  /* ---- Les vrais monuments ---- */
  *monument(m) {
    const z = this.zone(), { Q, F } = z, { x, z: zz, th } = m, S = sin(th), C = cos(th), P = (a, b) => [x + a * C + b * S, zz - a * S + b * C], y = hauteur(...P(0, m.d / 2)) - .1, r = hasard(9), bl = (a, b, w, h, d, c, y0 = 0, t = .2) => { const p = P(a, b); F.add('uni', bloc(w, h, d, t, 1), { p: [p[0], y + y0 + h / 2, p[1]], r: [0, th, 0], c }); }, solide = (a, b, w, d) => { const p = P(a, b); z.o.push({ x: p[0], z: p[1], c: C, s: S, w: w / 2, l: d / 2 }); };
    if (m.type === 'bceao') {         // la tour de la BCEAO, ocre, 20 étages
      const c = 0xdba77c, H = Q.immeuble(x, y - 1, zz, th, 21, 21, 20, r, { c: 0xf0c9a0, rez: [14], etage: [14], cote: 1, he: 3.7, baie: 7 }) - 1; for (const a of [-10.6, -5.3, 0, 5.3, 10.6]) for (const f of [1, -1]) { bl(a, 10.8 * f, 1.5, H + 3, 1, c, -1); bl(10.8 * f, a, 1, H + 3, 1.5, c, -1); } bl(0, 0, 17, 5, 17, c, H); bl(0, 0, 10, 4, 10, 0xc98f62, H + 5); for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = P(a * 10.6, b * 10.6); F.add('uni', new THREE.ConeGeometry(1.1, 4, 6), { p: [p[0], y + H + 4, p[1]], c }); } F.add('uni', rond(.15, 9, 6), { p: [x, y + H + 13, zz], c: 0xdddddd }); bl(0, 0, 26, 5.5, 26, 0xe0b48a, -1, .1); solide(0, 0, 26, 26); this.enseigne(z, { pt: (u, w) => { const p = P(u, w); return { x: p[0], z: p[1] }; }, versRue: th }, 0, 13.1, y + 3.4, 9, 1.4, 'BCEAO', 0x7a3f1d);
    } else if (m.type === 'mosquee') { // la Grande Mosquée de Bamako
      const c = 0xf0e9da, v = 0x4f8a6a; bl(0, -2, 40, 9.5, 28, c, -1); bl(0, -2, 34, 3, 22, 0xe6dcc6, 8.5); { const p = P(0, -2); F.add('uni', new THREE.SphereGeometry(7, 24, 12, 0, TAU, 0, PI / 2), { p: [p[0], y + 11.4, p[1]], c: v }); F.add('uni', rond(7.2, 1.2, 24), { p: [p[0], y + 11.2, p[1]], c }); F.add('uni', rond(.12, 3, 5), { p: [p[0], y + 19.6, p[1]], c: 0xd8b04a }); }
      for (const a of [-19, 19]) { bl(a, 13, 4.6, 24, 4.6, c, -1); const p = P(a, 13); F.add('uni', rond(3.1, 1, 12), { p: [p[0], y + 23.4, p[1]], c: 0xe0d5bd }); F.add('uni', rond(1.7, 9, 12, 1.5), { p: [p[0], y + 28, p[1]], c }); F.add('uni', rond(2.3, .7, 12), { p: [p[0], y + 32.6, p[1]], c: 0xe0d5bd }); F.add('uni', new THREE.ConeGeometry(1.6, 5, 12), { p: [p[0], y + 35.4, p[1]], c: v }); } for (let a = -15; a <= 15; a += 5) { bl(a, 12.6, .9, 7.5, 1.4, 0xe6dcc6, 0); if (a < 15) { const p = P(a + 2.5, 12.15); F.add('uni', boite(2.7, 5, .1), { p: [p[0], y + 2.6, p[1]], r: [0, th, 0], c: 0x3d5a4a }); } } solide(0, -2, 40, 28); solide(-19, 13, 4.6, 4.6); solide(19, 13, 4.6, 4.6);
    } else if (m.type in { askia: 1, djingue: 1, sankore: 1, mamelon: 1, gare: 1, toguna: 1, fort: 1, stade: 1 }) { this.batirMonument(z, m, P, bl, solide, y, r);
    } else if (m.type === 'afrique') { // la Tour de l'Afrique
      const L = [0xc98a5e, 0xe8d9b8, 0xb5563a, 0xe8d9b8, 0x4f7a4a, 0xe8d9b8, 0xd9a13a, 0xe8d9b8]; F.add('uni', rond(8, 2.2, 24), { p: [x, y + .6, zz], c: 0xd9cdb8 }); L.forEach((c, i) => F.add('uni', rond(5.6 - i * .32, 4.6, 16, 5.3 - i * .32), { p: [x, y + 3.6 + i * 4.6, zz], c })); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; F.add('uni', bloc(.7, 37, 1.3, .2, 1), { p: [x + sin(a) * 4.9, y + 19, zz + cos(a) * 4.9], r: [0, a, 0], c: 0x9c5c38 }); } F.add('uni', rond(4, 1.6, 20, 6.6), { p: [x, y + 39.4, zz], c: 0xc98a5e }); F.add('uni', rond(6.6, 1.2, 20), { p: [x, y + 40.8, zz], c: 0xe8d9b8 }); F.add('uni', new THREE.SphereGeometry(3.4, 18, 12), { p: [x, y + 44.4, zz], c: 0x4f7a4a }); F.add('uni', rond(.12, 6, 5), { p: [x, y + 50, zz], c: 0xdddddd }); z.o.push({ x, z: zz, c: 1, s: 0, w: 6.4, l: 6.4 });
    } else { this.mosquee(z, { pt: (u, w) => { const p = P(u, 46 - w); return { x: p[0], z: p[1] }; }, versRue: th }, y); }
    yield; yield* this.televerse(); this.fin(z, F); return z;
  },
});
