# Linhas 524 e 533 — precedência e validação

A linha 524 define a precedência execução, sessão, global e default. A linha 533 exige que parâmetros parciais herdem os demais e que o conjunto resolvido seja validado antes de persistir ou aplicar.

| Ensaio com o código atual em diretório temporário | Observação |
| --- | --- |
| Quatro processos Node novos. Cada um aplicou a sessão antes de carregar a configuração, como no início de `main.js`. | Para `RECENT_CONVERSATION_MINUTES`, o resultado foi 15 sem configuração, 21 após definir o global, 32 após acrescentar a sessão e 43 após acrescentar o valor de execução. O ensaio cobre essa chave. |
| A API pública `saveEnvSettings` gravou mínimo 5000 e máximo 10000 no global e recebeu somente máximo 5500 para a sessão. | O máximo 5500 foi persistido. O snapshot da API confirmou o mínimo global 5000 e o máximo 5500 da sessão. A relação central exige diferença mínima de 1000. |
| Controle pela mesma API: o mínimo 5000 e o máximo 5500 foram submetidos juntos na sessão. | O controle rejeitou o par pela diferença mínima. |

O diff de `66b9c7d` introduziu a aplicação de valores de sessão na inicialização, o salvamento por escopo e a validação de relações em `src/env-settings.js`.

## Parecer de precedência

Para a chave `RECENT_CONVERSATION_MINUTES`, a inicialização com `--session` resolveu os quatro escopos na ordem prevista. Os valores foram 15 (default), 21 (global), 32 (sessão) e 43 (execução). O commit `66b9c7d` introduziu a aplicação de valores da sessão na inicialização. Um controle adicional usou dois processos novos, a mesma configuração global (21) e a mesma sessão `amostra` (32). O parser público da CLI selecionou `amostra` nos dois casos. Com `--session`, a configuração resolveu 32. Com o equivalente `--sessao`, resolveu 21. A linha 524 fica pendente porque a hierarquia falha nesse caminho aceito pela CLI.

## Parecer de persistência

Com mínimo global 5000 e máximo global 10000, a API `saveEnvSettings` persistiu o máximo de sessão 5500. A diferença efetiva foi 500 e a regra exige pelo menos 1000. A mesma API rejeitou 5000 e 5500 quando ambos foram enviados juntos. O código valida as relações entre os valores recebidos antes de gravar a sessão. A linha 533 fica pendente porque essa validação precisa incluir os valores herdados.
