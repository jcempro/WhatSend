// Uma transação publica apenas as partes alteradas. Uma falha mantém o rascunho anterior.
let draftRevision = 0,
  conflict = false,
  replaceRevision
let dbTask,
  saveTimer,
  lastParts = {},
  saving = false,
  pendingSave = false,
  paused = false
function database() {
  if (!dbTask)
    dbTask = new Promise((resolve, reject) => {
      const request = indexedDB.open(STORAGE_KEY, 1)
      request.onupgradeneeded = () => request.result.createObjectStore('draft')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  return dbTask
}
function saved(label, icon = '@HardDrive@') {
  $('#templateSaveState').innerHTML = icon + ' ' + esc(label)
}
function draftConflict(revision) {
  paused = conflict = true
  replaceRevision = revision
  storageProblem(
    'Outra aba mudou o rascunho. Gravação suspensa. Recarregue para usar o outro rascunho ou escolha Usar esta aba para substituí-lo.',
  )
}
function storageProblem(reason) {
  saved('Alterações sem salvar', '@TriangleAlert@')
  $('#storageError').innerHTML =
    '<wa-callout variant="danger"><strong>' +
    esc(reason) +
    '</strong><p>Baixe um pacote antes de fechar esta aba.</p><div class="line">' +
    button('export', 'Baixar pacote') +
    button('openLocal', 'Gerenciar edições', 'secondary') +
    button('retrySave', conflict ? 'Usar esta aba como rascunho' : 'Tentar salvar', 'secondary') +
    '</div></wa-callout>'
  visual('storageError', true)
}
function saveState() {
  if (!restored || paused) return
  pendingSave = true
  clearTimeout(saveTimer)
  saved('Salvando…', '@LoaderCircle@')
  saveTimer = setTimeout(flushSave, 350)
}
async function flushSave() {
  if (!pendingSave || saving || paused) return
  saving = true
  pendingSave = false
  try {
    const parts = {
      text: templateText.value,
      footer: embeddedFooter,
      grid: baseVersion,
      package: preservedPackage,
      csv: importedGridContent,
      meta: JSON.stringify({
        originLabel,
        // <server>
        filter: state.context.filter,
        // </server>
        packageCsvName,
        selectedCsvName,
        title: $('#templateActiveName').textContent,
      }),
    }
    if (Object.keys(lastParts).length && Object.entries(parts).every(([k, v]) => lastParts[k] === v)) {
      saved('Salvo neste navegador')
      return
    }
    if (!(await writeDraft(parts))) return
    if (!pendingSave && !paused) {
      saved('Salvo neste navegador')
      visual('storageError', false)
    }
  } catch {
    dbTask = null
    storageProblem(
      'As últimas alterações ainda não foram salvas neste navegador. Confira o espaço e as permissões.',
    )
  } finally {
    saving = false
    if (pendingSave && !paused) saveState()
  }
}
// A leitura da revisão e a gravação das partes pertencem à mesma transação.
async function writeDraft(parts) {
  const db = await database()
  const tx = db.transaction('draft', 'readwrite'),
    store = tx.objectStore('draft')
  const read = store.get('revision')
  let collision = false,
    written = false
  const version = parts?.grid ?? baseVersion
  read.onsuccess = () => {
    const current = read.result ?? 0
    if (current !== draftRevision) {
      collision = true
      return
    }
    if (parts === null) store.clear()
    else {
      if (version !== baseVersion) {
        pendingSave = true
        return
      }
      for (const [key, value] of Object.entries(parts)) {
        if (!Object.hasOwn(lastParts, key) || lastParts[key] !== value)
          store.put(key === 'grid' ? gridMeta() : value, key)
      }
    }
    store.put(current + 1, 'revision')
    written = true
  }
  await transactionDone(tx)
  if (collision) {
    draftConflict(read.result ?? 0)
    return false
  }
  if (!written) return false
  draftRevision++
  lastParts = parts ?? {}
  conflict = false
  return true
}
function transactionDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = resolve
    tx.onabort = tx.onerror = () => reject(tx.error)
  })
}
window.addEventListener('pagehide', flushSave)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flushSave()
})
async function restoreState() {
  try {
    const db = await database(),
      tx = db.transaction('draft'),
      store = tx.objectStore('draft')
    const keys = ['text', 'footer', 'grid', 'meta', 'package', 'csv', 'revision'].map((k) =>
      store.get(k),
    )
    await transactionDone(tx)
    const [text, footer, grid, meta, pkg, csv, revision] = keys.map((q) => q.result)
    draftRevision = revision ?? 0
    if (grid) {
      const metaData = JSON.parse(meta)
      originLabel = metaData.originLabel || 'Rascunho'
      firstVisit = false
      // <server>
      $('#filter').value = metaData.filter || ''
      dispatch('context', { filter: $('#filter').value })
      // </server>
      await applySnapshot({
        version: 1,
        ...grid,
        ...JSON.parse(meta),
        template: text + (footer ? '\n\n' + footer : ''),
        preservedPackage: pkg,
        importedGridContent: csv,
      })
      lastParts = { text, footer, grid: baseVersion, meta, package: pkg, csv }
      return
    }
  } catch {
    paused = true
    storageProblem(
      'Não foi possível recuperar o rascunho. A gravação automática foi pausada para preservar a cópia anterior.',
    )
  }
  // <lab>
  await example()
  // </lab>
  // <real>
  originLabel = 'Local'
  await applySnapshot({version: 1, title: 'Sem nome', template: '', headers: ['nome','telefone'], records: [], starterRow: false})
  // </real>
}
