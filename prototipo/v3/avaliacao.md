# WhatSend · avaliação crítica da versão 3 e revisão 3.1

**31/12/2026 · FT-043.** A interface está pronta para avaliação com dados fictícios. Eu adiaria o uso com uma lista real. O ganho mais importante foi poder detectar e corrigir problemas antes da confirmação. A maior incerteza continua sendo a distância entre o que a simulação mostra e o que uma pessoa receberia.

Comparei a versão 3 original em `cc4d5c9` com o [RCF](../../RCF.md) em `ba942a5`, o [parecer anterior](../v2/avaliacao.md) e os fluxos corrigidos na revisão 3.1. Usei o Chrome no Windows com perfis de teste, contatos sintéticos, HTML aberto do disco e serviço local isolado. O julgamento sobre iniciantes é heurístico. Não houve envio pelo WhatsApp nem pesquisa com usuários.

## Onde a versão 3 me deu confiança excessiva

| Caso reproduzido na versão 3 | Risco para quem está começando | Resultado na revisão 3.1 |
| --- | --- | --- |
| Salvar com nome após filtrar Paraty, limpar o filtro e abrir tudo trouxe 8 pessoas em vez de 3. | A pessoa confunde o que pertence ao rascunho, à edição e ao pacote. | A nova edição nomeada recupera 3 de 8. Cópias anteriores sem filtro preservam o atual com aviso. O pacote continua sem filtro. |
| Duas abas partiram de Paraty. Uma mudou o filtro para Ubatuba, a outra escreveu “Mensagem exclusiva de Paraty”. A recarga combinou os dois. | Uma confirmação visual correta na aba original já não representava a cópia salva. | A transação compara revisões e suspende a gravação em conflito. A recarga manteve Ubatuba sem o texto da outra aba. Ambas precisam estar atualizadas. |
| A prévia mostrou o telefone para `${fone}`, o diagnóstico acusou coluna ausente e o filtro recusou o nome. | Era possível criar uma segunda coluna tentando corrigir algo válido. | O mesmo alias funciona sem alterar o cabeçalho do arquivo. A conferência identifica números com e sem prefixo 55. |
| O cálculo `${$.if(destino="Ubatuba",5/0,1)}` funcionava na primeira prévia e falhava para Ana. A pausa entre dois textos sem divisão parecia válida no offline. | Conferir uma pessoa dá falsa segurança. | **Conferir edição** localiza Ana e seleciona a expressão. A conferência do pacote sinaliza a pausa inválida. Salvar uma edição parcial continua possível. |
| Depois de substituir a mensagem de viagem por texto puro, a imagem permanecia no pacote. | O arquivo compartilhado podia conter uma imagem que já não aparecia na conversa. | A conferência destaca anexos sem referência direta. Mantive o conteúdo para preservar a edição. Remoção seletiva com prévia ainda seria útil. |

A causa da colisão entre abas era a gravação independente de texto, grade e metadados sem comparar a revisão anterior. A solução mantém a gravação por partes e verifica a revisão na mesma transação. O bloqueio evita mistura, mas ainda exige que a pessoa escolha qual cópia conservar. Ver [rascunho](editor/rascunho.ts), [edições](editor/edicoes.ts) e [testes específicos](testes/edicoes.cts).

## O que manter e o que simplificar

**No offline**, manter a escolha entre começar vazio, abrir arquivos e explorar a viagem. O rótulo “Salvar” ainda agrega três intenções. A melhor próxima mudança seria usar “Salvar neste navegador” e “Baixar arquivos” como grupos explícitos e mostrar um resumo de arquivo, dados e anexos com contagens. Para uma planilha grande, a conferência automática do pacote pode demorar mesmo quando se quer somente o texto. Medir separadamente esse tempo e permitir abrir o relatório completo sob demanda.

**No executor**, manter o público ao lado da revisão, a confirmação da lista inteira e o histórico separado de sequências incompletas. O resumo “receberão” é categórico demais em uma simulação que ainda pode pular pessoas. Prefiro “3 de 8 no público” e, após a revisão, quantidades separadas para elegíveis, bloqueados, repetidos e pendentes. A escolha de ignorar histórico merece um aviso persistente até a confirmação.

