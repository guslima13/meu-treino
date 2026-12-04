# Marco 6 — Matriz de rastreabilidade das 44 decisões

Data: 04/12/2026. Base auditada: `ed46d0d8f9835517dbf1535f5aa56c99f0f3d58b`. Fonte normativa: [MANUAL_OFICIAL.md](../MANUAL_OFICIAL.md), pontos 01–42 e complementares 43–44. Não altera decisões, não autoriza publicação. Os nomes de testes abaixo referem-se a arquivos em `tests/` (extensão .cjs); fontes em src quando indicadas.

## Evidência de execução
- [IndexedDB 47440309483](https://github.com/guslima13/meu-treino/actions/runs/47440309483), commit 5186afb: 17 arquivos de teste aprovados em cada um dos três motores, incluindo entrada padrão, migração, recuperação e offline. Parte das suítes cria fixture em runtime legado e conecta a sessão manualmente; não confundir com cobertura completa do fluxo padrão.
- [Regressão 47441219274](https://github.com/guslima13/meu-treino/actions/runs/47441219274), commit ed46d0d: cinco suítes aprovadas (integridade, visual, navegadores, acessibilidade, cobertura). Alteração posterior ao teste IndexedDB apenas no arquivo de regressão audit-138.cjs. Não constitui nova execução IndexedDB neste commit.
- E = evidência favorável nos cenários específicos examinados; P = parcial, pendência ou necessidade de confirmação adicional; N = sem evidência. E não é homologação universal nem autorização de publicação. 23 E, 20 P, 1 N.

| Nº | Decisão | Estado | Evidência | Avaliação e lacunas |
|---|---|---|---|---|
| 01 | Lembrete de backup | E | indexeddb-reminders; workout-ui | 90/7 dias, falha de solicitação, atividade, persistência; verificação de download limitada ao navegador. |
| 02 | Armazenamento | P | indexeddb-poc; diagnóstico | 24 cenários de protótipo; falta carga dedicada, pico e operações reais da versão integrada. Decisões 43/44 complementam. |
| 03 | Minha Evolução | P | audit-138; regressão visual | Referência semanal e unidades verificadas no legado; falta janela exata de quatro semanas e paridade na entrada padrão. |
| 04 | Sincronização | E | indexeddb-cutover; indexeddb-backup | Persistência local e transferência via backup; funcionamento offline. |
| 05 | Recuperação | P | indexeddb-workout-storage; migration; cutover; workout-ui | Abortos e reabertura testados; ampliar quota real, interrupção abrupta e dispositivo físico. |
| 06 | Código | P | regression; indexeddb | Alterações graduais e cinco suítes verdes; auditoria das rotas finais em curso. |
| 07 | Documentação | P | MANUAL_OFICIAL.md; esta matriz | 44 decisões localizadas; consolidar regras preexistentes, resultados e pendências no manual final. |
| 08 | GitHub | P | README.md; MANUAL_OFICIAL.md | README ainda informa 1.1.38; verificar issues, inclusive #11, antes de encerrar. |
| 09 | Publicação | E | histórico da branch; main 7880943 | Sem publicação automática desta candidata; alterações agrupadas. |
| 10 | Históricos | E | indexeddb-history-cleanup; workout-ui | Capacidade e confirmação exigidas, sem limpeza periódica automática. |
| 11 | Limites de armazenamento | P | indexeddb-reminders | 75/90% e estimativa desconhecida testados; reavaliar após simulação integrada, sem mudar unilateralmente. |
| 12 | Backup antes da limpeza | P | workout-ui; indexeddb-history-cleanup | Limpeza exige confirmação, não exportação; conferir mensagem e fluxo na entrada padrão. |
| 13 | Importação | E | indexeddb-backup; workout-ui | Prévia, confirmação, substituição atômica, opções e rejeição de inválidos. |
| 14 | Backups antigos | E | indexeddb-backup | Fixture anterior sem campos opcionais é aceita e adaptada; não equivale a todos os arquivos históricos possíveis. |
| 15 | Backups mais recentes | E | indexeddb-backup; workout-ui | Schema 999 rejeitado, interface orienta; testar campos desconhecidos adicionais na auditoria ampliada. |
| 16 | Restauração | E | indexeddb-backup; migration; cutover | Rollback de importação, cópia anterior e recuperação automática verificadas. |
| 17 | Atualizações | E | audit-138; cutover | Migração das versões 1.1.37–1.1.41, cache, origem final intacta e reabertura offline; configurações também cobertas por cutover e workout-ui. |
| 18 | Falhas de atualização | P | audit-138; service-worker.js | Versão ativa mantida durante instalação/espera; falta injetar falha de instalação da candidata e verificar versão anterior. |
| 19 | Treino em andamento | P | src/scripts/16-approved-review-script.js; auditBusy | Proteção estática; falta teste real de atualização aguardando finalização no modo padrão. |
| 20 | Dispositivos físicos | N | Manual 20/44 | Nenhuma homologação física demonstrada. Playwright WebKit não equivale a Safari/iPhone instalado. |
| 21 | Offline | E | indexeddb-cutover | Service Worker real; rede indisponível, treino, cargas, finalização, fechamento, reabertura, reconexão. |
| 22 | Treino interrompido | E | indexeddb-cutover | Substituído pelo 30; retomada preservada, sem nova confirmação incompatível. |
| 23 | Falha no salvamento | E | indexeddb-workout-ui; workout-storage | Aborto de gravação e nova tentativa sem confirmação prematura. |
| 24 | Duplicidade | E | indexeddb-workout-ui; cutover; audit-138 | Cliques críticos, retorno/reinício e histórico sem duplicação após reabrir. |
| 25 | Espaço insuficiente | P | indexeddb-reminders; workout-ui; workout-storage | Estimativa e abortos simulados; verificar mensagem com QuotaExceededError real/simulada em todas as rotas. |
| 26 | Retenção | P | indexeddb-history-cleanup | Seis meses completos + atual, semana de transição; decisão final depende de capacidade. |
| 27 | Confirmação de limpeza | E | indexeddb-history-cleanup; workout-ui | Prévia de período, contagem e bytes estimados; confirmação/revisão obsoleta rejeitadas. |
| 28 | Exclusão total | E | indexeddb-migration; workout-ui | Redefinição normal com confirmação reforçada e cancelamento; base irrecuperável é lacuna específica do 38. |
| 29 | Auditoria | E | MANUAL_OFICIAL; histórico e esta matriz | Auditoria iniciada, sem novas regras inventadas. |
| 30 | Encerramento automático | P | indexeddb-cutover; audit-138 | Aviso 23h30 e corte 23h59 com série marcada aprovados; testar no padrão também cancelamento automático sem séries. |
| 31 | Seleção na importação | E | indexeddb-backup; workout-ui | Perfil, layout e ajustes escolhidos/restaurados ou mantidos conforme opções. |
| 32 | Cargas | P | indexeddb-history-cleanup; workout-ui | Histórico preservado na limpeza; falta simulação prolongada com loadHistory dedicado. |
| 33 | Frequência dos alertas | E | indexeddb-reminders | 30 dias e 1 dia; faixas e atividade testadas. |
| 34 | Navegadores | P | 22-mt-session-bootstrap; browser-138; audit-138 | Trava e segunda aba verificadas; falta simular indisponibilidade de Web Locks na abertura padrão. |
| 35 | Atualizações com pendências | P | 16-approved-review-script.js; workout-ui | protectedDraft ainda consulta localStorage mesmo com IndexedDB ativo; risco de adiar atualização após rascunho durável. Testar e corrigir se confirmado; cobrir construção, edição, importação, pendência. |
| 36 | Cópias internas | P | indexeddb-migration; history-cleanup; workout-storage | Cópias e transações testadas; não otimizar antes de medir capacidade integrada. |
| 37 | Exclusão total e cópias | E | indexeddb-migration; workout-ui | Intenção durável, retomada, chaves próprias e preservação de outros aplicativos. |
| 38 | Corrupção | P | indexeddb-cutover; migration; 22-mt-session-bootstrap | Recuperação e bloqueio seguro aprovados; tela de bloqueio só oferece retry e exportação. Falta disponibilizar reinicialização explícita para corrupção irrecuperável, jamais para versão mais recente ou base não verificada. |
| 39 | Exportação emergencial | E | indexeddb-cutover; migration | Download de evidência bruta com formato próprio, sem outros apps; não é backup importável. |
| 40 | Rascunhos | E | indexeddb-backup; workout-ui; cutover | Backup convencional exclui rascunho; emergencial restaura rascunho compatível e reabertura. |
| 41 | Testes | E | regression; indexeddb; histórico | Falhas investigadas e corrigidas antes de avançar; publicação ainda bloqueada por pendências de auditoria. |
| 42 | Implementação | E | histórico da branch | Marcos 1–5 executados em etapas e validados; sem alteração na main. |
| 43 | Tecnologia de armazenamento | P | docs/INDEXEDDB_DIAGNOSTICO.md; indexeddb-poc; cutover | Viabilidade e migração não destrutiva demonstradas; capacidade integrada e físicos pendentes. |
| 44 | Implementação do IndexedDB | P | indexeddb-cutover; audit-138; 17 suítes IndexedDB | Ativação padrão na auditoria; falta homologação final, capacidade/desempenho e físicos antes de publicação. |

## Ordem proposta para fechar lacunas
1. Segurança: reproduzir e corrigir 38 (reinicialização explicitamente confirmada somente quando não houver recuperação válida e for possível validar a intenção) e 35 (verificar proteção de rascunhos no armazenamento ativo; nunca desbloquear atualização com gravação pendente). Validar 18/19/34 e 30 sem séries no modo padrão.
2. Capacidade: simular 1/3/5/10 anos no fluxo integrado, inclusive loadHistory dedicado, cópia interna, importação, exportação, tempo e pico. Revisar 11/26/36 somente com evidência, sem alteração automática de limites/retensão.
3. Regressão integrada: incluir Minha Evolução, leituras, layout e acessibilidade; testar quota e fechamento inesperado. Homologação física separada, quando possível, sem afirmar conclusão antes da evidência.
4. Regularizar README, questões GitHub e Manual Oficial; preparar candidata e solicitar aprovação expressa antes de publicar. Main permanece 1.1.41.

Esta matriz é um diagnóstico de rastreabilidade, não substitui os testes ou o manual. Não houve alteração de código funcional nesta rodada.
