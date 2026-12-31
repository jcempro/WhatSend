# Avaliação do WhatSend · Protótipo 1

FT-041, adendo 01 · 31/12/2026 · revisão técnica da versão 9a0a7b9, sem mudança de produto. [Roteiro para testar](guia.md) · [HTML da demonstração](index.html). Evidências de inspeção do Chrome, código e testes locais com dados fictícios. A compreensão por iniciantes ainda precisa de teste com pessoas.

**Prioridade máxima** — Preservar o filtro ao alternar modos, distinguir erros de cálculo de dados ausentes e deixar claro quando o rascunho foi realmente salvo. A falha mais arriscada é revisar um público maior do que o escolhido.

## 1. Capacidade real, modo escolhido e custo

Em [interacao.ts](interacao.ts), `fixedOffline` identifica o HTML exportado. A variável mutável `offline` também pode vir de uma escolha na demonstração. Hoje `mode()` limpa o filtro e o remetente, mesmo que o usuário esteja só comparando as telas. Com a base inicial, filtrar Paraty seleciona 3 de 8. Limpar o filtro involuntariamente volta a incluir os 8. Além disso, `attachOffline()` troca a marca da edição no documento copiado. O código da simulação continua presente. O HTML da demonstração não se comunica com o executor.

### Decisão recomendada para RN022, RN035, RN039, RN044, RN047 e RN051

- Definir **edição imutável** na montagem do artefato, com três valores possíveis. O bundle recebe apenas o editor. O executor recebe editor e adaptador de servidor. A demonstração recebe editor e simulador. Somente a demonstração tem seletor de modo. O endereço, a disponibilidade da internet e o fragmento da URL não provam qual edição está em uso.
- Manter uma única fonte de estado com versões imutáveis e alterações por ações explícitas. Separar a identidade da edição das informações que mudam, como conexão, sessão, campanha e permissões. Um estado novo substitui o anterior. Os módulos leem apenas os campos de que precisam.
- Para cada comando, derivar visibilidade, disponibilidade e motivo do bloqueio. Reutilizar a mesma decisão no botão, no atalho e no manipulador. O servidor valida novamente qualquer efeito real e permanece a autoridade da campanha.
- Conservar filtro e remetente somente no contexto do simulador durante a troca. Nunca incluí-los nos pacotes ou na edição offline. Ao voltar, recalcular o público e exigir nova revisão se a base ou os modelos mudaram.

| Situação | Apresentação e ações |
| --- | --- |
| Bundle | Editar, conferir e exportar. Não inicializar sessão, histórico, atualização, monitoramento ou envio. Controles comuns dependentes do servidor explicam a indisponibilidade. |
| Demonstração | Permitir alternar o contexto, sempre identificar resultados simulados e impedir qualquer envio real. |
| Executor com conexão indeterminada | Identificar a perda da conexão, consultar o estado e bloquear alterações que afetariam uma campanha. Não assumir que o sistema virou bundle. |
| Executor ocioso e reconciliado | Editar e configurar. Só iniciar após sessão pronta, validação, público não vazio e confirmação. |
| Campanha ativa | Bloquear alterações, manter registro, progresso e interrupção. A confirmação terminal restaura o editor. |

### O que reduzir primeiro

1. **Filtro e grade.** O caminho de digitação chega a `decorate → summaries → matchRows`. Com filtro ativo, cada edição da mensagem pode reavaliar a lista inteira. Recalcular a seleção apenas quando mudarem a base ou o filtro. Analisar a expressão uma vez por alteração. Não recomputar sessão e intervalo no bundle.
2. **Revisão.** Hoje `review()` monta todas as mensagens de todos os modelos para todos os contatos antes da expansão dos detalhes. Mostrar totais primeiro e gerar detalhes sob demanda, por página. A validação de envio continua integral.
3. **Persistência.** O rascunho serializa também grade e anexos. Salvar somente partes alteradas, agrupar digitações próximas e confirmar gravação antes de mostrar “Salvo”. Tratar limite de armazenamento com opção imediata de exportação. Evitar copiar o HTML inteiro na abertura da edição offline.
4. **Distribuição.** Manter uma fonte comum e excluir na montagem as dependências exclusivas do executor. Uma classe CSS que oculta o controle não elimina o trabalho do módulo.

