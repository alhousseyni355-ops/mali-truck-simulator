/* L'ouverture : l'écran de chargement, la création du chauffeur, puis le menu d'accueil. Pendant ce temps la 3D ne tourne pas. */
Object.assign(ICONES, {
  jouer: '<path d="M7 4.500v15l13-7.500z" fill="currentColor" stroke-linejoin="round"/>',
  garageA: '<g fill="currentColor" stroke="none"><path d="M12 2L1.500 7.500V21H4V10h16v11h2.500V7.500zM9.500 6.200h5v1.300h-5z" fill-rule="evenodd"/><path d="M8.300 12h7.400l1.500 3.200V20h-1.900v-1.300H8.700V20H6.800v-4.800zM9.200 13.200l-.8 2h7.200l-.8-2zM8 16.300h1.700v1.100H8zM14.300 16.300H16v1.100h-1.700z" fill-rule="evenodd"/></g>',
  carriere: '<path d="M8.200 3h2.600l-.3 3h3l-.3-3h2.600L21 21h-6.600l-.4-4h-4l-.4 4H3zM10.300 9l-.3 4h4l-.3-4z" fill="currentColor" stroke="none" fill-rule="evenodd"/>',
  contrats: '<rect x="4.500" y="4.500" width="15" height="17" rx="2"/><path d="M9 4.500V3h6v1.500V6H9zM7.800 10.500l1.200 1.200 2-2.300M7.800 16l1.200 1.200 2-2.300M13.500 11h3M13.500 16.500h3"/>',
  achatA: '<g fill="currentColor" stroke="none"><path d="M1.500 6h12.700v10.800H9.600a2.700 2.700 0 00-5.200 0H1.500zM15.200 8.800h3.900l3.400 4v4h-1.700a2.700 2.700 0 00-5.200 0h-.4zM16.600 10.200v2.700h4.100l-2.200-2.700z" fill-rule="evenodd"/><circle cx="7" cy="17.600" r="1.900"/><circle cx="18.200" cy="17.600" r="1.900"/></g>',
  coupe: '<g fill="currentColor" stroke="none"><path d="M6.500 3h11v6.500a5.500 5.500 0 01-11 0zM10.700 14.500h2.600V18h-2.600zM7.500 18h9v3h-9z"/></g><path d="M6.500 5H3.200c0 4 1.300 5.600 4 5.800M17.500 5h3.300c0 4-1.300 5.600-4 5.800" stroke-width="1.700"/>',
  quitter: '<path d="M13 3H5v18h8M10 12h11M17 7.500l4.500 4.500-4.500 4.500" stroke-width="2.800"/>', crayon: '<path d="M11 4H4v16h16v-7M9 15l1-4 8.500-8.500 3 3L13 14z" stroke-width="2"/>',
  billets: '<g stroke="none"><path d="M2 13.500l7-6 13 3.500-7 6.500z" fill="#5fae4a"/><path d="M2 13.500v3.300l13 4.200v-3.500zM22 11v3.300l-7 6.700v-3.500z" fill="#3c8433"/><path d="M8.300 9.400l3.500-3.100L15 7.200l-3.300 3z" fill="#4e9b3e"/><path d="M7.200 9.100l3.300-2.900 3 .8-7.200 6.700 0 4.500-3-1-.1-4z" fill="#f0dca0" opacity="0"/><path d="M8.600 15.600l7-6.400 2.500.7-7 6.500v3.600l-2.500-.8z" fill="#efe0a8"/><path d="M4.500 13.300l5-4.300M12.500 16.300l6.300-5.700" stroke="#dff0cf" stroke-width=".6"/></g>',
});
const Accueil = {
  /* tant que le chauffeur n'est pas créé, rien n'est écrit par-dessus une ancienne partie */
  creation: false, premier: false,
  /* actions des panneaux qui ont besoin du monde : on part d'abord en jeu */
  lance: new Set(['prendre', 'acheter', 'occasion', 'volant', 'versGarage', 'depanne', 'debloque', 'rapide', 'gpsVers', 'rejoint', 'acheterB', 'cadeau', 'confie']),
  init() {},
  /* l'écran principal : le garage, avec le camion au milieu */
  montre() { this.creation = false; const a = $('accueil'); a.className = 'menu'; a.hidden = true; $('hud').hidden = true; Jeu.etat = 'titre'; Jeu.enJeu = false; Ui.menu('accueil'); },
  async joue() { if (this.part) return; this.part = true; await Ui.voile('', async () => { Ui.cache(); Jeu.commence(); }); this.part = false; if (this.premier) { this.premier = false; if (!J.job) Jeu.premiere(); } },
  /* depuis le jeu : la partie est gardée, on revient au menu */
  async retour() { await Ui.voile('', async () => { if (Salle.cour) { Jeu.range(); Salle.ferme(); Jeu.phareL.visible = true; Object.assign(Jeu.perso, Jeu.seuil); Jeu.etat = 'pied'; } Sauve.vite(); this.silence(); this.montre(); }); },
  silence() { if (Son.c) { Son.moteur(600, 0, 0, 0, 0, false); Son.klaxon(false); Son.c.suspend(); } },
  async quitte() { if (Jeu.enJeu) await this.retour(); Sauve.vite(); this.silence(); Ui.cache(); $('accueil').hidden = false; $('accueil').className = 'charge fin'; $('a-etat').textContent = `À bientôt, ${J.nom} ! Ta partie est gardée, tu peux fermer le jeu.`; const b = $('a-revient'); b.hidden = false; b.onclick = () => { b.hidden = true; Son.touche(); this.montre(); }; },
  /* ---- Ton chauffeur ---- */
  cree() {
    Ui.cache(); this.creation = true; const a = $('accueil'); a.className = 'creer'; a.hidden = false; $('hud').hidden = true; Jeu.etat = 'titre'; Jeu.enJeu = false; let i = max(0, CHAUFFEURS.findIndex(c => J && c.m === J.m)), nom = CHAUFFEURS[i].nom, ent = 'Transports ' + nom;
    const P = $('a-creer'); P.innerHTML = `<div class="c-g"><h2>Choisis ton chauffeur</h2><p>Tu pourras changer plus tard dans ton profil.</p><label for="c-nom">Ton nom</label><input type="text" id="c-nom" maxlength="18" autocomplete="off" value="${esc(nom)}"><label for="c-ent">Nom de ton entreprise</label><input type="text" id="c-ent" maxlength="24" autocomplete="off" value="${esc(ent)}"><button class="ob jouer" id="c-ok"><i class="of"></i>${ic('jouer')}<span>COMMENCER</span></button></div><div class="perso">${CHAUFFEURS.map((c, k) => `<button data-t="${k}" class="${k === i ? 'on' : ''}" aria-label="Chauffeur ${k + 1}"><canvas width="150" height="190"></canvas></button>`).join('')}</div>`;
    Jeu.portraits([...P.querySelectorAll('canvas')]); const N = $('c-nom'), E = $('c-ent'); P.querySelector('.perso').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; Son.touche(); i = +b.dataset.t; for (const q of b.parentNode.children) q.classList.toggle('on', q === b); if (N.value.trim() === nom || !N.value.trim()) { const v = CHAUFFEURS[i].nom; if (E.value.trim() === ent || !E.value.trim()) E.value = ent = 'Transports ' + v; N.value = nom = v; } };
    N.oninput = () => { if (E.value === ent) E.value = ent = 'Transports ' + (N.value.trim() || CHAUFFEURS[i].nom); }; for (const q of [N, E]) q.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') q.blur(); };
    $('c-ok').onclick = async () => { Son.init && Son.init(); Son.touche(); document.activeElement?.blur?.(); const n = N.value.trim() || CHAUFFEURS[i].nom, e = E.value.trim() || 'Transports ' + n; await Ui.voile('Bienvenue, ' + n, async () => { const p = Partie.nouvelle(n, CHAUFFEURS[i].m, 'bamako'); p.nomE = e; await Jeu.installe(p); this.premier = true; this.montre(); Sauve.vite(); }); };
  },
};
