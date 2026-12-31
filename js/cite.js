'use strict';
/* Les villes faites dans Blender : une cinquantaine de maisons, boutiques et immeubles, posés sur les vraies parcelles.
   Près du camion, le vrai modèle, dessiné par lots. Plus loin, une boîte légère qui porte la photo de la même façade :
   les deux échangent leur place à la même distance, le téléphone dessine donc peu de choses à la fois.
   Repère d'un modèle : x à droite vu de la rue, z en haut, façade au bord de la parcelle. */
const Cite = {
  R: 110, pas: 9, om: 44, M: [], par: {}, I: [], L: [], x: 1e9, z: 1e9, extras: new Set(), pret: false, base: 'modeles/ville/',
  uni: { nuitC: { value: 0 }, cielC: { value: null }, camV: { value: null }, detail: { value: null }, masque: { value: null } },
  /* ---- lecture du fichier des modèles ---- */
  lit(buf) {
    const n = new DataView(buf).getUint32(0, true), T = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    for (const m of T) {
      let p = 4 + n + m.o; const nv = m.nv, prend = (K, k) => { const a = new K(buf, p, k); p += a.byteLength; return a; }, V = prend(Int16Array, nv * 4), U = prend(Uint16Array, nv * 2), N = prend(Int8Array, nv * 4), C = prend(Uint8Array, nv * 4), E = prend(Uint8Array, nv * 4), I = prend(Uint16Array, m.nt * 3), P = new Float32Array(nv * 3), Q = new Int8Array(nv * 4);
      for (let i = 0; i < nv; i++) { P[i * 3] = V[i * 4] / 250; P[i * 3 + 1] = V[i * 4 + 2] / 250; P[i * 3 + 2] = -V[i * 4 + 1] / 250; Q[i * 4] = N[i * 4]; Q[i * 4 + 1] = N[i * 4 + 2]; Q[i * 4 + 2] = -N[i * 4 + 1]; }
      const g = m.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(U), 2, true)); g.setAttribute('coul', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); g.setAttribute('ex', new THREE.BufferAttribute(new Uint8Array(E), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1));
    }
    return T;
  },
  async charge() {
    const F = new THREE.TextureLoader(), im = async (n, srgb, rep) => { const t = await F.loadAsync(this.base + n + '.webp'); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
    const [b, pl, de, lo, ma] = await Promise.all([fetch(this.base + 'ville.bin').then(r => { if (!r.ok) throw Error('ville.bin'); return r.arrayBuffer(); }), im('planche', 1), im('detail', 0, 1), im('loin', 1), im('masque')]);
    this.M = this.lit(b); this.M.forEach((m, i) => { this.par[m.n] = m; m.i = i; }); this.uni.detail.value = de; this.uni.masque.value = ma; this.uni.camV.value = new THREE.Vector3(1e9, 1e9, 0); this.uni.cielC.value ||= new THREE.Color(.5, .6, .7); this.mat = this.matiere(pl); this.matLoin = this.matiereLoin(lo); this.pret = true;
  },
  /* ---- matières ---- */
  NUIT: 'vec3 lueurC(float n,float g,float s){return (n>0.?smoothstep(.44,.56,n+(s-.5)*.5):0.)*vec3(1.3,.92,.52)+g*vec3(1.15,1.,.82);}\n',
  VERRE: 'if(verreC>.4){vec3 nv=normalize(vNormal),vd=normalize(vViewPosition),rf=reflect(-vd,nv);float up=dot(rf,(viewMatrix*vec4(0.,1.,0.,0.)).xyz),fr=pow(1.-max(0.,dot(nv,vd)),3.);outgoingLight=mix(outgoingLight,cielC*mix(.42,1.05,smoothstep(-.05,.35,up)),(.12+.5*fr)*verreC);}\n#include <opaque_fragment>',
  matiere(map) {
    const m = new THREE.MeshLambertMaterial({ map }), U = this.uni; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { nuitC: U.nuitC, cielC: U.cielC, detail: U.detail }); const V = 'varying vec3 vC,vQ,vNl;varying vec4 vE;varying float vAo,vSe;\n';
      s.vertexShader = 'attribute vec4 coul,ex,tI;\n' + V + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=pow(coul.rgb,vec3(2.2))*mix(vec3(1.),tI.rgb,ex.x);vAo=coul.a;vE=ex;vQ=position;vNl=normal;vSe=tI.a;');
      s.fragmentShader = 'uniform sampler2D detail;uniform float nuitC;uniform vec3 cielC;\n' + V + this.NUIT + s.fragmentShader.replace('#include <map_fragment>', `vec4 tx=texture2D(map,vMapUv);vec3 nl=abs(vNl);float pa=floor(vE.y*3.+.5),verreC=vE.w;vec2 qd=nl.y>.6?(pa>2.5&&nl.z<nl.x?vQ.zx:vQ.xz):nl.x>nl.z?vQ.zy:vQ.xy;vec3 dt=texture2D(detail,qd*.25).rgb;float fd=pa<.5?.5:pa<1.5?dt.r:pa<2.5?dt.g:dt.b;diffuseColor.rgb*=tx.rgb*vC*(.35+1.3*fd)*vAo;`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=tx.rgb*nuitC*lueurC(vE.z<.5?vE.z*2.:0.,vE.z<.5?0.:vE.z*2.-1.,vSe);').replace('#include <opaque_fragment>', this.VERRE);
    }; m.customProgramCacheKey = () => 'cite'; return m;
  },
  matiereLoin(map) {
    const m = new THREE.MeshLambertMaterial({ map }), U = this.uni; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { nuitC: U.nuitC, masque: U.masque, camV: U.camV }); s.vertexShader = 'attribute vec4 tI;attribute vec2 milieu;uniform vec3 camV;varying vec4 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=tI;if(distance(milieu,camV.xy)<camV.z)transformed=vec3(milieu.x,-900.,milieu.y);');
      s.fragmentShader = 'uniform sampler2D masque;uniform float nuitC;varying vec4 vT;\n' + this.NUIT + s.fragmentShader.replace('#include <map_fragment>', 'vec3 tx=texture2D(map,vMapUv).rgb,mq=texture2D(masque,vMapUv).rgb;diffuseColor.rgb*=tx*mix(vec3(1.),vT.rgb,mq.r);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=tx*nuitC*lueurC(mq.g,mq.b,vT.a);');
    }; m.customProgramCacheKey = () => 'citeLoin'; return m;
  },
  /* ---- les quartiers sont serrés : entre les maisons relevées sur la vraie carte, on en ajoute dans les parcelles vides, alignées sur leurs voisines ---- */
  comble(c) {
    if (c.plein) return; c.plein = true; const v = c.ville, L = c.m; if (!v || L.length < 5) return; const x0 = c.i * T_CARRE, z0 = c.j * T_CARRE, but = min(74, round(L.length * 1.75) + 4), D = [[12, 12], [12, 9], [9, 12], [9, 9], [15, 12], [12, 10]];
    for (let i = 0; i < L.length && L.length < but; i++) {
      const h = L[i], S = sin(h.th), C = cos(h.th); for (let q = 0; q < 4 && L.length < but; q++) {
        const [w, d] = D[floor(des(h.x + q * 11, h.z) * 6)], g = 1.6 + des(h.z, h.x + q * 5) * 3.2, a = q < 2 ? (q ? 1 : -1) * ((h.w + w) / 2 + g) : (des(h.x, q) - .5) * 3, b = q < 2 ? (h.d - d) / 2 : (q > 2 ? 1 : -1) * ((h.d + d) / 2 + g + 1), x = h.x + C * a + S * b, z = h.z - S * a + C * b, R = hypot(w, d) / 2;
        if (x < x0 + R || x > x0 + T_CARRE - R || z < z0 + R || z > z0 + T_CARRE - R) continue; const p = proche(x, z); if (p && p.d < R + 9 || carrefour(x, z, R + 4) || rive(x, z) < 22 || occupe(x, z, 3.2)) continue;
        let ok = true; for (const [u, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) { const X = x + C * u * w / 2 + S * k * d / 2, Z = z - S * u * w / 2 + C * k * d / 2; if (occupe(X, Z, 1.1)) { ok = false; break; } } if (!ok || L.some(o => { const dx = o.x - x, dz = o.z - z; return abs(dx * C - dz * S) < w / 2 + .8 && abs(dx * S + dz * C) < d / 2 + .8; })) continue;
        const th = des(x, z) < .8 ? h.th : h.th + PI, e = des(z * 3, x); L.push({ x, z, th, w, d, n: e < .8 ? 1 : 2, rang: 3, R });
      }
    }
  },
  /* ---- quel modèle sur quelle parcelle ---- */
  CLAIRS: [0xf3e6c8, 0xe6bd86, 0xf5efe2, 0xdfa968, 0xf0dcb4, 0xe9cfa0, 0xf7f1e6, 0xd99a5c],
  fiche(m, v) {
    v = m.v || v; aspect(m, v); const R = m.tr, a = des(m.x * 1.7 + 3, m.z * 2.3), b = des(m.z * 3.1, m.x * 1.3 + 9), t = des(m.x * 5.3, m.z * 7.7); let n = m.n, c = m.c, M = null;
    /* le long des grandes avenues, près du centre, les immeubles montent */
    if (!m.mod && !m.rang && !m.banco && n < 6 && min(m.w, m.d) > 8.5 && m.w > 10.5 && v.t >= 1) { const q = proche(m.x + sin(m.th) * (m.d / 2 + 9), m.z + cos(m.th) * (m.d / 2 + 9)), k = 1 - hypot(m.x - v.x, m.z - v.z) / (v.r * (v.t > 2 ? .8 : .45)); if (q && q.e.cl < 3 && k > 0) { const h = v.t > 2 ? .75 : v.t > 1 ? .34 : .12, u = a * 1.0001; if (u < h * min(1, k * 1.9)) { const w = u / (h * min(1, k * 1.9)); n = max(n, v.t > 2 ? w < .10 ? 7 : w < .28 ? 6 : w < .55 ? 5 : w < .8 ? 4 : 3 : w < .25 && v.t > 1 ? 4 : 3); } } }
    const fam = n > 7 ? 'tour' : n > 3 ? 'imm' : m.banco ? 'banco' : null, L = m.mod ? [this.par[m.mod]] : this.M.filter(q => {
      if (q.fam === 'repere' || q.w > m.w * 1.36 || q.w < m.w * .70 || q.d > m.d * 1.42 || q.d < m.d * .62) return false;
      if (fam === 'tour') return q.fam === 'tour'; if (fam === 'imm') return q.fam === 'imm' && abs(q.e - n) <= 1 && q.e > 3; if (fam === 'banco') { if (q.fam !== 'banco' || q.e !== min(n, 2)) return false; if (q.rue && m.rang) return false; if (q.grenier) return v.t < 2 && R.pics; if (q.pierre) return R.surnom && /333|Askia/.test(R.surnom); if (q.rouge) return R.pics && R.tole; if (q.pics) return R.pics > 0; return true; }
      if (q.fam === 'banco' || q.fam === 'tour' || q.e !== n || q.fam === 'imm' && m.rang) return false; if (m.rang ? q.rue : !q.rue && b < .72) return false; if (q.tole && !m.pente && q.fam === 'low') return false; if (m.pente && m.rang && !q.tole && n === 1 && t < .8) return false; if (q.chantier && t > .3) return false; return true;
    });
    if (!L.length) { const e = min(n, m.banco ? 2 : 3); let bo = 1e9; for (const q of this.M) { if (q.fam === 'repere' || q.fam === 'pub' || (m.banco ? q.fam !== 'banco' : q.fam === 'banco') || n < 8 && q.fam === 'tour' || (m.rang && q.rue) || q.chantier || q.grenier) continue; const s = abs(Math.log(q.w / m.w)) * 3 + abs(Math.log(q.d / m.d)) * 2 + abs(q.e - (n > 3 ? n : e)) * .7 + des(q.i * 7 + m.x, m.z) * .5; if (s < bo) { bo = s; M = q; } } } else M = L[floor(b * 991) % L.length];
    if (!m.mod && !m.banco) c = M.fam === 'imm' || M.fam === 'tour' ? this.CLAIRS[floor(t * 997) % 8] : t < .3 ? this.CLAIRS[floor(t * 997) % 8] : c; const k = { M, c, sx: m.w / M.w, sz: m.d / M.d, sy: m.mod ? 1 : M.fam === 'tour' ? serre(n / M.e, .8, 1.25) : .96 + a * .1, g: b, t: teinte(c).map((q, i) => serre(mele(q, [.92, .80, .62][i], M.fam === 'banco' ? .16 : .24) * (1.04 + t * .12), 0, 1)) }; return m.k = k;
  },
  /* où la maison touche le sol */
  pose(m, k) {
    const S = sin(m.th), C = cos(m.th), h = (a, b) => hauteur(m.x + C * a + S * b, m.z - S * a + C * b), y = m.y ?? h(0, m.d / 2 + .6) - .05, bas = min(h(-m.w / 2, -m.d / 2), h(m.w / 2, -m.d / 2), h(-m.w / 2, m.d / 2), h(m.w / 2, m.d / 2)), X = m.x + S * m.d / 2, Z = m.z + C * m.d / 2;
    k.y = y; k.bas = bas; k.m = [C * k.sx, 0, -S * k.sx, 0, 0, k.sy, 0, 0, S * k.sz, 0, C * k.sz, 0, X, y, Z, 1]; if (bas < y - .22) k.s = [C * (m.w + .2), 0, -S * (m.w + .2), 0, 0, y - bas + .35, 0, 0, S * (m.d + .2), 0, C * (m.d + .2), 0, X + S * .1, bas - .3, Z + C * .1, 1];
  },
  lot(i, n) {
    const g = i < 0 ? this.gSocle() : this.M[i].geo, a = this.I[i + 1], M = new THREE.InstancedMesh(g.clone ? Object.assign(new THREE.BufferGeometry(), { index: g.index, attributes: { ...g.attributes } }) : g, this.mat, n); M.geometry.setAttribute('tI', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); M.frustumCulled = false; M.castShadow = M.receiveShadow = true; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); M.geometry.attributes.tI.setUsage(THREE.DynamicDrawUsage); M.count = 0; M.nb = M.nO = 0; M.name = 'cite' + i;
    /* seules les maisons proches entrent dans la carte des ombres */
    M.onBeforeShadow = () => { M.count = M.nO; }; M.onAfterShadow = () => { M.count = M.nb; };
    if (a) { M.instanceMatrix.array.set(a.instanceMatrix.array); M.geometry.attributes.tI.array.set(a.geometry.attributes.tI.array); M.nb = a.nb; M.nO = a.nO; this.scene.remove(a); a.geometry.attributes = { tI: a.geometry.attributes.tI }; a.geometry.index = null; a.geometry.dispose(); a.dispose(); } this.scene.add(M); return this.I[i + 1] = M;
  },
  gSocle() { if (this.gS) return this.gS; const g = this.gS = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, -.5), n = g.attributes.position.count; g.setAttribute('coul', new THREE.BufferAttribute(new Uint8Array(n * 4).map((_, i) => [196, 186, 170, 225][i % 4]), 4, true)); g.setAttribute('ex', new THREE.BufferAttribute(new Uint8Array(n * 4).map((_, i) => [40, 85, 0, 0][i % 4]), 4, true)); const b = this.blanc(); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => b[i % 2]), 2)); return g; },
  blanc() { const g = this.M[0].geo.attributes.uv; return [g.getX(0), g.getY(0)]; },
  /* ---- à chaque pas du camion : la liste des maisons proches ---- */
  suit(p, tout) {
    if (!this.pret || !this.scene) return; if (!tout && hypot(p.x - this.x, p.z - this.z) < this.pas && this.R === this.r0) return this.tri(p); const x = this.x = p.x, z = this.z = p.z, R = this.r0 = this.R, R2 = R * R, L = this.L; L.length = 0;
    const voit = (l, v) => { for (const m of l) { const a = m.x - x, b = m.z - z, d = a * a + b * b; if (d < R2) { m.d2 = d; if (!m.k) this.fiche(m, v); if (!m.k.m) this.pose(m, m.k); L.push(m); } } };
    for (let i = floor((x - R - 12) / T_CARRE); i <= floor((x + R + 12) / T_CARRE); i++) for (let j = floor((z - R - 12) / T_CARRE); j <= floor((z + R + 12) / T_CARRE); j++) { const c = CARRES.get(cleC(i, j)); if (c && c.ville && c.m.length) { this.comble(c); voit(c.m, c.ville); } }
    for (const e of this.extras) if (abs(e.x - x) < R + 260 && abs(e.z - z) < R + 260) voit(e.m, e.v); L.sort((a, b) => a.d2 - b.d2);
    this.uni.camV.value.set(x, z, R); this.dV = null; this.tri(p);
  },
  /* parmi elles, celles que la caméra regarde : rien n'est dessiné dans le dos du chauffeur. v : direction du regard, rien si les rétroviseurs dessinent aussi derrière */
  tri(p) {
    const D = this.sansTri ? null : Gens.regard, L = this.L; let dx = 0, dz = 0, k = -2; if (D) { const h = hypot(D.x, D.z); if (h > .5) { dx = D.x / h; dz = D.z / h; const t = Math.tan(cam.fov * PI / 360) * cam.aspect; k = cos(min(PI, Math.atan(t) + .2 + (abs(D.y) > .35 ? .3 : 0))); } }
    const o = this.dV; if (o && o.L === L.length && (k === -2 ? o.k === -2 : o.k !== -2 && abs(o.k - k) < .03 && o.dx * dx + o.dz * dz > .9985) && hypot(p.x - o.x, p.z - o.z) < 3) return; this.dV = { L: L.length, k, dx, dz, x: p.x, z: p.z };
    for (const M of this.I) if (M) M.nb = M.nO = 0; const O2 = this.om * this.om;
    const met = (i, m, t, g, d) => { let M = this.I[i + 1] || this.lot(i, i < 0 ? 24 : 24); if (M.nb >= M.instanceMatrix.count) M = this.lot(i, M.instanceMatrix.count * 2); const n = M.nb++; M.instanceMatrix.array.set(m, n * 16); const A = M.geometry.attributes.tI.array; A[n * 4] = t[0]; A[n * 4 + 1] = t[1]; A[n * 4 + 2] = t[2]; A[n * 4 + 3] = g; if (d < O2) M.nO = M.nb; };
    for (const m of L) { const a = m.x - p.x, b = m.z - p.z, d = hypot(a, b), r = hypot(m.w, m.d) / 2 + 3; if (k > -2 && d > r + 16 && (a * dx + b * dz) / d < cos(min(PI, Math.acos(k) + Math.asin(min(1, r / d))))) continue; const q = m.k; met(q.M.i, q.m, q.t, q.g, m.d2); if (q.s) met(-1, q.s, q.t, 0, m.d2); }
    for (const M of this.I) if (M) { M.count = M.nb; M.visible = M.nb > 0; if (M.nb) for (const [A, q] of [[M.instanceMatrix, 16], [M.geometry.attributes.tI, 4]]) { A.clearUpdateRanges(); A.addUpdateRange(0, M.nb * q); A.needsUpdate = true; } }
  },
  /* ---- les mêmes maisons, vues de loin. l : [{ m: maisons, ville }] ---- */
  loin(l) {
    let n = 0; for (const c of l) for (const m of c.m) { if (!m.k) this.fiche(m, c.ville); const M = m.k.M; if (M.nf === undefined) M.nf = M.lo.reduce((a, b) => a + (b[6] === 'b' ? 'vdgrh'.split('').filter(f => b[7][f] || this.repli(b, f)).length : b[6] === 'c' ? 4 : 4), 0); n += M.nf + 4; }
    const P = new Float32Array(n * 12), N = new Int8Array(n * 16), U = new Uint16Array(n * 8), T = new Uint8Array(n * 16), O = new Float32Array(n * 8), I = new (n * 4 > 65535 ? Uint32Array : Uint16Array)(n * 6); let q = 0;
    for (const c of l) for (const m of c.m) {
      const k = m.k; if (!k.m) this.pose(m, k); const A = k.m, t = [k.t[0] * 255, k.t[1] * 255, k.t[2] * 255, k.g * 255], S = sin(m.th), C = cos(m.th);
      const face = (pts, nx, ny, nz, uv, b) => { for (let i = 0; i < 4; i++) { const [a, d, h] = pts[i], w = -d; P[q * 12 + i * 3] = A[0] * a + A[8] * w + A[12]; P[q * 12 + i * 3 + 1] = A[5] * h + A[13]; P[q * 12 + i * 3 + 2] = A[2] * a + A[10] * w + A[14]; N[q * 16 + i * 4] = (C * nx - S * ny) * 127; N[q * 16 + i * 4 + 1] = nz * 127; N[q * 16 + i * 4 + 2] = (-S * nx - C * ny) * 127; U[q * 8 + i * 2] = uv[i][0] * 65535; U[q * 8 + i * 2 + 1] = uv[i][1] * 65535; T.set(t, q * 16 + i * 4); O[q * 8 + i * 2] = m.x; O[q * 8 + i * 2 + 1] = m.z; } I.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6); q++; };
      const pl = r => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
      for (const b of k.M.lo) { const [x0, x1, y0, y1, z0, z1, g, F] = b;
        if (g === 'b' || g === 'c') { const Z0 = z0 === 0 ? 0 : z0; for (const f of g === 'c' ? 'vdgr' : 'vdgrh') { const r = F[f] || (g === 'c' ? F.v : this.repli(b, f)); if (!r) continue; const u = pl(r); if (f === 'v') face([[x0, y0, Z0], [x1, y0, Z0], [x1, y0, z1], [x0, y0, z1]], 0, -1, 0, u); else if (f === 'd') face([[x1, y0, Z0], [x1, y1, Z0], [x1, y1, z1], [x1, y0, z1]], 1, 0, 0, u); else if (f === 'g') face([[x0, y1, Z0], [x0, y0, Z0], [x0, y0, z1], [x0, y1, z1]], -1, 0, 0, u); else if (f === 'r') face([[x1, y1, Z0], [x0, y1, Z0], [x0, y1, z1], [x1, y1, z1]], 0, 1, 0, u); else face([[x0, y0, z1 - (z1 - z0 > 1.4 ? .6 : 0)], [x1, y0, z1 - (z1 - z0 > 1.4 ? .6 : 0)], [x1, y1, z1 - (z1 - z0 > 1.4 ? .6 : 0)], [x0, y1, z1 - (z1 - z0 > 1.4 ? .6 : 0)]], 0, 0, 1, u); } }
        else { const h = F.h, p = F.d, v = (h[1] + h[3]) / 2, ym = (y0 + y1) / 2, e = (y1 - y0) / 2, w = z1 - z0, s = hypot(e, w); face([[x0, y0, z0], [x1, y0, z0], [x1, ym, z1], [x0, ym, z1]], 0, -w / s, e / s, [[h[0], h[1]], [h[2], h[1]], [h[2], v], [h[0], v]]); face([[x1, y1, z0], [x0, y1, z0], [x0, ym, z1], [x1, ym, z1]], 0, w / s, e / s, [[h[2], h[3]], [h[0], h[3]], [h[0], v], [h[2], v]]); const um = (p[0] + p[2]) / 2; face([[x1 - .4, y0, z0], [x1 - .4, y1, z0], [x1 - .4, ym, z1], [x1 - .4, ym, z1]], 1, 0, 0, [[p[0], p[1]], [p[2], p[1]], [um, p[3]], [um, p[3]]]); face([[x0 + .4, y1, z0], [x0 + .4, y0, z0], [x0 + .4, ym, z1], [x0 + .4, ym, z1]], -1, 0, 0, [[p[2], p[1]], [p[0], p[1]], [um, p[3]], [um, p[3]]]); }
      }
      if (k.s) { const B = this.M[0].lo[0], r = B[7].v, u = [(r[0] * 3 + r[2]) / 4, r[1] + (r[3] - r[1]) * .06], uu = [u, u, u, u], h = -(k.y - k.bas + .4) / k.sy, X = k.M.w / 2, D = k.M.d; face([[-X, 0, h], [X, 0, h], [X, 0, 0], [-X, 0, 0]], 0, -1, 0, uu); face([[X, 0, h], [X, D, h], [X, D, 0], [X, 0, 0]], 1, 0, 0, uu); face([[-X, D, h], [-X, 0, h], [-X, 0, 0], [-X, D, 0]], -1, 0, 0, uu); face([[X, D, h], [-X, D, h], [-X, D, 0], [X, D, 0]], 0, 1, 0, uu); }
    }
    const g = new THREE.BufferGeometry(), met = (k, A, s, e) => g.setAttribute(k, new THREE.BufferAttribute(A.subarray(0, q * 4 * s), s, e)); met('position', P, 3); met('normal', N, 4, true); met('uv', U, 2, true); met('tI', T, 4, true); met('milieu', O, 2); g.setIndex(new THREE.BufferAttribute(I.subarray(0, q * 6), 1)); const M = new THREE.Mesh(g, this.matLoin); M.name = 'citeLoin'; return M;
  },
  /* un groupe de maisons hors des villes (villages, hameaux) : les mêmes modèles, de près et de loin */
  *hameau(z, x, zz, l, R) {
    if (!l.length) return; if (!this.pret) { let n = 0; while (!this.pret && n++ < 900) yield; if (!this.pret) return; } const v = { id: 'hameau', nom: '', x, z: zz, r: 200, t: 0, terroir: R, lieux: [] }, E = { x, z: zz, m: l, v }; for (const m of l) { m.v = v; this.fiche(m, v); this.pose(m, m.k); yield; }
    z.g.add(this.loin([{ m: l, ville: v }])); this.extras.add(E); const av = z.enleve; z.enleve = () => { this.extras.delete(E); if (av) av(); };
  },
  /* une tour a la même photo sur ses quatre côtés */
  repli(b, f) { const F = b[7]; return F[f] || (f !== 'h' && b[1] - b[0] > .45 && b[3] - b[2] > .45 ? F.v : null); },
  jour(nuit, scene) { this.scene = scene; this.uni.nuitC.value = nuit; if (scene.fog) this.uni.cielC.value = scene.fog.color; },
};
