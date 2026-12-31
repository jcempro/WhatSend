// FT-044 · Adaptador interno inserido no escopo da projeção canônica.
const $ = (s) => document.querySelector(s)
const all = (s) => [...document.querySelectorAll(s)]
const byId = (id) => document.getElementById(id)
const esc = (value) => String(value ?? '').replace(/[<>&"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
const norm = (row) =>
  policy.phoneAliases(
    Object.fromEntries(
      Object.entries(row).map(([key, v]) => [WhatSendCsv.normalizeHeader(key), String(v ?? '')]),
    ),
  )
const panel = $('#panel')
const editor = $('.wa-editor')
const shell = $('.wa-editor-shell')
const pane = $('.wa-input-pane')
const writeCard = $('.template-card')
const grid = $('[aria-labelledby="csvTitle"]')
const docs = $('.wa-editor .wa-toolbar-document')
const advanced = $('.wa-toolbar-expressions')
const senderInput = $('#person')
const contract = WhatSendTemplateContract
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let page = 'write',
  contactIndex = 0,
  timer,
  selectedTitle = 'Viagem confirmada',
  dialogCleanup
let acknowledged = new Set(),
  lastInput = '',
  mediaRoot = ''
// <server>
let activeSession = 0,
  updates = [],
  force = false
// <lab>
let sessions = [
  { id: 'atendimento', name: 'Atendimento', phone: '(11) 90000-1000', ready: true },
  { id: 'reservas', name: 'Reservas', phone: '(21) 90000-2000', ready: false },
]
// </lab>
// <real>
let sessions = []
// </real>
let operation = null,
  prefs = { global: {}, run: {} },
  demoFault = ''
// </server>
const sample =
  '![Viagem](@embed:baia)\nOlá, *${nome}*! 👋\n\nSua viagem para *${destino}* está confirmada! 🌴\nEmbarque no dia ${data}, às ${hora}.\n\n$postagem$\n\nFicou com alguma dúvida? É só responder por aqui. 😊'
const library = [
  ['Viagem confirmada', 'Confirmação de reserva com imagem e duas postagens.', sample],
  [
    'Lembrete de consulta',
    'Horário personalizado e pedido de confirmação.',
    'Olá, *${nome}*! 👋\n\nSua consulta está marcada para ${data}, às ${hora}. Você pode confirmar sua presença respondendo a esta mensagem?',
  ],
  [
    'Boas-vindas',
    'Uma apresentação com saudação automática.',
    '$diatarde$, *${nome}*! 👋\n\nQue bom ter você com a gente! Se precisar de ajuda para começar, pode responder por aqui.',
  ],
  [
    'Atendimento',
    'Assinatura personalizada de quem atende.',
    '${remetente}Olá, *${nome}*! Recebemos sua solicitação e já estamos cuidando dela. Posso ajudar com mais alguma coisa?',
  ],
]
const initialCsv =
  'nome;telefone;destino;data;hora\nMarina Costa;11900001001;Paraty;18/07;08:30\nLucas Alves;11900001002;Ilhabela;19/07;14:00\nBeatriz Melo;21900001003;Búzios;21/07;07:00\nCaio Lima;21900001004;Paraty;18/07;08:30\nAna Santos;11900001005;Ubatuba;20/07;10:30\nRafael Cruz;11900001006;Ilhabela;19/07;14:00\nLuiza Rocha;21900001007;Paraty;18/07;08:30\nJoão Dias;21900001008;Búzios;21/07;07:00'
const displayName = (row) => norm(row).nome || 'Sem nome'
const phone = (row) => norm(row).telefone || norm(row).fone || ''
const digits = (row) => {
  const n = phone(row).replace(/\D/g, '')
  return n.startsWith('55') ? n : '55' + n
}
const pretty = (row) => digits(row).replace(/^55(\d\d)(\d{4,5})(\d{4})$/, '+55 ($1) $2-$3')
function previewRows() {
  // <server>
  if (!state.offline) {
    try {
      return matchRows()
    } catch {
      return []
    }
  }
  // </server>
  return gridRecords()
}
const currentContact = () => previewRows()[contactIndex] || previewRows()[0] || {}
let config = () => Object.fromEntries(Object.entries(rules).map(([k, v]) => [k, v.default]))
// <server>
const active = () => sessions[activeSession]
config = () =>
  Object.assign(
    Object.fromEntries(Object.entries(rules).map(([k, v]) => [k, v.default])),
    prefs.global,
    active()?.params,
    prefs.run,
  )
// </server>
const visual = (key, on) => (byId(key).hidden = !on)
const setText = (id, value) => (byId(id).textContent = value)
const click = (id) => byId(id).click()
const option = (action, title, desc = '', index = '') =>
  `<button class="option" data-act="${action}" data-index="${index}"><span>${esc(title)}<small>${esc(desc)}</small></span>@ChevronRight@</button>`
const button = (act, text, cls = 'primary') =>
  `<button class="${cls}" data-act="${act}">${text}</button>`
const back = button('close', 'Cancelar', 'secondary')
function notify(msg) {
  clearTimeout(timer)
  if (panel.open) {
    let n = $('#dialogNotice')
    if (!n) {
      n = document.createElement('div')
      n.id = 'dialogNotice'
      n.setAttribute('role', 'status')
      n.className = 'note'
      $('.dialogbody').prepend(n)
    }
    n.textContent = msg
    $('.dialogbody').scrollTop = 0
    return
  }
  setText('notice', msg)
  visual('notice', true)
  timer = setTimeout(() => visual('notice', false), 3600)
}
function closePanel() {
  panel.close()
  cleanup()
}
function cleanup() {
  dialogCleanup?.()
  dialogCleanup = null
}
function dialog(title, body, actions = '', wide = false) {
  cleanup()
  hideGuiTooltip()
  setText('dialogTitle', title)
  panel.classList.toggle('wide', wide)
  $('.dialogbody').innerHTML = body
  $('.dialogactions').innerHTML = actions
  if (!panel.open) panel.showModal()
  $('.dialogbody').scrollTop = 0
  const focus = $('.dialogbody input:not([type=checkbox],[type=radio])') || $('[data-act=close]')
  focus.focus({ preventScroll: true })
}
panel.addEventListener('cancel', cleanup)
panel.addEventListener('click', (event) => {
  if (event.target === panel) {
    const r = panel.getBoundingClientRect()
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      closePanel()
  }
})
function project() {
  $('#model').append(writeCard)

  $('#people').append(grid)
  grid.classList.add('card', 'pad')
  setText('csvTitle', 'Lista de contatos')
  grid.querySelector('.hint').textContent =
    'Use uma coluna nome e uma coluna telefone ou fone. Outras colunas ficam disponíveis como variáveis.'
  $('#csvTitle').insertAdjacentHTML(
    'afterend',
    '<p>Abra um CSV ou edite as células. Selecione uma linha para conferir a prévia. Os filtros da tabela só alteram a visualização.</p>',
  )
  $('#identity').append($('.editor-identity'))
  $('#alerts').append(modelStatus, advisories, $('#templateBaseDirBox'))
  $('#templateBaseDirBox').hidden = true
  $('.wall').append(preview)
  shell.before(pane)
  docs.hidden = advanced.hidden = true
  $('#insertVariableExpressionButton').insertAdjacentHTML('beforeend', '<span>Personalizar</span>')
  $('#insertDayPeriodButton').insertAdjacentHTML('beforeend', '<span>Saudação</span>')
  for(const [id,action,label] of [['insertIfFunctionButton','condition','Condição'],['insertMathButton','math','Cálculo']]){
    const control=byId(id)
    control.dataset.act=action
    control.insertAdjacentHTML('beforeend','<span>'+label+'</span>')
  }
  advanced.insertAdjacentHTML('beforeend', button('formulas', '@ListPlus@ Funções', 'secondary'))
  $('#insertEmojiButton').setAttribute('aria-haspopup', 'dialog')
  $('#templateModelsButton').removeAttribute('title')
  $('#templateModelsButton').dataset.act = 'library'
  $('#templateModelsButton').dataset.hint = 'Escolher um modelo de exemplo'
  $('#templateEditorInput').setAttribute('aria-label', 'Texto da mensagem')
  $('#templateEditorInput').placeholder =
    'Digite sua mensagem. Use Personalizar para incluir os dados de cada contato.'
  $('.wa-toolbar-composition').setAttribute('role', 'group')
  for (const el of all('button[aria-label]:not([data-hint])')) el.dataset.hint = el.ariaLabel
  const post = $('#insertPostingButton')
  post.innerHTML = '@MessageSquarePlus@'
  post.ariaLabel = post.dataset.hint = 'Criar outra mensagem na conversa'
  $('#insertVariableExpressionButton').ariaLabel = 'Personalizar a mensagem'
  $('#insertVariableExpressionButton').dataset.hint = 'Inserir um campo, condição, cálculo ou função'
  $('#newEditionButton').dataset.hint = 'Iniciar edição ou limpar só a mensagem'
  for (const el of all('.wa-toolbar button[data-act]'))
    if (!el.ariaLabel) el.ariaLabel = el.dataset.hint = el.textContent.trim()
  $('#insertSenderButton').dataset.hint = 'Incluir o nome de quem assina'
  $('#insertPauseButton').dataset.hint = 'Ceder a vez a outro contato entre mensagens'
  // <server>
  const tune = $('#templateBaseDir')
  tune.disabled = false
  tune.value = ''
  tune.removeAttribute('title')
  tune.oninput = () => {
    mediaRoot = tune.value
    // <real>
    checkMedia(missingFiles())
    // </real>
    invalidate()
  }
  $('#templateBaseDirBox .hint').textContent =
    'Incorpore os anexos ou informe o caminho absoluto da pasta no computador do executor.'
  // </server>
  try {
    document.documentElement.classList.toggle(
      'dark',
      (localStorage.getItem(STORAGE_KEY + '.theme') ??
        (matchMedia('(prefers-color-scheme:light)').matches ? 'light' : 'dark')) === 'dark',
    )
  } catch {}
  document.body.classList.remove('boot')
  document.body.classList.add('pending-data')
  // <server>

  // </server>
  mode()
}
function ready() {
  document.body.classList.remove('pending-data')
  $('#templateActiveName').textContent = selectedTitle
  showOrigin()
  summaries()
  renderPreview()
  // <server>
  if (!state.offline) reconcile()
  // </server>
}
function mode() {
  document.body.classList.toggle('offline', state.offline)
  $('#modeLabel').textContent = state.offline ? 'Editor offline' : edition === 'real' ? 'Executor local' : 'Servidor simulado'
  setText('shortMode', state.offline ? 'Offline' : edition === 'real' ? 'WhatsApp' : 'Simulação')
  $('#templateModelsButton').disabled = state.offline
  $('#templateModelsButton').dataset.hint = state.offline
    ? 'Modelos do servidor indisponíveis. Veja os exemplos em Modelos.'
    : 'Escolher um modelo de exemplo'
  $('.mode').ariaLabel = $('#modeLabel').textContent + ' · Modo de uso'
  $('.mode').dataset.hint = $('.mode').ariaLabel
  $('#workLabel').textContent = state.offline ? 'Editor' : 'Campanha'
  syncControls()
  navigate('write')
  renderPreview()
}
function navigate(next) {
  if (locked() && next !== 'activity')
    return notify('Aguarde o fim do processamento ou interrompa o envio.')
  if (state.offline && next === 'activity') return
  page = next
  for (const id of ['people', 'write', 'activity']) if (byId(id)) visual(id, id === page)
  all('nav button').forEach((b) =>
    b.dataset.page === page
      ? b.setAttribute('aria-current', 'page')
      : b.removeAttribute('aria-current'),
  )
  $('h1').textContent =
    page === 'write'
      ? state.offline
        ? 'Editor offline'
        : 'Nova campanha'
      : page === 'people'
        ? 'Contatos'
        : 'Atividade'
  setText(
    'subtitle',
    page === 'write'
      ? state.offline
        ? 'Edite e exporte seus arquivos neste dispositivo. O envio exige o servidor.'
        : 'Escreva a mensagem e confira como cada contato vai recebê-la.'
      : page === 'people'
        ? 'Prepare sua lista e confira os dados usados na mensagem.'
        : edition === 'real' ? 'O envio pelo WhatsApp só começa após sua confirmação.' : 'Simulação local. Nenhuma mensagem será enviada pelo WhatsApp.',
  )
  visual('draft', page === 'write')
  visual('actions', page !== 'activity')
  $('#next').innerHTML =
    page === 'people'
      ? '@ArrowLeft@ Voltar ao editor'
      : state.offline
        ? '@PackageCheck@ Exportar pacote'
        : '@ClipboardCheck@ Revisar envio'
  $('#next').dataset.act = page === 'people' ? 'write' : state.offline ? 'export' : 'review'
  if (page === 'people') requestAnimationFrame(() => table.redraw(true))
  // <server>
  if (page === 'activity') renderLog()
  // </server>
  syncControls()
  if (restored) {
    if (document.activeElement.matches(':focus-visible')) $('h1').focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }
  summaries()
}
function checkedCsv(value) {
  const data = WhatSendCsv.parseCsv(value)
  if (
    data.headers.some((h) =>
      ['__proto__', 'prototype', 'constructor', '__rowid'].includes(h.toLowerCase()),
    )
  )
    throw Error('Renomeie a coluna reservada antes de importar.')
}
function allowName(issue, entry) {
  const keep = document.createElement('button')
  keep.textContent = 'Manter este nome'
  keep.onclick = () => {
    acknowledged.add(issue.index)
    renderAdvisories()
  }
  entry.after(keep)
}
function decode(buffer) {
  const bytes = new Uint8Array(buffer)
  if (bytes[0] === 255 && bytes[1] === 254) return new TextDecoder('utf-16le').decode(bytes)
  if (bytes[0] === 254 && bytes[1] === 255) return new TextDecoder('utf-16be').decode(bytes)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}
function resetSource() {
  preservedPackage = null
  packageCsvName = null
  importedGridContent = null
  showCsvSource(null, selectedCsvName, true)
  selectedTitle = 'Sem nome'
}
async function selectTemplate(i) {
  const [title, , source] = library[i]
  let text = source
  if (!i) {
    const img = new Image()
    img.src = landscape
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 900
    canvas.height = 380
    canvas.getContext('2d').drawImage(img, 0, 0)
    text +=
      '\n\n' +
      contract.appendAttachmentDefinition('', 'baia', 'viagem.png', 'image/png', canvas.toDataURL())
  }
  resetSource()
  selectedTitle = title
  setText('templateActiveName', title)
  setModel(text)
  renderAdvisories()
}
async function example() {
  await applyCsv(initialCsv)
  selectedCsvName = 'viajantes.csv'
  await selectTemplate(0)
}
function invalidate() {
  if (locked()) return
  dispatch('changed')
  // <server>
  if (state.context.sessionReady !== Boolean(active()?.ready))
    dispatch('context', { sessionReady: Boolean(active()?.ready) })
  document.title = edition === 'real' ? 'WhatSend · WhatsApp' : 'WhatSend · Protótipo 4'
  // </server>
}
function summaries() {
  const rows = gridRecords()
  setText(
    'audience',
    rows.length + ' contatos · ' + (selectedCsvName || packageCsvName || 'Planilha local'),
  )
  // <server>
  if (!state.offline) serverSummary()
  // </server>
}
function renderExpressions(source, data, missing) {
  const options = {
    sender: state.offline ? '' : state.context.sender,
    reserved: { ultimaconversa: '', remetente: state.offline ? '' : state.context.sender },
    recentConversationMinutes: config().RECENT_CONVERSATION_MINUTES,
    conversation: { capturedAt: new Date().toISOString(), lastMessageAt: '' },
    onMissingVariable: (field) => missing?.add(field),
  }
  return missing ? applyTemplate(source, data, options) : renderTemplatePreview(source, data, options)
}
function missingFiles() {
  return [...templateText.value.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)]
    .map((m) => m[1])
    .filter((s) => !/^https?:|^data:/i.test(s) && !previewAttachmentNames.has(s))
}
function decorate(postings) {
  if (contactIndex >= previewRows().length) contactIndex = 0
  const row = currentContact(),
    name = displayName(row),
    count = previewRows().length
  setText('name', count ? name : 'Sem contato')
  setText(
    'avatar',
    count
      ? name
          .split(/\s+/)
          .map((s) => s[0])
          .slice(0, 2)
          .join('')
          .toUpperCase()
      : '?',
  )
  setText('number', count ? pretty(row) : 'Abrir planilha')
  setText('position', (count ? contactIndex + 1 : 0) + ' / ' + count)
  for (const b of all('[data-act=prev],[data-act=forward]')) b.disabled = count < 2
  const items = postings.flatMap((p) => p.items)
  all('.wa-bubble').forEach((b, i) => {
    const item = items[i],
      card = b.querySelector('.wa-media-card')
    if (card) {
      const src = item.source.startsWith('data:')
        ? item.source
        : embeddedFooter
            .split('[id=' + item.source.slice(7) + ']\n')[1]
            ?.split('data=')[1]
            ?.split('\n')[0]
      if (src && /^data:(image\/(png|jpeg|webp|gif)|audio\/[\w.-]+);base64,/i.test(src)) {
        const media = document.createElement(src.startsWith('data:image') ? 'img' : 'audio')
        media.src = src
        media.alt = item.filename
        media.controls = true
        card.replaceChildren(media)
      }
    }
    b.insertAdjacentHTML(
      'beforeend',
      '<span class="stamp" aria-hidden="true">10:3' + Math.min(i, 9) + ' @CheckCheck@</span>',
    )
  })
  const needs = contract.containsSenderMarker(templateText.value)
  let valid = { valid: false }
  // <server>
  visual('sender', !state.offline && needs)
  valid = contract.validateSender(senderInput.value)
  setText('senderReason', valid.valid ? 'Assinatura de ' + valid.normalized : valid.error)
  // </server>
  setText(
    'previewNote',
    needs && (state.offline || !valid.valid)
      ? 'Sicrano é um remetente fictício.'
      : 'Prévia ilustrativa do WhatsApp',
  )
  showDiagnosis(row)
  const missing = missingFiles()
  $('#templateBaseDirBox').hidden = state.offline || !missing.length
  $('#attachments').innerHTML = missing.length
    ? '<span class="error">Anexo não localizado. Incorpore um arquivo de até 8 MiB. ' +
      esc(missing.join(', ')) +
      '</span>'
    : ''
  // <real>
  checkMedia(missing)
  // </real>
}
function highlight() {
  if (lastInput !== templateText.value) {
    if (restored) {
      modelStatus.textContent = ''
      visual('welcome', false)
    }
    acknowledged.clear()
    lastInput = templateText.value
    invalidate()
  }
  const tokens = /(\$\{[^}\n]*\}|\$(?:diatarde|postagem|pause)\$|!\[[^\]\n]*\]\([^)]+\)|^\^{3,}$)/gim
  templateHighlight.innerHTML =
    templateText.value
      .split(tokens)
      .map((v, i) =>
        i % 2
          ? `<mark class="${v.startsWith('!') ? 'media' : /postagem|pause|\^/i.test(v) ? 'post' : ''}">${esc(v)}</mark>`
          : esc(v),
      )
      .join('') + '\n'
  const n = templateText.value.length
  setText('characters', n + ' caracteres')
  syncScroll()
}
function syncScroll() {
  templateHighlight.scrollTop = templateText.scrollTop
  templateHighlight.scrollLeft = templateText.scrollLeft
  preview.scrollTop =
    ((preview.scrollHeight - preview.clientHeight) * templateText.scrollTop) /
    Math.max(1, templateText.scrollHeight - templateText.clientHeight)
}
function replaceSelection(before, after, value) {
  const t = templateText,
    start = t.selectionStart,
    end = t.selectionEnd,
    selection = t.value.slice(start, end)
  let text = value,
    offset = 0,
    size = 0
  if (value == null) {
    const inner = selection.trim(),
      left = selection.indexOf(inner)
    const unwrap =
      inner.startsWith(before) && inner.endsWith(after) && inner.length >= before.length + after.length
    text =
      selection.slice(0, left) +
      (unwrap ? inner.slice(before.length, -after.length) : before + inner + after) +
      selection.slice(left + inner.length)
    offset = left + (unwrap ? 0 : before.length)
    size = Math.max(0, inner.length - (unwrap ? 2 * before.length : 0))
  } else offset = text.length
  t.setRangeText(text, start, end, 'end')
  t.focus()
  t.setSelectionRange(start + offset, start + offset + size)
  activePreviewBlock = previewBlocks().findLastIndex((b) => b.start <= t.selectionStart)
  renderAdvisories()
}
function renderModelTabs() {
  const blocks = previewBlocks()
  modelTabs.innerHTML =
    blocks
      .map(
        (b, i) =>
          `<button class="wa-tab ${i === activePreviewBlock ? 'active' : ''}" aria-pressed="${i === activePreviewBlock}" data-act="tab" data-index="${i}">Modelo ${i + 1}</button>${blocks.length > 1 ? `<button aria-label="Excluir modelo ${i + 1}" data-index="${i}" data-act="drop">@X@</button>` : ''}`,
      )
      .join('') +
    '<button id="newTemplateTabButton" data-act="newtab" class="wa-tab-create" aria-label="Nova versão" data-hint="Alternar versões entre pessoas">@Plus@ Nova versão</button>'
}
const cursors = new Map()
function goTab(i) {
  const old = previewBlocks()[activePreviewBlock]
  if (old && templateText.selectionStart >= old.start && templateText.selectionStart <= old.end)
    cursors.set(activePreviewBlock, templateText.selectionStart - old.start)
  const b = previewBlocks()[i]
  activePreviewBlock = i
  templateText.focus()
  const pos = Math.min(b.end, b.start + (cursors.get(i) || 0))
  templateText.setSelectionRange(pos, pos)
  renderPreview()
  renderModelTabs()
}
templateText.addEventListener('scroll', syncScroll)
// <server>
senderInput.oninput = () => {
  dispatch('context', { sender: senderInput.value })
  invalidate()
  renderPreview()
}
$('#filter').oninput = refreshAudience
// </server>
table.on('rowClick', (_, row) => {
  const i = previewRows().indexOf(row.getData())
  if (i < 0) return notify('Este contato está fora do público da prévia.')
  contactIndex = i
  renderPreview()
})

