/* RV09: correcoes normativas dos motores. Os valores esperados vem de conta
   manual ou de equilibrio, nunca de ida e volta no proprio motor: foi o
   fechamento consigo mesmo que escondeu o erro de tg/cotg ate a RV08. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/norma.js');
require('../js/flexao.js');
require('../js/verificacao-flexao.js');
require('../js/cisalhamento.js');
require('../js/verificacao-cisalhamento.js');
const { Norma, Flexao, VerificacaoFlexao, Cisalhamento, VerificacaoCisalhamento } = globalThis.FS;

const viga = (x) => ({ norma: '2023', fck: 30, fyk: 500, tipoAco: 'A', gammaC: 1.4, gammaS: 1.15,
  gammaF: 1.4, secao: 'RET', bw: 20, bf: 80, hf: 10, d: 45, dl: 4, Msd: 3.22, As: 0, Asl: 0,
  armaduraDupla: true, usarArmaduraMinima: true, ...x });
const vt = (x) => ({ modo: 'TORCAO', fck: 30, fyk: 500, gammaC: 1.4, gammaS: 1.15, gammaF: 1.4,
  bw: 40, bwMin: 40, h: 50, d: 45, c1: 5, modelo: 'II', theta: 30, alpha: 90, refMin: 'bw/2',
  Vsd: 7, Tsd: 5, diamEstribo: 10, nRamos: 2, ...x });
const perto = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b} (tol ${tol})`);

test('RV09: Asl de torcao segue o equilibrio da trelica (q.cotg theta)', () => {
  /* he = 2000/180 = 11,111; Ae = 28,889 x 38,889 = 1123,46 cm2; Tsd = 5000 kN.cm
     q = 5000/(2 x 1123,46) = 2,2253 kN/cm; fywd = 43,478 kN/cm2 */
  const q = 5000 / (2 * (40 - 100 / 9) * (50 - 100 / 9)), fywd = 50 / 1.15;
  for (const theta of [30, 35, 38, 40, 45]) {
    const t = theta * Math.PI / 180, T = Cisalhamento.calcular(vt({ theta })).torcao;
    perto(T.aslM, q / Math.tan(t) / fywd * 100, 1e-9);   /* longitudinal: x cotg */
    perto(T.a90M, q * Math.tan(t) / fywd * 100, 1e-9);   /* transversal:  x tg   */
  }
  perto(Cisalhamento.calcular(vt()).torcao.aslM, 8.865, 0.001);
  perto(Cisalhamento.calcular(vt({ theta: 45 })).torcao.aslM, 5.118, 0.001);
});

test('RV09: TRd4 = (Asl/ue).2.Ae.fywd.tg(theta), item 17.5.1.6', () => {
  const T = Cisalhamento.calcular(vt({ aslEf: 12 })).torcao;
  perto(T.TRd4Tfm, 12 / T.ue * 2 * T.Ae * 50 / 1.15 * Math.tan(Math.PI / 6) / 1000, 1e-9);
  /* 7 cm2 passava na RV08 em theta = 30 graus; o necessario e 12,02 cm2 */
  const r = VerificacaoCisalhamento.calcular(vt({ operacao: 'verificar', sAdotado: 10, aslEf: 7 }));
  assert.equal(r.verificacoes.find((v) => v.id === 't4').situacao, 'NÃO ATENDE');
  perto(r.torcao.aslTotal, 12.02, 0.01);
});

test('RV09: eta_c so existe na edicao de 2023 e so acima de 40 MPa', () => {
  for (const fck of [20, 30, 40]) assert.equal(Norma.etaC(fck, '2023'), 1);
  for (const [fck, eta] of [[50, 0.93], [60, 0.87], [70, 0.83]]) perto(Norma.etaC(fck, '2023'), eta, 0.005);
  for (const fck of [30, 50, 90]) assert.equal(Norma.etaC(fck, '2014'), 1);
  assert.equal(Norma.etaC(50), Norma.etaC(50, '2023'), 'sem edicao informada vale a vigente');
});

