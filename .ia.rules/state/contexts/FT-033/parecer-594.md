# Parecer 594

A linha 594 exige implementação comum para a GUI e o bundle, com edição de ambos os conteúdos no offline e execução do CSV somente na GUI principal.

Evidência da GUI: o supervisor carregou um pacote fictício pela entrada de arquivo. No primeiro diálogo recusou a substituição e o editor conservou o texto original. No segundo aceitou e o conteúdo importado apareceu no editor. O modelo continuou editável. A composição real do pedido (buildPayload) recebeu o nome e o conteúdo integral do CSV, inclusive o CRLF final. Não houve chamada de envio nem erro JavaScript.

Lacuna funcional no offline: no bundle distribuído, a inicialização parou ao vincular o botão de salvar, o editor ficou sem seu listener de entrada e o clique em salvar não gerou arquivo. Nenhuma campanha foi executada.

Na GUI, o ensaio comprovou a importação, a edição do modelo e a composição do pedido com o CSV. No offline, foi possível digitar, mas a digitação não atualizou os avisos e o clique em salvar pacote não produziu arquivo. A linha 594 fica pendente até que o fluxo de edição e exportação funcione no bundle distribuído.
