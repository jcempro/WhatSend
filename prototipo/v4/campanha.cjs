// Servidor de ensaio local. Não importa cliente WhatsApp nem abre caminhos ou URLs do modelo.
const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto')
const src = (name) => require('../../src/' + name)
const campaign = src('campaign-state'),
  expr = src('expression'),
  layout = src('posting-layout'),
  contract = src('template-contract')
const csv = src('csv-contract'),
  util = src('utils'),
  template = src('template')
const rules = require('./restricoes.cjs')
const policy = require('./regras.cjs').createPolicy(expr, layout, contract, csv)
const { runRecipientScheduler } = src('recipient-scheduler')
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const stages = {
  preparando: 'Preparando',
  validando: 'Validando',
  executando: 'Enviando',
  interrupcao_solicitada: 'Interrupção solicitada',
  interrompendo: 'Interrompendo',
  interrompido: 'Interrompido',
  concluido: 'Concluído',
  falhou: 'Erro',
}
const norm = (row) =>
  Object.fromEntries(Object.entries(row).map(([k, v]) => [csv.normalizeHeader(k), String(v ?? '')]))
function shuffle(models, enabled, random = Math.random) {
  const order = models.slice()
  if (enabled)
    for (let n = order.length - 1; n > 0; n--) {
      const j = Math.floor(random() * (n + 1))
      ;[order[j], order[n]] = [order[n], order[j]]
    }
  return order
}
function createService(root, random = Math.random, sleep = delay) {
  fs.mkdirSync(root, { recursive: true })
  const file = path.join(root, 'registro.json')
  const journal = file+'.confirmacoes'
  const data = fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, 'utf8'))
    : { history: [], receipts: [], settings: null, version: 0, recent: [], keys: {} }
  let live = data.last ? campaign.reconcileCampaignState(root, data.last) : null
  let op = data.op || null
  // Uma confirmação só existe depois da gravação durável. O snapshot pode ficar atrasado.
  const keyOf = ({session,number})=>JSON.stringify([session,number])
  const pending=new Map(data.receipts.map(r=>[keyOf(r),r]))
  const history=new Map()
  function index(r){
    const key=keyOf(r)
    if(!history.has(key))history.set(key,[])
    history.get(key).push(r)
  }
  data.history.forEach(index)
  function repeated(session,number,model,cfg){
    return (history.get(keyOf({session,number}))||[]).some(r=>
      Date.now()-r.at<cfg.RESEND_AFTER_HOURS*3600000 &&
      util.calculateDifferencePercent(r.model,model)<cfg.MESSAGE_DIFF_THRESHOLD_PERCENT)
  }
  function apply({id,seq,entry}){
    if(id!==op?.id||seq<=(op.seq||0))return
    op.seq=seq
    if(entry.count)pending.set(keyOf(entry),entry)
    else{
      pending.delete(keyOf(entry))
      data.history.push(entry);index(entry);op.sent++
    }
  }
  if(fs.existsSync(journal)){
    for(const line of fs.readFileSync(journal,'utf8').split('\n').slice(0,-1))apply(JSON.parse(line))
  }
  function confirm(entry){
    const record={id:op.id,seq:(op.seq||0)+1,entry}
    fs.appendFileSync(journal,JSON.stringify(record)+'\n',{flush:true})
    apply(record)
  }
  const persist = () => {
    data.generation=(data.generation||0)+1
    data.receipts=[...pending.values()]
    data.op = op
    fs.writeFileSync(file + '.tmp', JSON.stringify(data),{flush:true})
    fs.renameSync(file + '.tmp', file)
    if(fs.existsSync(journal))fs.truncateSync(journal,0)
  }
  const status = () => ({
    version: data.version,
    settings: data.settings,
    op: op && {
      ...op,
      active: live.active,
      status: live.status==='concluido'&&op.failed?'Encerrado com pendências':stages[live.status],
      phase: live.status,
      updated: live.updatedAt,
      terminalError: live.error,
    },
    recent: data.recent,
  })
  const transition = (next, changes) => {
    live = campaign.transitionCampaign(root, live, next, changes)
    persist()
  }
  function log(text) {
    op.log.unshift(new Date().toLocaleTimeString('pt-BR') + ' · ' + text)
    if (op.log.length > 120) op.log.length = 120
    fs.appendFileSync(
      path.join(root, op.id + '.jsonl'),
      JSON.stringify({ at: new Date().toISOString(), event: text }) + '\n',
    )
  }
  function idle() {
    if (live?.active)
      throw Error('Aguarde o encerramento desta campanha. Nenhuma alteração foi aplicada.')
  }
  function saveSettings({ settings, version }) {
    idle()
    if (version !== data.version)
      throw Error('As sessões mudaram em outra aba. Confira os ajustes atuais.')
    if (
      !Array.isArray(settings.sessions) ||
      !settings.sessions.every(
        (s) =>
          typeof s.name === 'string' &&
          s.name.trim() &&
          typeof s.ready === 'boolean' &&
          typeof s.id === 'string',
      )
    )
      throw Error('Confira as sessões.')
    const base = Object.fromEntries(Object.entries(rules).map(([k, f]) => [k, f.default]))
    policy.validateConfig({ ...base, ...settings.global }, rules)
    for (const session of settings.sessions)
      policy.validateConfig({ ...base, ...settings.global, ...session.params }, rules)
    data.version++
    data.settings = settings
    persist()
  }
  function interrupt(id) {
    if (live?.id !== id) throw Error('A operação mudou. Consulte o estado atual.')
    if (live.active && !live.interruptRequested) {
      live = campaign.requestCampaignInterrupt(root, live.sessionId)
      log('Interrupção solicitada.')
      persist()
    }
  }
  function start(input) {
    const { key, session, rows, headers, cfg, models, scope, version } = input
    if (!/^[\da-f-]{36}$/i.test(key)) throw Error('Identificador inválido.')
    if (Object.hasOwn(data.keys, key)) return data.keys[key]
    idle()
    const sessionNow = data.settings?.sessions[data.settings.activeSession]
    if (!sessionNow?.ready || sessionNow.id !== session || version !== data.version)
      throw Error('Reconecte a sessão e revise a campanha.')
    if (
      !input.consent ||
      !rows?.length ||
      !Array.isArray(models) ||
      !models.length ||
      !csv.validateRecords(headers, rows).ok
    )
      throw Error('Confira a lista e a autorização de uso.')
    policy.validateConfig(cfg, rules)
    if (models.length > 1 && models.some((m) => m.trim().length < cfg.TEMPLATE_VARIANT_MIN_LENGTH))
      throw Error('Há versões curtas demais.')
    if (
      contract.containsSenderMarker(models.join('\n')) &&
      !contract.validateSender(input.sender).valid
    )
      throw Error('Confira o remetente.')
    if (scope.filter) policy.filterPlan(scope.filter, headers)
    const lock = campaign.acquireCampaign(root, session, key)
    if (!lock.created) return lock.state.id
    if (op) data.recent = [{ id: op.id, name: op.name, date: op.date }, ...data.recent].slice(0, 10)
    live = lock.state
    data.last = session
    data.keys[key] = live.id
    op = {
      id: live.id,
      name: sessionNow.name,
      date: new Date().toLocaleString('pt-BR'),
      total: rows.length,
      sent: 0,
      failed: 0,
      skipped: 0,
      pending: [],
      log: [],
      fault: input.fault,
    }
    persist()
    void execute(input)
    return live.id
  }
  async function execute(input) {
    const { cfg, session, models, scope, headers, rows, force, fault, media = {} } = input
    const stopped = () => live.interruptRequested
    try {
      log('Simulação local · nenhuma mensagem será transmitida.')
      await sleep(180)
      if (stopped()) return
      transition('validando')
      log('Conferindo todos os modelos e contatos.')
      const filter = scope.filter && policy.filterPlan(scope.filter, headers)
      const chosen = shuffle(models, cfg.TEMPLATE_VARIANT_RANDOMIZATION_ENABLED, random)
      const jobs = [],
        seen = new Set()
      const typeOf = (p) => {
        const name = media[p.source] || p.source
        if (p.source.startsWith('@embed:') && !Object.hasOwn(media, p.source))
          throw Error('Anexo incorporado ausente.')
        return /\.(ogg|opus)([?#]|$)/i.test(name)
          ? 'audio'
          : /\.(png|jpe?g|gif|webp)([?#]|$)/i.test(name)
            ? 'image'
            : 'document'
      }
      for (const [i, row] of rows.entries()) {
        if (i % 80 === 0) {
          await sleep(0)
          if (stopped()) return
        }
        const values = norm(row),
          number = util.sanitizePhone(values.telefone || values.fone),
          name = values.nome + ' · ' + number
        if (filter && !expr.evaluateFilterExpression(filter, policy.phoneAliases(values)))
          throw Error('O público divergiu do filtro. Revise a lista.')
        if (seen.has(number))
          throw Error('Telefone repetido na lista · ' + name + '. Confira as linhas antes de repetir.')
        seen.add(number)
        const context = {
          sender: input.sender,
          reserved: { ultimaconversa: '', remetente: input.sender },
          conversation: { capturedAt: new Date().toISOString(), lastMessageAt: '' },
          recentConversationMinutes: cfg.RECENT_CONVERSATION_MINUTES,
        }
        const before = pending.get(keyOf({session,number}))
        const candidate =
          before && input.resume && chosen.includes(before.model)
            ? before.model
            : chosen[i % chosen.length]
        for (const model of chosen) {
          const issues = policy.diagnostics(model, values, context)
          const invalid = issues.find((e) => e.blocking) || (!input.editorial && issues[0])
          if (invalid) throw Error(name + ' · linha ' + invalid.line + ' · ' + invalid.message)
          if (
            !input.editorial &&
            src('template-advisory')
              .analyzeTemplate(model)
              .some((t) => t.severity === 'error')
          )
            throw Error('Confira os avisos editoriais antes de simular.')
          // O adaptador materializa apenas para planejar tipos e ordem. Nenhum texto é transmitido.
          const text = policy.replace(model, (body, meta) => {
            if (!body.includes('{'))
              return template.applyTemplate(meta.marker, policy.phoneAliases(values), context)
            const result = expr.evaluateExpression(policy.ast(body), policy.phoneAliases(values), {
              ...context,
              identifierMode: 'field',
            })
            return String(result.value ?? '')
          })
          const items = policy.postingPlan(text, typeOf)
          if (model === candidate && !jobs[i]) jobs.push({ name, i, number, model, items, cursor: 0 })
        }
      }
      if (fault === 'pre') throw Error('Falha de pré-validação simulada. Confira a lista e os anexos.')
      await sleep(250)
      if (stopped()) return
      transition('executando')
      const alternate = cfg.RECIPIENT_INTERLEAVING_ENABLED
      const perTurn = alternate ? cfg.RECIPIENT_MESSAGES_PER_TURN : Infinity
      // O escalonador canônico cede o turno em fronteiras de item. A espera também vale dentro do turno.
      await runRecipientScheduler(jobs, {
        groupSize: alternate ? cfg.RECIPIENT_INTERLEAVING_GROUP_SIZE : 1,
        maxGroupSize: cfg.RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE,
        itemsPerTurn: 1,
        shouldInterrupt: stopped,
        async sendNext(job) {
          // Cada chamada representa um turno inteiro. O relógio continua por destinatário.
          for (let n = 0; n < perTurn && !stopped(); n++) {
            const outcome = await processItem(job)
            if (outcome.done || outcome.pauseAfter) return outcome
          }
          return { done: false }
        },
      })
      async function processItem(job) {
        const { name, i, number, items, model } = job
        const finish = (field, message) => {
          if(field!=='sent')op[field]++
          log(name + ' · ' + message)
          if (field === 'failed') op.pending.push(name + ' · ' + message)
          live = campaign.updateCampaignProgress(root, live, {
            current: op.sent + op.failed + op.skipped,
            total: op.total,
          })
          if(field==='failed'||(op.sent+op.skipped)%100===0)persist()
          return { done: true }
        }
        if (!job.cursor) {
          log(name + ' · Consultando número e histórico.')
          await sleep(
            Math.min(650, (cfg.MIN_DELAY_MS + random() * (cfg.MAX_DELAY_MS - cfg.MIN_DELAY_MS)) / 45),
          )
          if (stopped()) return { done: true }
          if (!/^55\d{10,11}$/.test(number) || (!i && fault === 'lookup'))
            return finish('failed', 'Número indisponível. Nenhum item processado.')
          const prior = pending.get(keyOf({session,number}))
          if (prior) {
            if (
              !input.resume ||
              prior.model !== model ||
              prior.signature !== JSON.stringify([norm(rows[i]), media, items]) ||
              prior.sender !== input.sender
            )
              return finish(
                'failed',
                'Sequência anterior incompleta. Confira o registro antes de retomar com os mesmos dados.',
              )
            job.cursor = prior.count
            log(name + ' · Retomando no item ' + (job.cursor + 1))
          } else if (
            !force && repeated(session,number,model,cfg)
          )
            return finish('skipped', 'Pulado por repetição dentro do período protegido.')
        }
        if (job.cursor && cfg.RECIPIENT_MESSAGE_DELAY_ENABLED)
          await sleep(Math.max(0, job.next - Date.now()) || 0)
        if (stopped()) return { done: true }
        const item = items[job.cursor]
        log(
          name +
            ' · ' +
            { audio: 'Voz', image: 'Imagem', text: 'Texto', document: 'Documento' }[item.type] +
            ' ' +
            (job.cursor + 1) +
            ' de ' +
            items.length,
        )
        await sleep(220)
        if (stopped()) return { done: true }
        if (
          !i &&
          ((fault === 'partial' && job.cursor === Math.min(1, items.length - 1)) ||
            (fault === 'voice' && item.type === 'audio'))
        ) {
          const k = item.type === 'text' ? 'MESSAGE' : 'MEDIA'
          for (let n = 2; n <= cfg[k + '_SEND_RETRIES'] && !stopped(); n++) {
            log(name + ' · Tentativa ' + n)
            await sleep(
              Math.min(
                350,
                cfg[k + '_SEND_RETRY_MAX_DELAY_MS'] / 25,
                (cfg[k + '_SEND_RETRY_DELAY_MS'] * 2 ** (n - 2)) / 25,
              ),
            )
          }
          if (stopped()) return { done: true }
          if (fault === 'partial')
            return finish(
              'failed',
              'Itens confirmados · ' +
                job.cursor +
                ' de ' +
                items.length +
                '. Falha simulada no item ' +
                (job.cursor + 1) +
                '. Sequência interrompida.',
            )
          log(name + ' · Voz indisponível. Foi usado áudio comum na simulação.')
        }
        job.cursor++
        job.next = Date.now() + Math.min(1500, cfg.RECIPIENT_MESSAGE_DELAY_MS / 40)
        if (job.cursor === items.length) {
          confirm({ session, number, model, at: Date.now() })
          return finish('sent', 'Sequência confirmada na simulação. Sem evidência de entrega.')
        }
        confirm({
          session,
          number,
          count: job.cursor,
          model,
          signature: JSON.stringify([norm(rows[i]), media, items]),
          sender: input.sender,
        })
        return { done: false, pauseAfter: alternate && item.pauseAfter }
      }
      if (!stopped()) {
        log('Processamento encerrado.')
        transition('concluido', { result: op.failed ? 'pendencias' : 'ok' })
      }
    } catch (error) {
      log(error.message)
      op.pending.push(error.message)
      transition('falhou', { error: error.message })
    } finally {
      if (live.active && stopped()) {
        transition('interrompendo')
        await sleep(160)
        log('Interrupção confirmada. Itens já confirmados foram preservados.')
        transition('interrompido')
      }
    }
  }
  function handle(action, body = {}) {
    let id
    if(action!=='status'&&action!=='report'&&fs.existsSync(file)){
      const disk=JSON.parse(fs.readFileSync(file,'utf8'))
      if(disk.generation!==data.generation || disk.op?.id!==op?.id || disk.version!==data.version || (live?.active && live.owner.pid!==process.pid))
        throw Error('Outra instância alterou a campanha. Reabra o simulador para continuar.')
    }
    if(action==='forecast'){
      const {numbers,models,session,cfg,force}=body
      policy.validateConfig(cfg,rules)
      const counts={eligible:0,blocked:0,repeated:0,pending:0,uncertain:0}
      numbers.forEach((number,i)=>{
        if(!/^55\d{10,11}$/.test(number))counts.blocked++
        else if(pending.has(keyOf({session,number})))counts.pending++
        else{
          const choices=cfg.TEMPLATE_VARIANT_RANDOMIZATION_ENABLED?models:[models[i%models.length]]
          const n=force?0:choices.filter(m=>repeated(session,number,m,cfg)).length
          counts[n===0?'eligible':n===choices.length?'repeated':'uncertain']++
        }
      })
      return counts
    }
    if (action === 'start') id = start(body)
    else if (action === 'stop') interrupt(body.id)
    else if (action === 'settings') saveSettings(body)
    else if (action === 'clear') {
      idle()
      data.history = data.history.filter((r) => r.session !== body.session)
      history.clear();data.history.forEach(index)
      persist()
    } else if (action === 'report') {
      if (!Object.values(data.keys).includes(body.id)) throw Error('Registro indisponível.')
      return {
        log: fs
          .readFileSync(path.join(root, body.id + '.jsonl'), 'utf8')
          .trim()
          .split('\n')
          .map((line) => JSON.parse(line)),
      }
    } else if (action !== 'status') throw Error('Comando desconhecido.')
    return {
      ...status(),
      id,
      partial: [...pending.values()].map(({ session, number, count }) => ({ session, number, count })),
    }
  }
  return handle
}
module.exports = { createService, shuffle }
