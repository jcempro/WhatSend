# Linha 416 — estrutura da distribuição

O RCF requer os arquivos necessários à execução e à documentação. O build isolado do supervisor gerou os documentos de raiz, inicializadores, manifestos npm, diretórios de produto, bundle offline, avisos de terceiros, metadados e ZIP. Os 74 arquivos tiveram os mesmos nomes nos dois builds. O parecer deve distinguir as observações dessa amostra das garantias dos comandos.

| Onde | O que o código faz |
| --- | --- |
| `scripts/build-dist.js:165`, `copyRootFile` | Percorre a lista de arquivos da raiz. Se a fonte estiver ausente ou não for arquivo, retorna sem copiar. |
| `scripts/build-dist.js:265`, `copyDirectory` | Percorre as árvores selecionadas e copia os arquivos que passam pelo filtro por nome. |
| `scripts/build-dist.js:402`, `validateBuiltDist` | Verifica arquivos operacionais de raiz, avisos, metadados, notas de release e cabeçalhos. |
| `scripts/validate-dist.js:159`, `validateStructure` | Comando separado. Percorre listas de arquivos e diretórios obrigatórios e verifica a existência e o tipo de cada entrada. |

## Alcance das verificações

Os dois builds isolados produziram os mesmos 74 nomes. A função `validateStructure` confirmou a presença e o tipo das entradas obrigatórias nessa amostra. Ela percorre as listas de itens obrigatórios e deixa em aberto a necessidade de cada arquivo adicional.

A amostra incluiu `scripts/install-git-hooks.js`, que instala um hook de desenvolvimento em um checkout Git. A distribuição exclui o diretório Git e nenhum script do manifesto de runtime invoca o instalador. A linha 416 permanece pendente pela inclusão dessa ferramenta de desenvolvimento.
