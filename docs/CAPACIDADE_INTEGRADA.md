# Marco 6 — Capacidade e desempenho integrados

Base funcional testada: `fa4eea2ea400e47c8d3bb3f36d1012d3971ed3d3`. [IndexedDB 47461546816](https://github.com/guslima13/meu-treino/actions/runs/47461546816) e [regressão 47461546728](https://github.com/guslima13/meu-treino/actions/runs/47461546728) aprovadas. 24 cenários integrados (8 por motor). Os resultados abaixo foram extraídos dos logs de Chromium, Firefox e WebKit. Não autorizam publicação nem substituem homologação física.

## Metodologia
52 semanas por ano; 3 treinos semanais com 5 exercícios (moderado), 5 com 8 exercícios (intenso); fichas anuais arquivadas, planejamento semanal, marcações, ajustes e registros opacos sintéticos de loadHistory (um por exercício realizado). Importação pelo fluxo padrão, reabertura, proteção e salvamento de ajuste, exportação, restauração e reabertura. Comparação de hashes de histórico/cargas/ajustes e cópias. Não representa execução contínua de cada treino, quota física, pressão real de disco, pico transitório, nem amostragem de vários dispositivos.

## Resultados de volume (MB decimais)
| Anos | Treinos M/I | Registros loadHistory M/I | Envelope serializado M/I | Backup M/I |
|---|---|---|---|---|
| 1 | 156/260 | 780/2080 | 1,85/4,84 | 1,27/3,31 |
| 3 | 468/780 | 2340/6240 | 5,54/14,49 | 3,79/9,91 |
| 5 | 780/1300 | 3900/10400 | 9,23/24,13 | 6,31/16,52 |
| 10 | 1560/2600 | 7800/20800 | 18,46/48,25 | 12,62/33,03 |

No maior cenário: 20.233.502 bytes em cada uma das duas cópias confirmadas, 48.248.758 bytes no envelope serializado UTF-8 (inclui escape JSON), exportação 33.032.627 bytes. O envelope não é uma medição do tamanho nativo do banco. A estimativa de quota da origem pode incluir outros dados e não garante que uma transação caiba.

## Desempenho (ms, execução CI única por combinação)
| Cenário | Reabertura C/F/W | Salvar ajuste C/F/W | Exportar C/F/W | Confirmar reimportação C/F/W |
|---|---|---|---|---|
| 1 M | 206/166/123 | 138/126/110 | 68/62/43 | 196/132/114 |
| 1 I | 351/272/191 | 277/241/206 | 177/132/100 | 531/310/281 |
| 3 M | 356/263/188 | 319/247/205 | 179/134/101 | 439/273/272 |
| 3 I | 760/441/373 | 792/557/464 | 502/368/252 | 1262/725/659 |
| 5 M | 538/313/264 | 486/369/289 | 293/244/178 | 716/450/422 |
| 5 I | 1308/638/588 | 1335/914/718 | 1010/573/433 | 2051/1192/1060 |
| 10 M | 959/541/459 | 1018/796/579 | 717/490/321 | 1529/944/791 |
| 10 I | 2302/1154/1089 | 2914/1780/1462 | 2120/1135/1021 | 4452/2345/2175 |

C/F/W = Chromium/Firefox/WebKit. A confirmação de restauração não inclui a prévia. Não extrapolar para celulares; aumento das durações sugere avaliar latência das operações críticas (marcar série, finalizar treino) e responsividade antes de decidir otimizações.

## Avaliação das decisões 02, 11, 12, 25, 26, 32, 33 e 36
- A migração IndexedDB é adequada ao volume demonstrado. Manter 75% atenção, 90% crítico e 30/1 dias de adiamento como parâmetros atuais até confirmação final; capacidade lógica não justifica alterar arbitrariamente a quota ou alertas. Falta demonstrar quota efetiva em dispositivos e falha por espaço insuficiente.
- Manter os dados indefinidamente por padrão; limpeza exclusivamente voluntária quando a estimativa indicar necessidade, após prévia e confirmação, preservando seis meses completos + atual e semana de transição. Nenhuma redução automática proposta. Manter recomendação de backup, sem torná-lo obrigatório.
- Preservar loadHistory e duas cópias. Não apagar evidências de recuperação, não compactar por rotina. O cenário prolongado prova preservação dos registros sintéticos, mas não esgota formatos legados nem desempenho em dispositivos físicos.
- Teste adicional de limpeza nas bases de 10 anos (moderada/intensa), usando estimativa controlada e fluxo padrão: verificar limites, recomendação, cancelamento, período, integridade, redução lógica e reabertura. Aguardando execução.
- Pendente: mensagens específicas de QuotaExceededError, latência crítica, pressão real de armazenamento/pico e dispositivos físicos. Nenhuma regra ou UI alterada neste commit. A versão oficial continua 1.1.41.
