# Candidata 1.1.44/v55 — não publicada

Base oficial: 1.1.43/v54, commit 01febe64643575fb9798dd936156b3367dffa071, PR 16, deploy 47556751025 (7/7). A confirmação externa independente do endereço público não foi demonstrada. Branch feature/armazenamento-pagina; nenhuma autorização de integração ou publicação.

## Sete ajustes autorizados
1. Armazenamento em página própria, padrão de navegação existente.
2. Resumo enxuto, detalhamento e regras em seções expansíveis; distinção entre tamanho lógico e estimativa da origem.
3. Cadastro de grupo muscular: campo vazio ou espaços abre aviso, não criação; nome informado mantém seleção de unidade.
4. Título Outras variações em branco, sem alterar a consulta.
5. Nome bloqueado no exercício da ficha: fundo e borda mais contrastantes, cadeado, campo desabilitado; edição pelo cadastro não alterada.
6. Botões no padrão existente; explicações em seção inicialmente recolhida. Revisar limpeza apresenta prévia e confirmação explícita. Reabertura imediata após cancelar permitida; a exclusão continua protegida por revisão, corte temporal e transação.
7. Ajustes Futuros: Série/Séries conforme quantidade; durações válidas em minutos na mesma linha (ex.: Série: 1 (60 min.); Séries: 2 (30 min. / 45 min.)); sem alteração dos registros.

## Evidências e limites
Teste específico aprovado em Chromium, Firefox e WebKit no commit daee32bc931c2db1df14488408e2640107b1ae98, workflow 47559068973 (3/3). Falhas anteriores: supressão indevida da reabertura rápida da prévia; corrigida sem retirar confirmação. Cenários de teste corrigidos para selecionar a segunda-feira da fixture e expandir o exercício pelo controle real. Quatro viewports por motor; cancelamento, falha de quota simulada, retry, preservação de resumo/evolução/fichas/cargas/fonte legada, fronteiras de calendário e reabertura aprovados. Axe sem violações detectadas, três alvos de contraste inconclusivos por motor; medições renderizadas aprovadas para título e introdução, etiqueta de gerenciamento ainda sujeita a revisão. Não equivale a revisão humana/assistiva ou homologação física. Mantidas 35 E/8 P/1 N e regras originais; a dispensa física de 1.1.43 não se estende automaticamente a 1.1.44.

## Validação final pendente
Numeração exclusiva 1.1.44 e cache v55. Regressão geral (cinco jobs) e segurança em três motores, incluindo atualização consentida real a partir de 1.1.41/v51, 1.1.42/v53 e 1.1.43/v54, com dados confirmados e caches de terceiros preservados e reabertura offline. Verificar resultado no commit final antes de solicitar autorização expressa. Sem publicação, merge, tag ou release. Recomendar backup JSON conferido antes da atualização; não limpar dados nem retornar à arquitetura legada.

## Primeira regressão final
Workflow 47559829630 (b3d333e9f69309df22945f1faaa37692a761dd3c): 7/8 jobs, integridade 50/51. Única falha: expectativa histórica de Duração em linha separada, contrariando o ajuste 7 expressamente autorizado. Corrigida somente a asserção para exigir Série: 1 (60 min.), Série: 1 sem duração em musculação, ausência de rótulo Duração e preservação dos dados. Sem mudança executável, sem remoção de teste. Três motores confirmaram atualização real 1.1.43/v54 → 1.1.44/v55, snapshot idêntico, legado e caches alheios preservados e reabertura offline. Repetição integral necessária no novo commit.

## Aprovação automatizada final — 05/12/2026
Workflow 47560672122, commit 52b20f40820dda4bf4e687d6f2978af286a6b4c4: 8/8 jobs aprovados, integridade 51/51, zero falhas. Logs dos três motores confirmam atualização consentida 1.1.43/v54 para 1.1.44/v55 com snapshot confirmado idêntico, legado e caches alheios preservados, reabertura offline, limpeza manual e retry de quota simulada, cancelamento e preservação de resumo/evolução. Quatro dimensões de tela e três fronteiras de calendário por motor. Permanecem ressalvas físicas, revisão humana/assistiva e contraste inconclusivo da etiqueta de gerenciamento; não equivale à certificação integral de acessibilidade. Classificação histórica mantida. A dispensa física concedida para 1.1.43 não se estende a esta versão: requer homologação física ou dispensa expressa específica antes de publicar. Nenhuma autorização de publicação concedida. Atualização exclusivamente documental neste commit; verificar checks do head final e main antes de eventual PR protegido, sem bypass. Recomendar backup JSON conferido e preservar IndexedDB. Sem merge, deploy, tag ou release nesta etapa.
