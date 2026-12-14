# Issue #2 — inventário local das dependências

Em 14/12/2026, o cruzamento do lockfile de SHA-256 `cd9c638eddf8d290e8cc0c3e2a5e2ecbe48643c94c479406b29e6b6b6d9eb43c` com o cache de auditoria do projeto identificou 24 pacotes com versões coincidentes. Para cada entrada `security-advisory` de `.runtime/npm-audit/_cacache`, a leitura conferiu o SHA-512 do conteúdo e comparou a versão fixada com a lista `vulnerableVersions`. As 44 correspondências distintas pelo ID do cache incluem 24 avisos com URL e 20 associações de dependência. Uma mesma versão pode aparecer em várias linhas. A severidade e a faixa abaixo são as registradas no cache.

O relatório citado na issue e a coleta anterior no início da FT têm datas e bases distintas. O inventário abaixo orienta a avaliação por cadeia e não substitui a atualização da auditoria nem comprova uso do código afetado em produção. A revisão automática bloqueou a consulta online por envolver o envio do inventário do lockfile ao registro npm. O manifesto e o lockfile permanecem na linha de base auditada neste levantamento.

| Pacote | Versão no lock | Severidade | Aviso ou origem da associação | Faixa no cache |
| --- | --- | --- | --- | --- |
| @puppeteer/browsers | 2.13.0 | alta | via extract-zip | `<=2.13.2` |
| @puppeteer/browsers | 2.13.0 | alta | via proxy-agent | `1.4.0 - 2.13.2` |
| archiver | 7.0.1 | moderada | via zip-stream | `7.0.0 - 7.0.1` |
| archiver | 7.0.1 | moderada | via archiver-utils | `7.0.0 - 7.0.1` |
| archiver-utils | 5.0.2 | moderada | via glob | `>=5.0.1` |
| basic-ftp | 5.3.1 | moderada | [GHSA-5pm8-86m8-9m6r](https://github.com/advisories/GHSA-5pm8-86m8-9m6r) | `<=6.2.3` |
| basic-ftp | 5.3.1 | alta | [GHSA-c475-qrg2-pj4r](https://github.com/advisories/GHSA-c475-qrg2-pj4r) | `<=6.2.0` |
| basic-ftp | 5.3.1 | moderada | [GHSA-r4jh-29pc-gfqr](https://github.com/advisories/GHSA-r4jh-29pc-gfqr) | `<=6.2.2` |
| brace-expansion | 5.0.9 | moderada | [GHSA-q2hr-2g5m-vwhr](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr) | `>=4.0.0 <5.0.12` |
| brace-expansion | 5.0.9 | alta | [GHSA-qhr7-859c-m2p7](https://github.com/advisories/GHSA-qhr7-859c-m2p7) | `>=4.0.0 <5.0.11` |
| brace-expansion | 5.0.9 | alta | [GHSA-6j4f-fj2g-mc7p](https://github.com/advisories/GHSA-6j4f-fj2g-mc7p) | `>=4.0.0 <5.0.10` |
| chromium-bidi | 14.0.0 | alta | via zod | `0.5.13 - 157.0.8081-0` |
| csv-parse | 7.0.1 | moderada | [GHSA-8cw4-87c7-c6xx](https://github.com/advisories/GHSA-8cw4-87c7-c6xx) | `<7.0.2` |
| extract-zip | 2.0.1 | alta | [GHSA-7pqw-9j4j-h8q3](https://github.com/advisories/GHSA-7pqw-9j4j-h8q3) | `<=2.0.1` |
| extract-zip | 2.0.1 | alta | [GHSA-jmr9-qjv8-65gv](https://github.com/advisories/GHSA-jmr9-qjv8-65gv) | `<=2.0.1` |
| get-uri | 8.0.1,6.0.5 | alta | via basic-ftp | `5.0.0 - 8.0.1` |
| glob | 13.0.6 | moderada | [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | `>=13.0.5 <=14.0.5` |
| glob | 13.0.6 | moderada | [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) | `<=14.0.5` |
| glob | 13.0.6 | moderada | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | `>=9.0.0 <13.0.7` |
| glob | 13.0.6 | moderada | via minimatch | `9.0.0 - 13.0.7` |
| ip-address | 10.3.1 | moderada | [GHSA-j6r3-76f7-8jcv](https://github.com/advisories/GHSA-j6r3-76f7-8jcv) | `<=10.7.0` |
| ip-address | 10.3.1 | moderada | [GHSA-h3mg-xc3c-68pw](https://github.com/advisories/GHSA-h3mg-xc3c-68pw) | `<=10.7.0` |
| ip-address | 10.3.1 | moderada | [GHSA-2vr4-cq9g-pvrc](https://github.com/advisories/GHSA-2vr4-cq9g-pvrc) | `>=10.2.0 <=10.5.0` |
| ip-address | 10.3.1 | moderada | [GHSA-rpw4-54j3-4h4q](https://github.com/advisories/GHSA-rpw4-54j3-4h4q) | `<=10.5.0` |
| ip-address | 10.3.1 | moderada | [GHSA-rxp7-6hxx-x8q5](https://github.com/advisories/GHSA-rxp7-6hxx-x8q5) | `<=10.7.3` |
| js-yaml | 4.3.1 | alta | [GHSA-2883-xcg3-v3hh](https://github.com/advisories/GHSA-2883-xcg3-v3hh) | `>=4.0.0 <4.3.2` |
| minimatch | 10.2.6 | moderada | [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | `>=7.4.0 <=11.0.7` |
| minimatch | 10.2.6 | moderada | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) | `>=7.0.0 <11.0.1` |
| pac-proxy-agent | 9.1.0,7.2.0 | alta | via get-uri | `6.0.0 - 9.1.0` |
| proxy-agent | 8.0.2,6.5.0 | alta | via pac-proxy-agent | `6.0.0 - 8.0.2` |
| puppeteer | 24.38.0 | alta | via chromium-bidi | `23.0.0 - 25.12.0` |
| puppeteer | 24.38.0 | alta | via puppeteer-core | `19.8.4 - 24.43.1` |
| puppeteer | 24.38.0 | alta | via @puppeteer/browsers | `19.8.1 - 24.43.1` |
| puppeteer-core | 24.38.0 | alta | via @puppeteer/browsers | `19.8.4 - 24.43.1` |
| puppeteer-core | 24.38.0 | alta | via chromium-bidi | `22.5.0 - 25.12.0` |
| readdir-glob | 3.0.0 | moderada | via minimatch | `2.0.0 - 3.0.0` |
| terser | 5.49.0 | moderada | [GHSA-6jpm-p5cq-9q44](https://github.com/advisories/GHSA-6jpm-p5cq-9q44) | `>=5.0.0 <5.51.3` |
| unzipper | 0.12.3 | alta | [GHSA-2756-j7rr-9464](https://github.com/advisories/GHSA-2756-j7rr-9464) | `<=0.12.4` |
| whatsapp-web.js | 1.34.7 | alta | via unzipper | `>=1.18.0-alpha.0` |
| whatsapp-web.js | 1.34.7 | alta | via puppeteer | `1.34.4 - 1.34.8` |
| whatsapp-web.js | 1.34.7 | moderada | via archiver | `1.34.7 - 1.34.8` |
| ws | 8.21.1 | alta | [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) | `>=8.0.0 <8.23.0` |
| zip-stream | 6.0.1 | moderada | via archiver-utils | `6.0.0 - 6.0.1` |
| zod | 3.25.76 | alta | [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) | `<4.6.6` |

O aviso de `csv-parse` informa a faixa anterior a 7.0.2. O manifesto admite essa correção pela regra `^7.0.0`. A consulta offline à versão 7.0.2 no cache do projeto retornou `ENOTCACHED`. A atualização exige resolver o artefato, validar a integridade e testar as entradas CSV do produto. As demais linhas também precisam de verificação de compatibilidade, inclusive os overrides de glob e minimatch. Nenhuma vulnerabilidade está marcada como resolvida por este inventário.

## Dependências diretas que introduzem os pacotes inventariados

A consulta local `npm ls --all --json --long` terminou com código 0. O cruzamento por nome, versão e caminho físico alcançou os 24 nomes da tabela. Alguns pacotes transitivos aparecem em mais de uma cadeia.

| Dependência direta | Escopo | Pacotes do inventário alcançados |
| --- | --- | --- |
| csv-parse | Produção | csv-parse 7.0.1 |
| proxy-agent | Produção | proxy-agent 8.0.2, pac-proxy-agent 9.1.0, get-uri 8.0.1, basic-ftp e ip-address |
| whatsapp-web.js | Produção | whatsapp-web.js, puppeteer, puppeteer-core, @puppeteer/browsers, chromium-bidi, zod, ws, extract-zip, unzipper, proxy-agent 6.5.0, pac-proxy-agent 7.2.0, get-uri 6.0.5, basic-ftp, ip-address, archiver, archiver-utils, zip-stream, readdir-glob, glob, minimatch, brace-expansion e js-yaml |
| terser | Desenvolvimento e build | terser 5.49.0 |

O cache interno `.runtime/npm-cache-ft017` contém os 171 tarballs distintos requeridos para instalar o lockfile de produção no Windows. A instalação limpa offline do distribuidor confirmou os bytes necessários à versão atual. A listagem dos quatro caches internos não localizou o tarball corrigido de csv-parse 7.0.2. Consultar avisos atualizados e corrigir o lockfile permanecem pendentes.

## Auditoria autorizada e resultado de aa4e1f7

Em 14/12/2026 o desenvolvedor autorizou o envio do inventário e o download das correções em `registry.npmjs.org`. A auditoria online do lockfile de `ab756bb` contou 24 nomes de pacotes, com 9 ocorrências moderadas e 15 altas. Os arquivos JSON da coleta original, do candidato aceito e do ZIP estão em `.runtime/req-20261213-001/issue2-deps/{before.json,audit-final.json,audit-zip.json}`. O npm informou sete nomes na árvore final, todos de severidade alta. A auditoria independente de produção do ZIP identificou exatamente os mesmos nomes e severidades.

| Cadeia e exposição no produto | Correção e resultado |
| --- | --- |
| csv-parse lê os registros de entrada. Terser processa JavaScript no build. | csv-parse 7.0.3 e terser 5.51.4 saíram do relatório. |
| proxy-agent e a infraestrutura de proxy do navegador resolvem destinos e configurações de transporte. | As cadeias usam basic-ftp 6.2.6, ip-address 10.7.7 e get-uri 6.0.5/8.0.2. Saíram do relatório basic-ftp, ip-address, get-uri, pac-proxy-agent e proxy-agent. |
| Os pacotes opcionais de arquivos chegam por whatsapp-web.js. A aplicação usa LocalAuth. | As resoluções de readdir-glob 4.0.0, glob 15.0.3, minimatch 11.0.13, brace-expansion 5.1.4 e unzipper 0.12.5 eliminaram esses cinco nomes e os avisos herdados em archiver, archiver-utils e zip-stream. A operação de glob em um arquivo conhecido gerou um ZIP. |
| Ferramentas do navegador e conexão usam js-yaml e ws. | As versões 4.3.3 e 8.23.2, respectivamente, saíram do relatório. |

### Sete ocorrências altas residuais

| Origem direta do aviso | Propagação, exposição e mitigação avaliada |
| --- | --- |
| extract-zip 2.0.1, dois avisos envolvendo extração, ambos afetando até 2.0.1. O registro ainda indica essa versão como a última. | Alcança @puppeteer/browsers 2.13.0 pelo provisionamento do navegador. A instalação comum tem `skipDownload` e o produto aceita um executável local. O provisionamento explícito continua exposto à dependência. |
| zod 3.25.76, esgotamento de memória na validação de coleções, faixa anterior a 4.6.6. | chromium-bidi 14 requer zod 3.x no protocolo de automação. A entrada CSV usa csv-parse. Substituir diretamente zod por 4.x ultrapassa o contrato da biblioteca consumidora. |
| Avisos herdados | extract-zip, @puppeteer/browsers, zod e chromium-bidi, junto com puppeteer, puppeteer-core e whatsapp-web.js, formam os sete nomes restantes. O cliente está em 1.34.8 e declara Puppeteer 24.38.0. |

Em diretório isolado, os overrides experimentais para Puppeteer 25.19.0 e 26.1.0 zeraram a auditoria. Ambas as versões retiram o método `Browser.isConnected()` usado pelo cliente e tornam assíncrona a descoberta de executável que o produto usa de forma síncrona. Na 25.19.0, um teste com o Chrome real e aba vazia chamou `Client.destroy()` e verificou que o navegador continuava conectado. Fechá-lo explicitamente ao fim do teste preservou o ambiente. A versão 26.1.0 abriu uma página local, mas também retirou o método exigido. A árvore entregue preserva o motor 24.38.0. Reavaliar as duas cadeias quando houver correção compatível ou uma integração que comprove abertura, encerramento, logout e persistência das sessões.

### Suíte e distribuição

A suíte com a árvore instalada passou em 191/191, sem saltos. A regressão adicional inicializou o cliente com LocalAuth e Chrome, verificou a aba vazia antes da autenticação e confirmou que o encerramento desconectou o navegador. A verificação do consumidor aprovou a governança. As verificações de atribuições e ícones aprovaram 175 registros e 42 ícones. O lockfile do checkout tem SHA-256 `1b3cb4c10e2a0c795f02c9312354dc19ff43dd94eb7e2b2af87e5081966f8137`.

O ZIP de `aa4e1f7` está em `.runtime/req-20261213-001/produto-aa4e1f7/dist/WhatSend-v0.4.0-beta.zip`, SHA-256 `d98c0bad6c3322a75837dd7ede3c2960381f360f87a46e6fbaf51707d2949f20`. Os 75 arquivos extraídos conferiram com a saída do build. O validador oficial instalou 175 pacotes offline a partir do lockfile de distribuição e a CLI pré-validou um cliente sintético. O lockfile extraído tem SHA-256 `584042885b3cc68cb534764e0d180fb33d99274d435a5d7ba8be2ebc9d541b7d`.

## Correção das duas cadeias em 90b7ad1

O npm retornou zero ocorrências no lockfile do projeto e no lockfile de produção extraído do ZIP em 14/12/2026. O Puppeteer usado pela aplicação, pelo cliente whatsapp-web.js 1.34.8 e pelo provisionador é o mesmo 25.19.0. A árvore removeu extract-zip e passou a usar zod 4.6.7, chromium-bidi 157.0.8090-0 e @puppeteer/browsers 3.3.0. As 24 ocorrências iniciais, incluindo as sete altas da etapa anterior, deixaram os dois relatórios. O motor exige Node.js 22.12.0 ou superior.

A integração fornece ao cliente a consulta de conexão esperada durante destroy e logout usando o estado atual do navegador. Em Chrome local, o teste abriu um perfil temporário, encerrou o navegador, reabriu o mesmo perfil e conectou o cliente pelo endpoint local. O logout com página sintética desconectou o navegador e removeu o perfil. A suíte passou em 192/192, sem saltos. A checagem da governança, dos 42 ícones e das 130 atribuições passou. O npm ainda classifica fluent-ffmpeg 2.1.3 como descontinuado.

O comando `npm run check:test` executou a pré-validação do produto com os dois registros do CSV e a imagem embutida no Markdown versionados. O parser aceita LF e CRLF após o encerramento do rodapé. Os testes também cobrem definições sem referência e texto indevido após o encerramento. O ZIP passou no validador oficial, e seus 75 arquivos conferiram em SHA-256 com o build. Uma segunda instalação da cópia extraída, com cache npm vazio e scripts de instalação habilitados, instalou 130 pacotes de produção, manteve vazio o cache de navegador e pré-validou os dois registros.

ZIP local de `90b7ad1` em `.runtime/req-20261213-001/produto-90b7ad1/dist/WhatSend-v0.4.0-beta.zip`, SHA-256 `f3291cfe6de4a1d8a96b57933243647926e4d57749fe3c625f7ca2eafa8387fd`. As coletas finais estão em `.runtime/req-20261213-001/issue2-deps/audit-verified.json` e `audit-zip-verified.json`.
