# Meu Treino — Manual oficial de decisões de consolidação
Base: versão 1.1.41 | 04/12/2026 | 42 pontos aprovados
Este documento registra decisões, não certifica sua implementação. A fonte da aprovação é o bate-bola desta etapa. O código e os testes determinam o estado técnico; regras anteriores não discutidas permanecem preservadas. Não publicar nem integrar à main sem aprovação expressa.

## Regras aprovadas
| Nº | Tema | Decisão |
|---|---|---|
| 01 | Lembrete de backup | 90 dias desde a primeira utilização ou última exportação solicitada com sucesso; Agora não: 7 dias; não interromper treino nem bloquear funções; falhas detectáveis não reiniciam a contagem; exportação manual sempre disponível quando tecnicamente segura. Informar que o salvamento do arquivo pelo usuário não é verificável. |
| 02 | Armazenamento | Simular 1, 3, 5 e 10 anos; manter localStorage salvo necessidade comprovada de mudança. |
| 03 | Minha Evolução | Quatro semanas incluindo a atual; preservar interface. |
| 04 | Sincronização | Manter armazenamento local, sem login ou nuvem; transferência por backup. |
| 05 | Recuperação | Ampliar testes de quota, gravação interrompida, fechamento inesperado e restauração; corrigir somente falhas ou vulnerabilidades comprovadas. |
| 06 | Código | Auditar e corrigir problemas comprovados, sem alterar regras, funcionalidades ou identidade visual. |
| 07 | Documentação | Manual oficial único das regras funcionais, técnicas e visuais; atualizar com decisões aprovadas. Este registro é o núcleo de consolidação, não substitui regras anteriores ainda não inventariadas. |
| 08 | GitHub | Conferir e regularizar README e pendências resolvidas; não publicar versão apenas por ajustes administrativos. |
| 09 | Publicação | Agrupar melhorias e correções; priorizar falhas críticas. |
| 10 | Históricos | Sugerir exclusão somente por proximidade do limite de armazenamento, não por tempo de uso; confirmação obrigatória. |
| 11 | Limites de armazenamento | Manter provisoriamente 75% e 90%; reavaliar com os testes. |
| 12 | Backup antes da limpeza | Recomendar backup, sem obrigar sua realização. |
| 13 | Importação | Substituição dos dados principais após validação, confirmação e recomendação de backup prévio; respeitar opções do ponto 31. |
| 14 | Backups antigos | Aceitar versões anteriores válidas e adaptáveis com segurança. |
| 15 | Backups mais recentes | Bloquear formatos incompatíveis e orientar atualização; não descartar campos silenciosamente. |
| 16 | Restauração | Preservar dados anteriores até confirmar a restauração; recuperar automaticamente em falhas, quando tecnicamente possível. |
| 17 | Atualizações | Testar preservação de dados e configurações durante a atualização. |
| 18 | Falhas de atualização | Manter versão anterior funcional até nova versão íntegra e disponível. |
| 19 | Treino em andamento | Adiar atualização até finalizar treino. |
| 20 | Dispositivos físicos | Testes manuais nas mudanças relevantes de armazenamento, desempenho, interface e execução. |
| 21 | Offline | Funcionalidades essenciais disponíveis offline após carregamento inicial completo; internet necessária para obter atualizações. |
| 22 | Treino interrompido | Decisão original de perguntar se deseja retomar ou descartar foi substituída pelo ponto 30; preservar comportamento existente. |
| 23 | Falha no salvamento | Não confirmar finalização sem gravação confirmada; preservar registros, informar erro e permitir nova tentativa. |
| 24 | Duplicidade | Impedir duplicações acidentais por cliques repetidos e tentativas de salvamento, sem confundir registros legítimos distintos; preservar regras existentes de ciclos e fichas. |
| 25 | Espaço insuficiente | Informar problema, preservar dados e orientar backup e liberação de espaço; nunca excluir automaticamente. |
| 26 | Retenção | Definir período após testes; manter provisoriamente seis meses completos e mês atual, incluindo semanas que cruzam a data-limite. |
| 27 | Confirmação de limpeza | Informar período, quantidade de registros e espaço estimado a liberar. |
| 28 | Exclusão total | Permitir reinício do zero com confirmação reforçada e recomendação de backup prévio. |
| 29 | Auditoria | Encerrar levantamento teórico; auditar código e GitHub; novas decisões somente se realmente necessárias. |
| 30 | Encerramento automático | Preservar regra atual: aviso às 23h30; finalização automática às 23h59 da data original, inclusive ao reabrir; preservar cancelamento sem registro quando nenhuma série foi realizada. Substitui decisão original do ponto 22. |
| 31 | Seleção na importação | Preservar opções de restauração de perfil, preferências visuais e Ajustes Futuros e comportamento de compatibilidade vigente. Complementa ponto 13. |
| 32 | Cargas | Preservar permanentemente histórico de cargas; só reavaliar se testes demonstrarem impacto significativo. |
| 33 | Frequência dos alertas | Manter adiamento de 30 dias na faixa de atenção e um dia na crítica; aplicar limites definidos no ponto 11. |
| 34 | Navegadores | Bloquear navegador sem proteção contra sessões simultâneas e orientar uso de navegador compatível. |
| 35 | Atualizações com pendências | Adiar também durante construção/edição de fichas, importação e alterações não salvas. |
| 36 | Cópias internas | Preservar recuperação; avaliar otimização somente após testes e sem comprometer segurança. |
| 37 | Exclusão total e cópias | Remover dados do Meu Treino, inclusive recuperação, rascunhos, perfil e preferências; não remover dados de outros aplicativos. |
| 38 | Corrupção | Priorizar recuperação; oferecer reinicialização com confirmação reforçada se recuperação inviável; nunca excluir automaticamente. |
| 39 | Exportação emergencial | Disponibilizar dados brutos para recuperação técnica; deixar claro que não equivale a backup válido. |
| 40 | Rascunhos | Excluir rascunhos dos Ajustes Futuros do backup convencional; preservar comportamento do backup emergencial existente. |
| 41 | Testes | Investigar todas as falhas; bloquear publicação enquanto existirem regressões comprovadas. Advertências sem problema demonstrado não obrigam alterações. |
| 42 | Implementação | Por etapas: segurança, integridade e estabilidade em primeiro lugar; validar cada etapa. |

