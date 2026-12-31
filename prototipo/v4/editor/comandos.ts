// O roteador mantém os diálogos e os comandos acessíveis nos dois formatos.
async function handle(action, btn, index) {
  if (!permission(action).enabled) return
  const go = (target) => {
    closePanel()
    navigate(target)
  }
  const toggle = (el) => {
    el.hidden = !el.hidden
    btn.setAttribute('aria-expanded', String(!el.hidden))
  }
  switch (action) {
    case 'close':
      closePanel()
      break
    case 'more':
      toolsPanel()
      break
    // <demo>
    case 'mode':
      switchMode()
      break
    case 'offline':
      setMode(true)
      break
    case 'server':
      setMode(false)
      break
    // </demo>
    // <server>
    case 'download':
      await attachOffline()
      break
    // </server>
    case 'theme': {
      const dark = document.documentElement.classList.toggle('dark')
      btn.innerHTML = dark ? '@Sun@' : '@Moon@'
      try {
        localStorage.setItem(STORAGE_KEY + '.theme', dark ? 'dark' : 'light')
      } catch {}
      break
    }
    case 'help':
      help()
      break
    case 'legal':
      dialog(
        'Licença e atribuições',
        $('.license').innerHTML +
          $('footer').innerHTML +
          '<details><summary>Recursos da interface</summary><p>Lucide · ISC. Font Awesome Free · CC BY 4.0. Game Icons · CC BY 3.0. Streamline Sharp · CC BY 4.0. Tabulator · MIT. Web Awesome 3.16.0 · MIT.</p><code>' +
          esc($('#waLicense').textContent) +
          '</code><p></p><code>' +
          $('#thirdPartyLicenses').textContent +
          '</code></details>',
        '',
        true,
      )
      break
    case 'library':
      libraryPanel()
      break
    case 'sample':
      dialog(
        'Usar este modelo?',
        `<p>${esc(library[index][0])}. Substitui todas as abas e anexos. Seus contatos serão mantidos.</p><code>${esc(library[index][2])}</code>`,
        back +
          `<button class="primary" data-act="applySample" data-index="${index}">Usar modelo</button>`,
      )
      break
    case 'applySample':
      btn.disabled = true
      await selectTemplate(index)
      go('write')
      break
    case 'write':
    case 'people':
      go(action)
      break
    case 'compare':
      comparePreviews()
      break
    case 'showPreview': {
      const version = Number($('#compareVersion').value)
      closePanel()
      contactIndex = index
      goTab(version)
      renderPreview()
      $('#who').focus()
      break
    }
    case 'inspectRows':
      await inspectEdition('rows')
      break
    case 'inspect':
      await inspectEdition('audience')
      break
    case 'finding':
      await openFinding(index)
      break
    case 'fixRow':
      await focusCell(index, WhatSendCsv.validateRecords(headers, gridRecords()).issues[0]?.column)
      break
    case 'fixText': {
      const t = correction
      go('write')
      templateText.focus()
      if (t) templateText.setSelectionRange(t.start, t.end)
      break
    }
    case 'newEdition':
      newEdition()
      break
    case 'explore':
      dismissWelcome()
      templateText.focus()
      break
    case 'empty':
    case 'clearMessage':
    case 'example':
      await begin(action)
      break
    case 'import':
      importPanel()
      break
    case 'batch':
      batchPanel()
      break
    case 'fill':
      await fillRows()
      break
    case 'confirmExport':
      includeContacts = $('[name=content]:checked').value === 'all'
      go('write')
      await exportPackage()
      break
    case 'save':
      savePanel()
      break
    case 'named': {
      const name = $('#saveName').value.trim()
      if (!/^[\p{L}\p{N}._ -]{1,80}$/u.test(name) || name.toLowerCase() === '.autosave')
        return notify(
          'Escolha outro nome. Use letras, números, espaços, pontos, hífens ou sublinhados.',
        )
      if (!named().includes(name) && named().length >= 10)
        return notify('Você já tem 10 edições. Exclua uma ou salve com um nome existente.')
      if (named().includes(name) && !(await ask('Substituir a edição salva com esse nome?'))) return
      localStorage.setItem(
        NAMED_KEY + name,
        JSON.stringify({
          ...localSnapshot(),
          originLabel,
          // <server>
          filter: state.context.filter,
          // </server>
          date: new Date().toLocaleString('pt-BR'),
          attachments: [...previewAttachmentNames.values()],
        }),
      )
      setText('templateActiveName', name)
      saveState()
      closePanel()
      notify('Edição salva neste dispositivo.')
      break
    }
    case 'forgetDraft':closePanel();$('#clearStorage').click();break
 case 'mediaList':mediaPanel();break
 case 'dropMedia':await dropMedia(index);break
 case 'openLocal':
      namedPanel()
      break
    case 'openMd':
      go('write')
      click('openTemplateButton')
      break
    case 'md':
      closePanel()
      click('saveTemplateButton')
      break
    case 'csv':
      go('people')
      click('saveCsv')
      break
    case 'export':
      exportPanel()
      break
    case 'expand':
      view(btn, 'composer')
      break
    case 'zoom':
      view(btn, 'chat')
      break
    case 'files':
      toggle(docs)
      break
    case 'express':
      toggle(advanced)
      break
    case 'retrySave':
      if (
        paused &&
        !(await ask(
          'Substituir o rascunho compartilhado pela edição inteira desta aba? Os dados da outra versão serão substituídos.',
        ))
      )
        return
      if (conflict) {
        draftRevision = replaceRevision
        lastParts = {}
      }
      paused = false
      saveState()
      break
    case 'retryCsv':
      go('people')
      click('openCsvButton')
      break
    case 'retryPackage':
      go('write')
      click('openPackageButton')
      break
    case 'custom':
      customize()
      break
    case 'condition':
    case 'math':
    case 'formulas':
      formulaPanel(action)
      break
    case 'pause':
      closePanel()
      click('insertPauseButton')
      break
    case 'fields':
      listFields()
      break
    case 'commitColumns':
      await commitColumns()
      break
    case 'selectVisible':
      table.deselectRow()
      table.selectRow('active')
      break
    case 'deselect':
      table.deselectRow()
      break
    case 'deleteSelected':
      await deleteSelected()
      break
    case 'undoGrid':
      await undoGrid()
      break
    case 'manageColumns':
      manageColumns()
      break
    case 'columnsAdd':
    case 'columnsRemove':
    case 'columnsRename':
      columnPanel(action)
      break
    case 'useFormula': {
      const text = $('#formula').value
      if (
        !text.trim() ||
        formulaIssues(text, currentContact()).length ||
        inspectTemplateSyntax(text).length
      )
        return notify('Revise as chaves e os argumentos da expressão.')
      closePanel()
      replaceSelection('', '', text)
      break
    }
    case 'choose':
      chooseContact()
      break
    case 'mobilePreview':
      if (page !== 'write') navigate('write')
      $('#chat').scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'center',
      })
      $('#who').focus({ preventScroll: true })
      break
    case 'prev':
    case 'forward':
    case 'contact':
      contactIndex =
        action === 'contact'
          ? index
          : (contactIndex + (action === 'prev' ? -1 : 1) + previewRows().length) % previewRows().length
      closePanel()
      preview.classList.add('changed')
      renderPreview()
      setTimeout(() => preview.classList.remove('changed'), 350)
      break
    case 'tab':
      goTab(index)
      break
    case 'newtab': {
      if (!templateText.value.trim())
        return notify('Escreva a primeira mensagem antes de adicionar outra.')
      dialog(
        'O que deseja adicionar?',
        option('posting', 'Outra mensagem para a mesma pessoa', 'Cria um novo balão na conversa.') +
          '<p>Outra versão alterna o texto entre pessoas. Cada versão deve ter pelo menos ' +
          config().TEMPLATE_VARIANT_MIN_LENGTH +
          ' caracteres.</p>',
        back + button('duplicate', 'Duplicar como nova versão'),
      )
      break
    }
    case 'posting':
      closePanel()
      click('insertPostingButton')
      break
    case 'duplicate': {
      const blocks = previewBlocks(),
        b = blocks[activePreviewBlock]
      templateText.value += '\n\n^^^\n\n' + templateText.value.slice(b.start, b.end).trim()
      closePanel()
      renderAdvisories()
      goTab(blocks.length)
      break
    }
    case 'drop':
      if (await ask('Excluir o modelo ' + (index + 1) + '?')) {
        templateText.value = previewBlocks()
          .filter((_, i) => i !== index)
          .map((b) => templateText.value.slice(b.start, b.end).trim())
          .join('\n\n^^^\n\n')
        activePreviewBlock = 0
        renderAdvisories()
        goTab(0)
      }
      break
    case 'column':
      closePanel()
      replaceSelection('', '', '${' + headers[index] + '}')
      break
    // <server>
    case 'reconcile':
      await reconcile(true)
      break
    case 'fixSender':
      go('write')
      senderInput.focus()
      break

    case 'filter':
      filterPanel()
      break
    case 'applyFilter':
    case 'clearFilter':
      $('#filter').value = action === 'clearFilter' ? '' : $('#expression').value
      $('#filter').oninput()
      closePanel()
      break
    // <real>
    case 'config': return configPanel()
    case 'applySettings': return applySettings()
    case 'review': return review()
    case 'session': case 'create': case 'rename': case 'activate': case 'removeSession':
    case 'saveSession': case 'defaults': case 'serverModels': case 'selectServerModel':
    case 'start': case 'stop': case 'report': case 'update': case 'upgrade':
    case 'checkUpdates': case 'cancelCheck': case 'shutdown':
      return realAction(action, btn, index)
    // </real>
    // <lab>
    case 'session':
      showSessions()
      break
    case 'rename':
      editSession(index)
      break
    case 'create':
      editSession(-1)
      break
    case 'saveSession': {
      const name = $('#newName').value.trim()
      if (!name || sessions.some((s, i) => i !== index && s.name.toLowerCase() === name.toLowerCase()))
        return notify('Digite um nome diferente para esta sessão.')
      if (index === -1)
        sessions.push({ id: crypto.randomUUID(), name, ready: false, phone: '(11) 90000-0000' })
      else sessions[index].name = name
      invalidate()
      summaries()
      showSessions()
      break
    }
    case 'removeSession':
      if (await ask('Remover a sessão ' + sessions[index].name + ' da simulação?')) {
        const current = active()
        sessions.splice(index, 1)
        activeSession = Math.max(0, sessions.indexOf(current))
        invalidate()
        summaries()
        showSessions()
      }
      break
    case 'activate':
      connect(index)
      break
    case 'auth':
      sessions[index].ready = true
      connect(index)
      break
    case 'config':
      configPanel()
      break
    case 'applySettings':
      applySettings()
      break
    case 'clearHistory':
      if (
        await ask(
          'Limpar o histórico desta sessão? Mensagens já confirmadas poderão se repetir. Pendências permanecem.',
        )
      ) {
        await command('clear', { session: active().id })
        invalidate()
        notify('Histórico de reenvio limpo.')
      }
      break
    case 'review':
      await review()
      break
    case 'start':
      await simulate()
      break
    case 'stop':
      btn.disabled = true
      await command('stop', { id: operation.id })
      break
    case 'past':
    case 'report': {
      const id = action === 'report' ? operation.id : operations[index].id
      const report = await api('report', { id })
      if (action === 'report')
        download('simulacao.json', JSON.stringify(report, null, 2), 'application/json')
      else
        dialog(
          'Registro da campanha',
          report.log
            .slice(-120)
            .map((e) => '<p>' + esc(e.event) + '</p>')
            .join(''),
        )
      break
    }
    case 'update':
      updatePanel()
      break
    case 'upgrade': {
      const choice = $('[name=upgrade]:checked')?.parentElement.textContent
      if (!choice) return
      btn.disabled = true
      btn.textContent = 'Simulando…'
      await wait(650)
      updates.unshift('Atualização simulada · ' + choice)
      go('activity')
      break
    }
    case 'shutdown':
      dialog(
        'Desligar o servidor simulado?',
        '<p>O rascunho fica neste navegador. Você poderá reabrir a simulação depois.</p>',
        back + button('disconnect', 'Desligar', 'dangerbtn'),
      )
      break
    case 'disconnect':
      closePanel()
      activeSession = -1
      invalidate()
      summaries()
      await saveSimulator()
      // <demo>
      setMode(true)
      // </demo>
      notify('Simulação encerrada. Para retomar, selecione uma sessão.')
      break
    // </lab>
    // </server>
    default: {
      const match = /^(load|message|remove)(\d+)$/.exec(action)
      if (!match) return
      const name = visibleSaves[Number(match[2])]
      if (!name) return namedPanel()
      if (match[1] === 'remove') {
        if (await ask('Excluir ' + name + '?')) localStorage.removeItem(NAMED_KEY + name)
        namedPanel()
      } else if (
        await ask(
          (match[1] === 'message'
            ? 'Substituir só a mensagem e os anexos por '
            : 'Substituir mensagem, anexos e planilha por ') +
            name +
            '?',
        )
      ) {
        const state = JSON.parse(localStorage.getItem(NAMED_KEY + name))
        if (
          !validSave(state) ||
          state.version !== 1 ||
          !Array.isArray(state.headers) ||
          !WhatSendCsv.validateHeaders(state.headers).ok ||
          !Array.isArray(state.records) ||
          typeof state.template !== 'string'
        )
          throw Error('Edição salva inválida.')
        if (match[1] === 'message') {
          setModel(state.template)
          resetSource()
          renderAdvisories()
        } else {
          await applySnapshot(state)
          // <server>
          restoreAudience(state.filter)
          // </server>
          contactIndex = 0
          renderPreview()
          originLabel = state.originLabel || 'Local'
        }
        dismissWelcome()
        setText('templateActiveName', name)
        saveState()
        go('write')
      }
    }
  }
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button')
  if (!btn || btn.disabled) return
  const act = btn.dataset.act
  if (btn.dataset.page) {
    if (!permission(btn.dataset.page).enabled) return
    navigate(btn.dataset.page)
    return
  }
  if (act)
    handle(act, btn, Number(btn.dataset.index))
      .then(() => {
        // <server>
        // <lab>
        if (act === 'applySettings' && $('#scope')) return
        if (
          ['applySettings', 'saveSession', 'removeSession', 'auth', 'activate'].includes(act) &&
          !state.offline
        )
          return saveSimulator()
        // </lab>
        // </server>
      })
      .catch((error) => {
        btn.disabled = false
        if (error.name === 'QuotaExceededError') {
          closePanel()
          storageProblem('Sem espaço para salvar esta edição.')
          return
        }
        notify('Não foi possível concluir. ' + error.message)
      })
})
$('#saveTemplateLocalButton').dataset.act = 'save'
$('#openLocalSavesButton').dataset.act = 'openLocal'
function intercept(id, fn) {
  byId(id).addEventListener(
    'click',
    (event) => {
      event.stopImmediatePropagation()
      fn()
    },
    true,
  )
}
intercept('insertVariableExpressionButton', customize)
intercept('savePackageButton', exportPanel)
function listFields() {
  dialog(
    'Personalizar a mensagem',
    '<p>Escolha a coluna que será substituída pelos dados de cada pessoa.</p><div class="stack">' +
      headers
        .map((h, i) => option('column', h, currentContact()[h] || 'Exemplo indisponível', i))
        .join('') +
      '</div>',
  )
}
intercept('insertEmojiButton', () => {
  dialog('Escolher emoji', '')
  $('.dialogbody').append(emojiMenu)
  emojiMenu.classList.add('open')
  dialogCleanup = () => {
    emojiMenu.classList.remove('open')
    $('#insertEmojiButton').after(emojiMenu)
  }
})
emojiMenu.addEventListener('click', () => {
  closePanel()
  templateText.focus()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    hideGuiTooltip()
    if (!panel.open) $('.big .cardhead [data-act=expand],.big .cardhead [data-act=zoom]')?.click()
  }
  if (
    !permission('save').enabled ||
    panel.open ||
    $('#confirmAction').open ||
    !(e.ctrlKey || e.metaKey) ||
    e.isComposing
  )
    return
  const key = e.key.toLowerCase()
  if (key === 's') {
    e.preventDefault()
    savePanel()
  }
  if (e.target === templateText && ['b', 'i'].includes(key)) {
    e.preventDefault()
    const tag = key === 'b' ? '*' : '_'
    replaceSelection(tag, tag)
  }
})
for (const [id, kind] of Object.entries({
  insertIfFunctionButton: 'condition',
  insertIfElseButton: 'ifelse',
  insertMathButton: 'math',
  insertLogicButton: 'logic',
}))
  intercept(id, () => formulaPanel(kind))
project()
prepareGrid()
if (fixedOffline) $('.mode').disabled = true
$('[data-act=theme]').innerHTML = document.documentElement.classList.contains('dark')
  ? '@Sun@'
  : '@Moon@'
