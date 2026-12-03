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