Teste exploratório no Node 22.21, Windows, 1.000 registros fictícios, uma rodada de aquecimento e cinco medidas com o avaliador do produto. Filtrar `destino=Paraty` levou 11,3–17,3 ms. Renderizar o texto curto com nome, destino e hora para toda a lista levou 32,9–42,7 ms. Uma única prévia levou 0,070–0,088 ms. Esses tempos excluem DOM, armazenamento e mídia. Medir novamente no navegador antes de atribuir ganho.

**Aceite** — Digitar uma frase não dispara nova filtragem da base. Abrir a revisão não cria detalhes para contatos ainda recolhidos. No bundle não há inicialização de serviços de campanha. No simulador, após ida e volta, o público de Paraty permanece com três pessoas.

## 2. Ícones e componentes

| Ação | Avaliação | Proposta |
| --- | --- | --- |
| Revisar envio | O avião de papel sugere transmissão imediata. | Lucide `ClipboardCheck` com “Revisar envio”. Reservar o avião à confirmação final. |
| Nova postagem | ¶ sugere um parágrafo dentro do mesmo balão. | Lucide `MessageSquarePlus` e dica “Criar outra mensagem na conversa”. Mostrar o segundo balão ao digitar. |
| Atividade | Barras sugerem métricas e gráficos. | Lucide `History` ou `ListChecks` para consultar eventos e resultados. |
| Salvo neste dispositivo | A nuvem sugere sincronização remota. | Lucide `HardDrive` e “Salvo neste navegador”. Separar salvamento de download. |
| Variável, condição e pausa | Símbolos de programação exigem conhecimento prévio. | Expor “Dados do contato”, “Condição” e “Ceder a vez” no painel guiado. Explicar que a pausa só alterna destinatários. |
| Negrito, itálico, anexo, prévia e contatos | Símbolos familiares e coerentes com o resultado. | Conservar, com nome acessível e ajuda por foco e toque. |
| Atualizar e baixar editor offline | Identidades específicas exigidas pelo RCF. | Manter os dois ícones Iconify de RN049. O menu atual não reproduz a posição ao lado de Desligar prevista em RN022. |

