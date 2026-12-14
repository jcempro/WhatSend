# FT-033 — Recuperação do mapa do RCF

Base normativa v0.1.20. A migração oficial conciliou o TODO da raiz e o estado de FTs. O documento de autorização é `../../requests/FT-033/request.md`. A FT-032 depende da aprovação do verificador global.

## Primeiro lote

A origem dos destinatários em clientes.csv (linha 27) deriva de PATHS.csv e loadCsv em main.js no commit d50ce02. A resolução de listas sem extensão (29) foi introduzida por resolveListCsvPath em e59907b. As codificações e a inferência de delimitador e aspas (44 e 46) derivam de decodeTextBuffer e dos candidatos de formato em src/data.js com cobertura em test/rcf.test.js no commit a5ac07a. Cada um foi comparado à implementação em dev, e os marcadores foram compostos por prepare/finalize em mapas limitados ao lote.

Os 14 vínculos anteriores e as 7 pendências da FT-032 permanecem íntegros. O verificador agora alcança a linha 31. Linhas e contagens abaixo são a fotografia após este lote.

| Regra | Faltantes | Linhas do RCF |
| --- | ---: | --- |
| RN001 | 3 | 31, 40, 42 |
| RN002 | 6 | 50, 52, 54, 56, 58, 60 |
| RN003 | 5 | 64, 68, 70, 72, 74 |
| RN004 | 1 | 84 |
| RN005 | 1 | 92 |
| RN006 | 5 | 96, 98, 100, 102, 104 |
| RN007 | 5 | 108, 110, 112, 114, 116 |
| RN009 | 2 | 128, 130 |
| RN010 | 6 | 134, 136, 138, 140, 142, 144 |
| RN011 | 3 | 148, 155, 163 |
| RN012 | 1 | 167 |
| RN013 | 2 | 171, 173 |
| RN014 | 1 | 177 |
| RN015 | 3 | 188, 190, 192 |
| RN016 | 3 | 196, 198, 200 |
| RN017 | 1 | 204 |
| RN018 | 1 | 208 |
| RN019 | 3 | 222, 224, 226 |
| RN020 | 4 | 230, 236, 243, 245 |
| RN021 | 3 | 249, 251, 253 |
| RN022 | 24 | 257, 259, 261, 263, 265, 267, 269, 271, 273, 275, 277, 281, 282, 283, 284, 285, 286, 287, 298, 300, 302, 304, 306, 308 |
| RN023 | 6 | 312, 314, 316, 318, 320, 322 |
| RN024 | 4 | 326, 328, 330, 332 |
| RN025 | 2 | 336, 340 |
| RN026 | 2 | 344, 346 |
| RN027 | 15 | 350, 352, 354, 356, 358, 360, 362, 364, 366, 368, 370, 372, 374, 376, 378 |
| RN028 | 5 | 382, 384, 386, 388, 390 |
| RN029 | 3 | 394, 396, 398 |
| RN030 | 15 | 402, 404, 410, 412, 414, 416, 418, 420, 422, 424, 426, 428, 430, 432, 434 |
| RN031 | 5 | 440, 446, 454, 456, 458 |
| RN032 | 7 | 462, 464, 466, 468, 470, 472, 480 |
| RN033 | 6 | 490, 498, 500, 502, 504, 506 |
| RN034 | 5 | 510, 512, 514, 516, 518 |
| RN035 | 3 | 522, 524, 533 |
| RN036 | 4 | 537, 539, 541, 543 |
| RN037 | 2 | 547, 549 |
| RN038 | 3 | 553, 555, 557 |
| RN039 | 6 | 561, 563, 565, 567, 569, 571 |
| RN040 | 4 | 575, 590, 592, 594 |
| RN041 | 4 | 598, 600, 602, 604 |
| RN042 | 2 | 610, 612 |
| RN043 | 2 | 616, 618 |
| RN044 | 11 | 622, 624, 626, 628, 630, 632, 634, 636, 638, 640, 642 |
| RN045 | 8 | 646, 648, 650, 652, 655, 658, 660, 662 |
| RN046 | 8 | 666, 668, 680, 682, 684, 686, 688, 690 |
| RN047 | 4 | 694, 696, 698, 700 |
| RN048 | 5 | 704, 706, 708, 710, 712 |
| RN049 | 7 | 716, 718, 720, 722, 724, 726, 728 |
| RN050 | 3 | 732, 734, 736 |
| RNF005 | 1 | 802 |
| RNF006 | 1 | 806 |
| RNF007 | 2 | 810, 812 |

Total pendente: 238.

## Segundo lote

As linhas 31, 40 e 42 completam a RN001. Os diffs históricos e os controles de comportamento estão em `verificacao-filtros.md`. Na RN002, as linhas 50, 52, 54 e 56 receberam vínculos materiais. Em `d50ce02`, `main.js` define `PATHS.template` e carrega `texto.md` por padrão. Em `3f204ff`, o nome opcional passa por `resolveModelTemplatePath` para resolver `modelos/NOME.md`. Em `3a684b8`, a GUI seleciona o arquivo ou o conteúdo editado para o payload daquela execução e o servidor usa o modelo temporário. Em `314ef82`, o parser recorta os segmentos pelo índice de cada anexo e o envio usa o texto do segmento na posição original.

Saldo após este lote: 231 sentenças históricas. Os próximos itens da RN002 são a normalização de quebras de linha e a decodificação de entidades HTML, nas linhas 58 e 60.

## Terceiro lote

O job `288c6eec-d1ab-4460-b0fc-ba57c32de5b5` gravou o relatório de normalização. Após 13 min 08 s e 12 ações, terminou em `WORKER_INCOMPLETE`. O provedor rejeitou duas chamadas de comando e duas tentativas de commit reservado ao supervisor. O estado Git da entrega mostrava o relatório como arquivo novo, sem commit do worker. Revisão Q8S registrada em 5/10, revisão 1. O supervisor corrigiu as afirmações sobre CR isolado e a entidade decimal na coluna CSV em `verificacao-normalizacao.md`.

| Linhas | Commit | Evidência material |
| --- | --- | --- |
| 58 e 60 | `a752b91` e `844ba6b`, respectivamente | Leitura do modelo com quebras mistas, renderização com recuo e decodificação antes da interpretação dos anexos. Detalhes no relatório de normalização. |
| 64 | `d50ce02` | A substituição em `main.js` consulta a chave capturada em cada marcador nos dados do registro. |
| 68 e 72 | `3f204ff` | O envio chama `applyTemplate` por cliente. O mapa de chaves normalizadas resolve a capitalização das colunas. A hora local determina a saudação e sua posição determina a inicial. |
| 70 | `32e3b4a` | O avaliador de expressões recebe as colunas do registro e o teste do próprio commit calcula `(valor+taxa)*2` na renderização. |
| 74 | `a752b91` | Inspeção sintática no template, confirmação da GUI e pergunta da CLI com normalização da resposta e recusa por padrão. |
| 84 | `ead5db3` | `formatNameForMessage` seleciona as duas primeiras palavras e capitaliza cada parte do nome composto com hífen. |

