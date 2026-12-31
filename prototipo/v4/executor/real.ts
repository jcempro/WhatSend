// Transporte exclusivo do executor instalado. A edição offline não inclui este módulo.
let resetHistory = false
let live, reviewedPayload, modelFiles = [], pollTimer, polling = false,
  submitting = false, stopped = false, mediaTimer, mediaKey, mediaResult
const browserIdentity = {clientId:crypto.randomUUID(),sessionId:crypto.randomUUID()}
async function api(route, data) {
  const response = await fetch('/api/' + route, {
    cache: 'no-store',
    signal: AbortSignal.timeout(route === 'run' ? 120000 : 15000),
    ...(data ? { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data) } : {})
  })
  const result = await response.json()
  if (!response.ok || (result.ok === false && !result.templates))
    throw Error(result.error || result.errors?.join(' ') || result.message || 'Confira a conexão com o executor.')
  return result
}
const beat = () => { if (!stopped) api('gui/heartbeat',browserIdentity).catch(()=>{}) }
beat()
setInterval(beat,15000)
window.addEventListener('pagehide', () => {
  if (!stopped) navigator.sendBeacon('/api/gui/close', new Blob([JSON.stringify(browserIdentity)],{type:'application/json'}))
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && restored) { beat(); reconcile() }
})

function convertSettings(values) {
  return Object.fromEntries(Object.entries(values).filter(([key])=>rules[key]).map(([key,value])=>
    [key, rules[key].type === 'boolean' ? /^(true|1|sim|on)$/i.test(value) : Number(value)]))
}

