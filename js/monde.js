'use strict';
/* La carte : le vrai Mali (js/mali.js), raccourci sur les nationales, 4 fois seulement en ville. Le relief est calculé avec des graines fixes. */
const PI = Math.PI, TAU = PI * 2;
const { sin, cos, abs, min, max, floor, sqrt, hypot, atan2, asin, sign, round } = Math;
const serre = (v, a, b) => v < a ? a : v > b ? b : v;
const mele = (a, b, t) => a + (b - a) * t;
const lisse = (a, b, v) => { const t = serre((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const tourne = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };   // ramène un angle entre -PI et PI
function hasard(g) { g |= 0; return () => { g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const des = (x, z) => { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const bruit = (x, z) => {
  const i = floor(x), j = floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return mele(mele(des(i, j), des(i + 1, j), u), mele(des(i, j + 1), des(i + 1, j + 1), u), v);
};

const KM = .026, KMV = .006;   // kilomètres affichés pour un mètre de jeu : grand-route, ville
const PAS = 6;
/* Une direction th vaut (sin th, cos th) sur (x, z). L'est est x+, le sud est z+. La gauche du camion est (cos th, -sin th). */
const octets = t => { const b = atob(t), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o.buffer; };
const VILLES = MALI.villes.map(([id, nom, x, z, r, t], i) => ({ i, id, nom, pays: 'Mali', x, z, r, t, h: 0, soc: [], lieux: [], noeuds: [] }));
const ville = id => VILLES.find(v => v.id === id);
const DRAPEAU = [0x14b53a, 0xfcd116, 0xce1126];
const TYPES_N = ['croix', 'rond', 'bout', 'porte'];
/* Retouches à la carte : la sirène à la porte de Koulikoro, l'obélisque au milieu de l'avenue Cheick Zayed. Un carrefour devient un rond-point. */
const RONDS_NEUFS = [];
{
  const M = MALI, A = M.aretes, N = M.noeuds, rond = (i, nom, k) => { N[i][2] = 1; N[i].length = 4; for (const e of A) { if (e[0] === i) e[6] = 270; if (e[1] === i) e[7] = 270; } RONDS_NEUFS.push(i); M.ronds.push([i, nom, k]); };
  /* coupe une rue en deux à son point m : la suite devient une nouvelle rue, rangée à la fin */
  const coupe = (i, m) => { const D = new Int16Array(octets(M.pts)), e = A[i], n = e[8]; let o = 0; for (let j = 0; j < i; j++) o += A[j][8] * 2; let x = N[e[0]][0], z = N[e[0]][1]; for (let j = 0; j < m; j++) { x += D[o + j * 2] / 10; z += D[o + j * 2 + 1] / 10; } const a = o + m * 2, b = o + n * 2, R = new Int16Array(D.length); R.set(D.subarray(0, a)); R.set(D.subarray(b), a); R.set(D.subarray(a, b), D.length - (b - a)); M.D = R; const k = N.length, q = [...e]; N.push([x, z, 0, e[4]]); q[0] = k; q[8] = n - m; q[10] = []; q[11] = []; e[1] = k; e[8] = m; A.push(q); return k; };
  M.ronds.push([1, 'Place Kwame N’Krumah', 'nkrumah']); rond(185, 'Rond-point de la Sirène Faaro', 'sirene'); N[185].entree = 1; rond(coupe(17, 32), 'Place de l’Obélisque', 'obelisque');
}
const NOEUDS = MALI.noeuds.map(([x, z, t, v, poly], i) => { const n = { i, x: x / 10, z: z / 10, type: TYPES_N[t], ville: VILLES[v] || null, h: 0, bras: [], poly: null, R: 0, entree: !!MALI.noeuds[i].entree }; if (poly && n.type !== 'porte') { n.poly = []; for (let k = 0; k < poly.length; k += 2) { n.poly.push([poly[k] / 10, poly[k + 1] / 10]); n.R = max(n.R, hypot(poly[k], poly[k + 1]) / 10); } } if (n.type === 'rond') n.R = 31; if (n.type === 'bout') n.R = 25; if (n.ville) n.ville.noeuds.push(n); return n; });
/* une grille lue en douceur : climat, collines */
const grille = ([x, z, n, m, pas, d]) => ({ x, z, n, m, pas, D: new Uint8Array(octets(d)) });
const lit = (g, x, z) => { const u = serre((x - g.x) / g.pas, 0, g.n - 1.001), v = serre((z - g.z) / g.pas, 0, g.m - 1.001), i = floor(u), j = floor(v), a = u - i, b = v - j, o = j * g.n + i, D = g.D; return (D[o] * (1 - a) + D[o + 1] * a) * (1 - b) + (D[o + g.n] * (1 - a) + D[o + g.n + 1] * a) * b; };
const CLIMAT = grille(MALI.climat), latitude = (x, z) => 10 + lit(CLIMAT, x, z) / 16;
/* sécheresse : 0,1 dans le sud vert de Sikasso, 0,4 à Bamako, 0,8 à Mopti, 1 à partir de Gao ; dunes : 0 avant Douentza, 1 au Sahara */
const sec_ = (x, z) => serre((latitude(x, z) - 10.7) / 4.9, .08, 1), sable_ = (x, z) => lisse(15.4, 17.4, latitude(x, z));
/* ---- Les 20 régions ---- */
const contour = ([x, z, d], k = 1) => { const D = new Int16Array(octets(d)), P = [[x / k, z / k]]; for (let i = 0; i < D.length; i += 2) { const q = P[P.length - 1]; P.push([q[0] + D[i] / k, q[1] + D[i + 1] / k]); } return P; };
const dansPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const REGIONS = MALI.regions.map(([nom, x, z, d], i) => { const P = contour([x, z, d]); let a = 1e9, b = 1e9, c = -1e9, e = -1e9, A = 0, X = 0, Z = 0; P.forEach(([x, z], k) => { a = min(a, x); b = min(b, z); c = max(c, x); e = max(e, z); const q = P[(k + 1) % P.length], w = x * q[1] - q[0] * z; A += w; X += (x + q[0]) * w; Z += (z + q[1]) * w; }); return { i, nom, P, a, b, c, d: e, x: X / (3 * A), z: Z / (3 * A) }; });
const regCases = new Map(), regionDe = (x, z) => { const k = (floor(x / 300) + 2048) * 4096 + floor(z / 300) + 2048; let r = regCases.get(k); if (r === undefined) { const X = (floor(x / 300) + .5) * 300, Z = (floor(z / 300) + .5) * 300; let m = 1e18; r = null; for (const q of REGIONS) if (X > q.a && X < q.c && Z > q.b && Z < q.d && dansPoly(q.P, X, Z)) r = q; if (!r) for (const q of REGIONS) { const d = min(...q.P.map(p => (p[0] - X) ** 2 + (p[1] - Z) ** 2)); if (d < m) { m = d; r = q; } } regCases.set(k, r); } return r; };

/* ---- Le fleuve : distance signée à la rive (plus sur la terre, moins dans l'eau), sur une grille de 16 m autour de l'eau ---- */
const EAUX = MALI.eau.map(p => p.map(([x, z, d]) => { const D = new Int16Array(octets(d)), P = [[x / 2, z / 2]]; for (let i = 0; i < D.length; i += 2) { const q = P[P.length - 1]; P.push([q[0] + D[i] / 2, q[1] + D[i + 1] / 2]); } return P; }));
const RIVES = (() => {
  const C = new Map(), T = 256, B = EAUX.map(p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of p[0]) { a = min(a, x); b = min(b, z); c = max(c, x); d = max(d, z); } return { a, b, c, d, p }; }), k = (i, j) => (i + 2048) * 4096 + j + 2048;
  /* chaque bout de rive est rangé dans son carreau de 256 m */
  for (const p of EAUX) for (const r of p) for (let i = 0, n = r.length; i < n; i++) { const a = r[i], b = r[(i + 1) % n], m = max(1, Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / 60)); for (let q = 0; q < m; q++) { const x0 = mele(a[0], b[0], q / m), z0 = mele(a[1], b[1], q / m), x1 = mele(a[0], b[0], (q + 1) / m), z1 = mele(a[1], b[1], (q + 1) / m), c = k(floor((x0 + x1) / 2 / T), floor((z0 + z1) / 2 / T)); let l = C.get(c); if (!l) C.set(c, l = []); l.push(x0, z0, x1 - x0, z1 - z0); } }
  return { C, T, B, k, G: new Map() };
})();
function carreauRive(i, j) {         // 17 x 17 distances signées, une tous les 16 m
  const { C, T, B, k } = RIVES, S = [], x0 = i * T, z0 = j * T, n = 17; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const l = C.get(k(i + a, j + b)); if (l) for (let q = 0; q < l.length; q++) S.push(l[q]); }
  const E = B.filter(b => b.a < x0 + T && b.c > x0 && b.b < z0 + T && b.d > z0); if (!S.length && !E.length) return null; const D = new Float32Array(n * n);
  for (let v = 0; v < n; v++) {
    const z = z0 + v * 16, X = []; for (const b of E) for (const r of b.p) for (let q = 0, m = r.length, p = r[m - 1]; q < m; q++) { const c = r[q]; if (p[1] <= z !== c[1] <= z) X.push(p[0] + (z - p[1]) / (c[1] - p[1]) * (c[0] - p[0])); p = c; } X.sort((a, b) => a - b);
    for (let u = 0; u < n; u++) { const x = x0 + u * 16; let m = 160000, dans = false; for (const q of X) if (q < x) dans = !dans; for (let q = 0; q < S.length; q += 4) { const dx = x - S[q], dz = z - S[q + 1], ux = S[q + 2], uz = S[q + 3], t = serre((dx * ux + dz * uz) / (ux * ux + uz * uz || 1), 0, 1), e = (dx - ux * t) ** 2 + (dz - uz * t) ** 2; if (e < m) m = e; } D[v * n + u] = (dans ? -1 : 1) * sqrt(m); }
  } return D;
}
function rive(x, z) {
  const u = x / 256, v = z / 256, i = floor(u), j = floor(v), k = RIVES.k(i, j); let D = RIVES.G.get(k); if (D === undefined) RIVES.G.set(k, D = carreauRive(i, j)); if (!D) return 999;
  const p = (u - i) * 16, q = (v - j) * 16, a0 = min(15, floor(p)), b0 = min(15, floor(q)), a = p - a0, b = q - b0, o = b0 * 17 + a0; return (D[o] * (1 - a) + D[o + 1] * a) * (1 - b) + (D[o + 17] * (1 - a) + D[o + 18] * a) * b;
}

/* ---- Le relief : collines douces, vraies altitudes autour de Bamako, plaine le long du fleuve. L'eau est à 0. ---- */
const COLLINES = (() => { const [x, z, n, pas, d] = MALI.relief; return { x, z, n, pas, D: new Uint8Array(octets(d)) }; })();
function collines(x, z) { const c = COLLINES, u = serre((x - c.x) / c.pas + (c.n - 1) / 2, 0, c.n - 1.001), v = serre((z - c.z) / c.pas + (c.n - 1) / 2, 0, c.n - 1.001), i = floor(u), j = floor(v), a = u - i, b = v - j, f = (p, q) => c.D[(j + q) * c.n + i + p]; return ((f(0, 0) * (1 - a) + f(1, 0) * a) * (1 - b) + (f(0, 1) * (1 - a) + f(1, 1) * a) * b) / 3; }
const MONTS = grille(MALI.collines);
/* ---- Les massifs : monts Mandingues, Kita, Bafoulabé, falaise de Bandiagara, Hombori, Kénédougou, Adrar. Les routes y montent vraiment. x, z, rayon, hauteur ---- */
const MASSIFS = [[-24600, 6100, 3100, 56], [-29700, 5200, 2100, 40], [-34600, 300, 3600, 46], [-40300, -8900, 2700, 44], [19300, -7500, 2300, 58], [28700, -12300, 3300, 46], [6900, 19200, 3900, 30], [-15600, 16600, 3300, 34]];
function massif(x, z) { let m = 0, H = 0; for (const [a, b, r, h] of MASSIFS) { const dx = x - a, dz = z - b, d = dx * dx + dz * dz; if (d < r * r) { const k = lisse(r, r * .5, sqrt(d)); if (k > m) { m = k; H = h; } } } return m * H; }
function relief(x, z) {
  let k = 1; for (let i = 1; i < VILLES.length; i++) { const v = VILLES[i], dx = x - v.x, dz = z - v.z, m = v.r * 1.7; if (dx * dx + dz * dz < m * m) k = min(k, mele(.4, 1, lisse(v.r * .9, m, hypot(dx, dz)))); }
  let h = 10 + (bruit(x / 900 + 40, z / 900 + 40) - .5) * 16 * k + lit(MONTS, x, z) / 2.5 * mele(.35, 1, (k - .4) / .6); const M = k > .4 ? massif(x, z) : 0; if (M) h += M * (k - .4) / .6 * (lisse(.27, .74, bruit(x / 640 + 9, z / 640 + 31)) + (bruit(x / 230 + 3, z / 230 + 70) - .5) * .22); const d = hypot(x - COLLINES.x, z - COLLINES.z); if (d < 3250) h = mele(4 + collines(x, z), h, lisse(2600, 3250, d));
  const r = rive(x, z); if (r < 300) h = mele(3.3, h, lisse(2, 300, r)); return max(3.3, h);
}
const eloigne = new Map();   // points de route espacés, pour savoir vite si une route est à moins de 250 m
function distRoute(x, z) {
  const cx = floor(x / 256), cz = floor(z / 256); let m = 1e9;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = eloigne.get((cx + i + 512) * 2048 + cz + j + 512); if (l) for (let k = 0; k < l.length; k += 2) { const d = (l[k] - x) ** 2 + (l[k + 1] - z) ** 2; if (d < m) m = d; } }
  return sqrt(m);
}

