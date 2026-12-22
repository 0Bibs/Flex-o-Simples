# Auditoria da RV08 e revisão RV09

Flexão Simples 1.2.0 · flexão, cortante e torção · ABNT NBR 6118

## 1. Veredito

| Versão | Situação |
|---|---|
| RV08 | **Não validada** fora de C20–C40 com θ = 45° e d/h ≥ 0,8. Tinha um erro de equilíbrio na torção e três omissões de norma. |
| RV09 | **Validada com ressalvas** na faixa da seção 4. |

A referência é uma contraprova escrita para esta auditoria (integração por fibras e treliça espacial), sem reaproveitar código da ferramenta. Não houve comparação com Robot, TQS nem com exemplo publicado.

## 2. Defeitos corrigidos

| # | Defeito na RV08 | Efeito | Correção na RV09 |
|---|---|---|---|
| 1 | `Asl` de torção com tg θ no lugar de cotg θ, e `TRd4` com o inverso | Em θ = 30° dava 1/3 da armadura longitudinal necessária; em 38°, 61 %. Contra a segurança. Sem efeito em θ = 45° | `Asl/ue = TSd·cotg θ/(2·Ae·fywd)`; `TRd4 = (Asl/ue)·2·Ae·fywd·tg θ` (17.5.1.6) |
| 2 | `As,mín` só pela taxa da Tabela 17.3, que pressupõe d/h = 0,8 | O mínimo correto é 34 % maior com d/h = 0,60, 13 % com 0,70 e 5 % com 0,75 (laje, C30). Contra a segurança | `As,mín` = maior entre a taxa e a armadura para `Md,mín` com o d real (17.3.5.2.1) |
| 3 | Edição 2014 ou 2023 não mudava nenhum resultado: faltava `ηc` | Resistência superestimada acima de C40: D/C real de 1,006 (C45) a 1,049 (C90) em armadura dada como 1,00 | `ηc = (40/fck)^(1/3)` para fck > 40 MPa, só na edição de 2023 (8.2.10.1) |
| 4 | `βx,lim` fixo em 0,45 para qualquer classe | C55 a C90 aprovados com ductilidade insuficiente | 0,45 até C50 e 0,35 acima (14.6.4.3); valor digitado acima do limite gera aviso |

O defeito 1 passou pelos testes porque eles comparavam `Asl` e `TRd4` entre si: os dois erros se cancelavam. O hash dos motores provava que o código não mudou, não que estava certo. Os testes novos usam valores de conta manual ou de equilíbrio.

### Impacto no aço total (As + A′s), viga 20 × 49, d = 45, CA-50, edição 2023

| Classe | MSd (tf·m) | RV08 (cm²) | RV09 (cm²) | Diferença |
|---|---:|---:|---:|---:|
| C45 | 25 | 14,68 | 14,79 | +0,7 % |
| C50 | 27 | 15,78 | 15,99 | +1,3 % |
| C60 | 30 | 17,46 | 18,43 | +5,5 % |
| C70 | 35 | 20,56 | 23,77 | +15,6 % |
| C90 | 40 | 23,49 | 29,62 | +26,1 % |

### O que não mudou

Varredura RV08 × RV09 com C20 a C40, d/h ≥ 0,8, seções retangular e T:

- Flexão: 7.680 comparações, 96 diferentes. **Todas em `As,mín` de seção T alta**, porque `Md,mín` passou a usar o módulo resistente da seção T, e não `bw·h²/6`. Maior aumento encontrado: 2,5 %.
- Cortante e torção com θ = 45°: 216 comparações, nenhuma diferença.

## 3. Contraprova da RV09

Tolerância de 2 % para resistência com o mesmo modelo. Referência de flexão: fibras com bloco retangular, `αc·ηc·fcd`. A coluna P-R compara com o diagrama parábola-retângulo, só como informação.

