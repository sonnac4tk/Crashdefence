/* CrashDefence - telas, controles e laço principal */
(function (G) {
  'use strict';
  const CD = G.CD;
  const Save = CD.Save, Audio = CD.Audio, A = CD.Art;
  const save = Save.load();
  Audio.setEnabled(save.sound); Audio.setMusic(save.music);

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const fmt = (n) => Math.floor(n).toLocaleString('pt-BR');

  // ---------------------------------------------------------------------------
  // TELAS
  // ---------------------------------------------------------------------------
  let current = 'menu', history = [];
  function show(id, push) {
    if (push !== false && current !== id) history.push(current);
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    current = id;
    document.body.classList.toggle('playing', id === 'hud');
    if (id === 'menu') { history = []; Audio.playMusic('musica_menu'); }
    if (id === 'levels') { Audio.playMusic('musica_menu'); renderLevels(); }
    if (id === 'workshop') { Audio.playMusic('musica_menu'); renderWorkshop(); }
    if (id === 'almanac') { Audio.playMusic('musica_menu'); renderAlmanac(); }
    if (id === 'shop') { Audio.playMusic('musica_menu'); renderShop(); }
    if (id === 'ranking') { Audio.playMusic('musica_menu'); renderRanking(); }
    if (id === 'profiles') { Audio.playMusic('musica_menu'); renderProfiles(); }
    if (id === 'menu' || id === 'ranking') refreshPlayerName();
  }
  function back() { const prev = history.pop() || 'menu'; show(prev, false); }
  function overlay(id, on) { $('#' + id).classList.toggle('active', !!on); }
  let toastT = 0;
  function toast(msg, ms) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms || 2200);
  }
  let bannerT = 0;
  function banner(html, red, ms) {
    const b = $('#banner'); b.innerHTML = html; b.classList.toggle('red', !!red); b.classList.add('show');
    clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('show'), ms || 1800);
  }
  function icon(kind, id, size, lvl) {
    const c = document.createElement('canvas'); c.width = size || 96; c.height = size || 96;
    CD.drawIcon(c, kind, id, lvl);
    return c;
  }

  $$('[data-go]').forEach(b => b.addEventListener('click', () => {
    Audio.init(); Audio.resume(); Audio.on('click');
    const go = b.dataset.go;
    if (go === 'back') back(); else show(go);
  }));

  // som, música, ajuda, atualização
  function refreshSettings() {
    $('#soundBtn').textContent = save.sound ? '🔊 Som' : '🔇 Som';
    $('#musicBtn').textContent = save.music ? '🎵 Música' : '🎵 Desligada';
  }
  refreshSettings();
  $('#soundBtn').addEventListener('click', () => { save.sound = !save.sound; Audio.init(); Audio.setEnabled(save.sound); Save.save(); refreshSettings(); Audio.on('click'); });
  $('#musicBtn').addEventListener('click', () => { save.music = !save.music; Audio.init(); Audio.setMusic(save.music); Save.save(); refreshSettings(); Audio.on('click'); });
  $('#helpBtn').addEventListener('click', () => { Audio.init(); Audio.on('click'); overlay('help', true); });
  $('#helpClose').addEventListener('click', () => { Audio.on('click'); overlay('help', false); if (!save.seenHelp) { save.seenHelp = true; Save.save(); } });
  if (G.AndroidApp) {
    try { $('#version').textContent = 'v' + G.AndroidApp.getVersion(); } catch (e) { /* sem versão */ }
    $('#updateBtn').style.display = '';
    $('#updateBtn').addEventListener('click', () => { Audio.on('click'); try { G.AndroidApp.checkUpdate(); } catch (e) { /* ignora */ } });
  }
  document.addEventListener('pointerdown', () => { Audio.init(); Audio.resume(); }, { once: true });

  // ---------------------------------------------------------------------------
  // FUNDO ANIMADO DO MENU
  // ---------------------------------------------------------------------------
  const menuCv = $('#menuBg'), mctx = menuCv.getContext('2d');
  const menuBugs = [];
  let menuT = 0;
  function drawMenu(dt) {
    const dpr = Math.min(2, G.devicePixelRatio || 1);
    const w = innerWidth, h = innerHeight;
    if (menuCv.width !== Math.round(w * dpr) || menuCv.height !== Math.round(h * dpr)) { menuCv.width = Math.round(w * dpr); menuCv.height = Math.round(h * dpr); }
    menuT += dt;
    const T = Math.max(44, h / 8);
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mctx.fillStyle = '#b38455'; mctx.fillRect(0, 0, w, h);
    mctx.save(); mctx.scale(T, T);
    const cols = Math.ceil(w / T) + 1, rows = Math.ceil(h / T) + 1, pr = rows - 2;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      mctx.save(); mctx.translate(c + 0.5, r + 0.5);
      if (r === pr) A.pathTile(mctx, c, r, 7, { l: true, r: true }); else A.ground(mctx, c, r, 7);
      mctx.restore();
    }
    // cenário de fundo
    const props = ['carro', 'geladeira', 'pneus', 'tv', 'sofa', 'barril', 'fogao', 'maquina', 'privada', 'lata'];
    for (let i = 0; i < cols; i += 2) { mctx.save(); mctx.translate(i + 0.5 + (i % 4 ? 0.3 : 0), 0.7 + (i % 3) * 0.5); A.prop(mctx, props[i % props.length], i); mctx.restore(); }
    for (let i = 1; i < cols; i += 3) { mctx.save(); mctx.translate(i + 0.5, pr - 1.5); A.weapon(mctx, CD.WEAPONS[(i * 7) % 20].id, 1 + (i % 10), { t: menuT + i, angle: Math.PI / 2 + Math.sin(menuT + i) * 0.5 }); mctx.restore(); }
    // bichos passando
    if (menuBugs.length < 7 && Math.random() < dt * 0.9) {
      const ids = ['cupim', 'traca', 'lesma', 'barata', 'rato', 'gafanhoto', 'besouro', 'caramujo', 'rainha', 'minhoca', 'mosquito', 'mariposa'];
      const id = ids[Math.floor(Math.random() * ids.length)];
      menuBugs.push({ id: id, E: CD.ENEMY[id], x: -1, anim: Math.random() * 5, under: false, ballT: 0 });
    }
    for (const b of menuBugs) {
      b.x += b.E.speed * dt * 0.9; b.anim += dt;
      mctx.save(); mctx.translate(b.x, pr + 0.5 - (b.E.air ? 0.5 + Math.sin(b.anim * 4) * 0.05 : 0));
      const s = b.E.size / 0.4; mctx.scale(s, s);
      A.enemy(mctx, b, b.id, b.anim);
      mctx.restore();
    }
    for (let i = menuBugs.length - 1; i >= 0; i--) if (menuBugs[i].x > cols + 1) menuBugs.splice(i, 1);
    mctx.restore();
    mctx.fillStyle = 'rgba(30,18,10,0.35)'; mctx.fillRect(0, 0, w, h);
  }

  // ---------------------------------------------------------------------------
  // MAPA DE FASES
  // ---------------------------------------------------------------------------
  function updateGears() {
    $$('.gear-val').forEach(e => { e.textContent = save.gears; });
    $$('.coin-val').forEach(e => { e.textContent = fmt(save.coins); });
  }
  let world = -1;
  $('#worldPrev').addEventListener('click', () => { Audio.on('click'); setWorld(world - 1); });
  $('#worldNext').addEventListener('click', () => { Audio.on('click'); setWorld(world + 1); });
  function setWorld(w) {
    const maxW = CD.WORLDS.length - 1;
    world = Math.max(0, Math.min(maxW, w));
    renderLevels();
  }
  function renderLevels() {
    updateGears();
    if (world < 0) world = CD.worldOf(Math.min(save.unlocked, CD.TOTAL_LEVELS));
    const W = CD.WORLDS[world];
    $('#starsTotal').textContent = '★ ' + Save.totalStars() + '/' + CD.TOTAL_LEVELS * 3;
    $('#worldTitle').innerHTML = 'Mundo ' + (world + 1) + '<small>' + W.name + '</small>';
    $('#worldPrev').classList.toggle('off', world === 0);
    $('#worldNext').classList.toggle('off', world === CD.WORLDS.length - 1);
    const dots = $('#worldDots'); dots.innerHTML = '';
    CD.WORLDS.forEach((w, i) => {
      const d = document.createElement('i');
      const done = save.stars[(i + 1) * 10] > 0, lock = i * 10 + 1 > save.unlocked;
      d.className = (i === world ? 'cur' : done ? 'done' : lock ? 'lock' : '');
      d.title = w.name;
      d.addEventListener('click', () => { Audio.on('click'); setWorld(i); });
      dots.appendChild(d);
    });
    const grid = $('#levelGrid'); grid.innerHTML = '';
    for (let i = world * 10; i < Math.min(CD.LEVELS.length, world * 10 + 10); i++) {
      const L = CD.LEVELS[i];
      const n = i + 1, lock = n > save.unlocked, st = save.stars[n] || 0;
      const d = document.createElement('div');
      d.className = 'lvl' + (lock ? ' locked' : '') + (L.boss ? ' boss' : '');
      d.innerHTML = '<div class="num">' + n + '</div>';
      const newest = L.boss || L.pool.filter(id => !(i > 0 && CD.LEVELS[i - 1].pool.includes(id)))[0] || L.pool[0];
      d.appendChild(icon('enemy', newest, 96));
      const best = save.scores[n] ? '<div class="best">🏆 ' + fmt(save.scores[n]) + '</div>' : '';
      d.insertAdjacentHTML('beforeend', '<div class="nm">' + (L.boss ? '👑 ' : '') + L.name + '</div><div class="st">' + '<b>★</b>'.repeat(st) + '★'.repeat(3 - st) + '</div>' + best);
      d.addEventListener('click', () => {
        Audio.init(); Audio.resume();
        if (lock) { Audio.on('error'); toast('Vença a fase ' + (n - 1) + ' primeiro!'); return; }
        Audio.on('click');
        startLevel(i);
      });
      grid.appendChild(d);
    }
  }

  // ---------------------------------------------------------------------------
  // LOJA DO VOVÔ
  // ---------------------------------------------------------------------------
  let shopTab = 'pow';
  $('#tabPow').addEventListener('click', () => { Audio.on('click'); shopTab = 'pow'; renderShop(); });
  $('#tabExt').addEventListener('click', () => { Audio.on('click'); shopTab = 'ext'; renderShop(); });
  $('#tabPerm').addEventListener('click', () => { Audio.on('click'); shopTab = 'perm'; renderShop(); });
  function shopItem(ico, name, desc, own, buttons) {
    const d = document.createElement('div'); d.className = 'shop-item';
    d.innerHTML = '<div class="ico">' + ico + '</div><div class="txt"><h3>' + name + '</h3><p>' + desc + '</p><div class="own">' + own + '</div></div><div class="buy"></div>';
    const b = d.querySelector('.buy');
    for (const bt of buttons) {
      const e = document.createElement('button');
      e.className = 'btn small ' + (bt.off ? 'off' : 'green');
      e.innerHTML = bt.label;
      e.addEventListener('click', () => {
        if (bt.off) { Audio.on('error'); toast(bt.why || 'Faltam moedas 🪙'); return; }
        bt.act(); Audio.on('buy'); Save.save(); renderShop();
      });
      b.appendChild(e);
    }
    return d;
  }
  function buyBtns(id, price) {
    const out = [];
    for (const q of [1, 5]) {
      const cost = q === 5 ? Math.round(price * 4.5) : price;
      out.push({ label: (q > 1 ? 'x5 ' : 'x1 ') + '🪙' + fmt(cost), off: save.coins < cost, act: () => { save.coins -= cost; save.inv[id] = (save.inv[id] || 0) + q; toast('Comprou ' + q + 'x ' + (CD.POWER[id] || CD.EXTRAS.find(e => e.id === id)).name + '!'); } });
    }
    return out;
  }
  function renderShop() {
    updateGears();
    $('#tabPow').classList.toggle('on', shopTab === 'pow');
    $('#tabExt').classList.toggle('on', shopTab === 'ext');
    $('#tabPerm').classList.toggle('on', shopTab === 'perm');
    const list = $('#shopList'); list.innerHTML = '';
    const hint = $('#shopHint');
    if (shopTab === 'pow') {
      hint.innerHTML = 'Poderes ficam no bolso e são usados na <b>barra embaixo do mapa</b> durante a fase. Ganhe moedas 🪙 fazendo pontos nas fases (100 pontos = 1 moeda).';
      for (const p of CD.POWERS) list.appendChild(shopItem(p.icon, p.name, p.desc + ' <i>(recarga ' + p.cd + 's)</i>', 'No bolso: <b>' + (save.inv[p.id] || 0) + '</b>', buyBtns(p.id, p.price)));
    } else if (shopTab === 'ext') {
      hint.innerHTML = 'Recursos extras que ajudam nas fases mais difíceis. São gastos automaticamente.';
      for (const p of CD.EXTRAS) list.appendChild(shopItem(p.icon, p.name, p.desc, 'No bolso: <b>' + (save.inv[p.id] || 0) + '</b>', buyBtns(p.id, p.price)));
      const gp = 10, gc = 60;
      list.appendChild(shopItem('⚙', 'Caixa de Engrenagens', 'Troca moedas por ' + gp + ' engrenagens para gastar na Oficina do Vovô.', 'Engrenagens: <b>' + save.gears + '</b>',
        [{ label: '🪙' + gc, off: save.coins < gc, act: () => { save.coins -= gc; save.gears += gp; toast('+' + gp + ' engrenagens ⚙'); } }]));
    } else {
      hint.innerHTML = 'Melhorias <b>permanentes</b>: valem para todas as fases, para sempre.';
      for (const p of CD.PERMS) {
        const n = save.perm[p.id] || 0, max = n >= p.max, cost = CD.permCost(p, n);
        const bar = '▰'.repeat(n) + '▱'.repeat(p.max - n);
        list.appendChild(shopItem('🛠', p.name, p.desc + ' (por nível)', '<span style="letter-spacing:-1px">' + bar + '</span> ' + n + '/' + p.max,
          [max ? { label: 'MÁXIMO', off: true, why: 'Já está no máximo!' } : { label: '🪙' + fmt(cost), off: save.coins < cost, act: () => { save.coins -= cost; save.perm[p.id] = n + 1; toast(p.name + ' nível ' + (n + 1) + '!'); } }]));
      }
    }
  }

  // ---------------------------------------------------------------------------
  // RANKING
  // ---------------------------------------------------------------------------
  let rankTab = 'runs';
  $('#tabRuns').addEventListener('click', () => { Audio.on('click'); rankTab = 'runs'; renderRanking(); });
  $('#tabRec').addEventListener('click', () => { Audio.on('click'); rankTab = 'rec'; renderRanking(); });
  $('#tabAll').addEventListener('click', () => { Audio.on('click'); rankTab = 'all'; renderRanking(); });
  function renderRanking() {
    $('#tabRuns').classList.toggle('on', rankTab === 'runs');
    $('#tabRec').classList.toggle('on', rankTab === 'rec');
    $('#tabAll').classList.toggle('on', rankTab === 'all');
    $('#rankTotal').textContent = fmt(Save.totalScore());
    const levelsDone = Object.keys(save.scores).length;
    $('#rankStats').innerHTML =
      'Fases vencidas: <b>' + Object.keys(save.stars).filter(k => save.stars[k] > 0).length + '/' + CD.TOTAL_LEVELS + '</b><br>' +
      'Estrelas: <b>' + Save.totalStars() + '</b><br>' +
      'Bichos esmagados: <b>' + fmt(save.kills) + '</b><br>' +
      'Partidas: <b>' + save.plays + '</b> · Vitórias: <b>' + save.wins + '</b><br>' +
      'Fases com recorde: <b>' + levelsDone + '</b>';
    const list = $('#rankList'); list.innerHTML = '';
    let rows = [];
    if (rankTab === 'all') rows = Save.profiles().map(p => Save.summary(p.id)).sort((a, b) => b.score - a.score)
      .map(p => ({ a: esc(p.name) + (p.current ? ' <small>(você)</small>' : ''), b: 'Fase ' + Math.min(p.unlocked, CD.TOTAL_LEVELS) + ' · ★ ' + p.stars + ' · ' + fmt(p.kills) + ' bichos', sc: p.score }));
    else if (rankTab === 'runs') rows = save.runs.map(r => ({ a: esc(r.name || 'Sucateiro'), b: 'Fase ' + r.lv + ' · ' + (r.won ? '★'.repeat(r.stars) : 'derrota') + ' · ' + r.date, sc: r.score }));
    else rows = Object.keys(save.scores).map(k => +k).sort((a, b) => a - b).map(n => ({ a: 'Fase ' + n + ' — ' + CD.LEVELS[n - 1].name, b: '★'.repeat(save.stars[n] || 0), sc: save.scores[n] }));
    if (!rows.length) { list.innerHTML = '<div class="rank-empty">Ainda não tem pontuação. Vai lá esmagar uns bichos! 🪳</div>'; return; }
    rows.forEach((r, i) => {
      const d = document.createElement('div'); d.className = 'rank-row';
      d.innerHTML = '<span class="pos">' + (rankTab !== 'rec' ? (i + 1) + 'º' : '') + '</span><span>' + r.a + '<div class="sub">' + r.b + '</div></span><span></span><span class="sc">' + fmt(r.sc) + '</span>';
      list.appendChild(d);
    });
  }

  // ---------------------------------------------------------------------------
  // CONTAS (até 5 jogos salvos)
  // ---------------------------------------------------------------------------
  function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function refreshPlayerName() { $$('.pname').forEach(e => { e.textContent = save.name || 'Jogador'; }); }
  refreshPlayerName();

  let nameCb = null;
  const nameInput = $('#nameInput');
  function askName(title, value, cb) {
    $('#nameTitle').textContent = title;
    nameInput.value = value || '';
    nameCb = cb;
    overlay('nameDlg', true);
    setTimeout(() => { nameInput.focus(); nameInput.select(); }, 60);
  }
  function closeName(ok) {
    const v = nameInput.value.trim();
    if (ok && !v) { Audio.on('error'); toast('Escreve um nome!'); return; }
    overlay('nameDlg', false); nameInput.blur();
    const cb = nameCb; nameCb = null;
    if (ok && cb) cb(v);
  }
  $('#nameOk').addEventListener('click', () => { Audio.on('click'); closeName(true); });
  $('#nameCancel').addEventListener('click', () => { Audio.on('click'); closeName(false); });
  nameInput.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') closeName(true);
    if (e.key === 'Escape') closeName(false);
  });

  let confirmCb = null;
  function askConfirm(title, msg, cb) {
    $('#confirmTitle').textContent = title; $('#confirmMsg').innerHTML = msg;
    confirmCb = cb; overlay('confirmDlg', true);
  }
  $('#confirmYes').addEventListener('click', () => { overlay('confirmDlg', false); const cb = confirmCb; confirmCb = null; if (cb) cb(); });
  $('#confirmNo').addEventListener('click', () => { Audio.on('click'); overlay('confirmDlg', false); confirmCb = null; });

  function switchProfile(id) {
    Save.switchTo(id);
    try { sessionStorage.setItem('cd-after-switch', '1'); } catch (e) { /* ignora */ }
    G.location.reload();   // recarrega tudo com o progresso da outra conta
  }
  function renderProfiles() {
    const list = $('#profList'); list.innerHTML = '';
    for (const p of Save.profiles()) {
      const sm = Save.summary(p.id);
      const d = document.createElement('div');
      d.className = 'prof' + (sm.current ? ' cur' : '');
      d.innerHTML = '<div class="top"><div class="av">' + (sm.current ? '😎' : '🙂') + '</div><h3>' + esc(sm.name) + '</h3>' + (sm.current ? '<span class="tag">JOGANDO</span>' : '') + '</div>' +
        '<div class="info">Fase <b>' + Math.min(sm.unlocked, CD.TOTAL_LEVELS) + '</b>/' + CD.TOTAL_LEVELS + ' · ★ <b>' + sm.stars + '</b> · 🪙 <b>' + fmt(sm.coins) + '</b><br>🏆 <b>' + fmt(sm.score) + '</b> pontos · ' + fmt(sm.kills) + ' bichos</div>' +
        '<div class="acts"></div>';
      const acts = d.querySelector('.acts');
      const mk = (cls, html, fn) => { const b = document.createElement('button'); b.className = 'btn small ' + cls; b.innerHTML = html; b.addEventListener('click', fn); acts.appendChild(b); };
      if (sm.current) mk('primary grow', '▶ Jogar', () => { Audio.on('click'); show('levels'); });
      else mk('green grow', '👤 Usar esta', () => { Audio.on('click'); switchProfile(p.id); });
      mk('', '✏️', () => {
        Audio.on('click');
        askName('Novo nome', sm.name, (v) => { Save.rename(p.id, v); refreshPlayerName(); renderProfiles(); toast('Agora é ' + v + '!'); });
      });
      mk('danger', '🗑', () => {
        Audio.on('click');
        askConfirm('Apagar ' + sm.name + '?', 'Todo o progresso dessa conta (fases, estrelas, moedas, poderes e ranking) vai pro ferro-velho <b>para sempre</b>.', () => {
          Audio.on('smash');
          const wasCur = sm.current;
          Save.remove(p.id);
          if (wasCur) switchProfile(Save.currentId());
          else { renderProfiles(); toast('Conta apagada.'); }
        });
      });
      list.appendChild(d);
    }
    if (Save.canCreate()) {
      const d = document.createElement('div'); d.className = 'prof empty';
      d.innerHTML = '➕ Novo jogo<small>(' + Save.profiles().length + '/' + Save.MAX + ' contas)</small>';
      d.addEventListener('click', () => {
        Audio.on('click');
        askName('Nova conta', '', (v) => {
          const id = Save.create(v);
          if (!id) { Audio.on('error'); toast('Já tem ' + Save.MAX + ' contas. Apague uma primeiro.'); return; }
          Audio.on('buy'); switchProfile(id);
        });
      });
      list.appendChild(d);
    }
  }

  // ---------------------------------------------------------------------------
  // OFICINA DO VOVÔ
  // ---------------------------------------------------------------------------
  function renderWorkshop() {
    updateGears();
    const wv = $('#wsVovo'), c = wv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 160, 160); c.translate(80, 84); c.scale(90, 90); A.vovo(c, 1, '');
    const list = $('#wsList'); list.innerHTML = '';
    for (const u of CD.WORKSHOP) {
      const n = save.workshop[u.id] || 0, max = n >= u.max, cost = CD.workshopCost(n);
      const d = document.createElement('div'); d.className = 'ws-item';
      d.innerHTML = '<h3>' + u.name + '</h3><p>' + u.desc + '</p><div class="row"><div class="pips">' +
        Array.from({ length: u.max }, (_, i) => '<i class="' + (i < n ? 'on' : '') + '"></i>').join('') + '</div></div>';
      const b = document.createElement('button');
      b.className = 'btn small ' + (max ? '' : 'primary');
      b.textContent = max ? 'MÁXIMO' : 'Melhorar ⚙ ' + cost;
      if (max || save.gears < cost) b.classList.add('off');
      b.addEventListener('click', () => {
        if (max) return;
        if (save.gears < cost) { Audio.on('error'); toast('Faltam ' + (cost - save.gears) + ' engrenagens. Ganhe estrelas nas fases!'); return; }
        save.gears -= cost; save.workshop[u.id] = n + 1; Save.save();
        Audio.on('buy'); toast(u.name + ' melhorado!'); renderWorkshop();
      });
      d.querySelector('.row').appendChild(b);
      list.appendChild(d);
    }
  }

  // ---------------------------------------------------------------------------
  // ALMANAQUE
  // ---------------------------------------------------------------------------
  let almTab = 'w', almSel = 0;
  function firstLevelOf(id) { for (let i = 0; i < CD.LEVELS.length; i++) { const L = CD.LEVELS[i]; if (L.pool.includes(id) || L.boss === id || L.midBoss === id) return i + 1; } return 99; }
  function renderAlmanac() {
    $('#tabWeapons').classList.toggle('on', almTab === 'w');
    $('#tabBugs').classList.toggle('on', almTab === 'b');
    const grid = $('#almGrid'); grid.innerHTML = '';
    const items = almTab === 'w' ? CD.WEAPONS : CD.ENEMIES;
    items.forEach((it, i) => {
      const lock = almTab === 'w' ? it.unlock > save.unlocked : firstLevelOf(it.id) > save.unlocked;
      const d = document.createElement('div');
      d.className = 'alm-card' + (lock ? ' locked' : '') + (i === almSel ? ' sel' : '');
      d.appendChild(icon(almTab === 'w' ? 'weapon' : 'enemy', it.id, 96));
      d.insertAdjacentHTML('beforeend', '<div>' + (lock ? '???' : it.name) + '</div>');
      d.addEventListener('click', () => { almSel = i; Audio.on('click'); renderAlmanac(); });
      grid.appendChild(d);
    });
    const it = items[almSel] || items[0], info = $('#almInfo');
    const lock = almTab === 'w' ? it.unlock > save.unlocked : firstLevelOf(it.id) > save.unlocked;
    info.innerHTML = '';
    info.appendChild(icon(almTab === 'w' ? 'weapon' : 'enemy', it.id, 180, almTab === 'w' ? 10 : 1));
    if (lock) {
      info.insertAdjacentHTML('beforeend', '<h3>???</h3><p>Aparece na fase ' + (almTab === 'w' ? it.unlock : firstLevelOf(it.id)) + '.</p>');
      return;
    }
    if (almTab === 'w') {
      const s1 = CD.weaponStats(it, 1), s10 = CD.weaponStats(it, 10);
      info.insertAdjacentHTML('beforeend', '<h3>' + it.name + '</h3><p>' + it.desc + '</p>' +
        '<span class="tag">🔩 ' + it.cost + '</span><span class="tag">' + (it.hits === 'ga' ? '✈ chão e ar' : '⛔ só chão') + '</span><span class="tag">Fase ' + it.unlock + '</span>' +
        '<p><b>Nível 1:</b> ' + statLine(it, s1) + '</p><p><b>Nível 10:</b> ' + statLine(it, s10) + '</p>' +
        '<p>★ <b>Especial (nível 5):</b> ' + it.s5.txt + '</p><p>👑 <b>Nível 10:</b> vira LENDÁRIA (+25% de dano).</p>');
    } else {
      const E = it;
      info.insertAdjacentHTML('beforeend', '<h3>' + E.name + '</h3><p>' + E.desc + '</p>' +
        '<span class="tag">❤ ' + E.hp + '</span><span class="tag">💨 ' + E.speed + '</span><span class="tag">🛡 ' + E.armor + '</span>' +
        '<span class="tag">🦷 mordida ' + E.bite + '</span><span class="tag">🔩 ' + E.bounty + '</span>' + (E.air ? '<span class="tag">✈ voa</span>' : '') +
        (E.boss ? '<span class="tag">👑 CHEFÃO</span>' : '') + '<p>Aparece a partir da fase ' + firstLevelOf(E.id) + '.</p>');
    }
  }
  $('#tabWeapons').addEventListener('click', () => { almTab = 'w'; almSel = 0; Audio.on('click'); renderAlmanac(); });
  $('#tabBugs').addEventListener('click', () => { almTab = 'b'; almSel = 0; Audio.on('click'); renderAlmanac(); });

  // ---------------------------------------------------------------------------
  // TEXTOS DOS ATRIBUTOS
  // ---------------------------------------------------------------------------
  function dps(w, st) {
    switch (w.kind) {
      case 'laser': return st.dmg;
      case 'aura': return st.dmg * st.rate;
      case 'flame': return st.dmg * st.rate + st.burn;
      default: return st.dmg * (st.multi || 1);
    }
  }
  function statRows(w, st) {
    const rows = [];
    const perSec = w.kind === 'laser' || w.kind === 'aura' || w.kind === 'flame';
    if (w.kind !== 'magnet') rows.push(['Dano', fmt(dps(w, st)) + (perSec ? '/s' : '') + (st.multi > 1 ? ' (x' + st.multi + ')' : '')]);
    if (!perSec && w.kind !== 'magnet') rows.push(['Cadência', st.rate.toFixed(1) + '/s']);
    rows.push(['Alcance', st.range.toFixed(1)]);
    if (st.splash) rows.push(['Explosão', st.splash.toFixed(1)]);
    if (st.slow) rows.push(['Lentidão', Math.round(st.slow * 100) + '%']);
    if (st.burn && w.kind !== 'flame') rows.push(['Queimadura', fmt(st.burn) + '/s']);
    if (st.push) rows.push(['Empurrão', st.push.toFixed(2)]);
    if (st.stun) rows.push(['Atordoa', st.stun.toFixed(1) + 's']);
    if (st.chain) rows.push(['Pula em', st.chain + ' bichos']);
    if (st.shred) rows.push(['Fragiliza', '+' + Math.round(st.shred * 100) + '% dano']);
    if (st.loot) rows.push(['Parafusos', '+' + Math.round(st.loot * 100) + '%']);
    if (st.ramp) rows.push(['Esquenta', 'até ' + (1 + st.ramp) + 'x']);
    if (st.airMul > 1) rows.push(['Voadores', 'x' + st.airMul]);
    return rows;
  }
  function statLine(w, st) { return statRows(w, st).map(r => r[0] + ' ' + r[1]).join(' · '); }

  // ---------------------------------------------------------------------------
  // PARTIDA
  // ---------------------------------------------------------------------------
  const canvas = $('#game');
  const ren = new CD.Renderer(canvas);
  let game = null, lvIndex = 0, paused = true, speed = 1, ending = false;
  const ui = { sel: null, mode: 'idle', tower: null, preview: null, lastWeapon: 'estilingue', baseHurt: 0, clock: 0 };
  let panelSig = '';

  function layout() {
    const side = $('#side');
    const sw = side.getBoundingClientRect().width || 220;
    const pb = $('#powerBar').getBoundingClientRect().height || 50;
    ren.resize(0, 0, Math.max(100, innerWidth - sw), Math.max(100, innerHeight - pb));
  }
  addEventListener('resize', () => { if (game) layout(); });

  function startLevel(i) {
    lvIndex = i;
    game = new CD.Game(i, save);
    ending = false; speed = 1; paused = true;
    ui.sel = null; ui.mode = 'idle'; ui.tower = null; ui.preview = null; ui.baseHurt = 0;
    const firstOk = CD.WEAPONS.find(w => w.id === ui.lastWeapon && game.unlocked(w));
    if (!firstOk) ui.lastWeapon = 'estilingue';
    overlay('result', false); overlay('pause', false);
    show('hud', current !== 'hud');
    layout();
    $('#speedBtn').textContent = '1x';
    panelSig = ''; renderPanel();
    buildPowerBar();
    overlay('revive', false);
    Audio.levelMusic(i + 1);
    save.plays++; Save.save();
    showIntro();
  }

  // conversa com o Vovô no começo da fase
  let introOn = false;
  function showIntro() {
    const L = CD.LEVELS[lvIndex];
    $('#introTitle').textContent = 'Fase ' + (lvIndex + 1) + ': ' + L.name;
    $('#introMsg').textContent = L.intro;
    const box = $('#introBugs'); box.innerHTML = '';
    const prev = lvIndex > 0 ? CD.LEVELS[lvIndex - 1].pool : [];
    const ids = L.pool.slice();
    if (L.midBoss) ids.push(L.midBoss);
    if (L.boss) ids.push(L.boss);
    for (const id of ids) {
      const d = document.createElement('div');
      const isNew = !prev.includes(id) && !(lvIndex === 9 && id === 'tatu') && !(lvIndex >= 10 && save.seen[id]);
      if (isNew) d.className = 'new';
      d.appendChild(icon('enemy', id, 88));
      d.insertAdjacentHTML('beforeend', '<span>' + (isNew ? 'NOVO!' : CD.ENEMY[id].name.split(' ')[0]) + '</span>');
      box.appendChild(d);
    }
    for (const w of CD.WEAPONS.filter(w => w.unlock === lvIndex + 1)) {
      const d = document.createElement('div'); d.className = 'new';
      d.appendChild(icon('weapon', w.id, 88));
      d.insertAdjacentHTML('beforeend', '<span>ARMA NOVA</span>');
      box.appendChild(d);
    }
    for (const id of ids) save.seen[id] = 1;
    introOn = true;
    overlay('intro', true);
  }
  $('#introGo').addEventListener('click', () => {
    Audio.on('click'); overlay('intro', false); introOn = false; paused = false;
    if (!save.seenHelp) overlay('help', true);
  });
  function drawIntroVovo(t) {
    const c = $('#introVovo').getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 200, 200); c.translate(100, 104); c.scale(112, 112);
    A.vovo(c, t, CD.LEVELS[lvIndex].boss ? 'bravo' : '');
  }

  // ---------- toques no mapa ----------
  canvas.addEventListener('pointerdown', (ev) => {
    if (!game || paused || ending) return;
    ev.preventDefault();
    Audio.init(); Audio.resume();
    const r = canvas.getBoundingClientRect();
    const tl = ren.toTile(ev.clientX - r.left, ev.clientY - r.top);
    tapTile(tl);
  });
  function tapTile(tl) {
    if (!tl) { select(null); return; }
    const t = game.tile(tl.c, tl.r);
    if (ui.sel && ui.sel.c === tl.c && ui.sel.r === tl.r) {
      // segundo toque no mesmo lugar: constrói a arma escolhida / quebra o cenário
      if (ui.mode === 'build') { doBuild(); return; }
      if (ui.mode === 'prop') { doBreak(); return; }
      select(null); return;
    }
    if (t.tower) { select(tl, 'tower'); Audio.on('click'); return; }
    if (t.t === 'prop') { select(tl, t.breakT > 0 ? 'idle' : 'prop'); Audio.on('click'); return; }
    if (t.t === 'ground') { select(tl, 'build'); Audio.on('click'); return; }
    if (t.t === 'base') { toast('O barraco do Vovô! Tem ' + game.lives + ' de vida. Protege ele!'); select(null); return; }
    toast('Não dá pra construir no caminho dos bichos.'); select(null);
  }
  function select(tl, mode) {
    ui.sel = tl; ui.mode = tl ? mode : 'idle';
    ui.tower = mode === 'tower' ? game.tile(tl.c, tl.r).tower : null;
    ui.preview = mode === 'build' ? (CD.WEAPON[ui.lastWeapon] || CD.WEAPONS[0]) : null;
    panelSig = ''; renderPanel();
  }

  function doBuild() {
    if (!ui.sel || !ui.preview) return;
    const w = ui.preview;
    if (!game.unlocked(w)) return;
    const cost = game.buildCost(w);
    if (game.money < cost) { Audio.on('error'); toast('Faltam ' + (cost - game.money) + ' parafusos 🔩'); return; }
    const tw = game.build(ui.sel.c, ui.sel.r, w.id);
    if (tw) { ui.lastWeapon = w.id; select(ui.sel, 'tower'); }
  }
  function doBreak() {
    if (!ui.sel) return;
    const t = game.tile(ui.sel.c, ui.sel.r);
    if (t.t !== 'prop') return;
    const cost = game.breakCost(t);
    if (game.money < cost) { Audio.on('error'); toast('Faltam ' + (cost - game.money) + ' parafusos para quebrar'); return; }
    game.breakProp(ui.sel.c, ui.sel.r);
    select(null);
  }

  // ---------- painel lateral ----------
  const panel = $('#panel');
  function renderPanel() {
    if (!game) return;
    panel.innerHTML = '';
    if (ui.mode === 'build') return renderBuild();
    if (ui.mode === 'tower' && ui.tower) return renderTower();
    if (ui.mode === 'prop') return renderProp();
    renderIdle();
  }
  function renderIdle() {
    panel.insertAdjacentHTML('beforeend', '<div class="hint">Toque num <b>espaço vazio</b> para construir uma arma de sucata. Toque no <b>cenário</b> para quebrar e abrir espaço. Toque numa <b>arma</b> para melhorar.</div>');
    const nw = game.waves[game.wave];
    if (nw) {
      panel.insertAdjacentHTML('beforeend', '<div class="ttl">Próxima onda (' + (game.wave + 1) + ')</div>');
      const box = document.createElement('div'); box.className = 'next-wave';
      const counts = {};
      for (const s of nw) counts[s.id] = (counts[s.id] || 0) + 1;
      for (const id in counts) { box.appendChild(icon('enemy', id, 68)); box.insertAdjacentHTML('beforeend', '<span>x' + counts[id] + (CD.ENEMY[id].air ? '✈' : '') + '</span>'); }
      panel.appendChild(box);
    } else panel.insertAdjacentHTML('beforeend', '<div class="ttl">Última onda!</div><div class="hint">Derrote todos os bichos para vencer.</div>');
  }
  function renderBuild() {
    const w = ui.preview;
    const st = game.statsFor(w, 1);
    panel.insertAdjacentHTML('beforeend', '<div class="ttl">' + w.name + '</div>');
    const b = document.createElement('button');
    b.id = 'bBuild'; b.className = 'btn primary';
    b.addEventListener('click', () => doBuild());
    panel.appendChild(b);
    panel.insertAdjacentHTML('beforeend', '<div class="sub">' + (w.hits === 'ga' ? '✈ Acerta chão e ar' : '⛔ Só acerta no chão') + ' · ' + statLine(w, st) + '</div>');
    const grid = document.createElement('div'); grid.className = 'wgrid';
    for (const ww of CD.WEAPONS) {
      const d = document.createElement('div');
      const lock = !game.unlocked(ww);
      d.className = 'wcard' + (lock ? ' locked' : '') + (ww === w ? ' sel' : '');
      d.dataset.id = ww.id;
      d.appendChild(icon('weapon', ww.id, 72));
      d.insertAdjacentHTML('beforeend', '<div class="c">' + (lock ? 'Fase ' + ww.unlock : '🔩' + game.buildCost(ww)) + '</div>');
      if (!lock) d.addEventListener('click', () => {
        Audio.on('click');
        if (ui.preview === ww) { doBuild(); return; }
        ui.preview = ww; ui.lastWeapon = ww.id; panelSig = ''; renderPanel();
      });
      grid.appendChild(d);
    }
    panel.appendChild(grid);
    panel.insertAdjacentHTML('beforeend', '<div class="sub">' + w.desc + '</div>');
    refreshPanel();
    const sel = grid.querySelector('.sel'); if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest' });
  }
  const MODES = { primeiro: 'Primeiro', ultimo: 'Último', forte: 'Mais forte', perto: 'Mais perto' };
  function renderTower() {
    const tw = ui.tower, w = tw.w;
    panel.insertAdjacentHTML('beforeend', '<div class="ttl">' + w.name + '</div><div class="sub">Nível ' + tw.lvl + ' — ' + CD.LEVEL_TITLES[tw.lvl] + ' · ' + (w.hits === 'ga' ? '✈ chão e ar' : '⛔ só chão') + '</div>' +
      '<div class="lvlbar">' + Array.from({ length: 10 }, (_, i) => '<i class="' + (i < tw.lvl ? 'on' + (i >= 4 ? ' hi' : '') : '') + '"></i>').join('') + '</div>');
    const rows = statRows(w, tw.st);
    const next = tw.lvl < 10 ? statRows(w, game.statsFor(w, tw.lvl + 1)) : null;
    let html = '<div class="stats">';
    rows.forEach((r, i) => {
      const n = next && next.find(x => x[0] === r[0]);
      html += '<span>' + r[0] + '</span><span>' + r[1] + (n && n[1] !== r[1] ? ' <span class="up">→ ' + n[1] + '</span>' : '') + '</span>';
    });
    if (next) next.forEach(n => { if (!rows.find(r => r[0] === n[0])) html += '<span>' + n[0] + '</span><span class="up">→ ' + n[1] + '</span>'; });
    html += '</div>';
    panel.insertAdjacentHTML('beforeend', html);
    panel.insertAdjacentHTML('beforeend', '<div class="special' + (tw.lvl >= 5 ? ' on' : '') + '">★ Nível 5: ' + w.s5.txt + (tw.lvl >= 5 ? ' ✔' : '') + '</div>' +
      (tw.lvl >= 10 ? '<div class="special on">👑 LENDÁRIA: +25% de dano!</div>' : ''));
    const up = document.createElement('button'); up.id = 'tUp'; up.className = 'btn green';
    up.addEventListener('click', () => {
      if (tw.lvl >= 10) return;
      const cost = game.upCost(tw);
      if (game.money < cost) { Audio.on('error'); toast('Faltam ' + (cost - game.money) + ' parafusos 🔩'); return; }
      if (game.upgrade(tw)) { panelSig = ''; renderPanel(); }
    });
    panel.appendChild(up);
    const row = document.createElement('div'); row.className = 'row2';
    const md = document.createElement('button'); md.className = 'btn small blue'; md.textContent = '🎯 ' + MODES[tw.mode];
    md.addEventListener('click', () => {
      const ks = Object.keys(MODES); tw.mode = ks[(ks.indexOf(tw.mode) + 1) % ks.length];
      Audio.on('click'); md.textContent = '🎯 ' + MODES[tw.mode];
    });
    const sl = document.createElement('button'); sl.id = 'tSell'; sl.className = 'btn small danger';
    sl.textContent = 'Vender 🔩' + game.sellValue(tw);
    sl.addEventListener('click', () => {
      if (sl.dataset.confirm) { game.sell(tw); select(null); return; }
      sl.dataset.confirm = '1'; sl.textContent = 'Certeza? 🔩' + game.sellValue(tw); Audio.on('click');
      setTimeout(() => { if (sl.isConnected) { delete sl.dataset.confirm; sl.textContent = 'Vender 🔩' + game.sellValue(tw); } }, 2500);
    });
    row.appendChild(md); row.appendChild(sl);
    panel.appendChild(row);
    panel.insertAdjacentHTML('beforeend', '<div class="sub" id="tKills"></div>');
    refreshPanel();
  }
  function renderProp() {
    const t = game.tile(ui.sel.c, ui.sel.r), P = CD.PROPS[t.prop];
    const box = document.createElement('div'); box.style.display = 'flex'; box.style.alignItems = 'center'; box.style.gap = '6px';
    const ic = icon('prop', t.prop, 80); ic.style.width = '56px'; box.appendChild(ic);
    box.insertAdjacentHTML('beforeend', '<div class="ttl">' + P.name + '</div>');
    panel.appendChild(box);
    panel.insertAdjacentHTML('beforeend', '<div class="hint">Quebre na marreta para abrir espaço para uma arma. ' + (P.boom ? '<b>Cuidado: explode e machuca os bichos perto!</b>' : 'Às vezes tem <b>coisa boa</b> escondida dentro!') + '</div>');
    const b = document.createElement('button'); b.id = 'pBreak'; b.className = 'btn primary';
    b.addEventListener('click', () => doBreak());
    panel.appendChild(b);
    refreshPanel();
  }
  // atualiza só o que muda (preços, botões)
  function refreshPanel() {
    if (!game) return;
    if (ui.mode === 'build') {
      const b = $('#bBuild'); if (b) { const c = game.buildCost(ui.preview); b.textContent = 'CONSTRUIR 🔩 ' + c; b.classList.toggle('off', game.money < c); }
      $$('.wcard').forEach(d => { const w = CD.WEAPON[d.dataset.id]; if (game.unlocked(w)) d.classList.toggle('poor', game.money < game.buildCost(w)); });
    } else if (ui.mode === 'tower' && ui.tower) {
      const tw = ui.tower, up = $('#tUp');
      if (up) {
        if (tw.lvl >= 10) { up.textContent = '👑 NÍVEL MÁXIMO'; up.classList.add('off'); }
        else { const c = game.upCost(tw); up.textContent = 'MELHORAR → ' + (tw.lvl + 1) + '  🔩 ' + c; up.classList.toggle('off', game.money < c); }
      }
      const k = $('#tKills'); if (k) k.textContent = 'Derrotou ' + tw.kills + ' bichos · causou ' + fmt(tw.dmgDone) + ' de dano';
    } else if (ui.mode === 'prop') {
      const t = game.tile(ui.sel.c, ui.sel.r), b = $('#pBreak');
      if (t.t !== 'prop') { select(null); return; }
      if (b) { const c = game.breakCost(t); b.textContent = '🔨 QUEBRAR  🔩 ' + c; b.classList.toggle('off', game.money < c); }
    }
  }

  // ---------- botões da partida ----------
  $('#waveBtn').addEventListener('click', () => {
    if (!game || paused) return;
    Audio.init(); Audio.resume();
    if (game.callWave()) { panelSig = ''; if (ui.mode === 'idle') renderPanel(); }
    else Audio.on('error');
  });
  $('#speedBtn').addEventListener('click', () => { speed = speed >= 3 ? 1 : speed + 1; $('#speedBtn').textContent = speed + 'x'; Audio.on('click'); });
  $('#pauseBtn').addEventListener('click', () => { Audio.on('click'); setPause(true); });
  $('#resumeBtn').addEventListener('click', () => { Audio.on('click'); setPause(false); });
  $('#restartBtn').addEventListener('click', () => { Audio.on('click'); overlay('pause', false); startLevel(lvIndex); });
  $('#quitBtn').addEventListener('click', () => { Audio.on('click'); overlay('pause', false); game = null; history = ['menu']; show('levels', false); });
  function setPause(on) {
    if (!game || ending || introOn || game.state === 'down') return;
    paused = on;
    overlay('pause', on);
    if (on) Audio.stopMusic(true); else Audio.levelMusic(lvIndex + 1);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && game && !paused) setPause(true); });

  // ---------- barra de poderes ----------
  const powerBar = $('#powerBar');
  let powerEls = [];
  function buildPowerBar() {
    powerBar.innerHTML = ''; powerEls = [];
    for (const p of CD.POWERS) {
      const b = document.createElement('div'); b.className = 'pw'; b.title = p.name;
      b.innerHTML = p.icon + '<b></b><div class="cd"></div>';
      b.addEventListener('pointerdown', (ev) => {
        ev.preventDefault(); Audio.init(); Audio.resume();
        if (!game || paused || ending) return;
        const n = game.inv[p.id] || 0;
        if (n <= 0) { Audio.on('error'); toast(p.name + ': compre na Loja do Vovô 🛒'); return; }
        if (game.powerCd[p.id] > 0) { Audio.on('error'); toast(p.name + ' recarregando… ' + Math.ceil(game.powerCd[p.id]) + 's'); return; }
        if (game.usePower(p.id)) Save.save();
      });
      powerBar.appendChild(b);
      powerEls.push({ p: p, el: b, n: b.querySelector('b'), cd: b.querySelector('.cd'), sig: '' });
    }
  }
  function updatePowerBar() {
    for (const o of powerEls) {
      const n = game.inv[o.p.id] || 0, cd = game.powerCd[o.p.id] > 0 ? game.powerCd[o.p.id] / o.p.cd : 0;
      const act = (o.p.id === 'turbo' && game.turboT > 0) || (o.p.id === 'imapara' && game.lootT > 0);
      const sig = n + '|' + Math.round(cd * 40) + '|' + act;
      if (sig === o.sig) continue;
      o.sig = sig;
      o.n.textContent = n;
      o.el.classList.toggle('empty', n <= 0);
      o.el.classList.toggle('active', act);
      o.cd.style.height = (cd * 100) + '%';
    }
  }
  $('#reviveYes').addEventListener('click', () => {
    if (!game || game.state !== 'down') return;
    Audio.on('buy'); overlay('revive', false);
    save.inv.revive = Math.max(0, (save.inv.revive || 0) - 1); Save.save();
    game.revive(); paused = false;
    banner('SEGUNDA CHANCE!<small>O barraco levantou!</small>');
  });
  $('#reviveNo').addEventListener('click', () => {
    if (!game || game.state !== 'down') return;
    Audio.on('click'); overlay('revive', false); paused = false; game.giveUp();
  });

  function updateHud() {
    $('#hLives').textContent = game.lives;
    $('#hMoney').textContent = fmt(game.money);
    $('#hWave').textContent = game.wave + '/' + game.waves.length;
    const b = $('#waveBtn');
    let txt, ok = game.canCallWave();
    if (game.state === 'ready') txt = '▶ ONDA 1';
    else if (game.state === 'between') txt = '▶ ONDA ' + (game.wave + 1) + ' (' + Math.ceil(game.betweenT) + 's)';
    else if (game.state === 'wave' && ok) txt = '⏩ CHAMAR +';
    else if (game.state === 'wave') txt = 'Vindo…';
    else txt = '—';
    if (b.textContent !== txt) b.textContent = txt;
    b.classList.toggle('off', !ok);
  }

  // ---------- eventos do jogo (som, avisos) ----------
  function handleEvents() {
    for (const ev of game.events) {
      Audio.on(ev.type, ev);
      switch (ev.type) {
        case 'loot': toast(ev.text, 2600); break;
        case 'wave': banner('ONDA ' + ev.n + (ev.boss ? '<small>Tem chefão nessa!</small>' : '<small>de ' + game.waves.length + '</small>'), ev.boss); if (ui.mode === 'idle') renderPanel(); break;
        case 'boss': banner(ev.name.toUpperCase() + '<small>CHEGOU O CHEFÃO!</small>', true, 2600); break;
        case 'bite': { ui.baseHurt = 1; const l = $('.stat.lives'); l.classList.remove('hurt'); void l.offsetWidth; l.classList.add('hurt'); if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) { /* sem vibração */ } break; }
        case 'waveDone': toast('Onda ' + ev.n + ' derrotada! +' + ev.bonus + ' 🔩'); if (ui.mode === 'idle') renderPanel(); break;
        case 'early': toast('Chamou antes da hora: +' + ev.n + ' 🔩'); break;
        case 'power': { const p = CD.POWER[ev.id]; banner(p.icon + ' ' + p.name.toUpperCase()); break; }
        case 'kit': toast('🧰 Kit Inicial: a arma já nasceu nível 3!'); break;
        case 'down': $('#reviveN').textContent = save.inv.revive || 0; paused = true; overlay('revive', true); break;
        case 'win': endLevel(true); break;
        case 'lose': endLevel(false); break;
      }
    }
    game.events.length = 0;
  }

  // ---------- fim da fase ----------
  const LOSE_LINES = ['Os bichos comeram o barraco… e a dentadura do Vovô!', 'NHAC NHAC NHAC. Sobrou só a porta.', 'O Vovô vai ter que morar no Fusca.', 'Os cupins fizeram um churrasco de lata no quintal.'];
  function endLevel(won) {
    if (ending) return;
    ending = true;
    const n = lvIndex + 1;
    const stars = game.stars();
    let gears = 0;
    if (won) {
      const prev = save.stars[n] || 0;
      gears = Math.max(0, stars - prev) * 3 + 1;
      save.stars[n] = Math.max(prev, stars);
      save.gears += gears;
      save.wins++;
      if (n >= save.unlocked && n < CD.TOTAL_LEVELS) save.unlocked = n + 1;
    }
    save.kills += game.kills;
    const score = game.finalScore();
    const coins = CD.coinsFor(score, won);
    save.coins += coins;
    const prevBest = save.scores[n] || 0, record = won && score > prevBest;
    if (record) save.scores[n] = score;
    const d = new Date();
    save.runs.push({ name: save.name || 'Sucateiro', lv: n, score: score, won: won, stars: stars, date: ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear() });
    save.runs.sort((a, b) => b.score - a.score);
    if (save.runs.length > 30) save.runs.length = 30;
    Save.save();
    setTimeout(() => {
      if (!game) return;
      $('#resTitle').textContent = won ? (n === CD.TOTAL_LEVELS ? 'VOCÊ SALVOU O FERRO-VELHO!' : 'Ferro-velho salvo!') : 'O barraco virou almoço!';
      $('#resStars').innerHTML = won ? '<b>★</b>'.repeat(stars) + '★'.repeat(3 - stars) : '';
      $('#resReason').textContent = won ? (stars === 3 ? 'Perfeito! Nenhuma mordida no barraco!' : stars === 2 ? 'Boa! O barraco levou umas mordidinhas.' : 'Ufa! Foi por pouco…') : LOSE_LINES[Math.floor(Math.random() * LOSE_LINES.length)];
      const towers = game.towers.length, best = game.towers.slice().sort((a, b) => b.dmgDone - a.dmgDone)[0];
      $('#resRows').innerHTML =
        '<div><span>Bichos derrotados</span><b>' + game.kills + '</b></div>' +
        '<div><span>Vida do barraco</span><b>' + game.lives + '/' + game.maxLives + '</b></div>' +
        '<div><span>Ondas</span><b>' + game.wave + '/' + game.waves.length + '</b></div>' +
        (best ? '<div><span>Craque da fase</span><b>' + best.w.name + '</b></div>' : '') +
        '<div class="tot"><span>Pontos' + (record ? ' 🏆 RECORDE!' : '') + '</span><b>' + fmt(score) + '</b></div>' +
        '<div><span>Moedas 🪙</span><b>+' + coins + '</b></div>' +
        (won ? '<div><span>Engrenagens ⚙</span><b>+' + gears + '</b></div>' : '');
      const next = $('#resNext');
      next.style.display = won && n < CD.TOTAL_LEVELS ? '' : 'none';
      overlay('result', true);
    }, won ? 900 : 1200);
  }
  $('#resNext').addEventListener('click', () => { Audio.on('click'); overlay('result', false); startLevel(Math.min(CD.TOTAL_LEVELS - 1, lvIndex + 1)); });
  $('#resRetry').addEventListener('click', () => { Audio.on('click'); overlay('result', false); startLevel(lvIndex); });
  $('#resMenu').addEventListener('click', () => { Audio.on('click'); overlay('result', false); game = null; history = ['menu']; show('levels', false); });

  // ---------- teclado ----------
  addEventListener('keydown', (e) => {
    Audio.init(); Audio.resume();
    if (current !== 'hud' || !game) { if (e.code === 'Escape') handleBack(); return; }
    if (e.code === 'Escape' || e.code === 'KeyP') { handleBack(); return; }
    if (paused) { if (e.code === 'Enter' && introOn) $('#introGo').click(); return; }
    if (e.code === 'Space') { e.preventDefault(); $('#waveBtn').click(); }
    if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') { speed = +e.code.slice(-1); $('#speedBtn').textContent = speed + 'x'; }
    if (e.code === 'KeyU' && ui.tower) { const b = $('#tUp'); if (b) b.click(); }
  });

  // botão voltar do Android
  function handleBack() {
    if ($('#help').classList.contains('active')) { overlay('help', false); return true; }
    if ($('#nameDlg').classList.contains('active')) { closeName(false); return true; }
    if ($('#confirmDlg').classList.contains('active')) { $('#confirmNo').click(); return true; }
    if ($('#intro').classList.contains('active')) { $('#introGo').click(); return true; }
    if ($('#result').classList.contains('active')) { $('#resMenu').click(); return true; }
    if ($('#revive').classList.contains('active')) { $('#reviveNo').click(); return true; }
    if (current === 'hud') {
      if (ui.sel) { select(null); return true; }
      setPause(!paused); return true;
    }
    if (current !== 'menu') { back(); return true; }
    return false;
  }
  CD.handleBack = handleBack;
  CD.debug = { get game() { return game; }, ren: ren, ui: ui };

  // ---------------------------------------------------------------------------
  // LAÇO PRINCIPAL
  // ---------------------------------------------------------------------------
  let last = performance.now(), acc = 0, refreshT = 0;
  const STEP = 1 / 60;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (current === 'menu') drawMenu(dt);
    if (current === 'hud' && game) {
      if (introOn) drawIntroVovo(now / 1000);
      if (!paused && !ending) {
        acc += dt * speed;
        let n = 0;
        while (acc >= STEP && n < 12) { game.update(STEP); acc -= STEP; n++; }
        if (n >= 12) acc = 0;
      } else if (ending) game.update(dt * 0.3);
      if (game) {
        handleEvents();
        if (!game) { requestAnimationFrame(frame); return; }
        ui.clock = 0;
        if (ui.baseHurt > 0) ui.baseHurt = Math.max(0, ui.baseHurt - dt * 2);
        if (ui.tower && !game.towers.includes(ui.tower)) select(null);
        ren.draw(game, ui);
        updateHud();
        updatePowerBar();
        refreshT -= dt;
        if (refreshT <= 0) { refreshT = 0.2; refreshPanel(); }
      }
    }
    requestAnimationFrame(frame);
  }
  show('menu', false);
  try {
    if (sessionStorage.getItem('cd-after-switch')) {
      sessionStorage.removeItem('cd-after-switch');
      toast('Bem-vindo(a), ' + (save.name || 'Jogador') + '! 👋', 2600);
    }
  } catch (e) { /* ignora */ }
  requestAnimationFrame(frame);
})(typeof window !== 'undefined' ? window : globalThis);