/* ---- Les routes : une arête va du centre d'un carrefour au centre d'un autre, un point tous les 6 mètres environ ---- */
const ARETES = [], PLATS = [], CLASSES = ['nationale', 'grande', 'avenue', 'rue', 'ruelle'];
{
  const D = MALI.D || new Int16Array(octets(MALI.pts)); let o = 0;
  MALI.aretes.forEach(([a, b, cl, nom, v, k, ta, tb, n, km, ponts, villages, piste], i) => {
    const A = NOEUDS[a], B = NOEUDS[b], e = { i, id: 'r' + i, a: A, b: B, cl, classe: CLASSES[cl], nom: MALI.noms[nom], ville: VILLES[v] || null, k: k / 10, ta: A.type === 'bout' ? 22 : A.type === 'porte' ? 0 : ta / 10, tb: B.type === 'bout' ? 22 : B.type === 'porte' ? 0 : tb / 10, ponts, villages, piste, sites: [], trous: [] };
    let x = A.x, z = A.z; const X = [x], Z = [z]; for (let j = 0; j < n; j++) { x += D[o++] / 100; z += D[o++] / 100; X.push(x); Z.push(z); }
    /* courbe douce par tous les points, puis points réguliers */
    const px = [X[0]], pz = [Z[0]], cum = [0]; let L = 0; const f = (p, q, r, s, t) => q + .5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)));
    for (let j = 0; j < n; j++) { const p = max(0, j - 1), s = min(n, j + 2), m = max(2, round(hypot(X[j + 1] - X[j], Z[j + 1] - Z[j]) / 2.5)); for (let q = 1; q <= m; q++) { const t = q / m, u = f(X[p], X[j], X[j + 1], X[s], t), w = f(Z[p], Z[j], Z[j + 1], Z[s], t); L += hypot(u - px[px.length - 1], w - pz[pz.length - 1]); px.push(u); pz.push(w); cum.push(L); } }
    e.L = L; e.n = max(4, round(L / PAS)); e.pas = L / e.n; e.kmm = e.ville ? KMV : (km || L * KM) / L; e.X = new Float32Array(e.n + 1); e.Z = new Float32Array(e.n + 1); e.H = new Float32Array(e.n + 1); e.T = new Float32Array(e.n + 1);
    for (let j = 0, c = 0; j <= e.n; j++) { const s = min(L, j * e.pas); while (c < cum.length - 2 && cum[c + 1] < s) c++; const t = serre((s - cum[c]) / (cum[c + 1] - cum[c]), 0, 1); e.X[j] = mele(px[c], px[c + 1], t); e.Z[j] = mele(pz[c], pz[c + 1], t); }
    for (let j = 0; j <= e.n; j++) { const p = max(0, j - 1), q = min(e.n, j + 1); e.T[j] = atan2(e.X[q] - e.X[p], e.Z[q] - e.Z[p]); }
    ARETES.push(e); const vers = (N, s) => { const g = surRoute(e, s); return atan2(g.x - N.x, g.z - N.z); }; A.bras.push({ e, sens: 1, trim: e.ta, th: vers(A, max(12, e.ta)), n: A }); B.bras.push({ e, sens: -1, trim: e.tb, th: vers(B, L - max(12, e.tb)), n: B });
  });
}
/* aux portes des villes les deux routes se raccordent dans le même axe */
for (const e of ARETES) { e.pa = e.a.type === 'porte' ? 16 : max(e.ta, 3); e.pb = e.b.type === 'porte' ? 16 : max(e.tb, 3); } // là où les véhicules quittent la route pour le carrefour
for (const n of NOEUDS) if (n.type === 'porte' && n.bras.length === 2) { const [p, q] = n.bras, u = q.th + tourne(p.th + PI - q.th) / 2; for (const [b, th] of [[q, u], [p, u + PI]]) b.e.T[b.sens > 0 ? 0 : b.e.n] = tourne(b.sens > 0 ? th : th + PI); }
function surRoute(e, s) { const f = serre(s / e.pas, 0, e.n - .001), i = floor(f), t = f - i; return { x: mele(e.X[i], e.X[i + 1], t), z: mele(e.Z[i], e.Z[i + 1], t), h: mele(e.H[i], e.H[i + 1], t), th: e.T[i] + tourne(e.T[i + 1] - e.T[i]) * t }; }
/* ---- Les échangeurs : un pont à deux files passe au-dessus du carrefour ; ses rampes montent au milieu de l'avenue, qui s'élargit ---- */
const MED = 7.2, VOL_L = 5.6, VOL_H = 6.3, VOLS = MALI.vols.map(([n, nom, ea, sa, da, eb, sb, db, x, z, d], i) => {
  const P = contour([x, z, d], 100), N = P.length - 1, v = { i, n: NOEUDS[n], nom, X: P.map(p => p[0]), Z: P.map(p => p[1]), H: [], T: [], S: [0], N, bouts: [] }; for (let k = 0; k <= N; k++) { const p = max(0, k - 1), q = min(N, k + 1); v.T.push(atan2(v.X[q] - v.X[p], v.Z[q] - v.Z[p])); if (k) v.S.push(v.S[k - 1] + hypot(v.X[k] - v.X[k - 1], v.Z[k] - v.Z[k - 1])); }
  v.L = v.S[N]; [[ea, sa, da, 0], [eb, sb, db, 1]].forEach(([e, s, d, cote]) => { const q = { v, e: ARETES[e], sens: s ? -1 : 1, d: d / 10, cote }; v.bouts.push(q); (q.e.vols ||= []).push(q); }); v.R = v.L / 2 + 40; v.n.vol = v; v.x = v.X[N >> 1]; v.z = v.Z[N >> 1]; return v;
});
/* demi-largeur ajoutée au milieu de la chaussée pour laisser passer la rampe */
const med = (e, s) => { let m = 0; if (e.vols) for (const q of e.vols) m = max(m, MED * lisse(q.d + 42, q.d + 4, q.sens > 0 ? s : e.L - s)); if (e.ilots) for (const q of e.ilots) { const d = abs(s - q.s) - q.l; if (d < q.t) m = max(m, q.m * lisse(q.t, 0, d)); } return m; };
/* chaussée élargie : péage, pesage. s0 à s1 le long de la route, jusqu'à w mètres du milieu, d'un seul côté (c) ou des deux (0) */
/* rien ne pousse sur la chaussée élargie d'un péage ou d'un pesage, ni devant ses bureaux */
const largeur_ = (x, z) => { const p = proche(x, z); return !!(p && p.e.larges && p.d < 37 && p.e.larges.some(q => p.s > q.s0 - 3 && p.s < q.s1 + 3 && (p.d < q.w + 2.6 || !q.c && abs(p.s - (q.s0 + q.s1) / 2) < 21))); };
const elargie = p => { if (p.e.larges) for (const q of p.e.larges) if (p.s > q.s0 && p.s < q.s1 && (!q.c || p.lat * q.c > 0) && abs(p.lat) < q.w * lisse(0, q.t, min(p.s - q.s0, q.s1 - p.s)) + 6 * lisse(q.t, 0, min(p.s - q.s0, q.s1 - p.s))) return true; return false; };
function surVol(v, s) { let i = 0; while (i < v.N - 1 && v.S[i + 1] < s) i++; const t = serre((s - v.S[i]) / (v.S[i + 1] - v.S[i]), 0, 1); return { x: mele(v.X[i], v.X[i + 1], t), z: mele(v.Z[i], v.Z[i + 1], t), h: mele(v.H[i], v.H[i + 1], t), th: v.T[i] + tourne(v.T[i + 1] - v.T[i]) * t }; }
/* le pont d'échangeur au-dessus de ce point, ou null */
function volA(x, z) {
  for (const v of VOLS) { if (abs(x - v.x) > v.R || abs(z - v.z) > v.R) continue; let m = 1e9, b = null; for (let i = 0; i < v.N; i++) { const ux = v.X[i + 1] - v.X[i], uz = v.Z[i + 1] - v.Z[i], q = ((x - v.X[i]) * ux + (z - v.Z[i]) * uz) / (ux * ux + uz * uz); if (q < 0 && i || q > 1 && i < v.N - 1) if (q < -.3 || q > 1.3) continue; const t = serre(q, 0, 1), dx = x - v.X[i] - ux * t, dz = z - v.Z[i] - uz * t, d = dx * dx + dz * dz; if (d < m) { m = d; b = [i, t, dx, dz]; if (i === 0 && q < 0 || i === v.N - 1 && q > 1) b[4] = 1; } }
    if (!b || b[4] || m > 90) continue; const [i, t, dx, dz] = b, th = v.T[i] + tourne(v.T[i + 1] - v.T[i]) * t; return { v, s: mele(v.S[i], v.S[i + 1], t), h: mele(v.H[i], v.H[i + 1], t), th, lat: dx * cos(th) - dz * sin(th) }; } return null;
}
const autreBout = (e, n) => e.a === n ? e.b : e.a, voisine = (e, n) => autreBout(e, n);
/* la place d'une file : 0 près du milieu, 1 au bord sur les avenues à deux files */
const voie = (e, f = 0, s) => (e.k ? e.vols ? (f ? 6.5 : 2.6) : (f ? 5.4 : 1.95) : e.vols ? 1.85 : 1.8) + (s === undefined || !e.vols && !e.ilots ? 0 : med(e, s));

