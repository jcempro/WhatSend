# Linha 354 — consulta depois do encerramento

Base local `68d931a`. O requisito pede que o estado terminal continue consultável pela CLI e pela GUI. Recorte do leitor de disco e da entrada de linha de comando do atualizador.

**src/update-state.js (79–87)**

```js
function readUpdateState(rootDir) {
  const filePath = updateStatePath(rootDir);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return null;
  try {
    return normalizeUpdateState(JSON.parse(fs.readFileSync(filePath, "utf8")));
  } catch {
    return null;
  }
}
```

**scripts/update-project.js (524–535)**

```js
function parseUpdateArgs(argv = []) {
  const parsed = { action: "software", confirm: false, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--action") parsed.action = argv[++index] || "";
    else if (value === "--confirm") parsed.confirm = true;
    else if (value === "--help") parsed.help = true;
    else throw new Error(`Parâmetro de atualização inválido: ${value}`);
  }
  if (!UPDATE_ACTIONS.has(parsed.action)) throw new Error(`Ação de atualização inválida: ${parsed.action}`);
  return parsed;
}
```

**scripts/update-project.js (677–688)**

```js
if (require.main === module) {
  const args = parseUpdateArgs(process.argv.slice(2));
  if (args.help) {
    console.log("Uso: node scripts/update-project.js --action whatsapp-web.js|dependencies|software|revert --confirm");
    process.exitCode = 0;
  } else {
    updateProject({ action: args.action, confirmed: args.confirm }).catch((err) => {
    console.error(`Atualização falhou: ${err.message}`);
    process.exitCode = 1;
    });
  }
}
```

## Parecer

A entrada de scripts/update-project.js aceita ação, confirmação e ajuda. Ela não oferece uma operação para consultar o resultado depois do encerramento. O leitor readUpdateState recupera o registro em disco, e a GUI o usa para reapresentar o terminal da operação. A ajuda e a rejeição de --status com código 1 confirmaram o limite desta CLI.
