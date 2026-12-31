'use strict';
/* Les panneaux d'annonce, et les icônes des lieux, les mêmes sur le GPS, la grande carte et les panneaux. */
const LIEUX_T = {
  garage: { nom: 'Garage', c: '#0b4a9e', p: 'M21.500 6.800a5.500 5.500 0 01-7.300 6.600L7.400 20.200a2.300 2.300 0 01-3.300-3.300l6.800-6.800a5.500 5.500 0 016.600-7.300L14.300 6l.7 2.900 2.900.7z' },
  station: { nom: 'Station-service', c: '#1f8a4c', p: 'M4 21V4.500A1.500 1.500 0 015.500 3h7A1.500 1.500 0 0114 4.500V12h1.500A2.500 2.500 0 0118 14.500V17a1 1 0 002 0V9.800l-2.800-2.900 1.400-1.400L22 9v8a3 3 0 01-6 0v-2.500a.5.5 0 00-.5-.5H14v7zM6 5.500V10h6V5.500z' },
  pneus: { nom: 'Pneus', c: '#2b2f36', p: 'M12 2a10 10 0 100 20 10 10 0 000-20zm0 5.500a4.500 4.500 0 110 9 4.500 4.500 0 010-9zm0 2.700a1.800 1.800 0 100 3.600 1.800 1.800 0 000-3.600z' },
  lavage: { nom: 'Lavage', c: '#1684c4', p: 'M12 2.500c3.600 4.400 6.500 7.900 6.500 11.700a6.500 6.500 0 01-13 0C5.500 10.400 8.400 6.900 12 2.500zM8.600 14.300a3.600 3.600 0 003.400 3.800v-1.700a1.900 1.900 0 01-1.800-2.100z' },
  resto: { nom: 'Restaurant', c: '#d9571c', p: 'M5 2h1.500v6H8V2h1.500v6H11V2h1.500v7.500a3 3 0 01-2.300 2.900V22H7.300v-9.600A3 3 0 015 9.500zM18.800 2v20h-2.700v-7.500H14V8c0-3.500 2-6 4.800-6z' },
  marche: { nom: 'Marché', c: '#b0572a', p: 'M3 9l3.200-6h2L6 9h12l-2.200-6h2L21 9v2h-1l-1.500 9.500h-13L4 11H3zM8.500 12.500v5.500h1.600v-5.500zm5.400 0v5.500h1.600v-5.500z' },
  depot: { nom: 'Entreprise', c: '#5a5f66', p: 'M2 21V9l10-6 10 6v12h-4v-9H6v9zM8 14h8v2H8zm0 3.500h8V21H8z' },
  avion: { nom: 'Aéroport', c: '#1c6fb4', p: 'M21.500 15.500v-2L13.500 8.500V3.500a1.500 1.500 0 00-3 0v5l-8 5v2l8-2.500V18.500l-2 1.500V21.500l3.500-1 3.500 1V20l-2-1.500V13z' },
  camp: { nom: 'Camp militaire', c: '#55632f', p: 'M12 2l2.600 6.300 6.900.500-5.300 4.400 1.700 6.700L12 16.300 6.100 19.900l1.700-6.700L2.500 8.800l6.900-.500z' },
  controle: { nom: 'Douane', c: '#1f7a3d', p: 'M12 2l8.500 3v6c0 5.200-3.600 9.300-8.500 11-4.900-1.700-8.500-5.800-8.500-11V5zM10.900 15.500l5.800-5.800-1.500-1.500-4.300 4.300-1.900-1.900-1.500 1.500z' },
  zoo: { nom: 'Zoo', c: '#3a8a4a', p: 'M12 11.500c3 0 6 3.200 6 6 0 2.200-1.600 3.200-3.300 3.200-1.200 0-1.700-.5-2.700-.5s-1.500.5-2.700.5C7.600 20.700 6 19.700 6 17.500c0-2.800 3-6 6-6zM4.500 8.500a2 2.600 0 100 5.200 2 2.600 0 000-5.200zM19.500 8.500a2 2.600 0 100 5.200 2 2.600 0 000-5.200zM9 3.300a2 2.800 0 100 5.600 2 2.800 0 000-5.600zM15 3.300a2 2.800 0 100 5.600 2 2.800 0 000-5.600z' },
  foret: { nom: 'Forêt', c: '#2f5d2a', p: 'M12 1.500l5.500 7H15l4 5.500h-3l4.500 5H13.300V22.500h-2.600V19H3.500L8 14H5l4-5.500H6.500z' },
  entrepot: { nom: 'Entrepôt', c: '#24405e', p: 'M2 21V8.500L12 3l10 5.500V21h-3V11H5v10zM7 13h4.500v3.500H7zm5.500 0H17v3.500h-4.500zM7 17.500h4.500V21H7zm5.500 0H17V21h-4.500z' },
  gare: { nom: 'Autogare', c: '#b0641c', p: 'M5 3h14a2 2 0 012 2v12a2 2 0 01-1.500 1.900V21h-3v-2h-9v2h-3v-2.100A2 2 0 013 17V5a2 2 0 012-2zM5.500 6v5.500h13V6zM7 13.800a1.400 1.400 0 100 2.800 1.400 1.400 0 000-2.800zm10 0a1.400 1.400 0 100 2.800 1.400 1.400 0 000-2.800z' },
  pesage: { nom: 'Poste de pesage', c: '#4a4f9c', p: 'M12 2a2.500 2.500 0 012.400 3.200H19L22.500 14a3.800 3.800 0 01-7 0l2.300-6H13.200V19H18v2H6v-2h4.800V8H6.200l2.300 6a3.800 3.800 0 01-7 0L5 5.200h4.600A2.500 2.500 0 0112 2zM17.700 14h2.700L19 10.400zM3.600 14h2.700L5 10.400z' },
  monument: { nom: 'Monument', c: '#8a5a1c', p: 'M12 2l2 3v3l1.500 1.500V17H18v2.500h2V22H4v-2.500h2V17h2.500V9.500L10 8V5z' },
  siege: { nom: 'Mes bureaux', c: '#0f7a46', p: 'M3 21.500V5.500L13 2.500v7h8v12h-7.500V18H11v3.500zM5.500 8v2h2V8zm3.500 0v2h2V8zM5.500 12v2h2v-2zm3.500 0v2h2v-2zM5.500 16v2h2v-2zM15 12v2h1.700v-2zm2.800 0v2h1.700v-2zM15 16v2h1.700v-2zm2.800 0v2h1.700v-2z' },
  douane: { nom: 'Péage', c: '#7c1220', p: 'M3 21V6h4v4.400l13.500-4.200.8 2.500L7 13.200V21z' },
};
for (const k in LIEUX_T) LIEUX_T[k].v = new Path2D(LIEUX_T[k].p);
/* une icône : carré arrondi de couleur, dessin blanc */
/* l'icône d'un dépôt dépend de l'entreprise : avion pour l'aéroport, patte pour le zoo… */
const genreLieu = l => l.type === 'depot' ? { douane: 'controle' }[l.soc] || (l.soc in LIEUX_T && l.soc !== 'depot' ? l.soc : 'depot') : l.modele === 'hotel' ? 'hotel' : l.type;
function picto(g, type, x, y, r, fond) { const T = LIEUX_T[type]; if (!T) return; g.save(); g.translate(x, y); g.fillStyle = fond || T.c; g.strokeStyle = '#fff'; g.lineWidth = r * .2; g.beginPath(); if (g.roundRect) g.roundRect(-r, -r, 2 * r, 2 * r, r * .5); else g.rect(-r, -r, 2 * r, 2 * r); g.fill(); g.stroke(); const k = r * 1.42 / 24; g.scale(k, k); g.translate(-12, -12); g.fillStyle = '#fff'; g.fill(T.v, 'evenodd'); g.restore(); }
const teinteLieu = l => l.soc ? hex6(SOCIETES[l.soc].c) : null;