/* ---- Ce qu'il y a au bord des nationales : ponts, péages, stations, vrais villages, radars, trous ---- */
for (const e of ARETES) for (const [a, b, nom] of e.ponts) { const s = (a + b) / 2, p = surRoute(e, s); e.sites.push({ type: 'pont', e, s, a, b, nom, x: p.x, z: p.z, th: p.th }); }
for (const e of ARETES) {
  if (e.ville || e.L < 1500) continue; const r = hasard(e.i * 131 + 9), pris = e.sites.map(q => q.s), libre = (s, d) => s > 260 && s < e.L - 260 && pris.every(p => abs(p - s) > d);
  const pose = (type, s, o = {}) => { const p = surRoute(e, s), q = { type, e, s, x: p.x, z: p.z, th: p.th, ...o }; pris.push(s); e.sites.push(q); return q; }, plat = q => { PLATS.push(q.plat = { x: q.x, z: q.z, r: 85, r2: 190, h: 0 }); };
  e.villages.forEach(([s, nom], i) => pose('village', s, { nom, lim: i % 2 ? 50 : 70, graine: floor(r() * 1e6), radar: r() < .45 }));
  if (e.L > 5000) for (let s = 900; s < e.L - 900; s += 60) if (libre(s, 250)) { const q = pose('douane', s, { vers: 'Péage', de: 'Péage' }); plat(q); (e.ilots ||= []).push({ s, m: 3.2, l: 16, t: 46 }); (e.larges ||= []).push({ s0: s - 74, s1: s + 74, w: 12.7, t: 34, c: 0 }); break; }
  /* pesage des camions : un poste de chaque côté, à droite de ceux qui roulent */
  if (e.L > 5600 && !e.piste) for (let s = round(e.L * .56); s < e.L - 900; s += 60) if (libre(s, 300)) { for (const c of [-1, 1]) { const q = pose('pesage', s - c, { cote: c }); if (c < 0) plat(q); else q.plat = PLATS[PLATS.length - 1]; (e.larges ||= []).push({ s0: s - 118, s1: s + 118, w: 10.6, t: 60, c }); } break; }
  /* un service tous les 800 m environ : station, puis pneus, restaurant ou lavage */
  for (let s = 700, k = 0, m = e.i; s < e.L - 600; s += 800, k++) { const type = k % 2 ? ['pneus', 'resto', 'pneus', 'lavage'][m++ % 4] : 'station', o = type === 'station' ? 260 : 210; for (const d of [0, 110, -110, 220, -220, 330, -330]) if (libre(s + d, o)) { plat(pose(type, s + d, { cote: r() < .5 ? 1 : -1 })); break; } }
  for (let s = 450; s < e.L - 450; s += 400 + r() * 500) if (libre(s, 150) && r() < .5) pose('radar', s, {});
  for (let s = 700 + r() * 600; s < e.L - 500; s += 700 + r() * 1700) if (libre(s, 130)) for (let k = 0, n = 2 + floor(r() * 4); k < n; k++) { const q = s + k * (9 + r() * 12), lat = (r() < .5 ? -1 : 1) * (.7 + r() * 2.2), p = surRoute(e, q); e.trous.push({ s: q, x: p.x + cos(p.th) * lat, z: p.z - sin(p.th) * lat, r: .45 + r() * .5 }); }
}

/* Les entreprises (noms inventés) et ce qu'elles expédient */
const SOCIETES = {
  coton: { nom: 'Coton du Mandé', c: 0x2f7d4f, sort: ['coton', 'textile', 'karite', 'savon'] },
  cim: { nom: 'Ciment Sorcier le bandit', c: 0x6b7480, sort: ['ciment', 'cimentvrac', 'gravier', 'parpaings', 'sable', 'chaux'] },
  fruits: { nom: 'Mangues Dorées', c: 0xe08a1e, sort: ['mangues', 'oranges', 'jus', 'legumes'] },
  tech: { nom: 'Baobab Techno', c: 0x1f5fae, sort: ['telephones', 'solaire', 'ordinateurs', 'conteneur'] },
  btp: { nom: 'Grands Chantiers Fouzû', c: 0xd9a514, sort: ['pelle', 'niveleuse', 'tuyaux', 'acier', 'chargeuse', 'gravier', 'sable', 'fer', 'laterite', 'briques'] },
  sante: { nom: 'Santé Plus', c: 0x1796a0, sort: ['medicaments', 'materiel', 'vaccins'] },
  agro: { nom: 'Greniers Hadiza Maïga', c: 0x9a6a2e, sort: ['riz', 'mil', 'arachide', 'engrais', 'farine'] },
  port: { nom: 'Port Atlantique', c: 0x12406f, sort: ['conteneur', 'voitures', 'occasions', 'sucre', 'acier', 'transfo', 'pickups'] },
  froid: { nom: 'Pêcherie Royale', c: 0x2b8ac6, sort: ['poisson', 'lait', 'jus', 'viande'] },
  petro: { nom: 'Énergie Gazali', c: 0xc23a2b, sort: ['futs', 'gaz', 'bitume', 'cuve', 'lubrifiant'] },
  cacao: { nom: 'Cacao Lagune', c: 0x6b3a22, sort: ['cacao', 'cafe', 'huile'] },
  bois: { nom: 'Bois Lagune', c: 0x4d6b32, sort: ['bois', 'meubles', 'planches'] },
  mines: { nom: 'Mines Fodé Diarra', c: 0xb0572a, sort: ['minerai', 'chargeuse', 'pelle', 'explosifs', 'laterite'] },
  betail: { nom: 'Marché à bétail', c: 0x8a5a2e, sort: ['moutons', 'peaux', 'lait', 'viande', 'fourrage'] },
  huile: { nom: 'Huilerie du Kénédougou', c: 0xc9a01e, sort: ['huilecoton', 'karite', 'savon', 'tourteau'] },
  fleuve: { nom: 'Comptoir du Fleuve', c: 0x1e6f8c, sort: ['poissonsec', 'riz', 'vivres', 'poisson'] },
  gomme: { nom: 'Gomme du Sahel', c: 0xb9762c, sort: ['gomme', 'arachide', 'peaux'] },
  sucre: { nom: 'Sucrerie de l’Office', c: 0x3f8f5a, sort: ['sucre', 'riz', 'engrais', 'farine'] },
  dogon: { nom: 'Maraîchers Dogon', c: 0x9c4a34, sort: ['oignons', 'mil', 'legumes'] },
  vivres: { nom: 'Vivres du Nord', c: 0x4a6a8c, sort: ['vivres', 'eau', 'medicaments', 'farine'] },
  sel: { nom: 'Mines de sel de Taoudénit', c: 0xd8d2c4, sort: ['sel', 'selvrac'] },
  avion: { nom: 'Fret aérien', c: 0x1c6fb4, sort: ['colis', 'pieces', 'telephones', 'medicaments', 'mangues'] },
  camp: { nom: 'Camp militaire', c: 0x55632f, sort: ['rations', 'tentes', 'eau', 'futs', 'materiel'] },
  douane: { nom: 'Dépôt de la Douane', c: 0x1f7a3d, sort: ['conteneur', 'voitures', 'occasions', 'sucre', 'textile', 'pickups'] },
  zoo: { nom: 'Zoo national', c: 0x3a8a4a, sort: ['animaux', 'plants', 'fourrage'] },
  foret: { nom: 'Forêt classée', c: 0x2f5d2a, sort: ['bois', 'planches', 'plants', 'meubles'] },
  entrepot: { nom: 'Grands Entrepôts du Mali', c: 0x24405e, sort: ['palettes', 'riz', 'sucre', 'ciment', 'textile', 'conteneur', 'jus', 'farine', 'voitures'] },
  gare: { nom: 'Autogare', c: 0xb0641c, sort: ['colis', 'textile', 'legumes', 'oignons'] },
};
/* rem : la remorque qu'il faut (aucune : seulement un porteur) ; po : les camions porteurs qui peuvent la prendre ; pl : ce que l'on voit sur le plateau ;
   k : prix ; dang et frag demandent une compétence ; vers : où cette marchandise part de préférence */
