// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido "AS IS", sem garantias de qualquer tipo.

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const { buildOfflineBundle, OFFLINE_BUNDLE_NAME } = require("../scripts/build-offline-bundle");
const { parseCsv, serializeCsv, validateHeaders, validateRecords } = require("../src/csv-contract");
const { loadCsv } = require("../src/data");
const { renderGuiHtml, validateGuiPayload } = require("../src/gui");
const { analyzeTemplate } = require("../src/template-advisory");
const { applyTemplate } = require("../src/template");
const WhatSendPackage = require("../src/whatsend-package");
const { readInstalledOfflineBundle } = require("../src/offline-artifact");

function withTempDir(callback) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "whatsend-todo-"));
  return Promise.resolve(callback(directory)).finally(() => fs.rmSync(directory, { force: true, recursive: true }));
}

test("telefone e fone são aliases exclusivos, case-insensitive e interoperáveis", async () => {
  assert.equal(validateHeaders(["Nome", "FONE", "valor"]).phoneHeader, "fone");
  assert.match(validateHeaders(["nome", "telefone", "Fone"]).errors.join(" "), /mutuamente exclusivos/u);
  assert.match(validateHeaders(["nome", "Nome", "fone"]).errors.join(" "), /duplicado/u);
  assert.match(validateHeaders(["nome"]).errors.join(" "), /telefone ou fone/u);
  const parsed = parseCsv("Nome;Fone;Observação\r\nMaria;11999999999;Olá\r\n");
  assert.equal(parsed.records[0].Fone, "11999999999");
  assert.equal(applyTemplate("${telefone}/${fone}", parsed.records[0]), "11999999999/11999999999");
  assert.equal(validateRecords(parsed.headers, parsed.records).ok, true);
  assert.deepEqual(
    validateRecords(["nome", "fone"], [{ nome: "", fone: "" }]).issues.map((issue) => issue.column),
    ["nome", "fone"],
  );
  assert.throws(() => parseCsv("nome;fone\nMaria\n"), /quantidade de colunas/u);

  await withTempDir((directory) => {
    const filePath = path.join(directory, "clientes.csv");
    fs.writeFileSync(filePath, "Nome;FONE\nMaria;11999999999\n", "utf8");
    assert.equal(loadCsv(filePath)[0].FONE, "11999999999");
    fs.writeFileSync(filePath, "nome;telefone;fone\nMaria;1;2\n", "utf8");
    assert.throws(() => loadCsv(filePath), /mutuamente exclusivos/u);
  });
});

test("serialização CSV é canônica, preserva texto e neutraliza fórmula", () => {
  const result = serializeCsv(["nome", "telefone", "nota"], [
    { nome: "Maria", telefone: "1199", nota: '=HYPERLINK("x")' },
  ]);
  assert.ok(result.content.startsWith("\ufeff"));
  assert.match(result.content, /^\ufeff"nome";"telefone";"nota"\r\n/u);
  assert.match(result.content, /"'=HYPERLINK\(""x""\)"/u);
  assert.ok(result.warnings.length > 0);
});

test("pacote unificado valida integridade e preserva campos adicionais", async () => {
  const document = await WhatSendPackage.createPackage({
    csvContent: "nome;fone\nMaria;1199\n",
    csvName: "base.csv",
    preserved: { extensionData: { origem: "teste" } },
    templateContent: "$diatarde$, ${nome}.",
    templateName: "mensagem.md",
  });
  const parsed = await WhatSendPackage.parsePackage(WhatSendPackage.stringifyPackage(document));
  assert.equal(parsed.document.extensionData.origem, "teste");
  assert.equal(parsed.templateContent, "$diatarde$, ${nome}.");
  assert.equal(parsed.csvContent, "nome;fone\nMaria;1199\n");
  const tampered = structuredClone(document);
  tampered.csv.content += "Outra;2\n";
  await assert.rejects(() => WhatSendPackage.parsePackage(tampered), /Integridade SHA-256 divergente/u);
});