Os nove testes focais de nome, variáveis, saudação, cálculo, sintaxe, quebras e entidades passaram. A validação global agora aponta `RCF.md:92`. Restam 223 sentenças históricas. O arquivo `fontes-texto-anexos.txt` reúne requisitos e trechos numerados dos commits candidatos para a próxima unidade.

## Quarto lote

O job `d131cb25-1f69-4d84-8b5e-563d3ea7ac54` terminou em `NEEDS_SUPERVISOR` na admissão. O provedor informou estagnação de escritas e zero ações iniciadas. O recibo não trouxe seção de estado Git nem duração de execução. Na conferência local, o relatório esperado estava ausente, o HEAD era `23180c5` e as fontes do lote estavam preservadas. Q8S da entrega registrado em 0/10, revisão 1.

O supervisor conferiu a pré-validação, o caminho temporário e a reutilização do download; sete testes focais e o controle de texto passaram. Os cinco vínculos incorporados estão em `verificacao-texto-anexos.md`. Restam 218 sentenças históricas. A próxima unidade usa a rota determinística disponível para inventariar a origem textual de todas as pendências por commit e arquivos alterados. Cada vínculo material continuará a exigir o confronto com código e comportamento.

## Inventário e quinto lote

O localWorker executou os dois comandos do job `b52c010e-8fa9-4982-a825-b6b2adc1b8c9` e entregou `origens-0019d8fe7348.md` como arquivo novo, sem commit. O Git local concordou com o estado determinístico do recibo. O supervisor confrontou as 218 lacunas com os textos e números de linha nos objetos históricos e conferiu as 39 listas de caminhos alterados. Q8S do inventário determinístico registrado em 10/10, revisão 1.

A atualização oficial publicou seis arquivos gerenciados na v0.1.21 em `b232acb` de `origin/dev`. O commit local de conciliação foi `40187ba`; a verificação posterior confirmou a versão. Na preparação do próximo repasse de escrita, a consulta à instalação não retornou resumo de memória operacional.

| Linha | Commit | Evidência de implementação |
| --- | --- | --- |
| 104 | `991807e` | O parser separa o rodapé terminal antes de interpretar expressões, postagens e variantes. Valida ID, campos, tipo, extensão e Base64. A pré-validação compara referências com definições. |
| 108 | `c0a1273` | `buildSendPlan` associa o texto adjacente à mídia nas extremidades. O envio repassa a legenda em `options.caption`. |
| 110 e 112 | `314ef82` | O laço de envio aguarda cada peça na ordem do modelo. O MIME de imagem segue como mídia e o PDF/ZIP como documento. |
| 114 | `68f9fe6` | Fixa `audio/ogg` no envio de voz. A inspeção de contêiner e codecs, a exclusão de legenda e as opções de voz já estavam no diff de `fd40b5e`. |
| 116 | `8729bb2` | Acrescenta espera pelo contexto do WhatsApp e identificação de frame destacado e comunicação não iniciada. `095fb49` introduziu a leitura local em memória, a criação de mídia por tentativa e o fallback para áudio comum. |
| 284 | `991807e` | A GUI usa seletor nativo e capacidades de mídia do backend; verifica tamanho e tipo, lê Data URI com FileReader, insere a referência na seleção e acrescenta a definição ao rodapé. |

Passaram 13 testes focais do pipeline de mídia e um de renderização da GUI para anexos incorporados. Saldo após o lote: 211 lacunas. A seleção numerada `fontes-validacao-reenvio.txt` reúne as fontes históricas para confrontar as próximas oito linhas.

## Sexto lote

O job `083eb51a-c160-42b3-ae64-73b2fb833828` gravou um parecer de oito itens e validou a presença das linhas do RCF. O estado Git do recibo mostrou o arquivo novo e zero commits do worker; a conferência local coincidiu. Os dois commits estavam corretos, seis citações tinham números de linha incorretos e a prova da gravação apontava para o leitor de registros. Q8S registrado em 5/10, revisão 1. O parecer revisado identifica os pontos verificados nos objetos Git. Cinco testes de campanha e cinco controles dos limites de 10% e 48 horas passaram.

Além dos oito vínculos do parecer, o supervisor verificou nove requisitos contíguos.

| Linhas | Commit | Evidência |
| --- | --- | --- |
| 148 e 163 | `02a27f5` | O parser aceita os aliases de reenvio. A opção ignora a consulta de duplicidade; a validação do telefone e o retorno de getNumberId continuam no caminho obrigatório do envio. |
| 155 e 167 | `c0a1273` | A CLI reúne os três aliases de limpeza e reinicializa o CSV. Ao retomar uma campanha, processCampaign recarrega registros persistidos e modelos em cache e consulta getSendDecision antes de enviar. A evidência de retomada abrange os envios já registrados. |
| 171, 177 e 188 | `d50ce02` | O catch por destinatário registra o erro e permite a próxima iteração. Após o envio, sleep recebe randomDelay com limites configuráveis e padrões 8000 e 20000 ms. LocalAuth usa o diretório .wwebjs_auth do projeto. |
| 173 | `095fb49` | O manipulador de erro de src/campaign.js incorpora o nome, quando presente, ao detalhe e mantém o telefone no campo próprio do log. |
| 190 | `ab27d15` | getWhatsAppClientId lê e valida WA_CLIENT_ID; createWhatsAppClient fornece seu resultado no clientId de LocalAuth. |

Passaram também os três testes focais de limpeza, identificação de sessão e nome no log. O verificador global chega à linha 192. Saldo: 194 lacunas. Para o próximo parecer, `fontes-sessoes-check.txt` identifica os trechos históricos por código, commit, caminho e intervalo. `conferir-parecer.cjs` verifica a ordem e a presença das seis linhas e rejeita referências inexistentes. O supervisor conserva a revisão semântica. A consulta de memória operacional de escrita não retornou resumo.

## Sétimo lote

O job `5b291dc7-c03f-44c9-8247-7f88c99fe2f9` gravou o parecer de seis cláusulas e executou a verificação formal. O Git do recibo e a conferência local mostraram o parecer novo, sem commit do worker. Q8S da entrega em 6/10, revisão 1. A revisão corrigiu a referência de linha da CLI, distinguiu exclusão de troca e complementou a evidência do CRUD.

