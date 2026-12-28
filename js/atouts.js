'use strict';
/* Les atouts du jeu : saisons du Mali, récompenses, carnet de bord, mode photo, huile et eau sous le capot,
   et plusieurs camions pendant une même mission. */
Object.assign(ICONES, {
  photo: '<path d="M3 8a1.500 1.500 0 011.500-1.500h3L9 4h6l1.500 2.500h3A1.500 1.500 0 0121 8v10.500a1.500 1.500 0 01-1.500 1.500h-15A1.500 1.500 0 013 18.500z"/><circle cx="12" cy="13" r="4"/>',
  chauffeV: '<path d="M10 4.500a2 2 0 014 0v8.200a3.800 3.800 0 11-4 0zM12 9v7M15.500 6H18M15.500 9H18M2.500 20c1.500-1.300 2.800-1.300 4.200 0M17.300 20c1.500-1.300 2.800-1.300 4.200 0"/>',
  parkV: '<circle cx="12" cy="12" r="6.600"/><path d="M12 8.200v4.600M12 15.300v.400M4.400 5.600a10 10 0 000 12.800M19.600 5.600a10 10 0 010 12.800"/>',
  cadenas: '<path d="M6 10.500h12V20H6zM8.500 10.500V7.500a3.500 3.500 0 017 0v3M12 14v2.500"/>',
});

/* ---- Les saisons : 30 jours de jeu font une année ---- */
const SAISONS = {
  chaude: { nom: 'Saison chaude', txt: 'il fait très chaud, surveille l’eau du radiateur', pluie: .08, sable: .1, brume: .02, vert: [1.03, .97, .84], sol: [1.04, 1, .95], temp: 5, voile: .04, c: ['mangues', 'jus', 'oranges'] },
  hivernage: { nom: 'Hivernage', txt: 'grosses pluies et routes glissantes', pluie: .66, sable: .01, brume: .06, vert: [.72, 1.1, .6], sol: [.74, 1.04, .62], temp: -2, voile: 0, c: ['engrais', 'vivres', 'plants'] },
  recoltes: { nom: 'Saison des récoltes', txt: 'le coton, le riz et le mil paient mieux', pluie: .1, sable: .05, brume: .05, vert: [1.08, 1, .7], sol: [1.03, 1, .8], temp: 0, voile: .02, c: ['coton', 'riz', 'mil', 'arachide'] },
  harmattan: { nom: 'Harmattan', txt: 'vent de poussière, le camion se salit vite', pluie: 0, sable: .42, brume: .02, vert: [1.2, .9, .58], sol: [1.12, .97, .9], temp: -3, voile: .26, c: ['oignons', 'legumes', 'poissonsec'] },
};
const Saison = {
  JOURS: [['chaude', 0], ['hivernage', 7.5], ['recoltes', 17.5], ['harmattan', 22.5]], v: [1, 1, 1], s: [1, 1, 1], w: 0,
  cle(t = J ? J.t : 0) { if (J && SAISONS[J.saison]) return J.saison; const d = t / 1440 % AN; let k = 'chaude'; for (const [n, a] of this.JOURS) if (d >= a) k = n; return k; },
  get q() { return SAISONS[this.cle()]; },
  suivante() { const d = J.t / 1440 % AN, n = this.JOURS.find(([, a]) => a > d); return n ? [n[0], Math.ceil(n[1] - d)] : ['chaude', Math.ceil(AN - d)]; },
  temps(r, sec) { const q = this.q, p = q.pluie * (1 - sec * .6), s = min(.7, q.sable * (.5 + sec)); return r < p ? 'pluie' : r < p + s ? 'harmattan' : r < p + s + q.brume ? 'brume' : 'clair'; },
  prime: c => Saison.q.c.includes(c) ? .12 : 0,
  /* les arbres verdissent aux pluies et sèchent avec le vent : la couleur change doucement */
  teinte(dt, force) {
    const q = this.q, k = force ? 1 : min(1, dt * .3); for (let i = 0; i < 3; i++) { this.v[i] += (q.vert[i] - this.v[i]) * k; this.s[i] += (q.sol[i] - this.s[i]) * k; } this.w += (q.voile - this.w) * k;
    for (const m of [MAT.nature, MAT.natureLoin, MAT.feuilles]) if (m) m.color.setRGB(...this.v); for (const [m, k] of [[MAT.sol2, 1], [MAT.piste, .45]]) { m.color.r *= mele(1, this.s[0], k); m.color.g *= mele(1, this.s[1], k); m.color.b *= mele(1, this.s[2], k); }
  },
  jour() { const k = this.cle(); if (this.vue && this.vue !== k) Ui.dire(`${SAISONS[k].nom} : ${SAISONS[k].txt}`, 'info'); this.vue = k; },
};
{ const maj = Ciel.maj; Ciel.maj = function (...a) { maj.apply(this, a); Saison.teinte(a[4] || 0, a[6]); }; }
{ const roule = Proprete.roule; Proprete.roule = function (K, m, dur) { const k = J ? Saison.cle() : ''; roule.call(this, K, m * (k === 'harmattan' ? 2.4 : k === 'hivernage' && !dur ? 1.7 : 1), dur); }; }

