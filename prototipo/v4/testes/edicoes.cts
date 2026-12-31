module.exports = async function edicoes({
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
  // Fluxos que não devem depender de uma campanha ativa nem de dados reais.
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  const filterTest = async (s) => {
    await set('#filter', s)
    await sleep(300)
  }
  await filterTest('fone=11900001001')
  assert.match(await txt('#filtered'), /1 de 8/)
  await filterTest('destino=Paraty')
  await act('save')
  await set('#saveName', 'Paraty')
  await act('named')
  await filterTest('')
  await clicked('nav [data-act=library]')
  await clicked('dialog [data-act=openLocal]')
  await act('load0')
  await clicked('#accept')
  await sleep(350)
  assert.match(await txt('#scopeLabel'), /3 de 8/)
  await act('compare')
  assert.equal(await p.$$eval('.compare-grid article', (a) => a.length), 3)
  await clicked('dialog [data-act=showPreview]')
  await sleep(250)
  await filterTest('')
  await sleep(450)
  const other = await browser.newPage()
  await other.goto(url)
  await other.waitForSelector('.wa-bubble')
  await sleep(800)
  await filterTest('destino=Ubatuba')
  await sleep(550)
  await other.$eval('#templateEditorInput', (el) => {
    el.value = 'Outro texto'
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await other.waitForSelector('#storageError:not([hidden])', { timeout: 3500 })
  assert.match(await other.$eval('#storageError', (el) => el.textContent), /Outra aba/)
  await other.close()
  await p.reload()
  await sleep(800)
  assert.match(await txt('#scopeLabel'), /1 de 8/)
  assert.notEqual(await p.$eval('#templateEditorInput', (el) => el.value), 'Outro texto')
  console.log('Escopo salvo, telefone, comparação e colisão de rascunho OK')
  await p.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.endsWith('.named.Paraty'))
    const sample = JSON.parse(localStorage.getItem(key))
    delete sample.filter
    localStorage.setItem(key, JSON.stringify(sample))
    localStorage.setItem(key.replace('Paraty', 'Z danificado'), '{')
  })
  await clicked('nav [data-act=library]')
  await clicked('dialog [data-act=openLocal]')
  assert.match(await txt('.dialogbody'), /Edição antiga/)
  assert.match(await txt('.dialogbody'), /ilegível/)
  await act('load0')
  await clicked('#accept')
  await sleep(400)
  assert.match(await txt('#scopeLabel'), /1 de 8/)
  await p.goto(pathToFileURL(path.join(root, 'offline.html')).href)
  await sleep(600)
  await set('#templateEditorInput', 'Olá, ${fone}')
  assert.equal(await txt('#diagnosis'), '')
  await set('#templateEditorInput', 'Seu saldo é ${$.if(destino="Ubatuba",5/0,1)}')
  await act('inspect')
  await p.waitForSelector('#checkResult [data-act=finding]', { timeout: 3000 })
  assert.match(await txt('#checkResult'), /Ana Santos/)
  await clicked('#checkResult [data-act=finding]')
  assert.match(await txt('#name'), /Ana Santos/)
  await set('#templateEditorInput', 'Começo\n$pause$\nFim')
  await clicked('#next')
  await sleep(250)
  assert.match(await txt('#beforeDownload'), /Ceder a vez/)
  assert.match(await txt('#beforeDownload'), /sem testar os contatos/)
  await act('mediaList')
  assert.match(await txt('#mediaItems'), /Sem referência direta/)
  await act('dropMedia')
  await clicked('#accept')
  await sleep(250)
  assert.match(await txt('.dialogbody'), /0 anexo/)
  await dismiss()
  const data = path.join(dl, 'duplicados.csv')
  fs.writeFileSync(data, 'nome;fone\nExemplo A;11900001001\nExemplo B;5511900001001')
  await clicked('nav [data-page=people]')
  await (await p.$('#openCsv')).uploadFile(data)
  await clicked('#accept')
  await act('inspectRows')
  assert.match(await txt('#checkResult'), /também aparece/)
  await clicked('#checkResult [data-act=finding]')
  await sleep(450)
  assert.equal(
    await p.evaluate(() =>
      document.activeElement.closest('.tabulator-cell')?.getAttribute('tabulator-field'),
    ),
    'fone',
  )
  console.log('Conferência fora da amostra, pausa, duplicidade e foco na célula OK')

  await p.keyboard.press('Escape')
  await clicked('nav [data-page=write]')
  const pkg = require('../../../src/whatsend-package')
  const templateContent = 'Olá, ${nome}!\r\nReserva para ${cidade}.'
  const csvContent = 'nome;Fone;cidade\r\nAna;11900001122;Itu\r\n'
  const origin = await pkg.createPackageFromContents({ templateContent, csvContent })
  origin.extra = { teste: 'Manter a extensão original' }
  const source = path.join(dl, 'legado.whatsend.json')
  fs.writeFileSync(source, pkg.stringifyPackage(origin))
  await (await p.$('#packageFile')).uploadFile(source)
  await clicked('#accept')
  await sleep(550)
  assert.match(await txt('#templatePreview'), /Itu/)
  await clicked('#next')
  await clicked('[name=content][value=all]')
  await act('confirmExport')
  await sleep(600)
  const downloaded = path.join(dl, 'modelo-whatsend.whatsend.json')
  const fromOffline = await pkg.parsePackage(fs.readFileSync(downloaded, 'utf8'))
  assert.equal(fromOffline.templateContent, templateContent)
  assert.equal(fromOffline.csvContent, csvContent)
  assert.deepEqual(fromOffline.document.extra, origin.extra)
  await p.goto(url + 'executor')
  await sleep(600)
  await (await p.$('#packageFile')).uploadFile(downloaded)
  await clicked('#accept')
  await sleep(450)
  assert.match(await txt('#templatePreview'), /Itu/)
  const markdown = path.join(dl, 'legado.md')
  fs.writeFileSync(markdown, 'Reserva de ${nome} para ${cidade}.')
  await (await p.$('#templateFile')).uploadFile(markdown)
  await clicked('#accept')
  await sleep(400)
  assert.match(await txt('#templatePreview'), /Reserva de Ana para Itu/)
  console.log('Node → HTML avulso → executor, pacote v1, Fone, CRLF, extensão e Markdown OK')
}
