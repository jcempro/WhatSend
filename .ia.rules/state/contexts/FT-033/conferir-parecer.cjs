// Confere as referências de um parecer contra o pacote numerado da FT-033.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function readLocal(name) {
  assert(/^[\w-]+\.(?:md|txt)$/.test(name), "Nome de arquivo inválido");
  const file = path.join(__dirname, name);
  assert(fs.lstatSync(file).isFile(), "Arquivo regular necessário");
  return fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
}

const [sourcesName, reportName] = process.argv.slice(2);
const sources = readLocal(sourcesName);
const [requirements] = sources.split(/^## /m);
const expected = [...requirements.matchAll(/^(\d+) /gm)].map(match => match[1]);
const blocks = new Set([...sources.matchAll(/^## (E\d+) [0-9a-f]{40}:/gm)].map(match => match[1]));
assert(expected.length && blocks.size, "Pacote sem requisitos ou fontes");

const report = readLocal(reportName);
const rows = report.split("\n").filter(line => line.trim() && !line.startsWith("#"));
const reviewed = [];
for (const row of rows) {
  const fields = row.split("|").map(field => field.trim());
  assert.equal(fields.length, 4, "Esperado: linha | estado | fontes | conclusão");
  const [line, status, sourcesField, conclusion] = fields;
  assert(["comprovada", "parcial", "pendente"].includes(status), "Estado inválido");
  const references = sourcesField.split(/\s+/);
  if (status !== "pendente" || sourcesField !== "-") {
    assert(references.every(reference => blocks.has(reference)), "Referência ausente do pacote");
  }
  assert(conclusion.length > 0, "Conclusão ausente");
  reviewed.push(line);
}
assert.deepEqual(reviewed, expected, "Requisitos ausentes, repetidos ou fora de ordem");
console.log(reviewed.length + " requisitos com referências formais válidas.");
