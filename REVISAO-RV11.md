# Flexão Simples 1.2.0 · RV11

Reforma integral do visual, com desenho cotado, escala de áreas e verificações em tabela. **Nenhum número muda:** os motores (`norma.js`, `flexao.js`, `cisalhamento.js`) são os mesmos da RV10; 7.896 comparações, nenhuma diferença.

## Como se usa agora

1. Informe seção, materiais e esforço. A ferramenta mostra `As,calc`, `As,mín` e `As,nec = máx(As,calc ; As,mín)`.
2. Escolha a distribuição em **Armadura adotada**. Campo vazio, com moldura tracejada, usa a sugestão: a menor quantidade da bitola que cobre `As,nec`. O que for digitado nunca é trocado.
3. Ou clique em uma linha de **Distribuição: opções**. A tabela informa folga, D/C, espaço livre e o motivo quando a opção não atende.

O antigo seletor dimensionar/verificar deixou de existir: a peça é sempre calculada e a distribuição é sempre verificada. "Só capacidade MRd" continua disponível.

## O que mudou no resumo

- **Esquemático das áreas:** `As,adotado > As,calc > As,mín`, na mesma escala e em ordem decrescente. Se o adotado não basta, ele desce de posição e fica vermelho. A linha vermelha marca `As,nec`.
- **Seção no estado-limite último:** seção cotada, deformações, tensões e forças alinhadas na mesma altura, com a linha neutra comum e a régua de domínios. Substitui os cartões "Equilíbrio da seção" e "Deformação / domínios".
- **Cortante e torção:** mesmo esquema para `Asw`, `A90` e `Asl`, com seção e vista lateral dos estribos. Com os dois esforços, a base é um ramo: `Aramo = Asw/n + A90`.
- **Marcha de cálculo:** até dez passos em sequência, cada um com princípio, equação e valores. Está na tela e no relatório completo.
- **Fonte:** Arial Narrow preta. Vermelho, verde e âmbar só para situação; azul, no desenho, só para a segunda armadura (N2).
- **Diagramas** `MRd × As` e armadura × espaçamento saíram da folha e ficam em cartão próprio e no relatório.

A folha exportada continua com 165 mm de largura.

## Hipóteses de apresentação

- Espaço livre entre barras: uma camada, distância lateral igual a `d′` e brita 1 (19 mm). Mínimo: máx(2 cm ; Ø ; 1,2·dmáx), item 18.3.2.2. É indicativo e não entra na aprovação.
- Sugestão de espaçamento limitada a mín(20 cm ; 2h), item 20.1, em passos de 0,5 cm.
- Na armadura dupla, a sugestão de `A′s` é a que mantém `βx ≤ βx,lim` com o `As` adotado, que pode ser maior que a do cálculo.
- `Asl` da torção não tem sugestão: vazia, a verificação fica pendente.

Sem Arial Narrow no computador, o desenho comprime a Arial para as mesmas larguras.