/* un lieu se construit en plusieurs images, pour que la route reste fluide */
const etale = function* (g) { if (g && g.next) yield* g; };
const petitLieu = f => function* (z, L, y, r) { if (L) { yield* etale(f.call(this, z, L, y, r)); return; } const q = z, z1 = this.zone(); yield* etale(f.call(this, z1, q, q.h, hasard(floor(q.x) * 3 + 7))); for (const s of [1, -1]) this.annonce(z1, q, s); yield; yield* this.televerse(); this.fin(z1, z1.F); return z1; };
Object.assign(Decor, {
  /* panneau bleu, deux cents mètres avant */
  annonce(z, q, sens) {
    const e = q.e, s = q.s - sens * 190; if (s < 20 || s > e.L - 20) return; const p = surRoute(e, s), l = 9.4, x = p.x - cos(p.th) * l * sens, w = p.z + sin(p.th) * l * sens, y = hauteur(x, w), th = p.th + (sens > 0 ? PI : 0); this.pan_ ||= {};
    const T = genreLieu(q), M = this.pan_[T] ||= panneauTexte(256, 340, (g, W, H) => { g.fillStyle = '#0d53b0'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeRect(9, 9, W - 18, H - 18); g.fillStyle = '#fff'; g.fillRect(38, 34, 180, 190); g.save(); g.translate(56, 57); g.scale(6, 6); g.fillStyle = q.type === 'station' ? '#111' : LIEUX_T[T].c; g.fill(LIEUX_T[T].v, 'evenodd'); g.restore(); ecrire(g, '200 m', W / 2, 282, 70, '#fff', W - 40, 'center', 900); });
    for (const d of [-.45, .45]) z.F.add('uni', rond(.045, 2.9, 7), { p: [x + cos(th) * d, y + 1.45, w - sin(th) * d], c: 0x8d9296 }); z.F.add('uni', boite(1.5, 2, .05), { p: [x, y + 2.75, w], r: [0, th, 0], c: 0x9aa0a4 }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 1.92), M); m.position.set(x + sin(th) * .04, y + 2.75, w + cos(th) * .04); m.rotation.y = th; z.g.add(m);
  },
});

/* ---- Le camion se salit en roulant, la station de lavage le rend propre ---- */
const Proprete = {
  de: K => K.crasse ?? (vieux(K) ? .45 : 0), montre() { const m = Jeu.m, K = Partie.camion; if (m && m.sale && K) m.sale.value = max(vieux(K) ? m.S.sale : .24, .2) * .55 * this.de(K) / .45 + max(0, this.de(K) - .45) * .55; },
  roule(K, m, dur) { K.crasse = min(1, this.de(K) + m / 9e4 * (dur ? 1 : 4)); if ((this.n = (this.n || 0) + 1) % 40 === 0) this.montre(); },
};
