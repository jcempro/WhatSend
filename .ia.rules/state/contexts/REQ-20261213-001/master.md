# Continuidade da FT-030 e issues #1 a #5

Pedido REQ-20261213-001 de 13/12/2026. Base técnica `dev@b852836` de `JeanCarloEM/whatsender`. A FT-030 implementou `${remetente}` e aguarda validação humana, conforme `../../continue.ia`. O TODO visual da raiz está em `TODO.ia.md@b852836`, com três capturas em `../../evidencias/`. A fonte remota e o anexo do pedido estão em `../../requests/REQ-20261213-001/`.

## Plano de integração

A FT-031 reúne os requisitos e a atualização normativa. A FT-032 cobre a implementação posterior e os testes por issue. As duas compartilham esta fonte e mantêm a validação humana da FT-030 independente. O TODO canônico incorpora integralmente a frente visual da raiz.

| Ordem | Escopo e evidência | Dependência e aceite |
| --- | --- | --- |
| 1 | #4 e #5. A captura de #4 mostra o log de falha de pré-validação de um anexo, o indicador Executando e o botão de interromper. Em #5 os controles de sessão estão visíveis. | Verificar aquisição, terminalização e liberação da campanha e da operação de GUI após exceção. Testar nova tentativa e CRUD de sessões, com persistência e proteção durante campanha legítima. |
| 2 | #1 e #3. A captura de #3 mostra OGG apresentado como arquivo e erro de download no destinatário. Há caminhos de envio diferentes para OGG em arquivo e embutido. | Cobrir ordem de texto, legenda e mídia, formatos, confirmações, falha parcial e retry por destinatário. A confirmação de disponibilidade no aparelho requer observação nos dois extremos. |
| 3 | #2. O relatório histórico cita 18 ocorrências. Na coleta deste pedido, a auditoria do mesmo lockfile presente em `main` e `dev` apontou 9 moderadas e 15 altas. | Identificar cada cadeia, versões compatíveis e risco residual. Verificar os fluxos de mídia e sessão novamente com a árvore final. |
| 4 | #1 e TODO visual. Texto e seleção no editor offline, os dois controles de pacote, contraste de hover e foco e edição tabular nas duas superfícies. | Conferir importação, salvamento e exportação com dados legados, navegação por teclado e estados visuais. Manter a distinção entre Node executor e bundle offline. |
| 5 | Aceite conjunto das cinco issues. | Executar suíte, check, build e validação da distribuição, comparar com a linha de base e registrar o que depende de prova no WhatsApp. |

## Verificações e retomada

- Inventário paginado de todos os estados com cinco issues abertas, zero comentários e zero PRs na coleção. O único evento nas timelines coletadas foi a renomeação de #1. As três capturas foram examinadas.
- Em `b852836`, `node --test test/campaign-state.test.js test/gui-ui.test.js test/sender.test.js` passou em 21/21 testes.
- Linha de base integral de `b852836`: `npm test` com loopback habilitado passou em 169/170. A falha em `test/rcf.test.js:713` exige a string `ASSETS_RELEASE_INCOMPLETOS` no publicador. No sandbox, dois testes de HTTP local também falharam; ambos passaram com loopback. Preservar o teste e verificar o contrato do publicador antes de propor correção.
- O primeiro job em `main` leu `src/gui.js`, `src/sessions.js` e `src/campaign-state.js`. O provedor registrou `WORKER_INCOMPLETE` após quatro ações sem progresso. A revisão Q8S registrou 3/10. O job deixou a alteração preexistente no lock da governança e as entradas `.trunk/` e `.vscode/`. Antes da troca para `dev`, o supervisor preservou exclusivamente o lock modificado de `main` no stash `e98a07e6a9b1d0316859a7839a3dc8352c174c15`.
- O segundo job gravou a matriz de #4/#5. A revisão com recibo atribuiu Q8S 3/10 por divergências quanto ao estado terminal e à idempotência. O supervisor corrigiu os quatro cenários em `04-05-regressao.md` com base na RN044 e nos dois ramos HTTP da rota de execução. A matriz especifica testes pendentes.

## Resultado da FT-031

O commit inicial `b47ba44` preserva as fontes e registra FT-031 e FT-032. O origin configurado usa `JeanCarloEM/whatsender`. Os registros oficiais das issues apontam para `jcempro/WhatSend`. O contrato RN052 vincula os critérios à FT-032 no mapa de rastreabilidade. A captura 6 e os controles `savePackageButton` e `openPackageButton` esclarecem a função dos dois ícones citados no TODO visual: salvar e abrir pacote.

