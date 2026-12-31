const policy = createPolicy(
  WhatSendExpression,
  WhatSendPostingLayout,
  WhatSendTemplateContract,
  WhatSendCsv,
)
let originLabel = 'Exemplo',
  firstVisit = true
// A montagem fixa o perfil. A URL e a presença de rede não participam da decisão.
const edition = 'FIXED_EDITION'
const fixedOffline = edition === 'offline'
let state = Object.freeze({
  edition,
  offline: fixedOffline,
  revision: 0,
  // <server>
  context: Object.freeze({ filter: '', sender: '', sessionReady: false }),
  // </server>
  phase: 'idle',
  connection: edition === 'real' ? 'checking' : 'ready',
  review: null,
})
function dispatch(action, value) {
  const patch = {
    mode: () => (edition === 'demo' && !locked() ? { offline: value, review: null } : null),
    // <server>
    context: () => ({ context: Object.freeze({ ...state.context, ...value }), review: null }),
    // </server>
    changed: () => ({ revision: state.revision + 1, review: null }),
    reviewed: () => ({ review: state.revision }),
    phase: () => ({ phase: value, connection: 'ready', review: null }),
    connection: () => ({ connection: value }),
  }[action]?.()
  if (patch) state = Object.freeze({ ...state, ...patch })
}
const locked = () => state.phase !== 'idle' || state.connection !== 'ready'
// <server>
const serverActions = new Set(
  'activity filter applyFilter clearFilter session rename create saveSession removeSession activate auth config applySettings clearHistory review start resume stop past report update upgrade shutdown disconnect download reconcile pending'.split(
    ' ',
  ),
)
// </server>
function permission(action) {
  let visible = true,
    reason = ''
  // <server>
  if (serverActions.has(action) && state.offline) {
    visible = false
    reason = 'Disponível apenas com o servidor.'
  }
  // </server>
  if (['mode', 'server', 'offline'].includes(action) && edition !== 'demo') {
    visible = false
    reason = 'Esta edição tem modo fixo.'
  }
  if (
    locked() &&
    !['activity', 'report', 'theme', 'close', 'help', 'legal', 'reconcile'].includes(action)
  ) {
    reason =
      action === 'stop'
        ? ''
        : state.connection === 'unknown'
          ? 'Consulte a situação da campanha antes de continuar.'
          : 'A edição fica bloqueada durante o processamento.'
  }
  // <server>
  if (action === 'review' && filterPending) reason = 'Aguarde o cálculo do público.'
  if (
    action === 'start' &&
    (document.querySelector('#resume:not(:checked),#whole:not(:checked)') ||
      !state.context?.sessionReady ||
      state.review !== state.revision ||
      !document.querySelector('#consent')?.checked ||
      (document.querySelector('#editorial:checked') === null && document.querySelector('#editorial')))
  )
    reason = 'Confira a revisão e marque as confirmações.'
  // </server>
  return { visible, enabled: visible && !reason, reason }
}
function syncControls() {
  for (const el of all(
    'nav button, .tools button, .legal button, #next, [data-act=start], [data-act=stop], [data-act=reconcile]',
  )) {
    const key = el.dataset.page || el.dataset.act
    const p = permission(key)
    el.hidden = !p.visible && !el.matches('.mode')
    el.disabled = !p.enabled
    if (p.reason) el.title = p.reason
    else el.removeAttribute('title')
  }
  for (const el of [$('#write'), $('#people'), $('#actions')]) el.inert = locked()
}
let rowCache,
  baseVersion = 0
function baseChanged() {
  rowCache = undefined
  baseVersion++
  invalidate()
  if (restored) {
    validateGrid()
    renderPreview()
    saveState()
    summaries()
    selectionChanged()
  }
}
const gridMeta = () => ({
  headers,
  records: gridRecords(),
  starterRow: starterRow && !gridRecords().length,
})
