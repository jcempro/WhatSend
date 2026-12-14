// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido AS IS, sem garantias de qualquer tipo.

process.env.CLIENT_DESTROY_TIMEOUT_MS = "50";

const assert = require("node:assert/strict");
const childProcess = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { setTimeout: delay } = require("node:timers/promises");
const { createGuiHttpServer, createGuiState } = require("../src/gui");
const { createSession } = require("../src/sessions");

for (const route of ["switch", "remove"]) {
  for (const failure of ["erro", "timeout"]) {
    test(`sessões/${route} preserva perfil e servidor após ${failure} no fechamento`, async (t) => {
      const root = fs.mkdtempSync(path.join(os.tmpdir(), "whatsend-session-"));
      t.after(() => fs.rmSync(root, { recursive: true, force: true }));
      const paths = { root, auth: path.join(root, "auth"), sessionsFile: path.join(root, "sessions.json") };
      const active = createSession("Origem", paths);
      const target = createSession("Destino", paths);
      paths.activeSession = active;
      const profile = path.join(paths.auth, "session-" + active.id);
      fs.mkdirSync(profile, { recursive: true });
      const marker = path.join(profile, "marcador.txt");
      fs.writeFileSync(marker, "perfil original");
      const originalStore = fs.readFileSync(paths.sessionsFile, "utf8");

      const spawn = t.mock.method(childProcess, "spawn", () => { throw new Error("reinício indevido"); });
      const destroy = t.mock.fn(async () => {
        if (failure === "erro") throw new Error("falha simulada do navegador");
        return new Promise(() => {});
      });
      const state = createGuiState(paths);
      const server = createGuiHttpServer({ destroy }, paths, {}, state);
      server.listen(0, "127.0.0.1");
      await once(server, "listening");
      t.after(() => server.listening && new Promise((resolve) => server.close(resolve)));
      const base = `http://127.0.0.1:${server.address().port}`;
      const response = await fetch(base + "/api/sessions/" + route, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: route === "switch" ? target.id : active.id }),
      });
      assert.equal(response.status, route === "switch" ? 202 : 200, await response.text());
      const deadline = Date.now() + 4000;
      while (state.status === "reiniciando_sessao" && Date.now() < deadline) await delay(20);
      assert.equal(destroy.mock.callCount(), 1);
      assert.equal(spawn.mock.callCount(), 0);
      assert.equal(server.listening, true);
      const status = await fetch(base + "/api/status");
      assert.equal(status.status, 200);
      const snapshot = (await status.json()).state;
      assert.equal(snapshot.status, "erro");
      assert.match(snapshot.lastError, /navegador não fechou com segurança/iu);
      assert.equal(snapshot.activeSession.id, active.id);
      assert.deepEqual(snapshot.sessions.map((session) => session.id).sort(), [active.id, target.id].sort());
      assert.equal(fs.readFileSync(paths.sessionsFile, "utf8"), originalStore);
      assert.equal(fs.readFileSync(marker, "utf8"), "perfil original");
    });
  }
}
