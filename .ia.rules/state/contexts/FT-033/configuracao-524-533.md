# Linhas 524 e 533 — precedência e validação

A linha 524 define a precedência execução, sessão, global e default. A linha 533 exige que parâmetros parciais herdem os demais e que o conjunto resolvido seja validado antes de persistir ou aplicar.

| Ensaio com o código atual em diretório temporário | Observação |
| --- | --- |
| Quatro processos Node novos. Cada um aplicou a sessão antes de carregar a configuração, como no início de `main.js`. | Para `RECENT_CONVERSATION_MINUTES`, o resultado foi 15 sem configuração, 21 após definir o global, 32 após acrescentar a sessão e 43 após acrescentar o valor de execução. O ensaio cobre essa chave. |
| A API pública `saveEnvSettings` gravou mínimo 5000 e máximo 10000 no global e recebeu somente máximo 5500 para a sessão. | O máximo 5500 foi persistido. O snapshot da API confirmou o mínimo global 5000 e o máximo 5500 da sessão. A relação central exige diferença mínima de 1000. |
| Controle pela mesma API: o mínimo 5000 e o máximo 5500 foram submetidos juntos na sessão. | O controle rejeitou o par pela diferença mínima. |

O diff de `66b9c7d` introduziu a aplicação de valores de sessão na inicialização, o salvamento por escopo e a validação de relações em `src/env-settings.js`.

## Parecer de precedência

Pendente de revisão da linha 524.

## Parecer de persistência

Pendente de revisão da linha 533.
