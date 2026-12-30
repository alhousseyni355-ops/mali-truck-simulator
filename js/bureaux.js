'use strict';
/* Les bureaux de l'entreprise : cinq niveaux, un vrai immeuble à côté du garage, du personnel recruté et payé, les papiers des camions.
   Les personnes sont inventées. */
const NIVEAUX_B = [
  null,
  { nom: 'Petit bureau', prix: 4e6, txt: 'Le secrétariat : les papiers de tes camions', place: 1 },
  { nom: 'Bureau équipé', prix: 6e6, txt: 'La comptabilité : salaires, comptes, gros crédits, commande de camions', place: 2 },
  { nom: 'Agence', prix: 1e7, txt: 'Les ressources humaines : de meilleurs chauffeurs, mieux formés', place: 3 },
  { nom: 'Siège régional', prix: 1.8e7, txt: 'Dans la cour : pompe privée, atelier pneus et lavage', place: 5 },
  { nom: 'Grand siège', prix: 3e7, txt: 'La maison des chauffeurs : des lits, la télé, et ils rapportent plus', place: 8 },
];
const POSTES = {
  secretaire: { nom: 'Secrétaire', niv: 1, paie: 5000, prime: 60000, coin: 'SECRÉTARIAT', ic: 'papiers', txt: 'Renouvelle l’assurance et la vignette avant la date, toujours' },
  comptable: { nom: 'Comptable', niv: 2, paie: 9000, prime: 120000, coin: 'COMPTABILITÉ', ic: 'comptes', txt: 'Paie les salaires chaque soir, négocie les crédits, commande les camions' },
  rh: { nom: 'Responsable RH', niv: 3, paie: 8000, prime: 100000, coin: 'RECRUTEMENT', ic: 'equipe', txt: 'Trouve de meilleurs chauffeurs et les forme' },
  gardien: { nom: 'Gardien', niv: 3, paie: 3000, prime: 30000, coin: 'ENTRÉE', ic: 'cadenas', txt: 'Ouvre la barrière et surveille la cour : les chauffeurs partent à l’heure' },
  controle: { nom: 'Contrôleur', niv: 4, paie: 8500, prime: 110000, coin: 'CONTRÔLE', ic: 'plan', txt: 'Suit tes camions sur la grande carte : moins de détours, ils rapportent plus' },
  laveur: { nom: 'Laveur', niv: 4, paie: 4000, prime: 40000, coin: 'PARC ET LAVAGE', ic: 'douche', txt: 'Lave les camions garés chaque nuit, et le tien en quelques minutes' },
};
const PRENOMS_F = ['Assétou', 'Awa', 'Djénéba', 'Kadiatou', 'Maïmouna', 'Nana', 'Oumou', 'Safiatou', 'Ténin', 'Sira'], PRENOMS_H = ['Abdoulaye', 'Boubacar', 'Daouda', 'Drissa', 'Lassina', 'Modibo', 'Salif', 'Souleymane', 'Yaya', 'Zoumana'], NOMS_FAM = ['Konaté', 'Sidibé', 'Dembélé', 'Sangaré', 'Keïta', 'Diakité', 'Sissoko', 'Kanté', 'Touré', 'Dolo', 'Berthé', 'Samaké'];
/* 30 jours de jeu = 1 an */
const PAPIERS = {
  permis: { nom: 'Permis de conduire', fixe: 1 }, carte: { nom: 'Carte grise', fixe: 1 },
  assurance: { nom: 'Assurance', prix: 120000, amende: 45000 }, vignette: { nom: 'Vignette annuelle', prix: 45000, amende: 25000 },
};
const AN = 30;

