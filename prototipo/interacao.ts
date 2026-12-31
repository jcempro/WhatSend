// FT-041 · Adaptador interno inserido no escopo da projeção canônica.
const $ = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
const byId = id => document.getElementById(id)
const esc = value => String(value??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const norm = row => Object.fromEntries(Object.entries(row).map(([key,v])=>[WhatSendCsv.normalizeHeader(key),String(v??'')]))
const panel = $('#panel')
const editor = $('.wa-editor')
const shell = $('.wa-editor-shell')
const pane = $('.wa-input-pane')
const writeCard = $('.template-card')
const grid = $('[aria-labelledby="csvTitle"]')
const docs = $('.wa-editor .wa-toolbar-document')
const advanced = $('.wa-toolbar-expressions')
const senderInput = $('#person')
const contract = WhatSendTemplateContract
const wait = ms=>new Promise(resolve=>setTimeout(resolve,ms))
const fixedOffline = document.body.dataset.edition==='offline'
let offline = fixedOffline || location.hash==='#offline'
let page='write', contactIndex=0, activeSession=0, timer, selectedTitle='Viagem confirmada', dialogCleanup
let sessions=[{name:'Atendimento',phone:'(11) 90000-1000',ready:true},{name:'Reservas',phone:'(21) 90000-2000',ready:false}]
let operation=null, historyBySession=new Map(), prefs={global:{},run:{}}, demoFault='', lastInput='', locked=false
let updates=[], acknowledged=new Set(), mediaRoot=''
const sample='![Viagem](@embed:baia)\nOlá, *${nome}*! 👋\n\nSua viagem para *${destino}* está confirmada! 🌴\nEmbarque no dia ${data}, às ${hora}.\n\n$postagem$\n\nFicou com alguma dúvida? É só responder por aqui. 😊'
const library=[
 ['Viagem confirmada','Confirmação de reserva com imagem e duas postagens.',sample],
 ['Lembrete de consulta','Horário personalizado e pedido de confirmação.','Olá, *${nome}*! 👋\n\nSua consulta está marcada para ${data}, às ${hora}. Você pode confirmar sua presença respondendo a esta mensagem?'],
 ['Boas-vindas','Uma apresentação com saudação automática.','$diatarde$, *${nome}*! 👋\n\nQue bom ter você com a gente! Se precisar de ajuda para começar, pode responder por aqui.'],
 ['Atendimento','Assinatura personalizada de quem atende.','${remetente}Olá, *${nome}*! Recebemos sua solicitação e já estamos cuidando dela. Posso ajudar com mais alguma coisa?']
]
const initialCsv='nome;telefone;destino;data;hora\nMarina Costa;11900001001;Paraty;18/07;08:30\nLucas Alves;11900001002;Ilhabela;19/07;14:00\nBeatriz Melo;21900001003;Búzios;21/07;07:00\nCaio Lima;21900001004;Paraty;18/07;08:30\nAna Santos;11900001005;Ubatuba;20/07;10:30\nRafael Cruz;11900001006;Ilhabela;19/07;14:00\nLuiza Rocha;21900001007;Paraty;18/07;08:30\nJoão Dias;21900001008;Búzios;21/07;07:00'
const displayName = row=>norm(row).nome || 'Sem nome'
const phone = row=>norm(row).telefone || norm(row).fone || ''
const digits = row=>{const n=phone(row).replace(/\D/g,'');return n.startsWith('55')?n:'55'+n}
const pretty = row=>digits(row).replace(/^55(\d\d)(\d{4,5})(\d{4})$/,'+55 ($1) $2-$3')
const active = ()=>sessions[activeSession]
const currentContact = ()=>gridRecords()[contactIndex] || gridRecords()[0] || {}
const config = ()=>Object.assign(Object.fromEntries(Object.entries(rules).map(([k,v])=>[k,v.default])),prefs.global,active()?.params,prefs.run)
const visual = (key,on)=>byId(key).hidden=!on
const setText = (id,value)=>byId(id).textContent=value
const click = id=>byId(id).click()
const option=(action,title,desc='',index='')=>`<button class="option" data-act="${action}" data-index="${index}"><span>${esc(title)}<small>${esc(desc)}</small></span>@ChevronRight@</button>`
const button=(act,text,cls='primary')=>`<button class="${cls}" data-act="${act}">${text}</button>`
const back = button('close','Cancelar','secondary')
function notify(msg){
 clearTimeout(timer)
 if(panel.open){let n=$('#dialogNotice');if(!n){n=document.createElement('div');n.id='dialogNotice';n.setAttribute('role','status');n.className='note';$('.dialogbody').prepend(n)}n.textContent=msg;$('.dialogbody').scrollTop=0;return}
 setText('notice',msg);visual('notice',true);timer=setTimeout(()=>visual('notice',false),3600)
}
function closePanel(){panel.close();cleanup()}
function cleanup(){dialogCleanup?.();dialogCleanup=null}
function dialog(title,body,actions='',wide=false){
 cleanup();hideGuiTooltip();setText('dialogTitle',title)
 panel.classList.toggle('wide',wide)
 $('.dialogbody').innerHTML=body
 $('.dialogactions').innerHTML=actions
 if(!panel.open)panel.showModal()
 $('.dialogbody').scrollTop=0
 const focus=$('.dialogbody input:not([type=checkbox],[type=radio])') || $('[data-act=close]')
 focus.focus({preventScroll:true})
}
panel.addEventListener('cancel',cleanup)
panel.addEventListener('click',event=>{
 if(event.target===panel){const r=panel.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closePanel()}})
function project(){
 $('#model').append(writeCard)
 $('#people').append(grid);grid.classList.add('card','pad')
 setText('csvTitle','Lista de contatos')
 grid.querySelector('.hint').textContent='Use uma coluna nome e uma coluna telefone ou fone. Outras colunas ficam disponíveis como variáveis.'
 $('#csvTitle').insertAdjacentHTML('afterend','<p>Abra um CSV ou edite as células. Selecione uma linha para conferir a prévia. Os filtros da tabela só alteram a visualização.</p>')
 $('#identity').append($('.editor-identity'))
 $('#alerts').append(modelStatus,advisories,$('#templateBaseDirBox'))
 $('#templateBaseDirBox').hidden=true
 $('.wall').append(preview)
 shell.before(pane)
 docs.hidden=advanced.hidden=true
 $('#insertVariableExpressionButton').insertAdjacentHTML('beforeend','<span>Variável</span>')
 $('#insertDayPeriodButton').insertAdjacentHTML('beforeend','<span>Saudação</span>')
 advanced.insertAdjacentHTML('beforeend',button('formulas','@ListPlus@ Funções','secondary'))
 $('#insertEmojiButton').setAttribute('aria-haspopup','dialog')
 $('#templateModelsButton').removeAttribute('title')
 $('#templateModelsButton').dataset.act='library'
 $('#templateModelsButton').dataset.hint='Escolher um modelo de exemplo'
 $('#templateEditorInput').setAttribute('aria-label','Texto da mensagem')
 $('#templateEditorInput').placeholder='Digite sua mensagem. Use Variável para incluir os dados de cada contato.'
 $('.wa-toolbar-composition').setAttribute('role','group')
 for(const el of all('button[aria-label]:not([data-hint])')) el.dataset.hint=el.ariaLabel
 const tune=$('#templateBaseDir')
 tune.disabled=false;tune.value='';tune.removeAttribute('title')
 tune.oninput=()=>{mediaRoot=tune.value;invalidate()}
 $('#templateBaseDirBox .hint').textContent='Simulação de pasta local. Selecione Arquivos para incorporar os anexos ou informe um caminho absoluto para simular a verificação.'
 try{document.documentElement.classList.toggle('dark',(localStorage.getItem(STORAGE_KEY+'.theme')??(matchMedia('(prefers-color-scheme:light)').matches?'light':'dark'))==='dark')}catch{}
 document.body.classList.remove('boot')
 document.body.classList.add('pending-data')
 if(!fixedOffline)restoreSimulator()
 mode()
}
function ready(){
 document.body.classList.remove('pending-data')
 $('#templateActiveName').textContent=selectedTitle
 summaries();renderPreview()
}
function mode(){
 document.body.classList.toggle('offline',offline)
 $('#modeLabel').textContent=offline?'Editor offline':'Servidor simulado'
 setText('shortMode',offline?'Offline':'Simulação')
 $('#templateModelsButton').disabled=offline
 $('#templateModelsButton').dataset.hint=offline?'Modelos do servidor indisponíveis. Veja os exemplos em Modelos.':'Escolher um modelo de exemplo'
 $('.mode').ariaLabel=$('#modeLabel').textContent+' · Modo de uso'
 $('.mode').dataset.hint=$('.mode').ariaLabel
 $('#workLabel').textContent=offline?'Editor':'Campanha'
 if(offline){senderInput.value='';$('#filter').value=''}
 navigate('write');renderPreview()
}
function navigate(next){
 if(locked&&next!=='activity')return notify('Aguarde o fim da simulação ou interrompa o envio.')
 if(offline&&next==='activity')return
 page=next
 for(const id of ['people','write','activity'])visual(id,id===page)
 all('nav button').forEach(b=>b.dataset.page===page?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'))
 $('h1').textContent=page==='write'?(offline?'Editor offline':'Nova campanha'):page==='people'?'Contatos':'Atividade'
 setText('subtitle',page==='write'?(offline?'Edite e exporte seus arquivos neste dispositivo. O envio exige o servidor.':'Escreva a mensagem e confira como cada contato vai recebê-la.'):page==='people'?'Prepare sua lista e confira os dados usados na mensagem.':'Simulação local. Nenhuma mensagem será enviada pelo WhatsApp.')
 visual('draft',page==='write');visual('actions',page!=='activity')
 $('#next').innerHTML=page==='people'?'@ArrowLeft@ Voltar ao editor':offline?'@PackageCheck@ Exportar pacote':'@Send@ Revisar envio'
 $('#next').dataset.act=page==='people'?'write':offline?'export':'review'
 if(page==='people')requestAnimationFrame(()=>table.redraw(true))
 if(page==='activity')renderLog()
 if(restored){if(document.activeElement.matches(':focus-visible'))$('h1').focus({preventScroll:true});window.scrollTo(0,0)}
 summaries()
}
function saved(ok){
 $('#templateSaveState').innerHTML=ok?'@CloudCheck@ Salvo neste dispositivo':'@TriangleAlert@ Sem recuperação automática'
}
function checkedCsv(value){
 const data=WhatSendCsv.parseCsv(value)
 if(data.headers.some(h=>['__proto__','prototype','constructor','__rowid'].includes(h.toLowerCase())))throw Error('Renomeie a coluna reservada antes de importar.')
}
function allowName(issue,entry){
 const keep=document.createElement('button')
 keep.textContent='Manter este nome'
 keep.onclick=()=>{acknowledged.add(issue.index);renderAdvisories()}
 entry.after(keep)
}
function decode(buffer){
 const bytes=new Uint8Array(buffer)
 if(bytes[0]===255&&bytes[1]===254)return new TextDecoder('utf-16le').decode(bytes)
 if(bytes[0]===254&&bytes[1]===255)return new TextDecoder('utf-16be').decode(bytes)
 try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{return new TextDecoder('windows-1252').decode(bytes)}
}
function resetSource(){preservedPackage=null;packageCsvName=null;importedGridContent=null;showCsvSource(null,selectedCsvName,true);selectedTitle='Sem nome'}
async function selectTemplate(i){
 const [title,,source]=library[i]
 let text=source
 if(!i){
  const img=new Image();img.src=landscape;await img.decode()
  const canvas=document.createElement('canvas');canvas.width=900;canvas.height=380
  canvas.getContext('2d').drawImage(img,0,0)
  text+='\n\n'+contract.appendAttachmentDefinition('','baia','viagem.png','image/png',canvas.toDataURL())
 }
 resetSource();selectedTitle=title;setText('templateActiveName',title)
 setModel(text);renderAdvisories()
}
async function example(){
 await applyCsv(initialCsv);selectedCsvName='viajantes.csv'
 await selectTemplate(0)
}
function invalidate(){
 if(locked)return
 operation=null;document.title='WhatSend'
}
function matchRows(){
 const filter=$('#filter').value.trim()
 return filter?gridRecords().filter(row=>WhatSendExpression.evaluateFilterExpression(filter,norm(row))):gridRecords()
}
function summaries(){
 const rows=gridRecords(),cfg=config()
 let amount=rows.length
 try{
  amount=matchRows().length
  $('#filtered').classList.remove('error')
  setText('filtered',amount+' de '+rows.length+' contatos selecionados para o envio.')
 }catch(e){$('#filtered').classList.add('error');setText('filtered','Confira o filtro. '+e.message);amount='?'}
 setText('audience',amount+' contato'+(amount===1?'':'s')+' · '+(selectedCsvName||packageCsvName||'Planilha local'))
 setText('sessionName',active()?active().name+' · '+(active().ready?'Conectada':'Aguardando acesso'):'Conectar uma conta')
 setText('pace',cfg.MIN_DELAY_MS/1000+' a '+cfg.MAX_DELAY_MS/1000+' s · '+(cfg.RECIPIENT_INTERLEAVING_ENABLED?'Alternado':'Sequencial'))
}
function renderExpressions(source,data,missing){
 const options={
  sender:offline?'':senderInput.value,
  reserved:{ultimaconversa:'',remetente:offline?'':senderInput.value},
  recentConversationMinutes:config().RECENT_CONVERSATION_MINUTES,
  conversation:{capturedAt:new Date().toISOString(),lastMessageAt:''},
  onMissingVariable:field=>missing?.add(field)
 }
 return missing?applyTemplate(source,data,options):renderTemplatePreview(source,data,options)
}
function missingFiles(){
 return [...templateText.value.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map(m=>m[1]).filter(s=>!/^https?:|^data:/i.test(s)&&!previewAttachmentNames.has(s))
}
function decorate(postings){
 if(contactIndex>=gridRecords().length)contactIndex=0
 const row=currentContact(),name=displayName(row),count=gridRecords().length
 setText('name',count?name:'Sem contato')
 setText('avatar',count?name.split(/\s+/).map(s=>s[0]).slice(0,2).join('').toUpperCase():'?')
 setText('number',count?pretty(row):'Abrir planilha')
 setText('position',(count?contactIndex+1:0)+' / '+count)
 for(const b of all('[data-act=prev],[data-act=forward]'))b.disabled=count<2
 const items=postings.flatMap(p=>p.items)
 all('.wa-bubble').forEach((b,i)=>{
  const item=items[i],card=b.querySelector('.wa-media-card')
  if(card){
   const src=item.source.startsWith('data:')?item.source:embeddedFooter.split('[id='+item.source.slice(7)+']\n')[1]?.split('data=')[1]?.split('\n')[0]
   if(src&&/^data:(image\/(png|jpeg|webp|gif)|audio\/[\w.-]+);base64,/i.test(src)){
    const media=document.createElement(src.startsWith('data:image')?'img':'audio')
    media.src=src;media.alt=item.filename;media.controls=true;card.replaceChildren(media)
   }
  }
  b.insertAdjacentHTML('beforeend','<span class="stamp" aria-hidden="true">10:3'+Math.min(i,9)+' @CheckCheck@</span>')
 })
 const needs=contract.containsSenderMarker(templateText.value)
 visual('sender',!offline&&needs)
 const valid=contract.validateSender(senderInput.value)
 setText('senderReason',valid.valid?'Assinatura de '+valid.normalized:valid.error)
 setText('previewNote',needs&&(offline||!valid.valid)?'Sicrano é um remetente fictício.':'Prévia ilustrativa do WhatsApp')
 const missing=missingFiles()
 $('#templateBaseDirBox').hidden=offline||!missing.length
 $('#attachments').innerHTML=missing.length?'<span class="error">Anexo não localizado. Incorpore um arquivo de até 8 MiB. '+esc(missing.join(', '))+'</span>':''
 summaries()
}
function highlight(){
 if(lastInput!==templateText.value){acknowledged.clear();lastInput=templateText.value;invalidate()}
 const tokens=/(\$\{[^}\n]*\}|\$(?:diatarde|postagem|pause)\$|!\[[^\]\n]*\]\([^)]+\)|^\^{3,}$)/gim
 templateHighlight.innerHTML=templateText.value.split(tokens).map((v,i)=>i%2?`<mark class="${v.startsWith('!')?'media':/postagem|pause|\^/i.test(v)?'post':''}">${esc(v)}</mark>`:esc(v)).join('')+'\n'
 const n=templateText.value.length
 setText('characters',n+' caracteres')
 syncScroll()
}
function syncScroll(){
 templateHighlight.scrollTop=templateText.scrollTop
 templateHighlight.scrollLeft=templateText.scrollLeft
 preview.scrollTop=(preview.scrollHeight-preview.clientHeight)*templateText.scrollTop/Math.max(1,templateText.scrollHeight-templateText.clientHeight)
}
function replaceSelection(before,after,value){
 const t=templateText,start=t.selectionStart,end=t.selectionEnd,selection=t.value.slice(start,end)
 let text=value,offset=0,size=0
 if(value==null){
  const inner=selection.trim(),left=selection.indexOf(inner)
  const unwrap=inner.startsWith(before)&&inner.endsWith(after)&&inner.length>=before.length+after.length
  text=selection.slice(0,left)+(unwrap?inner.slice(before.length,-after.length):before+inner+after)+selection.slice(left+inner.length)
  offset=left+(unwrap?0:before.length);size=Math.max(0,inner.length-(unwrap?2*before.length:0))
 }else offset=text.length
 t.setRangeText(text,start,end,'end');t.focus();t.setSelectionRange(start+offset,start+offset+size)
 activePreviewBlock=previewBlocks().findLastIndex(b=>b.start<=t.selectionStart)
 renderAdvisories()
}
function renderModelTabs(){
 const blocks=previewBlocks()
 modelTabs.innerHTML=blocks.map((b,i)=>`<button class="wa-tab ${i===activePreviewBlock?'active':''}" aria-pressed="${i===activePreviewBlock}" data-act="tab" data-index="${i}">Modelo ${i+1}</button>${blocks.length>1?`<button aria-label="Excluir modelo ${i+1}" data-index="${i}" data-act="drop">@X@</button>`:''}`).join('')+'<button id="newTemplateTabButton" data-act="newtab" class="wa-tab-create" aria-label="Novo modelo" data-hint="Adicionar outro modelo">@Plus@ Novo modelo</button>'
}
function goTab(i){
 const b=previewBlocks()[i];activePreviewBlock=i;templateText.focus()
 templateText.setSelectionRange(b.start,b.end);renderPreview();renderModelTabs()
}
templateText.addEventListener('scroll',syncScroll)
senderInput.oninput=()=>{invalidate();renderPreview()}
$('#filter').oninput=()=>{invalidate();summaries()}
table.on('rowClick',(_,row)=>{contactIndex=Math.max(0,gridRecords().indexOf(row.getData()));renderPreview()})
table.on('dataChanged',invalidate)


