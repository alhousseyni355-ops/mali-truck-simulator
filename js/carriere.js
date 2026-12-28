'use strict';
/* La carrière : d'abord chauffeur chez une patronne, puis à son compte ; camions d'occasion, remorques à soi, chauffeurs sur la route.
   Les personnes et les entreprises sont inventées. */
const PATRONNES = [
  { chef: 'Mariam Diarra', nom: 'Transports Badenya', ville: 'bamako', c: [0x2f8a4e, 0x2a7f86], txt: 'Le riz, le ciment et le sucre au départ de Bamako.' },
  { chef: 'Mariama Maïga', nom: 'Fleuve Transport', ville: 'sevare', c: [0x1c5fa8, 0x1c5fa8], txt: 'Le poisson, le riz et le sel du fleuve Niger.' },
  { chef: 'Koumbele Maïga', nom: 'Dunes Fret', ville: 'segou', c: [0xb5542a, 0xc48a2c], txt: 'Le coton, les mangues et les longues routes.' },
];
/* celle du moment */
const PATRONNE = { get p() { return PATRONNES[J && J.patron && J.patron.p || 0]; }, get nom() { return this.p.nom; }, get chef() { return this.p.chef; } };
/* chaque grade : livraisons et confiance demandées, camion prêté, part de la paie gardée par le chauffeur */
const GRADES = [
  { nom: 'Chauffeur débutant', liv: 0, conf: 0, camion: 'f750', part: .3 },
  { nom: 'Chauffeur confirmé', liv: 3, conf: 55, camion: 'f750a', part: .34 },
  { nom: 'Chauffeur de ligne', liv: 7, conf: 65, camion: 'f750c', part: .38 },
  { nom: 'Chauffeur de confiance', liv: 12, conf: 75, camion: 'titan', part: .42 },
];
/* cap : tonnes de marchandise ; tare : son propre poids */
const REMORQUES = {
  sahel: { nom: 'Porte-conteneur Sahel Line', court: 'Conteneur Sahel', prix: 9e6, cap: 22, tare: 6, txt: 'Coton, tissus, savon, colis, téléphones' },
  mts: { nom: 'Porte-conteneur MTS', court: 'Conteneur MTS', prix: 9.5e6, cap: 30, tare: 6.5, txt: 'Ciment en sacs, riz, sucre, conteneurs lourds : le plus de missions' },
  benne2: { nom: 'Benne 2 essieux', court: 'Benne 2 essieux', prix: 12e6, cap: 22, tare: 5.5, txt: 'Sable, gravier et latérite' },
  benne3: { nom: 'Grande benne 3 essieux', court: 'Benne 3 essieux', prix: 15e6, cap: 32, tare: 6.5, txt: 'Minerai, gravier et latérite en grosse quantité' },
  silo: { nom: 'Citerne Ciment du Sahel', court: 'Citerne à ciment', prix: 17e6, cap: 28, tare: 5.5, txt: 'Ciment en vrac, chaux, farine, sel fin' },
  autos: { nom: 'Porte-voitures', court: 'Porte-voitures', prix: 19e6, cap: 14, tare: 7.5, txt: 'Voitures neuves, occasions et pick-ups : fragile et bien payé' },
  surbaisse: { nom: 'Surbaissée porte-engins', court: 'Porte-engins', prix: 20e6, cap: 62, tare: 8.5, txt: 'Pelleteuses, tuyaux, grumes et convois exceptionnels' },
  frigo: { nom: 'Frigorifique Sahel Frais', court: 'Frigorifique', prix: 22e6, cap: 24, tare: 8.5, txt: 'Mangues, poisson, viande, lait, vaccins' },
};
/* celles qui se repeignent : leur couleur d'origine d'abord */
const teintesRem = t => { const p = GAMME_R[t].paint; if (!p) return []; const c = new THREE.Color().setRGB(p[0], p[1], p[2]).getHex(); NOMS_TEINTES[c] ||= 'D’origine'; return [c, ...TEINTES_REM]; };
const TEINTES_REM = [0x1f5fae, 0x17805a, 0xc8321f, 0xe07a12, 0x6b7480, 0x6a3a8c];

