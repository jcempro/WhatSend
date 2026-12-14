# Parecer de Conformidade — Linha 196 do RCF (FT-033)

## Estado
pendente

## Referências
E01 E02 E03 E04 E05 E06 E07 E08 E09 E10 E11 E12 E13 E14 E15 E16 E17 E18 E19 E20 E21

## Conclusão
A seleção de fontes analisada não comprova, de forma completa e inequívoca, que todos os caminhos de processamento de dados de clientes estejam alinhados com a exigência de que dados de clientes não sejam transmitidos para sistemas terceiros, exceto para o próprio WhatsApp durante o envio e para URLs de anexos explicitamente declaradas no template.

## Fundamentação

### 1. Origem dos campos e escolha de destino

- As funções `applyTemplate` (em `main.js` e `src/template.js`) e `parseTemplateParts` (em `main.js` e `src/template.js`) operam sobre templates e dados de clientes, substituindo variáveis e identificando partes de texto e mídia.
- A extração de URLs de mídia é feita por expressão regular (`/!\[[^\]]*\]\(([^)]+)\)/g`) e o resultado é passado para `normalizeMediaSource`, que não foi inspecionado, mas cujo nome sugere normalização de caminho ou URL.
- A função `resolveMediaPath` distingue entre caminhos locais e URLs, baixando URLs para um cache local antes do envio.
- A função `sendRenderedTemplate` itera sobre as partes e envia ao WhatsApp via `client.sendMessage`, seja texto ou mídia.

**Fato constatado:** A lógica de interpolação e parse de template não transmite dados de clientes para fora do sistema; apenas processa localmente e envia ao WhatsApp. A transmissão de mídia ocorre apenas após download local da URL declarada no template.

**Fato não comprovado:** Não há evidência de que todas as fontes de URL de mídia sejam verificadas quanto à origem ou à declaração prévia no template. O redirecionamento HTTP (E05/E18) pode levar a domínios diferentes do original, sem verificação explícita de que o destino final esteja dentro da exceção permitida.

### 2. Salvaguardas e escopo das exceções

- A exceção à regra é limitada a:
  - Transmissão ao próprio WhatsApp durante o envio;
  - URLs de anexos explicitamente declaradas no template.

- Das fontes analisadas:
  - Não há verificação de que a URL de mídia declarada no template seja a mesma que será efetivamente baixada (redirecionamentos não são validados quanto à origem ou domínio permitido);
  - Não há verificação de que a URL declarada no template seja a única fonte de mídia (não há restrição explícita contra URLs dinâmicas ou geradas em tempo de execução);
  - Não há verificação de que o conteúdo baixado seja o mesmo que será enviado (não há hash ou integridade do arquivo baixado).

**Fato constatado:** O código baixa o conteúdo da URL declarada no template e o envia ao WhatsApp. Isso está alinhado com a exceção, desde que a URL seja declarada no template.

**Fato não comprovado:** Não há prova de que todas as rotas de envio passam por `sendRenderedTemplate` com a URL declarada no template. Em particular:
  - `src/campaign.js` (E09–E13) usa `sendRenderedTemplate` com `templateDocument.attachments`, mas não se verifica se `templateDocument.attachments` é limitado às URLs declaradas no template ou se pode incluir URLs dinâmicas ou externas;
  - `src/media.js` (E19–E21) usa `embeddedAttachments`, mas não se verifica se esses anexos são sempre declarados no template ou se podem ser injetados externamente.

### 3. Código histórico vs. código atual

- O código em `main.js` (E01–E08) e `src/template.js` (E14–E21) apresenta funções semelhantes, mas com implementações distintas:
  - `main.js` usa `normalizeMediaSource` e `resolveLocalMediaPath` sem parâmetros adicionais;
  - `src/template.js` e `src/media.js` usam `paths.templateBaseDir` e `getMediaFallbackDirs(paths)`, indicando evolução da lógica de resolução de caminhos.

- A função `fetchUrlBuffer` (E05/E18) permite redirecionamentos até 5 vezes, mas não valida o domínio final. Isso pode permitir que uma URL declarada no template seja redirecionada para um domínio não autorizado, violando a exceção.

**Fato constatado:** O código atual (`src/template.js` e `src/media.js`) é mais robusto em resolução de caminhos, mas não corrige a falha de validação de domínio final em redirecionamentos.

**Fato não comprovado:** Não há prova de que o código histórico (`main.js`) tenha sido substituído por completo pelo código atual. A coexistência de ambas as rotas (E07–E08 vs. E09–E13) sugere que ambas podem ser usadas, mas não se verifica se ambas aplicam as mesmas salvaguardas.

### 4. Lacunas específicas

- **Lacuna 1:** Não há verificação de que URLs de mídia declaradas no template sejam as mesmas que serão efetivamente baixadas (redirecionamentos não validados quanto ao domínio final).
- **Lacuna 2:** Não há verificação de que `templateDocument.attachments` e `embeddedAttachments` sejam limitados às URLs declaradas no template.
- **Lacuna 3:** Não há prova de que todas as rotas de envio passam por `sendRenderedTemplate` com as mesmas salvaguardas (coexistência de `main.js` e `src/template.js`).
- **Lacuna 4:** Não há verificação de integridade do arquivo baixado (não se compara hash da URL declarada com o conteúdo baixado).

## Recomendação

Para comprovar conformidade com a linha 196, é necessário:

1. Garantir que todas as rotas de envio passem por `sendRenderedTemplate` com as mesmas salvaguardas;
2. Validar que URLs de mídia declaradas no template não sejam redirecionadas para domínios diferentes;
3. Limitar `templateDocument.attachments` e `embeddedAttachments` às URLs declaradas no template;
4. Verificar integridade do arquivo baixado (hash ou assinatura).

A ausência de provas dessas salvaguardas impede a classificação como "comprovada" ou "parcial". A lacuna é específica e aplicável a todos os casos de envio com URLs de mídia.
