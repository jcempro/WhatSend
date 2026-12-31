// HTMLs fechados e simulação no loopback. Nunca atende caminhos arbitrários.
const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path')
const { createService } = require('./campanha.cjs')
function listen(port = 4184, root = path.join(__dirname, '../.local/v4')) {
  const handle = createService(root)
  const pages = {
    '/': 'index.html',
    '/executor': 'executor.html',
    '/offline': 'offline.html',
    '/editor.html': 'offline.html',
    '/atribuicoes': 'atribuicoes.html',
    '/atribuicoes/': 'atribuicoes.html',
  }
  const app = http.createServer(async (req, res) => {
    const host = '127.0.0.1:' + app.address().port
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    if (req.headers.host !== host) return res.writeHead(403).end()
    if (['HEAD', 'GET'].includes(req.method) && Object.hasOwn(pages, req.url)) {
      if (req.url === '/editor.html')
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="WhatSender-Editor-' + require('../../package.json').version + '.html"',
        )
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      return fs
        .createReadStream(path.join(__dirname, pages[req.url]))
        .on('error', () => res.writeHead(404).end())
        .pipe(res)
    }
    if (
      req.method !== 'POST' ||
      req.url !== '/api' ||
      req.headers.origin !== 'http://' + host ||
      req.headers['content-type'] !== 'application/json'
    )
      return res.writeHead(404).end()
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    try {
      const parts = []
      let length = 0
      for await (const piece of req) {
        length += piece.length
        if (length > 32 * 1024 * 1024) throw Error('Reduza a lista para esta simulação.')
        parts.push(piece)
      }
      const { action, payload } = JSON.parse(Buffer.concat(parts).toString())
      res.end(JSON.stringify(handle(action, payload)))
    } catch (error) {
      res.writeHead(409).end(JSON.stringify({ error: error.message }))
    }
  })
  return app.listen(port, '127.0.0.1', () =>
    console.log('WhatSend 4 · http://127.0.0.1:' + app.address().port + '/'),
  )
}
if (require.main === module) listen()
module.exports = { listen }
