# Diagnóstico IndexedDB — decisão 43
Base funcional 1.1.41, sem alteração de produção. Prova de conceito: [execução 47365447131](https://github.com/guslima13/meu-treino/actions/runs/47365447131). Regressão: [47365447041](https://github.com/guslima13/meu-treino/actions/runs/47365447041).

## Evidências
24 cenários aprovados (8 por navegador: Chromium, Firefox, WebKit), abrangendo 1, 3, 5 e 10 anos nos perfis moderado e intenso. Os registros sintéticos passaram por isValidWorkoutData e auditIntegrity138. Cópia inicial de strings legadas selecionadas, aborto explícito da transação inicial, gravação e leitura, aborto explícito da atualização, reabertura da base, substituição atômica de dados e preferência, preservação do localStorage e leitura offline passaram em todos os cenários.
 
| Cenário | Registros de treino | Estimativa UTF-16 estado + recuperação |
|---|---:|---:|
| 1 ano moderado | 156 | 2,34 MiB |
| 1 ano intenso | 260 | 6,08 MiB |
| 3 anos moderado | 468 | 7,00 MiB |
| 3 anos intenso | 780 | 18,19 MiB |
| 5 anos moderado | 780 | 11,66 MiB |
| 5 anos intenso | 1300 | 30,29 MiB |
| 10 anos moderado | 1560 | 23,31 MiB |
| 10 anos intenso | 2600 | 60,55 MiB |

Tempos do teste de 10 anos intenso, uma medição por navegador, em CI:
| Motor | Gravação de dois valores | Leitura dos valores |
|---|---:|---:|
| Chromium | 51 ms | 48 ms |
| Firefox | 410 ms | 250 ms |
| WebKit | 138 ms | 61 ms |

Os valores em MiB são estimativas do formato localStorage, não medida física do IndexedDB. Não são garantia de desempenho em aparelhos reais. O protótipo usa transações abortadas intencionalmente, não queda de energia ou interrupção real do navegador; não implementa migração de produção, verificação idempotente completa, recuperação de todas as chaves, atualização a partir de 1.1.41, rollback de versão ou abertura offline do aplicativo integrado. Histórico de cargas dedicado deve integrar a próxima simulação.

## Inventário estático
Foram examinadas referências textuais a localStorage/sessionStorage nos 42 arquivos JS de src/sources.json em lotes. Principais pontos: core/02-storage-and-integrity.js (16 linhas: persistência, inicialização, diário, recuperação, rascunhos, relógio, perfil), core/14-backup-export.js (3), core/15-backup-import.js (5), core/11-catalog.js (1), core/20-summary-and-navigation.js (4), 05-history-review.js (3), 06-profile.js (3), 12-storage-events.js (1), 14-audit-navigation.js (2), 16-approved-review-script.js (1), 18-stability-review-script.js (1), 22-mt-session-bootstrap.js (1). A contagem é de linhas com referência, não de operações individuais. Ainda é preciso rastrear constantes, chamadas indiretas, template e efeitos assíncronos.
 
## Estratégia técnica proposta, sujeita à validação
- Manter formato lógico do backup e regras, interface, Web Locks e cache offline existentes. Sem bibliotecas de terceiros ou servidor.
- Uma camada de persistência nativa IndexedDB, assíncrona, com transações e confirmação explícita de conclusão. Preferir uma única fonte de verdade; evitar manter o histórico inteiro em duas tecnologias indefinidamente.
- Não substituir localStorage por fachada síncrona que confirme antecipadamente uma gravação. Revisar todos os consumidores de save(), futureCommit(), gravação de rascunhos, importação e rotas de navegação; tratar pendência e impedir cliques concorrentes até confirmação. Medir custo da serialização integral e avaliar segmentação somente se houver benefício comprovado.
- Migração após obtenção da trava exclusiva: validar fonte e recuperação, copiar, conferir leitura após transação, marcar migração atomicamente; conservar dados legados enquanto a migração não estiver validada. Reabertura não deve sobrescrever IndexedDB com cópia antiga. Tratar versão anterior em cache para evitar duas fontes divergentes e definir saída segura/backup compatível antes de eventual remoção dos dados legados. Não apagar dados automaticamente sem política aprovada.
- Falhas, quota, corrupção e atualização: preservar último estado confirmado, permitir recuperação e exportação bruta quando possível, não exibir sucesso prematuro; não retomar versão antiga que ignore gravações feitas em IndexedDB. Se IndexedDB não abrir após migração, bloquear escrita e orientar recuperação, não recorrer silenciosamente a dados desatualizados.
- Manter opções de backup, preferência, rascunhos e perfil. Inventariar todas as chaves incluindo temporárias, sem atingir dados de outros aplicativos. Definir critérios de capacidade/limpeza após testes.
- Testar migração real de 1.1.41 com dados válidos, antigos e corrompidos, abortos em cada fase, reabertura, idempotência, falha de quota, importação, duplicidades, atualização offline e regressão visual. Testar desempenho representativo e dispositivos físicos antes da publicação.

## Conclusão
Viabilidade demonstrada para os volumes simulados; integração segura ainda não demonstrada. Implementação e publicação não estão implícitas na aprovação da prova de conceito. A versão pública permanece 1.1.41.
