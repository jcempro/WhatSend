# Linha 424 — exclusões na distribuição

A linha 424 enumera diretórios e arquivos operacionais que devem ser excluídos do pacote distribuído.

| Evidência | Resultado |
| --- | --- |
| Diff de `7c279bc` contra seu pai, em `scripts/validate-dist.js` | Introduziu `validateNoSensitiveFiles` para examinar os caminhos e `validateStructureOnlyDirs` para conferir diretórios que devem ficar vazios. |
| Diff de `66b9c7d` contra seu pai, no mesmo arquivo | Acrescentou `validateRuntimePackageFiles`, uma checagem dos manifestos de dependências. |
| Ensaio independente com diretórios vazios | `validateNoSensitiveFiles` aceitou uma árvore contendo somente `docs/`. Após o acréscimo de `test/`, a função recusou essa entrada pelo nome. |
| Amostra distribuída do recorte 402 | O validador de caminhos aceitou a amostra. Uma contagem independente encontrou zero entradas em cada um dos diretórios `logs/`, `listas/` e `modelos/`. |

## Causalidade e alcance

O commit `7c279bc` introduziu os filtros de caminhos e `66b9c7d` acrescentou a validação do manifesto. O controle aceitou a árvore com `docs/` e rejeitou a mesma árvore após a inclusão do diretório vazio `test/`. Na amostra do build, os três diretórios operacionais estavam vazios. O resultado comprova as exclusões exercitadas. A seleção de arquivos opcionais ainda depende de padrões de nome e não estabelece a procedência não sensível de cada configuração incluída. A linha permanece pendente nesse critério. O exame não encontrou evidência de exposição de dados na amostra.
