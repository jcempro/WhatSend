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

## Evidências de 14 de dezembro

A suíte de base passou em 193/193 no host com Chrome e loopback. Na versão corrigida, 199/199 testes passaram, incluindo a versão .opus do exemplo real. O check oficial com fixtures e a auditoria npm passaram. O ensaio em uma sessão autorizada retornou duas mensagens com mídia, uma do tipo ptt e uma do tipo image, ambas com ACK 2. Foram processados um destinatário, zero pulos e zero erros. Autorização, perfis, áudio e destino de teste permanecem locais. A publicação fica vinculada à FT-035 e ao corpo da issue preservado em issue-6.json.

O operador confirmou no destinatário que o áudio toca como mensagem de voz e a imagem abre. Este aceite corresponde aos dois arquivos enviados no ensaio da FT-032.

## Ensaio de atualização no Windows

A publicação v0.4.1-beta (workflow 49317635045) produziu quatro assets íntegros. O arquivo HTML tem 660.679 bytes e corresponde ao HTML do ZIP e ao manifesto. O atualizador da v0.4.0-beta selecionou e aplicou o pacote correto em instalação isolada, mas a validação final com Node em Program Files usou shell e provocou reversão. A FT-035 incorpora a correção no lançador e um teste com diretório contendo espaços e JavaScript inválido. Repetir a atualização completa, incluindo a retomada sem alteração e a preservação da lista local. A correção requer a próxima versão de patch, v0.4.2-beta.

## Resultado das releases

