# Auditoria integral de aderência — 53 decisões
08/12/2026. Branch audit/decisoes-50-53. Base oficial 1.1.52/v63, 67f495e7922b97d188a0549f4952ae86edbde491; base isolada 894239a3c3e35192b4452bb137ab64130882e4d1, 19/19 jobs aprovados nos workflows 48078861384 e 48078861285. Sem merge, deploy ou nova versão. Nenhum dado pessoal acessado.

## Critério de rastreabilidade
Leitura do Manual Oficial, requisitos de novas funcionalidades, matriz histórica de 44 decisões, relatório das nove decisões, módulos de histórico, cronômetro, configurações, perfil/peso, importação/exportação, integridade, migração e sessão IndexedDB, e testes associados. A tabela cobre cada decisão; não equivale a execução independente de cada cenário histórico nesta rodada. E = evidência automatizada/documental existente no escopo indicado; P = parcial ou nova verificação pendente; N = física não demonstrada; S = regra substituída/consolidada, aplicar decisão indicada. Evidências antigas são referência, não aprovação automática da versão futura.

| Decisão | Estado de revisão | Fonte/escopo |
|---|---|---|
| 01 | E | indexeddb-reminders / matriz histórica: 90/7 dias; solicitação não prova download. |
| 02 | E | indexeddb-capacity; migração para IndexedDB autorizada em 43–44; quota real não garantida. |
| 03 | E | weeklyRecords, history-modes-visual; quatro semanas, média, referência anterior. |
| 04 | E | indexeddb-cutover/backup, settings-weight-indexeddb; armazenamento local/offline. |
| 05 | P | indexeddb-storage-layer/migration/cutover; interrupção física e quota real não demonstradas. |
| 06 | P | Regressão 5/5 e 14/14 específicos; inspeção humana/assistiva e auditoria exaustiva não demonstradas. |
| 07 | P | Manual 53 decisões, complementos; inventário anterior a 1.1.38 não demonstrado. |
| 08 | E | README, histórico do PR 25; atualizar referência de publicação sem publicar por documentação. |
| 09 | E | Branch isolada, main inalterada; publicação condicionada. |
| 10 | E | indexeddb-history-cleanup, regra 45: alerta automático por capacidade; limpeza voluntária permitida. |
| 11 | S | 48 confirma 75/90%. |
| 12 | E | Matriz histórica, indexeddb-history-cleanup; recomendação sem obrigação. |
| 13 | E | prepareBackupImport/Restore, session.restoreBackup; confirmação, revisão e transação. |
| 14 | E | indexeddb-backup; backup antigo sem campos opcionais; teste de schema numérico textual compatível. |
| 15 | P | Versão futura e configurações incompatíveis já rejeitadas; lacuna de schema malformado na importação corrigida, teste novo pendente. |
| 16 | E | indexeddb-backup, migration, session; aborto, recuperação, retry. |
| 17 | P | indexeddb-cutover: atualização oficial 1.1.51/v62→1.1.52/v63; próxima versão ainda não numerada. |
| 18 | E | indexeddb-cutover: instalação falha e versão anterior funcional, evidência histórica. |
| 19 | E | indexeddb-cutover: atualização bloqueada durante treino. |
| 20 | N | Aparelho físico não acessível, validação física do responsável não substituída por Playwright. |
| 21 | E | indexeddb-cutover, settings-weight-indexeddb; offline e reabertura. |
| 22 | S | 30 substitui pergunta de retomada. |
| 23 | E | indexeddb-workout-ui, workout-balance-114: falha e retry sem sucesso prematuro. |
| 24 | E | histórico/session, workout-balance-114: substituição, não duplicação. |
| 25 | P | indexeddb-capacity, storage-layer; quota injetada não equivale a quota real. |
| 26 | S | 49 confirma seis meses e mês atual; 45 preserva semana limítrofe/incertos. |
| 27 | E | indexeddb-history-cleanup: prévia e revisão, evidência histórica e regressão atual. |
| 28 | E | indexeddb-migration/cutover; confirmação reforçada. |
| 29 | E | Auditoria e decisões 50–53; apenas lacunas de negócio indispensáveis. |
| 30 | E | indexeddb-cutover e workout-balance-114; 23h30/23h59, vazio sem histórico. |
| 31 | E | indexeddb-backup e settings-weight-indexeddb: restauração seletiva; perda de peso requer confirmação. |
| 32 | S | Revogada parcialmente por 45: excluir cargas históricas elegíveis com confirmação. |
| 33 | E | indexeddb-reminders; 30/1 dias, histórico. |
| 34 | E | indexeddb-cutover, storage-guard-144; Web Locks sem bypass. |
| 35 | E | indexeddb-cutover; edição/construção/importação/pendências. |
| 36 | E | indexeddb-storage-layer/capacity; cópia de recuperação e atomicidade. |
| 37 | E | migration.reset e testes de reset; quatro chaves locais de configurações/cronômetro incluídas. |
| 38 | E | indexeddb-migration/cutover; recuperação prioritária e schema futuro protegido. |
| 39 | E | indexeddb-cutover/migration; exportação emergencial distinta do backup. |
| 40 | E | prepareBackupPayload e indexeddb-backup: exclui rascunho convencional. |
| 41 | P | Bateria anterior 19/19; nova bateria necessária para alterações desta auditoria. |
| 42 | E | Correções pequenas, branch isolada; main sem mudanças. |
| 43 | P | IndexedDB consolidado, quota física e aparelhos pendentes. |
| 44 | P | Migração automatizada, armazenamento, proteção e recuperação; homologação física e nova atualização direta pendentes. |
| 45 | E | indexeddb-history-cleanup, decisão 49; histórico elegível, cargas, semana de transição. |
| 46 | E | Calendar original, indexeddb-cutover; fallback de data de finalização de legado conforme revisão 1.1.51, rotulado e não reescrito. |
| 47 | E | prepareBackupImport e training-history-features: ausências legadas preservadas, atuais inválidas rejeitadas. |
| 48 | E | Decisão normativa definitiva 75/90%, indexeddb-reminders/capacity; quota física não garantida. |
| 49 | E | Decisão normativa definitiva, indexeddb-history-cleanup; sem exclusão automática. |
| 50 | E | observeDay, teste explícito na rodada 19/19: última ficha e sessões preservadas. |
| 51 | E | weeklyHistoryReference152, history-modes-visual; 19/19: histórico qualquer semana habilita, conteúdo só anterior. |
| 52 | E | dayStatus, teste explícito 19/19; agregado parcial. |
| 53 | E | rest-timer.configure/mark, teste explícito 19/19; novo intervalo aguarda ação. |

