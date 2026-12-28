'use strict';
/* La carte du GPS : routes autour du camion, itinéraire, ville. Sert à l'écran de la cabine et au petit GPS de l'interface. */
const Carte = {
  blocs: null,
  prepare() { this.eaux = EAUX.map(p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of p[0]) { a = min(a, x); b = min(b, z); c = max(c, x); d = max(d, z); } return { p, a, b, c, d }; }); this.blocs = []; for (const e of ARETES) for (let i = 0; i < e.n; i += 40) { const j = min(e.n, i + 40); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let k = i; k <= j; k++) { a = min(a, e.X[k]); c = max(c, e.X[k]); b = min(b, e.Z[k]); d = max(d, e.Z[k]); } this.blocs.push([e, i, j, a, b, c, d]); } },
  /* o : { x, z, th, r (mètres visibles vers l'avant), iti : [[x,z],…], but : {x,z}, nuit, points : [{x,z,c,t}] } */
  dessine(g, W, H, o) {
    if (!this.blocs) this.prepare(); const cx = W / 2, cy = H * (o.cy || .7), k = cy / o.r, s = sin(o.th), c = cos(o.th), R = o.r * 1.7, X = (x, z) => cx - ((x - o.x) * c - (z - o.z) * s) * k, Y = (x, z) => cy - ((x - o.x) * s + (z - o.z) * c) * k;
    g.fillStyle = '#1b222b'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f4560'; for (const p of this.eaux) if (p.a < o.x + R && p.c > o.x - R && p.b < o.z + R && p.d > o.z - R) { g.beginPath(); for (const r of p.p) r.forEach((q, i) => i ? g.lineTo(X(q[0], q[1]), Y(q[0], q[1])) : g.moveTo(X(q[0], q[1]), Y(q[0], q[1]))); g.fill('evenodd'); }
    const L = this.blocs.filter(b => b[3] < o.x + R && b[5] > o.x - R && b[4] < o.z + R && b[6] > o.z - R), N = NOEUDS.filter(n => n.type === 'rond' && hypot(n.x - o.x, n.z - o.z) < R + 40); g.lineCap = g.lineJoin = 'round'; const la = e => e.cl < 3 ? 1.25 : e.cl === 3 ? 1 : .8;
    for (const [m, l, f] of [[H * .06, 15 * k, '#0d1217'], [H * .04, 11 * k, '#5b6874']]) { g.strokeStyle = f; for (const [e, i, j] of L) { g.lineWidth = max(m, l) * la(e); const p = max(1, floor(9 / e.pas)); g.beginPath(); for (let n = i; ; n = min(j, n + p)) { const x = X(e.X[n], e.Z[n]), y = Y(e.X[n], e.Z[n]); n === i ? g.moveTo(x, y) : g.lineTo(x, y); if (n === j) break; } g.stroke(); } g.lineWidth = max(m, l); for (const w of N) { g.beginPath(); g.arc(X(w.x, w.z), Y(w.x, w.z), 19 * k, 0, TAU); g.stroke(); } }
    if (o.iti && o.iti.length > 1) { g.lineWidth = max(H * .045, 13 * k); g.strokeStyle = o.c || '#2447ff'; g.beginPath(); o.iti.forEach((p, i) => i ? g.lineTo(X(p[0], p[1]), Y(p[0], p[1])) : g.moveTo(X(p[0], p[1]), Y(p[0], p[1]))); g.stroke(); }
    const q = o.q ? o.q * .75 : H / 200; for (const p of o.points || []) { const x = X(p.x, p.z), y = Y(p.x, p.z); if (x < 9 * q || y < 9 * q || x > W - 9 * q || y > H - 9 * q) continue; picto(g, p.k, x, y, 11 * q, p.c); }
    if (o.but) { let x = X(o.but.x, o.but.z), y = Y(o.but.x, o.but.z); const m = 14 * q; x = serre(x, m, W - m); y = serre(y, m, H - m); g.fillStyle = '#e0301e'; g.beginPath(); g.arc(x, y, 9 * q, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 4 * q, 0, TAU); g.fill(); }
    g.save(); g.translate(cx, cy); g.fillStyle = '#ff2a1a'; g.strokeStyle = '#fff'; g.lineWidth = 2 * q; g.beginPath(); g.moveTo(0, -15 * q); g.lineTo(11 * q, 12 * q); g.lineTo(0, 6 * q); g.lineTo(-11 * q, 12 * q); g.closePath(); g.stroke(); g.fill(); g.restore();
  },
};