function disconnected(message) {
  dispatch('connection','unknown')
  dispatch('changed')
  setText('liveStatus', message)
  visual('connection',true)
  $('#connection').innerHTML = stopped ? 'Abra o WhatSend novamente para continuar.' :
    'A campanha pode continuar no computador do executor. Confira a atividade antes de reenviar. '+button('reconcile','Consultar novamente')
  syncControls()
}
async function reconcile() {
  if (polling || submitting || stopped) return
  polling = true
  clearTimeout(pollTimer)
  try {
    const {state: next} = await api('status')
    if (stopped || submitting) return
    const current = next.activeSession || {id:'default',name:'Padrão'}
    const changed = current.id !== active()?.id || !!next.whatsappReady !== active()?.ready ||
      current.phone !== active()?.phone || next.campaign?.id !== live?.campaign?.id
    if (changed || state.connection !== 'ready') {
      const {settings} = await api('settings')
      if (stopped || submitting) return
      if (active()?.id !== current.id) { prefs.run = {}; force = false; resetHistory = false }
      const {current: environment,global: globalValues,session: sessionValues} = settings.scopes
      const inherited = Object.fromEntries(Object.entries(environment).filter(([key])=>!(key in sessionValues)))
      prefs.global = convertSettings({...inherited,...globalValues})
      current.params = convertSettings(settings.scopes.session)
      dispatch('changed')
      dispatch('context',{sessionReady:!!next.whatsappReady})
    } else current.params = active().params
    sessions = [{...current,ready:!!next.whatsappReady}, ...next.sessions.filter(s=>s.id!==current.id)]
    live = next
    operation = next.campaign
    const phase = next.busy || next.update?.active ? 'active' : 'idle'
    if (state.phase !== phase || state.connection !== 'ready') {
      dispatch('phase',phase)
      if (phase==='active') { closePanel(); navigate('activity') }
      else if (page==='write') renderPreview()
    }
    const status = next.whatsappReady ? 'WhatsApp conectado' : 'Aguardando WhatsApp · confira a janela ou o QR no terminal'
    setText('liveStatus',current.name + (current.phone ? ' · '+current.phone : '')+' · '+status)
    visual('connection',false)
    visual('progress',!!next.busy)
    $('#progress').value = next.progress?.percent || operation?.progress?.percent || 0
    if (changed) summaries()
    if (page==='activity') renderLog()
    if ($('#checkResult')) showUpdateStatus()
    syncControls()
  } catch(e) {
    if (!stopped && !submitting) disconnected('Executor indisponível · '+e.message)
  } finally {
    polling = false
    if (!stopped) pollTimer = setTimeout(reconcile, document.hidden ? 15000 : live?.busy || live?.update?.active ? 650 : 3000)
  }
}
function renderLog() {
  const {delivery,log=[],progress,update,lastError} = live || {}
  const count = operation?.progress || progress
  const content = '<div class="card pad"><h2>'+esc(operation?.status?.replaceAll('_',' ') || 'Atividade do executor')+'</h2>'+
    (count?.total ? '<p>'+count.current+' de '+count.total+' · '+count.percent+'%</p>' : '')+
    (delivery ? '<p>Enviados '+delivery.sent+' · Ignorados '+delivery.skip+' · Erros '+delivery.error+'</p>' : '')+
    (live?.busy ? button('stop','Interromper envio','danger') : '')+
    (operation ? button('report','Baixar registro','secondary') : '')+
    '<p role="status">'+esc([update?.phase,update?.result,update?.error,operation?.error,lastError].filter(Boolean).join(' · '))+'</p>'+
    log.slice().reverse().map(item=>'<p>'+esc(item.message)+'</p>').join('')+'</div>'
  if ($('#activity').innerHTML !== content) $('#activity').innerHTML = content
}
function checkMedia(missing) {
  const key = missing.length ? JSON.stringify([modelContent(),mediaRoot]) : ''
  if (key === mediaKey) { if (key) setText('attachments',mediaResult); return }
  clearTimeout(mediaTimer)
  mediaKey = key
  if (!key) return
  mediaResult = 'Verificando arquivos no executor…'
  setText('attachments',mediaResult)
  mediaTimer = setTimeout(async()=>{
    try {
      const result = await api('template/analyze',{templateText:modelContent(),templateBaseDir:mediaRoot})
      if (key === mediaKey) mediaResult = result.mediaIssues.join(' ') || 'Anexos localizados pelo executor.'
    } catch(e) { if (key === mediaKey) mediaResult = e.message }
    if(key===mediaKey) setText('attachments',mediaResult)
  },450)
}
// O CSV interno preserva os dados revisados. A proteção contra fórmulas continua na exportação para planilhas.
function internalCsv(rows) {
  const line = fields => fields.map(value=>'"'+String(value??'').replaceAll('"','""')+'"').join(';')
  return [line(headers),...rows.map(row=>line(headers.map(h=>row[h])))].join('\r\n')+'\r\n'
}
async function validateSubmission(rows, cfg) {
  if (!templateText.value.trim()) throw Error('Escreva uma mensagem antes de enviar.')
  const payload = Object.freeze({
    csvFile:Object.freeze({name:'contatos.csv',content:internalCsv(rows)}),
    templateText:modelContent(), templateBaseDir:mediaRoot, sender:state.context.sender,
    filter:'', expectedSessionId:active().id, expectedPhone:active().phone || '', resetSent:resetHistory,
    operationKey:crypto.randomUUID(), forceResend:force, runSettings:Object.freeze({...cfg})
  })
  const [result,media] = await Promise.all([
    api('validate',payload), api('template/analyze',{templateText:payload.templateText,templateBaseDir:mediaRoot})
  ])
  if (media.mediaIssues.length) throw Error(media.mediaIssues.join(' '))
  return payload
}
async function submitCampaign() {
  if (submitting || !reviewedPayload || !permission('start').enabled) return
  const accepted = !!$('#editorial')?.checked
  const payload = {...reviewedPayload,confirmTemplateSyntaxIssues:accepted,confirmEditorialIssues:accepted}
  reviewedPayload = null
  submitting = true
  dispatch('phase','starting')
  closePanel()
  navigate('activity')
  setText('liveStatus','Validando com o executor…')
  try {
    force = false
    resetHistory = false
    prefs.run = {}
    await api('run',payload)
  } catch(error) {
    disconnected('Confira se o envio começou.')
    notify(error.message)
  } finally { submitting = false; await reconcile() }
}
async function attachOffline() {
  const response = await fetch('/api/offline-bundle/download')
  if (!response.ok) throw Error('Falha ao preparar o editor. Confira a instalação.')
  const bytes = await response.arrayBuffer()
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
  if (hash !== 'OFFLINE_HASH') throw Error('Editor divergente. Atualize a página e tente novamente.')
  download('WhatSender-Editor-EDITOR_VERSION.html',bytes,'text/html')
  closePanel()
  notify('Editor offline preparado. Confira os downloads do navegador.')
}