**Nos dois modos**, [Comparar e Conferir](editor/conferencia.ts) cumprem tarefas distintas. Comparar mostra o texto de uma versão para até quatro pessoas. A prévia individual continua sendo o local de conferir a aparência. Conferir procura falhas, inclusive fora da amostra visível. A conferência de lista cobre a planilha inteira. Na campanha, as fórmulas são verificadas para o público filtrado. Antes do pacote, a análise considera a base inteira independentemente da escolha de inclusão do CSV.

Na planilha, manter confirmação destrutiva, indicação de linhas ocultas e desfazer. A barra de lote ainda disputa espaço com os comandos de arquivo. Eu exibiria preencher, excluir e limpar seleção somente quando houver seleção, preservando acesso por teclado. Em 390 px o editor inicial ocupa quase toda a altura antes da prévia. A navegação inferior ajuda, mas a pessoa pode não descobrir as ações ao fim do editor.

Os ícones de disco, prancheta, avião e colunas funcionam melhor acompanhados pelos verbos. Sol para saudação, bifurcação para condição, chaves para opções avançadas e o indicador de origem clicável dependem mais de contexto. Testar rótulos curtos por toque e teclado. Preservar os dois ícones exclusivos previstos pela RN049. Reutilizar os controles acessíveis da biblioteca já incorporada antes de adicionar outra dependência.

## Próximas decisões por prioridade

1. **Antes de dados reais** — simular queda do processo entre confirmação e persistência, recarga durante falha e operação concorrente em duas instâncias. Uma operação órfã deve aparecer interrompida e nenhum item confirmado pode ser enviado de novo por engano. Separar “processamento encerrado com pendências” de “tudo confirmado” também no título.
2. **Antes de ampliar o piloto** — apresentar origem e retenção dos dados locais, permitir conferir mídia sem uso, fornecer instrução para conflito de abas e evitar que o usuário interprete um nome de sessão ou uma data como garantia de entrega. Testar visualização móvel com teclado aberto, IME, ampliação e leitor de tela.
3. **Antes de integrar o editor definitivo** — consolidar a estrutura das três barras, o catálogo de ícones e os limites de configuração na fonte do produto. A montagem do laboratório ainda depende de encaixes textuais. Tornar paridade de DOM, CSS, foco e interação uma condição automatizada de montagem.
4. **Escala** — a revisão continua proporcional a pessoas e versões. Reutilizar planos válidos por versão de texto, dados e configuração com invalidação explícita. Preservar a validação integral no início. No serviço, medir o custo de regravar o registro inteiro a cada confirmação e de consultar o histórico por varredura. Medir carga de abas ociosas, memória máxima e tempo da conferência do pacote com anexos antes de alterar persistência.

No ensaio de 5.000 linhas, o evento de filtro ficou em 0,8 ms e a atualização visível em aproximadamente 200 ms, incluindo a espera de agrupamento. Digitar na mensagem não reavaliou o filtro. A revisão de cerca de um terço da lista levou 490 ms em uma execução. O [guia](guia.md) detalha a medição. Comparações entre execuções locais isoladas não estabelecem ganho universal. O HTML offline cresceu aproximadamente 31 kB em relação à v3 inicial.

## Matriz das 59 regras

**Observado** indica comportamento identificado no recorte descrito. **Parcial** registra evidência e lacuna. **Externo** indica dependência do executor real ou do processo de entrega. **Processo** refere-se à governança. Nenhuma classificação certifica a regra inteira. Evidências em [testes de regras](regras.test.cjs), [fluxos no navegador](testes/fluxos.cts), [edições e formatos](testes/edicoes.cts), [escala](testes/escala.cts) e [organização das fontes](organizacao.md).

