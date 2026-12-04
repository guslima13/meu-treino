# Auditoria estrutural — 1.1.39 (em desenvolvimento)

Base estável: 9549014e3995a783f6d035ce549b382cfa9a4e43; publicação aprovada: 47200147101.
Premissas: preservar regras, dados, aparência, URLs, identidade PWA, ordem de inicialização e cache. Nenhuma publicação nesta etapa.

## Etapa 1 — infraestrutura e fontes
- Extração literal do CSS base e do script principal para fontes separadas. Reconstrução determinística do index.html, com verificação de igualdade e sintaxe na CI. O HTML publicado permanece idêntico à base nesta etapa.
- Seleção explícita dos arquivos públicos e bloqueio de execução manual do deploy fora da main. Manifests e workers legados da raiz preservados até avaliação de instalações anteriores.
- README atualizado; registrar versões reais das dependências para fixação na etapa seguinte.
- Pendências: fixação das dependências com lockfile; cobertura de código; análise sintática; limpeza segura dos legados; modularização por responsabilidade; CSS; proteção da main (requer configuração administrativa); validação física e publicação.
- Não há mudança de versão/cache nesta etapa, pois o conteúdo de execução não mudou.

## Riscos
A extração inicial é organizacional, não modularização semântica. Regras CSS e scripts complementares continuam no template. Não remover funções ou regras CSS apenas por contagem textual. Não eliminar service workers antigos sem investigar o caminho de atualização.

