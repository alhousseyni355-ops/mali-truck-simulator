'use strict';
/* Les arrêts de la route, faits dans Blender : station, pneumatique, restaurants, hôtels et péages.
   On y entre à pied par la porte ouverte : la boutique, la salle, la réception, les chambres. */
Object.assign(LIEUX_T, { hotel: { nom: 'Hôtel', c: '#6a3a8c', p: 'M2 5h2.400v8H21a1.500 1.500 0 011.500 1.500V20h-2.400v-2.500H4.400V20H2zM7.800 7.200a2.300 2.300 0 110 4.600 2.300 2.300 0 010-4.600zM11.500 7.500H18a3 3 0 013 3v1.300h-9.500z' } });
LIEUX_T.hotel.v = new Path2D(LIEUX_T.hotel.p);

const Arrets = {
  /* w0 : où commence le modèle sur le terrain. site : là où l'on marche. corps : ce qui a un dedans. Tout est en mètres, dans le repère du modèle */
  T: {
    station: { w0: 4.4, site: [-35, 35, 2.7, 72], corps: [-14, 10.7, 50, 67], jour: [0, 33, 18, 20], autos: [[30.8, 20.05, 1], [30.8, 22.95, 1], [30.8, 25.85, 1], [12.05, 64.8], [17.85, 64.8], [20.75, 64.8]], camions: [[-31.8, 51.6], [-27.9, 51.6], [-23.9, 51.6], [-20, 51.6]], gens: [[0, 20, .18, 0, 'ouvrier'], [.3, 37.6, .18, PI, 'ouvrier'], [-9.2, 48.8, 0, PI + .3], [4.6, 48.6, 0, 1.2]] },
    pneus: { w0: 10, site: [-35, 35, -3, 62], corps: [-13.2, 23.7, 24.8, 42.2], jour: [5, 33, 20, 11], autos: [], camions: [[15.95, 43.4], [23.75, 43.4], [-32.05, 23.6], [-28.15, 23.6], [-24.25, 23.6]], gens: [[20.4, 23.6, 0, PI + .4], [22, 23.9, 0, PI - .3]] },
    hotel: { w0: 10, site: [-35, 35, -3, 64], corps: [-22.6, 30.3, 19.6, 43.9], jour: [0, 27, 24, 12], autos: [[15.96, 26.2], [18.96, 26.2], [21.96, 26.2], [24.96, 26.2]], camions: [[-32.05, 34.6], [-28.15, 34.6], [-24.25, 34.6]], gens: [[3.2, 22.4, 0, .5], [4.1, 22.1, 0, -.9]] },
    resto1: { w0: 10, site: [-33, 33, -3, 45], corps: [-15, 15, 14.2, 37.3], jour: [0, 24, 18, 12], autos: [[29.2, 14.95, 1], [29.2, 17.85, 1], [29.2, 20.75, 1]], camions: [[-29.8, 15], [-25.8, 15], [-21.8, 15]], gens: [] },
    resto2: { w0: 10, site: [-33, 33, -3, 45], corps: [-15, 15, 13.6, 35.9], jour: [0, 23, 18, 12], autos: [[29.2, 14.95, 1], [29.2, 17.85, 1], [29.2, 20.75, 1]], camions: [[-29.8, 15], [-25.8, 15], [-21.8, 15]], gens: [] },
    resto3: { w0: 10, site: [-33, 33, -3, 45], corps: [-15.5, 15.5, 13, 36.5], jour: [0, 23, 18, 12], autos: [[29.2, 14.95, 1], [29.2, 17.85, 1], [29.2, 20.75, 1]], camions: [[-29.8, 15], [-25.8, 15], [-21.8, 15]], gens: [] },
  },
  modele: L => L.type === 'resto' ? L.modele : L.type,
  de(L) { return this.T[this.modele(L)]; },
  /* un point du modèle sur le terrain, et l'inverse */
  pt(L, x, y) { return L.pt(Immeubles.k(L) * x, this.de(L).w0 + y); },
  ici(L, x, z) { const [u, w] = L.uw(x, z); return [u * Immeubles.k(L), w - this.de(L).w0]; },
  POMPES: [20, 28.8, 37.6, 46.4].flatMap(y => [[-2.9, y], [2.9, y]]),
  /* le camion est-il entre deux rangées de pompes ? */
  piste(L, x, z) { const [X, Y] = this.ici(L, x, z); return abs(X) < 12 && Y > 14.5 && Y < 52; },
  /* où l'on prend un pistolet ou un tuyau d'air ; a : où pend le tuyau ; e : l'écran de la pompe */
  prises(L) {
    if (L.pr_) return L.pr_; const y = L.h, P = (a, b) => this.pt(L, a, b); if (L.type === 'pneus') return L.pr_ = [{ ...P(-4.45, 23.9), k: 'air', y: y + 1.25, a: P(-4.45, 24.5), L, t: 'Prendre le tuyau d’air', r: 26, neuf: 1 }];
    return L.pr_ = [...this.POMPES.flatMap(([a, b]) => [-1, 1].map(s => ({ ...P(a + .4, b + s * .95), k: 'gasoil', y: y + 1.62, a: P(a + .4, b + s * .3), e: { p: P(a - .28, b + s * .262), o: P(a - .28, b), y: y + 1.6 }, L, t: 'Prendre le pistolet', r: 10 }))), { ...P(-31.2, 39.1), k: 'air', y: y + 1, a: P(-31.2, 39.8), L, t: 'Prendre le tuyau d’air', r: 26 }];
  },
  /* une seule fois, sur une partie d'avant : ce qui était garé dans un arrêt refait est mis dans l'allée, face à la rue */
  range(p) {
    if (p.arr) return; p.arr = 1; const n = new Map(), X = { station: -26, pneus: -20, hotel: -14 }, met = q => { if (!q || !q.pos) return false; const L = TOUS_LIEUX.find(l => (l.type === 'station' || l.type === 'pneus' || l.type === 'resto') && abs(l.x - q.pos.x) < 110 && abs(l.z - q.pos.z) < 110 && dansLieu(l, q.pos.x, q.pos.z)); if (!L) return false; const k = n.get(L) || 0, o = this.pt(L, (X[this.modele(L)] ?? -26) + k * 4.2, 8); n.set(L, k + 1); q.pos = { x: o.x, z: o.z, th: L.versRue }; return true; };
    p.camions.forEach((c, i) => { if (met(c) && i === p.actif) { p.pied = null; if (p.thR !== undefined) p.thR = c.pos.th; } }); for (const r of p.remorques || []) met(r);
  },
  /* ---- Ce que l'on fait dedans, à pied ---- */
  GESTES: { boutique: ['Acheter à la boutique', 'boutique', 2.2], boisson: ['Prendre une boisson', 'boisson', 1.7], boisson2: ['Prendre une boisson', 'boisson', 1.7], cafe: ['Boire un café', 'cafe', 1.8], commande: ['Commander à manger', 'maquis', 2], commande2: ['Commander à manger', 'maquis', 1.8], commande3: ['Commander à manger', 'maquis', 1.8], the: ['Boire un thé', 'the', 2], reception: ['Dormir, prendre une chambre', 'chambre', 2], lit0: ['Dormir ici', 'chambre', 2], lit1: ['Dormir ici', 'chambre', 2], lit2: ['Dormir ici', 'chambre', 2], lit3: ['Dormir ici', 'chambre', 2] },
  actions(b, pres) { const l = []; for (const k in this.GESTES) { const [t, u, r] = this.GESTES[k]; if (pres(b.I.points[k], r)) l.push({ t, f: () => Jeu.utilise(u) }); } return l; },
  /* ---- Poser le modèle, les autos garées et les gens de la cour ---- */
  pose(D, z, L, y, r) {
    const n = this.modele(L), T = this.T[n], th = L.versRue; if (T.w0 > 5) D.dalle(z.B, L, y, -36, 36, 7, T.w0 + 3.2, /1|3/.test(n) ? 0xffbf7e : 0xffe4c0);
    Immeubles.pose(z, L, n, 0, T.w0, { type: L.type, site: T.site, corps: T.corps, portee: 48, nom: () => n === 'hotel' ? 'Bienvenue chez ' + L.nom.replace(/^Hôtel /, '') : L.nom });
    /* la lumière des lampadaires au sol, la nuit */ for (const [a, b, da, db] of n === 'station' ? [[4, 8.4, 0, 1], [33.6, 10.6, -1, 0], [-32.8, 20.4, 1, 0], [-34, 56, 1, 0]] : /resto/.test(n) ? [[-22.4, 33, 1, 0], [28.8, 28, -1, 0], [-15, 5.6, 0, 1], [15, 5.6, 0, 1]] : [[-34.2, 21, 1, 0], [34.2, 19, -1, 0], [-12, 9, 0, 1], [14, 9, 0, 1]]) { const p = this.pt(L, a + da * 3, b + db * 3); z.F.add('halo', new THREE.PlaneGeometry(25, 25), { p: [p.x, y + .14, p.z], r: [-PI / 2, 0, 0] }); }
    const gare = ([a, b, t], k, l, e) => { const p = this.pt(L, a, b), v = th + (t ? PI / 2 : 0); /* jamais sur un camion ou une remorque du joueur */ if (J && [...J.camions, ...J.remorques || []].some(q => q.pos && hypot(q.pos.x - p.x, q.pos.z - p.z) < 15)) return; z.voitures.push({ x: p.x, z: p.z, y, th: v, k, c: floor(r() * 9) }); z.o.push({ x: p.x, z: p.z, c: cos(v), s: sin(v), w: e, l }); };
    for (const q of T.autos) if (r() < .62) gare(q, floor(r() * 3), 2.2, .95); for (const q of T.camions) if (r() < .5) gare(q, 5, 3.6, 1.15);
    for (const [a, b, h, t, m] of T.gens) { const p = this.pt(L, a, b); D.gens_(z, { ...p, y: y + h }, th + t, r, 0, m); }
  },
};
/* quel restaurant où : dans les villes un hôtel avec sa salle, sauf trois ; sur la route les quatre à tour de rôle */
{ let i = 0; const V = { sikasso: 'resto1', san: 'resto2', koutiala: 'resto3' }; for (const L of TOUS_LIEUX) if (L.type === 'resto') { L.modele = L.route ? ['resto1', 'resto2', 'hotel', 'resto3'][i++ % 4] : V[L.ville.id] || 'hotel'; if (L.modele === 'hotel') L.nom = L.nom.replace(/^Restaurant /, 'Hôtel '); } }

