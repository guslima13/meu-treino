# Candidata 1.1.42 — preparação sem publicação

Base oficial imutável: 1.1.41/cache v51 (788094383aa3eabc700fd42a5bf956b435bc7d84). Branch audit/consolidacao-1.1.41 mantida para histórico. Identificação candidata 1.1.42 e cache v53 autorizados em 05/12/2026. Alterações de execução: somente texto de versão e nome do cache; sem alteração de CSS, manifestos, ícones, regras de negócio, schema, formato de backup ou migração. A versão do pacote privado de testes permanece 1.1.39, não é a versão pública do aplicativo.

Validação disparada pelo push: regressão (cinco suítes, composição e artefato público), IndexedDB (três motores, todas as suítes existentes), A/B controlado. Testes de atualização passam a exigir 1.1.42/v53; adicionalmente, indexeddb-cutover serve os arquivos imutáveis da versão oficial e verifica atualização consentida real, migração e fonte intacta, cache alheio, perfil e ajuste preservados e reabertura offline nos três motores. Execução final confirmada em 05/12/2026, conforme evidências abaixo. Testes de aparelhos físicos H01–H10 e revisão manual continuam pendentes; nenhuma publicação, merge ou release. O relatório de revisão anterior registra o estado histórico pré-identificação. Consulte [roteiro](REVISAO_CANDIDATA_HOMOLOGACAO.md).