const CARGOS = {
  /* porte-conteneurs : MTS pour le lourd, Sahel Line pour le reste */
  conteneur: { nom: 'Conteneur maritime', t: [16, 28], rem: 'conteneur', po: ['chassis'], k: 1.1 }, coton: { nom: 'Balles de coton', t: [14, 22], rem: 'conteneur', po: ['chassis'], k: 1 }, textile: { nom: 'Tissus et pagnes', t: [8, 14], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1.1 }, karite: { nom: 'Beurre de karité', t: [10, 18], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1.15 },
  ciment: { nom: 'Sacs de ciment', t: [22, 28], rem: 'conteneur', po: ['plateau'], pl: 'cimentsac', k: .95 }, telephones: { nom: 'Téléphones', t: [5, 9], rem: 'conteneur', po: ['fourgon'], k: 1.7, frag: 2 }, solaire: { nom: 'Panneaux solaires', t: [9, 14], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1.45, frag: 1 }, ordinateurs: { nom: 'Ordinateurs', t: [6, 10], rem: 'conteneur', po: ['fourgon'], k: 1.6, frag: 1 },
  materiel: { nom: 'Matériel d’hôpital', t: [7, 12], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1.5, frag: 1 }, riz: { nom: 'Sacs de riz', t: [20, 27], rem: 'conteneur', po: ['fourgon', 'plateau'], pl: 'riz', k: 1 }, mil: { nom: 'Sacs de mil', t: [18, 25], rem: 'conteneur', po: ['fourgon', 'plateau'], pl: 'riz', k: 1 }, arachide: { nom: 'Arachides', t: [16, 24], rem: 'conteneur', po: ['plateau'], pl: 'riz', k: 1 }, engrais: { nom: 'Engrais en sacs', t: [18, 25], rem: 'conteneur', po: ['plateau'], pl: 'engrais', k: 1.1 },
  sucre: { nom: 'Sucre', t: [20, 27], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1 }, cacao: { nom: 'Fèves de cacao', t: [18, 25], rem: 'conteneur', po: ['chassis'], k: 1.2 }, cafe: { nom: 'Café', t: [16, 22], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1.2 }, huile: { nom: 'Bidons d’huile de palme', t: [18, 24], rem: 'conteneur', po: ['chassis'], k: 1.1 }, meubles: { nom: 'Meubles', t: [6, 11], rem: 'conteneur', po: ['fourgon'], k: 1.15 },
  peaux: { nom: 'Cuirs et peaux', t: [10, 17], rem: 'conteneur', po: ['fourgon'], k: 1.05 }, savon: { nom: 'Savon de Koulikoro', t: [14, 21], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1.05 }, huilecoton: { nom: 'Bidons d’huile de coton', t: [18, 25], rem: 'conteneur', po: ['chassis'], k: 1.15 }, poissonsec: { nom: 'Poisson séché', t: [8, 14], rem: 'conteneur', po: ['fourgon'], k: 1.2 }, vivres: { nom: 'Vivres pour le nord', t: [18, 26], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1.3 }, eau: { nom: 'Eau en bouteilles', t: [18, 26], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1.2 },
  gomme: { nom: 'Gomme arabique', t: [12, 20], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1.3 }, oignons: { nom: 'Oignons du pays dogon', t: [14, 22], rem: 'conteneur', po: ['fourgon', 'plateau'], pl: 'riz', k: 1.1 }, sel: { nom: 'Barres de sel de Taoudénit', t: [18, 26], rem: 'conteneur', po: ['plateau'], pl: 'sel', k: 1.8 }, colis: { nom: 'Colis et valises', t: [5, 11], rem: 'conteneur', po: ['fourgon'], k: 1.3 }, pieces: { nom: 'Pièces d’avion', t: [4, 9], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1.7, frag: 1, vers: ['avion', 'camp'] },
  rations: { nom: 'Rations de campagne', t: [12, 20], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1.35, vers: ['camp'] }, tentes: { nom: 'Tentes et matériel de camp', t: [8, 15], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1.3, vers: ['camp', 'avion'] }, animaux: { nom: 'Animaux du zoo, en caisses', t: [4, 9], rem: 'conteneur', po: ['fourgon'], k: 1.9, frag: 2, vers: ['zoo', 'foret', 'avion'] }, palettes: { nom: 'Palettes mélangées', t: [12, 24], rem: 'conteneur', po: ['fourgon', 'plateau', 'chassis'], pl: 'riz', k: 1.05 },
  futs: { nom: 'Fûts de carburant', t: [16, 24], rem: 'conteneur', po: ['chassis'], k: 1.45, dang: 1 }, bitume: { nom: 'Fûts de bitume', t: [18, 26], rem: 'conteneur', po: ['chassis'], k: 1.25, dang: 1 }, gaz: { nom: 'Bouteilles de gaz', t: [12, 19], rem: 'conteneur', po: ['chassis'], k: 1.65, dang: 2 }, explosifs: { nom: 'Explosifs de mine', t: [8, 13], rem: 'conteneur', po: ['chassis'], k: 2, dang: 3 }, lubrifiant: { nom: 'Huile moteur en cartons', t: [10, 18], rem: 'conteneur', po: ['fourgon', 'chassis'], k: 1.2 },
  /* semi frigorifique Sahel Frais */
  mangues: { nom: 'Mangues fraîches', t: [12, 22], rem: 'frigo', k: 1.2 }, oranges: { nom: 'Oranges', t: [12, 22], rem: 'frigo', k: 1.1 }, jus: { nom: 'Jus de bissap', t: [14, 22], rem: 'frigo', po: ['fourgon'], k: 1.1 }, medicaments: { nom: 'Médicaments', t: [6, 12], rem: 'frigo', po: ['fourgon'], k: 1.6, frag: 1 }, vaccins: { nom: 'Vaccins au froid', t: [4, 8], rem: 'frigo', k: 1.9, frag: 2 }, poisson: { nom: 'Poisson frais', t: [10, 20], rem: 'frigo', k: 1.25 }, lait: { nom: 'Lait et yaourts', t: [12, 20], rem: 'frigo', k: 1.2 },
  viande: { nom: 'Viande fraîche', t: [10, 19], rem: 'frigo', k: 1.3 }, legumes: { nom: 'Légumes frais', t: [10, 18], rem: 'frigo', po: ['fourgon'], k: 1.2 }, plants: { nom: 'Jeunes plants d’arbres', t: [5, 11], rem: 'frigo', k: 1.3, vers: ['foret', 'zoo'] },
  /* citerne Ciment du Sahel : tout ce qui est en poudre */
  cimentvrac: { nom: 'Ciment en vrac', t: [22, 28], rem: 'silo', k: 1.12, vers: ['btp', 'mines', 'entrepot'] }, farine: { nom: 'Farine en vrac', t: [18, 26], rem: 'silo', po: ['fourgon'], k: 1.15 }, chaux: { nom: 'Chaux', t: [18, 26], rem: 'silo', k: 1.1, vers: ['btp', 'mines', 'sucre'] }, tourteau: { nom: 'Tourteau de coton moulu', t: [18, 25], rem: 'silo', k: 1.1, vers: ['betail', 'agro'] }, selvrac: { nom: 'Sel fin en vrac', t: [18, 26], rem: 'silo', k: 1.5 },
  /* bennes */
  gravier: { nom: 'Gravier', t: [17, 28], rem: 'benne', k: .95, vers: ['btp', 'mines', 'cim', 'entrepot'] }, sable: { nom: 'Sable de construction', t: [17, 28], rem: 'benne', k: .95, vers: ['btp', 'cim', 'mines', 'entrepot'] }, laterite: { nom: 'Latérite pour la route', t: [18, 30], rem: 'benne', k: 1, vers: ['btp', 'cim', 'mines'] }, minerai: { nom: 'Minerai', t: [24, 32], rem: 'benne', k: 1.15, lourd: 1 },
  /* porte-voitures */
  voitures: { nom: 'Voitures neuves', t: [7, 10], rem: 'autos', k: 1.6, frag: 1 }, occasions: { nom: 'Voitures d’occasion', t: [6, 9], rem: 'autos', charge: 'occasions', k: 1.4 }, pickups: { nom: 'Pick-ups et 4×4', t: [8, 12], rem: 'autos', charge: 'pickups', k: 1.55, frag: 1 },
  /* surbaissé : engins, longues pièces et convois exceptionnels */
  pelle: { nom: 'Pelleteuse', t: [24, 33], rem: 'surbaisse', k: 1.35, lourd: 1 }, niveleuse: { nom: 'Niveleuse', t: [16, 20], rem: 'surbaisse', k: 1.45, lourd: 1 }, chargeuse: { nom: 'Chargeuse sur pneus', t: [17, 24], rem: 'surbaisse', k: 1.4, lourd: 1 }, tuyaux: { nom: 'Tuyaux et buses', t: [18, 26], rem: 'surbaisse', po: ['plateau'], pl: 'tuyaux', k: 1.05 }, acier: { nom: 'Bobines d’acier', t: [22, 32], rem: 'surbaisse', po: ['plateau'], pl: 'acier', k: 1.1 },
  fer: { nom: 'Fers à béton', t: [20, 28], rem: 'surbaisse', po: ['plateau'], pl: 'fer', k: 1.05 }, bois: { nom: 'Grumes de bois', t: [22, 30], rem: 'surbaisse', po: ['plateau'], pl: 'grumes', k: 1.1 }, cuve: { nom: 'Grande cuve en acier', t: [14, 22], rem: 'surbaisse', k: 1.6, lourd: 1, vers: ['mines', 'btp', 'sucre'] }, transfo: { nom: 'Transformateur électrique', t: [52, 60], rem: 'surbaisse', k: 1.75, lourd: 1, vers: ['mines', 'btp', 'entrepot'] },
  /* seulement sur le plateau du F500 */
  parpaings: { nom: 'Parpaings', t: [9, 14], po: ['plateau'], pl: 'parpaings', k: 1 }, briques: { nom: 'Briques et parpaings', t: [9, 14], po: ['plateau'], pl: 'parpaings', k: 1 }, planches: { nom: 'Planches de caïlcédrat', t: [18, 26], rem: 'conteneur', po: ['plateau'], pl: 'bois', k: 1.15 }, moutons: { nom: 'Moutons', t: [5, 9], po: ['plateau'], pl: 'moutons', k: 1.5, frag: 1 }, fourrage: { nom: 'Bottes de fourrage', t: [6, 11], po: ['plateau'], pl: 'foin', k: 1.15, vers: ['zoo', 'betail', 'foret'] },
};


