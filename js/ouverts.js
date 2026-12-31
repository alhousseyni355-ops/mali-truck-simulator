'use strict';
/* Les immeubles des villes où l'on entre, faits dans Blender : la banque (crédits), la mairie (papiers du camion),
   la clinique avec sa pharmacie, et le marché couvert. On pousse la porte à pied, sans bouton ni écran noir. */
Object.assign(LIEUX_T, {
  banque: { nom: 'Banque', c: '#0f5a50', p: 'M12 2l10 5.500v2H2v-2zM4 11h3v7H4zm6.500 0h3v7h-3zM17 11h3v7h-3zM2 19.500h20V22H2z' },
  mairie: { nom: 'Mairie', c: '#96502a', p: 'M11 1.500h1.200V3H16v2.500h-3.800V7L14 9v3h7.500V22H14v-4.500a2 2 0 00-4 0V22H2.500V12H10V9l1-2zM5 14.500V18h2v-3.500zm12 0V18h2v-3.500z' },
  clinique: { nom: 'Clinique et pharmacie', c: '#128c54', p: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z' },
});
for (const k of ['banque', 'mairie', 'clinique']) LIEUX_T[k].v = new Path2D(LIEUX_T[k].p);
ICONES.soinV = '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor" stroke="none"/>'; ICONES.banqueV = '<path d="M12 2l10 5.500v2H2v-2zM4 11h3v7H4zm6.500 0h3v7h-3zM17 11h3v7h-3zM2 19.500h20V22H2z" fill="currentColor" stroke="none"/>';
GESTES_IC.unshift([/crédit|compte/, 'banqueV'], [/papiers|cartes grises/, 'papiers'], [/pharmacie|médecin/, 'soinV']);
for (const L of TOUS_LIEUX) if (L.type === 'marche') L.modele = 'halle';

Object.assign(Arrets.T, {
  banque: { w0: 10, site: [-20.4, 20.4, -3, 35], corps: [-10, 10, 13, 30], jour: [0, 19, 18, 9], autos: [[-14.6, 15.6, 1], [15, 15.6, 1]], camions: [], gens: [], lampes: [[-16.5, 14.6], [16.5, 14.6], [0, 8]] },
  mairie: { w0: 10, site: [-20.4, 20.4, -3, 36], corps: [-13, 13, 11.5, 31], jour: [0, 19, 18, 9], autos: [], camions: [], gens: [], lampes: [[-4.6, 6.4], [4.6, 6.4], [-9, 11], [9, 11]] },
  clinique: { w0: 10, site: [-20.4, 20.4, -3, 33], corps: [-14, 14, 9, 28], jour: [0, 19, 18, 9], autos: [[10.5, 10.7], [16.6, 10.7]], camions: [], gens: [], lampes: [[-16.5, 13.4], [16.5, 13.4], [.3, 11]] },
  halle: { w0: 10, site: [-35.6, 35.6, -3, 63], corps: [-22, 22, 15, 45], jour: [0, 34, 30, 24], autos: [], camions: [], gens: [], lampes: [[-12, 9], [12, 9]] },
});
Object.assign(Arrets.GESTES, {
  credit: ['Prendre ou rembourser un crédit', 'banque', 2.2], dab: ['Voir mon compte', 'banque', 1.7], guichet: ['Prendre ou rembourser un crédit', 'banque', 2], papiers: ['Renouveler les papiers', 'mairie', 2.3], grises: ['Voir les cartes grises', 'mairie', 2.2],
  pharmacie: ['Acheter à la pharmacie', 'pharmacie', 2.3], medecin: ['Voir le médecin', 'medecin', 2], fruits: ['Acheter des fruits', 'fruits', 2.2], epices: ['Acheter des épices', 'epices', 2.2], epicerie: ['Acheter à la boutique', 'boutique', 2.2], poisson: ['Acheter du poisson fumé', 'poisson', 2.2], repas: ['Commander à manger', 'repas', 2.4],
});

const Ouverts = {
  pose(D, z, L, y, r) {
    const n = Arrets.modele(L), T = Arrets.T[n], th = L.versRue, l = L.demi || 36; D.dalle(z.B, L, y, -l, l, 7, T.w0 + 3.2, 0xffe4c0);
    if (n === 'halle') { /* derrière le marché : la terre battue, des étals et des arbres */ D.dalle(z.B, L, y - .02, -36, 36, 60, 97, 0xd98f62); this.dehors(z, L, y, r); }
    Immeubles.pose(z, L, n, 0, T.w0, { type: L.type, site: T.site, corps: T.corps, portee: n === 'halle' ? 58 : 44, nom: () => L.nom });
    for (const [a, b] of T.lampes) { const p = Arrets.pt(L, a, b); z.F.add('halo', new THREE.PlaneGeometry(22, 22), { p: [p.x, y + (n === 'halle' ? .19 : .14), p.z], r: [-PI / 2, 0, 0] }); }
    for (const [a, b, t] of T.autos) { if (r() > .7) continue; const p = Arrets.pt(L, a, b), v = th + (t ? PI / 2 : 0); if (J && [...J.camions, ...J.remorques || []].some(q => q.pos && hypot(q.pos.x - p.x, q.pos.z - p.z) < 15)) continue; z.voitures.push({ x: p.x, z: p.z, y, th: v, k: floor(r() * 3), c: floor(r() * 9) }); z.o.push({ x: p.x, z: p.z, c: cos(v), s: sin(v), w: .95, l: 2.2 }); }
    if (n === 'halle') for (let i = 0; i < 16; i++) { const p = L.pt((r() - .5) * 60, 14 + r() * 8); D.gens_(z, { ...p, y: y + .02 }, th + (r() - .5) * 5, r, 0); }
  },
  /* les étals de plein air, simples et légers */
  dehors(z, L, y, r) {
    const { F } = z, th = L.versRue, T = [0xd8402c, 0xf0b429, 0x2b78b8, 0x3b9a5f, 0xe9e3d6, 0xc75a93];
    for (let i = -3; i <= 3; i++) for (let j = 0; j < 2; j++) { if (r() < .2) continue; const p = L.pt(i * 9 + (r() - .5) * 2, 79 + j * 10 + (r() - .5) * 2), c = T[floor(r() * 6)]; F.add('uni', boite(2.6, .8, 1.3), { p: [p.x, y + .4, p.z], r: [0, th, 0], c: 0x8a6440 }); for (let k = 0; k < 5; k++) F.add('uni', new THREE.IcosahedronGeometry(.22, 0), { p: [p.x + (r() - .5) * 2, y + .9, p.z + (r() - .5) * .8], c: [0xe8912a, 0xc8321f, 0x7fa33a, 0xf0c93a, 0x7a3f22][floor(r() * 5)] }); F.add('uni', rond(.04, 2.6, 5), { p: [p.x, y + 1.3, p.z], c: 0xb9b4a8 }); F.add('uni', new THREE.ConeGeometry(2, .7, 10, 1, true), { p: [p.x, y + 2.75, p.z], r: [0, r(), 0], c }); z.o.push({ x: p.x, z: p.z, c: cos(th), s: sin(th), w: 1.3, l: .65 }); }
  },
  /* une partie d'avant : un camion laissé là où se trouve maintenant un immeuble est mis devant, le long de la rue */
  range(p) {
    if (p.ouv) return; p.ouv = 1; const n = new Map(), met = q => { if (!q || !q.pos) return false; const L = TOUS_LIEUX.find(l => l.type in this.TYPES && abs(l.x - q.pos.x) < 110 && abs(l.z - q.pos.z) < 110 && dansLieu(l, q.pos.x, q.pos.z, 1)); if (!L) return false; const k = n.get(L) || 0, m = L.modele === 'halle', o = L.pt((k % 2 ? 1 : -1) * (m ? 12 : 9), (m ? 17 : 9.4) + (k >> 1) * 3.4); n.set(L, k + 1); q.pos = { x: o.x, z: o.z, th: L.cote > 0 ? L.th + PI : L.th }; return true; };
    p.camions.forEach((c, i) => { if (met(c) && i === p.actif) { p.pied = null; if (p.thR !== undefined) p.thR = c.pos.th; } }); for (const r of p.remorques || []) met(r);
  },
  TYPES: { marche: 1, banque: 1, mairie: 1, clinique: 1 },
  /* ---- Ce que l'on y fait ---- */
  U: {
    banque() { Ui.guichetBanque(); }, mairie() { Ui.guichetMairie(); },
    pharmacie() { Ui.achats('Pharmacie', [['Vitamines', 'Un tube pour la semaine', 3000, .2], ['Sels et eau pure', 'Contre la chaleur', 800, .08], ['Baume pour le dos', 'Après une longue route', 2000, .12], ['Pastilles au gingembre', 'Pour rester éveillé', 600, .06]]); },
    medecin() { const q = round((1 - J.fatigue) * 100); if (J.fatigue < .08) return Ui.dire('Le médecin te trouve en pleine forme', 'bien'); Ui.demande('Voir le médecin ?', `Ta forme est à ${q} %. La visite dure 45 minutes et coûte ${fcfa(7500)}.`, ['Entrer', 'Pas maintenant']).then(r => { if (r || !Partie.depense(7500, 'Visite chez le médecin')) return; J.fatigue = max(0, J.fatigue - .45); Partie.avance(45); Son.gagne(); Ui.dire(`Ta forme : ${round((1 - J.fatigue) * 100)} %`, 'bien'); Sauve.vite(); }); },
    fruits() { Ui.achats('Chez Tanti Awa', [['Mangues', 'Mûres, du verger de Yanfolila', 500, .07], ['Bananes', 'Le petit régime', 400, .06], ['Oranges', 'Épluchées sur place', 300, .05], ['Pastèque', 'Une grande tranche', 200, .04]]); },
    epices() { Ui.achats('Épices de Mopti', [['Gingembre frais', 'Ça réveille', 300, .06], ['Kinkéliba', 'La tisane du matin', 400, .07], ['Dattes de Gao', 'Un cornet', 500, .07]]); },
    poisson() { Ui.achats('Poisson du fleuve', [['Capitaine fumé', 'Avec du pain', 1500, .16], ['Friture du Niger', 'Bien croustillante', 1000, .12]]); },
    repas() { Ui.achats('Le coin repas du marché', [['Riz au gras', 'La grande assiette', 1500, .2], ['Fakoye', 'Comme à Gao', 2000, .24], ['Alloco et œufs', 'Bien chaud', 800, .12], ['Jus de tamarin', 'Très frais', 300, .05]]); },
  },
};
for (const k of ['marche', 'banque', 'mairie', 'clinique']) Decor[k] = petitLieu(function (z, L, y, r) { Ouverts.pose(this, z, L, y, r); });
/* les guichets : on s'adresse à la personne derrière la vitre */
{ const avant = Arrets.actions; Arrets.actions = function (b, pres) { const l = avant.call(this, b, pres); if (b.nom === 'banque' && !l.length && b.I.gens.some(g => g.r === 'guichet' && pres(g.p, 2.2))) l.push({ t: this.GESTES.guichet[0], f: () => Jeu.utilise('banque') }); return l; }; }

Object.assign(Ui, {
  /* la banque : ce que l'on doit, ce que l'on peut emprunter */
  guichetBanque() {
    const C = Bureau.est('comptable'), P = J.pret, niv = Partie.niveau(), taux = C ? Bureau.taux() : 12, jours = C ? 30 : 20, L = C ? [[1e7, 1], [3e7, 1], [8e7, 1]] : [[1e6, 1], [3e6, 2], [8e6, 3], [2e7, 6]]; this.page = () => this.guichetBanque();
    this.ouvre('Banque Sanu', `<div class="chiffres"><div><b>${fcfa(J.argent)}</b><span>sur ton compte</span></div><div><b>${P ? fcfa(P.reste) : 'Aucun'}</b><span>${P ? 'à rembourser' : 'crédit en cours'}</span></div>${P ? `<div><b>${fcfa(P.jour)}</b><span>retirés chaque jour</span></div>` : ''}</div>${P
      ? `<h3>Rembourser</h3><div class="liste">${[[.25, 'Un quart'], [.5, 'La moitié'], [1, 'Tout le crédit']].map(([k, t]) => { const n = k < 1 ? round(P.reste * k / 1000) * 1000 : P.reste; return `<div class="rang"><div><b>${t}</b></div><button class="btn ${k < 1 ? 'g' : ''}" data-a="bqRend|${k}" ${J.argent < n ? 'disabled' : ''}>${fcfa(n)}</button></div>`; }).join('')}</div>`
      : `<h3>Prendre un crédit</h3><p class="doux">${taux} % d’intérêts, remboursés un peu chaque jour pendant ${jours} jours.</p><div class="liste">${L.map(([n, v]) => { const non = !C && niv < v; return `<div class="rang"><div><b>${fcfa(n)}</b><small>${non ? 'À partir du niveau ' + v : fcfa(n * (1 + taux / 100) / jours) + ' par jour'}</small></div><button class="btn ${non ? 'g' : ''}" data-a="bqPrend|${n}" ${non ? 'disabled' : ''}>Prendre</button></div>`; }).join('')}</div>`}`, { nom: 'guichet' });
  },
  /* la mairie : la vignette, l'assurance, les cartes grises. Au guichet, pas de frais en plus */
  guichetMairie() {
    const chef = Carriere.patron(); this.page = () => this.guichetMairie();
    this.ouvre('Papiers du camion', `${chef ? `<p class="doux">${PATRONNE.chef} s’occupe des papiers de son camion.</p>` : '<p class="doux">Au guichet, un an de plus coûte moins cher que par le menu.</p>'}<div class="liste">${Object.entries(PAPIERS).map(([k, p]) => { const r = Bureau.reste(k), ok = r > 3, mort = r < 0; return `<div class="rang ico">${ic(k === 'permis' ? 'homme' : k === 'carte' ? 'garageA' : 'papiers')}<div><b>${p.nom}</b><small>${p.fixe ? (k === 'permis' ? esc(J.nom) + ', poids lourds' : `${J.camions.length} camion${J.camions.length > 1 ? 's' : ''} au nom de ${esc(chef ? PATRONNE.nom : J.nomE)}`) : mort ? `Périmée depuis ${joursT(-r)}` : `Encore ${joursT(r)}`}</small></div><div class="cote"><span class="puce ${mort ? 'rouge' : ok ? 'vert' : 'orange'}">${mort ? 'Périmée' : ok ? 'Valide' : 'Bientôt finie'}</span>${p.fixe || chef ? '' : `<button class="btn ${ok ? 'g' : ''}" data-a="maPapier|${k}">Un an de plus, ${fcfa(Bureau.prixPapier(k, 1))}</button>`}</div></div>`; }).join('')}</div>`, { nom: 'guichet' });
  },
});
Object.assign(Ui.A, {
  bqPrend(n) { n = +n; if (J.pret) return; const C = Bureau.est('comptable'), t = n * (1 + (C ? Bureau.taux() : 12) / 100); J.pret = { reste: t, jour: round(t / (C ? 30 : 20)) }; Partie.paie(n, 'Crédit de la Banque Sanu'); Son.gagne(); this.refait(); Sauve.vite(); },
  bqRend(k) { k = +k; if (!J.pret) return; const n = k < 1 ? round(J.pret.reste * k / 1000) * 1000 : J.pret.reste; if (!Partie.depense(n, k < 1 ? 'Crédit remboursé en partie' : 'Crédit remboursé')) return; if (k < 1) J.pret.reste -= n; else { J.pret = null; Son.gagne(); } this.refait(); Sauve.vite(); },
  maPapier(k) { if (Bureau.renouvelle(k, 1)) { Son.gagne(); this.refait(); Sauve.vite(); } },
});