| Linhas | Evidência histórica e situação verificada |
| --- | --- |
| 192 | Em `3c42b26`, a remoção da sessão ativa requer encerramento confirmado antes de chamar removeSession. Na troca sem beforeSpawn, um retorno negativo de destroyWhatsAppClient permite prosseguir ao spawn. O mesmo ramo permanece em dev. O mapa registra pendência de código da FT-032, sem assinatura material integral. |
| 198, 200, 236, 243 | `c72c789` introduz o aviso de uso consentido, as fixtures versionadas, o passo da CI e as opções de CLI exclusivas do modo de checagem. A guarda está em src/cli.js:201–203 daquele commit. A linha 236 recebeu a origem histórica. O atual check:test encaminha para check e agent:verify, enquanto a CI continua chamando check:test. A validação integrada precisa verificar a execução das fixtures pelo comando público. |
| 332 | `3c42b26` permite escolher pela GUI a sessão a remover e diferencia ativa e inativa. A árvore histórica contém os quatro endpoints da GUI. Em src/sessions.js, removeSession tolera ausência de pasta de autenticação e listSessions oferece default quando a lista fica vazia. As origens anteriores são `f4d10fc` para sessões nomeadas e `ecde7ac` para remoção. Os testes com arquivos temporários cobrem a última sessão e a sessão ainda sem autenticação; não houve autenticação ao vivo. |
| 222, 226 | Em `ead5db3`, createStatusReporter mantém os contadores, detecta TTY e redesenha a linha. Em `888408f`, eventos de envio, retentativa, espera e fallback são produzidos por operação e entregues ao status do terminal e ao callback de progresso da GUI. |
| 249, 251, 253 | `3739362` seleciona candidatos instalados por plataforma e mantém os overrides manuais. `b9d90ef` acrescenta ao Chromium as opções contra throttling em segundo plano. `ab27d15` introduz as três configurações de conexão a um navegador existente por depuração remota. |
| 265, 267, 269 | `b9d90ef` implementa a confirmação de desligamento, o aviso de lentidão no fluxo da campanha e a confirmação contextual quando o CSV foi escolhido manualmente ou há múltiplas sessões. O diálogo identifica sessão, modelo, base de clientes e filtro. |

Dez testes focais passaram. Este lote acrescentou 13 vínculos históricos e uma pendência de código. Das 242 lacunas iniciais, 61 têm compromisso material identificado, 1 aguarda código e 180 seguem sem mapa. A consulta à memória de escrita para o novo lote retornou sem resumo.

## Oitavo lote

O job `fe24a9e2-685c-451e-abdb-89bc76ace1cc` leu a seleção e entregou seis linhas com referências formais válidas. O Git local coincidiu com o recibo: o parecer era novo, sem commit do worker. O supervisor registrou Q8S 5/10, revisão 1. Corrigiu no parecer o alcance da conclusão de privacidade, os nomes de arquivos de log, as referências de linha e a divergência entre a CLI histórica e os aliases npm atuais.

| Linhas | Evidência incorporada |
| --- | --- |
| 204, 245 | `d50ce02`, leitura do CSV e do modelo por funções que abrem os arquivos para leitura, gravação dos resultados nos logs e pré-validação antes da criação do cliente. A GUI introduzida em `7512e74` valida o envio depois de inicializar a interface de autenticação. |
| 208, 224 | `c0a1273`, registros de enviados, erros, pulos e avisos, cache de mensagens e motivos explícitos para desconsiderar um destinatário. |
| 230 | `314ef82`, verificação dos anexos locais integrada ao check já existente. Naquela revisão, o script npm chama a CLI de produto. A divergência em dev alcança tanto check quanto check:test. |
| 257, 259, 308 | `7512e74`, GUI servida por HTTP em loopback, chamadas da página às rotas locais de validação e execução, parâmetros convertidos para o fluxo da campanha e arquivos enviados pela GUI materializados em diretório próprio. A linha 259 trata da interface local; a privacidade de todo o sistema permanece em exame na linha 196. |
| 261, 271 | `58bd55e`, GUI disponível antes da inicialização do cliente, acompanhamento da autenticação e guarda de prontidão antes do envio. A abertura tenta nova aba do navegador controlado e registra o uso do navegador padrão quando necessário. |
| 263, 275 | `6964a24` registra eventos de conclusão, erro e pulo na barra fixa, com classe de visibilidade e transição. `7e3d314` tenta portas seguintes ao receber EADDRINUSE e registra a porta obtida em server.address(). |
| 273, 287 | `3a684b8`, leitura assíncrona do modelo, separação em guias, análise de mídia e escolha entre o arquivo original e o texto editado. O campo da pasta e sua validação já estavam no diff de `8edc1c6`. |

A linha 196 continua sem assinatura. O código examinado busca mídia a partir da URL renderizada e segue redirecionamentos. Essa constatação não demonstra se um destino fora das exceções do RCF recebe dados do cliente. A verificação pendente deve determinar quais campos podem alcançar quais destinos antes de atribuir um commit causal. Nenhum dado de cliente foi usado nessa revisão.

Dez testes focais passaram. O lote acrescentou 14 vínculos. Das 242 lacunas iniciais, 75 têm vínculo histórico, 1 aguarda código e 166 continuam sem mapa. A seleção `fontes-editor-persistencia.txt` informa os intervalos de código efetivamente alterados contra o pai para distinguir implementação de teste posterior. A consulta de memória operacional de escrita veio sem resumo.

## Nono lote

O job `dbe09408-4fdf-41a2-b436-3162f659f695` entregou um parecer novo de seis linhas. O estado Git determinístico e a conferência local mostraram o parecer sem commit em dev, 15 commits à frente de origin/dev. A revisão Q8S registrada foi 5/10, revisão 1. A conferência dos diffs contra os respectivos pais corrigiu a atribuição da implementação a um commit posterior de testes e completou a prova da lista de recursos da linha 277.

| Linhas do RCF | Evidência incorporada |
| --- | --- |
| 277, 282, 283 | `af6a7bd` completou o conjunto do editor com modelos nomeados e autosalvamento. A prova dos demais itens está no parecer do editor. |
| 281, 285, 286 | `7fa99a2` alterou a edição com composição de texto, a gestão das guias e a rolagem da prévia. A separação e reunião das variantes já existiam em `3a684b8`. |
| 312, 314, 316 | `7512e74` introduziu os inicializadores, a verificação de Node/npm e a instalação das dependências. |
| 318, 320, 322 | `f4d10fc` verificou a disponibilidade do navegador antes de instalar. `37cb38c` controlou o download implícito e `b9d90ef` separou a GUI do terminal dos inicializadores. |
| 326, 328, 330 | `3c95095` acrescentou a seleção de sessão na GUI. `f4d10fc` implementou a seleção na CLI, a resolução por nome ou telefone e o isolamento de registros por sessão. |
| 336, 340, 344, 346 | `f4d10fc` introduziu o separador de variantes, a alternância na campanha, a formatação numérica e as funções de expressão. |

Doze testes focais passaram. Uma verificação isolada do armazenamento do editor com limite de dois modelos confirmou o nome reservado, a exclusão do autosalvamento da contagem, a preservação dos dados ao tentar ultrapassar o limite, a ordem das guias após a leitura e a rejeição de esquema inválido.

Foram adicionados 19 vínculos. Das 242 lacunas iniciais, 94 têm vínculo histórico, 1 aguarda código na linha 192 e 147 seguem sem mapa. A próxima unidade examina exclusivamente a linha 196 com trechos identificados do histórico e da implementação atual em `fontes-privacidade-196.txt`.

## Revisão da linha 196

O job `15898cec-7906-42dc-8c73-886741f28fbb` leu as fontes e gravou o parecer bruto em `parecer-privacidade-196.md`. O quarto passo falhou de forma determinística na conferência de formato. O texto trazia seções e parágrafos, enquanto o verificador exigia quatro campos em uma linha. O recibo registrou WORKER_INCOMPLETE aos 484,654 segundos. A árvore local coincidiu com o estado Git do recibo: dev estava 16 commits à frente de origin/dev, o parecer era novo e o lock, .trunk e .vscode já tinham mudanças locais. A revisão Q8S 4/10 foi registrada na revisão 1.

