# WhatSend 4

## Avaliar sem enviar

Use Node 22.21 ou mais recente. Na raiz, execute `node prototipo/v4/servidor.cjs`. Acesse o [modo offline](http://127.0.0.1:4184/offline) e a [simulação local](http://127.0.0.1:4184/). Para usar sem servidor, abra `offline.html` diretamente. O exemplo tem oito contatos fictícios. Os registros do simulador ficam em `prototipo/.local/v4`, separados das contas do produto.

1. Em **Personalizar**, insira o nome. Abra **Avançado** para montar uma condição ou um cálculo. **Comparar** coloca até quatro textos lado a lado. **Conferir edição** procura problemas também fora da amostra.
2. Em **Contatos**, marque linhas para preencher em lote ou excluir. Confira quantas estão ocultas. O filtro da tabela muda a visualização. O público da campanha é definido à parte. Uma coluna renomeada pode exigir ajustes nas expressões.
3. Em **Salvar**, guarde uma edição com nome ou baixe o modelo, CSV ou pacote. A cópia local pertence ao modo e ao perfil do navegador. Para mudar de dispositivo ou versão, use o pacote. O editor abre pacotes v1 e arquivos Markdown e CSV. As edições da v3 continuam disponíveis na v3.
4. Antes de compartilhar o modelo, remova anexos sem uso. Marcar a inclusão de contatos confere e inclui a planilha inteira. O arquivo não leva a sessão nem o filtro.
5. No simulador, escolha **Revisar envio**. Compare o público com as estimativas após o histórico. Um sorteio pode alterar a estimativa. Para avaliar a retomada, simule uma falha depois do primeiro item, volte ao fluxo normal e confira os itens pendentes sem editar a sequência. A simulação não comprova entrega.

## Usar com o executor instalado

Na seção **Modelo de mensagem**, abra **Editor v4**. Exporte o pacote e use **Abrir pacote** no executor clássico. Confira sessão, filtro e anexos antes de autorizar o envio real. O ZIP inclui o editor clássico e o editor v4. O serviço de simulação fica apenas no repositório.

## Manutenção

`montar.cts` projeta o editor comum em três HTMLs com os recursos permitidos para cada modo. `editor/` concentra interface, armazenamento, grade e conferência. `executor/` contém os controles da simulação. `campanha.cjs` aplica o histórico por sessão e telefone e recupera confirmações gravadas antes do resumo. O escalonador e os limites de configuração vêm de `src/`.

Com as dependências da raiz instaladas, execute `npm ci --prefix prototipo/v4`, `node prototipo/v4/montar.cts`, `npm test`, `node prototipo/v4/verificar.cts --edicoes` e `node prototipo/v4/verificar.cts --escala`. Se necessário, defina `PUPPETEER_EXECUTABLE_PATH` para o Chrome local. O roteiro cobre larguras de 320 a 3840 px e listas até 5.000 linhas. Teclado virtual, leitores de tela e entrega real em aparelhos físicos precisam de avaliação própria.
