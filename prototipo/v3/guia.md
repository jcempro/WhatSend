# WhatSend 3.1 · roteiro de avaliação

[Análise crítica da versão 3 e cobertura das 59 regras](avaliacao.md) · [Mapa de arquivos e compatibilidade](organizacao.md)

Na mensagem, use **Conferir edição** para encontrar erros fora da amostra atual. Selecione a ocorrência para ir ao trecho. Em **Comparar**, veja o mesmo texto para até quatro contatos por página e troque a versão sem mudar a lista. Em **Contatos → Conferir lista**, toque na ocorrência para editar a célula. A conferência do pacote sempre considera a base inteira para a análise e permite baixar apenas a mensagem.

As edições nomeadas novas do executor guardam o filtro. Ao abrir uma edição antiga sem essa informação, a interface avisa e conserva o filtro atual. A gravação automática pausa se outra aba atualizou o mesmo rascunho. Para preservar ambas, salve a edição da aba em conflito com outro nome antes de decidir qual ficará como rascunho.

Esta versão trata os achados da [avaliação anterior](../v2/avaliacao.md) em uma montagem isolada do produto. Use **somente dados fictícios**. O serviço atende em 127.0.0.1 e não conecta ao WhatsApp. A simulação registra nomes, telefones, histórico, modelos e pendências em `prototipo/.local/v3`. O rascunho usa IndexedDB e as edições com nome usam armazenamento local do navegador. O arquivo baixado tem armazenamento próprio conforme a origem permitida pelo navegador.

## Dois modos

- [Servidor simulado](http://127.0.0.1:4183/) oferece alternância pelo cabeçalho sem perder o rascunho. [Executor fixo](http://127.0.0.1:4183/executor) mantém as capacidades de servidor.
- [Editor offline](http://127.0.0.1:4183/offline) serve o mesmo [HTML independente](offline.html) que pode ser baixado pelo cabeçalho. Funciona aberto do disco. Não consulta a API. Cada edição fixa guarda seu próprio rascunho.
- Rodar da raiz com `node prototipo/v3/servidor.cjs`. Para remontar, usar as dependências do projeto e `npm ci --prefix prototipo/v3`, depois `node prototipo/v3/montar.cts`. O adaptador parte da montagem compartilhada e interrompe se faltar um ponto de encaixe. O manifesto [icones.json](icones.json) relaciona símbolos, versões, licenças e perfis. [Atribuições](http://127.0.0.1:4183/atribuicoes/).

## Roteiro com o exemplo de viagem

1. Em **Condição**, trocar o valor por Ubatuba. Conferir Ana e Marina. Em **Nova versão**, comparar as opções de adicionar outro balão e de alternar versões. O cursor dentro de uma fórmula permite editá-la em **Personalizar**. Um divisor zero bloqueia a campanha e mantém a edição disponível para salvar.
2. Em **Contatos**, selecionar duas linhas, preencher uma coluna opcional, excluir e desfazer. Há até oito lotes consecutivos antes de outra edição na grade. A seleção serve à edição. O filtro do cabeçalho da planilha controla a visualização. Só o filtro de envio controla o público.
3. No servidor, aplicar `destino=Paraty`. Conferir Marina, Caio e Luiza na prévia e após recarregar. Em **Salvar**, o pacote traz só mensagem e anexos por padrão. A outra opção inclui os oito contatos. O filtro não acompanha o pacote. Começar vazio descarta também os ajustes temporários. Limpar só a mensagem conserva a lista.
4. Em **Configurações de envio**, combinar alternância, grupo de dois e dois itens por turno. Verificar a ordem e os segundos entre itens. O tempo na simulação é comprimido. Alterações globais e de sessão são compartilhadas pelo serviço. Ajustes da execução são temporários.
5. Filtrar `nome="Marina Costa"` em sessão sem histórico. Escolher **Cenários de teste do protótipo → Falha de uma postagem** e revisar. Após a falha do segundo item, conferir o registro. Revisar novamente, mantendo os dados, e autorizar a retomada. O primeiro item permanece confirmado. A indicação de conclusão representa processamento local. Não há evidência de entrega.
6. Testar perda de conexão e interrupção. O servidor continua enquanto a aba está desconectada. Consultar a situação ou interromper. Uma operação em andamento bloqueia novos inícios. A confirmação de interrupção vem do serviço.

## Verificação e limites

- `node --test prototipo/v3/regras.test.cjs` cobre filtros, ramos inativos, funções, aridade, falha na terceira pessoa, pausa, turno de 101 itens, textos longos, histórico, retomada, concorrência, interrupção e manifesto. Nove testes aprovados.
- `node prototipo/v3/verificar.cts` usa Chrome e perfil isolado, com arquivos fictícios. Verifica os dois temas, larguras de 320 a 3840 px, interação móvel emulada, teclado, planilha, expressão, filtro, recarga, pacote, download do editor, execução do HTML do disco, falha parcial e falta de espaço simulada. Requer Chrome ou PUPPETEER_EXECUTABLE_PATH. Use `--escala` para acrescentar a medição exploratória. Use `node prototipo/v3/verificar.cts --edicoes` para os testes adicionais de compatibilidade, conferência, colisão de abas e escopo. `npm test --prefix prototipo/v3` executa as regras e os dois roteiros, sem medição.
- A sessão de medição local obteve os valores abaixo. Filtro e texto são medianas de cinco alterações após aquecimento. A atualização visível é aproximada por quadros do navegador, inclui 145 ms de agrupamento e não mede a latência de uma tela física. A revisão percorre o público elegível, cerca de um terço da base. A memória observada em um instante não representa pico.

| Linhas | Evento de filtro | Atualização visível | Evento de texto | Revisão | Memória JS |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 0,8 ms | 200 ms | 2,7 ms | 35 ms | 10 MiB |
| 1.000 | 0,9 ms | 200 ms | 2,4 ms | 128 ms | 9 MiB |
| 5.000 | 0,8 ms | 200 ms | 2,8 ms | 490 ms | 31 MiB |

A versão 2 executava o filtro de 5.000 linhas na própria tecla em 280,2 ms. O trabalho agora é adiado e reutiliza valores normalizados. Não se deve comparar o tempo do evento isolado com o tempo total. O HTML de demonstração passou de 1.531.093 para 1.206.293 bytes ao separar o download do editor. O offline passou de 1.096.632 para 1.147.519 bytes.

### Alcance frente ao [RCF](../../RCF.md)

A [matriz das 59 regras](../v2/avaliacao.md#matriz-de-cobertura-das-59-regras) permanece como referência dos requisitos de integração. Nesta versão foram exercitados sobretudo RN001, RN003, RN010–011, RN035, RN039–041, RN044–049, RN051–052 e RNF004–007 na superfície de protótipo. A política do laboratório projeta os limites da RN046 sobre as restrições de origem, sem alterar o produto ou o CLI. O adaptador delega um turno por chamada ao escalonador canônico e controla a espera a cada item.

Continuam fora da prova a autenticação, consulta de conversas, transporte, voz, integridade de mídias externas, atualizações, desligamento e distribuição reais. As rotas locais reproduzem a interface de avaliação. O armazenamento do simulador é próprio. A montagem ainda depende de adaptações da projeção canônica. Faltam validação em sistemas e dispositivos físicos, leitor de tela, IME, pico de memória com anexos e observação com iniciantes. Nenhum resultado aqui certifica a conformidade integral da distribuição.