test("reencapsulamento preserva metadados adicionais de integridade e recalcula os hashes", async () => {
  const original = await WhatSendPackage.createPackage({ templateContent: "Olá", csvContent: "nome;fone\nAna;123\n" });
  original.integrity.observacao = "revisado";
  const { document } = await WhatSendPackage.parsePackage(WhatSendPackage.stringifyPackage(original));
  const templateContent = "Bom dia!";
  const csvContent = "nome;fone\nAna;456\n";
  const saved = await WhatSendPackage.createPackage({ templateContent, csvContent, preserved: document });
  const hash = (content) => crypto.createHash("sha256").update(content, "utf8").digest("hex");
  assert.deepEqual(saved.integrity, {
    observacao: "revisado", algorithm: "SHA-256", template: hash(templateContent), csv: hash(csvContent),
  });
  assert.deepEqual(document, original);
  await WhatSendPackage.parsePackage(WhatSendPackage.stringifyPackage(saved));
});

test("pacote verifica os bytes UTF-8 exatos após remover somente o BOM externo", async () => {
  const template = "\uFEFFOlá 👋\r\n";
  const csv = "\uFEFFnome;fone\r\nAna;123\r\n";
  const document = await WhatSendPackage.createPackage({
    templateContent: "\uFEFF" + template,
    csvContent: "\uFEFF" + csv,
  });
  const hash = (content) => crypto.createHash("sha256").update(content, "utf8").digest("hex");
  assert.equal(document.template.content, template);
  assert.equal(document.csv.content, csv);
  assert.equal(document.integrity.template, hash(template));
  assert.equal(document.integrity.csv, hash(csv));
  const parsed = await WhatSendPackage.parsePackage("\uFEFF" + WhatSendPackage.stringifyPackage(document));
  assert.equal(parsed.templateContent, template);
  assert.equal(parsed.csvContent, csv);
  const changed = structuredClone(document);
  changed.template.content = template.slice(1);
  await assert.rejects(() => WhatSendPackage.parsePackage(changed), /Integridade SHA-256 divergente/u);
});

test("editor instalado confere os bytes do HTML e o vínculo com a distribuição", async () => {
  await withTempDir(async (directory) => {
    const built = buildOfflineBundle(directory);
    const metadata = path.join(directory, "whatsend-version.json");
    const writeMetadata = (packageVersion, offlineBundleSha256) =>
      fs.writeFileSync(metadata, JSON.stringify({ packageVersion, offlineBundleSha256 }));
    fs.writeFileSync(path.join(directory, "package.json"), JSON.stringify({ version: "1.0.0" }));
    writeMetadata("1.0.0", built.sha256);
    const html = fs.readFileSync(built.outputPath);
    assert.deepEqual(readInstalledOfflineBundle(directory), html);
    writeMetadata("2.0.0", built.sha256);
    assert.throws(() => readInstalledOfflineBundle(directory), /versão instalada/u);
    writeMetadata("1.0.0", "0".repeat(64));
    assert.throws(() => readInstalledOfflineBundle(directory), /SHA-256/u);
    writeMetadata("1.0.0", built.sha256);
    fs.appendFileSync(built.outputPath, " ");
    assert.throws(() => readInstalledOfflineBundle(directory), /SHA-256/u);
    fs.unlinkSync(built.outputPath);
    assert.throws(() => readInstalledOfflineBundle(directory), { code: "ENOENT" });
  });
});

test("análise editorial protege sintaxe e diferencia erro de aviso", () => {
  const issues = analyzeTemplate("Olá Maria, BOM DIA. `${Boa Noite}` $diatarde$ ![](https://x/Bom Dia.pdf)");
  assert.deepEqual(issues.map((issue) => issue.code), ["POSSIBLE_LITERAL_NAME", "LITERAL_DAY_GREETING"]);
  assert.deepEqual(issues.map((issue) => issue.severity), ["warning", "error"]);
  assert.equal(issues[1].message, "Saudação dependente do horário detectada. Substitua por $diatarde$.");
});

