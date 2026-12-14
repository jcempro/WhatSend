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
