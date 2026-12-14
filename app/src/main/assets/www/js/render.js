/* CrashDefence - desenho do mapa, armas, bichos e efeitos */
(function (G) {
  'use strict';
  const CD = (G.CD = G.CD || {});
  const A = CD.Art, INK = A.INK;
  const COLS = CD.COLS, ROWS = CD.ROWS;

  function Renderer(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.layer = document.createElement('canvas');
    this.layerKey = '';
    this.T = 40; this.ox = 0; this.oy = 0; this.dpr = 1;
  }
  const R = Renderer.prototype;

  // área do mapa: x,y,w,h em pixels de CSS
  R.resize = function (x, y, w, h) {
    const dpr = Math.min(2, G.devicePixelRatio || 1);
    this.dpr = dpr;
    this.cv.style.left = x + 'px'; this.cv.style.top = y + 'px';
    this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.W = w; this.H = h;
    this.T = Math.floor(Math.min(w / COLS, h / ROWS));
    this.ox = Math.floor((w - this.T * COLS) / 2);
    this.oy = Math.floor((h - this.T * ROWS) / 2);
    this.layerKey = '';
  };
  // pixel (CSS, relativo ao canvas) -> quadrado
  R.toTile = function (px, py) {
    const c = Math.floor((px - this.ox) / this.T), r = Math.floor((py - this.oy) / this.T);
    return (c >= 0 && r >= 0 && c < COLS && r < ROWS) ? { c: c, r: r } : null;
  };

  R._buildLayer = function (g) {
    const T = this.T, dpr = this.dpr;
    const L = this.layer;
    L.width = this.cv.width; L.height = this.cv.height;
    const ctx = L.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // fundo fora do mapa
    ctx.fillStyle = '#5a3e26'; ctx.fillRect(0, 0, this.W, this.H);
    ctx.save();
    ctx.translate(this.ox, this.oy);
    ctx.scale(T, T);
    const seed = g.lv * 100;
    const isPath = (c, r) => { const t = g.tile(c, r); return t && (t.t === 'path' || t.t === 'base'); };
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const t = g.grid[r][c];
      ctx.save(); ctx.translate(c + 0.5, r + 0.5);
      if (t.t === 'path' || t.t === 'base') {
        const n = { u: isPath(c, r - 1) || (r === 0 && this._edge(g, c, r)), d: isPath(c, r + 1) || (r === ROWS - 1 && this._edge(g, c, r)),
          l: isPath(c - 1, r) || (c === 0 && this._edge(g, c, r)), r: isPath(c + 1, r) || (c === COLS - 1 && this._edge(g, c, r)) };
        A.pathTile(ctx, c, r, seed, n, g.L.pal);
      } else A.ground(ctx, c, r, seed, g.L.pal);
      ctx.restore();
    }
    // cerca de arame em volta do mapa
    ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 0.08; ctx.strokeRect(0, 0, COLS, ROWS);
    // cenário
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const t = g.grid[r][c];
      if (t.t === 'prop' && !(t.breakT > 0)) { ctx.save(); ctx.translate(c + 0.5, r + 0.5); A.prop(ctx, t.prop, t.seed); ctx.restore(); }
    }
    ctx.restore();
  };
  R._edge = function (g, c, r) {
    for (const s of g.spawns) if (Math.floor(Math.min(COLS - 0.01, s.x)) === c && Math.floor(Math.min(ROWS - 0.01, s.y)) === r) return true;
    return false;
  };

  R.draw = function (g, ui) {
    const ctx = this.ctx, T = this.T, dpr = this.dpr;
    const key = g.mapVersion + ':' + this.cv.width + 'x' + this.cv.height + ':' + g.lv;
    if (key !== this.layerKey) { this._buildLayer(g); this.layerKey = key; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.layer, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(this.ox, this.oy);
    ctx.scale(T, T);
    const t = g.time + (ui.clock || 0);

    // buracos de onde saem os bichos
    for (const s of g.spawns) {
      ctx.save(); ctx.translate(s.x + s.dx * 0.32, s.y + s.dy * 0.32);
      if (s.dy) ctx.rotate(Math.PI / 2);
      A.hole(ctx, t + s.x);
      ctx.restore();
    }

    // seleção / prévia
    const sel = ui.sel;
    if (sel) {
      ctx.save();
      ctx.translate(sel.c + 0.5, sel.r + 0.5);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.06; ctx.setLineDash([0.12, 0.08]);
      ctx.lineDashOffset = -t * 0.5;
      ctx.strokeRect(-0.48, -0.48, 0.96, 0.96);
      ctx.setLineDash([]);
      ctx.restore();
    }

    // cenário sendo quebrado (marretadas!)
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const tl = g.grid[r][c];
      if (tl.t === 'prop' && tl.breakT > 0) {
        ctx.save(); ctx.translate(c + 0.5 + Math.sin(t * 50) * 0.04, r + 0.5);
        const k = 1 - tl.breakT / 0.7;
        ctx.scale(1 + k * 0.1, 1 - k * 0.25);
        A.prop(ctx, tl.prop, tl.seed);
        ctx.restore();
        // marreta
        ctx.save(); ctx.translate(c + 0.85, r + 0.1); ctx.rotate(-0.6 + Math.abs(Math.sin(t * 14)) * 1.2);
        A.line(ctx, 0, 0, -0.35, 0.05, '#8b5e34', 0.07);
        A.rrect(ctx, -0.5, -0.06, 0.18, 0.24, 0.03, '#7c848f', INK, 0.035);
        ctx.restore();
      }
    }

    // barraco
    ctx.save(); ctx.translate(g.base.x, g.base.y - 0.1);
    ctx.scale(1.15, 1.15);
    A.base(ctx, t, ui.baseHurt || 0, g.lives / g.maxLives);
    ctx.restore();

    // alcance da arma selecionada ou da prévia
    const showRange = (x, y, range, ok) => {
      ctx.beginPath(); ctx.arc(x, y, range, 0, Math.PI * 2);
      ctx.fillStyle = ok ? 'rgba(255,255,255,0.12)' : 'rgba(255,80,80,0.15)'; ctx.fill();
      ctx.strokeStyle = ok ? 'rgba(255,255,255,0.75)' : 'rgba(255,90,90,0.8)'; ctx.lineWidth = 0.04; ctx.stroke();
    };
    if (ui.tower) showRange(ui.tower.x, ui.tower.y, ui.tower.st.range, true);
    if (ui.preview && sel) {
      const st = g.statsFor(ui.preview, 1);
      showRange(sel.c + 0.5, sel.r + 0.5, st.range, g.money >= g.buildCost(ui.preview));
      ctx.save(); ctx.globalAlpha = 0.65; ctx.translate(sel.c + 0.5, sel.r + 0.5);
      A.weapon(ctx, ui.preview.id, 1, { t: t, angle: -0.6 });
      ctx.restore();
    }

    // armas e bichos ordenados por altura (y)
    const list = [];
    for (const tw of g.towers) list.push({ y: tw.y, k: 0, o: tw });
    for (const e of g.enemies) list.push({ y: e.y + (e.air ? 0.6 : 0), k: 1, o: e });
    list.sort((a, b) => a.y - b.y);
    for (const it of list) {
      if (it.k === 0) this.drawTower(ctx, it.o, t, ui.tower === it.o);
      else this.drawEnemy(ctx, it.o, t);
    }

    // raios contínuos (laser, ímã)
    for (const tw of g.towers) {
      if (tw.w.kind === 'laser' && tw.target && !tw.target.dead) {
        const e = tw.target, mul = tw.beamMul || 1;
        const sx = tw.x + Math.cos(tw.angle) * 0.3, sy = tw.y - 0.08 + Math.sin(tw.angle) * 0.3;
        ctx.save(); ctx.globalAlpha = 0.85;
        A.line(ctx, sx, sy, e.x, e.y, 'rgba(255,240,140,0.6)', 0.1 + mul * 0.04);
        A.line(ctx, sx, sy, e.x, e.y, '#fffbe0', 0.04 + mul * 0.015);
        A.circ(ctx, e.x, e.y, 0.1 + Math.random() * 0.05 * mul, '#fff3a0', false);
        ctx.restore();
      }
      if (tw.w.kind === 'magnet' && tw.active) {
        ctx.save(); ctx.globalAlpha = 0.5;
        for (const e of g.enemies) {
          if (e.magT > 0.2 && (e.x - tw.x) ** 2 + (e.y - tw.y) ** 2 < tw.st.range * tw.st.range) {
            ctx.setLineDash([0.06, 0.08]); ctx.lineDashOffset = t * 2;
            A.line(ctx, tw.x, tw.y - 0.1, e.x, e.y, '#7ec8ff', 0.03);
          }
        }
        ctx.setLineDash([]); ctx.restore();
      }
    }

    this._turbo = g.turboT > 0;
    for (const s of g.shots) this.drawShot(ctx, s, t);
    for (const f of g.fx) this.drawFx(ctx, f, t);

    // textos flutuantes
    for (const f of g.floaters) {
      const k = f.t / f.life;
      ctx.save();
      ctx.translate(f.x, f.y - k * 0.6);
      const sc = f.size * (k < 0.15 ? 0.6 + k * 2.7 : 1);
      ctx.scale(sc / 40, sc / 40);
      ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      ctx.font = 'bold 15px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color; ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
  };

  R.drawTower = function (ctx, tw, t, selected) {
    ctx.save();
    ctx.translate(tw.x, tw.y);
    const st = { t: tw.anim + tw.id, angle: tw.angle, fire: tw.fire || 0, active: tw.active, pop: tw.pop, cdk: tw.w.kind === 'lob' ? 1 - Math.max(0, tw.cd) * tw.st.rate : 0 };
    if (tw.offT > 0) ctx.filter = 'grayscale(1) brightness(0.7)';
    A.weapon(ctx, tw.w.id, tw.lvl, st);
    ctx.filter = 'none';
    if (tw.offT > 0) { A.text(ctx, 'zzz', 0.25, -0.35 - (tw.anim % 1) * 0.1, 0.22, '#fff36a'); }
    if (this._turbo && !(tw.offT > 0)) { ctx.globalAlpha = 0.5 + Math.sin(tw.anim * 20) * 0.3; A.text(ctx, '⚡', -0.3, -0.3, 0.22, '#fff'); ctx.globalAlpha = 1; }
    // nível: pontinhos (1..10)
    const n = tw.lvl;
    if (n > 1) {
      const w = Math.min(n, 10) * 0.075;
      A.rrect(ctx, -w / 2 - 0.04, 0.32, w + 0.08, 0.11, 0.05, n >= 10 ? '#ffd23a' : 'rgba(30,20,15,0.8)', INK, 0.02);
      for (let i = 0; i < n; i++) A.circ(ctx, -w / 2 + 0.0375 + i * 0.075, 0.375, 0.025, n >= 10 ? '#fff' : (i < 5 ? '#7ee07a' : '#ffcd38'), false);
    }
    ctx.restore();
  };

  R.drawEnemy = function (ctx, e, t) {
    const E = e.E, s = E.size / 0.4;
    ctx.save();
    ctx.translate(e.x, e.y);
    // sombra
    if (!e.under) A.ell(ctx, 0, 0.2 * s + (e.air ? 0.15 : 0), 0.25 * s, 0.07 * s, 'rgba(0,0,0,0.25)', false);
    const fly = e.air ? -0.35 + Math.sin(e.anim * 4) * 0.05 : 0;
    ctx.translate(0, fly - (e.z || 0));
    const flip = e.dx < -0.1 ? -1 : 1;
    ctx.save();
    ctx.scale(s * flip, s);
    if (e.dy && Math.abs(e.dx) < 0.1) ctx.rotate(e.dy > 0 ? 0.25 : -0.25);
    const bob = e.under ? 0 : Math.abs(Math.sin(e.anim * 10)) * 0.03;
    ctx.translate(0, -bob);
    if (e.hitT > 0) ctx.filter = 'brightness(1.8)';
    A.enemy(ctx, e, E.id, e.anim);
    ctx.filter = 'none';
    ctx.restore();
    // estados
    if (e.burnT > 0) { for (let i = 0; i < 2; i++) { const k = (e.anim * 3 + i * 0.5) % 1; ctx.globalAlpha = 1 - k; A.circ(ctx, (i - 0.5) * 0.15, -0.1 - k * 0.3, 0.06 * (1 - k) + 0.02, i ? '#ff8a3a' : '#ffcd38', false); } ctx.globalAlpha = 1; }
    if (e.stun > 0) { for (let i = 0; i < 3; i++) { const a = e.anim * 6 + i * 2.1; A.star(ctx, Math.cos(a) * 0.2, -0.35 * s + Math.sin(a) * 0.06, 0.05, '#ffe36a'); } }
    if (e.slowShow > 0) { A.circ(ctx, 0.22 * s, -0.22 * s, 0.06, '#bde8ff', INK, 0.02); }
    // vida
    if (e.hp < e.maxHp && !e.under) {
      const w = E.boss ? 1 : 0.5, y = -0.42 * s - (E.boss ? 0.1 : 0);
      ctx.fillStyle = INK; ctx.fillRect(-w / 2 - 0.02, y - 0.02, w + 0.04, 0.1);
      const k = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = k > 0.5 ? '#7ee07a' : k > 0.25 ? '#ffcd38' : '#ff5a6a';
      ctx.fillRect(-w / 2, y, w * k, 0.06);
      if (e.shredT > 0) { ctx.fillStyle = '#7ec8ff'; ctx.fillRect(-w / 2, y + 0.06, w, 0.015); }
    }
    ctx.restore();
  };

  R.drawShot = function (ctx, s, t) {
    if (s.delay > 0) return;
    ctx.save();
    switch (s.kind) {
      case 'shot': case 'rocket': {
        ctx.translate(s.x, s.y - 0.1); ctx.rotate(s.ang || 0);
        switch (s.w) {
          case 'estilingue': A.poly(ctx, [-0.05, -0.04, 0.03, -0.04, 0.06, 0, 0.03, 0.04, -0.05, 0.04, -0.08, 0], '#c9ced6', INK, 0.02); break;
          case 'lata': A.rrect(ctx, -0.08, -0.06, 0.16, 0.12, 0.02, '#3aa848', INK, 0.025); break;
          case 'parafuso': A.line(ctx, -0.07, 0, 0.07, 0, '#c9ced6', 0.04); A.line(ctx, -0.07, -0.03, -0.07, 0.03, INK, 0.03); break;
          case 'torradeira': ctx.rotate(t * 10); A.rrect(ctx, -0.06, -0.06, 0.12, 0.12, 0.04, '#e0a050', INK, 0.02); break;
          case 'robo': A.circ(ctx, 0, 0, 0.08, '#7c848f', INK, 0.025); A.line(ctx, -0.18, 0, -0.08, 0, 'rgba(255,200,100,0.7)', 0.05); break;
          case 'botijao': A.rrect(ctx, -0.12, -0.07, 0.22, 0.14, 0.06, '#ff8a1f', INK, 0.025); A.circ(ctx, -0.16, 0, 0.05 + Math.random() * 0.03, '#ffcd38', false); break;
          default: A.circ(ctx, 0, 0, 0.05, '#fff', INK, 0.02);
        }
        break;
      }
      case 'lob': {
        ctx.translate(s.x, s.y - (s.h || 0) - 0.1);
        ctx.rotate(s.spin);
        if (s.w === 'privada') { A.ell(ctx, 0, 0.02, 0.13, 0.09, '#fafafa', INK, 0.03); A.rrect(ctx, -0.07, -0.16, 0.14, 0.1, 0.02, '#fafafa', INK, 0.025); }
        else { A.rrect(ctx, -0.12, -0.08, 0.24, 0.16, 0.05, '#c9ced6', INK, 0.03); A.rrect(ctx, -0.02, -0.14, 0.04, 0.06, 0.01, '#2b2b33', false); }
        break;
      }
      case 'pierce': {
        ctx.translate(s.x, s.y - 0.1); ctx.rotate(s.ang);
        A.line(ctx, -0.25, 0, 0.05, 0, '#2b2b33', 0.04);
        A.poly(ctx, [0.0, -0.08, 0.2, 0, 0.0, 0.08], '#e8445a', INK, 0.02);
        break;
      }
      case 'boomerang': {
        ctx.translate(s.x, s.y - 0.1); ctx.rotate(s.spin);
        ctx.beginPath();
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = i % 2 ? 0.1 : 0.14; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.closePath(); ctx.fillStyle = '#e0e4ea'; ctx.fill(); ctx.lineWidth = 0.02; ctx.strokeStyle = INK; ctx.stroke();
        A.circ(ctx, 0, 0, 0.04, '#e8445a', false);
        break;
      }
      case 'rain': {
        A.ell(ctx, s.tx, s.ty + 0.1, 0.25 * (1 - s.h / 14), 0.08, 'rgba(0,0,0,0.3)', false);
        ctx.translate(s.tx, s.ty - s.h * 0.5); ctx.rotate(s.h);
        const k = Math.floor(s.r * 10 + s.tx * 3) % 3;
        if (k === 0) { A.rrect(ctx, -0.2, -0.15, 0.4, 0.3, 0.04, '#e6ecef', INK, 0.035); A.line(ctx, -0.2, -0.04, 0.2, -0.04, INK, 0.025); }
        else if (k === 1) { A.circ(ctx, 0, 0, 0.18, '#2b2b33', INK, 0.035); A.circ(ctx, 0, 0, 0.07, '#9aa4b0', false); }
        else { A.rrect(ctx, -0.14, -0.2, 0.28, 0.4, 0.05, '#d8433a', INK, 0.035); }
        break;
      }
      case 'dog': {
        ctx.translate(s.x, s.y - 0.1 - Math.abs(Math.sin(s.spin)) * 0.08);
        if ((s.dx || 0) < 0) ctx.scale(-1, 1);
        A.ell(ctx, 0, 0, 0.22, 0.13, '#d8a060', INK, 0.035);
        A.circ(ctx, 0.2, -0.1, 0.12, '#d8a060', INK, 0.035);
        A.ell(ctx, 0.14, -0.18, 0.05, 0.08, '#8b5e34', INK, 0.025);
        A.circ(ctx, 0.24, -0.13, 0.025, INK, false);
        A.poly(ctx, [0.26, -0.04, 0.34, -0.06, 0.3, 0.0], '#fff', INK, 0.015);
        for (let i = 0; i < 4; i++) A.line(ctx, -0.14 + i * 0.09, 0.1, -0.14 + i * 0.09 + Math.sin(s.spin + i) * 0.06, 0.2, INK, 0.035);
        A.line(ctx, -0.22, -0.02, -0.32, -0.14 + Math.sin(s.spin * 2) * 0.05, INK, 0.035);
        break;
      }
      case 'tire': {
        ctx.translate(s.x, s.y - 0.05);
        ctx.rotate(-s.spin);
        A.circ(ctx, 0, 0, 0.2, '#2b2b33', INK, 0.04);
        A.circ(ctx, 0, 0, 0.08, '#9aa4b0', INK, 0.025);
        for (let i = 0; i < 4; i++) A.line(ctx, 0, 0, Math.cos(i * 1.57) * 0.08, Math.sin(i * 1.57) * 0.08, INK, 0.02);
        break;
      }
    }
    ctx.restore();
  };

  R.drawFx = function (ctx, f, t) {
    const k = f.t / f.life;
    ctx.save();
    switch (f.type) {
      case 'boom': {
        const r = (f.r || 0.8) * (0.4 + k * 0.7);
        ctx.globalAlpha = 1 - k;
        A.circ(ctx, f.x, f.y, r, '#ff8a3a', false);
        A.circ(ctx, f.x, f.y, r * 0.65, '#ffcd38', false);
        A.circ(ctx, f.x, f.y, r * 0.3, '#fff6c4', false);
        for (let i = 0; i < 6; i++) { const a = i * 1.05 + f.x; A.circ(ctx, f.x + Math.cos(a) * r * 1.1, f.y + Math.sin(a) * r * 1.1, 0.06 * (1 - k), '#7c848f', false); }
        break;
      }
      case 'hit': { ctx.globalAlpha = 1 - k; A.star(ctx, f.x, f.y, 0.1 + k * 0.1, '#fff6c4'); break; }
      case 'poof': case 'dirt': {
        ctx.globalAlpha = 1 - k;
        for (let i = 0; i < 5; i++) { const a = i * 1.26; A.circ(ctx, f.x + Math.cos(a) * k * 0.4, f.y + Math.sin(a) * k * 0.3, 0.12 * (1 - k * 0.5), f.type === 'dirt' ? '#8b6a42' : '#e8e0d8', false); }
        break;
      }
      case 'debris': {
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785 + 0.3, d = k * 0.7;
          ctx.globalAlpha = 1 - k;
          ctx.save(); ctx.translate(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.6 - Math.sin(k * Math.PI) * 0.4); ctx.rotate(k * 8 + i);
          A.rrect(ctx, -0.05, -0.04, 0.1, 0.08, 0.01, i % 2 ? '#9aa4b0' : '#c0622a', INK, 0.015);
          ctx.restore();
        }
        ctx.globalAlpha = (1 - k) * 0.8;
        A.circ(ctx, f.x, f.y, 0.2 + k * 0.4, '#d8c8b0', false);
        break;
      }
      case 'splat': {
        // bicho derrotado: voa de costas com X nos olhos
        ctx.globalAlpha = 1 - k;
        ctx.translate(f.x, f.y - Math.sin(k * Math.PI) * 0.5);
        ctx.rotate(k * 6 * (f.dx < 0 ? -1 : 1));
        const s = (f.size || 0.35) / 0.4;
        ctx.scale(s, -s);
        A.enemy(ctx, null, f.id, 0);
        ctx.restore(); ctx.save();
        ctx.globalAlpha = 1 - k;
        for (let i = 0; i < 4; i++) { const a = i * 1.57 + k * 3; A.star(ctx, f.x + Math.cos(a) * k * 0.5, f.y + Math.sin(a) * k * 0.4 - 0.2, 0.06, '#ffe36a'); }
        break;
      }
      case 'heal': {
        ctx.globalAlpha = 1 - k;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * k, 0, Math.PI * 2); ctx.strokeStyle = '#7ee07a'; ctx.lineWidth = 0.06; ctx.stroke();
        A.text(ctx, '+', f.x, f.y - 0.4 - k * 0.3, 0.3, '#7ee07a');
        break;
      }
      case 'wind': {
        ctx.globalAlpha = (1 - k) * 0.7;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.3 + k * 0.7) - i * 0.15, i, i + 2.2); ctx.strokeStyle = '#e8f4fb'; ctx.lineWidth = 0.06; ctx.stroke(); }
        break;
      }
      case 'zapring': {
        ctx.globalAlpha = 1 - k;
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, r = f.r * (0.5 + k * 0.5) + (i % 2 ? 0.1 : -0.1); ctx.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r); }
        ctx.strokeStyle = '#fff36a'; ctx.lineWidth = 0.05; ctx.stroke();
        ctx.globalAlpha = (1 - k) * 0.2; A.circ(ctx, f.x, f.y, f.r, '#7ec8ff', false);
        break;
      }
      case 'frost': {
        ctx.globalAlpha = (1 - k) * 0.25;
        A.circ(ctx, f.x, f.y, f.r * (0.6 + 0.4 * k), '#bde8ff', false);
        ctx.globalAlpha = (1 - k) * 0.8;
        for (let i = 0; i < 5; i++) { const a = i * 1.26 + f.x * 3; A.text(ctx, '❄', f.x + Math.cos(a) * f.r * 0.7 * k, f.y + Math.sin(a) * f.r * 0.7 * k, 0.2, '#e6f7ff'); }
        break;
      }
      case 'flame': {
        for (let i = 0; i < 5; i++) {
          const kk = (k + i * 0.2) % 1;
          const x = f.x + (f.tx - f.x) * kk, y = f.y + (f.ty - f.y) * kk - 0.08;
          ctx.globalAlpha = 1 - k * 0.8;
          A.circ(ctx, x + Math.sin(t * 30 + i) * 0.05, y, 0.06 + kk * 0.1, i % 2 ? '#ff8a3a' : '#ffcd38', false);
        }
        break;
      }
      case 'bolt': {
        ctx.globalAlpha = 1 - k;
        const P = f.pts;
        for (const [c, w] of [['#7ec8ff', 0.12], ['#ffffff', 0.04]]) {
          ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y - 0.1);
          for (let i = 1; i < P.length; i++) {
            const a = P[i - 1], b = P[i];
            for (let j = 1; j <= 3; j++) { const q = j / 3; ctx.lineTo(a.x + (b.x - a.x) * q + (j < 3 ? (Math.random() - 0.5) * 0.25 : 0), a.y + (b.y - a.y) * q - 0.1 + (j < 3 ? (Math.random() - 0.5) * 0.25 : 0)); }
          }
          ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.stroke();
        }
        break;
      }
      case 'beam': {
        ctx.globalAlpha = 1 - k;
        A.line(ctx, f.x, f.y - 0.1, f.tx, f.ty, 'rgba(255,106,213,0.6)', 0.18 * (1 - k));
        A.line(ctx, f.x, f.y - 0.1, f.tx, f.ty, '#fff', 0.05);
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(f.tx, f.ty, 0.1 + i * 0.1 + k * 0.2, 0, Math.PI * 2); ctx.strokeStyle = '#ff6ad5'; ctx.lineWidth = 0.03; ctx.stroke(); }
        break;
      }
      case 'frostall': {
        ctx.globalAlpha = (1 - k) * 0.45;
        ctx.fillStyle = '#bde8ff'; ctx.fillRect(0, 0, COLS, ROWS);
        ctx.globalAlpha = (1 - k);
        for (let i = 0; i < 18; i++) A.text(ctx, '❄', (i * 3.7) % COLS + 0.5, (i * 2.3) % ROWS + 0.5 - k, 0.5, '#fff');
        break;
      }
      case 'smoke': { ctx.globalAlpha = (1 - k) * 0.5; A.circ(ctx, f.x, f.y - 0.1 - k * 0.2, 0.05 + k * 0.1, '#ccc', false); break; }
    }
    ctx.restore();
  };

  // ícone de arma/bicho para os botões (canvas pequeno)
  CD.drawIcon = function (canvas, kind, id, lvl) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2 + (kind === 'enemy' ? h * 0.06 : h * 0.02));
    const s = Math.min(w, h) * (kind === 'prop' ? 0.85 : 0.9);
    if (kind === 'enemy') { const E = CD.ENEMY[id]; const k = 0.4 / Math.max(0.36, E.size); ctx.scale(s * k * 1.1, s * k * 1.1); A.enemy(ctx, { ballT: 0 }, id, 0.3); }
    else if (kind === 'prop') { ctx.scale(s, s); A.prop(ctx, id, 3); }
    else if (kind === 'base') { ctx.scale(s * 0.75, s * 0.75); A.base(ctx, 0, 0, 1); }
    else { ctx.scale(s, s); A.weapon(ctx, id, lvl || 1, { t: 0.5, angle: -0.5 }); }
    ctx.restore();
  };

  CD.Renderer = Renderer;
})(typeof window !== 'undefined' ? window : globalThis);
