/* CrashDefence - regras do jogo (sem desenho: dá para simular sem tela) */
(function (G) {
  'use strict';
  const CD = (G.CD = G.CD || {});
  const COLS = CD.COLS, ROWS = CD.ROWS;

  function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }

  // ---------- caminhos ----------
  function makeRoute(pts) {
    const P = pts.map(p => ({ x: p[0] + 0.5, y: p[1] + 0.5 }));
    const segs = []; let len = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y);
      segs.push({ a: a, b: b, l: l, s: len, dx: (b.x - a.x) / (l || 1), dy: (b.y - a.y) / (l || 1) });
      len += l;
    }
    return { pts: P, segs: segs, len: len };
  }
  function posAt(route, d) {
    if (d <= 0) { const s = route.segs[0]; return { x: s.a.x + s.dx * d, y: s.a.y + s.dy * d, dx: s.dx, dy: s.dy }; }
    for (const s of route.segs) {
      if (d <= s.s + s.l) { const k = d - s.s; return { x: s.a.x + s.dx * k, y: s.a.y + s.dy * k, dx: s.dx, dy: s.dy }; }
    }
    const s = route.segs[route.segs.length - 1];
    return { x: s.b.x, y: s.b.y, dx: s.dx, dy: s.dy };
  }
  // um caminho que termina no meio do caminho principal continua por ele
  function completeRoute(pts, main) {
    const end = main[main.length - 1], last = pts[pts.length - 1];
    if (last[0] === end[0] && last[1] === end[1]) return pts;
    for (let i = 0; i < main.length - 1; i++) {
      const a = main[i], b = main[i + 1];
      const onX = a[1] === b[1] && last[1] === a[1] && last[0] >= Math.min(a[0], b[0]) && last[0] <= Math.max(a[0], b[0]);
      const onY = a[0] === b[0] && last[0] === a[0] && last[1] >= Math.min(a[1], b[1]) && last[1] <= Math.max(a[1], b[1]);
      if (onX || onY) return pts.concat(main.slice(i + 1));
    }
    return pts.concat([end]);
  }

  // ---------- a partida ----------
  function Game(lvIndex, save) {
    this.lvIndex = lvIndex;
    this.lv = lvIndex + 1;
    this.L = CD.LEVELS[lvIndex];
    const ws = (save && save.workshop) || {}, pm = (save && save.perm) || {};
    this.bonus = {
      start: (ws.bolso || 0) * 30 + (pm.cofre || 0) * 40, lives: (ws.barraco || 0) * 3 + (pm.muro || 0) * 2, breakCut: (ws.marreta || 0) * 0.12,
      sell: 0.6 + (ws.desmanche || 0) * 0.05, loot: (ws.garimpo || 0) * 0.08, cheap: (ws.pechincha || 0) * 0.04,
      dmg: 1 + (pm.dano || 0) * 0.05, rate: 1 + (pm.cadencia || 0) * 0.03, range: 1 + (pm.alcance || 0) * 0.03
    };
    this.inv = (save && save.inv) || {};     // poderes no bolso (gasta direto do save)
    this.powerCd = {};
    this.turboT = 0; this.lootT = 0;
    this.canRevive = !!(save && save.inv && save.inv.revive > 0);
    this.revived = false;
    this.score = 0; this.earlyCalls = 0;
    this.money = this.L.start + this.bonus.start;
    this.maxLives = CD.BASE_LIVES + this.bonus.lives;
    this.lives = this.maxLives;
    this.time = 0;
    this.waves = CD.buildWaves(lvIndex);
    this.wave = 0;               // ondas já chamadas
    this.state = 'ready';        // ready | wave | between | won | lost
    this.betweenT = 0;
    this.spawnQ = [];
    this.enemies = []; this.towers = []; this.shots = []; this.fx = []; this.floaters = []; this.events = [];
    this.kills = 0;
    this.uid = 1;
    this._buildMap();
  }
  const P = Game.prototype;

  P._buildMap = function () {
    const L = this.L;
    this.grid = [];
    for (let r = 0; r < ROWS; r++) { const row = []; for (let c = 0; c < COLS; c++) row.push({ c: c, r: r, t: 'ground', prop: null, tower: null, breakT: 0 }); this.grid.push(row); }
    const main = L.routes[0];
    const full = L.routes.map(rt => completeRoute(rt, main));
    this.routes = full.map(makeRoute);
    const end = main[main.length - 1];
    this.base = { c: end[0], r: end[1], x: end[0] + 0.5, y: end[1] + 0.5 };
    // voadores: linha reta da entrada até o barraco
    this.flyRoutes = full.map(rt => makeRoute([rt[0], end]));
    // marca o caminho
    this.pathTiles = [];
    for (const rt of full) {
      for (let i = 0; i < rt.length - 1; i++) {
        let [c, r] = rt[i]; const [c2, r2] = rt[i + 1];
        const sc = Math.sign(c2 - c), sr = Math.sign(r2 - r);
        for (;;) {
          const t = this.tile(c, r);
          if (t && t.t !== 'path') { t.t = 'path'; this.pathTiles.push(t); }
          if (c === c2 && r === r2) break;
          c += sc; r += sr;
        }
      }
    }
    // entradas (para desenhar o buraco de onde saem os bichos)
    this.spawns = full.map(rt => {
      const a = rt[0], b = rt[1];
      return { x: Math.max(0, Math.min(COLS, a[0] + 0.5 + Math.sign(b[0] - a[0]) * 0.5)), y: Math.max(0, Math.min(ROWS, a[1] + 0.5 + Math.sign(b[1] - a[1]) * 0.5)), dx: Math.sign(b[0] - a[0]), dy: Math.sign(b[1] - a[1]) };
    });
    this.tile(this.base.c, this.base.r).t = 'base';
    // cenário (sempre igual para a mesma fase)
    const rnd = CD.rng(4242 + this.lv * 131);
    const near = (t) => { for (const p of this.pathTiles) if (Math.abs(p.c - t.c) + Math.abs(p.r - t.r) <= 1) return true; return false; };
    let freeNear = 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const t = this.grid[r][c];
      if (t.t !== 'ground') continue;
      if (Math.abs(c - this.base.c) + Math.abs(r - this.base.r) <= 1) continue;
      let ch = this.L.props;
      if (near(t)) ch *= 0.85;
      if (rnd() < ch) {
        t.t = 'prop';
        const th = this.L.theme, all = Object.keys(CD.PROPS);
        t.prop = rnd() < 0.65 ? th[Math.floor(rnd() * th.length)] : all[Math.floor(rnd() * all.length)];
        t.seed = Math.floor(rnd() * 1000);
      } else if (near(t)) freeNear++;
    }
    // garante alguns lugares livres perto do caminho no começo
    for (let r = 0; r < ROWS && freeNear < 7; r++) for (let c = 0; c < COLS && freeNear < 7; c++) {
      const t = this.grid[r][c];
      if (t.t === 'prop' && near(t) && (r + c * 3 + this.lv) % 3 === 0) { t.t = 'ground'; t.prop = null; freeNear++; }
    }
    this.mapVersion = 1;
  };

  P.tile = function (c, r) { return (c >= 0 && r >= 0 && c < COLS && r < ROWS) ? this.grid[r][c] : null; };
  P.emit = function (type, data) { this.events.push(Object.assign({ type: type }, data || {})); };
  P.floater = function (x, y, text, color, size) { this.floaters.push({ x: x, y: y, text: text, color: color || '#fff', t: 0, life: 1.1, size: size || 1 }); };

  // ---------- preços ----------
  P.buildCost = function (w) { return Math.round(w.cost * (1 - this.bonus.cheap)); };
  P.upCost = function (tw) { return tw.lvl >= CD.MAX_LVL ? 0 : Math.round(CD.upgradeCost(tw.w, tw.lvl) * (1 - this.bonus.cheap)); };
  P.sellValue = function (tw) { return Math.floor(tw.spent * this.bonus.sell); };
  P.breakCost = function (t) { return Math.round(CD.PROPS[t.prop].cost * (1 + 0.1 * (this.lv - 1)) * (1 - this.bonus.breakCut)); };
  P.unlocked = function (w) { return w.unlock <= this.lv; };
  // atributos com as melhorias permanentes da loja
  P.statsFor = function (w, n) {
    const s = CD.weaponStats(w, n);
    s.dmg *= this.bonus.dmg; s.burn *= this.bonus.dmg; s.rate *= this.bonus.rate; s.range *= this.bonus.range;
    return s;
  };

  // ---------- ações do jogador ----------
  P.canBuild = function (c, r) { const t = this.tile(c, r); return !!t && t.t === 'ground' && !t.tower; };
  P.build = function (c, r, wid) {
    const w = CD.WEAPON[wid], t = this.tile(c, r);
    if (!w || !this.canBuild(c, r) || !this.unlocked(w)) return null;
    const cost = this.buildCost(w);
    if (this.money < cost) return null;
    this.money -= cost;
    const tw = { id: this.uid++, w: w, lvl: 1, c: c, r: r, x: c + 0.5, y: r + 0.5, cd: 0.2, angle: -Math.PI / 2, mode: w.target || 'primeiro',
      spent: cost, target: null, rampT: 0, kills: 0, dmgDone: 0, anim: 0, pop: 0.35 };
    if (this.inv.kit > 0 && !this.kitUsed) {
      // Kit Inicial: a primeira arma da fase já nasce nível 3
      this.kitUsed = true; this.inv.kit--; tw.lvl = 3;
      this.floater(tw.x, tw.y - 0.5, 'KIT! NÍVEL 3', '#7ee07a', 1.2);
      this.emit('kit');
    }
    tw.st = this.statsFor(w, tw.lvl);
    t.tower = tw;
    this.towers.push(tw);
    this.emit('build', { x: tw.x, y: tw.y });
    return tw;
  };
  P.upgrade = function (tw) {
    if (tw.lvl >= CD.MAX_LVL) return false;
    const cost = this.upCost(tw);
    if (this.money < cost) return false;
    this.money -= cost; tw.spent += cost; tw.lvl++;
    tw.st = this.statsFor(tw.w, tw.lvl);
    tw.pop = 0.4;
    this.emit('upgrade', { x: tw.x, y: tw.y, lvl: tw.lvl });
    this.floater(tw.x, tw.y - 0.5, tw.lvl >= 10 ? 'LENDÁRIA!' : 'NÍVEL ' + tw.lvl, tw.lvl >= 10 ? '#ffd23a' : '#7ee07a', tw.lvl >= 10 ? 1.4 : 1.1);
    return true;
  };
  P.sell = function (tw) {
    const v = this.sellValue(tw);
    this.money += v;
    this.tile(tw.c, tw.r).tower = null;
    this.towers.splice(this.towers.indexOf(tw), 1);
    this.emit('sell', { x: tw.x, y: tw.y });
    this.floater(tw.x, tw.y, '+' + v, '#ffd23a');
    this.fxAdd('poof', tw.x, tw.y, { life: 0.5 });
  };
  P.breakProp = function (c, r) {
    const t = this.tile(c, r);
    if (!t || t.t !== 'prop' || t.breakT > 0) return false;
    const cost = this.breakCost(t);
    if (this.money < cost) return false;
    this.money -= cost;
    t.breakT = 0.7;
    this.mapVersion++;
    this.emit('smash', { x: c + 0.5, y: r + 0.5 });
    return true;
  };
  P._propBroken = function (t) {
    const x = t.c + 0.5, y = t.r + 0.5, kind = t.prop;
    t.t = 'ground'; t.prop = null; t.breakT = 0;
    this.mapVersion++;
    this.fxAdd('debris', x, y, { life: 0.7, kind: kind });
    this.emit('broken', { x: x, y: y });
    if (CD.PROPS[kind].boom) {
      const dmg = 60 * CD.lvScale(this.lv) * 1.3;
      for (const e of this.enemies) if (!e.air && !e.under && dist2(e.x, e.y, x, y) < 1.7 * 1.7) this.hurt(e, dmg, { ignoreArmor: true }, null);
      this.fxAdd('boom', x, y, { life: 0.6, r: 1.7 });
      this.emit('boom', { x: x, y: y, big: true });
      this.floater(x, y - 0.4, 'KABUM!', '#ff8a3a', 1.3);
      return;
    }
    const lr = CD.rng(t.seed * 7 + this.lv + Math.floor(this.time * 10));
    if (lr() < 0.45) {
      const msgs = CD.LOOT_MSGS;
      const m = msgs[Math.floor(lr() * msgs.length)];
      let n = 0;
      if (m[1]) { n = 10 + Math.round(lr() * 4) * 10; this.money += n; this.floater(x, y - 0.3, '+' + n, '#ffd23a', 1.2); }
      this.emit('loot', { text: m[0].replace('{n}', n), good: m[1] });
    }
  };

  // chama a próxima onda (antes da hora dá bônus)
  P.canCallWave = function () {
    return (this.state === 'ready' || this.state === 'between' || (this.state === 'wave' && this.spawnQ.length === 0)) && this.wave < this.waves.length;
  };
  P.callWave = function () {
    if (!this.canCallWave()) return false;
    if (this.state === 'between' && this.betweenT > 0) {
      const b = Math.ceil(this.betweenT * 2);
      if (b > 0) { this.money += b; this.score += b * 5; this.earlyCalls++; this.emit('early', { n: b }); }
    }
    const list = this.waves[this.wave];
    const t0 = this.time;
    for (const s of list) this.spawnQ.push({ at: t0 + s.t, id: s.id, route: s.route, w: this.wave + 1 });
    this.spawnQ.sort((a, b) => a.at - b.at);
    this.wave++;
    this.state = 'wave';
    this.emit('wave', { n: this.wave, boss: list.some(s => s.boss) });
    return true;
  };

  // ---------- bichos ----------
  P.spawn = function (id, routeIdx, w, at) {
    const E = CD.ENEMY[id];
    const route = E.air ? this.flyRoutes[routeIdx] : this.routes[routeIdx];
    const mul = E.boss ? CD.bossMul(this.lv, this.waves.length) : CD.hpMul(this.lv, w);
    const e = { id: this.uid++, E: E, hp: E.hp * mul, maxHp: E.hp * mul, route: route, ri: routeIdx, d: at || -0.3, air: !!E.air,
      x: 0, y: 0, dx: 1, dy: 0, slow: 0, stun: 0, burn: 0, burnT: 0, shred: 0, shredT: 0, magT: 0, loot: 0,
      under: false, cyc: Math.random() * 2, z: 0, jumpT: 0, ballT: 0, hitT: 0, anim: Math.random() * 10, w: w };
    const p = posAt(route, e.d); e.x = p.x; e.y = p.y; e.dx = p.dx; e.dy = p.dy;
    this.enemies.push(e);
    if (E.boss) this.emit('boss', { name: E.name });
    return e;
  };

  // dano em um bicho; devolve dano causado
  P.hurt = function (e, dmg, o, tw) {
    if (e.dead || e.under) return 0;
    if (e.shieldT > 0) { if (Math.random() < 0.1) this.floater(e.x, e.y - 0.6, 'TOIN!', '#bde8ff', 0.8); return 0; }
    o = o || {};
    let armor = e.E.armor * (e.ballT > 0 ? 3 : 1);
    if (o.pierceArmor) armor *= 0.4;
    if (o.ignoreArmor) armor = 0;
    if (e.shredT > 0) armor *= (1 - Math.min(1, e.shred * 1.5));
    let d = Math.max(dmg * 0.2, dmg - armor);
    if (e.air && o.airMul) d *= o.airMul;
    if (e.shredT > 0) d *= 1 + e.shred;
    d = Math.min(d, e.hp);
    e.hp -= d; e.hitT = 0.12;
    if (tw) tw.dmgDone += d;
    if (e.hp <= 0.01) this.kill(e, tw);
    return d;
  };
  P.kill = function (e, tw) {
    if (e.dead) return;
    e.dead = true;
    if (tw) tw.kills++;
    this.kills++;
    const n = Math.max(1, Math.round(e.E.bounty * CD.bountyMul(this.lv) * (1 + this.bonus.loot) * (1 + e.loot) * (this.lootT > 0 ? 2 : 1)));
    this.score += Math.round(e.E.bounty * 10 * (1 + 0.05 * (this.lv - 1)));
    this.money += n;
    this.floater(e.x, e.y - 0.3, '+' + n, '#ffd23a', e.E.boss ? 1.6 : 0.9);
    this.fxAdd('splat', e.x, e.y, { life: 0.6, id: e.E.id, size: e.E.size, dx: e.dx });
    this.emit(e.E.boss ? 'bossDie' : 'die', { x: e.x, y: e.y });
    if (e.E.spawns) {
      for (let i = 0; i < 4; i++) {
        const c = this.spawn(e.E.spawns, e.ri, e.w, e.d - 0.15 * i);
        c.hp = c.maxHp = c.maxHp * 0.6;
      }
      this.floater(e.x, e.y - 0.6, 'FILHOTES!', '#ff9ad5');
    }
    if (e.E.burst) {
      const b = e.E.burst;
      for (let k = 0; k < b.length; k += 2) for (let i = 0; i < b[k + 1]; i++) this.spawn(b[k], e.ri, Math.max(1, this.wave), e.d - 0.2 - i * 0.25);
      this.floater(e.x, e.y - 0.8, 'ESPALHOU CUPIM!', '#ff9ad5', 1.3);
    }
  };

  P.updateEnemies = function (dt) {
    for (const e of this.enemies) {
      if (e.dead) continue;
      const E = e.E;
      e.anim += dt;
      if (e.hitT > 0) e.hitT -= dt;
      if (e.shredT > 0) e.shredT -= dt; else e.shred = 0;
      if (e.magT > 0) e.magT -= dt;
      // queimadura
      if (e.burnT > 0) { e.burnT -= dt; this.hurt(e, e.burn * dt, { ignoreArmor: true }, e.burnBy); if (e.dead) continue; }
      // comportamentos especiais
      e.cyc += dt;
      if (E.burrow) {
        const c = e.cyc % 4.5;
        const under = c > 3;
        if (under !== e.under) { e.under = under; this.fxAdd('dirt', e.x, e.y, { life: 0.4 }); }
      }
      if (E.ball) {
        if (e.ballT > 0) e.ballT -= dt;
        else if (e.cyc > 6) { e.cyc = 0; e.ballT = 2.5; this.floater(e.x, e.y - 0.8, 'VIROU BOLA!', '#c8c8d8', 1.1); this.emit('roar'); }
      }
      if (E.healer && e.cyc > 2) {
        e.cyc = 0;
        let any = false;
        for (const o of this.enemies) if (!o.dead && o !== e && dist2(o.x, o.y, e.x, e.y) < 2.25) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * (o.E.boss ? 0.02 : 0.08)); any = true; }
        if (any) this.fxAdd('heal', e.x, e.y, { life: 0.6, r: 1.5 });
      }
      if (E.summons && e.cyc > (E.summonT || 4)) {
        e.cyc = 0;
        for (let i = 0; i < (E.summonN || 2); i++) this.spawn(E.summons, e.ri, Math.max(1, this.wave), e.d + 0.3 + i * 0.3);
        this.floater(e.x, e.y - 0.9, E.id === 'ferrugem' ? 'VEM, MINHAS FILHAS!' : E.id === 'reirato' ? 'GUARDAS!' : 'SOCORRO, AMIGOS!', '#ff9ad5', 1.1);
        this.emit('roar');
      }
      if (E.selfHeal) {
        e.healCd = (e.healCd || 0) + dt;
        if (e.healCd > 2) { e.healCd = 0; e.hp = Math.min(e.maxHp, e.hp + e.maxHp * E.selfHeal); this.fxAdd('heal', e.x, e.y, { life: 0.6, r: 1 }); }
      }
      if (E.shield) {
        e.shCd = (e.shCd || 0) + dt;
        if (e.shieldT > 0) e.shieldT -= dt;
        else if (e.shCd > 6) { e.shCd = 0; e.shieldT = 1.6; this.floater(e.x, e.y - 0.9, 'ESCUDO!', '#bde8ff', 1.1); this.emit('roar'); }
      }
      if (E.jammer) {
        e.jamCd = (e.jamCd || 0) + dt;
        if (e.jamCd > 5) {
          e.jamCd = 0;
          let n = 0;
          for (const tw of this.towers) if (dist2(tw.x, tw.y, e.x, e.y) < 2.6 * 2.6) { tw.offT = 3; n++; }
          this.fxAdd('zapring', e.x, e.y, { life: 0.6, r: 2.6 });
          if (n) this.floater(e.x, e.y - 0.9, 'FERROADA! ' + n + ' armas desligadas', '#fff36a', 1.1);
          this.emit('zap');
        }
      }
      // movimento
      if (e.stun > 0) { e.stun -= dt; e.slow = 0; continue; }
      let sp = E.speed * (1 - Math.min(0.8, e.slow));
      if (e.under) sp *= 1.5;
      if (e.ballT > 0) sp *= 1.6;
      if (E.jump) {
        e.jumpT += dt;
        if (e.jumpT > 2.6) { sp *= 4; e.z = Math.sin(((e.jumpT - 2.6) / 0.4) * Math.PI) * 0.5; if (e.jumpT > 3) { e.jumpT = 0; e.z = 0; } }
      }
      e.slowShow = e.slow > 0 ? 0.2 : Math.max(0, (e.slowShow || 0) - dt);
      e.slow = 0;
      e.d += sp * dt;
      const p = posAt(e.route, e.d);
      e.x = p.x; e.y = p.y; e.dx = p.dx; e.dy = p.dy;
      if (e.d >= e.route.len) {
        e.dead = true; e.reached = true;
        this.lives = Math.max(0, this.lives - E.bite);
        this.floater(this.base.x, this.base.y - 0.6, 'NHAC! -' + E.bite, '#ff5a6a', 1.3);
        this.emit('bite', { boss: !!E.boss });
      }
    }
    this.enemies = this.enemies.filter(e => !e.dead);
  };

  // ---------- armas ----------
  P.targetable = function (e, tw) {
    if (e.dead || e.under) return false;
    if (e.air && tw.w.hits === 'g' && e.magT <= 0) return false;
    return true;
  };
  P.inRange = function (tw, range) {
    const r2 = range * range, out = [];
    for (const e of this.enemies) if (this.targetable(e, tw) && dist2(e.x, e.y, tw.x, tw.y) <= r2) out.push(e);
    return out;
  };
  P.pick = function (tw, list) {
    if (!list.length) return null;
    let best = null, bv = -Infinity;
    for (const e of list) {
      let v;
      switch (tw.mode) {
        case 'ultimo': v = e.route.len - e.d; break;
        case 'forte': v = e.hp + e.E.armor * 20; break;
        case 'perto': v = -dist2(e.x, e.y, tw.x, tw.y); break;
        default: v = e.d - e.route.len;
      }
      if (v > bv) { bv = v; best = e; }
    }
    return best;
  };
  P.predict = function (e, t) {
    const sp = e.stun > 0 ? 0 : e.E.speed;
    return posAt(e.route, e.d + sp * t);
  };

  P.updateTowers = function (dt) {
    for (const tw of this.towers) {
      const w = tw.w, st = tw.st;
      if (tw.pop > 0) tw.pop -= dt;
      if (tw.fire > 0) tw.fire -= dt;
      tw.anim += dt;
      if (tw.offT > 0) { tw.offT -= dt; tw.target = null; tw.active = false; continue; }
      tw.cd -= dt * (this.turboT > 0 ? 1.6 : 1);
      const kind = w.kind;
      // efeitos contínuos (lentidão, ímã)
      if (kind === 'aura' || kind === 'magnet') {
        const list = this.inRange(tw, st.range);
        for (const e of list) {
          if (st.slow) e.slow = Math.max(e.slow, e.E.boss ? st.slow * 0.5 : st.slow);
          if (kind === 'magnet') { e.shred = Math.max(e.shred, st.shred); e.shredT = 0.25; e.magT = 0.3; }
          if (st.loot) e.loot = Math.max(e.loot, st.loot);
        }
        tw.active = list.length > 0;
        if (kind === 'magnet') { tw.target = list[0] || null; continue; }
        if (tw.cd <= 0 && list.length) {
          tw.cd = 1 / st.rate;
          for (const e of list) this.hurt(e, st.dmg, {}, tw);
          if (w.id === 'geladeira') this.fxAdd('frost', tw.x, tw.y, { life: 0.5, r: st.range });
        }
        continue;
      }
      if (kind === 'gust' || kind === 'zap') {
        if (tw.cd > 0) continue;
        const list = this.inRange(tw, st.range);
        if (!list.length) continue;
        tw.cd = 1 / st.rate;
        tw.fire = 0.3;
        for (const e of list) {
          this.hurt(e, st.dmg, { ignoreArmor: st.ignoreArmor }, tw);
          if (kind === 'gust' && !e.dead) e.d = Math.max(-0.3, e.d - st.push * (e.E.boss ? 0.15 : 1));
          if (kind === 'zap' && !e.dead) e.stun = Math.max(e.stun, e.E.boss ? st.stun * 0.25 : st.stun);
        }
        this.fxAdd(kind === 'gust' ? 'wind' : 'zapring', tw.x, tw.y, { life: 0.4, r: st.range });
        this.emit(kind === 'gust' ? 'gust' : 'zap');
        continue;
      }
      // armas com alvo
      let tgt = tw.target;
      if (kind !== 'laser' || !tgt || !this.targetable(tgt, tw) || dist2(tgt.x, tgt.y, tw.x, tw.y) > st.range * st.range) {
        tgt = this.pick(tw, this.inRange(tw, st.range));
      }
      if (tgt !== tw.target) tw.rampT = 0;
      tw.target = tgt;
      if (!tgt) continue;
      const want = Math.atan2(tgt.y - tw.y, tgt.x - tw.x);
      let da = want - tw.angle;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      tw.angle += da * Math.min(1, dt * 14);
      if (kind === 'laser') tw.rampT = Math.min(2, tw.rampT + dt);
      if (tw.cd > 0) continue;
      tw.cd = 1 / st.rate;
      tw.fire = 0.15;
      this.fire(tw, tgt);
    }
  };

  P.fire = function (tw, tgt) {
    const w = tw.w, st = tw.st, kind = w.kind;
    const mx = tw.x + Math.cos(tw.angle) * 0.35, my = tw.y + Math.sin(tw.angle) * 0.35;
    const opt = { ignoreArmor: st.ignoreArmor, pierceArmor: st.pierceArmor, airMul: st.airMul };
    switch (kind) {
      case 'shot': case 'rocket': {
        const others = st.multi > 1 ? this.inRange(tw, st.range).filter(e => e !== tgt) : [];
        for (let i = 0; i < st.multi; i++) {
          const t = i === 0 ? tgt : (others[i - 1] || tgt);
          this.shots.push({ kind: kind, w: w.id, tw: tw, x: mx, y: my, t: t, tx: t.x, ty: t.y, sp: w.speed, dmg: st.dmg, splash: st.splash, opt: opt,
            life: 4, delay: i * 0.08, ang: tw.angle, air: t.air });
        }
        this.emit('shoot', { w: w.id });
        break;
      }
      case 'lob': {
        const d = Math.sqrt(dist2(tw.x, tw.y, tgt.x, tgt.y));
        const fl = 0.4 + d / w.speed;
        const p = this.predict(tgt, fl);
        this.shots.push({ kind: 'lob', w: w.id, tw: tw, x: mx, y: my, sx: mx, sy: my, tx: p.x, ty: p.y, t0: 0, fl: fl, dmg: st.dmg, splash: st.splash,
          stun: st.stun, burn: st.burn, opt: opt, spin: 0 });
        this.emit('lob', { w: w.id });
        break;
      }
      case 'pierce': {
        const a = Math.atan2(tgt.y - my, tgt.x - mx);
        this.shots.push({ kind: 'pierce', w: w.id, tw: tw, x: mx, y: my, vx: Math.cos(a), vy: Math.sin(a), ang: a, sp: w.speed, left: st.range * 1.3, dmg: st.dmg, opt: opt, hit: new Set() });
        this.emit('shoot', { w: w.id });
        break;
      }
      case 'boomerang': {
        const others = st.multi > 1 ? this.inRange(tw, st.range).filter(e => e !== tgt) : [];
        for (let i = 0; i < st.multi; i++) {
          const t = i === 0 ? tgt : (others[0] || tgt);
          const a = Math.atan2(t.y - my, t.x - mx) + (i ? 0.25 : 0);
          this.shots.push({ kind: 'boomerang', w: w.id, tw: tw, x: mx, y: my, vx: Math.cos(a), vy: Math.sin(a), sp: w.speed, out: st.range, gone: 0, back: false, dmg: st.dmg, opt: opt, hit: new Set(), spin: 0 });
        }
        this.emit('saw');
        break;
      }
      case 'tire': {
        // o pneu cai no caminho na frente do bicho e rola para trás
        const route = tgt.route;
        this.shots.push({ kind: 'tire', w: w.id, tw: tw, route: route, d: Math.min(route.len - 0.2, tgt.d + 0.6), left: 3.2 * st.roll, sp: w.speed, dmg: st.dmg, opt: opt, hit: new Set(), x: tgt.x, y: tgt.y, spin: 0, drop: 0.25, sx: mx, sy: my });
        this.emit('lob', { w: w.id });
        break;
      }
      case 'flame': {
        const list = this.inRange(tw, st.range);
        for (const e of list) {
          if (dist2(e.x, e.y, tgt.x, tgt.y) < 0.55 * 0.55 || e === tgt) {
            this.hurt(e, st.dmg, { ignoreArmor: true }, tw);
            if (!e.dead) { e.burn = Math.max(e.burn, st.burn); e.burnT = 2; e.burnBy = tw; }
          }
        }
        this.fxAdd('flame', mx, my, { life: 0.35, tx: tgt.x, ty: tgt.y });
        if (Math.random() < 0.15) this.emit('flame');
        break;
      }
      case 'chain': {
        const hit = new Set([tgt]); const pts = [{ x: mx, y: my }, { x: tgt.x, y: tgt.y }];
        let cur = tgt, dmg = st.dmg;
        this.hurt(tgt, dmg, { ignoreArmor: true }, tw);
        for (let i = 0; i < st.chain - 1; i++) {
          let nb = null, nd = 2.4;
          for (const e of this.enemies) { if (hit.has(e) || !this.targetable(e, tw)) continue; const d2 = dist2(e.x, e.y, cur.x, cur.y); if (d2 < nd) { nd = d2; nb = e; } }
          if (!nb) break;
          hit.add(nb); dmg *= 0.85; pts.push({ x: nb.x, y: nb.y });
          this.hurt(nb, dmg, { ignoreArmor: true }, tw);
          cur = nb;
        }
        this.fxAdd('bolt', 0, 0, { life: 0.25, pts: pts });
        this.emit('zap');
        break;
      }
      case 'beam': {
        this.hurt(tgt, st.dmg, opt, tw);
        this.fxAdd('beam', mx, my, { life: 0.35, tx: tgt.x, ty: tgt.y, color: '#ff6ad5' });
        this.floater(tgt.x, tgt.y - 0.5, 'PLIM!', '#ffffff', 0.8);
        this.emit('beam');
        break;
      }
      case 'laser': {
        const mul = 1 + st.ramp * (tw.rampT / 2);
        this.hurt(tgt, st.dmg * 0.1 * mul, { pierceArmor: 1 }, tw);
        tw.beamMul = mul;
        break;
      }
    }
  };

  P.splashAt = function (x, y, r, dmg, o, tw, extra) {
    for (const e of this.enemies) {
      if (e.dead || e.under || (e.air && e.magT <= 0)) continue;
      const d2 = dist2(e.x, e.y, x, y);
      if (d2 <= r * r) {
        this.hurt(e, dmg * (d2 < 0.09 ? 1 : 0.75), o, tw);
        if (extra && !e.dead) {
          if (extra.stun) e.stun = Math.max(e.stun, e.E.boss ? extra.stun * 0.25 : extra.stun);
          if (extra.burn) { e.burn = Math.max(e.burn, extra.burn); e.burnT = 2.5; e.burnBy = tw; }
        }
      }
    }
  };

  P.updateShots = function (dt) {
    const keep = [];
    for (const s of this.shots) {
      if (s.delay > 0) { s.delay -= dt; keep.push(s); continue; }
      switch (s.kind) {
        case 'shot': case 'rocket': {
          if (s.t && !s.t.dead && !s.t.under) { s.tx = s.t.x; s.ty = s.t.y; } else s.t = null;
          const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy);
          const step = s.sp * dt * (s.kind === 'rocket' ? Math.min(2.2, 0.6 + (4 - s.life) * 1.2) : 1);
          if (s.kind === 'rocket') {
            const want = Math.atan2(dy, dx); let da = want - s.ang;
            while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
            s.ang += Math.max(-8 * dt, Math.min(8 * dt, da));
            s.x += Math.cos(s.ang) * step; s.y += Math.sin(s.ang) * step;
            if (Math.random() < 0.5) this.fxAdd('smoke', s.x, s.y, { life: 0.5 });
          } else { s.ang = Math.atan2(dy, dx); if (d > 0) { s.x += dx / d * Math.min(step, d); s.y += dy / d * Math.min(step, d); } }
          s.life -= dt;
          if (Math.hypot(s.tx - s.x, s.ty - s.y) < 0.2) {
            if (s.splash) {
              const o = Object.assign({}, s.opt);
              if (s.t && s.t.air) { this.hurt(s.t, s.dmg, o, s.tw); }
              this.splashAt(s.tx, s.ty, s.splash, s.dmg, o, s.tw);
              this.fxAdd('boom', s.tx, s.ty, { life: 0.45, r: s.splash });
              this.emit('boom', { big: s.splash > 1 });
            } else if (s.t) { this.hurt(s.t, s.dmg, s.opt, s.tw); this.fxAdd('hit', s.tx, s.ty, { life: 0.25, w: s.w }); }
            continue;
          }
          if (s.life > 0) keep.push(s);
          break;
        }
        case 'lob': {
          s.t0 += dt;
          const k = Math.min(1, s.t0 / s.fl);
          s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k; s.h = Math.sin(k * Math.PI) * 1.2; s.spin += dt * 10;
          if (k >= 1) {
            this.splashAt(s.tx, s.ty, s.splash, s.dmg, s.opt, s.tw, { stun: s.stun, burn: s.burn });
            this.fxAdd('boom', s.tx, s.ty, { life: 0.5, r: s.splash });
            if (s.w === 'privada') this.floater(s.tx, s.ty - 0.4, 'PLOFT!', '#bde8ff', 0.9);
            if (s.w === 'panela') this.floater(s.tx, s.ty - 0.4, 'FIIUUU-BUM!', '#ffcd38', 0.9);
            this.emit('boom', { big: true });
            continue;
          }
          keep.push(s);
          break;
        }
        case 'pierce': {
          const step = s.sp * dt;
          s.x += s.vx * step; s.y += s.vy * step; s.left -= step;
          for (const e of this.enemies) {
            if (s.hit.has(e) || !this.targetable(e, s.tw)) continue;
            if (dist2(e.x, e.y, s.x, s.y) < 0.36 * 0.36 + e.E.size * 0.1) { s.hit.add(e); this.hurt(e, s.dmg, s.opt, s.tw); }
          }
          if (s.left > 0 && s.x > -1 && s.y > -1 && s.x < COLS + 1 && s.y < ROWS + 1) keep.push(s);
          break;
        }
        case 'boomerang': {
          s.spin += dt * 20;
          const step = s.sp * dt;
          if (!s.back) { s.x += s.vx * step; s.y += s.vy * step; s.gone += step; if (s.gone >= s.out) { s.back = true; s.hit.clear(); } }
          else {
            const dx = s.tw.x - s.x, dy = s.tw.y - s.y, d = Math.hypot(dx, dy);
            if (d < 0.25) continue;
            s.x += dx / d * step; s.y += dy / d * step;
          }
          for (const e of this.enemies) {
            if (s.hit.has(e) || !this.targetable(e, s.tw)) continue;
            if (dist2(e.x, e.y, s.x, s.y) < 0.4 * 0.4) { s.hit.add(e); this.hurt(e, s.dmg, s.opt, s.tw); }
          }
          keep.push(s);
          break;
        }
        case 'rain': {
          s.h -= dt * 9;
          if (s.h <= 0) {
            this.splashAt(s.tx, s.ty, s.r, s.dmg, { ignoreArmor: true }, null);
            for (const e of this.enemies) if (e.air && !e.dead && dist2(e.x, e.y, s.tx, s.ty) < s.r * s.r) this.hurt(e, s.dmg, { ignoreArmor: true }, null);
            this.fxAdd('boom', s.tx, s.ty, { life: 0.5, r: s.r });
            this.emit('boom', { big: true });
            continue;
          }
          keep.push(s); break;
        }
        case 'dog': {
          s.spin += dt * 14;
          s.d -= s.sp * dt;
          const p = posAt(s.route, s.d); s.x = p.x; s.y = p.y; s.dx = -p.dx;
          for (const e of this.enemies) {
            if (s.hit.has(e) || e.air || e.under || e.dead) continue;
            if (dist2(e.x, e.y, s.x, s.y) < 0.5 * 0.5) { s.hit.add(e); this.hurt(e, s.dmg * (e.E.boss ? 0.5 : 1), { ignoreArmor: true }, null); if (!e.dead) e.stun = Math.max(e.stun, e.E.boss ? 0.3 : 1); this.floater(e.x, e.y - 0.5, 'NHAC!', '#fff', 0.8); }
          }
          if (s.d > -0.5) keep.push(s);
          break;
        }
        case 'tire': {
          s.spin += dt * 12;
          if (s.drop > 0) {
            s.drop -= dt;
            const p = posAt(s.route, s.d); const k = 1 - s.drop / 0.25;
            s.x = s.sx + (p.x - s.sx) * k; s.y = s.sy + (p.y - s.sy) * k;
            keep.push(s); break;
          }
          const step = s.sp * dt;
          s.d -= step; s.left -= step;
          const p = posAt(s.route, s.d); s.x = p.x; s.y = p.y;
          for (const e of this.enemies) {
            if (s.hit.has(e) || e.air || e.under || e.dead) continue;
            if (dist2(e.x, e.y, s.x, s.y) < 0.42 * 0.42) { s.hit.add(e); this.hurt(e, s.dmg, s.opt, s.tw); if (!e.dead) e.stun = Math.max(e.stun, e.E.boss ? 0 : 0.25); }
          }
          if (s.left > 0 && s.d > -0.5) keep.push(s);
          break;
        }
      }
    }
    this.shots = keep;
  };

  // ---------- efeitos visuais ----------
  P.fxAdd = function (type, x, y, o) {
    if (this.headless) return;
    if (this.fx.length > 260) return;
    this.fx.push(Object.assign({ type: type, x: x, y: y, t: 0, life: 0.5 }, o || {}));
  };

  // ---------- passo do jogo ----------
  P.update = function (dt) {
    if (this.state === 'won' || this.state === 'lost' || this.state === 'down') return;
    this.time += dt;
    // nascimentos
    while (this.spawnQ.length && this.spawnQ[0].at <= this.time) {
      const s = this.spawnQ.shift();
      this.spawn(s.id, s.route, s.w);
    }
    // cenário sendo quebrado
    for (const row of this.grid) for (const t of row) if (t.breakT > 0) { t.breakT -= dt; if (t.breakT <= 0) this._propBroken(t); }
    this.updateTowers(dt);
    this.updateShots(dt);
    this.updateEnemies(dt);
    for (const f of this.fx) f.t += dt;
    this.fx = this.fx.filter(f => f.t < f.life);
    for (const f of this.floaters) f.t += dt;
    this.floaters = this.floaters.filter(f => f.t < f.life);

    if (this.turboT > 0) this.turboT -= dt;
    if (this.lootT > 0) this.lootT -= dt;
    for (const k in this.powerCd) if (this.powerCd[k] > 0) this.powerCd[k] -= dt;
    if (this.lives <= 0) {
      if (this.canRevive && !this.revived) { this.state = 'down'; this.emit('down'); return; }
      this.state = 'lost'; this.emit('lose'); return;
    }
    if (this.state === 'wave' && this.spawnQ.length === 0 && this.enemies.length === 0) {
      if (this.wave >= this.waves.length) { this.state = 'won'; this.emit('win'); return; }
      const bonus = 20 + this.wave * 6;
      this.money += bonus;
      this.emit('waveDone', { n: this.wave, bonus: bonus });
      this.state = 'between';
      this.betweenT = 12;
    }
    if (this.state === 'between') {
      this.betweenT -= dt;
      if (this.betweenT <= 0) this.callWave();
    }
  };

  // Segunda Chance: o barraco levanta e os bichos levam um susto
  P.revive = function () {
    this.revived = true;
    this.lives = 10;
    for (const e of this.enemies) { e.d = Math.max(-0.3, e.d - 5); e.stun = Math.max(e.stun, 2); }
    this.state = 'wave';   // só dá pra cair durante uma onda
    this.fxAdd('boom', this.base.x, this.base.y, { life: 0.8, r: 3 });
    this.floater(this.base.x, this.base.y - 0.8, 'SEGUNDA CHANCE!', '#ff9ad5', 1.5);
  };
  P.giveUp = function () { this.state = 'lost'; this.emit('lose'); };

  // ---------- poderes especiais ----------
  P.powerReady = function (id) { return (this.inv[id] || 0) > 0 && !(this.powerCd[id] > 0) && (this.state === 'wave' || this.state === 'between' || this.state === 'ready'); };
  P.usePower = function (id) {
    if (!this.powerReady(id)) return false;
    const P0 = CD.POWER[id];
    const sc = CD.lvScale(this.lv);
    switch (id) {
      case 'chuva': {
        const alive = this.enemies.filter(e => !e.under);
        for (let i = 0; i < 8; i++) {
          let x, y;
          const e = alive[i % Math.max(1, alive.length)];
          if (e) { x = e.x + (Math.random() - 0.5) * 0.6; y = e.y + (Math.random() - 0.5) * 0.6; }
          else { const t = this.pathTiles[Math.floor(Math.random() * this.pathTiles.length)]; x = t.c + 0.5; y = t.r + 0.5; }
          this.shots.push({ kind: 'rain', x: x, y: y, tx: x, ty: y, h: 6 + i * 0.8, dmg: 220 * sc, r: 1.3 });
        }
        this.floater(this.base.x, this.base.y - 1, 'CHUVA DE SUCATA!', '#ffcd38', 1.4);
        break;
      }
      case 'gelo':
        for (const e of this.enemies) e.stun = Math.max(e.stun, e.E.boss ? 1.5 : 4);
        this.fxAdd('frostall', COLS / 2, ROWS / 2, { life: 1 });
        break;
      case 'turbo': this.turboT = 15; break;
      case 'cachorro':
        for (const rt of this.routes) this.shots.push({ kind: 'dog', route: rt, d: rt.len - 0.3, sp: 4.5, dmg: 160 * sc, hit: new Set(), x: this.base.x, y: this.base.y, spin: 0 });
        this.floater(this.base.x, this.base.y - 0.8, 'AU AU AU!', '#fff', 1.4);
        break;
      case 'imapara': this.lootT = 20; break;
      case 'conserto': this.lives += 5; this.floater(this.base.x, this.base.y - 0.8, '+5 ❤', '#7ee07a', 1.4); break;
      case 'saco': { const n = Math.round(150 * CD.bountyMul(this.lv) / 1.5); this.money += n; this.floater(this.base.x, this.base.y - 0.8, '+' + n, '#ffd23a', 1.4); break; }
    }
    this.inv[id]--;
    this.powerCd[id] = P0.cd;
    this.powersUsed = (this.powersUsed || 0) + 1;
    this.emit('power', { id: id });
    return true;
  };

  // pontuação final da fase
  P.finalScore = function () {
    let s = this.score;
    if (this.state === 'won') s += this.lives * 100 + this.stars() * 1000 + Math.round(1000 * (1 + 0.05 * (this.lv - 1)));
    return Math.round(s);
  };

  P.stars = function () {
    if (this.state !== 'won') return 0;
    if (this.lives >= this.maxLives) return 3;
    if (this.lives >= this.maxLives * 0.5) return 2;
    return 1;
  };

  CD.Game = Game;
  CD.posAt = posAt;
})(typeof window !== 'undefined' ? window : globalThis);
