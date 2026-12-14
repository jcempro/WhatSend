# Campanha e sessões após falha de pré-validação

Base técnica `b852836`. Requisitos das issues #4 e #5 e da RN044. Estes cenários especificam os testes pendentes.

## Evidência

A captura de #4 mostra “Executando” e o comando de interrupção enquanto o log relata uma definição embutida sem referência e um arquivo ausente. Em #5 os botões de sessão aparecem. A imagem isolada não revela a causa do bloqueio nem o resultado de uma operação.

Em `src/gui.js:1125`, o servidor adquire a campanha antes de chamar `runGuiCampaign`. Essa função registra a operação de GUI na linha 1168. A validação na linha 1199 pode lançar antes do bloco de limpeza iniciado na linha 1232. O tratamento externo na linha 1137 grava o erro em memória e no log. Ele deixa pendentes tanto a transição persistida quanto a baixa da operação de GUI nesse caminho.

Com o processo proprietário vivo, `src/campaign-state.js:116` conserva o registro ativo. Ao atualizar o estado, `src/gui.js:6284` usa a campanha persistida e as operações de GUI para recompor a ocupação. Isso explica como o erro pode coexistir com “Executando”. A relação com cada ocorrência relatada e a recuperação precisam de prova funcional.

## Matriz de regressão

| Pré-condição e estímulo | Resultado a comprovar | Controle negativo |
| --- | --- | --- |
| Adquirir a campanha e provocar falha de pré-validação com o processo vivo. Consultar o estado, recarregar a GUI e corrigir a entrada. | A campanha original persiste como `falhou`, com ID, término e causa. A operação de GUI encerra, o lock é liberado, o painel volta a aceitar ações elegíveis e uma nova tentativa material recebe outro ID. | Confirmar zero transmissões e zero novos registros de enviado após a falha. Uma campanha válida em andamento conserva o lock. |
| Durante campanha ativa, reenviar o mesmo pedido com a mesma `operationKey`. | HTTP 202 com `reused: true` e o mesmo ID. A contagem de campanhas e envios permanece estável. | Pedido válido com outra chave recebe HTTP 409. |
| Manter campanha ativa e tentar iniciar outra, inclusive com chamada direta. | A instância mantém só a proprietária. O estado e o progresso da original são preservados. | Após término e reconciliação, uma nova operação válida pode iniciar. |
| Após a falha, sem outra operação impeditiva, criar, renomear e remover sessões de teste. Reabrir a GUI e reler a persistência após cada ação. | Verificar nomes, IDs, sessão ativa, lista, controles e reinício quando aplicável. | Campanha ativa legítima impede mutações e preserva sessões; sem sessão elegível, a interface mantém os controles correspondentes desabilitados. |
## Resultado da regressão HTTP da campanha

O teste `test/gui-campaign-preflight.test.js` passou com o servidor HTTP local e um cliente simulado. A primeira tentativa terminou com causa e horário persistidos, sem enviar mensagem nem gravar contato no histórico. Após corrigir o modelo, a mesma sessão aceitou outro ID. Enquanto o envio simulado aguardava liberação, repetir a chave retornou 202 e o mesmo ID; outra chave retornou 409. A campanha terminou em `concluido`, com uma mensagem para o destinatário fictício e um registro no histórico.

Os 14 testes de campanha, estado e GUI passaram em série. Na primeira execução em paralelo, a regressão HTTP passou, mas o teste de transições de estado encontrou `EPERM` ao renomear o JSON no Windows. A causa desse erro segue em aberto. A comprovação de apresentação no navegador e dos controles de sessão continua pendente.
