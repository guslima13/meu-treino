# Validação isolada

Esta branch é exclusiva de QA da candidata 1.1.23 (commit 2938637e764ee6b5f27dcf5e817d09005b50d6d1). O workflow browser-qa roda somente nesta branch, com permissão de leitura, sem deploy. O navegador usa servidor local e dados fictícios, em viewport desktop e mobile emulado. Os testes verificam inicialização, evolução, persistência, exportação, importação e cache offline. Não constitui teste em celular físico nem teste da migração efetiva do cache v32 para v33. Não mesclar esta branch na main.
