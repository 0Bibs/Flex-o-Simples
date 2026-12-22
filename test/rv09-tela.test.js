/* RV09: a prancheta da tela alarga com a janela; a folha exportada nao muda. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = {};
for (const f of ['norma', 'flexao', 'entrada-flexao', 'verificacao-flexao', 'cisalhamento', 'verificacao-cisalhamento', 'resumo-horizontal'])
  new Function('globalThis', fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'))(S);
const { Flexao, VerificacaoFlexao, ResumoHorizontal: R, VerificacaoCisalhamento } = S.FS;
const viga = { norma: '2023', fck: 30, fyk: 500, tipoAco: 'A', gammaC: 1.4, gammaS: 1.15, gammaF: 1.4,
  secao: 'RET', bw: 20, bf: 80, hf: 10, h: 49, d: 45, dl: 4, Msd: 3.22, As: 0, Asl: 0, betaXLim: .45,
  armaduraDupla: true, usarArmaduraMinima: true };
const vt = { modo: 'AMBOS', operacao: 'verificar', fck: 30, fyk: 500, gammaC: 1.4, gammaS: 1.15, gammaF: 1.4,
  bw: 40, bwMin: 40, h: 50, d: 47.5, c1: 2.5, modelo: 'II', theta: 30, alpha: 90, refMin: 'bw/2',
  Vsd: 7, Tsd: 2.8, diamEstribo: 10, nRamos: 2, sAdotado: 8, aslEf: 10 };
const limpo = s => s.replace(/<[^>]*>/g, ' ');
const largura = s => +/viewBox="0 0 (\d+)/.exec(s)[1];

test('RV09: a tela larga desenha condicao, demanda e capacidade nas duas abas', () => {
  /* a 1a versao desta tabela quebrava e a aba caia, em silencio, no desenho antigo */
  for (const L of [1010, 1224, 1317, 1857, 2000]) {
    for (const m of [viga, { ...viga, secao: 'T', Msd: 28 }]) {
      const f = R.flexao(Flexao.dimensionar(m), { unidade: 'kgfm', norma: '2023', larguraTela: L });
      assert.equal(largura(f), L); assert.ok(!/NaN|undefined/.test(f));
      if (L >= 1317) for (const t of ['Condição', 'Demanda', 'Capacidade']) assert.ok(limpo(f).includes(t), t + ' ' + L);
    }
    const c = R.cisalhamento(VerificacaoCisalhamento.calcular(vt), { unidade: 'tf', larguraTela: L });
    assert.equal(largura(c), L); assert.ok(!/NaN|undefined/.test(c));
    assert.equal(limpo(c).includes('Condição'), L >= 1300);
  }
});
test('RV09: a largura da tela nao chega a folha de 165 mm', () => {
  const q = VerificacaoFlexao.verificar({ ...viga, As: 2 }), op = { unidade: 'tfm', norma: '2023' };
  const antes = R.flexao(q, op); R.flexao(q, { ...op, larguraTela: 1857 });
  assert.equal(largura(antes), 1000); assert.equal(R.flexao(q, op), antes);
  const c = VerificacaoCisalhamento.calcular(vt), a2 = R.cisalhamento(c, op); R.cisalhamento(c, { ...op, larguraTela: 1857 });
  assert.equal(largura(a2), 1000); assert.equal(R.cisalhamento(c, op), a2);
});
test('RV09: o rotulo da linha neutra cabe no concreto', () => {
  const rotulo = bw => /x = |LN/.exec(limpo(R.flexao(Flexao.dimensionar({ ...viga, bw, bf: bw, Msd: 2 }), { unidade: 'tfm' })).split('Bloco')[0].replace(/βx.*/, ''));
  assert.ok(limpo(R.flexao(Flexao.dimensionar({ ...viga, bw: 60 }), { unidade: 'tfm' })).includes('LN · x = '));
  assert.ok(!limpo(R.flexao(Flexao.dimensionar(viga), { unidade: 'tfm' })).includes('LN · x = '));
  assert.ok(rotulo(20));
});
test('RV09: aviso troca o ponto decimal sem corromper o item da norma', () => {
  const f = t => S.FS.EntradaFlexao.decimais(t, v => v.toFixed(2).replace('.', ','));
  assert.equal(f('x/d = 0.97 > 0.45 (NBR 6118 item 14.6.4.3).'), 'x/d = 0,97 > 0,45 (NBR 6118 item 14.6.4.3).');
  assert.equal(f('Vc = 12.3456 (item 17.4)'), 'Vc = 12,35 (item 17.4)');
  const r = Flexao.dimensionar({ ...viga, Msd: 32, armaduraDupla: false });
  const t = limpo(R.flexao(r, { unidade: 'tfm', norma: '2023' }));
  assert.ok(t.includes('14.6.4.3')); assert.ok(!/14,6/.test(t));
});