Object.assign(Decor, {
  station: petitLieu(function (z, L, y, r) { Arrets.pose(this, z, L, y, r); }),
  pneus: petitLieu(function (z, L, y, r) { Arrets.pose(this, z, L, y, r); }),
  resto: petitLieu(function (z, L, y, r) { Arrets.pose(this, z, L, y, r); }),
  /* ---- Le péage : deux voies par sens, les camions à droite ---- */
  *douane(q) {
    const z = this.zone(), e = q.e, y = q.plat.h, C = new Site(z, q.x, q.z, q.th, y), F = z.F, th = q.th, L = { type: 'peage', nom: 'Péage ' + q.hom, h: y, versRue: th, k_: 1, pt: (u, w) => { const p = C.p(u, 0, w); return { x: p[0], z: p[2] }; } };
    for (const l of e.larges) if (q.s > l.s0 && q.s < l.s1) bandeLarge(z, e, l); for (const s of [-1, 1]) ilot(z, e, q.s + (s > 0 ? 16.4 : -62), q.s + (s > 0 ? 62 : -16.4), .65, 'pave', 0xb9a98c); yield;
    Immeubles.pose(z, L, 'peage', 0, 0, { y: .03, type: 'peage', site: [-35, 35, -17, 17], corps: [17.7, 30.7, -1.3, 11.1], portee: 40, nom: () => L.nom });
    for (const u of [-9, 0, 9]) C.a('halo', new THREE.PlaneGeometry(20, 24), u, .09, 0, 0xffffff, { r: [-PI / 2, 0, 0] });
    /* les barrières : le bras et le feu ; les poteaux sont dans le modèle */ q.barrieres = [1, -1].flatMap(s => [[7.15, 4.3], [12.3, 3.9]].map(([l, long], i) => { const u = -l * s, w = 3.1 * s, p = C.p(u, 0, w), g = new THREE.Group(), f = new Forge(), n = round(long / .62); for (let k = 0; k < n; k++) f.add('uni', boite(long / n, .15, .08), { p: [.35 + (k + .5) * long / n, 0, 0], c: k % 2 ? 0xf5f3ec : 0xcf1f1a }); f.add('uni', rond(.09, .06, 10), { p: [long, 0, .06], r: [PI / 2, 0, 0], c: 0xff2a14 }); g.add(f.groupe(MAT)); g.position.set(p[0], y + 1.2, p[2]); g.rotation.order = 'YXZ'; g.rotation.y = th + (s > 0 ? 0 : PI); z.g.add(g); const m = new THREE.Mesh(new THREE.CircleGeometry(.15, 20), new THREE.MeshBasicMaterial({ color: 0xff2a14 })), pf = C.p(u, 2.72, w - s * .175); m.position.set(...pf); { const a = C.p(u, 0, w - s); m.rotation.y = atan2(a[0] - pf[0], a[2] - pf[2]); } z.g.add(m); return { g, feu: m, h0: m.position.y, sens: s, s: q.s + 3.1 * s, u: 3.1 * s, l: -(i ? 10.05 : 5) * s, larg: long / 2, pl: i, ouvre: 0, ok: false }; }));
    /* marquage : lignes, flèches ; hors de la dalle */ for (const s of [-1, 1]) { for (const k of [-1, 1]) C.ligne([[-s * 7.5, k * s * 17.4], [-s * 7.5, k * s * 46]], .14, BLANC, k < 0 ? null : [3, 3]); for (const w of [-22, -36]) { C.fleche(-s * 5, s * w, 0, s); C.fleche(-s * 9.9, s * w, 0, s); } for (let i = 0; i < 4; i++) C.ligne([[-s * 3.3, -s * (18.5 + i * .7)], [-s * 11.8, -s * (18.5 + i * .7)]], .22, JAUNE_R); }
    /* les vendeuses au bord, la voiture de patrouille */ for (const s of [-1, 1]) { for (const k of [-24, 24]) C.lampe(s * 14.2, k, 0, 1, 7); for (let i = 0; i < 4; i++) { const a = -s * 13.7, b = -s * (19 + i * 5), p = C.p(a, -.1, b); z.gens.push({ x: p[0], z: p[2], y: p[1], th: C.th + (s > 0 ? PI / 2 : -PI / 2) + (i - 1.5) * .4, l: i % 2 ? 4 : 0, v: .8, ph: i * 2.7 + 5, c: i * 5 % 12, h: .96, f: true }); } } C.dalle(-24, -13.2, -20, 20, 0xcdb796, -.1); patrouille(C, -18.5, 11, .5);
    for (const [a, b] of [[26.05, -6.1], [28.95, -6.1]]) C.auto(a, -b, 0, 1); yield;
    /* l'annonce : 150 mètres avant, ralentir, camions à droite */ for (const s of [1, -1]) { const p = surRoute(e, q.s - s * 150), l = 8.9, x = p.x - cos(p.th) * l * s, zz = p.z + sin(p.th) * l * s; if (!this.surLaRoute(x, zz, 7)) { const M = panneauTexte(768, 512, (g, W, H) => { g.fillStyle = '#1650a8'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeRect(16, 16, W - 32, H - 32); ecrire(g, 'PÉAGE', W / 2, 118, 130, '#fff', W - 80, 'center', 900); ecrire(g, 'à 150 m', W / 2, 222, 76, '#fff', W - 80, 'center', 700); g.fillStyle = '#ffd21f'; g.fillRect(40, 288, W - 80, 176); ecrire(g, 'CAMIONS', W / 2, 340, 76, '#111', W - 120, 'center', 900); ecrire(g, 'VOIE DE DROITE  ↘', W / 2, 420, 58, '#111', W - 120, 'center', 800); }); this.poteau(z, { x, z: zz }, p.th + (s > 0 ? PI : 0), 3, 2, hauteur(x, zz), M, F, 1.5); z.textes.push({ material: M }); } this.limite(z, e, q.s - s * 100, s, 50, F); }
    C.fini(); yield; yield* this.televerse(); this.fin(z, F); q.la = true; const av = z.enleve; z.enleve = () => { if (av) av(); q.barrieres = null; }; return z;
  },
});
