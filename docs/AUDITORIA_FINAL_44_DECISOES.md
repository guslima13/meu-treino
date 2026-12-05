# Marco 6 — Matriz de rastreabilidade das 44 decisões

Data: 05/12/2026. Base final automatizada: `dd886d5a476d1d10f31b72934a4dd172ae039bff` (1.1.42/v53). Base histórica de contraste e auditoria ampliada: `9b6d60d2dc02c6beb2510b5db346d04f2ae0e345`. Fonte normativa: [MANUAL_OFICIAL.md](../MANUAL_OFICIAL.md), pontos 01–42 e complementares 43–44. Não altera decisões, não autoriza publicação. Os nomes de testes abaixo referem-se a arquivos em `tests/` (extensão .cjs); fontes em src quando indicadas.

## Evidência de execução
- Commit validado: `dd886d5a476d1d10f31b72934a4dd172ae039bff` (candidata 1.1.42/cache v53), em 05/12/2026. [Regressão 47542170754](https://github.com/guslima13/meu-treino/actions/runs/47542170754), [IndexedDB 47542170811](https://github.com/guslima13/meu-treino/actions/runs/47542170811) e [A/B 47542170830](https://github.com/guslima13/meu-treino/actions/runs/47542170830): concluídos com sucesso (11/11 jobs: 5 regressão, 3 IndexedDB, 3 A/B). Integridade 51/51; visual, navegadores, acessibilidade, cobertura, composição, limpeza CSS e artefato público aprovados. Atualização consentida 1.1.41/v51 → 1.1.42/v53, migração atômica, perfil, histórico, fonte legada, caches alheios e reabertura offline confirmados em Chromium, Firefox e WebKit (indexeddb-cutover).
- Primeira execução da candidata: regressão falhou em duas expectativas antigas de versão, sem falha de IndexedDB/A/B. Correção validada no commit acima; código funcional inalterado. [Relatório final](CANDIDATA_1.1.42.md). Evidências anteriores abaixo continuam históricas.
- [Contraste renderizado e IndexedDB 47537838391](https://github.com/guslima13/meu-treino/actions/runs/47537838391) e [regressão 47537838401](https://github.com/guslima13/meu-treino/actions/runs/47537838401) aprovadas. 429 alvos (143 por motor), 361 aprovados, 68 revisão manual, nenhum contraste insuficiente detectado nos mensuráveis; calibração aprovada. 120 auditorias sem violações axe reportadas.
- [Issue #11](https://github.com/guslima13/meu-treino/issues/11) encerrada como concluída, teste específico aprovado na [main 47361675834](https://github.com/guslima13/meu-treino/actions/runs/47361675834) e candidata. O teste comprova apresentação e não mutação, não round-trip dedicado de reps. Ruleset 28712192 ativo, PR, cinco checks estritos, sem bypass, zero revisores mínimos. Main intacta.
- [Segurança complementar 47470989506](https://github.com/guslima13/meu-treino/actions/runs/47470989506) e [regressão 47470989573](https://github.com/guslima13/meu-treino/actions/runs/47470989573) aprovadas; 24 cenários adicionais em três motores. 120 auditorias axe sem violações reportadas; 132 registros inconclusivos (96 contraste, 24 ARIA, 12 rótulo). Correções semânticas e diagnóstico de contraste em andamento.
- [Auditoria integrada 47470152060](https://github.com/guslima13/meu-treino/actions/runs/47470152060) e [regressão 47470152062](https://github.com/guslima13/meu-treino/actions/runs/47470152062) aprovadas em 3903ed715.
- [IndexedDB 47440309483](https://github.com/guslima13/meu-treino/actions/runs/47440309483), commit 5186afb: 17 arquivos de teste aprovados em cada um dos três motores, incluindo entrada padrão, migração, recuperação e offline. Parte das suítes cria fixture em runtime legado e conecta a sessão manualmente; não confundir com cobertura completa do fluxo padrão.
- [Regressão 47441219274](https://github.com/guslima13/meu-treino/actions/runs/47441219274), commit ed46d0d: cinco suítes aprovadas (integridade, visual, navegadores, acessibilidade, cobertura). Alteração posterior ao teste IndexedDB apenas no arquivo de regressão audit-138.cjs. Não constitui nova execução IndexedDB neste commit.
- [Segurança 47460542029](https://github.com/guslima13/meu-treino/actions/runs/47460542029), [rascunho/atualização 47457525200](https://github.com/guslima13/meu-treino/actions/runs/47457525200), [corrupção 47445612485](https://github.com/guslima13/meu-treino/actions/runs/47445612485), [capacidade 47463641861](https://github.com/guslima13/meu-treino/actions/runs/47463641861), [quota 47464691120](https://github.com/guslima13/meu-treino/actions/runs/47464691120).
- [Regressão atual 47468996734](https://github.com/guslima13/meu-treino/actions/runs/47468996734), [IndexedDB atual 47468996953](https://github.com/guslima13/meu-treino/actions/runs/47468996953), [A/B 47468996716](https://github.com/guslima13/meu-treino/actions/runs/47468996716). Relatório de [capacidade e desempenho](CAPACIDADE_INTEGRADA.md).
- E = evidência favorável nos cenários específicos examinados; P = parcial, pendência ou necessidade de confirmação adicional; N = sem evidência. E não é homologação universal nem autorização de publicação. 35 E, 8 P, 1 N.

| Nº | Decisão | Estado | Evidência | Avaliação e lacunas |
|---|---|---|---|---|
| 01 | Lembrete de backup | E | indexeddb-reminders; workout-ui | 90/7 dias, falha de solicitação, atividade, persistência; verificação de download limitada ao navegador. |
| 02 | Armazenamento | E | indexeddb-capacity; indexeddb-poc | 24 cenários integrados, histórico de cargas sintético, operações e cópias verificadas. Quota física e pico não medidos. |
| 03 | Minha Evolução | E | indexeddb-integrated-ui; audit-138 | Quatro semanas exatas, médias 20→50 kg e evolução 150%; quinta semana mantida fora da janela; números e gráfico em 12 combinações motor/resolução. |
| 04 | Sincronização | E | indexeddb-cutover; indexeddb-backup | Persistência local e transferência via backup; funcionamento offline. |
| 05 | Recuperação | P | indexeddb-workout-storage; migration; cutover; workout-ui | Abortos, fechamento após aborto injetado e reabertura testados; quota física e interrupção elétrica/processo real pendentes. |
| 06 | Código | P | regression; indexeddb | Alterações graduais, cinco suítes verdes e auditoria automatizada de UI/acessibilidade concluída; comparação de árvores e logs de paridade favoráveis; identificação final, composição e regressão aprovadas; revisão manual e física pendentes. |
| 07 | Documentação | P | MANUAL_OFICIAL.md; esta matriz | 44 decisões preservadas; 20 regras anteriores auditadas transcritas, evidências vinculadas. Inventário das 20 regras e fontes visuais 1.1.40/41 rastreado; inventário exaustivo anterior a 1.1.38 não demonstrado. |
| 08 | GitHub | E | README.md; MANUAL_OFICIAL.md; issue #11; ruleset 28712192 | README e evidências finais regularizados na branch de auditoria; única issue aberta encerrada com evidência da main e candidata; proteção ativa. Não publicar apenas por documentação. |
| 09 | Publicação | E | histórico da branch; main 7880943 | Sem publicação automática desta candidata; alterações agrupadas. |
| 10 | Históricos | E | indexeddb-history-cleanup; workout-ui | Capacidade e confirmação exigidas, sem limpeza periódica automática. |
| 11 | Limites de armazenamento | P | indexeddb-reminders; indexeddb-capacity | 75/90% e estimativa desconhecida testadas. Manter parâmetros atuais; revisão final depende da homologação física. |
| 12 | Backup antes da limpeza | E | indexeddb-capacity; workout-ui | Limpeza na entrada padrão: recomendação e ação de backup presentes, confirmação sem nova exportação permitida. |
| 13 | Importação | E | indexeddb-backup; workout-ui | Prévia, confirmação, substituição atômica, opções e rejeição de inválidos. |
| 14 | Backups antigos | E | indexeddb-backup | Fixture anterior sem campos opcionais é aceita e adaptada; não equivale a todos os arquivos históricos possíveis. |
| 15 | Backups mais recentes | E | indexeddb-backup; workout-ui | Schema 999 rejeitado, interface orienta; testar campos desconhecidos adicionais na auditoria ampliada. |
| 16 | Restauração | E | indexeddb-backup; migration; cutover | Rollback de importação, cópia anterior e recuperação automática verificadas. |
| 17 | Atualizações | E | audit-138; cutover | Migração das versões 1.1.37–1.1.41; atualização direta 1.1.41/v51 → 1.1.42/v53 aprovada nos três motores (47542170811), consentimento, perfil, histórico, origem intacta, caches alheios e reabertura offline. Homologação física pendente. |
| 18 | Falhas de atualização | E | indexeddb-cutover | Falha de instalação injetada; versão anterior continua funcional offline. |
| 19 | Treino em andamento | E | indexeddb-cutover | Atualização real aguardando finalização; rechecagem antes de ativar. |
| 20 | Dispositivos físicos | N | Manual 20/44 | Nenhuma homologação física demonstrada. Playwright WebKit não equivale a Safari/iPhone instalado. |
| 21 | Offline | E | indexeddb-cutover | Service Worker real; rede indisponível, treino, cargas, finalização, fechamento, reabertura, reconexão. |
| 22 | Treino interrompido | E | indexeddb-cutover | Substituído pelo 30; retomada preservada, sem nova confirmação incompatível. |
| 23 | Falha no salvamento | E | indexeddb-workout-ui; workout-storage | Aborto de gravação e nova tentativa sem confirmação prematura. |
| 24 | Duplicidade | E | indexeddb-workout-ui; cutover; audit-138 | Cliques críticos, retorno/reinício e histórico sem duplicação após reabrir. |
| 25 | Espaço insuficiente | P | indexeddb-capacity; workout-ui | QuotaExceededError injetado durante marcação, finalização, perfil, rascunho, ajuste, preferência, navegação, restauração e inicialização; mensagem, preservação, retry. Quota física e demais rotas específicas pendentes. |
| 26 | Retenção | P | indexeddb-capacity; history-cleanup | Seis meses completos + atual, semana de transição, cancelamento e limpeza de bases de 10 anos comprovados. Manter regra provisória até homologação. |
| 27 | Confirmação de limpeza | E | indexeddb-history-cleanup; workout-ui | Prévia de período, contagem e bytes estimados; confirmação/revisão obsoleta rejeitadas. |
| 28 | Exclusão total | E | indexeddb-migration; workout-ui | Redefinição normal com confirmação reforçada e cancelamento; corrupção diagnosticada tratada no ponto 38. |
| 29 | Auditoria | E | MANUAL_OFICIAL; histórico e esta matriz | Auditoria iniciada, sem novas regras inventadas. |
| 30 | Encerramento automático | E | indexeddb-cutover; audit-138 | Corte 23h59 com e sem séries; cancelamento vazio sem histórico, aviso 23h30. |
| 31 | Seleção na importação | E | indexeddb-backup; workout-ui | Perfil, layout e ajustes escolhidos/restaurados ou mantidos conforme opções. |
| 32 | Cargas | E | indexeddb-capacity; history-cleanup | Até 20.800 registros sintéticos loadHistory preservados em restauração e limpeza. Sem exclusão proposta. |
| 33 | Frequência dos alertas | E | indexeddb-reminders | 30 dias e 1 dia; faixas e atividade testadas. |
| 34 | Navegadores | E | indexeddb-cutover; browser-138 | Trava e segunda aba; ausência de Web Locks bloqueia entrada padrão. |
| 35 | Atualizações com pendências | E | indexeddb-cutover; workout-ui | Rascunho confirmado no IndexedDB, falha e pendências bloqueiam atualização; construção, edição e importação rechecadas. |
| 36 | Cópias internas | E | indexeddb-capacity; workout-storage; indexeddb-ab | Cópias duráveis preservadas; otimizações só de cópias em memória e normalização; limpeza explícita atualiza ambas atomicamente. |
| 37 | Exclusão total e cópias | E | indexeddb-migration; workout-ui | Intenção durável, retomada, chaves próprias e preservação de outros aplicativos. |
| 38 | Corrupção | E | indexeddb-cutover; migration | Recuperação prioritária; reinicialização explicitamente confirmada para corrupção diagnosticada irrecuperável, com revisão e fonte rechecadas. Casos indeterminados bloqueados. |
| 39 | Exportação emergencial | E | indexeddb-cutover; migration | Download de evidência bruta com formato próprio, sem outros apps; não é backup importável. |
| 40 | Rascunhos | E | indexeddb-backup; workout-ui; cutover | Backup convencional exclui rascunho; emergencial restaura rascunho compatível e reabertura. |
| 41 | Testes | E | regression; indexeddb; histórico | Falhas investigadas e corrigidas; três baterias finais aprovadas no mesmo commit dd886d5 (51/51 integridade e 11/11 jobs); publicação ainda bloqueada por pendências de auditoria. |
| 42 | Implementação | E | histórico da branch | Marcos 1–5 executados em etapas e validados; sem alteração na main. |
| 43 | Tecnologia de armazenamento | P | indexeddb-capacity; indexeddb-ab; cutover | Viabilidade integrada e migração não destrutiva demonstradas, homologação física pendente. |
| 44 | Implementação do IndexedDB | P | indexeddb-cutover; indexeddb-capacity; indexeddb-ab | Ativação padrão, migração, desempenho, recuperação e auditoria funcional ampliada automatizados aprovados; candidata 1.1.42/v53 com atualização direta validada nos três motores e artefato público aprovado; revisão manual, físicos e aprovação de publicação pendentes. |

## Ordem de fechamento das lacunas restantes
1. Segurança complementar: quota nas demais rotas e interrupção abrupta; manter pendências físicas explícitas.
2. Auditoria funcional, visual e acessibilidade na entrada padrão: quatro semanas de Minha Evolução, dados persistidos, geometria responsiva, foco, diálogos e axe. Aprovado em 47470152060: 120 auditorias sem violações graves/críticas ou overflow horizontal, 12 verificações funcionais/teclado. Itens inconclusivos do axe e inspeção das capturas permanecem pendentes.
3. Homologação física separada; não substituir por Playwright.
4. README, issues e Manual Oficial regularizados; candidata 1.1.42/v53 preparada e validada automaticamente. Consolidar homologação restante e solicitar aprovação expressa antes de publicar. Main permanece 1.1.41.

Esta matriz é um diagnóstico de rastreabilidade; não substitui o manual, os testes ou homologação física.

## Auditoria complementar de acessibilidade
- Três grupos nomeados com aria-label em div genérica (.summary, .toolbar, .weekly132-key): papel group explícito para permitir nome acessível. Não usar toolbar sem implementar o modelo específico de navegação por setas.
- Cinco botões visíveis como + no cadastro compartilhavam nome Adicionar. Nomes acessíveis contextualizados por categoria; símbolo, título visual, CSS e ação preservados. O símbolo + não é rótulo textual; não afirmar falha WCAG 2.5.3 apenas pelo aviso inconclusivo do axe.
- Contraste: registrar medidas de combinações simples de cor/fundo opaco e separar gradientes, transparências, símbolos e fundos complexos para análise renderizada. Diagnóstico conservador não substitui inspeção manual, não autoriza alteração da paleta. Correções semânticas aprovadas em 47471855527; 24 ocorrências ARIA eliminadas, 12 avisos de símbolo + ainda inconclusivos apesar de nomes acessíveis específicos aprovados. 96 ocorrências de regra de contraste ainda inconclusivas; no diagnóstico de 390px, 143 alvos por motor encaminhados para análise renderizada.

- [Auditoria semântica 47471855527](https://github.com/guslima13/meu-treino/actions/runs/47471855527) e [regressão 47471855545](https://github.com/guslima13/meu-treino/actions/runs/47471855545) aprovadas. Não houve violações axe reportadas nas 120 telas. Amostras nominais: verde #d7ff00 sobre #242a1a 12,80:1; branco #f4f5f2 sobre #242a1a 13,50:1; branco #f4f6f4 sobre #242a1a 13,61:1; check #45d68b sobre #283319 7,13:1 e #1b201d 8,85:1. Amostras não provam conformidade global.
- Último diagnóstico: testes/rendered-contrast.cjs e indexeddb-integrated-ui.cjs, 390px nos três motores. Capturas reais do texto original, fundo com preenchimento transparente, controle preto/branco para localizar pixels de glifo; calibração com caso alto e baixo. Razão medida nos pixels centrais como amostra conservadora; baixo valor exige revisão por antialiasing/opacity; casos SVG, símbolos, texto aninhado, máscaras insuficientes e controles desabilitados classificados separadamente. Sem CSS de produção alterado. Executado e aprovado em 47537838391; inspeção humana das capturas e leitores de tela permanece pendente.

### Resultado final da análise automatizada de contraste (390px)
| Motor | Alvos | Aprovados | Revisão manual | Insuficiência detectada |
|---|---:|---:|---:|---:|
| Chromium | 143 | 121 | 22 | 0 |
| Firefox | 143 | 120 | 23 | 0 |
| WebKit | 143 | 120 | 23 | 0 |
| Total | 429 | 361 | 68 | 0 |

Mínimos por tela nos alvos mensuráveis (entre motores): treino 7,86; fichas 6,70; cadastro 6,60; resumo 5,89; evolução inicial 6,47; números 6,47; gráfico 6,27; ajustes 6,41. 66 registros de SVG/símbolos/textos aninhados, dois sem pixels centrais suficientes. Não são 68 defeitos distintos; manter revisão manual, inclusive leitores de tela e capturas. Encerrar auditoria automatizada sem alterar identidade visual; não declarar conformidade integral. Documentação regularizada na branch de auditoria, issue fechada; publicação não autorizada.


Revisão final: [conferência da candidata e roteiro de homologação H01–H10](REVISAO_CANDIDATA_HOMOLOGACAO.md). Comparação das árvores confirmou 45 CSS, manifestos e ícones idênticos à main; na revisão histórica, código executável idêntico à base automatizada testada; a identificação 1.1.42/v53 foi posteriormente preparada e validada em dd886d5. Evidência de paridade nos três motores nos cenários examinados. Classificação 35 E/8 P/1 N mantida: não encerrar lacunas físicas ou documentais não demonstradas.

## Autorização de publicação controlada — 05/12/2026
O responsável autorizou expressamente a publicação de 1.1.42/cache v53, aceitando as ressalvas da homologação física pendente (H01–H10). A autorização é uma exceção para esta publicação, não altera a decisão 20, não certifica conformidade WCAG e não encerra nenhuma lacuna não demonstrada. Classificação 35 E/8 P/1 N mantida. A versão anterior 1.1.41/cache v51 permanece recuperável pelo commit imutável 788094383aa3eabc700fd42a5bf956b435bc7d84. Base executável validada dd886d5a476d1d10f31b72934a4dd172ae039bff; três baterias aprovadas, 11/11 jobs e 51/51 integridade; regressão documental 47543274961 aprovada. Integrar exclusivamente por PR com os cinco checks obrigatórios, sem bypass; confirmar a execução de publicação e o artefato publicado antes de declarar conclusão. Os registros anteriores de não autorização são históricos.
  
### Segurança e recuperação após atualização
Recomendar backup JSON antes de aceitar a atualização, verificar o arquivo efetivamente salvo e conservar cópia. A migração conserva a fonte localStorage, mas as gravações posteriores ocorrem em IndexedDB; a fonte antiga não é backup atualizado. Não reverter simplesmente para 1.1.41/v51, não apagar dados do navegador e não forçar atualização, reset ou nova importação. Se surgir falha crítica, preservar IndexedDB e fonte legada, evitar novas gravações se houver dúvida de integridade, exportar backup válido ou evidência emergencial quando disponível e investigar em contexto descartável. Qualquer correção publicada deverá manter acesso aos dados IndexedDB, cache novo e testes de migração/recuperação; eventual transferência de volta exigiria estratégia específica, validada e autorizada. Não há garantia de recuperação de dados não confirmados. A publicação não acessa nem altera diretamente a instalação ou dados pessoais do responsável.

## Novo ciclo de armazenamento e desempenho — 05/12/2026 (desenvolvimento, não publicado)
Ver [encerramento técnico](ENCERRAMENTO_ARMAZENAMENTO_DESEMPENHO.md). A publicação controlada de 1.1.42/cache v53 foi confirmada em main 66e8e4e0d1da02d1791b68226cf3e8c669b6c4c2 pelos workflows 47544072898/47544165790. O responsável autorizou desenvolver a consulta e limpeza manual de armazenamento independentemente da ocupação, mantendo seis meses completos + atual, semana de transição, dados fundamentais e registros necessários ao Resumo/Minha Evolução. A decisão 10 mantém-se para os alertas automáticos (somente por capacidade; 75/90%); a opção manual constitui complemento expressamente autorizado, não exclusão automática. Backup recomendado, prévia e confirmação obrigatórias, preservação conservadora e gravação atômica. As 44 redações históricas são mantidas; 35 E/8 P/1 N permanece sem reclassificação, e a auditoria complementar não foi retomada. Base validada f3d49ba2172a5f185d8ab816f683de3845faff47, integração final 12/12, 51/51 integridade; não equivale a homologação física. Nenhuma publicação autorizada neste ciclo.
