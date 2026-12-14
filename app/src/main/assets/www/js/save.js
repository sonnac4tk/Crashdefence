/* CrashDefence - progresso salvo no aparelho */
(function (G) {
  'use strict';
  const CD = (G.CD = G.CD || {});
  const KEY = 'crashdefence-save-v1';

  function defaults() {
    return { unlocked: 1, stars: {}, best: {}, gears: 0, workshop: {}, sound: true, music: true, seenHelp: false, plays: 0, wins: 0, kills: 0, seen: {},
      coins: 100, inv: { chuva: 1, gelo: 1, saco: 1 }, perm: {}, scores: {}, runs: [], name: '' };
  }

  const Save = {
    data: null,
    load() {
      let d = null;
      try { d = JSON.parse(G.localStorage.getItem(KEY)); } catch (e) { d = null; }
      const def = defaults();
      if (!d || typeof d !== 'object') d = def;
      for (const k in def) if (d[k] === undefined) d[k] = def[k];
      d.unlocked = Math.max(1, Math.min(CD.TOTAL_LEVELS, d.unlocked | 0));
      this.data = d;
      return d;
    },
    save() {
      try { G.localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* sem armazenamento */ }
    },
    totalScore() { let s = 0; for (const k in this.data.scores) s += this.data.scores[k]; return s; },
    totalStars() { let s = 0; for (const k in this.data.stars) s += this.data.stars[k]; return s; }
  };

  CD.Save = Save;
})(typeof window !== 'undefined' ? window : globalThis);
