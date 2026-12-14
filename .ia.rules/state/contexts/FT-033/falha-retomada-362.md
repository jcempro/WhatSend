# Linha 362 — falha da atualização e recuperação do reinício

Base do produto examinada em `544c930`. Na linha 362, o resultado original da atualização precisa permanecer visível quando a restauração funciona. Uma falha do reinício precisa informar ao operador como recuperar a aplicação.

| Fonte | Evidência disponível para o parecer |
| --- | --- |
| `scripts/update-project.js:652–673` | Depois de tentar restaurar o snapshot, o fluxo grava `status: "falhou"`, o erro original e o desfecho da restauração. Se a restauração funcionou, marca o reinício como necessário. |
| `src/update-state.js:160–170` | `failUpdateRestart` grava `restart.status` e `restart.error` como metadados, preservando o estado terminal principal. |
| `src/gui.js:299–303` | Ao iniciar, a GUI monta a mensagem de log com `result`, `error` e `recovery` do estado principal. |
| `src/gui.js:6260–6268` | Ao falhar o agendamento, o processo que tentou reiniciar registra o erro secundário no estado e emite mensagem com o texto da exceção. |

## Parecer sobre o que o operador recebe

Aguardando revisão local.