/* ---- Les lieux des villes : dépôts, garage, station, marché. u suit la rue, w s'en éloigne. ---- */
/* les noms à l'honneur, sur les enseignes des stations, restaurants, péages et entrepôts */
const HOMMAGES = ['Fouzû', 'Cheick Djo', 'Negro', 'NF Mamaye', 'Yacouba Doumbia', 'Lamaï', 'Bata Cissé', 'Mamadou Tamboura', 'Moussa Fofana', 'Mohamed Kamaté', 'Cheick Alou Diakité', 'Mariam Diarra', 'Hadiza Maïga', 'Koumbele Maïga', 'Mariama Maïga', 'Boulkassoum Maïga', 'Fatoumata Traoré'];
let iHom = 0; const hommage = () => HOMMAGES[iHom++ % HOMMAGES.length], AVEC_NOM = { station: 'Station ', pneus: 'Pneus ', lavage: 'Lavage ', resto: 'Restaurant ', pesage: 'Pesage ' };
/* plaques du Mali : ML-2026 / code de la région */
const CODES_REGION = { Kayes: 'KYS', Nioro: 'NIO', Kita: 'KTA', Bamako: 'BKO', Koulikoro: 'KLK', Nara: 'NAR', Bougouni: 'BGN', 'Dioïla': 'DLA', 'Ségou': 'SGO', Sikasso: 'SKO', Koutiala: 'KTL', San: 'SAN', Mopti: 'MPT', Bandiagara: 'BDG', Tombouctou: 'TBT', 'Taoudénit': 'TDT', Douentza: 'DTZ', Gao: 'GAO', Kidal: 'KDL', 'Ménaka': 'MNK' };
const IM_PLAQUES = {}; function imagePlaque() { const V = typeof J !== 'undefined' && J && VILLES.find(v => v.id === J.base), k = V && CODES_REGION[V.id === 'bamako' ? 'Bamako' : paysDe(V.x, V.z).nom] || 'BKO'; return IM_PLAQUES[k] ||= toile(640, 138, (g, w, h) => { g.fillStyle = '#f7f5ec'; g.fillRect(0, 0, w, h); DRAPEAU.forEach((c, i) => { g.fillStyle = hex6(c); g.fillRect(16 + i * 20, 34, 20, 42); }); ecrire(g, 'RMM', 46, 100, 28, '#111', 70, 'center', 900); g.fillStyle = '#17191c'; g.fillRect(90, 14, 4, h - 28); ecrire(g, 'ML-2026/' + k, 362, 75, 92, '#111', 510, 'center', 900); g.strokeStyle = '#17191c'; g.lineWidth = 7; g.strokeRect(5, 5, w - 10, h - 10); }, { ani: 8 }); }
const SERVICES = { station: 'Station-service', pneus: 'Pneus et vulcanisateur', lavage: 'Lavage camions', resto: 'Restaurant du Routier', pesage: 'Poste de pesage' }, LIEU_L = 72, TOUS_LIEUX = [];
const repere = (L, e, s) => {
  const p = surRoute(e, s), th = p.th, S = sin(th), C = cos(th), c = L.cote, ox = p.x + C * c * e.k, oz = p.z - S * c * e.k; L.e = e; L.s = s; L.th = th;
  L.pt = (u, w) => ({ x: ox + S * u + C * c * w, z: oz + C * u - S * c * w }); L.uw = (x, z) => { const dx = x - ox, dz = z - oz; return [dx * S + dz * C, (dx * C - dz * S) * c]; }; L.versRue = atan2(-C * c, S * c);
};
const de_ = n => /^[AEIOUYÉ]/i.test(n) ? 'd’' + n : 'de ' + n, nomSociete = (soc, V) => { const b = V.id === 'bamako', n = de_(V.nom); return { avion: b ? 'Aéroport de Sénou, le fret' : 'Aéroport ' + n, camp: 'Camp militaire ' + n, douane: 'Dépôt de la Douane', zoo: 'Zoo national', foret: 'Forêt classée ' + n, entrepot: b ? 'Grands Entrepôts Boulkassoum Maïga' : 'Entrepôts ' + hommage(), gare: b ? 'Autogare de Niamana' : 'Autogare ' + n }[soc] || SOCIETES[soc].nom; };
MALI.lieux.forEach(([v, a, s, cote, k]) => { const V = VILLES[v], [type, soc] = k.split(':'), L = { id: V.id + ':' + V.lieux.length, type, soc, cote, ville: V, nom: type === 'garage' ? 'Garage Hadiza Maïga' : AVEC_NOM[type] ? AVEC_NOM[type] + hommage() : SERVICES[type] ? SERVICES[type] : type === 'marche' ? 'Marché de ' + V.nom : nomSociete(soc, V) }; repere(L, ARETES[a], s / 10); L.sr = L.s - 22; const c = L.pt(0, 40); L.x = c.x; L.z = c.z; if (soc) V.soc.push(soc); V.lieux.push(L); TOUS_LIEUX.push(L); });
/* le siège du joueur : un grand terrain par ville, en face du garage quand il y a la place. [ville, rue, distance, côté] */
const TERRAINS_SIEGE = [['bamako', 61, 602, -1], ['segou', 138, 253, -1], ['san', 177, 277, -1], ['sevare', 194, 193, -1], ['kati', 229, 450, 1], ['koulikoro', 234, 491, -1], ['kita', 249, 300, -1], ['nioro', 269, 288, -1], ['kayes', 301, 125, -1], ['bougouni', 329, 85, 1], ['sikasso', 351, 182, 1], ['koutiala', 428, 439, -1], ['niono', 446, 85, -1], ['bandiagara', 455, 301, 1], ['douentza', 466, 374, 1], ['gao', 499, 227, 1], ['menaka', 512, 533, -1], ['tombouctou', 520, 464, 1], ['kidal', 530, 218, -1]];
for (const [v, a, s, cote] of TERRAINS_SIEGE) { const V = VILLES.find(q => q.id === v), L = { id: v + ':siege', type: 'siege', cote, ville: V, demi: 56.5, fond: 111, get nom() { return typeof Bureau !== 'undefined' && Bureau.niv(v) ? J.nomE : 'Bureaux à vendre'; } }; repere(L, ARETES[a], s); L.sr = s; const c = L.pt(0, 55); L.x = c.x; L.z = c.z; V.lieux.push(L); TOUS_LIEUX.push(L); }
/* les immeubles où l'on entre, un de chaque par ville : la mairie, la banque, la clinique. [ville, rue, distance, côté] */
const TERRAINS_VILLE = {
  mairie: [['bamako', 11, 190, 1], ['fana', 104, 348, 1], ['segou', 111, 50, 1], ['bla', 163, 51, -1], ['san', 167, 49, 1], ['sevare', 188, 133, -1], ['mopti', 208, 52, -1], ['kati', 229, 859, -1], ['koulikoro', 241, 50, 1], ['kita', 246, 63, 1], ['diema', 263, 63, -1], ['nioro', 265, 390, -1], ['kayes', 283, 108, -1], ['bougouni', 321, 77, -1], ['sikasso', 337, 51, 1], ['koutiala', 420, 78, -1], ['dioila', 441, 62, 1], ['niono', 445, 50, -1], ['bandiagara', 609, 162, 1], ['douentza', 466, 267, -1], ['hombori', 473, 468, -1], ['gao', 497, 212, 1], ['ansongo', 509, 50, 1], ['bourem', 515, 347, 1], ['tombouctou', 518, 51, 1], ['kidal', 530, 312, -1], ['nara', 545, 158, -1], ['didieni', 561, 297, -1], ['lakamane', 567, 125, 1], ['menaka', 510, 54, -1], ['taoudenit', 552, 50, -1]],
  banque: [['bamako', 61, 84, 1], ['fana', 104, 195, -1], ['segou', 156, 95, -1], ['bla', 166, 118, 1], ['san', 168, 178, -1], ['sevare', 186, 72, -1], ['mopti', 216, 97, -1], ['kati', 224, 83, 1], ['koulikoro', 241, 194, -1], ['kita', 245, 412, -1], ['diema', 259, 99, 1], ['nioro', 265, 246, 1], ['kayes', 284, 63, 1], ['bougouni', 312, 88, -1], ['sikasso', 372, 51, 1], ['koutiala', 422, 69, 1], ['dioila', 438, 115, -1], ['niono', 447, 140, 1], ['bandiagara', 457, 63, -1], ['douentza', 466, 51, -1], ['hombori', 473, 306, -1], ['gao', 499, 978, 1], ['ansongo', 508, 185, 1], ['bourem', 515, 590, -1], ['tombouctou', 518, 204, -1], ['kidal', 530, 69, 1], ['nara', 545, 311, -1], ['didieni', 561, 387, -1], ['lakamane', 564, 113, -1], ['menaka', 511, 156, -1], ['taoudenit', 551, 113, 1]],
  clinique: [['bamako', 5, 114, 1], ['fana', 104, 555, -1], ['segou', 152, 91, 1], ['bla', 163, 204, -1], ['san', 183, 49, -1], ['sevare', 188, 421, 1], ['mopti', 215, 187, -1], ['kati', 227, 185, 1], ['koulikoro', 241, 383, -1], ['kita', 254, 110, -1], ['diema', 263, 225, -1], ['nioro', 269, 370, 1], ['kayes', 310, 247, -1], ['bougouni', 317, 240, 1], ['sikasso', 338, 72, -1], ['koutiala', 433, 61, 1], ['dioila', 436, 50, -1], ['niono', 451, 104, -1], ['bandiagara', 609, 387, 1], ['douentza', 467, 50, -1], ['hombori', 473, 612, -1], ['gao', 492, 345, 1], ['ansongo', 508, 329, -1], ['bourem', 515, 176, 1], ['tombouctou', 516, 212, -1], ['kidal', 536, 423, 1], ['nara', 545, 140, 1], ['didieni', 561, 162, 1], ['lakamane', 566, 251, 1], ['menaka', 512, 459, 1], ['taoudenit', 550, 108, -1]],
};
for (const type in TERRAINS_VILLE) for (const [v, a, s, cote] of TERRAINS_VILLE[type]) { const V = VILLES.find(q => q.id === v), L = { id: v + ':' + type, type, cote, ville: V, demi: 20.5, fond: 47, nom: type === 'banque' ? 'Banque Sanu' : (type === 'mairie' ? 'Mairie ' : 'Clinique ') + de_(V.nom) }; repere(L, ARETES[a], s); L.sr = s; const c = L.pt(0, 25); L.x = c.x; L.z = c.z; V.lieux.push(L); TOUS_LIEUX.push(L); }
for (const e of ARETES) for (const q of e.sites) if (q.type in SERVICES) { q.nom = AVEC_NOM[q.type] ? AVEC_NOM[q.type] + hommage() : SERVICES[q.type]; q.sr = q.s; q.route = true; q.id = 'route:' + e.i + ':' + round(q.s); const { x, z } = q; repere(q, e, q.s); q.x = x; q.z = z; TOUS_LIEUX.push(q); }
/* chaque péage garde toujours le même nom */ for (const e of ARETES) for (const q of e.sites) if (q.type === 'douane') q.hom = hommage();
const lieu = id => { for (const v of VILLES) for (const l of v.lieux) if (l.id === id) return l; return null; };
const dansLieu = (l, x, z, m = 0) => { const [u, w] = l.uw(x, z); return abs(u) < (l.demi ? l.demi - 1.5 : LIEU_L / 2 - 1) + m && w > 5 - m && w < (l.fond || (l.type === 'garage' ? 97 : 74)) + m; };