## Inventário técnico inicial (leitura estática da versão 1.1.41)
- src/scripts/14-audit-navigation.js: lembrete 90/90; botão de exportar grava adiamento inclusive quando exportData retorna sem exportar. Alterar para 90/7 e tratar falhas detectáveis.
- src/scripts/05-history-review.js: gatilho anual e por ocupação, retenção atual, confirmação e cópia interna; adequar gatilho e confirmação, mantendo histórico de cargas.
- core/14-backup-export.js e core/15-backup-import.js: exportação convencional exclui rascunhos; importação valida schema, apresenta seleção e recomendação de backup, usa diário de recuperação. Regressão e compatibilidade devem ser testadas.
- core/02-storage-and-integrity.js: gravação verificada, recuperação, alteração pendente e tentativa de salvar novamente. Validar caminho de finalização e falhas de quota em diferentes fases.
- 02-forgotten-session.js: encerramento automático existente; preservar.
- 16-approved-review-script.js e service-worker.js: atualização coordenada, deferimento durante atividade e cache offline; testar preservação.
- 22-mt-session-bootstrap.js: trava exclusiva por Web Locks; bloqueio de navegador incompatível.
- 15-future-adjustments-script.js: futureAttrs não inclui Repetições; issue #11 ainda aberta na conferência anterior; confirmar teste antes de encerrar.
- README menciona 1.1.38; template indica 1.1.41. Regularizar sem alterar versão publicada.
- Exclusão total e exportação bruta: verificar todas as rotas antes de implementar, sem pressupor inexistência.
- Testes existentes: tests/audit-138.cjs inclui quota, offline, recuperação de importação, rascunhos e duplicidades; workflow regression.yml inclui cinco suítes. Não confundir leitura com execução.

## Plano de validação
1. Medir volume e margem de transações em cenários sintéticos de 1, 3, 5 e 10 anos, incluindo fichas arquivadas, planos, registros, cargas, anotações e cópias internas. Medir dados principais e pico de importação, não apenas tamanho do backup. 5 MiB é referência, não garantia universal. Usar contexto de navegador descartável.
2. Testar falhas por quota em cada fase relevante, interrupção de importação e recuperação, repetição de finalização, compatibilidade de backups e atualização offline.
3. Revisar resultados antes de definir limites e retenção (11, 26, 36). Não migrar armazenamento sem evidência.
4. Implementar alterações aprovadas em grupos pequenos e executar regressão. Validar em aparelhos físicos nas alterações relevantes.
5. Regularizar documentação/pendências mediante conferência. Não publicar sem aprovação.

## Preservação
Não alterar estética, cadastro e variações de exercícios, fichas, arquivamento, execução, médias, evolução, Ajustes Futuros, trava de sessões ou publicação protegida sem necessidade comprovada e aprovação aplicável. Manual deverá ser complementado com inventário das regras preexistentes quando estas forem auditadas. Nenhuma decisão condicional autoriza exclusão automática.

## Decisão complementar 43 — Tecnologia de armazenamento
Aprovada a investigação e prova de conceito de IndexedDB, motivada pelas limitações observadas na simulação de localStorage (1, 3, 5 e 10 anos). Não autoriza migração na versão publicada. Manter uso local, sem servidor, login, nuvem, dependências externas ou novas tarefas para o usuário; preservar interface, formato de backup e regras de negócio. Uma futura migração deve ser automática, verificável, não destrutiva até confirmação e testada nos navegadores e dispositivos relevantes. A prova de conceito em tests/indexeddb-poc.cjs utiliza dados descartáveis e transações nativas; não altera o código funcional. Antes de integrar, inventariar todas as chaves e rotas de persistência, recuperação e atualização, inclusive falhas durante a migração e compatibilidade com a versão anterior. A eventual troca exige validação e aprovação de publicação.

### Evidência de capacidade do localStorage
Execução 47362066350: 1 ano moderado/intenso concluído em Chromium; 3 anos moderado falhou no diário de importação; 3 anos intenso e 5 anos moderado falharam na cópia de recuperação; 5 anos intenso e 10 anos falharam na gravação principal. São simulações sintéticas, não limites universais. Regressão 47362066207: cinco suítes concluídas com sucesso. Histórico de cargas dedicado e dispositivos físicos ainda precisam de verificação.

## Decisão complementar 44 — Implementação do IndexedDB
Aprovada a implementação gradual em ambiente de auditoria, com migração automática e segura. Prova de conceito: 24 cenários aprovados em Chromium, Firefox e WebKit; cinco suítes de regressão aprovadas. Ver docs/INDEXEDDB_DIAGNOSTICO.md. Não autoriza publicação. Preservar versão oficial 1.1.41, interface, formato lógico dos backups e regras funcionais. Não confirmar operações antes da conclusão da transação. Validar integração, migração real, recuperação, desempenho, compatibilidade e dispositivos físicos antes de publicar.