// Comandos comuns e recuperação de arquivos. Os dados do protótipo têm espaço próprio.
function named() {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(NAMED_KEY))
    .map((k) => k.slice(NAMED_KEY.length))
    .sort()
}
function libraryPanel() {
  const cards = library.map(([title, desc], i) => option('sample', title, desc, i)).join('')
  dialog(
    'Modelos de mensagem',
    `<p>Use um exemplo como ponto de partida ou recupere uma edição salva neste navegador.</p><div class="stack">${cards}</div>` +
      // <real>
      option('serverModels', 'Modelos do servidor', 'Usar um arquivo da pasta de modelos.') +
      // </real>
      option('openLocal', 'Minhas edições salvas', 'Abrir ou excluir uma edição local.') +
      option('openMd', 'Abrir Markdown', 'Carregar um arquivo .md do dispositivo.'),
  )
}
function savePanel() {
  dialog(
    'Salvar edição',
    `<h3>Salvar neste navegador</h3><p>O rascunho muda enquanto você edita. Guarde uma cópia com nome para voltar a este ponto.</p>
 <label>Nome da edição<input id="saveName" maxlength="80" value="${esc($('#templateActiveName').textContent.replace(/\.(whatsend\.json|md)$/i, ''))}"></label>
 <div class="line">${button('named','@Save@ Salvar cópia')}${button('openLocal','Minhas edições','secondary')}</div>
 <details><summary>Onde ficam meus dados?</summary><p>Este perfil mantém o rascunho e até 10 cópias neste modo até você excluir ou o navegador limpar os dados. Quem usar o mesmo perfil poderá acessá-los. Em um dispositivo compartilhado, baixe a cópia e apague os dados locais.</p>${button('forgetDraft','Apagar rascunho','secondary')}</details>
 <h3>Baixar arquivos</h3><p>${previewBlocks().length} versão(ões) · ${gridRecords().length} contato(s) · ${previewAttachmentNames.size} anexo(s)</p>
 ${previewAttachmentNames.size?button('mediaList','Gerenciar anexos','secondary'):''}<div class="stack">${option('export', 'Pacote WhatSend', gridRecords().length ? 'Mensagem e anexos. Você decide se inclui os contatos.' : 'Só o modelo, sem base CSV.')}
 ${option('md', 'Modelo de mensagem', 'Todas as abas e anexos em Markdown (.md).')}
 ${option('csv', 'Contatos', 'Lista completa em UTF-8 · ' + gridRecords().length + ' contato(s).')}</div>`,
  )
}
function toolsPanel() {
  dialog('Mais opções', $('#controls').innerHTML)
}
function help() {
  dialog(
    'Guia de edição',
    `<p>Comece em Contatos. Cadastre um nome e um telefone por linha ou abra um CSV. Só use contatos que autorizaram a comunicação.</p>
 <p>Em Mensagem, escolha Personalizar para personalizar o texto. Troque o contato acima da prévia para conferir os valores. Um clipe incorpora um anexo. A marca <code>$postagem$</code> separa os balões.</p>
 <p>Abra Arquivos para importar modelos, salvar ou recuperar uma edição. O pacote .whatsend.json mantém mensagem e dados juntos.</p>
 <p>Em Personalizar, escolha uma condição ou um cálculo. Posicione o cursor dentro de uma fórmula para editá-la. Cada modelo alternativo começa após uma linha com <code>^^^</code>. Use <code>${esc('${' + 'nome}')}</code> para o nome e <code>$diatarde$</code> para saudar de acordo com a hora.</p>
 <p>${state.offline ? 'O editor offline não envia mensagens. Exporte o pacote e abra no executor.' : 'Revisar envio mostra destinatários, sessão e opções antes da confirmação. '+ (edition === 'real' ? 'A confirmação inicia o envio real.' : 'O protótipo só simula a campanha.') + ''}</p>` +
      $('.syntax-details').outerHTML +
      '<p>Atalhos disponíveis no editor</p><small>Ctrl + B para negrito, Ctrl + I para itálico, Ctrl + S para salvar e Esc para fechar um painel ou sair da ampliação.</small>' +
      $('.template-card>.hint:last-of-type')?.innerHTML,
  )
}
function chooseContact() {
  if (!previewRows().length) {
    navigate('people')
    return
  }
  dialog(
    'Ver mensagem de…',
    '<label>Buscar contato<input id="searchPerson" type="search" placeholder="Nome ou telefone"></label><div class="stack" id="choices"></div>',
  )
  function list() {
    const search = $('#searchPerson').value.toLowerCase()
    const results = []
    for (const [i, r] of previewRows().entries()) {
      if ((displayName(r) + ' ' + phone(r)).toLowerCase().includes(search))
        results.push(option('contact', displayName(r), pretty(r), i))
      if (results.length === 80) break
    }
    $('#choices').innerHTML = results.join('') || '<p>Nenhum contato encontrado.</p>'
  }
  $('#searchPerson').oninput = list
  list()
}
function view(btn, id) {
  const card = byId(id)
  const expanded = card.classList.toggle('big')
  btn.innerHTML = expanded ? '@Minimize2@' : '@Maximize2@'
  btn.ariaLabel = expanded
    ? 'Voltar à tela dividida'
    : 'Ampliar ' + (id === 'chat' ? 'prévia' : 'editor')
  btn.dataset.hint = btn.ariaLabel
  for (const el of all('header,.legal,.heading,.summaries,#statusline,.split>section'))
    if (el !== card) el.inert = expanded
  if (expanded && id === 'composer') templateText.focus()
}
const stripPause = (text) => text.replace(/^[ \t]*\$pause\$[ \t]*$/gm, '')