// Comandos comuns e recuperação de arquivos. Os dados do protótipo têm espaço próprio.
function named(){
 return Object.keys(localStorage).filter(k=>k.startsWith(NAMED_KEY)).map(k=>k.slice(NAMED_KEY.length)).sort()
}
function libraryPanel(){
 const cards=library.map(([title,desc],i)=>option('sample',title,desc,i)).join('')
 dialog('Modelos de mensagem',`<p>Use um exemplo como ponto de partida ou recupere uma edição salva neste navegador.</p><div class="stack">${cards}</div>`+option('openLocal','Meus modelos salvos','Abrir ou excluir uma edição local.')+option('openMd','Abrir Markdown','Carregar um arquivo .md do dispositivo.'))
}
function savePanel(){
 dialog('Salvar edição',`<p>O rascunho é recuperado neste navegador. Baixe um pacote para levar os dados e a mensagem a outro dispositivo.</p>
 <label>Nome da edição<input id="saveName" maxlength="80" value="${esc($('#templateActiveName').textContent.replace(/\.(whatsend\.json|md)$/i,''))}"></label>
 ${button('named','@Save@ Salvar neste navegador')}
 <h3>Baixar arquivos</h3><div class="stack">${option('export','Pacote WhatSend',gridRecords().length?'Mensagem, anexos incorporados e contatos.':'Só o modelo, sem base CSV.')}
 ${option('md','Modelo de mensagem','Todas as abas e anexos em Markdown (.md).')}
 ${option('csv','Contatos','Planilha CSV em UTF-8.')}</div>`)
}
function namedPanel(){
 const names=named()
 dialog('Edições neste navegador',`<p>${names.length} de 10 edições. O rascunho automático fica separado.</p><div class="stack">`+names.map((n,i)=>`<div class="line">${button('load'+i,esc(n),'secondary')}${button('remove'+i,'Excluir','danger')}</div>`).join('')+'</div>',button('save','Salvar edição'))
}
function toolsPanel(){
 dialog('Mais opções',$('#controls').innerHTML)
 if(fixedOffline)$('.dialogbody [data-act=mode]').remove()
}
function help(){
 dialog('Guia de edição',`<p>Comece em Contatos. Cadastre um nome e um telefone por linha ou abra um CSV. Só use contatos que autorizaram a comunicação.</p>
 <p>Em Mensagem, escolha Variável para personalizar o texto. Troque o contato acima da prévia para conferir os valores. Um clipe incorpora um anexo. A marca <code>$postagem$</code> separa os balões.</p>
 <p>Abra Arquivos para importar modelos, salvar ou recuperar uma edição. O pacote .whatsend.json mantém mensagem e dados juntos.</p>
 <p>Em Avançado, insira funções e condições. Cada modelo alternativo começa após uma linha com <code>^^^</code>. Use <code>${esc('${'+'nome}')}</code> para o nome e <code>$diatarde$</code> para saudar de acordo com a hora.</p>
 <p>${offline?'O editor offline não envia mensagens. Exporte o pacote e abra no executor.':'Revisar envio mostra destinatários, sessão e opções antes da confirmação. O protótipo só simula a campanha.'}</p>`+$('.syntax-details').outerHTML+
 '<p>Atalhos disponíveis no editor</p><small>Ctrl + B para negrito, Ctrl + I para itálico, Ctrl + S para salvar e Esc para fechar um painel ou sair da ampliação.</small>'+$('.template-card>.hint:last-of-type')?.innerHTML)
}
function filterPanel(){
 const options=arr=>arr.map(k=>'<option>'+esc(k)+'</option>').join('')
 dialog('Selecionar destinatários',`<p>Filtre pela informação de uma coluna. Deixe o filtro vazio para usar toda a lista.</p>
 <div class="fieldrow"><label>Coluna<select id="column">${options(headers)}</select></label><label>Comparação<select id="operator">${options(['=','!=','>','>=','<','<='])}</select></label></div>
 <label>Valor<input id="value" list="values"></label><datalist id="values"></datalist>
 <details><summary>Expressão detalhada</summary><label>Filtro<input id="expression" value="${esc($('#filter').value)}"></label><small>Exemplo com duas condições <code>destino=Paraty &amp;&amp; nome!=Ana</code></small></details>
 <div id="matches" class="note"></div>`,button('clearFilter','Limpar','secondary')+button('applyFilter','Aplicar filtro'))
 const previewMatches=()=>{
  const v=$('#expression').value.trim()
  try{const rows=gridRecords().filter(r=>!v||WhatSendExpression.evaluateFilterExpression(v,norm(r)))
   setText('matches',rows.length+' selecionados · '+rows.slice(0,5).map(displayName).join(', '));$('[data-act=applyFilter]').disabled=false
  }catch(e){setText('matches',e.message);$('[data-act=applyFilter]').disabled=true}
 }
 function build(){
  const v=$('#value').value
  $('#expression').value=v?$('#column').value+$('#operator').value+JSON.stringify(v):''
  previewMatches()
 }
 function suggest(){ $('#values').innerHTML=options([...new Set(gridRecords().map(r=>r[$('#column').value]))].slice(0,100)) }
 $('#column').onchange=()=>{suggest();build()};$('#operator').onchange=build;$('#value').oninput=build
 $('#expression').oninput=previewMatches;suggest();previewMatches()
}
function chooseContact(){
 if(!gridRecords().length){navigate('people');return}
 dialog('Ver mensagem de…','<label>Buscar contato<input id="searchPerson" type="search" placeholder="Nome ou telefone"></label><div class="stack" id="choices"></div>')
 function list(){
  const search=$('#searchPerson').value.toLowerCase()
  $('#choices').innerHTML=gridRecords().map((r,i)=>[r,i]).filter(([r])=>(displayName(r)+phone(r)).toLowerCase().includes(search)).slice(0,80).map(([r,i])=>option('contact',displayName(r),pretty(r),i)).join('')||'<p>Nenhum contato encontrado.</p>'
 }
 $('#searchPerson').oninput=list;list()
}
function switchMode(){
 dialog('Modo de uso',`<p>O mesmo rascunho acompanha a troca de modo. Este protótipo funciona sem rede.</p>
 ${fixedOffline?'':option('server','Servidor simulado','Revise e acompanhe um envio fictício. Nenhuma mensagem é transmitida.')}
 ${option('offline','Editor offline','Prepare arquivos e dados localmente. Sem conexão ou envio.') }`)
}
function setMode(next){
 if(locked||(!next&&fixedOffline))return
 closePanel();offline=next;invalidate();mode()
}
function view(btn,id){
 const card=byId(id)
 const expanded=card.classList.toggle('big')
 btn.innerHTML=expanded?'@Minimize2@':'@Maximize2@'
 btn.ariaLabel=expanded?'Voltar à tela dividida':'Ampliar '+(id==='chat'?'prévia':'editor')
 btn.dataset.hint=btn.ariaLabel
 for(const el of all('header,.legal,.heading,.summaries,#statusline,.split>section'))if(el!==card)el.inert=expanded
 if(expanded&&id==='composer')templateText.focus()
}
function attachOffline(){
 // O modelo HTML inicial antecede qualquer dado digitado. Nenhum rascunho entra no download.
 const source=originalDocument.replace('data-edition="demo"','data-edition="offline"')
 if(!source.includes('data-edition="offline"'))throw Error('O arquivo local está indisponível.')
 download('WhatSender-Editor-0.4.5-beta-prototipo.html',source,'text/html;charset=utf-8')
 closePanel();notify('Editor offline preparado. Confira os downloads do navegador.')
}
function showSessions(){
 dialog('Sessões do WhatsApp','<p>Simulação local. Escolha uma conta para a campanha.</p>'+sessions.map((s,i)=>`<div class="stack note"><strong>${esc(s.name)} ${i===activeSession?' · Selecionada':''}</strong><small>${s.ready?'Conectada · '+s.phone:'Autenticação pendente'}</small><div class="line">
 ${i===activeSession&&s.ready?'':`<button class="secondary" data-act="activate" data-index="${i}">${s.ready?'Usar sessão':'Conectar'}</button>`}
 <button data-act="rename" data-index="${i}">Renomear</button><button class="danger" data-act="removeSession" data-index="${i}">Remover</button></div></div>`).join(''),button('create','@Plus@ Criar sessão'))
}
function editSession(i){
 dialog(i<0?'Nova sessão':'Renomear sessão',`<label>Nome da sessão<input id="newName" value="${esc(sessions[i]?.name)}" placeholder="Exemplo: Atendimento" maxlength="40"></label>`,back+`<button class="primary" data-act="saveSession" data-index="${i}">Salvar sessão</button>`)
}
function connect(i){
 const s=sessions[i]
 if(!s.ready){
  dialog('Conectar '+s.name,'<p>No WhatsApp, abra Aparelhos conectados e selecione Conectar aparelho. Aqui o acesso é simulado e não existe código real para ler.</p><div class="note">@QrCode@ Aguardando autenticação simulada</div>',back+`<button class="primary" data-act="auth" data-index="${i}">Simular conexão</button>`)
 }else{activeSession=i;invalidate();summaries();closePanel();notify('Sessão selecionada. '+s.name)}
}
function configPanel(scope='run'){
 const fields=Object.entries(rules).sort(([k,a],[l,b])=>a.groupOrder-b.groupOrder||(k==='MIN_DELAY_MS'?-1:l==='MIN_DELAY_MS'?1:0))
 const cfg=Object.assign(Object.fromEntries(Object.entries(rules).map(([k,v])=>[k,v.default])),scope==='global'?{}:prefs.global,scope==='run'?active()?.params:{})
 const groups=[...new Set(fields.map(([,f])=>f.group))]
 const saved=scope==='session'?active()?.params:prefs[scope]
 function field([k,f]){
  const v=saved?.[k]
  const input=f.type==='boolean'?`<select data-setting="${k}"><option value="">Herdar (${cfg[k]?'sim':'não'})</option><option value="true" ${v===true?'selected':''}>Sim</option><option value="false" ${v===false?'selected':''}>Não</option></select>`:`<input type="number" data-setting="${k}" step="${f.type==='number'?'any':'1'}" min="${f.min??0}" max="${f.max??99999999}" value="${v??''}" placeholder="Herdar · ${cfg[k]}">`
  return `<label>${esc(f.label)}${input}</label>`
 }
 dialog('Configurações de envio',`<p>Valores da execução têm prioridade sobre os da sessão e os globais. Deixe em branco para herdar. Mil milissegundos equivalem a um segundo.</p>
 <label>Aplicar ajustes em<select id="scope"><option value="run">Esta execução</option><option value="session" ${active()?'':'disabled'}>Sessão · ${esc(active()?.name)}</option><option value="global">Todas as sessões</option></select></label>
 ${groups.map((g,i)=>`<details ${i===0?'open':''}><summary>${esc(g)}</summary><div class="stack">${fields.filter(([,f])=>f.group===g).map(field).join('')}</div></details>`).join('')}
 <details><summary>Histórico e retentativas</summary><label><input type="checkbox" id="force" ${force?'checked':''}>Ignorar histórico neste envio</label>
 <p>Números inválidos continuam bloqueados. Limpar remove apenas o histórico simulado desta sessão.</p>${button('clearHistory','Limpar histórico','danger')}</details>
 <details><summary>Cenários de teste do protótipo</summary><label>Próxima execução<select id="fault"><option value="">Fluxo normal</option><option value="pre">Erro antes do primeiro envio</option><option value="lookup">Falha ao consultar número</option><option value="partial">Falha de uma postagem</option><option value="disconnect">Perda de conexão</option><option value="voice">Falha de voz e áudio comum</option></select></label></details>`,back+button('applySettings','Aplicar ajustes'))
 $('#scope').value=scope;$('#scope').onchange=e=>configPanel(e.target.value);$('#fault').value=demoFault
}
let force=false
function applySettings(){
 const scope=$('#scope').value,next={}
 for(const el of all('[data-setting]')){
  if(el.value==='')continue
  const k=el.dataset.setting,f=rules[k]
  if(!el.checkValidity()){el.closest('details').open=true;el.reportValidity();return}
  next[k]=f.type==='boolean'?el.value==='true':Number(el.value)
 }
 const cfg=Object.assign(Object.fromEntries(Object.entries(rules).map(([k,v])=>[k,v.default])),scope==='global'?next:prefs.global,scope==='session'?next:active()?.params,scope==='run'?next:prefs.run)
 for(const [k,f] of Object.entries(rules)){
  if((f.greaterThan&&cfg[k]<cfg[f.greaterThan]+(f.minDifference||1)&&!(f.allowEqualWhenZero&&cfg[k]===0&&cfg[f.greaterThan]===0))||(f.greaterThanOrEqual&&cfg[k]<cfg[f.greaterThanOrEqual]))return notify('Ajuste '+f.label+'. Confira o intervalo mínimo e máximo.')
 }
 if(cfg.RECIPIENT_INTERLEAVING_GROUP_SIZE>cfg.RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE)return notify('O grupo ultrapassa o teto configurado.')
 if(scope==='session')active().params=next;else prefs[scope]=next
 force=$('#force').checked;demoFault=$('#fault').value;invalidate();summaries();closePanel();notify('Configurações aplicadas à simulação.')
}
function updatePanel(){
 dialog('Atualizar',`<p>Simulação. Atualizações podem causar incompatibilidade. Salve a edição antes de continuar.</p>
 <div class="note pending" id="versions">Verificando WhatSend e whatsapp-web.js…</div>
 <div class="stack">${['Somente whatsapp-web.js','Todas as dependências','Software oficial','Reverter a última atualização'].map((t,i)=>`<label class="choice"><input type="radio" name="upgrade" value="${i}">${t}</label>`).join('')}</div>`,back+button('upgrade','Confirmar atualização'))
 $('[data-act=upgrade]').disabled=true
 for(const r of all('[name=upgrade]'))r.onchange=()=>{$('[data-act=upgrade]').disabled=false}
 const query=setTimeout(()=>{$('#versions').classList.remove('pending');setText('versions','WhatSend · versão de exemplo disponível. whatsapp-web.js · atualizado na simulação.')},650)
 dialogCleanup=()=>clearTimeout(query)
}


