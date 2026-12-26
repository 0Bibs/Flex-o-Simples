/* ---------------------------------------------------------------------------
   Flexão Simples — resumos das duas abas (RV12)

   Leitura de cima para baixo, na ordem da decisão:
     1. a seção, com o estado resistente alinhado à mesma altura
     2. adotado > calculado > mínimo, na mesma escala
     3. esforços, D/C e FS
     4. verificações, com demanda, capacidade e item da norma
     5. dados
   A mesma função gera a tela, a cópia, o PNG/SVG e a prévia; na folha,
   1000 unidades = 165 mm. Só apresentação: os valores vêm inteiros dos
   motores e a formatação não volta para o cálculo.
   --------------------------------------------------------------------------- */
(function (root) {
  'use strict';
  var FS = root.FS = root.FS || {}, G = FS.Prancheta, C = G.C;
  var fmt = G.fmt, cota = G.cota, fin = G.fin, R2 = G.R2, largura = G.largura;
  var M = 14, V = 10;                                       /* margem e vão entre quadros */

  /* ------------------------------------------------ índices */
  function indices(d, c, situacao) {
    if (!Number.isFinite(d) || !Number.isFinite(c) || d < 0 || c < 0 || situacao === 'INCONCLUSIVO' || situacao === 'PENDENTE') return { dc: null, fs: null };
    return { dc: c > 0 ? d / c : d > 0 ? Infinity : null, fs: d > 0 ? c / d : null };
  }
  function avaliarFlexao(r, op) {
    if (r.modo === 'AS_MRD') return { resultado: r, dc: null, fs: null, verificacoes: [], situacao: 'CAPACIDADE', governante: 'Sem demanda independente' };
    var q = r;
    if (r.modo === 'MSD_AS') q = FS.VerificacaoFlexao.verificar(Object.assign(FS.Armadura.entradaDe(r, op), { usarArmaduraMinima: true }));
    var a = indices(q.MsdTfm, q.MRdTfm, q.atendimentoFlexao);
    return { resultado: q, dc: a.dc, fs: a.fs, verificacoes: q.verificacoes || [], situacao: q.atendimentoSecao || 'INCONCLUSIVO', governante: q.criterioGovernante || 'Indisponível' };
  }

  /* ------------------------------------------------ unidades */
  function uM(op) { return op.unidade || 'kgfm'; }
  function rotM(op) { return FS.EntradaFlexao.rotulo(uM(op)); }
  function momento(v, op) { return FS.EntradaFlexao.doMotor(v, uM(op)); }
  function casasF(op) { return uM(op) === 'kgfm' ? 0 : 2; }
  function kF(op) { return uM(op) === 'kgfm' ? 100 : uM(op) === 'tfm' ? .1 : 1; }            /* kN -> unidade de força */
  function rotF(op) { return uM(op) === 'kgfm' ? 'kgf' : uM(op) === 'tfm' ? 'tf' : 'kN'; }
  function kC(op) { return op.unidade === 'kgf' ? 1000 : op.unidade === 'kn' ? 10 : 1; }     /* tf -> unidade do cortante */
  function rotC(op, mom) { return (op.unidade === 'kgf' ? 'kgf' : op.unidade === 'kn' ? 'kN' : 'tf') + (mom ? '·m' : ''); }
  function limpaAviso(t) { return FS.EntradaFlexao.decimais(String(t).replace(/<[^>]*>/g, ''), fmt).replace(/cm2/g, 'cm²'); }
  function pct(v) { return (v >= 0 ? '+' : '−') + fmt(Math.abs(v) * 100, 0) + ' %'; }

  /* ------------------------------------------------ peças comuns */
  function largFolha(op) { var L = Math.round(op.larguraTela || 0); return L > 1000 ? L : 1000; }

  function cabecalho(a, op, modo, sit) {
    var ls = largura(sit, 19, 1) + 28;
    var y = a.para(M, 27, 'ELEMENTO — ' + (String(op.elemento || '').trim() || 'não informado'), a.W - 2 * M - ls - 20, 22, { b: 1 });
    a.t(M, y - 5, modo + ' · NBR 6118:' + (op.norma || '2023') + ' · Flexão Simples 1.2.0 / RV12', 15.5, { cor: C.mudo });
    a.selo(a.W - M, 10, sit); y += 5;
    a.l(M, y, a.W - M, y, { w: 2 }); return y + V;
  }

  /* Faixa de esforços: cada célula tem nome, valor, unidade e, se houver, barra. */
  function faixa(a, y, nome, cel, px, pw) {
    var x = px || M, w = pw || a.W - 2 * M, h = 58, fv = w < 700 ? 20 : 23, wn = nome ? 104 : 0, tot = cel.reduce(function (s, c) { return s + (c.peso || 1); }, 0), cx = x + wn;
    a.ret(x, y, w, h, { fill: '#fff' });
    if (nome) { a.ret(x, y, wn, h, { fill: C.calc }); a.t(x + wn / 2, y + 26, nome[0], 16.5, { b: 1, a: 'middle' }); a.t(x + wn / 2, y + 44, nome[1], 14, { a: 'middle', cor: C.mudo }); }
    cel.forEach(function (c, i) {
      var cw = (w - wn) * (c.peso || 1) / tot;
      if (i || nome) a.l(cx, y, cx, y + h, { cor: i ? C.fio : C.tinta });
      a.t(cx + 10, y + 19, c.nome, 15); if (c.nota && largura(c.nome, 15) + largura(c.nota, 13.5) + 26 < cw) a.t(cx + cw - 10, y + 19, c.nota, 13.5, { cor: C.mudo, a: 'end' });
      a.t(cx + 10, y + 47, c.valor, fv, { b: 1, cor: c.cor });
      if (c.un) a.t(cx + 15 + largura(c.valor, fv, 1), y + 47, c.un, 14.5, { cor: C.mudo });
      if (fin(c.uso)) { var bx = cx + 20 + largura(c.valor, fv, 1), bw = Math.min(150, cx + cw - 12 - bx); if (bw > 24) a.uso(bx, y + 35, bw, 11, c.uso, c.cor || C.tinta); }
      cx += cw;
    });
    return y + h + V;
  }

  /* ------------------------------------------------ adotado > calculado > mínimo
     Uma linha por área, na mesma escala e sempre em ordem decrescente: a
     posição do adotado já diz se ele basta. A linha traço-ponto é o necessário. */
  function escada(a, x, y, w, g, folga) {
    var it = g.itens, val = it.filter(function (i) { return fin(i.valor); }), mx = Math.max.apply(null, val.map(function (i) { return i.valor; }).concat(g.nec || 0));
    var hL = (g.baixa ? 41 : 52) + Math.min(12, Math.max(0, (folga || 0) / it.length)), X = function (v) { return x + (mx > 0 ? w * .94 * v / mx : 0); }, falta = !!g.falha || fin(g.nec) && fin(g.adotado) && g.adotado < g.nec * (1 - 1e-10);
    a.ret(x - 10, y, w + 20, 28, { fill: C.calc, semFio: 1 }); a.l(x - 10, y + 28, x + w + 10, y + 28, { cor: C.fio });
    var expr = it.map(function (i, k) { return (k ? ' ' + (g.operadores[k - 1] || '·') + ' ' : '') + i.rotulo; }).join('');
    a.t(x + w / 2, y + 19.5, expr, 18, { b: 1, a: 'middle' });
    var y0 = y + 32, yb = y0 + it.length * hL;
    it.forEach(function (i, k) {
      var yl = y0 + k * hL, by = yl + (g.baixa ? 23 : 27), bh = g.baixa ? 12 : 15, ad = i.id === 'adotado', c = ad && falta ? C.nao : C.tinta;
      var pre = k ? (g.operadores[k - 1] || '·') + ' ' : '', xs = x + (k ? largura(pre, 17, 1) : 0);
      if (k) a.t(x, yl + 18, pre, 17, { b: 1 });
      a.t(xs, yl + 18, i.rotulo, 17, { b: ad, cor: c });
      if (i.nota) a.t(xs + largura(i.rotulo, 17, ad) + 9, yl + 18, i.nota, 14.5, { cor: ad ? c : C.mudo, b: ad });
      if (fin(i.valor)) {
        var t = fmt(i.valor), wu = largura(g.unidade, 13.5) + 5;
        a.t(x + w - wu, yl + 18, t, ad ? 21 : 18, { b: 1, a: 'end', cor: c }); a.t(x + w, yl + 18, g.unidade, 13.5, { a: 'end', cor: C.mudo });
        if (ad) { var wt = largura(t, 21, 1); a.l(x + w - wu - wt, yl + 21.5, x + w - wu, yl + 21.5, { cor: c }); a.l(x + w - wu - wt, yl + 24, x + w - wu, yl + 24, { cor: c }); }
        a.ret(x, by, Math.max(X(i.valor) - x, i.valor > 0 ? 1.5 : 0), bh, { fill: ad ? c : i.id === 'calc' ? '#9A9A9A' : 'url(#hacf)', cor: c });
      } else { a.t(x + w, yl + 18, 'não informada', 16, { a: 'end', b: 1, cor: C.aviso }); a.ret(x, by, w * .94, bh, { cor: C.aviso, dash: '5 4' }); }
    });
    yb += 5;
    if (fin(g.nec) && g.nec > 0) {
      var xn = X(g.nec); it.forEach(function (i, k) { var by = y0 + k * hL + (g.baixa ? 23 : 27); a.l(xn, by - 1, xn, by + (g.baixa ? 12 : 15) + 5, { cor: C.nao, w: 1.6 }); });
      a.path('M' + R2(xn) + ' ' + R2(yb) + ' l-5 8 h10 Z', { fill: C.nao, semFio: 1 });
      var tn = g.rotNec + ' = ' + fmt(g.nec) + ' ' + g.unidade, wn = largura(tn, 15.5, 1); a.t(Math.max(x, Math.min(xn - wn / 2, x + w - wn)), yb + 23, tn, 15.5, { b: 1, cor: C.nao }); yb += 30;
    } else yb += 8;
    (g.linhas || []).forEach(function (s) { a.t(x, yb + 13, s[0], 15, { cor: s[2] }); a.t(x + w, yb + 13, s[1], 15, { a: 'end', b: 1, cor: s[2] }); yb += 20; });
    return yb;
  }
  /* altura que o quadro da escada precisa, para casar com o desenho ao lado */
  function altEscada(g) { return 32 + g.itens.length * (g.baixa ? 41 : 52) + 5 + (fin(g.nec) && g.nec > 0 ? 30 : 8) + (g.linhas || []).length * 20; }

  /* ------------------------------------------------ verificações */
  function tabela(a, y, titulo, linhas) {
    var x = M, w = a.W - 2 * M, hl = 24.5, h = 54 + linhas.length * hl + 4, E = a.W - 1000;
    var cS = x + w - 168, wB = Math.min(170, 90 + E * .16), cB = cS - 16 - wB, cF = cB - 62, cD = cF - 6, cap = cB - 104, dem = cap - 122 - E * .08, cC = x + 184 + E * .12;
    var fs = E > 200; if (fs) { cap -= 58; dem -= 58; }
    a.quadro(x, y, w, h, titulo, 'D/C = demanda/capacidade');
    [['Critério', x + 10], ['Condição', cC], ['Demanda', dem, 1], ['Capacidade', cap, 1], ['D/C', fs ? cB - 68 : cB - 12, 1]].concat(fs ? [['FS', cB - 12, 1]] : [], [['Utilização', cB], ['Situação', cS], ['Item', x + w - 10, 1]]).forEach(function (c) { a.t(c[1], y + 45, c[0], 14, { cor: C.mudo, a: c[2] ? 'end' : '' }); });
    a.l(x + 10, y + 51, x + w - 10, y + 51, { w: 1 });
    linhas.forEach(function (v, i) {
      var yl = y + 69 + i * hl, c = G.cor(v.sit);
      if (i) a.l(x + 10, yl - 17, x + w - 10, yl - 17, { cor: C.fio, w: .8 });
      a.t(x + 10, yl, v.nome, 16); a.t(cC, yl, v.cond, 15, { cor: C.mudo });
      [[dem, v.dem], [cap, v.cap]].forEach(function (z) { var wu = v.un ? largura(v.un, 13) + 4 : 0; if (v.un) a.t(z[0], yl, v.un, 13, { a: 'end', cor: C.mudo }); a.t(z[0] - wu, yl, z[1], 16, { a: 'end' }); });
      a.t(fs ? cB - 68 : cB - 12, yl, fmt(v.dc), 16, { a: 'end', b: 1 }); if (fs) a.t(cB - 12, yl, fmt(v.fs), 16, { a: 'end' });
      a.uso(cB, yl - 10, wB, 9, fin(v.dc) ? v.dc : v.dc === Infinity ? 1 : 0, c);
      a.ret(cS - 4, yl - 14.5, largura(v.sit, 15.5, 1) + 8, 19, { fill: G.fundo(v.sit), semFio: 1 }); a.t(cS, yl, v.sit, 15.5, { b: 1, cor: c });
      a.t(x + w - 10, yl, v.item || '—', 14, { a: 'end', cor: C.mudo });
    });
    return y + h + V;
  }

  /* ------------------------------------------------ dados: "símbolo = valor", em fluxo */
  function dados(a, y, linhas) {
    var x = M, w = a.W - 2 * M, wn = 104, f = 15.5, y0 = y, m = [];
    linhas.forEach(function (l) {
      var cx = x + wn + 10, yl = y + 17, ini = y; m.push(['n', l[0], yl]);
      l[1].forEach(function (p) {
        var t = p[0] + (p[1] === undefined ? '' : ' = ' + p[1]), wt = largura(t, f);
        if (cx + wt > x + w - 8 && cx > x + wn + 10) { cx = x + wn + 10; yl += 20; }
        m.push(['v', t, yl, cx]); cx += wt + 20;
      });
      y = yl + 7; m.push(['l', ini]);
    });
    a.ret(x, y0, w, y - y0, { fill: '#fff' }); a.ret(x, y0, wn, y - y0, { fill: C.calc });
    m.forEach(function (k) { if (k[0] === 'n') a.t(x + 10, k[2], k[1], 14.5, { b: 1 }); else if (k[0] === 'v') a.t(k[3], k[2], k[1], f); else if (k[1] > y0) a.l(x, k[1], x + w, k[1], { cor: C.fio }); });
    return y + V;
  }
  function conclusao(a, y, sit, txt, nota) {
    a.ret(M, y, a.W - 2 * M, 30, { fill: G.fundo(sit), cor: G.cor(sit), w: 1.4 });
    a.t(M + 10, y + 20.5, txt, 16.5, { b: 1, cor: G.cor(sit) }); a.t(a.W - M - 10, y + 20.5, nota, 14, { a: 'end', cor: C.mudo });
    return y + 30 + M;
  }

  /* ------------------------------------------------ flexão: seção, deformações e tensões
     As três vistas dividem a mesma altura h: topo comprimido, linha neutra e
     nível de As saem alinhados. Largura da seção e forças são esquemáticas. */
  function distribuicao(op, As) {
    if (!(As > 0)) return 'sem armadura';
    var s = op.sugerido ? op.falha ? ' (referência)' : ' (sugestão)' : '';
    return op.modoAs === 'barras' && op.nBarras > 0 ? op.nBarras + ' Ø ' + cota(op.diamBarras) + s : op.modoAs === 'esp' && op.espacamento > 0 ? 'Ø ' + cota(op.diamEsp) + ' c/ ' + cota(op.espacamento) + s : 'área equivalente';
  }
  function distribuicaoL(op, Asl) {
    return Asl > 0 ? op.modoAs !== 'area' && op.nBarrasL > 0 ? op.nBarrasL + ' Ø ' + cota(op.diamBarrasL) + (op.sugeridoL ? op.falha ? ' (referência)' : ' (sugestão)' : '') : 'área equivalente' : '—';
  }
  /* centro de Rcc: metade do bloco; na seção T com bloco na alma, média da mesa e da alma */
  function centroCompressao(q) {
    if (!q.secaoT || q.y <= q.hf) return q.y / 2;
    var m = (q.bf - q.bw) * q.hf, n = q.bw * q.y; return (m * q.hf / 2 + n * q.y / 2) / (m + n);
  }

  function figuraFlexao(a, q, op, x, y, w, H) {
    var T = !!q.secaoT, topo = y + (T ? 54 : 40), s = H / q.h, Y = function (v) { return topo + v * s; };
    var E = Math.max(0, w - 590), wS = Math.min(150 + E * .35, 260), B = T ? q.bf : q.bw, kx = Math.max(62, Math.min(wS, B * s)) / B, sw = B * kx, ww = Math.max(26, q.bw * kx);
    var ox = x + 46 + (wS - sw) / 2, cx = ox + sw / 2, xe = ox + sw, off = (sw - ww) / 2, hf = T ? Math.min(q.hf, q.h) * s : 0, pe = topo + H;
    var vivo = q.x > 0 && fin(q.x);
    var forma = T ? function (p) { return p <= hf ? 'M' + R2(ox) + ' ' + R2(topo) + ' h' + R2(sw) + ' v' + R2(p) + ' h' + R2(-sw) + ' Z' : 'M' + R2(ox) + ' ' + R2(topo) + ' h' + R2(sw) + ' v' + R2(hf) + ' h' + R2(-off) + ' v' + R2(p - hf) + ' h' + R2(-ww) + ' v' + R2(hf - p) + ' h' + R2(-off) + ' Z'; } :
      function (p) { return 'M' + R2(ox) + ' ' + R2(topo) + ' h' + R2(sw) + ' v' + R2(p) + ' h' + R2(-sw) + ' Z'; };
    /* colunas das outras duas vistas */
    var xD = x + 46 + wS + 70, wD = 108 + E * .22, xT = xD + wD + 40, xF = x + w - 12, yd = Y(q.d), yl = Y(q.dl);
    a.path(forma(H), { fill: '#fff', semFio: 1 });
    if (vivo) a.path(forma(Math.min(q.y * s, H)), { fill: 'url(#hach)', semFio: 1 });
    /* armadura: barras adotadas; área equivalente vira traço contínuo */
    function camada(yy, n, diam, c) {
      var i0 = cx - ww / 2 + Math.max(9, Math.min(q.dl * kx, ww * .3)), i1 = 2 * cx - i0;
      if (n > 0) {
        /* o que não cabe lado a lado no desenho vai para outra camada, centrada no nível d */
        n = Math.min(n, 60); var rr = Math.max(2.6, Math.min(6, diam / 20 * s)), pc = Math.max(2, Math.floor((i1 - i0) / (2 * rr + 2.5)) + 1), nc = Math.ceil(n / pc), por = Math.ceil(n / nc);
        for (var i = 0; i < n; i++) { var k = Math.floor(i / por), nk = Math.min(por, n - k * por), j = i - k * por; a.ponto(nk === 1 ? cx : i0 + (i1 - i0) * j / (nk - 1), yy + (nc - 1) * (rr + 1.2) - k * (2 * rr + 2.4), rr, { fill: c }); }
        return por > 2 ? i0 + (i1 - i0) * Math.floor((por - 1) / 2) / (por - 1) : i0;
      }
      a.l(i0, yy, i1, yy, { w: 5, cor: c }); return cx;
    }
    var nB = op.modoAs === 'barras' ? op.nBarras : op.modoAs === 'esp' && op.espacamento > 0 ? Math.round(q.bw / op.espacamento) : 0;
    var px = q.As > 0 ? camada(yd, nB, op.modoAs === 'barras' ? op.diamBarras : op.diamEsp, C.tinta) : null;
    var pl = q.Asl > 0 ? camada(yl, op.modoAs === 'area' ? 0 : op.nBarrasL, op.diamBarrasL, C.n2) : null;
    a.path(forma(H), { w: 2.6, junta: 1 });
    var livre = [vivo ? Math.max(Y(q.x), topo + hf) : topo + hf, yd], my = Math.max(livre[0] + 20, Math.min(yd - 34, (livre[0] + yd) / 2 + 10));
    if (px !== null && yd - livre[0] > 44) a.chamada(cx, my, 'N1', px, yd - 5);
    if (pl !== null) a.chamada(ox - 2 + sw, yl - 27 < y + 32 ? yl + 34 : yl - 27, 'N2', Math.min(pl + 14, cx + ww / 2 - 10), yl, C.n2);
    /* cotas da seção */
    a.cotaV(ox - 20, topo, pe, 'h = ' + cota(q.h), ox); a.cotaH(cx - ww / 2, cx + ww / 2, pe + 18, 'bw = ' + cota(q.bw), pe);
    a.cotaV(xe + 22, topo, yd, 'd = ' + cota(q.d), xe); a.cotaV(xe + 22, yd, pe, 'd′ = ' + cota(q.dl), cx + ww / 2);
    if (T) { a.cotaH(ox, xe, topo - 14, 'bf = ' + cota(q.bf), topo); a.t(ox + 8, topo + hf + 18, 'hf = ' + cota(q.hf), 14, { halo: 1 }); }
    if (!vivo) { a.t(xD, topo + H / 2, 'As = 0: não há estado resistente.', 16, { cor: C.nao, b: 1 }); a.vista(x + 14, pe + 54, 'SEÇÃO TRANSVERSAL', distribuicao(op, q.As)); return; }
    var yn = Y(Math.min(q.x, q.h)), ySec = Y(Math.min(q.y, q.h));
    /* deformações */
    var ea = q.epsC, eb = -q.epsS, mi = Math.min(0, eb), ma = Math.max(0, ea, eb), ke = wD * .86 / Math.max(ma - mi, .01), ax = xD - mi * ke;
    a.path('M' + R2(ax) + ' ' + R2(topo) + ' H' + R2(ax + ea * ke) + ' L' + R2(ax) + ' ' + R2(yn) + ' Z', { fill: 'url(#hach)' });
    if (q.epsS > 0) a.path('M' + R2(ax) + ' ' + R2(yd) + ' H' + R2(ax + eb * ke) + ' L' + R2(ax) + ' ' + R2(yn) + ' Z', { fill: C.calc });
    a.l(ax, topo - 5, ax, yd + 3, { w: 1.2 }); a.l(ax + ea * ke, topo, ax + eb * ke, yd, { w: 2.2 });
    a.t(ax + Math.max(ea * ke, 0) + 2, topo - 9, 'εc = ' + fmt(q.epsC) + ' ‰', 15, { a: 'end' }); a.t(ax, yd + 19, 'εs = ' + fmt(q.epsS) + ' ‰', 15, { a: 'middle' });
    /* tensões e resultantes */
    var bl = 42 + E * .05, yc = Y(centroCompressao(q)), sf = xT + bl + 62 + E * .08, xz = xF - 12, Rst = q.Rcc + q.Rsc, kf = kF(op), uf = rotF(op), cf = casasF(op);
    a.l(xT, topo - 5, xT, pe, { w: 1.2 }); a.ret(xT, topo, bl, ySec - topo, { fill: 'url(#hach)', w: 1.2 });
    a.t(xT, topo - 9, (q.etaC < 1 ? 'αc·ηc' : 'αc') + '·fcd = ' + fmt(q.alphaC * q.etaC * q.fcd * 10) + ' MPa', 15);
    var baixo = q.Rsc > 0;
    if (Math.abs(q.Rsc) > 1e-6) { if (q.Rsc > 0) a.seta(sf, yl, xT + 3, yl, { cor: C.n2 }); else a.seta(xT, yl, sf, yl, { cor: C.n2 }); if (q.Rsc > 0) a.t(xT + bl + 8, yl - 6, 'Rsc = ' + fmt(Math.abs(q.Rsc) * kf, cf) + ' ' + uf, 15, { cor: C.n2, halo: 1 }); }
    a.seta(sf, yc, xT + bl + 3, yc); a.t(xT + bl + 8, Math.max(yc + 18, topo + 17), 'Rcc = ' + fmt(q.Rcc * kf, cf) + ' ' + uf, 15, { halo: 1 });
    a.seta(xT, yd, sf, yd); a.t(xT + 8, yd - 8, 'Rst = ' + fmt(Rst * kf, cf) + ' ' + uf, 15, { halo: 1 });
    a.cotaV(xz, yc, yd, 'z = ' + cota(q.d - centroCompressao(q)), sf + 4, -1);
    /* linha neutra, comum às três vistas */
    if (q.x < q.h) { a.l(ox - 8, yn, xT + bl + 6, yn, { dash: '14 3 3 3', w: 1.1 }); a.t(xe + 40, yn - 4, 'LN', 14.5, { b: 1, halo: 1 }); }
    if (yn - topo >= largura('x = ' + cota(q.x), 15) + 22) a.cotaV(xT - 16, topo, yn, 'x = ' + cota(q.x));
    else { a.l(xT - 16, topo - 5, xT - 16, yn + 8, { w: .9 }); a.risco(xT - 16, topo); a.risco(xT - 16, yn); a.caixa(xT - 6 - (largura('x = ' + cota(q.x), 15) + 10) / 2, yn + 18, 'x = ' + cota(q.x)); }
    /* títulos das vistas */
    var yv = pe + 54;
    a.vista(x + 14, yv, 'SEÇÃO TRANSVERSAL', ['N1 ' + distribuicao(op, q.As)].concat(q.Asl > 0 ? ['N2 ' + distribuicaoL(op, q.Asl)] : ['cotas em cm · s/ escala']));
    a.vista(xD - 6, yv, 'DEFORMAÇÕES', ['x = ' + fmt(q.x) + ' cm', 'βx = x/d = ' + fmt(q.betaX)]);
    a.vista(xT, yv, 'TENSÕES E FORÇAS', ['y = ' + cota(q.lambda) + '·x = ' + fmt(q.y) + ' cm', 'MRd = Rcc·z' + (Math.abs(q.Rsc) > 1e-6 ? ' + Rsc·(d − d′)' : '')]);
  }

  /* régua dos domínios: βx de 0 a 1, com o ponto da seção */
  function reguaDominios(a, q, x, y, w) {
    var x0 = x + 82, x1 = x + w - 14, L = x1 - x0, X = function (b) { return x0 + L * Math.max(0, Math.min(b, 1)); }, h = 17;
    var b23 = q.epsCu / (q.epsCu + 10), b34 = q.epsCu / (q.epsCu + q.epsYd), lim = q.betaXLim, bom = q.betaX <= lim + 1e-9;
    a.l(x, y - 21, x + w, y - 21, { cor: C.fio });
    a.t(x + 12, y + 13, 'DOMÍNIO', 14.5, { b: 1 });
    if (lim < 1) a.ret(X(lim), y, x1 - X(lim), h, { fill: 'url(#hacf)', semFio: 1 });
    [[0, b23, '2'], [b23, b34, '3'], [b34, 1, '4']].forEach(function (d) { var at = q.dominio === d[2], xm = (X(d[0]) + X(d[0] < lim && lim < d[1] ? (lim - d[0] > d[1] - lim ? lim : lim + d[1] - d[0]) : d[1])) / 2; if (at) a.ret(X(d[0]), y, X(d[1]) - X(d[0]), h, { fill: C.tinta, semFio: 1 }); else if (d[1] > lim) a.ponto(xm, y + h / 2, 7.5, { fill: '#fff' }); a.t(xm, y + 13.5, d[2], 15, { b: 1, a: 'middle', cor: at ? '#FFFFFF' : C.tinta }); });
    a.ret(x0, y, L, h); [b23, b34].forEach(function (b) { a.l(X(b), y - 3, X(b), y + h + 3); });
    if (fin(lim) && lim < 1) a.l(X(lim), y - 5, X(lim), y + h + 4, { cor: C.nao, w: 2 });
    a.t(x0, y + h + 16, '0', 14, { a: 'middle' }); a.t(X(b23), y + h + 16, fmt(b23), 14, { a: 'middle' }); a.t(X(b34), y + h + 16, fmt(b34), 14, { a: 'middle' }); a.t(x1, y + h + 16, '1', 14, { a: 'middle' });
    if (fin(lim) && lim < 1) a.t(X(lim), y + h + 16, 'βx,lim = ' + fmt(lim), 14, { a: 'middle', b: 1, cor: C.nao });
    var xp = X(q.betaX), t = 'βx = ' + fmt(q.betaX) + (q.betaX > 1 ? ' (domínio ' + q.dominio + ')' : ''), wt = largura(t, 14.5, 1);
    a.path('M' + R2(xp) + ' ' + R2(y + 1) + ' l-5 -8 h10 Z', { fill: bom ? C.tinta : C.nao, semFio: 1 }); a.t(Math.min(xp + 9, x1 - wt), y - 6.5, t, 14.5, { b: 1, cor: bom ? C.tinta : C.nao });
  }

  function grupoFlexao(r, q, op) {
    var ar = FS.Armadura.areas(r, q, op), cap = r.modo === 'AS_MRD', nota = { adotado: distribuicao(op, q.As), min: ar.laje ? 'laje: ' + ar.laje.governa.rotulo : ar.minGoverna === 'MdMin' ? 'para Md,mín' : 'taxa ρmín·Ac' };
    if (!cap) nota.calc = 'MSd = ' + fmt(momento(q.MsdTfm, op)) + ' ' + rotM(op);
    ar.itens.forEach(function (i) { i.nota = nota[i.id]; });
    var L = [];
    if (ar.falha) L.push(['As,calc', 'sem solução nesta seção', C.nao]);
    else if (!cap) {
      L.push(['Governa', ar.governa === 'min' ? 'armadura mínima' : ar.governa === 'nulo' ? 'momento nulo' : 'cálculo']);
      if (ar.nec > 0) { var df = q.As - ar.nec, falta = df < -1e-10 * ar.nec; L.push([falta ? 'Falta aço' : 'Folga sobre As,nec', fmt(Math.abs(df)) + ' cm² (' + pct(df / ar.nec) + ')', falta ? C.nao : undefined]); }
    }
    L.push(['As,máx = 4 % Ac', fmt(q.asMax) + ' cm²']);
    if (op.modoAs === 'barras' && op.nBarras > 1 && q.As > 0) {
      var lv = FS.Armadura.espacoLivre(q.bw, q.dl, op.nBarras, op.diamBarras), lm = FS.Armadura.livreMinimo(op.diamBarras);
      L.push(['Espaço livre, uma camada', lv > 0 ? fmt(lv) + (lv < lm ? ' < ' : ' ≥ ') + fmt(lm) + ' cm' : 'não cabe', lv < lm ? C.aviso : undefined]);
    }
    if (q.Asl > 0 || ar.asl.calc > 0) L.push(['As′ · N2 ' + distribuicaoL(op, q.Asl), fmt(q.Asl) + (ar.asl.calc === null ? '' : (q.Asl >= ar.asl.calc * (1 - 1e-10) ? ' ≥ ' : ' < ') + fmt(ar.asl.calc) + ' calc') + ' cm²', C.n2]);
    ar.linhas = L; ar.rotNec = 'As,nec'; return ar;
  }

  var ITEM_FLEXAO = { flexao: ['Flexão', 'MSd ≤ MRd', '17.2.2'], minima: ['Armadura mínima', 'As,mín ≤ As', '17.3.5.2.1'], maxima: ['Armadura máxima', 'As + As′ ≤ As,máx', '17.3.5.2.4'], ductilidade: ['Ductilidade', 'βx ≤ βx,lim', '14.6.4.3'] };

  function flexao(r, op) {
    if (!r) throw new Error('Corrija as entradas antes de exportar.');
    op = op || {};
    var W = largFolha(op), a = G.nova(W), ev = avaliarFlexao(r, op), q = ev.resultado, cap = r.modo === 'AS_MRD', sit = cap ? 'CAPACIDADE' : ev.situacao, un = rotM(op);
    var y = cabecalho(a, op, cap ? 'Flexão · capacidade da armadura' : 'Flexão · armadura calculada e verificação da adotada', sit);
    /* 1 e 2: o desenho e a comparação das áreas */
    var g = grupoFlexao(r, q, op), wA = Math.min(520, 372 + (W - 1000) * .3), wF = W - 2 * M - V - wA, tT = q.secaoT ? 14 : 0;
    var H = 148, hA = Math.max(27 + 40 + tT + H + 54 + 42 + 72, 27 + altEscada(g) + 8); H = hA - (27 + 40 + tT + 54 + 42 + 72);
    a.quadro(M, y, wF, hA, 'SEÇÃO NO ESTADO-LIMITE ÚLTIMO', 'com As,adotado' + (cap ? '' : ' · MRd = ' + fmt(momento(q.MRdTfm, op)) + ' ' + un));
    figuraFlexao(a, q, op, M, y + 27, wF, H); if (q.x > 0) reguaDominios(a, q, M, y + hA - 38, wF);
    var xA = M + wF + V; a.quadro(xA, y, wA, hA, 'ARMADURA TRACIONADA', g.itens.length > 2 ? 'adotado × calculado × mínimo' : 'adotado × mínimo'); escada(a, xA + 10, y + 27, wA - 20, g, hA - 35 - altEscada(g));
    y += hA + V;
    /* 3: esforços */
    var vf = ev.verificacoes.filter(function (v) { return v.id === 'flexao'; })[0], cF = vf && ev.dc !== null ? G.cor(vf.situacao) : undefined;
    y = faixa(a, y, ['FLEXÃO', un], cap ? [{ nome: 'MRd', nota: 'capacidade', valor: fmt(momento(q.MRdTfm, op)) }, { nome: 'Sem demanda independente', valor: '—', nota: 'D/C e FS não se aplicam', peso: 3 }] :
      [{ nome: 'MSk', valor: fmt(momento(q.MskTfm, op)) }, { nome: 'MSd', nota: 'γf = ' + fmt(q.gammaF), valor: fmt(momento(q.MsdTfm, op)) }, { nome: 'MRd', valor: fmt(momento(q.MRdTfm, op)) },
        { nome: 'D/C = MSd/MRd', valor: fmt(ev.dc), cor: cF, uso: ev.dc === Infinity ? 1 : ev.dc, peso: 1.35 }, { nome: 'FS = MRd/MSd', valor: fmt(ev.fs), cor: cF, peso: .85 }]);
    /* 4: verificações */
    if (!cap) y = tabela(a, y, 'VERIFICAÇÕES DA SEÇÃO', ev.verificacoes.map(function (v) {
      var n = ITEM_FLEXAO[v.id] || [v.titulo, v.criterio], k = v.unidade === 'momento' ? function (z) { return fmt(momento(z, op)); } : function (z) { return fmt(z); };
      return { nome: n[0], cond: n[1], item: v.id === 'minima' && q.laje ? '19.3.3.2' : n[2], dem: k(v.demanda), cap: k(v.capacidade), un: v.unidade === 'momento' ? un : v.unidade, dc: v.razao, fs: indices(v.demanda, v.capacidade, v.situacao).fs, sit: v.situacao };
    }));
    /* 5: dados */
    y = dados(a, y, [
      ['MATERIAIS', [['fck', fmt(q.fck, 0) + ' MPa'], ['fyk', fmt(q.fyk, 0) + ' MPa (tipo ' + q.tipoAco + ')'], ['γc', fmt(q.gammaC)], ['γs', fmt(q.gammaS)], ['γf', fmt(q.gammaF)], ['λ', fmt(q.lambda)], [q.etaC < 1 ? 'αc·ηc' : 'αc', fmt(q.alphaC * q.etaC)], ['fyd', fmt(q.fyd * 10) + ' MPa']]],
      ['SEÇÃO', (q.secaoT ? [['Seção T'], ['bf', cota(q.bf)], ['hf', cota(q.hf)]] : [[q.laje ? 'Laje, faixa' : 'Retangular']]).concat([['bw', cota(q.bw)], ['h', cota(q.h)], ['d', cota(q.d)], ['d′', cota(q.dl) + ' cm'], ['Ac', fmt(q.Ac, 0) + ' cm²'], ['ρmín', fmt(q.rhoMin * 100) + ' %'], ['Md,mín', fmt(momento(q.MdMinTfm, op)) + ' ' + un]])]].concat(q.laje ? [['LAJE', dadosLaje(q)]] : []));
    y = avisos(a, y, (r.avisos || []).concat(q === r ? [] : q.avisos || []).filter(function (t) { return !/Armadura m[ií]nima governa/.test(t); }));
    return a.fim(conclusao(a, y, sit, cap ? 'Conclusão: sem demanda independente.' : 'Conclusão: ' + ev.situacao + ' aos critérios indicados · Governa: ' + String(ev.governante).toLowerCase() + '.', '10 N = 1 kgf · h = d + d′ · topo comprimido'), 'Resumo da flexão');
  }
  /* critério da Tabela 19.1 que produziu As,mín */
  function dadosLaje(q) {
    var l = q.laje;
    return l.tipo === 'secundaria' ? [[l.nome], ['As,mín', 'máx(' + l.parcelas.map(function (p) { return p.rotulo; }).join(' ; ') + ')'], ['As,princ', fmt(l.asPrincipal) + ' cm²/m']] :
      [[l.nome], ['ρs,mín', l.governa.rotulo + (l.fator === 1 ? '' : ' = ' + fmt(l.rhoS * 100) + ' %')], ['Tabela 19.1']];
  }
  function avisos(a, y, lista) {
    lista.filter(function (t, i, v) { return v.indexOf(t) === i; }).forEach(function (t) { y = a.para(M, y + 9, limpaAviso(t), a.W - 2 * M, 15.5, { cor: C.aviso, b: 1 }) - 9; });
    return lista.length ? y + 4 : y;
  }

  /* ------------------------------------------------ cortante e torção: seção e vista lateral */
  function figuraCis(a, r, op, x, y, w, H) {
    var tor = !!r.torcao, cor = !!r.cortante, topo = y + 42, s = H / r.h, E = Math.max(0, w - 590), wS = Math.min(180 + E * .35, 280), sw = Math.max(62, Math.min(wS, r.bw * s)), kx = sw / r.bw;
    var ox = x + 46 + (wS - sw) / 2, xe = ox + sw, pe = topo + H, cx = ox + sw / 2, cy = topo + H / 2;
    a.ret(ox, topo, sw, H, { fill: '#fff', semFio: 1 });
    if (tor && r.torcao.he > 0) { var hx = Math.min(r.torcao.he * kx, sw / 2.3), hy = Math.min(r.torcao.he * s, H / 2.3); a.path('M' + R2(ox) + ' ' + R2(topo) + ' h' + R2(sw) + ' v' + R2(H) + ' h' + R2(-sw) + ' Z M' + R2(ox + hx) + ' ' + R2(topo + hy) + ' v' + R2(H - 2 * hy) + ' h' + R2(sw - 2 * hx) + ' v' + R2(2 * hy - H) + ' Z', { fill: C.calc, semFio: 1 }); a.ret(ox + hx / 2, topo + hy / 2, sw - hx, H - hy, { dash: '7 4', cor: C.cinza }); }
    /* estribo e barras de canto, em posição esquemática */
    var ix = Math.max(8, Math.min(r.c1 * kx, sw * .2)), iy = Math.max(8, Math.min(r.c1 * s, H * .2)), n = Math.min(r.nRamos || 2, 20), e0 = ox + ix, e1 = xe - ix, t0 = topo + iy, t1 = pe - iy;
    a.path('M' + R2(e0 + 4) + ' ' + R2(t0) + ' H' + R2(e1 - 4) + ' q4 0 4 4 V' + R2(t1 - 4) + ' q0 4 -4 4 H' + R2(e0 + 4) + ' q-4 0 -4 -4 V' + R2(t0 + 4) + ' q0 -4 4 -4 Z', { w: 2 });
    for (var i = 1; i < n - 1; i++) a.l(e0 + (e1 - e0) * i / (n - 1), t0, e0 + (e1 - e0) * i / (n - 1), t1, { w: 2 });
    var c2 = tor ? C.n2 : C.cinza; [[e0 + 6, t0 + 6], [e1 - 6, t0 + 6], [e0 + 6, t1 - 6], [e1 - 6, t1 - 6]].concat(tor ? [[e0 + 6, cy], [e1 - 6, cy]] : []).forEach(function (p) { a.ponto(p[0], p[1], 4, { fill: c2 }); });
    a.ret(ox, topo, sw, H, { w: 2.6 });
    if (cor) { a.seta(cx, topo - 34, cx, topo - 3, { w: 2.2 }); a.t(cx + 8, topo - 18, 'VSd', 15.5, { b: 1 }); }
    if (tor) { var rr = Math.max(12, Math.min(22, sw * .16)); a.path('M' + R2(cx + rr) + ' ' + R2(cy) + ' A' + R2(rr) + ' ' + R2(rr) + ' 0 1 0 ' + R2(cx) + ' ' + R2(cy + rr), { w: 2 }); a.path('M' + R2(cx + 9) + ' ' + R2(cy + rr) + ' l-10 -4 v8 Z', { fill: C.tinta, semFio: 1 }); a.t(cx, cy + 5, 'TSd', 13.5, { b: 1, a: 'middle' }); }
    a.cotaV(ox - 20, topo, pe, 'h = ' + cota(r.h), ox); a.cotaH(ox, xe, pe + 18, 'bw = ' + cota(r.bw), pe); a.cotaV(xe + 22, topo, Y(r.d), 'd = ' + cota(r.d), xe);
    function Y(v) { return topo + v * s; }
    /* vista lateral: estribos na escala da altura, bielas inclinadas de θ */
    var x0 = x + 46 + wS + 84, x1 = x + w - 26, L = x1 - x0, th = r.theta * Math.PI / 180, al = r.alpha * Math.PI / 180, ps = Math.max(5, Math.min(r.sAdotado * s, L / 2.2)), inc = (t1 - t0) / Math.tan(al);
    a.ret(x0, topo, L, H, { fill: '#fff', semFio: 1 });
    var pb = (t1 - t0) / Math.tan(th); for (var k = -Math.ceil(pb / 52); k < L / 52; k++) { var b0 = x0 + k * 52, b1 = b0 + pb, c0 = Math.max(x0, b0), c1 = Math.min(x1, b1); if (c1 > c0) a.l(c0, t1 - (c0 - b0) * Math.tan(th), c1, t1 - (c1 - b0) * Math.tan(th), { cor: C.cinza, dash: '9 4' }); }
    var est = []; for (var z = x0 + Math.min(14, ps / 2); z + inc <= x1 - 4; z += ps) { est.push(z); a.l(z + inc, t0, z, t1, { w: ps < 9 ? 1.2 : 2 }); }
    a.l(x0, t0, x1, t0, { w: 2.4, cor: c2 }); a.l(x0, t1, x1, t1, { w: 2.4, cor: c2 }); a.l(x0, topo, x1, topo, { w: 2.6 }); a.l(x0, pe, x1, pe, { w: 2.6 });
    [x0, x1].forEach(function (xx) { a.path('M' + R2(xx) + ' ' + R2(topo - 8) + ' V' + R2(cy - 9) + ' l-6 5 l12 8 l-6 5 V' + R2(pe + 8), { w: .9 }); });
    var j = Math.max(0, Math.floor(est.length / 2) - 1); if (est.length > 1) a.cotaH(est[j], est[j + 1], pe + 18, 's = ' + cota(r.sAdotado), pe);
    a.ret(x0 + 12, t1 - 25, largura('θ = ' + cota(r.theta) + '°', 14.5) + 10, 18, { fill: '#fff', w: .8 }); a.t(x0 + 17, t1 - 11, 'θ = ' + cota(r.theta) + '°', 14.5);
    /* chamadas */
    var yq = topo - 20, pN = est.length ? est[Math.min(est.length - 1, Math.floor(est.length * .75))] : x1 - 20;
    a.chamada(Math.min(pN + inc + 26, x1 - 14), yq, 'N1', pN + inc * .9, t0 + 6); if (tor) a.chamada(x0 + 26, yq, 'N2', x0 + 40, t0, C.n2);
    var yv = pe + 54, st = cor && fin(r.stRamos) ? ['ramos a st = ' + fmt(r.stRamos) + ' cm · st,máx = ' + fmt(r.stMax)] : [];
    a.vista(x + 14, yv, 'SEÇÃO TRANSVERSAL', ['N1 estribo Ø ' + cota(r.diamEstribo) + ' · ' + r.nRamos + ' ramos'].concat(tor ? ['N2 Asl no perímetro · tracejado: seção vazada'] : st));
    a.vista(x0 - 6, yv, 'VISTA LATERAL', ['N1 Ø ' + cota(r.diamEstribo) + ' c/ ' + cota(r.sAdotado) + (r.operacao === 'dimensionar' ? ' (sugestão)' : '') + ' · s,máx = ' + fmt(r.sMax) + ' cm', 'modelo ' + r.modelo + ' · bielas tracejadas a θ']);
  }

  function gruposCis(r) {
    var v = r.cortante, t = r.torcao, n = r.nRamos, so = v && !t, un = 'cm²/m', out = [], pre = so ? 'Asw' : t && !v ? 'A90' : 'Aramo', k = so ? n : 1;
    var calc = (v ? v.aswCalcM / n : 0) + (t ? t.a90M : 0), min = (v ? v.aswMinM / n : 0) + (t ? t.a90MinM : 0);
    var o = FS.EntradaFlexao.ordenar([{ id: 'adotado', rotulo: pre + ',adotado', valor: r.disponivelPorRamoM * k, prioridade: 0 }, { id: 'calc', rotulo: pre + ',calc', valor: calc * k, prioridade: 1 }, { id: 'min', rotulo: pre + ',mín', valor: min * k, prioridade: 2 }]);
    var nota = { adotado: 'Ø ' + cota(r.diamEstribo) + ' c/ ' + cota(r.sAdotado) + (r.operacao === 'dimensionar' ? ' (sugestão)' : ''), calc: so ? 'para VSd' : t && !v ? 'para TSd' : 'para VSd + TSd', min: 'taxa mínima' };
    o.itens.forEach(function (i) { i.nota = nota[i.id]; });
    var ad = r.disponivelPorRamoM * k, nec = r.demandaPorRamoM * k, f = ad - nec, falta = f < -1e-10 * nec;
    out.push({ titulo: 'ARMADURA TRANSVERSAL', sub: so ? n + ' ramos somados' : t && !v ? 'um ramo' : 'Aramo = Asw/' + n + ' + A90', itens: o.itens, operadores: o.operadores, unidade: un, nec: nec, adotado: ad, rotNec: pre + ',nec', baixa: !!t,
      linhas: [[falta ? 'Falta aço' : 'Folga', fmt(Math.abs(f)) + ' ' + un + (nec > 0 ? ' (' + pct(f / nec) + ')' : ''), falta ? C.nao : undefined], ['s,exato pelo aço · s,máx', fmt(r.sExato) + ' · ' + fmt(r.sMax) + ' cm']].concat(v && t ? [['Aramo,nec', 'maior parcela de V + maior de T']] : []) });
    if (t) {
      var A = [{ id: 'adotado', rotulo: 'Asl,adotado', valor: r.aslAdotada, prioridade: 0 }, { id: 'calc', rotulo: 'Asl,calc', valor: t.asl * t.ue, prioridade: 1, nota: 'para TSd' }, { id: 'min', rotulo: 'Asl,mín', valor: t.aslMin * t.ue, prioridade: 2, nota: 'taxa mínima' }], falt = r.aslAdotada === null;
      var p = FS.EntradaFlexao.ordenar(falt ? A.slice(1) : A); if (falt) { p.itens.unshift(A[0]); p.operadores.unshift('·'); }
      var df = falt ? null : r.aslAdotada - t.aslTotal;
      out.push({ titulo: 'ARMADURA LONGITUDINAL DE TORÇÃO', sub: 'no perímetro ue', itens: p.itens, operadores: p.operadores, unidade: 'cm²', nec: t.aslTotal, adotado: r.aslAdotada, rotNec: 'Asl,nec', baixa: true,
        linhas: falt ? [] : [[df < -1e-10 * t.aslTotal ? 'Falta aço' : 'Folga', fmt(Math.abs(df)) + ' cm²' + (t.aslTotal > 0 ? ' (' + pct(df / t.aslTotal) + ')' : ''), df < -1e-10 * t.aslTotal ? C.nao : undefined]] });
    }
    return out;
  }

  var ITEM_CIS = { v2: ['VSd ≤ VRd2', '17.4.2'], v3: ['VSd ≤ VRd3', '17.4.2'], t2: ['TSd ≤ TRd2', '17.5.1.5'], t3: ['TSd ≤ TRd3', '17.5.1.6'], t4: ['TSd ≤ TRd4', '17.5.1.6'], aslmin: ['Asl,mín ≤ Asl', '17.5.1.2'],
    geometria: ['2c₁ ≤ he ≤ A/u', '17.5.1.4'], interacao: ['V/VRd2 + T/TRd2 ≤ 1', '17.7.2.2'], transversal: ['necessária ≤ adotada', '17.4.1.1'], espacamento: ['s ≤ s,máx', '18.3.3.2'], diametro: ['Ø ≤ bw/10', '18.3.3.2'], ramos: ['st ≤ st,máx', '18.3.3.2'] };

  function menorCapacidade(r, ids) {
    var vs = r.verificacoes.filter(function (v) { return ids.indexOf(v.id) >= 0; });
    var sit = vs.some(function (v) { return v.situacao === 'NÃO ATENDE'; }) ? 'NÃO ATENDE' : !vs.length || vs.some(function (v) { return v.situacao === 'PENDENTE'; }) ? 'PENDENTE' : 'ATENDE';
    var c = vs.map(function (v) { return v.capacidade; }).filter(fin); return { sit: sit, rd: sit === 'PENDENTE' || !c.length ? null : Math.min.apply(null, c) };
  }

  function cisalhamento(r, op) {
    if (!r) throw new Error('Corrija as entradas antes de exportar.');
    op = op || {};
    var W = largFolha(op), a = G.nova(W), t = r.torcao, v = r.cortante, k = kC(op), sit = r.atendimento;
    var y = cabecalho(a, op, (r.modo === 'AMBOS' ? 'Cortante + torção' : r.modo === 'TORCAO' ? 'Torção' : 'Cortante') + ' · armadura calculada e verificação da adotada', sit);
    var gs = gruposCis(r), wA = Math.min(520, 372 + (W - 1000) * .3), wF = W - 2 * M - V - wA, hG = gs.map(function (g) { return 27 + altEscada(g) + 8; }), soma = hG.reduce(function (s, h) { return s + h; }, 0) + V * (gs.length - 1);
    /* com torção a coluna da direita é alta: os esforços sobem para baixo do desenho */
    var nE = t ? (v ? 2 : 1) : 0, hA = Math.max(27 + 42 + 160 + 54 + 46 + nE * (58 + V), soma), hF = hA - nE * (58 + V), H = hF - (27 + 42 + 54 + 46), xA = M + wF + V, yg = y;
    a.quadro(M, y, wF, hF, 'SEÇÃO E ESTRIBOS', 'cotas em cm · s/ escala · posição ilustrativa'); figuraCis(a, r, op, M, y + 27, wF, H);
    gs.forEach(function (g, i) { var h = i === gs.length - 1 ? y + hA - yg : hG[i]; a.quadro(xA, yg, wA, h, g.titulo, g.sub); escada(a, xA + 10, yg + 27, wA - 20, g, h - 35 - altEscada(g)); yg += h + V; });
    y += hF + V;
    function esforco(nome, L, sk, sd, ids, mom) {
      var m = menorCapacidade(r, ids), i = indices(sd, m.rd, m.sit), c = m.sit === 'PENDENTE' ? C.aviso : G.cor(m.sit);
      y = faixa(a, y, [nome, rotC(op, mom)], [{ nome: L + 'Sk', valor: fmt(sk * k) }, { nome: L + 'Sd', nota: 'γf = ' + fmt(r.gammaF), valor: fmt(sd * k) }, { nome: L + 'Rd', nota: 'menor capacidade', valor: m.rd === null ? '—' : fmt(m.rd * k), peso: 1.25 }, { nome: 'D/C', valor: fmt(i.dc), cor: c, uso: i.dc === Infinity ? 1 : i.dc, peso: 1.2 }, { nome: 'FS', valor: fmt(i.fs), cor: c, peso: .7 }], M, t ? wF : 0);
    }
    if (v) esforco('CORTANTE', 'V', v.VskTf, v.VsdTf, ['v2', 'v3']);
    if (t) esforco('TORÇÃO', 'T', t.TskTfm, t.TsdTfm, ['t2', 't3', 't4'], true);
    y = tabela(a, y, 'VERIFICAÇÕES', r.verificacoes.map(function (c) {
      var n = ITEM_CIS[c.id] || [c.criterio], mom = c.unidade === 'momento', esf = mom || c.unidade === 'forca' || c.unidade === 'momentoV', i = indices(c.demanda, c.capacidade, c.situacao);
      return { nome: c.nome, cond: n[0], item: n[1], dem: fmt(esf && fin(c.demanda) ? c.demanda * k : c.demanda), cap: fmt(esf && fin(c.capacidade) ? c.capacidade * k : c.capacidade), un: esf ? rotC(op, mom) : c.unidade, dc: i.dc, fs: i.fs, sit: c.situacao };
    }));
    var L = [['MATERIAIS', [['fck', fmt(r.fck, 0) + ' MPa'], ['fyk', fmt(r.fyk, 0) + ' MPa'], ['fywd', fmt(r.fywdMPa) + ' MPa'], ['γc', fmt(r.gammaC)], ['γs', fmt(r.gammaS)], ['γf', fmt(r.gammaF)]]],
      ['SEÇÃO', [['bw', cota(r.bw)], ['bw,mín', cota(r.bwMin)], ['h', cota(r.h)], ['d', cota(r.d)], ['c₁', cota(r.c1) + ' cm'], ['Modelo ' + r.modelo], ['θ', cota(r.theta) + '°'], ['α', cota(r.alpha) + '°']]],
      ['ESTRIBOS', [['s,adotado', fmt(r.sAdotado) + ' cm'], ['s,máx', fmt(r.sMax) + ' cm']].concat(v ? [['st', fmt(r.stRamos)], ['st,máx', fmt(r.stMax) + ' cm'], ['Vc', fmt(v.VcTf * k) + ' ' + rotC(op)]] : [])]];
    if (t) L.push(['TORÇÃO', [['Seção vazada: he', cota(t.he) + ' cm'], ['Ae', fmt(t.Ae) + ' cm²'], ['ue', cota(t.ue) + ' cm']]]);
    y = dados(a, y, L);
    if (r.modelo === 'II' || r.modo === 'AMBOS') y = a.para(M, y + 9, 'Capacidades para a combinação indicada: reserva-se a parcela exigida pelo outro esforço; no modelo II, Vc varia com VSd.', W - 2 * M, 14.5, { cor: C.mudo }) - 5;
    y = avisos(a, y, r.avisos || []);
    return a.fim(conclusao(a, y, sit, 'Conclusão: ' + sit + (sit === 'PENDENTE' ? ', há dados a completar' : ' aos critérios apresentados') + ' · Governa: ' + (r.governante ? r.governante.nome.toLowerCase() : 'pendente') + '.', '10 N = 1 kgf · 1 kN = 100 kgf'), 'Resumo de cortante e torção');
  }

  /* ------------------------------------------------ diagramas de apoio (cartões da tela e relatório) */
  function passoBom(max, alvo) { var b = max / alvo, p = Math.pow(10, Math.floor(Math.log10(b))), m = b / p, f = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10; return Math.max(f * p, .05); }
  function nCasas(p) { var c = 0; while (c < 2 && Math.abs(p * Math.pow(10, c) - Math.round(p * Math.pow(10, c))) > 1e-9) c++; return c; }
  function eixos(a, xmax, ymax, sx, sy, tx, ty, h) {
    var L = 78, R = a.W - 16, T = 16, B = h - 46, X = function (v) { return L + (R - L) * v / xmax; }, Y = function (v) { return B - (B - T) * v / ymax; }, t;
    for (t = 0; t <= xmax + 1e-9; t += sx) { a.l(X(t), T, X(t), B, { cor: '#DDDDDD', w: .8 }); a.t(X(t), B + 17, fmt(t, nCasas(sx)), 14.5, { a: 'middle' }); }
    for (t = 0; t <= ymax + 1e-9; t += sy) { a.l(L, Y(t), R, Y(t), { cor: '#DDDDDD', w: .8 }); a.t(L - 7, Y(t) + 5, fmt(t, nCasas(sy)), 14.5, { a: 'end' }); }
    a.ret(L, T, R - L, B - T); a.t((L + R) / 2, h - 8, tx, 15, { a: 'middle', b: 1 }); a.t(17, (T + B) / 2, ty, 15, { a: 'middle', b: 1, rot: -90 });
    return { X: X, Y: Y, L: L, R: R, T: T, B: B };
  }
  function curva(a, e, p, o) { a.path('M' + p.map(function (q) { return R2(e.X(q[0])) + ' ' + R2(e.Y(q[1])); }).join(' L'), Object.assign({ w: 2.4, junta: 1 }, o)); }
  function vertical(a, e, v, t) { a.l(e.X(v), e.T, e.X(v), e.B, { cor: C.cinza, dash: '5 4' }); a.t(e.X(v) + (e.X(v) - e.L < 26 ? 15 : -5), e.T + 8 + largura(t, 14.5), t, 14.5, { rot: -90, halo: 1 }); }
  function vazio(t) { var a = G.nova(720); a.t(360, 60, t, 17, { a: 'middle', cor: C.mudo }); return a.fim(110, t); }

  /* MRd em função de As: a verificação é refeita para cada área, sem tocar no resultado mostrado */
  function diagramaFlexao(r, op) {
    op = op || {}; var LG = op.larguraGrafico || 560, ev = avaliarFlexao(r, op), q = ev.resultado, cap = r.modo === 'AS_MRD', ar = FS.Armadura.areas(r, q, op), ref = Math.max(q.As || 0, q.asMin || 0, ar.nec || 0);
    if (!(ref > 0)) return vazio('Diagrama indisponível');
    var a = G.nova(LG), h = 320, xm = Math.min(ref * 2.2, q.asMax > ref ? q.asMax * 1.02 : Infinity), sx = passoBom(xm, 5); xm = Math.ceil(xm / sx - 1e-9) * sx;
    var base = FS.Armadura.entradaDe(q, op), p = [[0, 0, true]], N = 40;
    for (var i = 1; i <= N; i++) { var v = FS.VerificacaoFlexao.verificar(Object.assign({}, base, { As: xm * i / N })); p.push([xm * i / N, momento(v.MRdTfm, op), v.betaX <= q.betaXLim + 1e-9]); }
    var dem = !cap && q.MsdTfm > 0 ? momento(q.MsdTfm, op) : 0, mrd = momento(q.MRdTfm, op), ym = Math.max(p[N][1], dem, mrd) * 1.08, sy = passoBom(ym, 5); ym = Math.ceil(ym / sy - 1e-9) * sy;
    var e = eixos(a, xm, ym, sx, sy, 'As (cm²)', 'M (' + rotM(op) + ')', h), bom = p.filter(function (z) { return z[2]; }), mau = p.filter(function (z) { return !z[2]; });
    if (q.asMin < xm) vertical(a, e, q.asMin, 'As,mín'); if (q.asMax < xm) vertical(a, e, q.asMax, 'As,máx'); if (ar.nec > 0 && ar.governa === 'calc' && Math.abs(e.X(ar.nec) - e.X(q.asMin)) > 18) vertical(a, e, ar.nec, 'As,calc');
    if (bom.length > 1) curva(a, e, bom); if (mau.length) curva(a, e, (bom.length ? [bom[bom.length - 1]] : []).concat(mau), { dash: '7 5', cor: C.nao });
    if (dem > 0) { a.l(e.L, e.Y(dem), e.R, e.Y(dem), { cor: C.nao, w: 1.4, dash: '9 4' }); a.t(e.R - 6, e.Y(dem) - 6, 'MSd = ' + fmt(dem), 15, { a: 'end', b: 1, cor: C.nao, halo: 1 }); }
    if (q.As <= xm) { a.ponto(e.X(q.As), e.Y(mrd), 6, { cor: '#fff', w: 1.6 }); var tp = 'As,adotado · MRd = ' + fmt(mrd), esq = e.X(q.As) + 12 + largura(tp, 15, 1) > e.R; a.t(e.X(q.As) + (esq ? -11 : 11), e.Y(mrd) + (esq ? -8 : 17), tp, 15, { b: 1, a: esq ? 'end' : '', halo: 1 }); }
    if (mau.length) a.t(e.R - 6, e.B - 9, 'tracejado vermelho: βx > βx,lim', 14.5, { a: 'end', cor: C.nao, halo: 1 });
    return a.fim(h, 'Diagrama MRd × As');
  }
  /* armadura disponível por ramo em função do espaçamento */
  function diagramaCisalhamento(r, op) {
    var A1 = r.areaPorRamo, dem = r.demandaPorRamoM, s0 = r.sAdotado, sm = r.sMax, se = r.sExato; if (!(A1 > 0 && s0 > 0)) return vazio('Diagrama indisponível');
    var a = G.nova(op && op.larguraGrafico || 560), h = 320, disp = function (s) { return A1 * 100 / s; }, xm = Math.max(sm > 0 ? sm * 1.05 : 0, s0 * 1.25, fin(se) && se > 0 && se < 60 ? se * 1.2 : 0), sx = passoBom(xm, 6); xm = Math.ceil(xm / sx - 1e-9) * sx;
    var ym = Math.max(dem > 0 ? dem * 2.4 : 0, disp(s0) * 1.25, dem > 0 ? 0 : disp(xm) * 2), sy = passoBom(ym, 5); ym = Math.ceil(ym / sy - 1e-9) * sy;
    var e = eixos(a, xm, ym, sx, sy, 's (cm)', 'cm²/m por ramo', h), s1 = disp(ym), p = []; for (var i = 0; i <= 60; i++) { var s = s1 * Math.pow(xm / s1, i / 60); p.push([s, Math.min(disp(s), ym)]); }
    if (sm > 0 && sm < xm) vertical(a, e, sm, 's,máx'); curva(a, e, p);
    if (dem > 0) { a.l(e.L, e.Y(dem), e.R, e.Y(dem), { cor: C.nao, w: 1.4, dash: '9 4' }); a.t(e.R - 6, e.Y(dem) + 17, 'necessária = ' + fmt(dem), 15, { a: 'end', b: 1, cor: C.nao, halo: 1 }); }
    a.ponto(e.X(s0), e.Y(Math.min(disp(s0), ym)), 6, { cor: '#fff', w: 1.6 }); a.t(e.X(s0) + 11, e.Y(Math.min(disp(s0), ym)) - 7, 'adotada: c/ ' + cota(s0) + ' = ' + fmt(disp(s0)), 15, { b: 1, halo: 1 });
    return a.fim(h, 'Armadura por ramo × espaçamento');
  }

  /* figuras avulsas para o relatório completo, nas mesmas funções da folha */
  function folhaFlexao(r, op, qual) {
    op = op || {}; var ev = avaliarFlexao(r, op), q = ev.resultado, a, h;
    if (qual === 'areas') { var g = grupoFlexao(r, q, op); a = G.nova(620); h = 27 + altEscada(g) + 10; a.quadro(1, 1, 618, h - 2, 'ARMADURA TRACIONADA', g.itens.length > 2 ? 'adotado × calculado × mínimo' : 'adotado × mínimo'); escada(a, 14, 28, 592, g); return a.fim(h, 'Áreas de armadura'); }
    var T = q.secaoT ? 14 : 0, H = 190; a = G.nova(700); h = 27 + 40 + T + H + 54 + 42 + 74; a.quadro(1, 1, 698, h - 2, 'SEÇÃO NO ESTADO-LIMITE ÚLTIMO', 'com As,adotado'); figuraFlexao(a, q, op, 1, 28, 698, H); if (q.x > 0) reguaDominios(a, q, 1, h - 40, 698); return a.fim(h, 'Seção no estado-limite último');
  }

  FS.ResumoHorizontal = { flexao: flexao, cisalhamento: cisalhamento, avaliarFlexao: avaliarFlexao, indices: indices, diagramaFlexao: diagramaFlexao,
    diagramaCisalhamento: diagramaCisalhamento, gruposCis: gruposCis, folhaFlexao: folhaFlexao, distribuicao: distribuicao, centroCompressao: centroCompressao };
})(typeof window !== 'undefined' ? window : globalThis);
