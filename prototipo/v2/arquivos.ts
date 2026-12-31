function ask(question){
 const el=$('#confirmAction'),before=document.activeElement
 const destructive=/^(Excluir|Remover|Limpar|Descartar)/.test(question)
 $('#accept').className=destructive?'dangerbtn':'primary'
 setText('accept',destructive?question.split(' ')[0]:'Confirmar')
 setText('question',question)
 return new Promise(resolve=>{
  let accepted=false
  $('#accept').onclick=()=>{accepted=true;el.open=false}
  $('#reject').onclick=()=>{el.open=false}
  el.addEventListener('wa-after-hide',()=>{before?.focus({preventScroll:true});resolve(accepted)},{once:true})
  el.open=true
 })
}
function clearFileError(){visual('fileError',false)}
function fileProblem(error,csv){
 const msg=csv?(/telefone.*fone|fone.*telefone|alias/i.test(error.message)?'A lista contém telefone e fone. Mantenha apenas uma dessas colunas.':'Não foi possível abrir o CSV. Confira os títulos e o formato das colunas.'):'Não foi possível confirmar a integridade do pacote.'
 $('#fileError').innerHTML='<wa-callout variant="danger"><strong>'+msg+' Sua edição foi mantida.</strong><details><summary>Detalhes técnicos</summary><p>'+esc(error.message)+'</p></details>'+button(csv?'retryCsv':'retryPackage',csv?'Escolher outro CSV':'Escolher outro pacote','secondary')+'</wa-callout>'
 visual('fileError',true)
 $('#fileError button').focus()
}
let rollback=null
function prepareGrid(){
 $('#csvGrid').insertAdjacentHTML('beforebegin',`<div id="gridActions" class="line">
 ${button('selectVisible','@ListChecks@ Selecionar visíveis','secondary')}
 ${button('deselect','Limpar seleção','secondary')}
 ${button('deleteSelected','@Trash2@ Excluir','danger')}
 ${button('manageColumns','@Columns3@ Colunas','secondary')}
 ${button('undoGrid','@Undo2@ Desfazer lote','secondary')}
 </div><small id="selectedRows" role="status"></small>`)
 for(const [id,action] of Object.entries({addColumn:'columnsAdd',removeColumn:'columnsRemove',renameColumn:'columnsRename'}))byId(id).onclick=()=>columnPanel(action)
 $('#deleteRows').onclick=deleteSelected
 $('#newEditionButton').onclick=async()=>{
  if(!await ask('Limpar a mensagem e os anexos? Os contatos serão mantidos.'))return
  setModel('');resetSource();setText('templateActiveName','Sem nome');renderAdvisories()
 }
 $('#clearStorage').onclick=async()=>{
  if(!await ask('Remover o rascunho automático deste navegador? Os modelos com nome serão mantidos.'))return
  try{
   paused=true;pendingSave=false
   const db=await database(),tx=db.transaction('draft','readwrite')
   tx.objectStore('draft').clear();await transactionDone(tx);lastParts={}
   saved('Rascunho removido');visual('storageError',false);paused=false
  }catch{storageProblem('Não foi possível remover o rascunho.')}
 }
 table.on('dataFiltered',selectionChanged)
 table.on('renderComplete',selectionChanged)
 selectionChanged()
}
function selectionChanged(){
 if(!$('#selectedRows'))return
 for(const box of all('#csvGrid .tabulator-row-header input[aria-label="Select Row"]'))box.ariaLabel='Selecionar linha de '+(box.closest('.tabulator-row').querySelector('[tabulator-field="nome"]')?.textContent||'contato')
 const rows=table.getSelectedRows(), visible=rows.length?new Set(table.getRows('active')):null
 const hidden=rows.filter(r=>!visible.has(r)).length
 setText('selectedRows',rows.length+' de '+table.getDataCount()+' linhas selecionadas'+(hidden?' · '+hidden+' ocultas pelo filtro':'')+'. A seleção serve apenas para editar a lista.')
 for(const b of all('[data-act=deselect],[data-act=deleteSelected],#deleteRows'))b.disabled=!rows.length
 $('[data-act=undoGrid]').disabled=rollback?.version!==baseVersion
}
function manageColumns(){
 dialog('Organizar colunas','<p>Altere a estrutura da lista inteira, inclusive as linhas ocultas. Os textos já escritos não mudam automaticamente.</p>'+
 option('columnsAdd','Adicionar colunas','Crie um ou vários campos de uma vez.')+
 option('columnsRename','Renomear coluna','Preserve os valores e confira as fórmulas depois.')+
 option('columnsRemove','Excluir colunas','Escolha os campos e confira o impacto antes de excluir.'))
}
let columnAction
function columnPanel(action){
 columnAction=action
 const add=action==='columnsAdd',remove=action==='columnsRemove'
 const items=headers.map((h,i)=>`<wa-option value="${i}">${esc(h)}</wa-option>`).join('')
 dialog(add?'Adicionar colunas':remove?'Excluir colunas':'Renomear coluna',
 '<p>Nome e telefone (ou fone) são necessários. Cada coluna pode ser usada na mensagem.</p>'+
 (add?'':remove?'<div class="columnList">'+headers.map((h,i)=>`<label><input type="checkbox" value="${i}">${esc(h)}</label>`).join('')+'</div>':`<wa-select id="targetColumn" label="Coluna atual" value="0">${items}<span slot="expand-icon">@ChevronDown@</span></wa-select>`)+
 (remove?'':`<label>${add?'Nomes separados por vírgula':'Novo nome'}<input id="newColumn" placeholder="${add?'cidade, pedido, valor':'cidade'}"></label>`)+
 '<small id="impact" role="status"></small><p id="columnProblem" class="error" role="alert"></p>',back+button('commitColumns',remove?'Conferir exclusão':add?'Adicionar':'Renomear',remove?'dangerbtn':'primary'))
 const describe=()=>{
  const affected=affectedColumns()
  setText('impact',add?'Os novos campos começam vazios.':affected.length+' coluna(s) em '+gridRecords().length+' linhas. Confira referências em mensagens e filtros depois da alteração.')
  $('[data-act=commitColumns]').disabled=remove&&!affected.length
  setText('columnProblem','')
 }
 for(const el of all('.columnList input,#newColumn,#targetColumn'))el.oninput=describe
 describe()
}
function affectedColumns(){
 return columnAction==='columnsAdd'?[]:columnAction==='columnsRename'?[headers[Number($('#targetColumn').value)]]:all('.columnList :checked').map(el=>headers[Number(el.value)])
}
async function commitColumns(){
 const old=affectedColumns(),add=columnAction==='columnsAdd',rename=columnAction==='columnsRename'
 const names=add||rename?$('#newColumn').value.split(/[,;\n]/).map(s=>s.trim()):[]
 const next=add?headers.concat(names):rename?headers.map(h=>h===old[0]?names[0]:h):headers.filter(h=>!old.includes(h))
 const valid=WhatSendCsv.validateHeaders(next)
 const msg=rename&&names.length!==1?'Informe apenas um nome.':names.some(n=>!n||['__rowid','__proto__','prototype','constructor'].includes(n.toLowerCase()))?'Escolha nomes preenchidos e não reservados.':!valid.ok?valid.errors.join(' '):''
 if(msg){setText('columnProblem',msg);$('#newColumn')?.focus();return}
 if(!add&&!rename&&(!old.length||!await ask('Excluir '+old.join(', ')+' e seus valores em '+gridRecords().length+' linhas? Confira também as fórmulas que usam esses dados.')))return
 const records=gridRecords().map(row=>Object.fromEntries(next.map(k=>[k,row[rename&&k===names[0]?old[0]:k]??''])))
 await replaceGrid(next,records)
 closePanel();notify('Colunas atualizadas. Use Desfazer lote para restaurar a lista anterior.')
}
async function deleteSelected(){
 const chosen=new Set(table.getSelectedRows())
 if(!chosen.size)return
 const hidden=chosen.size-table.getRows('active').filter(row=>chosen.has(row)).length
 if(!await ask('Excluir '+chosen.size+' linha(s) de '+gridRecords().length+'? '+(hidden?hidden+' estão ocultas pelo filtro. ':'')+'A lista de destinatários será recalculada.'))return
 await replaceGrid(headers,table.getRows().filter(row=>!chosen.has(row)).map(row=>row.getData()))
 notify('Linhas excluídas. Você pode desfazer o lote antes da próxima edição.')
}
async function replaceGrid(next,records,remember=true){
 const previous=gridMeta()
 headers=next;starterRow=false;contactIndex=0
 table.setColumns(columnsFor(next));await table.setData(records)
 rollback=remember?{...previous,version:baseVersion}:null
 selectionChanged()
}
async function undoGrid(){
 if(rollback?.version!==baseVersion)return
 await replaceGrid(rollback.headers,rollback.records,false);notify('Lista restaurada.')
}
