'use strict';
/* La partie : argent, missions, camions, chauffeurs, niveaux, sauvegarde. Rien ici ne touche à l'image. */
const GASOIL = 735;                       // francs le litre
const COURANT = 140;                      // francs le kilowattheure, pour les camions électriques
/* ce qui entre dans le réservoir : du gasoil ou du courant */
const energie = K => CAMIONS[K.id].elec ? { prix: COURANT, u: 'kWh', nom: 'Recharge', verbe: 'recharger', quoi: 'courant', debit: 300 } : { prix: GASOIL, u: 'L', nom: 'Gasoil', verbe: 'faire le plein', quoi: 'gasoil', debit: 130 };
/* ce que l'atelier peut ajouter au camion */
const ACCESSOIRES = { rampe: { nom: 'Rampe de phares', txt: 'Cinq phares sur le toit, la nuit devient claire', prix: 350000, ok: 'Montée' }, buffle: { nom: 'Pare-buffle', txt: 'Une grille chromée devant : les petits chocs abîment deux fois moins', prix: 280000, ok: 'Monté' }, gyro: { nom: 'Gyrophares', txt: 'Deux feux orange sur le toit, comme les convois', prix: 150000, ok: 'Montés' } };
const nombre = new Intl.NumberFormat('fr-FR');
const fcfa = n => nombre.format(round(n)) + '\u00a0F';
const kilo = k => k < 10 ? k.toFixed(1).replace('.', ',') + ' km' : nombre.format(round(k)) + ' km';
/* kilomètres de route entre le camion et un lieu */
const kmVers = L => { const p = proche(Jeu.c.x, Jeu.c.z); return p ? itineraire(p.e, p.s, L.e, L.sr).km : hypot(L.x - Jeu.c.x, L.z - Jeu.c.z) * KM; };
const deux = n => String(floor(n)).padStart(2, '0');
const heure = t => { const m = ((t % 1440) + 1440) % 1440; return deux(m / 60) + '\u00a0h\u00a0' + deux(m % 60); };
const duree = m => { m = max(0, round(m)); const h = floor(m / 60); return h ? h + '\u00a0h\u00a0' + deux(m % 60) : m + '\u00a0min'; };
const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const jourDe = t => JOURS[floor(t / 1440) % 7];
const copie = o => JSON.parse(JSON.stringify(o));
const grainTexte = s => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };

const CHAUFFEURS = [
  { m: 'casquette', nom: 'Moussa' }, { m: 'pagne', nom: 'Awa' }, { m: 'afro', nom: 'Koffi' }, { m: 'voile', nom: 'Mariam' }, { m: 'kaftan', nom: 'Ibrahima' }, { m: 'tailleur', nom: 'Fatou' },
];
const EMBAUCHES = ['Seydou Traoré', 'Aminata Koné', 'Yao Kouassi', 'Ousmane Ndiaye', 'Rokia Diallo', 'Issa Ouédraogo', 'Kadi Camara', 'Mensah Agbéko', 'Halima Sani', 'Bakary Coulibaly', 'Nafi Sow', 'Adama Sanou', 'Mamoutou Koné', 'Fanta Diarra', 'Souleymane Sacko', 'Binta Coulibaly', 'Moctar Sy', 'Alassane Cissé', 'Hawa Dembélé', 'Zakaria Maïga', 'Tidiane Ba', 'Djibril Sangaré', 'Mariétou Keïta', 'Siaka Bagayoko', 'Ibrahim Ag Hamma', 'Ramata Touré', 'Youssouf Dolo', 'Lamine Sissoko', 'Oumar Tembély', 'Aïssata Bah'];