// A simulação usa o avaliador, plano de postagens e alternância do produto.
// A camada de transporte só registra acontecimentos locais em memória.
const stripPause=text=>text.replace(/^[ \t]*\$pause\$[ \t]*$/gm,'')
function plan(source,row,missing=new Set()){
 const text=renderExpressions(source,norm(row),missing)
 const chunks=WhatSendPostingLayout.splitPostingContent(WhatSendPostingLayout.replaceDayPeriodMarkers(text))
 const parts=[]
 for(const chunk of chunks){
  const clean=stripPause(chunk).trim()
  if(clean.includes('$pause$')||(/\$pause\$/.test(chunk)&&!/^(\s*\$pause\$)|(\$pause\$\s*)$/m.test(chunk)))throw Error('Use $pause$ em uma linha separada entre postagens.')
  if(chunk.trimStart().startsWith('$pause$')&&parts.length)parts.at(-1).pauseAfter=true
  if(!clean)continue
  const content=WhatSendPostingLayout.parsePostingParts(clean)
  const items=WhatSendPostingLayout.planPosting(content,p=>previewMedia(p).type==='audio')
  for(const entry of items)parts.push(entry.type==='text'?entry:previewMedia(entry))
  if(chunk.trimEnd().endsWith('$pause$')&&parts.length)parts.at(-1).pauseAfter=true
 }
 if(!parts.length)throw Error('Inclua uma mensagem no modelo.')
 return parts
}
function prerequisites(){
 const cfg=config()
 if(!active()?.ready)throw Error('Selecione uma sessão conectada para continuar.')
 if(!validateGrid())throw Error('Corrija a planilha em Contatos. '+csvStatus.textContent)
 const rows=matchRows()
 if(!rows.length)throw Error('Não há destinatários. Adicione contatos ou confira o filtro.')
 const text=templateText.value
 if(contract.containsSenderMarker(text)&&!contract.validateSender(senderInput.value).valid)throw Error(contract.validateSender(senderInput.value).error)
 if(missingFiles().some(s=>s.startsWith('@embed:')||!/^([a-z]:[\\/]|\/)/i.test(mediaRoot)))throw Error('Confira os anexos ausentes e informe a pasta de referência.')
 const models=previewBlocks().map(b=>text.slice(b.start,b.end).trim())
 if(models.length>1&&models.some(m=>m.length<cfg.TEMPLATE_VARIANT_MIN_LENGTH))throw Error('Cada modelo alternativo precisa de pelo menos '+cfg.TEMPLATE_VARIANT_MIN_LENGTH+' caracteres. Revise as abas ou altere o limite nas configurações.')
 const missing=new Set()
 for(const model of models)plan(model,rows[0],missing)
 return {cfg,rows,models,missing,issues:inspectTemplateSyntax(text)}
}
function review(){
 if(offline||locked)return
 try{
  const {rows,models,cfg,missing,issues}=prerequisites()
  const editorial=WhatSendAdvisory.analyzeTemplate(templateText.value).some(i=>i.severity==='error')
  const summary=[['Sessão',active().name+' · '+active().phone],['Base',selectedCsvName||packageCsvName||'Planilha local'],['Filtro',$('#filter').value||'Todos os contatos'],['Modelo',$('#templateActiveName').textContent+' · '+models.length+' aba(s)'],['Intervalo',cfg.MIN_DELAY_MS/1000+' a '+cfg.MAX_DELAY_MS/1000+' segundos'],['Histórico',force?'Ignorar registros anteriores':'Evitar mensagens repetidas']]
  if(contract.containsSenderMarker(templateText.value))summary.push(['Remetente',contract.normalizeSender(senderInput.value)])
  dialog('Revisar envio',`<div class="note"><strong>Simulação com ${rows.length} contato(s)</strong><p>Nada será enviado. A simulação usa tempos reduzidos.</p></div>
   <div class="stack">${summary.map(([k,v])=>`<div><small>${k}</small>${esc(v)}</div>`).join('')}</div>
   <details><summary>Conferir destinatários e mensagens</summary>${rows.map((row,i)=>`<details><summary>${esc(displayName(row))} · ${esc(pretty(row))}</summary>${models.map((m,n)=>`<p>Modelo ${n+1}</p><code>${esc(renderExpressions(m,norm(row)))}</code>`).join('')}</details>`).join('')}</details>
   ${missing.size?'<p class="error">Sem valor disponível. Estes campos ficarão vazios na simulação. '+esc([...missing].join(', '))+'</p>':''}
   ${issues.map(issue=>'<p class="error">Linha '+issue.line+' · '+esc(issue.message)+'</p>').join('')}
   ${editorial||issues.length||missing.size?'<label class="error"><input id="editorial" type="checkbox">Conferi os avisos da mensagem e quero prosseguir.</label>':''}
   <label><input id="consent" type="checkbox">Estou usando dados fictícios ou contatos que autorizaram a comunicação.</label>`,back+button('start','@Send@ Simular envio'))
  const agree=()=>{$('[data-act=start]').disabled=!$('#consent').checked||Boolean(editorial&&!$('#editorial').checked)}
  for(const c of all('#consent,#editorial'))c.onchange=agree
  agree()
 }catch(e){
  dialog('Antes de continuar','<p class="error">'+esc(e.message)+'</p>'+option('write','Revisar mensagem')+option('people','Conferir contatos')+option('session','Conferir sessão'))
 }
}
const operations=[]
const percent=op=>Math.floor(100*(op.sent+op.skipped+op.failed)/op.total)
function log(message){
 const op=operation
 op.log.unshift(new Date().toLocaleTimeString('pt-BR')+' · '+message)
 const pc=percent(op)
 document.title=pc+'% '+op.status+' — WhatSend'
 $('#progress').value=pc;visual('progress',locked)
 if($('#stats')){
  setText('state',op.status+' · '+pc+'%');setText('stats',op.sent+' enviados · '+op.skipped+' pulados · '+op.failed+' erros · '+op.total+' contatos')
  $('#bar').value=pc;$('#events').innerHTML=op.log.slice(0,120).map(s=>'<p>'+esc(s)+'</p>').join('')
 }
}
function renderLog(){
 const op=operation||operations[0]
 $('#activity').innerHTML=op?`<div class="line"><h2 id="state">${esc(op.status)} · ${percent(op)}%</h2>${locked?button('stop','Interromper envio','dangerbtn'):button('write','Voltar ao editor','secondary')}</div>
 <small>${esc(op.name)} · ${esc(op.id)} · ${esc(op.date)}</small><progress id="bar" aria-label="Destinatários processados" max="100" value="${percent(op)}"></progress>
 <p id="stats" role="status">${op.sent} enviados · ${op.skipped} pulados · ${op.failed} erros · ${op.total} contatos</p>
 ${locked?'<p>Durante a campanha, a edição fica bloqueada. Se um anexo demorar, mantenha a aba do WhatsApp Web visível no executor.</p>':''}
 <div class="line"><h3>Registro da simulação</h3>${button('report','Baixar registro','secondary')}</div>
 <div class="log" id="events">${op.log.slice(0,120).map(s=>'<p>'+esc(s)+'</p>').join('')}</div>`:'<div class="note">Nenhuma campanha simulada. Revise uma mensagem para começar.</div>'+button('write','Criar campanha')
 if(!locked)$('#activity').insertAdjacentHTML('beforeend',operations.slice(1).map((o,i)=>option('past',o.name+' · '+o.status,o.date,i+1)).join('')+updates.map(u=>'<p>'+esc(u)+'</p>').join(''))
}
function lock(value){
 locked=value
 for(const el of all('nav button:not([data-page=activity]),.mode,[data-act=more],.legal button'))el.disabled=value
 if(value)navigate('activity')
}
async function simulate(){
 if(offline||locked||!$('#consent')?.checked||!panel.open||$('[data-act=start]').disabled)return
 const {rows,cfg,models,missing}=prerequisites()
 closePanel()
 const op=operation={id:crypto.randomUUID().slice(0,8),date:new Date().toLocaleString('pt-BR'),name:active().name,status:'Preparando',total:rows.length,sent:0,skipped:0,failed:0,log:[],stop:false}
 operations.unshift(op);lock(true);log('Iniciando simulação. Nenhum envio real.')
 const fault=demoFault;demoFault=''
 const previous=historyBySession.get(active())||[];historyBySession.set(active(),previous)
 try{
  await wait(300);if(op.stop)return
  op.status='Validando';log('Conferindo lista, sessão, modelos e anexos…')
  if(cfg.TEMPLATE_VARIANT_RANDOMIZATION_ENABLED)for(let n=models.length-1;n>0;n--){const j=Math.floor(Math.random()*(n+1));[models[n],models[j]]=[models[j],models[n]]}
  const jobs=rows.map((row,i)=>({i,row,cursor:0,model:models[i%models.length],items:plan(models[i%models.length],row,missing)}))
  if(missing.size)log('Campos sem valor · '+[...missing].join(', '))
  await wait(300);if(op.stop)return
  if(fault==='pre')throw Error('Pré-validação simulada falhou. Verifique os arquivos e tente novamente.')
  if(fault==='disconnect'){
   log('Conexão interrompida. Aguardando reconciliação da simulação.');await wait(950)
   if(op.stop)return
   log('Conexão restabelecida. Campanha recuperada.')
  }
  op.status='Enviando';log('Verificando os números e o histórico da sessão.')
  const alternate=cfg.RECIPIENT_INTERLEAVING_ENABLED
  await runRecipientScheduler(jobs,{
   groupSize:alternate?cfg.RECIPIENT_INTERLEAVING_GROUP_SIZE:1,maxGroupSize:cfg.RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE,
   itemsPerTurn:alternate?cfg.RECIPIENT_MESSAGES_PER_TURN:100,delayEnabled:cfg.RECIPIENT_MESSAGE_DELAY_ENABLED,
   delayMs:Math.min(500,cfg.RECIPIENT_MESSAGE_DELAY_MS/40),shouldInterrupt:()=>op.stop,
   async sendNext(job){
    const {row,items,model}=job,number=digits(row),name=displayName(row)
    if(!job.cursor){
     log(name+' · Consultando número e histórico…');await wait(Math.min(450,100+cfg.MIN_DELAY_MS/50))
     if(op.stop)return {done:true}
     if(!/^55\d{10,11}$/.test(number)||(!job.i&&fault==='lookup')){
      op.failed++;log(name+' · Número inválido ou indisponível. Nenhum item enviado.');return {done:true}
     }
     if(!force&&previous.some(r=>number===r.number&&Date.now()-r.at<=cfg.RESEND_AFTER_HOURS*3600000&&
       (r.model===model?0:Math.max(r.model.length,model.length)>5000?100:calculateDifferencePercent(r.model,model))<cfg.MESSAGE_DIFF_THRESHOLD_PERCENT)){
      op.skipped++;log(name+' · Pulado por mensagem semelhante no período protegido.');return {done:true}
     }
    }
    const item=items[job.cursor]
    log(name+' · '+({audio:'Voz',text:'Texto',document:'Documento',image:'Imagem'}[item.type]||'Anexo')+' '+(job.cursor+1)+' de '+items.length)
    await wait(240)
    if(op.stop)return {done:true}
    if(!job.i&&((fault==='partial'&&job.cursor===Math.min(1,items.length-1))||(fault==='voice'&&item.type==='audio'))){
     const type=item.type==='text'?'MESSAGE':'MEDIA'
     for(let attempt=2;attempt<=cfg[type+'_SEND_RETRIES']&&!op.stop;attempt++){
      log(name+' · Tentativa '+attempt);await wait(Math.min(320,cfg[type+'_SEND_RETRY_MAX_DELAY_MS']/25,cfg[type+'_SEND_RETRY_DELAY_MS']*2**(attempt-2)/25))
     }
     if(op.stop)return {done:true}
     if(fault==='partial'){op.failed++;log(name+' · Falha após '+job.cursor+' itens. Sequência encerrada.');return {done:true}}
     log(name+' · Voz indisponível. Envio simulado como áudio comum.')
    }
    const done=++job.cursor===items.length
    if(done){op.sent++;previous.push({number,model,at:Date.now()});log(name+' · Todos os itens confirmados na simulação. Sem evidência de entrega.')}
    return {done,pauseAfter:alternate&&item.pauseAfter}
   }
  })
  if(!op.stop)op.status='Concluído'
 }catch(e){op.status='Erro';log(e.message)}
 finally{
  if(op.stop){op.status='Interrompendo';log('Finalizando o item em andamento.');await wait(200);op.status='Interrompido'}
  lock(false);log('Fim da simulação · '+op.status);force=false;renderLog()
 }
}


