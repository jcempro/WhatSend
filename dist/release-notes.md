# Rastreio

`480dc054b5aec66e960f9d33322eabdd9702a13a → 8a041095afd0edc8cdf92696f1a1135af27f8970`

# Melhorias

- O WhatSend 0.6.0-beta abre a v4 no executor e no editor offline. A interface clássica continua disponível em `/classico` e no ZIP.
- A revisão mostra a sessão ativa, os contatos selecionados pelo filtro e as mensagens. O envio real exige confirmação. A tela Atividade permite acompanhar, interromper e baixar o registro.
- É possível abrir arquivos e modelos do servidor, preparar pacotes sem conexão e manter ajustes separados por sessão ou execução.
- As duas edições preservam a leitura dos pacotes antigos. O executor começa sem destinatários de exemplo.

# Correções

- O envio usa a seleção revisada e recusa uma sessão divergente. A limpeza do histórico exige confirmação adicional na v4.
- Os ajustes temporários da campanha respeitam os limites do produto e não alteram os de outras tarefas.
- O versionamento segue SemVer. A verificação de atualizações compara corretamente prévias como beta.2 e beta.10.
