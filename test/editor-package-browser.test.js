// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido AS IS, sem garantias de qualquer tipo.

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { setTimeout: delay } = require("node:timers/promises");
const { pathToFileURL } = require("node:url");
const { buildOfflineBundle } = require("../scripts/build-offline-bundle");
const { resolveBrowserExecutablePath } = require("../src/browser");
const { buildGuiTemplatePreview, renderGuiHtml } = require("../src/gui");
const { parseCsv } = require("../src/csv-contract");
const { createPackage, parsePackage, stringifyPackage } = require("../src/whatsend-package");

function contrast(foreground, background) {
  const luminance = (color) => color.match(/[\d.]+/g).slice(0, 3).reduce((sum, component, index) => {
    const value = Number(component) / 255;
    const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    return sum + linear * [0.2126, 0.7152, 0.0722][index];
  }, 0);
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

async function editPreview(page, text) {
  await page.$eval("#templateEditorInput", (field, value) => {
    field.value = value;
    field.setSelectionRange(0, 0);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }, text);
}

async function verifyPostingPreview(nodePage, offlinePage) {
  const template = "*Primeira*\ncontinua <b>literal</b>$PoStAgEm$![](foto.png)\n_Legenda_\n$postagem$\n![](voz.ogg)\nDepois";
  for (const width of [1024, 375]) {
    const snapshots = [];
    for (const page of [nodePage, offlinePage]) {
      await page.bringToFront();
      await page.setViewport({ width, height: 812 });
      await editPreview(page, template);
      const bubbles = "#templatePreview .wa-preview-group > .wa-bubble";
      await page.waitForFunction((selector) => document.querySelectorAll(selector).length === 4, {}, bubbles);
      const snapshot = await page.$$eval(bubbles, (nodes) => nodes.map((node, i) => {
        const box = node.getBoundingClientRect();
        const css = getComputedStyle(node);
        return { text: node.textContent, media: node.classList.contains("media"),
          formatted: [...node.querySelectorAll("strong, em, b")].map((tag) => tag.tagName),
          radius: css.borderRadius, background: css.backgroundColor,
          visible: box.width > 0 && box.height > 0 && (!i || box.top > nodes[i - 1].getBoundingClientRect().bottom) };
      }));
      assert.deepEqual(snapshot.map((item) => item.text), ["Primeira\ncontinua <b>literal</b>", "▧foto.pngLegenda", "♪voz.ogg", "\nDepois"]);
      assert.deepEqual(snapshot.map((item) => item.media), [false, true, true, false]);
      assert.deepEqual(snapshot[0].formatted, ["STRONG"]);
      assert.deepEqual(snapshot[1].formatted, ["STRONG", "EM"]);
      assert.ok(snapshot.every((item) => item.visible && parseFloat(item.radius) > 0));
      snapshots.push(snapshot);
    }
    assert.deepEqual(snapshots[0], snapshots[1], "Balões da GUI e do HTML em " + width + " px");
  }
  await editPreview(offlinePage, "Primeiro\n^^^\nSegundo$postagem$Terceiro");
  await offlinePage.click('#templateTabs [aria-label="Modelo 2"]');
  assert.deepEqual(await offlinePage.$$eval(".wa-bubble", (nodes) => nodes.map((n) => n.textContent)), ["Segundo", "Terceiro"]);
  await offlinePage.click('#templateTabs [aria-label="Modelo 1"]');
  assert.equal(await offlinePage.$eval(".wa-bubble", (node) => node.textContent), "Primeiro");
  await editPreview(offlinePage, "");
  await offlinePage.waitForSelector("#templatePreview .wa-preview-empty");
}

async function verifyControls(page, surface) {
  const backgrounds = {};
  for (const id of ["saveTemplateButton", "savePackageButton", "openPackageButton"]) {
    const selector = "#" + id;
    const measure = () => page.$eval(selector, async (button) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Promise.allSettled(button.getAnimations().map((animation) => animation.finished));
      const style = getComputedStyle(button);
      return { color: getComputedStyle(button.querySelector("svg")).color, background: style.backgroundColor,
        focus: button.matches(":focus-visible"), outline: style.outlineStyle, width: parseFloat(style.outlineWidth) };
    });
    await page.mouse.move(0, 0);
    const normal = await measure();
    backgrounds[id] = normal.background;
    await page.hover(selector);
    const hover = await measure();
    await page.mouse.down();
    const pressed = await measure();
    // Soltar fora do botão evita abrir o seletor ou iniciar um download nesta medição.
    await page.mouse.move(0, 0);
    await page.mouse.up();
    await page.focus(selector);
    await page.keyboard.down("Shift");
    await page.keyboard.press("Tab");
    await page.keyboard.up("Shift");
    await page.keyboard.press("Tab");
    const focus = await measure();
    assert.ok(focus.focus && focus.outline !== "none" && focus.width >= 2, surface + " foco " + id);
    const ratios = [normal, hover, focus].map(({color, background}) => contrast(color, background));
    assert.ok(ratios.every((ratio) => ratio >= 4.5), surface + " " + id + " " + ratios);
    assert.notEqual(hover.background, normal.background, JSON.stringify({surface, id, normal, hover, focus}));
    assert.ok(contrast(pressed.color, pressed.background) >= 4.5);
    await page.$eval(selector, (button) => { button.disabled = true; });
    try {
      await page.hover(selector);
      const disabled = await measure();
      assert.ok(contrast(disabled.color, disabled.background) >= 4.5);
      assert.notEqual(disabled.background, hover.background);
    } finally {
      await page.$eval(selector, (button) => { button.disabled = false; });
    }
    console.log(surface, id, "repouso/hover/foco", ratios.map((n) => n.toFixed(2)).join("/"));
  }
  assert.notEqual(backgrounds.savePackageButton, backgrounds.saveTemplateButton);
  assert.notEqual(backgrounds.openPackageButton, backgrounds.saveTemplateButton);
}

