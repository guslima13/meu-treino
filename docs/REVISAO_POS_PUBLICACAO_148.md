# Revisão técnica pós-publicação — 1.1.48/v59

Base oficial: 7800a484559bcba647503761b6160db5a01aa5a3. Decisões 48–49 e checklist 32/32 informados pelo responsável registrados no commit 517d0035f6132431049bd1bc47bb42fca3f51a96. Nenhuma modificação funcional, merge, deploy ou nova versão autorizada nesta revisão.

| ID | Evidência na base publicada | Classificação e encaminhamento |
|---|---|---|
| T01 | tests/storage-guard-144.cjs:16,21,26; src/storage/migration.js:17–23; tests/indexeddb-workout-ui.cjs:334–338. Timeout anterior em query-error na reabertura, seguido de aprovação sem alteração. O mock usa só a instância de StorageManager; outro teste documenta recriação de wrappers WebKit e mantém referência/protótipo. | Hipótese de instabilidade da fixture, não causa demonstrada. Executar quatro tentativas originais e quatro com referência/protótipo, mesmos asserts e logs de todos os resultados. Nenhuma mudança na suíte original. |
| T02 | src/scripts/22-mt-session-bootstrap.js:159–160 chama refreshWeeklyPlan duas vezes consecutivas; src/storage/session.js:39–43 verifica relógio e persiste somente quando recordWeeklyPlan muda a base; src/scripts/core/19-weekly-evolution.js:206–229 também verifica relógio. | Redundância estática demonstrada. Medir a segunda chamada e paridade de recuperação semanal antes de propor remover; não afirmar que haja gravação dupla. |
| T03 | tests/coverage-139.cjs:36 utiliza ?auditoria-legado=1; linha 65 somente exige alguma execução no núcleo. | Medição existente de 24,66% não representa o fluxo padrão IndexedDB ou a união das suítes, nem cobertura de ramos/linhas. Ampliar medição sem substituir testes existentes nem usar números como prova de código morto. |
| T04 | src/storage/workout-ui.js:1–2, src/storage/migration.js:1–4 e comentários de inicialização descrevem estágio experimental anterior. | Inconsistência documental, sem efeito funcional. Ajustar somente após conferir usos e histórico, preservando a intenção dos comentários de segurança. |

## Conferência seletiva dos mecanismos de armazenamento

A revisão estática de src/storage/indexeddb.js, migration.js, session.js e workout-storage.js confirma a estrutura de transação com revisão esperada, confirmação por oncomplete, proteção contra revisões conflitantes, manutenção da operação pendente em falha, bloqueio de migração sobre fonte legada divergente, bloqueio de snapshot ausente com marcador presente, recuperação explícita, prévia/confirmacão reforçada para redefinição e preservação de evidências. Isso não demonstra durabilidade física universal: a confirmação de uma transação não equivale a garantia de gravação em disco sob interrupção abrupta; a persistência solicitada ao navegador não elimina risco de quota/evicção. Não há defeito novo comprovado nesses caminhos na leitura seletiva. Não usar dados pessoais, desligamento forçado de aparelho pessoal ou limpeza real.

## Limites

A análise é parcial, não nova auditoria integral. Os caminhos de backup, desempenho, resíduos e acessibilidade ainda requerem revisão dirigida. Não há decisão de negócio adicional necessária nesta etapa. A matriz histórica 35 E/8 P/1 N permanece histórica, sem reclassificação automática. Nenhuma execução diagnóstica é declarada aprovada até inspeção dos resultados.

## Resultados do diagnóstico WebKit
[47706592874](https://github.com/guslima13/meu-treino/actions/runs/47706592874): 4/4 variante original e 4/4 variante com wrapper retido/protótipo aprovadas. Nenhuma reprodução; causa anterior permanece não demonstrada. Não alterar o app nem a suíte original apenas por essa hipótese. [Regressão 47706592787](https://github.com/guslima13/meu-treino/actions/runs/47706592787) aprovada.

## T03 — Medição complementar
Instrumentação separada do teste `indexeddb-integrated-ui.cjs`, preservando todos os asserts e coletando união dos intervalos V8 no modo padrão IndexedDB. Cenários de interface/backup, quatro viewports, falhas simuladas de quota, aborto/reabertura e recuperação de inicialização. Captura separada de todas as páginas, inclusive antes de fechar. Não substituir a métrica legada nem afirmar cobertura integral; resultados pendentes.
