# Verificação de Normalização — FT-033

## Linha 58 de RCF.md (Quebras de linha)

**Requisito:** Quebras de linha de Windows (`CRLF`), Linux/macOS (`LF`), `CR` isolado e separadores Unicode devem ser normalizados para `LF` antes do envio.

**Evidência de implementação:**
- Commit `a752b916fb71ede22b51b90c7079a4cf82dd88d0` introduz `normalizeTemplateText` com:
  - `.replace(/\r\n/g, "\n")` (CRLF → LF)
  - `.replace(/\r/g, "\n")` (CR isolado → LF)
  - `.replace(/[\u2028\u2029]/gu, "\n")` (separadores Unicode → LF)
- A revisão do código histórico confirma a normalização na entrada de `applyTemplate` e `parseTemplateParts`.
- Teste `normaliza quebras Windows/Linux para envio sem remover recuos` valida preservação de recuos e normalização de `\r\n`, `\r`, `\u2028`, `\u2029`.

Em `test/rcf.test.js`, o teste grava um modelo que mistura CRLF, CR isolado e os dois separadores Unicode. Compara o conteúdo carregado por `loadTemplate` e a saída de `applyTemplate` com as strings esperadas em LF, incluindo o recuo. Uma asserção adicional verifica a tabulação.

---

## Linha 60 de RCF.md (Entidades HTML)

**Requisito:** Entidades HTML numéricas e nomeadas comuns devem ser convertidas para caracteres Unicode reais antes do envio.

**Evidência de implementação:**
- Commit `844ba6ba98143a82509f15e0ed326b52b4196c3e` introduz:
  - `HTML_NAMED_ENTITIES` com mapeamento para entidades nomeadas comuns (`&amp;`, `&lt;`, `&nbsp;`, `&ccedil;`, etc.).
  - `decodeHtmlEntities` que converte entidades nomeadas e numéricas (hexadecimal e decimal).
  - `decodeCodePoint` para validação segura de pontos de código Unicode.
  - Aplicação em `applyTemplate` (no valor do registro) e `expressionResultToString`.
- O teste `converte entidades HTML para caracteres reais antes do envio` verifica, entre outros exemplos, `&#x20;`, `&#32;`, `&nbsp;`, `&amp;`, `&lt;` e `&#xE3;`. A entrada da coluna `extra` contém `&#231;` e a saída esperada contém `ç`. A entidade nomeada `&ccedil;` consta da tabela do commit.

O teste `converte entidade HTML em caminho de anexo antes de interpretar markdown` verifica que `parseTemplateParts` produz uma peça de mídia com `&` na URL recebida como `&amp;`. O código histórico de `844ba6b` decodifica o texto durante a normalização, antes da interpretação da marcação de mídia.
