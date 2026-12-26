/* RV12: armadura minima das lajes (NBR 6118, item 19.3.3.2, Tabela 19.1).
   Valores esperados por conta manual: h = 12, d = 9, bw = 100, C30, CA-50. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.join(__dirname, '..');
const S = {};
for (const f of ['norma', 'flexao', 'entrada-flexao', 'laje', 'verificacao-flexao', 'cisalhamento', 'verificacao-cisalhamento',
  'armadura', 'prancheta', 'resumo-horizontal', 'marcha-flexao'])
  new Function('globalThis', fs.readFileSync(path.join(raiz, 'js', f + '.js'), 'utf8'))(S);
const { Flexao, VerificacaoFlexao: V, Armadura: A, Laje: L, ResumoHorizontal: R, MarchaFlexao: M } = S.FS;
const base = { norma: '2023', fck: 30, fyk: 500, tipoAco: 'A', gammaC: 1.4, gammaS: 1.15, gammaF: 1.4, secao: 'RET',
  bw: 100, bf: 80, hf: 10, h: 12, d: 9, dl: 3, Msd: .3, betaXLim: .45, armaduraDupla: true, usarArmaduraMinima: true };
const faixa = { modoAs: 'esp', nBarras: NaN, diamBarras: 10, diamEsp: 8, espacamento: NaN, asArea: NaN, aslArea: NaN, nBarrasL: NaN, diamBarrasL: 10 };
const laje = (tipo, asPrincipal, x) => ({ ...base, laje: { tipo, asPrincipal }, ...x });
const perto = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
const op = (sol, x) => ({ unidade: 'kgfm', norma: '2023', ...sol.dist, dim: sol.dim, usarMin: true, armaduraDupla: true, ...x });
const texto = s => s.replace(/<\/(text|p|h3|li)>/g, '\n').replace(/<[^>]*>/g, '').replace(/&gt;/g, '>');

/* referencia: Md,min = 0,8·W0·fctk,sup resolvido com o d real */
const fctkSup = 1.3 * .3 * 30 ** (2 / 3) / 10, W0 = 100 * 12 ** 2 / 6, Mmin = .8 * W0 * fctkSup;
const tensao = .85 * 3 / 1.4, y = 9 - Math.sqrt(81 - 2 * Mmin / (tensao * 100)), REF = tensao * 100 * y / (50 / 1.15);

test('RV12: referencia das vigas, conta manual, maior que a taxa de 0,15 %', () => {
  perto(REF, 1.8973, 5e-3); assert.ok(REF > .0015 * 1200);
  perto(Flexao.dimensionar(base).asMin, REF, 1e-6);
});

test('RV12: os cinco casos da Tabela 19.1', () => {
  const esperado = { principal: REF, duas: .67 * REF, negativa: REF, borda: .67 * REF, secundaria: Math.max(.5 * REF, .2 * 5, .9) };
  assert.deepEqual(L.ORDEM.slice().sort(), Object.keys(esperado).sort());
  for (const k of L.ORDEM) perto(A.dimensionar(laje(k, 5)).asMin, esperado[k]);
});

test('RV12: na secundaria cada parcela pode governar e as tres escalam com a faixa', () => {
  const g = (p, x) => A.dimensionar(laje('secundaria', p, { Msd: 0, ...x })).laje.governa;
  assert.equal(g(8).id, 'principal'); perto(g(8).valor, 1.6);
  assert.equal(g(2).id, 'taxa'); perto(g(2).valor, .5 * REF);
  assert.equal(g(2, { h: 8, d: 6, dl: 2 }).id, 'absoluta'); perto(g(2, { h: 8, d: 6, dl: 2 }).valor, .9);
  perto(g(8, { bw: 50 }).valor, .8); perto(g(2, { h: 8, d: 6, dl: 2, bw: 50 }).valor, .45);
});

test('RV12: As,nec = max(As,calc ; As,min) e a resistencia nao muda', () => {
  const livre = Flexao.dimensionar({ ...base, usarArmaduraMinima: false });
  const d = A.dimensionar(laje('duas')); perto(d.asCalc, livre.asCalc, 1e-12); perto(d.As, Math.max(livre.asCalc, .67 * REF));
  const alto = { Msd: 1.5 }, m = A.dimensionar(laje('duas', 0, alto)); perto(m.As, Flexao.dimensionar({ ...base, ...alto }).As, 1e-12);
  const v = V.verificar({ ...laje('duas'), As: 2, Asl: 0 }), w = V.verificar({ ...base, As: 2, Asl: 0 }); perto(v.MRdTfm, w.MRdTfm, 1e-12);
});

