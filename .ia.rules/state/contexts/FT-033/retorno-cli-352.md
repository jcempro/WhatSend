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

Quando a operação chega ao tratamento de falha, a CLI emite em `stdout` um registro JSON identificado por `WHAT_SEND_UPDATE_STATE`, com o erro, o resultado, a recuperação e os estados de reinício e restauração. A restauração só é tentada quando existe snapshot. O campo `recovery` informa o desfecho da tentativa ou a falha anterior à criação do snapshot. A CLI escreve a mensagem de erro em `stderr` e encerra com código 1. Ao rejeitar um pedido sem confirmação, ela também encerra com código 1, mas deixa `stdout` vazio porque a operação ainda não foi criada.
