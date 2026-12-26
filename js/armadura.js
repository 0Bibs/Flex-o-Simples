/* ---------------------------------------------------------------------------
   Flexão Simples — distribuição da armadura (camada de apresentação)

   A ferramenta calcula As,calc e As,mín; quem escolhe a distribuição é o
   usuário. Campo vazio = sugestão: a menor quantidade da bitola escolhida que
   cobre As,nec. Nenhuma fórmula de resistência fica aqui: As,calc e As,nec vêm
   de Flexao.dimensionar e a conferência vem de VerificacaoFlexao.
   --------------------------------------------------------------------------- */
(function (root) {
  'use strict';
  var FS = root.FS = root.FS || {};
  var BITOLAS = [5, 6.3, 8, 10, 12.5, 16, 20, 25, 32, 40];
  var DMAX = 1.9;                 /* cm, brita 1: só para o espaço livre indicativo */
  var FOLGA = 1e-9;

  function ok(v) { return typeof v === 'number' && isFinite(v); }
  function area1(diam) { return FS.Flexao.areaBarras(1, diam); }

  /* menor número de barras que cobre a área; duas, no mínimo, para os cantos */
  function barrasPara(area, diam) {
    return Math.max(2, Math.ceil(area / area1(diam) - FOLGA));
  }
  /* maior espaçamento, em passos de 0,5 cm, que cobre a área por metro; não
     passa do limite do item 20.1: min(20 cm; 2h) na armadura principal de laje
     e 33 cm na secundária */
  function espacamentoPara(area, diam, h, laje) {
    var lim = laje ? FS.Laje.espacamentoMaximo(laje, h) : Math.min(20, 2 * h);
    var s = area > 0 ? Math.min(lim, 100 * area1(diam) / area) : lim;
    var passo = Math.floor(s / 0.5 + FOLGA) * 0.5;
    return passo > 0 ? passo : s;
  }
  /* espaço livre entre barras de uma só camada. A distância lateral da face ao
     eixo da barra não é informada: vale d′, por hipótese */
  function espacoLivre(bw, dl, n, diam) {
    return n > 1 ? (bw - 2 * dl - (n - 1) * diam / 10) / (n - 1) : null;
  }
  /* item 18.3.2.2: 2 cm, Ø e 1,2 vez a dimensão máxima do agregado */
  function livreMinimo(diam) { return Math.max(2, diam / 10, 1.2 * DMAX); }

  /* mesma seção e mesmo esforço de um resultado, em forma de entrada do motor */
  function entradaDe(r, op) {
    op = op || {};
    return {
      norma: op.norma, fck: r.fck, fyk: r.fyk, tipoAco: r.tipoAco,
      gammaC: r.gammaC, gammaS: r.gammaS, gammaF: r.gammaF,
      secao: r.secaoT ? 'T' : 'RET', bw: r.bw, bf: r.bf, hf: r.hf, h: r.h, d: r.d, dl: r.dl,
      Msd: r.MsdTfm, As: r.As, Asl: r.Asl, betaXLim: r.betaXLim,
      laje: r.laje ? { tipo: r.laje.tipo, asPrincipal: r.laje.asPrincipal } : null,
      armaduraDupla: op.armaduraDupla !== false, usarArmaduraMinima: op.usarMin !== false
    };
  }

  /* motores com o mínimo da laje, quando for o caso */
  function dimensionar(e) { return e.laje ? FS.Laje.aplicar(FS.Flexao.dimensionar(FS.Laje.entradaMotor(e)), e) : FS.Flexao.dimensionar(e); }
  function capacidadeDe(e) { return e.laje ? FS.Laje.aplicar(FS.Flexao.verificar(FS.Laje.entradaMotor(e)), e) : FS.Flexao.verificar(e); }

  function semSolucao(dim) {
    return (dim.avisos || []).some(function (a) {
      return /insuficiente|poss[ií]vel equilibrar|n[aã]o est[aá] tracionada/i.test(a);
    });
  }

  /* As′ que mantém βx ≤ βx,lim com o As adotado. Adotar As acima do calculado
     aprofunda a linha neutra, então As′,calc sozinho pode não bastar. */
  function aslPara(e, As, aslCalc) {
    function bx(asl) {
      return FS.Flexao.verificar(Object.assign({}, e, { As: As, Asl: asl })).betaX;
    }
    /* mais estreito que a tolerância do verificador (1e-10) */
    var lim = e.betaXLim + 1e-11;
    if (!(aslCalc > 0) || bx(aslCalc) <= lim) return aslCalc;
    var a = aslCalc, b = aslCalc;
    for (var i = 0; i < 40 && bx(b) > lim; i++) b = b * 1.5 + 0.1;
    if (bx(b) > lim) return aslCalc;
    for (i = 0; i < 60; i++) { var m = (a + b) / 2; if (bx(m) > lim) a = m; else b = m; }
    return b;
  }

  /* Resolve o par (cálculo, distribuição). `dist` traz o que o usuário digitou;
     NaN significa campo vazio, isto é, sugestão. */
  function resolver(e, dist, capacidade) {
    var dim = capacidade ? null : dimensionar(e);
    var nec = dim ? dim.As : NaN;
    var out = { modoAs: dist.modoAs, nBarras: dist.nBarras, diamBarras: dist.diamBarras,
      diamEsp: dist.diamEsp, espacamento: dist.espacamento, nBarrasL: dist.nBarrasL,
      diamBarrasL: dist.diamBarrasL, sugerido: false, sugeridoL: false };
    var As, Asl;

    if (dist.modoAs === 'barras') {
      if (!ok(out.nBarras) && dim) { out.sugerido = true; out.nBarras = nec > 0 ? barrasPara(nec, out.diamBarras) : 0; }
      As = FS.Flexao.areaBarras(out.nBarras, out.diamBarras);
    } else if (dist.modoAs === 'esp') {
      if (!ok(out.espacamento) && dim) { out.sugerido = true; out.espacamento = espacamentoPara(nec, out.diamEsp, e.h, e.laje); }
      As = FS.Flexao.areaEspacamento(out.diamEsp, out.espacamento);
    } else {
      As = dist.asArea;
      if (!ok(As) && dim) { out.sugerido = true; As = nec; }
    }

    var aslNec = dim ? aslPara(e, As, dim.Asl) : 0;
    if (dist.modoAs === 'area') {
      Asl = dist.aslArea;
      if (!ok(Asl)) { out.sugeridoL = true; Asl = aslNec; }
    } else {
      if (!ok(out.nBarrasL)) { out.sugeridoL = true; out.nBarrasL = aslNec > 0 ? barrasPara(aslNec, out.diamBarrasL) : 0; }
      Asl = FS.Flexao.areaBarras(out.nBarrasL, out.diamBarrasL);
    }

    var entrada = Object.assign({}, e, { As: As, Asl: Asl });
    var r = capacidade ? capacidadeDe(entrada) : FS.VerificacaoFlexao.verificar(entrada);
    /* o que só o dimensionamento sabe dizer (seção insuficiente, d′ nulo) */
    if (dim) dim.avisos.forEach(function (a) {
      if (/insuficiente para|n[aã]o est[aá] tracionada|necess[aá]ria armadura dupla|Informe d'|com armadura dupla/i.test(a) &&
        r.avisos.indexOf(a) < 0) r.avisos.push(a);
    });
    out.falha = !!dim && semSolucao(dim);
    return { r: r, dim: dim, dist: out, aslNec: aslNec };
  }

  /* Dados do esquemático As,adotado > As,calc > As,mín, sempre em ordem
     decrescente. `r` é o resultado mostrado e `q` a verificação do adotado. */
  function areas(r, q, op) {
    op = op || {};
    var cap = r.modo === 'AS_MRD';
    var dim = cap ? null : r.modo === 'MSD_AS' ? r : op.dim || dimensionar(entradaDe(q, op));
    var falha = dim ? semSolucao(dim) : false;
    var itens = [{ id: 'adotado', rotulo: 'As,adotado', valor: q.As, prioridade: 0 }];
    if (dim && !falha) itens.push({ id: 'calc', rotulo: 'As,calc', valor: dim.asCalc, prioridade: 1 });
    itens.push({ id: 'min', rotulo: 'As,mín', valor: q.asMin, prioridade: 2 });
    var ord = FS.EntradaFlexao.ordenar(itens);
    var nec = dim && !falha ? dim.As : null;
    return {
      itens: ord.itens, operadores: ord.operadores, texto: ord.texto, unidade: 'cm²',
      nec: nec, adotado: q.As, max: q.asMax, falha: falha,
      governa: nec === null ? null : nec === 0 ? 'nulo' : dim.asCalc >= q.asMin * (1 - 1e-10) ? 'calc' : op.usarMin === false ? 'calc' : 'min',
      minGoverna: q.minGoverna, laje: q.laje,
      asl: { adotado: q.Asl, calc: dim && !falha ? dim.Asl : null }
    };
  }

  /* Uma linha por bitola, com o que o usuário precisa para escolher. A situação
     considera o As′ que valerá ao adotar a linha: o digitado ou a sugestão. */
  function opcoes(e, dim, dist) {
    var esp = dist.modoAs === 'esp';
    return BITOLAS.filter(function (b) { return esp ? b >= 5 && b <= 20 : b >= 6.3 && b <= 32; }).map(function (b) {
      var n = esp ? null : barrasPara(dim.As, b), s = esp ? espacamentoPara(dim.As, b, e.h, e.laje) : null;
      var sol = resolver(e, Object.assign({}, dist, esp ? { diamEsp: b, espacamento: s } :
        { modoAs: 'barras', diamBarras: b, nBarras: n }), false), r = sol.r;
      var livre = esp ? null : espacoLivre(e.bw, e.dl, n, b);
      return { diam: b, n: n, s: s, As: r.As, Asl: r.Asl, folga: dim.As > 0 ? r.As / dim.As - 1 : null,
        dc: r.MRdTfm > 0 ? e.Msd / r.MRdTfm : null, situacao: r.atendimentoSecao, falhas: r.verificacoes.filter(function (v) { return v.situacao !== 'ATENDE'; }).map(function (v) { return v.titulo; }),
        livre: livre, cabe: esp ? s >= 5 : livre === null || livre >= livreMinimo(b) };
    });
  }

  /* "NÃO ATENDE — 2 Ø 32: ductilidade": o motivo, já que D/C só fala do esforço */
  function motivos(linhas) {
    var g = {}, ordem = [];
    linhas.forEach(function (l) { l.falhas.forEach(function (f) { if (!g[f]) { g[f] = []; ordem.push(f); } g[f].push(l.rotulo); }); });
    return ordem.map(function (f) { return f.charAt(0).toLowerCase() + f.slice(1) + ' (' + (g[f].length === linhas.length ? 'todas' : g[f].join('; ')) + ')'; }).join(' · ');
  }

  FS.Armadura = { motivos: motivos, BITOLAS: BITOLAS, barrasPara: barrasPara, espacamentoPara: espacamentoPara,
    espacoLivre: espacoLivre, livreMinimo: livreMinimo, entradaDe: entradaDe,
    dimensionar: dimensionar, resolver: resolver, areas: areas, opcoes: opcoes };
})(typeof window !== 'undefined' ? window : globalThis);
