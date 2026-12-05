# Candidata 1.1.45/cache v56 — NÃO publicada

Base pública: 1.1.44/v55, main `59a68ce9fb734351185f6ff1c467ee1f34d3500b`, PR #17. Branch `audit/consolidacao-145`. Integração apenas em branch de auditoria, sem autorização para publicar.

## Escopo aprovado
- [Auditoria independente de armazenamento](AUDITORIA_INDEPENDENTE_ARMAZENAMENTO_144.md): alertas 75%/90% com adiamento por faixa, solicitação de persistência ao navegador e marcador de proteção contra remigração silenciosa; restauração explícita de backup quando a base atual estiver ausente.
- Refinamentos de armazenamento, nome bloqueado, gráfico Minha Evolução, margens e lacunas entre semanas, rótulos e destaque da última média válida. Nenhuma alteração nos cálculos, regras de retenção, histórico de cargas ou dados pessoais. Fonte legada preservada; exceção somente para reset explícito previamente aprovado. Sem login ou nuvem.

## Evidência e regressão
- Auditoria isolada 02b2de5b6ce756864e6f5d12aac30fcefac2544d: [3/3 armazenamento](https://github.com/guslima13/meu-treino/actions/runs/47567369314), [5/5 regressão](https://github.com/guslima13/meu-treino/actions/runs/47567369329), 51/51 integridade. 14 cenários de proteção e 24 de migração por motor; recuperação, permissões simuladas e atualização/offline confirmados no escopo testado. Refinamentos visuais isolados 725e142a7b439755b8fc668a2a4a0f9faf8eea44: workflow 47565607637 (3/3).
- Consolidação inicial 02a7c81bad756cc836882825c92c4be920191282: regressão 5/5 (47567859236), testes específicos 0/3 (47567859164), todos na mesma expectativa de contagem lógica: 19509 bytes reais contra 19488 esperados. Diferença de 21 bytes = valor do marcador técnico de persistência solicitado, já contabilizado na tela. Corrigido exclusivamente o cálculo independente do esperado, incluindo a nova chave. Não alterada a contabilização de produção. Suites de proteção, migração e cutover anteriores à falha passaram; gráfico não chegou a ser executado nessa rodada.
- Numeração candidata 1.1.45/v56 e atualização real consentida a partir da oficial 1.1.44/v55 adicionadas ao teste cutover, preservadas as origens 1.1.41/v51, 1.1.42/v53 e 1.1.43/v54. Verificação do snapshot confirmado, marcador, fonte legada, cache de terceiro, offline e testes conjuntos ainda pendentes na revisão final.

## Limites e liberação
Permissão real de persistência depende do navegador, não garantida. Perda total da origem ou do marcador não é detectável por essa proteção; não substitui backup JSON verificado. Homologação física não realizada, dispensa anterior não se transfere. Manter classificação histórica 35 E/8 P/1 N sem reclassificação. Exigir validação do head final e autorização expressa para PR/merge/publicação; não limpar dados nem voltar ao armazenamento legado. Nenhum deploy, tag ou release nesta etapa.
