/* CrashDefence - dados: armas de sucata, bichos comedores de ferro, cenário e as 10 fases */
(function (G) {
  'use strict';
  const CD = (G.CD = G.CD || {});

  CD.COLS = 16;
  CD.ROWS = 9;
  CD.MAX_LVL = 10;           // nível máximo de cada arma
  CD.BASE_LIVES = 20;        // vida do barraco

  // ---------------------------------------------------------------------------
  // ARMAS (todas feitas de sucata)
  //  cost: preço para construir | dmg: dano | rate: tiros/s | range: alcance (em quadrados)
  //  hits: 'ga' (chão e ar) ou 'g' (só chão) | kind: como ataca
  //  s5: bônus especial no nível 5 | unlock: fase em que aparece
  // ---------------------------------------------------------------------------
  CD.WEAPONS = [
    { id: 'estilingue', name: 'Estilingue de Câmbio', cost: 60, dmg: 10, rate: 1.3, range: 2.6, hits: 'ga', kind: 'shot', speed: 9, unlock: 1,
      desc: 'Uma alavanca de câmbio, duas câmaras de pneu e muita fé. Atira porcas.', s5: { txt: 'Atira 2 porcas de uma vez', multi: 2 } },
    { id: 'lata', name: 'Canhão de Lata', cost: 100, dmg: 24, rate: 0.6, range: 2.8, hits: 'g', kind: 'shot', speed: 6, splash: 0.8, unlock: 1,
      desc: 'Cano de escapamento + lata de ervilha = BUM. Explode em área.', s5: { txt: 'Explosão 40% maior', splashMul: 1.4 } },
    { id: 'parafuso', name: 'Metralhadora de Parafuso', cost: 120, dmg: 5, rate: 5, range: 2.4, hits: 'ga', kind: 'shot', speed: 11, unlock: 1,
      desc: 'Uma furadeira ao contrário: em vez de apertar, cospe parafuso.', s5: { txt: 'Parafusos furam blindagem', pierceArmor: 1 } },
    { id: 'ventilador', name: 'Ventilador Furacão', cost: 90, dmg: 6, rate: 0.8, range: 1.8, hits: 'ga', kind: 'gust', push: 0.45, unlock: 2,
      desc: 'Ventilador de padaria no turbo. Empurra os bichos de volta!', s5: { txt: 'Empurrão dobrado', pushMul: 2 } },
    { id: 'ferro', name: 'Ferro de Passar Lança-Chamas', cost: 130, dmg: 4, rate: 6, range: 1.7, hits: 'g', kind: 'flame', burn: 6, unlock: 2,
      desc: 'Passa a roupa e passa fogo. Bicho queimado continua queimando.', s5: { txt: 'Queimadura 2x mais forte', burnMul: 2 } },
    { id: 'geladeira', name: 'Geladeira Congelante', cost: 110, dmg: 4, rate: 2, range: 1.8, hits: 'ga', kind: 'aura', slow: 0.4, unlock: 3,
      desc: 'Porta aberta o dia todo (sua mãe ficaria furiosa). Deixa tudo lento.', s5: { txt: 'Congela mais (lentidão 60%)', slow: 0.6 } },
    { id: 'bobina', name: 'Bobina de Liquidificador', cost: 170, dmg: 18, rate: 0.9, range: 2.4, hits: 'ga', kind: 'chain', chain: 3, unlock: 3,
      desc: 'Motor de liquidificador ligado na gambiarra. O raio pula de bicho em bicho.', s5: { txt: 'Raio pula em +2 bichos', chainAdd: 2 } },
    { id: 'privada', name: 'Catapulta de Privada', cost: 200, dmg: 48, rate: 0.35, range: 3.8, hits: 'g', kind: 'lob', speed: 4, splash: 1.2, unlock: 4,
      desc: 'Arremessa vasos sanitários. Não pergunte de onde eles vieram.', s5: { txt: 'Deixa os bichos tontos', stun: 0.8 } },
    { id: 'arpao', name: 'Arpão de Guarda-chuva', cost: 180, dmg: 40, rate: 0.5, range: 4.2, hits: 'ga', kind: 'pierce', speed: 12, unlock: 4,
      desc: 'Guarda-chuva com mola de colchão. Atravessa uma fila inteira de bichos.', s5: { txt: 'Arpão mais longo e rápido', rateMul: 1.35 } },
    { id: 'ima', name: 'Ímã de Ferro-Velho', cost: 160, dmg: 0, rate: 2, range: 2.2, hits: 'ga', kind: 'magnet', slow: 0.25, shred: 0.35, unlock: 5,
      desc: 'Ímã de guindaste. Gruda nos bichos: ficam lentos, frágeis e os voadores caem no chão.', s5: { txt: 'Bichos tomam ainda mais dano', shred: 0.6 } },
    { id: 'pneu', name: 'Lança-Pneu', cost: 220, dmg: 32, rate: 0.4, range: 2.6, hits: 'g', kind: 'tire', speed: 4.5, unlock: 5,
      desc: 'Joga pneus que rolam pelo caminho atropelando todo mundo.', s5: { txt: 'Pneu de caminhão (rola mais longe)', rollMul: 1.8 } },
    { id: 'microondas', name: 'Micro-ondas Sniper', cost: 260, dmg: 110, rate: 0.3, range: 6, hits: 'ga', kind: 'beam', target: 'forte', ignoreArmor: 1, unlock: 6,
      desc: 'Mira no bicho mais forte e esquenta ele de longe. PLIM!', s5: { txt: 'Recarrega 40% mais rápido', rateMul: 1.4 } },
    { id: 'panela', name: 'Panela de Pressão Bomba', cost: 240, dmg: 72, rate: 0.3, range: 3.2, hits: 'g', kind: 'lob', speed: 3.5, splash: 1.5, unlock: 6,
      desc: 'Apita, apita, apita... e explode um feijão de 50 quilos.', s5: { txt: 'Espalha feijão quente (queimadura)', burn: 15 } },
    { id: 'serra', name: 'Serra de Bicicleta', cost: 230, dmg: 16, rate: 1, range: 2.8, hits: 'ga', kind: 'boomerang', speed: 7, unlock: 7,
      desc: 'Coroa de bicicleta afiada. Vai e volta cortando tudo.', s5: { txt: 'Lança 2 serras', multi: 2 } },
    { id: 'torradeira', name: 'Torradeira Antiaérea', cost: 210, dmg: 9, rate: 3.5, range: 3, hits: 'ga', kind: 'shot', speed: 10, airMul: 2.2, unlock: 7,
      desc: 'Torradas em alta velocidade. Voadores tomam o dobro de dano.', s5: { txt: 'Torradas duplas', multi: 2 } },
    { id: 'aspirador', name: 'Aspirador Sugador', cost: 260, dmg: 14, rate: 4, range: 1.6, hits: 'ga', kind: 'aura', slow: 0.15, loot: 0.5, unlock: 8,
      desc: 'Suga a energia dos bichos e ainda recolhe 50% a mais de parafusos.', s5: { txt: 'Sucção mais forte (+alcance)', rangeMul: 1.25 } },
    { id: 'chuveiro', name: 'Chuveiro Elétrico', cost: 300, dmg: 35, rate: 0.65, range: 2, hits: 'ga', kind: 'zap', stun: 0.4, ignoreArmor: 1, unlock: 8,
      desc: 'Posição "inverno" ligada no 220V. Dá choque em todo mundo em volta.', s5: { txt: 'Choque paralisa por mais tempo', stun: 0.9 } },
    { id: 'holofote', name: 'Farol de Fusca Laser', cost: 320, dmg: 22, rate: 10, range: 3.4, hits: 'ga', kind: 'laser', ramp: 2, unlock: 9,
      desc: 'Farol alto turbinado. Quanto mais tempo no mesmo bicho, mais queima.', s5: { txt: 'Esquenta até 5x', ramp: 4 } },
    { id: 'robo', name: 'Robozão Sucateiro', cost: 450, dmg: 60, rate: 1, range: 3, hits: 'ga', kind: 'shot', speed: 8, splash: 0.7, unlock: 9,
      desc: 'Feito de 3 fogões, 1 TV de tubo e um aspirador. Soca com mísseis de lata.', s5: { txt: 'Soco duplo', multi: 2 } },
    { id: 'botijao', name: 'Bazuca de Botijão', cost: 600, dmg: 160, rate: 0.4, range: 5, hits: 'ga', kind: 'rocket', speed: 5, splash: 1.3, unlock: 10,
      desc: 'Botijão de gás com aletas. Persegue o bicho até o fim do mundo.', s5: { txt: 'Dispara 2 foguetes', multi: 2 } }
  ];
  CD.WEAPON = {};
  CD.WEAPONS.forEach((w, i) => { w.idx = i; CD.WEAPON[w.id] = w; });

  // Atributos de uma arma no nível n (1..10)
  CD.weaponStats = function (w, n) {
    const s = { dmg: w.dmg, rate: w.rate, range: w.range, splash: w.splash || 0, slow: w.slow || 0, burn: w.burn || 0,
      chain: w.chain || 0, push: w.push || 0, stun: w.stun || 0, shred: w.shred || 0, multi: 1, ramp: w.ramp || 0,
      pierceArmor: 0, roll: 1, airMul: w.airMul || 1, loot: w.loot || 0, ignoreArmor: w.ignoreArmor || 0 };
    const k = n - 1;
    s.dmg = w.dmg * Math.pow(1.3, k);
    s.burn = s.burn * Math.pow(1.3, k);
    s.rate = w.rate * (1 + 0.04 * k);
    s.range = w.range * (1 + 0.045 * k);
    s.push = s.push * (1 + 0.05 * k);
    if (s.slow) s.slow = Math.min(0.75, s.slow + 0.012 * k);
    if (n >= 5) {
      const b = w.s5;
      if (b.multi) s.multi = b.multi;
      if (b.splashMul) s.splash *= b.splashMul;
      if (b.pierceArmor) s.pierceArmor = 1;
      if (b.pushMul) s.push *= b.pushMul;
      if (b.burnMul) s.burn *= b.burnMul;
      if (b.slow) s.slow = Math.max(s.slow, b.slow + 0.012 * k);
      if (b.chainAdd) s.chain += b.chainAdd;
      if (b.stun) s.stun = Math.max(s.stun, b.stun);
      if (b.rateMul) s.rate *= b.rateMul;
      if (b.shred) s.shred = b.shred;
      if (b.rollMul) s.roll = b.rollMul;
      if (b.burn) s.burn = Math.max(s.burn, b.burn * Math.pow(1.3, k));
      if (b.ramp) s.ramp = b.ramp;
      if (b.rangeMul) s.range *= b.rangeMul;
    }
    if (n >= 10) { s.dmg *= 1.25; s.burn *= 1.25; s.range *= 1.05; }   // Sucata Lendária
    return s;
  };
  // Preço para subir do nível n para n+1
  CD.upgradeCost = function (w, n) { return Math.round(w.cost * 0.55 * Math.pow(1.3, n - 1) / 5) * 5; };
  CD.LEVEL_TITLES = ['', 'Novinha', 'Remendada', 'Parafusada', 'Soldada', 'Turbinada', 'Envenenada', 'Blindada', 'Monstruosa', 'Absurda', 'LENDÁRIA'];

  // ---------------------------------------------------------------------------
  // BICHOS COMEDORES DE FERRO
  //  hp | speed (quadrados/s) | armor: tira dano fixo de cada golpe | bounty: parafusos | bite: dano no barraco
  // ---------------------------------------------------------------------------
  CD.ENEMIES = [
    { id: 'cupim', name: 'Cupim Lateiro', hp: 40, speed: 1.0, armor: 0, bounty: 5, bite: 1, size: 0.34, cost: 1,
      desc: 'Come lata de sardinha com lata e tudo.' },
    { id: 'traca', name: 'Traça Turbo', hp: 26, speed: 1.9, armor: 0, bounty: 5, bite: 1, size: 0.3, cost: 1,
      desc: 'Rápida. Muito rápida. Já comeu um velocímetro.' },
    { id: 'lesma', name: 'Lesma Ferrugenta', hp: 150, speed: 0.55, armor: 2, bounty: 12, bite: 2, size: 0.42, cost: 3,
      desc: 'Lenta, gosmenta e deixa tudo enferrujado por onde passa.' },
    { id: 'barata', name: 'Barata Parafuseira', hp: 80, speed: 1.15, armor: 4, bounty: 9, bite: 1, size: 0.34, cost: 2.2,
      desc: 'Casca dura de lataria. Chinelo não resolve.' },
    { id: 'mosquito', name: 'Mosquito Magnético', hp: 45, speed: 1.3, armor: 0, bounty: 8, bite: 1, size: 0.3, cost: 2, air: true,
      desc: 'VOA por cima do caminho. Chupa ferro em vez de sangue.' },
    { id: 'rato', name: 'Rato Roedor-de-Cano', hp: 95, speed: 1.6, armor: 1, bounty: 10, bite: 2, size: 0.36, cost: 2.6,
      desc: 'Rói cano de cobre como se fosse queijo.' },
    { id: 'gafanhoto', name: 'Gafanhoto Saltador', hp: 105, speed: 1.0, armor: 2, bounty: 12, bite: 2, size: 0.36, cost: 2.8, jump: true,
      desc: 'De vez em quando dá um PULÃO pra frente.' },
    { id: 'besouro', name: 'Besouro Rolamento', hp: 230, speed: 0.8, armor: 10, bounty: 18, bite: 3, size: 0.42, cost: 5,
      desc: 'Blindado como um cofre. Precisa de arma forte (ou de Ímã).' },
    { id: 'minhoca', name: 'Minhoca Ímã', hp: 130, speed: 1.05, armor: 1, bounty: 14, bite: 2, size: 0.36, cost: 3.2, burrow: true,
      desc: 'Some embaixo da terra de tempos em tempos. Ninguém acerta ela lá.' },
    { id: 'caramujo', name: 'Caramujo Remendão', hp: 170, speed: 0.7, armor: 3, bounty: 16, bite: 2, size: 0.4, cost: 4.2, healer: true,
      desc: 'Passa graxa nos amigos e cura todo mundo em volta.' },
    { id: 'rainha', name: 'Cupim-Mamãe', hp: 320, speed: 0.65, armor: 2, bounty: 25, bite: 4, size: 0.48, cost: 6, spawns: 'cupim',
      desc: 'Quando cai, solta 4 cupinzinhos famintos.' },
    { id: 'mariposa', name: 'Mariposa Blindada', hp: 210, speed: 0.95, armor: 4, bounty: 20, bite: 3, size: 0.44, cost: 5, air: true,
      desc: 'Uma traça que fez academia. Voa.' },
    // chefões
    { id: 'tatu', name: 'Tatuzão Engole-Calota', hp: 2600, speed: 0.42, armor: 8, bounty: 250, bite: 12, size: 0.6, cost: 60, boss: true, ball: true,
      desc: 'CHEFÃO! Vira uma bola de vez em quando e fica muito mais duro.' },
    { id: 'ferrugem', name: 'Dona Ferrugem, a Traça-Rainha', hp: 9000, speed: 0.38, armor: 12, bounty: 600, bite: 20, size: 0.66, cost: 150, boss: true, air: false, summons: 'traca',
      desc: 'CHEFONA FINAL! Chama traças o tempo todo. Quer comer o barraco inteiro.' }
  ];
  CD.ENEMY = {};
  CD.ENEMIES.forEach(e => { CD.ENEMY[e.id] = e; });

  // ---------------------------------------------------------------------------
  // CENÁRIO (tudo quebra!)
  // ---------------------------------------------------------------------------
  CD.PROPS = {
    pneus:    { name: 'Pilha de pneus', cost: 25 },
    lata:     { name: 'Monte de latas', cost: 20 },
    geladeira:{ name: 'Geladeira velha', cost: 40 },
    fogao:    { name: 'Fogão enferrujado', cost: 35 },
    sofa:     { name: 'Sofá rasgado', cost: 30 },
    maquina:  { name: 'Máquina de lavar', cost: 40 },
    barril:   { name: 'Barril de óleo', cost: 30, boom: true },
    tv:       { name: 'TV de tubo', cost: 30 },
    carro:    { name: 'Carcaça de Fusca', cost: 60 },
    privada:  { name: 'Vaso sanitário', cost: 25 },
    bicicleta:{ name: 'Bicicleta torta', cost: 20 },
    caixa:    { name: 'Caixa d\'água', cost: 45 }
  };
  CD.LOOT_MSGS = [
    ['Achou {n} parafusos dentro do sofá!', true],
    ['Tinha {n} parafusos no porta-luvas!', true],
    ['Achou o controle remoto perdido de 1998! (+{n} parafusos)', true],
    ['Achou {n} parafusos e uma dentadura. Ficou com os parafusos.', true],
    ['Uma moeda de 1 cruzeiro! Vale {n} parafusos no câmbio do vovô.', true],
    ['Só tinha uma meia furada. Que nojo.', false],
    ['Um gato saiu correndo! Mais nada.', false],
    ['Achou uma fita VHS do Xuxa. Sem valor.', false],
    ['Vazio. Até os bichos já tinham passado aqui.', false],
    ['Achou a chave do Fusca! Mas cadê o Fusca?', false]
  ];

  // ---------------------------------------------------------------------------
  // AS 10 FASES
  //  routes: caminhos (lista de pontos col,lin). Começam fora do mapa e terminam no barraco.
  //  props: quantidade de cenário (0..1) | theme: tipos de cenário mais comuns
  // ---------------------------------------------------------------------------
  CD.LEVELS = [
    { name: 'O Portão Enferrujado', waves: 8, start: 160, props: 0.28, theme: ['pneus', 'lata', 'bicicleta'],
      pool: ['cupim', 'traca'],
      routes: [[[-1, 1], [3, 1], [3, 6], [8, 6], [8, 2], [12, 2], [12, 6], [15, 6]]],
      intro: 'Vovô Zé: "Acordei e tinha um cupim mastigando meu portão! Monta umas armas aí, que eu vou fazer um café."' },
    { name: 'Cemitério de Geladeiras', waves: 10, start: 205, props: 0.34, theme: ['geladeira', 'maquina', 'fogao'],
      pool: ['cupim', 'traca', 'lesma'],
      routes: [[[-1, 7], [2, 7], [2, 1], [6, 1], [6, 7], [10, 7], [10, 1], [13, 1], [13, 4], [15, 4]]],
      intro: 'Vovô Zé: "Lesmas Ferrugentas! Elas são lentas, mas gostam muito de geladeira. Quebra umas geladeiras pra abrir espaço!"' },
    { name: 'Vale dos Pneus', waves: 10, start: 250, props: 0.38, theme: ['pneus', 'pneus', 'carro'],
      pool: ['cupim', 'traca', 'lesma', 'barata', 'mosquito'],
      routes: [[[5, -1], [5, 2], [1, 2], [1, 6], [7, 6], [7, 4], [11, 4], [11, 7], [14, 7], [14, 2], [15, 2]]],
      intro: 'Vovô Zé: "Mosquitos que VOAM! Canhão de Lata não pega eles. Usa o Estilingue, a Geladeira ou a Bobina."' },
    { name: 'Pátio dos Fuscas', waves: 12, start: 345, props: 0.38, theme: ['carro', 'pneus', 'barril'],
      pool: ['cupim', 'traca', 'lesma', 'barata', 'mosquito', 'rato'],
      routes: [[[-1, 1], [4, 1], [4, 4], [9, 4], [9, 1], [13, 1], [13, 6], [15, 6]],
               [[-1, 7], [4, 7], [4, 4], [9, 4], [9, 1], [13, 1], [13, 6], [15, 6]]],
      intro: 'Vovô Zé: "Agora vêm por DOIS lados! E cuidado com os barris de óleo: quebrar um faz um BUM nos bichos perto."' },
    { name: 'Montanha de Latas', waves: 12, start: 340, props: 0.4, theme: ['lata', 'lata', 'tv', 'privada'],
      pool: ['cupim', 'traca', 'lesma', 'barata', 'mosquito', 'rato', 'gafanhoto'], boss: 'tatu',
      routes: [[[-1, 4], [2, 4], [2, 1], [6, 1], [6, 7], [10, 7], [10, 1], [14, 1], [14, 7], [15, 7]]],
      intro: 'Vovô Zé: "O chão tá tremendo... É o TATUZÃO ENGOLE-CALOTA! Ele aparece na última onda. Prepara a artilharia!"' },
    { name: 'Rio de Óleo', waves: 14, start: 435, props: 0.42, theme: ['barril', 'barril', 'caixa', 'maquina'],
      pool: ['cupim', 'traca', 'barata', 'mosquito', 'rato', 'gafanhoto', 'besouro', 'minhoca'],
      routes: [[[2, -1], [2, 3], [6, 3], [6, 1], [13, 1], [13, 3], [9, 3], [9, 5], [13, 5], [13, 7], [15, 7]],
               [[2, 9], [2, 6], [6, 6], [6, 5], [9, 5]]],
      intro: 'Vovô Zé: "Besouro Rolamento é duro feito cofre. Um Ímã de Ferro-Velho deixa ele mole. E a Minhoca... some na terra!"' },
    { name: 'Labirinto de Fogões', waves: 14, start: 430, props: 0.45, theme: ['fogao', 'geladeira', 'sofa'],
      pool: ['traca', 'lesma', 'barata', 'mosquito', 'rato', 'gafanhoto', 'besouro', 'minhoca', 'caramujo'],
      routes: [[[-1, 0], [14, 0], [14, 2], [1, 2], [1, 4], [14, 4], [14, 6], [1, 6], [1, 8], [15, 8]]],
      intro: 'Vovô Zé: "Caramujo Remendão cura os amigos. Acerta ele primeiro! O caminho é comprido, aproveita."' },
    { name: 'Ninho da Ferrugem', waves: 16, start: 525, props: 0.46, theme: ['lata', 'caixa', 'tv', 'carro'],
      pool: ['traca', 'lesma', 'barata', 'mosquito', 'rato', 'gafanhoto', 'besouro', 'minhoca', 'caramujo', 'rainha'],
      routes: [[[-1, 1], [6, 1], [6, 3], [2, 3], [2, 5], [9, 5], [9, 2], [12, 2], [12, 7], [15, 7]],
               [[9, -1], [9, 0], [14, 0], [14, 4], [12, 4]],
               [[-1, 7], [4, 7], [4, 5]]],
      intro: 'Vovô Zé: "TRÊS entradas! E a Cupim-Mamãe vem com filhote na barriga. Quebra tudo que atrapalhar!"' },
    { name: 'Feirão do Desmanche', waves: 18, start: 520, props: 0.48, theme: ['carro', 'bicicleta', 'sofa', 'privada', 'maquina'],
      pool: ['traca', 'lesma', 'barata', 'mosquito', 'rato', 'gafanhoto', 'besouro', 'minhoca', 'caramujo', 'rainha', 'mariposa'],
      routes: [[[16, 1], [11, 1], [11, 4], [6, 4], [6, 1], [2, 1], [2, 7], [0, 7]],
               [[16, 7], [13, 7], [13, 4], [11, 4]]],
      intro: 'Vovô Zé: "Viraram o mapa! Agora o barraco tá do lado esquerdo. E a Mariposa Blindada voa E aguenta pancada."' },
    { name: 'O Grande Rango', waves: 20, start: 565, props: 0.5, theme: ['carro', 'geladeira', 'barril', 'caixa', 'pneus', 'fogao'],
      pool: ['traca', 'lesma', 'barata', 'mosquito', 'rato', 'gafanhoto', 'besouro', 'minhoca', 'caramujo', 'rainha', 'mariposa'], boss: 'ferrugem', midBoss: 'tatu',
      routes: [[[-1, 0], [6, 0], [6, 3], [2, 3], [2, 6], [8, 6], [8, 2], [12, 2], [12, 6], [15, 6]],
               [[-1, 8], [4, 8], [4, 6]]],
      intro: 'Vovô Zé: "É agora, neto. DONA FERRUGEM quer jantar o nosso barraco. Usa TUDO: até a Bazuca de Botijão!"' }
  ];
  CD.TOTAL_LEVELS = CD.LEVELS.length;

  // multiplicador de vida dos bichos por fase e onda
  CD.hpMul = function (lv, w) { return Math.pow(1.12, lv - 1) * (0.75 + 0.25 * Math.min(1, w / 4)) * (1 + 0.1 * (w - 1)); };

  // gerador pseudoaleatório com semente (fases sempre iguais)
  CD.rng = function (seed) {
    let s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  };

  // monta as ondas da fase: lista de grupos { t: tempo de saída, id, route }
  CD.buildWaves = function (lvIndex) {
    const L = CD.LEVELS[lvIndex], lv = lvIndex + 1, rnd = CD.rng(1000 + lv * 77);
    const waves = [];
    const newest = L.pool.filter(id => !(lvIndex > 0 && CD.LEVELS[lvIndex - 1].pool.includes(id)));
    for (let w = 1; w <= L.waves; w++) {
      const list = [];
      let budget = (3.5 + 2.0 * w) * (1 + 0.1 * (lv - 1) * Math.min(1, w / 5));
      const last = w === L.waves;
      // tipos disponíveis aumentam com a onda
      const avail = L.pool.filter((id, i) => i < 2 + Math.ceil((w / L.waves) * (L.pool.length - 1)) || newest.includes(id) && w > 2);
      let t = 0, guard = 0;
      while (budget > 0.5 && guard++ < 60) {
        let id = avail[Math.floor(rnd() * avail.length)];
        if (w <= 2 && lv === 1) id = w === 1 ? 'cupim' : (rnd() < 0.6 ? 'cupim' : 'traca');
        if (newest.length && rnd() < 0.3 && w > 2) id = newest[Math.floor(rnd() * newest.length)];
        let E = CD.ENEMY[id];
        // bichos pesados só depois do primeiro terço da fase
        if ((E.cost >= 4 && w < Math.max(4, L.waves * 0.35)) || (E.air && w < 3)) { id = rnd() < 0.5 ? 'barata' : 'traca'; if (!L.pool.includes(id)) id = 'cupim'; E = CD.ENEMY[id]; }
        const n = Math.max(1, Math.min(Math.floor(budget / E.cost), 3 + Math.floor(rnd() * 6)));
        const route = Math.floor(rnd() * L.routes.length);
        const gap = Math.max(0.45, 0.9 / E.speed);
        for (let i = 0; i < n; i++) { list.push({ t: t, id: id, route: route }); t += gap; }
        budget -= n * E.cost;
        t += 0.8 + rnd() * 1.2;
      }
      if (last && L.boss) list.push({ t: t + 2, id: L.boss, route: 0, boss: true });
      if (L.midBoss && w === Math.round(L.waves / 2)) list.push({ t: t + 1, id: L.midBoss, route: 0, boss: true });
      waves.push(list);
    }
    return waves;
  };

  // ---------------------------------------------------------------------------
  // OFICINA DO VOVÔ (melhorias permanentes compradas com engrenagens)
  // ---------------------------------------------------------------------------
  CD.WORKSHOP = [
    { id: 'bolso', name: 'Bolso Fundo', desc: '+30 parafusos no começo de cada fase', max: 5, per: 30 },
    { id: 'barraco', name: 'Barraco Reforçado', desc: '+3 de vida para o barraco', max: 5, per: 3 },
    { id: 'marreta', name: 'Marreta de Ouro', desc: '-12% no preço para quebrar o cenário', max: 5, per: 0.12 },
    { id: 'desmanche', name: 'Desmanche Honesto', desc: 'Vender devolve +5% (começa em 60%)', max: 5, per: 0.05 },
    { id: 'garimpo', name: 'Garimpo', desc: '+8% parafusos por bicho derrotado', max: 5, per: 0.08 },
    { id: 'pechincha', name: 'Pechincha', desc: '-4% no preço de construir e melhorar armas', max: 5, per: 0.04 }
  ];
  CD.workshopCost = function (n) { return 1 + n; };   // n = nível atual (0..4)
})(typeof window !== 'undefined' ? window : globalThis);