## Interações entre funcionalidades
- Balanço usa summarize diretamente; Meu Desempenho usa weeklyPerformanceSummarizer152 que reconcilia planejamentos. Não se presume divergência em sessões válidas recém-finalizadas. Acrescentada comparação explícita dos indicadores para cada cenário de balanço existente, incluindo retorno, reinício e recuperação. Se houver falha, investigar a origem antes de alterar cálculos.
- Backups: prepareBackupImport comparava Number(appSchema||0)>114, permitindo valores como "114x", null, booleano, objeto e números fracionários a serem normalizados como 114. Validação restrita à importação: ausência continua compatível; inteiro não negativo até 114 e representação textual numérica histórica são aceitos, formatos malformados e versões futuras rejeitados. Teste de prévia e restauração rejeitada com snapshot íntegro. Não alterar classificadores de migração persistida sem teste específico.
- Preferências locais: código e testes de backup/reset/reabertura confirmam separação de configurações locais, histórico de peso vinculado ao perfil e opção de restauração, e remoção das quatro chaves próprias no reset total. Não incluir preferências locais em backup.
- Retenção: aplicar 45/49 aos registros de treino e planejamento; histórico de peso é parte do perfil conforme requisitos implementados, não tratar como histórico de carga. Não alterar dados por analogia.
- Limites: nenhuma inspeção física, nenhum teste novo concluído ainda neste commit, nenhuma garantia de quota real ou conformidade integral. Nenhuma nova decisão de negócio identificada nesta revisão; preservar documentação e investigação de falhas sem publicação.

