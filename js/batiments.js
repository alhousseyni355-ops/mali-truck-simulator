'use strict';
/* Les grands bâtiments faits dans Blender : sièges, garages, bureaux des clients.
   La lumière des lampes et celle du ciel y sont déjà calculées, coin par coin : le téléphone n'a rien à calculer.
   Repère d'un modèle : x à droite vu de la rue, y vers le fond, z en haut, en mètres. */
const lumBat = { cielC: { value: new THREE.Color() }, lampeC: { value: new THREE.Color() }, enseigne: { value: 0 }, soleilD: { value: 1 }, vent: { value: 0 } };
/* les immeubles des villes ont leur propre planche d'images */ const VILC = /^(banque|mairie|clinique|halle)$/;
const Bati = {
  base: 'modeles/bati/', T: {}, M: {}, L: {}, env: { d: null, o: null }, SL: 1.5, SJ: 1.6,
  image(n, { srgb = true, rep = false, ani = 4 } = {}) {
    return this.T[n] ||= new THREE.TextureLoader().loadAsync(this.base + n + '.webp').then(t => { t.flipY = true; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ani; return this.T[n].im = t; }).catch(e => { delete this.T[n]; throw e; });
  },
  /* les images communes à tous les bâtiments */
  communes() {
    const r = { rep: true }, b = { rep: true, srgb: false }; return this.pC ||= Promise.all([this.image('ens_s', { ani: 8 }), this.image('dec_s'), this.image('sol', r), this.image('sol_r', b), this.image('mur', r), this.image('tole', r), this.image('tole_n', b), this.image('car', r), this.image('bois', r), this.image('carte', { ani: 8 }), this.image('met', { ani: 8 })]).catch(e => { this.pC = null; throw e; });
  },
  /* une matière éclairée par la lumière calculée. o.k : brillance et métal rangés dans les sommets */
  eclaire(m, o) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, lumBat, o.lm ? { tLum: { value: o.lm } } : {});
      s.vertexShader = `attribute vec4 lumi; varying vec2 vLu; ${o.lm ? 'attribute vec2 uvL; varying vec2 vUL;' : ''} ${o.k ? 'attribute float kk; varying vec3 vRM; const float RU[8] = float[8](.85, .45, .24, .42, .80, .42, .5, .20); const float ME[8] = float[8](0., 0., 0., .55, 0., 0., 0., .9);' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvLu = lumi.xy; ${o.lm ? 'vUL = uvL;' : ''} ${o.k ? 'int kq = int(kk * 255. + .5); vRM = vec3(RU[kq], ME[kq], kq == 6 ? 1. : 0.);' : ''}`);
      let f = `varying vec2 vLu; uniform vec3 cielC, lampeC; uniform float enseigne, soleilD; ${o.lm ? 'varying vec2 vUL; uniform sampler2D tLum;' : ''} ${o.k ? 'varying vec3 vRM;' : ''}\n` + s.fragmentShader;
      if (o.k) f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;');
      if (o.feuille) f = f.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
      f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec2 lu = ${o.lm ? 'texture2D(tLum, vUL).rg' : 'vLu'}; lu *= lu * vec2(${this.SL.toFixed(1)}, ${this.SJ.toFixed(1)}); vec3 lumT = cielC * lu.y + lampeC * lu.x;
        reflectedLight.indirectDiffuse = material.diffuseColor * lumT ${o.feuille ? '* (.72 + .28 * normal.y)' : ''}; ${o.ded ? 'reflectedLight.directDiffuse *= soleilD; reflectedLight.directSpecular *= soleilD;' : ''}
        reflectedLight.indirectSpecular *= ${o.ded ? 'clamp(dot(lumT, vec3(.8)) + .12, 0., 1.)' : 'clamp(lu.y * 1.1, 0., 1.) * clamp(dot(cielC, vec3(.5)), .02, 1.)'};`);
      if (o.k) f = f.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vRM.z * vec3(2.6, 2.5, 2.3);');
      if (o.ens) f = f.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * enseigne;');
      s.fragmentShader = f;
    }; m.customProgramCacheKey = () => 'bati' + JSON.stringify({ ...o, lm: !!o.lm }); return m;
  },
  matiere(n, ded, lm) {
    const k = n + (ded ? 'D' : '') + (lm ? lm.uuid : ''); if (this.M[k]) return this.M[k]; const t = q => this.T[q].im, S = o => new THREE.MeshStandardMaterial({ vertexColors: true, envMap: ded ? this.env.d : this.env.o, ...o }); let m;
    if (n === 'verre') m = new THREE.MeshStandardMaterial({ color: 0x9fb6c4, roughness: .04, metalness: 0, transparent: true, opacity: .16, envMap: this.env.o, envMapIntensity: 1.4, depthWrite: false, side: THREE.DoubleSide });
    else if (n === 'uni') m = this.eclaire(S({}), { k: 1, ded });
    else if (n === 'trait') m = this.eclaire(S({ roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { ded });
    else if (n === 'ens' || n === 'ensg') m = this.eclaire(S({ map: t(n === 'ens' ? 'ens_s' : 'ens_g'), roughness: .5 }), { ded, ens: !ded });
    else if (n === 'met') m = this.eclaire(S({ map: t('met'), roughness: .5 }), { ded, ens: !ded });
    else if (n === 'srv' || n === 'vil') m = this.eclaire(S({ map: t(n), roughness: .5 }), { ded, ens: !ded });
    else if (n === 'carte') m = new THREE.MeshBasicMaterial({ map: t('carte'), color: 0xd6d6d6 });
    else if (n === 'dec') m = this.eclaire(S({ map: t('dec_s'), color: 0xc4cda6, roughness: .85, alphaTest: .42, side: THREE.DoubleSide, envMapIntensity: .4 }), { ded, feuille: 1 });
    else if (n === 'sol') m = this.eclaire(S({ map: t('sol'), roughnessMap: t('sol_r'), roughness: 1.25, envMapIntensity: .28 }), { ded, lm });
    else if (n === 'car') m = this.eclaire(S({ map: t('car'), roughness: .3, envMapIntensity: .8 }), { ded, lm });
    else if (n === 'bois') m = this.eclaire(S({ map: t('bois'), roughness: .42, envMapIntensity: .7 }), { ded, lm });
    else if (n === 'mur') m = this.eclaire(S({ map: t('mur'), roughness: .85, envMapIntensity: .5 }), { ded, lm });
    else m = this.eclaire(S({ map: t('tole'), normalMap: t('tole_n'), roughness: ded ? .7 : .5, metalness: ded ? 0 : .15, envMapIntensity: ded ? .5 : .8 }), { ded, lm });
    m.userData.q = n; m.userData.ded = ded; return this.M[k] = m;
  },
  /* ce que les matières reflètent, dedans et dehors */
  reflets(d, o, n = 1) { this.env.d = d; this.env.o = o; for (const k in this.M) { const m = this.M[k]; if (!m.isMeshStandardMaterial) continue; const e = m.userData.q === 'verre' ? o : m.userData.ded ? d : o; if (!m.envMap !== !e) m.needsUpdate = true; m.envMap = e; if (m.userData.q === 'verre') m.envMapIntensity = n; } },
  /* un bâtiment entier ; le même n'est chargé qu'une fois */
  charge(nom, recu) {
    return this.L[nom] ||= Promise.all([this.communes(), nom.startsWith('garage') ? this.image('ens_g', { ani: 8 }) : /^(station|pneus|hotel|resto|peage)/.test(nom) ? this.image('srv', { ani: 8 }) : VILC.test(nom) && this.image('vil', { ani: 8 }), recu ? recu(this.base + nom + '.glb') : fetch(this.base + nom + '.glb').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }), this.image(nom + '_lum', { srgb: false })]).then(([, , b, lm]) => new Promise((ok, no) => (Ch.g = Ch.g || new ChargeurGLB()).parse(b, '', g => ok(new Batiment(nom, g.scene, lm)), no))).catch(e => { delete this.L[nom]; throw e; });
  },
  /* la carte du mur : même dessin que dans Blender, les camions s'y placent avec leurs vraies positions */
  proj() {
    if (this.pj) return this.pj; let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (const r of REGIONS) for (const q of r.P || []) { a = min(a, q[0]); b = min(b, q[1]); c = max(c, q[0]); e = max(e, q[1]); } for (const v of VILLES) { a = min(a, v.x); b = min(b, v.z); c = max(c, v.x); e = max(e, v.z); } const W = 1400, H = 900, m = 26, k = min((W - 2 * m) / (c - a), (H - 2 * m) / (e - b)), ox = W - m - (c - a) * k + 20, oy = (H - (e - b) * k) / 2; return this.pj = { x: x => (ox + (x - a) * k) / W, y: z => (oy + (z - b) * k) / H };
  },
};
/* une forme qui se dessine avec x à droite et z en haut, posée au point p et tournée de rz */
const poseMur = (m, p, rz) => { m.position.set(...p); m.rotation.set(PI / 2, 0, rz, 'ZXY'); return m; };
class Batiment {
  constructor(nom, src, lm) {
    this.nom = nom; const I = this.I = { ...src.userData }, G = this.G = new THREE.Group(), K = this.K = new THREE.Group(); K.rotation.x = -PI / 2; G.add(K); this.dedans = []; this.gens = [];
    for (const o of [...src.children]) {
      if (!o.isMesh) continue; const [gr, q0] = o.name.split('~'), q = q0 === 'ens' && nom.startsWith('garage') ? 'ensg' : q0 === 'srv' && VILC.test(nom) ? 'vil' : q0, w = o.geometry, a = w.attributes, n = a.position.count, C = new Uint16Array(n * 4), A = a.color.array, is = a.color.itemSize, ded = gr.startsWith('ded');
      for (let i = 0; i < n; i++) { for (let t = 0; t < 3; t++) { const v = A[i * is + t] / 255; C[i * 4 + t] = 65535 * (v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92); } C[i * 4 + 3] = A[i * is + 3] * 257; }
      const B = new THREE.InterleavedBuffer(C, 4), y = a._lum; w.deleteAttribute('color'); w.deleteAttribute('_lum'); w.setAttribute('color', new THREE.InterleavedBufferAttribute(B, 3, 0, true)); w.setAttribute('kk', new THREE.InterleavedBufferAttribute(B, 1, 3, true)); w.setAttribute('lumi', y); if (a.uv1) { w.setAttribute('uvL', a.uv1); w.deleteAttribute('uv1'); }
      w.boundingBox = null; w.boundingSphere = new THREE.Sphere(V3(0, 0, 0), 1.75); const m = new THREE.Mesh(w, Bati.matiere(q, ded, a.uvL ? lm : null)); m.position.copy(o.position); m.scale.copy(o.scale); m.castShadow = !/verre|trait|carte/.test(q) && !(ded && /ens|met|car|bois/.test(q)); m.receiveShadow = q !== 'carte'; m.name = o.name;
      if (ded) this.dedans.push(m); if (gr === 'brasb' && I.points.barriere) { const [x, yy, z] = I.points.barriere; this.bras ||= (() => { const g = new THREE.Group(); g.position.set(x, yy, z); K.add(g); return g; })(); m.position.sub(this.bras.position); this.bras.add(m); } else K.add(m);
    }
    this.mat = { nom: [] }; if (I.points.drapeau) this.drapeau(...I.points.drapeau); if ((I.cartes || []).length) this.carte();
  }
  P(x, y, z = 0) { return this.K.localToWorld(V3(x, y, z)); }
  /* le nom de l'entreprise du joueur, sur les enseignes */
  nomme(txt) {
    for (const m of this.mat.nom) { m.removeFromParent(); m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); } this.mat.nom = []; txt = (txt || '').trim().toUpperCase(); if (!txt) return;
    for (const q of this.I.noms || []) {
      const H = 160, W = min(2048, round(H * q.w / q.h)), t = toile(W, H, g => { let s = H * .98; const f = () => g.font = `italic 700 ${s}px "Barlow Semi Condensed","Avenir Next Condensed",system-ui,sans-serif`; f(); const l = g.measureText(txt).width; if (l > W * .97) { s *= W * .97 / l; f(); } g.textAlign = q.al === 'l' ? 'left' : 'center'; g.textBaseline = 'middle'; g.fillStyle = q.c; g.fillText(txt, q.al === 'l' ? W * .01 : W / 2, H * .54); }, { ani: 8 });
      const m = poseMur(new THREE.Mesh(new THREE.PlaneGeometry(q.w, q.h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: 0xf0f0f0 })), q.p, q.rz); m.translateZ(.012); m.renderOrder = 1; this.K.add(m); this.mat.nom.push(m);
    }
  }
  drapeau(x, y, z, w) {
    const h = w * 2 / 3, g = new THREE.PlaneGeometry(w, h, 18, 8).toNonIndexed(), P = g.attributes.position, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i += 3) { const c = teinte(DRAPEAU[min(2, floor(((P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3 / w + .5) * 3))]); for (let k = 0; k < 3; k++) C.set(c, (i + k) * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.translate(w / 2 + .06, -h / 2, 0);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.onBeforeCompile = s => { s.uniforms.vent = lumBat.vent; s.vertexShader = 'uniform float vent;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `float vx = position.x / ${w.toFixed(2)}, vf = vx * 7. - vent * 5. + position.y * .5, va = .11 * ${w.toFixed(2)} * vx; vec3 objectNormal = normalize(vec3(-cos(vf) * va * 7. / ${w.toFixed(2)}, 0., 1.));`).replace('#include <begin_vertex>', 'vec3 transformed = position + vec3(0., -vx * vx * .12, sin(vf) * va);'); }; mat.customProgramCacheKey = () => 'drapeau' + w; const m = poseMur(new THREE.Mesh(g, mat), [x, y, z], 0); m.castShadow = true; m.frustumCulled = false; this.K.add(m);
  }
  /* la grande carte : trajets = [{ n : nom, de, a, x, z, c }] ; la liste s'écrit à gauche, les points bougent */
  carte() {
    const c = document.createElement('canvas'); c.width = 1050; c.height = 675; const t = this.toileC = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.gC = c.getContext('2d'); this.quand = -9; for (const q of this.I.cartes || []) { const m = poseMur(new THREE.Mesh(new THREE.PlaneGeometry(q.w, q.h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })), q.p, q.rz); m.translateZ(.014); m.renderOrder = 1; this.K.add(m); }
  }
  dessineCarte(L) {
    const g = this.gC, W = 1050, H = 675, p = Bati.proj(), F = '"Barlow Semi Condensed","Avenir Next Condensed",system-ui,sans-serif'; g.clearRect(0, 0, W, H); g.fillStyle = '#0a1322e6'; g.fillRect(16, 16, 372, 84 + max(1, L.length) * 58); g.fillStyle = '#f7b81b'; g.fillRect(16, 16, 372, 6); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `700 31px ${F}`; g.fillText('CAMIONS EN ROUTE', 34, 55);
    if (!L.length) { g.font = `500 25px ${F}`; g.fillStyle = '#c4cede'; g.fillText('Aucun camion en route', 34, 112); } L.forEach((q, i) => { const y = 112 + i * 58; g.fillStyle = q.c; g.beginPath(); g.arc(46, y, 9, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.font = `700 25px ${F}`; g.fillText(q.n, 68, y - 11, 300); g.fillStyle = '#c4cede'; g.font = `500 21px ${F}`; g.fillText(q.d, 68, y + 14, 300); const x = p.x(q.x) * W, z = p.y(q.z) * H; g.fillStyle = '#0a1322'; g.beginPath(); g.arc(x, z, 13, 0, TAU); g.fill(); g.fillStyle = q.c; g.beginPath(); g.arc(x, z, 9.5, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke(); }); this.toileC.needsUpdate = true;
  }
  /* ---- marcher : hauteur du sol sous les pieds, escaliers compris, et ce qui arrête ---- */
  sol(x, y, z) {
    let b = z < .6 ? 0 : null; for (const s of this.I.sols) if (x >= s[0] && x <= s[1] && y >= s[2] && y <= s[3] && !(s.length > 5 && x > s[5] && x < s[6] && y > s[7] && y < s[8]) && abs(s[4] - z) < .46 && (b === null || s[4] > b)) b = s[4];
    for (const a of this.I.rampes) if (x >= a[0] && x <= a[1] && y >= a[2] && y <= a[3]) { const h = a[4] + (a[5] - a[4]) * (a[6] === 'y' ? (y - a[2]) / (a[3] - a[2]) : (x - a[0]) / (a[1] - a[0])); if (abs(h - z) < .46 && (b === null || h > b || abs(h - z) < abs(b - z))) b = h; } return b;
  }
  libre(x, y, z, r = .24) { for (const o of this.I.murs) if (o[4] < z + 1.7 && o[5] > z + .36 && x > o[0] - r && x < o[1] + r && y > o[2] - r && y < o[3] + r) return false; return true; }
  /* un pas de (dx, dy) depuis p = [x, y, z] ; glisse le long des murs */
  pas(p, dx, dy, r = .24) { const va = (x, y) => { const s = this.sol(x, y, p[2]); if (s === null || !this.libre(x, y, s, r)) return false; p[0] = x; p[1] = y; p[2] = s; return true; }; const n = max(1, Math.ceil(hypot(dx, dy) / .12)); let ok = false; for (let i = 0; i < n; i++) { const a = dx / n, b = dy / n; if (va(p[0] + a, p[1] + b)) { ok = true; continue; } if (a && va(p[0] + a, p[1])) ok = true; else if (b && va(p[0], p[1] + b)) ok = true; else break; } return ok; }
  /* ---- le personnel : assis à son poste, ou qui marche dans les couloirs. qui(role) dit si le poste est pris ---- */
  equipe(qui = () => true) {
    const TY = { secretaire: 'tailleur', secretaire2: 'pagne', comptable: 'kaftan', rh: 'voile', controle: 'casquette', controle2: 'afro', gardien: 'police' }, ry = this.G.rotation.y; let n = 0; this.gens = [];
    for (const g of this.I.gens || []) { const v = qui(g.r); if (!v) continue; const p = this.P(...g.p); this.gens.push({ x: p.x, y: p.y, z: p.z, th: g.th + ry, l: 0, v: 1, ph: 1.7 * ++n, c: 3 * n, h: g.r === 'gardien' ? 1 : .97, m: typeof v === 'string' ? v : g.m || TY[g.r] || 'denim', bureau: g.assis, fixe: 1, ded: g.r === 'gardien' ? 0 : 1 }); }
    for (const c of this.I.chemins || []) { if (!qui('marcheur')) continue; const C = c.c.map(q => [...q]), D = [0]; for (let i = 1; i < C.length; i++) D.push(D[i - 1] + hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1])); this.gens.push({ x: 0, y: 0, z: 0, th: 0, l: 0, v: c.v, ph: 2.3 * ++n, c: 5 * n, h: 1, m: c.m, fixe: 1, ded: 1, route: { C, D, L: D[D.length - 1], u: 0, s: 1, pause: n * 1.7 } }); } return this.gens;
  }
  /* dt : secondes ; oeil : où est la caméra (repère du monde) */
  anime(dt, t, oeil, trajets) {
    lumBat.vent.value = t; const ry = this.G.rotation.y;
    for (const p of this.gens) {
      const r = p.route; if (!r) continue; if (r.pause > 0) { r.pause -= dt; p.marche = undefined; } else { r.u += r.s * p.v * dt; p.marche = (p.marche ?? r.u) + p.v * dt; if (r.u >= r.L || r.u <= 0) { r.u = serre(r.u, 0, r.L); r.s = -r.s; r.pause = 3 + (p.c * 7 % 5); } }
      let i = 1; while (i < r.D.length - 1 && r.u > r.D[i]) i++; const a = r.C[i - 1], b = r.C[i], k = serre((r.u - r.D[i - 1]) / max(.01, r.D[i] - r.D[i - 1]), 0, 1), x = mele(a[0], b[0], k), y = mele(a[1], b[1], k), z = mele(a[2], b[2], k), q = this.P(x, y, z); p.x = q.x; p.y = q.y; p.z = q.z; p.ded = z > .05 ? 1 : 0; const dx = (b[0] - a[0]) * r.s, dy = (b[1] - a[1]) * r.s, th = Math.atan2(dx, -dy) + ry; if (r.pause <= 0) p.th += tourne(th - p.th) * min(1, dt * 7);
    }
    if (this.bras && oeil) { const p = this.I.points.barriere, q = this.P(p[0] - 5, p[1], 1), o = hypot(oeil.x - q.x, oeil.z - q.z) < 14 ? 1 : 0; this.leve = (this.leve || 0) + serre(o - (this.leve || 0), -dt * .7, dt * .7); this.bras.rotation.y = lisse(0, 1, this.leve) * 1.36; }
    if (this.gC && trajets && t - this.quand > .7) { this.quand = t; if (!oeil || this.I.cartes.some(c => this.P(...c.p).distanceTo(oeil) < 22)) this.dessineCarte(trajets()); }
  }
}
