/* ---------------------------------------------------------------------------
   Flexão Simples — armadura mínima das lajes (NBR 6118, item 19.3.3.2)

   A Tabela 19.1 parte do ρmín das vigas (Tabela 17.3) e o reduz conforme a
   função da armadura na laje. Aqui a referência é o As,mín que o motor já
   calcula: máx(ρmín·Ac ; As para Md,mín), ou seja, ρmín ajustado ao d/h real,
   como pede a nota da Tabela 17.3. A taxa é medida em bw·h.

   A resistência não muda. Este módulo só troca o mínimo no resultado.
   --------------------------------------------------------------------------- */
(function (root) {
  'use strict';
  var FS = root.FS = root.FS || {};

  var TIPOS = {
    principal: { nome: 'Positiva principal, uma direção', fator: 1,
      porque: 'Armada em uma direção, a laje trabalha como viga: a mínima não tem redução.' },
    duas: { nome: 'Positiva, duas direções', fator: .67,
      porque: 'Armada em duas direções, a laje tem outros mecanismos para redistribuir o esforço ao fissurar: a mínima cai a 67 %.' },
    negativa: { nome: 'Negativa, com continuidade', fator: 1,
      porque: 'Sobre o apoio contínuo o momento negativo é necessário ao equilíbrio: a mínima não tem redução.' },
    borda: { nome: 'Negativa de borda, sem continuidade', fator: .67,
      porque: 'Na borda sem continuidade o momento vem só da ligação com o apoio: a mínima cai a 67 %. A barra avança pelo menos 0,15 do menor vão a partir da face do apoio.' },
    secundaria: { nome: 'Positiva secundária, uma direção', fator: .5,
      porque: 'Na direção do vão maior a armadura distribui a carga e controla a fissuração: vale a maior das três parcelas.' }
  };
  var ORDEM = ['principal', 'duas', 'negativa', 'borda', 'secundaria'];
  var AS_SECUNDARIA = .9;       /* cm²/m */
  var FRACAO_PRINCIPAL = .2;    /* 20 % da armadura principal */

  /* ref: As,mín de referência (cm²); bw em cm; asPrincipal em cm²/m */
  function minima(laje, ref, bw) {
    var t = TIPOS[laje.tipo], faixa = bw / 100;
    if (!t) throw new Error('Escolha a armadura da laje.');
    var p = [{ id: 'taxa', rotulo: (t.fator === 1 ? '' : String(t.fator).replace('.', ',') + '·') + 'ρmín', valor: t.fator * ref }];
    if (laje.tipo === 'secundaria') {
      if (!(laje.asPrincipal > 0)) throw new Error('Informe As,princ, a armadura principal da laje, em cm²/m.');
      p.push({ id: 'principal', rotulo: '20 % de As,princ', valor: FRACAO_PRINCIPAL * laje.asPrincipal * faixa },
        { id: 'absoluta', rotulo: '0,9 cm²/m', valor: AS_SECUNDARIA * faixa });
    }
    var g = p.reduce(function (a, b) { return b.valor > a.valor ? b : a; });
    return { valor: g.valor, governa: g, parcelas: p, fator: t.fator };
  }

  /* a comparação do motor usa o mínimo de viga: fica desligada e é refeita aqui */
  function entradaMotor(e) { return e.laje ? Object.assign({}, e, { usarArmaduraMinima: false }) : e; }

  function aplicar(r, e) {
    if (!e.laje) return r;
    var m = minima(e.laje, r.asMin, r.bw), t = TIPOS[e.laje.tipo];
    r.laje = { tipo: e.laje.tipo, asPrincipal: e.laje.asPrincipal, nome: t.nome, porque: t.porque, fator: m.fator,
      referencia: r.asMin, parcelas: m.parcelas, governa: m.governa, rhoS: m.valor / r.Ac };
    r.asMin = m.valor;
    if (e.usarArmaduraMinima === false) return r;
    if (r.modo === 'MSD_AS') {
      /* sem momento calculado a laje ainda precisa da mínima: é o caso usual da secundária e da borda */
      if (r.As < r.asMin) { r.As = r.asMin; r.avisos.push('Armadura mínima governa: As,mín = ' + r.asMin.toFixed(2) + ' cm².'); }
    } else if (r.As < r.asMin * (1 - 1e-10)) r.avisos.push('As menor que a armadura mínima (' + r.asMin.toFixed(2) + ' cm²).');
    return r;
  }

  /* maior espaçamento, em cm (item 20.1) */
  function espacamentoMaximo(laje, h) { return laje && laje.tipo === 'secundaria' ? 33 : Math.min(20, 2 * h); }

  FS.Laje = { TIPOS: TIPOS, ORDEM: ORDEM, minima: minima, entradaMotor: entradaMotor, aplicar: aplicar, espacamentoMaximo: espacamentoMaximo };
})(typeof window !== 'undefined' ? window : globalThis);