O supervisor preservou o parecer bruto. A versão revista em `revisao-privacidade-196.md` distingue snapshots históricos, corrige o alcance da interpolação e retira da decisão a exigência de hash de conteúdo, ausente da linha 196. No código atual, normalizeMediaSource limpa espaços e delimitadores. A pré-validação em src/media.js aplica a resolução de arquivo aos anexos locais e deixa as URLs para a etapa de leitura da mídia. A requisição usa o destino extraído após a interpolação. Isso fundamenta uma pendência de código da FT-032 para restringir os destinos externos que recebem dados de cliente às exceções declaradas. O exame não usou dados de clientes nem tráfego externo.

O saldo das 242 lacunas passa a 94 vínculos históricos, 2 pendências de implementação e 146 sentenças sem mapa. Para as linhas 298 e 300, o lote seguinte parte de uma seleção menor e de duas linhas de parecer já estruturadas para edição. A validação de formato continua obrigatória.

## Revisão das linhas 298 a 304

O job `f85defab-ec72-41a8-82c7-a02e1a81da9d` deixou a primeira linha editada em `parecer-icones-offline.md` e a segunda no estado inicial. O quinto passo terminou em WORKER_INCOMPLETE aos 277,215 segundos. O validador esperava identificadores separados por espaços e recebeu intervalo e vírgula. Três tentativas com caminhos absolutos foram recusadas. A edição relativa foi preservada. O recibo e a árvore local concordaram sobre a modificação do parecer, dev 17 commits à frente de origin/dev e o estado herdado do lock, .trunk e .vscode. Revisão Q8S 3/10, revisão 1.

O parecer revisto está em `revisao-icones-offline.md`. Três testes de registro, catálogo e renderização do bundle passaram. As 42 chaves da seleção coincidiram com os usos observados. O verificador de geração literal acusou divergência no checkout Windows. A comparação independente com a saída do gerador demonstrou igualdade byte a byte no blob Git e igualdade na cópia de trabalho após normalizar CRLF. A linha 298 recebeu o commit de implementação `35b8c91`. A linha 300 permanece pendente pela posição do botão e pela comunicação do resultado no cliente.

Na linha 302, `66b9c7d` introduziu initializeHints e o painel details recolhido. A rotina deixa sem hint os elementos sem data-hint, title ou aria-label. O HTML renderizado atual confirma essa condição em filter e runButton, também sem ancestral com hint. O despachante visual de src/gui-hints.js procura um ancestral com data-hint. A cobertura de todos os controles fica pendente.

Na linha 304, `66b9c7d` introduziu os três escopos da GUI, a persistência JSON e o carregamento inicial em main.js. O teste existente de escopos passou. Um controle isolado com a mesma sessão fictícia confirmou que parseExecutionOptions aceita --sessao, mas applyStartupEnvSettings só carregou o valor salvo com --session. A correção pertence à FT-032.

Saldo das 242 lacunas iniciais: 95 com implementação histórica identificada, 5 com pendência de código e 142 sem mapa. O lote seguinte trata apenas da linha 306. O worker recebe uma seleção própria e registra a análise em prosa com caminhos relativos, sem transcrever listas de identificadores.

## Painel de atualização, scripts e CI

O job `ea5dd849-3ad7-42cb-ac2b-ebc1e49da545` terminou em WORKER_INCOMPLETE após 1.500,340 segundos. No passo 29, quatro ações seguidas repetiram evidência sem produzir o parecer. O último evento de compactação reduziu o contexto de 17.789 para 14.243 tokens numa janela de 24.576. A telemetria registrou 27 threads, 10.302.586.880 bytes de RAM disponíveis e 3.279 MiB de GPU livres. O Git determinístico e a conferência física coincidiram: dev 18 commits à frente de origin/dev, mudanças herdadas no lock, .trunk e .vscode, nenhum parecer nem commit do job. Q8S 0/10, revisão 1, pela ausência de entrega aproveitável. A seleção de 474 linhas ficou preservada no commit 4973cde.

Na linha 306, o painel oferece quatro rádios, confirmação explícita e ícones distintos (`35b8c91`). A consulta de versões em `695236f` separa componentes, limita tentativas e admite cancelamento e cache. Três testes locais de versão, cache e falha por componente passaram com transporte substituído. Quando ambas as consultas falharam no controle adicional, os componentes ficaram em falha_temporaria, mas o resumo declarou atualizada. O runtime de hints colocado em `9e65e0f` escolhe a posição conforme o espaço livre. Em prova com a função atual, o mesmo controle de cabeçalho recebeu o hint abaixo a 8 px do topo e acima a 56 px. O RCF pede abertura abaixo do cabeçalho. A linha 306 ficou com pendência de código.

| Linhas | Commit e comprovação |
| --- | --- |
| 350 | `f4d10fc` adicionou atualizar.bat, atualizar.cmd e atualizar.sh à raiz. |
| 364, 378 | `3d7fe0b` substituiu git pull por obtenção via HTTP, extração e cópia pelo backend. Depois da cópia, executa npm install e verifica o navegador. Os inicializadores atuais encaminham a ação ao backend. |
| 366, 368 | `eaba1f6` acrescentou preferência pelo ZIP distribuível da Release Latest. `53b53d5` resolveu o SHA a partir do tag ou de target_commitish completo e passou a consultar a branch main em ausência de release válida. Seis testes locais cobriram seleção de origem e metadados, incluindo SHA completo, fallback e comparação de versões. |
| 382, 384 | `45fd9b9` introduziu o workflow de CI para push e pull request com limite de cinco minutos. O único job da CI atual mantém esse limite. |
| 388 | `eaba1f6` introduziu workflow_dispatch com versão, canal e confirmação explícita, usando os inputs da interface web. |

Na revisão posterior do atualizador, confrontar a ordem entre a gravação dos metadados e a verificação do navegador (linha 374), os efeitos locais antes de detectar versão idêntica (linha 372) e a preservação das listas e modelos locais (linha 376). Permanecem sem assinatura. Este exame não executou atualização, instalação, publicação nem download.

Saldo: 103 vínculos históricos, 6 pendências de código e 133 sentenças sem mapa. O novo recorte da linha 352 tem 75 linhas, 2.249 bytes em LF e uma única questão sobre a CLI. A evidência e o campo de resposta ficam no mesmo arquivo para dispensar a recuperação repetida do contexto. A consulta de memória do modo de escrita veio sem resumo.

## Retorno da CLI, instância local e distribuição

O job `ed9d153e-91e8-4abf-9c8d-e7c80ece74bf` substituiu o parágrafo solicitado. O recibo e o Git local confirmaram o commit isolado `68d931a` e dev 20 commits à frente de origin/dev. O despacho tinha commit_policy=supervisor. O commit já existia ao receber o resultado e foi preservado. O lock, .trunk e .vscode continuaram fora dele. A Q8S 7/10, revisão 1, considera a distinção correta de stdout e stderr e a generalização sobre a tentativa de restauração. O supervisor corrigiu no parecer os limites observados. Na CLI real, --help terminou com 0 e o pedido de software sem confirmação terminou com 1, erro em stderr e stdout vazio.

