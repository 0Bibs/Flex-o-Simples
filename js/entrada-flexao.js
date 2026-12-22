/* Adaptacao de entrada: nao altera as formulas de resistencia do motor.
   d' continua sendo o afastamento efetivo e simetrico usado pela versao 1.1.
   A conversao 10 e a convencao legada, e nao a definicao fisica exata de tf. */
(function (root) {
  'use strict';
  var FS = root.FS = root.FS || {};
  var FATOR = 10;
  function numero(v) {
    if (typeof v === 'string' && !v.trim()) return NaN;
    return Number(typeof v === 'string' ? v.replace(',', '.') : v);
  }
  function unidade(u) {
    if (u !== 'tfm' && u !== 'knm' && u !== 'kgfm') throw new Error('Unidade de momento desconhecida.');
    return u;
  }
  function paraMotor(v, u) { return numero(v) / (unidade(u) === 'kgfm' ? 1000 : u === 'knm' ? FATOR : 1); }
  function doMotor(v, u) { return numero(v) * (unidade(u) === 'kgfm' ? 1000 : u === 'knm' ? FATOR : 1); }
  function converter(v, de, para) { return doMotor(paraMotor(v, de), para); }
  /* Avisos dos motores saem com ponto decimal; na apresentacao usam virgula.
     Numero de item da norma (14.6.4.3, "item 17.5") nao e decimal e fica igual. */
  function decimais(t, fmt) {
    return String(t).replace(/(ite(?:m|ns)\s+)?-?\d+(?:\.\d+)+/g, function (s, item) {
      var p = s.split('.');
      if (item || p.length !== 2) return s;
      return p[1].length >= 3 ? fmt(Number(s)) : s.replace('.', ',');
    });
  }
  /* Ordena valores em ordem decrescente e devolve os operadores entre eles.
     Empate numerico vira "=" e segue a prioridade; a comparacao usa o valor
     integral, nunca o arredondado. */
  function quaseIgual(a, b) {
    return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-10 * Math.max(1, Math.abs(a), Math.abs(b));
  }
  function ordenar(itens) {
    var rows = itens.slice();
    if (rows.some(function (a) { return !Number.isFinite(a.valor); }))
      return { itens: rows, operadores: [], texto: 'Comparação indisponível', casas: 2 };
    rows.sort(function (a, b) { return b.valor - a.valor || a.prioridade - b.prioridade; });
    /* empates agrupados contra um representante fixo do grupo */
    var out = [], i = 0;
    while (i < rows.length) {
      var ancora = rows[i].valor, grupo = [rows[i++]];
      while (i < rows.length && quaseIgual(ancora, rows[i].valor)) grupo.push(rows[i++]);
      grupo.sort(function (a, b) { return a.prioridade - b.prioridade; });
      out = out.concat(grupo);
    }
    var ops = out.slice(1).map(function (a, j) { return quaseIgual(out[j].valor, a.valor) ? '=' : '>'; });
    return { itens: out, operadores: ops, casas: 2,
      texto: out.map(function (a, j) { return (j ? ' ' + ops[j - 1] + ' ' : '') + a.rotulo; }).join('') };
  }
  function rotulo(u) { return unidade(u) === 'kgfm' ? 'kgf·m' : u === 'knm' ? 'kN·m' : 'tf·m'; }
  function sincronizar(g, origem) {
    var h = numero(g.h), d = numero(g.d), dl = numero(g.dl);
    if (origem === 'd' && Number.isFinite(d) && Number.isFinite(dl)) h = d + dl;
    else if ((origem === 'h' || origem === 'dl') && Number.isFinite(h) && Number.isFinite(dl)) d = h - dl;
    return { h: h, d: d, dl: dl };
  }
  function coerente(g) {
    var h = numero(g.h), d = numero(g.d), dl = numero(g.dl);
    return Number.isFinite(h) && Number.isFinite(d) && Number.isFinite(dl) &&
      h > 0 && d > 0 && dl >= 0 && dl < d &&
      Math.abs(h - d - dl) <= 1e-8 * Math.max(1, h);
  }
  FS.EntradaFlexao = { FATOR: FATOR, numero: numero, paraMotor: paraMotor,
    doMotor: doMotor, converter: converter, rotulo: rotulo, decimais: decimais,
    sincronizar: sincronizar, coerente: coerente, ordenar: ordenar, quaseIgual: quaseIgual };
})(typeof window !== 'undefined' ? window : globalThis);
