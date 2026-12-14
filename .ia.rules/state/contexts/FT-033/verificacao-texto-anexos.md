# FT-033 — texto e anexos

Revisão do supervisor a partir de `fontes-texto-anexos.txt`, dos diffs contra os pais e do código em execução.

| Linha do RCF | Vínculo | Prova |
| --- | --- | --- |
| 92 | `844ba6b`, `src/template.js` | `applyTemplate` (61) e `normalizeTemplateText` (314) introduzem a decodificação de entidades. O parser (423) preserva os trechos textuais por recorte. Esse último comportamento já existia em `314ef82:main.js` (406 e 617). Um controle com lista, citação, itálico, destaque, emoji, coluna e entidade confirmou a saída textual esperada tanto na renderização quanto na separação das partes. |
| 96 | `314ef82`, `main.js` | `parseTemplateParts` (406) cria uma peça de mídia para a marcação de anexo. `sendRenderedTemplate` (617) resolve o caminho e envia a mídia na posição da peça. |
| 98 | `314ef82`, `main.js` | `isUrl` (445) reconhece HTTP e HTTPS. Para fontes locais, `resolveLocalMediaPath` (491) preserva o absoluto e resolve o relativo a partir da pasta do modelo. |
| 100 | `8edc1c6`, `src/media.js` | `buildLocalMediaCandidates` (88) retorna um único candidato absoluto ou resolve o relativo pelos diretórios do modelo e de fallback. A base explícita da GUI precede o caminho físico do modelo temporário. `getMediaFallbackDirs` (122) fornece a raiz; `resolveLocalMediaPath` (68) escolhe o primeiro arquivo existente. |
| 102 | `314ef82`, `main.js` | `validateTemplateMediaReferences` (599) encaminha ausência de arquivo para a pré-validação que interrompe a execução. `PATHS.mediaCacheDir` usa `os.tmpdir()`. `resolveMediaPath` (507) consulta o mapa da execução e `downloadMediaUrl` (525) reutiliza o arquivo em disco identificado pelo hash da URL. O teste com servidor HTTP local confirmou um único download. |

Sete testes focais passaram. O teste de cache exigiu loopback autorizado após `EACCES` no sandbox. O controle adicional de preservação de Markdown passou.