As sete novas sentenças foram conferidas por posição, identidade, SHA-256, marcador de pendência e existência dos artefatos previstos. Os 14 registros antigos permaneceram idênticos. Os dez arquivos de entrada conferem byte a byte no commit inicial pelos hashes do manifesto. A suíte focal passou em 21/21. Com loopback habilitado, a suíte integral repetiu a linha de base de 169/170, com a mesma falha de verificação do publicador.

O comando oficial `agent:rcf:trace -- validate` já falhava na linha 27 do RCF antes da inclusão da RN052. Na base `b852836`, o classificador oficial identifica 256 sentenças materiais e o mapa cobre 14. A retomada da validação global exige recuperar a evidência causal das 242 sentenças históricas restantes. Atribuir a elas o commit desta FT produziria um vínculo falso. A implementação, observação de mídia em dois aparelhos e aceites por issue continuam pendentes.

## Evidências da FT-033 para a validação integrada

Na linha 192 do RCF, a troca comum pode reiniciar o processo se o fechamento do navegador falhar. A exclusão ativa já cancela nesse caso. Ao tratar sessões na FT-032, verificar ambos os ramos e a espera pela gravação do perfil. Na linha 236, a origem da checagem com fixtures está comprovada em `c72c789`. Na revisão `aafd993`, a CI chama `check:test`, que leva a `agent:verify`; essa sequência verifica a governança instalada. O aceite integrado deve comprovar a checagem de produto pelos dois arquivos versionados e preservar a verificação de governança aplicável.

A revisão da linha 196 identificou uma segunda pendência de código. Ao tratar mídia na FT-032, assegurar que os dados de cliente só alcancem os destinos externos autorizados pelo modelo original e pelo RCF. Cobrir os dois modos de campanha com dados sintéticos e transporte substituído localmente, preservando os anexos explicitamente declarados. A evidência está em `../FT-033/revisao-privacidade-196.md`.

Na FT-032, o aceite do editor inclui a linha 300 (download no painel Modelo de mensagem e retorno coerente com o resultado HTTP) e a linha 302 (hints dos controles interativos, inclusive filtro e execução). O aceite de sessões inclui a linha 304: o carregamento dos ajustes deve usar a sessão que a aplicação efetivamente selecionou, inclusive pelo alias --sessao. As evidências estão no contexto da FT-033.

A linha 306 acrescenta duas verificações ao painel. O resumo da consulta deve preservar a incerteza quando ambas as fontes de versão falham. Os hints dos controles no cabeçalho devem abrir abaixo também quando há espaço suficiente acima. Ambos os desvios foram observados localmente com dados sintéticos.

## Início da FT-032

A FT-033 completou o mapa no commit `ec919f2`. A validação oficial aprovou as 263 sentenças e o verificador de governança aprovou a instalação consumidora. A FT-032 começa pelas issues #4 e #5, com a [matriz de regressão](04-05-regressao.md). A autorização já registrada cobre a execução técnica. A FT-030 conserva seu aceite humano próprio.

Na issue #4, o teste HTTP com anexo ausente reproduziu a campanha presa em `preparando`. Após a correção em `5c00769`, o estado persistido passou a `falhou`, com causa e horário de término. A GUI liberou a operação e aceitou uma segunda tentativa com outro ID. As duas tentativas usaram o mesmo anexo ausente e o cliente simulado registrou zero envios. Passaram os 14 testes dos arquivos `gui-campaign-preflight`, `campaign-state` e `gui-ui`. Falta comprovar a conclusão da nova tentativa após corrigir a entrada e prosseguir com os aceites das sessões.

As revisões seguintes confirmaram a tentativa corrigida e a gestão de sessões na [matriz HTTP e de navegador](04-05-regressao.md). Nas issues #1 e #3, o Supervisor corrigiu o envio do OGG de áudio embutido como documento. Voz, fallback confirmado para áudio comum, OGG com vídeo e ordem dos itens passaram no transporte simulado. OGG de áudio e imagem PNG tiveram bytes e opções de apresentação equivalentes a partir de arquivo, URL em loopback sem extensão e definição embutida. Nos modos sequencial e alternado, os testes confrontaram texto longo, legenda, imagem, confirmação da chamada à biblioteca, retry e falha parcial por destinatário com o histórico e os eventos. Passaram 16 casos focais (14 de mídia e ordem e dois de falha parcial). Download, reprodução e visualização nos aparelhos dependem de observação real.

Para o job `00df8e97-2502-4fd6-a6a4-d48330e5276e`, o controle automático rejeitou a consulta de `local_result` por considerá-la repetida. O teste de regressão já existia e o arquivo de produto ainda tinha a condição que excluía anexos embutidos quando o Supervisor retomou a unidade. A causa de FAILED, a comparação com a seção Git do provedor e a Q8S ficam pendentes por falta do resultado e do recibo.

