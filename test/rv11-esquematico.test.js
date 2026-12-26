/* RV11: esquematico As,adotado > As,calc > As,min, sugestao de distribuicao e
   marcha de calculo. Valores esperados por conta manual. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.join(__dirname, '..');
const S = {};
for (const f of ['norma', 'flexao', 'entrada-flexao', 'verificacao-flexao', 'cisalhamento', 'verificacao-cisalhamento',
  'armadura', 'prancheta', 'resumo-horizontal', 'marcha-flexao'])
  new Function('globalThis', fs.readFileSync(path.join(raiz, 'js', f + '.js'), 'utf8'))(S);
const { Flexao, VerificacaoFlexao: V, VerificacaoCisalhamento: C, Armadura: A, ResumoHorizontal: R, MarchaFlexao: M } = S.FS;
const viga = { norma: '2023', fck: 30, fyk: 500, tipoAco: 'A', gammaC: 1.4, gammaS: 1.15, gammaF: 1.4, secao: 'RET',
  bw: 20, bf: 80, hf: 10, h: 49, d: 45, dl: 4, Msd: 3.22, betaXLim: .45, armaduraDupla: true, usarArmaduraMinima: true };
const vazio = { modoAs: 'barras', nBarras: NaN, diamBarras: 10, diamEsp: 8, espacamento: NaN, asArea: NaN, aslArea: NaN, nBarrasL: NaN, diamBarrasL: 10 };
const perto = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
const linhas = s => s.replace(/<\/text>/g, '\n').replace(/<[^>]*>/g, '').replace(/&gt;/g, '>');
const op = (sol, x) => ({ unidade: 'kgfm', norma: '2023', modoAs: 'barras', ...sol.dist, dim: sol.dim, ...x });

test('RV11: campo vazio vira sugestao que cobre As,nec com a menor quantidade', () => {
  const s = A.resolver(viga, vazio, false);
  /* As,calc = 1,68; 1 barra de 10 = 0,785: 3 barras = 2,356 cm2 */
  perto(s.dim.asCalc, 1.68, .005); assert.equal(s.dist.nBarras, 3); assert.ok(s.dist.sugerido); perto(s.r.As, 2.356, .001);
  assert.equal(s.r.atendimentoSecao, 'ATENDE');
  /* espacamento: 100 x 0,503/4,20 = 11,97 -> 11,5 cm */
  const l = A.resolver({ ...viga, bw: 100, h: 20, d: 15, dl: 5, Msd: 2.65 }, { ...vazio, modoAs: 'esp' }, false);
  assert.equal(l.dist.espacamento, 11.5); assert.equal(l.r.atendimentoSecao, 'ATENDE');
});
test('RV11: o que foi digitado nunca e trocado, mesmo insuficiente', () => {
  const s = A.resolver({ ...viga, Msd: 6 }, { ...vazio, nBarras: 3 }, false);
  assert.equal(s.dist.nBarras, 3); assert.equal(s.dist.sugerido, false); assert.equal(s.r.atendimentoSecao, 'NÃO ATENDE');
  assert.equal(A.resolver(viga, { ...vazio, nBarras: 0 }, false).r.As, 0, 'zero digitado nao e vazio');
});
test('RV11: na armadura dupla a sugestao de As′ mantem a ductilidade em todas as bitolas', () => {
  /* adotar As acima do calculado aprofunda a linha neutra; a 1a versao reprovava por 1e-9 */
  for (const Msd of [22, 25, 30, 35]) {
    const e = { ...viga, Msd }, dim = Flexao.dimensionar(e);
    for (const modoAs of ['barras', 'area']) {
      const s = A.resolver(e, { ...vazio, modoAs, diamBarras: 20, asArea: modoAs === 'area' ? dim.As * 1.1 : NaN }, false);
      assert.equal(s.r.atendimentoSecao, 'ATENDE', modoAs + ' ' + Msd); assert.ok(s.r.betaX <= .45 + 1e-10);
    }
    for (const o of A.opcoes(e, dim, vazio)) if (o.As + o.Asl <= dim.asMax) assert.equal(o.situacao, 'ATENDE', Msd + ' Ø ' + o.diam);
  }
});
test('RV11: a tabela de opcoes informa a situacao que resulta de adotar a linha', () => {
  const e = { ...viga, Msd: 25 }, dim = Flexao.dimensionar(e), d = { ...vazio, nBarrasL: 0 };
  for (const o of A.opcoes(e, dim, d)) {
    const s = A.resolver(e, { ...d, diamBarras: o.diam, nBarras: o.n }, false);
    assert.equal(o.situacao, s.r.atendimentoSecao); assert.equal(o.situacao, 'NÃO ATENDE', 'sem As′ a ductilidade reprova');
  }
});
test('RV11: o esquematico ordena as tres areas e nomeia o que governa', () => {
  const casos = [[{}, vazio, 'As,adotado > As,calc > As,mín', 'calc'], [{ Msd: .8 }, vazio, 'As,adotado > As,mín > As,calc', 'min'],
    [{ Msd: 6 }, { ...vazio, nBarras: 3 }, 'As,calc > As,adotado > As,mín', 'calc'], [{ Msd: 6 }, { ...vazio, nBarras: 1 }, 'As,calc > As,mín > As,adotado', 'calc']];
  for (const [x, d, texto, gov] of casos) {
    const s = A.resolver({ ...viga, ...x }, d, false), a = A.areas(s.r, s.r, op(s));
    assert.equal(a.texto, texto); assert.equal(a.governa, gov); perto(a.nec, Math.max(s.dim.asCalc, s.r.asMin), 1e-9);
    const t = linhas(R.flexao(s.r, op(s))); assert.ok(t.includes(texto), t.slice(0, 400)); assert.ok(t.includes('As,nec = '));
  }
});
test('RV11: capacidade e secao sem solucao nao inventam As,calc', () => {
  const c = A.resolver({ ...viga, Msd: NaN }, { ...vazio, nBarras: 3 }, true);
  assert.equal(c.dim, null); assert.deepEqual(A.areas(c.r, c.r, op(c)).itens.map(i => i.id), ['adotado', 'min']);
  const f = A.resolver({ ...viga, Msd: 60, armaduraDupla: false }, vazio, false), a = A.areas(f.r, f.r, op(f));
  assert.ok(a.falha); assert.equal(a.nec, null); assert.ok(!a.itens.some(i => i.id === 'calc')); assert.notEqual(f.r.atendimentoSecao, 'ATENDE');
});
test('RV11: a tabela diz por que uma opcao reprova; referencia sem solucao nao e chamada de sugestao', () => {
  /* 2 Ø 32 = 16,08 cm2 sem A′s: Rst = 699 kN, y = 699/(1,821 x 20) = 19,2, x = 24, x/d = 0,53 > 0,45 */
  const o = A.opcoes(viga, Flexao.dimensionar(viga), vazio).map(x => ({ ...x, rotulo: x.n + ' Ø ' + x.diam }));
  assert.equal(A.motivos(o), 'ductilidade (2 Ø 32)');
  const f = A.resolver({ ...viga, Msd: 60, armaduraDupla: false }, vazio, false), t = linhas(R.flexao(f.r, op(f)));
  assert.ok(t.includes('(referência)')); assert.ok(!t.includes('(sugestão)')); assert.ok(t.includes('sem solução nesta seção'));
});
test('RV11: espaco livre e limite, conta manual', () => {
  /* 20 - 2x4 = 12 entre eixos extremos; 2 vaos de 6 menos 1 cm de barra = 5 */
  perto(A.espacoLivre(20, 4, 3, 10), 5, 1e-9); assert.equal(A.espacoLivre(20, 4, 1, 10), null);
  perto(A.livreMinimo(10), 2.28, 1e-9); perto(A.livreMinimo(25), 2.5, 1e-9);
});
test('RV11: a marcha repete os numeros do motor e a conta fecha', () => {
  for (const x of [{}, { Msd: .8 }, { Msd: 25 }, { secao: 'T', Msd: 42 }, { Msd: 0 }, { Msd: 60, armaduraDupla: false }]) {
    const s = A.resolver({ ...viga, ...x }, vazio, false), copia = JSON.stringify(s.r), t = M.html(s.r, op(s)).replace(/<[^>]*>/g, '');
    assert.equal(JSON.stringify(s.r), copia); assert.ok(!/NaN|undefined|Infinity/.test(t), JSON.stringify(x));
    assert.ok(t.includes((s.r.MRdTfm * 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })), 'MRd ' + JSON.stringify(x));
  }
  /* 3 Ø 10: Rst = 2,356 x 43,478 = 102,4 kN; y = Rst/(alfac fcd bw) = 2,81; z = 45 - 1,41 = 43,59; MRd = 44,66 kN.m */
  const r = A.resolver(viga, vazio, false).r; perto(r.MRdTfm, 4.466, .001);
});
test('RV11: cortante e torcao trazem calc, min, nec e adotado na mesma base', () => {
  const e = { modo: 'AMBOS', operacao: 'dimensionar', fck: 30, fyk: 500, gammaC: 1.4, gammaS: 1.15, gammaF: 1.4, bw: 40, bwMin: 40, h: 50,
    d: 47.5, c1: 2.5, modelo: 'I', theta: 45, alpha: 90, refMin: 'bw/2', Vsd: 21, Tsd: 2.8, diamEstribo: 6.3, nRamos: 2, aslEf: 8 };
  for (const modo of ['CORTANTE', 'TORCAO', 'AMBOS']) {
    const r = C.calcular({ ...e, modo }), g = R.gruposCis(r), a = g[0];
    /* D/C do criterio do motor = necessaria/adotada do esquematico */
    perto(a.nec / a.adotado, r.verificacoes.find(v => v.id === 'transversal').razao, 1e-9);
    assert.equal(g.length, modo === 'CORTANTE' ? 1 : 2); assert.ok(a.itens.every((i, k, l) => !k || l[k - 1].valor >= i.valor));
  }
});
test('RV11: fonte Arial Narrow na folha, na tela e na memoria; nada de Segoe UI', () => {
  const s = A.resolver(viga, vazio, false); assert.match(R.flexao(s.r, op(s)), /Arial Narrow/);
  for (const f of ['css/styles.css', 'css/painel-flexao.css', 'css/painel-cisalhamento.css', 'js/painel-flexao.js', 'js/painel-cisalhamento.js',
    'js/resumo-horizontal.js', 'js/prancheta.js', 'js/exportar.js']) assert.ok(!/Segoe UI/.test(fs.readFileSync(path.join(raiz, f), 'utf8')), f);
});
test('RV11: as duas abas carregam a prancheta antes do resumo e declaram a mesma revisao', () => {
  for (const p of ['index.html', 'cisalhamento/index.html']) {
    const h = fs.readFileSync(path.join(raiz, p), 'utf8'), pos = n => h.indexOf('js/' + n + '.js"');
    assert.ok(pos('armadura') > 0 && pos('armadura') < pos('prancheta') && pos('prancheta') < pos('resumo-horizontal'), p);
    assert.ok(h.includes('RV12')); assert.ok(!/RV1[01]/.test(h));
    const ids = [...h.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length, 'id repetido em ' + p);
    for (const [, alvo] of h.matchAll(/\bfor="([^"]+)"/g)) assert.ok(ids.includes(alvo), p + ' for=' + alvo);
  }
});