## Resultado final automatizado
Commit validado: `dd886d5a476d1d10f31b72934a4dd172ae039bff` (candidata 1.1.42/cache v53), em 05/12/2026. [Regressão 47542170754](https://github.com/guslima13/meu-treino/actions/runs/47542170754), [IndexedDB 47542170811](https://github.com/guslima13/meu-treino/actions/runs/47542170811) e [A/B 47542170830](https://github.com/guslima13/meu-treino/actions/runs/47542170830): concluídos com sucesso (11/11 jobs: 5 regressão, 3 IndexedDB, 3 A/B). Integridade 51/51; visual, navegadores, acessibilidade, cobertura, composição, limpeza CSS e artefato público aprovados. Atualização consentida 1.1.41/v51 → 1.1.42/v53, migração atômica, perfil, histórico, fonte legada, caches alheios e reabertura offline confirmados em Chromium, Firefox e WebKit (indexeddb-cutover).

| Bateria | Resultado | Evidência |
|---|---|---|
| Regressão | 5/5 jobs; integridade 51/51; artefato público aprovado | [Regressão 47542170754](https://github.com/guslima13/meu-treino/actions/runs/47542170754) |
| IndexedDB | 3/3 motores; atualização direta, capacidade e segurança | [IndexedDB 47542170811](https://github.com/guslima13/meu-treino/actions/runs/47542170811) |
| A/B controlado | 3/3 motores | [A/B 47542170830](https://github.com/guslima13/meu-treino/actions/runs/47542170830) |

Primeira execução da candidata (6d70165): [regressão reprovada](https://github.com/guslima13/meu-treino/actions/runs/47539626979) por duas expectativas obsoletas de 1.1.41 (integridade e visual); IndexedDB e A/B aprovados. Correção em dd886d5: expectativas da candidata 1.1.42 atualizadas, filtros de CI ajustados, sem alteração de index.html, worker, CSS ou regras de negócio. Todas as três baterias repetidas sobre a mesma revisão.

Artefato público validado por check-stage: index.html, service-worker.js, sw.js, manifest.json, manifest.webmanifest, icons/icon-192-v2.png e icons/icon-512.svg. Validação de composição e seleção, não publicação.

### Desempenho — nova repetição A/B
Comparação entre a base anterior à segunda otimização (5f9dc61acebca8368d63b133c7ab70538d858f05) e dd886d5 (HTML da candidata). Mediana das medianas de quatro rodadas, cenário sintético intenso de 10 anos, em CI:

| Motor | Antes (ms) | Candidata (ms) | Variação |
|---|---:|---:|---:|
| Chromium | 1258,3 | 1059,6 | -15,8% |
| Firefox | 1528,0 | 1135,9 | -25,7% |
| WebKit | 1755,4 | 1446,4 | -17,6% |

As verificações de integridade desses cenários passaram. Não comparar diretamente tempos de execuções distintas nem tratar como latência física garantida. Os 864 registros das duas rodadas originais continuam documentados em CAPACIDADE_INTEGRADA.md, sem misturar séries.

## Estado de liberação
35 decisões E, 8 P, 1 N (ver [matriz](AUDITORIA_FINAL_44_DECISOES.md)). Marco 6 em andamento; 5/7 marcos concluídos (71,4%). Permanecem pendentes H01–H10 em ambientes físicos descartáveis, quota efetiva/pico e interrupção real, inspeção manual de capturas e símbolos (68 alvos de contraste não conclusivos, 12 avisos de rótulo +), leitores de tela e toque, inventário exaustivo pré-1.1.38, confirmação de parâmetros provisórios 11/26 e autorização expressa para integração/publicação. Evidência automatizada não equivale a homologação física ou conformidade WCAG integral.

A documentação posterior referencia este commit como base executável testada, não como aprovação de um commit documental ainda não executado. Main permanece 788094383aa3eabc700fd42a5bf956b435bc7d84; não integrar, criar release ou publicar sem autorização.

## Autorização de publicação controlada — 05/12/2026
O responsável autorizou expressamente a publicação de 1.1.42/cache v53, aceitando as ressalvas da homologação física pendente (H01–H10). A autorização é uma exceção para esta publicação, não altera a decisão 20, não certifica conformidade WCAG e não encerra nenhuma lacuna não demonstrada. Classificação 35 E/8 P/1 N mantida. A versão anterior 1.1.41/cache v51 permanece recuperável pelo commit imutável 788094383aa3eabc700fd42a5bf956b435bc7d84. Base executável validada dd886d5a476d1d10f31b72934a4dd172ae039bff; três baterias aprovadas, 11/11 jobs e 51/51 integridade; regressão documental 47543274961 aprovada. Integrar exclusivamente por PR com os cinco checks obrigatórios, sem bypass; confirmar a execução de publicação e o artefato publicado antes de declarar conclusão. Os registros anteriores de não autorização são históricos.
  
### Segurança e recuperação após atualização
Recomendar backup JSON antes de aceitar a atualização, verificar o arquivo efetivamente salvo e conservar cópia. A migração conserva a fonte localStorage, mas as gravações posteriores ocorrem em IndexedDB; a fonte antiga não é backup atualizado. Não reverter simplesmente para 1.1.41/v51, não apagar dados do navegador e não forçar atualização, reset ou nova importação. Se surgir falha crítica, preservar IndexedDB e fonte legada, evitar novas gravações se houver dúvida de integridade, exportar backup válido ou evidência emergencial quando disponível e investigar em contexto descartável. Qualquer correção publicada deverá manter acesso aos dados IndexedDB, cache novo e testes de migração/recuperação; eventual transferência de volta exigiria estratégia específica, validada e autorizada. Não há garantia de recuperação de dados não confirmados. A publicação não acessa nem altera diretamente a instalação ou dados pessoais do responsável.

## Publicação controlada confirmada
05/12/2026, PR #15, main 66e8e4e0d1da02d1791b68226cf3e8c669b6c4c2. Workflow 47544072898 (7/7) e verificação 47544165790 (1/1): 7 arquivos públicos SHA-256 idênticos, HTTPS, versão 1.1.42/v53, IndexedDB e reabertura offline sem erro JS. Autorização exclusiva para esta versão. Ciclo posterior de armazenamento/desempenho em desenvolvimento, ver [encerramento](ENCERRAMENTO_ARMAZENAMENTO_DESEMPENHO.md); não publicado.
