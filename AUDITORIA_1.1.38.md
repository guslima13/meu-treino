# Auditoria 1.1.38 — decisões e validação
Base: main 1.1.37, cc2dfed72c01c4b6a97be413d5b40d251b8b1625. Não publicar sem validação.
## Regras aprovadas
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
## Evidência confirmada
- GitHub Actions 47174991641, commit e42796caa54db98e803da30d910b02a966a4b3f6: Chromium 8/8, sem falhas. Esse resultado não comprova commits posteriores.
- Testes em tests/audit-138.cjs; fluxo .github/workflows/regression.yml.
## Pendências / critérios de liberação
- Validar a versão candidata final (inclusive cache v48) com testes integrados.
- Testar recuperação interrompida e quota real/simulada, exportação/importação pela interface, armazenamento legado, atualização a partir de v47, funcionamento offline, edição/construção e todas as regras anteriores de execução.
- Verificar comportamento em outros navegadores e em PWA instalada; viewport móvel em Chromium não substitui testes físicos.
- Otimização de rascunho além da eliminação de gravações idênticas, revisão CSS e acessibilidade ainda não concluídas.
- Não declarar conclusão dos 20 pontos antes de verificar cada cenário; manter main e publicação intactos até aprovação dos testes.

## Rodadas integradas
- 47184562441 (tentativa 2): 23/23, inclusive armazenamento leve de rascunho e recuperação.
- 47187843690: 23/23 e regressão visual histórica de cards, 20 janelas em quatro viewports, movimento normal/reduzido.
- CSS: 59 para 45 blocos de estilo mediante união de blocos anônimos adjacentes e remoção de declaração redundante. A ordem da cascata e os IDs de estilos permanecem preservados. Não equivale à eliminação de todos os conflitos da cascata.
- Acessibilidade: foco visível, identificação de campos inválidos, descrição do editor de ajustes, ciclo e retorno de foco.
- O workflow de publicação da candidata exige sucesso do workflow reutilizável de regressão antes de preparar e publicar artefatos. A branch oficial não foi modificada. A proteção de branch no GitHub é uma camada adicional, não confirmada por este teste.
- Nova bateria inclui cancelamento de construção, histórico de exercício não executado, estados de planejamento, contraste da paleta principal e acessibilidade do editor. Resultados ainda pendentes para o commit que os inclui.
- Diretriz visual: destaque #d7ff00, concluído #45d68b, não realizado #cf7474, parcial #eac54c, neutro #a0aaa3, superfície #252b28. Preservar geometria e comportamento aprovados. Alterações específicas de foco e contraste devem ter evidência.
- Pendências: ampliar testes de retomada/reinício de treino, reativação de ficha e troca de semanas; revisar contraste e alvos de toque em todas as telas, testar outros motores e PWA em aparelho físico. Não liberar antes das verificações necessárias.

## Rodada seguinte
- 47188869361: 28/28 e regressão visual aprovada. Foram adicionados quatro casos para retorno/reinício/cancelamento, arquivamento/reativação/exclusão, edição e recuperação de semanas; também uma verificação independente em Firefox e WebKit. Ainda não há evidência de aprovação dessa nova rodada. WebKit automatizado não equivale ao Safari instalado em iPhone. A homologação de PWA em aparelho físico permanece pendente.

## Rodada consolidada
- 40 cenários funcionais e de integridade, mais regressão visual, Firefox/WebKit e análise axe-core de sete telas em três resoluções. A matriz executa quatro suítes em paralelo com fail-fast desativado. Falhas graves/críticas detectadas pela análise acessível bloqueiam a publicação; o relatório registra também demais violações e verificações inconclusivas. Não constitui certificação WCAG nem substitui avaliação humana, leitor de tela ou aparelho físico. Resultados pendentes.

## Validação da publicação
- 47193020406: 41/41 testes de integridade, 21/21 cenários de acessibilidade (sem violações graves/críticas), regressão visual e Firefox/WebKit aprovados.
- 47196703188: nova validação na main aprovou integridade, visual e acessibilidade, mas WebKit voltou a falhar ao tentar adquirir a trava após o fechamento da primeira aba. O diagnóstico mostrou ausência de travas mantidas e pendentes após a tentativa; build e deploy foram pulados. Não há evidência de perda de dados.
- Correção candidata: tentativa explícita aguarda a trava exclusiva nativa com cancelamento em três segundos; inicialização continua condicionada à concessão real. Teste adicional verifica que tentar enquanto a sessão titular está aberta não inicializa, não altera dados, não deixa solicitação pendente e não toma a trava. Resultado pendente.