| Linhas | Implementação histórica e conferência |
| --- | --- |
| 352 | `1538079` centralizou as quatro ações e a confirmação no backend. `3b45c36` acrescentou a emissão de estado por fase e recuperação na CLI e a leitura da mesma informação pela GUI. A GUI submete a ação escolhida, valida a confirmação e acompanha as saídas do processo. O teste focal de seleção por rádio e confirmação passou. |
| 372 | `53b53d5` comparava a versão e retornava antes de criar diretórios, baixar ou instalar. Na versão atual, uma prova com metadados substituídos, sem rede e sem processos externos, chegou a sem_alteracao e dispensou o reinício, mas criou .runtime/updates com estado e snapshot. O vínculo registra a origem histórica. Continua pendente conciliar a gravação exigida pela linha 354 com a preservação dos arquivos locais exigida pela linha 372. |
| 394, 396, 398 | `f30254a` ligou a preparação e o registro da instância à abertura da GUI em src/app.js. Em src/runtime.js, a raiz e a sessão determinam o registro temporário. O PID, a identidade, a sessão e a assinatura dos scripts governam a reutilização ou a tentativa de encerramento antes da substituição. O teste de registro, assinatura, porta e remoção do registro passou com temporários isolados. O exame dos ramos de encerramento foi estático. |
| 404, 410, 412, 414, 418 | `eaba1f6` introduziu argumentos, coleta interativa e metadados de release, escrita de whatsend-version.json antes de empacotar o diretório, nome do ZIP por canal e publicação dos dois assets pelo workflow. A conferência local cobriu os quatro canais, tag divergente e SHA oficial incompleto. O teste focal de consistência de tag, ZIP e versionId passou. |

Quatro testes focais passaram, incluindo a comparação de versões instaladas. Não houve download de atualização, instalação nem publicação. Saldo: 113 vínculos históricos, 6 pendências de código e 123 sentenças sem mapa. A próxima unidade usa um único arquivo curto e restringe a edição ao parágrafo sobre consulta posterior pela CLI na linha 354.

## Consulta ao resultado, cópias de atualização e distribuição

O job `8c2c99b5-7afd-411b-9495-60c766512c18` substituiu apenas o parágrafo solicitado em consulta-cli-354.md. O Git confirmou o estado determinístico do recibo: dev 21 commits à frente de origin/dev, parecer modificado, nenhum commit do worker e alterações anteriores no lock, .trunk e .vscode. Q8S 8/10 registrada na revisão 1. O parecer foi precisado para distinguir o leitor em disco da consulta pela CLI. Na entrada real do atualizador, --help terminou com 0 e --status foi rejeitado com 1. A GUI usa readUpdateState ao criar seu estado e registra o resultado, o erro e a recuperação.

| Linha | Lacuna de implementação verificada |
| --- | --- |
| 354 | A persistência usa arquivo temporário e rename. O teste isolado confirmou o bloqueio de saída do terminal falhou, mas a função transitionUpdateState aceitou a regressão intermediária de validando para preparando. A CLI do atualizador também carece de consulta posterior. |
| 356 | snapshotUpdate copiou uma lista CSV e um modelo de subdiretórios sintéticos para a cópia de software. O mesmo teste confirmou a exclusão de clientes.csv e texto.md da raiz. A lista de exclusão sozinha não cobre os dados de todos os locais de entrada do produto. |
| 370 | Em um diretório inicialmente sem metadados de versão, writeInstalledVersion recebeu a origem e o nome do asset e gravou o identificador, mas deixou de registrar o canal e o nome do artefato. O build distribuível tem um gerador de metadados próprio. |
| 374 | isSameInstalledVersion aceitou um documento contendo apenas versionId. No caminho de aplicação, writeInstalledVersion ocorre antes da validação do navegador. Em 53b53d5 essa escrita vinha depois. |
| 376 | A lista de proteção por entrada de raiz não contém modelos e listas. Na cópia entre diretórios sintéticos pelo mecanismo copyTree, um modelo de mesmo nome foi sobrescrito pelo arquivo do pacote. |

As cinco pendências ficam identificadas no mapa pela frente de diagnóstico FT-033. O registro preserva o escopo de implementação autorizado da FT-032. Os testes usaram diretórios temporários do repositório, sem executar atualização, instalar dependências ou acessar dados de cliente.

| Linhas | Evidência do vínculo histórico |
| --- | --- |
| 420, 422, 430, 432, 434 | `7c279bc` adicionou Terser somente para arquivos JS, a separação e recomposição do cabeçalho legal, a exclusão na raiz, a criação dos três diretórios operacionais vazios e as verificações de build e de cópia temporária com npm ci e fixtures. |
| 426 | `66b9c7d` adicionou a geração do manifesto e do lockfile de runtime, a seleção de scripts e as verificações da distribuição. |
| 446, 454, 456, 458 | `7fd4f4f` adicionou a estrutura e validação do Markdown de release, geração por intervalo de commits, filtragem de mensagens triviais e exigência de commit exclusivo, com validação local e em CI e instruções de correção para cada plataforma. |

Cinco testes focais passaram. O build distribuível e a publicação não foram executados. Saldo das 242 lacunas iniciais: 123 vínculos históricos, 11 pendências de código e 108 sentenças sem mapa. O próximo recorte aborda o que a validação da instalação comprova na linha 358.

## Instalação e retomada do atualizador

Na linha 358, o [parecer revisado](validacao-instalacao-358.md) registra o teste com dependência ausente e a falha ao invocar o Node em caminho com espaços no Windows. O commit do parecer original foi preservado. A evidência exige manter a linha pendente.

Na linha 360, duas chamadas a `prepareUpdateRestart` receberam o mesmo estado terminal persistido em um diretório de teste. Geraram tokens distintos, embora a contagem persistida permanecesse em uma tentativa. `completeUpdateRestart` só aceitou o segundo token. A GUI passa porta, sessão, token e PID do processo pai ao auxiliar. O evento `spawn` confirma a criação do processo. A proteção contra preparo duplicado precisa consultar o estado vigente. O ensaio exercitou o protocolo em disco sem reiniciar a GUI nem simular várias abas.

Saldo das 242 lacunas iniciais após esse recorte: 123 vínculos históricos, 13 pendências de código e 106 sentenças sem mapa. A linha 362 é a próxima unidade, com exame separado do resultado da atualização e do erro de reinício.

## Falha secundária do reinício, CI e postagens

O LocalWorker leu a tabela da linha 362 em 370 s de execução total. Uma leitura, um comando e duas edições foram rejeitados após essa leitura inicial. O validador exigiu o caminho literal do arquivo no texto proposto para edição. O Git confirmou a ausência de alterações do job. Q8S 2/10 registrada. O supervisor concluiu o [parecer sobre a falha de reinício](falha-retomada-362.md) após testar a persistência em diretório isolado. A linha 362 permanece pendente por falta de orientação de recuperação nos caminhos examinados.

