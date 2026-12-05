# Candidata 1.1.46/cache v57 — não publicada

Base oficial 1.1.45/v56: `a34c797a46d52d954adc4d84ff948c059d480eb9` (PR #18). Branch `audit/refinamentos-visuais-146`.

## Escopo solicitado
- Armazenamento: margem inferior do título de 12 para 19 px, conforme Resumo do Treino; bloco “O que será preservado” sempre visível, sem controle de expansão, mesmo padrão de Limpeza de históricos.
- Minha Evolução: recuos laterais de 8 px iguais em todas as linhas de Médias por semana; mantém destaque da semana atual. Nenhum cálculo, regra de retenção, formato de dados, mecanismo de proteção ou recuperação alterado.

## Evidências anteriores à numeração
- `2dbf2172f9570508f2cbc1ab8cdc349698935505`: regressão 5/5, consolidação 0/3; verificações visuais passaram até a asserção que não previa duas gravações legítimas de preferência de navegação. Correção exclusivamente no teste: compara rigorosamente os demais valores e a revisão esperada de cada gravação.
- `58e97bee878642d94228be034f2d548d12bdd492`: [regressão 5/5](https://github.com/guslima13/meu-treino/actions/runs/47571714681) e [consolidação 3/3 após repetição](https://github.com/guslima13/meu-treino/actions/runs/47571714690). Falha anterior no WebKit ocorreu em teste preexistente de instalação malsucedida, passou na repetição sem alteração de código ou critérios; causa exata da intermitência não estabelecida. Alinhamentos e preservação aprovados nos três motores.

## Fechamento
Numeração 1.1.46/v57 e teste real de atualização consentida da oficial 1.1.45/v56, com igualdade do snapshot, marcador de proteção e fonte legada preservados, cache alheio intacto e reabertura offline. Manter os testes das versões anteriores. Checks do novo commit pendentes. Homologação física e revisão humana de acessibilidade não realizadas; dispensa anterior não se transfere. Classificação histórica 35 E/8 P/1 N preservada. Nenhum PR/merge/publicação sem autorização expressa.

## Revisão da intermitência antes da publicação
- Commit `a4fed71c4165413cf140722ad1d11ffd0a3e854f`: [regressão 5/5](https://github.com/guslima13/meu-treino/actions/runs/47573093601), [consolidação 3/3 após repetição](https://github.com/guslima13/meu-treino/actions/runs/47573093628), atualização direta 1.1.45/v56 → 1.1.46/v57 aprovada. A falha intermitente do teste de instalação malsucedida reapareceu no Firefox: diálogo presente quando não havia worker em espera. A repetição passou; causa temporal exata não comprovada.
- Revisão do código identificou ausência de descarte de oferta obsoleta e de verificação do estado instalado/identidade do worker ao confirmar. Correção preventiva restrita à interface de atualização: fechar aviso inválido restaurando foco, exigir worker instalado e o mesmo objeto oferecido. Não altera armazenamento, cache, consentimento ou bloqueios de atividade. Teste real de instalação malsucedida preserva o snapshot e o worker ativo e exige encerramento do diálogo em prazo limitado; cenário adicional simula desaparecimento do getter de espera de um worker real, exige fechamento e reapresentação sem ativação nem mudança de dados. Nova validação obrigatória, sem publicação.
