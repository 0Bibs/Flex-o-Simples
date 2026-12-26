# Flexão Simples 1.2.0 · RV12

Inclui a **armadura mínima das lajes** (NBR 6118, item 19.3.3.2, Tabela 19.1). Vigas e seção T não mudam: motores idênticos aos da RV11; 7.896 comparações, nenhuma diferença.

## Como usar

1. Em **Seção**, escolha **Laje**. A largura passa a 100 cm e a distribuição a espaçamento; ao sair, volta o que havia antes.
2. Em **Armadura calculada**, escolha a **Função** da armadura.
3. Na secundária, informe `As,princ`: a armadura principal adotada na outra direção, em cm²/m.

## Critério

**Referência.** O aço precisa segurar o momento que fissura a seção:

`As,ref = máx(ρmín·Ac ; As para Md,mín)`, com `Md,mín = 0,8·W0·fctk,sup`

É o mesmo mínimo das vigas. A Tabela 19.1 o ajusta conforme a função:

| Função da armadura | `As,mín` | Princípio |
|---|---|---|
| Positiva principal, uma direção | `As,ref` | trabalha como viga |
| Negativa, com continuidade | `As,ref` | necessária ao equilíbrio |
| Positiva, duas direções | `0,67·As,ref` | a laje redistribui o esforço ao fissurar |
| Negativa de borda, sem continuidade | `0,67·As,ref` | momento vem só da ligação com o apoio |
| Positiva secundária, uma direção | `máx(0,5·As,ref ; 20 % de As,princ ; 0,9 cm²/m)` | distribui a carga e controla a fissuração |

`As,nec = máx(As,calc ; As,mín)`. Em laje isso vale também com `MSd = 0`, caso usual da secundária e da borda.

**Exemplo.** h = 12, d = 9, faixa de 100 cm, C30, CA-50:

1. `ρmín·Ac = 0,15 %·1.200 = 1,80 cm²`
2. `Md,mín = 0,8·2.400·3,77 MPa = 723 kgf·m → 1,90 cm²`
3. `As,ref = máx(1,80 ; 1,90) = 1,90 cm²`
4. Duas direções: `0,67·1,90 = 1,27 cm²`
5. Secundária com `As,princ = 5,00 cm²/m`: `máx(0,95 ; 1,00 ; 0,90) = 1,00 cm²`

## Hipóteses

- O fator incide sobre `As,ref`, que já inclui `Md,mín` com o d real. Com d/h < 0,8 resulta maior que `0,67·ρmín·Ac` da taxa tabelada: a favor da segurança.
- `0,9 cm²/m` e `As,princ` são multiplicados pela largura da faixa em metros.
- Sugestão de espaçamento: até mín(20 cm ; 2h); na secundária, até 33 cm (item 20.1).
- Espaçamento ou bitola fora do item 20.1 (`Ø ≤ h/8`) gera alerta no painel, mas não reprova.

## Conferir

Os fatores da Tabela 19.1 foram confrontados com fontes secundárias concordantes, **não com o texto oficial da norma**. Confira a tabela na edição adotada antes de emitir projeto.
