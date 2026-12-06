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

## T03 — Resultado da cobertura IndexedDB (06/12/2026)
[47707157792](https://github.com/guslima13/meu-treino/actions/runs/47707157792) aprovado; [regressão 47707157745](https://github.com/guslima13/meu-treino/actions/runs/47707157745) aprovada. 6 páginas, 48/48 fontes capturadas, 36,18% das unidades UTF-16 na união dos cenários exercitados. IndexedDB 81,56%, migration 36,34%, workout-storage 75,95%, session 27,72%, app-rules 80,74%, workout-ui 58,67%. Não é comparação direta com os 24,66% da bateria legada, não inclui todas as suítes nem mede ramos/linhas. Rotas de quota simulada (perfil, rascunho, ajuste futuro, preferência, navegação, restauração), fechamento após aborto e recuperação na inicialização passaram; quatro viewports sem erros de página. Baixa cobertura de um módulo nesta sequência não prova defeito ou ausência de outros testes.

## T05 — Inventário estrutural e acessibilidade
O inventário estrutural do job cobertura de 47707157745 registra 93 fontes, 658 nomes de funções e cinco nomes repetidos (fit, block, sync, open, emergencyEvidence). A conferência dos escopos nas fontes oficiais mostra funções locais de closures/IIFEs ou módulos distintos; não constituem colisões nem duplicação funcional demonstrada. Os 3.023 usos de !important são inventário, não evidência de estilo descartável. Não remover funções, compatibilidade legada, folhas de estilo ou URLs PWA por heurística de nomes/percentual.

A bateria IndexedDB de 47707157792 registra ausência de overflow, violações graves ou outras violações reportadas nas telas/estados examinados nos quatro viewports. Em 390 px, a análise renderizada dos alvos selecionados registra 120 aprovações, mínimo 6,24:1, zero resultados rendered-review e 23 alvos manuais (SVG/símbolos/texto aninhado). Os avisos label-content-name-mismatch do cadastro envolvem os botões + (template linhas 326,337–340), com nomes acessíveis descritivos Adicionar exercício/grupo muscular/equipamento/execução/pegada. Não tratar automaticamente símbolo não linguístico como texto que deva ser prefixado no nome; revisar contraste não textual, significado e uso assistivo sem alterar aparência. Não declarar certificação WCAG, inspeção humana das capturas ou teste com leitor de tela físico. Os 120/23 são contagens desta bateria, não soma com a auditoria histórica.

## T02 — Refinamento da leitura de desempenho
Benchmark da regressão 47707157745: mediana de inicialização 84,05 ms candidata versus 68,95 ms referência histórica do teste (10 amostras por variante, Chromium headless, HTTP local, sem worker). Diferença aproximada de 15,10 ms; métrica descritiva, não comparação entre a 1.1.47 e a 1.1.48 sem verificar a referência fixa, não latência física. A chamada consecutiva refreshWeeklyPlan em bootstrap permanece candidata a simplificação; primeiro verificar idempotência, proteção do relógio, recuperação de lacunas e revisão confirmada. Não há justificativa para excluir a segunda chamada ou reestruturar o armazenamento sem teste dirigido de equivalência.

## T02 — Sondagem dirigida de idempotência
O probe 21 existente já comprova que a segunda chamada não incrementa a revisão no cenário normal. Foi preparada sondagem separada de sete cenários (planejamento ausente, lacunas, supressão de recuperação, relógio inconsistente, plano inalterado, treino concluído e mudança de semana), utilizando as funções de domínio reais e repositório de teste em memória com controle de revisão. A igualdade da revisão, do snapshot e do estado hidratado após a segunda chamada é exigida. A execução é pendente; não modifica a inicialização publicada nem demonstra todos os cenários temporais possíveis.

## T04 — Comentários desatualizados
Confirmados nos cabeçalhos de indexeddb.js, migration.js, session.js e workout-ui.js. Classificação documental. A nomenclatura histórica das funções e os caminhos de compatibilidade permanecem intocados; não há correção funcional necessária. Como a alteração dos comentários das fontes exigiria regenerar index.html, não foi feita nesta fase de investigação.

## Limitações finais da acessibilidade
Os 23 alvos inconclusivos desta bateria são símbolos/SVG/texto aninhado; não constituem 23 defeitos. Nomes acessíveis dos controles + são descritivos; símbolos visuais não são automaticamente rótulos linguísticos. Sem teste humano de tecnologia assistiva e inspeção dos elementos renderizados, não declarar aprovação integral. Manter a aparência aprovada e não inventar problemas. A revisão de contraste não textual e tecnologias assistivas reais permanece fora das evidências concluídas.
