# Parecer revisado da FT-033 — validação e reenvio

As referências são linhas do objeto Git indicado, em `main.js`. O parecer do worker identificou os dois commits. A revisão do supervisor corrigiu a numeração e localizou a gravação do histórico.

| Linha do RCF | Commit e linhas de main.js | Comportamento comprovado |
| --- | --- | --- |
| 128 | `d50ce02`, 620–631 e 650 | Em `processCampaign`, o envio usa o identificador retornado por `client.getNumberId`. Um retorno vazio pula o registro antes do envio. |
| 130 | `d50ce02`, 599–612 e 622–631 | O laço registra `TELEFONE_INVALIDO` ou `NAO_REGISTRADO` em `paths.errors` e continua com o próximo cliente. |
| 134 | `c0a1273`, 260–262, 555–566 e 1333–1335 | A campanha carrega os registros de `logs/enviados.csv` e registra o modelo no cache `logs/mensagens.json`. |
| 136 | `c0a1273`, 1334–1335 e 1426–1434 | Após o envio, a campanha grava telefone, hash do modelo nativo e instante ISO em `paths.sent`. |
| 138 | `c0a1273`, 591, 631–642 e 1361–1382 | A decisão seleciona o mesmo telefone e bloqueia diferença estritamente inferior ao limite dentro da janela. |
| 140 | `c0a1273`, 636–652 | A diferença igual a 10% já permite novo envio quando nenhuma outra entrada recente bloqueia o mesmo telefone. |
| 142 | `c0a1273`, 585–589, 601–607 e 655–659 | A expiração exige idade estritamente superior à janela. Em 48 horas exatas, a mensagem idêntica continua bloqueada. |
| 144 | `c0a1273`, 271–275 e 585–589 | As variáveis de ambiente configuram os padrões de 10% e 48 horas usados na decisão. |

Cinco testes de campanha passaram. Cinco controles da função atual confirmaram as decisões com diferenças de 5%, 10% e 15%, além de mensagem idêntica em 48 horas exatas e em 48 horas mais um milissegundo.
