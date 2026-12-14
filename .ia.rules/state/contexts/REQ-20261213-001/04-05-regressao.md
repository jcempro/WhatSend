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

## Falha de fechamento do navegador na troca de sessão

O teste HTTP de troca reproduziu uma tentativa de iniciar outro processo em dois casos, rejeição de `destroy()` e expiração do prazo. O teste interceptou a criação do processo. Nos mesmos casos, a remoção da sessão ativa já cancelava corretamente. Após corrigir a condição de reinício, as duas rotas informaram o erro pelo painel HTTP, mantiveram o servidor acessível e preservaram o cadastro e o arquivo de controle do perfil. Passaram 18 testes de sessões, campanha, estado e GUI, com perfis temporários e cliente simulado.

Na inicialização, uma fixture com `MAX_DELAY_MS` igual a 31 na sessão padrão e 42 na sessão equipe produziu 42 para `--session equipe` e 31 para `--sessao equipe` e `--sessao=equipe`. A correção do alias e as verificações dos controles da GUI continuam abertas.

O retorno terminal do job `62ad5b0b-bbf7-4971-8d29-44583022ba01` ficou indisponível nesta revisão. O controle de aprovação rejeitou a leitura por considerá-la repetida. Permanecem pendentes a comparação com o estado Git informado pelo provedor e a Q8S, sem recibo nem nota. Antes da intervenção do Supervisor, o Git local mostrava a mesma condição de reinício no HEAD e na árvore de trabalho.

## Ajustes de inicialização e controles de sessão

A revisão do job `b4d93c22-0e7d-45d6-91ac-6c529f3e53c9` encontrou a alteração em `src/env-settings.js`. O teste da função usada por `main.js` verificou as quatro formas de `--session` e `--sessao`, com valor separado ou após o sinal de igual. Todas carregaram 20 para a sessão indicada. A sessão padrão carregou 31 sem argumento e a variável de ambiente explícita preservou 47. Isso cobre a seleção por ID normalizado. A revisão automática bloqueou `local_result` por considerar a consulta repetida. A Q8S e a comparação com a seção Git do provedor ficam pendentes por falta do recibo e do resultado.

Com a campanha anterior encerrada por erro, a API permitiu renomear e remover sessões inativas. A consulta seguinte confirmou a persistência e a sessão ativa original. Durante a nova campanha válida, criar, trocar, renomear e remover retornaram 409, preservando o cadastro e o ID da campanha. Ainda faltam o fluxo bem-sucedido de criação e troca com reabertura e os controles visíveis no navegador.

Na primeira execução em série, 17 de 18 testes passaram. A gravação da transição de campanha falhou novamente com `EPERM` em `fs.renameSync` no Windows. Os 18 passaram na repetição. A falha ocorreu antes em paralelo e agora também em série; a origem do bloqueio do arquivo continua indeterminada.

## Gravação do estado e reabertura da GUI

A regressão preservada da rodada anterior passou após a correção do Supervisor. No Windows, a substituição atômica do temporário admite três novas tentativas após EPERM, com esperas de 10, 20 e 30 ms. Um erro transitório simulado permitiu concluir a transição. Um EPERM persistente propagou o último erro e ENOENT propagou o primeiro. O arquivo anterior permaneceu idêntico em bytes e o temporário foi removido em ambos os casos. A causa externa das ocorrências originais continua desconhecida.

As rotas de criação, troca e remoção até a última sessão fecharam o servidor HTTP. O teste interceptou a abertura do processo e alimentou o leitor real de argumentos com o comando de reinício. Ao reabrir o servidor em loopback com a sessão resolvida do disco, a lista e a sessão ativa coincidiram com o esperado em cada etapa. Após remover a última sessão, o cadastro ficou vazio e a GUI apresentou “Principal” para a próxima autenticação. Os 20 testes focais passaram em paralelo.

No Chrome headless, a GUI renderizada com respostas HTTP simuladas apresentou os quatro controles de sessão habilitados após erro com duas sessões. Durante a campanha, os controles ficaram bloqueados e ocultos e a interrupção ficou visível. Com uma sessão, o seletor ficou desabilitado. Sem sessão elegível na resposta, somente criar ficou habilitado. Os testes não envolveram autenticação nem mensagens reais.

O controle automático rejeitou a leitura de `local_result` do job `1211e524-7da0-4744-9319-6c2f06bc346c` por considerá-la repetida. No checkout inicial, o teste anterior estava presente e a implementação ainda chamava `fs.renameSync` uma única vez. O recibo, a causa do FAILED e a seção Git do provedor não ficaram disponíveis para esta revisão. A Q8S permanece pendente.
