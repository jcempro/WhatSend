let selected,filterTimer,filterPending=false,normalizedRows=new WeakMap(),normalizedVersion=-1
function matchRows(filter=state.context.filter.trim()){
 if(selected?.version===baseVersion&&selected.filter===filter)return selected.rows
 if(normalizedVersion!==baseVersion){normalizedVersion=baseVersion;normalizedRows=new WeakMap()}
 const source=gridRecords(),tree=filter&&policy.filterPlan(filter,headers)
 const simple=tree?.left?.type==='Identifier'&&['StringLiteral','NumberLiteral','Identifier'].includes(tree.right.type)&&!headers.some(k=>WhatSendCsv.normalizeHeader(k)===String(tree.right.name).toLowerCase())
 const key=simple&&WhatSendCsv.normalizeHeader(tree.left.name),cache=new Map()
 const rows=!tree?source:source.filter(row=>{
  if(!normalizedRows.has(row))normalizedRows.set(row,norm(row))
  const values=normalizedRows.get(row)
  if(!simple)return WhatSendExpression.evaluateFilterExpression(tree,values)
  const v=values[key]
  if(!cache.has(v))cache.set(v,WhatSendExpression.evaluateFilterExpression(tree,values))
  return cache.get(v)
 })
 selected={filter,version:baseVersion,rows}
 return rows
}
function refreshAudience(){
 clearTimeout(filterTimer);filterPending=true;contactIndex=0
 dispatch('context',{filter:$('#filter').value});invalidate();saveState()
 setText('filtered','Calculando público…');setText('scopeLabel','Calculando público…')
 syncControls()
 filterTimer=setTimeout(()=>{filterPending=false;summaries();renderPreview();syncControls()},145)
}
function scopeText(){
 const n=gridRecords().length
 try{return matchRows().length+' de '+n+' receberão · '+(state.context.filter.trim().replace(/^([\w]+)\s*=(?!=)/,'$1 igual a ')||'Lista inteira')}
 catch{return 'Corrigir filtro · '+n+' na lista'}
}
function serverSummary(){
 if(filterPending)return
 setText('scopeLabel',scopeText());visual('scopeLabel',page!=='activity')
 const rows=gridRecords(),cfg=config()
 let amount=rows.length
 try{
  amount=matchRows().length
  $('#filtered').classList.remove('error')
  setText('filtered',amount+' de '+rows.length+' contatos selecionados para o envio.')
 }catch(e){$('#filtered').classList.add('error');setText('filtered','Confira o filtro. '+e.message);amount='?'}
 setText('audience',amount==='?'?'Corrigir filtro · '+rows.length+' na lista':amount+(state.context.filter.trim()?' de '+rows.length:'')+' contato'+(rows.length===1?'':'s')+' · '+(selectedCsvName||packageCsvName||'Planilha local'))
 setText('sessionName',active()?active().name+' · '+(active().ready?'Conectada':'Aguardando acesso'):'Conectar uma conta')
 setText('pace',cfg.MIN_DELAY_MS/1000+' a '+cfg.MAX_DELAY_MS/1000+' s · '+(cfg.RECIPIENT_INTERLEAVING_ENABLED?'Alternado':'Sequencial'))
}