test("GUI integra aviso, título por estado, pacote, aliases e bloqueio editorial", () => {
  const guiSource = fs.readFileSync(path.join(__dirname, "..", "src", "gui.js"), "utf8");
  const html = renderGuiHtml();
  for (const expected of [
    "Em desenvolvimento: este software pode conter erros.",
    "100% Concluído — WhatSend",
    'title = "WhatSend"',
    "savePackageButton",
    "openPackageButton",
    "telefone ou fone",
    "/brand/favicon.svg",
    "/brand/apple-touch-icon.png",
    "WhatSendAdvisory",
  ]) assert.ok(html.includes(expected), expected);
  const manifest = fs.readFileSync(path.join(__dirname, "..", "src", "brand", "html-favicon", "site.webmanifest"), "utf8");
  assert.match(manifest, /\/brand\/web-app-manifest-512x512\.png/u);
  const result = validateGuiPayload({ templateText: "Bom dia, ${nome}." }, {
    csv: path.join(__dirname, "check-clientes.csv"),
    template: path.join(__dirname, "check-texto.md"),
  });
  assert.equal(result.ok, true);
  assert.equal(result.editorialIssues[0].code, "LITERAL_DAY_GREETING");
  const runRoute = guiSource.slice(guiSource.indexOf('url.pathname === "/api/run"'), guiSource.indexOf("function runGuiCampaign"));
  const closeServer = guiSource.slice(guiSource.indexOf("function closeServer"), guiSource.indexOf("function sendText"));
  assert.match(runRoute, /confirmEditorialIssues/u);
  assert.doesNotMatch(closeServer, /confirmEditorialIssues|validation\.editorialIssues/u);
});

test("bundle offline é único, íntegro, licenciado e sem dependência automática externa", async () => {
  await withTempDir((directory) => {
    const result = buildOfflineBundle(directory);
    const html = fs.readFileSync(result.outputPath, "utf8");
    const expectedHash = fs.readFileSync(`${result.outputPath}.sha256`, "utf8").split(/\s+/u)[0];
    assert.equal(path.basename(result.outputPath), OFFLINE_BUNDLE_NAME);
    assert.equal(expectedHash, crypto.createHash("sha256").update(html).digest("hex"));
    assert.match(html, /connect-src 'none'/u);
    assert.match(html, /Tabulator/u);
    assert.match(html, /MIT License/u);
    assert.match(html, /id="sourceParity"/u);
    const sourceParity = JSON.parse(html.match(/id="sourceParity">([^<]+)/u)[1]);
    assert.ok(sourceParity["src/gui.js"]);
    for (const [file, hash] of Object.entries(sourceParity)) {
      const canonical = fs.readFileSync(path.join(__dirname, "..", file), "utf8").replace(/\r\n/gu, "\n");
      assert.equal(hash, crypto.createHash("sha256").update(canonical).digest("hex"), file);
    }
    const changed = html.replace(sourceParity["src/gui.js"], "0".repeat(64));
    assert.throws(() => require("../scripts/build-offline-bundle").validateOfflineBundle(changed), /diverge das fontes/);
    assert.match(html, /id="templatePreview"/u);
    assert.match(html, /Renomear coluna/u);
    assert.match(html, /id="insertAttachmentButton"/u);
    assert.match(html, /id="insertEmojiButton"/u);
    assert.match(html, /function renderEditorPreview/u);
    assert.match(html, /data:image\/svg\+xml;base64,/u);
    assert.doesNotMatch(html, /<(?:script|link|img)\b[^>]+(?:src|href)=["']https?:/iu);
    assert.doesNotMatch(html, /<script\b[^>]+src=/iu);
    const executableScripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gu)]
      .filter((match) => !/application\/json/u.test(match[0]));
    for (const script of executableScripts) assert.doesNotThrow(() => new Function(script[1]));
  });
});

