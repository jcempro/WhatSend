module.exports = async function fluxos({
  p,
  fs,
  assert,
  browser,
  path,
  pathToFileURL,
  url,
  act,
  clicked,
  txt,
  set,
  dismiss,
  sleep,
  shot,
  dl,
  session,
  root,
}) {
  for (const theme of ['light', 'dark']) {
    if (
      (await p.evaluate(() => document.documentElement.classList.contains('dark'))) !==
      (theme === 'dark')
    )
      await act('theme')
    for (const [width, height] of [
      [320, 640],
      [390, 844],
      [844, 390],
      [768, 1024],
      [1024, 768],
      [1280, 720],
      [1440, 1000],
      [3840, 2160],
    ]) {
      await p.setViewport({ width, height, hasTouch: width < 900 })
      await p.evaluate(() => document.activeElement.blur())
      await sleep(110)
      const metrics = await p.evaluate(() => [
        document.documentElement.scrollWidth - innerWidth,
        ...['#templatePreview', '.wa-input'].map((s) => {
          const e = document.querySelector(s)
          return e.scrollHeight - e.clientHeight
        }),
      ])
      if (metrics.some((x) => x > 0)) console.log(theme, width, metrics)
      assert.equal(metrics[0], 0)
      if ([390, 768, 1440].includes(width)) {
        await sleep(180)
        await shot('v4' + theme + width)
      }
      await p.evaluate(() => document.querySelector('nav [data-page=people]').click())
      await sleep(75)
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        0,
        'contatos ' + width,
      )
      if (width === 768 && theme === 'light') await shot('contatos3')
      await p.evaluate(() => document.querySelector('nav [data-page=write]').click())
    }
  }
  await p.setViewport({ width: 1360, height: 960 })
  await sleep(260)

  const consent = async () => {
    for (const s of ['#resume', '#editorial', '#consent']) if (await p.$(s)) await clicked(s)
  }
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  const gridTest = async () => {
    await clicked('nav [data-page=people]')
    await sleep(250)
    await act('manageColumns')
    await act('columnsAdd')
    await set('#newColumn', 'cidade, cidade')
    await act('commitColumns')
    assert.ok((await txt('#columnProblem')).length)
    assert.equal(await p.$eval('#newColumn', (e) => e.value), 'cidade, cidade')
    await set('#newColumn', 'cidade, total')
    await act('commitColumns')
    const fields = () =>
      p.$$eval('.tabulator-col[tabulator-field]', (els) =>
        els.map((e) => e.getAttribute('tabulator-field')),
      )
    assert.ok((await fields()).includes('total'))
    await act('manageColumns')
    await act('columnsRename')
    await sleep(200)
    await clicked('#targetColumn')
    await sleep(280)
    await shot('seletor')
    await p.keyboard.press('End')
    await p.keyboard.press('Enter')
    await sleep(350)
    assert.equal(await p.$eval('#targetColumn', (e) => e.value), '6')
    await set('#newColumn', 'somatorio')
    await act('commitColumns')
    assert.ok((await fields()).includes('somatorio'))
    await act('manageColumns')
    await act('columnsRemove')
    await clicked('.columnList [value="5"]')
    await clicked('.columnList [value="6"]')
    await act('commitColumns')
    await sleep(300)
    await shot('confirmacao')
    await dismiss()
    await sleep(450)
    assert.ok((await fields()).includes('cidade'))
    await act('commitColumns')
    await clicked('#accept')
    assert.ok(!(await fields()).includes('cidade'))
    assert.ok(!(await fields()).includes('somatorio'))
    await clicked('.tabulator-row:nth-child(1) input[type=checkbox]')
    await clicked('.tabulator-row:nth-child(2) input[type=checkbox]')
    assert.match(await txt('#selectedRows'), /2 de 8/)
    await clicked('#deleteRows')
    await clicked('#accept')
    assert.match(await txt('#selectedRows'), /0 de 6/)
    await act('undoGrid')
    assert.match(await txt('#selectedRows'), /0 de 8/)
    await act('selectVisible')
    await act('batch')
    await set('#fillValue', 'Evento')
    await act('fill')
    await clicked('#accept')
    await act('undoGrid')
    await act('selectVisible')
    assert.match(await txt('#selectedRows'), /8 de 8/)
    await act('deselect')
    await set('#filter', 'cidade!="Recife"')
    await sleep(220)
    assert.match(await txt('#filtered'), /coluna .*cidade/)
    await set('#filter', '')
    await clicked('#next')
    console.log('Grade em lote OK')
  }
  await gridTest()
  await act('express');await act('condition')
  await sleep(300)
  await shot('condicao3')
  assert.match(await txt('#calculated'), /Embarque no cais.*Confira o ponto de encontro/s)
  await set('#ifValue', 'Ubatuba')
  assert.match(await txt('#calculated'), /Ana Santos/)
  await clicked('#advancedFormula summary')
  for (const [formula, pattern] of [
    ['${5/0}', /divisor é zero/],
    ['${$.naoexiste(4)}', /desconhecida/],
    ['${$.media(valor1,valor2)}', /coluna valor1/],
  ]) {
    await set('#formula', formula)
    assert.match(await txt('#calculated'), pattern)
    assert.ok(await p.$eval('[data-act=useFormula]', (b) => b.disabled))
  }
  await dismiss()
  await act('math')
  await p.select('#operation', '/')
  await set('.operand:nth-child(2) input', '0')
  assert.match(await txt('#calculated'), /divisor é zero/)
  await dismiss()
  console.log('Assistente OK')

  await act('help')
  await sleep(230)
  assert.ok(!(await txt('.dialogbody')).includes('undefined'))
  await dismiss()
  await act('save')
  await set('#saveName', 'Teste local')
  await act('named')
  await clicked('nav [data-act=library]')
  console.log('Biblioteca', await txt('#dialogTitle'))
  await clicked('dialog [data-act=openLocal]')
  await act('load0')
  await clicked('#accept')
  await sleep(340)
  await act('newtab')
  await act('duplicate')
  await sleep(250)
  assert.equal(await p.evaluate(() => document.querySelectorAll('.wa-tab').length), 2)
  await act('tab')
  assert.equal(
    await p.$eval('#templateEditorInput', (el) => el.selectionStart === el.selectionEnd),
    true,
  )
  await act('drop')
  await clicked('#accept')
  await sleep(230)
  await act('forward')
  assert.match(await txt('#templatePreview'), /Lucas Alves/)
  await act('prev')
  await act('review')
  console.log('Revisão', await txt('#dialogTitle'))
  assert.equal(await p.$('#recipientPage details'), null)
  await clicked('#recipients>summary')
  assert.equal(await p.$('#recipientPage code'), null)
  await clicked('#recipientPage summary')
  assert.ok(await p.$('#recipientPage code'))
  await clicked('#whole')
  await consent()
  await act('start')
  await sleep(400)
  await act('stop')
  await sleep(870)
  console.log('Interrupção', await p.title())
  assert.match(await p.title(), /Interrompido/)
  await clicked('nav [data-page=people]')
  await sleep(280)
  await act('filter')
  await p.select('#column', 'destino')
  await set('#value', 'Paraty')
  await sleep(230)
  console.log('Filtro', await txt('#matches'))
  await act('applyFilter')
  await clicked('#next')
  await sleep(300)
  await act('mode')
  await act('offline')
  await act('mode')
  await act('server')
  assert.match(await txt('#audience'), /3 de 8/)
  const calls = await p.evaluate(async () => {
    let n = 0
    const expr = window.WhatSendExpression,
      old = expr.evaluateFilterExpression
    expr.evaluateFilterExpression = (...args) => {
      n++
      return old(...args)
    }
    const box = document.querySelector('#templateEditorInput'),
      copy = box.value
    for (const c of 'uma frase') {
      box.value += c
      box.dispatchEvent(new Event('input', { bubbles: true }))
    }
    box.value = copy
    box.dispatchEvent(new Event('input', { bubbles: true }))
    expr.evaluateFilterExpression = old
    return n
  })
  assert.equal(calls, 0)
  console.log('Reavaliações ao digitar', calls)
  await act('forward')
  assert.match(await txt('#name'), /Caio/)
  await sleep(550)
  await p.reload()
  await sleep(950)
  assert.match(await txt('#scopeLabel'), /3 de 8/)
  await act('config')
  await sleep(300)
  await shot('config3')
  await p.select('#fault', 'pre')
  await act('applySettings')
  await act('review')
  await consent()
  await act('start')
  await sleep(900)
  assert.match(await p.title(), /Erro/)
  await clicked('nav [data-page=write]')
  await sleep(280)
  await act('review')
  await consent()
  await act('start')
  await p.waitForFunction(() => document.title.startsWith('100% Concluído'), { timeout: 6000 })
  console.log('Conclusão', await txt('#stats'))
  assert.match(await txt('#stats'), /3 sequências/)
  await clicked('nav [data-page=write]')
  await sleep(280)
  await act('session')
  await act('create')
  await set('#newName', 'Viagens')
  await act('saveSession')
  await clicked('[data-act=activate][data-index="2"]')
  await act('auth')
  assert.match(await txt('#sessionName'), /Viagens/)
  await act('save')
  await act('export')
  await clicked('[value=all]')
  await act('confirmExport')
  await sleep(600)
  console.log('Pacote', fs.readdirSync(dl), await txt('#templateMediaStatus'))
  const pkg = path.join(dl, 'modelo-whatsend.whatsend.json')
  assert.ok(fs.existsSync(pkg))
  if(await p.$eval('.wa-toolbar-expressions',el=>el.hidden))await act('express')
  await act('formulas')
  await p.select('#functionName', 'media')
  assert.match(await txt('#calculated'), /15/)
  await dismiss()
  await clicked('#insertSenderButton')
  await set('#person', 'maria')
  assert.match(await txt('#templatePreview'), /Maria/)
  await act('mode')
  await act('offline')
  await sleep(330)
  assert.match(await txt('#templatePreview'), /Sicrano/)
  assert.equal(await p.$eval('#sender', (el) => el.hidden), true)
  await (await p.$('#packageFile')).uploadFile(pkg)
  await clicked('#accept')
  await sleep(550)
  assert.match(await txt('#templateMediaStatus'), /íntegro|verificado/)
  assert.equal(await p.$eval('#openCsvButton', (b) => b.disabled), true)
  await act('mode')
  await act('server')
  assert.equal(await p.$eval('#person', (el) => el.value), 'maria')
  assert.match(await txt('#audience'), /3 de 8/)

  console.log('Verificando pacote sem contatos')
  const noContacts = path.join(dl, 'sem-lista')
  fs.mkdirSync(noContacts)
  await session.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: noContacts })
  await act('save')
  await act('export')
  await act('confirmExport')
  await sleep(490)
  const savedModel = JSON.parse(
    fs.readFileSync(path.join(noContacts, 'modelo-whatsend.whatsend.json'), 'utf8'),
  )
  assert.equal(Object.hasOwn(savedModel, 'csv'), false)
  assert.equal(Object.hasOwn(savedModel.integrity, 'csv'), false)
  await session.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dl })
  await act('newEdition')
  await clicked('#panel [data-act=empty]')
  await clicked('#accept')
  await sleep(200)
  assert.equal(await p.$eval('#templateEditorInput', (e) => e.value), '')
  assert.match(await txt('#audience'), /0 contatos/)
  await set('#templateEditorInput', 'Teste de edição vazia.')
  await act('review')
  assert.equal(await p.$('#consent'), null)
  await dismiss()
  await act('newEdition')
  await clicked('#panel [data-act=example]')
  await clicked('#accept')
  await sleep(300)
  await act('download')
  await sleep(600)
  const offlinePage = fs.readdirSync(dl).find((s) => s.endsWith('.html'))
  assert.ok(offlinePage)
  const source = fs.readFileSync(path.join(dl, offlinePage), 'utf8')
  assert.equal(source, fs.readFileSync(path.join(root, 'offline.html'), 'utf8'))
  assert.doesNotMatch(
    source,
    /function (simulate|runRecipientScheduler|review|restoreSimulator|showSessions|switchMode)\(/,
  )
  await p.goto(pathToFileURL(path.join(dl, offlinePage)).href)
  await sleep(700)
  console.log('Offline', await txt('h1'), await txt('#audience'))
  assert.equal(await txt('h1'), 'Editor offline')
  assert.equal(await p.$('.online'), null)

  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  await p.waitForSelector('.wa-bubble', { timeout: 3000 })
  await act('express');await p.tap('[data-act=condition]')
  await sleep(320)
  await shot('v4condicao390')
  assert.equal(
    await p.evaluate(
      () =>
        document.querySelector('.dialogbody').scrollWidth -
        document.querySelector('.dialogbody').clientWidth,
    ),
    0,
  )
  await dismiss()
  await sleep(250)
  await p.tap('[data-act=mobilePreview]')
  await sleep(700)
  await shot('mobile-previa')
  assert.ok(await p.$eval('#chat', (el) => el.getBoundingClientRect().top < 300))
  await p.tap('nav [data-page=people]')
  await sleep(300)
  await p.$eval('.tabulator-row input[type=checkbox]', (el) =>
    el.scrollIntoView({ block: 'center', behavior: 'instant' }),
  )
  await sleep(300)
  await p.tap('.tabulator-row input[type=checkbox]')
  await sleep(450)
  await shot('v4toque')
  assert.match(await txt('#selectedRows'), /1 de 8/)
  await p.tap('[data-act=deselect]')
  await sleep(150)
  await p.tap('#addRow')
  await sleep(320)
  console.log('Grade', await p.evaluate(() => document.activeElement.outerHTML.slice(0, 175)))
  await p.keyboard.type('Luiza')
  await p.keyboard.press('Tab')
  await p.keyboard.type('11900001111')
  await p.keyboard.press('Tab')
  await p.keyboard.type('Santos')
  await p.keyboard.press('Tab')
  await p.keyboard.type('20/07')
  await p.keyboard.press('Tab')
  await p.keyboard.type('12:30')
  await p.keyboard.press('Tab')
  await sleep(200)
  assert.equal(
    await p.evaluate(() =>
      document.activeElement.closest('.tabulator-cell')?.getAttribute('tabulator-field'),
    ),
    'nome',
  )
  console.log(
    'Após Tab',
    await p.evaluate(() => [
      document.querySelector('#csvStatus').textContent,
      document.activeElement.closest('.tabulator-cell')?.getAttribute('tabulator-field'),
    ]),
  )
  await p.tap('nav [data-page=write]')
  await sleep(350)
  await p.tap('#insertEmojiButton')
  await sleep(300)
  await p.tap('#emojiMenu button')
  await sleep(200)
  assert.ok(await p.$eval('#templateEditorInput', (e) => e.value.includes('⚠')))
  await set(
    '#templateEditorInput',
    'Bom dia, teste\n\nOlá, Julia!\n\n' + String.fromCharCode(36) + '{naoexiste}',
  )
  assert.match(await txt('#templatePreview'), /naoexiste/)
  assert.match(await txt('#templateAdvisories'), /Saudação/)
  await p.tap('[data-act=expand]')
  await p.keyboard.press('Escape')
  assert.equal(await p.$('.big'), null)
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await set('#templateEditorInput', 'Uma linha muito longa para conferir a edição. '.repeat(50))
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
  await set(
    '#templateEditorInput',
    'Olá, ' + String.fromCharCode(36) + '{nome}! ' + String.fromCharCode(36) + '{5/3}',
  )
  assert.match(await txt('#templatePreview'), /1,67/)
  await p.tap('#insertVariableExpressionButton')
  await sleep(300)
  await p.tap('[data-act=fields]')
  await sleep(200)
  await p.tap('[data-act=column]')
  await sleep(200)
  assert.match(await p.$eval('#templateEditorInput', (e) => e.value), /nome/)
  console.log('Edição móvel e recuperação concluídas')

  await p.setViewport({ width: 1280, height: 890 })
  await p.goto(url + 'executor#offline')
  await sleep(650)
  assert.equal(await txt('h1'), 'Nova campanha')
  assert.equal(await p.$('[data-act=mode]'), null)
  const badCsv = path.join(dl, 'aliases.csv')
  fs.writeFileSync(badCsv, 'nome;telefone;fone\nAna;11900000000;11900000000')
  await clicked('nav [data-page=people]')
  await (await p.$('#openCsv')).uploadFile(badCsv)
  await clicked('#accept')
  assert.match(await txt('#fileError'), /telefone e fone/)
  assert.match(await txt('#selectedRows'), /0 de 8/)
  const badPackage = path.join(dl, 'erro.whatsend.json')
  fs.writeFileSync(badPackage, '{}')
  await (await p.$('#packageFile')).uploadFile(badPackage)
  await sleep(400)
  if (await p.$eval('#confirmAction', (e) => e.open)) await clicked('#accept')
  assert.match(await txt('#fileError'), /integridade/)
  await set('#filter', 'destino=Paraty')
  await sleep(310)
  await clicked('#next')
  const original = await p.$eval('#templateEditorInput', (e) => e.value)
  await set('#templateEditorInput', 'Seu saldo é ${5/0}. Obrigado.')
  assert.match(await txt('#diagnosis'), /divisor é zero/)
  await act('review')
  assert.equal(await p.$('#consent'), null)
  assert.match(await txt('.dialogbody'), /Marina.*linha 1/s)
  await dismiss()
  await set('#templateEditorInput', 'Começo\n$pause$\nFim')
  await act('review')
  assert.equal(await p.$('#consent'), null)
  await dismiss()
  await set('#templateEditorInput', original)
  for (const fault of ['disconnect', 'partial']) {
    await act('config')
    await p.select('#fault', fault)
    await p.$eval('#force', (el) => (el.checked = true))
    await act('applySettings')
    await act('review')
    await consent()
    await act('start')
    if (fault === 'disconnect') {
      await p.waitForSelector('[data-act=reconcile]', { timeout: 4000 })
      assert.ok(await p.$eval('[data-act=stop]', (e) => !e.disabled))
      await act('stop')
      await sleep(1200)
    } else {
      await p.waitForFunction(() => document.title.startsWith('100% Encerrado com pendências'), { timeout: 10000 })
      assert.match(await txt('#activity'), /Itens confirmados · 1 de 2/)
    }
    await clicked('nav [data-page=write]')
  }
  await act('review')
  assert.ok(await p.$('#resume'))
  await consent()
  await act('start')
  await p.reload()
  await sleep(800)
  await p.waitForFunction(
    () =>
      document.title.startsWith('100% Concluído') ||
      document.querySelector('#state')?.textContent.includes('Concluído'),
    { timeout: 10000 },
  )
  await clicked('nav [data-page=activity]')
  assert.match(await txt('#events'), /Retomando no item 2/)
  await clicked('nav [data-page=write]')
  await set('#templateEditorInput', 'Teste de recuperação')
  await sleep(600)
  assert.match(await txt('#templateSaveState'), /Salvo neste navegador/)
  await p.reload()
  await sleep(650)
  assert.equal(await p.$eval('#templateEditorInput', (e) => e.value), 'Teste de recuperação')
  await p.evaluate(() => {
    IDBDatabase.prototype.transaction = () => {
      throw new DOMException('Quota', 'QuotaExceededError')
    }
  })
  await set('#templateEditorInput', 'Falha de gravação')
  await sleep(600)
  assert.match(await txt('#templateSaveState'), /sem salvar/)
  assert.match(await txt('#storageError'), /Baixar pacote/)
  console.log('Falha parcial, conexão, importação e armazenamento OK')
}