| Linhas | Evidência material |
| --- | --- |
| 386 | Em `7c279bc`, a CI já rodava testes e fixtures pela CLI de produto. O diff acrescentou a geração, a validação e o upload de `dist/`. Na versão atual, a CI ainda chama `check:test`, mas esse alias chega a `agent:verify`. O vínculo histórico não comprova que as fixtures rodam na CI atual. |
| 462, 464, 466, 468, 472, 480 | `bea79ef` vinculou a sequência por chat às promessas de envio, às retentativas e aos atrasos configuráveis de texto e mídia. O diff inclui a fila, a propagação da falha definitiva e testes de ordenação. O escopo da fila foi conferido no caminho `sendRenderedTemplate`. |
| 490, 498, 500, 504 | `bb753c7` introduziu a divisão por `$postagem$`, inline e em linha separada, o descarte de segmentos vazios e a seleção de modelos antes da divisão. O caminho atual usa essa divisão para compor o cursor de envio. |

Sete testes com cliente simulado passaram. As linhas 470 e 502 seguem abertas. É preciso distinguir o fluxo sequencial da alternância autorizada pela RN046 antes de atribuir os vínculos que tratam do avanço ao próximo telefone.

Saldo das 242 lacunas originais: 134 vínculos históricos, 14 pendências de código e 94 sentenças sem mapa. A próxima unidade examina o tratamento da tag já existente na publicação prevista pela linha 390.

## Publicação, reprodutibilidade e treze vínculos históricos

O LocalWorker editou o [parecer da linha 390](publicacao-390.md), validou a formatação e não fez commit. O texto original contava 111 palavras e atribuía ao workflow duas consultas Git ausentes. Identificou corretamente a necessidade de comprovar o SHA. A revisão registrou Q8S 4/10 e corrigiu o parecer com base na ajuda local do GitHub CLI, no workflow completo e no preflight da CLI auxiliar. A conferência da tag no caminho manual ficou pendente.

Na linha 402, duas chamadas ao construtor real `scripts/build-dist.js`, em uma cópia temporária sem dados operacionais, usaram a mesma entrada, versão `1.0.0`, canal `stable` e SHA sintético fixo. A segunda removeu um arquivo sentinela criado entre as execuções. As duas saídas tiveram 74 arquivos com os mesmos nomes. Apenas os bytes do manifesto `whatsend-version.json` e do ZIP diferiram. Os SHA-256 dos ZIPs foram `8ba35506eb0872d2fee0b10ae9f82b6208bc3f4b32c329dc905166db848a46bd` e `1b193d5e3b1c9561bfd26e9a8a275f541cd2a7b36add19b764f9e61d11b479c2`. Um controle independente com o gerador de metadados isolou a diferença em `generatedAt`: fixar o instante tornou os dois manifestos idênticos. Esse controle não comparou ZIPs com instante fixo. A linha 402 fica pendente de reprodutibilidade. Não houve instalação, publicação, teste de inicialização nem execução dos prechecks npm nesse ensaio.

| Linhas | Evidência histórica e verificação |
| --- | --- |
| 470 e 502 | No fluxo sequencial, a campanha aguarda o envio completo antes do registro em CSV. `bea79ef` tornou a confirmação por item e a falha definitiva parte do envio que a campanha aguarda. `41258ba` acrescentou testes específicos de avanço e falha parcial. `bb753c7` integrou as postagens divididas à mesma sequência. A alternância da RN046 é uma opção distinta na entrada da campanha. |
| 506 e 522 | `66b9c7d` implementou a normalização individual das postagens e as restrições de configuração no JSON central usado por `src/config.js`. |
| 547, 553 e 557 | `944121e` acrescentou o aviso visível de desenvolvimento nos painéis de licença da GUI e do bundle, o contrato comum de cabeçalhos e a resolução dos aliases telefônicos no mapa de campos. O teste cobre CSV, leitura em disco e equivalência dos aliases na renderização. |
| 706, 708 e 710 | `3ea50c4` introduziu a permutação de uma cópia dos modelos uma vez por campanha, compartilhada pelos fluxos sequencial e alternado. Com a opção desabilitada ou menos de dois modelos, o caminho retorna antes do sorteio. Os testes conferem a entrada intacta e a reutilização da ordem na execução alternada. |
| 716, 722 e 724 | `35b8c91` introduziu o registro por provedor e aliases explícitos, os dois ícones específicos do cabeçalho e o grupo de quatro rádios separado da confirmação. Os testes conferiram o catálogo, as projeções dos controles e a exclusão dos controles executores no HTML offline. |

Dezoito testes focais passaram. Saldo das 242 lacunas originais: 147 vínculos históricos, 16 pendências de código e 79 sentenças sem mapa. O próximo recorte examina a seleção dos arquivos de distribuição na linha 416.

## Estrutura da distribuição, expressões e alternância

O job da linha 416 leu e editou o parecer. A validação final `git diff --check` retornou 2 por espaços no fim das linhas 14 e 15. O diff permaneceu no checkout sem commit do Worker. O supervisor reproduziu a falha, preservou os dados corretos da amostra e corrigiu a atribuição de uma garantia inexistente a `validateStructure`. Q8S 5/10 registrada. O [parecer revisado](estrutura-dist-416.md) identifica uma ferramenta de desenvolvimento entregue no pacote.

| Linhas | Vínculos históricos recuperados |
| --- | --- |
| 428 e 561 | `66b9c7d` incorporou os ícones usados e gerou o manifesto e o lockfile de runtime. Na distribuição examinada, as bibliotecas de extração de ícones e a biblioteca da grade estão ausentes das dependências de runtime. `944121e` acrescentou o gerador do HTML offline com recursos incorporados e teste de integridade e autonomia. |
| 650, 666 e 668 | `5bb236b` introduziu a avaliação de `emconversa` a partir do contexto capturado, o planejador cooperativo opcional e os sete defaults da alternância. Foram conferidos os caminhos de envio sequencial e alternado, o cálculo do limiar e os valores do JSON central. |
| 732 e 734 | `2d9aea6` implementou as duas rotas na GUI local. `34c56a6` vinculou o inventário versionado, os avisos integrais no distribuível e suas validações. Os testes compararam o inventário gerado, as licenças dos recursos incorporados e os avisos. |

| Linhas | Pendências confirmadas no produto |
| --- | --- |
| 416 e 440 | O pacote de runtime inclui o instalador de hooks. O build preserva as notas de release, mas o auxiliar real `copyTree` usado na atualização substituiu o conteúdo de `dist/release-notes.md` em uma cópia sintética. |
| 648, 655 e 658 | O contexto congela datas como texto ISO e o avaliador as converte de volta por `Date.parse`. As três funções lógicas exigiram dois argumentos e rejeitaram as chamadas com um ou três. Uma multiplicação de números finitos gerou `Infinity` sem erro no avaliador. |
| 660 e 662 | A condição aninhada retornou `ok` quando avaliada diretamente. Ao renderizar a mesma expressão dentro de um modelo, `applyTemplate` devolveu parte do ramo literal em vez de `ok`, tanto com LF quanto com CRLF. Isso impede o aceite na entrada de modelos e da paridade entre entradas. |
| 680 e 682 | O planejador aceitou grupo unitário e limitou o turno solicitado de 101 a 100 itens. O cursor aceitou o marcador de pausa no meio de uma linha e gerou dois itens. A RN046 exige um mínimo de dois no grupo configurado, turnos positivos sem teto arbitrário e rejeição dessa posição do marcador. |
| 686 e 690 | Com intervalo de 100 ms, dois itens por turno e relógio simulado, o mesmo destinatário recebeu os dois itens no instante zero. O teste existente exercita o intervalo com um item por turno; esse caso adicional demonstrou a lacuna de comportamento e de cobertura. |

