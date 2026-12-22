# Flexão Simples 1.2.0 · RV10

Inclui verificações que faltavam. **Nenhum número da RV09 muda**; muda a situação de peças que antes eram aprovadas sem conferir. Detalhes e conta na seção 5 de `auditoria/AUDITORIA-RV09.md`.

1. **Distância entre ramos do estribo:** `st ≤ st,máx`. Se não atende, a tela informa quantos ramos usar.
2. **Diâmetro do estribo:** `Ø ≤ bw/10`.
3. **Entradas:** γc ou γs menor que 1 bloqueia o cálculo; fck < 20 MPa gera aviso na tela e na folha.

**Reveja na RV10** o que foi calculado com 2 ramos e bw maior que 0,6·d ou que 35 cm, e as faixas de laje.

Na tela, `c₁` foi para Geometria, porque agora define também a distância entre ramos: confira o valor, que vem com 2,5 cm. O limite de ramos passou de 6 para 40. A folha de 165 mm ganha duas linhas na tabela de verificações.

Hipótese adotada: barra de canto Ø 20 mm e ramos igualmente espaçados.
