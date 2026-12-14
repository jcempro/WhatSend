// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido "AS IS", sem garantias de qualquer tipo.

const { createHash } = require("node:crypto");
const {
  TEMPLATE_VARIANT_MIN_LENGTH,
} = require("./config");
const {
  evaluateExpression,
  isSimpleIdentifierExpression,
  parseExpression,
} = require("./expression");
const {
  buildCaseInsensitiveDataMap,
  formatNameForMessage,
  normalizeFieldName,
} = require("./utils");
const { MAX_EMBEDDED_ATTACHMENT_BYTES, getMediaCapability } = require("./media-capabilities");
const {
  SENDER_PREVIEW_EXAMPLE,
  appendSenderSpacing,
  splitAttachmentFooter,
  isSenderExpression,
  validateSender,
} = require("./template-contract");

const HTML_NAMED_ENTITIES = new Map([
  ["amp", "&"],
  ["apos", "'"],
  ["cent", "¢"],
  ["copy", "©"],
  ["euro", "€"],
  ["gt", ">"],
  ["hellip", "..."],
  ["laquo", "«"],
  ["lt", "<"],
  ["mdash", "—"],
  ["nbsp", " "],
  ["ndash", "–"],
  ["quot", "\""],
  ["raquo", "»"],
  ["reg", "®"],
  ["aacute", "á"],
  ["agrave", "à"],
  ["acirc", "â"],
  ["atilde", "ã"],
  ["auml", "ä"],
  ["ccedil", "ç"],
  ["eacute", "é"],
  ["ecirc", "ê"],
  ["iacute", "í"],
  ["oacute", "ó"],
  ["ocirc", "ô"],
  ["otilde", "õ"],
  ["uacute", "ú"],
  ["uuml", "ü"],
  ["Aacute", "Á"],
  ["Agrave", "À"],
  ["Acirc", "Â"],
  ["Atilde", "Ã"],
  ["Auml", "Ä"],
  ["Ccedil", "Ç"],
  ["Eacute", "É"],
  ["Ecirc", "Ê"],
  ["Iacute", "Í"],
  ["Oacute", "Ó"],
  ["Ocirc", "Ô"],
  ["Otilde", "Õ"],
  ["Uacute", "Ú"],
  ["Uuml", "Ü"],
]);
const POSTING_SPLIT_MARKER = "$postagem$";
const POSTING_SPLIT_HAS_MARKER_PATTERN = /\$postagem\$/iu;
const POSTING_SPLIT_INLINE_PATTERN = /\$postagem\$/giu;
const POSTING_SPLIT_LINE_PATTERN = /(?:^|\n)[ \t]*\$postagem\$[ \t]*(?:\n|$)/giu;
const NON_PRINTABLE_EXCESS_PATTERN = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/gu;