const Carriere = {
  /* une partie d'avant cette mise à jour : déjà à son compte */
  complete(p) { p.patron ??= null; p.remorques ||= []; p.rem ??= null; p.grand ||= []; p.recettes ||= 0; p.base ||= p.garages[0] || 'bamako'; p.nomE ||= 'Transports ' + p.nom; for (const e of p.employes) e.faits ??= 0; Bureau.complete(p); if (p.rem !== null && !p.remorques.some(r => r.n === p.rem)) p.rem = null; },
  /* les anciens camions et les anciennes remorques deviennent ceux de la gamme FOUZOUX : même place, même histoire, et la différence de prix est rendue */
  fouzoux(p) {
    if (p.fz) return 0; p.fz = 1; const V = { koro: [6, 'f750'], baobab: [16, 'f750'], harmattan: [27, 'f750'], hombori: [4.5, 'f750'], faso: [9, 'f750'], niani: [12, 'f750'], faleme: [22, 'f750'], bani: [30, 'f750'], djoliba: [41, 'f750a'], kankou: [34, 'f750c'], macina: [38, 'f750c'], askia: [52, 'f750c'], titan: [62, 'titan'], empereur: [88, 'titan'], sankore: [68, 'titan'], soundiata: [79, 'titan'], tile: [96, 'titan'], teriya: [3.5, 'f200'], kaarta: [19, 'f350'], wassoulou: [15, 'f500p'], mande: [36, 'f500b'], mansa: [45, 'f500b'] }, R = { plateau: [2.8, 'sahel'], conteneur: [3, 'sahel'], bache: [3.4, 'sahel'], betail: [3.8, 'sahel'], double: [9.5, 'mts'], benne: [4.2, 'benne2'], citerne: [6.5, 'silo'], frigo: [7, 'frigo'], surbaisse: [8.5, 'surbaisse'] };
    let n = 0; for (const K of p.camions || []) { const v = V[K.id]; if (!v && CAMIONS[K.id]) continue; n++; const id = K.patron && p.patron ? GRADES[p.patron.g].camion : v ? v[1] : 'f750', S = CAMIONS[id]; if (v && !K.patron) p.argent += round(max(0, v[0] * 1e6 - S.prix) * .8); K.id = id; K.c = null; K.am ||= {}; delete K.mec; delete K.bosses; delete K.casse; delete K.tord; delete K.deco; delete K.dc; delete K.pleine; K.carb = min(K.carb ?? S.res, S.res); }
    for (const r of p.remorques || []) { const v = R[r.type]; if (!v) continue; n++; const T = v[1]; p.argent += round(max(0, v[0] * 1e6 - REMORQUES[T].prix) * .8); r.type = T; r.c = teintesRem(T)[0] ?? TEINTES_REM[0]; }
    if (!n) return 0; p.fzN = n; const j = p.job; if (j) { if (j.etape === 'route' && j.gain > 0) p.argent += p.payee = round(j.gain); p.job = null; } for (const e of p.employes || []) { if (e.m && e.m.confie) p.argent += round(e.m.gain); e.m = null; } p.prises = []; delete p.thR; return n;
  },
  /* ---- La patronne ---- */
  patron: () => !!(J && J.patron && Partie.camion.patron),
  grade: () => GRADES[J.patron.g],
  part() { return this.patron() ? this.grade().part : 1; },
  camionPrete: (g, p = J && J.patron && J.patron.p || 0) => ({ id: GRADES[g].camion, patron: 1, c: null, am: {}, usure: [.08, .05, .03, .01][g], carb: CAMIONS[GRADES[g].camion].res * .8, km: [412350, 268400, 143900, 38200][g], pos: null }),
  confiance(n) { if (J.patron) J.patron.conf = serre(J.patron.conf + n, 0, 100); },
  /* après une livraison : la confiance bouge ; rend le nouveau grade s'il y en a un */
  jugement(b) {
    if (!this.patron()) return null; const P = J.patron; P.liv++; this.confiance((b.retard > 0 ? -7 : 5) + (b.j.dom < .01 ? 3 : -b.j.dom * 40) + (b.parfait ? 3 : 0)); const n = GRADES[P.g + 1]; if (!n || P.liv < n.liv || P.conf < n.conf) return null; P.g++; return n;
  },
  fiche() {
    const P = J.patron, G = this.grade(), n = GRADES[P.g + 1]; return `<div class="carte-p"><h3>${PATRONNE.nom}</h3><p>${PATRONNE.chef} te prête le <strong>${CAMIONS[G.camion].nom}</strong> et paie le gasoil, les péages et les réparations. Tu gardes <strong>${round(G.part * 100)} %</strong> de chaque mission.</p><div class="niveau"><b>Confiance</b><span>${round(P.conf)} sur 100</span><div class="niv ${P.conf > 60 ? 'bon' : P.conf > 30 ? 'moyen' : 'mauvais'}"><i style="width:${round(P.conf)}%"></i></div></div>${n ? `<p class="doux">Prochain camion : ${CAMIONS[n.camion].nom}, à ${n.liv} livraisons (tu en as ${P.liv}) et ${n.conf} de confiance.</p>` : '<p class="doux">Tu as le meilleur camion de la maison.</p>'}</div>`;
  },
  /* passer chez une autre patronne : on garde son grade, la confiance repart de zéro */
  autres() { const P = J.patron.p || 0; return `<h3>Les autres patronnes</h3><div class="liste">${PATRONNES.map((q, i) => i === P ? '' : `<div class="rang"><div><b>${q.chef}</b><small>${q.nom}, à ${ville(q.ville).nom}<br>${q.txt}</small></div><button class="btn b" data-a="rejoint|${i}" ${J.job ? 'disabled' : ''}>Travailler pour elle</button></div>`).join('')}</div>${J.job ? '<p class="doux" style="margin-top:12px">Termine ta mission avant de changer.</p>' : ''}`; },
  async rejoint(i) { const q = PATRONNES[i], P = J.patron; await Ui.voile(`En route pour ${ville(q.ville).nom}…`, async () => { P.p = i; P.conf = 50; J.base = q.ville; if (!J.vus.includes(q.ville)) J.vus.push(q.ville); J.rem = null; J.camions = [this.camionPrete(P.g)]; J.actif = 0; J.pied = null; await Jeu.installe(J); Jeu.commence(); }); Ui.dire(`${q.chef} te confie un ${CAMIONS[Partie.camion.id].nom}.`, 'bien'); },
  /* ---- Camions d'occasion : ils changent tous les deux jours ---- */
  occasions(L) {
    const per = floor(J.t / 2880), r = hasard(grainTexte(L.id) + per * 131), l = []; for (let i = 0; i < 4; i++) {
      const g = i === 0 ? ['f200', 'f350'] : i === 1 ? ['f350', 'f500p', 'f500b'] : i === 2 ? ['f500p', 'f750', 'f750a'] : ['f750', 'f750a', 'f750c', 'titan'], id = g[floor(r() * g.length)], usure = .1 + r() * .34, km = round(150000 + usure * 1.2e6 + r() * 40000), c = r() < .55 ? null : PEINTURES[floor(r() * PEINTURES.length)], am = r() < .35 ? { moteur: 1 } : {}, cle = L.id + '/o' + per + '/' + i;
      if (!J.prises.includes(cle)) l.push({ cle, id, usure, km, c, am, prix: round(CAMIONS[id].prix * (.62 - .6 * usure + (am.moteur ? .03 : 0)) / 1e4) * 1e4 });
    } return l;
  },
  /* ---- Les remorques à soi ---- */
  rem: () => J.rem === null ? null : J.remorques.find(r => r.n === J.rem) || null,
  prime: r => .35 * (1 - r.usure * .5),
  nouvelleRem(type, c, L) { const n = 1 + J.remorques.reduce((m, r) => max(m, r.n), 0), r = { n, type, c, usure: 0, km: 0, pos: null, chauf: null }; J.remorques.push(r); this.gare(r, L); return r; },
  /* une place libre dans la cour d'un garage */
  gare(r, L) { const P = [-31, -27, -23, 23, 27, 31].map(u => L.pt(u, 50)), q = P.find(p => !J.remorques.some(o => o !== r && o.pos && hypot(o.pos.x - p.x, o.pos.z - p.z) < 2)) || P[r.n % 6]; r.pos = { x: q.x, z: q.z, th: L.versRue }; },
  valeurRem: r => round(REMORQUES[r.type].prix * .6 * (1 - r.usure * .6) / 1e4) * 1e4,
  entretienRem: r => r.usure < .02 ? 0 : round(r.usure * REMORQUES[r.type].prix * .12 / 1000) * 1000,
  use(r, km) { r.km += km; r.usure = min(1, r.usure + km * 2.2e-5); },
  pres: (x, z) => VILLES.reduce((a, b) => hypot(b.x - x, b.z - z) < hypot(a.x - x, a.z - z) ? b : a),
  garagePres(x, z) { return TOUS_LIEUX.filter(l => l.type === 'garage').sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z))[0]; },
  /* ---- Les chauffeurs roulent vraiment : chaque voyage a un départ, une arrivée, une paie ---- */
  depots: () => Carriere.dep ||= TOUS_LIEUX.filter(l => l.type === 'depot'),
  voyage(e, t0) {
    const K = J.camions[e.camion], S = CAMIONS[K.id], r = hasard(grainTexte(e.nom) + floor(t0)), D = this.depots().find(l => l.id === e.ici) || (() => { const l = this.depots().filter(l => l.ville.id === Partie.chez()); return l[floor(r() * l.length)]; })() || this.depots()[0], ds = this.depots().filter(l => l.ville !== D.ville), M = ds[floor(r() * ds.length)], po = S.porteur, T = po ? null : J.remorques.find(q => q.chauf === e.nom);
    const tire = SOCIETES[D.soc].sort.filter(c => CARGOS[c].rem && CARGOS[c].t[0] * 11 <= S.cv); let c = tire[floor(r() * tire.length)] || 'riz'; if (T) { const l = Object.keys(CARGOS).filter(k => CARGOS[k].rem === SORTE[T.type]); c = l[floor(r() * l.length)]; } if (po) { const l = Object.keys(CARGOS).filter(k => PORTE(S, k)); c = l[floor(r() * l.length)]; } const C = CARGOS[c], poids = po ? min(po.max, C.t[1]) * .85 : min(mele(C.t[0], C.t[1], r()), S.cv / 11, T ? REMORQUES[T.type].cap : 99), km = kmEntre(D, M); e.m = { de: D.id, a: M.id, c, km, gain: Partie.tarif(km, C, poids) * (po ? mele(.42, 1.08, min(1, po.max / 26)) : 1), t0: round(t0), fin: round(t0 + km / 58 * 60 * 1.5 + 190) };
  },
  equipe() {
    for (const e of J.employes) {
      if (e.camion === null) { e.m = null; continue; } if (!e.m) this.voyage(e, J.t); for (let i = 0; i < 60 && J.t >= e.m.fin; i++) { if (e.m.confie) { Confie.fini(e); this.voyage(e, e.m.fin); continue; }
        const K = J.camions[e.camion], T = J.remorques.find(q => q.chauf === e.nom), n = round(e.m.gain * (.38 + .045 * e.niv) * (1 - max(0, K.usure - .25) * .8) * (T ? 1 + this.prime(T) * .6 : 1) * Bureau.bonus() / 1000) * 1000; e.total += n; J.recettes += n; e.faits++; if (e.faits % 5 === 0 && e.niv < 8) e.niv++; K.km += e.m.km; K.usure = min(.95, K.usure + e.m.km * 1.4e-5); const m = Meca.de(K); m.moteur = min(1, m.moteur + e.m.km * 5e-6); if (T) this.use(T, e.m.km); e.ici = e.m.a; this.voyage(e, e.m.fin);
      }
    }
  },
  ou(e) {
    if (!e.m) return null; let q = this.traces.get(e.m); if (!q) { const D = lieu(e.m.de), M = lieu(e.m.a); this.traces.set(e.m, q = itineraire(D.e, D.sr, M.e, M.sr)); } let a = 1 - (e.m.part ?? 1), s = (a + (1 - a) * serre((J.t - e.m.t0 - 90) / max(1, e.m.fin - e.m.t0 - 190), 0, 1)) * q.L; for (const r of q.t) { const l = abs(r.a - r.de); if (s <= l || r === q.t[q.t.length - 1]) return surRoute(r.e, r.de + sign(r.a - r.de) * min(s, l)); s -= l; }
  }, traces: new WeakMap(),
  suivi(e) { if (!e.m) return 'En attente d’un camion'; if (e.m.confie) return `Termine ta mission vers ${lieu(e.m.a).ville.nom}, arrivée ${jourDe(e.m.fin).toLowerCase()} ${heure(e.m.fin)}`; const D = lieu(e.m.de), M = lieu(e.m.a), charge = J.t < e.m.t0 + 90; return `${CARGOS[e.m.c].nom}, ${charge ? 'charge à ' + D.ville.nom + ' pour ' + M.ville.nom : D.ville.nom + ' vers ' + M.ville.nom}, arrivée ${jourDe(e.m.fin).toLowerCase()} ${heure(e.m.fin)}`; },
  /* trois candidats par jour */
  candidats() { const r = hasard(floor(J.t / 1440) * 97 + 5), noms = EMBAUCHES.filter(n => !J.employes.some(e => e.nom === n)), l = []; const rh = Bureau.don('rh'); while (l.length < 3 + (rh ? 2 : 0) && noms.length) { const nom = noms.splice(floor(r() * noms.length), 1)[0], niv = min(8, 1 + rh + floor(r() * r() * 4 + .15 * min(6, Partie.niveau()))); l.push({ nom, niv, prix: round((120000 + niv * 170000 + J.employes.length * 90000) / 10000) * 10000 }); } return l; },
  /* ---- Petites images des camions et des remorques pour les listes ---- */
  images: new Map(),
  photo(cle, fait, l) {
    if (this.images.has(cle)) return this.images.get(cle); const s = this.studio ||= (() => { const s = new THREE.Scene(); s.background = new THREE.Color(0x30363c); s.add(new THREE.HemisphereLight(0xffffff, 0xa09a94, 2.3)); const d = new THREE.DirectionalLight(0xfff0d8, 2.4); d.position.set(5, 8, 6); s.add(d); const p = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: toile(256, 256, (g, W) => { const q = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W * .42); q.addColorStop(0, '#14171a'); q.addColorStop(.14, '#1d2125'); q.addColorStop(.3, '#656d75'); q.addColorStop(1, '#30363c'); g.fillStyle = q; g.fillRect(0, 0, W, W); }) })); s.add(p); return s; })(); s.environment = Ciel.env ? Ciel.env.texture : null;
    const m = fait(), k = new THREE.PerspectiveCamera(26, 16 / 9, .1, 90), T = rendu.domElement, R = rendu.getPixelRatio(), w = min(288, floor(T.width / R)), h = round(w * 9 / 16), z = l ? (m.AV + m.AR) / 2 : (m.Z + m.arr) / 2, d = l ? (m.AV - m.AR) * 1.18 + 4 : max(11.6, (m.Z - m.arr) * 1.5 + 2.6), om = rendu.shadowMap.autoUpdate; s.add(m.G); k.position.set(d * (l ? .82 : .66), 3.7, z + d * (l ? .56 : .75)); k.lookAt(0, 1.75, z); k.updateMatrixWorld(); rendu.shadowMap.autoUpdate = false; rendu.setViewport(0, 0, w, h); rendu.setScissor(0, 0, w, h); rendu.setScissorTest(true); rendu.render(s, k);
    const c = document.createElement('canvas'); c.width = 288; c.height = 162; pinceau(c).drawImage(T, 0, T.height - h * R, w * R, h * R, 0, 0, 288, 162); rendu.setScissorTest(false); rendu.setViewport(0, 0, T.width / R, T.height / R); rendu.shadowMap.autoUpdate = om; jeterModele(m); const u = c.toDataURL('image/jpeg', .86); this.images.set(cle, u); Jeu.redessine = true; if (Hub.on) { Hub.sale = true; Hub.image(performance.now()); } return u;
  },
  cleC: K => ['c', K.id, JSON.stringify(habits(K))].join('|'), cleR: (t, c) => ['r', t, c, J.nomE].join('|'),
  /* remplit les images de la page ouverte, une par image pour ne rien bloquer */
  async vignettes() { const n = this.tour = (this.tour || 0) + 1; for (const i of document.querySelectorAll('#p-corps img[data-v]')) { const v = i.dataset.v, [t, a, c] = v.split('|'); if (!this.images.has(v)) { await (t === 'c' ? chargerModele(a) : Fz.remorque(a)); await new Promise(requestAnimationFrame); if (n !== this.tour || !i.isConnected || Jeu.gele || Ui.ouvert === null) return; this.photo(v, t === 'c' ? () => fabriquerCamion(a, JSON.parse(c)) : () => fabriquerRemorque(a, { nom: J.nomE, c: c && !isNaN(+c) ? +c : null }, null), t === 'r'); } i.src = this.images.get(v); } },
};