Na issue #2, o [inventário local das dependências](02-auditoria-local.md) contém os avisos e associações disponíveis no cache. A auditoria online aguarda autorização específica para transmitir os metadados ao registro configurado. O editor pode avançar em paralelo a essa pendência.

Na GUI Node e no HTML offline, o Chrome mediu contraste de 5,71:1 em repouso e com foco e de 7,56:1 em hover nos botões Salvar pacote e Abrir pacote. O teste `test/editor-package-browser.test.js` cobriu seleção com o teclado, formatação nas duas superfícies, download, importação e conferência do modelo e dos registros CSV. O script offline passou a associar o evento ao ID do botão canônico. A regressão de navegador e os 26 testes focais de GUI, ícones, expressões e integração passaram. A edição da grade por teclado e os aceites nos aparelhos continuam pendentes.

O controle automático rejeitou a consulta de `local_result` do job `6b8610fc-2ea6-43ae-9c69-6e6d34997295` por considerá-la repetida. Sem resultado e recibo, permanecem indeterminados a causa do FAILED, o estágio da falha e a comparação com o estado Git do provedor. A avaliação Q8S segue pendente. A verificação acima corresponde ao trabalho do Supervisor.

A reprodução local da linha 590 partiu de um pacote válido com `integrity.observacao = "revisado"`. A leitura manteve o campo e uma nova chamada a `createPackage` o descartou. A unidade seguinte cobre a preservação desse metadado e o recálculo dos hashes contratuais. A verificação dos bytes e do BOM segue separada, conforme [o parecer do pacote](../FT-033/pacote-590-594.md).

O job `b357f164-0e16-48c6-af45-f4e1a3931448` parou na admissão com `NEEDS_SUPERVISOR`. O provedor indicou uma trava de escritas estagnadas neste chat e pediu o vínculo de recuperação com a última escrita indicada, um alvo e uma validação obrigatória. Nenhuma ação do Worker iniciou. O resultado não contém a seção ESTADO GIT DETERMINÍSTICO. Na conferência local, a fonte conservava o SHA-256 do despacho e a regressão prévia ainda falhava só pela perda de `observacao`. Revisão Q8S registrada com recibo, nota 4/10 pelo diagnóstico acionável e pela entrega parcial.

O Supervisor corrigiu a cópia de metadados em `createPackage`. O teste da linha 590 verificou a preservação de `integrity.observacao`, o recálculo independente dos hashes do modelo e do CSV após edição e a conservação do documento de origem. Passaram os 11 testes de integração do TODO e dos ícones. No Chrome, a regressão também editou o nome na grade offline, avançou com Tab para o telefone, conferiu os dados no pacote exportado e reabriu o arquivo na GUI Node. A próxima unidade verifica o hash e a leitura dos bytes efetivamente armazenados, inclusive U+FEFF inicial pertencente ao conteúdo. O ciclo subsequente de reencapsulamento deve conferir a normalização nas fronteiras de entrada.

O provedor encerrou o job `c065ca7f-2ab8-427b-88fb-5a51a8b89258` com `NEEDS_SUPERVISOR` antes do início do Worker. A trava de escritas estagnadas repetiu os requisitos já fornecidos de recuperação, alvo e validação, sem identificar a condição insatisfeita. O resultado não trouxe seção ESTADO GIT DETERMINÍSTICO. Na revisão local, a fonte manteve o hash do despacho e a regressão conservou a divergência anterior. A revisão Q8S com recibo registrou 3/10. A unidade foi assumida pelo Supervisor.

A biblioteca passou a calcular SHA-256 sobre os bytes UTF-8 do texto armazenado. A importação conserva o U+FEFF pertencente ao conteúdo e rejeita sua remoção quando o hash é o original. Na GUI Node e no HTML offline, a regressão em Chrome abriu e reexportou o mesmo pacote, comparando integralmente modelos, CSV, nomes, metadados e hashes. A amostra inclui BOM externo seguido de U+FEFF, CRLF final, U+2028 e emoji. Outro percurso editou o modelo e a grade antes de salvar. Pacotes antigos cujo hash já divergia dos bytes armazenados falham na verificação de integridade.

`node --test` passou em 185/185, sem saltos ou cancelamentos. `npm run check` confirmou `VERIFY_CONSUMER_OK` para a governança consumida. A validação da distribuição ainda precisa dos pré-requisitos de ícones e atribuições, do build e da conferência do artefato. O diretório `dist` atual contém uma distribuição da governança, inclusive `agents-v0.4.0-beta.zip`. Preservá-la ao executar o build de produto, cujo script limpa o destino. Continuam pendentes as confirmações nos aparelhos e a autorização específica para a consulta de dependências ao registro.