/* ---- La hauteur des routes ---- */
const PONT_H = 7.4, BAC_H = 1.5, platsCases = new Map(), cleP = (i, j) => (i + 512) * 2048 + j + 512;
for (const p of PLATS) { p.h = relief(p.x, p.z); for (let i = floor((p.x - p.r2) / 256); i <= floor((p.x + p.r2) / 256); i++) for (let j = floor((p.z - p.r2) / 256); j <= floor((p.z + p.r2) / 256); j++) { const k = cleP(i, j); platsCases.has(k) ? platsCases.get(k).push(p) : platsCases.set(k, [p]); } }
for (const n of NOEUDS) n.h = relief(n.x, n.z);
/* deux carrefours voisins ne peuvent pas être trop décalés en hauteur : pas de rue trop raide */
for (let t = 0; t < 60; t++) for (const e of ARETES) if (e.ville) { const m = max(8, e.L - e.ta - e.tb - 12) * (e.vols ? .012 : .05), d = e.b.h - e.a.h; if (abs(d) > m) { const q = (abs(d) - m) * .5 * sign(d); e.a.h += q; e.b.h -= q; } }
function plats(x, z, h) { const l = platsCases.get(cleP(floor(x / 256), floor(z / 256))); if (l) for (const p of l) { const dx = x - p.x, dz = z - p.z, d = dx * dx + dz * dz; if (d < p.r2 * p.r2) h = mele(p.h, h, lisse(p.r, p.r2, sqrt(d))); } return h; }
for (const e of ARETES) {
  const n = e.n, H = e.H, moy = (A, w) => { const c = new Float32Array(n + 1); let s = 0, a = 0, b = -1; for (let i = 0; i <= n; i++) { while (b < min(n, i + w)) s += A[++b]; while (a < i - w) s -= A[a++]; c[i] = s / (b - a + 1); } return c; };
  const base = new Float32Array(n + 1); for (let i = 0; i <= n; i++) base[i] = relief(e.X[i], e.Z[i]); let c = e.ville ? moy(base, 5) : moy(moy(base, 24), 10);
  if (!e.ville) for (let i = 0; i <= n; i++) { const d = min(i, n - i) * e.pas; c[i] = plats(e.X[i], e.Z[i], mele(base[i], c[i], lisse(0, 260, d))); }
  /* la chaussée est plate devant un dépôt, un garage, une station */
  const lots = e.ville ? e.ville.lieux.filter(l => l.e === e).sort((a, b) => a.s - b.s) : [], G = []; for (const l of lots) { const g = G[G.length - 1]; const q = l.demi ? 20 : 0; if (g && l.s - q - g.b < 130) { g.b = max(g.b, l.s + q); g.l.push(l); } else G.push({ a: l.s - q, b: l.s + q, l: [l] }); }
  for (const g of G) { const m = (g.a + g.b) / 2, h = c[serre(round(m / e.pas), 0, n)]; for (let i = 0; i <= n; i++) { const s = i * e.pas; c[i] = mele(h, c[i], lisse(40, 100, max(g.a - s, s - g.b, 0))); } }
  /* un pont est haut et droit, avec une rampe de chaque côté */
  for (const [a, b, np] of e.ponts) { const PH = np.startsWith('Bac') ? BAC_H : PONT_H, ra = min(110, a - 6 - e.ta - 6), rb = min(110, e.L - b - 6 - e.tb - 6), d = c.slice(); for (let i = 0; i <= n; i++) { const s = i * e.pas, t = s < a - 6 ? 1 - (a - 6 - s) / max(20, ra) : s > b + 6 ? 1 - (s - b - 6) / max(20, rb) : 1; if (t > 0) c[i] = t >= 1 ? PH + (PH > 3 ? .9 : 0) * sin(serre((s - a) / (b - a), 0, 1) * PI) : mele(d[i], PH, t * .85 + lisse(0, 1, t) * .15); } c = moy(c, 2); }
  for (let i = 0; i <= n; i++) { const s = i * e.pas; c[i] = mele(e.a.h, c[i], lisse(e.ta + 2, min(e.ta + 46, e.L - e.tb), s)); c[i] = mele(e.b.h, c[i], lisse(e.tb + 2, min(e.tb + 46, e.L - e.ta), e.L - s)); }
  /* jamais plus de 7,5 % de pente, 9 % en montagne */
  let haute = 0; if (!e.ville) for (let i = 0; i <= n; i += 20) haute = max(haute, massif(e.X[i], e.Z[i])); const m = (haute > 20 ? .09 : .075) * e.pas, bas = new Float32Array(n + 1), haut = new Float32Array(n + 1); for (let i = 0; i <= n; i++) c[i] = serre(c[i], max(e.a.h - m * i, e.b.h - m * (n - i)), min(e.a.h + m * i, e.b.h + m * (n - i)));
  bas.set(c); haut.set(c); for (let i = 1; i <= n; i++) { bas[i] = min(bas[i], bas[i - 1] + m); haut[i] = max(haut[i], haut[i - 1] - m); } for (let i = n - 1; i >= 0; i--) { bas[i] = min(bas[i], bas[i + 1] + m); haut[i] = max(haut[i], haut[i + 1] - m); } for (let i = 0; i <= n; i++) H[i] = (bas[i] + haut[i]) / 2;
}
for (const v of VOLS) {
  const [A, B] = v.bouts, G = v.S.map(s => { const a = A.d - s, b = B.d - (v.L - s), f = q => surRoute(q.e, q.sens > 0 ? max(a, b) : q.e.L - max(a, b)).h; return a > b ? (a > 24 ? f(A) : mele(v.n.h, f(A), max(0, a) / 24)) : b > 24 ? f(B) : mele(v.n.h, f(B), max(0, b) / 24); });
  const pa = serre(VOL_H / (A.d - 26), .068, .1), pb = serre(VOL_H / (B.d - 26), .068, .1), n = 60, h = s => min(VOL_H, max(0, s - 5) * pa, max(0, v.L - s - 5) * pb);
  v.S.forEach((s, i) => { let a = 0; for (let k = -n; k <= n; k++) a += h(s + k * 11 / n); v.H[i] = G[i] + a / (2 * n + 1); }); v.H[0] = G[0]; v.H[v.N] = G[v.N]; v.G = G;
  for (let t = 0; t < 3; t++) { for (let i = 1; i <= v.N; i++) v.H[i] = min(v.H[i], v.H[i - 1] + .1 * (v.S[i] - v.S[i - 1])); for (let i = v.N - 1; i >= 0; i--) v.H[i] = min(v.H[i], v.H[i + 1] + .1 * (v.S[i + 1] - v.S[i])); }
}
for (const l of TOUS_LIEUX) l.h = l.route ? l.plat.h : surRoute(l.e, l.s).h;
/* Le repérage rapide de la route la plus proche */
const CASE = 64, cases = new Map(), cle = (i, j) => (i + 4096) * 16384 + j + 4096;
for (const e of ARETES) for (let i = 0; i <= e.n; i++) {
  const k = cle(floor(e.X[i] / CASE), floor(e.Z[i] / CASE)); let l = cases.get(k); if (!l) cases.set(k, l = []); l.push(e.i * 8192 + i);
  if (i % 7 === 0) { const q = (floor(e.X[i] / 256) + 512) * 2048 + floor(e.Z[i] / 256) + 512; let m = eloigne.get(q); if (!m) eloigne.set(q, m = []); m.push(e.X[i], e.Z[i]); }
}
const surPont = (e, s, m = 0) => { for (const [a, b] of e.ponts) if (s > a - m && s < b + m) return true; return false; };

/* Le point de route le plus proche : distance d (comptée comme si la route avait deux files), écart latéral lat (positif à gauche du sens a vers b), position s */
function proche(x, z) {
  const cx = floor(x / CASE), cz = floor(z / CASE); let m = 1e9, b = -1;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = cases.get(cle(cx + i, cz + j)); if (l) for (let k = 0; k < l.length; k++) { const c = l[k], e = ARETES[c >> 13], n = c & 8191, d = (e.X[n] - x) ** 2 + (e.Z[n] - z) ** 2; if (d < m) { m = d; b = c; } } }
  if (b < 0) return null;
  const e = ARETES[b >> 13], n = b & 8191; let i = n, t = 0, md = 1e9, px = 0, pz = 0;
  for (const j of [n - 1, n]) { if (j < 0 || j >= e.n) continue; const ax = e.X[j], az = e.Z[j], ux = e.X[j + 1] - ax, uz = e.Z[j + 1] - az, w = serre(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz), 0, 1), qx = ax + ux * w, qz = az + uz * w, d = (x - qx) ** 2 + (z - qz) ** 2; if (d < md) { md = d; i = j; t = w; px = qx; pz = qz; } }
  const th = e.T[i] + tourne(e.T[i + 1] - e.T[i]) * t;
  const s = (i + t) * e.pas; return { e, s, d: max(0, sqrt(md) - e.k - med(e, s)), lat: (x - px) * cos(th) - (z - pz) * sin(th), h: mele(e.H[i], e.H[i + 1], t), th };
}
/* le carrefour sous un point, ou null */
const CASE_N = 96, noeudsPres = new Map(); for (const n of NOEUDS) if (n.R) for (let i = floor((n.x - n.R - 8) / CASE_N); i <= floor((n.x + n.R + 8) / CASE_N); i++) for (let j = floor((n.z - n.R - 8) / CASE_N); j <= floor((n.z + n.R + 8) / CASE_N); j++) { const k = cle(i, j); noeudsPres.has(k) ? noeudsPres.get(k).push(n) : noeudsPres.set(k, [n]); }
function carrefour(x, z, m = 0) {
  const l = noeudsPres.get(cle(floor(x / CASE_N), floor(z / CASE_N))); if (!l) return null;
  for (const n of l) { const dx = x - n.x, dz = z - n.z, d = dx * dx + dz * dz; if (d > (n.R + m) ** 2) continue; if (!n.poly) return n; let c = false; const P = n.poly; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > dz !== P[j][1] > dz && dx < (P[j][0] - P[i][0]) * (dz - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; if (c) return n; if (m) for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ux = P[i][0] - P[j][0], uz = P[i][1] - P[j][1], t = serre(((dx - P[j][0]) * ux + (dz - P[j][1]) * uz) / (ux * ux + uz * uz || 1), 0, 1); if ((dx - P[j][0] - ux * t) ** 2 + (dz - P[j][1] - uz * t) ** 2 < m * m) return n; } }
  return null;
}
/* la ville dont on est dans les limites, avec une marge */
const villeProche = (x, z, marge = 0) => { let b = null, m = 1e9; for (const v of VILLES) { const d = hypot(v.x - x, v.z - z); if (d < v.r + marge && d < m) { m = d; b = v; } } return b; };
const QUARTIERS = MALI.quartiers.map(([v, nom, x, z]) => ({ ville: VILLES[v], nom, x, z }));
const quartier = (x, z) => { let b = null, m = 260 * 260; for (const q of QUARTIERS) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < m) { m = d; b = q; } } return b; };

