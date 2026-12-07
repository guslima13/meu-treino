# Candidata local — homologação ampliada

Base: `Meu_Treino_candidata_auditada.zip`. Ainda não publicada; versão e cache mantidos. Não copiar para a origem oficial.

## Correções adicionais
- Exibir orientação específica de correção do relógio ao tentar alterar peso com uma data do dispositivo anterior à última pesagem.
- Histórico e editor: tornar o Perfil inerte enquanto o diálogo estiver aberto, preservando o bloqueio global existente, devolver o foco ao controle de origem e permitir Escape (cancelar/fechar, sem gravar).
- Registrar a última página apenas quando a opção de retomada estiver ativa. Ao salvar essa opção, registrar a página atual. Evitar gravações auxiliares no fluxo padrão e preservar as preferências locais.
- Atualizar a asserção de migração do teste `indexeddb-cutover.cjs`: comparar todos os campos originais do perfil e exigir uma única pesagem inicial na data civil de inicialização se o perfil legado ainda não tem histórico. As demais verificações de armazenamento legado permanecem.

## Testes executados
- 41 testes de domínio anteriores aprovados.
- 3 novos testes do service worker em VM com CacheStorage e rede simulados (precache, resposta offline, escopo, isolamento de caches e ativação com clientes concorrentes), aprovados. Não equivalem à instalação real do service worker.
- HTML recompilado, composição e pacote público verificados.
- `tests/settings-weight-dom.py` aprovado em Chromium 320×640 e 390×844; inclui foco, Escape, inércia do Perfil, bloqueio do fundo, preferências, histórico e preparação de backup. Harness com Map e modo legado, sem IndexedDB real.
- Sintaxe dos testes de origem real e atualização verificada, não executados.

## CI preparada, ainda não executada
`.github/workflows/settings-weight-homologation.yml` dispara exclusivamente em push na branch `audit/configuracoes-peso-homologacao`, com permissões de leitura e sem publicação. O workflow de regressão já existente também dispara em branches audit/**. O workflow de publicação existente dispara em push para main ou manualmente: **não executar esse workflow nem mesclar**. A execução requer commit na branch de homologação, histórico Git completo (alguns testes usam commits históricos), dependências npm e navegadores Playwright. As suites incluem Chromium real e regressões Chromium/Firefox/WebKit; falhas serão analisadas antes de qualquer proposta de release. Não usar dados de usuário na CI. O workflow não substitui testes manuais em dispositivos instalados.

## Bloqueios
O ambiente local anterior bloqueou navegação em origem de servidor local. Nenhum teste real de IndexedDB, Web Locks, atualização de worker ou reabertura offline foi homologado neste ambiente. A CI é uma alternativa de execução em origem isolada, não uma aprovação antecipada. Não foi realizado commit, merge ou publicação. A versão oficial 1.1.48/v59 permanece intacta; número/cache da candidata serão definidos apenas no preparo da release autorizada.
