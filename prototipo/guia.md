# WhatSend · Protótipo 1

[Abra o arquivo local](index.html) no Chrome ou Edge com JavaScript habilitado. Ele contém tudo o que a demonstração precisa. Para compartilhar a demonstração, basta o HTML. O rascunho fica no navegador em que foi editado. Para transportar a edição, use **Salvar → Pacote WhatSend**. Use dados de exemplo, especialmente em dispositivos compartilhados.

## Roteiro de avaliação

1. Em **Campanha**, troque de contato pelas setas na prévia. A viagem de Marina para Paraty dá lugar à de Lucas para Ilhabela. No celular toque em **Prévia** na barra inferior.
2. Selecione uma palavra para formatar. Use **Variável** para inserir uma coluna. Em **Avançado → Funções**, escolha a média e confira o cálculo antes de inserir. As setas diagonais ampliam o editor ou a prévia. Escape restaura a divisão.
3. Em **Contatos**, altere uma célula e avance com Tab. Use **Montar filtro**, escolha a coluna destino e digite Paraty. A base de exemplo retorna três pessoas. Filtrar colunas na barra da planilha muda só a visualização.
4. Volte à campanha. Use **Configurações de envio** para conferir intervalos, alternância de contatos e histórico. A seção **Cenários de teste** permite provocar uma falha antes do primeiro envio, falha parcial ou perda de conexão.
5. Em **Revisar envio**, abra os detalhes por destinatário, confirme e observe **Atividade**. Experimente interromper e iniciar outra simulação. As confirmações indicam o resultado simulado do executor. Entrega e leitura ficam desconhecidas.
6. Alterne **Servidor simulado** (ou **Simulação**) para **Editor offline**. A mesma edição continua visível. Exporte o pacote, abra-o pela barra **Arquivos** e confira a planilha. O menu de três pontos também oferece uma cópia HTML restrita ao modo offline. Ela abre com dados de exemplo.
7. Use **Modelos** para escolher um exemplo, abrir Markdown ou recuperar uma edição nomeada. Em **Contatos**, o ícone de banco com X apaga a recuperação automática. Uma nova alteração cria outro rascunho. Edições nomeadas são removidas individualmente em **Modelos → Meus modelos salvos**.

## Escopo e rastreabilidade

FT-041 · 31/12/2026 · elaboração técnica por Codex · [pedido](../.ia.rules/state/requests/FT-041/request.md) · [contratos](../RCF.md) · revisão 9a0a7b9. Decisão humana pendente para toda a matriz. A revisão de produção e a homologação permanecem separadas.

| RCF | Onde verificar | Resultado esperado e limite |
| --- | --- | --- |
| RN001, RN008, RN038 | Contatos e filtro | Nome e telefone ou fone, aliases exclusivos, colunas extras, normalização de número e expressões. A lista inicial é fictícia. |
| RN002–005, RN025–026, RN033, RN041, RN045, RN047, RN051 | Mensagem, Modelos e prévia | Texto cru, variáveis, expressões, 60 emojis, abas, postagens, análise editorial, remetente condicional. A demonstração assume conversa anterior vazia. |
| RN006–007, RN017, RN032, RN052 | Clipe, prévia e atividade | Arquivos incorporados e legendas. Referências externas continuam texto, sem acesso ao disco por caminho ou download automático. As tentativas, o áudio e o recebimento externo não foram homologados. |
| RN009–014, RN018–020, RN036, RN044, RN046, RN048 | Revisão e atividade | Validação, bloqueio, histórico por sessão, ordem temporária, alternância, falha, progresso, cancelamento e registro local. Tempos abreviados. A consulta de número e a reconciliação são cenários simulados. |
| RN015–016, RN021–024, RN029, RN035 | Menu, sessões e ajustes | Escolha, autenticação fictícia, criação, remoção, renomeação, escopos e restrições. Há armazenamento local próprio. Não há credenciais nem comunicação com o WhatsApp. |
| RN027, RN037, RN042, RN049–050 | Menu, Licença, barra do editor | Atualizar, reverter, desligar, marca e créditos. O download gera a edição de demonstração. Atualizações e operações do SO são representadas. O inventário de distribuição continua no produto. |
| RN039–040 | Arquivos, Salvar, Contatos | Editor e planilha compartilhados, Markdown, CSV, pacote v1, integridade, seletor de base externa e reabertura local. A edição offline omite campanha e conexão. |
| RN028, RN030–031, RN034, RN043 | Fora da interface | CI, publicação, instalação e governança continuam nos mecanismos existentes. Nenhuma release foi gerada. |
| RNF001–007 | HTML, montagem e verificação | Navegador local, módulos reutilizados e layout responsivo. Escala de produção, demais sistemas, leitores de tela e usabilidade com o público aguardam validação. |

