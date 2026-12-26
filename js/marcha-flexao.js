/* ---------------------------------------------------------------------------
   Flexão Simples — marcha de cálculo da flexão (texto)

   Passos em sequência: princípio, equação e números. Só apresenta o que os
   motores devolveram; nenhuma conta daqui volta para o cálculo.
   --------------------------------------------------------------------------- */
(function (root) {
  'use strict';
  var FS = root.FS = root.FS || {}, G = FS.Prancheta, f = G.fmt, c = G.cota;

  function passos(r, op) {
    op = op || {};
    var cap = r.modo === 'AS_MRD', ev = FS.ResumoHorizontal.avaliarFlexao(r, op), q = ev.resultado;
    var dim = cap ? null : r.modo === 'MSD_AS' ? r : op.dim || FS.Armadura.dimensionar(FS.Armadura.entradaDe(q, op));
    var ar = FS.Armadura.areas(r, q, Object.assign({}, op, dim ? { dim: dim } : {})), un = FS.EntradaFlexao.rotulo(op.unidade || 'kgfm');
    var M = function (v) { return f(FS.EntradaFlexao.doMotor(v, op.unidade || 'kgfm')) + ' ' + un; };
    var MPa = function (v) { return f(v * 10) + ' MPa'; }, kN = function (v) { return f(v) + ' kN'; }, P = [];
    var fc = q.alphaC * q.etaC * q.fcd, sc = q.etaC < 1 ? 'αc·ηc·fcd' : 'αc·fcd';
    function passo(titulo, contas, porque) { P.push({ titulo: titulo, contas: contas.filter(Boolean), porque: porque }); }

    passo('Resistências de cálculo', [
      'fcd = fck/γc = ' + f(q.fck, 0) + '/' + f(q.gammaC) + ' = ' + MPa(q.fcd),
      'fyd = fyk/γs = ' + f(q.fyk, 0) + '/' + f(q.gammaS) + ' = ' + MPa(q.fyd),
      sc + ' = ' + f(q.alphaC) + (q.etaC < 1 ? '·' + f(q.etaC) : '') + '·' + f(q.fcd * 10) + ' = ' + MPa(fc)],
      'Cada material é minorado pelo seu coeficiente. A última é a tensão do bloco retangular, com altura y = λ·x e λ = ' + f(q.lambda) + ' (item 17.2.2).');

    if (!cap) {
      passo('Momento de cálculo', ['MSd = γf·MSk = ' + f(q.gammaF) + '·' + M(q.MskTfm) + ' = ' + M(q.MsdTfm)], 'O esforço característico é majorado por γf.');
      if (ar.falha) passo('Armadura calculada', ['Sem solução com esta seção.'], 'O concreto comprimido não equilibra MSd dentro das condições escolhidas: aumente a seção ou fck, ou permita armadura dupla.');
      else if (dim.MsdTfm > 0) {
        var dupla = dim.Asl > 0, dM = dim.Rsc * (dim.d - dim.dl), T = dim.secaoT && dim.y > dim.hf;
        if (dupla) {
          passo('Posição da linha neutra', ['x = βx,lim·d = ' + f(dim.betaXLim) + '·' + c(dim.d) + ' = ' + f(dim.x) + ' cm'],
            'Só com o concreto, MSd exigiria βx acima do limite de ductilidade (item 14.6.4.3). Fixa-se x no limite e o restante vai para As′.');
          passo('Armadura comprimida', ['ΔM = MSd − MLim = ' + f(dM / 100) + ' kN·m', 'As′,calc = ΔM/[σs′·(d − d′)] = ' + f(dM) + '/[' + f(dim.sigmaSl) + '·' + c(dim.d - dim.dl) + '] = ' + f(dim.Asl) + ' cm²'],
            'MLim é o momento do concreto com x no limite. O que falta vem do par As′ e As, com braço d − d′; σs′ em kN/cm².');
        } else {
          var b = dim.secaoT ? dim.bf : dim.bw;
          passo('Posição da linha neutra', [T ? 'MSd = ' + sc + '·[(bf − bw)·hf·(d − hf/2) + bw·y·(d − y/2)]' : 'MSd = ' + sc + '·' + (dim.secaoT ? 'bf' : 'bw') + '·y·(d − y/2)',
            f(dim.MsdTfm * 1000) + ' = ' + f(fc) + '·' + (T ? '[' + c(dim.bf - dim.bw) + '·' + c(dim.hf) + '·' + c(dim.d - dim.hf / 2) + ' + ' + c(dim.bw) + '·y·(' + c(dim.d) + ' − y/2)]' : c(b) + '·y·(' + c(dim.d) + ' − y/2)') + ' → y = ' + f(dim.y) + ' cm',
            'x = y/λ = ' + f(dim.y) + '/' + f(dim.lambda) + ' = ' + f(dim.x) + ' cm · βx = x/d = ' + f(dim.betaX)],
            'Equilíbrio de momentos em torno de As: o binário do concreto iguala MSd. A incógnita é y. Momento em kN·cm e tensão em kN/cm².');
        }
        passo('Armadura calculada', ['Rcc = ' + kN(dim.Rcc) + (dupla ? ' · Rsc = As′·σs′ = ' + kN(dim.Rsc) : ''),
          'As,calc = ' + (dupla ? '(Rcc + Rsc)' : 'Rcc') + '/σs = ' + f(dim.Rcc + dim.Rsc) + '/' + f((dim.Rcc + dim.Rsc) / dim.asCalc) + ' = ' + f(dim.asCalc) + ' cm²'],
          'Equilíbrio de forças: o aço traciona o mesmo que o ' + (dupla ? 'concreto e As′ comprimem' : 'concreto comprime') + '. σs em kN/cm², pelo diagrama do aço com εs = ' + f(dim.epsS) + ' ‰.');
      }
    }
    var ref = q.laje ? q.laje.referencia : q.asMin;
    passo(q.laje ? 'Armadura mínima de referência' : 'Armadura mínima', ['Taxa: ' + f(q.rhoMinTab * 100) + ' %·Ac = ' + f(q.rhoMinTab * q.Ac) + ' cm²',
      'Md,mín = 0,8·W0·fctk,sup = 0,8·' + f(q.W0, 0) + '·' + f(q.fctkSup) + ' MPa = ' + M(q.MdMinTfm) + ' → ' + f(q.asMdMin) + ' cm²',
      (q.laje ? 'As,ref' : 'As,mín') + ' = máx(' + f(q.rhoMinTab * q.Ac) + ' ; ' + f(q.asMdMin) + ') = ' + f(ref) + ' cm²'],
      'O aço deve segurar o momento que fissura a seção, sem ruptura brusca. Vale a maior entre a Tabela 17.3 e a armadura para Md,mín (item 17.3.5.2.1). W0 em cm³.');
    if (q.laje) {
      var lj = q.laje, sec = lj.tipo === 'secundaria', fx = q.bw / 100, porM = Math.abs(fx - 1) > 1e-9 ? '·' + f(fx) + ' m' : '';
      passo('Armadura mínima da laje', sec ? ['0,5·As,ref = 0,5·' + f(ref) + ' = ' + f(lj.parcelas[0].valor) + ' cm²',
        '20 % da principal = 0,20·' + f(lj.asPrincipal) + ' cm²/m' + porM + ' = ' + f(lj.parcelas[1].valor) + ' cm²',
        'Mínimo absoluto: 0,9 cm²/m' + porM + ' = ' + f(lj.parcelas[2].valor) + ' cm²',
        'As,mín = máx(' + lj.parcelas.map(function (p) { return f(p.valor); }).join(' ; ') + ') = ' + f(q.asMin) + ' cm²'] :
        ['As,mín = ' + (lj.fator === 1 ? 'As,ref' : f(lj.fator) + '·As,ref = ' + f(lj.fator) + '·' + f(ref)) + ' = ' + f(q.asMin) + ' cm²'],
        lj.nome + '. ' + lj.porque + ' Tabela 19.1, item 19.3.3.2.');
    }
    if (!cap && !ar.falha) passo('Armadura necessária', [op.usarMin === false ? 'As,nec = As,calc = ' + f(ar.nec) + ' cm² (mínima desativada)' : ar.nec > 0 ? 'As,nec = máx(As,calc ; As,mín) = máx(' + f(dim.asCalc) + ' ; ' + f(q.asMin) + ') = ' + f(ar.nec) + ' cm²' : 'MSd = 0 → As,nec = 0'],
      'É a área que a distribuição escolhida precisa cobrir.');

    var o = FS.Flexao, conta = !(q.As > 0) ? '0' : op.modoAs === 'barras' && op.nBarras > 0 ? op.nBarras + '·π·' + c(op.diamBarras / 10) + '²/4 = ' + f(o.areaBarras(op.nBarras, op.diamBarras)) + ' cm²' :
      op.modoAs === 'esp' && op.espacamento > 0 ? '(π·' + c(op.diamEsp / 10) + '²/4)·100/' + c(op.espacamento) + ' = ' + f(q.As) + ' cm²' : f(q.As) + ' cm²';
    passo('Armadura adotada', ['As,adotado = ' + conta, q.Asl > 0 ? 'As′ = ' + (op.modoAs !== 'area' && op.nBarrasL > 0 ? op.nBarrasL + ' Ø ' + c(op.diamBarrasL) + ' = ' : '') + f(q.Asl) + ' cm²' : '', ar.texto],
      'Distribuição ' + (op.sugerido ? op.falha ? 'de referência, sem solução para MSd' : 'sugerida pela ferramenta' : 'escolhida pelo usuário') + ': ' + FS.ResumoHorizontal.distribuicao(op, q.As).replace(' (sugestão)', '') + '. Daqui em diante a verificação usa esta área.');
    if (q.x > 0) {
      passo('Equilíbrio com a armadura adotada', ['Rcc + Rsc = As·σs → x = ' + f(q.x) + ' cm · βx = ' + f(q.betaX), 'εc = ' + f(q.epsC) + ' ‰ · εs = ' + f(q.epsS) + ' ‰ · domínio ' + q.dominio,
        'Rcc = ' + kN(q.Rcc) + (Math.abs(q.Rsc) > 1e-6 ? ' · Rsc = ' + kN(q.Rsc) : '') + ' · Rst = ' + kN(q.Rcc + q.Rsc)],
        'Seções planas permanecem planas: x define εc e εs, as deformações definem as tensões e x é ajustado até as forças se anularem.');
      var yc = FS.ResumoHorizontal.centroCompressao(q), ac = Math.abs(q.Rsc) > 1e-6;
      passo('Momento resistente', ['z = d − ' + f(yc) + ' = ' + f(q.d - yc) + ' cm', 'MRd = Rcc·z' + (ac ? ' + Rsc·(d − d′)' : '') + ' = ' + f(q.Rcc) + '·' + f(q.d - yc) + (ac ? ' + ' + f(q.Rsc) + '·' + c(q.d - q.dl) : '') + ' = ' + f(q.MRdTfm * 1000) + ' kN·cm = ' + M(q.MRdTfm)],
        'Momento das resultantes em torno de As; z vai do centro do concreto comprimido até As.');
    }
    if (!cap) passo('Verificação', [ev.dc === null ? 'MSd = 0: D/C e FS não se aplicam' : 'D/C = MSd/MRd = ' + f(ev.dc) + ' · FS = MRd/MSd = ' + f(ev.fs)].concat(ev.verificacoes.slice(1).map(function (v) { return ({ minima: 'As,mín ≤ As', maxima: 'As + As′ ≤ As,máx', ductilidade: 'βx ≤ βx,lim' })[v.id] + ': ' + f(v.demanda) + (v.situacao === 'NÃO ATENDE' ? ' > ' : ' ≤ ') + f(v.capacidade) + (v.unidade ? ' ' + v.unidade : '') + ' → ' + v.situacao; }), ['Resultado: ' + ev.situacao]),
      'Atende quando nenhuma demanda supera a capacidade. A comparação usa os valores integrais, não os arredondados.');
    else passo('Alcance', ['Sem momento solicitante: não há D/C nem aprovação.'], 'O modo só informa a capacidade da armadura digitada.');
    return P;
  }
  function html(r, op) {
    return '<ol class="marcha">' + passos(r, op).map(function (p, i) {
      return '<li><b>' + (i + 1) + '</b><h3>' + G.html(p.titulo) + '</h3>' + p.contas.map(function (t) { return '<p class="conta">' + G.html(t) + '</p>'; }).join('') + '<p class="porque">' + G.html(p.porque) + '</p></li>';
    }).join('') + '</ol>';
  }
  FS.MarchaFlexao = { passos: passos, html: html };
})(typeof window !== 'undefined' ? window : globalThis);
