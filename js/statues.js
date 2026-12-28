'use strict';
/* Les vrais monuments, modélisés d'après les photos. Chacun est dans son fichier, lu quand on approche, puis vidé de la carte graphique quand on s'éloigne. */
/* face : l'avant regarde la route qui arrive ; nu : pas de buissons */
const STATUES = {
  independance: { solides: [[0, 0, 4.4, 4.4]], buissons: 14, nuit: .34 },
  paix: { solides: [[-6.4, 0, 1.8, 1.5], [6.4, 0, 1.8, 1.5]], buissons: 12, nuit: .3 },
  afrique: { solides: [[0, 0, 7.4, 7.4]], nuit: .26 },
  nkrumah: { solides: [[0, 0, 3.4, 3.4]], buissons: 16, nuit: .3 },
  obelisque: { solides: [[0, 0, 6.6, 6.6]], nuit: .26 },
  sirene: { solides: [[0, 0, 6.2, 6.2]], nuit: .24 },
};
/* lumière rasante venue du sol, de deux côtés : le relief reste lisible la nuit */
const PROJECTEURS = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 nm = inverseTransformDirection(normal, viewMatrix); totalEmissiveRadiance *= .3 + .85 * max(dot(nm, vec3(.62, -.3, .72)), 0.) + .6 * max(dot(nm, vec3(-.74, -.28, -.61)), 0.);
  #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
    totalEmissiveRadiance *= vColor.rgb;
  #endif
  }`); };
const Statues = {
  p: {}, m: {},
  charge(k) {
    return this.p[k] ||= (async () => {
      let g; for (let i = 0; ; i++) try { g = await new ChargeurGLB().loadAsync(Ch.base + 'monuments/' + k + '.glb'); break; } catch (e) { if (i > 2) throw e; await new Promise(r => setTimeout(r, 900)); }
      const S = g.scene, M = new Set(), T = new Set(), nuit = (STATUES[k] || { nuit: .28 }).nuit; S.updateMatrixWorld(true);
      S.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; M.add(o.material); });
      for (const m of M) {
        const br = /^br/.test(m.name); m.envMapIntensity = br ? 1.5 : m.metalness > .2 ? 1 : .55; /* bronze plus clair, pour bien lire les visages au soleil */ if (br) { m.metalness = .25; m.color.multiplyScalar(m.name === 'bronze' ? 3 : 1.3); } if (m.transparent || m.alphaTest) { m.transparent = false; m.alphaTest = .42; m.depthWrite = true; }
        /* la nuit, des projecteurs au sol éclairent la pierre */ m.emissive.set(0xffe2b4); if (m.map) m.emissiveMap = m.map; else m.emissive.multiply(m.color); m.emissiveIntensity = 0; m.userData.nuit = br ? nuit * (m.name === 'bronze' ? 14 : 7) : nuit * 1.5; NUITS.push(m); m.onBeforeCompile = PROJECTEURS; m.customProgramCacheKey = () => 'monument';
        for (const t of [m.map, m.normalMap]) if (t) { t.anisotropy = 4; T.add(t); }
      }
      return this.m[k] = { S, T: [...T], M: [...M] };
    })().catch(e => { console.warn('monument', k, e); this.p[k] = null; });
  },
  /* la place se construit sans attendre ; la statue est préparée hors écran puis posée dès qu'elle est là */
  pose(C, k, u = 0, y = 0, w = 0, ry = 0) {
    const z = C.z, p = C.p(u, y, w), av = z.enleve, image = () => new Promise(r => setTimeout(r, 30)); let s = null, g = null;
    z.enleve = () => { z.parti = true; if (av) av(); if (!g) return; for (const q of s.T) q.dispose(); for (const m of s.M) m.dispose(); z.g.remove(g); };
    (async () => {
      while (!z.parti && !(s = await this.charge(k))) await new Promise(r => setTimeout(r, 15000)); if (z.parti) return;
      for (const q of s.T) { rendu.initTexture(q); await image(); if (z.parti) return; } const G = s.S; G.position.set(...p); G.rotation.y = C.th + ry; G.updateMatrixWorld(true); G.traverse(o => { if (o.isMesh) o.matrixAutoUpdate = false; });
      try { await Promise.race([rendu.compileAsync(G, cam, scene), new Promise(r => setTimeout(r, 4000))]); } catch (e) { console.warn('monument', k, e); } if (z.parti) return; g = G; z.g.add(g);
    })();
  },
};
Site.prototype.statue = function (k, u, y, w, ry) { Statues.pose(this, k, u, y, w, ry); return this; };
/* l'avant du monument regarde la route la plus importante */
const faceRond = n => { const b = [...n.bras].sort((a, b) => a.e.cl - b.e.cl || b.e.L - a.e.L)[0], q = surRoute(b.e, b.sens > 0 ? 40 : b.e.L - 40); return atan2(q.x - n.x, q.z - n.z); };
/* les ronds-points : l'île est faite avec le carrefour, le monument se charge de plus loin */
Decor.rondStatue = function* (n, k) {
  const z = this.zone(), D = STATUES[k], C = new Site(z, n.x, n.z, faceRond(n), n.h + .35);
  for (const s of D.solides) C.solide(...s); for (let i = 0; i < (D.buissons || 0); i++) { const a = (i + .5) / D.buissons * TAU; C.plante('buisson2', sin(a) * 8.5, .02, cos(a) * 8.5, .5, .42, i * 2.4); }
  C.fini(); yield; C.statue(k); yield* this.televerse(); this.fin(z, z.F); return z;
};
{ const i0 = Decor.initReperes; Decor.initReperes = function () { i0.call(this); for (const [n, r] of RONDS) if (STATUES[r.k]) this.zones.push({ x: n.x, z: n.z, r: r.k === 'afrique' ? 1500 : 1100, fait: () => this.rondStatue(n, r.k) }); }; }