| Caso | Grandeza | Ferramenta | Referência | Δ % | P-R Δ % | OK |
|---|---|---:|---:|---:|---:|:-:|
| V1 ret. 20 × 49, C30, As = 5 | MRd (tf·m) | 9,134 | 9,124 | +0,11 | +0,60 | sim |
| V1b faixa 100 × 20, d = 15, 10 Ø 8 | MRd | 3,147 | 3,130 | +0,55 | +1,03 | sim |
| V2 viga padrão, As = 1,68 | MRd | 3,220 | 3,220 | +0,01 | +1,31 | sim |
| V2b armadura dupla, 15,38 + 1,81 | MRd | 25,000 | 24,987 | +0,05 | +0,53 | sim |
| V3 domínio 4, As = 25 | MRd | 29,077 | 29,075 | +0,01 | +0,48 | sim |
| V3 C90, As = 12 | MRd | 21,438 | 21,446 | −0,04 | −0,72 | sim |
| V3 CA-60 tipo B, As = 5 | MRd | 10,805 | 10,819 | −0,13 | +0,47 | sim |
| V3 laje h = 10, d = 7, As = 3 | MRd | 0,866 | 0,867 | −0,05 | +0,82 | sim |
| V4 seção T, LN na alma, As = 30 | MRd | 45,868 | 45,868 | 0,00 | +0,21 | sim |
| V4 seção T, LN na mesa, As = 8 | MRd | 15,237 | 15,324 | −0,57 | +1,26 | sim |
| C20, As = 5 | MRd | 8,810 | 8,823 | −0,15 | +0,35 | sim |
| C45, As = 12 | MRd | 20,888 | 20,859 | +0,14 | −0,15 | sim |
| C50, As = 12 | MRd | 21,063 | 21,072 | −0,04 | −0,45 | sim |
| C70, As = 15 | MRd | 25,998 | 25,997 | 0,00 | −0,60 | sim |
| C70 dupla, 23,24 + 6,26 | MRd | 40,000 | 39,992 | +0,02 | −0,51 | sim |
| Faixa 100 × 20, d = 15, C30 | As,mín (cm²) | 3,16 | 3,16 | 0,0 | – | sim |
| Torção 40 × 50, TSd = 5 tf·m, θ = 45° | Asl/ue (cm²/m) | 5,118 | 5,118 | 0,0 | – | sim |
| Idem, θ = 38° | Asl/ue | 6,551 | 6,551 | 0,0 | – | sim |
| Idem, θ = 30° | Asl/ue | 8,865 | 8,865 | 0,0 | – | sim |
| Idem, θ = 30° | A90/s por ramo (cm²/m) | 2,955 | 2,955 | 0,0 | – | sim |
| Idem, θ = 30° | TRd2 (tf·m) | 10,193 | 10,193 | 0,0 | – | sim |

Conta manual do caso de torção com θ = 30° (kN, cm):

1. Seção equivalente: `he = A/u = 2000/180 = 11,11`; `Ae = (40 − 11,11)·(50 − 11,11) = 1.123,5`.
2. Fluxo de cisalhamento: `q = TSd/(2·Ae) = 5000/2247 = 2,225 kN/cm`.
3. A biela inclinada de θ exige força longitudinal `q·cotg θ = 2,225 · 1,732 = 3,854 kN/cm`.
4. `Asl/ue = 3,854/43,48 = 0,08865 cm²/cm = 8,865 cm²/m`. A RV08 dava 2,955.

Para repetir, em `auditoria/contraprova-rv09/`:

```sh
node casos-flexao.js | python3 flexao.py
node cisalhamento.js
```

## 4. Faixa validada

| Parâmetro | Faixa coberta |
|---|---|
| fck | C20 a C90 |
| Aço | CA-50 (tipo A) e CA-60 (tipo B); γc = 1,4 e γs = 1,15 |
| Seção | Retangular e T com mesa comprimida; d/h de 0,70 a 0,92 na resistência e de 0,60 a 0,95 em `As,mín` |
| Domínios | 2, 3 e 4, armadura simples e dupla |
| Torção e cortante | Modelos I e II, θ de 30° a 45°, estribo a 90°, seção retangular |

Fora disso o programa calcula, mas não há caso que sustente o resultado, e ele **não avisa**.

## 5. Ressalvas: achados não corrigidos

Fora do escopo desta revisão. Os três primeiros podem deixar passar uma peça inadequada.

1. **Distância entre ramos do estribo.** `st,máx` é calculado, mas não verificado. Uma faixa de 100 × 20 com 2 ramos sai com ATENDE tendo ramos a cerca de 92 cm, contra 16 cm permitidos.
2. **Diâmetro do estribo.** `Ø ≤ bw/10` não é verificado: Ø 16 em bw = 12 cm sai com ATENDE.
3. **Entradas sem crítica.** Aceita fck < 20 MPa e γc < 1 sem aviso.
4. **Mínimo de estribo em V + T.** Soma o mínimo de cada esforço e pede cerca do dobro do mínimo único. A favor da segurança, mas antieconômico.
5. **Seção vazada com A/u < 2·c₁.** Usa `he = 2·c₁` e acusa pendência, sem aplicar a alternativa da norma.
6. **Armadura dupla com βx,lim > 0,63.** `As` é calculada como se escoasse; a verificação final acusa NÃO ATENDE.
7. **Concreto deslocado por A′s** não é descontado (efeito pequeno).
8. **Fora do escopo do programa:** fissuração, flecha, alojamento e ancoragem das barras, armadura de pele.

O selo ATENDE cobre só os critérios listados na tela.

## 6. O que não foi verificado

- O texto oficial da NBR 6118:2023 não estava acessível. `ηc` e os itens citados foram conferidos em fontes secundárias. Confirmar na norma: `fct,m` acima de C50, `VRd2`/`TRd2` com concreto de alta resistência e `s,máx` com V + T.
- Nenhuma comparação com software comercial ou exemplo publicado.
- Interface conferida em Chromium no Linux. Não testados: Edge no Windows, colagem no Word e instalação da PWA.
