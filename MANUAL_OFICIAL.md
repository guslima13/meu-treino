# Meu Treino — Manual oficial de decisões de consolidação
Base oficial: versão 1.1.41 | decisões de 04/12/2026 | 44 pontos aprovados (42 iniciais + 43/44 complementares)
Atualização documental: 05/12/2026. Candidata 1.1.42/cache v53 em audit/consolidacao-1.1.41; validação automatizada final aprovada, não publicada.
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
| 32 | Cargas | Regra histórica: preservar permanentemente histórico de cargas; só reavaliar se testes demonstrarem impacto significativo. Superada pela decisão 45 abaixo na candidata ainda não publicada. |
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

## Inventário técnico inicial (registro histórico da leitura estática da versão 1.1.41; não representa pendências atuais)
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

## Plano de validação original (registro histórico)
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


## Leitura normativa consolidada
As redações das 44 decisões acima são preservadas. As decisões 43 e 44 complementam a decisão 02: a necessidade de mudar o armazenamento foi demonstrada em simulação, e a implementação IndexedDB foi autorizada exclusivamente em auditoria. As decisões 11 e 26 continuam provisórias; a evidência atual sustenta manter 75/90% e seis meses completos + mês atual, inclusive semana de transição. Não há autorização de exclusão automática, mudança de identidade visual ou publicação.

## Regras anteriores auditadas e preservadas
Transcrição das 20 regras aprovadas em [AUDITORIA_1.1.38.md](AUDITORIA_1.1.38.md), sem renumerar as 44 decisões desta consolidação:
1. Uma sessão exclusiva por armazenamento compartilhado; segunda sessão bloqueada antes de inicialização.
2. Deduplicar sessões idênticas; rejeitar IDs iguais com conteúdo conflitante.
3. Validar registros históricos respeitando unidade original, inclusive 0 kg e Corpo; sem reparos silenciosos.
4. Chaves semanais devem ser datas reais de domingo.
5. Referência semanal protegida e consistente.
6. Validar relações, sessões em andamento, dias, ajustes e identidades; preservar histórico legítimo.
7. Recuperar somente com exclusividade; confirmar restauração antes de remover o diário.
8. Ordenação de evolução por unidade atual; demais unidades separadas.
9. Corpo conta como série realizada, não como carga numérica.
10. Minha Evolução vinculada à ficha salva; histórico preservado.
11. Ajustes futuros vinculados à ficha/exercício; alertar antes de exclusão definitiva, preservar ao cancelar ou arquivar.
12. Backup convencional contém ajustes salvos; emergencial pode recuperar rascunhos compatíveis.
13. Limpeza preserva toda semana de transição; demais regras de retenção mantidas.
14. Exportação solicitada não confirma download.
15. Proteger cópias de recuperação; alertar sobre espaço; não apagar dados automaticamente.
16. Atualização somente com consentimento e sem atividade impeditiva, respeitando outras abas.
17. Otimizar autosave sem perder rascunhos recuperáveis.
18. Consolidar CSS gradualmente sem alterar visual aprovado.
19. Revisar acessibilidade, teclado, contraste e toque.
20. Regressão automatizada obrigatória antes de publicação.

Diretriz visual registrada naquela auditoria: destaque #d7ff00, concluído #45d68b, não realizado #cf7474, parcial #eac54c, neutro #a0aaa3, superfície #252b28. Preservar geometria e comportamento aprovados. Alterações específicas de foco e contraste devem ter evidência. A [auditoria estrutural 1.1.39](AUDITORIA_ESTRUTURAL_1.1.39.md) registra regras de composição, preservação da cascata, manutenção dos workers e manifestos legados, ausência de flash normal durante aquisição da trava e critérios de regressão. Não reverter refinamentos posteriores com base em registros históricos de dimensões. Este inventário não pretende esgotar todas as regras anteriores a 1.1.38; o código estável e os testes históricos seguem como referências.

