// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido AS IS, sem garantias de qualquer tipo.

process.env.MIN_DELAY_MS = "0";
process.env.MAX_DELAY_MS = "0";

const assert = require("node:assert/strict");
const { once } = require("node:events");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { setTimeout: delay } = require("node:timers/promises");
const { createGuiHttpServer, createGuiState, hasActiveGuiOperations } = require("../src/gui");
const { acquireCampaign, transitionCampaign, readCampaignState } = require("../src/campaign-state");
const { createSession } = require("../src/sessions");

function createFixturePaths(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "whatsend-preflight-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const logsDir = path.join(root, "logs");
  const paths = {
    root, logsDir,
    auth: path.join(root, "auth"),
    sessionsFile: path.join(root, "sessions.json"),
    csv: path.join(root, "clientes.csv"),
    template: path.join(root, "modelo.md"),
    templateBaseDir: root,
    messageCache: path.join(logsDir, "mensagens.json"),
    sent: path.join(logsDir, "enviados.csv"),
    errors: path.join(logsDir, "erros.csv"),
    skipped: path.join(logsDir, "pulos.csv"),
    warnings: path.join(logsDir, "avisos.csv"),
  };
  fs.writeFileSync(paths.csv, "nome,telefone\nTeste,11955550000\n");
  paths.activeSession = { id: "default", name: "Principal" };
  fs.mkdirSync(path.join(paths.auth, "session"), { recursive: true });
  return paths;
}