function filterPanel(){
 const options=arr=>arr.map(k=>'<option>'+esc(k)+'</option>').join('')
 dialog('Selecionar destinatários',`<p>Filtre pela informação de uma coluna. Deixe o filtro vazio para usar toda a lista.</p>
 <div class="fieldrow"><label>Coluna<select id="column">${options(headers)}</select></label><label>Comparação<select id="operator">${comparisons()}</select></label></div>
 <label>Valor<input id="value" list="values"></label><datalist id="values"></datalist>
 <details><summary>Expressão detalhada</summary><label>Filtro<input id="expression" value="${esc(state.context.filter)}"></label><small>Exemplo com duas condições <code>destino=Paraty &amp;&amp; nome!=Ana</code></small></details>
 <div id="matches" class="note"></div>`,button('clearFilter','Limpar','secondary')+button('applyFilter','Aplicar filtro'))
 let draftTimer
 const previewMatches=()=>{
  clearTimeout(draftTimer)
  setText('matches','Calculando público…');$('[data-act=applyFilter]').disabled=true
  draftTimer=setTimeout(countMatches,145)
 }
 dialogCleanup=()=>clearTimeout(draftTimer)
 const countMatches=()=>{
  const v=$('#expression').value.trim()
  try{const rows=matchRows(v)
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
 $('#expression').oninput=previewMatches
 try{
  const ast=parseExpression($('#expression').value)
  if(ast.type==='BinaryExpression'&&headers.includes(ast.left.name)&&['StringLiteral','NumberLiteral','Identifier'].includes(ast.right.type)){
   $('#column').value=ast.left.name;$('#operator').value=ast.operator;$('#value').value=ast.right.value??ast.right.name
  }else $('#expression').closest('details').open=true
 }catch{$('#expression').closest('details').open=!!$('#expression').value}
 suggest();previewMatches()
}
// <demo>
function switchMode(){
 dialog('Modo de uso',`<p>O mesmo rascunho acompanha a troca de modo. A simulação usa o servidor local. O editor independente pode ser baixado em Mais opções.</p>
 ${fixedOffline?'':option('server','Servidor simulado','Revise e acompanhe um envio fictício. Nenhuma mensagem é transmitida.')}
 ${option('offline','Editor offline','Prepare arquivos e dados localmente. Sem conexão ou envio.') }`)
}
function setMode(next){
 if(locked()||(!next&&fixedOffline))return
 closePanel();dispatch('mode',next);contactIndex=0;invalidate();mode();if(!next)reconcile();else clearTimeout(poll)
}
// </demo>
async function attachOffline(){
 const bytes=await (await fetch('/editor.html')).arrayBuffer()
 const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('')
 if(hash!=='OFFLINE_HASH')throw Error('A versão do editor mudou. Recarregue e tente de novo.')
 download('WhatSender-Editor-EDITOR_VERSION.html',bytes,'text/html;charset=utf-8')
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
const explanations={
 GUI_PORT:'Endereço local de abertura do executor. Troque 3137 por 3138 se a porta estiver ocupada. A simulação não abre portas.',
 MIN_DELAY_MS:'Menor espera entre envios. Com 8 e máximo de 20, o intervalo fica entre 8 e 20 segundos.',
 MAX_DELAY_MS:'Limite superior da espera. Aumentá-lo permite pausas maiores. Confira o mínimo antes de reduzir.',
 RECENT_CONVERSATION_MINUTES:'A função de conversa recente usa esta janela. Uma resposta há 12 min conta com 15 min e fica fora com 10 min. A simulação não lê conversas.',
 RECIPIENT_INTERLEAVING_ENABLED:'Desligado, termina a sequência de uma pessoa primeiro. Ligado, reparte os turnos entre os contatos do grupo.',
 RECIPIENT_INTERLEAVING_GROUP_SIZE:'Com alternância ligada e grupo de 2, Marina e Lucas se revezam antes da próxima dupla.',
 RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE:'Limita o tamanho escolhido acima. Teto 5 aceita um grupo de 3, mas impede um de 6.',
 RECIPIENT_MESSAGES_PER_TURN:'Com alternância, 1 envia um item por vez e 2 permite dois seguidos. Ceder a vez pode encurtar o turno.',
 RECIPIENT_MESSAGE_DELAY_ENABLED:'Ative para espaçar itens destinados à mesma pessoa. Defina também um tempo maior que zero.',
 RECIPIENT_MESSAGE_DELAY_MS:'Com o intervalo ativo, 3 dá 3 segundos entre itens da mesma conversa. Use junto com 1 item por turno para intercalar.',
 MEDIA_CONTEXT_READY_TIMEOUT_MS:'Quanto esperar pela mídia. Se o carregamento demora, 30000 permite até 30 segundos, mas demora mais para indicar falha.',
 MEDIA_CONTEXT_STABLE_MS:'Exige estabilidade antes do envio. Com 500 são 0,5 s. Mantenha a janela menor que o tempo limite.',
 MESSAGE_DIFF_THRESHOLD_PERCENT:'No período protegido, um texto com 8% de diferença é pulado com limite de 10% e pode passar com 5%.',
 RESEND_AFTER_HOURS:'Com 48, a sessão verifica mensagens semelhantes das últimas 48 horas. Reduzir a janela permite repetir mais cedo.',
 TEMPLATE_VARIANT_MIN_LENGTH:'Com 96, cada alternativa precisa de pelo menos 96 caracteres. Para versões curtas, reduza esse mínimo.',
 TEMPLATE_VARIANT_RANDOMIZATION_ENABLED:'Ligado, sorteia a ordem inicial das alternativas. Desligado, começa pela primeira aba. Com uma só aba, nada muda.'
}
function guidance(k){
 if(explanations[k])return explanations[k]
 const kind=k.startsWith('MEDIA')?'anexos':'textos'
 if(k.endsWith('RETRIES'))return 'Para '+kind+', 1 faz uma única tentativa e 3 permite mais duas em caso de falha. Mais tentativas podem atrasar a fila.'
 if(k.endsWith('MAX_DELAY_MS'))return 'Teto da pausa para '+kind+'. Com 10000, nenhuma espera entre tentativas ultrapassa 10 s.'
 return 'Pausa inicial para '+kind+'. Com 1200, as esperas crescem de 1,2 para 2,4 s e seguem até o teto. Requer pelo menos duas tentativas.'
}
const unit=k=>['MIN_DELAY_MS','MAX_DELAY_MS','RECIPIENT_MESSAGE_DELAY_MS'].includes(k)?1000:1
function configPanel(scope='run'){
 const fields=Object.entries(rules).sort(([k,a],[l,b])=>a.groupOrder-b.groupOrder||(k==='MIN_DELAY_MS'?-1:l==='MIN_DELAY_MS'?1:0))
 const cfg=Object.assign(Object.fromEntries(Object.entries(rules).map(([k,v])=>[k,v.default])),scope==='global'?{}:prefs.global,scope==='run'?active()?.params:{})
 const groups=['Intervalo entre envios','Conversa e alternância','Reenvio inteligente','Modelo','Interface local','Mídia e OGG','Retentativas de texto']
 const saved=scope==='session'?active()?.params:prefs[scope]
 function field([k,f]){
  const v=saved?.[k],scale=unit(k)
  const origin=scope==='run'&&active()?.params?.[k]!=null?'sessão':scope!=='global'&&prefs.global[k]!=null?'global':'padrão'
  const label=scale===1?f.label:f.label.replace('(ms)','(segundos)').replace('intraconversa','na mesma conversa')
  const input=f.type==='boolean'?`<select data-setting="${k}"><option value="">Herdar (${cfg[k]?'sim':'não'})</option><option value="true" ${v===true?'selected':''}>Sim</option><option value="false" ${v===false?'selected':''}>Não</option></select>`:`<input type="number" data-setting="${k}" step="${f.type==='number'?'any':1/scale}" min="${(f.min??0)/scale}" max="${f.max==null?'':f.max/scale}" value="${v==null?'':v/scale}" placeholder="Herdar · ${cfg[k]/scale}">`
  return `<label>${esc(label)}${input}<small>Herdado de ${origin} · ${guidance(k)}</small></label>`
 }
 dialog('Configurações de envio',`<div class="note" id="effective" role="status"></div><p>Valores da execução têm prioridade sobre os da sessão e os globais. Deixe em branco para herdar. Mil milissegundos equivalem a um segundo. Na simulação os tempos são reduzidos, sem previsão de duração, e os ajustes de infraestrutura e mídia são ilustrativos.</p>
 <details><summary>Como combinar as opções</summary>
 <p><strong>Manter a sequência</strong> · Deixe a alternância desligada para concluir as instruções de Marina antes das de Lucas.</p>
 <p><strong>Alternar conversas</strong> · Ative a alternância com 2 pessoas e 1 item por turno. A ordem fica Marina, Lucas, Marina. Para separar itens, ative também o intervalo interno.</p>
 <p><strong>Evitar repetição</strong> · Combine 48 h com diferença mínima de 10%. Ignorar histórico permite repetir mensagens já confirmadas.</p></details>
 <label>Aplicar ajustes em<select id="scope"><option value="run">Esta execução</option><option value="session" ${active()?'':'disabled'}>Sessão · ${esc(active()?.name)}</option><option value="global">Todas as sessões</option></select></label>
 ${groups.map((g,i)=>`<details ${i===0?'open':''}><summary>${i>=4?"Avançado · "+esc(g):esc(g)}</summary><div class="stack">${fields.filter(([,f])=>f.group===g).map(field).join('')}</div></details>`).join('')}
 <details><summary>Histórico e retentativas</summary><label><input type="checkbox" id="force" ${force?'checked':''}>Ignorar histórico neste envio</label>
 <p>Números inválidos continuam bloqueados. Limpar remove apenas o histórico simulado de ${esc(active()?.name)}. Esse histórico não pode ser recuperado.</p>${button('clearHistory','Limpar histórico','danger')}</details>
 <details><summary>Cenários de teste do protótipo</summary><label>Próxima execução<select id="fault"><option value="">Fluxo normal</option><option value="pre">Erro antes do primeiro envio</option><option value="lookup">Falha ao consultar número</option><option value="partial">Falha de uma postagem</option><option value="disconnect">Perda de conexão</option><option value="voice">Falha de voz e áudio comum</option></select></label></details>`,back+button('applySettings','Aplicar ajustes'))
 let dirty=false
 for(const input of all('[data-setting],#fault,#force'))input.oninput=()=>{dirty=true;explainDependencies()}
 $('#scope').value=scope;$('#scope').onchange=async e=>{const next=e.target.value;if(!dirty||await ask('Descartar os ajustes ainda não aplicados ao mudar de escopo?'))configPanel(next);else e.target.value=scope};$('#fault').value=demoFault
 function explainDependencies(){
  const effective=k=>{
   const el=$('[data-setting="'+k+'"]')
   return el.value===''?cfg[k]:el.value==='true'?true:el.value==='false'?false:Number(el.value)*unit(k)
  }
  for(const [key,flag] of Object.entries({RECIPIENT_INTERLEAVING_GROUP_SIZE:'RECIPIENT_INTERLEAVING_ENABLED',RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE:'RECIPIENT_INTERLEAVING_ENABLED',RECIPIENT_MESSAGES_PER_TURN:'RECIPIENT_INTERLEAVING_ENABLED',RECIPIENT_MESSAGE_DELAY_MS:'RECIPIENT_MESSAGE_DELAY_ENABLED'})){
   const input=$('[data-setting="'+key+'"]')
   input.disabled=!effective(flag)
   input.parentElement.querySelector('.dependency')?.remove()
   if(!effective(flag))input.parentElement.insertAdjacentHTML('beforeend','<small class="dependency">Sem efeito até ativar “'+esc(rules[flag].label)+'”.</small>')
  }
  const size=effective('RECIPIENT_INTERLEAVING_GROUP_SIZE'),alt=effective('RECIPIENT_INTERLEAVING_ENABLED'),n=effective('RECIPIENT_MESSAGES_PER_TURN')
  $('[data-setting="RECIPIENT_INTERLEAVING_GROUP_SIZE"]').max=effective('RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE')
  setText('effective',(alt?'Grupos de '+size+' · '+n+' por turno':'Uma pessoa por vez')+' · '+effective('MIN_DELAY_MS')/1000+' a '+effective('MAX_DELAY_MS')/1000+' s entre pessoas · '+($('#force').checked?'repetições permitidas':'evitar repetição por '+effective('RESEND_AFTER_HOURS')+' h')+'. Exemplo com duas pessoas e dois itens · '+(alt&&n===1?'Marina → Lucas → Marina → Lucas':'Marina → Marina → Lucas → Lucas')+(effective('RECIPIENT_MESSAGE_DELAY_ENABLED')?' · '+effective('RECIPIENT_MESSAGE_DELAY_MS')/1000+' s entre itens da mesma pessoa.':'.'))
 }
 for(const el of all('select[data-setting]'))el.onchange=explainDependencies
 explainDependencies()
}

function applySettings(){
 const scope=$('#scope').value,next={}
 for(const el of all('[data-setting]')){
  if(el.value==='')continue
  const k=el.dataset.setting,f=rules[k]
  if(!el.checkValidity()){el.closest('details').open=true;el.reportValidity();return}
  next[k]=f.type==='boolean'?el.value==='true':Number(el.value)*unit(k)
 }
 const cfg=Object.assign(Object.fromEntries(Object.entries(rules).map(([k,v])=>[k,v.default])),scope==='global'?next:prefs.global,scope==='session'?next:active()?.params,scope==='run'?next:prefs.run)
 policy.validateConfig(cfg,rules)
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


function prerequisites(){
 const cfg=config()
 if(!active()?.ready)throw Error('Selecione uma sessão conectada para continuar.')
 if(!validateGrid())throw Error('Corrija a planilha em Contatos. '+csvStatus.textContent)
 const rows=matchRows()
 if(!rows.length)throw Error('Não há destinatários. Adicione contatos ou confira o filtro.')
 const text=templateText.value
 if(contract.containsSenderMarker(text)&&!contract.validateSender(state.context.sender).valid)throw Error(contract.validateSender(state.context.sender).error)
 if(missingFiles().some(s=>s.startsWith('@embed:')||!/^([a-z]:[\\/]|\/)/i.test(mediaRoot)))throw Error('Confira os anexos ausentes e informe a pasta de referência.')
 const models=previewBlocks().map(b=>text.slice(b.start,b.end).trim())
 if(models.length>1&&models.some(m=>m.length<cfg.TEMPLATE_VARIANT_MIN_LENGTH))throw Error('Cada modelo alternativo precisa de pelo menos '+cfg.TEMPLATE_VARIANT_MIN_LENGTH+' caracteres. Revise as abas ou altere o limite nas configurações.')
 const missing=new Set()
 policy.validateConfig(cfg,rules)
 return {cfg,rows,models,missing,issues:inspectTemplateSyntax(text)}
}
async function review(){
 if(state.offline||locked()||filterPending)return
 correction=null
 const revision=state.revision
 try{
  const {rows,models,cfg,missing,issues}=prerequisites()
  dialog('Conferindo a campanha','<p id="checkedCount" role="status">Verificando as mensagens e os contatos…</p>',back)
  const marker=$('#checkedCount'),numbers=new Set()
  const diagnostics=[...new Set(WhatSendAdvisory.analyzeTemplate(templateText.value).filter(i=>i.severity==='error').map(i=>i.message))]
  const blocks=previewBlocks()
  for(const [i,row] of rows.entries()){
   if(i%40===0){
    marker.textContent='Conferindo '+(i+1)+' de '+rows.length+'…'
    await wait(0)
    if(!panel.open||!marker.isConnected||locked())return
    if(revision!==state.revision)throw Error('A edição mudou. Confira a lista e revise novamente.')
   }
   if(numbers.has(digits(row)))throw Object.assign(Error('Telefone repetido · '+pretty(row)+'. Corrija a planilha antes de continuar.'),{duplicate:row})
   numbers.add(digits(row))
   for(const [j,model] of models.entries()){
    const label=displayName(row)+' · versão '+(j+1)
    const problem=policy.diagnostics(model,norm(row),{reserved:{remetente:state.context.sender,ultimaconversa:''}}).find(t=>t.blocking)
    if(problem){
     const base=templateText.value.indexOf(model,blocks[j].start)
     contactIndex=i;correction={start:base+problem.start,end:base+problem.end}
     throw Error(label+' · linha '+problem.line+' · '+problem.text+' · '+problem.message)
    }
    try{policy.postingPlan(renderExpressions(model,norm(row),missing),p=>previewMedia(p).type)}
    catch(e){throw Error(label+' · '+e.message)}
   }
  }
  const partial=remote.partial.filter(p=>p.session===active().id&&numbers.has(p.number))
  const editorial=diagnostics.length>0
  const summary=[['Sessão',active().name+' · '+active().phone],['Base',selectedCsvName||packageCsvName||'Planilha local'],['Filtro',state.context.filter||'Todos os contatos'],['Modelo',$('#templateActiveName').textContent+' · '+models.length+' aba(s)'],['Intervalo',cfg.MIN_DELAY_MS/1000+' a '+cfg.MAX_DELAY_MS/1000+' segundos'],['Histórico',force?'Ignorar registros anteriores':'Evitar mensagens repetidas']]
  if(contract.containsSenderMarker(templateText.value))summary.push(['Remetente',contract.normalizeSender(state.context.sender)])
  dialog('Revisar envio',`<div class="note"><strong>${esc(scopeText())}</strong><p>Nada será enviado. Os tempos são reduzidos. Só a confirmação abaixo inicia a simulação.</p></div>
   ${models.length>1?'<p>'+(cfg.TEMPLATE_VARIANT_RANDOMIZATION_ENABLED?'A ordem inicial das versões será sorteada.':'A distribuição começa pela primeira versão.')+'</p>':''}
   ${partial.length?'<div class="note"><strong>Sequência incompleta</strong>'+partial.map(p=>'<p>'+esc(p.number)+' · próximo item '+(p.count+1)+'</p>').join('')+'<label><input type="checkbox" id="resume">Conferi o registro e quero retomar só os itens pendentes dessas pessoas. A mesma versão e os mesmos dados são necessários. Outros contatos seguem a regra de histórico.</label></div>':''}
   <div class="stack">${summary.map(([k,v])=>`<div><small>${k}</small>${esc(v)}</div>`).join('')}</div>
   <details id="recipients"><summary>Conferir destinatários e mensagens</summary><div id="recipientPage"></div></details>
   ${diagnostics.map(t=>'<p class="error">'+esc(t)+'</p>').join('')}
   ${missing.size?'<p class="error">Sem valor disponível. Estes campos ficarão vazios na simulação. '+esc([...missing].join(', '))+'</p>':''}
   ${issues.map(issue=>'<p class="error">Linha '+issue.line+' · '+esc(issue.message)+'</p>').join('')}
   ${editorial||issues.length||missing.size?'<label class="error"><input id="editorial" type="checkbox">Conferi os avisos da mensagem e quero prosseguir.</label>':''}
   ${!state.context.filter.trim()?'<label><input id="whole" type="checkbox">Confirmo a lista inteira com '+rows.length+' contatos, mesmo se a tabela estiver filtrada.</label>':''}
   <label><input id="consent" type="checkbox">Estou usando somente dados fictícios. O servidor de teste local guarda o histórico e o registro da simulação.</label>`,back+button('start','@Send@ Simular envio'))
  dispatch('reviewed')
  const agree=syncControls
  function showPage(start){
   const host=$('#recipientPage')
   host.innerHTML=rows.slice(start,start+20).map(row=>`<details><summary>${esc(displayName(row))} · ${esc(pretty(row))}</summary></details>`).join('')+
    '<div class="line">'+(start?'<button id="earlier">Anterior</button>':'')+'<small>'+(start+1)+' a '+Math.min(start+20,rows.length)+' de '+rows.length+'</small>'+(start+20<rows.length?'<button id="later">Próxima</button>':'')+'</div>'
   host.querySelectorAll('details').forEach((el,i)=>el.ontoggle=()=>{
    if(!el.open||el.childElementCount>1)return
    const row=rows[start+i]
    el.insertAdjacentHTML('beforeend',models.map((m,n)=>'<p>Modelo '+(n+1)+'</p><code>'+esc(renderExpressions(m,norm(row)))+'</code>').join(''))
   })
   if($('#earlier'))$('#earlier').onclick=()=>showPage(start-20)
   if($('#later'))$('#later').onclick=()=>showPage(start+20)
  }
  $('#recipients').ontoggle=e=>{if(e.target.open&&!$('#recipientPage').childElementCount)showPage(0)}
  for(const c of all('#consent,#editorial,#resume,#whole'))c.onchange=agree
  agree()
 }catch(e){
  const row=WhatSendCsv.validateRecords(headers,gridRecords()).issues?.[0]
  const action=e.duplicate?option('fixRow','Conferir telefone','',gridRecords().indexOf(e.duplicate)):!active()?.ready?option('session','Conectar sessão'):row?option('fixRow','Corrigir linha '+row.row,'',Math.max(0,row.row-2)):!gridRecords().length?option('people','Adicionar contatos'):!hasAudience()?option('filter','Corrigir filtro'):contract.containsSenderMarker(templateText.value)&&!contract.validateSender(state.context.sender).valid?option('fixSender','Informar remetente'):option('fixText',correction?'Corrigir cálculo':'Corrigir mensagem')
  dialog('Antes de continuar','<p class="error">'+esc(e.message)+'</p>'+action)
  function hasAudience(){try{return matchRows().length}catch{return false}}
 }
}