const COMPETENCES = {
  distance: { nom: 'Longue distance', max: 3, txt: ['Missions jusqu’à 260 km', 'Missions jusqu’à 420 km', 'Missions jusqu’à 580 km', 'Toutes les distances'] },
  fragile: { nom: 'Marchandise fragile', max: 2, txt: ['Pas de marchandise fragile', 'Panneaux solaires, ordinateurs, médicaments', 'Téléphones et matériel précieux'] },
  danger: { nom: 'Matières dangereuses', max: 3, txt: ['Pas de matière dangereuse', 'Fûts de carburant et de bitume', 'Bouteilles de gaz', 'Explosifs de mine'] },
  lourd: { nom: 'Charges lourdes', max: 1, txt: ['Pas d’engins, de minerai ni de convoi exceptionnel', 'Engins, minerai et convois exceptionnels'] },
  prime: { nom: 'Bon négociateur', max: 4, txt: ['Paie normale', 'Paie +5 %', 'Paie +10 %', 'Paie +15 %', 'Paie +20 %'] },
  eco: { nom: 'Pied léger', max: 4, txt: ['Consommation normale', 'Gasoil −6 %', 'Gasoil −12 %', 'Gasoil −18 %', 'Gasoil −24 %'] },
};
const DISTANCES = [260, 420, 580, 1e9];
const PIECES = {
  moteur: { nom: 'Moteur', txt: 'Plus de chevaux', k: .07 }, boite: { nom: 'Boîte de vitesses', txt: 'Passe les rapports plus vite', k: .04 }, freins: { nom: 'Freins', txt: 'Arrêt plus court', k: .035 }, pneus: { nom: 'Pneus', txt: 'Meilleure tenue sous la pluie', k: .03 }, reservoir: { nom: 'Réservoir', txt: '+20 % de gasoil', k: .025 },
};
const SUCCES = {
  premiere: ['Première livraison', J => J.stats.livraisons >= 1], dix: ['Dix livraisons', J => J.stats.livraisons >= 10], cinquante: ['Cinquante livraisons', J => J.stats.livraisons >= 50],
  quai: ['Un quai parfait', J => J.stats.quais >= 1], quai10: ['Dix quais parfaits', J => J.stats.quais >= 10], grade: ['Meilleur chauffeur de la maison', J => !!J.patron && J.patron.g === 3], mille: ['1 000 km au volant', J => J.stats.km >= 1000], dixmille: ['10 000 km au volant', J => J.stats.km >= 10000],
  pays: ['Payer un premier péage', J => J.stats.douanes >= 1], villes: ['Visiter toutes les villes', J => J.vus.length >= VILLES.length], compte: ['À ton compte', J => !J.patron], remorque: ['Une remorque à toi', J => J.remorques.length >= 1], garage1: ['Un garage à toi', J => J.garages.length >= 1], flotte: ['Trois camions à toi', J => J.camions.length >= 3], million: ['10 millions en caisse', J => J.argent >= 1e7],
  patron: ['Embaucher un chauffeur', J => J.employes.length >= 1], garage: ['Un deuxième garage', J => J.garages.length >= 2], titan: ['Posséder le TITAN X', J => J.camions.some(c => c.id === 'titan' && !c.patron)], kankou: ['Posséder un F750 Classic', J => J.camions.some(c => c.id === 'f750c' && !c.patron)], sage: ['Cinq livraisons de suite sans dégât', J => J.stats.suite >= 5],
};

let J = null;                             // la partie en cours

