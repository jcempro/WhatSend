# Issue #8 · Editor e base de clientes

Pedido do desenvolvedor em 14/12/2026: normatizar e implementar a issue #8 conclusivamente, publicar com incremento de patch e encerrar após verificar a entrega. Fonte: https://github.com/jcempro/WhatSend/issues/8.

## FT-038 · Contrato

Equalizar RN022, RN039, RN040, RN047 e RN049. As duas referências mostram os grupos de formatação, emoji/anexo/postagem, variável/saudação, pacote e a seção Base de clientes. Sem decisões recusadas registradas. Norma antecede implementação.

## FT-039 · Código e aceite

Projetar as três barras nos dois editores. Identificar a origem do CSV e proteger a seleção com autorização transitória por abertura. Aceitar pacote só com modelo quando CSV e hash correspondente estiverem ambos ausentes; rejeitar manifestação parcial ou divergente. Manter seleção externa, grade, exportação e campanhas compatíveis. Versionar o nome de download do HTML validado da instalação. Conferir DOM, arquivos, troca e reabertura em Chrome e publicar a próxima release incremental.

## Integridade da fonte

- capitura1.png — 691ce18731724785ea5fcaeed1c67348ae7387d35c76ba0204203e46f62d92bb
- capitura2.png — eb4fd38aa64396a64db2d61a1e405f43d66a13a5a3970de258456dce5229a06c
- issue-8.json — 94245633a9256a4e0789cdf8ffab085cf77dab150c03dbbf29bb988fe7a2ed9f

## Aceite técnico

O RCF registra seis contratos da FT-039 validados no mapa de 263 regras. O commit 1f7b7d6 implementa a issue. Os 202 testes no Windows passaram com o áudio de teste. No Chrome, a GUI Node e o HTML aberto diretamente leram pacotes com e sem CSV e exportaram a base efetivamente escolhida. A reabertura bloqueou novamente a seleção e a restauração offline conservou a base ativa com a permissão desmarcada. O teste conferiu a ordem dos grupos e o nome e o conteúdo do download. Destino de release: v0.4.4-beta.

## Publicação e fechamento

A [v0.4.4-beta](https://github.com/jcempro/WhatSend/releases/tag/v0.4.4-beta) foi publicada pelo [workflow 49339397152](https://github.com/jcempro/WhatSend/actions/runs/49339397152). A primeira tentativa parou antes do upload por faltar o cabeçalho obrigatório de correções nas notas. A tag aponta para 806021f e as branches convergiram no commit de release 339956d. Os quatro assets baixados conferiram com os respectivos SHA-256. A rota da GUI extraída do ZIP respondeu HTTP 200 com o nome `WhatSender-Editor-0.4.4-beta.html`. Os 667.971 bytes coincidem com o asset HTML independente, SHA-256 `35a67995ee9d48979151462bd78fe94271002c5155da191a15eede14826a46d1`. O teste de intercâmbio e interface passou novamente em Chrome com o HTML publicado e o módulo GUI do ZIP.

O LocalWorker executou o teste focal de pacote sem base, com 1 aprovação e código zero. O supervisor conferiu a saída e os controles negativos e registrou Q8S 10 para a execução determinística. Naquele instante dev estava um commit à frente de origin/dev. O publicador sincronizou as branches posteriormente.

O GitHub [registrou as evidências](https://github.com/jcempro/WhatSend/issues/8#issuecomment-7706743935) e confirmou CLOSED/COMPLETED com o rótulo agents:fixed.
