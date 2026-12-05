# Consolidação de desempenho — 05/12/2026
## Resultado dos 19 jobs
47549090674: 6/6 (A/B + safety nos três motores, incluindo capacidade integral).
47549090733: 5/5 (regressão).
47549163647: 3/3 (A/B consultas).
47549163560: 5/5 (regressão).
Todas as reprovações da rodada 47548130659 foram resolvidas pela atualização da expectativa de seis para duas clonagens profundas; preservados testes de isolamento e validações, transação, recuperação, migração e capacidade. Sem falhas nesta rodada.
## Otimizações aprovadas para desenvolvimento
Cópias: mediana de marcação no cenário intenso de 10 anos, armazenamento anterior -> cópias: Chromium 1114,7 -> 937,1 ms (-15,9%); Firefox 1332,9 -> 1320,9 ms (-0,9%, efeito pequeno); WebKit 989,2 -> 872,2 ms (-11,8%). Nos quatro tamanhos, Chromium -11,5/-15,5/-16,2/-15,9%; Firefox -1,1/-2/-1,4/-0,9%; WebKit -10,3/-3,4/-9,3/-11,8%. Heap pós-GC não demonstra economia persistente.
Consultas de todas as quatro semanas/grupos: Chromium 92,5 -> 5,0 ms (-94,6%); Firefox 60,2 -> 7,5 ms (-87,5%); WebKit 117 -> 4,2 ms (-96,4%), dez anos intensos. Hashes idênticos e paridade de datas legadas. Marcação varia de -2,1% a +1,4%, sem benefício material demonstrado dessa intervenção na gravação.
## Decisões
Consolidar ambas as mudanças na branch feature/armazenamento-detalhado, sem publicar. A nova comparação A/B direta com main mede efeito combinado; não somar percentuais de runners distintos. Repetir regressão, capacidade, limpeza e UI após integração. Escrita nativa permanece 1 por ação e envelope lógico de 48.280.545 bytes no cenário de 10 anos; gravação seletiva exigiria reestruturação transacional e migração, não aprovada neste ciclo sem prova específica. DOM mantém cerca de 108–109 mutações e 52 nós adicionados por marcação, tempo de renderização anterior baixo frente à serialização; não alterar renderização sem prova de benefício e paridade de foco/rolagem/touch. Tamanho bruto/gzip inicial medido; não remover código com base apenas em cobertura. Preservar homologação física pendente, sem alegação de memória de pico ou tempo real no celular. A auditoria de nove decisões segue pausada.