async function verifyPaintedWord(page, word, selected) {
  const region = await page.$eval("#templateEditorInput", (editor, { word, selected }) => {
    const style = getComputedStyle(editor);
    const highlight = document.querySelector("#templateHighlight");
    const canvas = document.createElement("canvas").getContext("2d");
    canvas.font = style.fontSize + " " + style.fontFamily;
    const prefix = editor.value.slice(0, editor.value.lastIndexOf(word));
    const bounds = editor.getBoundingClientRect();
    const colors = getComputedStyle(editor, "::selection");
    const rgb = (value) => value.match(/[\d.]+/g).slice(0, 3).map(Number);
    return {
      clip: { x: Math.ceil(bounds.left + scrollX + parseFloat(style.paddingLeft) + canvas.measureText(prefix).width),
        y: Math.ceil(bounds.top + scrollY + parseFloat(style.paddingTop)), width: Math.floor(canvas.measureText(word).width),
        height: Math.floor(parseFloat(style.lineHeight)) },
      foreground: rgb(selected ? colors.color : getComputedStyle(highlight).color),
      background: selected ? rgb(colors.backgroundColor) : [255, 255, 255],
    };
  }, { word, selected });
  const png = await page.screenshot({ clip: region.clip, encoding: "base64" });
  const counts = await page.evaluate(async ({ png, foreground, background }) => {
    const bitmap = new Image();
    bitmap.src = "data:image/png;base64," + png;
    await bitmap.decode();
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bitmap, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    return [foreground, background].map((rgb) => {
      let count = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (rgb.every((c, j) => Math.abs(c - pixels[i + j]) <= 32)) count++;
      }
      return count;
    });
  }, { png, foreground: region.foreground, background: region.background });
  assert.ok(counts[0] >= word.length && counts[1] >= word.length, "Glifos e fundo da palavra " + word + ": " + counts);
}

async function selectLastWord(page, word) {
  const input = "#templateEditorInput";
  await page.focus(input);
  await page.keyboard.press("End");
  await verifyPaintedWord(page, word, false);
  await page.keyboard.down("Shift");
  for (let index = 0; index < word.length; index++) await page.keyboard.press("ArrowLeft");
  await page.keyboard.up("Shift");
  await verifyPaintedWord(page, word, true);
  const selection = await page.$eval(input, (editor) => {
    const style = getComputedStyle(editor, "::selection");
    const highlight = document.querySelector("#templateHighlight");
    return { text: editor.value.slice(editor.selectionStart, editor.selectionEnd),
      color: style.color, background: style.backgroundColor, highlight: highlight.textContent,
      visible: highlight.checkVisibility(), caret: getComputedStyle(editor).caretColor };
  });
  assert.equal(selection.text, word);
  assert.ok(selection.visible && selection.highlight.includes(word));
  assert.ok(contrast(selection.color, selection.background) >= 4.5);
  assert.ok(contrast(selection.caret, "rgb(255, 255, 255)") >= 4.5);
}