Quinze testes distintos passaram. O teste HTTP das duas rotas locais falhou no sandbox e passou em uma reexecução autorizada em loopback. Os controles adicionais usaram dados fictícios, sem envio externo nem aplicação de atualização. Saldo das 242 lacunas iniciais: 154 vínculos históricos, 27 pendências de código e 61 sentenças sem mapa. A linha 424 é a próxima unidade.

## Governança, interface e execução do editor offline

O job da linha 424 editou apenas o parecer, passou na validação de formato e não fez commit. Os dois commits que indicou estão corretos. Faltaram no parágrafo o resultado do controle e o limite da evidência. O supervisor registrou Q8S 6/10 e completou o [parecer sobre as exclusões](exclusoes-dist-424.md). A assinatura integral da linha 424 fica pendente pelo critério de seleção dos arquivos opcionais.

| Linhas | Evidência histórica |
| --- | --- |
| 510, 512, 514 e 518 | `695236f` migrou as frentes, etapas, verificações e pontos de retomada para a memória canônica. `cfb4656` incorporou a política de upstream e o atualizador que a lê; a adoção da v0.1.21 já consta em `b232acb`. `66b9c7d` formalizou a sincronização e alterou no mesmo lote o produto, a norma, o RCF, os guias e a memória. |
| 549 e 563 | `944121e` passou a incluir o aviso de desenvolvimento no painel de licença e criou o editor de modelo e CSV de uso local. O aviso foi visível nas duas superfícies nas três larguras examinadas. O teste do HTML e a sessão em arquivo local confirmam a separação da interface executora. As falhas funcionais do editor estão registradas abaixo. |
| 718 e 720 | `35b8c91` implementou a extração dos recursos selecionados, as atribuições por coleção, o traçado do Lucide, a representação SVG e o catálogo utilizado pelas superfícies. Os testes de ícones passaram e o README identifica as três origens. |
| 736 e 802 | `2d9aea6` consolidou a página de atribuições local. No Chrome, ela apresentou um título principal e não teve rolagem horizontal estrutural nas larguras 320, 768 e 1280 px. O teste das duas rotas e os avisos integrais já constam no lote anterior. `d50ce02` introduziu testes de regras de telefone, CSV e modelos com `node:test`; `eb311fe` restaurou a descoberta global pelo comando de produto. |

| Linhas | Pendências de código |
| --- | --- |
| 516 | O gerador canônico inclui no resumo a FT-031, classificada como negócio. O gerador filtra frentes concluídas, mas não filtra o escopo técnico. O README tem o link e a amostra de distribuição não contém o resumo. |
| 539 e 541 | A função real de título, extraída do HTML da GUI, mostrou `0% Preparando — WhatSend` para uma atualização ocupada sem campanha. Com estado `interrompido` e 37% de progresso, devolveu somente `WhatSend`. O controle de conclusão devolveu o título a 100% esperado. |
| 555 | A leitura de um CSV sintético com cabeçalhos citados removeu os espaços nas extremidades dos nomes; a lista usada para exportação já contém os nomes alterados. A validação dos aliases e de nomes duplicados tem cobertura separada. |
| 565, 567 e 571 | No mesmo navegador e com scripts da página desabilitados, o painel canônico e o offline mediram, respectivamente, 288/292 px em viewport de 320, 736/740 px em 768 e 1120/1180 px em 1280. Os testes de presença de markup/CSS e o build aceitam essas diferenças. A medição compara o layout inicial, sem demonstrar equivalência de todos os estados. |
| 569, 575, 598, 698 e 726 | O HTML distribuído abriu via `file://`, com scripts habilitados, perfil temporário e rede desabilitada. O adaptador parou ao vincular `savePackage`, ausente do painel projetado que usa `savePackageButton`. O navegador encontrou o listener de importação no input de pacote, mas nenhum listener direto no botão de salvar, no editor ou no botão de adicionar linha. Um clique real em salvar não produziu download; digitar uma saudação não atualizou o aviso. Os testes de biblioteca e de HTML gerado passaram. |
| 600 e 604 | O analisador detectou a saudação em texto simples após um trecho de código inline. Quando o mesmo trecho foi precedido por um emoji, deixou de detectar a saudação fora da área protegida. A ausência da ocorrência também elimina seu destaque e sua indicação textual. |

Passaram 26 testes distintos de integração do TODO, expressões, ícones e GUI. As falhas no navegador foram confirmadas separadamente. Nenhuma atualização, campanha ou publicação foi executada. Saldo das 242 lacunas iniciais: 164 vínculos históricos, 42 pendências de código e 36 sentenças sem mapa. A próxima unidade confronta a resolução dos quatro escopos de configuração com a validação dos valores combinados.

## Precedência e persistência da configuração

O Worker entregou os dois pareceres e passou na validação de formato. A revisão Q8S registrou 8/10. O parecer de persistência descreveu corretamente o ensaio, mas atribuiu sua aceitação a uma verificação do mínimo global ausente em `saveEnvSettings`. O [parecer revisado](configuracao-524-533.md) registra a causa e o controle adicional da CLI. As linhas 524 e 533 ficam pendentes de correção no produto. Das 242 lacunas iniciais, 164 têm vínculo histórico, 44 têm pendência de código e 34 seguem sem mapa.

## Título, avisos editoriais e configurações de campanha

O Worker gravou os dois pareceres. A etapa de validação terminou em `WORKER_INCOMPLETE` após 662,649 s. O comando de formato saiu com código 2 por espaços no fim de seis linhas. O supervisor registrou Q8S 5/10, preservou as observações e corrigiu as conclusões que excediam o ensaio. O [controle adicional com recarga no navegador](titulo-537-543.md) sustenta as pendências das linhas 537 e 543. A API foi simulada e a reconciliação com o servidor real continua em aberto.

| Linhas | Pendência comprovada |
| --- | --- |
| 602 | “Olá, Ana” gerou aviso que recomenda a variável de nome. “Olá, Equipe” e “Ana escreveu.” não geraram aviso. As duas interfaces oferecem seleção da ocorrência. Os manipuladores e a função de análise não registram a escolha de marcá-la como intencional para aquele conteúdo. |
| 688 e 704 | Dois processos novos carregaram configurações opostas para alternância e aleatorização, ambas falsas no global e verdadeiras na sessão `amostra`. A CLI identificou a mesma sessão com os dois aliases. `--session` resolveu ambas como verdadeiras e `--sessao` resolveu ambas como falsas. O alias afeta os controles efetivos além da chave numérica do ensaio anterior. |
| 728 | A verificação funcional do bundle em Chrome documentada nas linhas 569 e 575 impede o aceite integral da validação conjunta das barras, do editor e da distribuição. Os testes de ícones e de presença no HTML passaram. |

Saldo das 242 lacunas iniciais: 164 vínculos históricos, 50 pendências de código e 28 sentenças sem mapa. A próxima unidade compara os controles do pacote nas linhas 590, 592 e 594.

## Pacote interoperável e referências de marca

