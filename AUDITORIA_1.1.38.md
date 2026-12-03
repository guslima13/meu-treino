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