function applyTemplate(template, data, options = {}) {
  const missingVariables = new Set();
  const dataMap = buildCaseInsensitiveDataMap(data);
  const reservedMap = buildCaseInsensitiveDataMap(options.reserved || {});
  const senderRecord = reservedMap.get("remetente");
  const senderValidation = validateSender(senderRecord ? senderRecord.value : "");
  const evaluationReserved = {
    ...Object.fromEntries(Object.entries(options.reserved || {}).filter(
      ([key]) => normalizeFieldName(key) !== "remetente",
    )),
    ...(senderValidation.valid ? { remetente: senderValidation.rendered } : {}),
  };
  const normalizedTemplate = parseEmbeddedTemplate(template).content;

  const rendered = replaceDayPeriodMarkers(
    replaceTemplateExpressions(normalizedTemplate, (expression, context) => {
      const key = normalizeNestedTemplateExpression(String(expression).trim());
      let ast;

      try {
        ast = parseExpression(key);
      } catch (err) {
        notifyMissingTemplateVariable(key, missingVariables, options);
        return options.preserveUnresolved ? context.marker : "";
      }

      if (isSimpleIdentifierExpression(ast)) {
        const normalizedKey = normalizeFieldName(key.replace(/^\$/, ""));
        if (isSenderExpression(normalizedKey)) {
          if (!senderValidation.valid) {
            notifyMissingTemplateVariable(normalizedKey, missingVariables, options);
            return options.preserveUnresolved ? context.marker : "";
          }
          return appendSenderSpacing(senderValidation.rendered, context.followingText);
        }
        const reserved = reservedMap.get(normalizedKey);
        if (reserved) {
          return decodeHtmlEntities(reserved.value ?? "");
        }
        const record = dataMap.get(normalizedKey);

        if (!record) {
          notifyMissingTemplateVariable(key, missingVariables, options);
          return options.preserveUnresolved ? context.marker : "";
        }

        const value = decodeHtmlEntities(record.value ?? "");
        return normalizedKey === "nome" ? formatNameForMessage(value) : value;
      }

      try {
        let missingExpressionField = false;
        const result = evaluateExpression(ast, data, {
          conversation: options.conversation,
          identifierMode: "field",
          onMissingField: (field) => {
            missingExpressionField = true;
            notifyMissingTemplateVariable(field, missingVariables, options);
          },
          recentConversationMinutes: options.recentConversationMinutes,
          reserved: evaluationReserved,
        });

        return options.preserveUnresolved && missingExpressionField
          ? context.marker
          : expressionResultToString(result.value);
      } catch (err) {
        notifyMissingTemplateVariable(key, missingVariables, options);
        return options.preserveUnresolved ? context.marker : "";
      }
    }),
    options.now || new Date(),
  );

  return normalizeTemplateText(rendered);
}

function replaceTemplateExpressions(template, callback) {
  let result = "";
  let index = 0;

  while (index < template.length) {
    if (template[index] !== "$" || template[index + 1] !== "{") {
      result += template[index];
      index += 1;
      continue;
    }

    const start = index;
    index += 2;
    let depth = 1;
    let expression = "";

    while (index < template.length) {
      if (template[index] === "$" && template[index + 1] === "{") {
        depth += 1;
        expression += "${";
        index += 2;
        continue;
      }

      if (template[index] === "}") {
        depth -= 1;

        if (depth === 0) {
          index += 1;
          result += callback(expression, {
            followingText: template.slice(index),
            marker: template.slice(start, index),
          });
          break;
        }
      }

      expression += template[index];
      index += 1;
    }

    if (depth !== 0) {
      result += template.slice(start);
      break;
    }
  }

  return result;
}

/** Renderiza somente valores seguros, preservando literalmente toda notação irresolúvel. */
function renderTemplatePreview(template, data = {}, options = {}) {
  const senderValidation = validateSender(options.sender);
  return applyTemplate(template, data, {
    ...options,
    preserveUnresolved: true,
    reserved: {
      ...Object.fromEntries(Object.entries(options.reserved || {}).filter(
        ([key]) => normalizeFieldName(key) !== "remetente",
      )),
      remetente: senderValidation.valid
        ? senderValidation.normalized
        : SENDER_PREVIEW_EXAMPLE,
    },
  });
}

