// Conferência solicitada pelo usuário, sem alteração de dados ou início de operação.
let findings = [],
  inspectionSerial = 0
function checkExpression(text, row) {
  const settings = config()
  return policy.diagnostics(text, norm(row), {
    reserved: { remetente: state.offline ? 'Sicrano' : state.context.sender, ultimaconversa: '' },
    recentConversationMinutes: settings.RECENT_CONVERSATION_MINUTES,
    conversation: { lastMessageAt: '', capturedAt: new Date().toISOString() },
  })
}
async function focusCell(index, column) {
  closePanel()
  navigate('people')
  await wait(120)
  if (locked()) return
  table.clearHeaderFilter()
  const row = table.getRows()[index]
  if (!row) return notify('A lista mudou. Confira novamente.')
  await table.scrollToRow(row, 'center', false)
  const cell = row.getCell(column || headers[0])
  if (cell) {
    await cell.getColumn().scrollTo('center', false)
    cell.edit()
  }
}
async function openFinding(index) {
  const f = findings[index]
  if (!f || f.revision !== state.revision) return notify('A edição mudou. Confira de novo.')
  if (f.cell) return focusCell(f.row, f.column)
  closePanel()
  navigate('write')
  if (f.contact != null) {
    const pos = previewRows().indexOf(f.contact)
    if (pos >= 0) contactIndex = pos
    else notify('Este contato está fora do filtro de envio. O filtro foi mantido.')
  }
  templateText.focus()
  templateText.setSelectionRange(f.start, f.end)
  followEditorSelection()
  renderPreview()
}
async function inspectEdition(mode) {
  const quick = mode === 'model', asFile = quick || mode === 'export',
    onlyRows = mode === 'rows',
    id = ++inspectionSerial
  const revision = state.revision,
    full = quick ? [] : gridRecords(),
    text = templateText.value
  const blocks = previewBlocks()
  const policyLabel = onlyRows
    ? 'Planilha completa'
    : asFile
      ? 'Lista inteira para conferência do arquivo'
      : state.offline
        ? 'Lista inteira'
        : 'Público da prévia'
  if (!asFile)
    dialog(
      onlyRows ? 'Conferir lista' : 'Conferir edição',
      '<div class="inspection" id="checkResult" role="status"></div>',
      button('close', 'Voltar', 'secondary'),
    )
  const host = $(asFile ? '#beforeDownload' : '#checkResult')
  host.innerHTML = '<small aria-busy="true">Verificando…</small>'
  const target = asFile || onlyRows ? full : previewRows()
  const current = () =>
    id === inspectionSerial &&
    panel.open &&
    host.isConnected &&
    !locked() &&
    revision === state.revision
  const checks = [],
    buckets = new Map()
  let total = 0
  function add(key, heading, detail, location) {
    total++
    if (buckets.has(key)) {
      buckets.get(key).count++
      return
    }
    const entry = { heading, detail, count: 1, ...location, revision }
    buckets.set(key, entry)
    checks.push(entry)
  }
  try {
    const validation = quick ? {} : WhatSendCsv.validateRecords(headers, full)
    for (const issue of validation.issues || []) {
      const index = issue.row - 2
      add(
        'row-' + index + '-' + issue.column,
        'Linha ' + issue.row + ' · ' + (issue.column || 'Planilha'),
        issue.message,
        { cell: true, row: index, column: issue.column },
      )
    }
    const numberColumn = headers.find((h) =>
      ['telefone', 'fone'].includes(WhatSendCsv.normalizeHeader(h)),
    )
    const seen = new Map(),
      repeated = new Set(),
      rowNumber = new Map()
    for (const [index, r] of full.entries()) {
      rowNumber.set(r, index + 2)
      const n = digits(r)
      if (n.length < 12) continue
      if (seen.has(n)) {
        const other = seen.get(n)
        const mark = (a, b) =>
          add(
            'duplicate-' + a,
            'Linha ' + (a + 2) + ' · ' + displayName(full[a]),
            pretty(full[a]) + ' também aparece na linha ' + (b + 2) + '. Confira antes de excluir.',
            { cell: true, row: a, column: numberColumn },
          )
        if (!repeated.has(n)) mark(other, index)
        repeated.add(n)
        mark(index, other)
      } else seen.set(n, index)
    }
    if (!onlyRows) {
      for (const issue of WhatSendAdvisory.analyzeTemplate(text)) {
        if (!acknowledged.has(issue.index))
          add('editorial-' + issue.index, 'Linha ' + issue.line + ' · Revisar texto', issue.message, {
            start: issue.index,
            end: issue.index + issue.length,
          })
      }
      for (const problem of inspectTemplateSyntax(text)) {
        const pos = text
          .split('\n')
          .slice(0, problem.line - 1)
          .join('\n').length
        add('syntax-' + problem.line, 'Linha ' + problem.line + ' · Sintaxe', problem.message, {
          start: pos,
          end: pos,
        })
      }
      for (const key of missingFiles()) {
        const start = text.indexOf(key)
        add(
          'file-' + key,
          'Anexo externo ou ausente',
          'Confira se o arquivo estará disponível ou incorpore-o ao modelo.',
          { start, end: start + key.length },
        )
      }
      const samples = target.length ? target : [null]
      for (const [i, r] of samples.entries()) {
        if (i % 32 === 0) {
          host.querySelector('small').textContent =
            'Conferindo ' + (i + 1) + ' de ' + samples.length + '…'
          await wait(0)
          if (!current()) return
        }
        for (const [j, b] of blocks.entries()) {
          const model = text.slice(b.start, b.end)
          const label =
            'Versão ' +
            (j + 1) +
            (r ? ' · ' + displayName(r) + ' · linha ' + rowNumber.get(r) + ' da lista' : '')
          const issues = checkExpression(model, r || {})
          for (const issue of issues) {
            if (!r && issue.missing) continue
            const start = b.start + issue.start
            add(
              'expression-' + start + '-' + (issue.missing || 'error'),
              label + ' · linha ' + issue.line + ' do texto',
              issue.message,
              { contact: r, start, end: b.start + issue.end },
            )
          }
          if (issues.length && !quick) continue
          try {
            policy.postingPlan(quick ? model : renderExpressions(model, norm(r || {})), (p) => previewMedia(p).type)
          } catch (e) {
            const pause = model.indexOf('$pause$'),
              start = b.start + Math.max(0, pause)
            add('plan-' + j, label, e.message, {
              contact: r,
              start,
              end: pause < 0 ? start : start + 7,
            })
          }
        }
      }
    }
    if (!current()) return
    findings = checks
    function draw(offset = 0) {
      const summary = quick ? 'Somente modelo · sem testar os contatos' : policyLabel + ' · ' + target.length + ' de ' + full.length + ' contatos'
      const next = offset + 6
      const unused = asFile
        ? [...previewAttachmentNames]
            .filter(([key]) => !text.includes('(' + key + ')'))
            .map(([, name]) => name)
        : []
      host.innerHTML = `<div class="line"><strong>${esc(summary)}</strong></div>
    ${!quick && !target.length ? '<p>Sem contatos para testar os valores. Confira a lista e os filtros.</p>' : ''}
    ${unused.length ? '<p class="error">Também vão no pacote, mesmo sem uso no texto · ' + esc(unused.join(', ')) + '</p>' : ''}
    <p>${total ? total + ' ocorrência(s) para conferir. ' + (asFile ? 'Você ainda pode salvar o modelo.' : 'Toque para corrigir.') : 'Nenhum problema identificado nas verificações locais.'}</p>
    ${!quick && !onlyRows ? '<small>Confere fórmulas, postagens e a planilha completa. Telefones e anexos externos não são verificados no WhatsApp.</small>' : ''}
    ${checks
      .slice(offset, next)
      .map((f, i) =>
        option(
          'finding',
          f.heading + (f.count > 1 ? ' · ' + f.count + ' ocorrências' : ''),
          f.detail,
          offset + i,
        ),
      )
      .join('')}
    <div class="line">${offset ? '<button id="prevCheck">Anterior</button>' : ''}${checks.length > next ? '<button id="nextCheck">Próximos problemas</button>' : ''}</div>`
      if ($('#prevCheck')) $('#prevCheck').onclick = () => draw(offset - 6)
      if ($('#nextCheck')) $('#nextCheck').onclick = () => draw(next)
      $('.dialogbody').scrollTop = 0
    }
    draw()
  } catch (e) {
    if (current()) host.textContent = 'Não foi possível concluir a conferência. ' + e.message
  }
}
function comparePreviews() {
  const rows = previewRows()
  if (!rows.length)
    return dialog(
      'Comparar prévias',
      '<p>Confira os contatos disponíveis para testar a mensagem.</p>',
      button('people', 'Abrir contatos'),
    )
  const blocks = previewBlocks()
  let offset = Math.floor(contactIndex / 4) * 4
  dialog(
    'Comparar prévias',
    `<p>Veja o texto da mesma versão para até quatro pessoas por vez. A comparação não altera a distribuição das versões.</p>
 <label ${blocks.length < 2 ? 'hidden' : ''}>Versão<select id="compareVersion">${blocks.map((_, i) => '<option value="' + i + '">Versão ' + (i + 1) + '</option>').join('')}</select></label>
 <div id="comparisons" class="compare-grid"></div>`,
    '<button id="earlierPreview">@ChevronLeft@ Anteriores</button><small role="status" id="range"></small><button id="laterPreview">Próximas @ChevronRight@</button>',
    true,
  )
  const select = $('#compareVersion')
  select.value = String(activePreviewBlock)
  function paint() {
    const b = blocks[Number(select.value)] || blocks[0],
      model = templateText.value.slice(b.start, b.end)
    $('#comparisons').innerHTML = rows
      .slice(offset, offset + 4)
      .map((row, i) => {
        const issue = checkExpression(model, row)[0]
        const message = stripPause(renderExpressions(model, norm(row)))
          .replace(/\$postagem\$/g, '── Próxima mensagem ──')
          .replace(
            /!\[[^\]]*\]\(([^)]+)\)/g,
            (_, src) => '[' + (previewAttachmentNames.get(src) || 'Anexo') + ']',
          )
        return `<article><div class="line"><h3>${esc(displayName(row))}</h3><button class="secondary" data-index="${offset + i}" data-act="showPreview" aria-label="Ver prévia de ${esc(displayName(row))}">@Eye@ Ver</button></div><small>${esc(pretty(row))}</small><p>${esc(message)}</p>${issue ? '<small class="error">' + esc(issue.message) + '</small>' : ''}</article>`
      })
      .join('')
    setText('range', offset + 1 + '–' + Math.min(offset + 4, rows.length) + ' de ' + rows.length)
    $('#earlierPreview').disabled = !offset
    $('#laterPreview').disabled = offset + 4 >= rows.length
    $('.dialogbody').scrollTop = 0
  }
  select.onchange = paint
  $('#earlierPreview').onclick = () => {
    offset -= 4
    paint()
  }
  $('#laterPreview').onclick = () => {
    offset += 4
    paint()
  }
  paint()
}
