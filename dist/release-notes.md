# Rastreio

`070636576209084a4d4c203ef434dac4169c2072 → dade7865cb5d57f4a7c5c8901dd709c32d7f93be`

# Melhorias

- Baixe o editor offline pelo botão ao lado de Desligar ou pelo arquivo HTML da release. As duas opções entregam o mesmo editor incluído no ZIP.
- Use `${remetente}` nos modelos da GUI Node e confira a representação na prévia. O editor offline permite preparar modelos e listas sem conexão.
- Os controles de pacote, a seleção de texto e a navegação por teclado na grade de clientes foram revisados nos dois editores.

# Correções

- A campanha identifica a consulta ao número e ao histórico. Uma consulta que excede o prazo pode ser interrompida, e um histórico indisponível permite continuar com contexto vazio.
- Áudio Ogg/Opus é reconhecido com extensões .ogg e .opus. O histórico de enviados exige o identificador devolvido pelo WhatsApp.
- A pré-validação de anexos libera os controles após erro. A gestão de sessões e o encerramento do navegador receberam correções de compatibilidade.
- Atualizações de dependências eliminaram os alertas identificados pela auditoria npm do projeto.
