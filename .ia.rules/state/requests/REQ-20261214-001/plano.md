# Solicitação REQ-20261214-001

Base `dev@3240765`. O desenvolvedor autorizou o LocalWorker, a implementação e normatização integradas das issues e do TODO, a correção do envio de anexos, commit e push por etapa e release com incremento de patch. O prompt original está em prompt.md. A captura mostra o primeiro de dois destinatários em validação. O exemplo de áudio tem 64.414 bytes, contêiner Ogg e cabeçalho Opus. Identificadores SHA-256 dos insumos locais:

- Captura: f5c929f10cde9243b7643c0289e6d057a3cddc10f06d63ee801a8c32bc44cce1
- Áudio: 466cdfa502ee32de5cebf14f9da019a7078bbc0d013b5246dfea48be9c5e40d0
- Prompt: b43319798c1aa1fd7dd104b34ef607655e13d492543c1c74de5f82afd1072bd1

## Plano integrado

A coleta paginada em jcempro/WhatSend retornou seis issues abertas, nenhuma fechada, nenhum PR e zero comentários. O histórico da FT-032 preserva as fontes das issues #1 a #5. A issue #6 acrescenta a publicação e a localização do download do HTML offline. A última release é v0.4.0-beta. A versão alvo é v0.4.1-beta.

1. FT-034 fixa no RCF a localização do controle e a identidade do HTML publicado. FT-035 implementa a issue #6 e a entrega da versão. Preservar o ZIP e metadados, provar a integridade do HTML e validar atualização e release.
2. Prosseguir na FT-032 para #1/#3/#4 com o OGG real e transporte controlado. Exercitar número e histórico pendentes nos dois modos. Distinguir consulta, envio e confirmação. Aceite em aparelho depende de conversa autorizada.
3. #2 já corrigida em 90b7ad1, auditoria repetida nesta solicitação com zero ocorrências. #5 e os dois itens de TODO (remetente e editor) já implementados, com aceites humanos anteriores pendentes. Reexecutar suíte integrada, check, build e validação do pacote.
4. Integrar o histórico remoto de main antes do fast-forward final. Publicar pelo workflow e confrontar assets remotos, hashes, metadados, tag e branches antes de declarar a release concluída.
