const test = require('node:test'),
  assert = require('node:assert/strict')
const src = (name) => require('../../src/' + name)
const policy = require('./regras.cjs').createPolicy(
  src('expression'),
  src('posting-layout'),
  src('template-contract'),
  src('csv-contract'),
)
const { createService, shuffle } = require('./campanha.cjs')
const path = require('node:path'),
  fs = require('node:fs'),
  { randomUUID } = require('node:crypto')
const rules = require('./restricoes.cjs')
const cfg = Object.fromEntries(Object.entries(rules).map(([k, r]) => [k, r.default]))
const rows = [
  { nome: 'Marina', telefone: '11900001001', destino: 'Paraty' },
  { nome: 'Ana', telefone: '11900001002', destino: 'Ubatuba' },
]
const headers = Object.keys(rows[0])
test('Filtro distingue colunas e literais inclusive em funções', () => {
  policy.filterPlan('destino=Paraty', headers)
  assert.throws(() => policy.filterPlan('$.vazio(inexistente)', headers), /coluna/)
  assert.throws(() => policy.filterPlan('destino=Paraty && $.vazio(antiga)', headers), /antiga/)
})
test('Ramos inativos, texto multilinha, divisão, função e aridade', () => {
  const calc = '${if (destino="Paraty") {\n  12\n} else { if (1=1) { 1/0 } else { 3 } }}'
  assert.deepEqual(policy.diagnostics(calc, rows[0]), [])
  for (const s of [calc, '${5/0}', '${$.media()}', '${$.naoExiste(3)}', '${1+2'])
    assert.ok(policy.diagnostics(s, rows[1])[0].blocking)
  assert.ok(policy.diagnostics('${bairro}', rows[1])[0].missing)
})
test('Pausa em fronteira, grupo, teto e turno', () => {
  assert.throws(() => policy.postingPlan('A\n$pause$\nB'), /Ceder/)
  assert.equal(policy.postingPlan('A\n$pause$\n$postagem$\nB')[0].pauseAfter, true)
  assert.throws(() => policy.validateConfig({ ...cfg, RECIPIENT_INTERLEAVING_GROUP_SIZE: 1 }, rules))
  policy.validateConfig({ ...cfg, RECIPIENT_MESSAGES_PER_TURN: 110 }, rules)
  const text = 'x'.repeat(5100)
  assert.ok(src('utils').calculateDifferencePercent(text, text + 'y') < 1)
  assert.deepEqual(
    shuffle(['A', 'B'], true, () => 0),
    ['B', 'A'],
  )
})
function lab() {
  fs.mkdirSync(path.resolve(__dirname, '../.local'), {recursive:true})
  const root = fs.mkdtempSync(path.resolve(__dirname, '../.local/regressao-'))
  const waits = []
  const service = createService(
    root,
    () => 0,
    async (n) => {
      waits.push(n)
    },
  )
  service('settings', {
    version: 0,
    settings: { sessions: [{ id: 'a', name: 'Teste', ready: true }], activeSession: 0, global: {} },
  })
  const input = {
    session: 'a',
    version: 1,
    headers,
    rows: rows.slice(0, 1),
    models: ['Olá, ${nome}!\n$postagem$\nFim'],
    cfg,
    scope: { filter: '' },
    consent: true,
    sender: '',
  }
  const start = (body) => service('start', { ...input, key: randomUUID(), ...body })
  const done = async () => {
    await new Promise(setImmediate)
    const result = service('status')
    assert.equal(result.op.active, false)
    return result
  }
  return { start, done, service, root, waits, input }
}
test('Início idempotente, concorrência, falha no segundo item e retomada explícita', async () => {
  const { service, start, done, root } = lab()
  const key = randomUUID()
  const op = start({ key, fault: 'partial' })
  assert.equal(start({ key }).id, op.id)
  assert.throws(() => start({}), /Aguarde/)
  let result = await done()
  assert.equal(result.op.sent, 0)
  assert.equal(result.partial[0].count, 1)
  start({})
  result = await done()
  assert.equal(result.op.failed, 1)
  start({ resume: true })
  result = await done()
  assert.equal(result.op.sent, 1)
  assert.equal(result.partial.length, 0)
  assert.match(result.op.log.join(' '), /Retomando no item 2/)
  start({})
  result = await done()
  assert.equal(result.op.skipped, 1)
  assert.equal(createService(root)('status').op.id, result.op.id)
  assert.ok(service('report', { id: op.id }).log.length)
})
test('Erro na terceira pessoa impede processamento mesmo com aceite editorial', async () => {
  const { start, done } = lab()
  start({
    rows: [...rows, { ...rows[1], telefone: '11900001003', destino: 'Falha' }],
    models: ['${$.if(destino="Falha",1/0,1)}'],
    editorial: true,
  })
  const { op } = await done()
  assert.equal(op.sent, 0)
  assert.equal(op.phase, 'falhou')
  assert.match(op.terminalError, /divisor/)
})
test('Intervalo também dentro do turno e turno acima de 100', async () => {
  const { start, done, service, waits } = lab()
  start({
    rows,
    models: [Array(102).fill('A').join('\n$postagem$\n')],
    cfg: {
      ...cfg,
      RECIPIENT_MESSAGE_DELAY_ENABLED: true,
      RECIPIENT_MESSAGE_DELAY_MS: 4000,
      RECIPIENT_INTERLEAVING_ENABLED: true,
      RECIPIENT_MESSAGES_PER_TURN: 101,
    },
  })
  const { op } = await done()
  assert.equal(op.sent, 2)
  const log = service('report', { id: op.id }).log.filter((e) => e.event.includes('Texto '))
  assert.match(log[100].event, /Marina/)
  assert.match(log[101].event, /Ana/)
  assert.ok(waits.some((ms) => ms > 80 && ms <= 100))
})
test('Falha inicial e intermediária. Só há retomada com uma confirmação anterior', async () => {
  for (const n of [1, 3]) {
    const { start, done } = lab()
    const models = [Array(n).fill('Mensagem').join('\n$postagem$\n')]
    start({ models, fault: 'partial' })
    const failed = await done()
    assert.equal(failed.op.failed, 1)
    assert.equal(failed.partial.length, n === 1 ? 0 : 1)
    start({ models, resume: n !== 1 })
    assert.equal((await done()).op.sent, 1)
  }
})
test('Solicitar interrupção não confirma o término. Ajustes obsoletos são recusados', async () => {
  const { start, service, done } = lab()
  const first = start({})
  assert.equal(service('stop', { id: first.id }).op.phase, 'interrupcao_solicitada')
  assert.equal((await done()).op.phase, 'interrompido')
  assert.throws(() => service('settings', { version: 0, settings: {} }), /outra aba/)
})
test('Ícones, procedência, isolamento e três barras nos artefatos', () => {
  const manifest = require('./icones.json')
  for (const file of ['offline', 'executor', 'index']) {
    const html = fs.readFileSync(path.join(__dirname, file + '.html'), 'utf8')
    assert.equal((html.match(/<svg class="wa-icon-sprite"/g) || []).length, 1)
    for (const [, id] of html.matchAll(/<use href="#([^"]+)"/g))
      assert.ok(html.includes('id="' + id + '"'), id)
    assert.equal(
      (html.match(/<[^>]+class="wa-toolbar wa-toolbar-(?:composition|expressions|document)"/g) || [])
        .length,
      3,
    )
    for (const [key, meta] of Object.entries(manifest)) {
      assert.ok(meta.license && meta.version && meta.geometry && key.startsWith(meta.provider + ':'))
      assert.equal(
        html.includes('data-icon-key="' + key + '"'),
        meta.editions.includes(file === 'index' ? 'demo' : file),
      )
    }
    if (file === 'offline')
      assert.doesNotMatch(
        html,
        /function (reconcile|simulate|matchRows)\(|iconify:game-icons:upgrade|iconify:streamline-sharp:download-box-1-solid/,
      )
  }
})

test('Outra instância não pode usar dados antigos nem substituir operação ativa',async()=>{
 const {root,start,input,done,service}=lab()
 const other=createService(root)
 start({})
 assert.throws(()=>other('start',{...input,key:randomUUID()}),/Outra instância/)
 await done()
 const numbers=[require('../../src/utils').sanitizePhone(input.rows[0].telefone)]
 assert.equal(service('forecast',{...input,numbers}).repeated,1)
 assert.equal(service('forecast',{...input,numbers,force:true}).eligible,1)
})
test('Queda depois da confirmação e antes do snapshot preserva o primeiro item',async()=>{
 const {root,input}=lab()
 const child=require('node:child_process').spawnSync(process.execPath,['-e',`
 const fs=require('node:fs'),append=fs.appendFileSync
 fs.appendFileSync=(file,...args)=>{
   append(file,...args)
   if(file.endsWith('.confirmacoes'))process.exit(77)
 }
 const service=require('./campanha.cjs').createService(${JSON.stringify(root)},()=>0,async()=>{})
 service('start',${JSON.stringify({...input,key:randomUUID()})})
 `],{cwd:__dirname})
 assert.equal(child.status,77,String(child.stderr))
 const service=createService(root,()=>0,async()=>{})
 assert.equal(service('status').op.phase,'interrompido')
 assert.equal(service('status').partial[0].count,1)
 service('start',{...input,resume:true,key:randomUUID()})
 await new Promise(setImmediate)
 assert.equal(service('status').op.sent,1)
 assert.match(service('status').op.log.join(' '),/Retomando no item 2/)
})
