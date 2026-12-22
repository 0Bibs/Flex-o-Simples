/* ---------------------------------------------------------------------------
   Flexão Simples — interface da aba Cortante/Torção

   Mesmo fluxo da aba Flexão: a ferramenta calcula a armadura; o usuário
   escolhe Ø, ramos e espaçamento. Espaçamento vazio = sugestão. A armadura
   longitudinal de torção não é sugerida: vazia, a verificação fica pendente.
   --------------------------------------------------------------------------- */
(function () {
  'use strict';
  var FS = window.FS, P = FS.PainelCisalhamento, G = FS.Prancheta, exatos = Object.create(null), ultimo = null, unidadeAnterior = 'tf';
  var BITOLAS = [5, 6.3, 8, 10, 12.5, 16];

  function $(id) { return document.getElementById(id); }
  function escreve(id, html) { $(id).innerHTML = html; }
  function valor(id) { return Object.prototype.hasOwnProperty.call(exatos, id) ? exatos[id] : FS.EntradaFlexao.numero($(id).value); }
  function set(id, x) {
    if (!Number.isFinite(x)) { delete exatos[id]; $(id).value = ''; return; }
    exatos[id] = x;
    $(id).value = /^[vt]s[dk]$/.test(id) ? x !== 0 && Math.abs(x) < .005 ? x.toExponential(2) : x.toFixed(2) : String(Number(x.toFixed(2)));
  }
  function fator(u) { return u === 'kgf' ? 1000 : u === 'kn' ? 10 : 1; }
  function modo() { return document.querySelector('input[name="modo"]:checked').value; }
  function op() { return { elemento: $('idElemento').value, norma: $('norma').value, unidade: $('unidadeEsforcos').value }; }

  function entrada() {
    var u = fator(op().unidade);
    return { modo: modo(), operacao: $('sAdotado').value.trim() ? 'verificar' : 'dimensionar',
      fck: valor('fck'), fyk: valor('fyk'), gammaC: valor('gammaC'), gammaS: valor('gammaS'), gammaF: valor('gammaF'),
      bw: valor('bw'), bwMin: valor('bwMin'), h: valor('h'), d: valor('d'), c1: valor('c1'),
      modelo: $('modelo').value, theta: valor('theta'), alpha: valor('alpha'), refMin: $('refMin').value,
      Vsd: valor('vsd') / u, Tsd: valor('tsd') / u, aslEf: valor('aslEf'),
      diamEstribo: Number($('diamEstribo').value), nRamos: valor('nRamos'), sAdotado: valor('sAdotado') };
  }
  function validar(e) {
    var a = [], nome = { bwMin: 'bw,mín', gammaC: 'γc', gammaS: 'γs', gammaF: 'γf' };
    ['bw', 'bwMin', 'h', 'd', 'fck', 'fyk', 'gammaC', 'gammaS', 'gammaF'].forEach(function (id) { if (!(e[id] > 0)) a.push('Informe ' + (nome[id] || id) + ' maior que zero.'); });
    if (e.d >= e.h) a.push('d deve ser menor que h.');
    if (e.bwMin > e.bw) a.push('bw,mín não pode superar bw.');
    if (e.fck < 10 || e.fck > 90) a.push('fck deve estar entre 10 e 90 MPa.');
    if (!Number.isInteger(e.nRamos) || e.nRamos < 2 || e.nRamos > 40) a.push('Informe de 2 a 40 ramos, em número inteiro.');
    a = a.concat(FS.Norma.criticaMateriais(e).erros);
    if (!(e.c1 > 0 && e.c1 < e.bw / 2)) a.push('Informe c₁ positivo e menor que metade de bw.');
    if (e.modelo === 'II' && !(e.theta >= 30 && e.theta <= 45)) a.push('θ deve estar entre 30° e 45°.');
    if (!(e.alpha >= 45 && e.alpha <= 90)) a.push('α deve estar entre 45° e 90°.');
    if (e.modo !== 'CORTANTE') {
      if (e.alpha !== 90) a.push('A verificação de torção implementada exige estribos fechados com α = 90°.');
      if (e.c1 > 0 && e.c1 < e.bw / 2 && e.c1 >= Math.min(e.bw, e.h) / 4) a.push('Na torção, c₁ deve ser menor que um quarto da menor dimensão da seção.');
      if (!(e.Tsd >= 0)) a.push('Informe TSd não negativo; vazio não equivale a zero.');
      if ($('aslEf').value.trim() && !(e.aslEf >= 0)) a.push('Asl não pode ser negativa.');
    }
    if (e.modo !== 'TORCAO' && !(e.Vsd >= 0)) a.push('Informe VSd não negativo; vazio não equivale a zero.');
    if (e.operacao === 'verificar' && !(e.sAdotado > 0)) a.push('Informe o espaçamento com valor positivo.');
    return a;
  }

  /* ------------------------------------------------ cálculo */
  function calcular() {
    var e = entrada(), c = document.body.classList;
    c.toggle('modo-v', e.modo !== 'TORCAO'); c.toggle('modo-t', e.modo !== 'CORTANTE');
    $('theta').disabled = e.modelo !== 'II';
    var erros = validar(e); if (erros.length) return invalidar(erros);
    try { ultimo = { r: FS.VerificacaoCisalhamento.calcular(e), e: e }; } catch (err) { return invalidar([err.message]); }
    render();
  }
  function estado(valido) {
    $('relatorio').setAttribute('data-calculo-valido', String(valido));
    ['btBaixarImagem', 'btCopiarImagem', 'btBaixarSvg', 'btRelatorioCompleto', 'btExportarPainel'].forEach(function (id) { if ($(id)) $(id).disabled = !valido; });
    document.querySelector('.cartoes').hidden = !valido;
  }
  function invalidar(erros) {
    ultimo = null; estado(false); P.atualizar(null, op(), erros);
    document.querySelectorAll('.painel output').forEach(function (o) { o.textContent = '—'; o.removeAttribute('data-situacao'); });
    ['opcoesArmadura', 'repDiagrama', 'notaDistribuicao'].forEach(function (id) { escreve(id, ''); });
    sugestoes(null);
    escreve('faixaResultado', '<div class="aviso aviso-erro" role="alert"><strong>Corrija os dados para calcular:</strong><ul>' +
      erros.map(function (m) { return '<li>' + G.html(m.replace(/<[^>]*>/g, '')) + '</li>'; }).join('') + '</ul></div>');
    pintaStatus();
  }

  /* ------------------------------------------------ apresentação */
  function pintaStatus() {
    var r = ultimo && ultimo.r, s = r ? r.atendimento : 'ERRO', nome = $('idElemento').value.trim(), u = op().unidade, g = r && r.governante;
    var selo = $('statusSit'); selo.textContent = r ? s : 'DADOS INVÁLIDOS'; selo.setAttribute('data-situacao', s);
    $('statusEsq').textContent = 'Flexão Simples 1.2.0 / RV11' + (nome ? ' · ' + nome : '');
    $('statusInd').textContent = g && Number.isFinite(g.razao) ? 'D/C = ' + G.fmt(g.razao) + ' · governa: ' + g.nome.toLowerCase() : '';
    $('statusDir').textContent = (u === 'kgf' ? 'kgf · kgf·m' : u === 'kn' ? 'kN · kN·m' : 'tf · tf·m') + ' · cm · MPa';
  }
  function sugestoes(r) {
    var s = $('sAdotado'), vazio = s.value.trim() === '';
    s.placeholder = r && vazio ? G.cota(r.sAdotado) : ''; s.classList.toggle('sugerido', !!r && vazio);
    $('aslEf').placeholder = r && r.torcao ? '≥ ' + G.fmt(r.torcao.aslTotal) : 'informe';
    $('btSugestao').disabled = vazio;
  }
  /* uma linha por bitola, com o número de ramos do painel */
  function tabelaOpcoes(e, r) {
    var falhas = [], linhas = BITOLAS.map(function (b) {
      var x; try { x = FS.VerificacaoCisalhamento.calcular(Object.assign({}, e, { operacao: 'dimensionar', diamEstribo: b })); } catch (err) { return ''; }
      falhas.push({ rotulo: 'Ø ' + G.cota(b), falhas: x.verificacoes.filter(function (v) { return v.situacao === 'NÃO ATENDE'; }).map(function (v) { return v.nome || v.titulo; }) });
      var rot = 'Ø ' + G.cota(b) + ' c/ ' + G.cota(x.sAdotado), atual = r.diamEstribo === b && Math.abs(r.sAdotado - x.sAdotado) < 1e-9, nec = x.demandaPorRamoM;
      return '<tr tabindex="0" data-diam="' + b + '" data-s="' + x.sAdotado + '"' + (atual ? ' class="atual" aria-current="true"' : '') + ' title="Adotar ' + rot + '"><td>' + rot + (x.sAdotado < 5 ? ' <span class="sit" data-situacao="PENDENTE">fechado</span>' : '') + '</td><td>' + G.fmt(x.disponivelPorRamoM) + '</td><td>' + (nec > 0 ? '+' + G.fmt((x.disponivelPorRamoM / nec - 1) * 100, 0) + ' %' : '—') + '</td><td>' + G.fmt(nec / x.disponivelPorRamoM) + '</td><td>' +
        G.cota(x.sMax) + ' cm</td><td><span class="sit" data-situacao="' + x.atendimento + '">' + x.atendimento + '</span></td></tr>';
    }).join(''), motivo = FS.Armadura.motivos(falhas);
    return '<table class="opcoes"><thead><tr><th>' + r.nRamos + ' ramos</th><th>cm²/m por ramo</th><th>Folga</th><th>D/C</th><th>' + G.html('s,máx') + '</th><th>Situação</th></tr></thead><tbody>' + linhas + '</tbody></table>' + (motivo ? '<p class="nota">Não atende: ' + G.html(motivo) + '.</p>' : '');
  }
  function larguraCartao() { return Math.max(480, Math.min(1700, Math.round($('repDiagrama').clientWidth / .9))); }
  function render() {
    var r = ultimo.r, g = FS.ResumoHorizontal.gruposCis(r), a = g[0], pre = a.rotNec.replace(/,nec$/, ''), v = {};
    estado(true); escreve('faixaResultado', ''); P.atualizar(r, op()); pintaStatus();
    a.itens.forEach(function (i) { v[i.id] = i.valor; });
    escreve('refArea', G.html(a.sub));
    [['Calc', 'calc', v.calc], ['Min', 'mín', v.min], ['Nec', 'nec', a.nec], ['Adotado', 'adotado', a.adotado]].forEach(function (k) { escreve('sim' + k[0], G.html(pre + ',' + k[1])); $('out' + k[0]).textContent = G.fmt(k[2]); });
    var tr = r.verificacoes.filter(function (c) { return c.id === 'transversal'; })[0]; $('outAdotado').setAttribute('data-situacao', tr.situacao);
    $('outAslNec').textContent = r.torcao ? G.fmt(r.torcao.aslTotal) : '—';
    sugestoes(r);
    var ramos = r.verificacoes.filter(function (c) { return c.id === 'ramos'; })[0], ruim = !!ramos && ramos.situacao === 'NÃO ATENDE', n = $('notaDistribuicao');
    n.innerHTML = G.html(ramos && ramos.razao !== null ? 'Ramos a st = ' + G.fmt(r.stRamos) + (ruim ? ' > ' : ' ≤ ') + 'st,máx = ' + G.fmt(r.stMax) + ' cm' + (ruim ? '. Aumente o número de ramos.' : '.') : ''); n.classList.toggle('alerta', ruim);
    escreve('opcoesArmadura', tabelaOpcoes(ultimo.e, r));
    escreve('repDiagrama', FS.ResumoHorizontal.diagramaCisalhamento(r, { larguraGrafico: larguraCartao() }));
  }

  /* ------------------------------------------------ ligações */
  function sincronizar(id) {
    var gf = valor('gammaF');
    if (id === 'vsk' || id === 'gammaF') set('vsd', valor('vsk') * gf); else if (id === 'vsd') set('vsk', valor('vsd') / gf);
    if (id === 'tsk' || id === 'gammaF') set('tsd', valor('tsk') * gf); else if (id === 'tsd') set('tsk', valor('tsd') / gf);
  }
  function rotularUnidade() {
    var u = op().unidade;
    document.querySelectorAll('[data-forca]').forEach(function (el) { el.textContent = u === 'kgf' ? 'kgf' : u === 'kn' ? 'kN' : 'tf'; });
    document.querySelectorAll('[data-torque]').forEach(function (el) { el.textContent = u === 'kgf' ? 'kgf·m' : u === 'kn' ? 'kN·m' : 'tf·m'; });
  }
  function escolher(tr) { $('diamEstribo').value = tr.getAttribute('data-diam'); set('sAdotado', Number(tr.getAttribute('data-s'))); calcular(); }
  function focar(id) { var alvo = $(id); alvo.focus(); alvo.scrollIntoView({ block: 'center' }); }

  $('diamEstribo').innerHTML = BITOLAS.map(function (d) { return '<option value="' + d + '">' + G.cota(d) + '</option>'; }).join(''); $('diamEstribo').value = '6.3';
  document.querySelector('.painel').addEventListener('input', function (ev) { delete exatos[ev.target.id]; }, true);
  document.querySelectorAll('.painel input[type="number"]').forEach(function (el) { el.addEventListener('blur', function () { if (el.value.trim() && Number.isFinite(valor(el.id))) set(el.id, valor(el.id)); }); });
  ['fck', 'fyk', 'gammaC', 'gammaS', 'bw', 'bwMin', 'h', 'd', 'c1', 'modelo', 'theta', 'alpha', 'refMin', 'diamEstribo', 'nRamos', 'norma', 'sAdotado', 'aslEf'].forEach(function (id) { $(id).addEventListener('input', calcular); });
  ['vsd', 'vsk', 'tsd', 'tsk', 'gammaF'].forEach(function (id) { $(id).addEventListener('input', function () { sincronizar(id); calcular(); }); });
  document.querySelectorAll('input[name="modo"]').forEach(function (el) { el.addEventListener('change', calcular); });
  $('unidadeEsforcos').addEventListener('change', function () {
    var nova = op().unidade;
    ['vsd', 'vsk', 'tsd', 'tsk'].forEach(function (id) { set(id, valor(id) / fator(unidadeAnterior) * fator(nova)); });
    unidadeAnterior = nova; rotularUnidade(); if (ultimo) render(); else calcular();
  });
  $('btSugestao').addEventListener('click', function () { set('sAdotado', NaN); calcular(); });
  $('opcoesArmadura').addEventListener('click', function (ev) { var tr = ev.target.closest('tr[data-diam]'); if (tr) escolher(tr); });
  $('opcoesArmadura').addEventListener('keydown', function (ev) {
    var tr = ev.target.closest('tr[data-diam]'); if (!tr || (ev.key !== 'Enter' && ev.key !== ' ')) return;
    ev.preventDefault(); var i = tr.rowIndex; escolher(tr); var nova = $('opcoesArmadura').querySelectorAll('tr')[i]; if (nova) nova.focus();
  });
  $('idElemento').addEventListener('input', function () { if (ultimo) P.atualizar(ultimo.r, op()); pintaStatus(); });
  $('btRecalcular').addEventListener('click', calcular);
  $('btExportarPainel').addEventListener('click', function () { FS.Exportar.copiar(); });
  var espera; window.addEventListener('resize', function () { clearTimeout(espera); espera = setTimeout(function () { if (ultimo) render(); }, 150); });
  document.addEventListener('keydown', function (ev) {
    var campos = { F2: 'bw', F3: 'fck', F4: 'sAdotado', F5: modo() === 'TORCAO' ? 'tsk' : 'vsk' };
    if (campos[ev.key]) { ev.preventDefault(); focar(campos[ev.key]); }
    if (ev.key === 'F9') { ev.preventDefault(); calcular(); }
  });
  ['vsd', 'vsk', 'tsd', 'tsk'].forEach(function (id) { set(id, valor(id) * fator(op().unidade)); }); unidadeAnterior = op().unidade;
  rotularUnidade(); calcular();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) window.addEventListener('load', function () { navigator.serviceWorker.register('../sw.js').catch(function () {}); });
})();
