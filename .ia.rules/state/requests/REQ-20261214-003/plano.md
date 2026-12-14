# Prévia offline por postagem

Pedido do desenvolvedor em 14/12/2026. Fonte integral em pedido.txt, SHA-256 `005827fc488c13568ec00445d5645137d6667b6a5adc61aa758a175101a0c3b9`.

A FT-040 corrige a implementação do contrato de prévia já vigente no RCF (RN022, RN039 e RN051). A GUI produz um grupo com balões de texto e mídia a partir das postagens. O bundle injeta todo o texto em um único painel. Reutilizar a apresentação canônica e as regras de segmentação, manter substituições da linha selecionada e verificar o resultado no navegador e no HTML da release 0.4.5-beta.

## Resultado verificado

O commit 54cb2e9 compartilha a segmentação das postagens, as regras de legenda e o desenho dos balões entre a GUI e o bundle. Testes de regressão verificaram texto formatado e literal, mídia, legenda, áudio, troca de aba e estado vazio. A suíte Windows passou em 202/202 testes.

A [release v0.4.5-beta](https://github.com/jcempro/WhatSend/releases/tag/v0.4.5-beta) foi publicada no [workflow 49345222855](https://github.com/jcempro/WhatSend/actions/runs/49345222855). Os quatro arquivos foram baixados e conferidos pelos SHA-256 remotos. O HTML avulso, a cópia no ZIP e o download da GUI por HTTP 200 são idênticos (680866 bytes, SHA-256 `ca5f0435fdb43d42c8236c33edf93696cf35b981d68e589343c7997def5edacf`). O teste de navegador contra o HTML publicado e a GUI do ZIP passou em 1024 e 375 px. Com a rede desligada, o Chrome exibiu quatro balões na captura do exemplo.
