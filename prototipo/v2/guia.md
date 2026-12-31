# WhatSend · Protótipo 2

Abra a [demonstração](index.html). No topo, use **Servidor simulado** ou **Simulação** para alternar com **Editor offline**. A demonstração usa dados fictícios. Nenhuma edição deste protótipo transmite mensagens, acessa uma conta real ou atualiza o aplicativo instalado.

## Roteiro de avaliação

1. Abra **Contatos → Montar filtro**. Escolha destino, igualdade e Paraty. Confira os três nomes. Volte ao editor, alterne os modos e retorne ao servidor. O público continua com três de oito pessoas. O offline mostra a base completa.
2. Na mensagem, coloque o cursor no fim e abra **Condição**. Compare o embarque de Marina com a orientação de Lucas. Altere as respostas, insira e reabra pelo cursor dentro da fórmula. **Personalizar** também inclui dados do contato, funções e a opção de ceder a vez entre mensagens. Em **Cálculo**, experimente dividir por zero.
3. Na planilha, marque duas linhas, exclua e use **Desfazer lote** antes de outra edição. A seleção é para editar. **Selecionar visíveis** substitui a seleção pelas linhas que passam nos filtros da grade, incluindo as que exigem rolagem. Se houver linhas selecionadas fora do filtro atual, confira a quantidade na confirmação. O filtro de envio é independente.
4. Em **Colunas**, adicione `cidade, pedido, total` de uma vez. Experimente repetir um título. Renomeie pelo seletor, marque dois campos para excluir e teste cancelar. As alterações valem para a lista inteira. Nome e telefone ou fone são obrigatórios. Confira fórmulas e filtros ao renomear uma coluna. A ferramenta preserva o texto digitado.
5. Em **Configurações de envio → Como combinar as opções**, compare as sugestões abaixo. O ajuste da execução prevalece sobre o da sessão, que prevalece sobre o global. Um campo vazio herda o valor mostrado. Aplique os ajustes de cada escopo antes de mudar de escopo.
6. Abra **Revisar envio**. Verifique o filtro, a sessão e os detalhes de uma pessoa. Somente a confirmação inicia o processamento fictício. Experimente **Cenários de teste** nas configurações. Na perda de conexão, consulte a situação. Na falha parcial, consulte pendências e baixe o registro. Use uma sessão nova para evitar o bloqueio por repetição em testes sucessivos.
7. Aguarde **Salvo neste navegador**, recarregue e confira o rascunho. Para levar a edição a outro dispositivo, use **Salvar → Pacote WhatSend**. O pacote pode conter a lista completa, inclusive pessoas fora do filtro. Use dados fictícios.

## Combinações e efeitos

| Objetivo | Exemplo | Efeito prático |
| --- | --- | --- |
| Entregar instruções em sequência | Alternância desligada | A simulação termina a sequência de uma pessoa antes de passar à próxima. |
| Intercalar duas conversas | Alternância ligada, grupo 2, teto pelo menos 2, um item por turno | Marina recebe um item, depois Lucas. Com dois itens por turno podem sair dois seguidos. Ceder a vez abrevia o turno. |
| Espaçar itens na mesma conversa | Intervalo interno ligado e 3000 ms | O tempo na outra conversa conta para a pausa. O intervalo geral de 8 a 20 s tem função diferente. Os tempos no protótipo são reduzidos. |
| Evitar repetição | Histórico de 48 h e diferença mínima de 10% | Uma alteração de 8% pode ser pulada dentro da janela. Ignorar histórico pode repetir itens confirmados. |
| Limitar esperas em falhas | Três tentativas, espera inicial de 1200 ms e teto de 10000 ms | Permite duas repetições após a primeira falha. Uma única tentativa elimina essas esperas. Mídia e texto têm controles separados. |

## Implementação e limites

A [mesma montagem](montar.cts) produz a demonstração com seletor e os perfis fixos [offline](offline.html) e [executor simulado](executor.html). O arquivo offline baixado é a cópia exata da edição fixa, descompactada somente no download. Não carrega o escalonador, as sessões, o histórico nem a rotina de simulação. A identidade fica gravada no código. Mudanças de conexão, fase, sessão disponível, filtro, remetente e revisão substituem instantâneos congelados do estado. O contexto da campanha fica fora do pacote. Rascunhos são separados por edição e origem.

O executor ilustrativo usa o escalonador e o avaliador do produto. Autenticação, mídia, atualização, porta, entrega e reconciliação reais dependem do servidor definitivo. O histórico de testes é volátil. O salvamento automático usa IndexedDB em partes com agrupamento de 350 ms. As edições com nome usam armazenamento local separado, com limite de dez. A disponibilidade depende das permissões e da cota do navegador. Não feche a aba enquanto estiver salvando.

Web Awesome 3.16.0 fornece confirmação, seleção de coluna e aviso persistente. A distribuição inclui os componentes e seus recursos locais, sem CDN. A planilha mantém Tabulator. Os ícones vêm de Lucide, Font Awesome Free e Iconify. O símbolo de conferência antecede a simulação, o avião fica na confirmação e o disco identifica a cópia local.

## Verificação

Com as dependências do repositório disponíveis, execute `npm ci --prefix prototipo/v2`, `node prototipo/v2/montar.cts` e `node prototipo/v2/verificar.cts` na raiz. Use Node 22.21 ou compatível e Chrome no Windows. O perfil de teste é isolado em `prototipo/.local`. A [avaliação da primeira versão](../avaliacao.md) registra os motivos das alterações.

| Artefato | Bytes | Mediana local até o evento load |
| --- | ---: | ---: |
| Primeira versão | 791.723 | 124 ms |
| Protótipo 2 offline | 1.096.632 | 96 ms |
| Protótipo 2 demonstração | 1.531.093 | 92 ms |

Chrome local, três leituras após aquecimento por arquivo. A amostra é pequena e o evento load não mede prontidão da grade. O aumento de tamanho inclui componentes e, na demonstração, o editor compactado. A digitação de uma frase com o filtro de Paraty ativo acionou zero reavaliações de filtro. A revisão cria detalhes individuais sob demanda em páginas de 20. A validação percorre todos os contatos selecionados e modelos antes da simulação.

O roteiro cobre dois temas de 320 a 3840 px, toque e teclado, edição em lote, filtro, condições, cálculo, importações inválidas, gravação indisponível, interrupção e retomada simulada. Resta validar com pessoas iniciantes a distinção entre seleção de linhas e público de envio, a clareza das regras e a compreensão de cada confirmação.
