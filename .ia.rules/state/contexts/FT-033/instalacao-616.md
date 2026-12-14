# Instalação sem download implícito de navegador

A linha 616 exige que `npm install`, `npm ci` e `npm update` funcionem em Windows, Linux e macOS sem depender do download de Chromium pelo pós-instalação de Puppeteer. Exige também configuração oficial versionada, provisionamento explícito por `npm run browser:ensure` e ausência de dependência direta redundante de `puppeteer-core`.

O commit `944121e` introduziu `.puppeteerrc.cjs`, ajustou manifesto e lockfile e incluiu o prefixo da configuração no construtor da distribuição. O manifesto atual conserva o script `browser:ensure`. O lockfile fixa `whatsapp-web.js` em 1.34.7 e sua dependência `puppeteer` em 24.38.0. O projeto não declara `puppeteer-core` como dependência direta.

No Windows, um processo Node novo removeu do próprio ambiente todas as variáveis com prefixo `PUPPETEER_` antes de carregar o resolvedor oficial instalado. O resolvedor na raiz retornou `skipDownload=true` para a política geral, Chrome e Chrome Headless Shell. O resolvedor do aplicativo localizou um executável de Chrome já instalado. O teste de instalação da suíte passou.

A CI declarada roda `npm ci` em Ubuntu com `PUPPETEER_SKIP_DOWNLOAD=true`. A fixture de build anterior omitiu a configuração já na entrada. Sua ausência na saída dessa fixture não comprova omissão pelo build do produto. Os ensaios desta unidade não executaram a matriz de três comandos nos três sistemas nem iniciaram um cliente WhatsApp.