test('RV12: 1,50 cm2 reprova como viga e atende nas duas direcoes', () => {
  const min = r => r.verificacoes.find(i => i.id === 'minima');
  const e = { ...base, As: 1.5, Asl: 0 }, viga = V.verificar(e), duas = V.verificar({ ...e, laje: { tipo: 'duas' } }), prin = V.verificar({ ...e, laje: { tipo: 'principal' } });
  assert.equal(min(viga).situacao, 'NÃO ATENDE'); assert.equal(min(prin).situacao, 'NÃO ATENDE');
  assert.equal(min(duas).situacao, 'ATENDE'); perto(min(duas).demanda, .67 * REF);
  assert.ok(!duas.avisos.some(a => /m[ií]nima/.test(a)), 'aviso de viga na laje: ' + duas.avisos);
  assert.equal(prin.avisos.filter(a => /menor que a armadura m/.test(a)).length, 1);
});

test('RV12: sem momento a laje mantem a minima; a viga continua sem area necessaria', () => {
  const s = A.resolver(laje('borda', 0, { Msd: 0 }), faixa, false); perto(s.dim.asCalc, 0); perto(s.dim.As, .67 * REF);
  assert.ok(s.r.As >= s.dim.As); perto(A.areas(s.r, s.r, op(s)).nec, .67 * REF);
  const v = Flexao.dimensionar({ ...base, Msd: 0 }); perto(v.As, 0);
});

test('RV12: sugestao ate 33 cm na secundaria e min(20 ; 2h) nas demais; digitado nao muda', () => {
  const s = A.resolver(laje('secundaria', 4, { Msd: 0 }), faixa, false); assert.equal(s.dist.espacamento, 33);
  assert.equal(A.resolver(laje('borda', 0, { Msd: 0 }), faixa, false).dist.espacamento, 20);
  assert.equal(A.resolver(laje('principal', 0, { h: 8, d: 6, dl: 2, Msd: .1 }), faixa, false).dist.espacamento, 16);
  const d = A.resolver(laje('secundaria', 4, { Msd: 0 }), { ...faixa, espacamento: 60 }, false); assert.equal(d.dist.espacamento, 60);
  assert.equal(R.avaliarFlexao(d.r, op(d)).situacao, 'NÃO ATENDE');
  for (const o of A.opcoes(laje('secundaria', 4, { Msd: 0 }), s.dim, faixa)) { assert.ok(o.s <= 33 && o.As >= s.dim.As - 1e-9); assert.equal(o.situacao, 'ATENDE'); }
});

test('RV12: minima desligada nao aumenta As, mas a verificacao continua apontando', () => {
  const s = A.resolver(laje('principal', 0, { Msd: .1, usarArmaduraMinima: false }), { ...faixa, modoAs: 'area' }, false);
  assert.ok(s.r.As < REF); assert.equal(R.avaliarFlexao(s.r, op(s, { usarMin: false })).situacao, 'NÃO ATENDE');
});

test('RV12: secundaria sem a principal e tipo desconhecido param com mensagem', () => {
  for (const v of [NaN, 0, undefined]) assert.throws(() => A.dimensionar(laje('secundaria', v)), /As,princ/);
  assert.throws(() => A.dimensionar(laje('outra')), /armadura da laje/);
});

test('RV12: folha e marcha mostram criterio, contas e item; viga sem vestigio de laje', () => {
  for (const k of L.ORDEM) for (const Msd of [0, .3, 2]) {
    const s = A.resolver(laje(k, 5, { Msd }), faixa, false), f = texto(R.flexao(s.r, op(s))), m = texto(M.html(s.r, op(s)));
    assert.ok(!/NaN|undefined|Infinity/.test(f + m), k); assert.ok(f.includes('19.3.3.2') && f.includes(L.TIPOS[k].nome), k);
    assert.ok(m.includes('Armadura mínima da laje') && m.includes('Tabela 19.1'), k);
  }
  const c = A.resolver(laje('duas'), { ...faixa, espacamento: 15 }, true); perto(c.r.asMin, .67 * REF);
  assert.ok(!/NaN|undefined/.test(texto(R.flexao(c.r, op(c))) + texto(M.html(c.r, op(c)))));
  const v = A.resolver(base, faixa, false), tv = texto(R.flexao(v.r, op(v))) + texto(M.html(v.r, op(v)));
  assert.ok(!/19\.1|19\.3\.3\.2|As,ref|laje/i.test(tv.replace(/item 20\.1/g, '')), 'viga cita laje');
});
