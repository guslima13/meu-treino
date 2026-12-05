# Candidata 1.1.47 / cache v58 — não publicada

Base oficial 1.1.46/v57: `4a79cb16ac0d76f125a71483815e7066598c7611` (PR #19; [deploy aprovado](https://github.com/guslima13/meu-treino/actions/runs/47574516574)). Branch `audit/espacamento-grafico-147`.

## Escopo aprovado
- Minha Evolução, gráfico de médias semanais: margem superior SVG 52 → 40; distância da última linha da grade à linha-base das semanas 57 → 45; margem abaixo do título 12 → 10 CSS px.
- Altura do SVG 352 → 328 no compacto e 422 → 398 nos demais tamanhos. A altura útil da área de plotagem permanece 212/282 unidades SVG. Distância mínima entre rótulos de dados e eixos mantida em 8 unidades SVG. Sem mudança de dados, fórmulas, destaque, escala horizontal, armazenamento, consentimento ou proteção.
- Evidências do ajuste anterior à numeração, commit `7404e0c061d25412ebfdd4de6324b4f136f11c08`: [regressão 5/5](https://github.com/guslima13/meu-treino/actions/runs/47575443646) e [validação focal 3/3](https://github.com/guslima13/meu-treino/actions/runs/47575443745): 252/252 cenários (84 por motor, seis viewports), sem falhas.

## Fechamento proporcional
Numeração do menu e cache atualizada; testes históricos com destino 1.1.47/v58, adicionada atualização real consentida da oficial 1.1.46/v57 para 1.1.47/v58 com comparação exata do snapshot, marcador e origem legada, cache alheio preservado e reabertura offline. Validação focal nos três motores e teste de atualização real em Chromium, além da regressão geral obrigatória. Sem repetir a auditoria independente completa de armazenamento, pois não houve alteração de suas regras. Resultados do commit numerado pendentes. Homologação física e revisão humana de acessibilidade não realizadas; dispensa anterior não se transfere. Classificação histórica 35 E/8 P/1 N preservada. Não publicar sem autorização expressa.
