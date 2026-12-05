# Auditoria complementar independente — 1.1.44/v55

Base oficial imutável: `59a68ce9fb734351185f6ff1c467ee1f34d3500b`. Escopo: armazenamento, sem modificar executável, esquema, regras aprovadas ou versão pública. Branch separada dos refinamentos visuais. Leitura de indexeddb.js, migration.js, workout-storage.js, session.js, workout-ui.js, bootstrap, atualização, alertas e testes de migração/capacidade. As evidências anteriores permanecem válidas dentro de seu escopo; não são certificação de ausência de falhas.

## Achados da leitura estática, aguardando reprodução automatizada

1. **Escalada 75→90%:** `storageAlertPolicy` utiliza o mesmo prazo `meuTreinoStorageAlertAt` em ambas as faixas. Após adiamento de atenção por 30 dias, atingir 90% no dia seguinte mantém o alerta suprimido por 29 dias. O teste anterior verificava 90% somente após expirar o prazo de 30 dias. Decisões 11/33: manter limites e frequência. Recomenda-se distinguir o adiamento de atenção do crítico; validar a semântica de escalada e compatibilidade com metadados antigos antes de alterar.
2. **Persistência do navegador:** `protectStorage` em `18-stability-review-script.js` retorna quando startup pendente ou UI IndexedDB ativa. A rota oficial não solicita persistência nesse trecho. A API é uma proteção adicional contra descarte automático, não garantia; a eventual solicitação pode envolver permissão do navegador. Não alterar experiência sem avaliar e autorizar.
3. **Ausência do snapshot:** `migrate` considera `current===null` uma migração nova, sem distinguir primeiro uso de perda isolada da base IndexedDB. Se fonte antiga continuar presente, pode reaparecer informação defasada sem aviso de recuperação. Simulação controlada de remoção apenas do snapshot; não é evidência de perda real. Uma marca durável externa à base e o tratamento de reset/recuperação exigem desenho e autorização, porque afetam a política de preservação da fonte legada. Se toda a origem for removida, nenhuma marca local garante recuperação; backup externo continua essencial.

## Proteções confirmadas na leitura

Transação IndexedDB única por alteração, CAS de revisão, retorno após conclusão, trava exclusiva de sessão, preservação da fonte legada na migração, backup/restore com validação e confirmação, bloqueio de revisão e cutoff desatualizados na limpeza, proteção de treino/edição, regras de retenção, nenhuma exclusão automática. `auditBusy` inclui storageDetails e é usado no bloqueio de atualização; sem achado de falha nesse ponto. Rascunhos excluídos do backup convencional por decisão 40, não regressão. Não alterar decisões históricas ou reclassificar 35 E/8 P/1 N a partir desta leitura.

## Teste complementar

`tests/independent-storage-144.cjs` documenta comportamento atual em contextos descartáveis, não valida a adequação dos achados. Teste de ausência de snapshot é simulação deliberada e não deve ser executado em dados reais. Teste de persistência usa API simulada, não mede a concessão efetiva. Nenhuma alteração de produção, merge, publicação ou autorização de novo esquema. Resultados de navegador e decisões ainda pendentes.
