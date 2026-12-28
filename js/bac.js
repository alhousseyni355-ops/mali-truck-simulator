'use strict';
/* Le bac de Koriomé : entre Tombouctou et la rive sud il n'y a pas de pont, on traverse le Niger sur un bac à moteur. */
for (const e of ARETES) for (const [a, b, nom] of e.ponts) if (nom.startsWith('Bac') && !BAC) {
  const sa = a + 8, sb = b - 17, A = surRoute(e, sa), B = surRoute(e, sb), th = atan2(B.x - A.x, B.z - A.z), L = 15.3, W = 5.3, dx = sin(th), dz = cos(th); e.bac = true;
  BAC = {
    e, sa, sb, nom, th, L, W, A, B, x: 0, z: 0, k: 0, t: 0, va: 0, T: 34, g: null,
    quais: [{ x: A.x + dx * L, z: A.z + dz * L }, { x: B.x - dx * L, z: B.z - dz * L }],
    pose(t) { const [P, Q] = this.quais; this.t = t; this.x = mele(P.x, Q.x, t); this.z = mele(P.z, Q.z, t); if (this.g) this.g.position.set(this.x, 0, this.z); },
    local(x, z) { const a = x - this.x, b = z - this.z; return [a * cos(th) - b * sin(th), a * sin(th) + b * cos(th)]; },
    dessus(x, z) { const [u, w] = this.local(x, z); return abs(u) < W + .1 && abs(w) < L + .15 ? BAC_H : null; },
    vide(p) { return p.e === e && p.s > sa && p.s < sb; },
    /* rambardes, chaînes de bout, bord des rampes */
    murs(l) {
      const c = cos(th), s = sin(th), M = (x, z, u, w, a, b, C = c, S = s) => l.push({ x: x + u * C + w * S, z: z - u * S + w * C, c: C, s: S, w: a, l: b, y1: 6 }); for (const u of [-W, W]) M(this.x, this.z, u, 0, .22, L); const q = this.va ? -1 : this.t; if (q !== 0) { M(this.x, this.z, 0, -L, W, .2); M(A.x, A.z, 0, .2, 6, .25); } if (q !== 1) { M(this.x, this.z, 0, L, W, .2); M(B.x, B.z, 0, -.2, 6, .25); }
      for (const [s0, s1] of [[a - 12, sa], [sb, b + 10]]) for (let s = s0 + 2; s < s1; s += 4) { const p = surRoute(e, s); for (const u of [-6.3, 6.3]) M(p.x, p.z, u, 0, .2, 2.1, cos(p.th), sin(p.th)); }
    },
    abord(c, rem) { const m = [c.avant(4.6), c.avant(-1)]; if (rem) { const [x, z] = c.crochet(); m.push([x - sin(c.thR) * 12, z - cos(c.thR) * 12]); } return m.every(([x, z]) => { const [u, w] = this.local(x, z); return abs(u) < W - 1 && abs(w) < L; }); },
    part() { this.va = 1; this.n = 0; this.de = this.t; Son.klaxon(true, 1); setTimeout(() => Son.klaxon(false), 1100); },
    gens(l) { if (!this.g || !this.g.visible) return l; const c = cos(th), s = sin(th); return [...(l || []), ...this.monde.map(p => ({ ...p, x: this.x + p.u * c + p.w * s, z: this.z - p.u * s + p.w * c, y: BAC_H, th: th + p.a }))]; },
    monde: [[-4.4, 9, 1.4], [-4.5, 7.8, 1.9], [4.4, -8, -1.5], [4.5, -9.2, -1.2], [4.4, 4, -1.7], [-4.4, -3, 1.6]].map(([u, w, a], i) => ({ u, w, a, l: 0, v: 1, ph: i * 7 + 2, c: (i * 5) % 12, h: .94 + i % 3 * .05, f: i % 2 === 0 })),
    maj(dt, q, G) {
      const d = hypot(q.x - (A.x + B.x) / 2, q.z - (A.z + B.z) / 2); if (d > 1100) { if (this.g) this.g.visible = false; return; } if (!this.g) this.batir(); this.g.visible = true;
      if (this.va) {
        this.n += dt / this.T; const u = min(1, this.n), k = u * u * (3 - 2 * u), x = this.x, z = this.z; this.pose(this.de ? 1 - k : k); const mx = this.x - x, mz = this.z - z; G.c.x += mx; G.c.z += mz; this.ecume.material.opacity = .5 * sin(u * PI); this.ecume.scale.z = this.de ? -1 : 1; this.g.position.y = sin(this.n * 40) * .02;
        if (u >= 1) { this.va = 0; this.fait = true; this.ecume.material.opacity = 0; this.g.position.y = 0; Son.choc(.5); Ui.dire('Autre rive : avance doucement', 'bien'); G.lent(true); }
      } else if (this.dessus(q.x, q.z) === null) { this.fait = false; const t = hypot(q.x - A.x, q.z - A.z) < hypot(q.x - B.x, q.z - B.z) ? 0 : 1; if (t !== this.t && !G.attele) this.pose(t); else if (t !== this.t && !this.abord(G.c, true)) this.pose(t); }
      const o = [this.va || this.t !== 0 ? -1.25 : .04, this.va || this.t !== 1 ? -1.25 : .04]; this.volets.forEach((v, i) => { v.rotation.x += ((i ? o[1] : -o[0]) - v.rotation.x) * min(1, dt * 1.6); });
    },
    /* la barge : coque en acier, pont rainuré, rambardes, timonerie perchée, pneus de défense */
    batir() {
      const F = new Forge(), u = (g, p, c, r) => F.add('uni', g, { p, c, r }), bleu = 0x2c5d86, blanc = 0xe8e6dc, rouille = 0x7a4a34; F.add('mur', bloc(W * 2 + .5, 1.7, L * 2 - 2.6, .3, 1), { p: [0, .55, 0], c: 0x3f6d92, uv: [0, 0, 9, .6] }); F.add('mur', boite(W * 2 + .54, .5, L * 2 - 2.8), { p: [0, .12, 0], c: 0x8a4a38, uv: [0, 0, 9, .3] }); for (const s of [-1, 1]) F.add('mur', bloc(W * 2 + .4, .8, 2.4, .25, 1), { p: [0, 1.02, s * (L - 1.3)], c: 0x3f6d92, uv: [0, 0, 4, .4] });
      F.add('mur', boite(W * 2 - .3, .1, L * 2 - .3), { p: [0, BAC_H - .06, 0], c: 0x8d8a84, uv: [0, 0, 4, 11] }); for (let w = -L + .8; w < L; w += 1.1) u(boite(W * 2 - .8, .03, .07), [0, BAC_H, w], 0x55524d); for (const x of [-1.7, 1.7]) u(boite(.14, .02, L * 2 - 1), [x, BAC_H + .01, 0], 0xe0b63a);
      for (const s of [-1, 1]) { for (const h of [.5, 1, 1.45]) u(rond(.045, L * 2 - 1, 6), [s * W, BAC_H + h, 0], blanc, [PI / 2, 0, 0]); for (let w = -L + .6; w <= L; w += 2.05) u(rond(.055, 1.5, 6), [s * W, BAC_H + .72, w], blanc); for (let w = -L + 2; w < L; w += 3.4) u(new THREE.TorusGeometry(.42, .17, 7, 14), [s * (W + .4), .82, w], 0x1b1b1c, [0, PI / 2, 0]); }
      { const x = W + 1.15; F.add('mur', bloc(2, 1.4, 7, .2, 1), { p: [x, .6, 0], c: 0x3f6d92, uv: [0, 0, 3, .5] }); for (const a of [-.8, .8]) for (const b of [-1.6, 1.6]) u(rond(.07, 2.6, 6), [x + a, 2.5, b], blanc); u(boite(2.3, .12, 4), [x, 3.75, 0], blanc); F.add('mur', bloc(1.9, 1.05, 3.2, .06, 1), { p: [x, 4.3, 0], c: 0xefece2, uv: [0, 0, 2, .5] }); u(boite(1.78, .85, 3.08), [x, 5.2, 0], 0x1f2c34); for (const a of [-.92, .92]) for (const b of [-1.55, 0, 1.55]) u(boite(.1, .9, .1), [x + a, 5.2, b], blanc); u(bloc(2.4, .16, 3.9, .07, 1), [x, 5.7, 0], bleu); u(rond(.03, 2.6, 4), [x, 7, -1.5], 0xcccccc); DRAPEAU.forEach((c, i) => u(boite(.02, .6, .34), [x, 7.9, -1.33 + i * .34], c)); for (const b of [-2.6, 2.6]) { u(bloc(1.4, .9, 1.2, .1, 1), [x, 1.75, b], rouille); u(rond(.12, 2.2, 8), [x + .4, 3, b], 0x2a2a2a); } for (let i = 0; i < 6; i++) u(boite(.7, .05, .16), [x - 1.05, 1.7 + i * .38, 1.9], blanc); u(new THREE.TorusGeometry(.33, .09, 8, 18), [x - 1.02, 4.35, 0], 0xe0572a, [0, PI / 2, 0]); }
      const g = this.g = F.groupe(MAT); g.rotation.y = th; this.volets = [-1, 1].map(s => { const f = new Forge(); f.add('mur', boite(W * 2 - .8, .12, 2.6), { p: [0, 0, s * 1.3], c: 0x6f6c66, uv: [0, 0, 3, 1] }); for (let i = 0; i < 5; i++) f.add('uni', boite(W * 2 - 1, .05, .08), { p: [0, .07, s * (.4 + i * .48)], c: 0x4a4843 }); const v = f.groupe(MAT); v.position.set(0, BAC_H - .05, s * (L - .1)); v.rotation.x = 0; g.add(v); return v; });
      this.ecume = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 + 3, 26).rotateX(-PI / 2).translate(0, 0, -L - 10), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, map: toile(128, 256, (c, w, h) => { const r = hasard(5); for (let i = 0; i < 520; i++) { const y = r() * h, x = w / 2 + (r() - .5) * w * (.45 + .5 * y / h), a = (1 - y / h) * .5; c.fillStyle = `rgba(240,248,248,${a})`; c.beginPath(); c.ellipse(x, h - y, 2 + r() * 5, 1 + r() * 3, 0, 0, 7); c.fill(); } }) })); this.ecume.position.y = .1; g.add(this.ecume); this.pose(this.t); scene.add(g);
    },
  };
  BAC.pose(0);
}
Object.assign(Decor, {
  /* les deux embarcadères : rampe en béton, panneau, abri, étals et pirogues */
  *quaiBac(q) {
    const z = this.zone(), { F } = z, e = q.e, r = hasard(77); const U = (b, w) => w * b; for (const [s0, s1, d] of [[q.a - 14, BAC.sa, 1], [BAC.sb, q.b + 12, -1]]) {
      for (let s = s0; s < s1 - .1; s += 3) { const l = min(3, s1 - s), p = surRoute(e, s + l / 2), C = cos(p.th), S = sin(p.th); F.add('mur', boite(12.9, 3.2, l + .5), { p: [p.x, p.h - 1.66, p.z], r: [0, p.th, 0], c: 0xb9b0a2, uv: UV3(13, 3) }); for (const c of [-1, 1]) if (floor(s / 3) % 2) F.add('uni', bloc(.34, .75, .34, .06, 1), { p: [p.x + C * 6.25 * c, p.h + .3, p.z - S * 6.25 * c], r: [0, p.th, 0], c: floor(s / 6) % 2 ? 0xd8402c : 0xf0ede4 }); }
      const n = d > 0 ? s0 - 14 : s1 + 14, p = surRoute(e, n), at = (u, w) => { const v = surRoute(e, n - w * d); return { x: v.x + cos(v.th) * u * d, z: v.z - sin(v.th) * u * d, th: v.th + (d > 0 ? 0 : PI) }; }; yield;
      { const a = at(-9.2, 22), M = panneauTexte(1024, 384, (g, W, H) => { g.fillStyle = '#0f4f86'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, H - 28); ecrire(g, 'BAC DE KORIOMÉ', W / 2, 110, 104, '#fff', W - 80, 'center', 900); ecrire(g, 'Traversée du Niger', W / 2, 214, 66, '#cfe4f6', W - 80, 'center', 700); ecrire(g, 'Avancez au pas', W / 2, 306, 58, '#ffd45a', W - 80, 'center', 800); }); this.poteau(z, a, a.th + PI, 5.4, 2, hauteur(a.x, a.z), M, F, 1.6); z.textes.push({ material: M }); }
      /* abri d'attente */ { const a = at(14, 14), y = hauteur(a.x, a.z), P = (u, w) => [a.x + cos(a.th) * u + sin(a.th) * w, a.z - sin(a.th) * u + cos(a.th) * w]; for (const u of [-2.6, 2.6]) for (const w of [-4, 0, 4]) { const p = P(u, w); F.add('uni', rond(.09, 2.7, 5), { p: [p[0], y + 1.3, p[1]], c: 0x7a5a3c }); } F.add('paille', bloc(6.8, .3, 9.6, .1, 1), { p: [a.x, y + 2.75, a.z], r: [0, a.th, 0], c: 0xdcc08a, uv: [0, 0, 3, .6] }); const b = P(-1.8, 0); F.add('uni', boite(.5, .12, 7), { p: [b[0], y + .5, b[1]], r: [0, a.th, 0], c: 0x6b4a30 }); for (let i = 0; i < 5; i++) { const p = P(r() * 3 - 1.2, r() * 7 - 3.5); this.gens_(z, { x: p[0], z: p[1], y: y + .03 }, a.th + r() * 6, r, 0); } }
      for (let i = 0; i < 6; i++) { const a = at(-12 - r() * 5, -2 + i * 4.4), y = hauteur(a.x, a.z); if (y < .6) continue; F.add('uni', boite(1.9, .7, 1), { p: [a.x, y + .38, a.z], r: [0, a.th, 0], c: 0x8a6440 }); F.add('uni', rond(.04, 2.4, 5), { p: [a.x, y + 1.2, a.z], c: 0xdddddd }); F.add('uni', new THREE.ConeGeometry(1.5, .5, 8), { p: [a.x, y + 2.5, a.z], c: [0x2b78b8, 0xd9402c, 0xe8b52e, 0x2f8f55][i % 4] }); for (let k = 0; k < 6; k++) F.add('uni', new THREE.IcosahedronGeometry(.15, 0), { p: [a.x + cos(a.th) * (k - 2.5) * .28, y + .82, a.z - sin(a.th) * (k - 2.5) * .28], c: [0xe8912a, 0xb9b2a0, 0x7fa33a][i % 3] }); if (i % 2) this.gens_(z, { x: a.x - sin(a.th) * 1.3, z: a.z - cos(a.th) * 1.3, y: y + .03 }, a.th, r, 0); } yield;
    }
    const m = surRoute(e, q.s); for (let i = 0; i < 30; i++) { const x = m.x + (r() - .5) * 420, zz = m.z + (r() - .5) * 420, [u, w] = BAC.local(x, zz); if (rive(x, zz) > -10 || abs(u) < 17 && abs(w) < 260) continue; this.pirogue(F, x, zz, r() * 6, r() < .35 ? 1.7 : 1, r); } yield* this.televerse(); this.fin(z, F); return z;
  },
});
