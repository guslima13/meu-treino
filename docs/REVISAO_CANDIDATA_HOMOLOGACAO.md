# Revisão final da candidata e homologação física — 05/12/2026

## Escopo e integridade — revisão histórica pré-identificação final
Base oficial: 1.1.41, main 788094383aa3eabc700fd42a5bf956b435bc7d84. Candidata conferida: 30625f893401915061bf811e4324407e587718fd. Base de execução testada: 9b6d60d2dc02c6beb2510b5db346d04f2ae0e345. Comparação recursiva das árvores Git, sem truncamento: 127 arquivos oficiais e 162 na candidata; 176 commits à frente, nenhum atrás. Desde a base testada, só README, MANUAL_OFICIAL e matriz de decisões mudaram. Nenhum arquivo de execução alterado após os últimos testes. 45 arquivos CSS originais idênticos por SHA de blob, dois manifestos, ícones e adaptador sw.js idênticos; worker canônico com cache v52 em auditoria. Igualdade do CSS não prova igualdade de toda a renderização dinâmica.

[Regressão 47537838401](https://github.com/guslima13/meu-treino/actions/runs/47537838401) e [IndexedDB 47537838391](https://github.com/guslima13/meu-treino/actions/runs/47537838391): cinco suítes e três motores aprovados, respectivamente. Logs dos três motores conferidos: onze grupos de paridade funcional/armazenamento e cenários adicionais de entrada padrão, migração, retomada e worker offline. Parte da paridade usa fixture legada e conexão manual da sessão, não equivale a cobertura integral do fluxo padrão. Regressão visual automática e amostras de contraste favoráveis não equivalem a inspeção humana de todas as telas.

## Regras preexistentes rastreadas
Fontes normativas: [auditoria 1.1.38](../AUDITORIA_1.1.38.md), [auditoria estrutural 1.1.39](../AUDITORIA_ESTRUTURAL_1.1.39.md), [ajustes 1.1.40](AJUSTES_VISUAIS_1.1.40.md), [ajustes 1.1.41](AJUSTES_VISUAIS_1.1.41.md), [Manual Oficial](../MANUAL_OFICIAL.md). Identificação das 20 regras da auditoria 1.1.38, sem somá-las às 44 decisões posteriores:

| Regra anterior | Evidência favorável delimitada | Ressalva |
|---|---|---|
| 1. Exclusividade | indexeddb-cutover; browser-138 | PWA instalada a conferir |
| 2. Duplicidade e conflito | audit-138; indexeddb-active-workout; cutover | Cenários testados |
| 3. Unidade histórica | audit-138; indexeddb-catalog-attributes | Paridade em cenários específicos |
| 4. Domingo válido | audit-138 | Datas reais/inválidas |
| 5. Referência semanal | audit-138; indexeddb-integrated-ui | Calendário e relógio físicos a conferir |
| 6. Relações e identidade | audit-138; indexeddb-ficha-structure; catalog-attributes | Não cobre todas as combinações |
| 7. Recuperação exclusiva | indexeddb-migration; cutover; backup | Interrupção real pendente |
| 8. Evolução por unidade | audit-138; weekly-evolution | Leitura visual final |
| 9. Corpo não é carga numérica | audit-138 | Cenário de cálculo |
| 10. Evolução vinculada à ficha salva | audit-138; indexeddb-library; integrated-ui | Quatro semanas em 12 combinações |
| 11. Ajustes e vínculos | indexeddb-future-adjustments; ficha-modes; ficha-structure | Cancelar/arquivar/excluir seletivamente |
| 12. Backups comum/emergencial | indexeddb-backup; workout-ui | Download real em aparelho pendente |
| 13. Semana de transição | indexeddb-history-cleanup; capacity | Retenção provisória |
| 14. Exportação solicitada não confirma download | indexeddb-reminders | Conferência do arquivo físico pendente |
| 15. Recuperação e espaço | indexeddb-capacity; integrated-ui | Quota efetiva pendente |
| 16. Atualização consentida e segura | indexeddb-cutover; audit-138 | Atualização física final pendente |
| 17. Autosave de rascunho | indexeddb-future-adjustments; workout-ui | Teclado móvel e interrupção real |
| 18. CSS preservado | comparação SHA de 45 fontes; cards-129 | Inspeção humana pendente |
| 19. Acessibilidade | accessibility-138; integrated-ui; rendered-contrast | Símbolos, leitores de tela e toque físico pendentes |
| 20. Regressão obrigatória | cinco suítes verdes; ruleset 28712192 | Repetido com sucesso em dd886d5; repetir para eventual integração à main |

Outros domínios conferidos nos testes de paridade: fichas (construção, cancelamento, edição, conclusão, reativação, arquivamento, exclusão, histórico preservado); estrutura de ficha (ordem, movimento, troca, substituição, exclusão, vínculo de ajustes e identidade); cadastros (adição, renomeação, tipo de unidade, dependências, preservação de histórico); execução (início, marcação, cargas realizadas, alteração posterior, retorno/reinício/cancelamento e finalização); ajustes (rascunho, edição, exclusão seletiva, confirmação e reabertura); backups, lembretes, limpeza e preferências. Logs confirmam paridade nos três motores para os cenários especificados. Não afirmar equivalência universal ou inventário exaustivo de todas as aprovações anteriores a 1.1.38: não há um registro normativo único dessas decisões antigas no repositório.

## Regras visuais mais recentes
A documentação 1.1.41 prevalece sobre as alturas históricas incompatíveis de 1.1.39/40: Minha Evolução com mínimo de 84 px, travessão quando indisponível e rótulo acessível. Os 15 ajustes de janelas e refinamentos posteriores constam em AJUSTES_VISUAIS_1.1.41.md; preservação do layout de diálogos, ordem DOM, ações e geometria em cards-129. Barra de progresso da 1.1.40 e demais regras não substituídas permanecem. Nenhuma alteração CSS da candidata. Alterações de recuperação exigidas pelas decisões 25/38 e semântica ARIA foram documentadas; não pressupor paridade de todas as telas de erro novas com a versão anterior.

## Roteiro de homologação física (não executado)
Ambiente descartável, dados sintéticos, origem isolada da instalação pessoal. Identificar hash, versão, cache, dispositivo, SO, versão do navegador, modo navegador/PWA, armazenamento inicial e final, horários, passos, evidência e resultado. Não limpar ou encher armazenamento de uso pessoal, não usar dados reais, não forçar relógio do aparelho de uso pessoal, não provocar queda elétrica. Nenhuma distribuição pública autorizada por este roteiro.

| ID | Cenário | Critério de aceite | Decisões relacionadas |
|---|---|---|---|
| H01 | Android/Chrome e iPhone/Safari: navegador e PWA; desktop representativo | Instalar, abrir, retomar; proteção de sessão e mensagens corretas; ícone/manifesto/abertura sem regressão | 06,20,21,34,44 |
| H02 | Atualização da versão oficial 1.1.41 para a candidata final, mesma origem de teste | Cache anterior íntegro até consentimento; deferir durante treino, edição, construção, importação e pendência; preservar fichas, histórico, cargas, perfil, opções e ajustes | 17,18,19,35,43,44 |
| H03 | Migração e reabertura | Migração automática uma vez, dados e cópias consistentes, origem legada preservada; nova gravação não substituída por base antiga | 05,16,36,43,44 |
| H04 | Treino offline e retomada | Após carregar online, desligar rede, iniciar/marcar/mudar carga/finalizar, fechar e reabrir offline; reconectar sem perda ou duplicação | 20,21,23,24,30 |
| H05 | Encerramento inesperado | Fechar app e processo em momentos distintos de gravação num ambiente descartável; reabrir; observar somente estados confirmados/recuperáveis, sem confirmação indevida ou corrupção | 05,20,23,36 |
| H06 | Quota e pressão real controlada | Medir estimativa reportada e espaço do sistema em dispositivo/perfil de laboratório; testar falha real se alcançável sem risco; último estado válido, mensagem e recuperação preservados; sem exclusão automática | 05,11,25,36,43,44 |
| H07 | Capacidade/desempenho em aparelho | Importar volumes sintéticos 1/3/5/10 anos, medir latência de abertura, início, marcação, finalização, ajuste, exportação e restauração; registrar tamanho lógico e, se mensurável, pico/estimativa física; não confundir estimativa de origem com quota garantida | 02,11,20,26,32,36,43,44 |
| H08 | Backup físico | Abrir arquivo salvo, conferir conteúdo e restaurar em contexto descartável; opções perfil/preferências/ajustes; rascunho comum/emergencial; validar arquivo anterior e rejeição de incompatível | 01,04,13–16,31,39,40 |
| H09 | Limpeza voluntária e reinício | Com massa sintética e condição de capacidade reproduzível, confirmar período, quantidade, preservação de cargas e semana limítrofe, cancelamento e cópias; reinício somente em base descartável, confirmação reforçada | 10–12,26–28,32,33,37,38 |
| H10 | Visual, toque e tecnologias assistivas | Comparar capturas nas telas e diálogos principais, modo horizontal, teclado virtual, aumento de texto, VoiceOver/TalkBack, foco e nomes; revisar 68 alvos não mensurados, 12 avisos de símbolo + e contraste não textual | 06,20,41,44 |

Critérios: registrar aprovado/falhou/não executado por cenário e aparelho; não converter não executado em aprovado. Falhas comprovadas bloqueiam publicação; investigar e repetir testes após correção. Se pressão real, interrupção real ou pico não puderem ser medidos com segurança, registrar limitação e manter a decisão correspondente parcial. Nenhuma tarefa de desenvolvimento ou coleta é atribuída ao usuário por este documento. O executor de auditoria atual não possui acesso a dispositivos físicos ou leitores de tela reais.

## Identificação final e validação automatizada concluídas
A candidata histórica 1.1.41/v52 passou a 1.1.42/v53 na branch de auditoria. Commit validado: `dd886d5a476d1d10f31b72934a4dd172ae039bff` (candidata 1.1.42/cache v53), em 05/12/2026. [Regressão 47542170754](https://github.com/guslima13/meu-treino/actions/runs/47542170754), [IndexedDB 47542170811](https://github.com/guslima13/meu-treino/actions/runs/47542170811) e [A/B 47542170830](https://github.com/guslima13/meu-treino/actions/runs/47542170830): concluídos com sucesso (11/11 jobs: 5 regressão, 3 IndexedDB, 3 A/B). Integridade 51/51; visual, navegadores, acessibilidade, cobertura, composição, limpeza CSS e artefato público aprovados. Atualização consentida 1.1.41/v51 → 1.1.42/v53, migração atômica, perfil, histórico, fonte legada, caches alheios e reabertura offline confirmados em Chromium, Firefox e WebKit (indexeddb-cutover).
A revisão do CSS e paridade anteriores constitui evidência histórica; as novas regressões confirmaram composição e cenários visuais, sem substituir inspeção humana. Permanecem pendentes H01–H10 em ambientes físicos descartáveis, quota efetiva/pico e interrupção real, inspeção manual de capturas e símbolos (68 alvos de contraste não conclusivos, 12 avisos de rótulo +), leitores de tela e toque, inventário exaustivo pré-1.1.38, confirmação de parâmetros provisórios 11/26 e autorização expressa para integração/publicação. Evidência automatizada não equivale a homologação física ou conformidade WCAG integral.
Nenhum cenário H01–H10 foi executado por esta atualização documental. Não publicar, integrar ou criar release sem autorização expressa. Consulte [relatório final](CANDIDATA_1.1.42.md).

## Auditoria complementar retomada — evidência de 05/12/2026
[Relatório das nove decisões](AUDITORIA_COMPLEMENTAR_NOVE_DECISOES.md). Base executável de desenvolvimento f3d49ba2172a5f185d8ab816f683de3845faff47; auditoria automatizada 4212e4d27bd8193738b48fba564ba3dff86e80d2, 8/8 jobs aprovados (47553300718/47553300642), inclui atualização da oficial IndexedDB e testes da nova limpeza. A classificação 35 E/8 P/1 N permanece, com pendências físicas, manuais e normativas explicitadas. Nova medição de dois alvos de contraste inconclusivos do Firefox em validação. Não há alteração de regras, formato de dados, versão/cache de produção ou autorização para publicar.

Roteiro H02 para próxima distribuição: partir também da versão oficial 1.1.42/v53 com IndexedDB já existente e gravações posteriores à migração, não somente da versão 1.1.41. O cenário já passou em CI com worker de teste v999; repetir com numeração final distinta antes de liberar.

## Roteiro vigente para a candidata 1.1.48/v59 — 06/12/2026
Base executável `03968eb938657392944aea3f6dfbb3a5c1930643`; 15/15 trabalhos aprovados nos workflows [regressão](https://github.com/guslima13/meu-treino/actions/runs/47671073223) e [auditoria](https://github.com/guslima13/meu-treino/actions/runs/47671073215). 66/66 suítes por motor, 21/21 sondagens e 51/51 testes de integridade. As validações são automatizadas e sintéticas. A revisão anterior e a tabela H01–H10 mantêm-se como referência histórica, com as seguintes adequações vigentes:

| ID | Aceite atualizado ou complementar | Resultado físico |
|---|---|---|
| H01 | Instalar, abrir e retomar em Android/Chrome, iPhone/Safari e desktop representativo, em origem isolada. | Não executado |
| H02 | Atualizar da oficial 1.1.47/v58 (commit 398748f2b1eb70cac943817c68acbab54cb7a1b3) para 1.1.48/v59 na mesma origem de teste; consentimento, adiamento durante operações e igualdade dos dados confirmados. | Não executado |
| H03 | Migração e recuperação sem retornar silenciosamente à fonte antiga. | Não executado |
| H04 | Treino offline, fechamento, reabertura e reconexão sem perda ou duplicação. | Não executado |
| H05 | Encerramento inesperado controlado, sem confirmação indevida ou corrupção. | Não executado |
| H06 | Quota e pressão reais em ambiente descartável, sem afetar dados pessoais. | Não executado |
| H07 | Massas sintéticas de 1/3/5/10 anos, medir latências e estimativas, sem presumir capacidade garantida. Aplicar decisão 45. | Não executado |
| H08 | Backup convencional/emergencial, restauração isolada e tratamento de legados incompletos conforme decisão 47. | Não executado |
| H09 | Limpeza voluntária conforme decisão 45: exclusão integral dos históricos elegíveis incluindo cargas, proteção de seis meses completos mais mês atual e semana de transição, fichas/cadastro/cargas cadastradas, legados de elegibilidade incerta; prévia, cancelamento, confirmação, recuperação compactada e reinício em base descartável. | Não executado |
| H10 | Interface, toque, orientação, teclado, aumento de texto, contraste, VoiceOver/TalkBack; incluir aviso de ação não processada durante gravação. | Não executado |

Complementar H02/H04 com mudança de fuso horário em ambiente controlado conforme decisão 46 (data/semana, aviso 23h30 e encerramento 23h59 no fuso original). Não alterar relógio do aparelho pessoal. Contraste renderizado mínimo (Chromium/Firefox/WebKit): título Armazenamento 14,09/13,84/13,84 (limiar 3); subtítulo 13,02/13,14/13,05 (4,5); nota 6,37/6,43/6,43 (4,5). Outros alvos e avisos de rótulos + continuam em revisão manual. Cobertura de 24,66% é métrica de unidades UTF-16 em sequência delimitada no Chromium, não cobertura integral. Registrar aparelho, SO, navegador, modo PWA, hash, dados sintéticos, evidência, passos e resultado. Nenhuma homologação física, certificação WCAG integral ou dispensa foi realizada. Nenhuma autorização para integração à main ou publicação.

## Resultado informado pelo responsável após publicação de 1.1.48/v59 — 06/12/2026
Main `7800a484559bcba647503761b6160db5a01aa5a3`, [PR #21](https://github.com/guslima13/meu-treino/pull/21), [publicação 47678636312](https://github.com/guslima13/meu-treino/actions/runs/47678636312), 7/7 trabalhos aprovados. Homologação física prévia excepcionalmente dispensada por autorização expressa específica desta versão. O responsável realizou e informou o seguinte checklist de uso, 32/32 aprovados, zero falhas, zero pendências e sem observações no resultado final. Não houve acesso aos dados pessoais pelo auditor. Dispositivo, SO, navegador, modo PWA e evidências detalhadas não foram informados. Não registrar como execução integral dos H01–H10 nem como medição independente de quota, teste de exclusão efetiva, restauração, interrupção abrupta, fuso ou acessibilidade especializada. A versão exibida no menu foi confirmada pelo responsável; o cache v59 é identificação da versão publicada, não leitura direta do cache pessoal.

| ID | Grupo | Conferência | Resultado informado |
|---|---|---|---|
| 01 | Atualização e segurança dos dados | Exportar backup e guardar fora do navegador | Aprovado |
| 02 | Atualização e segurança dos dados | Confirmar versão 1.1.48 no menu | Aprovado |
| 03 | Atualização e segurança dos dados | Fechar e reabrir normalmente | Aprovado |
| 04 | Atualização e segurança dos dados | Conferir perfil pessoal | Aprovado |
| 05 | Preservação das informações | Ficha atual | Aprovado |
| 06 | Preservação das informações | Fichas arquivadas | Aprovado |
| 07 | Preservação das informações | Cadastro Geral | Aprovado |
| 08 | Preservação das informações | Cargas cadastradas | Aprovado |
| 09 | Preservação das informações | Registros em Minha Evolução | Aprovado |
| 10 | Preservação das informações | Ajustes futuros | Aprovado |
| 11 | Funcionamento durante o treino | Iniciar treino | Aprovado |
| 12 | Funcionamento durante o treino | Marcação individual | Aprovado |
| 13 | Funcionamento durante o treino | Marcação coletiva preserva séries realizadas | Aprovado |
| 14 | Funcionamento durante o treino | Desmarcação coletiva | Aprovado |
| 15 | Funcionamento durante o treino | Alterar carga e conferir gravação | Aprovado |
| 16 | Funcionamento durante o treino | Finalizar e conferir Minha Evolução | Aprovado |
| 17 | Funcionamento durante o treino | Indicação do próximo treino | Aprovado |
| 18 | Resumo do Treino | Dias da semana | Aprovado |
| 19 | Resumo do Treino | Exercícios por músculo | Aprovado |
| 20 | Resumo do Treino | Séries por músculo | Aprovado |
| 21 | Resumo do Treino | Equipamentos | Aprovado |
| 22 | Resumo do Treino | Execuções | Aprovado |
| 23 | Resumo do Treino | Pegadas | Aprovado |
| 24 | Armazenamento e backup | Tela Armazenamento | Aprovado |
| 25 | Armazenamento e backup | Prévia sem excluir | Aprovado |
| 26 | Armazenamento e backup | Mensagem sobre exclusão de cargas históricas elegíveis | Aprovado |
| 27 | Armazenamento e backup | Cancelar e preservar dados | Aprovado |
| 28 | Armazenamento e backup | Novo backup baixado | Aprovado |
| 29 | Offline e interface | Abrir offline após carregar online | Aprovado |
| 30 | Offline e interface | Marcar série offline durante treino real | Aprovado |
| 31 | Offline e interface | Reconectar e preservar marcação | Aprovado |
| 32 | Offline e interface | Botões, menus, textos, gráficos e janelas | Aprovado |

Os registros anteriores de ausência de autorização e versão 1.1.47 oficial são históricos. Permanecem limitações de homologação especializada, não impeditivas da publicação autorizada. A revisão pós-publicação deve investigar pendências técnicas comprováveis sem usar dados reais ou alterar a main.