A grade já usa Tabulator e a barra já incorpora Font Awesome Free, Lucide e Iconify. Conferi a disponibilidade dos substitutos citados no pacote Lucide instalado. Na adoção, registrar os novos símbolos pelo catálogo multiprovedor, sem segundo catálogo permanente. Preservar os créditos de [Font Awesome Free](https://fontawesome.com/license/free).

**Web Awesome** — Recomendo testar os componentes gratuitos [Dialog](https://webawesome.com/docs/components/dialog/), [Select](https://webawesome.com/docs/components/select/) e [Callout](https://webawesome.com/docs/components/callout/) em confirmação de substituição, escolha de coluna e erro persistente. Comparar com o diálogo HTML já usado. Um ganho concreto seria substituir os prompts de coluna com campos que retêm a tentativa inválida, nomes existentes e ação de correção.

Usar [importações individuais](https://webawesome.com/docs) e verificar [licença e versão](https://github.com/shoelace-style/webawesome) antes de incorporar. Sem kit remoto, CDN, pacote completo ou ativos externos obrigatórios. Não foi instalada biblioteca. A comparação deve medir bytes e tempo de abertura contra o HTML atual de 791.723 bytes, confirmar operação por arquivo e testar foco, Escape, toque, temas, contraste e redução de movimento. A composição nativa permanece a referência para controles simples.

## 3. Funções e condições para quem não programa

O catálogo já mostra nomes em português e resultado. O problema surge no passo seguinte. A pessoa ainda precisa entender aspas, argumentos, parênteses e nomes de campos. O botão de condição também pode inserir nomes genéricos sem correspondência na planilha.

**Roteiro sugerido** — Em “Personalizar”, escolher “Mostrar um texto conforme o contato”. Selecionar a coluna **destino**, a comparação **é igual a** e o valor **Paraty**. Preencher “Se for verdade” com “Embarque no cais” e “Caso contrário” com “Confira o ponto de encontro”. Ver o resultado de Marina e Lucas antes de inserir. Manter a expressão editável em “Ver fórmula”. Ao reabrir uma expressão que o assistente não reconhece, preservar o texto completo no editor avançado.

A expressão gerada é `${$.if(destino='Paraty', 'Embarque no cais', 'Confira o ponto de encontro')}`. Com Paraty, o avaliador retornou “Embarque no cais”. Para contas, oferecer campo ou número em cada argumento, botão de adicionar valor e resultado com a formatação real.

O verificador sintático aceitou `${5/0}`, `${$.naoexiste(4)}` e `${$.media(valor1,valor2)}` sem as colunas citadas. A prévia manteve cada notação. Em `formulaPanel()`, os três casos recebem a mesma orientação e a inserção fica habilitada. Usar o avaliador comum para distinguir função desconhecida, tipo, argumento, campo ausente e erro de cálculo. Permitir salvar rascunhos incompletos. Respeitar a confirmação prevista em RN003 e RN041 na revisão.

## 4. Mensagens e recuperação

| Situação | Retorno sugerido | Ação e permanência |
| --- | --- | --- |
| Divisão por zero | “O divisor é zero para Marina. Escolha outro valor ou crie uma condição.” | Realçar o argumento e manter o painel aberto. |
| Coluna ausente | “A coluna valor1 não existe nesta lista. O campo ficará vazio no envio.” | Escolher coluna ou trocar a lista. Manter o alerta na revisão. |
| CSV com dois aliases | “A lista contém telefone e fone. Mantenha apenas uma dessas colunas.” | Reabrir CSV. Preservar os dados anteriores. |
| Pacote divergente | “Não foi possível confirmar a integridade do pacote. Sua edição foi mantida.” | Escolher outro arquivo. Detalhes técnicos recolhidos. |
| Sem espaço local | “As últimas alterações ainda não foram salvas neste navegador.” | Baixar pacote ou gerenciar edições. Retirar qualquer indicação de sucesso anterior. |
| Perda de conexão | “Estamos verificando se o envio continua. Não inicie outro envio.” | Estado persistente com nova consulta e horário da última confirmação. |
| Falha parcial | “1 de 2 mensagens confirmada para este contato. A sequência foi interrompida.” | Mostrar o item e o motivo. Evitar repetir automaticamente o primeiro item. |
| Lote encerrado com falhas | “Processamento encerrado. 6 enviados, 1 pulado e 1 com erro.” | Abrir pendências e baixar registro. Diferenciar processamento de entrega. |

A notificação flutuante atual dura 3,6 segundos. Reservá-la para sucessos simples. Problemas que exigem ação ficam junto ao campo ou no resumo até a correção. Para leitores de tela, anunciar mudança relevante uma vez e devolver o foco ao controle correto. O diálogo genérico de pré-validação oferece três caminhos mesmo quando a causa é conhecida. Priorizar uma ação específica, como “Corrigir linha 8” ou “Conectar sessão”.

**Validação humana proposta** — Pedir a uma pessoa que nunca usou o produto para produzir duas mensagens separadas, criar a condição de Paraty, corrigir uma coluna inexistente e dizer se “Revisar envio” envia algo. Registrar onde pediu ajuda e se distinguiu o que foi salvo, simulado e efetivamente transmitido.