## Decisões da versão 1

A divisão entre edição e resultado, os campos de largura flexível e as ações por contexto usam como referências a calculadora e as paletas de **livra.me**. A oficina do **Lucro de Bordo** orientou a navegação compacta, o retorno explícito e os painéis móveis. A marca e os contratos vêm deste repositório. A ilustração em [baia.svg](baia.svg) é um exemplo local criado para a demonstração.

O HTML permite testar teclado, toque, importação, exportação e abertura direta. Figma permitiria revisão visual colaborativa, mas exigiria uma segunda demonstração executável para esses fluxos. O layout usa duas colunas e passa a uma coluna com navegação inferior até 48 rem. A grade e as barras podem rolar internamente. Verde identifica ações, azul indica mídia e violeta separa postagens. Texto, rótulos e foco complementam a cor. As transições respeitam redução de movimento.

O protótipo usa HTML nativo, CSS com propriedades personalizadas e um adaptador TypeScript compatível com o navegador. O diálogo nativo, painéis móveis inspirados em Material e controles de formulário dispensam instalar Web Awesome, Spectrum, Material, Tailwind UI, DaisyUI, Zag, Shoelace ou Fluent. O catálogo local usa Font Awesome, Lucide e Iconify. A montagem inclui somente os símbolos Lucide adicionais necessários. Tabulator já acompanha o editor do projeto. Sem serviço de ícones, CDN ou novo runtime. Referências de avaliação incluem [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [dicas acessíveis](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/) e [prototipação em código](https://www.gov.uk/service-manual/design/making-prototypes).

Não há necessidade de aplicativo nativo ou híbrido para avaliar os arquivos no navegador. A eventual adoção em produção exige avaliação de TSX, SCSS e empacotamento para o alvo offline. Preact com Vite permitiria componentes compilados. Um runtime de servidor como Next.js não é necessário para abrir um arquivo local. A demonstração usa o carregamento do documento e a inicialização real da grade.

## Validação reproduzível

Na raiz, com as dependências do repositório e Node 22.21, execute `node prototipo/montar.cts` e depois `node prototipo/verificar.cts`. O teste usa Chrome local e aceita `PUPPETEER_EXECUTABLE_PATH`. O diretório ignorado `.local` guarda o perfil de teste, a projeção canônica, downloads fictícios e capturas. A montagem usa o gerador do editor offline e verifica os pontos de adaptação. A saída de 791.723 bytes inclui os dois modos e a ilustração. O editor de base gerado localmente mede 682.395 bytes. A diferença de escopo impede inferir ganho de desempenho.

| Verificação em Chrome no Windows | Observação |
| --- | --- |
| 320×640, 390×844, 844×390, 768×1024, 1024×768, 1280×720, 1440×1000 e 3840×2160, claro e escuro | Sem rolagem horizontal da página no editor e em contatos. Indicador inicial corrigido. Alturas internas revistas após recortes de 3 a 7 px. |
| Contato, edição nomeada, nova aba, remoção, média, remetente e pacote | Troca de contato altera os valores. Reabertura local e integridade do pacote conferidas. A base incluída bloqueou o seletor externo. |
| Filtro, interrupção, erro de pré-validação e nova tentativa | Três contatos, interrupção sem falsa conclusão, erro recuperável e conclusão com três resultados simulados. |
| HTML baixado, toque em Prévia, grade, emoji, expansão e Escape | Editor offline abriu sem sessão. Tab na última célula criou linha e focou nome. Texto longo, marcação irresolvida e aviso de saudação exercitados. |
| Teste de regressão do escalonador | `node --test test/recipient-scheduler.test.js` passou em quatro casos. |

O protótipo não faz envio real. Não há verificação de conta, atualização, sincronização de sessões reais nem autoridade transacional entre processos. Reiniciar a página encerra a simulação em memória. Não foram validados navegadores de dispositivos físicos, leitores de tela, todos os formatos de mídia, volumes grandes ou toda a matriz de falhas do executor. A demonstração é para avaliação antes de alterar a UI de produção.
