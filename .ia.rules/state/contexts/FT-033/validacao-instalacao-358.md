# Linha 358 — validação de instalação

Base local `84dc312`. A linha 358 exige validação de instalação e compatibilidade. Este recorte cobre os verificadores chamados antes de registrar o sucesso.

**scripts/update-project.js (518–522)**

```js
function validateUpdate(rootDir = ROOT_DIR) {
  JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));
  JSON.parse(fs.readFileSync(path.join(rootDir, "package-lock.json"), "utf8"));
  run(process.execPath, ["--check", "main.js"], { rootDir });
}
```

**scripts/update-project.js (614–632)**

```js
      publish({ phase: "resolvendo_dependencias", status: "resolvendo_dependencias" });
      run("npm", ["install"], { rootDir });
      writeInstalledVersion(source, rootDir);
    }

    run("npm", ["prune"], { rootDir });
    publish({ phase: "validando_navegador", status: "validando_navegador" });
    run("node", ["scripts/ensure-browser.js"], { rootDir });
    publish({ phase: "validando_aplicacao", status: "validando" });
    validateUpdate(rootDir);
    writeLastUpdate(snapshot, { action, success: true }, rootDir);
    publish({
      phase: "concluida",
      restart: { required: true, status: "pendente" },
      result: "Atualização concluída e validada.",
      status: "concluida",
    });
    console.log("Atualização concluída. O servidor e a GUI serão reiniciados automaticamente.");
    return { action, restartRequired: true, state: updateState, updated: true };
```

## Parecer

Aguardando revisão local.