## Etapa 2 — repetibilidade da CI
- Execução 47205898801: quatro suítes aprovadas; HTML gerado idêntico ao original (SHA-256 9198e772f32562a1824b7650ddd9642c798ef0203b8406a82a026cf076141df9).
- Execução anterior 47205661037, disparada pela criação da branch, foi cancelada; não representa falha do aplicativo.
- Concorrência: novo push cancela execução substituída somente na mesma branch audit/**. Validações da main e de PRs não entram nesse grupo.
- Fixadas as versões Playwright 1.65.2 e axe-core 4.14.1, confirmadas nos logs da execução aprovada. Ainda falta gerar e versionar lockfile com integridades reais das dependências; não inventar hashes.
- Nenhuma alteração no HTML, nos dados, nas regras ou no cache.

## Etapa 3 — extração completa de blocos
- Execução 47210878067: quatro suítes aprovadas com versões fixadas.
- Todos os 45 blocos CSS e 22 blocos JS têm fonte própria, com mapa de composição explícito. A estrutura HTML e a ordem dos blocos são preservadas. A recomposição foi comparada integralmente ao HTML estável, sem diferenças. O core ainda é monolítico e não houve redução de regras CSS.
- package.json registra dependências de teste; a CI gera lockfile de revisão a partir do registro npm para posterior adoção de npm ci. Lockfile ainda não aprovado/commitado nesta etapa.

## Etapa 4 — núcleo por responsabilidade e lockfile
- Execução 47212067873: quatro suítes aprovadas; 41/41 integridade.
- Lockfile v3 recuperado diretamente do log npm da execução aprovada, com versões e hashes de integridade; CI passa a usar npm ci --ignore-scripts.
- Núcleo dividido em 21 unidades de fonte por responsabilidade. A composição mantém um único script clássico, sem alterar escopo, hoisting ou ordem. Núcleo recomposto idêntico ao original; verificação integral do HTML na CI. Nenhuma alteração de comportamento pretendida.
- Limitação: separação física de fontes, não isolamento de módulos ES; ainda há dependências globais. Próximas etapas: análise de dependências, CSS, arquivos legados e cobertura.

## Etapa 5 — diagnóstico e cobertura
- Execução 47213762873: quatro suítes aprovadas após separação do núcleo e adoção de npm ci.
- Inventário automatizado exige que todas as fontes CSS/JS apareçam exatamente uma vez no mapa; gera hashes, contagem de !important e referências textuais entre arquivos. Heurística não resolve escopo lexical nem prova código morto.
- Suíte adicional de cobertura Chromium para cenários representativos, com correspondência exata do texto de cada script e mapeamento de intervalos para arquivos-fonte. Mede unidades de código executadas, não cobertura de linhas/ramos nem toda a regressão. Sem limiar arbitrário; exige captura do núcleo. Relatórios disponíveis como artefato da CI.
- Arquivos de execução permanecem intactos; resultados pendentes. Nenhuma exclusão de código com base apenas no inventário.

### Correção da medição
- 47215611546: quatro suítes tradicionais aprovadas; inventário de 87 fontes, 546 nomes de funções e 2.973 ocorrências de !important. Falhou somente a ferramenta nova: usava text/ranges, formato da cobertura CSS, em vez de source/functions/ranges de JavaScript no Playwright. Não é evidência de defeito funcional do aplicativo.
- Adaptado o coletor ao formato V8 documentado em https://playwright.dev/docs/api/class-coverage, incluindo intervalos não executados aninhados e teste sintético de cálculo. A correspondência de fonte continua exata; não foi relaxado o critério de captura do núcleo. Nova validação pendente.

## Etapa 6 — ajustes pontuais autorizados
- 47224518381: cinco suítes aprovadas; 42/42 fontes JS identificadas e 28,46% das unidades de código exercitadas nos cenários representativos de cobertura (não equivale à cobertura integral de testes).
- Issue #11: retirada da exibição de Repetições em Ajustes Futuros, preservando dados legados e duração. Teste cobre a apresentação e não mutação dos objetos.
- Minha Evolução: três indicadores centralizados, ícones decorativos de 21 px, altura mínima comum de 108 px e crescimento se necessário. Somente estes indicadores; métricas e cores de status preservadas. Teste de geometria em seis larguras com cinco cenários. Aprovação visual final ainda necessária.
- Alterações na candidata; versão/cache final serão ajustados na etapa de homologação, antes de publicar.

## Etapa 7 — limpeza conservadora
- 47227616129: cinco suítes aprovadas, 42 testes de integridade e 30 cenários dos indicadores.
- Removidas seis regras CSS integralmente idênticas que ocorriam antes de uma cópia posterior no mesmo contexto de nível superior; mantida ordem restante, prefixos de compatibilidade e propriedades distintas. Teste CSSOM compara a sequência antes/depois e exige exatamente seis remoções comprovadamente redundantes.
- Arquivadas duas cópias PWA antigas de .github e três workflows históricos em docs/legacy, sem apagar o conteúdo do histórico. Teste do artefato público confirma lista explícita de arquivos, conteúdo e ícones.
- Mantidos sw.js e manifest.webmanifest na raiz para compatibilidade. O sw.js histórico tem estratégia de limpeza abrangente; é necessário validar transição segura para a implementação atual com cache v49 antes de publicar. Não se afirma ausência de instalações antigas.
- Não foram removidas funções ou campos de dados com base em heurísticas. Resultados pendentes.

## Etapa 8 — preparação de versão e migração de cache
- 47228454322: cinco suítes aprovadas, incluindo equivalência CSS e artefato público.
- Versão candidata 1.1.39 e cache v49. URL legada sw.js preservada como adaptador para o mesmo worker canônico; implementação v6 arquivada. A inicialização conserva a URL de registro legada se existente no escopo do app.
- Limpeza de cache restrita a nomes históricos conhecidos e recursos do escopo; não remove caches de outros aplicativos. A ativação continua condicionada à política existente; nenhuma mudança nos dados locais ou em regras de treino.
- Testes de atualização direta v47/v48 para v49 e da URL antiga sw.js, com verificação de dados, exclusividade, offline e cache alheio. O cenário sw.js combina a implementação histórica do worker e a versão 1.1.38 do app configurada para essa URL; não representa todas as versões antigas reais. Validação pendente.
- Nenhuma publicação até nova autorização. Proteção administrativa da main e validação em aparelho físico permanecem pendentes.

## Etapas 9 e 10 — isolamento e redução conservadora do CSS
- Execuções 47228986924 e 47229922383: cinco suítes aprovadas em cada; migração v47/v48 e URL legada para v49, inclusive subdiretório e caches mistos.
- Retiradas 13 declarações idênticas de Minha Evolução no bloco 43, mantendo as mesmas declarações no bloco 44 posterior, incondicional, com mesmos seletores e prioridades. Nenhuma mudança de regras de negócio, dados, ícones, dimensões ou paleta pretendida. Mantidas regras responsivas e fallbacks. Teste verifica a transformação exata; regressão visual e de navegadores pendente.
- Nenhuma publicação. Proteção administrativa da main, análise de dependências e homologação física permanecem pendentes.

## Ajuste pontual autorizado — abertura silenciosa
- O gate de proteção de sessão mostrava o título MEU TREINO e a mensagem de verificação durante a aquisição normal da trava. Ocultada apenas a seção visual enquanto não há bloqueio real; fundo escuro uniforme durante a espera. O gate continua ativo e o app permanece oculto até a aquisição. Alertas de sessão ocupada, navegador incompatível e falha de inicialização continuam disponíveis. Sem alteração da política de locks ou dos manifestos/ícones PWA.
- Teste retém a solicitação real da trava até liberação explícita, verifica ausência do flash, abertura após a concessão e aviso de sessão ocupada. Validação pendente; splash nativo do sistema não é controlado por este ajuste e requer conferência em dispositivo físico.

## Etapa 11 — dependências internas: edição de séries
- Execução 47231884725: cinco suítes aprovadas, incluindo limpeza CSS e abertura silenciosa.
- Centralizados o cálculo do limite de séries (função pura com valor e referência explícitos) e a sincronização dos campos de carga/controles no arquivo de edição de exercícios. Eventos de entrada e botões delegam a lógica comum, preservando seus limites históricos distintos, tratamento de campo vazio, validação e bloqueios anteriores. Nenhuma alteração na persistência.
- Teste de equivalência do cálculo para 154 combinações, além de crescimento/redução, campo vazio, quantidade legada acima de cinco e ausência de mutação no armazenamento. Validação pendente. A divisão de fontes continua usando scripts clássicos e globais; não se declara isolamento semântico completo.

## Etapa 12 — dependências internas: navegação no retorno
- Execução 47234138546: cinco suítes aprovadas, incluindo centralização de séries.
- Centralizada a rotina de retorno ao dia do calendário, anteriormente duplicada nos eventos visibilitychange e pageshow. Mantidos os mesmos seis bloqueios, ordem de avaliação, eventos, chamadas de renderização e persistência, e o tratamento separado da inicialização e da recuperação de sessão.
- Teste de retorno permitido, treino ativo e cinco bloqueios (construção, edição, alterações não salvas, conflito de sessão, leitura de armazenamento bloqueada), com confirmação da preservação dos dados e da navegação quando bloqueada. A simulação dos cinco bloqueios usa estado descartável; não substitui testes reais de falhas de armazenamento. Validação pendente.

## Etapa 13 — encerramento da revisão conservadora das dependências
- Execução 47234695006: regressão aprovada após a centralização da navegação no retorno.
- A organização física das fontes, composição determinística e centralização das rotinas de séries e navegação constituem o escopo desta refatoração. Revisão dos arquivos de inicialização, armazenamento, ciclo de treino e inventário confirmou que a separação semântica ainda exigiria alterar dependências de estado global e ordem de inicialização. Não será feita nesta candidata.
- Preservar persistWorkoutTransaction, save, retrySave110, auditDraftWrite138, auditoria de integridade e exclusividade de sessão como fronteira crítica; alterações futuras devem ter testes de falha e recuperação antes de modificar contratos. Não unificar predicados de proteção com finalidades distintas (por exemplo, workoutActionSafe e resumeCalendarOnReturn139).
- Dívida técnica remanescente: análise de escopo sintático em vez de referências textuais; interfaces explícitas de armazenamento e estado; migração gradual de módulos clássicos; reorganização da cascata CSS. Não remover código apenas por cobertura parcial ou contagem de referências.
- Nesta etapa não há alterações de execução. Próximos marcos: proteção administrativa da main, homologação funcional/visual e em dispositivo físico, comparação de desempenho e autorização explícita para publicar. A versão estável permanece 1.1.38.

## Etapas 14 e 15 — proteção e homologação
- Conjunto de regras 28712192 ativo, verificado via API: branch padrão, exclusão e force push bloqueados, PR obrigatório, conversas resolvidas, cinco checks GitHub Actions, atualização estrita e sem bypass. Main permanece na versão estável.
- Execução 47240966957: 48/48 integridade, 30 cenários dos indicadores, 21 cenários de acessibilidade sem violações graves/críticas detectadas, Chromium/Firefox/WebKit aprovados. Inventário: 87 fontes, 550 nomes de funções por heurística, 2.965 ocorrências de !important; cobertura representativa 28,49% das unidades de código e 42/42 fontes JS identificadas. Não é cobertura integral.
- Comparação com a base: index.html 817.654 → 818.582 bytes UTF-8 (+928 bytes, +0,11%). A organização das fontes não implica redução do HTML de execução. Manifesto e identidade visual preservados; mudanças aprovadas e correções de transição presentes.
- Acrescentada medição descritiva da inicialização estável/candidata, 10 amostras por versão em Chromium, contextos descartáveis, ordem alternada e worker desativado. Sem limiar artificial; não substitui medição em dispositivo físico. Resultados pendentes. Nenhuma publicação nem mudança no código de execução nesta etapa.
