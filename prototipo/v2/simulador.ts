let selected,parsedFilter
function matchRows(filter=state.context.filter.trim()){
 if(selected?.version===baseVersion&&selected.filter===filter)return selected.rows
 if(parsedFilter?.filter!==filter)parsedFilter={filter,ast:filter?parseExpression(filter):null}
 if(filter){
  // Um nome que desapareceu da grade não deve virar texto literal em uma comparação.
  const available=new Set(headers.map(WhatSendCsv.normalizeHeader))
  function validate(node){
   if(!node||typeof node!=='object')return
   if(node.left?.type==='Identifier'&&!available.has(WhatSendCsv.normalizeHeader(node.left.name)))throw Error('A coluna '+node.left.name+' não está na lista. Selecione outra coluna ou limpe o filtro.')
   for(const part of Object.values(node))validate(part)
  }
  validate(parsedFilter.ast)
 }
 const rows=filter?gridRecords().filter(row=>WhatSendExpression.evaluateFilterExpression(parsedFilter.ast,norm(row))):gridRecords()
 selected={filter,version:baseVersion,rows}
 return rows
}
function serverSummary(){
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
 const previewMatches=()=>{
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
 dialog('Modo de uso',`<p>O mesmo rascunho acompanha a troca de modo. Este protótipo funciona sem rede.</p>
 ${fixedOffline?'':option('server','Servidor simulado','Revise e acompanhe um envio fictício. Nenhuma mensagem é transmitida.')}
 ${option('offline','Editor offline','Prepare arquivos e dados localmente. Sem conexão ou envio.') }`)
}
function setMode(next){
 if(locked()||(!next&&fixedOffline))return
 closePanel();dispatch('mode',next);invalidate();mode()
}
// </demo>
async function attachOffline(){
 const bytes=Uint8Array.from(atob($('#bundleFile').textContent),c=>c.charCodeAt(0))
 const source=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
 download('WhatSender-Editor-0.4.5-beta-prototipo2.html',source,'text/html;charset=utf-8')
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
 MIN_DELAY_MS:'Menor espera entre envios. Com 8000 e máximo de 20000, o intervalo fica entre 8 e 20 segundos.',
 MAX_DELAY_MS:'Limite superior da espera. Aumentá-lo permite pausas maiores. Confira o mínimo antes de reduzir.',
 RECENT_CONVERSATION_MINUTES:'A função de conversa recente usa esta janela. Uma resposta há 12 min conta com 15 min e fica fora com 10 min. A simulação não lê conversas.',
 RECIPIENT_INTERLEAVING_ENABLED:'Desligado, termina a sequência de uma pessoa primeiro. Ligado, reparte os turnos entre os contatos do grupo.',
 RECIPIENT_INTERLEAVING_GROUP_SIZE:'Com alternância ligada e grupo de 2, Marina e Lucas se revezam antes da próxima dupla.',
 RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE:'Limita o tamanho escolhido acima. Teto 5 aceita um grupo de 3, mas impede um de 6.',
 RECIPIENT_MESSAGES_PER_TURN:'Com alternância, 1 envia um item por vez e 2 permite dois seguidos. Ceder a vez pode encurtar o turno.',
 RECIPIENT_MESSAGE_DELAY_ENABLED:'Ative para espaçar itens destinados à mesma pessoa. Defina também um tempo maior que zero.',
 RECIPIENT_MESSAGE_DELAY_MS:'Com o intervalo ativo, 3000 dá 3 segundos entre itens da mesma conversa. Use junto com 1 item por turno para intercalar.',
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
function configPanel(scope='run'){
 const fields=Object.entries(rules).sort(([k,a],[l,b])=>a.groupOrder-b.groupOrder||(k==='MIN_DELAY_MS'?-1:l==='MIN_DELAY_MS'?1:0))
 const cfg=Object.assign(Object.fromEntries(Object.entries(rules).map(([k,v])=>[k,v.default])),scope==='global'?{}:prefs.global,scope==='run'?active()?.params:{})
 const groups=[...new Set(fields.map(([,f])=>f.group))]
 const saved=scope==='session'?active()?.params:prefs[scope]
 function field([k,f]){
  const v=saved?.[k]
  const input=f.type==='boolean'?`<select data-setting="${k}"><option value="">Herdar (${cfg[k]?'sim':'não'})</option><option value="true" ${v===true?'selected':''}>Sim</option><option value="false" ${v===false?'selected':''}>Não</option></select>`:`<input type="number" data-setting="${k}" step="${f.type==='number'?'any':'1'}" min="${f.min??0}" max="${f.max??99999999}" value="${v??''}" placeholder="Herdar · ${cfg[k]}">`
  return `<label>${esc(f.label)}${input}<small>${guidance(k)}</small></label>`
 }
 dialog('Configurações de envio',`<p>Valores da execução têm prioridade sobre os da sessão e os globais. Deixe em branco para herdar. Mil milissegundos equivalem a um segundo. Na simulação os tempos são reduzidos e os ajustes de infraestrutura e mídia são ilustrativos.</p>
 <details><summary>Como combinar as opções</summary>
 <p><strong>Manter a sequência</strong> · Deixe a alternância desligada para concluir as instruções de Marina antes das de Lucas.</p>
 <p><strong>Alternar conversas</strong> · Ative a alternância com 2 pessoas e 1 item por turno. A ordem fica Marina, Lucas, Marina. Para separar itens, ative também o intervalo interno.</p>
 <p><strong>Evitar repetição</strong> · Combine 48 h com diferença mínima de 10%. Ignorar histórico permite repetir mensagens já confirmadas.</p></details>
 <label>Aplicar ajustes em<select id="scope"><option value="run">Esta execução</option><option value="session" ${active()?'':'disabled'}>Sessão · ${esc(active()?.name)}</option><option value="global">Todas as sessões</option></select></label>
 ${groups.map((g,i)=>`<details ${i===0?'open':''}><summary>${esc(g)}</summary><div class="stack">${fields.filter(([,f])=>f.group===g).map(field).join('')}</div></details>`).join('')}
 <details><summary>Histórico e retentativas</summary><label><input type="checkbox" id="force" ${force?'checked':''}>Ignorar histórico neste envio</label>
 <p>Números inválidos continuam bloqueados. Limpar remove apenas o histórico simulado desta sessão.</p>${button('clearHistory','Limpar histórico','danger')}</details>
 <details><summary>Cenários de teste do protótipo</summary><label>Próxima execução<select id="fault"><option value="">Fluxo normal</option><option value="pre">Erro antes do primeiro envio</option><option value="lookup">Falha ao consultar número</option><option value="partial">Falha de uma postagem</option><option value="disconnect">Perda de conexão</option><option value="voice">Falha de voz e áudio comum</option></select></label></details>`,back+button('applySettings','Aplicar ajustes'))
 let dirty=false
 for(const input of all('[data-setting],#fault,#force'))input.oninput=()=>{dirty=true}
 $('#scope').value=scope;$('#scope').onchange=async e=>{const next=e.target.value;if(!dirty||await ask('Descartar os ajustes ainda não aplicados ao mudar de escopo?'))configPanel(next);else e.target.value=scope};$('#fault').value=demoFault
 function explainDependencies(){
  const effective=k=>{
   const el=$('[data-setting="'+k+'"]')
   return el.value===''?cfg[k]:el.value==='true'?true:el.value==='false'?false:Number(el.value)
  }
  for(const [key,flag] of Object.entries({RECIPIENT_INTERLEAVING_GROUP_SIZE:'RECIPIENT_INTERLEAVING_ENABLED',RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE:'RECIPIENT_INTERLEAVING_ENABLED',RECIPIENT_MESSAGES_PER_TURN:'RECIPIENT_INTERLEAVING_ENABLED',RECIPIENT_MESSAGE_DELAY_MS:'RECIPIENT_MESSAGE_DELAY_ENABLED'})){
   const input=$('[data-setting="'+key+'"]')
   input.parentElement.querySelector('.dependency')?.remove()
   if(!effective(flag))input.parentElement.insertAdjacentHTML('beforeend','<small class="dependency">Sem efeito até ativar “'+esc(rules[flag].label)+'”.</small>')
  }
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
 if(contract.containsSenderMarker(text)&&!contract.validateSender(state.context.sender).valid)throw Error(contract.validateSender(state.context.sender).error)
 if(missingFiles().some(s=>s.startsWith('@embed:')||!/^([a-z]:[\\/]|\/)/i.test(mediaRoot)))throw Error('Confira os anexos ausentes e informe a pasta de referência.')
 const models=previewBlocks().map(b=>text.slice(b.start,b.end).trim())
 if(models.length>1&&models.some(m=>m.length<cfg.TEMPLATE_VARIANT_MIN_LENGTH))throw Error('Cada modelo alternativo precisa de pelo menos '+cfg.TEMPLATE_VARIANT_MIN_LENGTH+' caracteres. Revise as abas ou altere o limite nas configurações.')
 const missing=new Set()
 for(const model of models)plan(model,rows[0],missing)
 return {cfg,rows,models,missing,issues:inspectTemplateSyntax(text)}
}
function review(){
 if(state.offline||locked())return
 try{
  const {rows,models,cfg,missing,issues}=prerequisites()
  const diagnostics=[...new Set([...formulaIssues(templateText.value,rows[0]),...WhatSendAdvisory.analyzeTemplate(templateText.value).filter(i=>i.severity==='error').map(i=>i.message)])]
  const editorial=diagnostics.length>0
  const summary=[['Sessão',active().name+' · '+active().phone],['Base',selectedCsvName||packageCsvName||'Planilha local'],['Filtro',state.context.filter||'Todos os contatos'],['Modelo',$('#templateActiveName').textContent+' · '+models.length+' aba(s)'],['Intervalo',cfg.MIN_DELAY_MS/1000+' a '+cfg.MAX_DELAY_MS/1000+' segundos'],['Histórico',force?'Ignorar registros anteriores':'Evitar mensagens repetidas']]
  if(contract.containsSenderMarker(templateText.value))summary.push(['Remetente',contract.normalizeSender(state.context.sender)])
  dialog('Revisar envio',`<div class="note"><strong>Simulação com ${rows.length} contato(s)</strong><p>Nada será enviado. Os tempos são reduzidos. Só a confirmação abaixo inicia a simulação.</p></div>
   <div class="stack">${summary.map(([k,v])=>`<div><small>${k}</small>${esc(v)}</div>`).join('')}</div>
   <details id="recipients"><summary>Conferir destinatários e mensagens</summary><div id="recipientPage"></div></details>
   ${diagnostics.map(t=>'<p class="error">'+esc(t)+'</p>').join('')}
   ${missing.size?'<p class="error">Sem valor disponível. Estes campos ficarão vazios na simulação. '+esc([...missing].join(', '))+'</p>':''}
   ${issues.map(issue=>'<p class="error">Linha '+issue.line+' · '+esc(issue.message)+'</p>').join('')}
   ${editorial||issues.length||missing.size?'<label class="error"><input id="editorial" type="checkbox">Conferi os avisos da mensagem e quero prosseguir.</label>':''}
   <label><input id="consent" type="checkbox">Estou usando dados fictícios ou contatos que autorizaram a comunicação.</label>`,back+button('start','@Send@ Simular envio'))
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
  for(const c of all('#consent,#editorial'))c.onchange=agree
  agree()
 }catch(e){
  const row=WhatSendCsv.validateRecords(headers,gridRecords()).issues?.[0]
  const action=!active()?.ready?option('session','Conectar sessão'):row?option('fixRow','Corrigir linha '+row.row,'',Math.max(0,row.row-2)):!gridRecords().length?option('people','Adicionar contatos'):!hasAudience()?option('filter','Corrigir filtro'):contract.containsSenderMarker(templateText.value)&&!contract.validateSender(state.context.sender).valid?option('fixSender','Informar remetente'):option('fixText','Corrigir mensagem')
  dialog('Antes de continuar','<p class="error">'+esc(e.message)+'</p>'+action)
  function hasAudience(){try{return matchRows().length}catch{return false}}
 }
}
const operations=[]
const percent=op=>Math.floor(100*(op.sent+op.skipped+op.failed)/op.total)
function log(message){
 const op=operation
 op.log.unshift(new Date().toLocaleTimeString('pt-BR')+' · '+message)
 const pc=percent(op)
 document.title=pc+'% '+op.status+' — WhatSend'
 $('#progress').value=pc;visual('progress',locked())
 if($('#stats')){
  setText('state',op.status+' · '+pc+'%');setText('stats',op.sent+' enviados · '+op.skipped+' pulados · '+op.failed+' com erro · '+op.total+' contatos')
  $('#bar').value=pc;$('#events').innerHTML=op.log.slice(0,120).map(s=>'<p>'+esc(s)+'</p>').join('')
 }
}
function renderLog(){
 const op=operation||operations[0]
 $('#activity').innerHTML=op?`<div class="line"><h2 id="state">${esc(op.status)} · ${percent(op)}%</h2>${locked()?button('stop','Interromper envio','dangerbtn'):button('write','Voltar ao editor','secondary')}</div>
 ${state.connection==='unknown'?'<wa-callout variant="danger">Última confirmação às '+esc(op.confirmed)+'. Verifique se o envio continua antes de fazer alterações. '+button('reconcile','Consultar situação')+'</wa-callout>':''}
 ${op.pending.length?'<details open><summary>Pendências ('+op.pending.length+')</summary>'+op.pending.map(s=>'<p>'+esc(s)+'</p>').join('')+'</details>':''}
 <small>${esc(op.name)} · ${esc(op.id)} · ${esc(op.date)}</small><progress id="bar" aria-label="Destinatários processados" max="100" value="${percent(op)}"></progress>
 <p id="stats" role="status">${op.sent} enviados · ${op.skipped} pulados · ${op.failed} com erro · ${op.total} contatos</p>
 ${locked()?'<p>Durante a campanha, a edição fica bloqueada. Se um anexo demorar, mantenha a aba do WhatsApp Web visível no executor.</p>':''}
 <div class="line"><h3>Registro da simulação</h3>${button('report','Baixar registro','secondary')}</div>
 <div class="log" id="events">${op.log.slice(0,120).map(s=>'<p>'+esc(s)+'</p>').join('')}</div>`:'<div class="note">Nenhuma campanha simulada. Revise uma mensagem para começar.</div>'+button('write','Criar campanha')
 if(!locked())$('#activity').insertAdjacentHTML('beforeend',operations.slice(1).map((o,i)=>option('past',o.name+' · '+o.status,o.date,i+1)).join('')+updates.map(u=>'<p>'+esc(u)+'</p>').join(''))
}
function lock(value){
 dispatch('phase',value?'active':'idle');syncControls()
 if(value)navigate('activity')
}
async function simulate(){
 if(state.offline||locked()||!$('#consent')?.checked||!panel.open||$('[data-act=start]').disabled)return
 const {rows,cfg,models,missing}=prerequisites()
 closePanel()
 const op=operation={id:crypto.randomUUID().slice(0,8),date:new Date().toLocaleString('pt-BR'),name:active().name,status:'Preparando',total:rows.length,sent:0,skipped:0,failed:0,log:[],pending:[],stop:false}
 operations.unshift(op);lock(true);log('Iniciando simulação. Nenhum envio real.')
 const fault=demoFault;demoFault=''
 const previous=historyBySession.get(active())||[];historyBySession.set(active(),previous)
 try{
  await wait(300);if(op.stop)return
  op.status='Validando';log('Conferindo lista, sessão, modelos e anexos…')
  if(cfg.TEMPLATE_VARIANT_RANDOMIZATION_ENABLED)for(let n=models.length-1;n>0;n--){const j=Math.floor(Math.random()*(n+1));[models[n],models[j]]=[models[j],models[n]]}
  const warnings=new Set(),jobs=[]
  for(const [i,row] of rows.entries()){
   if(i&&i%100===0){await wait(0);if(op.stop)return}
   for(const [n,model] of models.entries()){
    const items=plan(model,row,missing)
    if(n===i%models.length)jobs.push({i,row,cursor:0,model,items})
    for(const problem of formulaIssues(model,row))if(warnings.size<6)warnings.add(problem)
   }
  }
  if((warnings.size||missing.size)&&!$('#editorial')?.checked){
   op.pending.push(...warnings,...[...missing].map(field=>'Sem valor para '+field))
   throw Error('Há pendências em outros contatos. Confira os dados antes de simular. '+op.pending.join(' '))
  }
  if(missing.size)log('Campos sem valor · '+[...missing].join(', '))
  await wait(300);if(op.stop)return
  if(fault==='pre')throw Error('Pré-validação simulada falhou. Verifique os arquivos e tente novamente.')
  if(fault==='disconnect'){
   op.status='Conexão interrompida'
   op.confirmed=new Date().toLocaleTimeString('pt-BR')
   dispatch('connection','unknown');renderLog();syncControls()
   log('Não inicie outra campanha. Consulte a situação da simulação.')
   await new Promise(resolve=>{op.resume=resolve})
   dispatch('connection','ready');delete op.resume;renderLog();syncControls()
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
      op.failed++;op.pending.push(name+' · Número inválido ou indisponível. Confira o telefone. Nenhum item enviado.');log(op.pending.at(-1));return {done:true}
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
     if(fault==='partial'){op.failed++;op.pending.push(name+' · '+'Itens confirmados · '+job.cursor+' de '+items.length+'.'+' Falha simulada no item '+(job.cursor+1)+' após as tentativas. Sequência interrompida. Confira o registro antes de reenviar.');log(op.pending.at(-1));if(job.cursor)previous.push({number,model,at:Date.now()});return {done:true}}
     log(name+' · Voz indisponível. Envio simulado como áudio comum.')
    }
    const done=++job.cursor===items.length
    if(done){op.sent++;previous.push({number,model,at:Date.now()});log(name+' · Todos os itens confirmados na simulação. Sem evidência de entrega.')}
    return {done,pauseAfter:alternate&&item.pauseAfter}
   }
  })
  if(!op.stop)op.status=op.failed?'Encerrado com pendências':'Concluído'
 }catch(e){op.status='Erro';log(e.message)}
 finally{
  if(op.stop){op.status='Interrompendo';log('Finalizando o item em andamento.');await wait(200);op.status='Interrompido'}
  lock(false);log('Fim da simulação · '+op.status);force=false;renderLog()
 }
}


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
