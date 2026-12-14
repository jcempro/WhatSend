// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido "AS IS", sem garantias de qualquer tipo.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const {
  acquireCampaign,
  campaignStatePath,
  readCampaignState,
  requestCampaignInterrupt,
  transitionCampaign,
} = require("../src/campaign-state");

test("Windows preserva o estado ao substituir o JSON da campanha sob bloqueio temporário", {
  skip: process.platform !== "win32",
}, (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "whatsend-campaign-"));
  t.after(() => fs.rmSync(root, { force: true, recursive: true }));
  const { state } = acquireCampaign(root, "sessao", "original");
  const target = campaignStatePath(root, "sessao");
  const rename = fs.renameSync;
  let failures = 1;
  let code = "EPERM";
  let lastError;
  const attempt = t.mock.method(fs, "renameSync", (source, dest) => {
    assert.equal(dest, target);
    if (failures > 0) {
      failures -= 1;
      lastError = Object.assign(new Error("renomeação simulada"), { code });
      throw lastError;
    }
    rename(source, dest);
  });
  const valid = transitionCampaign(root, state, "validando");
  assert.equal(attempt.mock.callCount(), 2);
  assert.equal(readCampaignState(root, "sessao").status, "validando");
  const previousBytes = fs.readFileSync(target);

  for (const errorCode of ["EPERM", "ENOENT"]) {
    code = errorCode;
    failures = 12;
    const before = attempt.mock.callCount();
    assert.throws(() => transitionCampaign(root, valid, "executando"), (error) => error === lastError && error.code === code);
    const calls = attempt.mock.callCount() - before;
    if (code === "ENOENT") assert.equal(calls, 1);
    else assert.ok(calls > 1 && calls < 10);
    assert.equal(readCampaignState(root, "sessao").status, "validando");
    assert.equal(readCampaignState(root, "sessao").id, state.id);
    assert.deepEqual(fs.readFileSync(target), previousBytes);
    assert.equal(fs.readdirSync(path.dirname(target)).some((name) => name.endsWith(".tmp")), false);
  }
});

test("campanha persiste transições monotônicas e libera exclusividade no terminal", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "whatsend-campaign-"));
  try {
    const acquired = acquireCampaign(root, "sessao A", "chave-1");
    assert.equal(acquired.created, true);
    assert.equal(acquired.state.status, "preparando");
    assert.equal(fs.existsSync(campaignStatePath(root, "sessao A")), true);

    const validating = transitionCampaign(root, acquired.state, "validando");
    const running = transitionCampaign(root, validating, "executando");
    const requested = requestCampaignInterrupt(root, "sessao A");
    assert.equal(requested.status, "interrupcao_solicitada");
    assert.equal(requested.interruptRequested, true);

    const stopping = transitionCampaign(root, requested, "interrompendo");
    const stopped = transitionCampaign(root, stopping, "interrompido");
    assert.equal(stopped.active, false);
    assert.equal(readCampaignState(root, "sessao A").status, "interrompido");

    const next = acquireCampaign(root, "sessao B", "chave-2");
    assert.equal(next.created, true);
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
});

test("campanha ativa rejeita concorrência e reutiliza chave idempotente", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "whatsend-campaign-"));
  try {
    const first = acquireCampaign(root, "sessao", "mesma-chave");
    const repeated = acquireCampaign(root, "sessao", "mesma-chave");
    assert.equal(repeated.created, false);
    assert.equal(repeated.state.id, first.state.id);
    assert.throws(
      () => acquireCampaign(root, "outra", "outra-chave"),
      /já está ativa/u,
    );
  } finally {
    fs.rmSync(root, { force: true, recursive: true });
  }
});
