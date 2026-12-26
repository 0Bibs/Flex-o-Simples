/* ---------------------------------------------------------------------------
   Flexão Simples — interface da aba Flexão

   Um fluxo só: a ferramenta calcula As,calc e As,mín; o usuário escolhe a
   distribuição. Campo de armadura vazio = sugestão, mostrada com moldura
   tracejada. O que o usuário digita nunca é sobrescrito pelo cálculo.
   --------------------------------------------------------------------------- */
(function () {
  'use strict';

  var FS = window.FS, Entrada = FS.EntradaFlexao, Painel = FS.PainelFlexao, Armadura = FS.Armadura, G = FS.Prancheta;
  var ultimo = null;                       /* saída de Armadura.resolver mais a entrada */
  var valoresExatos = Object.create(null); /* o campo mostra 2 casas; o cálculo usa o valor integral */
  var betaAuto = true;
  var unidadeAnterior = 'tfm';
  var DISTRIBUICAO = ['nBarras', 'espacamento', 'asArea', 'nBarrasL', 'aslArea'];

  function $(id) { return document.getElementById(id); }
  function escreve(id, html) { var e = $(id); if (e) e.innerHTML = html; }
  function escreveTexto(id, texto) { var e = $(id); if (e) e.textContent = texto; }
  function marcado(nome) { return document.querySelector('input[name="' + nome + '"]:checked').value; }

  function marcar(nome, v) { document.querySelector('input[name="' + nome + '"][value="' + v + '"]').checked = true; }

  function val(id) {
    if (Object.prototype.hasOwnProperty.call(valoresExatos, id)) return valoresExatos[id];
    return Entrada.numero($(id).value);
  }
  function set(id, v) {
    if (!Number.isFinite(v)) { delete valoresExatos[id]; $(id).value = ''; return; }
    valoresExatos[id] = v;
    $(id).value = id === 'msd' || id === 'msk' ? v.toFixed(2) : String(Number(v.toFixed(2)));
  }

  function unidade() { return $('unidadeMomento').value; }
  function rotuloMomento() { return Entrada.rotulo(unidade()); }
  function momento(v) { return G.fmt(Entrada.doMotor(v, unidade())); }
  function ehLaje() { return marcado('secao') === 'LAJE'; }
  function capacidade() { return marcado('operacao') === 'capacidade'; }

  /* βx,lim acompanha a classe do concreto (item 14.6.4.3: 0,45 até C50 e 0,35
     acima) enquanto o usuário não digitar outro valor. */
  function sincronizarBeta() {
    var fck = val('fck');
    if (betaAuto && fck > 0) set('betaXLim', FS.Norma.parametros(fck).betaXLim);
    escreveTexto('notaBeta', betaAuto ? 'βx,lim automático pela classe do concreto. Digite para alterar.' : 'βx,lim digitado. Apague o campo para voltar ao limite da norma.');
  }

  /* ------------------------------------------------ leitura */
  function entrada() {
    return {
      norma: $('norma').value, fck: val('fck'), fyk: val('fyk'), tipoAco: $('tipoAco').value,
      gammaC: val('gammaC'), gammaS: val('gammaS'), gammaF: val('gammaF'),
      secao: marcado('secao') === 'T' ? 'T' : 'RET', laje: ehLaje() ? { tipo: $('tipoLaje').value, asPrincipal: val('asPrincipal') } : null, bw: val('bw'), bf: val('bf'), hf: val('hf'), h: val('h'), d: val('d'), dl: val('dl'),
      Msd: Entrada.paraMotor(val('msd'), unidade()),
      betaXLim: betaAuto ? FS.Norma.parametros(val('fck')).betaXLim : val('betaXLim'),
      armaduraDupla: $('usarDupla').checked, usarArmaduraMinima: $('usarMin').checked
    };
  }
  function distribuicao() {
    return { modoAs: marcado('modoAs'), nBarras: val('nBarras'), diamBarras: Number($('diamBarras').value),
      diamEsp: Number($('diamEsp').value), espacamento: val('espacamento'), asArea: val('asArea'),
      nBarrasL: val('nBarrasL'), diamBarrasL: Number($('diamBarrasL').value), aslArea: val('aslArea') };
  }

  function errosDe(e, dist) {
    var a = [];
    if (!(e.bw > 0)) a.push('Informe bw maior que zero.');
    if (!(e.d > 0)) a.push('Informe d maior que zero.');
    if (!(e.dl >= 0 && e.dl < e.d)) a.push('Informe 0 ≤ d′ < d.');
    else if (!Entrada.coerente(e)) a.push('Informe geometria coerente: h = d + d′.');
    if (!(e.fck >= 10 && e.fck <= 90)) a.push('Informe fck entre 10 e 90 MPa.');
    if (!(e.fyk > 0)) a.push('Informe fyk maior que zero.');
    if (!(e.gammaC > 0) || !(e.gammaS > 0)) a.push('Informe γc e γs maiores que zero.');
    else a = a.concat(FS.Norma.criticaMateriais(e).erros);
    if (e.secao === 'T') {
      if (!(e.bf >= e.bw)) a.push('Na seção T, bf deve ser maior ou igual a bw.');
      if (!(e.hf > 0)) a.push('Na seção T, informe hf maior que zero.');
      if (e.hf >= e.d + e.dl) a.push('hf deve ser menor que a altura da seção.');
    }
    if (e.laje && e.laje.tipo === 'secundaria' && !(e.laje.asPrincipal > 0)) a.push('Informe As,princ, a armadura principal da laje, em cm²/m: a secundária depende dela.');
    if (!(e.betaXLim > 0 && e.betaXLim <= 1)) a.push('Informe βx,lim maior que zero e até 1.');
    if (!(e.gammaF > 0)) a.push('Informe γf maior que zero.');
    if (!capacidade() && !(e.Msd >= 0)) a.push('Informe MSd não negativo e oriente a seção com a face comprimida no topo.');

    var barras = dist.modoAs === 'barras', nome = { nBarras: 'o número de barras', espacamento: 'o espaçamento', asArea: 'a área As' };
    var id = barras ? 'nBarras' : dist.modoAs === 'esp' ? 'espacamento' : 'asArea', v = dist[id], digitado = $(id).value.trim() !== '';
    if (!digitado && capacidade()) a.push('Informe ' + nome[id] + ': no cálculo da capacidade não há sugestão.');
    if (digitado && (!(id === 'asArea' ? v >= 0 : v > 0) || (barras && !Number.isInteger(v)))) a.push(barras ? 'Informe um número inteiro e positivo de barras.' : 'Informe ' + nome[id] + ' com valor positivo.');
    var idL = dist.modoAs === 'area' ? 'aslArea' : 'nBarrasL';
    if ($(idL).value.trim() !== '' && (!(dist[idL] >= 0) || (idL === 'nBarrasL' && !Number.isInteger(dist[idL])))) a.push(idL === 'aslArea' ? 'As′ não pode ser negativa.' : 'Informe um número inteiro de barras em As′.');
    return a;
  }

  /* ------------------------------------------------ cálculo */
  function calcular() {
    var e = entrada(), dist = distribuicao(), cap = capacidade();
    document.body.setAttribute('data-modo-as', dist.modoAs);
    document.body.setAttribute('data-operacao', cap ? 'capacidade' : 'dimensionar');
    document.body.classList.toggle('secao-t', e.secao === 'T');
    if (e.laje) document.body.setAttribute('data-laje', e.laje.tipo); else document.body.removeAttribute('data-laje');
    escreveTexto('rotuloBw', e.laje ? 'Largura da faixa' : 'Largura da alma'); escreveTexto('refMinima', e.laje ? 'itens 17.3.5 e 19.3.3.2' : 'item 17.3.5');
    $('notaLaje').hidden = true;
    ['msk', 'msd', 'gammaF'].forEach(function (id) { $(id).disabled = cap; });
    var erros = errosDe(e, dist);
    if (erros.length) return invalidar(erros);
    try {
      ultimo = Armadura.resolver(e, dist, cap); ultimo.e = e; ultimo.entrada = dist;
    } catch (err) { return invalidar([err.message]); }
    render();
  }

  /* A imagem deve corresponder a um cálculo válido, nunca ao último resultado
     que sobrou na tela antes de uma entrada incorreta. */
  function estadoRelatorio(valido) {
    $('relatorio').setAttribute('data-calculo-valido', String(valido));
    ['btBaixarImagem', 'btCopiarImagem', 'btExportarPainel', 'btRelatorioCompleto'].forEach(function (id) { $(id).disabled = !valido; });
    document.querySelectorAll('.cartoes, .detalhes-memorial').forEach(function (c) { c.hidden = !valido; });
  }
  function invalidar(erros) {
    ultimo = null; estadoRelatorio(false);
    document.querySelectorAll('.painel output').forEach(function (o) { o.textContent = '—'; o.removeAttribute('data-situacao'); });
    ['repMarcha', 'repAvisos', 'repDiagrama', 'opcoesArmadura', 'notaDistribuicao'].forEach(function (id) { escreve(id, ''); });
    sugestoes(null);
    Painel.atualizar(null, erros, null);
    escreve('faixaResultado', '<div class="aviso aviso-erro" role="alert"><strong>Corrija os dados para calcular:</strong><ul>' +
      erros.map(function (m) { return '<li>' + G.html(m) + '</li>'; }).join('') + '</ul></div>');
    pintaStatus();
  }

  /* ------------------------------------------------ apresentação */
  function opcoesDesenho() { return Painel.opcoes(); }

  function pintaStatus() {
    var nome = $('idElemento').value.trim(), s = 'ERRO', txt = 'DADOS INVÁLIDOS', ind = '';
    if (ultimo) {
      var ev = FS.ResumoHorizontal.avaliarFlexao(ultimo.r, opcoesDesenho());
      s = txt = ev.situacao;
      if (Number.isFinite(ev.dc)) ind = 'D/C = ' + G.fmt(ev.dc) + ' · governa: ' + ev.governante.toLowerCase();
    }
    var selo = $('statusSit'); selo.textContent = txt; selo.setAttribute('data-situacao', s);
    escreveTexto('statusEsq', 'Flexão Simples 1.2.0 / RV12' + (nome ? ' · ' + nome : ''));
    escreveTexto('statusInd', ind);
    escreveTexto('statusDir', rotuloMomento() + ' · cm · MPa');
    return s;
  }

  /* o campo vazio mostra a sugestão em uso, com moldura tracejada */
  function sugestoes(sol) {
    DISTRIBUICAO.forEach(function (id) {
      var c = $(id), vazio = c.value.trim() === '', v = null;
      if (sol && vazio) v = id === 'asArea' ? sol.r.As : id === 'aslArea' ? sol.r.Asl : sol.dist[id];
      c.placeholder = Number.isFinite(v) ? G.cota(v) : '';
      c.classList.toggle('sugerido', !!sol && vazio);
    });
    $('btSugestao').disabled = !DISTRIBUICAO.some(function (id) { return $(id).value.trim() !== ''; });
  }

  function notaDaDistribuicao(sol) {
    var d = sol.dist, e = sol.e, t = '', alerta = false;
    if (d.modoAs === 'barras' && d.nBarras > 1) {
      var livre = Armadura.espacoLivre(e.bw, e.dl, d.nBarras, d.diamBarras), min = Armadura.livreMinimo(d.diamBarras);
      alerta = livre < min;
      t = (livre > 0 ? 'Espaço livre em uma camada: ' + G.fmt(livre) + (alerta ? ' < ' : ' ≥ ') + G.fmt(min) + ' cm.' : 'Não cabe em uma camada (mínimo entre barras: ' + G.fmt(min) + ' cm).') + (alerta ? ' Use mais camadas e reveja d.' : '') + ' Hipóteses: lateral igual a d′ e brita 1.';
    } else if (d.modoAs === 'esp') {
      alerta = Math.abs(e.bw - 100) > 1e-9;
      t = alerta ? 'Área por metro de largura: use bw = 100 cm.' : 'Área em uma faixa de 1 m.' + (d.sugerido ? ' Sugestão até ' + (e.laje && e.laje.tipo === 'secundaria' ? '33 cm' : 'min(20 cm ; 2h)') + ', item 20.1.' : '');
    }
    if (e.laje && d.modoAs === 'esp') {
      /* detalhamento do item 20.1: alerta, não critério de aprovação */
      var lim = FS.Laje.espacamentoMaximo(e.laje, e.h), fora = [];
      if (d.espacamento > lim + 1e-9) fora.push('s = ' + G.fmt(d.espacamento) + ' > ' + G.fmt(lim) + ' cm');
      if (d.diamEsp > e.h * 10 / 8 + 1e-9) fora.push('Ø ' + G.cota(d.diamEsp) + ' > h/8 = ' + G.fmt(e.h * 10 / 8) + ' mm');
      if (fora.length) { alerta = true; t = 'Fora do item 20.1: ' + fora.join(' ; ') + '. ' + t; }
    }
    var n = $('notaDistribuicao'); n.innerHTML = G.html(t); n.classList.toggle('alerta', alerta);
  }

  /* uma linha por bitola; a linha inteira aplica a distribuição */
  function tabelaOpcoes(sol) {
    var aviso = function (t) { return '<p class="nota">' + G.html(t) + '</p>'; };
    if (!sol.dim) return aviso('Sem momento solicitante, a distribuição é a digitada no painel.');
    var nec = Armadura.areas(sol.r, sol.r, opcoesDesenho()).nec;
    if (nec === null) return aviso('Sem solução para esta seção: aumente a seção ou fck, ou permita armadura dupla.');
    if (!(nec > 0)) return aviso('MSd = 0: não há área necessária.');
    var esp = sol.dist.modoAs === 'esp', d = sol.dist;
    var opcoes = Armadura.opcoes(sol.e, sol.dim, sol.entrada);
    opcoes.forEach(function (o) { o.rotulo = esp ? 'Ø ' + G.cota(o.diam) + ' c/ ' + G.cota(o.s) : o.n + ' Ø ' + G.cota(o.diam); });
    var motivo = Armadura.motivos(opcoes);
    return '<table class="opcoes"><thead><tr><th>Distribuição</th><th>' + G.html('As') + ' (cm²)</th><th>Folga</th><th>D/C</th><th>' + (esp ? 'Vão' : 'Espaço livre') + '</th><th>Situação</th></tr></thead><tbody>' +
      opcoes.map(function (o) {
        var atual = esp ? d.diamEsp === o.diam && d.espacamento === o.s : d.modoAs === 'barras' && d.diamBarras === o.diam && d.nBarras === o.n;
        var rot = o.rotulo;
        return '<tr tabindex="0" data-diam="' + o.diam + '" data-qtd="' + (esp ? o.s : o.n) + '"' + (atual ? ' class="atual" aria-current="true"' : '') + ' title="Adotar ' + rot + '"><td>' + rot + '</td><td>' + G.fmt(o.As) + '</td><td>+' + G.fmt(o.folga * 100, 0) + ' %</td><td>' + G.fmt(o.dc) + '</td><td>' +
          (esp ? G.cota(o.s - o.diam / 10) + ' cm' : o.livre > 0 ? G.fmt(o.livre) + ' cm' : '—') + (o.cabe ? '' : ' <span class="sit" data-situacao="PENDENTE">' + (esp ? 'fechado' : '2+ camadas') + '</span>') + '</td><td><span class="sit" data-situacao="' + o.situacao + '">' + o.situacao + '</span></td></tr>';
      }).join('') + '</tbody></table>' + (motivo ? '<p class="nota">Não atende: ' + G.html(motivo) + '.</p>' : '');
  }

  function render() {
    var sol = ultimo, r = sol.r, op;
    estadoRelatorio(true);
    escreve('faixaResultado', '');
    Painel.atualizar(r, [], Object.assign({}, sol.dist, { dim: sol.dim }));
    op = opcoesDesenho();
    var ar = Armadura.areas(r, r, op), sit = pintaStatus();

    escreveTexto('outAsCalc', sol.dim ? ar.falha ? 'sem solução' : G.fmt(sol.dim.asCalc) : '—');
    escreveTexto('outAsMin', G.fmt(r.asMin));
    escreveTexto('outAsNec', ar.nec === null ? '—' : G.fmt(ar.nec));
    escreveTexto('outAsAdotado', G.fmt(r.As));
    $('outAsAdotado').setAttribute('data-situacao', sit);
    escreveTexto('outAsMax', G.fmt(r.asMax));
    escreveTexto('outRhoMin', G.fmt(r.rhoMin * 100));
    escreveTexto('outMdMin', momento(r.MdMinTfm));

    $('notaLaje').hidden = !r.laje;
    if (r.laje) escreve('notaLaje', G.html('Mínima da Tabela 19.1: ' + (r.laje.parcelas.length > 1 ? 'máx(' + r.laje.parcelas.map(function (p) { return p.rotulo; }).join(' ; ') + ')' : r.laje.governa.rotulo) + '. Governa: ' + r.laje.governa.rotulo + ' = ' + G.fmt(r.asMin) + ' cm².'));
    sugestoes(sol); notaDaDistribuicao(sol);
    escreve('opcoesArmadura', tabelaOpcoes(sol));
    escreve('repDiagrama', FS.ResumoHorizontal.diagramaFlexao(r, Object.assign({ larguraGrafico: Painel.larguraCartao($('repDiagrama')) }, op)));
    escreve('repAvisos', (r.avisos || []).map(function (m) {
      return '<p class="aviso">' + G.html(Entrada.decimais(m, G.fmt)) + '</p>';
    }).join(''));
    escreve('repMarcha', FS.MarchaFlexao.html(r, op));
  }

  /* ------------------------------------------------ ligações */
  function escolher(tr) {
    var esp = marcado('modoAs') === 'esp';
    if (!esp) document.querySelector('input[name="modoAs"][value="barras"]').checked = true;
    $(esp ? 'diamEsp' : 'diamBarras').value = tr.getAttribute('data-diam');
    set(esp ? 'espacamento' : 'nBarras', Number(tr.getAttribute('data-qtd')));
    calcular();
  }
  function sincronizarMomentos(origem) {
    var gf = val('gammaF') || 1;
    if (origem === 'msd') set('msk', val('msd') / gf); else set('msd', val('msk') * gf);
  }
  function focar(id) {
    if (id === 'armadura') id = { barras: 'nBarras', esp: 'espacamento', area: 'asArea' }[marcado('modoAs')];
    var alvo = $(id); alvo.focus(); alvo.scrollIntoView({ block: 'center' });
  }

  function ligar() {
    var painel = document.querySelector('.painel');
    painel.addEventListener('input', function (ev) { if (ev.target.id) delete valoresExatos[ev.target.id]; }, true);
    painel.querySelectorAll('input[type="number"]').forEach(function (c) {
      c.addEventListener('blur', function () { if (c.value.trim() && Number.isFinite(val(c.id))) set(c.id, val(c.id)); });
    });

    $('fck').addEventListener('input', sincronizarBeta);
    $('betaXLim').addEventListener('input', function () { betaAuto = !$('betaXLim').value.trim(); if (!betaAuto) sincronizarBeta(); });
    $('betaXLim').addEventListener('blur', function () { if (betaAuto) { sincronizarBeta(); calcular(); } });

    /* afastamento d′ mantido ao editar h ou d; valor incoerente não é corrigido em silêncio */
    ['h', 'd', 'dl'].forEach(function (id) {
      $(id).addEventListener('input', function () {
        var g = Entrada.sincronizar({ h: val('h'), d: val('d'), dl: val('dl') }, id);
        if (id === 'd' && Number.isFinite(g.h)) set('h', g.h);
        if (id !== 'd' && Number.isFinite(g.d)) set('d', g.d);
        calcular();
      });
    });
    ['msd', 'msk', 'gammaF'].forEach(function (id) {
      $(id).addEventListener('input', function () { sincronizarMomentos(id); calcular(); });
    });
    ['fck', 'fyk', 'tipoAco', 'gammaC', 'gammaS', 'bw', 'bf', 'hf', 'betaXLim', 'norma', 'usarMin', 'usarDupla', 'tipoLaje', 'asPrincipal',
      'nBarras', 'diamBarras', 'nBarrasL', 'diamBarrasL', 'diamEsp', 'espacamento', 'asArea', 'aslArea'].forEach(function (id) {
      $(id).addEventListener('input', calcular);
    });
    document.querySelectorAll('input[name="modoAs"]').forEach(function (r) { r.addEventListener('change', calcular); });
    /* a laje é calculada por faixa de 1 m, com barras espaçadas; ao sair, volta o que havia antes */
    var antesDaLaje = null;
    document.querySelectorAll('input[name="secao"]').forEach(function (s) {
      s.addEventListener('change', function () {
        if (ehLaje()) {
          antesDaLaje = { bw: val('bw'), modoAs: marcado('modoAs') };
          set('bw', 100);
          /* na capacidade não há sugestão: sem espaçamento digitado, mantém o modo em uso */
          if (!capacidade() || $('espacamento').value.trim()) marcar('modoAs', 'esp');
        } else if (antesDaLaje) {
          if (val('bw') === 100) set('bw', antesDaLaje.bw);
          if (marcado('modoAs') === 'esp') marcar('modoAs', antesDaLaje.modoAs);
          antesDaLaje = null;
        }
        calcular();
      });
    });

    /* na capacidade não há sugestão: a que estava em uso vira valor digitado */
    var emprestado = null;
    document.querySelectorAll('input[name="operacao"]').forEach(function (o) {
      o.addEventListener('change', function () {
        if (capacidade() && ultimo) {
          var d = ultimo.dist, id = d.modoAs === 'barras' ? 'nBarras' : d.modoAs === 'esp' ? 'espacamento' : 'asArea';
          if (!$(id).value.trim()) { set(id, id === 'asArea' ? ultimo.r.As : d[id]); emprestado = { id: id, valor: $(id).value }; }
        } else if (!capacidade() && emprestado) {
          /* a sugestão levada para a capacidade volta a ser sugestão */
          if ($(emprestado.id).value === emprestado.valor) set(emprestado.id, NaN);
          emprestado = null;
        }
        calcular();
      });
    });
    $('btSugestao').addEventListener('click', function () { DISTRIBUICAO.forEach(function (id) { set(id, NaN); }); calcular(); });

    /* trocar a unidade é só apresentação */
    $('unidadeMomento').addEventListener('change', function () {
      ['msd', 'msk'].forEach(function (id) { set(id, Entrada.converter(val(id), unidadeAnterior, unidade())); });
      unidadeAnterior = unidade(); rotularUnidade();
      if (ultimo) render(); else calcular();
    });

    $('opcoesArmadura').addEventListener('click', function (ev) { var tr = ev.target.closest('tr[data-diam]'); if (tr) escolher(tr); });
    $('opcoesArmadura').addEventListener('keydown', function (ev) {
      var tr = ev.target.closest('tr[data-diam]');
      if (!tr || (ev.key !== 'Enter' && ev.key !== ' ')) return;
      ev.preventDefault(); var i = tr.rowIndex; escolher(tr);
      var nova = $('opcoesArmadura').querySelectorAll('tr')[i]; if (nova) nova.focus();
    });

    $('btRecalcular').addEventListener('click', calcular);
    $('btExportarPainel').addEventListener('click', function () { FS.Exportar.copiar(); });
    $('idElemento').addEventListener('input', pintaStatus);
    var espera; window.addEventListener('resize', function () { clearTimeout(espera); espera = setTimeout(function () { if (ultimo) render(); }, 150); });
    document.addEventListener('keydown', function (ev) {
      var campos = { F2: 'bw', F3: 'fck', F4: 'armadura', F5: capacidade() ? 'unidadeMomento' : 'msk' };
      if (campos[ev.key]) { ev.preventDefault(); focar(campos[ev.key]); }
      if (ev.key === 'F9') { ev.preventDefault(); calcular(); }
    });
  }
  function rotularUnidade() {
    document.querySelectorAll('[data-unidade-momento]').forEach(function (e) { e.textContent = rotuloMomento(); });
  }

  /* ------------------------------------------------ instalacao offline
     Registra o service worker, que guarda a ferramenta em cache e permite
     instala-la como aplicativo. So faz sentido sob http/https: aberta por
     duplo clique (file://) a pagina ja funciona sem rede, e o navegador
     nem permite service worker. */
  function registrarServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {
        /* sem cache offline; a ferramenta continua funcionando normalmente */
      });
    });
  }

  function bitolas(id, padrao) {
    $(id).innerHTML = Armadura.BITOLAS.map(function (b) { return '<option value="' + b + '">' + G.cota(b) + '</option>'; }).join('');
    $(id).value = String(padrao);
  }
  $('tipoLaje').innerHTML = FS.Laje.ORDEM.map(function (k) { return '<option value="' + k + '">' + FS.Laje.TIPOS[k].nome + '</option>'; }).join('');
  bitolas('diamBarras', 10); bitolas('diamBarrasL', 10); bitolas('diamEsp', 8);
  ligar();
  sincronizarBeta();
  ['msd', 'msk'].forEach(function (id) { set(id, Entrada.converter(val(id), 'tfm', unidade())); });
  unidadeAnterior = unidade();
  rotularUnidade();
  calcular();
  registrarServiceWorker();
})();