const Bureau = {
  /* une partie d'avant : pas de bureau, des papiers en règle */
  complete(p) {
    p.bureaux ||= {}; p.staff ||= {}; p.dus ||= 0; p.comptes ||= []; p.cj ||= [0, 0]; const d = floor(p.t / 1440); p.papiers ||= { assurance: d + 17, vignette: d + 26 }; p.recomp ||= {}; p.parfaites ??= p.stats.suite || 0; p.villesLivrees ||= []; Immeubles.demenage(p); Son.ton = TONS[p.klaxon] ? p.klaxon : 'deux'; if (p.job && p.job.mien === 2 && p.job.etape === 'route' && !p.camions.some(k => k.pleine)) p.camions[p.actif].pleine = 1;
    for (const v in p.bureaux) if (!ville(v)) delete p.bureaux[v];
  },
  niv: v => J && J.bureaux && J.bureaux[v] || 0, max: () => J ? max(0, ...Object.values(J.bureaux || {})) : 0, nb: () => Object.keys(J.bureaux).length,
  villes: () => VILLES.filter(v => v.lieux.some(l => l.type === 'siege')), siege: () => J.bureaux.bamako ? 'bamako' : Object.keys(J.bureaux)[0],
  /* Bamako est le siège ; une annexe coûte moins cher dans une petite ville */
  prix(v, n) { const V = ville(v); return round(NIVEAUX_B[n].prix * [0, .55, .7, 1][V.t] / 1e5) * 1e5; },
  places: () => Object.values(J.bureaux).reduce((s, n) => s + NIVEAUX_B[n].place, 0),
  est: k => !!(J && J.staff && J.staff[k] && Bureau.max() >= POSTES[k].niv && (J.dus || 0) < Bureau.masse() * 5), don(k) { return this.est(k) ? J.staff[k].don : 0; },
  masse: () => Object.values(J.staff || {}).reduce((s, q) => s + q.paie, 0),
/* le terrain change : on le reconstruit */ refaitPortes(v) { Immeubles.refait(v); },
  achete(v) { const V = ville(v), n = this.niv(v) + 1; if (n > 5 || !Partie.depense(this.prix(v, n), (n === 1 ? 'Bureau de ' : 'Agrandissement du bureau de ') + V.nom)) return false; J.bureaux[v] = n; if (!J.vus.includes(v)) J.vus.push(v); Son.gagne(); this.refaitPortes(v); Partie.succes(); Sauve.vite(); return true; },
  /* trois personnes par jour et par poste */
  candidats(k) {
    const r = hasard(floor(J.t / 1440) * 61 + grainTexte(k)), P = POSTES[k], l = []; for (let i = 0; i < 3; i++) { const f = k === 'laveur' || k === 'gardien' ? 0 : k === 'secretaire' ? r() < .8 : r() < .55, L = f ? PRENOMS_F : PRENOMS_H, don = [1, 2, 3][i] === 3 && r() < .4 ? 3 : 1 + floor(r() * 2.6), paie = round(P.paie * [0, 1, 1.35, 1.8][don] / 500) * 500; l.push({ nom: L[floor(r() * L.length)] + ' ' + NOMS_FAM[floor(r() * NOMS_FAM.length)], don, paie, prime: round(P.prime * [0, 1, 1.5, 2.2][don] / 5000) * 5000, m: k === 'laveur' ? 'ouvrier' : k === 'gardien' ? 'police' : f ? 'tailleur' : k === 'rh' || k === 'controle' ? 'casquette' : 'kaftan', c: floor(r() * 12) }); } return l;
  },
  recrute(k, i) { const q = this.candidats(k)[i]; if (!q || !Partie.depense(q.prime, 'Embauche, ' + POSTES[k].nom.toLowerCase())) return false; J.staff[k] = { ...q, jour: floor(J.t / 1440) }; Son.gagne(); Partie.succes(); Sauve.vite(); return true; },
  /* ---- Papiers ---- */
  reste: k => PAPIERS[k].fixe ? 999 : J.papiers[k] - floor(J.t / 1440), manque() { return ['assurance', 'vignette'].filter(k => this.reste(k) < 0); },
  prixPapier(k, bureau) { return round(PAPIERS[k].prix * max(1, J.camions.filter(c => !c.patron).length) * (bureau ? 1 - .05 * this.don('secretaire') : 1.1) / 500) * 500; },
  renouvelle(k, bureau, seule) { if (!Carriere.patron()) { const n = this.prixPapier(k, bureau); if (!seule) { if (!Partie.depense(n, PAPIERS[k].nom)) return false; } else { J.argent -= n; Partie.note(PAPIERS[k].nom + ', par ' + J.staff.secretaire.nom, -n); } } J.papiers[k] = max(floor(J.t / 1440), J.papiers[k]) + AN; Partie.sale = true; return true; },
  /* au péage et au pesage : l'agent regarde les papiers, puis on repart */
  controle() {
    const m = this.manque(); if (m.length) { const n = m.reduce((s, k) => s + PAPIERS[k].amende, 0); Partie.amende(m.map(k => PAPIERS[k].nom.toLowerCase()).join(' et ') + (m.length > 1 ? ' périmées' : ' périmée'), n); Ui.conseil('papiers', ['Renouvelle tes papiers : menu, Carrière, Papiers']); return false; }
    J.controles = (J.controles || 0) + 1; const p = ['assurance', 'vignette'].find(k => this.reste(k) <= 3); if (p) Ui.dire(`${PAPIERS[p].nom} : plus que ${max(1, this.reste(p))} jour${this.reste(p) > 1 ? 's' : ''}`, 'mal'); else Ui.dire('Papiers en règle, bonne route', 'bien'); return true;
  },
  /* ---- Chaque nuit, le personnel travaille ---- */
  jour(d) {
    const S = J.staff, masse = this.masse(); if (masse) { if (this.max() >= 2 && S.comptable) { J.argent -= masse + J.dus; Partie.note('Salaires du bureau', -masse - J.dus); J.dus = 0; } else { J.dus += masse; if (J.dus >= masse * 3) Ui.dire(`${fcfa(J.dus)} de salaires à payer au bureau`, 'mal'); } }
    if (Carriere.patron()) for (const k of ['assurance', 'vignette']) if (J.papiers[k] - d < 2) J.papiers[k] = d + AN; /* chez une patronne, c'est elle qui s'en charge */
    if (this.est('secretaire')) for (const k of ['assurance', 'vignette']) if (J.papiers[k] - d <= 2) { this.renouvelle(k, 1, 1); Ui.dire(`${J.staff.secretaire.nom} a renouvelé : ${PAPIERS[k].nom.toLowerCase()}`, 'bien'); }
    if (!this.est('secretaire')) for (const k of ['assurance', 'vignette']) if (J.papiers[k] === d) Ui.dire(`${PAPIERS[k].nom} : dernier jour`, 'mal');
    if (this.est('laveur')) { J.camions.forEach((c, i) => { if (i !== J.actif || this.chezMoi(4)) c.crasse = 0; }); Proprete.montre(); }
    if (this.est('rh')) for (const e of J.employes) { e.forme = (e.forme || 0) + this.don('rh'); if (e.forme >= 9 && e.niv < 8) { e.forme = 0; e.niv++; } }
    if (this.est('rh') && J.autoRH) { const libres = J.camions.map((c, i) => i).filter(i => i !== J.actif && !J.employes.some(e => e.camion === i)); for (const i of libres) { let e = J.employes.find(e => e.camion === null); if (!e && J.employes.length < Partie.places()) { const c = Carriere.candidats().sort((a, b) => b.niv - a.niv)[0]; if (c && J.argent > c.prix * 2) { J.argent -= c.prix; Partie.note('Embauche de ' + c.nom, -c.prix); J.employes.push(e = { nom: c.nom, niv: c.niv, camion: null, jours: 0, total: 0, faits: 0 }); } } if (e) { e.camion = i; Ui.dire(`${J.staff.rh.nom} confie le ${CAMIONS[J.camions[i].id].nom} à ${e.nom}`, 'bien'); } } }
    J.comptes.unshift({ d: d - 1, e: J.cj[0], s: J.cj[1] }); J.comptes.length = min(J.comptes.length, 14); J.cj = [0, 0];
  },
  /* ce que rapporte un chauffeur en plus : une comptable qui tient les comptes, une maison pour se reposer */
  bonus() { return 1 + .03 * this.don('comptable') + .025 * this.don('controle') + .01 * this.don('gardien') + (this.max() >= 5 ? .06 : 0); },
  /* le camion est dans la cour d'un garage où l'on a un bureau de ce niveau */
  chezMoi(n = 1) { const q = Jeu.lieuActuel(), L = proches_(q.x, q.z); return L && this.niv(L.ville.id) >= n ? L : null; },
  /* les camions de l'entreprise, pour la grande carte de la salle de contrôle */
  trajets() { const K = ['#ffc21a', '#4fd07a', '#5cc4ff', '#ff7a5c', '#c79bff', '#ffd98f', '#7fe0d0', '#ff9fc4'], l = [{ n: J.nom, d: Jeu.etat === 'route' ? round(Jeu.kmh()) + ' km/h' : 'à pied', x: Jeu.c.x, z: Jeu.c.z, c: '#ffffff' }]; J.employes.forEach((e, i) => { const p = e.m && Carriere.ou(e); if (p) l.push({ n: e.nom, d: `${lieu(e.m.de).ville.nom} vers ${lieu(e.m.a).ville.nom}`, x: p.x, z: p.z, c: K[i % 8] }); }); return l.slice(0, 9); },
};
/* le terrain de bureaux où l'on se trouve */
const proches_ = (x, z) => (Jeu.lieux || []).find(L => L.type === 'siege' && dansLieu(L, x, z)) || null;
