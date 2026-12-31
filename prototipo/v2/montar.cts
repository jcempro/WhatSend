// FT-042 · Composição interna do protótipo. Executar da raiz com Node 22.21+.
const fs = require('node:fs')
const path = require('node:path')
const { buildOfflineBundle } = require('../../scripts/build-offline-bundle')
const { renderGuiIcon } = require('../../src/gui-icons')
const { icons } = require('lucide')
const read = (name: string) => fs.readFileSync(path.join(__dirname, name), 'utf8')
const cache = path.join(__dirname, '../.local')
const base = path.join(cache, 'WhatSend-Modelo-Offline.html')
if (!process.argv.includes('--rapido') || !fs.existsSync(base)) buildOfflineBundle(cache)
const {buildSync} = require('esbuild')
const wa = '@awesome.me/webawesome/dist/'
const components = ['dialog','select','option','callout']
const resources = buildSync({
  stdin:{contents:[...components.map(k=>'components/'+k+'/'+k+'.js'),'translations/pt.js','styles/themes/default.css'].map(p=>'import "'+wa+p+'"').join(';'),resolveDir:__dirname},
  // Os ícones internos são data URIs. A biblioteca não precisa de rede nem de relaxamento da CSP.
  banner:{js:'((fetch)=>{'},footer:{js:'})(async url=>{if(!String(url).startsWith("data:image/svg+xml,"))throw Error("Ícone externo indisponível");return new Response(decodeURIComponent(url.slice(url.indexOf(",")+1)))})'},
  bundle:true, minify:true, format:'iife', target:'es2022',write:false,outdir:cache
}).outputFiles
const resource = suffix=>resources.find(f=>f.path.endsWith(suffix)).text
const license=read('node_modules/@awesome.me/webawesome/LICENSE.md').replaceAll('<','&lt;')
function compose(edition:string, payload=''){
let html = fs.readFileSync(base, 'utf8').replaceAll('\r\n','\n')
const bundle=edition==='offline'
const demo=edition==='demo'
const gui = read('../../src/gui.js')
const emojis = [...gui.match(/const emojiOptions = \[([\s\S]*?)\];/)[1].matchAll(/\["([^"]+)",/g)].map(m=>m[1])
if (emojis.length !== 60) throw Error('Confira o catálogo de emojis.')
// Falhar se uma projeção deixar de ter o ponto de encaixe previsto.
function adapt(match: string | RegExp, replacement: string) {
  const next = html.replace(match, () => replacement)
  if (next === html) throw Error('Projeção incompatível em ' + String(match).slice(0,80))
  html = next
}
const svg = (name: string) => icons[name].map(([tag, attrs]) =>
  '<'+tag+' '+Object.entries(attrs).map(([key,value])=>key+'="'+value+'"').join(' ')+'/>').join('')
const project = (s:string)=>s.replace(/^ *\/\/ <(server|demo)>\r?\n([\s\S]*?)^ *\/\/ <\/\1>/gm,(_,k,body)=> (k==='server'?!bundle:demo)?body:'')
const app = project(project(['estado.ts','interacao.ts','assistente.ts','arquivos.ts',...bundle?[]:['simulador.ts'],'comandos.ts'].map(read).join('\n')))
let frame = read('estrutura.html')
if(bundle) frame = frame.replace(/<section class="card pad online">[\s\S]*?<\/section>/,'').replace(/<div id="sender"[\s\S]*?<\/div>/,'').replace(/^.*(?:class="[^"]*online|id="activity"|id="progress").*$/gm,'')
if(!demo)frame=frame.replace(/^.*class="option" data-act="mode".*$/gm,'').replace('class="mode" data-act="mode"','class="mode" disabled').replace('</span>@ChevronDown@</button>','</span></button>')
const used = [...new Set([...((frame+app).matchAll(/@([A-Z]\w*)@/g))].map(m=>m[1]))]
const symbols = used.map(k=>'<symbol id="lucide-'+k+'" viewBox="0 0 24 24">'+svg(k)+'</symbol>').join('')
const iconize = (s: string) => s.replace(/@([A-Z]\w*)@/g,(_,k)=>'<svg class="ico" aria-hidden="true"><use href="#lucide-'+k+'"/></svg>')
const wallpaper = ['Heart','Smile','Star','Camera','Sun','Paperclip','Cloud','Send','Music','Coffee','MessageCircle','Sparkles','MapPin','Plane','Palmtree','Moon','Gift','Flower2','Headphones','Bike'].map((k,i)=>{
  const x = 8 + (i%5)*48 + (i%2)*11, y = 8 + Math.floor(i/5)*47 + (i%3)*4
  return '<g transform="translate('+x+' '+y+') rotate('+(i%2?20:-15)+' 12 12) scale(.85)">'+svg(k)+'<circle cx="32" cy="24" r="1.5"/></g>'
}).join('')
const wall = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="188" fill="none" stroke="#738d84" stroke-opacity=".16" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.3">'+wallpaper+'</svg>'
const styles = (read('../interface.css')+'\n'+read('interface.css')).replace('WALLPAPER',Buffer.from(wall).toString('base64'))
const frameHtml = iconize(frame).replaceAll('UPGRADE',renderGuiIcon('iconify:game-icons:upgrade'))
  .replaceAll('OFFLINE',renderGuiIcon('iconify:streamline-sharp:download-box-1-solid'))
  .replace('BRAND',html.match(/rel="icon" href="([^"]+)"/)[1])
adapt(/<style>\s*:root\s*\{[\s\S]*?<\/style>\s*<\/head>/,'<style>'+resource('.css')+'\n'+styles+'</style><script>WA_RUNTIME</script></head>')
adapt(/<header>.*?<\/header>/,'<svg class="wa-icon-sprite" aria-hidden="true">'+symbols+'</svg>'+frameHtml)
adapt('<body>', '<body class="boot" data-edition="'+edition+'"><pre hidden id="waLicense">'+license+'</pre>'+(payload?'<script type="application/octet-stream" id="bundleFile">'+payload+'</script>':''))
adapt('var STORAGE_KEY="whatsend.offline-editor.v1";var NAMED_KEY="whatsend.offline-editor.v1.named.";', 'var STORAGE_KEY="whatsend.prototipo.v2.'+edition+'";var NAMED_KEY=STORAGE_KEY+".named.";')
adapt(/\["✅".*?"🙏"\]/, JSON.stringify(emojis))
adapt('return {filename,type,caption:part.caption};', 'return {filename,type,source,caption:part.caption};')
// Projeta as funções puras do executor. O editor já separou o rodapé embedded.
const renderer = [
  'const {evaluateExpression,isSimpleIdentifierExpression,parseExpression}=WhatSendExpression;',
  'const {normalizeTemplateText,decodeHtmlEntities,replaceDayPeriodMarkers}=WhatSendPostingLayout;',
  'const {validateSender,appendSenderSpacing,formatNameForMessage,isSenderExpression,SENDER_PREVIEW_EXAMPLE,splitAttachmentFooter:parseEmbeddedTemplate}=WhatSendTemplateContract;',
  read('../../src/utils.js').match(/function normalizeFieldName[\s\S]*?(?=function getRecordValue)/)[0],
  read('../../src/template.js').match(/function applyTemplate[\s\S]*?(?=function parseTemplateParts)/)[0],
].join('\n')
adapt(/function renderExpressions\(source,data\)[^\n]+/,renderer)
adapt('const row=table.getSelectedData()[0] || table.getData()[0] || {};','const row=currentContact();')

adapt('const rendered=WhatSendPostingLayout.replaceDayPeriodMarkers(text);','const rendered=WhatSendPostingLayout.replaceDayPeriodMarkers(stripPause(text));')
if(!bundle)adapt('var STORAGE_KEY=',read('../../src/recipient-scheduler.js').split('module.exports')[0]+
  read('../../src/utils.js').match(/function calculateDifferencePercent[\s\S]*?(?=function parseDateMs)/)[0]+
  read('../../src/tracking.js').match(/function normalizeTemplateForTracking[\s\S]*?(?=function getTemplateFingerprint)/)[0]+'var STORAGE_KEY=')
adapt('renderEditorPreview(preview,{variants:postings.length ? [{index:0,postings}] : []});','renderEditorPreview(preview,{variants:postings.some(p=>p.items.length) ? [{index:0,postings}] : []});\n  decorate(postings);')
adapt(/function renderModelTabs\(\)\{[\s\S]*?(?=function followEditorSelection)/,'')
adapt(/function replaceSelection\(before,after,value\).*?\r?\n/,'')
adapt(/document.getElementById\("saveTemplateLocalButton"\).addEventListener[\s\S]*?(?=document.getElementById\("newEditionButton"\).addEventListener)/,'')
adapt('templateHighlight.textContent=templateText.value+"\\n";document.getElementById("templateSaveState").textContent="Salvo localmente";','highlight();')
adapt('if(!issues.length){advisories.textContent="Nenhuma ocorrência ativa.";}','advisories.hidden=!issues.length;')
adapt(/function saveState\(\)[\s\S]*?(?=function localSnapshot)/,'')
adapt('function gridRecords(){','function gridRecords(){return rowCache??=readRecords()}\nfunction readRecords(){')
adapt('table.on("dataChanged",function(){validateGrid();renderPreview();saveState();});','table.on("dataProcessed",baseChanged);table.on("dataChanged",baseChanged);')
adapt(/document.getElementById\("addColumn"\).addEventListener[\s\S]*?(?=document.querySelectorAll\("\[data-wrap\]"\))/, '')
adapt(/document.getElementById\("newEditionButton"\).addEventListener[^\n]*/,'')
html=html.replaceAll('!confirm("Substituir','!await ask("Substituir')
adapt('atomicamente o modelo e o CSV atuais?', 'o modelo e a lista atuais pelos dados do pacote?')
adapt('await applyCsv(await readFile(file));','await applyCsv(await readFile(file));clearFileError();')
adapt('setStatus(csvStatus,error.message,"error");}event.target.value="";','fileProblem(error,true);}event.target.value="";')
adapt('setStatus(modelStatus,error.message,"error");','fileProblem(error,false);')
adapt('setStatus(modelStatus,"Pacote íntegro','clearFileError();setStatus(modelStatus,"Pacote íntegro')
adapt(/document.getElementById\("deleteRows"\).addEventListener[^\n]*/,'')
adapt('selectableRows:true','rowHeader:{formatter:"rowSelection",headerSort:false,frozen:true,width:46,hozAlign:"center"},selectableRows:true,selectableRowsCheck:()=>true')
adapt('row.getCells()[0].edit();','row.getCell(headers[0]).edit();')
adapt('table.on("rowSelectionChanged",renderPreview);','table.on("rowSelectionChanged",selectionChanged);')
adapt('var parsed=WhatSendCsv.parseCsv(content);','checkedCsv(content);var parsed=WhatSendCsv.parseCsv(content);')
adapt('var grid=parsed.csvContent==null', 'if(parsed.csvContent!=null)checkedCsv(parsed.csvContent);var grid=parsed.csvContent==null')
adapt('reader.readAsText(file);','reader.readAsArrayBuffer(file);')
adapt('title:name,field:name','title:name,titleFormatter:"plaintext",field:name,formatter:"plaintext"')
adapt('tabEndNewRow:true','nestedFieldSeparator:false,tabEndNewRow:true')
adapt('return{version:1,template:modelContent()', 'return{version:1,title:document.getElementById("templateActiveName").textContent,template:modelContent()')
adapt('setModel(state.template);','setModel(state.template);selectedTitle=state.title||"Sem nome";setText("templateActiveName",selectedTitle);')
adapt('setModel(await readFile(file));preservedPackage=null;', 'setModel(await readFile(file));preservedPackage=null;resetSource();')

adapt('advisories.append(button);','button.textContent+=" Trecho “"+issue.value+"”";advisories.append(button);if(issue.severity==="warning")allowName(issue,button);')
adapt('templateText.classList.toggle("editor-alert",issues.length>0);','issues=issues.filter(i=>!acknowledged.has(i.index));pane.classList.toggle("editor-alert",issues.length>0);')
adapt('resolve(String(reader.result||""));','resolve(decode(reader.result));')
adapt('table.on("tableBuilt",async function(){await restoreState();restored=true;renderAdvisories();validateGrid();});',
  'const rules='+JSON.stringify(Object.fromEntries(Object.entries(require('../../src/config-restrictions.json').env).filter(([k])=>!bundle||['RECENT_CONVERSATION_MINUTES','TEMPLATE_VARIANT_MIN_LENGTH'].includes(k))))+';\nconst landscape="data:image/svg+xml;base64,'+Buffer.from(read('../baia.svg')).toString('base64')+'";\n'+
  iconize(app).replace('FIXED_EDITION',edition)+'\ntable.on("tableBuilt",async function(){await restoreState();restored=true;renderAdvisories();validateGrid();ready();});')
return html.replace(/\r\n/g,'\n').replace(/[ \t]+$/gm,'').replace('WA_RUNTIME',()=>resource('.js').replace(/ \t\n/g,'\\x20\\t\n').replace(/<\/script/gi,'<\\/script'))
}
const offline = compose('offline')
const payload=require('node:zlib').gzipSync(offline,{level:9}).toString('base64')
for(const [file,source] of [['offline',offline],['index',compose('demo',payload)],['executor',compose('executor',payload)]]){
  for(const match of source.matchAll(/<script>([\s\S]*?)<\/script>/g))new (require('node:vm').Script)(match[1],{filename:file})
  if(source.includes('FIXED_EDITION')||source.includes('// <demo>')||source.includes('// <server>'))throw Error('Projeção incompleta')
  fs.writeFileSync(path.join(__dirname,file+'.html'),source)
  console.log(file,Buffer.byteLength(source),'bytes')
}