const Partie = {
  /* pendant les essais : de quoi tout acheter tout de suite, et toutes les missions ouvertes */
  ESSAI: 5e8,
  essai(p, encore) { if (p.essai && !encore) return false; p.essai = 1; p.argent = max(p.argent, this.ESSAI); p.comp ||= {}; for (const k in COMPETENCES) p.comp[k] = COMPETENCES[k].max; return true; },
  nouvelle(nom, m, v) {
    const p = {
      v: 1, carte: 3, fz: 1, arr: 1, ouv: 1, maj: 0, nom, m, argent: 75000, xp: 0, pts: 0, comp: {}, t: 7 * 60 + 40, meteo: 'clair', meteoFin: 900,
      patron: { g: 0, liv: 0, conf: 50 }, camions: [Carriere.camionPrete(0)], actif: 0, pied: null, job: null, prises: [], fatigue: .05,
      garages: [], grand: [], base: v, vus: [v], employes: [], recettes: 0, remorques: [], rem: null, nomE: 'Transports ' + nom, stock: { huile: 1, eau: 1, roue: 1 }, pret: null, gps: null, journal: [], succes: {}, conseils: {}, jours: 0,
      stats: { km: 0, livraisons: 0, quais: 0, gains: 0, amendes: 0, gasoil: 0, suite: 0, douanes: 0, nuits: 0 },
    }; this.essai(p); return p;
  },
/* une partie commencée sur l'ancienne carte : tout ce qui n'existe plus est rendu ou replacé */
  convertit(p) {
    if (p.carte === 3) return false; const a = (id) => { const v = ville(id); return v && v.lieux.some(l => l.type === 'garage'); }, neuve = p.stats.km === 0 && !p.stats.livraisons && !p.job, avant = p.garages || []; let l = avant.map(g => g === 'mopti' ? 'sevare' : g).filter((g, i, t) => a(g) && t.indexOf(g) === i); if (!l.length) l = ['bamako']; const rendu_ = max(0, avant.length - l.length) * 7e6; p.garages = l; p.argent += rendu_;
    p.vus = (p.vus || []).filter(v => ville(v)); for (const g of l) if (!p.vus.includes(g)) p.vus.push(g); p.payee = p.job && p.job.etape === 'route' && p.job.gain > 0 ? round(p.job.gain) : 0; p.argent += p.payee; /* la mission en route est payée : ses villes ont bougé */ p.job = null; p.gps = null; p.pied = null; p.prises = []; delete p.thR; const G = ville(l[0]).lieux.find(q => q.type === 'garage'); if (!neuve) p.camions.forEach((c, i) => { const n = i === p.actif ? 0 : i < p.actif ? i + 1 : i, q = G.pt([0, 12, -12, 24, -24][n % 5], 34 + floor(n / 5) * 15); c.pos = { x: q.x, z: q.z, th: G.versRue }; }); p.carte = 3; return !neuve;
  },
  get camion() { return J.camions[J.actif]; },
  /* la ville où l'on est chez soi */
  chez: () => J.garages[0] || J.base || 'bamako',
  reserve(c) { return round(CAMIONS[c.id].res * (1 + .2 * (c.am.reservoir || 0))); },
  /* ---- Niveaux ---- */
  seuil: n => 600 * n + 220 * n * (n - 1),            // points d'expérience pour atteindre le niveau n + 1
  niveau(xp = J.xp) { let n = 0; while (xp >= this.seuil(n + 1)) n++; return n + 1; },
  gagneXp(x) { const a = this.niveau(); J.xp += round(x); const b = this.niveau(); if (b > a) { J.pts += b - a; Ui.dire(`Niveau ${b} ! Un point à placer`, 'bien'); Son.gagne(); } },
  comp: k => J.comp[k] || 0,
  /* ---- Argent ---- */
  paie(n, quoi) { J.argent += round(n); this.note(quoi, n); Ui.argent(n); },
  depense(n, quoi) { n = round(n); if (J.argent < n) { Ui.dire('Pas assez d’argent en caisse.', 'mal'); Son.perd(); return false; } J.argent -= n; this.note(quoi, -n); Ui.argent(-n); return true; },
  /* gasoil, péage, réparation : c'est la patronne qui paie tant que le camion est à elle */
  frais(n, quoi, force) { if (Carriere.patron()) { this.note(quoi + ', payé par la patronne', 0); return true; } if (!force) return this.depense(n, quoi); J.argent -= round(n); this.note(quoi, -n); Ui.argent(-n); return true; },
  note(quoi, n) { if (J.cj && n) J.cj[n > 0 ? 0 : 1] += abs(round(n)); J.journal.unshift([floor(J.t), quoi, round(n)]); J.journal.length = min(J.journal.length, 40); this.sale = true; },
  amende(motif, n) { J.argent -= n; J.stats.amendes += n; this.note('Amende : ' + motif, -n); Ui.argent(-n); Ui.dire(`Amende ${fcfa(n)}, ${motif}`, 'mal'); },
  /* ---- Missions ---- */
  tarif: (km, C, poids) => (km * 2200 + 140000) * C.k * (1 + (poids - 14) * .012),
  offres(L, prime = 0) {
    if (!L || L.type !== 'depot') return [];
    const mr = Carriere.rem(), S_ = CAMIONS[this.camion.id], po = S_.porteur, bon = c => PORTE(S_, c), per = floor(J.t / 480), r = hasard(grainTexte(L.id) + per * 7919), l = [], n = 4 + floor(r() * 3), D = plusCourt(centreDe(L.ville)).D, maxi = DISTANCES[this.comp('distance')];
    const but = d => d.type === 'depot' && d.soc !== L.soc, proches = VILLES.filter(v => v !== L.ville).filter(v => v.lieux.some(but)).sort((a, b) => D[centreDe(a).i] - D[centreDe(b).i]), ici = L.ville.lieux.filter(but);
    for (let i = 0; i < n; i++) {
      const S0 = SOCIETES[L.soc].sort, tire = S0.filter(c => CARGOS[c].rem), propre = mr && !po && i % 2 === 0 ? tire.filter(c => CARGOS[c].rem === SORTE[mr.type]) : [], S1 = po && S0.some(bon) ? S0.filter(bon) : propre.length ? propre : tire, c = S1[floor(r() * S1.length)], C = CARGOS[c], sur = po && bon(c); let M = null;
      /* une course en ville quand il y a assez de dépôts, puis les destinations que cette marchandise préfère, puis le reste du pays */
      if ((i === 2 || i === 4) && ici.length > 1) { const p = C.vers ? ici.filter(d => C.vers.includes(d.soc)) : [], q = p.length ? p : ici; M = q[floor(r() * q.length)]; }
      else if (C.vers) { const q = proches.flatMap(v => v.lieux.filter(d => but(d) && C.vers.includes(d.soc))).filter((d, j) => j < 3 || kmEntre(L, d) <= maxi); if (q.length) M = q[floor(r() ** 1.4 * q.length)]; }
      if (!M) { let v; for (let t = 0; t < 6; t++) { v = proches[floor((i < 2 ? r() * .22 : r() ** 1.5) * proches.length)]; if (i > 3 || t > 4 || kmEntre(L, v.lieux.find(d => d.type === 'depot')) <= maxi) break; } const ds = v.lieux.filter(but); M = ds[floor(r() * ds.length)]; }
      const mienne = !po && !!mr && SORTE[mr.type] === C.rem, poids = min(round((sur ? min(po.max, C.t[1]) * mele(.6, 1, r()) : mele(C.t[0], C.t[1], r())) * 2) / 2, mienne ? REMORQUES[mr.type].cap : 99), km = kmEntre(L, M), urgent = r() < .2, u = [-7, 21, 7][i % 3], id = L.id + '/' + per + '/' + i; if (J.prises.includes(id)) continue;
      const gain = round(this.tarif(km, C, poids) * (M.ville === L.ville ? .62 : 1) * (sur ? mele(.42, 1.08, min(1, po.max / 26)) : 1) * (urgent ? 1.3 : 1) * (1 + .05 * this.comp('prime')) * (1 + prime) * (1 + Saison.prime(c)) * (mienne ? 1 + Carriere.prime(mr) : 1) * Carriere.part() / 1000) * 1000, h = km / 58;
      l.push({ id, de: L.id, a: M.id, c, poids, km, gain, urgent, u, soc: L.soc, rem: sur ? null : mienne ? mr.type : remPour(C, poids), mien: sur ? 2 : mienne ? 1 : 0, delai: round(h * 60 * (urgent ? 1.35 : 1.9) + (urgent ? 150 : 420) + floor(h / 12) * 540) });
    }
    return l;
  },
  /* pourquoi une mission est refusée, ou null */
  refus(o) {
    const C = CARGOS[o.c], S = CAMIONS[this.camion.id]; if (o.km > DISTANCES[this.comp('distance')]) return 'Compétence Longue distance'; if ((C.frag || 0) > this.comp('fragile')) return 'Compétence Marchandise fragile'; if ((C.dang || 0) > this.comp('danger')) return 'Compétence Matières dangereuses';
    if (S.porteur && o.mien !== 2) return 'Il faut un tracteur'; if (o.mien === 2) return null; if (C.lourd && !this.comp('lourd')) return 'Compétence Charges lourdes'; if (S.cv < o.poids * 11) return o.poids > 50 ? 'Il faut le TITAN X' : 'Camion pas assez puissant'; return null;
  },
  prend(o) { J.job = { ...o, etape: 'aller', dom: 0, pose: null, fait: 0, fin: null }; J.prises.push(o.id); if (J.prises.length > 60) J.prises.splice(0, 20); this.sale = true; },
  /* remorque accrochée : le délai commence */
  depart() { const j = J.job; j.etape = 'route'; if (j.fin === null) j.fin = J.t + j.delai; j.pose = null; this.sale = true; },
  bilan(parfait) {
    const j = J.job, retard = max(0, J.t - j.fin), kR = max(.4, 1 - Math.ceil(retard / 60) * .05 * (retard > 0)), kD = max(.1, 1 - j.dom * 1.6), /* rien de cassé : 5 % de plus */ intact = j.dom < .01 ? round(j.gain * kR * .05 / 500) * 500 : 0, paie = round(j.gain * kR * kD / 500) * 500 + intact, xp = round(120 + j.km * 1.8 + (parfait ? 90 : 0) + (j.urgent && !retard ? 80 : 0) + (CARGOS[j.c].dang || CARGOS[j.c].frag || 0) * 50);
    return { j, retard, kR, kD, paie, intact, xp, parfait };
  },
  livre(parfait) {
    const b = this.bilan(parfait), s = J.stats; b.grade = Carriere.jugement(b); if (b.j.mien === 1) { const r = Carriere.rem(); if (r) Carriere.use(r, b.j.km); } s.livraisons++; s.gains += b.paie; if (parfait) s.quais++; s.suite = b.j.dom < .01 ? s.suite + 1 : 0; this.paie(b.paie, `${CARGOS[b.j.c].nom} pour ${lieu(b.j.a).ville.nom}`); J.job = null; this.gagneXp(b.xp); this.succes(); this.sale = true; Sauve.vite(); return b;
  },
  abandonne() { const j = J.job; if (!j) return; const p = round(j.gain * .12 / 1000) * 1000; J.job = null; Carriere.confiance(-6); if (j.etape === 'route') this.amende('mission abandonnée', p); this.sale = true; },
  /* ---- Camions ---- */
  coutReparation(c) { return Object.keys(Meca.LIGNES).reduce((s, k) => s + Meca.prix(c, k), 0); },
  coutPiece(c, k) { const n = c.am[k] || 0; return n >= 3 ? 0 : round(CAMIONS[c.id].prix * PIECES[k].k * (1 + n * .6) / 5000) * 5000; },
  valeur(c) { return round(CAMIONS[c.id].prix * .55 * (1 - min(.45, c.km / 1.6e6)) * (1 - (c.usure + Meca.de(c).moteur) * .35) / 10000) * 10000; },
  /* ---- Entreprise ---- */
  places() { return J.garages.reduce((n, g) => n + (J.grand.includes(g) ? 5 : 2), 0) + Bureau.places(); },
  prixGarage: v => [0, 5e6, 9e6, 15e6][v.t],
  /* ---- Le temps passe ---- */
  avance(min_, conduite) {
    const j0 = floor(J.t / 1440); J.t += min_; if (conduite) J.fatigue = min(1, J.fatigue + min_ / 1020);
    if (J.t > J.meteoFin) { const r = Math.random(), sec = sec_(Jeu.c.x, Jeu.c.z); J.meteoFin = J.t + 90 + Math.random() * 300; J.meteo = J.meteo !== 'clair' ? 'clair' : Saison.temps(r, sec); if (J.meteo !== 'clair') Ui.dire({ pluie: 'Pluie : la route glisse', harmattan: 'Harmattan : on voit moins loin', brume: 'Brume : allume les phares' }[J.meteo]); }
    Carriere.equipe(); for (let d = j0 + 1; d <= floor(J.t / 1440); d++) this.minuit(d);
  },
  minuit(d) {
    const g = J.recettes; J.recettes = 0; for (const e of J.employes) if (e.camion !== null) e.jours++;
    if (g) { J.argent += g; this.note('Recettes de tes chauffeurs', g); Ui.dire(`Tes chauffeurs : + ${fcfa(g)}`, 'bien'); }
    if (J.pret) { const p = min(J.pret.jour, J.pret.reste); J.argent -= p; J.pret.reste -= p; this.note('Remboursement à la banque', -p); if (J.pret.reste <= 0) { J.pret = null; Ui.dire('Crédit remboursé', 'bien'); } }
    Bureau.jour(d); J.jours = d; Saison.jour();
  },
  succes() { for (const k in SUCCES) if (!J.succes[k] && SUCCES[k][1](J)) { J.succes[k] = floor(J.t); Ui.dire('Succès : ' + SUCCES[k][0], 'bien'); this.sale = true; } },
};