## Estado técnico comprovado (05/12/2026)
- Versão oficial: main 788094383aa3eabc700fd42a5bf956b435bc7d84, 1.1.41. Candidata 1.1.42/cache v53 validada: dd886d5a476d1d10f31b72934a4dd172ae039bff. Base histórica da auditoria ampliada: 9b6d60d2dc02c6beb2510b5db346d04f2ae0e345. IndexedDB padrão somente na candidata. Migração sob trava exclusiva, confirmação atômica, preservação da fonte legada, recuperação prioritária, bloqueio seguro diante de estado incerto; não retornar silenciosamente a cópia antiga.
- [Regressão 47537838401](https://github.com/guslima13/meu-treino/actions/runs/47537838401) e [IndexedDB 47537838391](https://github.com/guslima13/meu-treino/actions/runs/47537838391) concluídos com sucesso. Evidências detalhadas, decisão por decisão, na [matriz das 44 decisões](docs/AUDITORIA_FINAL_44_DECISOES.md), parte integrante deste Manual para rastreabilidade técnica. A classificação E indica evidência favorável delimitada, não homologação integral.
- [Capacidade integrada](docs/CAPACIDADE_INTEGRADA.md): 24 cenários de 1/3/5/10 anos, até 2.600 treinos e 20.800 registros sintéticos de cargas; envelope serializado até 48,25 MB. Limpeza voluntária demonstrada com preservação de cargas, semana limítrofe e recuperação; não mede quota física.
- Desempenho: 864 medições A/B, 72/72 pares favoráveis, 18/18 combinações favoráveis. Redução acumulada estimada (10 anos intenso): Chromium 35,2%, Firefox 39,7%, WebKit 34,2%; não comparação direta inicial/final. Clones 10→6, normalizações 3→2, três verificações de estrutura, três de integridade e uma transação preservadas.
- Segurança: testes automatizados de migração, falhas de atualização, proteção de rascunhos, exclusividade, quota injetada, transação abortada e reabertura. Quota efetiva e interrupção física não demonstradas.
- Acessibilidade: 120 auditorias, nenhuma violação axe reportada, 12/12 testes de teclado e quatro semanas de Minha Evolução. Três grupos com semântica corrigida e cinco botões com nomes específicos sem alteração visual. Contraste renderizado em 390px: 361/429 aprovados, 68 para revisão manual; menor amostra aprovada 5,89:1. 12 avisos inconclusivos do símbolo + persistem; não afirmar certificação WCAG.
- GitHub: issue #11 encerrada após confirmação da regressão na main e candidata; ruleset 28712192 ativo com PR e cinco checks estritos, sem bypass, mas zero revisores mínimos. A autorização expressa é uma regra adicional do projeto. README atualizado na branch de auditoria; não publicar por documentação.

## Validação automatizada final da candidata 1.1.42
Commit validado: `dd886d5a476d1d10f31b72934a4dd172ae039bff` (candidata 1.1.42/cache v53), em 05/12/2026. [Regressão 47542170754](https://github.com/guslima13/meu-treino/actions/runs/47542170754), [IndexedDB 47542170811](https://github.com/guslima13/meu-treino/actions/runs/47542170811) e [A/B 47542170830](https://github.com/guslima13/meu-treino/actions/runs/47542170830): concluídos com sucesso (11/11 jobs: 5 regressão, 3 IndexedDB, 3 A/B). Integridade 51/51; visual, navegadores, acessibilidade, cobertura, composição, limpeza CSS e artefato público aprovados. Atualização consentida 1.1.41/v51 → 1.1.42/v53, migração atômica, perfil, histórico, fonte legada, caches alheios e reabertura offline confirmados em Chromium, Firefox e WebKit (indexeddb-cutover).
- A primeira execução da identificação final falhou em duas expectativas de versão antigas; correção restrita a audit-138.cjs e cards-129.cjs, mais filtros de CI para repetir todas as baterias. Nenhum arquivo funcional alterado pela correção. Ver [relatório consolidado](docs/CANDIDATA_1.1.42.md).
- Matriz: 35 E, 8 P, 1 N. Os resultados não encerram as pendências físicas, manuais e normativas.

## Critérios restantes para liberação
Manter pendências de avaliação física (decisões 05, 11, 20, 25, 26, 43 e 44), análise manual de acessibilidade, inspeção visual das capturas, inventário de regras anteriores e revisão final da candidata. Versão/cache e fluxo de atualização confirmados automaticamente no commit dd886d5a476d1d10f31b72934a4dd172ae039bff; repetir regressão de publicação conforme código efetivamente destinado à main. Nenhuma nova regra de retenção ou exclusão é autorizada por este registro. Não simular homologação física como concluída. Solicitar aprovação expressa antes de integrar/publicar.


## Revisão final de regras preexistentes e critérios físicos
Consultar [revisão final da candidata e roteiro H01–H10](docs/REVISAO_CANDIDATA_HOMOLOGACAO.md), integrante do Manual. Rastreia as 20 regras anteriores, fontes visuais 1.1.40/41 e domínios funcionais examinados; preserva as 44 decisões sem alterar suas redações. Não há inventário normativo exaustivo das aprovações anteriores a 1.1.38, nem homologação física demonstrada. A identificação histórica 1.1.41/cache v52 de auditoria foi substituída pela candidata 1.1.42/cache v53; as três baterias finais foram aprovadas. O roteiro físico permanece não executado.

## Autorização de publicação controlada — 05/12/2026
O responsável autorizou expressamente a publicação de 1.1.42/cache v53, aceitando as ressalvas da homologação física pendente (H01–H10). A autorização é uma exceção para esta publicação, não altera a decisão 20, não certifica conformidade WCAG e não encerra nenhuma lacuna não demonstrada. Classificação 35 E/8 P/1 N mantida. A versão anterior 1.1.41/cache v51 permanece recuperável pelo commit imutável 788094383aa3eabc700fd42a5bf956b435bc7d84. Base executável validada dd886d5a476d1d10f31b72934a4dd172ae039bff; três baterias aprovadas, 11/11 jobs e 51/51 integridade; regressão documental 47543274961 aprovada. Integrar exclusivamente por PR com os cinco checks obrigatórios, sem bypass; confirmar a execução de publicação e o artefato publicado antes de declarar conclusão. Os registros anteriores de não autorização são históricos.
  
### Segurança e recuperação após atualização
Recomendar backup JSON antes de aceitar a atualização, verificar o arquivo efetivamente salvo e conservar cópia. A migração conserva a fonte localStorage, mas as gravações posteriores ocorrem em IndexedDB; a fonte antiga não é backup atualizado. Não reverter simplesmente para 1.1.41/v51, não apagar dados do navegador e não forçar atualização, reset ou nova importação. Se surgir falha crítica, preservar IndexedDB e fonte legada, evitar novas gravações se houver dúvida de integridade, exportar backup válido ou evidência emergencial quando disponível e investigar em contexto descartável. Qualquer correção publicada deverá manter acesso aos dados IndexedDB, cache novo e testes de migração/recuperação; eventual transferência de volta exigiria estratégia específica, validada e autorizada. Não há garantia de recuperação de dados não confirmados. A publicação não acessa nem altera diretamente a instalação ou dados pessoais do responsável.

## Novo ciclo de armazenamento e desempenho — 05/12/2026 (desenvolvimento, não publicado)
Ver [encerramento técnico](docs/ENCERRAMENTO_ARMAZENAMENTO_DESEMPENHO.md). A publicação controlada de 1.1.42/cache v53 foi confirmada em main 66e8e4e0d1da02d1791b68226cf3e8c669b6c4c2 pelos workflows 47544072898/47544165790. O responsável autorizou desenvolver a consulta e limpeza manual de armazenamento independentemente da ocupação, mantendo seis meses completos + atual, semana de transição, dados fundamentais e registros necessários ao Resumo/Minha Evolução. A decisão 10 mantém-se para os alertas automáticos (somente por capacidade; 75/90%); a opção manual constitui complemento expressamente autorizado, não exclusão automática. Backup recomendado, prévia e confirmação obrigatórias, preservação conservadora e gravação atômica. As 44 redações históricas são mantidas; 35 E/8 P/1 N permanece sem reclassificação, e a auditoria complementar não foi retomada. Base validada f3d49ba2172a5f185d8ab816f683de3845faff47, integração final 12/12, 51/51 integridade; não equivale a homologação física. Nenhuma publicação autorizada neste ciclo.

## Auditoria complementar retomada — evidência de 05/12/2026
[Relatório das nove decisões](docs/AUDITORIA_COMPLEMENTAR_NOVE_DECISOES.md). Base executável de desenvolvimento f3d49ba2172a5f185d8ab816f683de3845faff47; auditoria automatizada 4212e4d27bd8193738b48fba564ba3dff86e80d2, 8/8 jobs aprovados (47553300718/47553300642), inclui atualização da oficial IndexedDB e testes da nova limpeza. A classificação 35 E/8 P/1 N permanece, com pendências físicas, manuais e normativas explicitadas. Nova medição de dois alvos de contraste inconclusivos do Firefox em validação. Não há alteração de regras, formato de dados, versão/cache de produção ou autorização para publicar.

## Candidata 1.1.44/v55 — sete refinamentos (05/12/2026)
Oficial 1.1.43/v54: main `01febe64643575fb9798dd936156b3367dffa071`, PR #16, publicação 47556751025 aprovada (7/7 jobs); conferência externa independente do endereço público não demonstrada. Candidata isolada em `feature/armazenamento-pagina`, sem autorização para publicar. [Relatório da candidata](docs/CANDIDATA_1.1.44.md). Os sete ajustes específicos passaram nos três motores no commit daee32bc931c2db1df14488408e2640107b1ae98 (47559068973). A identificação 1.1.44/v55 e regressão geral ainda requerem aprovação automatizada; nenhuma dispensa física anterior se estende automaticamente a esta versão. Mantidas regras de dados e classificação histórica 35 E/8 P/1 N.


## Revisão aprovada após a auditoria 1.1.47/v58 — candidata local, não publicada

As descrições de testes, proteção do histórico de cargas e proteção do Resumo nas seções anteriores são registros históricos. Para a candidata, valem as regras seguintes quando houver conflito.

| Decisão | Regra aprovada |
|---|---|
| 45 (bate-bola 01) | Limpeza confirmada exclui integralmente registros históricos elegíveis, incluindo cargas, séries e marcações. Mantêm-se seis meses completos, mês atual, semana de transição, prévia e confirmação, recomendação de backup e ausência de exclusão automática. Revoga a proteção especial dos três últimos treinos. Não apaga ficha, cadastro ou cargas cadastradas; excluir exercício da ficha/cadastro ou ficha arquivada não apaga realizações. Registros legados cuja elegibilidade temporal não seja verificável são preservados. |
| 46 (bate-bola 02) | Aviso das 23h30, encerramento às 23h59, data e semana do treino seguem a referência de fuso original capturada no início. Registros anteriores que não possuem o fuso original não são reconstruídos com informações inventadas. |
| 47 (bate-bola 03) | Registros legados compatíveis de séries realizadas sem carga/tempo são preservados, com aviso na importação. Ausência não é 0 kg nem Corpo e não entra nas médias. Backups atuais inconsistentes são rejeitados. |

O Resumo do Treino ativo contém apenas as seis visualizações da composição da ficha. O antigo gráfico de cargas e a proteção histórica que o alimentava não integram as regras atuais. As regras acima são aprovadas, mas a implementação candidata ainda depende de regressão e homologação.


## Fechamento da candidata 1.1.48/v59 — sem autorização de publicação
A versão oficial 1.1.47/v58 permanece no commit 398748f2b1eb70cac943817c68acbab54cb7a1b3. O código funcional pós-decisões 45–47 foi validado no commit 75f19a2f3f074d5559ff6181998677b2857c3fb2: [regressão](https://github.com/guslima13/meu-treino/actions/runs/47666497992) e [auditoria complementar](https://github.com/guslima13/meu-treino/actions/runs/47666497980), 15/15 jobs, 66/66 suítes por motor e 21/21 sondagens funcionais. A nova identificação 1.1.48/v59 evita colisão de cache com a versão oficial. A validação é repetida na nova identificação, incluindo atualização consentida direta a partir do commit oficial 1.1.47, dados confirmados, histórico com cargas, fonte legada e reabertura offline. Os testes não equivalem a homologação física. Roteiro H01–H10 permanece pendente; em H02 usar a versão oficial 1.1.47/v58 e em H09 aplicar a decisão 45, sem proteção permanente das cargas elegíveis. Não usar dados reais, não realizar merge nem publicar sem autorização expressa. A classificação histórica 35 E/8 P/1 N não foi reclassificada neste registro.

## Consolidação da validação automatizada de 1.1.48/v59 — 06/12/2026
Base executável validada: `03968eb938657392944aea3f6dfbb3a5c1930643`. [Regressão geral](https://github.com/guslima13/meu-treino/actions/runs/47671073223) e [auditoria complementar](https://github.com/guslima13/meu-treino/actions/runs/47671073215): 15/15 trabalhos, 66/66 execuções de suítes por motor, 21/21 sondagens e 51/51 testes de integridade aprovados. As contagens não são somáveis. Atualização consentida da oficial 1.1.47/v58 e das versões 1.1.41–1.1.46 confirmada nos três motores, incluindo estado confirmado, fonte legada, caches alheios e reabertura offline. O build e a composição pública foram aprovados. Cobertura medida: 24,66% das unidades UTF-16 das fontes numa sequência delimitada de ações do Chromium, não cobertura integral de linhas/ramificações. Os três alvos de contraste renderizado da tela de armazenamento passaram nos três motores; outras análises e tecnologias assistivas reais continuam pendentes. A classificação histórica 35 E/8 P/1 N permanece; a revisão complementar dos diffs e logs foi seletiva, não nova auditoria independente integral das 47 decisões. Ver [registro de homologação](docs/REVISAO_CANDIDATA_HOMOLOGACAO.md) e [armazenamento](docs/ARMAZENAMENTO_DETALHADO.md). H01–H10 não executados em dispositivos físicos. A versão oficial permanece 1.1.47/v58. Não integrar à main, publicar ou criar release sem autorização expressa; eventual dispensa de homologação deve ser específica e registrada.

## Encerramento de 1.1.48/v59 e consolidação das decisões 48–49 — 06/12/2026
A versão oficial 1.1.48/v59 foi integrada por autorização expressa no [PR #21](https://github.com/guslima13/meu-treino/pull/21), main `7800a484559bcba647503761b6160db5a01aa5a3`, árvore `96f179143ce90d8ee048a94055bb464aef1b3b61` idêntica à candidata `14544ae2827afb32d338b140ff230d578eeb4824`. [Publicação](https://github.com/guslima13/meu-treino/actions/runs/47678636312) concluída com 7/7 trabalhos aprovados. A regressão e auditoria da candidata ([47676698412](https://github.com/guslima13/meu-treino/actions/runs/47676698412), [47676698473](https://github.com/guslima13/meu-treino/actions/runs/47676698473)) terminaram com 15/15 trabalhos, 66/66 suítes por motor, 21/21 sondagens e 51/51 verificações de integridade; houve timeout intermitente de `storage-guard-144.cjs:26` no WebKit, seguido de reexecução aprovada sem mudanças; causa não comprovada. A homologação física prévia foi dispensada excepcionalmente para esta versão por decisão expressa registrada no PR #21; H01–H10 completos não foram executados. O responsável relatou 32/32 itens do checklist pós-publicação aprovados, sem falhas ou pendências, inclusive a versão apresentada no menu, preservação dos dados, treino offline e backup. Ver [registro detalhado](docs/REVISAO_CANDIDATA_HOMOLOGACAO.md). Não equivale a homologação integral em todos os aparelhos ou garantia de quota. Os registros anteriores de candidata não publicada são históricos.

| Decisão | Regra aprovada |
|---|---|
| 48 (bate-bola 01 pós-publicação, alternativa A) | Consolidar os limiares de atenção (75%) e crítico (90%) da ocupação estimada, anteriormente provisórios na decisão 11. São parâmetros oficiais, revisáveis se surgirem problemas comprovados. Mantêm-se os demais mecanismos e a vedação de exclusão automática. Estimativa de armazenamento não é garantia de quota física. |
| 49 (bate-bola 02 pós-publicação, alternativa A) | Consolidar a retenção de seis meses completos mais o mês atual, anteriormente provisória na decisão 26. Preservar integralmente a semana de transição e registros de elegibilidade temporal incerta, conforme decisão 45. Limpeza voluntária, prévia, recomendação de backup e confirmação expressa; demais proteções mantidas. Não alterar o código funcional nem a versão por essa consolidação. |

As redações históricas das decisões 11 e 26 permanecem para rastreabilidade; as decisões 48 e 49 retiram seu caráter provisório. A regra 45 permanece vigente. Esta revisão documental está isolada da main; não constitui autorização de nova publicação ou nova alteração funcional. A matriz histórica 35 E/8 P/1 N não foi reclassificada automaticamente.


## Novo ciclo funcional autorizado — 06/12/2026
O responsável aprovou as regras e os protótipos visuais das quatro frentes (01, 02+04, 03, 05) e autorizou iniciar implementação exclusivamente em ambiente isolado, sem publicar. Ver [requisitos e validação das novas funcionalidades](docs/NOVAS_FUNCIONALIDADES_APROVADAS.md), integrante deste Manual. Permanecem vigentes as 49 decisões anteriores, Minha Evolução e Resumo. A aprovação de protótipo não certifica geometria real, compatibilidade ou homologação física. Primeira etapa isolada: domínio histórico e indicadores, sem conexão com o runtime; integração, armazenamento e regressões ainda a validar. Não integrar à main, mudar a instalação publicada ou criar release sem autorização expressa.

## Consolidação complementar — decisões 50 a 53 (08/12/2026)
Base oficial 1.1.52/v63, main `67f495e7922b97d188a0549f4952ae86edbde491`, PR #25, publicação 47981122053 aprovada. O responsável aprovou as quatro alternativas no bate-bola complementar e autorizou exclusivamente consolidação, correção isolada e homologação automatizada, sem nova publicação. As decisões 01–49 permanecem vigentes, exceto refinamentos expressos abaixo; nenhuma dispensa geral de homologação física.

| Decisão | Regra aprovada |
|---|---|
| 50 (A) | Meu Desempenho: última ficha válida observada no dia determina o planejamento não executado. Trocar ficha não apaga, substitui nem desconsidera treinos efetivamente realizados. Ausência de observação válida não comprova falta ou descanso; preservar filtro por identidade. |
| 51 (B) | Último Treino: habilitar a consulta quando houver histórico confirmado compatível de qualquer semana, inclusive somente da semana atual, ou planejamento compatível na semana anterior. Conteúdo exclusivamente da semana imediatamente anterior, pela mesma seleção e identidade de Minha Evolução; na ausência de registros/planejamento dessa semana, informar ausência, sem exibir cargas ou séries de outras semanas. Sem histórico compatível e sem planejamento anterior, manter desabilitado. Preservar bloqueios de segurança e consulta somente leitura. Complementa R03/R05 e a revisão pós-1.1.51. |
| 52 (A) | Meu Desempenho: quando houver sessões completas e parciais no mesmo dia, classificar o agregado como parcial (amarelo). Contabilizar cada sessão e uma data treinada, preservando detalhes, filtro, percentual ponderado e tratamento de incerteza/andamento. Confirma D06. |
| 53 (A) | Cronômetro: ao alterar o intervalo durante a contagem, retornar ao novo valor integral e aguardar acionamento; no modo automático, a próxima marcação individual confirmada também pode iniciar a contagem conforme C05. Não iniciar automaticamente pela simples alteração. Preservar modo, som, segurança e ausência de interferência na duração do treino. Confirma C07. |

### Aderência na base oficial e intervenção
50, 52 e 53 já aderentes nas situações decididas; acrescentar cobertura explícita. 51 divergia por ignorar histórico exclusivamente da semana atual; corrigir somente disponibilidade e mensagem de ausência, sem ampliar o período consultado. Sem mudança de schema, formato de backup, base de dados, preferências ou URL. A classificação histórica 35 E/8 P/1 N da matriz de 44 decisões não é automaticamente reclassificada por esta rodada; revisão de lacunas e homologação física permanecem distintas. Branch audit/decisoes-50-53, sem merge ou deploy. Numeração/cache permanecem os da base nesta etapa isolada; uma eventual candidata distribuível exigirá nova identificação e validação específica antes de autorização de publicação.

## Auditoria integral pós-decisões 50–53 (08/12/2026)
Ver [matriz de rastreabilidade das 53 decisões](docs/AUDITORIA_53_DECISOES.md). Regressão e homologação da consolidação aprovadas (48078861384/48078861285, 19/19). Correção isolada da validação de identificador de schema em backups e prova explícita de paridade Balanço/Meu Desempenho; nova execução necessária. Não reclassificar automaticamente pendências físicas. Não publicar.

### Homologação da auditoria integral
Base `ada4522e53df9654602104ad1e3a926aed55d05a`, workflows 48081501070 e 48081501203, 19/19 jobs e 54/54 contratos de domínio aprovados. Ver seção de resultado na [matriz das 53 decisões](docs/AUDITORIA_53_DECISOES.md). Sem nova correção funcional indicada pelos resultados; preservadas pendências físicas e de identificação/atualização da próxima candidata. Não autoriza publicação.

### Preparação da candidata 1.1.53/v64 — 08/12/2026
Autorização expressa exclusivamente para preparação e homologação isoladas. Base funcional `ada4522e53df9654602104ad1e3a926aed55d05a` aprovada em 19/19 jobs e 54/54 contratos. Atualizar identificadores e expectativas, manter todas as provas de atualização anteriores e acrescentar transição direta da oficial 1.1.52/v63 (`67f495e7922b97d188a0549f4952ae86edbde491`) para 1.1.53/v64, incluindo preferências locais. Preservar schema 114, formato 2, banco IndexedDB v1, URL e regras. Resultados pendentes. Sem merge, release ou deploy.

### Resultado final da candidata 1.1.53/v64 — 08/12/2026
Commit validado `74df4902e7005456600184974c0a12b8a5e1fe73`. Regressão 48091756239: 5/5; homologação 48091756247: 14/14; total 19/19 aprovados, sem falhas ou cancelamentos na execução final. Logs da atualização direta da oficial 1.1.52/v63 confirmados em Chromium, Firefox e WebKit: consentimento, bloqueio durante treino, igualdade integral do snapshot e origem legada, preferências locais preservadas, guard e cache alheio preservados, reabertura offline. Primeira execução teve divergências exclusivamente nas expectativas/fixture de testes, corrigidas sem alterar executável. 53 decisões rastreadas, sem novas decisões necessárias no escopo. Pendências físicas e de acessibilidade manual não substituídas por homologação automatizada. Base oficial main `67f495e7922b97d188a0549f4952ae86edbde491` inalterada. Consolidação documental posterior à execução, sem nova bateria solicitada; publicação não autorizada.

### Autorização de publicação — 08/12/2026
O responsável autorizou expressamente a publicação oficial de 1.1.53/v64 e dispensou a homologação física desta candidata. A dispensa não equivale à aprovação física: permanecem riscos residuais de dispositivos reais, acessibilidade manual, quota física e interrupção física. Preservar todas as proteções existentes, schema 114, backup formato 2 e dados locais; publicação condicionada aos checks obrigatórios do PR e do deploy, sem bypass ou custos adicionais contratados. Base executável validada 74df4902e7005456600184974c0a12b8a5e1fe73, 19/19 jobs. Verificar após deploy; não declarar publicação antes de sucesso.


## Ajustes funcionais e visuais solicitados — candidata 1.1.54/v65 (23/12/2026)
- A reordenação por pressão longa dos cards de um mesmo dia é permitida fora do modo de edição, durante o treino e após a conclusão, com as proteções de integridade e armazenamento preservadas. A ordem não altera as marcações e cargas do exercício nem o histórico definitivo; exclusões, substituições e transferências entre dias continuam sujeitas às regras existentes.
- Ao confirmar a última série (individualmente ou pelo comando de concluir o exercício), atingir 100% real das séries previstas e dos exercícios abre a confirmação visual padrão “Deseja encerrar o treino?”, com “Voltar” e “Confirmar”. Voltar conserva o treino em andamento e seus registros; Confirmar usa o fluxo de finalização existente. A finalização automática por prazo de segurança não muda.
- Ao arrastar os cards, mostrar apenas uma prévia compacta da identificação, sem duplicação de controles, mantendo a identidade visual e permitindo rolagem durante o arraste.

Esses ajustes foram solicitados para a próxima candidata; a autorização de publicação não se presume. A homologação física continua distinta da regressão automatizada.
