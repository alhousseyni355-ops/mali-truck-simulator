'use strict';
/* La mécanique du camion : pneus, huile, eau, température, air des freins, usure de chaque pièce.
   Tout est rangé dans K.mec (le camion K de la partie), donc sauvegardé avec lui. */
const PSI = 110;                          // pression conseillée à froid
const BIDONS = {
  huile: { nom: 'Huile moteur, 10 L', court: 'huile', prix: 24000, txt: 'Remet 40 % du niveau' },
  eau: { nom: 'Eau pour radiateur, 20 L', court: 'eau', prix: 1000, txt: 'Remet la moitié du radiateur' },
  roue: { nom: 'Roue de secours', court: 'roue', prix: 145000, txt: 'Pour changer un pneu crevé au bord de la route' },
};
const ESSIEUX = { court: { nom: 'Pont court', txt: 'Démarre et grimpe mieux, consomme plus, 100 km/h au maximum', f: 1.22, max: 100, conso: 1.09 }, normal: { nom: 'Pont normal', txt: 'Le réglage d’origine', f: 1, max: 118, conso: 1 }, long: { nom: 'Pont long', txt: 'Pour la grande route : consomme moins, grimpe moins bien', f: .86, max: 128, conso: .93 } };
const JANTES = { origine: { nom: 'D’origine', c: null, prix: 0 }, chrome: { nom: 'Chromées', c: 0xffffff, m: 1, prix: 420000 }, noir: { nom: 'Noires', c: 0x17181a, prix: 260000 }, or: { nom: 'Dorées', c: 0xd9a531, m: 1, prix: 520000 }, bleu: { nom: 'Bleues', c: 0x1d62c4, prix: 260000 } };