function inspectTemplateSyntax(template) {
  const source = parseEmbeddedTemplate(template).content;
  const issues = [];
  const reportedBareBracePositions = new Set();
  let index = 0;

  while (index < source.length) {
    if (source[index] === "$" && source[index + 1] === "{") {
      const result = readTemplateExpression(source, index);

      if (!result.closed) {
        issues.push(buildTemplateSyntaxIssue(
          "UNCLOSED_TEMPLATE_EXPRESSION",
          source,
          index,
          "Marcador ${...} aberto e não fechado.",
        ));
        index += 2;
        continue;
      }

      const expression = result.expression.trim();

      if (!expression) {
        issues.push(buildTemplateSyntaxIssue(
          "EMPTY_TEMPLATE_EXPRESSION",
          source,
          index,
          "Marcador ${...} vazio.",
        ));
      } else {
        try {
          parseExpression(normalizeNestedTemplateExpression(expression));
        } catch (err) {
          issues.push(buildTemplateSyntaxIssue(
            "INVALID_TEMPLATE_EXPRESSION",
            source,
            index,
            `Expressão inválida em \${...}: ${err.message}`,
          ));
        }
      }

      index = result.nextIndex;
      continue;
    }

    if (source[index] === "{") {
      const closingIndex = findBareBraceClosingIndex(source, index);

      if (closingIndex !== -1 && !reportedBareBracePositions.has(index)) {
        reportedBareBracePositions.add(index);
        issues.push(buildTemplateSyntaxIssue(
          "BRACES_WITHOUT_DOLLAR",
          source,
          index,
          "Trecho entre chaves sem '$' antes. Se for variável, use ${campo}.",
        ));
        index = closingIndex + 1;
        continue;
      }
    }

    if (source[index] === "}") {
      issues.push(buildTemplateSyntaxIssue(
        "UNMATCHED_CLOSING_BRACE",
        source,
        index,
        "Chave '}' sem abertura correspondente.",
      ));
    }

    index += 1;
  }

  return issues;
}

function readTemplateExpression(source, start) {
  let index = start + 2;
  let depth = 1;
  let expression = "";

  while (index < source.length) {
    if (source[index] === "$" && source[index + 1] === "{") {
      depth += 1;
      expression += "${";
      index += 2;
      continue;
    }

    if (source[index] === "}") {
      depth -= 1;

      if (depth === 0) {
        return {
          closed: true,
          expression,
          nextIndex: index + 1,
        };
      }
    }

    expression += source[index];
    index += 1;
  }

  return {
    closed: false,
    expression,
    nextIndex: source.length,
  };
}

function findBareBraceClosingIndex(source, start) {
  for (let index = start + 1; index < source.length; index += 1) {
    const char = source[index];

    if (char === "\n" || char === "{") {
      return -1;
    }

    if (char === "}") {
      return index;
    }
  }

  return -1;
}

function buildTemplateSyntaxIssue(code, source, index, message) {
  const location = getLineColumn(source, index);
  return {
    code,
    column: location.column,
    line: location.line,
    message,
    snippet: getLineSnippet(source, index),
  };
}

function getLineColumn(source, index) {
  const before = source.slice(0, index);
  const lines = before.split("\n");
  return {
    column: lines[lines.length - 1].length + 1,
    line: lines.length,
  };
}

function getLineSnippet(source, index) {
  const start = source.lastIndexOf("\n", index - 1) + 1;
  const endIndex = source.indexOf("\n", index);
  const end = endIndex === -1 ? source.length : endIndex;
  return source.slice(start, end).trim().slice(0, 160);
}

function normalizeTemplateText(text) {
  const normalized = normalizeTemplateLineBreaks(String(text || "")
    .replace(/^\ufeff/u, "")
  );

  return normalizeTemplateLineBreaks(decodeHtmlEntities(normalized));
}

function normalizeTemplateLineBreaks(text) {
  return String(text || "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[\u2028\u2029]/gu, "\n");
}

function decodeHtmlEntities(text) {
  return String(text || "")
    .replace(/&([a-z][a-z0-9]+);/gi, (match, name) => {
      if (HTML_NAMED_ENTITIES.has(name)) {
        return HTML_NAMED_ENTITIES.get(name);
      }

      const lowerName = name.toLocaleLowerCase("en-US");
      return HTML_NAMED_ENTITIES.has(lowerName)
        ? HTML_NAMED_ENTITIES.get(lowerName)
        : match;
    })
    .replace(
      /&#x([0-9a-f]{1,6});|&#x([0-9a-f]{1,6})(?=$|[^\p{L}\p{N}])/giu,
      (match, withSemicolon, withoutSemicolon) =>
        decodeCodePoint(withSemicolon || withoutSemicolon, 16, match),
    )
    .replace(
      /&#([0-9]{1,7});|&#([0-9]{1,7})(?=$|[^\p{L}\p{N}])/gu,
      (match, withSemicolon, withoutSemicolon) =>
        decodeCodePoint(withSemicolon || withoutSemicolon, 10, match),
    );
}

function decodeCodePoint(value, radix, fallback) {
  const codePoint = Number.parseInt(value, radix);

  if (
    !Number.isInteger(codePoint) ||
    codePoint < 0 ||
    codePoint > 0x10ffff ||
    (codePoint >= 0xd800 && codePoint <= 0xdfff)
  ) {
    return fallback;
  }

  return codePoint === 0xa0 ? " " : String.fromCodePoint(codePoint);
}

function normalizeNestedTemplateExpression(expression) {
  return String(expression || "").replace(/\$\{([^{}]+)\}/g, "($1)");
}

function expressionResultToString(value) {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return "";
    }

    if (Number.isInteger(value)) {
      return String(value);
    }

    return value.toLocaleString("pt-BR", {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
      useGrouping: false,
    });
  }

  return decodeHtmlEntities(String(value));
}

