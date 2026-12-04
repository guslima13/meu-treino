# Meu Treino

Aplicativo PWA de treino com armazenamento local, fichas, planejamento, histórico, evolução, ajustes e backup. Versão estável: 1.1.38.

Endereço oficial: https://guslima13.github.io/meu-treino/

## Desenvolvimento
- Alterações estruturais na ramificação audit/1.1.39-estrutura; não publicar sem aprovação.
- Fontes: src/index.template.html, src/styles/ (45 blocos), src/scripts/ (22 blocos), src/sources.json (mapa de composição). Os blocos preservam a posição original. O núcleo tem 21 arquivos por responsabilidade, recompostos em um único script clássico para preservar escopo, hoisting e ordem. Dependências de teste: npm ci --ignore-scripts.
- Gerar index.html: node scripts/build.cjs
- Conferir geração e sintaxe: node scripts/build.cjs --check
- O HTML gerado continua versionado para preservar funcionamento offline e compatibilidade com instalações anteriores. Não editar diretamente o HTML gerado; alterar as fontes.
- O fluxo de regressão verifica integridade, visual, acessibilidade e Firefox/WebKit.
- Publicação via GitHub Actions na main, após validação, com arquivos públicos selecionados em dist.

## Dados e instalação
Os dados são locais ao navegador/dispositivo. Não há login nem sincronização automática. Faça backup antes de atualizar e antes de limpar armazenamento. Instale pelo menu do navegador no Android/Chrome ou Compartilhar > Adicionar à Tela de Início no iPhone/Safari.

Consulte AUDITORIA_1.1.38.md e AUDITORIA_ESTRUTURAL_1.1.39.md.

## Diagnóstico estrutural
- node scripts/structure.cjs gera inventário de fontes e referências textuais em reports/structure.json.
- node tests/coverage-139.cjs mede cobertura de execução de cenários representativos em Chromium. Não representa cobertura de todos os testes nem de ramos.
