// FT-044 · Exercita o arquivo final com dados fictícios e perfil de teste segregado.
const puppeteer = require('puppeteer')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const app = require('./servidor.cjs').listen(
  0,
  path.resolve(__dirname, '../.local/teste4-' + Date.now()),
)
;(async () => {
  await require('node:events').once(app, 'listening')
  const url = 'http://127.0.0.1:' + app.address().port + '/'
  const browser = await puppeteer.launch({
    executablePath:
      process.env.PUPPETEER_EXECUTABLE_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    userDataDir: path.resolve(__dirname, '../.local/perfil-v4-' + Date.now()),
    args: ['--disable-background-networking', '--disable-extensions'],
  })
  try {
    const p = await browser.newPage()
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('pageerror', (e) => console.log(e.stack))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 170))
    })
    p.on('request', (r) => {
      if (!r.url().startsWith(url) && !/^(file|data|blob):/.test(r.url()))
        errors.push('Externo ' + r.url().slice(0, 120))
    })
    await p.setViewport({ width: 1440, height: 960 })
    await p.goto(url)
    console.log(
      'Carregou',
      await p.evaluate(() => performance.getEntriesByType('navigation')[0].loadEventEnd),
    )
    await new Promise((r) => setTimeout(r, 700))
    const fs = require('node:fs'),
      assert = require('node:assert/strict')
    const dir = path.resolve(__dirname, '../.local')
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    const clicked = async (s) => {
      await p.waitForSelector(s, { visible: true, timeout: 2000 })
      await p.evaluate(() =>
        Promise.all(
          document
            .getAnimations()
            .filter((a) => a.effect.getTiming().iterations !== Infinity)
            .map((a) => a.finished.catch(() => {})),
        ),
      )
      await p.click(s)
      await sleep(s === '#accept' ? 420 : 90)
    }
    const act = (s) => clicked('[data-act="' + s + '"]')
    const txt = (s) => p.$eval(s, (e) => e.textContent)
    const set = async (s, v) =>
      p.$eval(
        s,
        (el, val) => {
          el.value = val
          el.dispatchEvent(new Event('input', { bubbles: true }))
        },
        v,
      )
    const dismiss = () => p.keyboard.press('Escape')
    const shot = (name) => p.screenshot({ path: path.join(dir, name + '.png') })
    const dl = path.join(dir, 'teste-' + Date.now())
    fs.mkdirSync(dl)
    const session = await p.createCDPSession()
    await session.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dl })
    p.on('dialog', (d) => d.accept())
    await sleep(500)
    await shot('v4initial')
    await p.waitForSelector('.wa-bubble', { timeout: 3500 })
    await sleep(300)
    console.log(
      'Início',
      await txt('#audience'),
      await p.evaluate(() => document.querySelectorAll('#emojiMenu button').length),
    )
    const root = __dirname
    const context = {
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
    }
    if (process.argv.includes('--edicoes')) await require('./testes/edicoes.cts')(context)
    else await require('./testes/fluxos.cts')(context)
    if (process.argv.includes('--escala')) await require('./testes/escala.cts')(context)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => app.close())