function notifyMissingTemplateVariable(field, missingVariables, options = {}) {
  if (!missingVariables.has(field) && options.onMissingVariable) {
    options.onMissingVariable(field);
  }

  missingVariables.add(field);
}

function replaceDayPeriodMarkers(template, now = new Date()) {
  return String(template || "").replace(/\$diatarde\$/gi, (marker, offset) => {
    const phrase = Number(now.getHours()) >= 12 ? "boa tarde" : "bom dia";

    if (shouldCapitalizeDayPeriodMarker(template, offset)) {
      return phrase.replace(/^\p{L}/u, (letter) =>
        letter.toLocaleUpperCase("pt-BR"),
      );
    }

    return phrase;
  });
}

function shouldCapitalizeDayPeriodMarker(template, offset) {
  const before = String(template || "").slice(0, offset);
  return before.trim().length === 0 || /\.\s*$/.test(before);
}

function parseTemplateParts(renderedTemplate) {
  const source = parseEmbeddedTemplate(renderedTemplate).content;
  const parts = [];
  const mediaPattern = /!\[[^\]]*]\(([^)]+)\)/g;
  let lastIndex = 0;
  let match;

  while ((match = mediaPattern.exec(source)) !== null) {
    const text = source.slice(lastIndex, match.index);

    if (text.trim()) {
      parts.push({ type: "text", value: text });
    }

    parts.push({
      type: "media",
      source: normalizeMediaSource(match[1]),
      raw: match[0],
    });

    lastIndex = mediaPattern.lastIndex;
  }

  const tail = source.slice(lastIndex);

  if (tail.trim()) {
    parts.push({ type: "text", value: tail });
  }

  return parts;
}

function splitMessagePostings(renderedTemplate) {
  const source = parseEmbeddedTemplate(renderedTemplate).content;

  if (!POSTING_SPLIT_HAS_MARKER_PATTERN.test(source)) {
    const normalizedPosting = normalizeMessagePosting(source);
    return normalizedPosting.trim() ? [normalizedPosting] : [];
  }

  const normalizedSource = source.replace(
    POSTING_SPLIT_LINE_PATTERN,
    (match, offset) => (offset === 0 || match.endsWith("\n") ? POSTING_SPLIT_MARKER : `\n${POSTING_SPLIT_MARKER}`),
  );

  return normalizedSource
    .split(POSTING_SPLIT_INLINE_PATTERN)
    .map((part) => normalizeMessagePosting(part))
    .filter((part) => part.trim().length > 0);
}

function normalizeMessagePosting(posting) {
  const source = normalizeTemplateText(posting).replace(NON_PRINTABLE_EXCESS_PATTERN, "");
  const lines = source.split("\n");
  const normalizedLines = lines.map((line, index) => {
    const trimmedRight = line.replace(/[ \t]+$/u, "");
    const previousLine = index > 0 ? lines[index - 1] : "";
    const keepIntentionalIndent =
      /^ {4,}\S/u.test(trimmedRight) && previousLine.trim().length > 0;

    return keepIntentionalIndent ? trimmedRight : trimmedRight.replace(/^[ \t]+/u, "");
  });

  while (normalizedLines.length && !normalizedLines[0].trim()) {
    normalizedLines.shift();
  }

  while (normalizedLines.length && !normalizedLines[normalizedLines.length - 1].trim()) {
    normalizedLines.pop();
  }

  return normalizedLines.join("\n");
}