const Meca = {
  essieux: K => essieux(CAMIONS[K.id]).length, nomRoue: (K, i) => `${nomEssieu(CAMIONS[K.id], i >> 1)} ${i % 2 ? 'droit' : 'gauche'}`,
  /* un camion d'avant la mise à jour reçoit sa mécanique ici */
  de(K) {
    if (K.mec) return K.mec; const n = this.essieux(K) * 2, vieux = min(1, K.km / 5e5), r = hasard(round(K.km) + n); return K.mec = { p: Array.from({ length: n }, () => round(PSI - r() * 14 * vieux)), g: Array(n).fill(1 - .3 * vieux), huile: 1 - .25 * vieux, hq: 1 - .4 * vieux, eau: 1 - .2 * vieux, temp: 32, air: 6.2, moteur: .12 * vieux, boite: .1 * vieux, freins: .1 * vieux };
  },
  /* les voyants du compteur : 0 éteint, 1 orange, 2 rouge */
  voyants(m) { const b = min(...m.p); return { moteur: m.moteur > .5 ? 2 : m.moteur > .3 ? 1 : 0, huile: m.huile < .12 ? 2 : m.huile < .28 || m.hq < .2 ? 1 : 0, temp: m.temp > 112 || m.eau < .12 ? 2 : m.temp > 104 || m.eau < .3 ? 1 : 0, pneu: b < 45 ? 2 : b < 88 ? 1 : 0 }; },
  /* on (re)monte dans un camion : les alertes repartent de zéro */
  debut(K) { this.de(K); this.p0 = true; this.f0 = 0; this.pompe = 1; this.chaud = 30; this.ditAir = this.ditChaud = this.ditHuile = this.ditEau = this.ditPneu = 0; },
  /* une nuit d'arrêt : le moteur refroidit, un peu d'air s'échappe */
  repos() { for (const K of J.camions) { const m = this.de(K); m.temp = 32; m.air = min(m.air, 4.6); } },
  cogne(K, d) { const m = this.de(K); m.moteur = min(1, m.moteur + d * .25); if (d > .06 && Math.random() < .35) { const i = Math.random() < .5 ? 0 : 1; m.p[i] = max(0, m.p[i] - 25); } },
  neuf: K => { K.mec = null; delete K.mec; return Meca.de(K); },
  psi(K, i) { const m = this.de(K); return m.p[i] * (1 + .0011 * ((this.chaud || 30) - 25)); },
  moy: a => a.reduce((x, y) => x + y, 0) / a.length,
  /* ce que l'état des pièces change à la conduite */
  effets(K) {
    const m = this.de(K), n = m.p.length, bas = m.p.map(p => serre((p - 30) / 60, 0, 1)), adh = (.55 + .45 * this.moy(bas)) * (.8 + .2 * this.moy(m.g)), tire = serre((m.p[1] - m.p[0]) / 90, -1, 1) * .035 + (K.tord || 0);
    return { adh, tire: abs(tire) < .003 ? 0 : tire, usure: max(K.usure * .55, m.moteur), freinage: (1 - .45 * m.freins) * lisse(1.2, 4.6, m.air), rapports: 1 + m.boite * 1.8 - .22 * (K.am.boite || 0), pont: ESSIEUX[K.pont || 'normal'], surchauffe: (m.temp > 116 ? .55 : 1) * (m.huile < .06 ? .7 : m.huile < .2 ? .86 : 1), conso: 1 + max(0, PSI - this.moy(m.p)) * .0035 + (m.p.some(p => p < 40) ? .12 : 0) };
  },
  pas(dt, K, c, o, E) {
    const m = this.de(K), v = abs(c.v), km = v * dt * .05, marche = c.marche && K.carb > 0; this.chaud = mele(this.chaud || 30, 28 + min(38, v * 1.5) + (E.poids || 0) * .3, min(1, dt * .03));
    /* air : le compresseur remplit, chaque coup de frein vide */
    const monte = max(0, o.frein - (this.f0 || 0)); this.f0 = o.frein; m.air = max(0, m.air - monte * .34 - (c.parc !== this.p0 && !c.parc ? .55 : 0)); this.p0 = c.parc; if (marche && this.pompe !== 0) { m.air += dt * (.1 + c.rpm / 1000 * .2); if (m.air >= 9) { m.air = 9; this.pompe = 0; Son.purge(); } } if (m.air < 7.6) this.pompe = 1;
    if (m.air < 3.4 && !c.parc && v < 25) { c.parc = true; if (!this.ditAir) { this.ditAir = 1; Ui.dire('Plus d’air : laisse tourner le moteur', 'mal'); Son.alerte(); } } else if (m.air > 5) this.ditAir = 0;
    /* température : charge, chaleur du jour, niveau d'eau */
    const jour = J ? sin(((J.t / 1440) % 1 - .29) * TAU) : 0, but = marche ? 80 + o.gaz * 9 + (E.poids || 0) * .16 * o.gaz + (4 + max(0, Saison.q.temp)) * jour - 4 * (m.ldr || 0) + max(0, .4 - m.eau) * 170 - min(6, v * .25) : 30 + 6 * jour; m.temp += (but - m.temp) * min(1, dt * (marche ? .035 : .012)); if (m.temp > 106 && marche) { m.eau = max(0, m.eau - dt * .0016); if (!this.ditChaud) { this.ditChaud = 1; Ui.dire('Moteur trop chaud : arrête-toi, ajoute de l’eau', 'mal'); Son.alerte(); } } else if (m.temp < 98) this.ditChaud = 0;
    /* trop chaud : le moteur cale, il repart une fois refroidi */ if (marche && m.temp > 121) { c.marche = false; this.cale = 1; Ui.dire('Moteur arrêté, trop chaud : laisse refroidir et remets de l’eau', 'mal'); Son.alerte(); } else if (this.cale && m.temp < 100) { this.cale = 0; if (Opt.simple) c.marche = true; }
    /* usure et niveaux, au kilomètre */
    const vieux = 1 + min(1.2, K.km / 5e5); const syn = m.syn || 0, ldr = m.ldr || 0; m.huile = max(0, m.huile - km / 4200 * vieux * (.6 + o.gaz) * (1 - .4 * syn)); m.hq = max(0, m.hq - km / 6500 * (1 - .5 * syn)); m.eau = max(0, m.eau - km / 5200 * vieux * (1 - .5 * ldr));
    if (marche) m.moteur = min(1, m.moteur + (km + dt * .004) * .000014 * vieux * (1 - .45 * syn) * (1 + (m.huile < .25 ? 9 : 0) + (m.hq < .2 ? 4 : 0) + (m.temp > 112 ? 24 : 0))); m.boite = min(1, m.boite + km * .000009 * vieux); m.freins = min(1, m.freins + o.frein * v * dt * 1.5e-6 * (1 + (E.poids || 0) * .06)); const gl = (km * .000016 + c.crisse * dt * .0005) * (c.dur ? 1 : 1.8); for (let i = 0; i < m.g.length; i++) { m.g[i] = max(0, m.g[i] - gl * (i < 2 ? 1.2 : 1)); m.p[i] = max(0, m.p[i] - km * (.0016 + (i * 7 % 5) * .0006) * vieux); if (m.p[i] < 34 && m.p[i] > 0 && v > 9 || m.g[i] < .02 && v > 14 && m.p[i] > 0) this.creve(K, i); }
    if (m.huile < .22 && !this.ditHuile) { this.ditHuile = 1; Ui.dire('Huile basse : ajoute un bidon', 'mal'); Son.alerte(); } else if (m.huile > .4) this.ditHuile = 0; if (m.eau < .3 && !this.ditEau) { this.ditEau = 1; Ui.dire('Il manque de l’eau au radiateur', 'mal'); Son.alerte(); } else if (m.eau > .45) this.ditEau = 0; if (m.p.some(p => p < 78 && p > 0) && !this.ditPneu) { this.ditPneu = 1; Ui.dire('Un pneu se dégonfle', 'mal'); } else if (m.p.every(p => p > 90)) this.ditPneu = 0;
  },
  /* un nid-de-poule pris trop vite abîme un pneu avant */
  secousse(K, v) { const m = this.de(K), i = Math.random() < .5 ? 0 : 1; if (v < 9) return; m.p[i] = max(0, m.p[i] - (v - 8) * (.25 + Math.random() * .5)); m.g[i] = max(0, m.g[i] - .01); if (v > 21 && Math.random() < .12) this.creve(K, i); },
  creve(K, i) { const m = this.de(K); if (!m.p[i]) return; m.p[i] = 0; Son.creve(); Ui.dire(`Pneu ${this.nomRoue(K, i)} crevé : arrête-toi`, 'mal'); },
  /* coûts au garage */
  prix(K, k) {
    const m = this.de(K), P = CAMIONS[K.id].prix; return max(0, round((Jeu.etat === 'salle' && Salle.lieu && J.garages.includes(Salle.lieu.ville.id) ? .75 : 1) * ({ carrosserie: K.usure * P * .06 + (K.bosses || []).reduce((s, b) => s + (b[4] ? 45000 + b[3] * 220000 : 0), 0) + (K.casse || []).reduce((s, v) => s + v * 85000, 0), retouche: (K.bosses || []).length * 60000, moteur: m.moteur * P * .13, boite: m.boite * P * .07, freins: m.freins * P * .035, pneus: m.g.reduce((a, g, i) => a + (g < .97 || m.p[i] < 60 ? (1 - g * .6) * 125000 : 0), 0), vidange: m.hq > .97 && m.huile > .97 ? 0 : 65000, eau: m.eau > .97 ? 0 : 3000, air: m.p.every(p => p > PSI - 2 || p === 0) ? 0 : 1500 })[k] / 500) * 500);
  },
  LIGNES: { carrosserie: 'Carrosserie et châssis', retouche: 'Peinture rayée', moteur: 'Moteur', boite: 'Boîte de vitesses', freins: 'Freins', pneus: 'Pneus', vidange: 'Huile et filtres', eau: 'Eau du radiateur', air: 'Pression des pneus' },
  etat(K, k) { const m = this.de(K); const B = K.bosses || []; return { carrosserie: max(0, 1 - K.usure - B.reduce((s, b) => s + (b[4] ? .04 + b[3] * .16 : 0), 0) - (K.casse ? (K.casse[0] + K.casse[1]) * .06 : 0)), retouche: max(0, 1 - B.reduce((s, b) => s + .06 + b[3] * .1, 0)), moteur: 1 - m.moteur, boite: 1 - m.boite, freins: 1 - m.freins, pneus: this.moy(m.g), vidange: min(m.huile, m.hq), eau: m.eau, air: min(1, min(...m.p) / PSI) }[k]; },
  remet(K, k) { const m = this.de(K); if (k === 'carrosserie') { K.usure = 0; K.casse = undefined; K.tord = 0; for (const b of K.bosses || []) b[4] = 0; } else if (k === 'retouche') K.bosses = (K.bosses || []).filter(b => b[4]); else if (k === 'pneus') { m.g.fill(1); m.p = m.p.map(p => max(p, PSI)); } else if (k === 'vidange') m.huile = m.hq = 1; else if (k === 'eau') m.eau = 1; else if (k === 'air') m.p = m.p.map(p => p ? PSI : 0); else m[k] = 0; },
  /* le dessin des essieux, comme sur un tableau de bord */
  dessin(K) {
    const m = this.de(K), n = this.essieux(K), av = essAv(CAMIONS[K.id]).length, y = i => n === 2 ? 14 + i * 52 : n === 3 ? [13, 55, 82][i] : [13, 40, 82, 109][i], c = (p, g) => p < 45 ? '#ff3b2a' : p < 88 || g < .25 ? '#ffb224' : '#1fe03a'; let h = `<path d="M95 ${y(0)}V${y(n - 1)}" stroke="#fff" stroke-width="3"/>`;
    for (let e = 0; e < n; e++) { h += `<path d="M70 ${y(e)}H120" stroke="#fff" stroke-width="3"/>${e >= av ? `<circle cx="95" cy="${y(e)}" r="6.500" fill="#fff" stroke="none"/>` : `<path d="M87 ${y(e) - 10}h16v17l-5 5h-6l-5-5z" fill="#fff" stroke="none"/>`}`; for (const s of [0, 1]) { const i = e * 2 + s, q = c(m.p[i], m.g[i]), R = (x, l) => `<rect x="${x}" y="${y(e) - 11}" width="${l}" height="22" rx="1.500" fill="${q}" stroke="none"/>`; h += e >= av ? R(s ? 113 : 61, 6.5) + R(s ? 122 : 70, 6.5) : R(s ? 116 : 65, 8); h += `<text x="${s ? 134 : 56}" y="${y(e) + 5}" text-anchor="${s ? 'start' : 'end'}">${m.p[i] ? round(this.psi(K, i)) + ' PSI' : 'CREVÉ'}</text>`; } }
    return `<svg viewBox="0 0 190 ${n === 2 ? 80 : n === 3 ? 96 : 123}" aria-hidden="true">${h}</svg>`;
  },
};
