# Estrutura do protótipo 3.1

## Onde procurar

| Responsabilidade | Fonte | Limite |
| --- | --- | --- |
| Preparar e conferir uma mensagem | [editor/](editor/) | A estrutura, os estilos, a maioria das interações e o roteamento de comandos são compartilhados. |
| Identidade e permissões | [estado.ts](editor/estado.ts) | O perfil de montagem delimita os recursos possíveis. O estado corrente restringe o que fica habilitado. |
| Rascunho automático | [rascunho.ts](editor/rascunho.ts) | IndexedDB, transação por revisão, proteção entre abas. |
| Arquivos e edições com nome | [edicoes.ts](editor/edicoes.ts) | Origem, nova edição, abertura, conferência antes de exportar. |
| Edição tabular | [planilha.ts](editor/planilha.ts) | Seleção, alterações em lote, recuperação e navegação de dados. |
| Expressões e revisão local | [assistente.ts](editor/assistente.ts) e [conferencia.ts](editor/conferencia.ts) | Opções guiadas, comparação, validação por versão e contato, localização de ocorrências. |
| Iniciar e acompanhar uma simulação | [executor/](executor/) | Público, sessões, configurações, revisão e conexão. A montagem independente exclui esses módulos. |
| Regras utilizadas nas duas pontas | [regras.cjs](regras.cjs) e [restricoes.cjs](restricoes.cjs) | Adaptam os contratos do repositório para o laboratório. |
| Estado da campanha | [campanha.cjs](campanha.cjs) e [servidor.cjs](servidor.cjs) | O serviço de simulação local guarda sessões, histórico e confirmações. Não usa transporte do WhatsApp. |
| Composição e testes | [montar.cts](montar.cts), [verificar.cts](verificar.cts), [regras.test.cjs](regras.test.cjs) e [testes/](testes/) | As entradas de terminal continuam na raiz da versão. Cenários de fluxo, compatibilidade e escala ficam separados. |

Os módulos de navegador compartilham o escopo interno da projeção canônica. A ordem está em [montar.cts](montar.cts). Trechos exclusivos no editor usam delimitadores `server` e `demo`, verificados por arquivo. O perfil `demo` admite a troca de modo. O perfil `executor` exige o serviço. O perfil `offline` funciona em disco. Os HTMLs finais, as atribuições e o inventário de ícones são gerados. Para alterar o comportamento, edite a fonte e remonte com os comandos do [guia](guia.md).

## O que acompanha cada arquivo

| Formato | O que mantém | O que fica de fora |
| --- | --- | --- |
| Markdown | Texto cru, versões, referências e definições incorporadas | CSV, filtro e configurações |
| CSV | Colunas e registros. Uma coluna de telefone, chamada `fone` ou `telefone`. A interface resolve ambos os nomes sem duplicá-los na saída. | Abas de mensagem, seleção e filtro de envio |
| Pacote v1 | Modelo, anexos incorporados e verificação de integridade. CSV e respectivo hash entram juntos mediante escolha explícita. Campos adicionais seguros são preservados. | Filtro operacional, credenciais e configurações criadas pelo protótipo |
| Edição nomeada | Conteúdo local e, no executor atualizado, filtro da lista. Uma edição anterior pode não conter filtro. | Histórico, remetente digitado e ajustes da execução |
| Rascunho | Partes da edição atual, inclusive filtro no executor. A revisão é local ao navegador e à origem. | Autoridade para iniciar, interromper ou concluir campanha |
| Registro da simulação | Identificadores, sessões, histórico, pendências e eventos sob `prototipo/.local/v3` | Evidência de entrega real |

**Compatibilidade.** Mantidos os caminhos públicos, os nomes dos HTMLs, os comandos de montagem e teste, o formato do pacote, os nomes de armazenamento e os campos existentes. A revisão do rascunho é uma chave adicional. Na ausência dela a leitura começa na revisão zero. A proteção entre abas exige que as duas abas estejam atualizadas. Antes de reabrir uma aba antiga, salve uma cópia local se houver alterações. Arquivos internos de implementação mudaram de caminho. Scripts próprios que leem diretamente os antigos fragmentos devem usar a tabela acima.

No exemplo de viagem, filtrar Paraty limita a prévia e a simulação a três pessoas. O pacote com dados continua incluindo oito pessoas. **Usar apenas a mensagem** mantém a lista de destino. **Abrir tudo** substitui a lista. O exemplo de viagem incorpora uma imagem que pode continuar no arquivo após editar o texto. A conferência indica anexos sem referência direta.
