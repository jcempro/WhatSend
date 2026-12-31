const comparisons=()=>Object.entries({'=':'é igual a','!=':'é diferente de','>':'é maior que','>=':'é maior ou igual a','<':'é menor que','<=':'é menor ou igual a'}).map(([op,label])=>`<option value="${esc(op)}">${label}</option>`).join('')
function formulaIssues(text,row){
 const errors=new Set()
 for(const [,body] of text.matchAll(/\$\{([^{}\n]+)\}/gu)){
  try{
   const result=evaluateExpression(parseExpression(body),norm(row),{identifierMode:'field',reserved:{remetente:'Sicrano',ultimaconversa:''}})
   for(const field of result.missingFields)errors.add('A coluna '+field+' não existe nesta lista. Escolha outra coluna ou ajuste os contatos. O valor ausente ficará vazio.')
  }catch(e){
   errors.add(/por zero/.test(e.message)?'O divisor é zero para '+displayName(row)+'. Escolha outro valor ou crie uma condição.':e.message+(/desconhecida/i.test(e.message)?' Escolha uma função da lista.':' Confira os valores e a quantidade de argumentos.'))
  }
 }
 return [...errors]
}
function atCursor(){
 const start=templateText.selectionStart,end=templateText.selectionEnd
 for(const m of templateText.value.matchAll(/\$\{(?:[^{}\n]|\{[^{}\n]*\})*\}/gu)){
  const right=m.index+m[0].length
  if((start>m.index&&start<right&&end<=right)||(start===m.index&&end===right))return {start:m.index,end:right,text:m[0]}
 }
 return null
}
function customize(){
 if(atCursor())return formulaPanel('edit')
 dialog('Personalizar a mensagem','<p>O resultado entra no ponto do cursor. Para editar uma fórmula, coloque o cursor dentro dela e abra Personalizar.</p>'+
 option('fields','Dados do contato','Use nome, destino ou outro campo da lista.')+
 option('condition','Condição','Mostrar um texto conforme o contato.')+
 option('math','Cálculo','Combine números e colunas, confira o resultado.')+
 option('formulas','Funções','Formate valores, arredonde ou teste informações.')+
 option('pause','Ceder a vez','Entre duas mensagens, passe a vez ao próximo contato do grupo. Só tem efeito com alternância ativa.'))
}
function formulaPanel(kind){
 const selection=atCursor()
 let ast
 if(selection){
  try{ast=parseExpression(selection.text.slice(2,-1))}catch{}
  const [test,yes,no]=ast?.args||[]
  if(ast?.name==='if'&&test?.type==='BinaryExpression'&&test.left.type==='Identifier'&&headers.includes(test.left.name)&&test.right.type==='StringLiteral'&&yes?.type==='StringLiteral'&&no?.type==='StringLiteral')kind='condition'
  else if(['media','min','max'].includes(ast?.name)&&ast.args.every(a=>a.type==='NumberLiteral'||headers.includes(a.name)))kind='math'
  else kind='edit'
 }
 const condition=kind==='condition',math=kind==='math',raw=kind==='edit'
 const choices=headers.map(h=>`<option value="${esc(h)}">${esc(h)}</option>`).join('')

 const catalog=[
 ['moeda','Formatar em reais'],['decimal','Formatar decimal'],['numero','Ler um número'],['round','Arredondar'],['ceil','Arredondar para cima'],['floor','Arredondar para baixo'],['int','Manter a parte inteira'],['digito1','Separar um dígito verificador'],['digito2','Separar dois dígitos verificadores'],
 ['media','Calcular a média'],['min','Menor valor'],['max','Maior valor'],['vazio','Campo vazio'],['isnum','É número'],['isfloat','É decimal'],['isint','É inteiro'],['isbool','É lógico'],['istrue','É verdadeiro'],['istring','É texto'],
 ['if','Escolher entre dois resultados'],['and','Todas as condições'],['or','Qualquer condição'],['xor','Condições exclusivas'],['emconversa','Verificar conversa recente']
 ]

 const title=condition?'Criar condição':math?'Calcular um valor':raw?'Editar fórmula':'Escolher função'
 const intro=condition?`<p>Mostrar um texto conforme o contato</p>
 <div class="fieldrow"><label>Se a coluna<select id="ifField">${choices}</select></label><label>Comparação<select id="ifOp">${comparisons()}</select></label></div>
 <label>Valor<input id="ifValue" list="suggested"></label><datalist id="suggested"></datalist>
 <div class="fieldrow"><label>Se for verdade<input id="yes"></label><label>Caso contrário<input id="no"></label></div>`:
 math?`<label>Operação<select id="operation"><option value="media">Média</option><option value="+">Somar</option><option value="-">Subtrair</option><option value="*">Multiplicar</option><option value="/">Dividir</option><option value="min">Menor valor</option><option value="max">Maior valor</option></select></label>
 <div id="valuesMath" class="stack"></div><button id="addValue" class="secondary">@Plus@ Adicionar valor</button>`:
 raw?'<p>Confira o texto original e ajuste a expressão. Cancelar mantém a mensagem intacta.</p>':
 `<label>Função<select id="functionName">${catalog.map(([key,label])=>`<option value="${key}">${label} · $.${key}</option>`).join('')}</select></label><p>Ajuste o exemplo na fórmula ou use o assistente para montar uma condição ou cálculo.</p><div class="line">${button('condition','Condição','secondary')}${button('math','Cálculo','secondary')}</div>`
 dialog(title,`<div id="builder" class="stack">${intro}</div>
 <details id="advancedFormula" ${!condition&&!math?'open':''}><summary>Ver fórmula</summary>
 <label>Expressão<input id="formula" spellcheck="false"></label><small>Colunas disponíveis · ${esc(headers.join(', '))}</small></details>
 <div class="note" id="calculated" role="status"></div>`,back+button('useFormula',selection?'Aplicar alteração':'Inserir na mensagem'))
 if(selection)templateText.setSelectionRange(selection.start,selection.end)
 const field=$('#formula'),results=$('#calculated')
 const rows=gridRecords(),samples=[currentContact(),rows.find(r=>r!==currentContact())].filter(Boolean)
 function show(){
  const text=field.value.trim()
  const problems=!/^\$\{[\s\S]+\}$/.test(text)?['Use uma expressão entre '+String.fromCharCode(36)+'{ e }.']:inspectTemplateSyntax(text).map(i=>i.message)
  const values=samples.map(row=>{
   const errors=formulaIssues(text,row)
   problems.push(...errors)
   return `<div><small>${esc(displayName(row))}</small><strong>${esc(errors.length?'—':renderExpressions(text,norm(row)))}</strong></div>`
  })
  results.innerHTML='<div class="fieldrow">'+values.join('')+'</div>'+[...new Set(problems)].map(p=>'<p class="error">'+esc(p)+'</p>').join('')
  $('[data-act=useFormula]').disabled=!!problems.length
  field.setAttribute('aria-invalid',String(!!problems.length))
  all('.operand input').forEach((el,i)=>el.setAttribute('aria-invalid',String(i>0&&$('#operation').value==='/'&&!el.hidden&&Number(el.value)===0)))
 }
 function build(){
  let body
  if(condition){
   const literal=id=>JSON.stringify($(id).value)
   body='$.if('+$('#ifField').value+$('#ifOp').value+literal('#ifValue')+', '+literal('#yes')+', '+literal('#no')+')'
  }else if(math){
   const op=$('#operation').value
   const args=all('.operand').map(el=>el.querySelector('select').value||el.querySelector('input').value.replace(',','.'))
   body=args.some(s=>!s)?'':op.length===1?args.join(' '+op+' '):'$.'+op+'('+args.join(', ')+')'
  }else{
   const k=$('#functionName').value
   const args=k==='emconversa'?'15':k==='if'?"$.vazio(nome), 'Olá', nome":['and','or','xor'].includes(k)?'$.vazio(nome), $.vazio(telefone)':k.startsWith('is')||k==='vazio'?'nome':['media','min','max'].includes(k)?'12, 18':'12.75'
   body='$.'+k+'('+args+')'
  }
  field.value=body?'${'+body+'}':''
  show()
 }
 if(condition){
  const [test,yes,no]=ast?.args||[]
  $('#ifField').value=test?.left.name??(headers.includes('destino')?'destino':headers[0])
  $('#ifOp').value=test?.operator??'='
  const suggest=()=>{
   const key=$('#ifField').value
   $('#suggested').innerHTML=[...new Set(rows.slice(0,250).map(r=>r[key]))].map(v=>'<option>'+esc(v)+'</option>').join('')
   $('#ifValue').value=currentContact()[key]||''
  }
  suggest();$('#ifField').oninput=suggest
  if(test)$('#ifValue').value=test.right.value
  $('#yes').value=yes?.value??(headers.includes('destino')?'Embarque no cais':'Sim')
  $('#no').value=no?.value??(headers.includes('destino')?'Confira o ponto de encontro':'Não')
 }else if(math){
  function operand(arg){
   const el=document.createElement('div');el.className='fieldrow operand'
   el.innerHTML=`<label>Origem<select><option value="">Número</option>${choices}</select></label><label>Valor<input type="number" step="any"></label><button aria-label="Remover valor">@Trash2@</button>`
   const source=el.querySelector('select'),input=el.querySelector('input')
   source.value=arg.name||'';input.value=arg.value??0
   source.oninput=()=>{input.hidden=input.parentElement.hidden=!!source.value}
   source.oninput()
   el.querySelector('button').onclick=()=>{el.remove();refresh();build()}
   $('#valuesMath').append(el);refresh()
  }
  function refresh(){const buttons=all('.operand button');buttons.forEach(b=>b.disabled=buttons.length<=2)}
  $('#operation').value=ast?.name||'media'
  ;(ast?.args||[{value:12},{value:18}]).forEach(operand)
  $('#addValue').onclick=()=>{operand({value:0});build()}
 }else if(kind==='logic')$('#functionName').value='and'
 $('#builder').oninput=build
 field.oninput=()=>{if(condition||math){$('#builder').hidden=true;$('#advancedFormula summary').textContent='Fórmula personalizada'}show()}
 if(selection){field.value=selection.text;show()}else build()
}