/* ---- Les maisons, rangées par carrés de 160 m ---- */
const T_CARRE = 160, CARRES = new Map(), cleC = (i, j) => (i + 2048) * 8192 + j + 2048;
const carre = (i, j, cree) => { const k = cleC(i, j); let c = CARRES.get(k); if (!c && cree) CARRES.set(k, c = { i, j, x: (i + .5) * T_CARRE, z: (j + .5) * T_CARRE, m: [], r: [], n: [], ville: null }); return c || null; };
const carreDe = (x, z, cree) => carre(floor(x / T_CARRE), floor(z / T_CARRE), cree);
const surSiege = m => TOUS_LIEUX.some(l => { if (!l.demi || abs(l.x - m.x) > 110 || abs(l.z - m.z) > 110) return false; const [u, w] = l.uw(m.x, m.z), r = max(m.w, m.d) * .6 + 1; return abs(u) < l.demi + r && w > -1 - r && w < l.fond + r; });
MALI.maisons.forEach(([x0, z0, t], v) => { const D = new DataView(octets(t)); for (let o = 0; o < D.byteLength; o += 8) { const q = D.getUint8(o + 7), m = { x: (x0 + D.getUint16(o, true)) / 10, z: (z0 + D.getUint16(o + 2, true)) / 10, th: D.getUint8(o + 4) / 256 * TAU, w: D.getUint8(o + 5) / 10, d: D.getUint8(o + 6) / 10, n: q >> 3, rang: q & 7 }; m.R = hypot(m.w, m.d) / 2; if (RONDS_NEUFS.some(i => hypot(NOEUDS[i].x - m.x, NOEUDS[i].z - m.z) < 36 + max(m.w, m.d) / 2) || surSiege(m)) continue; const c = carreDe(m.x, m.z, true); c.m.push(m); c.ville ||= VILLES[v]; } });
for (const e of ARETES) if (e.ville) for (let s = e.ta + 4; s < e.L - e.tb - 4; s += 8) { const p = surRoute(e, s), c = carreDe(p.x, p.z, true); c.r.push([e, s]); c.ville ||= e.ville; }
for (const n of NOEUDS) { const c = carreDe(n.x, n.z, true); c.n.push(n); c.ville ||= n.ville; }
const densite = (i, j) => { const c = CARRES.get(cleC(i, j)); return c ? min(1, c.m.length / 14) : 0; };
const urbain = (x, z) => { const u = x / T_CARRE - .5, v = z / T_CARRE - .5, i = floor(u), j = floor(v), a = u - i, b = v - j; return mele(mele(densite(i, j), densite(i + 1, j), a), mele(densite(i, j + 1), densite(i + 1, j + 1), a), b); };
/* y a-t-il une maison ou un dépôt ici ? */
function occupe(x, z, m = 0) {
  for (const l of lieuxPres(x, z)) { const [u, w] = l.uw(x, z); if (abs(u) < (l.demi || 38) + m && w > 0 && w < (l.fond || 97) + m) return true; }
  if (reserve(x, z, m)) return true;
  const i0 = floor((x - 14) / T_CARRE), i1 = floor((x + 14) / T_CARRE), j0 = floor((z - 14) / T_CARRE), j1 = floor((z + 14) / T_CARRE); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = CARRES.get(cleC(i, j)); if (c) for (const h of c.m) { const dx = x - h.x, dz = z - h.z; if (dx * dx + dz * dz > (h.R + m) ** 2) continue; const s = sin(h.th), k = cos(h.th); if (abs(dx * k - dz * s) < h.w / 2 + m && abs(dx * s + dz * k) < h.d / 2 + m) return true; } } return false;
}
/* ---- Les grands sites : monuments, parc, zoo, aéroport. Rien d'autre n'y pousse, le sol y est plat. ---- */
const SITES = [], sitesCases = new Map();
for (const [v, type, x, z, th, w, d] of MALI.monuments) { const q = { ville: VILLES[v], type, x: x / 10, z: z / 10, th, c: cos(th), s: sin(th), w: w / 2, l: d / 2 }; SITES.push(q); if (type === 'aero') SITES.push({ ...q, type: 'piste', x: q.x - q.s * 160, z: q.z - q.c * 160, w: 330, l: 122 }); }
for (const [e, s, type, nom, m] of MALI.portes || []) { const a = ARETES[e], p = surRoute(a, s / 10); (a.portes ||= []).push({ e: a, s: s / 10, type, nom, m, x: p.x, z: p.z, th: p.th }); if (m) (a.ilots ||= []).push({ s: s / 10, m, l: 8, t: 34 }); SITES.push({ ville: a.ville, type: 'porte', x: p.x, z: p.z, th: p.th, c: cos(p.th), s: sin(p.th), w: 21, l: 16 }); }
for (const q of SITES) { const R = hypot(q.w, q.l) + 62; for (let i = floor((q.x - R) / 128); i <= floor((q.x + R) / 128); i++) for (let j = floor((q.z - R) / 128); j <= floor((q.z + R) / 128); j++) { const k = cle(i, j); sitesCases.has(k) ? sitesCases.get(k).push(q) : sitesCases.set(k, [q]); } }
function reserve(x, z, m = 0) { const l = sitesCases.get(cle(floor(x / 128), floor(z / 128))); if (l) for (const q of l) { const a = x - q.x, b = z - q.z; if (abs(a * q.c - b * q.s) < q.w + m && abs(a * q.s + b * q.c) < q.l + m) return q; } return null; }
const lieuxCases = new Map(); for (const l of TOUS_LIEUX) { const c = l.pt(0, 50), R = l.demi ? 96 : 70, k0 = floor((c.x - R) / 128), k1 = floor((c.x + R) / 128), q0 = floor((c.z - R) / 128), q1 = floor((c.z + R) / 128); for (let i = k0; i <= k1; i++) for (let j = q0; j <= q1; j++) { const k = cle(i, j); lieuxCases.has(k) ? lieuxCases.get(k).push(l) : lieuxCases.set(k, [l]); } }
const RIEN = [], lieuxPres = (x, z) => lieuxCases.get(cle(floor(x / 128), floor(z / 128))) || RIEN;

