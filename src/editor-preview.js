// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido "AS IS", sem garantias de qualquer tipo.

function renderEditorPreview(templatePreview, result) {
  templatePreview.innerHTML = "";

  if (!result || result.ok === false) {
    const empty = document.createElement("div");
    empty.className = "wa-preview-empty";
    empty.textContent = result && result.errors && result.errors.length
      ? result.errors.join("\n")
      : "Não foi possível gerar a prévia.";
    templatePreview.append(empty);
    return;
  }

  const variants = result.variants || [];
  if (!variants.length) {
    const empty = document.createElement("div");
    empty.className = "wa-preview-empty";
    empty.textContent = "Digite um modelo para visualizar as postagens.";
    templatePreview.append(empty);
    return;
  }

  variants.forEach((variant) => {
    const group = document.createElement("div");
    group.className = "wa-preview-group";

    if (variants.length > 1) {
      const label = document.createElement("div");
      label.className = "wa-preview-variant";
      label.textContent = "Modelo " + (variant.index + 1);
      group.append(label);
    }

    (variant.postings || []).forEach((posting) => {
      (posting.items || []).forEach((item) => {
        group.append(renderPreviewItem(item));
      });
    });

    templatePreview.append(group);
  });
}

function renderPreviewItem(item) {
  const bubble = document.createElement("div");
  bubble.className = "wa-bubble" + (item.type === "text" ? "" : " media");

  if (item.type === "text") {
    appendFormattedPreviewText(bubble, item.value || "");
    return bubble;
  }

  const card = document.createElement("div");
  card.className = "wa-media-card";

  const icon = document.createElement("span");
  icon.className = "wa-media-icon";
  icon.textContent = item.type === "audio" ? "♪" : item.type === "image" ? "▧" : "▤";

  const name = document.createElement("strong");
  name.textContent = item.filename || item.source || "anexo";
  card.append(icon, name);
  bubble.append(card);

  if (item.caption) {
    const caption = document.createElement("div");
    caption.className = "wa-caption";
    appendFormattedPreviewText(caption, item.caption);
    bubble.append(caption);
  }

  return bubble;
}

function appendFormattedPreviewText(parent, value) {
  const text = String(value || "");
  const monoMarker = String.fromCharCode(96).repeat(3);
  const markerPattern = new RegExp("(" + monoMarker + "|\\*|_|~)(\\S(?:[\\s\\S]*?\\S)?)\\1", "g");
  let cursor = 0;
  let match;

  while ((match = markerPattern.exec(text)) !== null) {
    if (match.index > cursor) {
      parent.append(document.createTextNode(text.slice(cursor, match.index)));
    }

    const marker = match[1];
    const inner = match[2];
    const element = document.createElement(
      marker === "*" ? "strong" : marker === "_" ? "em" : marker === "~" ? "s" : "code",
    );
    appendFormattedPreviewText(element, inner);
    parent.append(element);
    cursor = markerPattern.lastIndex;
  }

  if (cursor < text.length) {
    parent.append(document.createTextNode(text.slice(cursor)));
  }
}

function editorPreviewRuntime() {
  return [renderEditorPreview, renderPreviewItem, appendFormattedPreviewText].join("\n");
}

module.exports = { editorPreviewRuntime };
