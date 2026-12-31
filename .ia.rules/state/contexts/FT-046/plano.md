# FT-046 · WhatSend
Mesma fonte, hashes e limites da [FT-045](../FT-045/plano.md). Base 48c57f7. Entrega anterior 0.5.0-beta confirmada no GitHub.
1. Projetar executor e offline da mesma fonte v4. Separar simulação, cliente real e bundle. Preservar rotas e formatos clássicos.
2. Integrar estado, validação, campanha, sessão, ajustes, atualização e desligamento ao servidor existente. Bloquear envios sem confirmação e operar apenas com cliente controlado nos testes.
3. Verificar contratos, navegador, distribuição, instalação e auditoria. Distinguir testes automatizados de entrega física.
4. Preparar SemVer, inventário e notas. Lançar pela rota oficial e confirmar tag, anexos, Latest e branches.

[Autorização após a norma](../../requests/FT-045/adendo-02.md) de 31/12/2026 SHA-256 CA79C092658A568E974AB3ADD7739F61F1CC1CE4C664A89B72276D755BA64690. Escopo confirmado pelo chat, publicar 0.6.0-beta em jcempro/WhatSend público com commits da dev, notas e anexos, Latest e convergência com main. Base de comparação com 224 testes aprovados.

Resultado nos commits 86038a6 e 38ebbf4. A raiz HTTP abre a v4 com a API do executor. O ZIP preserva as interfaces clássicas e os dois nomes do editor offline. As quatro projeções compartilham a fonte. O laboratório não acompanha o produto.

Em 31/12/2026 a suíte local aprovou 226 testes, sem falhas ou omissões. O Chromium abriu a raiz com servidor HTTP e cliente WhatsApp controlado, conferiu lista vazia, dois registros importados, um filtrado, ajustes temporários e uma única chamada. Rejeitou repetição após o término e troca de sessão. O verificador de edições cobriu intercâmbio de pacote v1, Fone, CRLF, Markdown, telefone e colisão de rascunhos. Pré-validação CLI com dois contatos. Auditoria npm sem alertas. Ensaio de instalação e validação da distribuição aprovado. A montagem oficial repete a validação na revisão versionada. Nenhuma mensagem externa ou autenticação pessoal fez parte do ensaio.
