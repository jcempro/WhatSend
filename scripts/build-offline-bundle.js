// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido "AS IS", sem garantias de qualquer tipo.

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const {
  AUTHOR,
  AUTHOR_URL,
  LICENSE_LOCAL_PATH,
  LICENSE_NAME,
  LICENSE_URL,
  REPOSITORY_URL,
  renderComplianceSummaryHtml,
  renderLegalFooterHtml,
} = require("../src/notice");
const { MAX_EMBEDDED_ATTACHMENT_BYTES, getEmbeddedAttachmentCapabilities } = require("../src/media-capabilities");
const { COMMON_EDITOR_ACTIONS, bindPackageCsvControls, renderPackageCsvControls } = require("../src/editor-actions");
const { editorPreviewRuntime } = require("../src/editor-preview");
const { renderGuiHintRuntime } = require("../src/gui-hints");
const { renderGuiIcon } = require("../src/gui-icons");

const ROOT_DIR = path.resolve(__dirname, "..");
const { OFFLINE_BUNDLE_NAME } = require("../src/offline-artifact");

function buildOfflineBundle(outputDir) {
  const csvSource = readInlineSource("src/csv-contract.js");
  const packageSource = readInlineSource("src/whatsend-package.js");
  const advisorySource = readInlineSource("src/template-advisory.js");
  const templateContractSource = readInlineSource("src/template-contract.js");
  const expressionSource = wrapCommonJsSource(readInlineSource("src/expression.js"), "WhatSendExpression");
  const tabulatorSource = readInlineSource("node_modules/tabulator-tables/dist/js/tabulator.min.js");
  const tabulatorCss = fs.readFileSync(path.join(ROOT_DIR, "node_modules/tabulator-tables/dist/css/tabulator.min.css"), "utf8");
  const tabulatorLicense = fs.readFileSync(path.join(ROOT_DIR, "node_modules/tabulator-tables/LICENSE"), "utf8");
  const favicon = toDataUri("src/brand/html-favicon/favicon.svg", "image/svg+xml");
  const parityManifest = buildParityManifest();
  const canonicalEditor = buildCanonicalEditorProjection();
  const html = renderOfflineHtml({ advisorySource, canonicalEditor, csvSource, expressionSource, favicon, packageSource, parityManifest, tabulatorCss, tabulatorLicense, tabulatorSource, templateContractSource });
  validateOfflineBundle(html);
  fs.mkdirSync(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, OFFLINE_BUNDLE_NAME);
  fs.writeFileSync(outputPath, html, "utf8");
  const sha256 = crypto.createHash("sha256").update(html, "utf8").digest("hex");
  fs.writeFileSync(`${outputPath}.sha256`, `${sha256}  ${OFFLINE_BUNDLE_NAME}\n`, "utf8");
  return { outputPath, sha256 };
}

function toDataUri(relativePath, mediaType) {
  const content = fs.readFileSync(path.join(ROOT_DIR, relativePath));
  return `data:${mediaType};base64,${content.toString("base64")}`;
}

function buildParityManifest() {
  const sources = [
    "src/gui.js",
    "src/gui-icon-data.js",
    "src/gui-icons.js",
    "src/gui-hints.js",
    "src/editor-actions.js",
    "src/media-capabilities.js",
    "src/expression.js",
    "src/notice.js",
    "src/csv-contract.js",
    "src/whatsend-package.js",
    "src/template-advisory.js",
    "src/template-contract.js",
    "src/posting-layout.js",
    "src/editor-preview.js",
    "src/brand/html-favicon/favicon.svg",
  ];
  return Object.fromEntries(sources.map((relativePath) => {
    // O Git entrega as mesmas fontes textuais em LF ou CRLF. O SHA do HTML final continua binário.
    const content = fs.readFileSync(path.join(ROOT_DIR, relativePath), "utf8").replace(/\r\n/gu, "\n");
    return [relativePath, crypto.createHash("sha256").update(content).digest("hex")];
  }));
}