// O roteador mantém os diálogos e os comandos acessíveis nos dois formatos.
async function handle(action,btn,index){
 if(locked&&!['stop','report','theme','close','help'].includes(action))return
 const go=target=>{closePanel();navigate(target)}
 const toggle=el=>{el.hidden=!el.hidden;btn.setAttribute('aria-expanded',String(!el.hidden))}
 switch(action){
 case 'close':closePanel();break
 case 'more':toolsPanel();break
 case 'mode':switchMode();break
 case 'offline':setMode(true);break
 case 'server':setMode(false);break
 case 'download':attachOffline();break
 case 'theme':{
  const dark=document.documentElement.classList.toggle('dark')
  btn.innerHTML=dark?'@Sun@':'@Moon@'
  try{localStorage.setItem(STORAGE_KEY+'.theme',dark?'dark':'light')}catch{}
  break
 }
 case 'help':help();break
 case 'legal':
  dialog('Licença e atribuições',$('.license').innerHTML+$('footer').innerHTML+'<details><summary>Recursos da interface</summary><p>Lucide · ISC. Font Awesome Free · CC BY 4.0. Game Icons · CC BY 3.0. Streamline Sharp · CC BY 4.0. Tabulator · MIT.</p><code>'+$('#thirdPartyLicenses').textContent+'</code></details>', '',true);break
 case 'library':libraryPanel();break
 case 'sample':
  dialog('Usar este modelo?',`<p>${esc(library[index][0])}. Substitui todas as abas e anexos. Seus contatos serão mantidos.</p><code>${esc(library[index][2])}</code>`,back+`<button class="primary" data-act="applySample" data-index="${index}">Usar modelo</button>`);break
 case 'applySample':btn.disabled=true;await selectTemplate(index);go('write');break
 case 'write':case 'people':go(action);break
 case 'save':savePanel();break
 case 'named':{
  const name=$('#saveName').value.trim()
  if(!/^[\p{L}\p{N}._ -]{1,80}$/u.test(name)||name.toLowerCase()==='.autosave')return notify('Escolha outro nome. Use letras, números, espaços, pontos, hífens ou sublinhados.')
  if(!named().includes(name)&&named().length>=10)return notify('Você já tem 10 edições. Exclua uma ou salve com um nome existente.')
  if(named().includes(name)&&!confirm('Substituir a edição salva com esse nome?'))return
  localStorage.setItem(NAMED_KEY+name,JSON.stringify(localSnapshot()));setText('templateActiveName',name);closePanel();notify('Edição salva neste dispositivo.');break
 }
 case 'openLocal':namedPanel();break
 case 'openMd':go('write');click('openTemplateButton');break
 case 'md':closePanel();click('saveTemplateButton');break
 case 'csv':go('people');click('saveCsv');break
 case 'export':go('write');click('savePackageButton');break
 case 'expand':view(btn,'composer');break
 case 'zoom':view(btn,'chat');break
 case 'files':toggle(docs);break
 case 'express':toggle(advanced);break
 case 'formulas':formulaPanel();break
 case 'useFormula':{
  const text=$('#formula').value
  if(!text.trim()||inspectTemplateSyntax(text).length)return notify('Revise as chaves e os argumentos da expressão.')
  closePanel();replaceSelection('','',text);break
 }
 case 'choose':chooseContact();break
 case 'mobilePreview':
  if(page!=='write')navigate('write')
  $('#chat').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'})
  $('#who').focus({preventScroll:true});break
 case 'prev':case 'forward':case 'contact':
  contactIndex=action==='contact'?index:(contactIndex+(action==='prev'?-1:1)+gridRecords().length)%gridRecords().length
  closePanel();preview.classList.add('changed');renderPreview();setTimeout(()=>preview.classList.remove('changed'),350);break
 case 'tab':goTab(index);break
 case 'newtab':{
  if(!templateText.value.trim())return notify('Escreva a primeira mensagem antes de adicionar outra.')
  dialog('Novo modelo','<p>O envio alterna as versões entre os contatos. Cada versão deve ter pelo menos '+config().TEMPLATE_VARIANT_MIN_LENGTH+' caracteres.</p>',back+button('duplicate','Duplicar modelo'));break
 }
 case 'duplicate':{
  const blocks=previewBlocks(),b=blocks[activePreviewBlock]
  templateText.value+='\n\n^^^\n\n'+templateText.value.slice(b.start,b.end).trim()
  closePanel();renderAdvisories();goTab(blocks.length);break
 }
 case 'drop':
  if(confirm('Excluir o modelo '+(index+1)+'?')){
   templateText.value=previewBlocks().filter((_,i)=>i!==index).map(b=>templateText.value.slice(b.start,b.end).trim()).join('\n\n^^^\n\n')
   activePreviewBlock=0;renderAdvisories();goTab(0)
  }break
 case 'column':closePanel();replaceSelection('','','${'+headers[index]+'}');break
 case 'filter':filterPanel();break
 case 'applyFilter':case 'clearFilter':
  $('#filter').value=action==='clearFilter'?'':$('#expression').value;invalidate();summaries();closePanel();break
 case 'session':showSessions();break
 case 'rename':editSession(index);break
 case 'create':editSession(-1);break
 case 'saveSession':{
  const name=$('#newName').value.trim()
  if(!name||sessions.some((s,i)=>i!==index&&s.name.toLowerCase()===name.toLowerCase()))return notify('Digite um nome diferente para esta sessão.')
  if(index===-1)sessions.push({name,ready:false,phone:'(11) 90000-0000'})
  else sessions[index].name=name
  invalidate();summaries();showSessions();break
 }
 case 'removeSession':
  if(confirm('Remover a sessão '+sessions[index].name+' da simulação?')){
   const current=active();sessions.splice(index,1);activeSession=Math.max(0,sessions.indexOf(current))
   invalidate();summaries();showSessions()
  }break
 case 'activate':connect(index);break
 case 'auth':sessions[index].ready=true;connect(index);break
 case 'config':configPanel();break
 case 'applySettings':applySettings();break
 case 'clearHistory':
  if(confirm('Limpar o histórico simulado desta sessão?')){historyBySession.delete(active());invalidate();notify('Histórico de reenvio limpo.')}break
 case 'review':review();break
 case 'start':await simulate();break
 case 'stop':if(locked&&!operation.stop){operation.stop=true;btn.disabled=true;operation.status='Interrupção solicitada';log('Interrupção solicitada.')}break
 case 'past':dialog('Registro da campanha',operations[index].log.map(s=>'<p>'+esc(s)+'</p>').join(''));break
 case 'report':download('simulacao.json',JSON.stringify(operation||operations[0],null,2),'application/json');break
 case 'update':updatePanel();break
 case 'upgrade':{
  const choice=$('[name=upgrade]:checked')?.parentElement.textContent
  if(!choice)return
  btn.disabled=true;btn.textContent='Simulando…';await wait(650);updates.unshift('Atualização simulada · '+choice);go('activity');break
 }
 case 'shutdown':
  dialog('Desligar o servidor simulado?','<p>O rascunho fica neste navegador. Você poderá reabrir a simulação depois.</p>',back+button('disconnect','Desligar','dangerbtn'));break
 case 'disconnect':
  closePanel();activeSession=-1;invalidate();setMode(true);notify('Simulação encerrada. O editor offline continua disponível.');break
 default:{
  const match=/^(load|remove)(\d+)$/.exec(action)
  if(!match)return
  const name=named()[Number(match[2])]
  if(match[1]==='remove'){if(confirm('Excluir '+name+'?'))localStorage.removeItem(NAMED_KEY+name);namedPanel()}
  else if(confirm('Substituir a edição atual por '+name+'?')){
   const state=JSON.parse(localStorage.getItem(NAMED_KEY+name))
   if(!state||state.version!==1||!Array.isArray(state.headers)||!WhatSendCsv.validateHeaders(state.headers).ok||!Array.isArray(state.records)||typeof state.template!=='string')throw Error('Edição salva inválida.')
   await applySnapshot(state);setText('templateActiveName',name);go('write')
  }
 }
 }
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button')
 if(!btn||btn.disabled)return
 const act=btn.dataset.act
 if(btn.dataset.page){navigate(btn.dataset.page);return}
 if(act)handle(act,btn,Number(btn.dataset.index)).then(()=>{
  if(['applySettings','saveSession','removeSession','auth','activate','disconnect'].includes(act))saveSimulator()
 }).catch(error=>{btn.disabled=false;notify('Não foi possível concluir. '+error.message)})
})
$('#saveTemplateLocalButton').dataset.act='save';$('#openLocalSavesButton').dataset.act='openLocal'
function intercept(id,fn){
 byId(id).addEventListener('click',event=>{event.stopImmediatePropagation();fn()},true)
}
intercept('insertVariableExpressionButton',()=>{
 dialog('Personalizar a mensagem','<p>Escolha a coluna que será substituída pelos dados de cada pessoa.</p><div class="stack">'+headers.map((h,i)=>option('column',h,currentContact()[h]||'Exemplo indisponível',i)).join('')+'</div>')
})
intercept('insertEmojiButton',()=>{
 dialog('Escolher emoji','')
 $('.dialogbody').append(emojiMenu);emojiMenu.classList.add('open')
 dialogCleanup=()=>{emojiMenu.classList.remove('open');$('#insertEmojiButton').after(emojiMenu)}
})
emojiMenu.addEventListener('click',()=>{closePanel();templateText.focus()})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  hideGuiTooltip()
  if(!panel.open)$('.big .cardhead [data-act=expand],.big .cardhead [data-act=zoom]')?.click()
 }
 if(locked||panel.open||!(e.ctrlKey||e.metaKey)||e.isComposing)return
 const key=e.key.toLowerCase()
 if(key==='s'){e.preventDefault();savePanel()}
 if(e.target===templateText&&['b','i'].includes(key)){e.preventDefault();const tag=key==='b'?'*':'_';replaceSelection(tag,tag)}
})
project()
if(fixedOffline)$('.mode').disabled=true
$('[data-act=theme]').innerHTML=document.documentElement.classList.contains('dark')?'@Sun@':'@Moon@'


