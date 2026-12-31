// A edição nomeada é local. Nenhum filtro é gravado no arquivo de intercâmbio.
function restoreAudience(filter) {
  clearTimeout(filterTimer)
  filterPending = false
  const restoredFilter = typeof filter === 'string' ? filter : state.context.filter
  $('#filter').value = restoredFilter
  senderInput.value = ''
  dispatch('context', { filter: restoredFilter, sender: '' })
  prefs.run = {}
  force = false
  // <real>
  resetHistory = false
  // </real>
  demoFault = ''
  if (typeof filter !== 'string')
    notify('Edição antiga sem filtro salvo. Confira o público atual antes de continuar.')
  summaries()
}
let selected,
  filterTimer,
  filterPending = false,
  normalizedRows = new WeakMap(),
  normalizedVersion = -1
function matchRows(filter = state.context.filter.trim()) {
  if (selected?.version === baseVersion && selected.filter === filter) return selected.rows
  if (normalizedVersion !== baseVersion) {
    normalizedVersion = baseVersion
    normalizedRows = new WeakMap()
  }
  const source = gridRecords(),
    tree = filter && policy.filterPlan(filter, headers)
  const simple =
    tree?.left?.type === 'Identifier' &&
    ['StringLiteral', 'NumberLiteral', 'Identifier'].includes(tree.right.type) &&
    ![...headers, 'fone', 'telefone'].some(
      (k) => WhatSendCsv.normalizeHeader(k) === String(tree.right.name).toLowerCase(),
    )
  const key = simple && WhatSendCsv.normalizeHeader(tree.left.name),
    cache = new Map()
  const rows = !tree
    ? source
    : source.filter((row) => {
        if (!normalizedRows.has(row)) normalizedRows.set(row, norm(row))
        const values = normalizedRows.get(row)
        if (!simple) return WhatSendExpression.evaluateFilterExpression(tree, values)
        const v = values[key]
        if (!cache.has(v)) cache.set(v, WhatSendExpression.evaluateFilterExpression(tree, values))
        return cache.get(v)
      })
  selected = { filter, version: baseVersion, rows }
  return rows
}
function refreshAudience() {
  clearTimeout(filterTimer)
  filterPending = true
  contactIndex = 0
  dispatch('context', { filter: $('#filter').value })
  invalidate()
  saveState()
  setText('filtered', 'Calculando público…')
  setText('scopeLabel', 'Calculando público…')
  syncControls()
  filterTimer = setTimeout(() => {
    filterPending = false
    summaries()
    renderPreview()
    syncControls()
  }, 145)
}
function scopeText() {
  const n = gridRecords().length
  try {
    return (
      matchRows().length +
      ' de ' +
      n +
      ' no público · ' +
      (state.context.filter.trim().replace(/^([\w]+)\s*=(?!=)/, '$1 igual a ') || 'Lista inteira')
    )
  } catch {
    return 'Corrigir filtro · ' + n + ' na lista'
  }
}
function serverSummary() {
  if (filterPending) return
  visual('repeatWarning', (force || (edition === 'real' && resetHistory)) && page !== 'activity')
  setText('scopeLabel', scopeText())
  visual('scopeLabel', page !== 'activity')
  const rows = gridRecords(),
    cfg = config()
  let amount = rows.length
  try {
    amount = matchRows().length
    $('#filtered').classList.remove('error')
    setText('filtered', amount + ' de ' + rows.length + ' contatos no público selecionado.')
  } catch (e) {
    $('#filtered').classList.add('error')
    setText('filtered', 'Confira o filtro. ' + e.message)
    amount = '?'
  }
  setText(
    'audience',
    amount === '?'
      ? 'Corrigir filtro · ' + rows.length + ' na lista'
      : amount +
          (state.context.filter.trim() ? ' de ' + rows.length : '') +
          ' contato' +
          (rows.length === 1 ? '' : 's') +
          ' · ' +
          (selectedCsvName || packageCsvName || 'Planilha local'),
  )
  setText(
    'sessionName',
    active()
      ? active().name + ' · ' + (active().ready ? 'Conectada' : 'Aguardando acesso')
      : 'Conectar uma conta',
  )
  setText(
    'pace',
    cfg.MIN_DELAY_MS / 1000 +
      ' a ' +
      cfg.MAX_DELAY_MS / 1000 +
      ' s · ' +
      (cfg.RECIPIENT_INTERLEAVING_ENABLED ? 'Alternado' : 'Sequencial'),
  )
}

function filterPanel() {
  const options = (arr) => arr.map((k) => '<option>' + esc(k) + '</option>').join('')
  dialog(
    'Selecionar destinatários',
    `<p>Filtre pela informação de uma coluna. Deixe o filtro vazio para usar toda a lista.</p>
 <div class="fieldrow"><label>Coluna<select id="column">${options(headers)}</select></label><label>Comparação<select id="operator">${comparisons()}</select></label></div>
 <label>Valor<input id="value" list="values"></label><datalist id="values"></datalist>
 <details><summary>Expressão detalhada</summary><label>Filtro<input id="expression" value="${esc(state.context.filter)}"></label><small>Exemplo com duas condições <code>destino=Paraty &amp;&amp; nome!=Ana</code></small></details>
 <div id="matches" class="note"></div>`,
    button('clearFilter', 'Limpar', 'secondary') + button('applyFilter', 'Aplicar filtro'),
  )
  let draftTimer
  const previewMatches = () => {
    clearTimeout(draftTimer)
    setText('matches', 'Calculando público…')
    $('[data-act=applyFilter]').disabled = true
    draftTimer = setTimeout(countMatches, 145)
  }
  dialogCleanup = () => clearTimeout(draftTimer)
  const countMatches = () => {
    const v = $('#expression').value.trim()
    try {
      const rows = matchRows(v)
      setText(
        'matches',
        rows.length + ' selecionados · ' + rows.slice(0, 5).map(displayName).join(', '),
      )
      $('[data-act=applyFilter]').disabled = false
    } catch (e) {
      setText('matches', e.message)
      $('[data-act=applyFilter]').disabled = true
    }
  }
  function build() {
    const v = $('#value').value
    $('#expression').value = v ? $('#column').value + $('#operator').value + JSON.stringify(v) : ''
    previewMatches()
  }
  function suggest() {
    $('#values').innerHTML = options(
      [...new Set(gridRecords().map((r) => r[$('#column').value]))].slice(0, 100),
    )
  }
  $('#column').onchange = () => {
    suggest()
    build()
  }
  $('#operator').onchange = build
  $('#value').oninput = build
  $('#expression').oninput = previewMatches
  try {
    const ast = parseExpression($('#expression').value)
    if (
      ast.type === 'BinaryExpression' &&
      headers.includes(ast.left.name) &&
      ['StringLiteral', 'NumberLiteral', 'Identifier'].includes(ast.right.type)
    ) {
      $('#column').value = ast.left.name
      $('#operator').value = ast.operator
      $('#value').value = ast.right.value ?? ast.right.name
    } else $('#expression').closest('details').open = true
  } catch {
    $('#expression').closest('details').open = !!$('#expression').value
  }
  suggest()
  previewMatches()
}
