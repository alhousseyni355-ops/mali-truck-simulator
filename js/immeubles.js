'use strict';
/* Les garages, les sièges et les bureaux des clients, posés dans les vraies villes.
   On y entre à pied ou en camion : portes ouvertes, sans bouton ni écran noir. */
Bati.base = 'modeles/bati/';

const Immeubles = {
  L: new Set(), attente_: new Set(),
  /* ---- La lumière suit l'heure du jeu ---- */
  jour() {
    const n = Ciel.nuit, d = 1 - n, g = 1 - .42 * max(Ciel.pluie, Ciel.brume * .8, Ciel.sable * .5), so = d * n * 4, c = lumBat.cielC.value, l = lumBat.lampeC.value, k = d * d * (3 - 2 * d);
    c.setRGB(mele(.058, .94 * g, k) + so * .10, mele(.076, 1.01 * g, k) + so * .02, mele(.121, 1.12 * g, k) - so * .02); l.setRGB(mele(2.3, 2.47, n), mele(2.19, 2.36, n), mele(2, 2.14, n)); lumBat.enseigne.value = .55 * n;
    /* sans ombre calculée, le soleil passerait à travers les toits */ lumBat.soleilD.value = rendu.shadowMap.enabled ? 1 : 0; Gens.dedansC.value.setRGB(mele(.58, .5, n), mele(.56, .48, n), mele(.52, .44, n)); this.reflets(n > .5 ? 'n' : 'j');
  },
  /* ce qui se reflète dans une pièce : deux images, une par la fenêtre, une par les lampes */
  reflets(k) {
    if (!this.refl) { if (this.refl === undefined) { this.refl = null; const P = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); ok(x.getImageData(0, 0, i.width, i.height)); }; i.onerror = no; i.src = Bati.base + n + '.webp'; }); Promise.all([P('r_jour'), P('r_lampe')]).then(r => this.refl = r, () => setTimeout(() => this.refl = undefined, 9000)); } return; }
    if (this.reflK === k) return; this.reflK = k; const E = this.envs ||= {}; if (!E[k]) { const [A, B] = this.refl, W = A.width, H = A.height, d = new Uint16Array(W * H * 4), c = k === 'n' ? [.058, .076, .121] : [.94, 1.01, 1.12], l = k === 'n' ? [2.47, 2.36, 2.14] : [2.3, 2.19, 2], F = THREE.DataUtils.toHalfFloat; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = (j * W + i) * 4, p = ((H - 1 - j) * W + i) * 4; for (let t = 0; t < 3; t++) d[q + t] = F((A.data[p + t] / 255) ** 2 * 6 * c[t] + (B.data[p + t] / 255) ** 2 * 12 * l[t]); d[q + 3] = F(1); } const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; E[k] = Ciel.pm.fromEquirectangular(t).texture; t.dispose(); }
    Bati.reflets(E[k], null, 1.2);
  },
  /* ---- Poser un bâtiment : (u, w) sur le terrain est le point (0, 0) du modèle, sa façade regarde la rue ---- */
  pose(z, L, nom, u, w, o = {}) {
    const pr = Bati.charge(nom).then(M => {
      if (z.mort) return null; const b = M.copie(), p = L.pt(u, w), v = L.versRue; b.L = L; if (!o.corps) { const s = b.I.sols; o.corps = [min(...s.map(q => q[0])), max(...s.map(q => q[1])), min(...s.map(q => q[2])), max(...s.map(q => q[3]))]; } b.G.position.set(p.x, L.h + (o.y || 0), p.z); b.G.rotation.y = v; b.c = cos(v); b.s = sin(v); Object.assign(b, { type: o.type, site: o.site, corps: o.corps, portee: o.portee || 62, visD: null }); Decor.scene.add(b.G); b.G.updateMatrixWorld(true); b.G.traverse(q => { if (q !== b.bras) q.matrixAutoUpdate = false; });
      /* ce qui arrête un camion ; ce qui se passe plus haut ou à ras du sol ne le gêne pas */
      for (const m of b.I.murs) { if (m[4] > 3.4 || m[5] < .34 || (m[5] < .56 && o.type === 'garage')) continue; const q = b.P((m[0] + m[1]) / 2, (m[2] + m[3]) / 2); z.o.push({ x: q.x, z: q.z, c: b.c, s: b.s, w: (m[1] - m[0]) / 2, l: (m[3] - m[2]) / 2, haut: m[5], bati: b, ...(m[5] < 1.35 ? { bas: 1 } : {}) }); }
      b.z = z; b.tous = b.equipe(o.qui); z.gens.push(...b.tous.filter(g => !g.ded)); b.vus = false; if (o.nom) { b.nomE = o.nom(); b.nomme(b.nomE); b.nomF = o.nom; } if (o.fait) o.fait(b); this.L.add(b); (z.vifs ||= []).push({ r: 900, maj: dt => this.anime(b, dt) }); const av = z.enleve; z.enleve = () => { if (av) av(); this.ote(b); }; Decor.tic -= Decor.tic % 15; if (Ombres.regle) rendu.shadowMap.needsUpdate = true; return b;
    }).catch(e => { console.warn('bâtiment', nom, e && e.message); if (!z.mort) setTimeout(() => z.mort || this.pose(z, L, nom, u, w, o), 5000); }).finally(() => this.attente_.delete(pr)); this.attente_.add(pr); const av = z.enleve; z.enleve = () => { z.mort = 1; if (av) av(); }; return pr;
  },
  ote(b) { Decor.scene.remove(b.G); b.nomme(''); this.L.delete(b); if (this.assis === b) this.leve(); },
  /* attendre que les bâtiments d'ici soient prêts, mais jamais longtemps */
  async prets(ms = 5000) { if (this.attente_.size) await Promise.race([Promise.all([...this.attente_]), new Promise(r => setTimeout(r, ms))]); },
  de(L) { for (const b of this.L) if (b.L === L) return b; return null; },
  /* le bâtiment (cour comprise) où l'on est */
  sous(x, z) { for (const b of this.L) { const [X, Y] = b.ici(x, z), s = b.site; if (X > s[0] && X < s[1] && Y > s[2] && Y < s[3]) return b; } return null; },
  anime(b, dt) {
    const P = cam.position, [X, Y] = b.ici(P.x, P.z), s = b.corps, d = hypot(max(s[0] - X, 0, X - s[1]), max(s[2] - Y, 0, Y - s[3])), pres = d < b.portee * (Options.allege > 1 ? .55 : 1);
    if (pres !== b.vus) { b.vus = pres; for (const m of b.dedans) m.visible = pres; const D = b.tous.filter(g => g.ded); if (pres) b.z.gens.push(...D); else for (const g of D) { const i = b.z.gens.indexOf(g); if (i >= 0) b.z.gens.splice(i, 1); } Decor.tic -= Decor.tic % 15; }
    if (d > 260) return; const q = Jeu.etat === 'pied' ? Jeu.perso : Jeu.c, o = this.o_ ||= V3(); o.set(q.x, b.G.position.y + 1.5, q.z); if (b.nomF) { const n = b.nomF(); if (n !== b.nomE) b.nomme(b.nomE = n); } b.anime(dt, Jeu.t, o, () => Bureau.trajets()); if (b.bras) b.bras.updateMatrix(); if (b.meca) this.travaille(b, dt); if (b.eau) this.arrose(b, dt);
  },
  /* demi-largeur et profondeur du terrain de chaque siège, et son portail */
  TAILLES: [null, [16, 34], [23, 46], [32, 62], [43, 82], [55, 99.5]], entree(L) { return [0, 8, 10.5, 7.5, 5, 2.5][Bureau.niv(L.ville.id)] * this.k(L); },
  /* le terrain peut être retourné par rapport au modèle : k = ±1 */
  k(L) { if (!L.k_) { const a = L.pt(0, 0), b = L.pt(1, 0), v = L.versRue; L.k_ = (b.x - a.x) * cos(v) - (b.z - a.z) * sin(v) > 0 ? 1 : -1; } return L.k_; },
  /* l'atelier du garage : combien d'entrées, son milieu, sa demi-largeur, du début à la fin */
  atelier(L) { if (!L.at_) { const N = L.ville && L.ville.t > 1 ? 3 : 2, k = this.k(L); L.at_ = { N, k, u: (N > 2 ? -4.9 : -4) * k, l: N > 2 ? 16.4 : 11.6, a: 44, b: 71 }; } return L.at_; },
  ici_() { const L = Services.atelier(), b = L && this.de(L); return b && !b.meca ? b : null; }, occupe(L) { const b = this.de(L); return !!(b && (b.meca || b.eau)); }, dedans: () => !!(Jeu.etat === 'pied' && Jeu.perso && Jeu.perso.sous && Jeu.perso.sous.type === 'siege'),
  /* un point de la cour du garage, dans le repère du modèle */
  cour(L, x, y) { const A = this.atelier(L), p = L.pt(A.u + A.k * x, 44 + y); return { x: p.x, z: p.z }; },
  /* devant une entrée, le nez vers la rue */
  devant(L, w = 31) { return L.type === 'garage' ? this.cour(L, this.atelier(L).N > 2 ? 0 : 4.8, w - 44) : L.pt(0, w); },
  /* où se garent les camions neufs et les remorques, sans gêner le passage */
  libre_(L, l) { const P = l.map(([x, y]) => this.cour(L, x, y)); return P.find(p => ![...J.camions.map(c => c.pos), ...J.remorques.map(r => r.pos), Jeu.c].some(o => o && hypot(o.x - p.x, o.z - p.z) < 3.2)) || P[J.camions.length % P.length]; },
  GARES: { 3: [[27.4, 44], [23.9, 44], [20.4, 44], [16.9, 44], [-24.6, 24], [-24.6, 14]], 2: [[21, 44], [17.4, 44], [13.8, 44], [-19.9, 24], [-19.9, 14]] }, GARESR: { 3: [[26.2, -19], [22.6, -19], [13.4, 41], [9.8, 41], [-24.6, 1], [-24.6, 40]], 2: [[18.8, -19], [15.2, -19], [10.2, 41], [6.6, 41], [-19.9, 1], [-19.9, 40]] },
  place(L) { return this.libre_(L, this.GARES[this.atelier(L).N]); },
  placesR(L) { return this.GARESR[this.atelier(L).N].map(q => this.cour(L, ...q)); },
  /* une partie d'avant : les camions garés dans les vieux garages vont à leur nouvelle place */
  demenage(p) {
    if (p.batis) return; p.batis = 1; const G = q => q && TOUS_LIEUX.find(l => l.type === 'garage' && dansLieu(l, q.x, q.z, 1)), n = new Map();
    (p.camions || []).forEach((K, i) => { const L = G(K.pos); if (!L) return; const j = n.get(L) || 0, A = this.atelier(L), S = this.GARES[A.N]; if (i === p.actif) { Object.assign(K.pos, this.devant(L), { th: L.versRue }); p.thR = L.versRue; p.pied = null; } else { Object.assign(K.pos, this.cour(L, ...S[j % S.length]), { th: L.versRue }); n.set(L, j + 1); } });
    (p.remorques || []).forEach(r => { const L = G(r.pos); if (!L) return; const j = n.get(r.pos && L.id) || 0; n.set(L.id, j + 1); Object.assign(r.pos, this.placesR(L)[j % 6], { th: L.versRue }); });
  },
  /* ---- Le personnel : seulement les gens recrutés, assis à leur poste ; dès deux personnes, on en croise dans les couloirs ---- */
  poste(r) { const k = r.replace('2', ''); if (r === 'marcheur') return Object.keys(J.staff).length > 1; const q = J.staff[k]; return q ? r === k ? q.m : true : false; },
  personnel() { for (const b of this.L) if (b.type === 'siege') { for (const g of b.tous) for (const l of [b.z.gens, Decor.gens]) { const i = l.indexOf(g); if (i >= 0) l.splice(i, 1); } b.tous = b.equipe(r => this.poste(r)); const v = b.tous.filter(g => !g.ded || b.vus); b.z.gens.push(...v); Decor.gens.push(...v); } Jeu.redessine = true; },
  /* ---- Le terrain change (achat, agrandissement) : on le reconstruit sous nos yeux ---- */
  async refait(v) {
    const L = TOUS_LIEUX.find(l => l.id === v + ':siege'), q = L && Decor.zones.find(q => q.x === L.x && q.z === L.z && q.r === 560); if (!q || !q.etat) return; const P = Jeu.perso, c = Jeu.c, pied = Jeu.etat === 'pied' && dansLieu(L, P.x, P.z, 2), dedans = dansLieu(L, c.x, c.z, 6);
    const change = async () => {
      if (Decor.enCours === q) Decor.enCours = null; if (q.z_) { const Z = q.z_; Decor.scene.remove(Z.g); Z.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); for (const m of Z.textes) { m.material.map.dispose(); m.material.dispose(); } if (Z.enleve) Z.enleve(); } q.z_ = q.gen = null; q.etat = 0; Decor.sale = true; if (!pied && !dedans) return; const u = pied ? P : c; for (let i = 0; i < 700 && q.etat !== 2; i++) { Decor.maj(u.x, u.z); if (i % 6 === 5) await new Promise(r => setTimeout(r, 12)); } await this.prets(6000); await new Promise(r => setTimeout(r, 500));
      const b = this.de(L); if (pied && b) { const o = b.I.points.porte, p = b.P(o[0], o[1] - 2.4); this.assis = null; Object.assign(P, { x: p.x, z: p.z, y: b.G.position.y, h: 0, v: 0, sous: b, th: L.versRue + PI }); Oeil.pied = P.th; Oeil.pitch = .1; } if (dedans && !Jeu.attele) { const p = L.pt(this.entree(L), 24); c.poser(p.x, p.z, L.versRue); } else if (dedans) { const p = L.pt(L.cote > 0 ? -14 : 14, 3.4); c.poser(p.x, p.z, L.th + (L.cote > 0 ? PI : 0)); } Jeu.saut = true; Decor.tic -= Decor.tic % 15; Decor.maj(u.x, u.z);
    };
    if (pied || dedans) { if (Ui.ouvert !== null) { Ui.surFerme = null; Ui.ferme(); } await Ui.voile('Les travaux avancent…', change); } else await change();
  },
  /* ---- Payer d'abord, puis les mécaniciens travaillent quand on ferme le panneau ---- */
  du: 0, auTravail() { const n = this.du, b = this.ici_(); this.du = 0; if (n && b) this.repare(b, () => { Son.gagne(); Ui.dire('C’est fini, bonne route', 'bien'); }, min(9, 3.5 + n)); },
  /* le coin lavage du garage : deux laveurs, de l'eau, et le camion devient propre */
  lavage(L) { const b = this.de(L), c = Jeu.c, m = Jeu.m, K = Partie.camion; if (!b || b.eau || b.meca || !m) return []; const [x, z] = c.avant((m.Z + m.arr) / 2), [X, Y] = b.ici(x, z), p = b.I.points.lavage; if (abs(X - p[0]) > 3.6 || abs(Y - p[1]) > 9) return []; return Proprete.de(K) > .12 ? [{ t: Carriere.patron() ? 'Laver le camion' : 'Laver le camion, 3 000 F', f: () => { if (Partie.frais(3000, 'Lavage au garage')) this.lave(b, K); } }] : []; },
  lave(b, K) { const c = Jeu.c, l = [1, -1].map((s, i) => ({ l: 0, v: .8, ph: i * 2, c: i * 4 + 2, h: 1, m: 'ouvrier', geste: 2, fixe: 1, s })); b.eau = { t: 0, s: 9, K, c0: K.crasse, l }; c.v = 0; c.parc = true; b.z.gens.push(...l); Decor.gens.push(...l); },
  arrose(b, dt) {
    const E = b.eau, c = Jeu.c, m = Jeu.m, k = min(1, E.t / E.s), d = mele(m.Z - .6, m.arr + .8, k); E.t += dt; E.n = (E.n || 0) + dt * 90; for (const g of E.l) { const [x, z] = c.avant(d + g.s * .5), n = g.s * 2.55, X = x + cos(c.th) * n, Z = z - sin(c.th) * n; g.marche = (g.marche || 0) + dt * .5; g.x = X; g.z = Z; g.y = sol(X, Z); g.th = c.th - g.s * PI / 2; } while (E.n > 1) { E.n--; const g = E.l[floor(Math.random() * 2)], X = -cos(c.th) * g.s, Z = sin(c.th) * g.s, p = V3(g.x + X * .5, g.y + 1.2, g.z + Z * .5), a = (Math.random() - .5) * 1.6; Jets.tire(p, V3(X * 6 + sin(c.th) * a, 2.2 + Math.random() * 2.4, Z * 6 + cos(c.th) * a), .42, Math.random() < .25 ? 1 : 0, g.y); if (Math.random() < .5) Jets.tape(V3(g.x + X * 1.35, g.y + .8 + Math.random() * 1.8, g.z + Z * 1.35), V3(X, 0, Z), k < .5, g.y, .2); }
    if ((E.q = (E.q || 0) - dt) <= 0) { E.q = .5; Son.souffle(.6, 2600, .05, 'highpass'); } E.K.crasse = E.c0 * (1 - k); Proprete.montre(); if (k < 1) return; b.eau = null; this.renvoie(b, E.l); Proprete.fini(E.K);
  },
  renvoie(b, l) { for (const g of l) for (const L of [b.z.gens, Decor.gens]) { const i = L.indexOf(g); if (i >= 0) L.splice(i, 1); } },
  /* ---- Marcher : le sol, les marches, l'escalier, l'étage. Renvoie faux si l'on n'est dans aucun bâtiment ---- */
  marche(P, dx, dz, obs) {
    const b = this.sous(P.x, P.z); if (P.sous !== b) { P.sous = b; P.h = b ? this.etage(b, P) : 0; } if (!b) return false; const [x, y] = b.ici(P.x, P.z), p = [x, y, P.h]; if (!b.libre(x, y, P.h)) this.degage(b, p); const vx = dx * b.c - dz * b.s, vy = -(dx * b.s + dz * b.c); b.pas(p, vx, vy); const q = b.P(p[0], p[1]); P.x = q.x; P.z = q.z; P.h = p[2]; const autres = obs.filter(o => o.bati !== b); for (let i = 0; i < 2; i++) { const g = { x: P.x, z: P.z }; if (!pousse(g, .34, autres)) break; const [X, Y] = b.ici(g.x, g.z); if (b.libre(X, Y, P.h, .2)) { P.x = g.x; P.z = g.z; } } P.couvert = this.couvert(b, ...b.ici(P.x, P.z), P.h); return true;
  },
  hauteur: P => P.sous.G.position.y + P.h, couvert(b, x, y, z) { for (const s of b.I.sols) if (x > s[0] && x < s[1] && y > s[2] && y < s[3] && z > s[4] - .35 && z < s[4] + 3.4) return true; if (b.type === 'garage') { const c = b.corps; return x > c[0] && x < c[1] && y > c[2] && y < c[3]; } return false; },
  /* à quel étage on arrive : le rez-de-chaussée, sauf si l'on y était déjà */
  etage(b, P) { const [x, y] = b.ici(P.x, P.z), h = P.y - b.G.position.y; for (const z of [h, 0, .16, .36]) { const s = b.sol(x, y, z); if (s !== null) return s; } return 0; },
  /* pris dans un meuble (en descendant du camion par exemple) : on ressort au plus près */
  degage(b, p) { for (let r = .2; r < 4; r += .2) for (let i = 0; i < 16; i++) { const a = i * PI / 8, x = p[0] + cos(a) * r, y = p[1] + sin(a) * r; if (b.libre(x, y, p[2])) { p[0] = x; p[1] = y; return; } } },
  /* l'œil derrière le chauffeur : il s'arrête au mur, au meuble haut, au plafond */
  recul(p, y, q, d, h) {
    const b = p.sous, [x0, y0] = b.ici(p.x, p.z), z0 = h - b.G.position.y, X = -sin(y) * cos(q), Z = -cos(y) * cos(q), v = [X * b.c - Z * b.s, -(X * b.s + Z * b.c), sin(q)], o = [x0, y0, z0], e = .16; let k = d;
    const coupe = (a0, a1, b0, b1, c0, c1) => { let s = 0, t = k; const B = [a0 - e, a1 + e, b0 - e, b1 + e, c0 - e, c1 + e]; for (let i = 0; i < 3; i++) { if (abs(v[i]) < 1e-5) { if (o[i] < B[i * 2] || o[i] > B[i * 2 + 1]) return; continue; } const u = (B[i * 2] - o[i]) / v[i], w = (B[i * 2 + 1] - o[i]) / v[i]; s = max(s, min(u, w)); t = min(t, max(u, w)); } if (s < t && s > 0) k = s; };
    for (const m of b.I.murs) if (m[5] - m[4] > .9 || m[4] > 1) coupe(...m); for (const s of b.I.sols) if (s[4] > 1) { if (s.length > 5) { coupe(s[0], s[5], s[2], s[3], s[4] - .34, s[4]); coupe(s[6], s[1], s[2], s[3], s[4] - .34, s[4]); coupe(s[5], s[6], s[2], s[7], s[4] - .34, s[4]); coupe(s[5], s[6], s[8], s[3], s[4] - .34, s[4]); } else coupe(s[0], s[1], s[2], s[3], s[4] - .34, s[4]); } return k;
  },
  /* le plafond d'une pièce */
  toit: p => p.sous.G.position.y + p.h + (p.sous.type === 'garage' ? 5.6 : 2.5),
  /* ---- Ce que l'on peut faire ici, à pied ---- */
  actions(P) {
    const b = P.sous, l = []; if (!b) return l; const [x, y] = b.ici(P.x, P.z), I = b.I.points, pres = (p, r) => p && abs((p[2] || 0) - P.h) < 1.2 && hypot(p[0] - x, p[1] - y) < r;
    if (Arrets.T[b.nom]) return Arrets.actions(b, pres);
    /* les missions se prennent à l'accueil, dès l'entrée ; plus besoin d'aller chez le patron */ if (b.type === 'client') { const s = b.I.gens.find(g => g.r === 'secretaire'); if (pres(s ? s.p : I.mission, 2.3) || pres(I.mission, 1.9)) l.push({ t: 'Choisir une mission', f: () => Ui.bureau(b.L) }); return l; }
    if (b.type === 'garage') { if (pres(I.repos, 3)) l.push({ t: 'Se reposer', f: () => J.fatigue < .12 ? Ui.dire('Tu es déjà en forme.') : Jeu.dormir(0) }); if (Services.atelier() === b.L && !this.occupe(b.L) && this.couvert(b, x, y, P.h)) l.push({ t: 'Réparer', f: () => Ui.prix(b.L) }); return l; }
    if (pres(I.patron, 2)) l.push({ t: 'M’asseoir à mon bureau', f: () => this.assieds(b) }); for (const g of b.I.gens) { const k = g.r === 'secretaire2' ? 'secretaire' : g.r === 'controle2' ? 'controle' : g.r; if (!POSTES[k] || k === 'gardien' || !pres(g.p, 2.1)) continue; const q = J.staff[k]; if (k === 'secretaire') l.push({ t: 'Choisir une mission', f: () => Ui.menu('missions') }); l.push({ t: q ? 'Parler à ' + q.nom.split(' ')[0] : 'Recruter : ' + POSTES[k].nom.toLowerCase(), f: () => Ui.siegePoste(k, b.L.ville.id) }); }
    if (pres(I.maquette, 2)) l.push({ t: 'Agrandir le bureau', f: () => Ui.bureaux(b.L.ville.id) }); if (pres(I.lit, 2.2)) l.push({ t: 'Se reposer', f: () => Ui.siegePoste('lit') }); return l;
  },
  /* ---- Assis au bureau du patron ---- */
  assieds(b) { this.assis = b; Jeu.perso.v = 0; /* une ou deux images sans le chauffeur, puis le panneau s'ouvre */ this.attend = 3; }, leve() { this.assis = null; Jeu.redessine = true; },
  vueAssis() { const b = this.assis; if (this.attend && !--this.attend) setTimeout(() => this.assis && Ui.patron(this.assis)); const [x, y, z] = b.I.points.patron, [a, c] = b.I.patronV, p = b.P(x - a * .15, y - c * .15, z + 1.32), v = b.P(x + a * 3, y + c * 3, z + .86); cam.up.set(0, 1, 0); cam.position.copy(p); cam.near = .08; cam.fov = champ(58, 60); cam.lookAt(v); cam.updateProjectionMatrix(); },
  /* ---- Les mécaniciens : ils arrivent quand on a payé, et seulement là ---- */
  repare(b, fait, s = 6.5) {
    const c = Jeu.c, m = Jeu.m, l = []; for (const [i, [d, cote, g]] of [[m.Z - .6, 1, 1], [(m.Z + m.C) / 2, -1, 2], [m.arr + 1.2, 1, 2], [m.Z + .9, 0, 1]].entries()) { const [x, z] = c.avant(d), X = x + cos(c.th) * cote * 2.05, Z = z - sin(c.th) * cote * 2.05; if (Decor.obs.some(o => { const a = X - o.x, e = Z - o.z; return abs(a * o.c - e * o.s) < o.w + .3 && abs(a * o.s + e * o.c) < o.l + .3; })) continue; l.push({ x: X, z: Z, y: sol(X, Z), th: cote ? c.th - cote * PI / 2 : c.th + PI, l: 0, v: 1, ph: i * 2.3, c: i * 3 + 1, h: 1, m: 'ouvrier', geste: g, fixe: 1 }); }
    b.meca = { t: 0, s, fait, l }; b.z.gens.push(...l); Decor.gens.push(...l); Ui.dire('Les mécaniciens s’en occupent', 'bien');
  },
  travaille(b, dt) { const M = b.meca; M.t += dt; M.b = (M.b || 0) - dt; if (M.b <= 0) { M.b = .5 + (M.t * 7.3 % 1) * .7; floor(M.t * 3) % 3 ? Son.visse() : Son.choc(.25); } if (M.t < M.s) return; b.meca = null; this.renvoie(b, M.l); M.fait(); },
};
Object.assign(Batiment.prototype, {
  /* une copie : mêmes formes, mêmes matières ; seuls le nom et les gens lui appartiennent */
  copie() { const b = Object.create(Batiment.prototype); b.nom = this.nom; b.I = this.I; b.G = new THREE.Group(); b.K = this.K.clone(); b.G.add(b.K); b.dedans = []; b.gens = []; b.mat = { nom: [] }; for (const [i, o] of this.K.children.entries()) { if (this.dedans.includes(o)) b.dedans.push(b.K.children[i]); if (o === this.bras) b.bras = b.K.children[i]; if (o.isMesh && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); } if (this.gC) { b.gC = this.gC; b.toileC = this.toileC; b.quand = -9; } return b; },
  /* du monde au modèle */
  ici(x, z) { const a = x - this.G.position.x, b = z - this.G.position.z; return [a * this.c - b * this.s, -(a * this.s + b * this.c)]; },
});
