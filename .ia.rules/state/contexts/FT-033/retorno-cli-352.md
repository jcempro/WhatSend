# Linha 352 — retorno da CLI

Base local `4973cde`. A linha 352 exige que a CLI apresente estado, progresso, resultado, erro relevante e orientação sucinta de recuperação. Este recorte documenta a saída da CLI ao falhar uma atualização.

**scripts/update-project.js (542–553)**

```js
  const onState = typeof options.onState === "function" ? options.onState : emitUpdateState;
  let updateState = createUpdateOperation(action);
  let snapshot = null;
  const publish = (changes, transitionOptions = {}) => {
    updateState = transitionUpdateState(rootDir, updateState, changes, {
      onState,
      ...transitionOptions,
    });
    return updateState;
  };
  writeUpdateState(rootDir, updateState);
  onState(updateState);
```

**scripts/update-project.js (651–673)**

```js
    }
    publish({
      error: error.message,
      phase: "falhou",
      recovery: rollbackSucceeded
        ? "Estado anterior restaurado automaticamente."
        : rollbackError
          ? `Recuperação automática falhou: ${rollbackError.message}`
          : "A operação falhou antes da criação do snapshot.",
      restart: {
        required: rollbackSucceeded,
        status: rollbackSucceeded ? "pendente" : "nao_requerido",
      },
      result: "Atualização falhou.",
      rollback: {
        attempted: Boolean(snapshot),
        error: rollbackError ? rollbackError.message : "",
        succeeded: rollbackSucceeded,
      },
      status: "falhou",
    });
    error.updateState = updateState;
    throw error;
```

**scripts/update-project.js (677–686)**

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
```

**src/update-state.js (173–175)**

```js
function emitUpdateState(state, stream = process.stdout) {
  stream.write(`${UPDATE_STATE_MARKER}${JSON.stringify(state)}\n`);
}
```

## Parecer

Na falha, a CLI envia ao operador, via `stdout`, um estado estruturado (marcado e serializado em JSON) contendo `status: "falhou"`, `result`, `recovery`, `restart` e `rollback`; e, via `stderr`, uma mensagem curta de erro (`Atualização falhou: <message>`) com código de saída `1`. A orientação de recuperação está limitada ao que for declarado em `recovery`, sem suposições ou ações automáticas além do rollback automático já tentado.
