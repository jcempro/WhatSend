// FT-044 · Composição interna do protótipo. Executar da raiz com Node 22.21+.
const fs = require('node:fs')
const path = require('node:path')
const { buildOfflineBundle } = require('../../scripts/build-offline-bundle')
const { renderGuiIcon, getGuiIconManifest } = require('../../src/gui-icons')
const inventory = getGuiIconManifest(),
  emitted = {}
const { icons } = require('lucide')
const read = (name: string) => fs.readFileSync(path.join(__dirname, name), 'utf8')
const cache = path.join(__dirname, '../.local')
const base = path.join(cache, 'WhatSend-Modelo-Offline.html')
if (!process.argv.includes('--rapido') || !fs.existsSync(base)) buildOfflineBundle(cache)
const { buildSync } = require('esbuild')
const wa = '@awesome.me/webawesome/dist/'
const components = ['dialog', 'select', 'option', 'callout']
const resources = buildSync({
  stdin: {
    contents: [
      ...components.map((k) => 'components/' + k + '/' + k + '.js'),
      'translations/pt.js',
      'styles/themes/default.css',
    ]
      .map((p) => 'import "' + wa + p + '"')
      .join(';'),
    resolveDir: __dirname,
  },
  // Os ícones internos são data URIs. A biblioteca não precisa de rede nem de relaxamento da CSP.
  banner: { js: '((fetch)=>{' },
  footer: {
    js: '})(async url=>{if(!String(url).startsWith("data:image/svg+xml,"))throw Error("Ícone externo indisponível");return new Response(decodeURIComponent(url.slice(url.indexOf(",")+1)))})',
  },
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  write: false,
  outdir: cache,
}).outputFiles
const resource = (suffix) => resources.find((f) => f.path.endsWith(suffix)).text
const license = read('node_modules/@awesome.me/webawesome/LICENSE.md').replaceAll('<', '&lt;')
function compose(edition: string) {
  let html = fs.readFileSync(base, 'utf8').replaceAll('\r\n', '\n')
  const bundle = edition === 'offline'
  const demo = edition === 'demo'
  const real = edition === 'real'
  const gui = read('../../src/gui.js')
  const emojis = [
    ...gui.match(/const emojiOptions = \[([\s\S]*?)\];/)[1].matchAll(/\["([^"]+)",/g),
  ].map((m) => m[1])
  if (emojis.length !== 60) throw Error('Confira o catálogo de emojis.')
  // Falhar se uma projeção deixar de ter o ponto de encaixe previsto.
  function adapt(match: string | RegExp, replacement: string) {
    const next = html.replace(match, () => replacement)
    if (next === html) throw Error('Projeção incompatível em ' + String(match).slice(0, 80))
    html = next
  }
  const svg = (name: string) =>
    icons[name]
      .map(
        ([tag, attrs]) =>
          '<' +
          tag +
          ' ' +
          Object.entries(attrs)
            .map(([key, value]) => key + '="' + value + '"')
            .join(' ') +
          '/>',
      )
      .join('')
  // Trate escopos aninhados em uma passagem e recuse marcadores sem par.
  function project(name: string) {
    const stack: string[] = []
    const output: string[] = []
    for (const line of read(name).split(/\r?\n/)) {
      const tag = line.match(/^\s*\/\/ <(\/?)(server|demo|lab|real)>\s*$/)
      if (tag) {
        if (!tag[1]) stack.push(tag[2])
        else if (stack.pop() !== tag[2]) throw Error('Fechamento de escopo inválido em ' + name)
      } else if (!stack.some((part) => part === 'server' ? bundle : part === 'real' ? !real : part === 'lab' ? real : !demo)) {
        output.push(line)
      }
    }
    if (stack.length) throw Error('Escopo sem fechamento em ' + name)
    return output.join('\n')
  }
  // O arquivo avulso sequer carrega os módulos do executor.
  const editor = [
    'editor/estado.ts',
    'editor/rascunho.ts',
    'editor/interacao.ts',
    'editor/assistente.ts',
    'editor/planilha.ts',
    'editor/edicoes.ts',
    'editor/conferencia.ts',
  ]
  const executor = bundle
    ? []
    : [
        'executor/publico.ts',
        ...(real ? [] : ['executor/sessoes.ts']),
        'executor/configuracoes.ts',
        'executor/revisao.ts',
        real ? 'executor/real.ts' : 'executor/conexao.ts',
      ]
  const sources = ['regras.cjs', ...editor, ...executor, 'editor/comandos.ts']
  const app = sources.map(project).join('\n')
  const version = require('./package.json').version.split('.').slice(0, 2).join('.')
  let frame = read('editor/estrutura.html').replace('PROTOTYPE_VERSION', version)
  if (bundle)
    frame = frame
      .replace(/<section class="card pad online">[\s\S]*?<\/section>/, '')
      .replace(/<div id="sender"[\s\S]*?<\/div>/, '')
      .replace(/^.*(?:class="[^"]*online|id="activity"|id="progress").*$/gm, '')
  if (!demo)
    frame = frame
      .replace(/^.*class="option" data-act="mode".*$/gm, '')
      .replace('class="mode" data-act="mode"', 'class="mode" disabled')
      .replace('</span>@ChevronDown@</button>', '</span></button>')
  if (real) frame = frame
    .replace('Servidor simulado', 'Executor local')
    .replace('Simulação', 'WhatsApp')
    .replace('Desligar simulação', 'Desligar executor')
    .replace('da simulação', 'do envio')
    .replace('<div class="online" id="connection"', '<div class="line online"><strong id="liveStatus" role="status">Consultando o executor…</strong><button data-act="session">Sessões</button><button data-act="defaults">Arquivos do servidor</button><a href="/classico">Interface clássica</a></div><div class="online" id="connection"')
  const used = [...new Set([...(frame + app).matchAll(/@([A-Z]\w*)@/g)].map((m) => m[1]))]
  const qualified = (name: string) =>
    'lucide:' + name.replace(/([a-z])([A-Z0-9])/g, '$1-$2').toLowerCase()
  const symbols = used
    .map(
      (k) =>
        '<symbol data-icon-key="' +
        qualified(k) +
        '" id="lucide-' +
        k +
        '" viewBox="0 0 24 24">' +
        svg(k) +
        '</symbol>',
    )
    .join('')
  const iconize = (s: string) =>
    s.replace(
      /@([A-Z]\w*)@/g,
      (_, k) => '<svg class="ico" aria-hidden="true"><use href="#lucide-' + k + '"/></svg>',
    )
  const wallpaper = [
    'Heart',
    'Smile',
    'Star',
    'Camera',
    'Sun',
    'Paperclip',
    'Cloud',
    'Send',
    'Music',
    'Coffee',
    'MessageCircle',
    'Sparkles',
    'MapPin',
    'Plane',
    'Palmtree',
    'Moon',
    'Gift',
    'Flower2',
    'Headphones',
    'Bike',
  ]
    .map((k, i) => {
      const x = 8 + (i % 5) * 48 + (i % 2) * 11,
        y = 8 + Math.floor(i / 5) * 47 + (i % 3) * 4
      return (
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ') rotate(' +
        (i % 2 ? 20 : -15) +
        ' 12 12) scale(.85)">' +
        svg(k) +
        '<circle cx="32" cy="24" r="1.5"/></g>'
      )
    })
    .join('')
  const wall =
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="188" fill="none" stroke="#738d84" stroke-opacity=".16" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.3">' +
    wallpaper +
    '</svg>'
  const styles = (read('../interface.css') + '\n' + read('editor/interface.css')).replace(
    'WALLPAPER',
    Buffer.from(wall).toString('base64'),
  )
  const frameHtml = iconize(frame)
    .replaceAll('UPGRADE', renderGuiIcon('iconify:game-icons:upgrade'))
    .replaceAll('OFFLINE', renderGuiIcon('iconify:streamline-sharp:download-box-1-solid'))
    .replace('BRAND', html.match(/rel="icon" href="([^"]+)"/)[1])
  adapt(
    /<style>\s*:root\s*\{[\s\S]*?<\/style>\s*<\/head>/,
    '<style>' + resource('.css') + '\n' + styles + '</style><script>WA_RUNTIME</script></head>',
  )
  adapt(
    /<header>.*?<\/header>/,
    '<svg class="wa-icon-sprite" aria-hidden="true">' + symbols + '</svg>' + frameHtml,
  )

  adapt(
    '<body>',
    '<body class="boot" data-edition="' +
      edition +
      '"><pre hidden id="waLicense">' +
      license +
      '</pre>',
  )
  if (!bundle) adapt("connect-src 'none'", "connect-src 'self'")
  adapt(
    'var STORAGE_KEY="whatsend.offline-editor.v1";var NAMED_KEY="whatsend.offline-editor.v1.named.";',
    'var STORAGE_KEY="whatsend.prototipo.v4.' + edition + '";var NAMED_KEY=STORAGE_KEY+".named.";',
  )
  adapt(/\["✅".*?"🙏"\]/, JSON.stringify(emojis))
  adapt(
    'return {filename,type,caption:part.caption};',
    'return {filename,type,source,caption:part.caption};',
  )
  // Projeta as funções puras do executor. O editor já separou o rodapé embedded.
  const renderer = [
    'const {evaluateExpression,isSimpleIdentifierExpression,parseExpression}=WhatSendExpression;',
    'const {normalizeTemplateText,decodeHtmlEntities,replaceDayPeriodMarkers}=WhatSendPostingLayout;',
    'const {validateSender,appendSenderSpacing,formatNameForMessage,isSenderExpression,SENDER_PREVIEW_EXAMPLE,splitAttachmentFooter:parseEmbeddedTemplate}=WhatSendTemplateContract;',
    read('../../src/utils.js').match(
      /function normalizeFieldName[\s\S]*?(?=function getRecordValue)/,
    )[0],
    read('../../src/template.js').match(
      /function applyTemplate[\s\S]*?(?=function parseTemplateParts)/,
    )[0],
  ].join('\n')
  adapt(/function renderExpressions\(source,data\)[^\n]+/, renderer)
  adapt(
    'const row=table.getSelectedData()[0] || table.getData()[0] || {};',
    'const row=currentContact();',
  )

  adapt(
    'const rendered=WhatSendPostingLayout.replaceDayPeriodMarkers(text);',
    'const rendered=WhatSendPostingLayout.replaceDayPeriodMarkers(stripPause(text));',
  )
  adapt(
    /function replaceTemplateExpressions\(template, callback\)[\s\S]*?(?=function renderTemplatePreview|function inspectTemplateSyntax)/,
    'function replaceTemplateExpressions(template,callback){return policy.replace(template,callback)}\n',
  )
  adapt(
    /function readTemplateExpression\(source, start\)[\s\S]*?(?=function findBareBraceClosingIndex)/,
    'function readTemplateExpression(source,start){return policy.read(source,start)}\n',
  )
  adapt(
    'renderEditorPreview(preview,{variants:postings.length ? [{index:0,postings}] : []});',
    'renderEditorPreview(preview,{variants:postings.some(p=>p.items.length) ? [{index:0,postings}] : []});\n  decorate(postings);',
  )
  adapt(/function renderModelTabs\(\)\{[\s\S]*?(?=function followEditorSelection)/, '')
  adapt(/function replaceSelection\(before,after,value\).*?\r?\n/, '')
  adapt(
    /document.getElementById\("saveTemplateLocalButton"\).addEventListener[\s\S]*?(?=document.getElementById\("newEditionButton"\).addEventListener)/,
    '',
  )
  adapt(
    'templateHighlight.textContent=templateText.value+"\\n";document.getElementById("templateSaveState").textContent="Salvo localmente";',
    'highlight();',
  )
  adapt(
    'if(!issues.length){advisories.textContent="Nenhuma ocorrência ativa.";}',
    'advisories.hidden=!issues.length;',
  )
  adapt(/function saveState\(\)[\s\S]*?(?=function localSnapshot)/, '')
  adapt(
    'table.getRows().forEach(function(row){row.getCells().forEach(function(cell){cell.getElement().classList.remove("invalid-cell");});});',
    'document.querySelectorAll("#csvGrid .invalid-cell").forEach(cell=>cell.classList.remove("invalid-cell"));',
  )
  adapt(
    'function gridRecords(){',
    'function gridRecords(){return rowCache??=readRecords()}\nfunction readRecords(){',
  )
  adapt(
    'table.on("dataChanged",function(){validateGrid();renderPreview();saveState();});',
    'table.on("dataProcessed",baseChanged);table.on("dataChanged",baseChanged);',
  )
  adapt(
    /document.getElementById\("addColumn"\).addEventListener[\s\S]*?(?=document.querySelectorAll\("\[data-wrap\]"\))/,
    '',
  )
  adapt(/document.getElementById\("newEditionButton"\).addEventListener[^\n]*/, '')
  html = html.replaceAll('!confirm("Substituir', '!await ask("Substituir')
  adapt(
    'var gridContent=gridRecords().length || packageCsvName || selectedCsvName ?',
    'var gridContent=includeContacts && gridRecords().length ?',
  )
  adapt(
    'preservedPackage?.csv && importedGridContent===gridContent ?',
    'gridContent!=null && preservedPackage?.csv && importedGridContent===gridContent ?',
  )
  adapt(
    'preservedPackage=documentValue;\n    importedGridContent=gridContent;',
    'if(includeContacts){preservedPackage=documentValue;importedGridContent=gridContent;}',
  )
  adapt('Pacote íntegro salvo localmente.', 'Pacote verificado. Confira o download no navegador.')
  adapt('CSV salvo localmente.', 'CSV preparado. Confira o download no navegador.')
  adapt(
    'document.getElementById("savePackageButton").addEventListener("click",async function(){',
    'async function exportPackage(){',
  )
  adapt('}\n});\ndocument.getElementById("addRow")', '}\n}\ndocument.getElementById("addRow")')
  adapt('atomicamente o modelo e o CSV atuais?', 'o modelo e a lista atuais pelos dados do pacote?')
  adapt(
    'await applyCsv(await readFile(file));',
    'await applyCsv(await readFile(file));originLabel="CSV";dismissWelcome();clearFileError();',
  )
  adapt(
    'setStatus(csvStatus,error.message,"error");}event.target.value="";',
    'fileProblem(error,true);}event.target.value="";',
  )
  adapt('setStatus(modelStatus,error.message,"error");', 'fileProblem(error,false);')
  adapt(
    'setStatus(modelStatus,"Pacote íntegro',
    'originLabel="Pacote";dismissWelcome();clearFileError();setStatus(modelStatus,"Pacote íntegro',
  )
  adapt(/document.getElementById\("deleteRows"\).addEventListener[^\n]*/, '')
  adapt(
    'selectableRows:true',
    'rowHeader:{formatter:"rowSelection",headerSort:false,frozen:true,width:46,hozAlign:"center"},selectableRows:"highlight"',
  )
  adapt('row.getCells()[0].edit();', 'row.getCell(headers[0]).edit();')
  adapt(
    'table.on("rowSelectionChanged",renderPreview);',
    'table.on("rowSelectionChanged",selectionChanged);',
  )
  adapt(
    'var parsed=WhatSendCsv.parseCsv(content);',
    'checkedCsv(content);var parsed=WhatSendCsv.parseCsv(content);',
  )
  adapt(
    'var grid=parsed.csvContent==null',
    'if(parsed.csvContent!=null)checkedCsv(parsed.csvContent);var grid=parsed.csvContent==null',
  )
  adapt('reader.readAsText(file);', 'reader.readAsArrayBuffer(file);')

  adapt(
    'title:name,field:name',
    'title:name,titleFormatter:"plaintext",field:name,formatter:"plaintext"',
  )
  adapt('tabEndNewRow:true', 'nestedFieldSeparator:false,tabEndNewRow:true')
  adapt(
    'return{version:1,template:modelContent()',
    'return{version:1,title:document.getElementById("templateActiveName").textContent,template:modelContent()',
  )
  adapt(
    'setModel(state.template);',
    'setModel(state.template);selectedTitle=state.title||"Sem nome";setText("templateActiveName",selectedTitle);',
  )
  adapt(
    'setModel(await readFile(file));preservedPackage=null;',
    'setModel(await readFile(file));preservedPackage=null;resetSource();',
  )

  adapt(
    'advisories.append(button);',
    'button.textContent+=" Trecho “"+issue.value+"”";advisories.append(button);if(issue.severity==="warning")allowName(issue,button);',
  )
  adapt(
    'templateText.classList.toggle("editor-alert",issues.length>0);',
    'issues=issues.filter(i=>!acknowledged.has(i.index));pane.classList.toggle("editor-alert",issues.length>0);',
  )
  adapt('resolve(String(reader.result||""));', 'resolve(decode(reader.result));')
  adapt(
    'table.on("tableBuilt",async function(){await restoreState();restored=true;renderAdvisories();validateGrid();});',
    'const rules=' +
      JSON.stringify(
        Object.fromEntries(
          Object.entries(require('./restricoes.cjs')).filter(
            ([k]) =>
              !bundle || ['RECENT_CONVERSATION_MINUTES', 'TEMPLATE_VARIANT_MIN_LENGTH'].includes(k),
          ),
        ),
      ) +
      ';\nconst landscape="data:image/svg+xml;base64,' +
      Buffer.from(read('../baia.svg')).toString('base64') +
      '";\n' +
      iconize(app)
        .replace('FIXED_EDITION', edition)
        .replace('OFFLINE_HASH', bundle ? '' : offlineHash)
        .replace('EDITOR_VERSION', require('../../package.json').version) +
      '\ntable.on("tableBuilt",async function(){await restoreState();restored=true;renderAdvisories();validateGrid();ready();});',
  )
  // Consolidar a extensão local de Lucide com o registro do produto antes de emitir.
  const known = new Map(),
    catalog = []
  html = html.replace(/<svg class="wa-icon-sprite"[^>]*>([\s\S]+?)<\/svg>/g, (_, body) => {
    for (const match of body.matchAll(/<symbol [^>]*>[\s\S]*?<\/symbol>/g)) {
      const symbol = match[0],
        id = symbol.match(/\bid="([^"]+)"/)[1],
        key = symbol.match(/data-icon-key="([^"]+)"/)[1]
      catalog.push({ id, key, symbol })
    }
    return ''
  })
  for (const { id, key } of catalog) {
    if (!known.has(key)) known.set(key, id)
    else html = html.replaceAll('href="#' + id + '"', 'href="#' + known.get(key) + '"')
  }
  let sprite = ''
  const localManifest = {}
  for (const { id, key, symbol } of catalog) {
    if (id !== known.get(key) || !html.includes('href="#' + id + '"')) continue
    const record =
      inventory[key] ??
      (key.startsWith('lucide:')
        ? {
            provider: 'lucide',
            package: 'lucide',
            style: 'outline',
            collection: '',
            license: 'ISC',
            sourceUrl: 'https://lucide.dev/icons/',
            version: require('../../node_modules/lucide/package.json').version,
            consumers: ['prototipo:v4'],
          }
        : null)
    if (!record || /<(?:script|foreignObject)|\son\w+=/i.test(symbol))
      throw Error('Símbolo indisponível ' + key)
    sprite += symbol
    localManifest[key] = { ...record, symbol: '#' + id }
    emitted[key] ??= { ...record, geometry: symbol, editions: [] }
    emitted[key].editions.push(edition)
  }
  adapt(
    /<script type="application\/json" id="guiIconManifest">[^<]+<\/script>/,
    '<script type="application/json" id="guiIconManifest">' +
      JSON.stringify(localManifest) +
      '</script>',
  )
  html = html.replace(
    '<header>',
    '<svg class="wa-icon-sprite" aria-hidden="true" focusable="false">' + sprite + '</svg><header>',
  )
  return html
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .replace('WA_RUNTIME', () =>
      resource('.js')
        .replace(/ \t\n/g, '\\x20\\t\n')
        .replace(/<\/script/gi, '<\\/script'),
    )
}
const offline = compose('offline')
const offlineHash = require('node:crypto').createHash('sha256').update(offline).digest('hex')
const credits = require('../../src/attributions').renderAttributionsPage(
  require('../../src/attributions.json'),
  { faviconHref: 'data:,' },
)
fs.writeFileSync(
  path.join(__dirname, 'atribuicoes.html'),
  credits
    .replace(/[ \t]+$/gm, '')
    .replace(
      '</body>',
      '<section><h2>Componentes do protótipo · Web Awesome 3.16.0</h2><p>' +
        license +
        '</p></section></body>',
    ),
)
for (const [file, source] of [
  ['offline', offline],
  ['index', compose('demo')],
  ['executor', compose('executor')],
  ['real', compose('real')],
]) {
  for (const match of source.matchAll(/<script>([\s\S]*?)<\/script>/g))
    new (require('node:vm').Script)(match[1], { filename: file })
  if (
    source.includes('FIXED_EDITION') ||
    source.includes('// <demo>') ||
    source.includes('// <server>')
  )
    throw Error('Projeção incompleta')
  fs.writeFileSync(path.join(__dirname, file + '.html'), source)
  console.log(file, Buffer.byteLength(source), 'bytes')
}
fs.writeFileSync(path.join(__dirname, 'icones.json'), JSON.stringify(emitted, null, 2) + '\n')
