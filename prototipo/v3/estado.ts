const policy=createPolicy(WhatSendExpression,WhatSendPostingLayout,WhatSendTemplateContract,WhatSendCsv)
let originLabel='Exemplo', firstVisit=true
// A montagem fixa o perfil. A URL e a presença de rede não participam da decisão.
const edition='FIXED_EDITION'
const fixedOffline=edition==='offline'
let state=Object.freeze({edition,offline:fixedOffline,revision:0,
 // <server>
 context:Object.freeze({filter:'',sender:'',sessionReady:false}),
 // </server>
 phase:'idle',connection:'ready',review:null})
function dispatch(action,value){
 const patch={
  mode:()=>edition==='demo'&&!locked()?{offline:value,review:null}:null,
  // <server>
  context:()=>({context:Object.freeze({...state.context,...value}),review:null}),
  // </server>
  changed:()=>({revision:state.revision+1,review:null}),
  reviewed:()=>({review:state.revision}),
  phase:()=>({phase:value,connection:'ready',review:null}),
  connection:()=>({connection:value})
 }[action]?.()
 if(patch)state=Object.freeze({...state,...patch})
}
const locked=()=>state.phase!=='idle'||state.connection!=='ready'
// <server>
const serverActions=new Set('activity filter applyFilter clearFilter session rename create saveSession removeSession activate auth config applySettings clearHistory review start resume stop past report update upgrade shutdown disconnect download reconcile pending'.split(' '))
// </server>
function permission(action){
 let visible=true, reason=''
 // <server>
 if(serverActions.has(action)&&state.offline){visible=false;reason='Disponível apenas com o servidor.'}
 // </server>
 if(['mode','server','offline'].includes(action)&&edition!=='demo'){visible=false;reason='Esta edição tem modo fixo.'}
 if(locked()&&!['activity','report','theme','close','help','legal','reconcile'].includes(action)){
  reason=action==='stop'?'':state.connection==='unknown'?'Consulte a situação da campanha antes de continuar.':'A edição fica bloqueada durante a simulação.'
 }
 // <server>
 if(action==='review'&&filterPending)reason='Aguarde o cálculo do público.'
 if(action==='start'&&(document.querySelector('#resume:not(:checked),#whole:not(:checked)')||!state.context?.sessionReady||state.review!==state.revision||!document.querySelector('#consent')?.checked||document.querySelector('#editorial:checked')===null&&document.querySelector('#editorial')))reason='Confira a revisão e marque as confirmações.'
 // </server>
 return {visible,enabled:visible&&!reason,reason}
}
function syncControls(){
 for(const el of all('nav button, .tools button, .legal button, #next, [data-act=start], [data-act=stop], [data-act=reconcile]')){
  const key=el.dataset.page||el.dataset.act
  const p=permission(key)
  el.hidden=!p.visible&&!el.matches('.mode')
  el.disabled=!p.enabled
  if(p.reason)el.title=p.reason
  else el.removeAttribute('title')
 }
 for(const el of [$('#write'),$('#people'),$('#actions')])el.inert=locked()
}
let rowCache, baseVersion=0
function baseChanged(){
 rowCache=undefined;baseVersion++;invalidate()
 if(restored){validateGrid();renderPreview();saveState();summaries();selectionChanged()}
}
const gridMeta=()=>({headers,records:gridRecords(),starterRow:starterRow&&!gridRecords().length})
// Uma transação publica apenas as partes alteradas. Uma falha mantém o rascunho anterior.
let dbTask, saveTimer, lastParts={}, saving=false, pendingSave=false, paused=false
function database(){
 if(!dbTask)dbTask=new Promise((resolve,reject)=>{
  const request=indexedDB.open(STORAGE_KEY,1)
  request.onupgradeneeded=()=>request.result.createObjectStore('draft')
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
 })
 return dbTask
}
function saved(label,icon='@HardDrive@'){
 $('#templateSaveState').innerHTML=icon+' '+esc(label)
}
function storageProblem(reason){
 saved('Alterações sem salvar','@TriangleAlert@')
 $('#storageError').innerHTML='<wa-callout variant="danger"><strong>'+esc(reason)+'</strong><p>Baixe um pacote antes de fechar esta aba.</p><div class="line">'+button('export','Baixar pacote')+button('openLocal','Gerenciar edições','secondary')+button('retrySave','Tentar salvar','secondary')+'</div></wa-callout>'
 visual('storageError',true)
}
function saveState(){
 if(!restored||paused)return
 pendingSave=true;clearTimeout(saveTimer)
 saved('Salvando…','@LoaderCircle@');saveTimer=setTimeout(flushSave,350)
}
async function flushSave(){
 if(!pendingSave||saving||paused)return
 saving=true;pendingSave=false
 try{
  const db=await database()
  const parts={text:templateText.value,footer:embeddedFooter,grid:baseVersion,package:preservedPackage,csv:importedGridContent,meta:JSON.stringify({originLabel,
  // <server>
  filter:state.context.filter,
  // </server>
  packageCsvName,selectedCsvName,title:$('#templateActiveName').textContent})}
  const tx=db.transaction('draft','readwrite'),store=tx.objectStore('draft')
  for(const [key,value] of Object.entries(parts))if(!Object.hasOwn(lastParts,key)||lastParts[key]!==value)store.put(key==='grid'?gridMeta():value,key)
  await transactionDone(tx)
  lastParts=parts
  if(!pendingSave&&!paused){saved('Salvo neste navegador');visual('storageError',false)}
 }catch{dbTask=null;storageProblem('As últimas alterações ainda não foram salvas neste navegador. Confira o espaço e as permissões.')}
 finally{saving=false;if(pendingSave&&!paused)saveState()}
}
function transactionDone(tx){
 return new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error)})
}
window.addEventListener('pagehide',flushSave)
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushSave()})
async function restoreState(){
 try{
  const db=await database(),tx=db.transaction('draft'),store=tx.objectStore('draft')
  const keys=['text','footer','grid','meta','package','csv'].map(k=>store.get(k))
  await transactionDone(tx)
  const [text,footer,grid,meta,pkg,csv]=keys.map(q=>q.result)
  if(grid){
   const metaData=JSON.parse(meta)
   originLabel=metaData.originLabel||"Rascunho";firstVisit=false
   // <server>
   $("#filter").value=metaData.filter||"";dispatch("context",{filter:$("#filter").value})
   // </server>
   await applySnapshot({version:1,...grid,...JSON.parse(meta),template:text+(footer?'\n\n'+footer:''),preservedPackage:pkg,importedGridContent:csv})
   return
  }
 }catch{paused=true;storageProblem('Não foi possível recuperar o rascunho. A gravação automática foi pausada para preservar a cópia anterior.')}
 await example()
}
