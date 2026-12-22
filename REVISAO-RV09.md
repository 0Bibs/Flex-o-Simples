# Flexão Simples 1.2.0 · RV09

Revisão dos motores e da tela. Auditoria completa em `auditoria/AUDITORIA-RV09.md`.

## Motores

1. Torção: armadura longitudinal com cotg θ. **Refazer verificações da RV08 com θ ≠ 45°.**
2. `As,mín` cobre `Md,mín` com o d real. **Refazer lajes e faixas com d/h < 0,8.**
3. `ηc` na edição de 2023, acima de C40.
4. `βx,lim` automático pela classe do concreto; digitar um valor passa ao modo manual, e apagar volta ao automático.

Em C20–C40 com d/h ≥ 0,8 e θ = 45° os resultados são os da RV08, exceto `As,mín` de seção T alta (até +2,5 %).

## Tela

- Mesmo arranjo de três quadros. O texto fica no tamanho da interface em qualquer largura; o espaço extra vai para os quadros.
- Dados em uma linha: símbolo, valor, unidade. A viga padrão cabe quase inteira na lateral em 1080 px.
- Verificações com condição, demanda e capacidade.
- Barra de estado com D/C e critério governante.
- Atalhos F2 a F5 também em Cortante/Torção.
- Rótulos dos diagramas não ficam mais sobre linhas; o rótulo da linha neutra cabe na seção.
- Avisos com vírgula decimal, sem alterar o número do item da norma.

## Folha de 165 mm

Mesma composição da RV08. Mudam o rótulo da linha neutra, os subscritos de `As`, `ηc` quando menor que 1 e a identificação RV09.

## Conferência

176 testes (`node --test`). Quinze estados da interface sem sobreposição de textos nem erro de JavaScript, entre 1024 e 1920 px.