async function savePackage(page, directory) {
  const target = path.join(directory, "modelo-whatsend.whatsend.json");
  await page.click("#savePackageButton");
  let lastError;
  for (let attempt = 0; attempt < 100; attempt++) {
    let content;
    try {
      content = await fs.readFile(target, "utf8");
      // O Chrome pode criar o arquivo de destino antes de gravar o JSON completo.
      JSON.parse(content);
    } catch (error) {
      if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
      lastError = error;
      await delay(50);
      continue;
    }
    return { target, parsed: await parsePackage(content) };
  }
  throw new Error("O navegador não concluiu o download de um pacote JSON válido.", { cause: lastError });
}

async function importPackage(page, file, expected) {
  const [chooser] = await Promise.all([page.waitForFileChooser(), page.click("#openPackageButton")]);
  await chooser.accept([file]);
  try {
    await page.waitForFunction((text) => document.querySelector("#templateEditorInput").value === text, { timeout: 5000 }, expected);
  } catch (cause) {
    const state = await page.evaluate(() => ({
      text: document.querySelector("#templateEditorInput").value,
      status: document.querySelector("#templateMediaStatus").textContent,
      csv: document.querySelector("#packageCsvStatus")?.textContent,
    }));
    throw new Error("Falha ao abrir " + path.basename(file) + ": " + JSON.stringify(state), { cause });
  }
}