function normalizeMediaSource(source) {
  return String(source || "")
    .trim()
    .replace(/^<(.+)>$/, "$1")
    .replace(/^["'](.+)["']$/, "$1")
    .trim();
}

function splitTemplateVariants(template, minLength = TEMPLATE_VARIANT_MIN_LENGTH) {
  const source = parseEmbeddedTemplate(template).content;
  const parts = source.split(/^[ \t]*\^{3,}[ \t]*$/gmu);

  if (parts.length <= 1) {
    return [source];
  }

  const trimmed = parts.map((part) => part.trim());
  const valid = trimmed.every((part) => part.length >= minLength);

  return valid ? trimmed : [source];
}

// Os bundles antigos gravavam o arquivo diretamente no destino Markdown.
function expandLegacyAttachments(source) {
  if (!source.includes("](data:")) return source;
  const { content, footer } = splitAttachmentFooter(source);
  const definitions = new Map();
  const body = content.replace(/!\[([A-Za-z0-9._ -]+)\]\(data:([^;,()]*);base64,([^)]*)\)/gu, (_, name, type, data) => {
    const capability = getMediaCapability(name);
    const mime = capability && (!type || type === "application/octet-stream") ? capability.mime : type;
    if (!capability || capability.mime !== mime) throw new Error("MIME ou extensão não suportado no embedded: " + name);
    if (data.length > Math.ceil(MAX_EMBEDDED_ATTACHMENT_BYTES / 3) * 4 || !isStrictBase64(data)) {
      throw new Error("Tamanho ou Base64 inválido no anexo legado: " + name);
    }
    const id = "legacy-" + createHash("sha256").update(name).update("\0").update(data).digest("hex").slice(0, 56);
    definitions.set(id, "[id=" + id + "]\nname=" + name + "\nmime=" + mime + "\nencoding=base64\ndata=data:" + mime + ";base64," + data);
    return "![" + name + "](@embed:" + id + ")";
  });
  if (!definitions.size) return source;
  const prefix = footer ? footer.slice(0, footer.lastIndexOf("\n@@end")) : "@@embedded";
  return body + "\n\n" + prefix + "\n\n" + [...definitions.values()].join("\n\n") + "\n@@end";
}

function parseEmbeddedTemplate(template) {
  const source = expandLegacyAttachments(normalizeTemplateText(template));
  const startMarker = /^@@embedded[ \t]*$/gmu;
  const markers = [...source.matchAll(startMarker)];

  if (!markers.length) {
    return { attachments: new Map(), content: source };
  }

  if (markers.length !== 1) {
    throw new Error("Bloco @@embedded duplicado ou ambíguo.");
  }

  const start = markers[0].index;
  const content = source.slice(0, start).replace(/[ \t]*\n?$/u, "");
  const definitionText = source.slice(start);
  const endMatch = /\n@@end[ \t]*(?=\n|$)/u.exec(definitionText);

  if (!endMatch || definitionText.slice(endMatch.index + endMatch[0].length).trim() !== "") {
    throw new Error("Bloco @@embedded deve terminar o modelo com @@end.");
  }

  const body = definitionText
    .slice(0, endMatch.index)
    .replace(/^@@embedded[ \t]*\n?/u, "")
    .trim();
  const attachments = new Map();
  const definitions = body ? body.split(/\n[ \t]*\n+/u) : [];

  for (const definition of definitions) {
    const lines = definition.split("\n").filter((line) => line.trim());
    const header = /^\[id=([a-z][a-z0-9_-]{0,63})\]$/u.exec(lines.shift() || "");
    const fields = new Map();

    for (const line of lines) {
      const field = /^([a-z]+)=(.*)$/u.exec(line);
      if (!field || fields.has(field[1])) {
        throw new Error("Definição embedded inválida ou com campo duplicado.");
      }
      fields.set(field[1], field[2]);
    }

    if (!header || attachments.has(header[1])) {
      throw new Error("ID embedded inválido ou duplicado.");
    }

    const id = header[1];
    const name = fields.get("name") || "";
    const mime = fields.get("mime") || "";
    const encoding = fields.get("encoding") || "";
    const dataUri = fields.get("data") || "";
    const capability = getMediaCapability(name);

    if (fields.size !== 4 || !name || pathUnsafeName(name) || encoding !== "base64") {
      throw new Error(`Definição embedded inválida: ${id}.`);
    }
    if (!capability || capability.mime !== mime) {
      throw new Error(`MIME ou extensão não suportado no embedded: ${name}.`);
    }
    const data = parseEmbeddedDataUri(dataUri, mime, id);
    if (!isStrictBase64(data)) {
      throw new Error(`Base64 inválido no embedded: ${id}.`);
    }

    const bytes = Buffer.from(data, "base64");
    if (!bytes.length || bytes.length > MAX_EMBEDDED_ATTACHMENT_BYTES) {
      throw new Error(`Tamanho inválido no embedded: ${id}. Limite: ${MAX_EMBEDDED_ATTACHMENT_BYTES} bytes.`);
    }

    attachments.set(id, Object.freeze({ bytes, data, dataUri, id, mime, name }));
  }

  return { attachments, content };
}

function pathUnsafeName(name) {
  return /[\\/\u0000]/u.test(name) || name !== String(name).trim();
}

function isStrictBase64(value) {
  const normalized = String(value || "");
  return /^[A-Za-z0-9+/]+={0,2}$/u.test(normalized) && normalized.length % 4 === 0;
}

function parseEmbeddedDataUri(value, expectedMime, id) {
  const match = /^data:([^;,]+);base64,([A-Za-z0-9+/]+={0,2})$/u.exec(String(value || ""));
  if (!match || match[1].toLocaleLowerCase("en-US") !== String(expectedMime).toLocaleLowerCase("en-US")) {
    throw new Error(`Data URI ou MIME inválido no embedded: ${id}.`);
  }
  return match[2];
}

function inspectEmbeddedReferences(template) {
  const document = typeof template === "string" ? parseEmbeddedTemplate(template) : template;
  const used = new Set();
  const issues = [];
  const unreferenced = [];

  for (const part of parseTemplateParts(document.content)) {
    if (part.type !== "media" || !isEmbeddedMediaReference(part.source)) continue;
    const id = part.source.slice("@embed:".length);
    used.add(id);
    if (!document.attachments.has(id)) issues.push(`Anexo embedded não definido: ${id}.`);
  }

  for (const id of document.attachments.keys()) {
    if (!used.has(id)) {
      issues.push(`Definição embedded sem referência: ${id}.`);
      unreferenced.push({ id, name: document.attachments.get(id).name });
    }
  }

  return { issues, unreferenced };
}

function validateEmbeddedReferences(template) {
  return inspectEmbeddedReferences(template).issues;
}

function isEmbeddedMediaReference(source) {
  return /^@embed:[a-z][a-z0-9_-]{0,63}$/u.test(String(source || ""));
}

module.exports = {
  applyTemplate,
  decodeHtmlEntities,
  inspectTemplateSyntax,
  inspectEmbeddedReferences,
  normalizeTemplateText,
  replaceTemplateExpressions,
  normalizeMediaSource,
  normalizeMessagePosting,
  parseTemplateParts,
  renderTemplatePreview,
  parseEmbeddedTemplate,
  POSTING_SPLIT_MARKER,
  splitMessagePostings,
  splitTemplateVariants,
  isEmbeddedMediaReference,
  validateEmbeddedReferences,
};
