// Agrupa a origem textual das lacunas. O aceite do vínculo de implementação cabe à FT-033.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { isMaterialLine } = require("../../../core/runtime/scripts/rcf-trace.js");

const [mode, revision] = process.argv.slice(2);
assert(["gerar", "conferir"].includes(mode) && /^[0-9a-f]{40}$/.test(revision));
const git = (...args) => execFileSync("git", args, {
  encoding: "utf8", maxBuffer: 8 * 1024 * 1024, windowsHide: true,
});
const root = fs.realpathSync(git("rev-parse", "--show-toplevel").trim());
const dir = path.join(root, ".ia.rules", "state", "contexts", "FT-033");
assert.equal(fs.realpathSync(__dirname), dir);
const output = path.join(dir, "origens-" + revision.slice(0, 12) + ".md");
const rcf = git("show", revision + ":RCF.md").split(/\r?\n/);
const map = JSON.parse(git("show", revision + ":.ia.rules/state/traceability/rcf-map.json"));
const mapped = new Set(map.entries.filter(entry => entry.rcf === "RCF.md").map(entry => entry.line));
const missing = rcf.map((line, i) => isMaterialLine(line) && !mapped.has(i + 1) ? i + 1 : 0).filter(Boolean);
const blame = git("blame", "--line-porcelain", "--no-textconv", revision, "--", "RCF.md");
const groups = new Map();
const pending = new Set(missing);
let header;
let originalFile;
for (const line of blame.split(/\r?\n/)) {
  const match = /^([0-9a-f]{40}) (\d+) (\d+)(?: \d+)?$/.exec(line);
  if (match) {
    header = match;
    originalFile = undefined;
  } else if (line.startsWith("filename ")) {
    originalFile = line.slice(9);
  } else if (line.startsWith("\t") && header && pending.delete(Number(header[3]))) {
    const [, commit, historicalLine, currentLine] = header;
    assert.equal(line.slice(1), rcf[Number(currentLine) - 1]);
    assert(originalFile);
    if (!groups.has(commit)) groups.set(commit, []);
    groups.get(commit).push(currentLine + " → " + originalFile + ":" + historicalLine);
  }
}
assert.equal(pending.size, 0, "blame incompleto");
const report = [
  "# Origens textuais das sentenças pendentes", "",
  "Revisão examinada: `" + revision + "`. Sentenças: " + missing.length + ".",
  "Cada grupo identifica o commit que atribuiu a redação e os arquivos de código, testes ou distribuição alterados nele. A causalidade da implementação exige revisão do diff.",
];
for (const [commit, locations] of groups) {
  const paths = git("diff-tree", "--root", "--first-parent", "-m", "-r", "--no-commit-id", "--name-only",
    commit, "--", "main.js", "src", "scripts", "test", "package.json", "package-lock.json", "start.*", "atualizar.*")
    .trim().split(/\r?\n/).filter(Boolean);
  report.push("", "## " + commit, "", locations.join(", "), "",
    paths.length ? [...new Set(paths)].map(file => "`" + file + "`").join(", ") : "Nenhum arquivo nos caminhos de código, testes ou distribuição consultados.");
}
const expected = report.join("\n") + "\n";
if (mode === "gerar" && !fs.existsSync(output)) fs.writeFileSync(output, expected, { flag: "wx" });
assert(fs.lstatSync(output).isFile());
assert.equal(fs.readFileSync(output, "utf8").replace(/\r\n/g, "\n"), expected);
console.log(missing.length + " sentenças; " + groups.size + " commits; " + path.basename(output));
