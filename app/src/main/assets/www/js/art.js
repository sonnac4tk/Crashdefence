/* CrashDefence - toda a arte, desenhada no código em estilo cartoon de sucata.
 * Tudo é desenhado em "unidades de quadrado": 1 = um quadrado do mapa, centro em (0,0). */
(function (G) {
  'use strict';
  const CD = (G.CD = G.CD || {});
  const INK = '#2a1d14';
  const LW = 0.045;

  // ---------- ajudantes ----------
  function path(ctx, fill, stroke, lw) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke !== false) { ctx.lineWidth = lw || LW; ctx.strokeStyle = stroke || INK; ctx.stroke(); }
  }
  function circ(ctx, x, y, r, fill, stroke, lw) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); path(ctx, fill, stroke, lw); }
  function ell(ctx, x, y, rx, ry, fill, stroke, lw, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); path(ctx, fill, stroke, lw); }
  function rrect(ctx, x, y, w, h, r, fill, stroke, lw) {
    ctx.beginPath();
    r = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath(); path(ctx, fill, stroke, lw);
  }
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath(); path(ctx, fill, stroke, lw);
  }
  function line(ctx, x1, y1, x2, y2, color, lw, cap) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.lineCap = cap || 'round'; ctx.lineWidth = lw || LW; ctx.strokeStyle = color || INK; ctx.stroke();
  }
  function bolt(ctx, x, y, r) { circ(ctx, x, y, r, '#c9ced6', INK, r * 0.5); line(ctx, x - r * 0.5, y, x + r * 0.5, y, INK, r * 0.35); }
  // olhinhos de desenho animado (as armas também têm olhos!)
  function eyes(ctx, x, y, r, lookA, gap, angry) {
    const lx = Math.cos(lookA || 0) * r * 0.35, ly = Math.sin(lookA || 0) * r * 0.35;
    for (const s of [-1, 1]) {
      circ(ctx, x + s * gap, y, r, '#fff', INK, r * 0.35);
      circ(ctx, x + s * gap + lx, y + ly, r * 0.5, INK, false);
      if (angry) line(ctx, x + s * gap - r * 0.9 * s, y - r * 1.3, x + s * gap + r * 0.9 * s * -0.2, y - r * 0.8, INK, r * 0.45);
    }
  }
  function text(ctx, str, x, y, size, color, align) {
    ctx.save(); ctx.translate(x, y); ctx.scale(size / 20, size / 20);
    ctx.fillStyle = color || INK; ctx.font = 'bold 20px Fredoka, sans-serif'; ctx.textAlign = align || 'center';
    ctx.fillText(str, 0, 0); ctx.restore();
  }
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
    return '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1);
  }

  // ---------------------------------------------------------------------------
  // BASE DAS ARMAS (melhora visualmente com o nível)
  // ---------------------------------------------------------------------------
  function towerBase(ctx, lvl, t) {
    ell(ctx, 0, 0.32, 0.4, 0.12, 'rgba(0,0,0,0.25)', false);
    if (lvl >= 10) {
      // ouro!
      ell(ctx, 0, 0.18, 0.4, 0.18, '#e8a91c', INK);
      ell(ctx, 0, 0.1, 0.4, 0.18, '#ffd23a', INK);
      for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; circ(ctx, Math.cos(a) * 0.3, 0.1 + Math.sin(a) * 0.12, 0.03, '#fff', false); }
    } else if (lvl >= 7) {
      // tambor de metal
      rrect(ctx, -0.34, -0.02, 0.68, 0.3, 0.05, '#5b7fa6', INK);
      line(ctx, -0.34, 0.08, 0.34, 0.08, INK, 0.025); line(ctx, -0.34, 0.18, 0.34, 0.18, INK, 0.025);
      ell(ctx, 0, -0.02, 0.34, 0.1, '#7ea3c9', INK);
    } else if (lvl >= 4) {
      // pneu
      ell(ctx, 0, 0.14, 0.38, 0.16, '#2b2b33', INK);
      ell(ctx, 0, 0.06, 0.38, 0.16, '#3d3d48', INK);
      ell(ctx, 0, 0.06, 0.18, 0.07, '#1b1b22', INK, 0.03);
    } else {
      // palete de madeira
      poly(ctx, [-0.38, 0.06, 0.38, 0.06, 0.34, 0.26, -0.34, 0.26], '#b07a43', INK);
      line(ctx, -0.36, 0.13, 0.36, 0.13, INK, 0.025); line(ctx, -0.35, 0.2, 0.35, 0.2, INK, 0.025);
      bolt(ctx, -0.25, 0.1, 0.03); bolt(ctx, 0.25, 0.1, 0.03);
    }
  }

  // ---------------------------------------------------------------------------
  // AS 20 ARMAS (parte de cima, apontando para a direita = ângulo 0)
  // ---------------------------------------------------------------------------
  const TOPS = {
    estilingue(ctx, s) {
      line(ctx, -0.28, 0, 0.02, 0, '#6b4a2a', 0.12);
      circ(ctx, -0.3, 0, 0.09, '#222', INK);
      line(ctx, 0.02, 0, 0.24, -0.16, '#8a8f99', 0.08); line(ctx, 0.02, 0, 0.24, 0.16, '#8a8f99', 0.08);
      const pull = s.fire > 0 ? 0 : 0.12;
      line(ctx, 0.24, -0.16, 0.08 - pull, 0, '#d8433a', 0.035); line(ctx, 0.24, 0.16, 0.08 - pull, 0, '#d8433a', 0.035);
      if (s.fire <= 0) { poly(ctx, [0.04 - pull, -0.05, 0.1 - pull, -0.05, 0.13 - pull, 0, 0.1 - pull, 0.05, 0.04 - pull, 0.05, 0.01 - pull, 0], '#c9ced6', INK, 0.025); }
    },
    lata(ctx, s) {
      const k = s.fire > 0 ? -0.06 : 0;
      rrect(ctx, -0.2 + k, -0.1, 0.42, 0.2, 0.05, '#7c848f', INK);
      rrect(ctx, 0.18 + k, -0.15, 0.16, 0.3, 0.04, '#e0e4ea', INK);
      rrect(ctx, 0.19 + k, -0.08, 0.14, 0.16, 0.01, '#3aa848', false);
      circ(ctx, -0.12, 0, 0.14, '#9aa4b0', INK);
      bolt(ctx, -0.12, 0, 0.04);
    },
    parafuso(ctx, s) {
      rrect(ctx, -0.26, -0.13, 0.36, 0.26, 0.08, '#ffcd38', INK);
      rrect(ctx, -0.22, -0.05, 0.28, 0.1, 0.03, '#2a2a2a', false);
      poly(ctx, [0.1, -0.06, 0.34, -0.02, 0.34, 0.02, 0.1, 0.06], '#c9ced6', INK, 0.03);
      const sp = s.t * 30;
      for (let i = 0; i < 3; i++) line(ctx, 0.14 + i * 0.06, -0.05 + ((sp + i) % 2 > 1 ? 0.02 : 0), 0.16 + i * 0.06, 0.05, INK, 0.02);
      if (s.fire > 0) circ(ctx, 0.4, 0, 0.07, '#ffe36a', false);
    },
    ventilador(ctx, s) {
      circ(ctx, 0, 0, 0.3, '#5fb3d9', INK);
      const a = s.t * (s.active ? 25 : 4);
      for (let i = 0; i < 3; i++) {
        ctx.save(); ctx.rotate(a + i * 2.094);
        ell(ctx, 0.14, 0, 0.13, 0.06, '#e8f4fb', INK, 0.025);
        ctx.restore();
      }
      circ(ctx, 0, 0, 0.06, '#e8445a', INK, 0.03);
      ctx.globalAlpha = 0.6;
      for (let i = -2; i <= 2; i++) line(ctx, -0.3, i * 0.12, 0.3, i * 0.12, '#2a1d14', 0.012);
      ctx.globalAlpha = 1;
      circ(ctx, 0, 0, 0.3, false, INK);
    },
    ferro(ctx, s) {
      poly(ctx, [-0.24, -0.14, 0.12, -0.14, 0.32, 0, 0.12, 0.14, -0.24, 0.14], '#4fc3c9', INK);
      poly(ctx, [-0.2, -0.08, 0.08, -0.08, 0.2, 0, 0.08, 0.08, -0.2, 0.08], '#c9ced6', INK, 0.025);
      rrect(ctx, -0.18, -0.04, 0.22, 0.08, 0.04, '#2b2b33', false);
      ctx.beginPath(); ctx.moveTo(-0.24, 0); ctx.quadraticCurveTo(-0.4, 0.2, -0.3, 0.32);
      ctx.lineWidth = 0.025; ctx.strokeStyle = '#2b2b33'; ctx.stroke();
      if (s.fire > 0) circ(ctx, 0.33, 0, 0.05, '#ff8a3a', false);
    },
    geladeira(ctx, s) {
      // não gira: geladeira em pé com a porta aberta
      ctx.rotate(-s.angle);
      rrect(ctx, -0.2, -0.38, 0.36, 0.5, 0.06, '#f4f7fb', INK);
      line(ctx, -0.2, -0.18, 0.16, -0.18, INK, 0.025);
      const op = 0.6 + Math.sin(s.t * 3) * 0.1;
      poly(ctx, [0.16, -0.38, 0.16 + op * 0.25, -0.32, 0.16 + op * 0.25, 0.08, 0.16, 0.12], '#dde6f0', INK, 0.035);
      rrect(ctx, -0.17, -0.14, 0.3, 0.22, 0.02, '#bde8ff', false);
      line(ctx, -0.14, -0.28, -0.14, -0.22, INK, 0.03);
      circ(ctx, -0.07, -0.03, 0.04, '#e8445a', false); circ(ctx, 0.04, -0.06, 0.035, '#7ee07a', false);
      eyes(ctx, -0.02, -0.28, 0.045, s.look, 0.07);
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 3; i++) { const k = (s.t * 0.7 + i / 3) % 1; circ(ctx, 0.3 + k * 0.25, -0.2 + i * 0.12 - k * 0.1, 0.05 + k * 0.06, '#e6f7ff', false); }
      ctx.globalAlpha = 1;
    },
    bobina(ctx, s) {
      ctx.rotate(-s.angle);
      rrect(ctx, -0.2, -0.02, 0.4, 0.16, 0.04, '#e8445a', INK);
      poly(ctx, [-0.15, -0.02, 0.15, -0.02, 0.11, -0.36, -0.11, -0.36], 'rgba(190,230,255,0.7)', INK);
      for (let i = 0; i < 4; i++) ell(ctx, 0, -0.08 - i * 0.07, 0.12 - i * 0.005, 0.035, false, '#d98a00', 0.03);
      circ(ctx, 0, -0.4, 0.07, '#c9ced6', INK);
      if (s.fire > 0 || Math.sin(s.t * 13) > 0.7) {
        ctx.beginPath(); ctx.moveTo(0, -0.4);
        for (let i = 1; i < 4; i++) ctx.lineTo(Math.sin(s.t * 40 + i) * 0.1, -0.4 - i * 0.06);
        ctx.lineWidth = 0.025; ctx.strokeStyle = '#bff3ff'; ctx.stroke();
      }
      circ(ctx, -0.1, 0.06, 0.03, '#ffe36a', INK, 0.02); circ(ctx, 0.0, 0.06, 0.03, '#7ee07a', INK, 0.02);
    },
    privada(ctx, s) {
      const sw = s.fire > 0 ? -0.9 : 0.4;
      line(ctx, -0.1, 0.05, -0.1, -0.12, '#6b4a2a', 0.08);
      ctx.save(); ctx.translate(-0.1, -0.12); ctx.rotate(sw);
      line(ctx, 0, 0, 0.36, 0, '#8b5e34', 0.07);
      if (s.fire <= 0) {
        ell(ctx, 0.38, -0.08, 0.13, 0.09, '#fafafa', INK);
        ell(ctx, 0.38, -0.1, 0.08, 0.05, '#bde8ff', INK, 0.02);
        rrect(ctx, 0.3, -0.26, 0.12, 0.12, 0.02, '#fafafa', INK, 0.03);
      }
      ctx.restore();
    },
    arpao(ctx, s) {
      line(ctx, -0.3, 0, 0.1, 0, '#2b2b33', 0.07);
      if (s.fire <= 0) {
        poly(ctx, [0.06, -0.1, 0.36, 0, 0.06, 0.1], '#e8445a', INK);
        line(ctx, 0.06, -0.1, 0.06, 0.1, INK, 0.02);
        line(ctx, 0.36, 0, 0.44, 0, INK, 0.03);
      }
      ctx.beginPath(); ctx.moveTo(-0.3, 0); ctx.arc(-0.38, 0, 0.08, 0, Math.PI, false); ctx.lineWidth = 0.04; ctx.strokeStyle = INK; ctx.stroke();
      for (let i = 0; i < 4; i++) ell(ctx, -0.22 + i * 0.06, 0, 0.02, 0.08, false, '#c9ced6', 0.025);
    },
    ima(ctx, s) {
      ctx.beginPath();
      ctx.arc(-0.05, 0, 0.24, Math.PI / 2, Math.PI * 1.5, false);
      ctx.lineTo(0.22, -0.24); ctx.lineTo(0.22, -0.1); ctx.lineTo(-0.05, -0.1);
      ctx.arc(-0.05, 0, 0.1, Math.PI * 1.5, Math.PI / 2, true);
      ctx.lineTo(0.22, 0.1); ctx.lineTo(0.22, 0.24); ctx.closePath();
      path(ctx, '#e8445a', INK);
      rrect(ctx, 0.12, -0.24, 0.12, 0.14, 0.01, '#c9ced6', INK, 0.03);
      rrect(ctx, 0.12, 0.1, 0.12, 0.14, 0.01, '#c9ced6', INK, 0.03);
      if (s.active) { ctx.globalAlpha = 0.5 + Math.sin(s.t * 12) * 0.3; for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.arc(0.2, 0, 0.12 * i + (s.t * 0.3 % 0.12), -0.8, 0.8); ctx.lineWidth = 0.025; ctx.strokeStyle = '#7ec8ff'; ctx.stroke(); } ctx.globalAlpha = 1; }
    },
    pneu(ctx, s) {
      rrect(ctx, -0.2, -0.13, 0.46, 0.26, 0.06, '#4a6cf0', INK);
      rrect(ctx, 0.2, -0.16, 0.08, 0.32, 0.02, '#2b3a80', INK);
      if (s.fire <= 0) { ctx.save(); ctx.translate(-0.08, 0); ctx.rotate(s.t); ell(ctx, 0, 0, 0.17, 0.17, '#2b2b33', INK); circ(ctx, 0, 0, 0.07, '#9aa4b0', INK, 0.025); ctx.restore(); }
    },
    microondas(ctx, s) {
      rrect(ctx, -0.26, -0.18, 0.44, 0.34, 0.04, '#f0f0f0', INK);
      rrect(ctx, -0.22, -0.13, 0.26, 0.24, 0.03, s.fire > 0 ? '#ffe36a' : '#3a3f4a', INK, 0.03);
      for (let i = 0; i < 3; i++) circ(ctx, 0.11, -0.1 + i * 0.08, 0.025, i === 0 ? '#e8445a' : '#9aa4b0', false);
      line(ctx, 0.18, 0, 0.36, 0, '#9aa4b0', 0.05);
      ctx.beginPath(); ctx.arc(0.44, 0, 0.12, Math.PI * 0.6, Math.PI * 1.4); path(ctx, '#c9ced6', INK);
      circ(ctx, 0.36, 0, 0.025, '#e8445a', false);
    },
    panela(ctx, s) {
      ctx.rotate(-s.angle);
      ell(ctx, 0, 0.0, 0.26, 0.08, '#7c848f', INK);
      rrect(ctx, -0.26, -0.22, 0.52, 0.24, 0.06, '#c9ced6', INK);
      ell(ctx, 0, -0.22, 0.26, 0.08, '#e0e4ea', INK);
      rrect(ctx, -0.42, -0.2, 0.16, 0.06, 0.03, '#2b2b33', INK, 0.03); rrect(ctx, 0.26, -0.2, 0.16, 0.06, 0.03, '#2b2b33', INK, 0.03);
      rrect(ctx, -0.03, -0.36, 0.06, 0.12, 0.02, '#2b2b33', INK, 0.03);
      const k = s.cdk;
      if (k > 0.6) { ctx.globalAlpha = (k - 0.6) * 2; for (let i = 0; i < 3; i++) circ(ctx, Math.sin(s.t * 9 + i) * 0.05, -0.42 - i * 0.08, 0.04 + i * 0.02, '#fff', false); ctx.globalAlpha = 1; }
      eyes(ctx, 0, -0.1, 0.05, s.look, 0.09, true);
    },
    serra(ctx, s) {
      line(ctx, -0.3, 0, 0, 0, '#2b2b33', 0.06);
      if (s.fire <= 0) {
        ctx.save(); ctx.translate(0.08, 0); ctx.rotate(s.t * 8);
        ctx.beginPath();
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 0.2 : 0.25; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.closePath(); path(ctx, '#c9ced6', INK, 0.03);
        circ(ctx, 0, 0, 0.08, '#e8445a', INK, 0.025);
        ctx.restore();
      }
    },
    torradeira(ctx, s) {
      ctx.rotate(-s.angle);
      rrect(ctx, -0.26, -0.18, 0.52, 0.32, 0.1, '#c9ced6', INK);
      rrect(ctx, -0.18, -0.22, 0.12, 0.06, 0.02, '#2b2b33', false); rrect(ctx, 0.06, -0.22, 0.12, 0.06, 0.02, '#2b2b33', false);
      const pop = s.fire > 0 ? 0.12 : 0.02;
      rrect(ctx, -0.17, -0.24 - pop, 0.1, 0.1, 0.03, '#e0a050', INK, 0.025);
      rrect(ctx, 0.07, -0.24 - pop, 0.1, 0.1, 0.03, '#e0a050', INK, 0.025);
      eyes(ctx, 0, -0.04, 0.05, s.look, 0.1);
      rrect(ctx, 0.26, -0.02, 0.06, 0.1, 0.02, '#2b2b33', false);
    },
    aspirador(ctx, s) {
      ell(ctx, -0.08, 0, 0.22, 0.2, '#9b59d0', INK);
      ell(ctx, -0.12, -0.05, 0.1, 0.08, 'rgba(255,255,255,0.35)', false);
      ctx.beginPath(); ctx.moveTo(0.1, 0); ctx.quadraticCurveTo(0.22, -0.12, 0.3, 0);
      ctx.lineWidth = 0.07; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 0.045; ctx.strokeStyle = '#4a4a55'; ctx.stroke();
      poly(ctx, [0.28, -0.08, 0.42, -0.14, 0.42, 0.14, 0.28, 0.08], '#4a4a55', INK, 0.03);
      if (s.active) { ctx.globalAlpha = 0.5; for (let i = 0; i < 3; i++) { const k = (s.t * 2 + i / 3) % 1; circ(ctx, 0.9 - k * 0.5, (i - 1) * 0.15 * (1 - k), 0.025, '#fff', false); } ctx.globalAlpha = 1; }
    },
    chuveiro(ctx, s) {
      ctx.rotate(-s.angle);
      line(ctx, -0.22, 0.1, -0.22, -0.3, '#c9ced6', 0.06);
      line(ctx, -0.22, -0.3, 0.02, -0.3, '#c9ced6', 0.06);
      ell(ctx, 0.08, -0.24, 0.18, 0.1, '#f0f0f0', INK);
      for (let i = -2; i <= 2; i++) circ(ctx, 0.08 + i * 0.06, -0.17, 0.015, '#2b2b33', false);
      rrect(ctx, -0.04, -0.4, 0.22, 0.1, 0.03, '#ffcd38', INK, 0.03);
      text(ctx, '220V', 0.07, -0.33, 0.08, INK);
      ctx.globalAlpha = 0.7;
      for (let i = 0; i < 4; i++) { const k = (s.t * 2.5 + i / 4) % 1; line(ctx, -0.04 + i * 0.08, -0.14 + k * 0.3, -0.04 + i * 0.08, -0.1 + k * 0.3, '#7ec8ff', 0.025); }
      ctx.globalAlpha = 1;
      if (s.fire > 0) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(0.08, -0.25); ctx.lineTo(0.08 + Math.cos(i * 2 + s.t * 30) * 0.3, -0.25 + Math.sin(i * 2) * 0.3); ctx.lineWidth = 0.025; ctx.strokeStyle = '#fff36a'; ctx.stroke(); }
    },
    holofote(ctx, s) {
      rrect(ctx, -0.24, -0.08, 0.14, 0.16, 0.03, '#2b2b33', INK);
      ctx.beginPath(); ctx.arc(0.04, 0, 0.2, -Math.PI / 2, Math.PI / 2); ctx.lineTo(-0.1, 0.2); ctx.lineTo(-0.1, -0.2); ctx.closePath(); path(ctx, '#e8445a', INK);
      ell(ctx, 0.17, 0, 0.07, 0.17, '#fff9c4', INK);
      ell(ctx, 0.17, 0, 0.03, 0.08, '#fff', false);
    },
    robo(ctx, s) {
      ctx.rotate(-s.angle);
      rrect(ctx, -0.22, -0.12, 0.44, 0.3, 0.04, '#e0e4ea', INK);
      for (let i = 0; i < 4; i++) circ(ctx, -0.14 + i * 0.09, -0.06, 0.03, '#2b2b33', false);
      rrect(ctx, -0.14, 0.0, 0.28, 0.12, 0.02, '#3a3f4a', INK, 0.025);
      rrect(ctx, -0.18, -0.42, 0.36, 0.3, 0.06, '#8b5e34', INK);
      rrect(ctx, -0.13, -0.38, 0.26, 0.22, 0.05, '#7ec8a0', INK, 0.03);
      const blink = (s.t % 3) < 0.12;
      if (!blink) eyes(ctx, 0, -0.29, 0.045, s.look, 0.07, true); else line(ctx, -0.1, -0.29, 0.1, -0.29, INK, 0.03);
      line(ctx, -0.06, -0.21, 0.06, -0.21, INK, 0.025);
      line(ctx, 0.08, -0.42, 0.14, -0.52, INK, 0.025); circ(ctx, 0.14, -0.53, 0.03, '#e8445a', INK, 0.02);
      // braço canhão aponta para o alvo
      ctx.save(); ctx.translate(0.2, 0.0); ctx.rotate(s.angle);
      const k = s.fire > 0 ? -0.06 : 0;
      rrect(ctx, k, -0.06, 0.28, 0.12, 0.04, '#7c848f', INK, 0.035);
      ctx.restore();
      ctx.save(); ctx.translate(-0.2, 0.0); ctx.rotate(s.angle);
      rrect(ctx, k, -0.06, 0.24, 0.12, 0.04, '#7c848f', INK, 0.035);
      ctx.restore();
    },
    botijao(ctx, s) {
      rrect(ctx, -0.3, -0.07, 0.5, 0.14, 0.04, '#3d4a3d', INK);
      if (s.fire <= 0) {
        rrect(ctx, -0.18, -0.16, 0.4, 0.32, 0.14, '#ff8a1f', INK);
        rrect(ctx, 0.2, -0.07, 0.08, 0.14, 0.02, '#2b2b33', INK, 0.03);
        line(ctx, -0.06, -0.16, -0.06, 0.16, INK, 0.025);
        text(ctx, 'P13', 0.08, 0.035, 0.1, INK);
        poly(ctx, [-0.18, -0.14, -0.3, -0.24, -0.3, -0.08], '#e8445a', INK, 0.03);
        poly(ctx, [-0.18, 0.14, -0.3, 0.24, -0.3, 0.08], '#e8445a', INK, 0.03);
      }
      rrect(ctx, -0.36, -0.1, 0.08, 0.2, 0.02, '#2b2b33', INK, 0.03);
    }
  };
  // armas que não giram a base
  const FIXED = { geladeira: 1, bobina: 1, panela: 1, torradeira: 1, chuveiro: 1, robo: 1 };

  // desenha uma arma completa em (0,0)
  function weapon(ctx, id, lvl, st) {
    st = st || {};
    const s = { t: st.t || 0, angle: st.angle === undefined ? -0.6 : st.angle, fire: st.fire || 0, active: st.active, cdk: st.cdk || 0 };
    s.look = s.angle;
    const pop = st.pop > 0 ? 1 + Math.sin(st.pop * 20) * 0.08 : 1;
    ctx.save();
    ctx.scale(pop, pop);
    towerBase(ctx, lvl || 1, s.t);
    ctx.translate(0, -0.08);
    const big = 0.9 + Math.min(lvl || 1, 10) * 0.015;
    ctx.scale(big, big);
    ctx.save();
    ctx.rotate(s.angle);
    (TOPS[id] || TOPS.estilingue)(ctx, s);
    ctx.restore();
    if (!FIXED[id] && id !== 'ventilador') {
      // olhinhos na base olhando o alvo
      eyes(ctx, 0, 0.13, 0.045, s.look, 0.08, lvl >= 5);
    }
    if (lvl >= 10) {
      ctx.globalAlpha = 0.5 + Math.sin(s.t * 5) * 0.3;
      for (let i = 0; i < 4; i++) { const a = s.t * 1.5 + i * Math.PI / 2; star(ctx, Math.cos(a) * 0.42, Math.sin(a) * 0.3 - 0.05, 0.05, '#ffd23a'); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  function star(ctx, x, y, r, fill) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); path(ctx, fill, INK, r * 0.3);
  }

  // ---------------------------------------------------------------------------
  // BICHOS (olhando para a direita)
  // ---------------------------------------------------------------------------
  function legs(ctx, n, x0, x1, y, len, t, color) {
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * (n === 1 ? 0.5 : i / (n - 1));
      const k = Math.sin(t * 18 + i * 2) * 0.05;
      line(ctx, x, y, x + k - 0.04, y + len, color || INK, 0.03);
    }
  }
  function teeth(ctx, x, y, w) {
    poly(ctx, [x, y, x + w, y, x + w * 0.5, y + w * 0.9], '#fff', INK, 0.02);
    poly(ctx, [x + w, y, x + w * 2, y, x + w * 1.5, y + w * 0.9], '#fff', INK, 0.02);
  }
  const BUGS = {
    cupim(ctx, e, t) {
      legs(ctx, 3, -0.22, 0.05, 0.08, 0.14, t);
      ell(ctx, -0.16, 0.02, 0.17, 0.12, '#f2d29b', INK);
      ell(ctx, 0.12, -0.02, 0.15, 0.14, '#e08a3a', INK);
      line(ctx, 0.24, 0.04, 0.34, 0.0, INK, 0.035); line(ctx, 0.24, 0.08, 0.34, 0.1, INK, 0.035);
      eyes(ctx, 0.14, -0.07, 0.045, 0, 0.055);
      teeth(ctx, 0.17, 0.05, 0.045);
    },
    traca(ctx, e, t) {
      const f = Math.sin(t * 30) * 0.12;
      ell(ctx, -0.08, -0.1 - f * 0.4, 0.18, 0.1 + f * 0.3, 'rgba(210,210,225,0.9)', INK, 0.03, -0.4);
      ell(ctx, -0.04, 0, 0.2, 0.09, '#a8a8b8', INK);
      circ(ctx, 0.17, -0.01, 0.1, '#8f8fa2', INK);
      eyes(ctx, 0.19, -0.04, 0.04, 0, 0.045);
      line(ctx, 0.2, -0.1, 0.3, -0.22, INK, 0.025); line(ctx, 0.16, -0.1, 0.2, -0.24, INK, 0.025);
      ctx.globalAlpha = 0.6; for (let i = 0; i < 3; i++) line(ctx, -0.32 - i * 0.04, -0.06 + i * 0.06, -0.44 - i * 0.04, -0.06 + i * 0.06, '#fff', 0.025); ctx.globalAlpha = 1;
    },
    lesma(ctx, e, t) {
      const w = Math.sin(t * 5) * 0.03;
      ctx.beginPath(); ctx.moveTo(-0.36, 0.14); ctx.quadraticCurveTo(-0.3, -0.12 - w, 0.05, -0.1); ctx.quadraticCurveTo(0.3, -0.12, 0.32, 0.14); ctx.closePath();
      path(ctx, '#9a7a3a', INK);
      for (let i = 0; i < 4; i++) circ(ctx, -0.22 + i * 0.12, 0.01 + (i % 2) * 0.05, 0.03, '#c0622a', false);
      line(ctx, 0.2, -0.08, 0.26, -0.3, INK, 0.035); line(ctx, 0.12, -0.08, 0.14, -0.3, INK, 0.035);
      circ(ctx, 0.26, -0.32, 0.05, '#fff', INK, 0.02); circ(ctx, 0.27, -0.32, 0.022, INK, false);
      circ(ctx, 0.14, -0.32, 0.05, '#fff', INK, 0.02); circ(ctx, 0.15, -0.32, 0.022, INK, false);
      ctx.beginPath(); ctx.arc(0.22, 0.02, 0.05, 0.2, Math.PI - 0.2); ctx.lineWidth = 0.025; ctx.strokeStyle = INK; ctx.stroke();
    },
    barata(ctx, e, t) {
      legs(ctx, 3, -0.2, 0.12, 0.08, 0.14, t);
      ell(ctx, -0.04, 0.0, 0.28, 0.15, '#7a3e1d', INK);
      line(ctx, -0.04, -0.15, -0.04, 0.15, INK, 0.025);
      ell(ctx, -0.12, -0.06, 0.1, 0.04, 'rgba(255,255,255,0.35)', false);
      bolt(ctx, -0.18, 0.05, 0.03); bolt(ctx, 0.08, 0.05, 0.03);
      circ(ctx, 0.25, 0.0, 0.09, '#5a2a10', INK);
      eyes(ctx, 0.27, -0.03, 0.035, 0, 0.04);
      ctx.beginPath(); ctx.moveTo(0.3, -0.07); ctx.quadraticCurveTo(0.45, -0.25, 0.55, -0.15); ctx.moveTo(0.28, -0.08); ctx.quadraticCurveTo(0.35, -0.3, 0.48, -0.3);
      ctx.lineWidth = 0.02; ctx.strokeStyle = INK; ctx.stroke();
    },
    mosquito(ctx, e, t) {
      const f = Math.sin(t * 50);
      ell(ctx, -0.04, -0.16, 0.16, 0.06 + f * 0.04, 'rgba(220,240,255,0.8)', INK, 0.02, -0.5);
      ell(ctx, 0.02, -0.16, 0.14, 0.05 - f * 0.03, 'rgba(220,240,255,0.8)', INK, 0.02, -1.0);
      ell(ctx, -0.12, 0.02, 0.17, 0.07, '#5a5f70', INK);
      for (let i = 0; i < 3; i++) line(ctx, -0.22 + i * 0.07, -0.04, -0.22 + i * 0.07, 0.08, '#c9ced6', 0.02);
      circ(ctx, 0.1, -0.01, 0.08, '#454a5a', INK);
      eyes(ctx, 0.12, -0.04, 0.035, 0, 0.04);
      line(ctx, 0.17, 0.02, 0.36, 0.08, '#c9ced6', 0.03);
      poly(ctx, [0.34, 0.05, 0.4, 0.09, 0.34, 0.11], '#ffcd38', INK, 0.015);
      legs(ctx, 3, -0.1, 0.06, 0.06, 0.16, t * 0.3);
    },
    rato(ctx, e, t) {
      ctx.beginPath(); ctx.moveTo(-0.28, 0.06); ctx.quadraticCurveTo(-0.45, 0.0 + Math.sin(t * 8) * 0.08, -0.52, 0.1); ctx.lineWidth = 0.035; ctx.strokeStyle = '#f19aa8'; ctx.stroke();
      legs(ctx, 2, -0.18, 0.1, 0.1, 0.1, t);
      ell(ctx, -0.06, 0.0, 0.26, 0.15, '#8c8c96', INK);
      ell(ctx, 0.2, -0.02, 0.14, 0.11, '#9c9ca8', INK);
      circ(ctx, 0.12, -0.14, 0.07, '#f19aa8', INK, 0.03);
      circ(ctx, 0.34, 0.0, 0.035, '#f19aa8', INK, 0.02);
      eyes(ctx, 0.22, -0.05, 0.035, 0, 0.045);
      rrect(ctx, 0.25, 0.06, 0.05, 0.07, 0.01, '#fff', INK, 0.02);
    },
    gafanhoto(ctx, e, t) {
      ell(ctx, -0.04, 0.0, 0.26, 0.1, '#5cbf3a', INK);
      ctx.beginPath(); ctx.moveTo(-0.08, 0.0); ctx.lineTo(-0.26, -0.2); ctx.lineTo(-0.34, 0.14); ctx.lineWidth = 0.05; ctx.strokeStyle = INK; ctx.stroke();
      ctx.lineWidth = 0.03; ctx.strokeStyle = '#3a8a24'; ctx.stroke();
      ell(ctx, 0.0, -0.06, 0.16, 0.05, '#3a8a24', INK, 0.02);
      circ(ctx, 0.24, -0.03, 0.09, '#6fd34a', INK);
      eyes(ctx, 0.26, -0.06, 0.04, 0, 0.045);
      legs(ctx, 2, 0.02, 0.14, 0.06, 0.12, t);
      line(ctx, 0.28, -0.1, 0.42, -0.26, INK, 0.02);
    },
    besouro(ctx, e, t) {
      legs(ctx, 3, -0.2, 0.15, 0.1, 0.12, t);
      ell(ctx, -0.04, 0.0, 0.3, 0.2, '#3a4f7a', INK);
      ctx.save(); ctx.beginPath(); ctx.ellipse(-0.04, 0, 0.3, 0.2, 0, 0, Math.PI * 2); ctx.clip();
      for (let i = 0; i < 5; i++) circ(ctx, -0.26 + i * 0.11, -0.05, 0.045, '#c9ced6', INK, 0.02);
      ctx.restore();
      line(ctx, -0.34, 0.04, 0.26, 0.04, INK, 0.03);
      ell(ctx, -0.12, -0.12, 0.1, 0.03, 'rgba(255,255,255,0.4)', false);
      circ(ctx, 0.27, 0.02, 0.1, '#2a3a5a', INK);
      eyes(ctx, 0.29, -0.01, 0.035, 0, 0.04, true);
      poly(ctx, [0.32, -0.06, 0.5, -0.2, 0.38, 0.0], '#c9ced6', INK, 0.02);
    },
    minhoca(ctx, e, t) {
      if (e && e.under) {
        ell(ctx, 0, 0.12, 0.28, 0.1, '#6b4a2a', INK);
        for (let i = 0; i < 3; i++) circ(ctx, -0.15 + i * 0.15, 0.06, 0.04, '#8b6a42', false);
        return;
      }
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) { const x = -0.34 + i * 0.075; ctx.lineTo(x, Math.sin(t * 8 + i) * 0.05); }
      ctx.lineWidth = 0.2; ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.stroke();
      ctx.lineWidth = 0.13; ctx.strokeStyle = '#f08aa0'; ctx.stroke();
      for (let i = 1; i < 8; i += 2) line(ctx, -0.34 + i * 0.075, -0.06 + Math.sin(t * 8 + i) * 0.05, -0.34 + i * 0.075, 0.06 + Math.sin(t * 8 + i) * 0.05, '#c75a78', 0.02);
      eyes(ctx, 0.26, -0.04, 0.035, 0, 0.04);
      ctx.beginPath(); ctx.arc(0.26, -0.13, 0.08, Math.PI, 0); ctx.lineWidth = 0.05; ctx.strokeStyle = '#e8445a'; ctx.stroke();
    },
    caramujo(ctx, e, t) {
      ctx.beginPath(); ctx.moveTo(-0.32, 0.14); ctx.lineTo(0.32, 0.14); ctx.quadraticCurveTo(0.36, -0.02, 0.22, -0.04); ctx.lineTo(-0.3, 0.04); ctx.closePath();
      path(ctx, '#b8a07a', INK);
      ctx.save(); ctx.translate(-0.06, -0.06); ctx.rotate(t * 0.5);
      ctx.beginPath();
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = i % 2 ? 0.17 : 0.21; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); path(ctx, '#8a96a6', INK, 0.035);
      circ(ctx, 0, 0, 0.08, '#5b7fa6', INK, 0.025);
      ctx.restore();
      line(ctx, 0.26, -0.04, 0.3, -0.22, INK, 0.03);
      circ(ctx, 0.3, -0.24, 0.045, '#fff', INK, 0.02); circ(ctx, 0.31, -0.24, 0.02, INK, false);
      // chave inglesa
      line(ctx, 0.12, 0.06, 0.24, -0.1, '#c9ced6', 0.04);
      circ(ctx, 0.25, -0.12, 0.035, false, '#c9ced6', 0.025);
      // cruz de cura
      ctx.fillStyle = '#7ee07a'; ctx.fillRect(-0.09, -0.1, 0.06, 0.02); ctx.fillRect(-0.07, -0.12, 0.02, 0.06);
    },
    rainha(ctx, e, t) {
      legs(ctx, 3, -0.15, 0.15, 0.14, 0.14, t);
      ell(ctx, -0.18, 0.02, 0.28, 0.2, '#f6dcae', INK);
      for (let i = 0; i < 3; i++) line(ctx, -0.32 + i * 0.12, -0.15, -0.3 + i * 0.12, 0.2, '#e0b878', 0.025);
      ell(ctx, 0.2, -0.04, 0.16, 0.15, '#e08a3a', INK);
      eyes(ctx, 0.22, -0.08, 0.045, 0, 0.055);
      poly(ctx, [0.1, -0.18, 0.14, -0.3, 0.19, -0.22, 0.24, -0.32, 0.28, -0.22, 0.33, -0.3, 0.32, -0.16], '#ffd23a', INK, 0.025);
      teeth(ctx, 0.25, 0.04, 0.045);
    },
    mariposa(ctx, e, t) {
      const f = Math.sin(t * 18) * 0.15;
      ell(ctx, -0.12, -0.12, 0.26, 0.16 + f * 0.5, '#b0a080', INK, 0.035, -0.5);
      ell(ctx, -0.1, -0.12, 0.12, 0.06, '#7c848f', INK, 0.02, -0.5);
      bolt(ctx, -0.2, -0.16, 0.035);
      ell(ctx, -0.02, 0.04, 0.22, 0.1, '#8a7a5a', INK);
      circ(ctx, 0.2, 0.0, 0.1, '#7a6a4a', INK);
      eyes(ctx, 0.22, -0.03, 0.04, 0, 0.05, true);
      line(ctx, 0.24, -0.08, 0.36, -0.24, INK, 0.025); line(ctx, 0.2, -0.09, 0.24, -0.26, INK, 0.025);
      ell(ctx, 0.0, -0.08, 0.2, 0.1 - f * 0.3, 'rgba(176,160,128,0.85)', INK, 0.03, -1.0);
    },
    tatu(ctx, e, t) {
      if (e && e.ballT > 0) {
        ctx.save(); ctx.rotate(t * 12);
        circ(ctx, 0, 0, 0.42, '#8a7a6a', INK, 0.06);
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, 0.42, i * 1.57, i * 1.57 + 0.9); ctx.lineWidth = 0.05; ctx.strokeStyle = '#6a5a4a'; ctx.stroke(); line(ctx, 0, 0, Math.cos(i * 1.57) * 0.42, Math.sin(i * 1.57) * 0.42, INK, 0.04); }
        bolt(ctx, 0, 0, 0.08);
        ctx.restore();
        return;
      }
      legs(ctx, 2, -0.3, 0.2, 0.2, 0.16, t, INK);
      ctx.beginPath(); ctx.moveTo(-0.5, 0.2); ctx.quadraticCurveTo(-0.5, -0.45, 0.05, -0.4); ctx.quadraticCurveTo(0.42, -0.36, 0.42, 0.2); ctx.closePath();
      path(ctx, '#9a8a78', INK, 0.06);
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-0.04, 0.3, 0.36 + i * 0.0, -Math.PI + 0.3 + i * 0.5, -Math.PI + 0.55 + i * 0.5); }
      for (let i = 0; i < 5; i++) line(ctx, -0.36 + i * 0.17, -0.3 + Math.abs(i - 2) * 0.04, -0.4 + i * 0.17, 0.18, INK, 0.035);
      bolt(ctx, -0.2, -0.05, 0.045); bolt(ctx, 0.12, -0.1, 0.045);
      ctx.beginPath(); ctx.moveTo(0.36, -0.12); ctx.quadraticCurveTo(0.66, -0.12, 0.66, 0.08); ctx.lineTo(0.38, 0.14); ctx.closePath(); path(ctx, '#c4b098', INK, 0.05);
      eyes(ctx, 0.48, -0.06, 0.06, 0, 0.07, true);
      teeth(ctx, 0.52, 0.08, 0.06);
      // calota na boca
      circ(ctx, 0.7, 0.1, 0.09, '#c9ced6', INK, 0.03);
    },
    ferrugem(ctx, e, t) {
      const f = Math.sin(t * 8) * 0.12;
      ell(ctx, -0.25, -0.35, 0.42, 0.24 + f, '#c0622a', INK, 0.06, -0.5);
      ell(ctx, -0.25, -0.35, 0.2, 0.1, '#e08a3a', INK, 0.03, -0.5);
      circ(ctx, -0.3, -0.4, 0.06, '#7a3e1d', false); circ(ctx, -0.1, -0.3, 0.05, '#7a3e1d', false);
      ell(ctx, -0.1, 0.06, 0.42, 0.2, '#a24e20', INK, 0.06);
      for (let i = 0; i < 4; i++) line(ctx, -0.4 + i * 0.16, -0.1, -0.4 + i * 0.16, 0.22, '#7a3e1d', 0.035);
      circ(ctx, 0.36, -0.02, 0.2, '#b85a24', INK, 0.06);
      eyes(ctx, 0.4, -0.06, 0.07, 0, 0.08, true);
      // batom!
      ell(ctx, 0.45, 0.1, 0.07, 0.035, '#e8445a', INK, 0.025);
      poly(ctx, [0.22, -0.18, 0.26, -0.42, 0.32, -0.26, 0.38, -0.46, 0.44, -0.26, 0.5, -0.42, 0.52, -0.16], '#ffd23a', INK, 0.035);
      circ(ctx, 0.38, -0.32, 0.035, '#e8445a', false);
      ell(ctx, -0.1, -0.22, 0.32, 0.18 - f, 'rgba(232,138,58,0.85)', INK, 0.05, -1.0);
    }
  };

  // ---------- chefões novos ----------
  function crown(ctx, x, y, w) {
    poly(ctx, [x - w, y, x - w, y - w * 1.1, x - w * 0.5, y - w * 0.5, x, y - w * 1.3, x + w * 0.5, y - w * 0.5, x + w, y - w * 1.1, x + w, y], '#ffd23a', INK, 0.03);
    circ(ctx, x, y - w * 0.5, w * 0.18, '#e8445a', false);
  }
  BUGS.lagarta = function (ctx, e, t) {
    for (let i = 5; i >= 0; i--) {
      const x = -0.5 + i * 0.17, y = Math.sin(t * 6 + i * 0.9) * 0.05;
      circ(ctx, x, y, 0.15, i % 2 ? '#7ac943' : '#5aa82e', INK, 0.04);
      circ(ctx, x - 0.04, y + 0.06, 0.035, '#ffcd38', false);
      line(ctx, x, y + 0.13, x - 0.03, y + 0.22, INK, 0.03);
    }
    circ(ctx, 0.42, -0.04, 0.2, '#8ad653', INK, 0.05);
    eyes(ctx, 0.46, -0.1, 0.06, 0, 0.07, true);
    teeth(ctx, 0.44, 0.06, 0.05);
    // pistão na boca (comeu um motor)
    rrect(ctx, 0.56, 0.02, 0.14, 0.08, 0.02, '#9aa4b0', INK, 0.025);
    line(ctx, 0.36, -0.22, 0.3, -0.36, INK, 0.03); line(ctx, 0.48, -0.22, 0.52, -0.36, INK, 0.03);
    circ(ctx, 0.3, -0.37, 0.03, '#ffcd38', false); circ(ctx, 0.52, -0.37, 0.03, '#ffcd38', false);
  };
  BUGS.escorpiao = function (ctx, e, t) {
    for (let i = 0; i < 3; i++) { const k = Math.sin(t * 14 + i) * 0.04; line(ctx, -0.2 + i * 0.18, 0.08, -0.28 + i * 0.18 + k, 0.28, INK, 0.04); line(ctx, -0.2 + i * 0.18, 0.08, -0.12 + i * 0.18 - k, 0.28, INK, 0.04); }
    ell(ctx, 0, 0.02, 0.34, 0.16, '#c0622a', INK, 0.05);
    for (let i = 0; i < 4; i++) line(ctx, -0.24 + i * 0.16, -0.12, -0.24 + i * 0.16, 0.16, '#8e4018', 0.03);
    // cauda com ferrão elétrico
    ctx.beginPath(); ctx.moveTo(-0.3, -0.02); ctx.quadraticCurveTo(-0.62, -0.2, -0.46, -0.48); ctx.quadraticCurveTo(-0.3, -0.62, -0.12, -0.5);
    ctx.lineWidth = 0.14; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 0.08; ctx.strokeStyle = '#d8743a'; ctx.stroke();
    poly(ctx, [-0.14, -0.56, 0.0, -0.46, -0.14, -0.42], '#fff36a', INK, 0.03);
    if (Math.sin(t * 20) > 0) line(ctx, 0.0, -0.46, 0.12, -0.52, '#fff36a', 0.03);
    // pinças (alicates!)
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(0.36, s * 0.1);
      line(ctx, 0, 0, 0.16, s * 0.08, '#9aa4b0', 0.07);
      const o = 0.06 + Math.abs(Math.sin(t * 5)) * 0.05;
      line(ctx, 0.16, s * 0.08, 0.32, s * 0.08 - o, '#9aa4b0', 0.05); line(ctx, 0.16, s * 0.08, 0.32, s * 0.08 + o, '#9aa4b0', 0.05);
      ctx.restore();
    }
    circ(ctx, 0.3, -0.02, 0.12, '#a84e20', INK, 0.04);
    eyes(ctx, 0.32, -0.06, 0.05, 0, 0.06, true);
  };
  BUGS.morcego = function (ctx, e, t) {
    const f = Math.sin(t * 10);
    for (const s of [-1, 1]) {
      ctx.save(); ctx.scale(1, 1); ctx.translate(0, -0.05);
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(s * 0.25, -0.3 - f * 0.15); ctx.lineTo(s * 0.62, -0.12 - f * 0.25);
      ctx.quadraticCurveTo(s * 0.5, 0.0, s * 0.42, 0.12); ctx.quadraticCurveTo(s * 0.3, 0.02, s * 0.2, 0.14); ctx.quadraticCurveTo(s * 0.12, 0.04, 0, 0.1); ctx.closePath();
      path(ctx, '#6a5a7a', INK, 0.04);
      line(ctx, s * 0.25, -0.3 - f * 0.15, s * 0.42, 0.12, '#4a3a5a', 0.02);
      ctx.restore();
    }
    ell(ctx, 0, 0.02, 0.16, 0.2, '#7a6a8a', INK, 0.04);
    bolt(ctx, -0.06, 0.1, 0.035); circ(ctx, 0.06, 0.06, 0.04, '#c0622a', false);
    poly(ctx, [-0.12, -0.12, -0.08, -0.3, -0.02, -0.14], '#7a6a8a', INK, 0.03); poly(ctx, [0.12, -0.12, 0.08, -0.3, 0.02, -0.14], '#7a6a8a', INK, 0.03);
    eyes(ctx, 0, -0.06, 0.05, 0, 0.06, true);
    poly(ctx, [-0.05, 0.06, -0.02, 0.12, 0.0, 0.06], '#fff', INK, 0.015); poly(ctx, [0.0, 0.06, 0.03, 0.12, 0.05, 0.06], '#fff', INK, 0.015);
  };
  BUGS.besourao = function (ctx, e, t) {
    BUGS.besouro(ctx, e, t);
    ctx.save(); ctx.beginPath(); ctx.ellipse(-0.04, 0, 0.3, 0.2, 0, 0, Math.PI * 2); ctx.clip();
    for (let i = 0; i < 3; i++) circ(ctx, -0.2 + i * 0.15, 0.06, 0.05, '#ffd23a', INK, 0.02);
    ctx.restore();
    crown(ctx, 0.27, -0.1, 0.07);
    if (e && e.shieldT > 0) { ctx.globalAlpha = 0.5 + Math.sin(t * 20) * 0.2; circ(ctx, 0, 0, 0.5, 'rgba(190,232,255,0.35)', '#bde8ff', 0.04); ctx.globalAlpha = 1; }
  };
  BUGS.cupinzilla = function (ctx, e, t) {
    BUGS.cupim(ctx, e, t);
    // espinhos de lata nas costas
    for (let i = 0; i < 4; i++) poly(ctx, [-0.3 + i * 0.1, -0.08, -0.26 + i * 0.1, -0.24, -0.22 + i * 0.1, -0.08], '#9aa4b0', INK, 0.02);
    crown(ctx, 0.12, -0.15, 0.08);
    // raio laranja saindo da boca (é um monstro de filme!)
    if (Math.sin(t * 2) > 0.6) { ctx.globalAlpha = 0.7; line(ctx, 0.3, 0.06, 0.6, 0.1, '#ff8a3a', 0.06); ctx.globalAlpha = 1; }
  };
  BUGS.reirato = function (ctx, e, t) {
    // capa
    poly(ctx, [-0.05, -0.12, -0.42, 0.2, 0.1, 0.18], '#c0322a', INK, 0.035);
    BUGS.rato(ctx, e, t);
    crown(ctx, 0.18, -0.13, 0.07);
    line(ctx, 0.0, 0.1, 0.06, -0.24, '#ffd23a', 0.03); circ(ctx, 0.06, -0.26, 0.04, '#e8445a', INK, 0.02);
  };

  function enemy(ctx, e, id, t) {
    (BUGS[id] || BUGS.cupim)(ctx, e, t);
  }

  // ---------------------------------------------------------------------------
  // CENÁRIO
  // ---------------------------------------------------------------------------
  const PROPS = {
    pneus(ctx, s) {
      for (let i = 0; i < 3; i++) { const y = 0.22 - i * 0.16; ell(ctx, (s % 3 - 1) * 0.02 * i, y, 0.32, 0.12, '#2b2b33', INK); ell(ctx, (s % 3 - 1) * 0.02 * i, y - 0.02, 0.14, 0.05, '#15151a', false); }
    },
    lata(ctx, s) {
      const cols = ['#e8445a', '#3aa848', '#ffcd38', '#4a6cf0'];
      const P = [[-0.2, 0.18], [0.0, 0.2], [0.2, 0.18], [-0.1, -0.02], [0.1, -0.02], [0.0, -0.22]];
      P.forEach((p, i) => { rrect(ctx, p[0] - 0.1, p[1] - 0.1, 0.2, 0.2, 0.03, '#c9ced6', INK, 0.035); rrect(ctx, p[0] - 0.1, p[1] - 0.04, 0.2, 0.08, 0, cols[(i + s) % 4], false); });
    },
    geladeira(ctx, s) {
      rrect(ctx, -0.24, -0.42, 0.48, 0.74, 0.07, '#e6ecef', INK);
      line(ctx, -0.24, -0.14, 0.24, -0.14, INK, 0.03);
      line(ctx, 0.16, -0.34, 0.16, -0.22, INK, 0.04); line(ctx, 0.16, -0.06, 0.16, 0.12, INK, 0.04);
      circ(ctx, -0.1, 0.12, 0.05, '#c0622a', false); circ(ctx, 0.04, 0.2, 0.035, '#c0622a', false);
      rrect(ctx, -0.16, -0.36, 0.14, 0.1, 0.01, '#ffcd38', INK, 0.02);
    },
    fogao(ctx, s) {
      rrect(ctx, -0.3, -0.2, 0.6, 0.5, 0.04, '#f0f0f0', INK);
      rrect(ctx, -0.24, -0.04, 0.48, 0.28, 0.03, '#3a3f4a', INK, 0.03);
      for (let i = 0; i < 4; i++) circ(ctx, -0.21 + i * 0.14, -0.12, 0.035, '#2b2b33', false);
      rrect(ctx, -0.3, -0.34, 0.6, 0.14, 0.03, '#d0d0d0', INK);
      circ(ctx, 0.12, 0.12, 0.06, '#c0622a', false);
    },
    sofa(ctx, s) {
      rrect(ctx, -0.4, -0.2, 0.8, 0.3, 0.1, '#7a3e8a', INK);
      rrect(ctx, -0.42, 0.0, 0.84, 0.28, 0.08, '#8e4ea0', INK);
      rrect(ctx, -0.46, -0.06, 0.14, 0.34, 0.06, '#6a2e7a', INK); rrect(ctx, 0.32, -0.06, 0.14, 0.34, 0.06, '#6a2e7a', INK);
      ctx.beginPath(); ctx.moveTo(-0.1, 0.04); ctx.lineTo(0.0, 0.14); ctx.lineTo(0.1, 0.04); ctx.lineWidth = 0.03; ctx.strokeStyle = INK; ctx.stroke();
      // mola saindo
      ctx.beginPath(); for (let i = 0; i < 6; i++) ctx.lineTo(0.0 + (i % 2 ? 0.05 : -0.05), 0.06 - i * 0.05); ctx.lineWidth = 0.025; ctx.strokeStyle = '#c9ced6'; ctx.stroke();
    },
    maquina(ctx, s) {
      rrect(ctx, -0.3, -0.36, 0.6, 0.66, 0.06, '#f4f4f4', INK);
      rrect(ctx, -0.3, -0.36, 0.6, 0.14, 0.04, '#dadada', INK);
      circ(ctx, 0.0, 0.04, 0.2, '#9aa4b0', INK);
      circ(ctx, 0.0, 0.04, 0.14, '#6aa8d8', INK, 0.03);
      circ(ctx, 0.17, -0.29, 0.03, '#e8445a', false);
      ell(ctx, -0.05, 0.0, 0.05, 0.03, 'rgba(255,255,255,0.7)', false);
    },
    barril(ctx, s) {
      rrect(ctx, -0.22, -0.32, 0.44, 0.62, 0.06, '#d8433a', INK);
      line(ctx, -0.22, -0.12, 0.22, -0.12, INK, 0.03); line(ctx, -0.22, 0.1, 0.22, 0.1, INK, 0.03);
      ell(ctx, 0, -0.32, 0.22, 0.06, '#b02a24', INK);
      // símbolo de perigo
      poly(ctx, [0, -0.08, 0.09, 0.07, -0.09, 0.07], '#ffcd38', INK, 0.02);
      text(ctx, '!', 0, 0.06, 0.12, INK);
      ell(ctx, 0.12, 0.3, 0.16, 0.05, 'rgba(20,20,30,0.6)', false);
    },
    tv(ctx, s) {
      rrect(ctx, -0.3, -0.3, 0.6, 0.48, 0.06, '#8b5e34', INK);
      rrect(ctx, -0.24, -0.24, 0.38, 0.36, 0.08, '#3a4a4a', INK, 0.03);
      ctx.globalAlpha = 0.4; for (let i = 0; i < 4; i++) line(ctx, -0.2, -0.18 + i * 0.08, 0.1, -0.18 + i * 0.08, '#c9e8e8', 0.02); ctx.globalAlpha = 1;
      circ(ctx, 0.22, -0.14, 0.03, '#2b2b33', false); circ(ctx, 0.22, -0.04, 0.03, '#2b2b33', false);
      line(ctx, -0.05, -0.3, -0.18, -0.48, INK, 0.025); line(ctx, 0.05, -0.3, 0.18, -0.46, INK, 0.025);
      line(ctx, -0.2, 0.18, -0.24, 0.3, INK, 0.035); line(ctx, 0.2, 0.18, 0.24, 0.3, INK, 0.035);
    },
    carro(ctx, s) {
      // carcaça de Fusca
      ctx.beginPath(); ctx.moveTo(-0.46, 0.16); ctx.quadraticCurveTo(-0.46, -0.1, -0.24, -0.12); ctx.quadraticCurveTo(-0.12, -0.38, 0.12, -0.36);
      ctx.quadraticCurveTo(0.34, -0.32, 0.38, -0.1); ctx.quadraticCurveTo(0.48, -0.06, 0.46, 0.16); ctx.closePath();
      path(ctx, '#5fa8b8', INK);
      ctx.beginPath(); ctx.moveTo(-0.14, -0.14); ctx.quadraticCurveTo(-0.06, -0.3, 0.1, -0.29); ctx.lineTo(0.12, -0.14); ctx.closePath(); path(ctx, '#bde8ff', INK, 0.03);
      ctx.beginPath(); ctx.moveTo(0.16, -0.14); ctx.lineTo(0.16, -0.29); ctx.quadraticCurveTo(0.28, -0.26, 0.3, -0.14); ctx.closePath(); path(ctx, '#bde8ff', INK, 0.03);
      circ(ctx, -0.26, 0.04, 0.05, '#c0622a', false); circ(ctx, 0.3, -0.02, 0.06, '#c0622a', false);
      circ(ctx, -0.28, 0.18, 0.1, '#2b2b33', INK); circ(ctx, 0.28, 0.18, 0.1, '#2b2b33', INK);
      circ(ctx, 0.42, 0.0, 0.04, '#fff9c4', INK, 0.02);
    },
    privada(ctx, s) {
      rrect(ctx, -0.16, -0.38, 0.32, 0.22, 0.04, '#fafafa', INK);
      ell(ctx, 0, 0.0, 0.26, 0.16, '#fafafa', INK);
      ell(ctx, 0, -0.02, 0.17, 0.09, '#bde8ff', INK, 0.025);
      poly(ctx, [-0.12, 0.12, 0.12, 0.12, 0.08, 0.3, -0.08, 0.3], '#f0f0f0', INK);
      circ(ctx, 0.1, -0.32, 0.03, '#c9ced6', INK, 0.02);
    },
    bicicleta(ctx, s) {
      circ(ctx, -0.24, 0.1, 0.17, false, INK, 0.04); circ(ctx, 0.24, 0.12, 0.15, false, INK, 0.04);
      ell(ctx, 0.24, 0.12, 0.15, 0.1, false, '#9aa4b0', 0.02);
      poly(ctx, [-0.24, 0.1, -0.02, 0.1, 0.12, -0.12, -0.12, -0.12], false, '#e8445a', 0.05);
      line(ctx, 0.12, -0.12, 0.22, 0.12, '#e8445a', 0.05);
      line(ctx, -0.12, -0.12, -0.16, -0.22, INK, 0.04); line(ctx, -0.22, -0.24, -0.08, -0.22, INK, 0.05);
      line(ctx, 0.12, -0.12, 0.16, -0.28, INK, 0.04); line(ctx, 0.08, -0.3, 0.26, -0.24, INK, 0.04);
    },
    caixa(ctx, s) {
      poly(ctx, [-0.32, -0.12, 0.32, -0.12, 0.26, 0.3, -0.26, 0.3], '#4a8ac0', INK);
      ell(ctx, 0, -0.12, 0.32, 0.12, '#5ea0d4', INK);
      ell(ctx, 0, -0.2, 0.24, 0.08, '#6eb2e4', INK, 0.03);
      line(ctx, -0.29, 0.06, 0.29, 0.06, INK, 0.025);
      text(ctx, '1000L', 0, 0.22, 0.1, '#fff');
    }
  };
  function prop(ctx, kind, seed) {
    ctx.save();
    ell(ctx, 0, 0.32, 0.38, 0.1, 'rgba(0,0,0,0.22)', false);
    const tilt = ((seed || 0) % 7 - 3) * 0.03;
    ctx.rotate(tilt);
    (PROPS[kind] || PROPS.lata)(ctx, seed || 0);
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // BARRACO DO VOVÔ (a base)
  // ---------------------------------------------------------------------------
  function base(ctx, t, hurt, livesK) {
    ctx.save();
    if (hurt > 0) ctx.translate(Math.sin(t * 60) * 0.05 * hurt, 0);
    ell(ctx, 0, 0.42, 0.62, 0.14, 'rgba(0,0,0,0.3)', false);
    // paredes de chapa
    poly(ctx, [-0.5, -0.12, 0.5, -0.12, 0.48, 0.42, -0.48, 0.42], '#b8783a', INK, 0.05);
    for (let i = 0; i < 6; i++) line(ctx, -0.42 + i * 0.17, -0.1, -0.42 + i * 0.17, 0.4, '#8e5a26', 0.025);
    rrect(ctx, -0.2, 0.04, 0.16, 0.12, 0.01, '#4a8ac0', INK, 0.03);
    rrect(ctx, 0.1, 0.06, 0.24, 0.36, 0.02, '#6a3e1a', INK, 0.035);
    circ(ctx, 0.15, 0.25, 0.02, '#ffd23a', false);
    // telhado ondulado
    ctx.beginPath(); ctx.moveTo(-0.62, -0.08);
    for (let i = 0; i <= 12; i++) ctx.lineTo(-0.62 + i * 0.104, -0.42 + (i % 2) * 0.05 + i * 0.012);
    ctx.lineTo(0.62, -0.06); ctx.closePath(); path(ctx, '#9aa4b0', INK, 0.05);
    circ(ctx, -0.3, -0.28, 0.06, '#c0622a', false); circ(ctx, 0.3, -0.22, 0.05, '#c0622a', false);
    // pneu no telhado (clássico!)
    ell(ctx, 0.2, -0.42, 0.14, 0.06, '#2b2b33', INK, 0.03);
    // chaminé de lata
    rrect(ctx, -0.42, -0.66, 0.1, 0.24, 0.02, '#7c848f', INK, 0.03);
    for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; ctx.globalAlpha = 0.5 * (1 - k); circ(ctx, -0.37 + k * 0.15, -0.72 - k * 0.4, 0.05 + k * 0.08, '#ddd', false); }
    ctx.globalAlpha = 1;
    // placa
    ctx.save(); ctx.rotate(-0.06);
    rrect(ctx, -0.5, -0.02, 0.56, 0.17, 0.03, '#fff3c4', INK, 0.03);
    text(ctx, 'LAR DOCE', -0.22, 0.06, 0.08, '#c0322a'); text(ctx, 'SUCATA', -0.22, 0.13, 0.08, '#c0322a');
    ctx.restore();
    // cachorro vigia
    const k = livesK === undefined ? 1 : livesK;
    ctx.save(); ctx.translate(-0.3, 0.38);
    ell(ctx, 0, 0, 0.12, 0.07, '#d8a060', INK, 0.03);
    circ(ctx, 0.1, -0.06, 0.07, '#d8a060', INK, 0.03);
    ell(ctx, 0.06, -0.1, 0.03, 0.05, '#8b5e34', INK, 0.02);
    if (k > 0.3) { circ(ctx, 0.12, -0.08, 0.015, INK, false); } else { line(ctx, 0.1, -0.08, 0.14, -0.08, INK, 0.015); }
    line(ctx, -0.12, -0.02, -0.18, -0.08 + Math.sin(t * 15) * 0.03 * k, INK, 0.025);
    ctx.restore();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // CHÃO, CAMINHO E BURACO DE ONDE SAEM OS BICHOS
  // ---------------------------------------------------------------------------
  function ground(ctx, c, r, seed, pal) {
    const rnd = CD.rng(seed + c * 31 + r * 977);
    ctx.fillStyle = (c + r) % 2 ? (pal ? pal[0] : '#b88a5a') : (pal ? pal[1] : '#b38455');
    ctx.fillRect(-0.5, -0.5, 1, 1);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = rnd() < 0.5 ? '#a87a4a' : '#c89a68'; ctx.beginPath(); ctx.arc(rnd() - 0.5, rnd() - 0.5, 0.02 + rnd() * 0.04, 0, Math.PI * 2); ctx.fill(); }
    if (rnd() < 0.12) { ell(ctx, rnd() * 0.4 - 0.2, rnd() * 0.4 - 0.2, 0.18, 0.1, 'rgba(40,30,30,0.35)', false); }
    if (rnd() < 0.15) { bolt(ctx, rnd() * 0.6 - 0.3, rnd() * 0.6 - 0.3, 0.035); }
    if (rnd() < 0.15) { ctx.strokeStyle = '#6a9a3a'; ctx.lineWidth = 0.03; const x = rnd() * 0.6 - 0.3, y = rnd() * 0.6 - 0.3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 0.04, y - 0.1); ctx.moveTo(x, y); ctx.lineTo(x + 0.05, y - 0.09); ctx.stroke(); }
  }
  function pathTile(ctx, c, r, seed, n, pal) {
    ctx.fillStyle = pal ? pal[2] : '#7a6a5a';
    ctx.fillRect(-0.5, -0.5, 1, 1);
    const rnd = CD.rng(seed + c * 13 + r * 71);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = rnd() < 0.5 ? '#6e5e4e' : '#8a7a6a'; ctx.fillRect(rnd() - 0.5, rnd() - 0.5, 0.06, 0.04); }
    // marcas de pneu
    ctx.strokeStyle = 'rgba(50,40,35,0.35)'; ctx.lineWidth = 0.05; ctx.setLineDash([0.06, 0.06]);
    ctx.beginPath();
    if (n.l || n.r) { ctx.moveTo(n.l ? -0.5 : 0, -0.2); ctx.lineTo(n.r ? 0.5 : 0, -0.2); ctx.moveTo(n.l ? -0.5 : 0, 0.2); ctx.lineTo(n.r ? 0.5 : 0, 0.2); }
    if (n.u || n.d) { ctx.moveTo(-0.2, n.u ? -0.5 : 0); ctx.lineTo(-0.2, n.d ? 0.5 : 0); ctx.moveTo(0.2, n.u ? -0.5 : 0); ctx.lineTo(0.2, n.d ? 0.5 : 0); }
    ctx.stroke(); ctx.setLineDash([]);
    // bordas onde o vizinho não é caminho
    ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 0.06;
    ctx.beginPath();
    if (!n.u) { ctx.moveTo(-0.5, -0.47); ctx.lineTo(0.5, -0.47); }
    if (!n.d) { ctx.moveTo(-0.5, 0.47); ctx.lineTo(0.5, 0.47); }
    if (!n.l) { ctx.moveTo(-0.47, -0.5); ctx.lineTo(-0.47, 0.5); }
    if (!n.r) { ctx.moveTo(0.47, -0.5); ctx.lineTo(0.47, 0.5); }
    ctx.stroke();
  }
  function hole(ctx, t) {
    ell(ctx, 0, 0, 0.42, 0.3, '#1a120c', INK, 0.06);
    ell(ctx, 0, 0.04, 0.3, 0.2, '#0a0604', false);
    // olhinhos brilhando no escuro
    const b = (t % 4) < 0.15;
    if (!b) { circ(ctx, -0.12, 0.02, 0.04, '#ffe36a', false); circ(ctx, 0.0, 0.02, 0.04, '#ffe36a', false); circ(ctx, 0.14, 0.06, 0.03, '#ff8a3a', false); circ(ctx, 0.22, 0.06, 0.03, '#ff8a3a', false); }
  }


  // ---------------------------------------------------------------------------
  // VOVÔ ZÉ SUCATA (o dono do ferro-velho)
  // ---------------------------------------------------------------------------
  function vovo(ctx, t, mood) {
    // corpo (macacão)
    rrect(ctx, -0.42, 0.28, 0.84, 0.5, 0.2, '#3a6ab0', INK, 0.05);
    rrect(ctx, -0.16, 0.34, 0.32, 0.2, 0.04, '#4a7ac0', INK, 0.03);
    // cabeça
    circ(ctx, 0, -0.02, 0.36, '#f0c090', INK, 0.05);
    ell(ctx, -0.36, 0.0, 0.07, 0.1, '#f0c090', INK, 0.035); ell(ctx, 0.36, 0.0, 0.07, 0.1, '#f0c090', INK, 0.035);
    // boné sujo de graxa
    ctx.beginPath(); ctx.arc(0, -0.12, 0.34, Math.PI, 0); ctx.closePath(); path(ctx, '#e8445a', INK, 0.05);
    poly(ctx, [0.1, -0.14, 0.52, -0.1, 0.5, -0.04, 0.1, -0.06], '#c0322a', INK, 0.04);
    circ(ctx, -0.12, -0.28, 0.05, '#2b2b33', false);
    // óculos
    circ(ctx, -0.13, 0.0, 0.1, 'rgba(255,255,255,0.6)', INK, 0.035); circ(ctx, 0.13, 0.0, 0.1, 'rgba(255,255,255,0.6)', INK, 0.035);
    line(ctx, -0.03, 0.0, 0.03, 0.0, INK, 0.03);
    const blink = (t % 3.5) < 0.12;
    if (blink) { line(ctx, -0.18, 0.0, -0.08, 0.0, INK, 0.03); line(ctx, 0.08, 0.0, 0.18, 0.0, INK, 0.03); }
    else { circ(ctx, -0.12, 0.01, 0.035, INK, false); circ(ctx, 0.14, 0.01, 0.035, INK, false); }
    // sobrancelhas
    line(ctx, -0.22, -0.14, -0.06, mood === 'bravo' ? -0.1 : -0.15, '#eee', 0.05); line(ctx, 0.06, mood === 'bravo' ? -0.1 : -0.15, 0.22, -0.14, '#eee', 0.05);
    // nariz e bigodão
    ell(ctx, 0.02, 0.1, 0.07, 0.06, '#e09a70', INK, 0.03);
    const m = Math.sin(t * 10) * 0.015;
    ctx.beginPath(); ctx.moveTo(-0.2, 0.2 + m); ctx.quadraticCurveTo(-0.1, 0.1, 0.0, 0.16); ctx.quadraticCurveTo(0.1, 0.1, 0.2, 0.2 + m);
    ctx.quadraticCurveTo(0.1, 0.26, 0.0, 0.2); ctx.quadraticCurveTo(-0.1, 0.26, -0.2, 0.2 + m); path(ctx, '#f4f4f4', INK, 0.03);
    // chave inglesa no bolso
    line(ctx, 0.26, 0.6, 0.36, 0.36, '#c9ced6', 0.06); circ(ctx, 0.37, 0.33, 0.05, false, '#c9ced6', 0.04);
  }

  CD.Art = { INK, text, vovo, circ, ell, rrect, poly, line, bolt, eyes, star, shade, weapon, enemy, prop, base, ground, pathTile, hole, PROPS: PROPS };
})(typeof window !== 'undefined' ? window : globalThis);