test("editor Node e HTML offline abrem, editam e salvam o pacote pela toolbar", async (t) => {
  let executablePath;
  try {
    executablePath = resolveBrowserExecutablePath();
  } catch (error) {
    if (error.message.includes("Chrome/Chromium/Edge não encontrado")) return t.skip("Navegador local não provisionado.");
    throw error;
  }
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "whatsend-editor-"));
  t.after(() => fs.rm(root, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }));
  const bundle = buildOfflineBundle(root);
  const browser = await require("puppeteer").launch({ executablePath, headless: true,
    userDataDir: path.join(root, "perfil"), args: ["--disable-background-networking"] });
  try {
    const nodePage = await browser.newPage();
    const offlinePage = await browser.newPage();
    const csv = "nome;telefone\r\nTeste;11955550000\r\n";
    const errors = [];
    const downloads = {};
    const offlineHtml = await fs.readFile(bundle.outputPath);
    let offlineDownloadAvailable = false;
    for (const [surface, page] of [["node", nodePage], ["offline", offlinePage]]) {
      downloads[surface] = path.join(root, surface);
      await fs.mkdir(downloads[surface]);
      page.on("pageerror", (error) => errors.push(surface + ": " + error.message));
      page.on("dialog", (dialog) => dialog.accept());
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        const url = new URL(request.url());
        if (["file:", "data:", "blob:"].includes(url.protocol)) return request.continue();
        if (surface !== "node" || url.hostname !== "127.0.0.1") return request.abort();
        if (request.isNavigationRequest()) return request.respond({ contentType: "text/html; charset=utf-8", body: renderGuiHtml() });
        if (url.pathname === "/api/template/preview") {
          const result = buildGuiTemplatePreview(JSON.parse(request.postData()));
          return request.respond({ contentType: "application/json", body: JSON.stringify(result) });
        }
        if (url.pathname === "/api/offline-bundle/download") {
          return request.respond(offlineDownloadAvailable
            ? { contentType: "text/html; charset=utf-8", body: offlineHtml }
            : { status: 500, contentType: "application/json", body: JSON.stringify({ error: "Artefato indisponível" }) });
        }
        const body = url.pathname === "/api/inputs/default" ? { ok: true, csv: { name: "base.csv", content: csv } }
          : { ok: true, state: { status: "conectado", whatsappReady: true, sessions: [], log: [], progress: {} } };
        return request.respond({ contentType: "application/json", body: JSON.stringify(body) });
      });
      await page.bringToFront();
      await page.goto(surface === "node" ? "http://127.0.0.1/" : pathToFileURL(bundle.outputPath).href, { waitUntil: "domcontentloaded" });
      const rows = await page.$$eval(".wa-toolbar:not(.csv-toolbar)", (bars) => bars.map((bar) =>
        [...bar.querySelectorAll(":scope > button, :scope > .wa-toolbar-group > button")].map((button) => button.getAttribute("aria-label"))));
      assert.equal(rows.length, 3, surface);
      assert.deepEqual(rows[0].slice(0, 2), ["Abrir pacote", "Salvar pacote"]);
      assert.deepEqual(rows[1], ["Negrito", "Itálico", "Tachado", "Monoespaçado", "Inserir emoji", "Inserir anexo",
        "Inserir nova postagem", "Inserir variável", "Inserir saudação por horário"]);
      assert.equal(rows[2].length, 9);
      await verifyControls(page, surface);
      if (surface === "node") {
        await page.$eval("header", async (header) => {
          header.style.marginTop = "120px";
          window.scrollTo({ top: 0, behavior: "instant" });
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        await page.hover("#settingsButton");
        const hint = await page.$eval("#guiTooltip", (tooltip) => ({
          visible: !tooltip.hidden, placement: tooltip.dataset.placement,
          top: tooltip.getBoundingClientRect().top, buttonBottom: document.querySelector("#settingsButton").getBoundingClientRect().bottom,
        }));
        assert.ok(hint.visible && hint.placement === "bottom" && hint.top >= hint.buttonBottom, JSON.stringify(hint));
        await page.$eval("header", (header) => { header.style.marginTop = ""; });
      }
      const desktop = page.viewport();
      await page.setViewport({ width: 375, height: 812 });
      for (const id of ["templateEditorInput", "savePackageButton", "openPackageButton", "saveTemplateButton"]) {
        const fits = await page.$eval("#" + id, (element) => {
          const rect = element.getBoundingClientRect();
          return rect.width > 0 && rect.left >= 0 && rect.right <= document.documentElement.clientWidth + 1;
        });
        assert.ok(fits, surface + ": " + id + " ultrapassou a largura de 375 px");
      }
      await page.setViewport(desktop);
    }
    assert.deepEqual(errors, []);
    const cdp = await nodePage.createCDPSession();
    const setDownloads = (directory) => cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: directory });
    const input = "#templateEditorInput";
    await nodePage.bringToFront();
    const downloadButton = ".header-actions #saveOfflineButton";
    assert.equal(await nodePage.$eval(downloadButton, (button) => button.nextElementSibling?.id), "shutdownButton");
    await setDownloads(downloads.node);
    await nodePage.click(downloadButton);
    await nodePage.waitForFunction(() => document.querySelector("#message.error")?.textContent.includes("Artefato indisponível"));
    assert.deepEqual(await fs.readdir(downloads.node), []);
    offlineDownloadAvailable = true;
    await nodePage.click(downloadButton);
    await nodePage.waitForFunction(() => document.querySelector("#message.ok")?.textContent.includes("Download iniciado"));
    const htmlPath = path.join(downloads.node, `WhatSender-Editor-${require("../package.json").version}.html`);
    for (let attempt = 0; attempt < 100 && !(await fs.stat(htmlPath).catch(() => null)); attempt++) await delay(50);
    assert.deepEqual(await fs.readFile(htmlPath), offlineHtml);
    await nodePage.click(input);
    await nodePage.keyboard.type("Modelo de teste");
    await selectLastWord(nodePage, "teste");
    await nodePage.click('[data-wrap="_"]');
    await nodePage.waitForFunction(() => document.querySelector("#templateEditorInput").value === "Modelo de _teste_");
    await setDownloads(downloads.node);
    const fromNode = await savePackage(nodePage, downloads.node);
    assert.equal(fromNode.parsed.templateContent, "Modelo de _teste_");
    assert.deepEqual(parseCsv(fromNode.parsed.csvContent).records, parseCsv(csv).records);
    await offlinePage.bringToFront();
    for (const { id, insert } of require("../src/editor-actions").COMMON_EDITOR_ACTIONS) {
      await offlinePage.$eval(input, (field) => {
        field.value = "aXXb";
        field.focus();
        field.setSelectionRange(1, 3);
      });
      await offlinePage.click("#" + id);
      assert.equal(await offlinePage.$eval(input, (field) => field.value), "a" + insert + "b", id);
    }
    const gridRow = "#csvGrid .tabulator-row";
    assert.equal(await offlinePage.$$eval(gridRow, (rows) => rows.length), 1);
    const filters = "#csvGrid .tabulator-header-filter input";
    assert.equal(await offlinePage.$eval(filters, (field) => field.offsetWidth), 0);
    await offlinePage.click("#toggleGridFilters");
    assert.ok(await offlinePage.$eval(filters, (field) => field.offsetWidth) > 0);
    await offlinePage.click("#toggleGridFilters");
    await importPackage(offlinePage, fromNode.target, "Modelo de _teste_");
    const nameCell = '#csvGrid .tabulator-cell[tabulator-field="nome"]';
    await offlinePage.bringToFront();
    await offlinePage.$eval("#csvGrid", async (grid) => {
      grid.scrollIntoView({ block: "center", behavior: "instant" });
      await new Promise((resolve) => {
        const observer = new IntersectionObserver(([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        });
        observer.observe(grid);
      });
    });
    await offlinePage.focus(nameCell);
    await offlinePage.waitForSelector(nameCell + " input:focus");
    await offlinePage.keyboard.down("Control");
    await offlinePage.keyboard.press("a");
    await offlinePage.keyboard.up("Control");
    await offlinePage.keyboard.type("Equipe");
    await offlinePage.keyboard.press("Tab");
    await offlinePage.waitForSelector('#csvGrid .tabulator-cell[tabulator-field="telefone"]:focus-within');
    await offlinePage.keyboard.press("Tab");
    await offlinePage.waitForSelector(gridRow + ":nth-child(2) [tabulator-field=nome] input:focus");
    assert.equal(await offlinePage.$$eval(gridRow, (rows) => rows.length), 2);
    await offlinePage.keyboard.down("Shift");
    await offlinePage.keyboard.press("Tab");
    await offlinePage.keyboard.up("Shift");
    await offlinePage.waitForSelector(gridRow + ":first-child [tabulator-field=telefone] input:focus");
    await offlinePage.keyboard.press("Enter");
    await offlinePage.click(gridRow + ":nth-child(2) [tabulator-field=nome]");
    await offlinePage.keyboard.press("Enter");
    await offlinePage.click("#deleteRows");
    await offlinePage.waitForFunction(() => document.querySelectorAll("#csvGrid .tabulator-row").length === 1);
    await offlinePage.reload();
    await offlinePage.waitForFunction(() => document.querySelector("[tabulator-field=nome].tabulator-cell")?.textContent === "Equipe");
    await selectLastWord(offlinePage, "_teste_");
    await offlinePage.click('[data-wrap="*"]');
    const formatted = "Modelo de *_teste_*";
    await offlinePage.waitForFunction((value) => document.querySelector("#templateHighlight").textContent.includes(value), {}, formatted);
    await setDownloads(downloads.offline);
    const fromOffline = await savePackage(offlinePage, downloads.offline);
    assert.equal(fromOffline.parsed.templateContent, formatted);
    assert.deepEqual(parseCsv(fromOffline.parsed.csvContent).records, [{ nome: "Equipe", telefone: "11955550000" }]);
    await nodePage.bringToFront();
    await importPackage(nodePage, fromOffline.target, formatted);
    const withoutCsv = await createPackage({ templateContent: "Somente modelo" });
    const modelFile = path.join(root, "sem-base.whatsend.json");
    await fs.writeFile(modelFile, stringifyPackage(withoutCsv));
    const alternateFile = path.join(root, "alternativa.csv");
    await fs.writeFile(alternateFile, "nome;telefone\nOutro;11955550001\n");
    for (const [surface, page] of [["node", nodePage], ["offline", offlinePage]]) {
      await page.bringToFront();
      const selector = surface === "node" ? "#csvFile" : "#openCsv";
      const readGate = () => page.evaluate((field) => ({
        disabled: document.querySelector(field).disabled,
        checked: document.querySelector("#replaceCsv").checked,
        hidden: document.querySelector("#replaceCsvLabel").getClientRects().length === 0,
      }), selector);
      await importPackage(page, modelFile, "Somente modelo");
      assert.deepEqual(await readGate(), { disabled: false, checked: false, hidden: true });
      const gateDownloads = path.join(downloads[surface], "selecao");
      await fs.mkdir(gateDownloads);
      await setDownloads(gateDownloads);
      const noBaseExport = await savePackage(page, gateDownloads);
      await fs.unlink(noBaseExport.target);
      assert.equal(noBaseExport.parsed.csvContent, null);
      await importPackage(page, fromNode.target, "Modelo de _teste_");
      assert.deepEqual(await readGate(), { disabled: true, checked: false, hidden: false });
      await page.click("#replaceCsv");
      assert.equal((await readGate()).disabled, false);
      await (await page.$(selector)).uploadFile(alternateFile);
      await page.waitForFunction(() => document.querySelector("#packageCsvStatus").textContent.includes("alternativa.csv"));
      if (surface === "offline") {
        await page.reload();
        await page.waitForFunction(() => document.querySelector("#packageCsvStatus").textContent.includes("alternativa.csv"));
        assert.deepEqual(await readGate(), { disabled: true, checked: false, hidden: false });
      }
      const replacement = await savePackage(page, gateDownloads);
      assert.equal(parseCsv(replacement.parsed.csvContent).records[0].nome, "Outro");
      await importPackage(page, fromOffline.target, formatted);
      assert.deepEqual(await readGate(), { disabled: true, checked: false, hidden: false });
    }
    const exact = await createPackage({
      templateContent: "\uFEFF\uFEFFOlá 👋\r\nOutra\u2028linha\r\n",
      templateName: "recado.md",
      csvContent: "\uFEFF\uFEFFnome;telefone\r\nEquipe;11955550000\r\n",
      csvName: "equipe.csv",
      preserved: { integrity: { observacao: "revisado" } },
    });
    let source = path.join(root, "original.whatsend.json");
    await fs.writeFile(source, stringifyPackage(exact), "utf8");
    for (const [surface, page] of [["offline", offlinePage], ["node", nodePage]]) {
      await page.bringToFront();
      const editorText = surface === "offline" ? "\uFEFFOlá 👋\nOutra\u2028linha\n" : "\uFEFFOlá 👋\nOutra\nlinha\n";
      await importPackage(page, source, editorText);
      const directory = path.join(root, "bytes-" + surface);
      await fs.mkdir(directory);
      await setDownloads(directory);
      const exported = await savePackage(page, directory);
      assert.deepEqual(exported.parsed.document, exact, surface + " alterou o pacote sem edição");
      source = exported.target;
    }
    const voice = path.join(root, "áudio.ogg");
    const audio = process.env.WHATSEND_TEST_OGG ? await fs.readFile(process.env.WHATSEND_TEST_OGG) : Buffer.from("OggSfixture");
    await fs.writeFile(voice, audio);
    await offlinePage.bringToFront();
    await (await offlinePage.$("#embeddedAttachmentInput")).uploadFile(voice);
    await offlinePage.waitForFunction(() => document.querySelector("#templateEditorInput").value.includes("@embed:"));
    const mediaDirectory = path.join(root, "com-anexo");
    await fs.mkdir(mediaDirectory);
    await setDownloads(mediaDirectory);
    const mediaPackage = await savePackage(offlinePage, mediaDirectory);
    const { attachments } = require("../src/template").parseEmbeddedTemplate(mediaPackage.parsed.templateContent);
    const [attachment] = attachments.values();
    assert.equal(attachments.size, 1);
    assert.equal(attachment.name, "áudio.ogg");
    assert.equal(attachment.mime, "audio/ogg");
    assert.deepEqual(attachment.bytes, audio);
    await offlinePage.waitForFunction(() => document.querySelector("#templatePreview .wa-media-card")?.textContent.includes("áudio.ogg"));
    await verifyPostingPreview(nodePage, offlinePage);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