// Configurações e sessões fictícias não compartilham o armazenamento do produto.
function saveSimulator(){
 if(fixedOffline)return
 try{
  localStorage.setItem(STORAGE_KEY+'.sim',JSON.stringify({version:1,sessions,activeSession,global:prefs.global}))
 }catch{notify('As opções da simulação ficam disponíveis somente nesta aba.')}
}
function restoreSimulator(){
 try{
  const data=JSON.parse(localStorage.getItem(STORAGE_KEY+'.sim'))
  if(data?.version!==1||!Array.isArray(data.sessions)||!Number.isInteger(data.activeSession))return
  if(!data.sessions.every(s=>typeof s?.name==='string'&&typeof s.ready==='boolean'))return
  const validSettings=values=>Object.entries(values||{}).every(([key,value])=>Object.hasOwn(rules,key)&&typeof value===typeof rules[key].default)
  if(!validSettings(data.global)||!data.sessions.every(s=>validSettings(s.params)))return
  sessions=data.sessions;activeSession=data.activeSession;prefs.global=data.global||{}
 }catch{notify('Não foi possível restaurar as sessões fictícias.')}
}
function formulaPanel(){
 const catalog=[
 ['moeda','Formatar em reais'],['decimal','Formatar decimal'],['numero','Ler um número'],['round','Arredondar'],['ceil','Arredondar para cima'],['floor','Arredondar para baixo'],['int','Manter a parte inteira'],['digito1','Separar um dígito verificador'],['digito2','Separar dois dígitos verificadores'],
 ['media','Calcular a média'],['min','Menor valor'],['max','Maior valor'],['vazio','Campo vazio'],['isnum','É número'],['isfloat','É decimal'],['isint','É inteiro'],['isbool','É lógico'],['istrue','É verdadeiro'],['istring','É texto'],
 ['if','Escolher entre dois resultados'],['and','Todas as condições'],['or','Qualquer condição'],['xor','Condições exclusivas'],['emconversa','Verificar conversa recente']
 ]
 dialog('Montar uma expressão',`<p>Escolha uma função e ajuste o exemplo. A prévia usa os dados de ${esc(displayName(currentContact()))}.</p>
 <label>Função<select id="functionName">${catalog.map(([key,label])=>`<option value="${key}">${label} · $.${key}</option>`).join('')}</select></label>
 <label>Expressão<input id="formula" spellcheck="false"></label>
 <small>Colunas disponíveis · ${esc(headers.join(', '))}</small>
 <div class="note" id="calculated" role="status"></div>`,back+button('useFormula','Inserir na mensagem'))
 const field=$('#formula')
 function show(){
  const warnings=inspectTemplateSyntax(field.value)
  const output=renderExpressions(field.value,norm(currentContact()))
  setText('calculated',warnings[0]?.message||(output.includes('${')?'Confira os argumentos e as colunas.':'Resultado · '+output))
  $('[data-act=useFormula]').disabled=Boolean(warnings.length)
 }
 function choose(){
  const k=$('#functionName').value
  const args=k==='emconversa'?'15':k==='if'?"$.vazio(nome), 'Olá', nome":['and','or','xor'].includes(k)?'$.vazio(nome), $.vazio(telefone)':k.startsWith('is')||k==='vazio'?'nome':['media','min','max'].includes(k)?'12, 18':'12.75'
  field.value='${$.'+k+'('+args+')}';show()
 }
 $('#functionName').onchange=choose;field.oninput=show;choose()
}
