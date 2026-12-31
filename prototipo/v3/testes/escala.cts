module.exports = async function escala({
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
  if (process.argv.includes('--escala')) {
    await p.goto(url + 'executor')
    await sleep(700)
    await clicked('nav [data-page=people]')
    for (const n of [100, 1000, 5000]) {
      const file = path.join(dl, 'escala' + n + '.csv')
      fs.writeFileSync(
        file,
        'nome;telefone;destino;data;hora\n' +
          Array.from(
            { length: n },
            (_, i) =>
              'Teste ' +
              i +
              ';' +
              (11911110000 + i) +
              ';' +
              (i % 3 ? 'Recife' : 'Paraty') +
              ';12/08;17:00',
          ).join('\n'),
      )
      await (await p.$('#openCsv')).uploadFile(file)
      await clicked('#accept')
      await p.waitForFunction(
        (n) => document.querySelector('#selectedRows').textContent.includes(' de ' + n + ' linhas'),
        { timeout: 16000 },
        n,
      )
      await sleep(450)
      console.log(
        n,
        await p.evaluate(async (n) => {
          const el = (s) => document.querySelector(s),
            run = (f) => {
              const start = performance.now()
              f()
              return Math.round((performance.now() - start) * 10) / 10
            }
          const edit = (s, value) => {
            el(s).value = value
            el(s).dispatchEvent(new Event('input', { bubbles: true }))
          }
          const paint = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
          const filters = [],
            visible = []
          for (let i = 0; i < 6; i++) {
            const t = performance.now()
            filters.push(run(() => edit('#filter', 'destino=' + (i % 2 ? 'Paraty' : 'Recife'))))
            while (el('#filtered').textContent.includes('Calculando')) await paint()
            await paint()
            visible.push(Math.round(performance.now() - t))
          }
          if (!el('#filtered').textContent.startsWith(Math.ceil(n / 3) + ' de '))
            throw Error('Público divergente.')
          el('#next').click()
          const msg = el('#templateEditorInput').value
          const typing = Array.from({ length: 6 }, (_, i) =>
            run(() => edit('#templateEditorInput', msg + i)),
          )
          const t = performance.now()
          el('#next').click()
          while (!el('#consent') && performance.now() - t < 30000) await paint()
          if (!el('#consent')) throw Error(el('.dialogbody').textContent)
          const review = Math.round(performance.now() - t)
          el('#panel [data-act=close]').click()
          el('nav [data-page=people]').click()
          const mid = (a) => a.slice(1).sort((a, b) => a - b)[2]
          return {
            filtro: mid(filters),
            pintura: mid(visible),
            texto: mid(typing),
            revisao: review,
            heapMB: Math.round(performance.memory.usedJSHeapSize / 1048576),
          }
        }, n),
      )
    }
  }
}
