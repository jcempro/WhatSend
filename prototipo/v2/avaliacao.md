# WhatSend 2 · Avaliação crítica de uso e aderência ao RCF

**Parecer de 31/12/2026 · FT-042, adendo 02.** Recomendo manter a versão 2 para testes assistidos e adiar a integração com envio real. A prévia e os assistentes ajudam a escrever. O risco aparece quando a pessoa precisa prever exatamente **quem entra na operação, o que sai no arquivo e o que ainda falta enviar**.

Base examinada em `db0267a`, [RCF vigente](../../RCF.md) com última alteração em `ba942a5`, [guia](guia.md), [suíte anterior](verificar.cts) e [avaliação da versão 1](../avaliacao.md). Conferi a implementação e as capturas em dois temas. Fiz ensaios complementares em Chrome isolado no Windows, com os HTMLs fixos, arquivos sintéticos e dados de demonstração. Nenhuma mensagem real foi enviada. A perspectiva de iniciantes é uma avaliação heurística. Ainda faltam observações com pessoas.

### Ordem de decisão

| Quando | O que validar | Condição para avançar |
| --- | --- | --- |
| Antes de usar dados reais | Alcance da lista, da prévia, das cópias locais e dos downloads | Quem opera consegue prever o conteúdo antes de salvar ou compartilhar. Nenhuma pessoa entra por perda silenciosa de um filtro. |
| Antes de habilitar transmissão | Validação impeditiva, falhas parciais, exclusividade e reconciliação | Nenhum cálculo inválido passa por aceite editorial. Nenhum item pendente é tratado como concluído. O servidor confirma cada transição. |
| Antes de consolidar a UI | Comandos comuns, acessibilidade, desempenho e teste com iniciantes | A pessoa completa as tarefas críticas sem conhecer a sintaxe e entende o resultado nos dois modos. |

## Decisões que eu reveria

Na primeira revisão, priorizei conservar o filtro ao alternar o modo. O teste passou e deixou uma lacuna maior fora do roteiro. O rascunho volta depois de recarregar, mas a restrição do público se perde. Também tratei o histórico como forma de evitar duplicação após falha parcial. O segundo item pode ficar esquecido. Por fim, acrescentei caminhos de acesso para facilitar a descoberta, criando comandos redundantes e duas formas de organizar a planilha.

Manteria a prévia ao vivo, a escolha de contato, o disco para gravação local, a prancheta na revisão, o avião na confirmação, a identificação da simulação, a montagem separada do offline, o cálculo sob demanda e o desfazer em lote. A próxima versão deve reduzir decisões ambíguas antes de ganhar funções.

## P0 · Corrigir antes de habilitar envio real

### 1. O público pode aumentar sem uma decisão consciente

**Reproduzido no executor simulado.** Filtrar `destino=Paraty` selecionou 3 de 8. A seta de prévia exibiu Lucas, de Ilhabela, sem indicar que estava fora. Salvar o pacote exportou os 8. Após aparecer “Salvo neste navegador”, recarregar restaurou a edição com filtro vazio e o público de 8. A revisão exibe o total, mas não explica a ampliação. Em outro teste, `$.vazio(campoInexistente)` aceitou 8 de 8.

