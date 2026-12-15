/* CrashDefence - jogos salvos no aparelho (até 5 contas) */
(function (G) {
  'use strict';
  const CD = (G.CD = G.CD || {});
  const OLD_KEY = 'crashdefence-save-v1';          // save antigo (antes das contas)
  const INDEX_KEY = 'crashdefence-contas';
  const SLOT_KEY = (id) => 'crashdefence-conta-' + id;
  const MAX = 5;

  function defaults() {
    return { unlocked: 1, stars: {}, best: {}, gears: 0, workshop: {}, sound: true, music: true, seenHelp: false, plays: 0, wins: 0, kills: 0, seen: {},
      coins: 100, inv: { chuva: 1, gelo: 1, saco: 1 }, perm: {}, scores: {}, runs: [], name: '' };
  }
  function read(key) {
    try { const d = JSON.parse(G.localStorage.getItem(key)); return d && typeof d === 'object' ? d : null; } catch (e) { return null; }
  }
  function write(key, d) {
    try { G.localStorage.setItem(key, JSON.stringify(d)); } catch (e) { /* sem armazenamento */ }
  }
  function fix(d) {
    const def = defaults();
    if (!d || typeof d !== 'object') d = def;
    for (const k in def) if (d[k] === undefined) d[k] = def[k];
    d.unlocked = Math.max(1, Math.min(CD.TOTAL_LEVELS || 210, d.unlocked | 0));
    return d;
  }
  function sum(o) { let s = 0; for (const k in o) s += o[k] || 0; return s; }
  function cleanName(n) { return String(n || '').replace(/[<>&"]/g, '').trim().slice(0, 14); }

  const Save = {
    MAX: MAX,
    data: null,
    index: null,

    // lista de contas: { cur, list: [{ id, name, created }] }
    _loadIndex() {
      let ix = read(INDEX_KEY);
      if (!ix || !Array.isArray(ix.list)) ix = { cur: 0, list: [], next: 1 };
      if (!ix.next) ix.next = ix.list.reduce((m, p) => Math.max(m, p.id), 0) + 1;
      if (!ix.list.length) {
        // primeira vez: cria a conta 1 (e traz o save antigo, se existir)
        const old = read(OLD_KEY);
        const id = ix.next++;
        const d = fix(old);
        d.name = cleanName(d.name) || 'Jogador 1';
        write(SLOT_KEY(id), d);
        ix.list.push({ id: id, name: d.name, created: Date.now() });
        ix.cur = id;
      }
      if (!ix.list.some(p => p.id === ix.cur)) ix.cur = ix.list[0].id;
      this.index = ix;
      write(INDEX_KEY, ix);
      return ix;
    },
    load() {
      const ix = this._loadIndex();
      const d = fix(read(SLOT_KEY(ix.cur)));
      const me = ix.list.find(p => p.id === ix.cur);
      d.name = me.name;
      this.data = d;
      return d;
    },
    save() { if (this.data) write(SLOT_KEY(this.index.cur), this.data); },

    // ----- contas -----
    profiles() { return this.index.list.slice(); },
    currentId() { return this.index.cur; },
    canCreate() { return this.index.list.length < MAX; },
    create(name) {
      if (!this.canCreate()) return null;
      const id = this.index.next++;
      const d = defaults();
      d.name = cleanName(name) || ('Jogador ' + (this.index.list.length + 1));
      // som e música seguem o aparelho
      if (this.data) { d.sound = this.data.sound; d.music = this.data.music; d.seenHelp = this.data.seenHelp; }
      write(SLOT_KEY(id), d);
      this.index.list.push({ id: id, name: d.name, created: Date.now() });
      write(INDEX_KEY, this.index);
      return id;
    },
    rename(id, name) {
      const p = this.index.list.find(p => p.id === id);
      name = cleanName(name);
      if (!p || !name) return false;
      p.name = name;
      write(INDEX_KEY, this.index);
      if (id === this.index.cur) { this.data.name = name; this.save(); }
      else { const d = read(SLOT_KEY(id)); if (d) { d.name = name; write(SLOT_KEY(id), d); } }
      return true;
    },
    remove(id) {
      const i = this.index.list.findIndex(p => p.id === id);
      if (i < 0) return false;
      this.index.list.splice(i, 1);
      try { G.localStorage.removeItem(SLOT_KEY(id)); } catch (e) { /* ignora */ }
      if (!this.index.list.length) {
        // apagou a última: começa uma nova do zero
        const nid = this.index.next++;
        const d = defaults(); d.name = 'Jogador 1';
        write(SLOT_KEY(nid), d);
        this.index.list.push({ id: nid, name: d.name, created: Date.now() });
      }
      if (this.index.cur === id) this.index.cur = this.index.list[0].id;
      write(INDEX_KEY, this.index);
      return true;
    },
    switchTo(id) {
      if (!this.index.list.some(p => p.id === id)) return false;
      this.save();
      this.index.cur = id;
      write(INDEX_KEY, this.index);
      return true;
    },
    // resumo de uma conta (para a tela de contas e o ranking entre contas)
    summary(id) {
      const d = id === this.index.cur ? this.data : fix(read(SLOT_KEY(id)));
      const p = this.index.list.find(p => p.id === id);
      const won = Object.keys(d.stars).filter(k => d.stars[k] > 0).length;
      return { id: id, name: p ? p.name : d.name, unlocked: d.unlocked, won: won, stars: sum(d.stars), score: sum(d.scores),
        coins: d.coins, kills: d.kills, plays: d.plays, current: id === this.index.cur };
    },

    totalScore() { return sum(this.data.scores); },
    totalStars() { return sum(this.data.stars); }
  };

  CD.Save = Save;
})(typeof window !== 'undefined' ? window : globalThis);
