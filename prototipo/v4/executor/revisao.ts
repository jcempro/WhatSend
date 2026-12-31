function prerequisites() {
  const cfg = config()
  if (!active()?.ready) throw Error('Selecione uma sessão conectada para continuar.')
  if (!validateGrid()) throw Error('Corrija a planilha em Contatos. ' + csvStatus.textContent)
  const rows = matchRows()
  if (!rows.length) throw Error('Não há destinatários. Adicione contatos ou confira o filtro.')
  const text = templateText.value
  if (contract.containsSenderMarker(text) && !contract.validateSender(state.context.sender).valid)
    throw Error(contract.validateSender(state.context.sender).error)
  // <lab>
  if (missingFiles().some((s) => s.startsWith('@embed:') || !/^([a-z]:[\\/]|\/)/i.test(mediaRoot)))
    throw Error('Confira os anexos ausentes e informe a pasta de referência.')
  // </lab>
  const models = previewBlocks().map((b) => text.slice(b.start, b.end).trim())
  if (models.length > 1 && models.some((m) => m.length < cfg.TEMPLATE_VARIANT_MIN_LENGTH))
    throw Error(
      'Cada modelo alternativo precisa de pelo menos ' +
        cfg.TEMPLATE_VARIANT_MIN_LENGTH +
        ' caracteres. Revise as abas ou altere o limite nas configurações.',
    )
  const missing = new Set()
  policy.validateConfig(cfg, rules)
  return { cfg, rows, models, missing, issues: inspectTemplateSyntax(text) }
}
async function review() {
  if (state.offline || locked() || filterPending) return
  correction = null
  const revision = state.revision
  try {
    const { rows, models, cfg, missing, issues } = prerequisites()
    dialog(
      'Conferindo a campanha',
      '<p id="checkedCount" role="status">Verificando as mensagens e os contatos…</p>',
      back,
    )
    const marker = $('#checkedCount'),
      numbers = new Set()
    const diagnostics = [
      ...new Set(
        WhatSendAdvisory.analyzeTemplate(templateText.value)
          .filter((i) => i.severity === 'error')
          .map((i) => i.message),
      ),
    ]
    const blocks = previewBlocks()
    for (const [i, row] of rows.entries()) {
      if (i % 40 === 0) {
        marker.textContent = 'Conferindo ' + (i + 1) + ' de ' + rows.length + '…'
        await wait(0)
        if (!panel.open || !marker.isConnected || locked()) return
        if (revision !== state.revision)
          throw Error('A edição mudou. Confira a lista e revise novamente.')
      }
      if (numbers.has(digits(row)))
        throw Object.assign(
          Error('Telefone repetido · ' + pretty(row) + '. Corrija a planilha antes de continuar.'),
          { duplicate: row },
        )
      numbers.add(digits(row))
      for (const [j, model] of models.entries()) {
        const label = displayName(row) + ' · versão ' + (j + 1)
        const problem = checkExpression(model, row).find((t) => t.blocking)
        if (problem) {
          const base = templateText.value.indexOf(model, blocks[j].start)
          contactIndex = i
          correction = { start: base + problem.start, end: base + problem.end }
          throw Error(
            label + ' · linha ' + problem.line + ' · ' + problem.text + ' · ' + problem.message,
          )
        }
        try {
          policy.postingPlan(renderExpressions(model, norm(row), missing), (p) => previewMedia(p).type)
        } catch (e) {
          throw Error(label + ' · ' + e.message)
        }
      }
    }
    // <lab>
    const counts=await api('forecast',{session:active().id,numbers:[...numbers],models,cfg,force})
    // </lab>
    // <real>
    const candidate = await validateSubmission(rows, cfg)
    const partial = []
    // </real>
    if(!marker.isConnected||!panel.open||locked())return
    if(revision!==state.revision)throw Error('A edição mudou. Revise novamente.')
    // <lab>
    const partial = remote.partial.filter((p) => p.session === active().id && numbers.has(p.number))
    // </lab>
    const editorial = diagnostics.length > 0
    const summary = [
      ['Sessão', active().name + ' · ' + active().phone],
      ['Base', selectedCsvName || packageCsvName || 'Planilha local'],
      ['Filtro', state.context.filter || 'Todos os contatos'],
      ['Modelo', $('#templateActiveName').textContent + ' · ' + models.length + ' aba(s)'],
      ['Intervalo', cfg.MIN_DELAY_MS / 1000 + ' a ' + cfg.MAX_DELAY_MS / 1000 + ' segundos'],
      [
        'Histórico',
        force
          ? 'Ignorar registros anteriores. Uma pessoa pode receber de novo.'
          : 'Evitar mensagens repetidas por ' + cfg.RESEND_AFTER_HOURS + ' h',
      ],
      // <real>
      ...(resetHistory ? [['Atenção','Apagar o histórico de enviados desta sessão antes do envio.']] : []),
      // </real>
      // <lab>
      ['Teste', demoFault ? faultNames[demoFault] : 'Fluxo normal'],
      // </lab>
    ]
    if (contract.containsSenderMarker(templateText.value))
      summary.push(['Remetente', contract.normalizeSender(state.context.sender)])
    dialog(
      'Revisar envio',
      // <lab>
      `<div class="note"><strong>${esc(scopeText())}</strong><p>Estimativa · ${counts.eligible} elegíveis · ${counts.blocked} bloqueados · ${counts.repeated} repetidos · ${counts.pending} pendentes${counts.uncertain?' · '+counts.uncertain+' dependem do sorteio':''}</p><p>Nada será enviado. Os tempos são reduzidos. A sessão identifica a conta simulada. A data indica processamento, sem comprovar entrega.</p></div>` +
      // </lab>
      // <real>
      `<div class="note"><strong>${esc(scopeText())}</strong><p>Envio real pelo WhatsApp. O executor confere o histórico e a disponibilidade dos números durante o processamento. O registro de envio não comprova a entrega.</p></div>` +
      // </real>
      `
   ${models.length > 1 ? '<p>' + (cfg.TEMPLATE_VARIANT_RANDOMIZATION_ENABLED ? 'A ordem inicial das versões será sorteada.' : 'A distribuição começa pela primeira versão.') + '</p>' : ''}
   ${partial.length ? '<div class="note"><strong>Sequência incompleta</strong>' + partial.map((p) => '<p>' + esc(p.number) + ' · próximo item ' + (p.count + 1) + '</p>').join('') + '<label><input type="checkbox" id="resume">Conferi o registro e quero retomar só os itens pendentes dessas pessoas. A mesma versão e os mesmos dados são necessários. Outros contatos seguem a regra de histórico.</label></div>' : ''}
   <div class="stack">${summary.map(([k, v]) => `<div><small>${k}</small>${esc(v)}</div>`).join('')}</div>
   <details id="recipients"><summary>Conferir destinatários e mensagens</summary><div id="recipientPage"></div></details>
   ${diagnostics.map((t) => '<p class="error">' + esc(t) + '</p>').join('')}
   ${missing.size ? '<p class="error">Sem valor disponível. Estes campos ficarão vazios. ' + esc([...missing].join(', ')) + '</p>' : ''}
   ${issues.map((issue) => '<p class="error">Linha ' + issue.line + ' · ' + esc(issue.message) + '</p>').join('')}
   ${editorial || issues.length || missing.size ? '<label class="error"><input id="editorial" type="checkbox">Conferi os avisos da mensagem e quero prosseguir.</label>' : ''}
   ${!state.context.filter.trim() ? '<label><input id="whole" type="checkbox">Confirmo a lista inteira com ' + rows.length + ' contatos, mesmo se a tabela estiver filtrada.</label>' : ''}
   ` +
      // <real>
      (resetHistory ? '<label class="error"><input id="resume" type="checkbox">Confirmo a exclusão definitiva do histórico de enviados da sessão inteira.</label>' : '') +
      '<label><input id="consent" type="checkbox">Tenho autorização dos destinatários e confirmo o envio real pelo WhatsApp.</label>',
      back + button('start','@Send@ Enviar agora'),
      // </real>
      // <lab>
      `   <label><input id="consent" type="checkbox">Estou usando somente dados fictícios. O servidor de teste local guarda o histórico e o registro da simulação.</label>`,
      back + button('start', '@Send@ Simular envio'),
      // </lab>
    )
    // <real>
    reviewedPayload = candidate
    // </real>
    dispatch('reviewed')
    const agree = syncControls
    function showPage(start) {
      const host = $('#recipientPage')
      host.innerHTML =
        rows
          .slice(start, start + 20)
          .map(
            (row) =>
              `<details><summary>${esc(displayName(row))} · ${esc(pretty(row))}</summary></details>`,
          )
          .join('') +
        '<div class="line">' +
        (start ? '<button id="earlier">Anterior</button>' : '') +
        '<small>' +
        (start + 1) +
        ' a ' +
        Math.min(start + 20, rows.length) +
        ' de ' +
        rows.length +
        '</small>' +
        (start + 20 < rows.length ? '<button id="later">Próxima</button>' : '') +
        '</div>'
      host.querySelectorAll('details').forEach(
        (el, i) =>
          (el.ontoggle = () => {
            if (!el.open || el.childElementCount > 1) return
            const row = rows[start + i]
            el.insertAdjacentHTML(
              'beforeend',
              models
                .map(
                  (m, n) =>
                    '<p>Modelo ' +
                    (n + 1) +
                    '</p><code>' +
                    esc(renderExpressions(m, norm(row))) +
                    '</code>',
                )
                .join(''),
            )
          }),
      )
      if ($('#earlier')) $('#earlier').onclick = () => showPage(start - 20)
      if ($('#later')) $('#later').onclick = () => showPage(start + 20)
    }
    $('#recipients').ontoggle = (e) => {
      if (e.target.open && !$('#recipientPage').childElementCount) showPage(0)
    }
    for (const c of all('#consent,#editorial,#resume,#whole')) c.onchange = agree
    agree()
  } catch (e) {
    const row = WhatSendCsv.validateRecords(headers, gridRecords()).issues?.[0]
    const action = e.duplicate
      ? option('inspectRows', 'Localizar telefones repetidos')
      : !active()?.ready
        ? option('session', 'Conectar sessão')
        : row
          ? option('fixRow', 'Corrigir linha ' + row.row, '', Math.max(0, row.row - 2))
          : !gridRecords().length
            ? option('people', 'Adicionar contatos')
            : !hasAudience()
              ? option('filter', 'Corrigir filtro')
              : contract.containsSenderMarker(templateText.value) &&
                  !contract.validateSender(state.context.sender).valid
                ? option('fixSender', 'Informar remetente')
                : option('fixText', correction ? 'Corrigir cálculo' : 'Corrigir mensagem')
    dialog('Antes de continuar', '<p class="error">' + esc(e.message) + '</p>' + action)
    function hasAudience() {
      try {
        return matchRows().length
      } catch {
        return false
      }
    }
  }
}
