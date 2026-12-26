## RV12
- Lajes: armadura mínima do item 19.3.3.2 (Tabela 19.1), com cinco funções de armadura.
- Secundária: maior entre `0,5·As,ref`, 20 % da principal e 0,9 cm²/m; sugestão até 33 cm.
- Em laje a mínima vale também com `MSd = 0`; alerta para espaçamento e bitola fora do item 20.1.
- Vigas e seção T: motores e resultados iguais aos da RV11.

## RV11
- Resumo refeito: esquemático `As,adotado > As,calc > As,mín`, seção no estado-limite último e verificações; Arial Narrow preta.
- Fluxo único: a ferramenta calcula a área, o usuário escolhe a distribuição; campo vazio usa a sugestão; opções clicáveis por bitola.
- Mesma estrutura na aba Cortante/Torção, com `Asw`, `A90` e `Asl`.
- Marcha de cálculo em passos, na tela e no relatório completo.
- Motores e resultados iguais aos da RV10.

## RV10
- Cortante: distância entre ramos do estribo (`st ≤ st,máx`) e diâmetro (`Ø ≤ bw/10`) entram nas verificações, com o número mínimo de ramos.
- γc ou γs menor que 1 bloqueia o cálculo; fck < 20 MPa calcula com aviso.
- `c₁` passa a Geometria e vale para os três modos; até 40 ramos.
- Selo de entrada inválida deixa de ficar verde. Resultados numéricos iguais aos da RV09.

## RV09
- Torção: `Asl` e `TRd4` corrigidos (tg/cotg trocados; afetava θ ≠ 45°).
- `As,mín` passa a cobrir `Md,mín` com o d real (afetava d/h < 0,8).
- `ηc` da NBR 6118:2023 acima de C40; `βx,lim` automático por classe (0,45 / 0,35).
- Tela mais compacta: texto no tamanho da interface, campos em uma linha, condição, demanda e capacidade por critério.
- Auditoria, contraprova e faixa validada em `auditoria/AUDITORIA-RV09.md`.

## RV05
- Ícones dos títulos convertidos para versão vetorial embutida no SVG, garantindo exibição no painel e na exportação.
- Tamanho, afastamento, opacidade e peso visual padronizados para presença discreta e legível.
- Revisão visual final dos cabeçalhos dos quadros.

## RV04
- Ícones dos quadros reimplementados como vetores SVG inline para garantir exibição no painel e nas exportações.
- Padronização visual dos ícones: tamanho discreto, espaçamento fixo, traço uniforme e leve acento azul técnico.
- Auditoria visual final com captura da tela do programa e verificação em prévia/exportação.

## RV03
- Inclusão discreta de ícones nos títulos dos quadros do painel e da exportação SVG/PNG, usando os arquivos fornecidos pelo usuário.
- Ícones redimensionados e incorporados sem alterar cálculos nem a composição principal do painel.

# Histórico de versões

## 1.2.0 — 18/09/2026

Painel de flexão em três colunas conforme o documento de orientações. Campos
h e d′ na geometria, com sincronização explícita h = d + d′. Seletor de momento
tf·m/kN·m, preservando a convenção legada 10 e o caso calculado. Identificação
somente por elemento. Seção cotada, armadura esquemática, diagramas compactos e
mesma composição vetorial na tela/PNG/SVG. Materiais, armaduras e armadura
mínima mantidos. Dados detalhados em bloco expandível. Testes adicionais e
registro de validação. Fórmulas dos motores preservadas.

## 1.1.0 — 18/09/2026

- Exportação em ordem de memorial, com opção de manter a ordem da tela.
- PNG de 2000 px com densidade física nominal de 165 mm; saída SVG vetorial.
- Quebra de textos e avisos extensos, sem reduzir fonte nem perder subscritos.
- Bloqueio de exportação e limpeza de resultados após entrada inválida.
- Esforços de cálculo explícitos e distinção entre capacidade e demanda no modo inverso.
- Identificação de versão, cache atualizado, 16 novos testes e teste opcional de interface.

Motor de cálculo preservado. Escopo, instruções e limitações em `VERSAO-1.1.md`.