| Regra | Alcance | Evidência e limite |
| --- | --- | --- |
| [RN001](../../RCF.md#L25) · Origem dos Dados | Parcial | Filtro salvo e reaberto com 3 de 8, inclusive após alternar a edição. Faltam fontes padrão e listas do executor real. |
| [RN002](../../RCF.md#L48) · Template de Mensagem | Parcial | Markdown separado reaberto com acentos e campos. Conferir precedência de arquivo e editor com o executor real. |
| [RN003](../../RCF.md#L62) · Variáveis do Template | Parcial | Substituição, avisos e diagnóstico por linha. Separar visualmente melhor alerta de sintaxe, coluna vazia e falha impeditiva. |
| [RN004](../../RCF.md#L82) · Formatação do Nome | Parcial | Nome exibido na prévia. Falta bateria de nomes compostos, hífens e partículas. |
| [RN005](../../RCF.md#L90) · Recursos Markdown Textuais | Parcial | Marcação crua e prévia no Chrome. Conferir listas, citações e estilos no aplicativo de destino. |
| [RN006](../../RCF.md#L94) · Anexos via Markdown | Parcial | Imagem incorporada e aviso de referência ausente. Caminhos, conteúdo remoto e disponibilidade são simulados. |
| [RN007](../../RCF.md#L106) · Ordem e Legenda de Anexos | Parcial | Viagem mostra imagem, legenda e nova postagem. Voz, documentos e ordem na transmissão não comprovados. |
| [RN008](../../RCF.md#L118) · Tratamento de Telefone | Parcial | Telefones com e sem 55 foram reconhecidos como repetidos. Ampliar casos com DDD 55 e entradas internacionais. |
| [RN009](../../RCF.md#L126) · Validação de Existência no WhatsApp | Externo | Consulta de existência é sintética. Não inferir validade real pelo resultado. |
| [RN010](../../RCF.md#L132) · Prevenção Inteligente de Reenvio | Parcial | Histórico separado de sequência incompleta. Testes de texto longo e repetição. Registro local difere dos arquivos de produção. |
| [RN011](../../RCF.md#L146) · Forçar ou Limpar Histórico | Parcial | Forçar e limpar têm alcance distinto. Exigir indicação persistente de exceção ativa até o próximo início. |
| [RN012](../../RCF.md#L165) · Continuidade Operacional | Parcial | O servidor continua em desconexão simulada. Validar fechamento do navegador e do processo sob carga. |
| [RN013](../../RCF.md#L169) · Isolamento de Falhas | Parcial | Falhas de um item e de pré-validação exercitadas. Testar indisponibilidade real de sessão, mídia e gravação. |
| [RN014](../../RCF.md#L175) · Controle de Velocidade | Parcial | Tempos em segundos para configuração. Relógio reduzido no ensaio. |
| [RN015](../../RCF.md#L186) · Persistência de Sessão | Externo | Preferências locais persistem. A autenticação e a restauração da sessão real ficam fora do protótipo. |
| [RN016](../../RCF.md#L194) · Operação Local e Privacidade | Parcial | Serviço em loopback e editor independente. Faltam gestão de retenção e limpeza unificada das cópias. |
| [RN017](../../RCF.md#L202) · Integridade dos Dados de Entrada | Parcial | Arquivos inválidos recusados e originais preservados nos ensaios. Ampliar casos de falha durante aplicação. |
| [RN018](../../RCF.md#L206) · Auditoria | Parcial | Eventos por campanha e relatório local. Validar trilha completa e conservação em produção. |
| [RN019](../../RCF.md#L220) · Saída de Console | Externo | Saída de console do executor real fora do fluxo gráfico. |
| [RN020](../../RCF.md#L228) · Pré-Validação Segura | Parcial | Conferência local e revisão integral antes da simulação. Não testam a instalação real nem substituem o comando de checagem. |
| [RN021](../../RCF.md#L247) · Navegador Compatível | Externo | Chrome de teste no Windows. Descoberta e fallback entre navegadores permanecem externos. |
| [RN022](../../RCF.md#L255) · Interface Gráfica Local | Parcial | Prévia, configurações, filtros, emoji e modos responsivos. Porta fixa, exemplos e ações administrativas de laboratório. |
| [RN023](../../RCF.md#L310) · Scripts de Inicialização | Externo | Início do serviço de ensaio separado dos lançadores do produto. |
| [RN024](../../RCF.md#L324) · Sessões de WhatsApp | Parcial | Criação, autenticação fictícia e seleção. Ampliar remoção da última sessão e recusa concorrente em reinício. |
| [RN025](../../RCF.md#L334) · Múltiplos Modelos | Parcial | Duplicação, troca de aba e cursor testados. Verificar importação de separadores consecutivos e versões vazias. |
| [RN026](../../RCF.md#L342) · Cálculos e Formatação | Parcial | Assistentes e arredondamento na prévia. Ampliar testes de localidade, decimais e funções combinadas. |
| [RN027](../../RCF.md#L348) · Atualização | Externo | Alternativas de atualização apenas ilustrativas. |
| [RN028](../../RCF.md#L380) · Integração Contínua | Externo | Pipeline de integração contínua fora da verificação local. |
| [RN029](../../RCF.md#L392) · Reutilização de Instância Local | Externo | Reutilização da instância e portas do produto não simuladas integralmente. |
| [RN030](../../RCF.md#L400) · Release Distribuível | Externo | Pacote de distribuição, verificações de entrega e plataformas não alterados. |
| [RN031](../../RCF.md#L436) · Release Notes Protegidas | Externo | Nenhuma publicação ou alteração de notas de versão. |
| [RN032](../../RCF.md#L460) · Sequenciamento e Retentativas de Envio | Parcial | Primeiro, intermediário e último itens com falha simulada. Falta confirmação real da biblioteca e contingência de voz. |
| [RN033](../../RCF.md#L488) · Divisão Explícita de Postagens | Parcial | Duas postagens e rejeição de pausa fora de fronteira. Verificar equivalência integral dos planos com mídia. |
| [RN034](../../RCF.md#L508) · Governança por Frentes de Trabalho | Processo | Pedidos, plano, validações e parecer vinculados à FT-043. Avaliação humana em aberto. |
| [RN035](../../RCF.md#L520) · Configurações Centralizadas | Parcial | Prioridade execução, sessão, global e padrão. As restrições da RN046 ainda precisam convergir na fonte comum com a CLI. |
| [RN036](../../RCF.md#L535) · Título Dinâmico da Execução | Parcial | Título e interrupção observados. Fechar a diferença entre título de conclusão e tela com pendências e conferir recarga em estado terminal. |
| [RN037](../../RCF.md#L545) · Aviso de Desenvolvimento | Observado | Aviso de desenvolvimento e licença presentes nos dois modos. |
| [RN038](../../RCF.md#L551) · Identidade das Colunas de Telefone | Observado | Equivalência de fone e telefone verificada no filtro, na prévia, na conferência e na leitura do pacote. Duas colunas simultâneas recusadas. |
| [RN039](../../RCF.md#L559) · Bundle Offline do Editor | Parcial | HTML aberto do disco, edição, toque e teclado exercitados. Paridade literal com o componente definitivo ainda depende do produto. |
| [RN040](../../RCF.md#L573) · Pacote Interoperável de Modelo e Dados | Parcial | Teste de ida e volta do pacote v1 com CRLF e campo extra. Modelo sem CSV verificado. Expandir matriz de formatos legados, limites e anexos. |
| [RN041](../../RCF.md#L596) · Análise Editorial do Modelo | Parcial | Avisos de saudação e nome e atalho para correção. Validar exceções em URLs, código e mensagens multilíngues. |
| [RN042](../../RCF.md#L606) · Fontes, Marca e Transformações de Build | Externo | Marca presente. Pipeline de fontes, marca e transformação do distribuível não auditado. |
| [RN043](../../RCF.md#L614) · Instalação Portátil e Dependências | Externo | Instalação limpa, auditoria de dependências e portabilidade precisam de ensaios próprios. |
| [RN044](../../RCF.md#L620) · Estado Transacional Autoritativo de Campanha | Parcial | Controle de campanha no serviço, início idempotente e interrupção. Faltam quedas abruptas e reconciliação com processo real e CLI. |
| [RN045](../../RCF.md#L644) · Contexto Isolado de Conversa e Linguagem de Expressões | Parcial | Ramos inativos e cálculo inválido em contato posterior testados. Contexto de conversa vazio limita a demonstração. |
| [RN046](../../RCF.md#L664) · Alternância de Destinatários e Intervalo Intraconversa | Parcial | Turno de 101 itens, pausa e espera interna no laboratório. Falta comprovação no relógio real e na CLI. |
| [RN047](../../RCF.md#L692) · Superfícies de Composição e Paridade dos Editores | Parcial | Três barras verificadas. A contagem não prova a ordem normativa. Condição e Cálculo ainda têm atalhos na composição além da área avançada. |
| [RN048](../../RCF.md#L702) · Aleatorização Efêmera da Ordem dos Modelos | Parcial | Permutação de cópia com fonte controlada e retomada. Verificar mapeamento das versões em relatórios de campanhas inteiras. |
| [RN049](../../RCF.md#L714) · Registro Multiprovedor de Ícones e Toolbars | Parcial | Símbolos, manifestação por origem e isolamento dos perfis testados. Falta consolidar o catálogo do protótipo na fonte canônica e auditar todos os hints. |
| [RN050](../../RCF.md#L730) · Atribuições locais obrigatórias | Parcial | Rotas locais de atribuições existentes. Inventário final e avisos dentro do ZIP não verificados. |
| [RN051](../../RCF.md#L738) · Remetente condicional e preview representativo | Parcial | Remetente condicionado e exemplo Sicrano. Ampliar cobertura de Unicode, espaço, coluna homônima e conflito com a CLI. |
| [RN052](../../RCF.md#L766) · Critérios integrados de campanha, mídia e compatibilidade | Parcial | Simulação exercita pendência, consulta, interrupção e pacote. Transmissão, recepção, mídia e recuperação reais ainda pendentes. |
| [RNF001](../../RCF.md#L784) · Plataforma | Externo | Ensaios em Windows. Linux e macOS ainda sem evidência. |
| [RNF002](../../RCF.md#L788) · Execução | Parcial | Node local e módulos CommonJS verificados neste ambiente. Falta matriz de versões LTS. |
| [RNF003](../../RCF.md#L792) · Offline Parcial | Observado | Leitura, edição e prévia do HTML sem rede no ensaio. A campanha continua exclusiva do executor. |
| [RNF004](../../RCF.md#L796) · Escala | Parcial | Até 5.000 registros na edição e revisão. Não mede lote longo completo nem memória máxima. |
| [RNF005](../../RCF.md#L800) · Manutenibilidade | Observado | Nove testes de regras mais roteiros de navegador separados. Falta integrar as novas provas ao pipeline definitivo. |
| [RNF006](../../RCF.md#L804) · Extensibilidade | Parcial | Fontes por contexto e entradas estáveis. Restam escopo compartilhado no navegador e substituições textuais na montagem. |
| [RNF007](../../RCF.md#L808) · UX | Parcial | Dois temas, oito dimensões, toque emulado, teclado e movimento reduzido. Sem evidência de usabilidade com iniciantes ou leitor de tela. |

## Prova com iniciantes

Alternar a ordem dos modos com cinco participantes, incluindo celular e computador. Pedir que prevejam o efeito antes de confirmar. Registrar conclusão sem ajuda, erros, tempo, retorno e confiança. Qualquer engano de público ou inclusão involuntária de contatos deve motivar nova rodada antes de usar dados reais.

1. Começar sem dados de viagem, criar duas postagens e conferir uma condição com dois resultados.
2. Localizar um telefone repetido, corrigir a célula, excluir duas linhas e desfazer.
3. Filtrar Paraty, comparar as mensagens, salvar com nome e reabrir após mudar o filtro.
4. Explicar o conteúdo dos dois pacotes e conferir os arquivos exportados.
5. Corrigir um cálculo que falha só para Ana, interromper a simulação e explicar qual item permanece pendente.
