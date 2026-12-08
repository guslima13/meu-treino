# Meu Treino

Aplicativo PWA de treino com fichas, planejamento, execução, histórico, evolução, ajustes e backup, com dados locais ao navegador/dispositivo.

**Oficial: 1.1.52/cache v63 (main `67f495e7922b97d188a0549f4952ae86edbde491`). Candidata: 1.1.53/cache v64, sem autorização de publicação.** Endereço: https://guslima13.github.io/meu-treino/

**Revisão em auditoria:** `audit/revisao-pos-151`. A candidata preserva IndexedDB v1, schema 114, backup formato 2, identidade e endereço do aplicativo. A publicação depende de autorização expressa, PR e workflow de GitHub Pages. Os registros datados abaixo são históricos; aprovação automatizada não equivale à autorização nem à homologação física.

## Manual e evidências
- [Manual Oficial — 44 decisões aprovadas e regras anteriores auditadas](MANUAL_OFICIAL.md).
- [Matriz de rastreabilidade das 44 decisões](docs/AUDITORIA_FINAL_44_DECISOES.md).
- [Capacidade e desempenho integrados](docs/CAPACIDADE_INTEGRADA.md).
- [Diagnóstico IndexedDB e prova de conceito histórica](docs/INDEXEDDB_DIAGNOSTICO.md).
- Registros históricos: [auditoria 1.1.38](AUDITORIA_1.1.38.md) e [auditoria estrutural 1.1.39](AUDITORIA_ESTRUTURAL_1.1.39.md). Seus estados e versões são datados, não o estado atual.

## Dados e instalação
Não há login, servidor de dados ou sincronização automática. Os dados permanecem no navegador/dispositivo. A transferência utiliza backup JSON. Recomenda-se exportar antes de atualizar ou de qualquer intervenção no armazenamento. Não apagar os dados do navegador para resolver falhas. A solicitação de exportação não comprova que o arquivo foi efetivamente salvo pelo usuário.
Instalação pelo menu do navegador compatível no Android/Chrome ou Compartilhar > Adicionar à Tela de Início no iPhone/Safari. A compatibilidade real da candidata em aparelhos físicos está pendente.

## Desenvolvimento
- Fontes: src/index.template.html, src/styles/, src/scripts/, src/storage/ e src/sources.json (mapa de composição). O núcleo mantém 21 fontes por responsabilidade recompostas em script clássico para preservar escopo, hoisting e ordem.
- Dependências de teste fixadas por lockfile: `npm ci --ignore-scripts`.
- Gerar HTML: `node scripts/build.cjs`; conferir geração e sintaxe: `node scripts/build.cjs --check`.
- HTML gerado versionado para funcionamento offline; alterar as fontes, nunca editar somente o HTML gerado.
- Inventário: `node scripts/structure.cjs`; cobertura representativa: `node tests/coverage-139.cjs`. Cobertura de execução não significa cobertura integral de testes ou ramos.
- Regressão: integridade, visual, cobertura, navegadores e acessibilidade. Suíte IndexedDB: três motores, migração, recuperação, operações, backup, quota simulada, capacidade e UI integrada. Comparativos A/B documentados separadamente.

