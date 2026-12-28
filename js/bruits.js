'use strict';
/* Rien que le camion : son moteur, ses freins, ses portes, son klaxon. Pas de voix, pas de foule, pas de pluie ni d'orage, pas de musique de victoire. */
const TONS = { deux: ['Deux tons', [311, 370, 233], [220, 277, 165]], grave: ['Trompe grave', [175, 220, 131], [147, 185, 110]], autocar: ['Autocar', [349, 440, 523], [262, 330, 392]], griot: ['Air du griot', 0] };
Object.assign(Son, {
  ton: 'deux', moteur0: Son.moteur, klaxon0: Son.klaxon,
  moteur(rpm, gaz, v, pluie, cabine, on) { this.moteur0(rpm, gaz, v, 0, cabine, on); },
  klaxon(on, fort) {
    if (!this.c) return; clearTimeout(this.air_); const T = TONS[this.ton] || TONS.deux, t = this.c.currentTime, joue = L => this.K.forEach((o, i) => { o.frequency.value = L[i]; });
    if (T[1]) { joue(T[fort ? 2 : 1]); this.kg.gain.setTargetAtTime(on ? .16 : 0, t, .02); return; }
    if (!on) { this.kg.gain.setTargetAtTime(0, t, .02); return; } const A = [1, 1.12, 1.33, 1.12, 1, .84], suite = i => { if (i === A.length) { this.kg.gain.setTargetAtTime(0, this.c.currentTime, .05); return; } joue([311, 370, 233].map(f => f * A[i])); this.air_ = setTimeout(() => suite(i + 1), i === A.length - 1 ? 500 : 210); }; this.kg.gain.setTargetAtTime(.16, t, .02); suite(0);
  },
  tonnerre() {}, petitKlaxon() {}, touche() {}, gagne() {}, perd() {}, flash() {},
});
