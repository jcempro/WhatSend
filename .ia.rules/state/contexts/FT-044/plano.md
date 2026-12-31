# WhatSend · FT-044 · 31/12/2026

[Pedido no chat](../../requests/FT-044/request.md) SHA-256 0c9d3093b3481acbd1066283845ec7f01d7d490987a668165254a04ea8a6dce7. [Canal e versão confirmados](../../requests/FT-044/adendo-01.md) SHA-256 144abdfabd456e1f34c8f027f1da2a88d2bb6a29a2f1d74190648898a639a46d. Sem recusa local. Final e Construtor. [RCF](../../../../RCF.md), [avaliação](../../../../prototipo/v3/avaliacao.md). Mesma raiz, produto e protótipo separados. Preservar dados e histórico, sem envios a terceiros.

1/4 Implementar revisão 4, facilitar autoria e privacidade, reforçar conferência, recuperação, escopos e desempenho. Preservar o formato de intercâmbio e as versões anteriores.

2/4 Integrar ao produto os recursos funcionais do editor, manter executor real, preparar empacotamento, metadados, notas de RN031 e rota oficial. Diagnóstico inicial do ensaio de release aponta cadeia do workflow local incompatível e contrato consumidor ausente. GitHub confirmou jcempro/WhatSend e v0.4.5-beta.

3/4 Testar interface, servidor isolado, instalação e distribuição, conferir compatibilidade e abrir modos no navegador. Separar testes automatizados de comprovação em dispositivos físicos.

4/4 Executar release oficial 0.5.0-beta e validar commit, tag, assets, Latest e convergência. Não publicar artefato incompleto ou com testes falhos.

Implementação em 961f53b e 8f8b3b9. O manifesto preexistente corresponde à governança v0.1.29 já instalada e versionada, com 210 hashes conferidos. Interface de produção preservada, acesso ao editor pelo modelo e intercâmbio via pacote v1. O laboratório em 4184 simula o transporte. Limites e roteiro em [guia](../../../../prototipo/v4/guia.md).

Suíte final de 224 testes, pré-validação com fixtures, auditoria sem alertas, ensaio de empacotamento e instalação. Chrome verificou os dois modos, toque emulado, abas, revisão com 5.000 contatos e fluxo de pacote legado. A correção de RN046 alinha a configuração do laboratório e os limites de grupo, turno e intervalo do produto. A release é autorizada pelo pedido e pelo adendo do canal. A comprovação externa depende da execução do workflow.