test('RV09: a edicao da norma altera a resistencia quando deve, e so entao', () => {
  const m = (fck, norma) => Flexao.verificar(viga({ fck, norma, As: 12 })).MRdTfm;
  assert.equal(m(40, '2014'), m(40, '2023'));
  assert.ok(m(50, '2023') < m(50, '2014'));
  /* C50, As = 12 cm2, dominio 3, conta manual (kN, cm):
     y = 12 x 43,478/(0,85 x 0,92832 x 3,5714 x 20) = 9,257; M = 521,74 x (45 - 4,628) */
  perto(m(50, '2023'), 521.739 * (45 - 9.2570 / 2) / 1000, 0.002);
});

test('RV09: beta_x,lim acompanha a classe do concreto e o excesso e avisado', () => {
  assert.equal(Flexao.dimensionar(viga({ fck: 50, Msd: 20 })).betaXLim, 0.45);
  assert.equal(Flexao.dimensionar(viga({ fck: 70, Msd: 20 })).betaXLim, 0.35);
  const forcado = Flexao.dimensionar(viga({ fck: 70, Msd: 20, betaXLim: 0.45 }));
  assert.ok(forcado.avisos.some((a) => a.includes('14.6.4.3') && a.includes('0.35')), forcado.avisos.join('|'));
  assert.equal(Flexao.dimensionar(viga({ betaXLim: 0.30 })).avisos.length, 0, 'limite mais severo e livre');
});

test('RV09: As,min cobre Md,min com o d real quando d/h < 0,8', () => {
  /* faixa 100 x 20, d = 15, C30: W0 = 6666,7 cm3; Md,min = 0,8 x 6666,7 x 0,37653 = 2008,2 kN.cm
     y = 15 - raiz(225 - 2 x 2008,2/(1,8214 x 100)) = 0,754 cm; As = 1,8214 x 100 x 0,754/43,478 = 3,158 */
  const r = Flexao.verificar(viga({ bw: 100, d: 15, dl: 5, As: 3.05 }));
  perto(r.asMin, 3.158, 0.002); assert.equal(r.minGoverna, 'MdMin');
  assert.equal(VerificacaoFlexao.verificar(viga({ bw: 100, d: 15, dl: 5, As: 3.05, Msd: 0.5, betaXLim: 0.45 }))
    .verificacoes.find((v) => v.id === 'minima').situacao, 'NÃO ATENDE');
  /* e a propria armadura minima resiste a Md,min */
  const v = Flexao.verificar(viga({ bw: 100, d: 15, dl: 5, As: r.asMin }));
  perto(v.MRdTfm, r.MdMinTfm, 0.01);
});

test('RV09: com d/h >= 0,8 a taxa da Tabela 17.3 continua governando', () => {
  for (const fck of [20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90]) for (const dh of [0.8, 0.85, 0.9, 0.95]) {
    const r = Flexao.verificar(viga({ fck, d: 50 * dh, dl: 50 * (1 - dh), As: 5 }));
    assert.equal(r.minGoverna, 'tabela', `C${fck}, d/h = ${dh}: ${r.asMdMin} > ${r.rhoMinTab * r.Ac}`);
  }
});

test('RV09: Md,min da secao T usa o modulo resistente da secao T', () => {
  /* bw 20, h 49, bf 80, hf 10: yg = 31,905 cm da base; I = 342.592 cm4;
     W0 = 10.738 cm3 (a RV08 usava bw.h2/6 = 8.003), conferido por integracao */
  const r = Flexao.verificar(viga({ secao: 'T', As: 5 }));
  let S = 0, A = 0, I = 0; const N = 49000, dy = 49 / N;
  for (let i = 0; i < N; i++) { const y = (i + 0.5) * dy, b = y > 39 ? 80 : 20; A += b * dy; S += b * y * dy; }
  const yg = S / A;
  for (let i = 0; i < N; i++) { const y = (i + 0.5) * dy, b = y > 39 ? 80 : 20; I += b * (y - yg) ** 2 * dy; }
  perto(r.W0, I / yg, 0.01); perto(r.MdMinTfm, 3.235, 0.001);
});