**Causa.** Há quatro conjuntos diferentes na experiência. A seleção de linhas serve à edição, o filtro da grade limita a visualização, o filtro de envio define a campanha e o CSV representa a base inteira. A [prévia](interacao.ts#L37) navega na grade completa. O [rascunho](estado.ts#L80) omite o contexto da campanha. A [verificação de colunas](simulador.ts#L2) reconhece o lado esquerdo de comparações, mas não todas as referências em funções. O filtro não pertence ao pacote nem ao bundle.

**Aceite.** Na execução, exibir “3 de 8 receberão · destino igual a Paraty” junto da revisão. Percorrer os elegíveis por padrão e rotular amostras externas. Ao recuperar o rascunho, reconciliar o público com a sessão ou exigir nova escolha antes de liberar a campanha. Tratar referências ausentes em funções e expressões compostas conforme a gramática, preservando literais. Testar recarga, troca de sessão, coluna renomeada e troca de arquivo. Uma nova seleção de todos deve ser intencional.

### 2. Um erro de cálculo pode passar como ressalva editorial

**Reproduzido.** Com uma pessoa e o texto `Seu saldo é ${5/0}. Obrigado.`, o assistente bloqueia o cálculo, mas a entrada direta permitiu marcar as confirmações. A simulação terminou com um envio contabilizado e zero erros. No offline, a prévia conservou o marcador e faltou uma explicação de cálculo junto ao texto. Conservar o marcador sem dado seguro está previsto na RN051.

**Causa.** A [revisão](simulador.ts#L216) e a [validação integral](simulador.ts#L297) usam o mesmo aceite para diagnósticos diferentes. A [detecção complementar](assistente.ts#L2) também depende de uma expressão regular que exclui chaves internas e quebras de linha. Uma advertência já aceita pode encobrir outro erro encontrado depois.

**Aceite.** Separar aviso de nome, confirmação editorial ou sintática e falha de avaliação impeditiva. Respeitar RN003 e RN041 sem permitir que o aceite dispense RN045. Mostrar pessoa, aba, linha, trecho e “Corrigir cálculo”. Permitir salvar a edição. Testar divisão por zero apenas na terceira pessoa, função desconhecida, argumentos inválidos, coluna ausente, condição aninhada e ramo inativo. Nenhum item deve ser processado se houver erro impeditivo em qualquer plano aplicável.

### 3. Falha parcial e conclusão ficam misturadas

**Reproduzido.** Filtrar apenas Marina, usar as duas postagens de exemplo e simular falha parcial. O registro mostrou 1 de 2 itens confirmados, zero enviados e uma falha. Repetir na mesma sessão com o histórico ativo pulou a pessoa inteira por semelhança. A segunda execução terminou como concluída. Ignorar o histórico pode repetir o primeiro item.

**Causa.** O [ramo de falha parcial](simulador.ts#L352) e o de sucesso gravam no mesmo conjunto de histórico. A [comparação](simulador.ts#L338) considera 100% diferentes textos distintos acima de 5.000 caracteres, mesmo com uma única letra alterada. A memória da aba se perde na recarga.

**Aceite.** Separar sequência incompleta, envio integral confirmado e evidência de entrega. Identificar o item pendente. Não sugerir reenvio automático. Antes de repetir, consultar o estado autoritativo e apresentar o risco de duplicação. Testar falha no primeiro, intermediário e último item, interrupção, textos longos e retomada. Registrar sucesso integral apenas após todas as confirmações.

### 4. A identidade da edição está mais clara que a situação da campanha

**Inspeção.** A [edição fixa e os seletores](estado.ts#L1) e a retirada do simulador no [build offline](montar.cts#L37) são avanços. Filtro, remetente e disponibilidade da sessão usam instantâneos congelados. Campanha, histórico, preferências e sessões continuam em estruturas mutáveis separadas. A simulação de desconexão aguarda o botão de consulta para retomar a própria rotina. Uma recarga não consulta uma autoridade externa. Na desconexão, a interface também desabilita Interromper.

**Aceite de integração.** Manter a identidade estática e derivar as permissões do estado confirmado pelo servidor. Reconciliar antes de liberar ações materiais, inclusive após recarga e nova aba. Distinguir pedido de interrupção pendente de interrupção confirmada. Preservar títulos e motivos dos bloqueios. Exercitar concorrência, clique repetido, queda e reinício segundo RN044 e RN052. O HTML avulso deve continuar livre dessas rotinas.

## P1 · Simplificar a jornada para quem está começando

| Etapa | Offline | Executor |
| --- | --- | --- |
| Começar | Escolher exemplo, arquivos ou edição vazia | Confirmar sessão e origem dos dados |
| Preparar | Escrever e conferir com dados locais | Escrever e conferir entre os destinatários elegíveis |
| Concluir | Ver conteúdo, quantidade e nome antes de baixar | Ver público, versão, sessão, alertas e política de repetição antes de confirmar |
| Retomar | Identificar o que foi recuperado do navegador | Consultar o estado da operação e separar pendências de confirmações |

### No editor offline

- **O primeiro uso precisa de uma escolha clara.** O exemplo de viagem já tem oito pessoas. “Nova edição” informa que manterá os contatos. Após limpar e escrever outra mensagem, o pacote levou os oito. Oferecer “Começar vazio”, “Abrir meus arquivos” e “Explorar exemplo”. Manter o exemplo distinguível de um rascunho real e chamar a ação atual de “Limpar só a mensagem”.
- **Dizer o que sai do dispositivo.** [Salvar](interacao.ts#L294) combina gravação local, arquivo de mensagem, CSV e pacote. Na ação direta “Exportar pacote”, antecipar “Inclui as 8 pessoas da lista inteira” e oferecer “Somente mensagem”. No ensaio com todas as linhas excluídas, a tela prometeu “Só o modelo, sem base CSV”. O JSON continha `csv` com cabeçalho e `integrity.csv`, sem registros pessoais. A [decisão de exportação](../../scripts/build-offline-bundle.js#L321) inclui o nome da origem no cálculo. Usar a mesma decisão para a descrição e para o arquivo. Confirmar que ambos os campos estão ausentes quando a escolha for só modelo.
- **Nomear o conteúdo salvo.** “Meus modelos salvos” também restaura contatos. Após zerar a planilha e reabrir a edição nomeada, os oito voltaram. Exibir nome, quantidade, data, anexos e o que será substituído. Oferecer “Usar apenas a mensagem”. A indicação de salvamento automático deve explicar o que fica neste navegador e separar rascunho de download solicitado.
- **Mostrar a correção onde ela pode ser feita.** Uma linha vazia gerou detalhes na planilha, mas a exportação voltou ao editor com “Corrija os erros do CSV antes de salvar”. A linha 10 e as colunas ficaram na tela oculta. Mostrar “Corrigir linha 10” e focar a primeira célula inválida. Um aviso de sucesso anterior também continuou visível após editar uma fórmula inválida. Limpar mensagens de sucesso que ficaram desatualizadas.

### No executor e nos controles comuns

- **Composição.** “Condição” funciona bem no caso Paraty. Ao escolher Ubatuba, Marina e Lucas mostraram o mesmo resultado, apesar de Ana satisfazer a condição. A [amostragem](assistente.ts#L65) usa duas pessoas diferentes, sem buscar resultados distintos. Mostrar um exemplo verdadeiro e um falso quando existirem, com aviso se o caso não ocorre na lista. Preservar edição avançada e oferecer comparação com a fórmula original.
- **Abas.** Depois de duplicar, clicar na primeira aba selecionou os caracteres 0 a 196 do texto. A próxima tecla pode substituir o bloco inteiro. [Restaurar o cursor por aba](interacao.ts#L273) e separar “Outra mensagem para a mesma pessoa” de “Outra versão para alternar entre pessoas”. Na revisão, avisar quando a distribuição das versões será sorteada.
- **Planilha.** Manter seleção múltipla, total oculto, confirmação, proteção de colunas obrigatórias e desfazer. Renomear “Selecionar visíveis” para “Selecionar todas as linhas filtradas”, pois inclui linhas fora da tela. Distinguir linhas selecionadas para edição de pessoas elegíveis. Unificar os comandos repetidos da barra e da faixa de lote. Antes de excluir ou renomear colunas, mostrar os modelos e filtros afetados. Explicar que [desfazer](arquivos.ts#L108) vale até a próxima alteração na grade.
- **Configurações.** Começar com uma frase dinâmica, por exemplo “Uma pessoa por vez · 8 a 20 segundos entre pessoas · evitar repetição por 48 horas”. Mostrar segundos e minutos com a origem do valor efetivo. Manter porta, milissegundos, estabilização de mídia e tentativas em Avançado. Mostrar o efeito conjunto de grupo, itens por turno e intervalo com uma sequência de exemplo. Alertar que os tempos de demonstração são reduzidos e não representam uma previsão.
- **Restrições.** A simulação aceitou alternância com grupo 1. O [JSON central](../../src/config-restrictions.json) admite mínimo 1 e máximo 25 no tamanho do grupo e teto de 100 nos itens por turno. RN046 pede grupo de 2 até o teto vigente e nenhum limite extra arbitrário por turno. Resolver a divergência na fonte comum. No caminho simulado, o [escalonador](../../src/recipient-scheduler.js) espera antes do turno, sem nova espera entre itens desse mesmo turno. Testar dois itens por turno e intervalo ativo, inclusive sem alternância. A entrada `Começo`, `$pause$` e `Fim` em três linhas passou à revisão sem fronteira evidente entre itens. Validar contra o plano real.
- **Acessibilidade e ícones.** Consolidar Personalizar, Condição, Cálculo e Avançado nas três barras previstas, preservando atalhos descobríveis. O [controle de if/else](comandos.ts#L192) abriu o mesmo construtor de `$.if`, perdendo a distinção entre as duas formas. Trocar termos técnicos por ações e oferecer ajuda por toque além do hover. Validar foco ao fechar painéis, teclado virtual, IME, ampliação e leitura dos avisos com leitor de tela. O teste de largura não cobre essas interações.

## P2 · Otimizar a partir do que foi medido

Ensaio local no executor fixo com cinco colunas sintéticas e o modelo de viagem. Alternei igualdade de destino entre Recife e Paraty, alterei um caractere da mensagem e abri a revisão com cerca de um terço da base elegível. Medi com `performance.now()` o trabalho síncrono até o retorno do evento. Descartei a primeira amostra de cada série. Medianas de cinco mudanças por campo e três aberturas por tamanho. O custo não inclui pintura, gravação assíncrona, validação integral após confirmação nem rede. É uma medição exploratória em uma máquina.

| Linhas | Alterar filtro | Editar mensagem | Abrir revisão |
| ---: | ---: | ---: | ---: |
| 100 | 6,6 ms | 5,5 ms | 8,1 ms |
| 1.000 | 54,8 ms | 5,1 ms | 14,3 ms |
| 5.000 | 280,2 ms | 4,3 ms | 46,3 ms |

1. **Filtro primeiro.** O teste anterior registrou zero refiltragens ao digitar a mensagem. Preservar esse ganho. A cada modificação do filtro, [matchRows](simulador.ts#L2) ainda percorre a base e normaliza cada registro. Preparar os campos usados na expressão por revisão da base, agrupar alterações rápidas e descartar resultados antigos. Mostrar “Calculando público” e bloquear a revisão desatualizada até concluir. Medir tempo da última tecla à pintura, inclusive em celular.
2. **Planilha e revisão.** A [validação da grade](../../scripts/build-offline-bundle.js#L270) percorre células para limpar destaques. Revalidar dependências e atualizar só as marcações alteradas. Conservar validação integral antes do envio. Manter os 20 destinatários por página e gerar planos em lotes canceláveis. Medir pico de memória com várias abas e anexos. O [registro](simulador.ts#L258) recompõe até 120 eventos por atualização. Acrescentar apenas a diferença visível.
3. **Gravação e montagem.** O rascunho agrupa 350 ms e separa as partes. Uma mudança de célula ainda regrava a grade inteira. Medir esse custo antes de subdividi-la. O [guia](guia.md) mede 791.723 bytes na versão 1, 1.096.632 no offline e 1.531.093 na demonstração. O aumento da demonstração também inclui o offline compactado. O evento `load` isolado não comprova melhora de desempenho. Avaliar o custo marginal do Web Awesome por componente, conservando confirmação acessível, retenção de campos inválidos e execução local.
4. **Uma origem de comportamento.** A [montagem](montar.cts) adapta trechos gerados com substituições de texto e cria um conjunto adicional de ícones Lucide. Migrar o que for aprovado para componentes canônicos com adaptadores por capacidade, catálogo e manifesto comuns. Comparar estrutura, estilos calculados, ordem, dicas, teclado e resultados nos artefatos finais.

## Matriz de cobertura das 59 regras

[Texto normativo](../../RCF.md). Cada linha indica o limite da evidência mais relevante para a decisão de UI. **Observado** designa o recorte exercitado ou visível. **Parcial** indica lacuna ou cobertura incompleta. **Crítico** remete aos bloqueios acima. **Externo** depende de execução, distribuição ou infraestrutura fora dos HTMLs. Nenhum rótulo equivale à certificação de uma regra inteira. Os códigos de rastreamento do RCF não foram usados como prova de funcionamento desta versão.

| Regra | Parecer | Evidência e aceite pendente |
| --- | --- | --- |
| [RN001](../../RCF.md#L25) | Crítico | CSV e filtros disponíveis. Validar colunas usadas em funções e reconciliar o público. Os arquivos padrão dependem do executor. |
| [RN002](../../RCF.md#L48) | Parcial | Editor e Markdown local. Confirmar origem, conteúdo literal, quebras, entidades e modelo do servidor. |
| [RN003](../../RCF.md#L62) | Crítico | Substituição e avisos presentes. Diferenciar campo ausente, erro sintático e erro de cálculo. |
| [RN004](../../RCF.md#L82) | Observado | A prévia usa o formatador comum. Incluir casos com hífen, mais de duas palavras e caixa mista. |
| [RN005](../../RCF.md#L90) | Observado | Texto cru e prévia formatada. Comparar listas, citações, espaços e emojis no destino. |
| [RN006](../../RCF.md#L94) | Parcial | Anexos incorporados. Verificação real de caminho, pasta, URL e reutilização exige servidor. |
| [RN007](../../RCF.md#L106) | Parcial | Imagem com legenda e ordem ilustradas. Falta observar mídia, documento, voz e contingência reais. |
| [RN008](../../RCF.md#L118) | Parcial | Há normalização para dígitos e 55 na simulação. Comparar com a rotina comum, inclusive DDD 55. |
| [RN009](../../RCF.md#L126) | Externo | Checagem local simulada não confirma existência de conta. Validar consulta real, erro e continuidade. |
| [RN010](../../RCF.md#L132) | Crítico | Histórico volátil, atalho para textos longos e bloqueio indevido após falha parcial. |
| [RN011](../../RCF.md#L146) | Parcial | Ignorar e limpar histórico disponíveis. Explicitar sessão, alcance, irreversibilidade e risco de repetir. |
| [RN012](../../RCF.md#L165) | Crítico | Reabrir o rascunho não recupera histórico, operação ou pendências. |
| [RN013](../../RCF.md#L169) | Parcial | Erro isolado e pendências. Incluir telefone identificável no registro e distinguir homônimos. |
| [RN014](../../RCF.md#L175) | Parcial | Mínimo e máximo são exibidos. A espera simulada na consulta usa o mínimo e não reproduz a faixa aleatória. |
| [RN015](../../RCF.md#L186) | Externo | Sessões fictícias persistem localmente. Validar autenticação e encerramento seguro do perfil real. |
| [RN016](../../RCF.md#L194) | Parcial | Sem tráfego externo nos ensaios. Antecipar inclusão de contatos, retenção local e orientações de uso consentido. |
| [RN017](../../RCF.md#L202) | Observado | Edições e downloads usam cópias. Conferir preservação dos arquivos operacionais no executor. |
| [RN018](../../RCF.md#L206) | Parcial | Registro em memória e JSON. Falta prova dos cinco registros operacionais locais e de sua reconciliação. |
| [RN019](../../RCF.md#L220) | Parcial | Progresso e motivos na GUI. Verificar console e etapas longas de mídia no produto. |
| [RN020](../../RCF.md#L228) | Crítico | A simulação tem pré-validação, mas um erro numérico passa mediante confirmação. Checagem de ambiente é externa. |
| [RN021](../../RCF.md#L247) | Externo | O teste usa Chrome no Windows. Descoberta, conexão e execução sem foco exigem matriz de ambientes. |
| [RN022](../../RCF.md#L255) | Parcial | Composição, prévia, confirmação e progresso. Rever dicas, limite fixo de dez edições, identificação do download, origem Markdown e atualização. |
| [RN023](../../RCF.md#L310) | Externo | Instalação e inicialização multiplataforma ficam fora do protótipo. |
| [RN024](../../RCF.md#L324) | Parcial | Gerenciamento de sessões simulado. Validar remoção da última, reinício e isolamento dos registros. |
| [RN025](../../RCF.md#L334) | Parcial | Abas e distribuição circular. Evitar seleção destrutiva ao trocar de aba e verificar separadores e tamanho mínimo. |
| [RN026](../../RCF.md#L342) | Parcial | Formatação brasileira e funções comuns. Tornar argumentos e tipos editáveis sem exigir sintaxe manual. |
| [RN027](../../RCF.md#L348) | Parcial | Quatro escolhas e confirmação. O resultado ilustrativo não cobre consulta inconclusiva, reversão, falha e reinício. |
| [RN028](../../RCF.md#L380) | Externo | CI, limites de duração e entrega não são aferíveis pelo HTML. |
| [RN029](../../RCF.md#L392) | Externo | Uma nova aba não demonstra reutilização da instância por contexto. |
| [RN030](../../RCF.md#L400) | Externo | Os HTMLs de avaliação não certificam pacote ZIP, versão, exclusões, licenças ou reprodutibilidade da release. |
| [RN031](../../RCF.md#L436) | Externo | Notas de release protegidas fora desta avaliação funcional. |
| [RN032](../../RCF.md#L460) | Crítico | Há sequência e tentativas simuladas. Separar falha parcial de êxito no histórico. |
| [RN033](../../RCF.md#L488) | Observado | O exemplo produz dois balões. Verificar recuos intencionais e normalização após os cortes adicionais com `trim()`. |
| [RN034](../../RCF.md#L508) | Parcial | FT e adendos registrados. O fluxo anterior de resumo deve voltar ao gerador oficial antes da adoção. |
| [RN035](../../RCF.md#L520) | Parcial | Há restrições compartilhadas e três escopos. Mostrar valor efetivo, validar herança e conferir persistência no executor. |
| [RN036](../../RCF.md#L535) | Parcial | Título e progresso compartilham contagem. Verificar nomes canônicos, percentual terminal e invalidação após mudança material. |
| [RN037](../../RCF.md#L545) | Observado | Aviso de desenvolvimento visível junto de Licença. Conferir associação semântica nas projeções finais. |
| [RN038](../../RCF.md#L551) | Observado | A coexistência de telefone e fone foi recusada. Testar equivalência no filtro, na expressão e no executor. |
| [RN039](../../RCF.md#L559) | Parcial | Offline autocontido, grade e teclado funcionais. Falta paridade literal com o editor de produção, controles e validação do artefato final. |
| [RN040](../../RCF.md#L573) | Parcial | Houve ida e volta local. Corrigir promessa de pacote sem CSV e comprovar ciclo bidirecional com Node, metadados e integridade. |
| [RN041](../../RCF.md#L596) | Parcial | Há avisos editoriais e confirmação. Conferir navegação por ocorrência, posição, severidade e exceções pessoais. |
| [RN042](../../RCF.md#L606) | Externo | Marca incorporada. Origem, hashes, referências e idempotência pertencem à montagem definitiva. |
| [RN043](../../RCF.md#L614) | Externo | O lockfile de avaliação não substitui instalação limpa, auditoria e validação do produto nos três sistemas. |
| [RN044](../../RCF.md#L620) | Crítico | A memória da aba não garante exclusividade, idempotência ou recuperação da campanha. |
| [RN045](../../RCF.md#L644) | Crítico | Avaliador compartilhado com verificação adicional limitada. Conversa vazia simulada e falha de cálculo confirmável. |
| [RN046](../../RCF.md#L664) | Parcial | Grupo 1 aceito, limites estáticos e pausa ambígua. Verificar espera real entre itens do mesmo turno. |
| [RN047](../../RCF.md#L692) | Parcial | A faixa adicional repete funções. O atalho de if/else abre a outra sintaxe. Consolidar os três grupos canônicos. |
| [RN048](../../RCF.md#L702) | Parcial | Sorteio temporário em cópia. Injetar fonte determinística em teste e provar estabilidade em retomadas. |
| [RN049](../../RCF.md#L714) | Parcial | Ícones oficiais de atualização e download presentes. Centralizar Lucide, manifesto, nomes, dicas e controles CSV. |
| [RN050](../../RCF.md#L730) | Externo | A licença no diálogo não demonstra as duas rotas locais de atribuições sem JavaScript. |
| [RN051](../../RCF.md#L738) | Parcial | Campo condicional e exemplo Sicrano observados. Verificar colisões, Unicode e espaçamento em todos os modelos e modos. |
| [RN052](../../RCF.md#L766) | Crítico | Cenários simulados úteis. Falta confrontar plano e transmissão, mídias, registros, recuperação e arquivos reais entre as duas distribuições. |
| [RNF001](../../RCF.md#L784) | Externo | Windows exercitado. macOS e Linux pendentes. |
| [RNF002](../../RCF.md#L788) | Externo | A montagem local não certifica a matriz Node LTS e CommonJS do executor. |
| [RNF003](../../RCF.md#L792) | Parcial | Editor opera localmente. Verificar logs e validações sem rede no produto completo. |
| [RNF004](../../RCF.md#L796) | Parcial | A edição permaneceu estável, mas filtros e revisão cresceram com a lista. Medir memória e processamento integral. |
| [RNF005](../../RCF.md#L800) | Parcial | Há testes de interação e do escalonador. Incorporar as regressões acima à suíte automatizada canônica. |
| [RNF006](../../RCF.md#L804) | Parcial | Separação de perfis promissora. As adaptações por texto tornam a evolução frágil. |
| [RNF007](../../RCF.md#L808) | Parcial | A interface responde a tamanhos diversos. Iniciantes ainda precisam inferir alcance, conteúdo persistido e consequências dos erros. |

## Prova com pessoas antes da aprovação

Proponho uma rodada moderada com cinco pessoas sem experiência no produto, incluindo celular e computador. Alternar a ordem dos modos. Usar dados fictícios e pedir que expliquem o resultado **antes** de confirmar cada ação.

1. Criar uma mensagem sem o exemplo, incluir duas postagens e conferir uma condição verdadeira e outra falsa.
2. Filtrar a planilha, selecionar duas linhas, desfazer a exclusão e explicar quem receberia a campanha.
3. Baixar somente a mensagem e depois um pacote com dados. Prever e conferir quantos contatos há em cada arquivo.
4. Reabrir uma edição com público restrito, corrigir uma fórmula inválida e explicar a diferença entre revisar e iniciar.
5. Interpretar uma falha no segundo item e explicar o que seria repetido, o que está pendente e o que se sabe da entrega.

Registrar primeira tentativa, ajuda, erros, tempo e confiança. Tratar como bloqueador qualquer ampliação de público ou inclusão de dados não percebida, repetição involuntária ou falsa interpretação de entrega. A meta proposta é concluir pelo menos quatro dos cinco roteiros sem ajuda por participante e não observar nenhum erro crítico. Essa meta orienta o teste e não altera o RCF.