O job `c4b352f3-aa14-4874-8248-9d906f0573d0` leu o recorte. Quatro ações consecutivas foram rejeitadas, a última por usar caminho absoluto na edição. Após 339,679 s, o provedor encerrou a unidade com `WORKER_INCOMPLETE`. O arquivo permaneceu igual ao checkpoint `49c087c`, sem parecer ou commit do Worker. Q8S 1/10 registrada na revisão 1. Os ensaios originais foram preservados.

Os [pareceres de preservação e integridade](pacote-590-594.md) registram as pendências de código das linhas 590 e 592. A linha 594 foi separada em uma unidade com leitura de evidências e criação de um parecer próprio. A GUI passou pelos controles adicionais de confirmação de importação, edição e composição do pedido em Chrome com respostas simuladas.

Nas linhas 610 e 612, o cabeçalho e o manifesto da marca referenciam quatro PNGs ausentes da fonte e da distribuição isolada: `favicon-96x96.png`, `apple-touch-icon.png`, `web-app-manifest-192x192.png` e `web-app-manifest-512x512.png`. O verificador `validateStructure` aceitou essa árvore. O favicon SVG está presente. A completude dos recursos e a validação das referências ficam pendentes. Das 242 lacunas iniciais, 164 têm vínculo histórico, 54 têm pendência de código e 24 seguem sem mapa.

## Parecer do pacote e controles durante uma campanha

O Worker entregou o [parecer da linha 594](parecer-594.md) e passou no verificador do arquivo. O supervisor registrou Q8S 8/10 e precisou o alcance da falha offline. O Git confirmou o parecer novo e nenhum commit do Worker.

| Linhas | Evidência que impede o aceite integral |
| --- | --- |
| 594, 696 e 700 | A importação e a edição funcionaram na GUI. No bundle, o botão de salvar pacote ficou inoperante. A associação dos botões de formatação e inserção ocorre depois do ponto em que o script parou. Os testes de projeção da barra e do CSS passaram mesmo com a falha no navegador. |
| 618 | A CI usa cache npm. O verificador da distribuição instala com scripts desabilitados e valida entradas pelo modo de checagem. Esse percurso não confirma a inicialização de um cliente com o navegador resolvido nem exige cache novo e isolado. As dependências de desenvolvimento declaradas na raiz ficaram fora das dependências diretas de runtime da amostra de distribuição. Não se inferiu resultado de auditoria atual. |
| 622 e 624 | A persistência, a sequência regular de transições, o pedido de interrupção e a liberação do bloqueio em estado terminal passaram nos testes. A GUI calcula o título usando `state.status`, `state.progress` e um indicador próprio de invalidação. A divergência entre status e título após editar o filtro já foi observada no Chrome. A projeção a partir do mesmo registro de campanha permanece pendente. |
| 630, 632 e 642 | No Chrome, a GUI recebeu um estado conectado e depois perdeu a consulta periódica a `/api/status`. Exibiu a mensagem de falha, mas manteve “WhatsApp conectado”, o botão Executar habilitado e o formulário editável. Ao receber campanha em execução, bloqueou o formulário principal e mostrou Interromper. O botão de configurações, fora do formulário, abriu o painel e permitiu foco no controle de aleatorização habilitado. Foram usadas respostas interceptadas; não se iniciou campanha nem se gravou configuração. Os testes existentes de estado não cobriram essas falhas de interface. |
| 652 | A suíte de expressões confirmou as funções condicionais e numéricas nos casos básicos. O controle da linha 655 já demonstrou que as funções lógicas rejeitam chamadas com um ou três argumentos previstas na lista da linha 652. |
| 712 | Passaram os testes de permutação, controle pela CLI e reaproveitamento da ordem no fluxo alternado com cliente simulado. A paridade de configuração exigida continua pendente pelo ensaio da linha 704, que selecionou a mesma sessão pelos dois aliases e resolveu valores opostos de aleatorização. |
| 810 | A medida no Chrome com viewport de 320 px foi 350 px de largura da página principal da GUI. Há rolagem horizontal da página nessa largura. A medição não avalia a experiência de todos os perfis de usuário. |

Quatorze testes focais passaram. O saldo das 242 lacunas iniciais é de 164 vínculos históricos, 66 pendências de código e 12 sentenças sem mapa. A próxima unidade examina o alcance da [evidência de instalação](instalacao-616.md).

## Conclusão da rastreabilidade histórica

O Worker entregou o [parecer de instalação](parecer-616.md) sem commit. O supervisor registrou Q8S 6/10. O texto identificou a política versionada e os limites da CI, mas atribuiu à distribuição um arquivo omitido já na entrada da fixture. O controle da rotina de cópia preservou os bytes quando a configuração estava presente. A comprovação da matriz completa de comandos e sistemas continua pendente.

| Linhas | Evidência e decisão |
| --- | --- |
| 616, 640 e 806 | `944121e` introduziu a política de instalação e sua cópia. `5bb236b` introduziu exclusividade e o teste que recusa outra operação durante campanha ativa. A confirmação da linha 640 é condicional à criação futura de uma capacidade simultânea. `e86a7cc` separou campanha, modelos, mídia e aplicação em módulos, estabelecendo a extensão do fluxo. A linha 806 trata de extensibilidade, sem exigir um agendador já disponível. |
| 626 e 628 | A GUI verifica campanha antes de gerir sessões, enquanto a CLI chama renomeação e remoção sem essa verificação. A aquisição escreve o lock e depois publica o estado da campanha. A implementação pode tratar a ausência temporária do registro como lock removível. A suíte comprova a sequência comum de aquisição e reutilização. A exclusividade sob concorrência permanece pendente. |
| 634 e 636 | O botão que abre configurações dispara carregamento assíncrono sem guarda de reentrada. A adoção de processos pela GUI cobre o atualizador. O registro da campanha inicializa a coleção de filhos, mas não há vinculação correspondente entre o navegador do cliente e o ID dessa operação. Não se declarou ocorrência de processo órfão. |
| 638 | Há opções contra throttling, tentativa de trazer a página à frente e espera pela prontidão do cliente. A tentativa de foco devolve falso ao falhar, e o chamador ignora esse resultado. Permanecem sem comprovação a ativação inicial e o tratamento observável da restrição externa prevista na regra. |
| 646 e 684 | Duas linhas de CSV com representações distintas do mesmo telefone produziram o mesmo identificador de conversa. O adaptador de teste recebeu duas capturas de contexto e duas chamadas de mensagem no fluxo alternado. O preparador cria um cursor por linha elegível. A unicidade por conversa fica pendente. O teste não usou serviço externo. |
| 694 e 812 | Ao abrir as configurações pelo teclado no Chrome, o foco ficou no botão externo e o Tab seguinte chegou ao botão de desligar. No botão Salvar pacote, o contraste medido entre ícone e fundo foi 14,76:1 em repouso e 2,29:1 no hover. |

O commit `ec919f2` completa as 242 lacunas originais com 167 vínculos históricos e 75 pendências. O verificador oficial aprovou 263 entradas para 263 sentenças materiais, incluindo os 21 registros preexistentes. O verificador de governança aprovou o perfil consumidor com 174 arquivos e 53 nós. O aceite funcional das issues continua na FT-032.