/* ---- Sauvegarde : dans le téléphone tout de suite, et sur le compte dès que possible ---- */
const CLE = 'routiers-du-sahel-1', CLE_OPT = 'routiers-du-sahel-options';
const Sauve = {
  doc: null, lu: false, nuage: null, attente: false, encore: false, dernier: -1e9,
  local() { try { const p = JSON.parse(localStorage.getItem(CLE)); return p && p.v === 1 ? p : null; } catch { return null; } },
  async relie() {
    try {
      if (!window.claude || !claude.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; this.doc = db.doc('data/users/' + id + '/partie');
      for (let i = 0; i < 10 && !this.lu; i++) { const s = await this.doc.get(); if (s.metadata && s.metadata.fromCache) { await new Promise(r => setTimeout(r, 2500)); continue; } this.lu = true; if (s.exists) { const d = s.data(); try { this.nuage = JSON.parse(d.texte); } catch { this.nuage = null; } } }
    } catch (e) { this.doc = null; }
    if (this.lu) Ui.nuagePret && Ui.nuagePret();
  },
  prepare() { if (!J) return null; Jeu.range(); Options.range(J); J.maj = Date.now(); return JSON.stringify(J); },
  vite() { this.dernier = -1e9; this.fait(); },
  fait() {
    if (!J || !Jeu.enJeu && (Jeu.etat !== 'titre' || Accueil.creation || !Jeu.m)) return; const s = this.prepare(); if (!s) return; Partie.sale = false; try { localStorage.setItem(CLE, s); } catch { /* stockage refusé : le compte suffit */ }
    if (this.doc && this.lu && performance.now() - this.dernier > 25000) { this.dernier = performance.now(); this.envoie(s); }
  },
  async envoie(s) { if (this.attente) { this.encore = s; return; } this.attente = true; try { await this.doc.set({ texte: s, maj: J.maj, resume: `${J.nom}, niveau ${Partie.niveau()}` }); } catch { this.dernier = performance.now() - 15000; } this.attente = false; if (this.encore) { const e = this.encore; this.encore = false; this.envoie(e); } },
  efface() { try { localStorage.removeItem(CLE); } catch { /* rien à effacer */ } },
};
