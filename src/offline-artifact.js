// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido "AS IS", sem garantias de qualquer tipo.

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const OFFLINE_BUNDLE_NAME = "WhatSend-Modelo-Offline.html";

const OFFLINE_DOWNLOAD_NAME = `WhatSender-Editor-${require("../package.json").version}.html`;

function readInstalledOfflineBundle(directory) {
  const metadata = JSON.parse(fs.readFileSync(path.join(directory, "whatsend-version.json"), "utf8"));
  const pkg = JSON.parse(fs.readFileSync(path.join(directory, "package.json"), "utf8"));
  if (!pkg.version || metadata.packageVersion !== pkg.version) {
    throw new Error("O editor offline não corresponde à versão instalada.");
  }
  const file = path.join(directory, OFFLINE_BUNDLE_NAME);
  const content = fs.readFileSync(file);
  const hash = crypto.createHash("sha256").update(content).digest("hex");
  const checksum = fs.readFileSync(file + ".sha256", "utf8").trimEnd();
  if (hash !== metadata.offlineBundleSha256 || checksum !== hash + "  " + OFFLINE_BUNDLE_NAME) {
    throw new Error("Hash SHA-256 do editor offline divergente da distribuição instalada.");
  }
  return content;
}

module.exports = { OFFLINE_BUNDLE_NAME, OFFLINE_DOWNLOAD_NAME, readInstalledOfflineBundle };