## Resultado da homologação da auditoria integral — 08/12/2026
Base executável validada: `ada4522e53df9654602104ad1e3a926aed55d05a`. [Regressão 48081501070](https://github.com/guslima13/meu-treino/actions/runs/48081501070) 5/5, [homologação 48081501203](https://github.com/guslima13/meu-treino/actions/runs/48081501203) 14/14, total 19/19 jobs concluídos com sucesso. Contratos de domínio 54/54, zero falhas. Nos três motores Chromium, Firefox e WebKit: indexeddb-backup executado com rejeição dos identificadores de schema malformados em prévia/restauração, preservação do snapshot e versão textual histórica compatível; workout-balance-114 executado com as novas assertivas de paridade Balanço/Meu Desempenho (quatro viewports por motor, retorno, reinício, descarte, falha/retry e demais cenários aplicáveis); histórico e cronômetro aprovados. Cutover da oficial 1.1.51/v62 para base isolada ainda identificada como 1.1.52/v63 confirma consentimento, bloqueio durante treino, igualdade do snapshot, origem legada, guard e caches alheios preservados, reabertura offline. Os testes não validam uma futura transição da oficial 1.1.52/v63 para uma nova versão/cache. Pontos 15 e 41 passam a E no escopo automatizado desta rodada; demais ressalvas da tabela permanecem, inclusive 05,06,07,17,20,25,43,44. Nenhuma regressão demonstrada a corrigir neste resultado. Inspeção física/assistiva, quota real e interrupção física não demonstradas; achados inconclusivos de contraste não equivalem a aprovação WCAG. Nenhuma nova decisão de negócio indispensável identificada no escopo revisado. Próxima preparação distribuível requer numeração/cache distintos e teste direto a partir da oficial atual; não publicar sem autorização. Este fechamento é exclusivamente documental; preservar base funcional validada. Main verificada em 67f495e7922b97d188a0549f4952ae86edbde491.

### Preparação 1.1.53/v64: primeira execução
Workflows 48084518022 e 48084517967: identificadas duas expectativas de versão antiga em cards-129/audit-138 e captura da origem local antes da escrita deliberada das preferências sintéticas no novo teste de cutover. Os logs Chromium e Firefox confirmam que a única diferença da origem foi a chave de preferências inserida pelo próprio teste; mover captura após fixture e manter igualdade integral, sem remover nenhuma assertiva de segurança. Corrigir exclusivamente testes/documentação, sem alteração do executável. Repetir homologação; nenhuma publicação.

### Resultado final da candidata 1.1.53/v64 — 08/12/2026
Commit validado `74df4902e7005456600184974c0a12b8a5e1fe73`. Regressão 48091756239: 5/5; homologação 48091756247: 14/14; total 19/19 aprovados, sem falhas ou cancelamentos na execução final. Logs da atualização direta da oficial 1.1.52/v63 confirmados em Chromium, Firefox e WebKit: consentimento, bloqueio durante treino, igualdade integral do snapshot e origem legada, preferências locais preservadas, guard e cache alheio preservados, reabertura offline. Primeira execução teve divergências exclusivamente nas expectativas/fixture de testes, corrigidas sem alterar executável. 53 decisões rastreadas, sem novas decisões necessárias no escopo. Pendências físicas e de acessibilidade manual não substituídas por homologação automatizada. Base oficial main `67f495e7922b97d188a0549f4952ae86edbde491` inalterada. Consolidação documental posterior à execução, sem nova bateria solicitada; publicação não autorizada.

### Autorização de publicação — 08/12/2026
O responsável autorizou expressamente a publicação oficial de 1.1.53/v64 e dispensou a homologação física desta candidata. A dispensa não equivale à aprovação física: permanecem riscos residuais de dispositivos reais, acessibilidade manual, quota física e interrupção física. Preservar todas as proteções existentes, schema 114, backup formato 2 e dados locais; publicação condicionada aos checks obrigatórios do PR e do deploy, sem bypass ou custos adicionais contratados. Base executável validada 74df4902e7005456600184974c0a12b8a5e1fe73, 19/19 jobs. Verificar após deploy; não declarar publicação antes de sucesso.