A [v0.4.1-beta](https://github.com/jcempro/WhatSend/releases/tag/v0.4.1-beta) e a [v0.4.2-beta](https://github.com/jcempro/WhatSend/releases/tag/v0.4.2-beta) foram publicadas com incremento de patch. O [workflow da versão final](https://github.com/jcempro/WhatSend/actions/runs/49318949588) validou o build, o pacote executável e os quatro assets. A tag aponta para `98226d9`; o commit de release `e0f672c` convergiu em dev e main. A auditoria local e a do runtime atualizado retornaram zero vulnerabilidades. O lint aprovou 21 scripts. O projeto JavaScript não fornece tsconfig para o comando genérico de TypeScript.

A suíte Windows passou em 200/200 com o OGG do pedido. No Linux foram 199 aprovações e um teste omitido pelo ambiente. O verificador do RCF conferiu 263 sentenças. A atualização pelo lançador da instalação anterior, usando o procedimento de recuperação do guia, preservou a lista de teste e a versão final retornou sem alteração na segunda execução. A GUI instalada serviu os mesmos 660.679 bytes do asset HTML por HTTP 200. SHA-256 do HTML `a6c7ab076fe4d5acc770a00a4b8c5c22be85d6a94684c2bbc170f93a385f4261`. SHA-256 do ZIP do produto `b299d39e6e016bc81dca7891911590748c44c3d7554a0fb788f65d97a76e1031`.

| Issue | Escopo verificado |
| --- | --- |
| #1 | Formatos, edição Node/offline, alternância e ordem de mídia testados. O operador confirmou as duas mídias no destinatário. |
| #2 | As cadeias e correções estão no registro da FT-032. A auditoria do checkout e do runtime da release final retornou zero ocorrências. |
| #3 | OGG/Opus, imagem, confirmação e ordem testados. Mensagens ptt e image entregues, com reprodução e abertura confirmadas pelo destinatário. |
| #4 | Pré-validação inválida libera nova tentativa. Consulta de número sem resposta não envia; histórico sem resposta segue com aviso. Interrupção testada em ambos os modos. |
| #5 | CRUD e persistência de sessões verificados na suíte, incluindo rejeição durante campanha ativa. |
| #6 | Download vizinho a Desligar exercitado no Chrome, HTML igual nas três origens (GitHub, ZIP e GUI instalada), upgrade e repetição conferidos. |

O LocalWorker aceitou o diagnóstico somente leitura sob o job `ddbacbd6-88a0-4a42-a80d-13f0ac559141`. Durante a publicação o provedor continuava indicando fila sem execução; os resultados de envio e de release acima vêm dos ensaios diretos.

## Adendo do desenvolvedor — issue #7 e encerramento

O desenvolvedor incluiu a issue #7, pediu análise, norma, implementação e fechamento das issues e informou falhas em mais de uma operação de interface após o ensaio de mídia. A fonte está em issue-7.json, com a captura original referenciada no corpo. SHA-256 da captura: 8a7712321ad9d14264f01e2912b3217677b941b7576979f9c7f6d72aa4d48abc.

A FT-036 equaliza RN039/RN052 no RCF e a FT-037 implementa o contrato. A FT-032 recebe a correção da reavaliação de ocupação das issues #4/#5. Na imagem os campos da primeira faixa são filtros de coluna e os registros abaixo estão vazios. Preservar a filtragem, distinguir a entrada de dados e os filtros e manter o erro de dado obrigatório. Exercitar Tab, Shift+Tab, todas as inserções da barra projetada, parâmetros do editor e o ciclo de CSV, pacote e persistência. Revalidar a liberação após término externo de uma campanha, a gestão de sessões na GUI e a integração antes de publicar a próxima versão e fechar as issues comprovadas.


## Validação da correção da issue #7

O commit 335ebef corrige a grade, as 11 ações, a restauração de dados e a interoperabilidade de anexos. O parser aceita também arquivos salvos pelo HTML anterior. O navegador testou a criação de linha com Tab, o retorno com Shift+Tab, a edição e exclusão da linha, a recarga da grade e a exportação de um OGG cujos bytes foram conferidos pelo executor. Na GUI Node, a suíte exerceu a liberação após falha externa e os botões de criar, renomear e excluir sessões em uma instalação de teste. O cliente de transporte foi simulado para esse ensaio de sessões. A suíte local passou em 201/201 e o lint aprovou 21 scripts. As issues #2, #3 e #6 foram encerradas com evidências da v0.4.2-beta. A publicação v0.4.3-beta entrega as correções complementares das issues #1, #4, #5 e #7.


## Distribuição conferida e encerramentos

A [v0.4.3-beta](https://github.com/jcempro/WhatSend/releases/tag/v0.4.3-beta) foi publicada pelo [workflow 49323236610](https://github.com/jcempro/WhatSend/actions/runs/49323236610). A tag aponta para 6490fb7 e o commit de release é 6403914. Os quatro hashes dos downloads coincidiram com os valores oficiais. O HTML tem 664.721 bytes e SHA-256 f75ecc6c4780bab72a4b3429f32ff2b3baff875bc7630f3d6e1ea90a4cdaa03e. Conferimos os mesmos bytes no ZIP e na instalação de teste após atualizar de 0.4.2-beta pelo lançador do Windows. O CSV de teste foi preservado e a auditoria npm de produção retornou zero vulnerabilidades.

O teste de intercâmbio em Chrome passou sobre o HTML distribuído e a GUI da instalação atualizada. O commit 626939d ajusta a sondagem do teste para aguardar que o Chrome termine de escrever o JSON antes de conferir a integridade. As sete issues foram consultadas no GitHub após o fechamento e todas constavam como CLOSED/COMPLETED, com comentário de evidência e rótulo agents:fixed.

O aceite humano registrado cobre a abertura da imagem e a reprodução da voz no aparelho. A verificação da interface após o último relato foi realizada no Chrome em instalação de teste. As FTs conservam a distinção entre validação técnica e aceite pessoal.


O diagnóstico exploratório do LocalWorker terminou sem conclusão após repetir leituras. No novo job 793682b1-e8a3-4eb9-a771-5a3d6334d617, o LocalWorker executou o teste focal de anexos legados e retornou 1/1 aprovado, código zero. O supervisor conferiu o recibo. Além do teste de intercâmbio, os dois testes de campanha, recuperação e gestão de sessões passaram usando os módulos da instalação efetivamente atualizada. A CI do commit de entrega 4af132a também passou.