function readInlineSource(relativePath) {
  return fs.readFileSync(path.join(ROOT_DIR, relativePath), "utf8")
    .replace(/^\/\/# sourceMappingURL=.*$/gmu, "")
    .replace(/<\/script/giu, "<\\/script");
}

function buildCanonicalEditorProjection() {
  const { renderGuiHtml } = require("../src/gui");
  const guiHtml = renderGuiHtml();
  const css = guiHtml.match(/<style>([\s\S]*?)<\/style>/u);
  const sprite = guiHtml.match(/<body>\s*([\s\S]*?)\s*<div id="topProgress"/u);
  const panel = guiHtml.match(/<section class="full-card template-card">[\s\S]*?<\/section>/u);
  if (!css || !sprite || !panel) {
    throw new Error("Painel canônico da GUI não pôde ser projetado no bundle offline.");
  }
  return {
    css: css[1],
    panel: panel[0]
      .replace(/\s*<!-- node-only:offline-download:start -->[\s\S]*?<!-- node-only:offline-download:end -->/u, "")
      .replace('id="templateBaseDir"', 'id="templateBaseDir" disabled value="Indisponível sem backend local" title="Recurso dependente do backend local."')
      .replace('id="templateModelsButton"', 'id="templateModelsButton" disabled title="Modelos do repositório exigem o backend local."')
      .replace(/\s*<!-- node-only:sender:start -->[\s\S]*?<!-- node-only:sender:end -->/u, ""),
    sprite: sprite[1],
  };
}

function wrapCommonJsSource(source, globalName) {
  return `(function(){var module={exports:{}};var exports=module.exports;${source}\nwindow.${globalName}=module.exports;})();`;
}

function renderOfflineHtml(parts) {
  const commonEditorActions = COMMON_EDITOR_ACTIONS.map((action) =>
    `<button type="button" id="${escapeHtml(action.id)}" data-editor-action="${escapeHtml(action.id)}" data-insert-marker="${escapeHtml(action.insert)}" aria-label="${escapeHtml(action.label)}" title="${escapeHtml(action.hint)}">${escapeHtml(action.label)}</button>`,
  ).join("");
  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; media-src data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>WhatSend — Editor offline</title>
<link rel="icon" href="${parts.favicon}" type="image/svg+xml">
<style>${parts.tabulatorCss}</style>
<style>
:root{color-scheme:light;--green:#075e54;--green2:#128c7e;--paper:#fff;--bg:#eef4f2;--line:#ccd9d5;--danger:#9f1d20;--warning:#8a5100;--text:#17231f}*{box-sizing:border-box}body{margin:0;background:linear-gradient(145deg,#e5f3ef,#f7faf9);color:var(--text);font:15px/1.45 system-ui,sans-serif}header,main,footer{width:min(1180px,calc(100% - 28px));margin:auto}header{padding:24px 0 10px}h1,h2{margin:.2em 0}main{display:grid;gap:16px;padding:8px 0 24px}.panel{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:18px;box-shadow:0 8px 24px #083e3520}.license{border-left:6px solid var(--green)}.development{padding:10px 12px;border:2px solid #b86f00;border-radius:8px;background:#fff5df;font-weight:700}.compliance-notice{border-left:4px solid #d28a00;padding-left:10px}.toolbar,.model-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.toolbar button,.model-tabs button,.file-button{border:1px solid var(--green);border-radius:8px;background:#fff;color:var(--green);padding:8px 11px;font:inherit;font-weight:650;cursor:pointer}.toolbar button:hover,.toolbar button:focus-visible,.model-tabs button:hover,.model-tabs button:focus-visible,.model-tabs button.active,.file-button:hover,.file-button:focus-within{background:var(--green);color:#fff}.toolbar input[type=file]{position:absolute;inline-size:1px;block-size:1px;opacity:0}textarea{width:100%;min-height:250px;resize:vertical;border:1px solid #9cb2aa;border-radius:9px;padding:12px;font:14px/1.5 ui-monospace,monospace}.editor-alert{border-color:var(--danger);background:#fffafa}.layout{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(260px,.7fr);gap:14px}.preview,.advisories{min-height:120px;border:1px solid var(--line);border-radius:9px;padding:12px;white-space:pre-wrap;overflow:auto}.issue{display:block;width:100%;margin:7px 0;border:1px solid currentColor;border-radius:7px;padding:8px;text-align:left;background:#fff;cursor:pointer}.issue.error{color:var(--danger)}.issue.warning{color:var(--warning)}.status{min-height:1.5em;font-weight:650}.status.error{color:var(--danger)}.status.ok{color:#176b3a}#csvGrid{border:1px solid var(--line);border-radius:9px;min-height:240px}.tabulator-cell.invalid-cell{background:#ffe7e7!important;outline:2px solid var(--danger);outline-offset:-2px}.hint{color:#52635d;font-size:.92em}footer{padding:10px 0 32px;color:#44544f}.license-copy{display:none}@media(max-width:760px){.layout{grid-template-columns:1fr}.panel{padding:14px}header,main,footer{width:min(100% - 18px,1180px)}}
</style>
</head>
<body>
<header><h1>WhatSend — Editor offline</h1><p>Prepare o modelo e os dados localmente. Este arquivo não envia mensagens nem depende de servidor.</p></header>
<main>
<section class="panel license" aria-labelledby="licenseTitle"><h2 id="licenseTitle">Licença</h2><p><strong>Autor:</strong> <a href="${AUTHOR_URL}" target="_blank" rel="noreferrer">${AUTHOR}</a></p><p><strong>Licença:</strong> <a href="${LICENSE_URL}" target="_blank" rel="noreferrer">${LICENSE_NAME}</a> <span class="hint">(${LICENSE_LOCAL_PATH})</span></p><p class="development" role="note">Em desenvolvimento: este software pode conter erros.</p><div class="compliance-notice" role="note" aria-label="Aviso legal resumido">${renderComplianceSummaryHtml()}</div></section>
<section class="panel" aria-labelledby="modelTitle"><h2 id="modelTitle">Modelo de mensagem</h2><div class="toolbar">
<label class="file-button">Abrir .md<input id="openMd" type="file" accept=".md,text/markdown,text/plain"></label><button id="saveMd" type="button">Salvar .md</button>
<label class="file-button">Abrir pacote<input id="openPackage" type="file" accept=".whatsend.json,application/json"></label><button id="savePackage" type="button">Salvar pacote</button><button id="saveLocal" type="button">Salvar no navegador</button><button id="openLocal" type="button">Abrir do navegador</button><button id="deleteLocal" type="button">Excluir do navegador</button><button id="clearAll" type="button">Nova edição</button>
</div><div class="toolbar" aria-label="Ferramentas de edição textual"><button type="button" data-wrap="*" aria-label="Negrito"><strong>B</strong></button><button type="button" data-wrap="_" aria-label="Itálico"><em>I</em></button><button type="button" data-wrap="~" aria-label="Tachado"><s>S</s></button><button type="button" data-wrap="&#96;&#96;&#96;" aria-label="Monoespaçado">Código</button>${commonEditorActions}<button type="button" data-insert-marker="$postagem$">Nova postagem</button><label for="emojiSelect" class="hint">Emoji</label><select id="emojiSelect" aria-label="Inserir emoji profissional"><option value="">Escolher</option><option>✅</option><option>⚠️</option><option>📌</option><option>📎</option><option>📅</option><option>💬</option><option>👍</option><option>🙏</option></select><label class="file-button">Incorporar anexo<input id="embedAttachment" type="file"></label></div><div id="modelTabs" class="model-tabs" aria-label="Blocos do modelo"></div><div class="layout"><div><label for="templateText"><strong>Texto do modelo</strong></label><textarea id="templateText" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="$diatarde$, \${nome}."></textarea><div id="modelStatus" class="status" role="status" aria-live="polite"></div></div><div><strong>Prévia com a linha selecionada</strong><div id="preview" class="preview"></div><strong>Verificações editoriais</strong><div id="advisories" class="advisories" aria-live="polite"></div></div></div></section>
<section class="panel" aria-labelledby="csvTitle"><h2 id="csvTitle">Dados CSV</h2>${renderPackageCsvControls()}<p class="hint">Obrigatórios: nome e exatamente um alias telefônico (telefone ou fone). A exportação usa UTF-8 com BOM, ponto e vírgula e aspas.</p><input id="openCsv" class="visually-hidden-field" type="file" accept=".csv,text/csv,text/plain" tabindex="-1" aria-hidden="true"><div class="wa-toolbar wa-toolbar-document csv-toolbar" aria-label="Ferramentas do editor CSV">
<button id="openCsvButton" type="button" data-hint="Abrir arquivo CSV" aria-label="Abrir arquivo CSV">${renderGuiIcon("fontawesome:solid:file-arrow-up")}</button><button id="saveCsv" type="button" data-hint="Salvar arquivo CSV" aria-label="Salvar arquivo CSV">${renderGuiIcon("lucide:file-spreadsheet")}</button><span class="toolbar-separator" aria-hidden="true"></span><button id="toggleGridFilters" type="button" aria-expanded="false" aria-controls="csvGrid" aria-label="Filtrar colunas" data-hint="Filtrar colunas">${renderGuiIcon("lucide:funnel")}</button><button id="addRow" type="button" data-hint="Adicionar linha" aria-label="Adicionar linha">${renderGuiIcon("lucide:table-rows-split")}</button><button id="deleteRows" type="button" data-hint="Excluir linhas selecionadas" aria-label="Excluir linhas selecionadas">${renderGuiIcon("lucide:list-x")}</button><span class="toolbar-separator" aria-hidden="true"></span><button id="addColumn" type="button" data-hint="Adicionar coluna" aria-label="Adicionar coluna">${renderGuiIcon("lucide:table-columns-split")}</button><button id="renameColumn" type="button" data-hint="Renomear coluna" aria-label="Renomear coluna">${renderGuiIcon("lucide:columns-3-cog")}</button><button id="removeColumn" type="button" data-hint="Remover coluna" aria-label="Remover coluna">${renderGuiIcon("lucide:panel-right-close")}</button><span class="toolbar-separator" aria-hidden="true"></span><button id="clearStorage" class="danger-tool" type="button" data-hint="Limpar dados locais" aria-label="Limpar dados locais">${renderGuiIcon("lucide:database-x")}</button>
</div><div id="csvGrid" aria-label="Editor tabular de CSV"></div><div id="csvStatus" class="status" role="status" aria-live="polite"></div></section>
</main>
<footer>${renderLegalFooterHtml().replace('href="/license"', 'href="' + LICENSE_URL + '"')}</footer>
<script type="application/json" id="thirdPartyLicenses">${escapeHtml(parts.tabulatorLicense)}</script>
<script type="application/json" id="sourceParity">${JSON.stringify(parts.parityManifest)}</script>
<script>${parts.tabulatorSource}</script>
<script>${parts.csvSource}</script>
<script>${parts.packageSource}</script>
<script>${parts.advisorySource}</script>
<script>${parts.templateContractSource}</script>
<script>${parts.expressionSource}</script>
<script>${wrapCommonJsSource(readInlineSource("src/posting-layout.js"), "WhatSendPostingLayout")}</script>
<script>
(function(){"use strict";
${editorPreviewRuntime()}
var STORAGE_KEY="whatsend.offline-editor.v1";var NAMED_KEY="whatsend.offline-editor.v1.named.";var headers=["nome","telefone"];var preservedPackage=null;var templateText=document.getElementById("templateEditorInput");var templateTextHidden=document.getElementById("templateText");var templateHighlight=document.getElementById("templateHighlight");var modelStatus=document.getElementById("templateMediaStatus");var csvStatus=document.getElementById("csvStatus");var advisories=document.getElementById("templateAdvisories");var preview=document.getElementById("templatePreview");var modelTabs=document.getElementById("templateTabs");
var guiTooltip=document.getElementById("guiTooltip");
${renderGuiHintRuntime()}
var embeddedFooter="";
var previewAttachmentNames=new Map();
var activePreviewBlock=0;
var restored=false;
var packageCsvName=null;
var selectedCsvName=null;
var showCsvSource=(${bindPackageCsvControls.toString()})(document.getElementById("openCsv"),document.getElementById("openCsvButton"));
var starterRow=true;
var table=new Tabulator("#csvGrid",{data:[{}],tabEndNewRow:true,addRowPos:"bottom",height:300,layout:"fitColumns",selectableRows:true,clipboard:true,history:true,index:"__rowId",columns:columnsFor(headers)});
function columnsFor(names){return names.map(function(name){return{title:name,field:name,editor:"input",headerFilter:"input",headerFilterPlaceholder:"Filtrar "+name,headerSort:true,minWidth:130,sorter:"string"};});}
function gridRecords(){
  var records=table.getData();
  if(starterRow && records.length===1 && headers.every(function(field){return !records[0][field];}))return [];
  return records;
}
function setModel(source){
  var parts=WhatSendTemplateContract.splitAttachmentFooter(String(source||"").replace(/\\r\\n?/gu,"\\n"));
  templateText.value=parts.content;
  embeddedFooter=parts.footer;
  previewAttachmentNames.clear();
  for(const definition of embeddedFooter.split(/\\n[ \\t]*\\n+/u)){
    const id=/^\\[id=([^\\]]+)\\]$/mu.exec(definition);
    const name=/^name=(.+)$/mu.exec(definition);
    if(id && name)previewAttachmentNames.set("@embed:"+id[1],name[1]);
  }
  activePreviewBlock=0;
  templateText.setSelectionRange(0,0);
}
function modelContent(){
  return embeddedFooter ? templateText.value.replace(/\\n+$/u,"")+"\\n\\n"+embeddedFooter : templateText.value;
}
function setStatus(element,message,type){element.textContent=message||"";var base=element.id==="templateMediaStatus"?"field-message":"status";element.className=base+(type?" "+type:"");}
function readFile(file){return new Promise(function(resolve,reject){var reader=new FileReader();reader.onerror=function(){reject(new Error("Não foi possível ler o arquivo."));};reader.onload=function(){resolve(String(reader.result||""));};reader.readAsText(file);});}
function download(name,content,type){var blob=new Blob([content],{type:type||"application/octet-stream"});var url=URL.createObjectURL(blob);var link=document.createElement("a");link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(url);},0);}
function renderExpressions(source,data){var output="";var index=0;while(index<source.length){if(source[index]!=="$"||source[index+1]!=="{"){output+=source[index++]||"";continue;}var start=index;index+=2;var depth=1;var expression="";var quote="";while(index<source.length&&depth>0){var character=source[index];if(quote){expression+=character;if(character==="\\\\"){expression+=source[++index]||"";}else if(character===quote){quote="";}index+=1;continue;}if(character==="'"||character==='"'){quote=character;expression+=character;index+=1;continue;}if(character==="{"){depth+=1;}else if(character==="}"){depth-=1;if(depth===0){index+=1;break;}}if(depth>0)expression+=character;index+=1;}if(depth!==0){output+=source.slice(start);break;}var marker=source.slice(start,index);if(WhatSendTemplateContract.isSenderExpression(expression)){var sender=WhatSendTemplateContract.renderSender(WhatSendTemplateContract.SENDER_PREVIEW_EXAMPLE);output+=WhatSendTemplateContract.appendSenderSpacing(sender,source.slice(index));continue;}try{var evaluated=WhatSendExpression.evaluateExpression(expression,data,{conversation:{capturedAt:"",lastMessageAt:""},identifierMode:"field",reserved:{}}).value;if(String(expression).trim().toLocaleLowerCase("pt-BR")==="nome")evaluated=WhatSendTemplateContract.formatNameForMessage(evaluated);output+=evaluated==null?marker:String(evaluated);}catch(error){output+=marker;}}return output;}
function previewMedia(part){
  const source=part.source;
  const legacy=source.startsWith("data:");
  const label=legacy && /^!\\[([^\\]]*)\\]/u.exec(part.raw);
  const filename=previewAttachmentNames.get(source) || (legacy ? label?.[1] || "anexo" : source.split(/[\\\\/]/u).pop());
  const extension=filename.split(/[?#]/u)[0].split(".").pop().toLowerCase();
  const type=["ogg","opus"].includes(extension) ? "audio" :
    ["jpg","jpeg","gif","png","webp"].includes(extension) ? "image" : "document";
  return {filename,type,caption:part.caption};
}
function previewBlocks(){
  const blocks=[];
  const source=templateText.value;
  let start=0;
  for(const match of source.matchAll(/^[ \\t]*\\^{3,}[ \\t]*$/gmu)){
    blocks.push({start,end:match.index});
    start=match.index+match[0].length;
  }
  blocks.push({start,end:source.length});
  return blocks;
}
function renderPreview(){
  const row=table.getSelectedData()[0] || table.getData()[0] || {};
  const data=Object.fromEntries(Object.entries(row).map(([key,value])=>[WhatSendCsv.normalizeHeader(key),String(value??"")]));
  const blocks=previewBlocks();
  activePreviewBlock=Math.min(activePreviewBlock,blocks.length-1);
  const {start,end}=blocks[activePreviewBlock];
  const text=renderExpressions(templateText.value.slice(start,end),data);
  const rendered=WhatSendPostingLayout.replaceDayPeriodMarkers(text);
  const postings=WhatSendPostingLayout.splitPostingContent(rendered).map(function(posting){
    const parts=WhatSendPostingLayout.parsePostingParts(posting);
    const plan=WhatSendPostingLayout.planPosting(parts,part=>previewMedia(part).type==="audio");
    return {items:plan.map(part=>part.type==="text" ? part : previewMedia(part))};
  });
  renderEditorPreview(preview,{variants:postings.length ? [{index:0,postings}] : []});
}
function renderModelTabs(){
  const blocks=previewBlocks();
  modelTabs.replaceChildren();
  blocks.forEach(function(block,index){
    const button=document.createElement("button");
    button.type="button";
    button.className="wa-tab"+(index===activePreviewBlock?" active":"");
    button.textContent="M"+(index+1);
    button.setAttribute("aria-label","Modelo "+(index+1));
    button.addEventListener("click",function(){
      activePreviewBlock=index;
      templateText.focus();
      templateText.setSelectionRange(block.start,block.end);
      renderPreview();
      renderModelTabs();
    });
    modelTabs.append(button);
  });
  const create=document.createElement("button");
  create.id="newTemplateTabButton";
  create.type="button";
  create.className="wa-tab wa-tab-create";
  create.setAttribute("aria-label","Novo modelo");
  create.textContent="+";
  create.addEventListener("click",function(){
    templateText.value+="\\n^^^\\n";
    activePreviewBlock=blocks.length;
    templateText.focus();
    templateText.setSelectionRange(templateText.value.length,templateText.value.length);
    renderAdvisories();
  });
  modelTabs.append(create);
}
function followEditorSelection(){
  const index=previewBlocks().findLastIndex(block=>block.start<=templateText.selectionStart);
  if(index===activePreviewBlock)return;
  activePreviewBlock=index;
  renderPreview();
  renderModelTabs();
}
templateText.addEventListener("selectionchange",followEditorSelection);
function renderAdvisories(){var issues=WhatSendAdvisory.analyzeTemplate(templateText.value);templateTextHidden.value=templateText.value;templateHighlight.textContent=templateText.value+"\\n";document.getElementById("templateSaveState").textContent="Salvo localmente";renderPreview();renderModelTabs();advisories.innerHTML="";templateText.classList.toggle("editor-alert",issues.length>0);if(!issues.length){advisories.textContent="Nenhuma ocorrência ativa.";}issues.forEach(function(issue){var button=document.createElement("button");button.type="button";button.className="issue "+issue.severity;button.textContent=(issue.severity==="error"?"Erro":"Aviso")+" — linha "+issue.line+", coluna "+issue.column+": "+issue.message;button.addEventListener("click",function(){templateText.focus();templateText.setSelectionRange(issue.index,issue.index+issue.length);});advisories.append(button);});saveState();}
function validateGrid(){table.getRows().forEach(function(row){row.getCells().forEach(function(cell){cell.getElement().classList.remove("invalid-cell");});});var validation=WhatSendCsv.validateRecords(headers,gridRecords());if(!validation.ok){validation.issues.forEach(function(issue){if(issue.row<2||!issue.column)return;var row=table.getRows()[issue.row-2];var cell=row&&row.getCell(issue.column);if(cell)cell.getElement().classList.add("invalid-cell");});setStatus(csvStatus,validation.issues.map(function(issue){return "Linha "+issue.row+(issue.column?", coluna "+issue.column:"")+": "+issue.message;}).join(" "),"error");return false;}setStatus(csvStatus,"Estrutura válida. Linhas: "+gridRecords().length+".","ok");return true;}
function applyCsv(content){var parsed=WhatSendCsv.parseCsv(content);starterRow=false;headers=parsed.headers.slice();table.setColumns(columnsFor(headers));return table.setData(parsed.records).then(function(){validateGrid();saveState();});}
function csvContent(options){if(!validateGrid())throw new Error("Corrija os erros do CSV antes de salvar.");var result=WhatSendCsv.serializeCsv(headers,gridRecords(),options);if(result.warnings.length)setStatus(csvStatus,result.warnings.join(" "),"error");return result.content;}
var importedGridContent=null;
function saveState(){if(!restored)return;try{localStorage.setItem(STORAGE_KEY,JSON.stringify(localSnapshot()));}catch(error){setStatus(modelStatus,"Persistência local indisponível: "+error.message,"error");}}
async function restoreState(){
  try{
    var state=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null");
    if(state && state.version===1)await applySnapshot(state);
  }catch(error){setStatus(modelStatus,"Não foi possível restaurar o estado local: "+error.message,"error");}
}
function replaceSelection(before,after,value){var start=templateText.selectionStart;var end=templateText.selectionEnd;var selected=templateText.value.slice(start,end);var text=value!=null?value:before+selected+after;templateText.setRangeText(text,start,end,"end");templateText.focus();renderAdvisories();}
function localSnapshot(){return{version:1,template:modelContent(),headers:headers.slice(),records:gridRecords(),starterRow:starterRow && !gridRecords().length,preservedPackage:preservedPackage,packageCsvName:packageCsvName,selectedCsvName:selectedCsvName,importedGridContent:importedGridContent};}
function applySnapshot(state){if(!state||state.version!==1||!Array.isArray(state.headers)||!Array.isArray(state.records))throw new Error("Salvamento local inválido.");setModel(state.template);preservedPackage=state.preservedPackage||null;packageCsvName=state.packageCsvName===undefined ? preservedPackage?.csv?.name : state.packageCsvName;selectedCsvName=state.selectedCsvName||null;showCsvSource(packageCsvName,selectedCsvName,true);importedGridContent=state.importedGridContent||null;starterRow=Boolean(state.starterRow);headers=state.headers.map(String);var validation=WhatSendCsv.validateHeaders(headers);if(!validation.ok)throw new Error(validation.errors.join(" "));table.setColumns(columnsFor(headers));return table.setData(starterRow && !state.records.length ? [{}] : state.records).then(function(){renderAdvisories();validateGrid();});}
document.getElementById("templateFile").addEventListener("change",async function(event){var file=event.target.files[0];if(!file)return;if((templateText.value||gridRecords().length)&&!confirm("Substituir o modelo atual?")){event.target.value="";return;}setModel(await readFile(file));preservedPackage=null;document.getElementById("templateActiveName").textContent=file.name;renderAdvisories();setStatus(modelStatus,"Modelo carregado: "+file.name,"ok");event.target.value="";});
document.getElementById("openCsvButton").addEventListener("click",function(){document.getElementById("openCsv").click();});
document.getElementById("openCsv").addEventListener("change",async function(event){var file=event.target.files[0];if(!file)return;try{if(gridRecords().length&&!confirm("Substituir os dados CSV atuais?")){event.target.value="";return;}await applyCsv(await readFile(file));selectedCsvName=file.name;importedGridContent=null;showCsvSource(packageCsvName,selectedCsvName,false);saveState();setStatus(csvStatus,"CSV carregado: "+file.name,"ok");}catch(error){setStatus(csvStatus,error.message,"error");}event.target.value="";});
document.getElementById("packageFile").addEventListener("change",async function(event){
  var file=event.target.files[0];
  if(!file)return;
  try{
    var parsed=await WhatSendPackage.parsePackage(await readFile(file));
    var grid=parsed.csvContent==null ? null : WhatSendCsv.parseCsv(parsed.csvContent);
    var projection=grid && WhatSendCsv.serializeCsv(grid.headers,grid.records,{bom:false});
    if((templateText.value||gridRecords().length)&&!confirm("Substituir atomicamente o modelo e o CSV atuais?")){event.target.value="";return;}
    if(grid){
      await applyCsv(parsed.csvContent);
    }else{
      starterRow=true;
      headers=["nome","telefone"];
      table.setColumns(columnsFor(headers));
      await table.setData([{}]);
    }
    setModel(parsed.templateContent);
    preservedPackage=parsed.document;
    importedGridContent=projection && !projection.warnings.length ? projection.content : null;
    packageCsvName=parsed.csvName;
    selectedCsvName=null;
    showCsvSource(packageCsvName,null,true);
    saveState();
    document.getElementById("templateActiveName").textContent=file.name;
    renderAdvisories();
    setStatus(modelStatus,"Pacote íntegro carregado: "+file.name,"ok");
  }catch(error){setStatus(modelStatus,error.message,"error");}
  event.target.value="";
});
document.getElementById("saveTemplateButton").addEventListener("click",function(){renderAdvisories();download("modelo-whatsend.md",modelContent(),"text/markdown;charset=utf-8");});
document.getElementById("saveCsv").addEventListener("click",function(){try{download("clientes-whatsend.csv",csvContent(),"text/csv;charset=utf-8");setStatus(csvStatus,"CSV salvo localmente.","ok");}catch(error){setStatus(csvStatus,error.message,"error");}});
document.getElementById("savePackageButton").addEventListener("click",async function(){
  try{
    renderAdvisories();
    var gridContent=gridRecords().length || packageCsvName || selectedCsvName ? csvContent({bom:false}) : null;
    var templateContent=modelContent();
    if(preservedPackage && preservedPackage.template.content.replace(/\\r\\n?/g,"\\n")===templateContent){
      templateContent=preservedPackage.template.content;
    }
    var documentValue=await WhatSendPackage.createPackageFromContents({
      templateContent:templateContent,
      csvContent:preservedPackage?.csv && importedGridContent===gridContent ? preservedPackage.csv.content : gridContent,
      templateName:preservedPackage ? preservedPackage.template.name : "modelo-whatsend.md",
      csvName:selectedCsvName || preservedPackage?.csv?.name || "clientes-whatsend.csv",
      preserved:preservedPackage
    });
    download("modelo-whatsend.whatsend.json",WhatSendPackage.stringifyPackage(documentValue),"application/json;charset=utf-8");
    preservedPackage=documentValue;
    importedGridContent=gridContent;
    setStatus(modelStatus,"Pacote íntegro salvo localmente.","ok");
  }catch(error){setStatus(modelStatus,error.message,"error");}
});
document.getElementById("addRow").addEventListener("click",function(){starterRow=false;table.addRow({}).then(function(row){if(row.getCells()[0])row.getCells()[0].edit();});});document.getElementById("deleteRows").addEventListener("click",function(){table.getSelectedRows().forEach(function(row){row.delete();});saveState();});
document.getElementById("addColumn").addEventListener("click",function(){var name=prompt("Nome da nova coluna:","");if(!name)return;var next=headers.concat([name.trim()]);var validation=WhatSendCsv.validateHeaders(next);if(validation.errors.some(function(error){return /vazio|duplicado|aliases/u.test(error);})){setStatus(csvStatus,validation.errors.join(" "),"error");return;}headers=next;table.setColumns(columnsFor(headers));validateGrid();saveState();});
document.getElementById("renameColumn").addEventListener("click",function(){var current=prompt("Nome exato da coluna a renomear:","");if(!current)return;var index=headers.indexOf(current.trim());if(index<0){setStatus(csvStatus,"Coluna não encontrada.","error");return;}var replacement=prompt("Novo nome da coluna:",current.trim());if(!replacement||replacement.trim()===current.trim())return;var next=headers.slice();next[index]=replacement.trim();var validation=WhatSendCsv.validateHeaders(next);if(!validation.ok){setStatus(csvStatus,validation.errors.join(" "),"error");return;}var records=table.getData().map(function(record){var copy=Object.assign({},record);copy[replacement.trim()]=copy[current.trim()];delete copy[current.trim()];return copy;});headers=next;table.setColumns(columnsFor(headers));table.setData(records).then(function(){validateGrid();saveState();});});
document.getElementById("removeColumn").addEventListener("click",function(){var name=prompt("Nome exato da coluna a remover:","");if(!name)return;var index=headers.indexOf(name.trim());if(index<0){setStatus(csvStatus,"Coluna não encontrada.","error");return;}headers.splice(index,1);
  var records=table.getData().map(function(record){var copy=Object.assign({},record);delete copy[name.trim()];return copy;});
  table.setColumns(columnsFor(headers));table.setData(records).then(function(){validateGrid();saveState();});});
document.querySelectorAll("[data-wrap]").forEach(function(button){button.addEventListener("click",function(){var marker=button.getAttribute("data-wrap")||"";replaceSelection(marker,marker);});});document.querySelectorAll("[data-insert-marker]").forEach(function(button){button.addEventListener("click",function(){replaceSelection("","",button.getAttribute("data-insert-marker")||"");});});
var emojiMenu=document.getElementById("emojiMenu");["✅","⚠️","📌","📎","📅","💬","👍","🙏"].forEach(function(emoji){var button=document.createElement("button");button.type="button";button.textContent=emoji;button.setAttribute("aria-label","Inserir "+emoji);button.addEventListener("click",function(){replaceSelection("","",emoji);emojiMenu.classList.remove("open");});emojiMenu.append(button);});document.getElementById("insertEmojiButton").addEventListener("click",function(){emojiMenu.classList.toggle("open");});
document.getElementById("embeddedAttachmentInput").addEventListener("change",async function(event){
  var file=event.target.files[0];
  event.target.value="";
  if(!file)return;
  var capabilities=${JSON.stringify(getEmbeddedAttachmentCapabilities())};
  var capability=capabilities.find(function(item){return item.extensions.includes("."+file.name.split(".").pop().toLowerCase());});
  if(!capability || /[\\\\/\\r\\n]/u.test(file.name) || file.name.trim()!==file.name){
    setStatus(modelStatus,"Formato ou nome do anexo não suportado.","error");return;
  }
  if(!file.size || file.size>${MAX_EMBEDDED_ATTACHMENT_BYTES}){
    setStatus(modelStatus,"Selecione um anexo não vazio de até 8 MiB.","error");return;
  }
  try{
    var data=await new Promise(function(resolve,reject){
      var reader=new FileReader();
      reader.onerror=function(){reject(new Error("Não foi possível ler o anexo."));};
      reader.onload=function(){resolve(reader.result);};
      reader.readAsDataURL(file.slice(0,file.size,capability.mime));
    });
    var id="embed-"+crypto.randomUUID();
    previewAttachmentNames.set("@embed:"+id,file.name);
    embeddedFooter=WhatSendTemplateContract.appendAttachmentDefinition(embeddedFooter,id,file.name,capability.mime,data);
    replaceSelection("","","!["+file.name.replaceAll("]","")+"](@embed:"+id+")");
    setStatus(modelStatus,"Anexo incorporado: "+file.name,"ok");
  }catch(error){setStatus(modelStatus,error.message,"error");}
});
document.getElementById("insertAttachmentButton").addEventListener("click",function(){document.getElementById("embeddedAttachmentInput").click();});document.getElementById("insertPostingButton").addEventListener("click",function(){replaceSelection("","", "\\n\\n$postagem$\\n\\n");});
document.getElementById("saveTemplateLocalButton").addEventListener("click",function(){var name=prompt("Nome do salvamento local:","modelo");if(!name)return;name=name.trim();if(!/^[\\p{L}\\p{N}._ -]{1,80}$/u.test(name)){setStatus(modelStatus,"Nome de salvamento inválido.","error");return;}localStorage.setItem(NAMED_KEY+name,JSON.stringify(localSnapshot()));document.getElementById("templateActiveName").textContent=name;setStatus(modelStatus,"Salvamento local atualizado: "+name+".","ok");});
document.getElementById("openLocalSavesButton").addEventListener("click",function(){var names=Object.keys(localStorage).filter(function(key){return key.indexOf(NAMED_KEY)===0;}).map(function(key){return key.slice(NAMED_KEY.length);}).sort();if(!names.length){setStatus(modelStatus,"Nenhum salvamento local disponível.","error");return;}var name=prompt("Informe o nome a abrir; prefixe com EXCLUIR: para remover:\\n"+names.join("\\n"),names[0]);if(!name)return;if(name.indexOf("EXCLUIR:")===0){var removeName=name.slice(8).trim();if(localStorage.getItem(NAMED_KEY+removeName)&&confirm("Excluir o salvamento local "+removeName+"?"))localStorage.removeItem(NAMED_KEY+removeName);return;}if((templateText.value||gridRecords().length)&&!confirm("Substituir atomicamente a edição atual?"))return;try{var state=JSON.parse(localStorage.getItem(NAMED_KEY+name)||"null");applySnapshot(state).then(function(){document.getElementById("templateActiveName").textContent=name;setStatus(modelStatus,"Salvamento local aberto: "+name+".","ok");});}catch(error){setStatus(modelStatus,error.message,"error");}});
document.getElementById("newEditionButton").addEventListener("click",function(){if(!confirm("Limpar a edição atual?"))return;setModel("");preservedPackage=null;document.getElementById("templateActiveName").textContent="Sem nome";renderAdvisories();});document.getElementById("clearStorage").addEventListener("click",function(){if(confirm("Remover o estado salvo neste navegador?")){localStorage.removeItem(STORAGE_KEY);setStatus(csvStatus,"Dados locais removidos.","ok");}});
document.getElementById("openTemplateButton").addEventListener("click",function(){document.getElementById("templateFile").click();});document.getElementById("openPackageButton").addEventListener("click",function(){document.getElementById("packageFile").click();});document.getElementById("savePackageCsvButton").addEventListener("click",function(){try{download("clientes-whatsend.csv",csvContent(),"text/csv;charset=utf-8");}catch(error){setStatus(csvStatus,error.message,"error");}});
templateText.addEventListener("input",renderAdvisories);table.on("dataChanged",function(){validateGrid();renderPreview();saveState();});table.on("rowSelectionChanged",renderPreview);
table.on("tableBuilt",async function(){await restoreState();restored=true;renderAdvisories();validateGrid();});
document.getElementById("toggleGridFilters").addEventListener("click",function(){
  var enabled=document.getElementById("csvGrid").classList.toggle("show-filters");
  this.setAttribute("aria-expanded",String(enabled));
  if(!enabled)table.clearHeaderFilter();
  table.redraw(true);
});
})();
</script>
</body></html>\n`;
  return projectCanonicalEditor(html, parts.canonicalEditor);
}

function projectCanonicalEditor(html, canonicalEditor) {
  const offlineCss = `
    header, main, footer { width:min(1180px,calc(100% - 28px)); margin:auto; }
    header { padding:24px 0 10px; }
    main { display:grid; gap:16px; padding:8px 0 24px; }
    .panel { background:var(--panel); border:1px solid var(--line); border-radius:8px; padding:17px; box-shadow:var(--shadow); }
    #csvGrid { border:1px solid var(--line); border-radius:9px; min-height:240px; }
    .csv-toolbar { border:1px solid var(--line); border-radius:8px; margin:10px 0; }
    #csvGrid:not(.show-filters) .tabulator-header-filter { display:none; }
    .tabulator-cell.invalid-cell { background:#ffe7e7!important; outline:2px solid var(--danger); outline-offset:-2px; }
    footer { padding:10px 0 32px; color:var(--muted); }
  `;
  return html
    .replace("<body>", `<body>\n${canonicalEditor.sprite}`)
    .replace(/<style>\s*:root\{[\s\S]*?<\/style>/u, `<style>${canonicalEditor.css}${offlineCss}</style>`)
    .replace(/<section class="panel" aria-labelledby="modelTitle">[\s\S]*?<\/section>\s*(?=<section class="panel" aria-labelledby="csvTitle">)/u, () => `${canonicalEditor.panel}\n`);
}

function validateOfflineBundle(html) {
  const forbidden = [
    /<(?:script|link|img|iframe|audio|video|source)\b[^>]+(?:src|href)\s*=\s*["'](?!data:|#)/iu,
    /\b(?:WebSocket|EventSource)\s*\(/u,
    /\bimport\s*\(/u,
  ];
  for (const pattern of forbidden) {
    if (pattern.test(html)) throw new Error(`Bundle offline contém dependência externa proibida: ${pattern}`);
  }
  for (const required of [
    "WhatSendCsv",
    "WhatSendPackage",
    "WhatSendAdvisory",
    "WhatSendExpression",
    "WhatSendTemplateContract",
    "Em desenvolvimento: este software pode conter erros.",
    "Content-Security-Policy",
    "connect-src 'none'",
    'id="insertAttachmentButton"',
    'id="templatePreview"',
    "Renomear coluna",
    "sourceParity",
    "data:image/svg+xml;base64,",
  ]) {
    if (!html.includes(required)) throw new Error(`Bundle offline incompleto: ${required}`);
  }
  const parityMatch = html.match(/<script type="application\/json" id="sourceParity">([^<]+)<\/script>/u);
  if (!parityMatch) throw new Error("Bundle offline sem manifesto de paridade.");
  let embeddedParity;
  try {
    embeddedParity = JSON.parse(parityMatch[1]);
  } catch (error) {
    throw new Error(`Manifesto de paridade inválido: ${error.message}`);
  }
  const currentParity = buildParityManifest();
  if (JSON.stringify(embeddedParity) !== JSON.stringify(currentParity)) {
    throw new Error("Bundle offline diverge das fontes canônicas; regenere o artefato.");
  }
}

function escapeHtml(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

if (require.main === module) {
  const targetDir = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT_DIR, "dist");
  const result = buildOfflineBundle(targetDir);
  console.log(`Bundle offline gerado: ${path.relative(ROOT_DIR, result.outputPath)} (${result.sha256})`);
}

module.exports = {
  OFFLINE_BUNDLE_NAME,
  buildCanonicalEditorProjection,
  buildOfflineBundle,
  buildParityManifest,
  validateOfflineBundle,
};
