// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido "AS IS", sem garantias de qualquer tipo.

const { execFileSync } = require("node:child_process");
const path = require("node:path");

// Montagem síncrona na revisão preparada. O publicador oficial confere os resumos e envia os mesmos bytes.
exports.assemble = ({ payload: { version, commit } }) => {
  const cwd = path.resolve(__dirname, "../..");
  const run = (...args) => execFileSync(process.execPath, args, { cwd, stdio: "inherit", windowsHide: true });
  const channel = version.split("-").slice(1).join("-") || "stable";
  // A preparação oficial muda o lockfile. Nunca publique um inventário da revisão anterior.
  run("scripts/sync-attributions.js", "check");
  run("scripts/sync-gui-icons.js", "--check");
  const timestamp = execFileSync("git", ["show", "-s", "--format=%cI", commit], { cwd, encoding: "utf8" }).trim();
  run("scripts/build-dist.js", "--version", version, "--channel", channel, "--commit-sha", commit,
    "--generated-at", new Date(timestamp).toISOString(), "--official-release");
  run("scripts/validate-dist.js");
  run("scripts/print-release-outputs.js");
  return { ok: true, version, commit };
};
