# Candidata local — Configurações e Evolução do Peso

Base: pacote Meu_Treino_cronometro_etapa_6B.zip (código isolado). Não houve commit, merge, publicação nem alteração da versão oficial. Não instalar sobre a origem de produção; homologar em origem independente, com base fictícia ou cópia de backup.

## Escopo
- Configurações: menu Gerenciamento após Backup de Dados; três seções abertas; campos com selects existentes, switches, Salvar/Cancelar, restauração em duas etapas, confirmação de saída; preferências locais e fora do backup. Migração da preferência anterior do cronômetro quando não existe o novo registro local. Intervalo rápido também atualiza a preferência local unificada. Preferências de expansão são iniciais, sem modificar as alternâncias manuais já feitas durante a sessão.
- Inicialização: dia atual (padrão anterior), segunda ou última página válida; recuperação de treino e rascunho prevalece; modais não são retomados. Páginas de formulários retomam somente os valores confirmados, não rascunhos.
- Balanço automático opcional (padrão ligado), sem alterar o registro de treino.
- Meu Perfil: campos originais, Evolução do Peso recolhida antes de IMC e referência, Cancelar/Salvar ao final. Quatro métricas, cinco períodos, gráfico proporcional ao tempo e tooltip; consulta e gerenciamento do histórico. Ações do histórico gravam imediatamente após confirmação bem-sucedida, independentemente do formulário de perfil; Cancelar no formulário descarta somente os campos ainda não salvos.
- Histórico: campo `weightHistoryV1` no mesmo objeto de perfil, sem tabela ou chave separada; gravação pelo caminho de perfil existente; um registro por data; sem duplicar peso inalterado; atualização da mesma data; proteção do último registro; edição do último atualiza perfil; data original fixa na edição. Inclusão manual é de datas anteriores ao último registro (ou correção de data existente); para nova data posterior, usar o campo Peso no perfil, preservando a definição de peso atual. Registro inicial de perfil antigo usa a data civil de inicialização, nunca uma data de pesagem presumida. O histórico acompanha a opção Meu Perfil no backup, incluindo confirmação adicional para backup antigo sem histórico. A restauração de perfil antigo válido cria o registro inicial na data da restauração. Sem alterações à retenção dos treinos.
- Preferências locais e última página ficam fora dos backups; chaves antigas e novas são removidas apenas no fluxo explícito de redefinição total do aplicativo. Não se alterou o nome do cache da versão oficial.

## Testes efetivamente executados
- `node scripts/build.cjs` e `node scripts/build.cjs --check`: aprovados.
- `node --test tests/rest-timer.cjs tests/training-history-features.cjs tests/settings-weight.cjs`: 40/40 aprovados (9 cronômetro, 23 funcionalidades anteriores, 8 novos testes de domínio).
- `python tests/settings-weight-dom.py`: aprovado em Chromium 320x640 e 390x844. Usa o HTML real compilado, com adaptação apenas no harness para substituir armazenamento por Map e iniciar em modo legado. Verifica alteração e gravação de preferências, restauração provisória, saída sem salvar, histórico, inclusão, correção do último peso, proteção, exclusão e expansão do IMC. Não testa IndexedDB real, reabertura durável, Web Locks, service worker, nem a distribuição numa origem real.
- `node scripts/check-stage.cjs`: pacote de distribuição aprovado.
- Tentativa de abrir a página real em origem HTTPS interceptada pelo Chromium: ERR_BLOCKED_BY_ADMINISTRATOR. Testes com armazenamento real não executados; não declarar homologação concluída.

## Pendências antes de liberação
1. Executar testes existentes de IndexedDB (migração, backup, recuperação, rollback, capacidade, concorrência e inicialização), cronômetro e regressões em origem local de homologação. Validar reabertura da base real e preservação do perfil anterior na primeira inicialização.
2. Verificar restauração seletiva com e sem histórico, aviso adicional e cancelamento, perda de gravação e restauração emergencial; testar limite de espaço, relógio incorreto e a migração de preferências com dados reais fictícios.
3. Validar as três preferências de abertura, retomada de sessão ativa/rascunho, cronômetro automático e manual em treino real, funcionamento offline e atualização do service worker em ambiente separado.
4. Homologar visualmente as duas páginas e os diálogos em navegadores/dispositivos reais, incluindo teclado, acessibilidade, rolagem e orientação de tela. Comparar com protótipo aprovado.
5. Só depois de concluir esses testes, preparar commit em branch isolada e proposta de versão; não publicar ou mesclar sem autorização.
