// Snapshot de operação somente após resposta da autoridade local.
let remote = Object.freeze({ version: -1, partial: [] }),
  operations = [],
  poll,
  requestInFlight = false,
  serial = 0,
  cut = false
const percent = (op) => Math.floor((100 * (op.sent + op.skipped + op.failed)) / op.total)
function freezeTree(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeTree(child)
    Object.freeze(value)
  }
  return value
}
async function api(action, payload = {}) {
  const response = await fetch('/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, payload }),
    signal: AbortSignal.timeout(15000),
  })
  const data = await response.json()
  if (!response.ok) throw Error(data.error)
  return data
}
function scheduleStatus() {
  clearTimeout(poll)
  if (!state.offline && !cut && !document.hidden) poll = setTimeout(reconcile, operation?.active ? 400 : 3500)
}
function unknown(message) {
  dispatch('connection', 'unknown')
  $('#connection').innerHTML =
    '<wa-callout variant="danger">' +
    esc(message) +
    ' A situação da campanha precisa ser confirmada. ' +
    button('reconcile', 'Consultar situação') +
    '</wa-callout>'
  visual('connection', true)
  syncControls()
}
function acceptStatus(data) {
  const previous = operation
  const changed = remote.version !== data.version
  remote = freezeTree(data)
  operation = remote.op
  operations = remote.recent
  if (changed && data.settings) {
    const copy = structuredClone(data.settings)
    sessions = copy.sessions
    activeSession = copy.activeSession
    prefs.global = copy.global
    dispatch('context', { sessionReady: Boolean(active()?.ready) })
    dispatch('changed')
    if (panel.open && ($('#consent') || $('#scope') || $('#newName')) && previous !== undefined) {
      closePanel()
      notify('A sessão mudou. Revise a mensagem novamente.')
    }
    summaries()
  }
  visual('connection', false)
  const phase = operation?.active ? 'active' : 'idle'
  const switched = phase !== state.phase || state.connection !== 'ready'
  if (switched) dispatch('phase', phase)
  if (operation?.active) {
    if (panel.open) closePanel()
    if (page !== 'activity') navigate('activity')
  }
  visual('progress', Boolean(operation?.active))
  if (operation) {
    const pc = percent(operation)
    if (operation.active || previous?.active)
      document.title = pc + '% ' + operation.status + ' — WhatSend'
    $('#progress').value = pc
    if (page === 'activity') {
      if (
        !switched &&
        previous?.id === operation.id &&
        previous.phase === operation.phase &&
        operation.active &&
        $('#events')
      ) {
        const n = operation.log.indexOf(previous.log[0])
        const fresh = n < 0 ? operation.log : operation.log.slice(0, n)
        if (fresh.length) {
          $('#events').insertAdjacentHTML(
            'afterbegin',
            fresh.map((t) => '<p>' + esc(t) + '</p>').join(''),
          )
          while ($('#events').childElementCount > 120) $('#events').lastChild.remove()
        }
        $('#bar').value = pc
        setText('state', operation.status + ' · ' + pc + '%')
        setText(
          'stats',
          operation.sent +
            ' sequências confirmadas · ' +
            operation.skipped +
            ' pulados · ' +
            operation.failed +
            ' com erro · ' +
            operation.total +
            ' contatos',
        )
      } else if (switched || previous?.updated !== operation.updated || !$('#events')) renderLog()
    }
  }
  if (changed || switched || operation?.active) syncControls()
}
const settings = () => ({ sessions, activeSession, global: prefs.global })
async function reconcile(manual = false) {
  if (state.offline || requestInFlight) return
  if (manual) cut = false
  if (cut) return
  if (remote.version === -1) {
    dispatch('connection', 'checking')
    syncControls()
  }
  const id = ++serial
  try {
    let data = await api('status')
    if (state.offline || id !== serial) return
    if (!data.settings) data = await api('settings', { settings: settings(), version: data.version })
    if (id === serial && !state.offline) acceptStatus(data)
  } catch {
    if (id === serial && !state.offline)
      unknown('Servidor de simulação indisponível. Confira a conexão local.')
  } finally {
    scheduleStatus()
  }
}
async function command(action, payload) {
  if (requestInFlight) return
  if (action === 'stop') cut = false
  requestInFlight = true
  serial++
  clearTimeout(poll)
  try {
    const data = await api(action, payload)
    if (!state.offline) acceptStatus(data)
    return data
  } catch (e) {
    remote = Object.freeze({ ...remote, version: -1 })
    unknown(e.message)
    if (panel.open) closePanel()
    throw e
  } finally {
    requestInFlight = false
    scheduleStatus()
  }
}
function saveSimulator() {
  const next = settings()
  // Ajustes de uma execução não devem invalidar a revisão de outra aba.
  if (JSON.stringify(next) === JSON.stringify(remote.settings)) return
  return command('settings', { settings: next, version: remote.version })
}
async function simulate() {
  if (requestInFlight || !permission('start').enabled) return
  const { rows, cfg, models } = prerequisites()
  const payload = {
    key: crypto.randomUUID(),
    session: active().id,
    rows,
    headers,
    cfg,
    models,
    scope: { filter: state.context.filter.trim() },
    version: remote.version,
    consent: $('#consent').checked,
    editorial: !!$('#editorial:checked'),
    sender: state.context.sender,
    media: Object.fromEntries(previewAttachmentNames),
    force,
    fault: demoFault,
    resume: !!$('#resume:checked'),
  }
  closePanel()
  dispatch('phase', 'starting')
  syncControls()
  await command('start', payload)
  force = false
  demoFault = ''
  prefs.run = {}
  summaries()
  if (payload.fault === 'disconnect') {
    cut = true
    clearTimeout(poll)
    unknown('Conexão perdida na simulação. O processamento pode continuar.')
  }
}
window.addEventListener('focus', () => {
  if (restored && !state.offline && !cut) reconcile()
})
function renderLog() {
  const op = operation
  $('#activity').innerHTML = op
    ? `<div class="line"><h2 id="state">${esc(op.status) + (op.failed && op.phase === 'concluido' ? ' com pendências' : '')} · ${percent(op)}%</h2>${op.active ? button('stop', 'Interromper envio', 'dangerbtn') : button('write', 'Voltar ao editor', 'secondary')}</div>
 ${remote.partial.length && !op.active ? '<div class="note"><strong>Sequências incompletas</strong>' + remote.partial.map((p) => '<p>' + esc(sessions.find((s) => s.id === p.session)?.name || 'Sessão anterior') + ' · ' + esc(p.number) + ' · pendente a partir do item ' + (p.count + 1) + '</p>').join('') + 'Consulte o registro. A retomada exige confirmação com os mesmos dados.</div>' : ''}
 ${op.pending.length ? '<details open><summary>Pendências (' + op.pending.length + ')</summary>' + op.pending.map((s) => '<p>' + esc(s) + '</p>').join('') + '</details>' : ''}
 <small>${esc(op.name)} · ${esc(op.id)} · ${esc(op.date)}</small><progress id="bar" aria-label="Destinatários processados" max="100" value="${percent(op)}"></progress>
 <p id="stats" role="status">${op.sent} sequências confirmadas · ${op.skipped} pulados · ${op.failed} com erro · ${op.total} contatos</p>
 ${locked() ? '<p>Durante a campanha, a edição fica bloqueada. Se um anexo demorar, mantenha a aba do WhatsApp Web visível no executor.</p>' : ''}
 <div class="line"><h3>Registro da simulação</h3>${button('report', 'Baixar registro', 'secondary')}</div>
 <div class="log" id="events">${op.log
   .slice(0, 120)
   .map((s) => '<p>' + esc(s) + '</p>')
   .join('')}</div>`
    : '<div class="note">Nenhuma campanha simulada. Revise uma mensagem para começar.</div>' +
      button('write', 'Criar campanha')
  if (!locked())
    $('#activity').insertAdjacentHTML(
      'beforeend',
      operations.map((o, i) => option('past', o.name, o.date, i)).join('') +
        updates.map((u) => '<p>' + esc(u) + '</p>').join(''),
    )
}

