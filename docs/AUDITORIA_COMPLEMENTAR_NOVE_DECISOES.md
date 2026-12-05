# Auditoria complementar — nove decisões
Retomada autorizada em 05/12/2026. Base c0e92043a6cf50d38dcb0a7143909ab0060389c6 (armazenamento e desempenho integrados; 12/12 no executável f3d49ba). Repetição documental 47552251908: 8/8; A/B 47552251877 ainda em execução na consulta. Nenhuma publicação.
| Decisão | Nova verificação / limitação |
|---|---|
| 05 P | Quota injetada na limpeza manual, preservação integral do snapshot, nova tentativa; repetir fechamento após aborto. Não simula perda elétrica real. |
| 06 P | Axe na tela nova, regressão e auditoria integrada nos três motores; revisão humana de capturas e tecnologia assistiva física não demonstrada. |
| 07 P | Preservar as 44 decisões e complemento autorizado. Inventário histórico não equivale a aprovação normativa exaustiva. |
| 11 P | Limites 75/90 e desconhecido já aprovados em simulações; manter, sem redefinição de quota física. |
| 20 N | Sem acesso a Android/iPhone físicos; manter roteiro H01–H10. |
| 25 P | Nova rota manual sob quota injetada; repetir rotas existentes e inicialização; quota física pendente. |
| 26 P | Calendário com virada de ano, mês de fevereiro bissexto e semana limítrofe; preservar regra e históricos necessários. |
| 43 P | Atualização da oficial 1.1.42 com IndexedDB existente, snapshot e fonte legada, consentimento, cache separado e offline. Worker v999 somente no teste. |
| 44 P | Mesmas verificações de atualização mais regressão integrada; identificação de distribuição e homologação física ainda pendentes. |
Alterações desta branch restritas a testes, workflow e este relatório. 35 E/8 P/1 N até nova evidência. Testes pendentes, não declarar aprovação antecipada. A auditoria não altera regras, CSS, armazenamento nem numeração. A decisão final sobre distribuição permanece exclusiva do responsável. |

## Resultado inicial e revalidação
47552943089: 2/3; 47552943096: 5/5; repetição A/B 47552251877: 4/4. Todos os motores aprovaram limpeza manual sob quota injetada, retry, preservação de snapshot, três limites de calendário e axe da tela nova (zero violações e zero inconclusivos nesse alvo). Chromium e Firefox aprovaram atualização consentida do IndexedDB oficial, snapshot idêntico, cache alheio e fonte legada preservados, offline e auditoria integrada. WebKit parou antes da migração inicial em indexeddb-cutover: mensagem de sessão ocupada imediatamente após fechar a única página de fixture. O código já prevê retry explícito aguardando concessão nativa por até 3 s, sem contornar trava. Hipótese: liberação assíncrona do Web Lock, não corrupção demonstrada. Acrescentado teste do retry exclusivamente nesse ponto e nessa mensagem, exige apenas uma página remanescente, UI inicialmente inativa, abertura efetiva e todas as comparações originais. Não alterar código de produção; reexecutar nos três motores e não aprovar WebKit até sucesso. A homologação física continua pendente.
