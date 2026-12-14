// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido "AS IS", sem garantias de qualquer tipo.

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

const CAPTION_POSITION = Symbol("captionPosition");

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

function parsePostingParts(source) {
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

function splitPostingContent(source) {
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

function normalizeCaption(value) {
  return String(value || "").trim();
}

function planPosting(parts, isVoice) {
  const plan = [];
  const mediaCaptions = new Map();
  const consumedText = new Set();
  const firstTextIndex = parts.findIndex((part) => part.type === "text");
  const lastTextIndex = parts.findLastIndex((part) => part.type === "text");

  if (
    firstTextIndex > 0 &&
    parts
      .slice(0, firstTextIndex)
      .every((part) => part.type === "media" && !isVoice(part))
  ) {
    mediaCaptions.set(firstTextIndex - 1, {
      position: "after",
      value: normalizeCaption(parts[firstTextIndex].value),
    });
    consumedText.add(firstTextIndex);
  }

  if (
    lastTextIndex >= 0 &&
    lastTextIndex < parts.length - 1 &&
    !consumedText.has(lastTextIndex) &&
    parts
      .slice(lastTextIndex + 1)
      .every((part) => part.type === "media" && !isVoice(part))
  ) {
    mediaCaptions.set(lastTextIndex + 1, {
      position: "before",
      value: normalizeCaption(parts[lastTextIndex].value),
    });
    consumedText.add(lastTextIndex);
  }

  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index];

    if (part.type === "text") {
      if (!consumedText.has(index)) {
        plan.push(part);
      }

      continue;
    }

    const plannedPart = {
      ...part,
      ...(mediaCaptions.has(index)
        ? { caption: mediaCaptions.get(index).value }
        : {}),
    };

    if (mediaCaptions.has(index)) {
      Object.defineProperty(plannedPart, CAPTION_POSITION, {
        value: mediaCaptions.get(index).position,
      });
    }

    plan.push(plannedPart);
  }

  return plan;
}

module.exports = {
  CAPTION_POSITION, POSTING_SPLIT_MARKER, decodeHtmlEntities, normalizeCaption, normalizeMediaSource,
  normalizeMessagePosting, normalizeTemplateText, parsePostingParts, planPosting, replaceDayPeriodMarkers, splitPostingContent,
};
