/* RV10: verificacoes de estribo (item 18.3.3.2) e critica das entradas de
   material. Valores esperados por conta manual. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = {};
for (const f of ['norma', 'flexao', 'entrada-flexao', 'verificacao-flexao', 'cisalhamento', 'verificacao-cisalhamento', 'armadura', 'prancheta', 'resumo-horizontal'])
  new Function('globalThis', fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'))(S);
const { Norma, Flexao, VerificacaoCisalhamento: C, ResumoHorizontal: R } = S.FS;
const cis = x => C.calcular({ modo: 'CORTANTE', operacao: 'dimensionar', fck: 30, fyk: 500, gammaC: 1.4, gammaS: 1.15,
  gammaF: 1.4, bw: 40, bwMin: 40, h: 50, d: 47.5, c1: 2.5, modelo: 'I', theta: 45, alpha: 90, refMin: 'bw/2',
  Vsd: 7, Tsd: 2, diamEstribo: 6.3, nRamos: 2, aslEf: 20, ...x });
const item = (r, id) => r.verificacoes.find(v => v.id === id);
const perto = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
const viga = { norma: '2023', fck: 30, fyk: 500, tipoAco: 'A', gammaC: 1.4, gammaS: 1.15, gammaF: 1.4, secao: 'RET',
  bw: 20, bf: 80, hf: 10, d: 45, dl: 4, Msd: 3.22, As: 2, Asl: 0, armaduraDupla: true, usarArmaduraMinima: true };

test('RV10: distancia entre ramos, conta manual', () => {
  /* face ao eixo do ramo: 2,5 - (2,0 + 0,63)/2 = 1,185; st = 40 - 2 x 1,185 = 37,63 cm */
  const r = cis(); perto(r.stRamos, 37.63, 1e-9);
  /* VSd = 70 kN <= 0,2 VRd2 (967 kN): st,max = d = 47,5 cm */
  perto(r.stMax, 47.5, 1e-9); assert.equal(item(r, 'ramos').situacao, 'ATENDE');
  perto(cis({ nRamos: 4 }).stRamos, 37.63 / 3, 1e-9);
});
test('RV10: com VSd > 0,2 VRd2 o limite cai para 0,6d e dois ramos nao bastam', () => {
  /* 0,2 x 967,4 = 193,5 kN: 193 fica no limite antigo; 194 muda para 0,6 x 47,5 = 28,5 cm */
  assert.equal(cis({ Vsd: 19.3 }).stMax, 47.5);
  const r = cis({ Vsd: 19.4 }); perto(r.stMax, 28.5, 1e-9);
  assert.equal(item(r, 'ramos').situacao, 'NÃO ATENDE'); assert.equal(r.atendimento, 'NÃO ATENDE');
  assert.ok(r.avisos.some(a => a.includes('ao menos 3 ramos')), r.avisos.join('|'));
  assert.equal(item(cis({ Vsd: 19.4, nRamos: 3 }), 'ramos').situacao, 'ATENDE');
});
test('RV10: a faixa 100 x 20 com 2 ramos deixa de ser aprovada, e o numero sugerido resolve', () => {
  const f = { bw: 100, bwMin: 100, h: 20, d: 16, Vsd: 10 }, r = cis(f);
  /* 100 - 2 x 1,185 = 97,63 > 16; 97,63/16 = 6,1 vaos: 7 vaos, 8 ramos */
  perto(r.stRamos, 97.63, 1e-9); assert.equal(r.atendimento, 'NÃO ATENDE');
  const n = +/ao menos (\d+) ramos/.exec(r.avisos.join())[1]; assert.equal(n, 8);
  assert.equal(item(cis({ ...f, nRamos: n }), 'ramos').situacao, 'ATENDE');
  assert.equal(item(cis({ ...f, nRamos: n - 1 }), 'ramos').situacao, 'NÃO ATENDE');
});
test('RV10: so torcao nao tem limite entre ramos; sem c1 a verificacao fica pendente', () => {
  assert.equal(item(cis({ modo: 'TORCAO' }), 'ramos'), undefined);
  assert.ok(item(cis({ modo: 'AMBOS' }), 'ramos'));
  assert.equal(cis({ c1: NaN }).atendimento, 'PENDENTE');
});
test('RV10: diametro do estribo ate bw/10, pela menor largura da alma', () => {
  assert.equal(item(cis({ bw: 12, bwMin: 12, h: 40, d: 36, Vsd: 3, diamEstribo: 16 }), 'diametro').situacao, 'NÃO ATENDE');
  assert.equal(item(cis({ bw: 12.5, bwMin: 12.5, h: 40, d: 36, Vsd: 3, diamEstribo: 12.5 }), 'diametro').situacao, 'ATENDE');
  assert.equal(item(cis({ bw: 20, bwMin: 12, h: 40, d: 36, Vsd: 3, diamEstribo: 12.5 }), 'diametro').situacao, 'NÃO ATENDE');
});
test('RV10: gama menor que 1 e recusado; fck abaixo de C20 calcula com aviso', () => {
  const k = x => Norma.criticaMateriais({ fck: 30, gammaC: 1.4, gammaS: 1.15, ...x });
  assert.equal(k({ gammaC: 0.99 }).erros.length, 1); assert.equal(k({ gammaS: 0.9 }).erros.length, 1);
  assert.deepEqual(k({ gammaC: 1, gammaS: 1, fck: 20 }), { erros: [], avisos: [] });
  assert.equal(k({ fck: 19.9 }).avisos.length, 1);
  for (const r of [Flexao.dimensionar({ ...viga, fck: 15 }), Flexao.verificar({ ...viga, fck: 15 }), cis({ fck: 15 })])
    assert.equal(r.avisos.filter(a => a.includes('8.2.1')).length, 1);
  const folha = R.flexao(Flexao.dimensionar({ ...viga, fck: 15 }), { unidade: 'tfm' }).replace(/<[^>]*>/g, ' ');
  assert.equal(folha.split('8.2.1').length, 2, 'o aviso chega a folha uma unica vez');
});
test('RV10: a folha traz as duas verificacoes novas', () => {
  for (const op of [{ unidade: 'tf' }, { unidade: 'tf', larguraTela: 1317 }]) {
    const t = R.cisalhamento(cis({ Vsd: 19.4 }), op).replace(/<[^>]*>/g, '');
    for (const x of ['Diâmetro do estribo', 'Distância entre ramos', 'st,máx = 28,50']) assert.ok(t.includes(x), x);
    assert.ok(!/NaN|undefined/.test(t));
  }
});
