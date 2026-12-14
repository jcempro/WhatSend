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

O atualizador lê os dois manifestos como JSON e verifica a sintaxe do ponto de entrada. O instalador do navegador aceita um endpoint configurado ou procura um executável, tentando instalá-lo se necessário. Esse fluxo termina antes de estabelecer uma conexão com o navegador ou de carregar os módulos da aplicação.

Na revisão local de `544c930`, uma cópia isolada continha dois manifestos com `{}` e um `main.js` que importava uma dependência ausente. O Node retornou 0 para `--check main.js` e 1 ao executar o mesmo arquivo, com `MODULE_NOT_FOUND`. Nesse Windows, chamar a função real `validateUpdate` expôs outra falha. O auxiliar `run` usou shell com o caminho do Node em `C:\Program Files\nodejs`; a execução parou em `C:\Program` antes da checagem sintática.

Os lançadores Windows e Unix e a GUI avisam do risco antes da confirmação. O atualizador chama `npm prune`, tenta restaurar o snapshot disponível após uma falha e persiste o desfecho dessa tentativa. A validação funcional e a preservação de modelos operacionais continuam pendentes (ver também as linhas 356 e 376). O ensaio usou somente a cópia sintética, sem executar instalação ou restauração no ambiente de uso.