/* le sol d'un site : le niveau de la rue devant lui, 20 cm plus bas */
const NEUFS = new Set(['aero', 'piste', 'hospitalite', 'martyrs', 'heros', 'qods', 'musee', 'parc', 'zoo', 'koulouba', 'tour1', 'tour2', 'tour3', 'tour4']);
for (const q of SITES) if (NEUFS.has(q.type)) { const d = q.type === 'piste' ? -160 - 39 : q.l + 10, p = proche(q.x + q.s * d * (q.type === 'piste' ? -1 : 1), q.z + q.c * d * (q.type === 'piste' ? -1 : 1)); q.h = (p ? p.h : relief(q.x, q.z)) + (q.type === 'piste' ? 0 : 0); }
{ const a = SITES.find(q => q.type === 'aero'), b = SITES.find(q => q.type === 'piste'); if (a && b) b.h = a.h; }
/* Bamako : la colline à sommet plat avec sa falaise rouge, et les bancs de sable du Niger */
const BKO = VILLES[0], dansColline = (x, z) => x > BKO.x - 3150 && x < BKO.x + 660 && z > BKO.z - 3150 && z < BKO.z + 750;
const mesaN = (h, x, z) => h < 30 ? h : mele(h, h + (bruit(x / 85 + 3, z / 85 + 8) - .5) * 9 + (bruit(x / 31, z / 31 + 4) - .5) * 3, lisse(30, 40, h));
function mesa(h, x, z) { const n = mesaN(h, x, z); return n < 34 ? n : n < 47.4 ? 34 + (n - 34) * 1.2 : n < 48.6 ? mele(50.1, 76, (n - 47.4) / 1.2) : 76 + (n - 48.6) * .1; }
function ile(x, z) { if (abs(x - BKO.x) > 4200 || abs(z - BKO.z) > 4200) return -9; const r = rive(x, z); if (r > -24) return -9; const u = x * .89 - z * .45, v = x * .45 + z * .89; return -4.6 + 6.3 * lisse(-24, -46, r) * lisse(.56, .7, bruit(u / 170 + 3, v / 58 + 11) * .8 + bruit(u / 46, v / 24) * .2); }
/* La hauteur du terrain dessiné (25 cm sous la chaussée) */
function hauteur(x, z, p) {
  let h = relief(x, z); const dr = distRoute(x, z), r = rive(x, z); if (dr > 70 && h > 30 && dansColline(x, z)) h = mele(h, mesa(h, x, z), lisse(70, 170, dr));
  if (dr > 40) h += (bruit(x / 260 + 90, z / 260 + 7) - .5) * 5 * lisse(40, 160, dr) * lisse(30, 200, r);
  if (dr > 45 && r > 60) { const M = massif(x, z); if (M) { let k = 1; for (const v of VILLES) k = min(k, lisse(v.r * 1.1, v.r * 1.8, hypot(x - v.x, z - v.z))); h += min(1, M / 34) * k * (lisse(.32, .8, bruit(x / 155 + 5, z / 155 + 12)) * 24 - 3) * lisse(45, 190, dr); } }          // collines à gravir, au bord des routes de montagne
  if (dr > 90 && r > 60) { const f = lisse(.6, .665, bruit(x / 1300 + 9, z / 1300 + 4)); if (f) { let k = 24; for (const v of VILLES) k = min(k, 24 * lisse(v.r * 1.15, v.r * 2.2, hypot(x - v.x, z - v.z))); h += f * k * lisse(90, 230, dr) * lisse(120, 420, r); } }          // plateaux et falaises, loin des routes, des villes et du fleuve
  if (dr > 32 && r > 40 && typeof dunes === 'function') { const d = dunes(x, z); if (d) { let k = lisse(32, 150, dr) * lisse(40, 160, r); for (const v of VILLES) { const q = hypot(x - v.x, z - v.z); if (q < v.r * 1.5) k *= lisse(v.r * .8, v.r * 1.5, q); } h += d * k; } }
  if (r > 14) h = max(h, 3.25); h = plats(x, z, h); if (p === undefined) p = dr < 110 ? proche(x, z) : null;
  if (p && p.d < 62) { let f = 1; for (const [a, b] of p.e.ponts) f = min(f, lisse(2, 14, max(a - p.s, p.s - b))); if (f) h = mele(h, mele(p.h - .25, h, lisse(13, 60, p.d)), f); }
  { const l = sitesCases.get(cle(floor(x / 128), floor(z / 128))); let b = 1; if (l) { let y = 0; for (const q of l) if (q.h !== undefined) { const a = x - q.x, c = z - q.z, u = max(abs(a * q.c - c * q.s) - q.w - 7, 0), w = max(abs(a * q.s + c * q.c) - q.l - 7, 0), k = lisse(0, q.type === 'piste' ? 60 : 48, hypot(u, w)); if (k < b) { b = k; y = q.h - .2; } } if (b < 1) h = mele(y, h, max(b, p ? lisse(11.4, 8.6, p.d) : 0)); } }
  const n = dr < 110 && carrefour(x, z, 7); if (n) h = n.h - .25;
  for (const l of lieuxPres(x, z)) if (!l.route) { const [u, w] = l.uw(x, z), d = max(abs(u) - (l.demi || 38), 4 - w, w - (l.fond || 98), 0); if (d < 22) h = mele(l.h - .25, h, lisse(1, 22, d)); }
  if (r < 14 && !(p && p.d < 11 && !surPont(p.e, p.s, 4))) h = min(h, mele(-4.6, 2.6, lisse(-24, 13, r)));
  if (r < -24) h = max(h, ile(x, z));
  return h;
}
/* Le sol sous une roue ou un pied ; y : la hauteur où l'on est déjà, pour savoir si l'on roule sur le pont d'un échangeur ou dessous */
let BAC = null;
/* hors de la route, le terrain est dessiné en triangles de 10 mètres : on roule et on marche exactement dessus */
const PAS_SOL = 10, noeudsSol = new Map();
function noeudSol(i, j) { const k = i * 131072 + j; let h = noeudsSol.get(k); if (h === undefined) { if (noeudsSol.size > 6000) noeudsSol.clear(); noeudsSol.set(k, h = hauteur(i * PAS_SOL, j * PAS_SOL)); } return h; }
function terrain(x, z) { const u = x / PAS_SOL, v = z / PAS_SOL, i = floor(u), j = floor(v), a = u - i, b = v - j, p = noeudSol(i + 1, j), q = noeudSol(i, j + 1); if (a + b <= 1) { const o = noeudSol(i, j); return o + (p - o) * a + (q - o) * b; } const o = noeudSol(i + 1, j + 1); return o + (q - o) * (1 - a) + (p - o) * (1 - b); }
function sol(x, z, y) {
  if (y !== undefined) { const q = volA(x, z); if (q && abs(q.lat) < VOL_L + .5 && y > q.h - 2.5) return q.h; if (BAC && y > BAC_H - 1.4) { const h = BAC.dessus(x, z); if (h !== null) return h; } }
  const p = proche(x, z); if (p && (p.d < 6.7 || p.e.larges && elargie(p)) && !(BAC && BAC.vide(p))) return p.h; const n = carrefour(x, z); if (n) return n.h;
  for (const l of lieuxPres(x, z)) { const [u, w] = l.uw(x, z); if (abs(u) < (l.demi || 36.5) && w > 5 && w < (l.fond || (l.route ? 76 : 97))) return l.h; }
  return terrain(x, z) + .04;
}

/* ---- L'itinéraire : le plus court chemin entre deux points posés sur des routes ---- */
const chemins = new Map();
function plusCourt(n) {      // depuis un carrefour vers tous les autres
  let r = chemins.get(n.i); if (r) return r; const N = NOEUDS.length, D = new Float64Array(N).fill(1e12), P = new Array(N).fill(null), F = new Uint8Array(N); D[n.i] = 0;
  for (;;) { let m = 1e12, k = -1; for (let i = 0; i < N; i++) if (!F[i] && D[i] < m) { m = D[i]; k = i; } if (k < 0) break; F[k] = 1; for (const b of NOEUDS[k].bras) { const v = autreBout(b.e, NOEUDS[k]).i, d = m + b.e.L * [1, 1, 1.02, 1.12, 1.35][b.e.cl] + 14; if (d < D[v]) { D[v] = d; P[v] = b; } } }
  chemins.set(n.i, r = { D, P }); return r;
}
function itineraire(e1, s1, e2, s2) {
  const fini = t => ({ t, L: t.reduce((s, r) => s + abs(r.a - r.de), 0), km: t.reduce((s, r) => s + abs(r.a - r.de) * r.e.kmm, 0) }); if (e1 === e2) return fini([{ e: e1, de: s1, a: s2 }]);
  let m = 1e12, b = null; for (const [v, d, o] of [[e1.a, s1, 0], [e1.b, e1.L - s1, e1.L]]) for (const [w, f, q] of [[e2.a, s2, 0], [e2.b, e2.L - s2, e2.L]]) { const L = d + f + plusCourt(v).D[w.i]; if (L < m) { m = L; b = [v, o, w, q]; } }
  const t = [], P = plusCourt(b[0]).P; let v = b[2]; while (v !== b[0]) { const r = P[v.i], e = r.e, de = r.sens > 0 ? 0 : e.L; t.unshift({ e, de, a: e.L - de, par: r.n }); v = r.n; }
  t.unshift({ e: e1, de: s1, a: b[1] }); t.push({ e: e2, de: b[3], a: s2, par: b[2] }); return fini(t);
}
/* Le trajet du GPS : on part dans le sens du camion, sans demi-tour au milieu d'une rue, et on évite les virages trop serrés pour une remorque */
function trajet(e1, s1, th, e2, s2) {
  const n = ARETES.length * 2, D = new Float64Array(n).fill(1e12), P = new Int32Array(n).fill(-1), F = new Uint8Array(n), axe = cos(th - surRoute(e1, s1).th), devant = axe >= 0 ? 1 : -1, retour = 900 * lisse(.3, .75, abs(axe)), id = (e, s) => e.i * 2 + (s > 0 ? 0 : 1); let m = 1e12, fin = null;
  for (const s of [1, -1]) { D[id(e1, s)] = (s > 0 ? e1.L - s1 : s1) + (s === devant ? 0 : retour); if (e1 === e2 && (s2 - s1) * s >= 0) { const c = abs(s2 - s1) + (s === devant ? 0 : retour); if (c < m) { m = c; fin = { u: -1, s }; } } }
  for (;;) {
    let u = -1, d = m; for (let i = 0; i < n; i++) if (!F[i] && D[i] < d) { d = D[i]; u = i; } if (u < 0) break; F[u] = 1; const e = ARETES[u >> 1], s = u & 1 ? -1 : 1, N = s > 0 ? e.b : e.a, b0 = N.bras.find(b => b.e === e && b.sens === -s);
    for (const b of N.bras) { if (b === b0 && N.type === 'croix') continue; const v = b === b0 ? 3 : abs(tourne(b.th - b0.th - PI)), c = d + 14 + (N.type === 'rond' || N.type === 'bout' ? (b === b0 ? 90 : 0) : v > 1.9 ? 240 : v > 1 ? 25 : 0); if (b.e === e2) { const q = c + (b.sens > 0 ? s2 : e2.L - s2); if (q < m) { m = q; fin = { u, s: b.sens }; } } const k = id(b.e, b.sens), q = c + b.e.L * [1, 1, 1.03, 1.15, 1.4][b.e.cl]; if (q < D[k]) { D[k] = q; P[k] = u; } }
  }
  if (!fin) return itineraire(e1, s1, e2, s2); const L = []; for (let u = fin.u; u >= 0; u = P[u]) L.unshift(u); const t = L.map((u, i) => { const e = ARETES[u >> 1], s = u & 1 ? -1 : 1; return { e, de: i ? (s > 0 ? 0 : e.L) : s1, a: s > 0 ? e.L : 0, par: i ? (s > 0 ? e.a : e.b) : null }; }); t.push({ e: e2, de: L.length ? (fin.s > 0 ? 0 : e2.L) : s1, a: s2, par: L.length ? (fin.s > 0 ? e2.a : e2.b) : null });
  return { t, L: t.reduce((s, r) => s + abs(r.a - r.de), 0), km: t.reduce((s, r) => s + abs(r.a - r.de) * r.e.kmm, 0) };
}
const kmEntre = (l1, l2) => max(1, round(itineraire(l1.e, l1.sr, l2.e, l2.sr).km));
const centreDe = v => v.centre ||= ((l = v.noeuds.filter(n => n.bras.length > 2)) => l.length ? l : v.noeuds.length ? v.noeuds : NOEUDS)().reduce((a, b) => hypot(b.x - v.x, b.z - v.z) < hypot(a.x - v.x, a.z - v.z) ? b : a);
const kmVilles = (a, b) => { const A = centreDe(a).bras[0], B = centreDe(b).bras[0]; return itineraire(A.e, A.sens > 0 ? 0 : A.e.L, B.e, B.sens > 0 ? 0 : B.e.L).km; };
const enVille = p => !!(p && p.e.ville && p.d < 60);