// <demo>
function switchMode() {
  dialog(
    'Modo de uso',
    `<p>O mesmo rascunho acompanha a troca de modo. A simulação usa o servidor local. O editor independente pode ser baixado em Mais opções.</p>
 ${fixedOffline ? '' : option('server', 'Servidor simulado', 'Revise e acompanhe um envio fictício. Nenhuma mensagem é transmitida.')}
 ${option('offline', 'Editor offline', 'Prepare arquivos e dados localmente. Sem conexão ou envio.')}`,
  )
}
function setMode(next) {
  if (locked() || (!next && fixedOffline)) return
  closePanel()
  dispatch('mode', next)
  contactIndex = 0
  invalidate()
  mode()
  if (!next) reconcile()
  else clearTimeout(poll)
}
// </demo>
async function attachOffline() {
  const bytes = await (await fetch('/editor.html')).arrayBuffer()
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('')
  if (hash !== 'OFFLINE_HASH') throw Error('A versão do editor mudou. Recarregue e tente de novo.')
  download('WhatSender-Editor-EDITOR_VERSION.html', bytes, 'text/html;charset=utf-8')
  closePanel()
  notify('Editor offline preparado. Confira os downloads do navegador.')
}

document.addEventListener('visibilitychange',()=>{
  clearTimeout(poll)
  if(!document.hidden&&!cut&&!state.offline)reconcile()
})
