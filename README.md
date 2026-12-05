# Meu Treino

Aplicativo PWA de treino com fichas, planejamento, execução, histórico, evolução, ajustes e backup, com dados locais ao navegador/dispositivo.

**Versão oficial publicada: 1.1.41.** Endereço: https://guslima13.github.io/meu-treino/

**Consolidação em auditoria:** `audit/consolidacao-1.1.41`. A candidata 1.1.42/cache v53 utiliza IndexedDB por padrão; a versão oficial permanece intacta. A migração não está publicada. A aprovação dos testes automatizados não equivale a autorização de publicação ou homologação física.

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
Ruleset 28712192 ativo em 05/12/2026: branch padrão, bloqueio de exclusão e force push, PR obrigatório, conversas resolvidas, checks integridade/visual/cobertura/navegadores/acessibilidade obrigatórios e estritos; sem bypass. A configuração não exige número mínimo de revisores (0); por isso a autorização expressa do responsável é uma regra adicional do projeto, não uma garantia técnica do ruleset. Publicação via GitHub Actions na main, após regressão e preparação dos arquivos públicos selecionados em dist. Não integrar nem publicar sem aprovação expressa. Alterações administrativas não justificam publicação.

Revisão complementar: [regras preexistentes, conferência da candidata e roteiro de homologação física](docs/REVISAO_CANDIDATA_HOMOLOGACAO.md). A identificação 1.1.42/cache v53 foi preparada exclusivamente na branch de auditoria. A validação automatizada final foi confirmada no commit dd886d5; a homologação física e revisão manual seguem pendentes. Não constitui liberação.
