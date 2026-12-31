// Conteúdo e alcance de cada decisão explícitos antes de substituir ou baixar.
let includeContacts = false,
  correction
function showOrigin() {
  setText(
    'draft',
    originLabel === 'Exemplo'
      ? firstVisit
        ? 'Exemplo'
        : 'Lista de exemplo'
      : firstVisit
        ? originLabel
        : 'Rascunho · ' + originLabel,
  )
  $('#draft').textContent += ' · Nova edição'
  $('#draft').dataset.hint = 'Abrir arquivos ou começar outra edição'
  visual('welcome', firstVisit && originLabel === 'Exemplo')
}
function dismissWelcome() {
  firstVisit = false
  showOrigin()
}
function newEdition() {
  dialog(
    'Iniciar edição',
    option('empty', 'Começar vazio', 'Remove mensagem, anexos e contatos da edição atual.') +
      option(
        'clearMessage',
        'Limpar só a mensagem',
        'Mantém os ' + gridRecords().length + ' contatos.',
      ) +
      option('import', 'Abrir meus arquivos') +
      // <lab>
      option('example', 'Explorar exemplo', 'Use os oito viajantes fictícios e a mensagem de viagem.'),
      // </lab>
      // <real>
      option('defaults', 'Arquivos do servidor', 'Carregar a mensagem e a planilha padrão.'),
      // </real>
  )
}
function importPanel() {
  dialog(
    'Abrir meus arquivos',
    option('retryPackage', 'Pacote WhatSend', 'Use a mensagem e a lista do pacote.') +
      option('retryCsv', 'Lista de contatos', 'Substitui a planilha e mantém a mensagem.') +
      option('openMd', 'Mensagem Markdown', 'Substitui a mensagem e mantém a planilha.') +
      option('openLocal', 'Edição salva neste navegador'),
  )
}
async function begin(action) {
  const clear = action === 'clearMessage',
    exampleData = action === 'example'
  if (
    !(await ask(
      clear
        ? 'Limpar a mensagem e os anexos? Os contatos serão mantidos.'
        : 'Substituir a mensagem, os anexos e os ' +
            gridRecords().length +
            ' contatos atuais? Os ajustes temporários desta edição serão descartados. Salve antes se quiser manter esta edição.',
    ))
  )
    return
  closePanel()
  clearFileError()
  cursors.clear()
  if (clear) {
    setModel('')
    resetSource()
    setText('templateActiveName', 'Sem nome')
    renderAdvisories()
  } else {
    // <server>
    restoreAudience('')
    // </server>
    contactIndex = 0
    if (exampleData) await example()
    else
      await applySnapshot({
        version: 1,
        title: 'Sem nome',
        template: '',
        headers: ['nome', 'telefone'],
        records: [],
        starterRow: false,
      })
    originLabel = exampleData ? 'Exemplo' : 'Local'
  }
  dismissWelcome()
  saveState()
  navigate('write')
  templateText.focus()
}
let visibleSaves = []
function validSave(value) {
  return (
    value?.version === 1 &&
    typeof value.template === 'string' &&
    Array.isArray(value.headers) &&
    value.headers.every((k) => typeof k === 'string') &&
    WhatSendCsv.validateHeaders(value.headers).ok &&
    Array.isArray(value.records) &&
    value.records.every((r) => r && typeof r === 'object' && !Array.isArray(r))
  )
}
function namedPanel() {
  const list = (visibleSaves = named())
  dialog(
    'Edições neste navegador',
    '<p>' +
      list.length +
      ' de 10 edições. A cópia automática fica separada. Abrir tudo substitui a mensagem, os anexos e a lista.</p>' +
      list
        .map((name, i) => {
          let s
          try {
            s = JSON.parse(localStorage.getItem(NAMED_KEY + name))
          } catch {}
          if (!validSave(s))
            return (
              '<div class="note">' +
              esc(name) +
              ' · Edição ilegível. As demais continuam disponíveis. ' +
              button('remove' + i, 'Excluir', 'danger') +
              '</div>'
            )
          let scope = ''
          // <server>
          scope =
            s.filter === undefined
              ? ' · Edição antiga sem filtro salvo. Confira o público.'
              : ' · ' + (s.filter ? 'Filtro salvo · ' + esc(s.filter) : 'Lista inteira')
          // </server>
          return (
            '<div class="note"><strong>' +
            esc(name) +
            '</strong><small>' +
            esc(s.date) +
            ' · ' +
            s.records.length +
            ' contatos' +
            scope +
            ' · ' +
            esc(
              (Array.isArray(s.attachments) ? s.attachments.join(', ') : '') || 'Sem anexo incorporado',
            ) +
            '</small><div class="line">' +
            button('load' + i, 'Abrir tudo', 'secondary') +
            button('message' + i, 'Usar apenas a mensagem', 'secondary') +
            button('remove' + i, 'Excluir', 'danger') +
            '</div></div>'
          )
        })
        .join(''),
    button('save', 'Salvar edição'),
  )
}
function exportPanel() {
  if (!templateText.value.trim())
    return dialog(
      'Escreva a mensagem primeiro',
      '<p>Um pacote precisa de uma mensagem. Você pode baixar somente a planilha em Salvar.</p>',
      button('write', 'Voltar ao editor'),
    )

  const count = gridRecords().length
  dialog(
    'Conferir pacote',
    `<strong>modelo-whatsend.whatsend.json</strong>
 <p>${esc($('#templateActiveName').textContent)} · ${previewBlocks().length} versão(ões) · ${esc([...previewAttachmentNames.values()].join(', ') || 'Sem anexos incorporados')}</p>
 ${previewAttachmentNames.size?button('mediaList','Gerenciar anexos','secondary'):''}
 <div id="beforeDownload" role="status" class="inspection">Conferindo as versões…</div>
 <label class="choice"><input type="radio" name="content" value="model" checked>Somente mensagem e anexos</label>
 ${count ? '<label class="choice"><input type="radio" name="content" value="all">Incluir os ' + count + ' contatos da lista inteira</label>' : ''}
 <small>Filtros e seleções não reduzem o arquivo. O pacote não contém a configuração da campanha. Confira dados pessoais no texto e nos anexos antes de compartilhar.</small>
 <div id="listIssue" role="alert"></div>`,
    back + button('confirmExport', '@Download@ Baixar pacote'),
  )
  const confirm = $('[data-act=confirmExport]')
  async function inspectContent(){
    const allRows=$('[name=content]:checked').value==='all'
    confirm.disabled=true
    const error=allRows&&WhatSendCsv.validateRecords(headers,gridRecords()).issues?.[0]
    $('#listIssue').innerHTML=error?'<p class="error">'+esc(error.message)+'</p>'+option('fixRow','Corrigir linha '+error.row,'Para incluir a lista, corrija a planilha.',error.row-2):''
    await inspectEdition(allRows?'export':'model')
    if(confirm.isConnected&&!$('#beforeDownload [aria-busy]'))confirm.disabled=!!error
  }
  for(const el of all('[name=content]'))el.onchange=inspectContent
  inspectContent()
}
function showDiagnosis(row) {
  const problem = policy.diagnostics(templateText.value, norm(row))[0]
  const el = $('#diagnosis')
  if (!problem) {
    el.textContent = ''
    return
  }
  correction = problem
  el.innerHTML =
    '<p class="error">Linha ' +
    problem.line +
    ' · ' +
    esc(problem.message) +
    '</p>' +
    button('fixText', problem.blocking ? 'Corrigir cálculo' : 'Rever campo', 'secondary')
}
function impactOf(columns) {
  const effects = [],
    keys = columns.map(WhatSendCsv.normalizeHeader)
  const used = (source, filter = false) => {
    try {
      return [...policy.fields(policy.ast(source), filter)].some((f) => keys.includes(f))
    } catch {
      return keys.some((k) => source.toLowerCase().includes(k))
    }
  }
  previewBlocks().forEach((b, i) => {
    if (policy.tokens(templateText.value.slice(b.start, b.end)).some((t) => used(t.expression)))
      effects.push('versão ' + (i + 1))
  })
  // <server>
  if (state.context.filter && used(state.context.filter, true)) effects.push('filtro de envio')
  // </server>
  return effects.length
    ? 'Revise as referências em ' + effects.join(', ') + '. Elas não mudam automaticamente.'
    : 'Nenhuma referência identificada nas expressões.'
}
function batchPanel() {
  const cols = headers.filter(
    (k) => !['nome', 'telefone', 'fone'].includes(WhatSendCsv.normalizeHeader(k)),
  )
  if (!cols.length) return notify('Adicione uma coluna opcional para preencher em lote.')
  dialog(
    'Preencher ' + table.getSelectedRows().length + ' linhas',
    '<p>Inclui as linhas selecionadas que estiverem ocultas. Nome e telefone são individuais.</p><label>Coluna<select id="fillKey">' +
      cols.map((h) => '<option>' + esc(h) + '</option>').join('') +
      '</select></label><label>Novo valor<input id="fillValue"></label><small>Deixe vazio para limpar o campo.</small>',
    back + button('fill', 'Conferir alteração'),
  )
}
async function fillRows() {
  const key = $('#fillKey').value,
    value = $('#fillValue').value,
    chosen = new Set(table.getSelectedRows())
  if (!(await ask('Substituir ' + key + ' em ' + chosen.size + ' linhas? ' + impactOf([key])))) return
  await replaceGrid(
    headers,
    table.getRows().map((r) => (chosen.has(r) ? { ...r.getData(), [key]: value } : r.getData())),
  )
  closePanel()
  notify('Valores atualizados. Use Desfazer lote para voltar.')
}