/* ---- Les récompenses : une par palier de livraisons sans accident ---- */
const CADEAUX = [
  { n: 1, k: 'fanion', nom: 'Fanions du Mali', txt: 'Deux petits drapeaux à l’avant du camion' },
  { n: 3, k: 'grave', nom: 'Klaxon trompe grave', txt: 'On t’entend venir de loin', son: 1 },
  { n: 5, k: 'peint', nom: 'Peintures du Mali', txt: 'Or du fleuve, vert du drapeau, terre de Djenné, gratuites' },
  { n: 8, k: 'autocar', nom: 'Klaxon autocar', txt: 'Les trois notes des cars de Bamako', son: 1 },
  { n: 10, k: 'autocol', nom: 'Autocollants maliens', txt: 'Un mot sur les portes du camion' },
  { n: 12, k: 'jantes', nom: 'Jantes chromées', txt: 'Montées gratuitement sur tes camions' },
  { n: 15, k: 'griot', nom: 'Klaxon air du griot', txt: 'Une petite mélodie', son: 1 },
  { n: 20, k: 'bandes', nom: 'Bandes aux couleurs du Mali', txt: 'Vert, jaune et rouge le long des portes' },
];
const TEINTES_MALI = [[0xc08a14, 'Or du fleuve'], [0x0f8f36, 'Vert du drapeau'], [0x9a4a26, 'Terre de Djenné']], MOTS = ['Mali ba', 'Patience', 'Djiguiya', 'Ça va aller', 'Merci maman'];
const Atouts = {
  P: {}, T: {}, gagne: k => (J.parfaites || 0) >= CADEAUX.find(q => q.k === k).n, suivant: () => CADEAUX.find(q => q.n > (J.parfaites || 0)),
  /* où coller sur ce camion : on cherche la tôle de la porte et du pare-chocs */
  points(m) {
    if (this.P[m.id]) return this.P[m.id]; m.G.updateMatrixWorld(true); const R = new THREE.Raycaster(), vu = (o, d, q = m.cab) => { R.set(V3(...o), V3(...d)); R.far = 6; return R.intersectObject(q, true).find(h => h.object.visible && h.face); }, r = { porte: [], choc: [] };
    for (const s of [1, -1]) { let b = null; for (const y of [1.5, 1.35, 1.65, 1.2, 1.8]) { const h = vu([s * 3, y, m.C + .1], [-s, 0, 0]), g = vu([s * 3, y - .12, m.C - .2], [-s, 0, 0]), d = vu([s * 3, y + .1, m.C + .38], [-s, 0, 0]); if (h && g && d && max(abs(h.point.x - g.point.x), abs(h.point.x - d.point.x)) < .035) { b = { p: h.point.clone(), n: h.face.normal.clone().transformDirection(h.object.matrixWorld) }; break; } b ||= h && { p: h.point.clone(), n: V3(s, 0, 0) }; } if (b && b.n.x * s < .6) b.n.set(s, 0, 0); r.porte.push(b); let c = null; for (const x of [1.02, .92, .8]) for (const y of [.75, .62, .9]) { if (c) break; const h = vu([s * x, y, m.Z + 3], [0, 0, -1], m.G); if (h && h.point.z > m.Z - .7) c = h.point.clone(); } r.choc.push(c); }
    return this.P[m.id] = r;
  },
  image(k, fait) { return this.T[k] ||= new THREE.MeshStandardMaterial({ map: toile(512, 128, fait), transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); },
  fanion() {
    if (!this.F) { const F = new Forge(); F.add('uni', rond(.012, .78, 6), { p: [0, .39, 0], c: 0xe4e6e8 }); F.add('uni', new THREE.SphereGeometry(.022, 8, 6), { p: [0, .79, 0], c: 0xe8b93a }); this.F = F; const D = new Forge(); DRAPEAU.forEach((c, i) => D.add('drap', new THREE.PlaneGeometry(.75, 1.5, 4, 2).translate(.375 + i * .75, 0, 0), { c, uv: [i / 3, 0, (i + 1) / 3, 1] })); this.D = D; }
    const g = this.F.groupe(MAT), d = this.D.groupe(MAT); d.scale.setScalar(.17); d.position.y = .65; g.add(d); g.drapeau = d; return g;
  },
  pose(m, o) {
    const P = this.points(m), colle = (i, mat, l, h, dy, dz = 0) => { const q = P.porte[i]; if (!q) return; const e = new THREE.Mesh(new THREE.PlaneGeometry(l, h), mat); e.position.copy(q.p).addScaledVector(q.n, .014); e.position.y += dy; e.position.z += dz; e.lookAt(e.position.clone().add(q.n)); (m.ou && m.ou[i ? 'porteD' : 'porteG'] || m.cab).add(e); };
    if (o.fanion) [1, -1].forEach((s, i) => { const c = P.choc[i]; if (!c) return; const g = this.fanion(); g.position.set(c.x, c.y - .05, c.z + .03); g.drapeau.rotation.y = s > 0 ? .5 : PI - .5; m.cab.add(g); });
    const mot = MOTS[o.autocol]; if (mot) { const M = this.image('mot' + o.autocol, (g, w, h) => { g.clearRect(0, 0, w, h); g.font = 'italic 900 84px Overpass, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#14181d'; g.strokeText(mot, w / 2, h / 2 + 4, w - 30); g.fillStyle = '#ffd23a'; g.fillText(mot, w / 2, h / 2 + 4, w - 30); }); for (const i of [0, 1]) colle(i, M, .7, .175, .02, .2); }
    if (o.bandes) { const M = this.image('bandes', (g, w, h) => { DRAPEAU.forEach((c, i) => { g.fillStyle = hex6(c); g.fillRect(0, i * h / 3, w, h / 3 + 1); }); }); for (const i of [0, 1]) colle(i, M, .98, .15, -.17); }
  },
};
{ const livre = Partie.livre; Partie.livre = function (parfait) {
  const j = J.job, bien = j.dom < .01, av = J.parfaites || 0, V = lieu(j.a).ville; if (bien) J.parfaites = av + 1; if (!J.villesLivrees.includes(V.id)) J.villesLivrees.push(V.id); const b = livre.call(this, parfait); for (const K of J.camions) delete K.pleine;
  if (bien) { const c = CADEAUX.find(q => q.n === J.parfaites); if (c) { J.recomp[c.k] = floor(J.t / 1440); b.cadeau = c; if (c.k === 'fanion') Partie.camion.fanion = 1; setTimeout(() => { Ui.dire(`Récompense : ${c.nom[0].toLowerCase() + c.nom.slice(1)}`, 'bien'); if (c.k === 'fanion' && Jeu.etat === 'route') Jeu.refait(); }, 900); } } return b;
}; }
{ const ab = Partie.abandonne; Partie.abandonne = function () { ab.call(this); if (!J.job) for (const K of J.camions) delete K.pleine; }; }

Object.assign(Ui, {
  cadeaux() {
    const K = Partie.camion, n = J.parfaites || 0, s = Atouts.suivant(), chef = Carriere.patron(), S = CAMIONS[K.id].nom, on = { fanion: K.fanion, jantes: K.jantes === 'chrome', bandes: K.bandes }, carte = q => {
      const ok = n >= q.n, choix = !ok ? `<span class="puce">${ic('cadenas')} à ${q.n}</span>` : q.son ? `<button class="btn ${J.klaxon === q.k ? '' : 'g'}" data-a="klaxon|${q.k}">${J.klaxon === q.k ? 'Choisi' : 'Choisir'}</button>` : q.k === 'peint' || q.k === 'autocol' ? '' : chef && q.k !== 'fanion' ? '<span class="puce">Ton futur camion</span>' : `<button class="btn ${on[q.k] ? 'g' : ''}" data-a="cadeau|${q.k}">${on[q.k] ? 'Enlever' : 'Mettre'}</button>`;
      const plus = !ok || chef ? '' : q.k === 'peint' ? `<div class="ligne">${TEINTES_MALI.map(([c, t], i) => `<button class="btn ${K.c === c ? '' : 'g'}" data-a="cadeau|peint|${i}"><i class="goutte" style="background:${hex6(c)}"></i>${t}</button>`).join('')}</div>` : q.k === 'autocol' ? `<div class="ligne">${MOTS.map((t, i) => `<button class="btn ${K.autocol === i ? '' : 'g'}" data-a="cadeau|autocol|${i}">${t}</button>`).join('')}<button class="btn ${K.autocol === undefined ? '' : 'g'}" data-a="cadeau|autocol|-1">Rien</button></div>` : '';
      return `<div class="rang ico ${ok ? '' : 'non'}">${ic(q.son ? 'klaxon' : 'cadeau')}<div><b>${q.nom}</b><small>${q.txt}</small>${plus}</div>${choix}</div>`;
    };
    this.gere('Récompenses', 'cadeaux', `<div class="chiffres"><div><b>${n}</b><span>livraison${n > 1 ? 's' : ''} sans accident</span></div><div><b>${CADEAUX.filter(q => n >= q.n).length} sur ${CADEAUX.length}</b><span>récompenses gagnées</span></div></div>${s ? `<div class="niveau"><b>Prochaine : ${s.nom}</b><span>encore ${s.n - n}</span><div class="niv bon"><i style="width:${round(max(.03, n / s.n) * 100)}%"></i></div></div>` : ''}<h3>Pour ton ${S}</h3><div class="liste">${CADEAUX.map(carte).join('')}</div>${J.klaxon && J.klaxon !== 'deux' ? '<div class="ligne"><button class="btn g" data-a="klaxon|deux">Revenir au klaxon deux tons</button></div>' : ''}`, () => this.cadeaux());
  },
  /* ---- Le carnet de bord ---- */
  carnet() {
    const s = J.stats, tot = [...new Set(VILLES.map(v => paysDe(v.x, v.z).nom))], vus = tot.filter(r => (J.regions || []).includes(r)), P = J.photos || {}, vl = VILLES.filter(v => J.villesLivrees.includes(v.id)), c = (a, b) => `<div><b>${a}</b><span>${b}</span></div>`, k = Saison.cle(), [sv, dans] = Saison.suivante();
    this.gere('Carnet de bord', 'carnet', `<div class="chiffres">${c(nombre.format(round(s.km)) + ' km', 'parcourus au Mali')}${c(`${vus.length} sur ${tot.length}`, 'régions visitées')}${c(J.parfaites || 0, 'livraisons sans accident')}${c(`${s.quais} sur ${s.livraisons}`, 'quais parfaits')}${c(vl.length, `ville${vl.length > 1 ? 's' : ''} livrée${vl.length > 1 ? 's' : ''}`)}${c(J.controles || 0, 'contrôles en règle')}${c(s.nuits || 0, 'nuits dehors')}${c(floor(J.t / 1440) + 1, 'jours de métier')}</div>
      <h3>${SAISONS[k].nom}</h3><p>${SAISONS[k].txt[0].toUpperCase() + SAISONS[k].txt.slice(1)}. ${J.saison && SAISONS[J.saison] ? 'Saison choisie dans les paramètres.' : `Ensuite : ${SAISONS[sv].nom.toLowerCase()}, dans ${dans} jour${dans > 1 ? 's' : ''}.`}</p>
      <h3>Régions</h3><div class="puces">${tot.map(r => `<span class="puce ${vus.includes(r) ? 'vert' : ''}">${esc(r)}</span>`).join('')}</div>
      <h3>Monuments pris en photo</h3><div class="puces">${[...new Set(REPERES_CARTE.map(r => r.nom))].map(r => `<span class="puce ${P[r] !== undefined ? 'vert' : ''}">${esc(r)}</span>`).join('')}</div><p class="doux" style="margin-top:10px">Arrête-toi près d’un monument et touche l’appareil photo.</p>
      <h3>Villes livrées</h3>${vl.length ? `<div class="puces">${vl.map(v => `<span class="puce bleu">${esc(v.nom)}</span>`).join('')}</div>` : '<p class="doux">Ta première livraison s’inscrira ici.</p>'}
      <div class="ligne"><button class="btn b" data-a="cadeaux">Voir les récompenses</button></div>`, () => this.carnet());
  },
  /* ---- Confier la mission à un de ses chauffeurs ---- */
  confier() {
    const j = J.job; if (!j) return this.menu('missions'); const l = Confie.liste(); this.gere('Confier la mission', 'confier', `<p>${esc(CARGOS[j.c].nom)} pour <strong>${esc(lieu(j.a).ville.nom)}</strong>. Ton chauffeur la termine et garde sa part. Toi, tu es libre d’en prendre une autre.</p>${l.length ? `<div class="liste">${l.map(q => `<div class="rang ico ${q.non ? 'non' : ''}">${ic('homme')}<div><b>${esc(q.e.nom)}</b><small>Niveau ${q.e.niv}${q.non ? `<br>${q.non}` : `, ${q.prend ? 'prend ton' : 'avec son'} ${CAMIONS[J.camions[q.q].id].nom}<br>Livré ${jourDe(q.fin).toLowerCase()} à ${heure(q.fin)}${q.retard ? ', en retard' : ''}`}</small></div>${q.non ? '' : `<div class="cote"><span class="prix">${fcfa(q.paie)}</span><small>pour toi</small><button class="btn" data-a="confie|${q.i}">Lui confier</button></div>`}</div>`).join('')}</div>` : `<p class="doux">Tu n’as pas encore de chauffeur.</p><div class="ligne"><button class="btn" data-a="equipe">Embaucher un chauffeur</button></div>`}`, () => this.confier());
  },
});

const Confie = {
  /* un camion peut-il prendre cette charge ? */
  va(K, j) { const S = CAMIONS[K.id]; return j.mien === 2 ? PORTE(S, j.c) && S.porteur.max >= j.poids * .9 : !S.porteur && S.cv >= j.poids * 11; },
  /* la remorque ou le camion chargé qui attend, loin de nous */
  attend() {
    const j = J && J.job; if (!j || j.etape !== 'route') return null; if (j.mien === 2) { if (Partie.camion.pleine) return null; const K = J.camions.find(k => k.pleine); return K && K.pos ? { p: K.pos, t: 'Reprendre ton ' + CAMIONS[K.id].nom } : null; }
    if (j.mien === 1) { if (j.rn === undefined || j.rn === J.rem) return null; const r = J.remorques.find(q => q.n === j.rn); return r && r.pos ? { p: r.pos, t: 'Reprendre ta remorque' } : null; } return j.pose ? { p: j.pose, t: 'Reprendre la remorque' } : null;
  },
  liste() {
    const j = J.job; if (!j || J.patron) return []; const plein = j.mien === 2 && j.etape === 'route' ? J.camions.findIndex(k => k.pleine) : -1, D = lieu(j.de), A = lieu(j.a), w = this.attend(), c = Jeu.c, pos = w ? w.p : j.etape === 'route' ? c : D, part = j.etape === 'route' ? serre(hypot(pos.x - A.x, pos.z - A.z) / max(1, hypot(D.x - A.x, D.z - A.z)), .05, 1.2) : 1, km = max(4, round(j.km * part)), fin = J.t + km / 58 * 60 * 1.35 + (j.etape === 'route' ? 60 : 150), jf = j.fin ?? J.t + 90 + j.delai, retard = max(0, fin - jf), kR = max(.4, 1 - Math.ceil(retard / 60) * .05);
    return J.employes.map((e, i) => {
      const o = { i, e, km, part, fin: round(fin), retard }; if (e.m && e.m.confie) return { ...o, non: 'Termine déjà une de tes missions' };
      if (plein >= 0) { if (plein === J.actif) return { ...o, non: 'Il lui faut ce camion chargé : monte d’abord dans un autre' }; if (e.camion !== null) return { ...o, non: 'Il a déjà un camion à conduire' }; o.q = plein; o.prend = 1; }
      else if (e.camion === null) { const l = J.camions.map((K, i) => i).filter(i => i !== J.actif && !J.employes.some(q => q.camion === i) && this.va(J.camions[i], j)); if (!l.length) return { ...o, non: 'Il lui faut un camion libre assez puissant' }; o.q = l.sort((a, b) => { const d = q => q.pos ? hypot(q.pos.x - pos.x, q.pos.z - pos.z) : 1e9; return d(J.camions[a]) - d(J.camions[b]); })[0]; o.prend = 1; }
      else { if (!this.va(J.camions[e.camion], j)) return { ...o, non: 'Son camion ne convient pas à cette charge' }; o.q = e.camion; }
      o.paie = round(j.gain * kR * max(.1, 1 - j.dom * 1.6) * min(.86, .62 + .03 * e.niv) / 500) * 500; return o;
    });
  },
  donne(i) {
    const j = J.job, q = this.liste().find(q => q.i === i); if (!q || q.non) return false; const e = q.e, K = J.camions[q.q]; e.camion = q.q; delete K.pleine; const w = j.mien === 1 && j.etape === 'route' ? j.rn ?? J.rem : null, r = J.remorques.find(o => o.n === w) || null;
    if (r) { if (J.rem === r.n) { J.rem = null; Jeu.refaitRem(); Jeu.c.thR = Jeu.c.th; } r.pos = null; r.chauf = e.nom; } e.m = { de: j.de, a: j.a, c: j.c, km: q.km, gain: q.paie, t0: round(J.t) - 90, fin: q.fin, confie: 1, part: min(1, q.part), rem: r ? r.n : null }; J.job = null; Jeu.finMission(); Jeu.oublieParc(); Partie.sale = true; Sauve.vite(); return true;
  },
  fini(e) {
    const m = e.m, K = J.camions[e.camion], A = lieu(m.a), k = Meca.de(K), r = J.remorques.find(o => o.n === m.rem); Partie.paie(m.gain, `${CARGOS[m.c].nom}, livré par ${e.nom}`); e.total += m.gain; e.faits++; K.km += m.km; K.usure = min(.95, K.usure + m.km * 1.4e-5); k.moteur = min(1, k.moteur + m.km * 5e-6); J.stats.livraisons++; if (!J.villesLivrees.includes(A.ville.id)) J.villesLivrees.push(A.ville.id);
    if (r) { r.chauf = null; Carriere.use(r, m.km); Carriere.gare(r, Carriere.garagePres(A.x, A.z)); } e.ici = m.a; Ui.dire(`${e.nom} a livré à ${A.ville.nom} : + ${fcfa(m.gain)}`, 'bien'); Partie.sale = true;
  },
};

/* ---- L'huile et l'eau, à la main, devant le capot ouvert ---- */
Object.assign(BIDONS, {
  huile: { nom: 'Huile minérale, 10 L', court: 'huile', prix: 24000, txt: 'La moins chère. Remet 40 % du niveau', pour: 'huile', q: .4, c: '#d9912a' },
  huileS: { nom: 'Huile synthétique, 10 L', court: 'huile synthétique', prix: 46000, txt: 'Le moteur s’use presque deux fois moins et le niveau baisse moins vite. Remet 40 %', pour: 'huile', q: .4, syn: 1, c: '#e8c14a' },
  eau: { nom: 'Eau, 20 L', court: 'eau', prix: 1000, txt: 'Remet la moitié du radiateur', pour: 'eau', q: .5, c: '#5cb8ec' },
  ldr: { nom: 'Liquide de refroidissement, 10 L', court: 'liquide', prix: 6500, txt: 'Le moteur chauffe moins et le niveau tient deux fois plus. Remet la moitié', pour: 'eau', q: .5, ldr: 1, c: '#3fd08a' },
});
{ const r = BIDONS.roue; delete BIDONS.roue; BIDONS.roue = r; }
const Jauge = {
  k: null, n: 0, v: 0,
  /* dans une station, un garage ou à l'atelier, on achète le bidon sur place */
  ici() { const P = Jeu.perso, L = TOUS_LIEUX.find(l => ['station', 'garage', 'pneus'].includes(l.type) && dansLieu(l, P.x, P.z, 6)) || Jeu.dans; return !!L && ['station', 'garage', 'pneus'].includes(L.type); },
  ouvre(k) { this.k = k; this.v = Meca.de(Partie.camion)[k]; this.verse_ = 0; this.dessine(); },
  ferme() { if (!this.k) return; this.k = null; $('jauge').hidden = true; if (Jeu.perso) Jeu.perso.geste = 0; Ui.cleA = null; },
  dessine() {
    const K = Partie.camion, m = Meca.de(K), h = this.k === 'huile', st = J.stock, chaud = m.temp > (h ? 108 : 95), plein = m[this.k] > .97, ici = this.ici(), e = $('jauge'), l = Object.entries(BIDONS).filter(([, b]) => b.pour === this.k), dit = Jeu.c.marche ? 'Coupe d’abord le moteur.' : chaud ? 'Trop chaud : danger de brûlure. Attends que ça refroidisse.' : plein ? 'Le niveau est bon.' : m[this.k] < .25 ? 'Niveau trop bas.' : 'Verse jusqu’au vert.'; this.bloque = Jeu.c.marche || chaud || plein; this.cle = [chaud, plein, ici, ...l.map(([k]) => st[k] || 0)].join();
    e.hidden = false; e.innerHTML = `<header><b>${h ? 'Jauge d’huile' : 'Vase du radiateur'}</b><button id="j-ferme" aria-label="Fermer">${ic('ferme')}</button></header><div class="j-corps"><svg viewBox="0 0 156 170" aria-hidden="true"><defs><linearGradient id="j-deg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d2331f"/><stop offset=".3" stop-color="#e98a1c"/><stop offset=".62" stop-color="#5fb63a"/><stop offset="1" stop-color="#1f9a48"/></linearGradient></defs><rect x="84" y="46" width="26" height="118" rx="8" fill="#0f1317" stroke="#777d83" stroke-width="2"/><rect x="88" y="50" width="18" height="110" rx="5" fill="url(#j-deg)" stroke="none"/><rect id="j-vide" x="88" y="50" width="18" height="0" fill="#12161a" stroke="none"/><path d="M112 62h7M112 134h7" stroke="#fff" stroke-width="3"/><text x="123" y="67" fill="#72c98a" stroke="none">MAX</text><text x="123" y="139" fill="#ff8a78" stroke="none">MIN</text><g id="j-bidon"><path d="M12 48h34l8 9v40a5 5 0 01-5 5H12a5 5 0 01-5-5V53a5 5 0 015-5z" fill="${l[0][1].c}" stroke="#14181d" stroke-width="2.500"/><path d="M14 47v-7h14v7M36 48l14-13 5 5-9 12" fill="none" stroke="#14181d" stroke-width="4"/><path d="M15 66h30v20H15z" fill="#fff" opacity=".85"/><path d="M30 69c3 4 5 6 5 9a5 5 0 01-10 0c0-3 2-5 5-9z" fill="#14181d"/></g><path id="j-filet" d="M79 27C90 26 97 34 97 54" fill="none" stroke="${l[0][1].c}" stroke-width="4" stroke-linecap="round" opacity="0"/></svg>
      <div><p id="j-dit" class="${this.bloque && !plein ? 'mal' : ''}">${dit}</p><p class="doux"><span id="j-pc">${round(m[this.k] * 100)}</span> %, moteur à <span id="j-temp">${round(m.temp)}</span> °C${h && m.syn > .5 ? ', huile synthétique' : !h && m.ldr > .5 ? ', liquide spécial' : ''}</p>${l.map(([k, b]) => { const n = st[k] || 0; return n ? `<button class="btn" data-j="${k}" ${this.bloque ? 'disabled' : ''}>Verser : ${b.court}<small>${n} dans la cabine</small></button>` : `<button class="btn g" data-j="${k}" ${this.bloque || !ici ? 'disabled' : ''}>${ici ? 'Acheter et verser' : 'Pas de bidon'} : ${b.court}<small>${ici ? Carriere.patron() ? 'payé par la patronne' : fcfa(b.prix) : 'en vente dans les stations'}</small></button>`; }).join('')}</div></div>`;
    $('j-ferme').onclick = () => { Son.touche(); this.ferme(); }; for (const b of e.querySelectorAll('[data-j]')) b.onclick = () => this.verse(b.dataset.j); this.niveau();
  },
  niveau() { const v = serre(this.v, 0, 1); $('j-vide').setAttribute('height', (110 * (1 - v)).toFixed(1)); $('j-pc').textContent = round(v * 100); $('j-temp').textContent = round(Meca.de(Partie.camion).temp); },
  verse(k) {
    if (this.verse_ > 0 || this.bloque) return; const b = BIDONS[k], m = Meca.de(Partie.camion), st = J.stock; if (!st[k]) { if (!this.ici() || !Partie.frais(b.prix, b.nom)) return; } else st[k]--;
    this.melange(m, k); this.verse_ = 1.9; $('jauge').classList.add('verse'); for (const [id, a] of [['j-filet', 'stroke']]) $(id).setAttribute(a, b.c); $('j-bidon').firstElementChild.setAttribute('fill', b.c); Son.souffle(1.8, 520, .09, 'bandpass'); Jeu.perso.geste = 3; Sauve.vite();
  },
  /* le niveau est gardé tout de suite ; la bonne huile se mélange à l'ancienne */
  melange(m, k) { const b = BIDONS[k], a = m[b.pour], n = min(1, a + b.q), d = n - a; if (b.pour === 'huile') { m.syn = ((m.syn || 0) * a + (b.syn ? d : 0)) / max(.01, n); m.hq = min(1, (m.hq * a + d) / max(.01, n)); } else m.ldr = ((m.ldr || 0) * a + (b.ldr ? d : 0)) / max(.01, n); m[b.pour] = n; },
  maj(dt) {
    if (!this.k) return; const m = Meca.de(Partie.camion); if (Jeu.etat !== 'pied' || !Jeu.m.but.capot || hypot(Jeu.perso.x - this.px(), Jeu.perso.z - this.pz()) > 4.2) return this.ferme(); if (this.verse_ > 0) { this.verse_ -= dt; this.v += (m[this.k] - this.v) * min(1, dt * 1.9); if (this.verse_ <= 0) { this.v = m[this.k]; $('jauge').classList.remove('verse'); Jeu.perso.geste = 0; Son.choc(.4); this.dessine(); } } else { const c = [m.temp > (this.k === 'huile' ? 108 : 95), m[this.k] > .97, this.ici(), ...Object.entries(BIDONS).filter(([, b]) => b.pour === this.k).map(([k]) => J.stock[k] || 0)].join(); if (c !== this.cle) return this.dessine(); } this.niveau();
  },
  px() { return Jeu.c.x + sin(Jeu.c.th) * (Jeu.m.Z + .6); }, pz() { return Jeu.c.z + cos(Jeu.c.th) * (Jeu.m.Z + .6); },
};

/* ---- Le mode photo : l'écran se vide, le temps s'arrête, on tourne autour du camion ---- */
const Photo = {
  on: false, a: 0, h: .12, d: 1, but: null,
  pres() { const q = Jeu.lieuActuel(); let b = null, m = 300; for (const r of REPERES_CARTE) { const d = hypot(r.x - q.x, r.z - q.z); if (d < m) { m = d; b = r; } } return b; },
  ouvre() {
    if (this.on || !Jeu.actif() || Jeu.etat === 'salle') { if (Jeu.etat === 'salle') Ui.dire('Sors du bâtiment pour prendre une photo'); return; } if (Jeu.kmh() > 3) { Ui.dire('Arrête-toi pour prendre une photo', 'mal'); return; } Jauge.ferme(); this.on = true; this.zoom0 = Oeil.zoom; Oeil.zoom = 1; this.a = Jeu.c.th + .62; this.h = .1; this.hv = 0; this.pied = Jeu.etat === 'pied'; this.rep = this.pres(); Doigt.gaz = Doigt.frein = 0; Jeu.m.dedans(false); this.mode = Oeil.mode; if (Oeil.mode === 1) Oeil.mode = 0; Son.moteur(600, 0, 0, 0, 0, false); Ombres.regle(Jeu.m.G);
    document.body.classList.add('photo'); const B = $('photo-b'); B.hidden = false; B.innerHTML = `<button id="ph-ferme" aria-label="Fermer">${ic('ferme')}</button><span>Glisse pour tourner, écarte les doigts pour zoomer</span>${this.rep ? `<button class="btn g" id="ph-mon">Cadrer le monument</button>` : ''}<button id="ph-clic" aria-label="Prendre la photo"><i></i></button>`; $('ph-ferme').onclick = () => { Son.touche(); this.ferme(); }; $('ph-clic').onclick = () => this.prend(); if (this.rep) $('ph-mon').onclick = () => { Son.touche(); this.monument(); };
  },
  ferme() { if (!this.on) return; this.on = false; Oeil.zoom = this.zoom0; Oeil.mode = this.mode; document.body.classList.remove('photo'); $('photo-b').hidden = true; Jeu.saut = true; Jeu.habille(); },
  tourne(a, b) { this.a = tourne(this.a + a); this.h = serre(this.h + b, -.04, 1.2); },
  monument() { const c = this.foyer(); this.a = atan2(c.x - this.rep.x, c.z - this.rep.z) + .2; this.h = .02; this.hv = 3.9; Oeil.zoom = 1.62; },
  foyer() { const c = Jeu.c, P = Jeu.perso; if (this.pied && hypot(P.x - c.x, P.z - c.z) > 22) return { x: P.x, z: P.z, y: P.y + 1.2, r: 4.2 }; const [x, z] = c.avant(Jeu.attele ? -3.5 : (Jeu.S.d.Z + Jeu.S.d.arr) / 2); return { x, z, y: c.y + 1.9, r: Jeu.attele ? 17 : 11.5 }; },
  cadre() { const f = this.foyer(), d = f.r * Oeil.zoom, k = cos(this.h); cam.up.set(0, 1, 0); cam.near = .3; cam.fov = champ(46, 50); cam.position.set(f.x + sin(this.a) * k * d, f.y + sin(this.h) * d, f.z + cos(this.a) * k * d); cam.position.y = max(cam.position.y, sol(cam.position.x, cam.position.z) + .45); cam.lookAt(f.x, f.y + (this.h < .15 ? .5 + this.hv : 0), f.z); cam.updateProjectionMatrix(); },
  image() { this.cadre(); Ciel.dome.position.copy(cam.position); Jeu.rend(scene); },
  prend() {
    this.image(); const s = rendu.domElement, W = s.width, H = s.height, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(s, 0, 0); const u = H / 720, q = Jeu.lieuActuel(), i = Jeu.ici(), nom = this.rep && hypot(this.rep.x - q.x, this.rep.z - q.z) < 260 ? this.rep.nom : i[1]; g.fillStyle = 'rgba(12,15,19,.62)'; g.fillRect(0, H - 54 * u, W, 54 * u); DRAPEAU.forEach((k, n) => { g.fillStyle = hex6(k); g.fillRect(n * W / 3, H - 58 * u, W / 3 + 1, 4 * u); }); ecrire(g, nom + ', ' + i[0], 22 * u, H - 25 * u, 25 * u, '#ffffff', W * .62, 'left', 800); ecrire(g, 'Mali Truck Simulator', W - 22 * u, H - 25 * u, 21 * u, '#f4c542', W * .32, 'right', 800);
    Son.clic(1); const F = $('voile'); F.classList.add('flash'); setTimeout(() => F.classList.remove('flash'), 220); if (this.rep && nom === this.rep.nom) { (J.photos ||= {}); if (J.photos[nom] === undefined) { J.photos[nom] = floor(J.t / 1440); Partie.gagneXp(80); Partie.sale = true; } } this.c = c; const url = c.toDataURL('image/jpeg', .92); this.ferme(); this.montre(url, nom);
  },
  montre(url, nom) { Ui.page = null; Ui.ouvre('Ta photo', `<img class="cliche" src="${url}" alt="Ta photo : ${esc(nom)}"><p id="ph-aide">Appuie longtemps sur la photo pour l’enregistrer ou l’envoyer.</p><div class="ligne"><button class="btn" data-a="partage">Partager</button><button class="btn g" data-a="rephoto">En prendre une autre</button></div>`, { nom: 'photo' }); },
  partage() { const aide = () => { const e = $('ph-aide'); if (e) e.textContent = 'Ici, le partage direct est bloqué : appuie longtemps sur la photo, ou fais une capture d’écran.'; }; this.c.toBlob(async b => { try { const f = new File([b], 'mali-truck-simulator.jpg', { type: 'image/jpeg' }); if (!navigator.canShare || !navigator.canShare({ files: [f] })) return aide(); await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') aide(); } }, 'image/jpeg', .92); },
};

Object.assign(Ui.A, {
  cadeaux() { this.cadeaux(); }, carnet() { this.carnet(); }, confier() { this.confier(); }, partage() { Photo.partage(); }, rephoto() { this.ferme(); Photo.ouvre(); },
  klaxon(k) { J.klaxon = k; Son.ton = k; Son.init(); Son.klaxon(true); setTimeout(() => Son.klaxon(false), k === 'griot' ? 1500 : 800); Partie.sale = true; this.refait(); },
  cadeau(k, i) { const K = Partie.camion; if (!Atouts.gagne(k)) return; if (k === 'fanion') K.fanion = K.fanion ? 0 : 1; else if (k === 'bandes') K.bandes = K.bandes ? 0 : 1; else if (k === 'jantes') K.jantes = K.jantes === 'chrome' ? 'origine' : 'chrome'; else if (k === 'autocol') K.autocol = +i < 0 ? undefined : +i; else if (k === 'peint') K.c = TEINTES_MALI[+i][0]; Son.visse(); Jeu.montre(); this.refait(); Sauve.vite(); },
  async confie(i) { const q = Confie.liste().find(q => q.i === +i); if (!q || q.non) return this.refait(); this.surFerme = null; this.ferme(); await this.voile(q.e.nom + ' prend le relais…', async () => { Confie.donne(+i); await new Promise(r => setTimeout(r, 500)); }); this.dire(`${q.e.nom} prend le relais, ${fcfa(q.paie)} pour toi à l’arrivée`, 'bien'); },
  saison(k) { J.saison = SAISONS[k] ? k : undefined; Saison.vue = Saison.cle(); J.meteoFin = min(J.meteoFin, J.t + 4); J.meteo = 'clair'; Jeu.redessine = true; Partie.sale = true; this.refait(); this.dire(`${Saison.q.nom} : ${Saison.q.txt}`, 'info'); },
});