test("pré-validação com anexo ausente encerra a campanha e libera nova tentativa", async (t) => {
  const paths = createFixturePaths(t);
  const { root } = paths;
  fs.writeFileSync(paths.template, "Imagem de teste ![imagem](ausente.png)");
  const spareSession = createSession("Reserva", paths);
  const obsoleteSession = createSession("Obsoleta", paths);
  const sends = [];
  let releaseSend;
  const sendGate = new Promise((resolve) => { releaseSend = resolve; });
  const client = {
    destroy: async () => { throw new Error("O cliente de teste deve permanecer conectado"); },
    getNumberId: async (number) => ({ _serialized: number + "@c.us" }),
    sendMessage: async (to, body) => {
      sends.push({ to, body });
      await sendGate;
      return { id: { _serialized: "mensagem-de-teste" } };
    },
  };
  const state = createGuiState(paths);
  state.whatsappReady = true;
  const server = createGuiHttpServer(client, paths, {}, state);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;

  const editorResponse = await fetch(base + "/editor-v4");
  assert.equal(editorResponse.status, 200);
  assert.match(editorResponse.headers.get("content-type"), /text\/html/);
  assert.equal(await editorResponse.text(), fs.readFileSync(path.join(__dirname, "../prototipo/v4/offline.html"), "utf8"));
  assert.deepEqual(sends, []);

  function post(endpoint, payload) {
    return fetch(base + endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  const submit = (operationKey) => post("/api/run", { operationKey });

  async function status() {
    const result = await fetch(base + "/api/status");
    assert.equal(result.status, 200);
    return (await result.json()).state;
  }

  const start = await submit("primeira");
  assert.equal(start.status, 422);
  assert.match((await start.json()).error, /ausente\.png/u);
  const first = await status();
  const persisted = readCampaignState(root, "default");
  assert.equal(persisted.status, "falhou");
  assert.equal(persisted.idempotencyKey, "primeira");
  assert.ok(persisted.completedAt);
  assert.match(persisted.error, /ausente\.png/u);
  assert.equal(first.campaign.id, persisted.id);
  assert.equal(first.campaign.status, "falhou");
  assert.equal(first.busy, false);
  assert.equal(hasActiveGuiOperations(state), false);
  assert.equal(sends.length, 0);
  assert.equal(fs.readFileSync(paths.sent, "utf8").trim().split(/\r?\n/u).length, 1);

  const renamed = await post("/api/sessions/rename", { sessionId: spareSession.id, name: "Apoio" });
  assert.equal(renamed.status, 200, await renamed.text());
  const removed = await post("/api/sessions/remove", { sessionId: obsoleteSession.id });
  assert.equal(removed.status, 200, await removed.text());
  const afterChanges = await status();
  assert.deepEqual(afterChanges.sessions.map(({ id, name }) => ({ id, name })), [
    { id: "default", name: "Principal" },
    { id: spareSession.id, name: "Apoio" },
  ]);
  assert.equal(afterChanges.activeSession.id, "default");
  const storeBeforeRetry = fs.readFileSync(paths.sessionsFile, "utf8");
  const message = "Mensagem de teste.";
  fs.writeFileSync(paths.template, message);
  const retry = await submit("segunda");
  assert.equal(retry.status, 202, await retry.text());
  let second;
  try {
    second = await status();
    assert.equal(second.busy, true);
    const repeated = await submit("segunda");
    assert.equal(repeated.status, 202);
    const reuse = await repeated.json();
    assert.equal(reuse.reused, true);
    assert.equal(reuse.campaign.id, second.campaign.id);
    const conflict = await submit("concorrente");
    assert.equal(conflict.status, 409, await conflict.text());
    for (const [action, payload] of [
      ["create", { name: "Outra" }],
      ["switch", { sessionId: spareSession.id }],
      ["rename", { sessionId: spareSession.id, name: "Alterada" }],
      ["remove", { sessionId: spareSession.id }],
    ]) {
      const blocked = await post("/api/sessions/" + action, payload);
      assert.equal(blocked.status, 409, await blocked.text());
    }
    assert.equal(fs.readFileSync(paths.sessionsFile, "utf8"), storeBeforeRetry);
    const stillActive = await status();
    assert.equal(stillActive.activeSession.id, "default");
    assert.equal(stillActive.campaign.id, second.campaign.id);
  } finally {
    releaseSend();
  }
  const deadline = Date.now() + 5000;
  while (second.busy && Date.now() < deadline) {
    await delay(20);
    second = await status();
  }
  assert.notEqual(second.campaign.id, first.campaign.id);
  assert.equal(second.campaign.idempotencyKey, "segunda");
  assert.equal(second.campaign.status, "concluido");
  const completed = readCampaignState(root, "default");
  assert.equal(completed.id, second.campaign.id);
  assert.equal(completed.status, "concluido");
  assert.ok(completed.completedAt);
  assert.equal(second.busy, false);
  assert.equal(hasActiveGuiOperations(state), false);
  assert.deepEqual(sends, [{ to: "5511955550000@c.us", body: message }]);
  assert.equal(fs.readFileSync(paths.sent, "utf8").trim().split(/\r?\n/u).length, 2);
});

test("GUI recupera referência ao OGG e conta apenas envios confirmados, inclusive após renomear", async (t) => {
  const { resolveBrowserExecutablePath } = require("../src/browser");
  let executablePath;
  try {
    executablePath = resolveBrowserExecutablePath();
  } catch (err) {
    if (err.message.includes("Chrome/Chromium/Edge não encontrado")) return t.skip("Navegador local não provisionado.");
    throw err;
  }
  const paths = createFixturePaths(t);
  fs.writeFileSync(paths.template, "");
  const source = process.env.WHATSEND_TEST_OGG;
  const bytes = source ? fs.readFileSync(source) : Buffer.concat([Buffer.from("OggS"), Buffer.alloc(24), Buffer.from("OpusHead")]);
  const calls = [];
  let release;
  let started;
  const removable = createSession("Secundária", paths);
  const client = {
    destroy: async () => { throw new Error("Reinício isolado no teste da GUI"); },
    getNumberId: async (number) => ({ _serialized: number + "@c.us" }),
    sendMessage: async (_to, media, options) => {
      calls.push({ name: media.filename, sameBytes: Buffer.from(media.data, "base64").equals(bytes), voice: options.sendAudioAsVoice });
      return new Promise((resolve) => {
        release = resolve;
        started();
      });
    },
  };
  const state = createGuiState(paths);
  state.whatsappReady = true;
  const server = createGuiHttpServer(client, paths, {}, state);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await require("puppeteer").launch({ executablePath, headless: true, args: ["--disable-background-networking"],
    userDataDir: path.join(paths.root, "perfil") });
  try {
    const names = [source ? path.basename(source) : "voz original.ogg", "áudio [renomeado].opus"];
    for (const [index, name] of names.entries()) {
      const page = await browser.newPage();
      page.setDefaultTimeout(12000);
      page.on("dialog", (dialog) => {
        const message = dialog.message();
        if (message.includes("Novo nome")) return dialog.accept("Principal editada");
        if (message.includes("Qual sessão")) return dialog.accept(removable.id);
        if (message.includes("Nome da nova")) return dialog.accept("Sessão criada no teste");
        return dialog.accept();
      });
      const external = index === 0 ? acquireCampaign(paths.root, "default", "externa").state : null;
      await page.goto(base);
      if (external) {
        await page.waitForFunction(() => document.querySelector("#newSessionButton").disabled);
        transitionCampaign(paths.root, external, "falhou", { error: "Falha de anexo na execução externa" });
        await page.waitForFunction(() => ["newSessionButton", "renameSessionButton", "removeSessionButton", "runButton"]
          .every((id) => !document.getElementById(id).disabled));
        await page.click("#renameSessionButton");
        await page.waitForFunction(() => document.getElementById("sessionSelect").selectedOptions[0]?.textContent.includes("Principal editada"));
        await page.click("#removeSessionButton");
        await page.waitForFunction(() => document.getElementById("sessionSelect").options.length === 1);
        assert.deepEqual((await (await fetch(base + "/api/status")).json()).state.sessions.map((item) => item.name), ["Principal editada"]);
      }
      await page.waitForFunction(() => !document.querySelector("#runButton").disabled);
      const file = path.join(paths.root, name);
      fs.writeFileSync(file, bytes);
      await (await page.$("#embeddedAttachmentInput")).uploadFile(file);
      await page.waitForFunction(() => document.querySelector("#templateEditorInput").value.includes("@embed:"));
      await page.$eval("#templateEditorInput", (field) => {
        field.value = "";
        field.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await page.waitForSelector("#templateMediaStatus button");
      await page.click("#runButton");
      await page.waitForFunction(() => document.querySelector("#message").textContent.includes("sem referência"));
      assert.equal(calls.length, index);
      await page.click("#templateMediaStatus button");
      await page.waitForFunction(() => document.querySelector("#templateEditorInput").value.startsWith("![Anexo](@embed:"));
      await page.$eval("#resetSent", (field) => { field.checked = true; });
      for (const confirmed of index === 0 ? [true] : [false, true]) {
        const before = calls.length;
        const sending = new Promise((resolve) => { started = resolve; });
        await page.click("#runButton");
        await page.waitForFunction(() => document.querySelector("#message").textContent.includes("Enviados: 0"));
        await sending;
        assert.deepEqual(calls[before], { name, sameBytes: true, voice: true });
        release(confirmed ? { id: { _serialized: "confirmacao-simulada" } } : undefined);
        await page.waitForFunction(() => document.querySelector("#message").textContent.includes("Processamento concluído"));
        const result = await page.$eval("#message", (field) => field.textContent);
        assert.match(result, confirmed ? /Enviados: 1.*Com erro: 0/u : /concluído com falhas.*Enviados: 0.*Com erro: 1/u);
        assert.equal(fs.readFileSync(paths.sent, "utf8").trim().split(/\r?\n/u).length, confirmed ? 2 : 1);
        assert.equal(calls.length, before + 1);
      }
      if (index === names.length - 1) {
        const response = page.waitForResponse((result) => result.url().endsWith("/api/sessions/create"));
        await page.click("#newSessionButton");
        assert.equal((await response).status(), 201);
        assert.ok((await (await fetch(base + "/api/status")).json()).state.sessions.some((item) => item.name === "Sessão criada no teste"));
        await delay(350);
      }
      await page.close();
    }
  } finally {
    release?.();
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