test("instalação usa motor atual, skipDownload oficial e overrides auditáveis", () => {
  const manifest = require("../package.json");
  const lock = require("../package-lock.json");
  const config = require("../.puppeteerrc.cjs");
  assert.equal(config.skipDownload, true);
  assert.equal(manifest.dependencies["puppeteer-core"], undefined);
  assert.equal(manifest.dependencies["whatsapp-web.js"], "^1.34.7");
  assert.equal(manifest.overrides["archiver-utils"].glob, "15.0.20");
  assert.equal(lock.packages["node_modules/glob"].version, manifest.overrides["archiver-utils"].glob);
  assert.equal(lock.packages["node_modules/readdir-glob"].version, manifest.overrides.archiver["readdir-glob"]);
  assert.equal(lock.packages["node_modules/unzipper"].version, manifest.overrides["whatsapp-web.js"].unzipper);
  assert.equal(lock.packages["node_modules/whatsapp-web.js"].version, "1.34.8");
  assert.equal(lock.packages["node_modules/puppeteer"].version, manifest.dependencies.puppeteer);
  const fromClient = require("node:module").createRequire(require.resolve("whatsapp-web.js"));
  assert.equal(fromClient.resolve("puppeteer"), require.resolve("puppeteer"));
});

test("cliente encerra o navegador e reabre a sessão antes de efetuar logout", async (t) => {
  const { resolveBrowserExecutablePath } = require("../src/browser");
  const { createWhatsAppClient } = require("../src/whatsapp");
  let executablePath;
  try {
    executablePath = resolveBrowserExecutablePath();
  } catch (error) {
    if (error.message.includes("Chrome/Chromium/Edge não encontrado")) return t.skip("Navegador local não provisionado.");
    throw error;
  }
  await withTempDir(async (directory) => {
    const launch = { executablePath, headless: true, args: ["--disable-background-networking"] };
    const paths = { auth: directory, sessionClientId: "fixture" };
    for (const operation of ["destroy", "logout"]) {
      const client = createWhatsAppClient(paths);
      let existingBrowser;
      try {
        if (operation === "logout") {
          existingBrowser = await require("puppeteer").launch({ ...launch, userDataDir: path.join(directory, "session-fixture") });
          client.options.puppeteer = { browserWSEndpoint: existingBrowser.wsEndpoint() };
        } else {
          client.options.puppeteer = launch;
        }
        const stopBeforeNavigation = new Error("Perfil local inicializado");
        client.initWebVersionCache = async () => { throw stopBeforeNavigation; };
        await assert.rejects(client.initialize(), (error) => error === stopBeforeNavigation);
        assert.equal(client.pupPage.url(), "about:blank");
        assert.equal(client.pupBrowser.connected, true);
        if (operation === "logout") {
          // A página local substitui somente a operação de rede de logout do WhatsApp.
          await client.pupPage.evaluate(() => { window.require = () => ({ Socket: { logout() {} } }); });
        }
        await client[operation]();
        assert.equal(client.pupBrowser.connected, false);
        assert.equal(fs.existsSync(client.authStrategy.userDataDir), operation === "destroy");
      } finally {
        if (client.pupBrowser?.connected) await client.pupBrowser.close();
        if (existingBrowser?.connected) await existingBrowser.close();
      }
    }
  });
});

test("pacote sem base distingue a ausência legítima de um CSV ou hash perdido", async () => {
  const original = await WhatSendPackage.createPackage({ templateContent: "Modelo", csvContent: "nome;fone\nAna;123" });
  const model = await WhatSendPackage.createPackage({ templateContent: "Modelo", preserved: original });
  assert.equal(Object.hasOwn(model, "csv"), false);
  assert.equal(Object.hasOwn(model.integrity, "csv"), false);
  assert.equal((await WhatSendPackage.parsePackage(model)).csvContent, null);
  for (const partial of [
    { ...model, integrity: original.integrity },
    { ...original, integrity: model.integrity },
    { ...model, csv: null },
    { ...model, template: { ...model.template, content: "Alterado" } },
  ]) await assert.rejects(() => WhatSendPackage.parsePackage(partial), /CSV|Integridade/u);
});