function mediaBlocks(){
 return embeddedFooter.replace(/^@@embedded[ \t]*\n/,'').replace(/\n@@end\s*$/,'').split(/\n(?=\[id=)/).map(block=>block.trim()).filter(Boolean)
}
function mediaPanel(){
 const blocks=mediaBlocks()
 dialog('Gerenciar anexos','<p>Os arquivos incorporados seguem no modelo e no pacote, mesmo sem aparecer no texto. Só é possível remover os que não têm referência direta.</p><div id="mediaItems" class="stack"></div>',button('save','Voltar para Salvar','secondary'))
 blocks.forEach((block,index)=>{
  const id=/^\[id=([^\]]+)\]$/m.exec(block)?.[1]
  const data=/^data=(.+)$/m.exec(block)?.[1]||''
  const used=!id||templateText.value.includes('@embed:'+id)
  const card=document.createElement('div')
  card.className='note media-review'
  card.innerHTML='<strong>'+esc(previewAttachmentNames.get('@embed:'+id)||'Anexo sem nome')+'</strong><small>'+Math.ceil(data.length*.75/1024)+' KB aprox. · '+(used?'Manter no modelo':'Sem referência direta')+'</small>'
  if(/^data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(data)){
   const img=new Image()
   img.alt='Prévia do anexo '+(index+1);img.loading='lazy';img.src=data;card.append(img)
  }
  if(!used)card.insertAdjacentHTML('beforeend',option('dropMedia','Remover este anexo','Somente da edição atual',index))
  $('#mediaItems').append(card)
 })
}
async function dropMedia(index){
 const before=modelContent(),blocks=mediaBlocks()
 const id=/^\[id=([^\]]+)\]$/m.exec(blocks[index])?.[1]
 if(!id||templateText.value.includes('@embed:'+id))return
 if(!await ask('Excluir '+previewAttachmentNames.get('@embed:'+id)+' desta edição? O arquivo original e as cópias salvas serão mantidos.'))return
 if(before!==modelContent())return notify('A edição mudou. Confira os anexos novamente.')
 blocks.splice(index,1)
 embeddedFooter=blocks.length?'@@embedded\n\n'+blocks.join('\n\n')+'\n@@end':''
 setModel(modelContent());invalidate();renderAdvisories();renderPreview();saveState()
 if(blocks.length)mediaPanel()
 else savePanel()
}
