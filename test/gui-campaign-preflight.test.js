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
const { readCampaignState } = require("../src/campaign-state");
const { createSession } = require("../src/sessions");

test("pré-validação com anexo ausente encerra a campanha e libera nova tentativa", async (t) => {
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
  fs.writeFileSync(paths.template, "Imagem de teste ![imagem](ausente.png)");
  paths.activeSession = { id: "default", name: "Principal" };
  fs.mkdirSync(path.join(paths.auth, "session"), { recursive: true });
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
    },
  };
  const state = createGuiState(paths);
  state.whatsappReady = true;
  const server = createGuiHttpServer(client, paths, {}, state);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;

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
  assert.equal(start.status, 202, await start.text());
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