## Estado verificado em 05/12/2026
- Main oficial: `788094383aa3eabc700fd42a5bf956b435bc7d84`; [regressão oficial](https://github.com/guslima13/meu-treino/actions/runs/47361675834).
- Commit validado: `dd886d5a476d1d10f31b72934a4dd172ae039bff` (candidata 1.1.42/cache v53), em 05/12/2026. [Regressão 47542170754](https://github.com/guslima13/meu-treino/actions/runs/47542170754), [IndexedDB 47542170811](https://github.com/guslima13/meu-treino/actions/runs/47542170811) e [A/B 47542170830](https://github.com/guslima13/meu-treino/actions/runs/47542170830): concluídos com sucesso (11/11 jobs: 5 regressão, 3 IndexedDB, 3 A/B). Integridade 51/51; visual, navegadores, acessibilidade, cobertura, composição, limpeza CSS e artefato público aprovados. Atualização consentida 1.1.41/v51 → 1.1.42/v53, migração atômica, perfil, histórico, fonte legada, caches alheios e reabertura offline confirmados em Chromium, Firefox e WebKit (indexeddb-cutover).
- [Relatório final da candidata](docs/CANDIDATA_1.1.42.md). Base histórica da auditoria ampliada: `9b6d60d2dc02c6beb2510b5db346d04f2ae0e345`; [regressão](https://github.com/guslima13/meu-treino/actions/runs/47537838401) e [IndexedDB](https://github.com/guslima13/meu-treino/actions/runs/47537838391) aprovados.
- 24 cenários de capacidade integrada; 864 medições A/B em duas rodadas; 120 auditorias de tela; 361/429 alvos de contraste renderizado aprovados, 68 revisão manual, nenhuma insuficiência detectada nos alvos mensuráveis.
- Issue [#11](https://github.com/guslima13/meu-treino/issues/11) encerrada como concluída após verificar a correção e regressão na main e na auditoria. Única issue aberta na consulta anterior ao encerramento.
- Pendências: homologação física, quota efetiva/pico de armazenamento, interrupção real, análise manual de símbolos/capturas/leitores de tela, inventário integral das regras anteriores e aprovação final. Ver matriz.

## Publicação protegida
Ruleset 28712192 ativo em 05/12/2026: branch padrão, bloqueio de exclusão e force push, PR obrigatório, conversas resolvidas, checks integridade/visual/cobertura/navegadores/acessibilidade obrigatórios e estritos; sem bypass. A configuração não exige número mínimo de revisores (0); por isso a autorização expressa do responsável é uma regra adicional do projeto, não uma garantia técnica do ruleset. Publicação via GitHub Actions na main, após regressão e preparação dos arquivos públicos selecionados em dist. Não integrar nem publicar sem aprovação expressa; autorização específica de 1.1.42 registrada abaixo. Alterações administrativas não justificam publicação.

Revisão complementar: [regras preexistentes, conferência da candidata e roteiro de homologação física](docs/REVISAO_CANDIDATA_HOMOLOGACAO.md). A identificação 1.1.42/cache v53 foi preparada exclusivamente na branch de auditoria. A validação automatizada final foi confirmada no commit dd886d5; a homologação física e revisão manual seguem pendentes. Não constitui liberação.

## Autorização de publicação controlada — 05/12/2026
O responsável autorizou expressamente a publicação de 1.1.42/cache v53, aceitando as ressalvas da homologação física pendente (H01–H10). A autorização é uma exceção para esta publicação, não altera a decisão 20, não certifica conformidade WCAG e não encerra nenhuma lacuna não demonstrada. Classificação 35 E/8 P/1 N mantida. A versão anterior 1.1.41/cache v51 permanece recuperável pelo commit imutável 788094383aa3eabc700fd42a5bf956b435bc7d84. Base executável validada dd886d5a476d1d10f31b72934a4dd172ae039bff; três baterias aprovadas, 11/11 jobs e 51/51 integridade; regressão documental 47543274961 aprovada. Integrar exclusivamente por PR com os cinco checks obrigatórios, sem bypass; confirmar a execução de publicação e o artefato publicado antes de declarar conclusão. Os registros anteriores de não autorização são históricos.
  
### Segurança e recuperação após atualização
Recomendar backup JSON antes de aceitar a atualização, verificar o arquivo efetivamente salvo e conservar cópia. A migração conserva a fonte localStorage, mas as gravações posteriores ocorrem em IndexedDB; a fonte antiga não é backup atualizado. Não reverter simplesmente para 1.1.41/v51, não apagar dados do navegador e não forçar atualização, reset ou nova importação. Se surgir falha crítica, preservar IndexedDB e fonte legada, evitar novas gravações se houver dúvida de integridade, exportar backup válido ou evidência emergencial quando disponível e investigar em contexto descartável. Qualquer correção publicada deverá manter acesso aos dados IndexedDB, cache novo e testes de migração/recuperação; eventual transferência de volta exigiria estratégia específica, validada e autorizada. Não há garantia de recuperação de dados não confirmados. A publicação não acessa nem altera diretamente a instalação ou dados pessoais do responsável.

## Estado atual — encerramento do ciclo de armazenamento (05/12/2026)
**Oficial publicada: 1.1.42/cache v53**, main 66e8e4e0d1da02d1791b68226cf3e8c669b6c4c2. PR #15, publicação 47544072898 e verificação pós-publicação 47544165790 concluídas. Os estados anteriores deste README são registros históricos.
**Base de desenvolvimento validada:** f3d49ba2172a5f185d8ab816f683de3845faff47, feature/armazenamento-detalhado. Tela de armazenamento e três otimizações consolidadas. [Relatório de encerramento](docs/ENCERRAMENTO_ARMAZENAMENTO_DESEMPENHO.md), [consolidação de desempenho](docs/CONSOLIDACAO_DESEMPENHO.md), [regras de armazenamento](docs/ARMAZENAMENTO_DETALHADO.md). Integração final 12/12, 51/51 integridade. A base ainda utiliza identificação interna 1.1.42/v53; não é atualização distribuível até numeração/cache distintos e testes de atualização. Nenhuma autorização para integrar ou publicar. Auditoria complementar e homologação física permanecem pendentes.

## Auditoria complementar retomada — evidência de 05/12/2026
[Relatório das nove decisões](docs/AUDITORIA_COMPLEMENTAR_NOVE_DECISOES.md). Base executável de desenvolvimento f3d49ba2172a5f185d8ab816f683de3845faff47; auditoria automatizada 4212e4d27bd8193738b48fba564ba3dff86e80d2, 8/8 jobs aprovados (47553300718/47553300642), inclui atualização da oficial IndexedDB e testes da nova limpeza. A classificação 35 E/8 P/1 N permanece, com pendências físicas, manuais e normativas explicitadas. Nova medição de dois alvos de contraste inconclusivos do Firefox em validação. Não há alteração de regras, formato de dados, versão/cache de produção ou autorização para publicar.

## Candidata 1.1.44/v55 — sete refinamentos (05/12/2026)
Oficial 1.1.43/v54: main `01febe64643575fb9798dd936156b3367dffa071`, PR #16, publicação 47556751025 aprovada (7/7 jobs); conferência externa independente do endereço público não demonstrada. Candidata isolada em `feature/armazenamento-pagina`, sem autorização para publicar. [Relatório da candidata](docs/CANDIDATA_1.1.44.md). Os sete ajustes específicos passaram nos três motores no commit daee32bc931c2db1df14488408e2640107b1ae98 (47559068973). A identificação 1.1.44/v55 e regressão geral ainda requerem aprovação automatizada; nenhuma dispensa física anterior se estende automaticamente a esta versão. Mantidas regras de dados e classificação histórica 35 E/8 P/1 N.

## Candidata 1.1.50/v61 — revisão pós-1.1.49 (07/12/2026)
Base funcional e visual validada: `26581b9df3a24bf8c532b1c7deca306ec964dc2a` ([homologação 14/14](https://github.com/guslima13/meu-treino/actions/runs/47849906622), [regressão 5/5](https://github.com/guslima13/meu-treino/actions/runs/47849906600)). Inclui os onze ajustes de interface, histórico e cronômetro, mais a validação da consulta Último Treino em treino ativo, edição e construção. A nova identificação 1.1.50/cache v61 exige nova regressão e homologação, inclusive transição direta da oficial 1.1.49/cache v60 no mesmo origin, com comparação integral do banco e reabertura offline nos três motores. Nenhuma mudança de schema, formato de backup, nome do banco ou URL. Não apagar dados locais para atualizar; exportar e conferir backup JSON antes da atualização. Não publicar nem integrar sem autorização expressa. Resultados desta nova candidata ainda pendentes nesta preparação; validação física não demonstrada.

## Candidata 1.1.51/v62 — revisão pós-1.1.50 (07/12/2026)
Nove apontamentos da homologação física, incluindo a autorização de alterar cargas e número de séries em todos os estados do treino. Último Treino usa identidade da Minha Evolução; calendário consulta a data registrada ou a finalização registrada no fuso do dispositivo; sem reescrever histórico. Preservados schema 114, IndexedDB v1, backup formato 2, identidade e URL da PWA. Base funcional `249014e7c53cae1a26e452ec4de4d054614647ab`: regressão 5/5 e homologação 13/14 (um job WebKit de armazenamento cancelado na instalação, não aprovado). Evidências: runs 47873995400 e 47873995113. Testes complementares e de atualização direta da oficial 1.1.50/v61 para 1.1.51/v62 necessários no novo HEAD. Sem merge/publicação sem autorização expressa.

## Candidata 1.1.52/v63 — revisão pós-1.1.51
Oito ajustes: consulta da semana anterior e valores históricos alinhados à Evolução, rótulo Não realizada, dimensões dos controles do cronômetro, equipamentos em verde-limão no resumo, critérios do calendário, espaçamento dos controles Reiniciar/Retomar e simetria dos cards recolhidos. Os 19 jobs do commit `0b255f5884614bce19bb7edf058bd10247804600` passaram antes da numeração definitiva. A nova bateria inclui atualização direta de 1.1.51/v62, com comparação integral do armazenamento, bloqueio durante treino, preservação dos caches alheios e reabertura offline. Resultados do novo commit ainda pendentes. Sem merge ou publicação sem autorização expressa.

## Revisão isolada das 53 decisões — 08/12/2026
Oficial 1.1.52/v63, main `67f495e7922b97d188a0549f4952ae86edbde491`, PR #25, [publicação 47981122053](https://github.com/guslima13/meu-treino/actions/runs/47981122053) aprovada. Consolidação 50–53 na branch `audit/decisoes-50-53`, commit `894239a3c3e35192b4452bb137ab64130882e4d1`, workflows 48078861384 e 48078861285: 19/19. [Auditoria integral](docs/AUDITORIA_53_DECISOES.md), revisão de aderência e nova validação pendente; sem autorização de publicação.

**Resultado da revisão isolada:** base executável `ada4522e53df9654602104ad1e3a926aed55d05a`, regressão 48081501070 (5/5) e homologação 48081501203 (14/14), ambas aprovadas. Matriz atualizada com ressalvas físicas e próxima identificação/atualização ainda pendentes. Não publicada.

## Candidata 1.1.53/v64 — preparação de distribuição (08/12/2026)
Base funcional homologada `ada4522e53df9654602104ad1e3a926aed55d05a` (19/19 jobs, 54/54 contratos). Identificação nova e teste direto da oficial 1.1.52/v63 em Chromium, Firefox e WebKit, preservando snapshot integral, preferências locais, origem legada, guard, caches alheios, consentimento e offline. Sem alteração de schema 114, formato de backup 2, IndexedDB v1 ou regras funcionais homologadas. Nova bateria pendente; nenhuma integração/publicação autorizada. Homologação física permanece distinta.

### Resultado final da candidata 1.1.53/v64 — 08/12/2026
Commit validado `74df4902e7005456600184974c0a12b8a5e1fe73`. Regressão 48091756239: 5/5; homologação 48091756247: 14/14; total 19/19 aprovados, sem falhas ou cancelamentos na execução final. Logs da atualização direta da oficial 1.1.52/v63 confirmados em Chromium, Firefox e WebKit: consentimento, bloqueio durante treino, igualdade integral do snapshot e origem legada, preferências locais preservadas, guard e cache alheio preservados, reabertura offline. Primeira execução teve divergências exclusivamente nas expectativas/fixture de testes, corrigidas sem alterar executável. 53 decisões rastreadas, sem novas decisões necessárias no escopo. Pendências físicas e de acessibilidade manual não substituídas por homologação automatizada. Base oficial main `67f495e7922b97d188a0549f4952ae86edbde491` inalterada. Consolidação documental posterior à execução, sem nova bateria solicitada; publicação não autorizada.

### Autorização de publicação — 08/12/2026
O responsável autorizou expressamente a publicação oficial de 1.1.53/v64 e dispensou a homologação física desta candidata. A dispensa não equivale à aprovação física: permanecem riscos residuais de dispositivos reais, acessibilidade manual, quota física e interrupção física. Preservar todas as proteções existentes, schema 114, backup formato 2 e dados locais; publicação condicionada aos checks obrigatórios do PR e do deploy, sem bypass ou custos adicionais contratados. Base executável validada 74df4902e7005456600184974c0a12b8a5e1fe73, 19/19 jobs. Verificar após deploy; não declarar publicação antes de sucesso.