const upgradeChoices = [
  ['software','Atualizar WhatSend'],['whatsapp-web.js','Atualizar integração com WhatsApp'],
  ['dependencies','Atualizar dependências'],['revert','Restaurar a versão anterior']
]
function showUpdateStatus(){
  const check = live?.updateCheck || {}
  setText('checkResult',[check.status,...Object.entries(check.components||{}).map(([k,v])=>
    [k,v.status,v.currentVersion,v.latestVersion,v.error].filter(Boolean).join(' · '))].join(' | '))
}
async function realAction(action,btn,index) {
  const session = sessions[index]
  switch (action) {
    case 'start': return submitCampaign()
    case 'stop':
      if (await ask('Interromper a campanha? O item em andamento ainda pode ser enviado.')) {
        await api('campaign/interrupt',{campaignId:operation?.id})
        await reconcile()
      }
      return
    case 'report':
      return download('campanha.json',JSON.stringify({campaign:operation,delivery:live.delivery,log:live.log},null,2),'application/json')
    case 'session':
      return dialog('Sessões do WhatsApp','<p>Para conectar, abra Dispositivos conectados no WhatsApp do celular e leia o QR exibido pelo executor.</p>'+
        sessions.map((s,i)=>'<div class="card pad"><strong>'+esc(s.name)+' · '+esc(s.phone||'Sem telefone')+'</strong>'+
          (i ? option('activate','Usar esta conta','Reinicia o executor.',i) : '<p>Sessão atual</p>')+
          option('rename','Renomear','',i)+option('removeSession','Remover sessão','Apaga os dados locais desta conta.',i)+'</div>').join(''),
        back+button('create','Nova sessão'))
    case 'rename':
    case 'create':
      return dialog(action==='create'?'Nova sessão':'Renomear sessão',
        '<label>Nome<input id="sessionTitle" value="'+esc(action==='rename'?session.name:'')+'"></label>',
        back+option('saveSession',action==='create'?'Criar e conectar':'Salvar','',action==='create'?-1:index))
    case 'saveSession':
    case 'removeSession':
    case 'activate': {
      const method = action==='activate'?'switch':action==='removeSession'?'remove':index<0?'create':'rename'
      const name = $('#sessionTitle')?.value.trim()
      if (method==='remove' && !await ask('Remover a sessão '+session.name+' e seus dados locais?')) return
      if (method==='switch' && !await ask('Trocar para '+session.name+' e reiniciar o executor?')) return
      const result = await api('sessions/'+method,{name,sessionId:session?.id})
      closePanel()
      notify(result.message)
      if (['switch','create'].includes(method)) disconnected(result.message)
      return reconcile()
    }
    case 'serverModels': {
      const data = await api('templates')
      modelFiles = data.templates
      return dialog('Modelos do servidor',data.errors.map(e=>'<p>'+esc(e)+'</p>').join('')+
        (modelFiles.map((f,i)=>option('selectServerModel',f.name,f.path,i)).join('')||'<p>Nenhum modelo encontrado.</p>'),back)
    }
    case 'defaults':
    case 'selectServerModel': {
      const defaults = action==='defaults'
      const source = defaults ? await api('inputs/default') : {template:modelFiles[index]}
      if (!source.template.content && !source.csv?.content) throw Error('Não encontrei arquivos para abrir.')
      if (source.csv?.content) checkedCsv(source.csv.content)
      if (!await ask('Substituir '+[source.template.content?'a mensagem':'',source.csv?.content?'a lista de contatos':''].filter(Boolean).join(' e ')+' pelos arquivos do servidor?')) return
      closePanel()
      resetSource()
      restoreAudience('')
      if (source.csv?.content) {
        await applyCsv(source.csv.content)
        selectedCsvName = source.csv.name
      }
      if (source.template.content) {
        setModel(source.template.content)
        selectedTitle = source.template.name
        setText('templateActiveName',selectedTitle)
        mediaRoot = $('#templateBaseDir').value = source.template.baseDir || ''
      }
      originLabel = 'Servidor'
      dismissWelcome()
      invalidate()
      renderAdvisories()
      renderPreview()
      saveState()
      return navigate('write')
    }
    case 'update':
      dialog('Atualizações','<p id="checkResult" role="status"></p>'+button('checkUpdates','Verificar agora')+
        button('cancelCheck','Cancelar consulta','secondary')+
        upgradeChoices.map(([,label],i)=>option('upgrade',label,'',i)).join(''),back)
      return showUpdateStatus()
    case 'checkUpdates':
    case 'cancelCheck':
      if(action==='checkUpdates') await api('updates/check?force=1')
      else await api('updates/cancel',{})
      return reconcile()
    case 'upgrade': {
      const [key,label] = upgradeChoices[index]
      if(!await ask(label+'? A operação pode reiniciar o executor. Salve sua edição antes de continuar.')) return
      await api('update',{action:key,confirmed:true})
      closePanel()
      navigate('activity')
      return reconcile()
    }
    case 'shutdown':
      if (!await ask('Desligar o executor para todas as janelas? Salve sua edição antes de continuar.')) return
      await api('runtime/stop',{})
      stopped = true
      closePanel()
      disconnected('Desligamento solicitado.')
  }
}
