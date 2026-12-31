// <lab>
const faultNames = {
  pre: 'Erro antes do primeiro envio',
  lookup: 'Falha ao consultar número',
  partial: 'Falha de uma postagem',
  disconnect: 'Perda de conexão',
  voice: 'Falha de voz e áudio comum',
}
// </lab>
const explanations = {
  GUI_PORT:
    'Endereço local de abertura do executor. Troque 3137 por 3138 se a porta estiver ocupada. A porta só muda ao reiniciar.',
  MIN_DELAY_MS:
    'Menor espera entre envios. Com 8 e máximo de 20, o intervalo fica entre 8 e 20 segundos.',
  MAX_DELAY_MS:
    'Limite superior da espera. Aumentá-lo permite pausas maiores. Confira o mínimo antes de reduzir.',
  RECENT_CONVERSATION_MINUTES:
    'A função de conversa recente usa esta janela. Uma resposta há 12 min conta com 15 min e fica fora com 10 min.',
  RECIPIENT_INTERLEAVING_ENABLED:
    'Desligado, termina a sequência de uma pessoa primeiro. Ligado, reparte os turnos entre os contatos do grupo.',
  RECIPIENT_INTERLEAVING_GROUP_SIZE:
    'Com alternância ligada e grupo de 2, Marina e Lucas se revezam antes da próxima dupla.',
  RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE:
    'Limita o tamanho escolhido acima. Teto 5 aceita um grupo de 3, mas impede um de 6.',
  RECIPIENT_MESSAGES_PER_TURN:
    'Com alternância, 1 envia um item por vez e 2 permite dois seguidos. Ceder a vez pode encurtar o turno.',
  RECIPIENT_MESSAGE_DELAY_ENABLED:
    'Ative para espaçar itens destinados à mesma pessoa. Defina também um tempo maior que zero.',
  RECIPIENT_MESSAGE_DELAY_MS:
    'Com o intervalo ativo, 3 dá 3 segundos entre itens da mesma conversa. Use junto com 1 item por turno para intercalar.',
  MEDIA_CONTEXT_READY_TIMEOUT_MS:
    'Quanto esperar pela mídia. Se o carregamento demora, 30000 permite até 30 segundos, mas demora mais para indicar falha.',
  MEDIA_CONTEXT_STABLE_MS:
    'Exige estabilidade antes do envio. Com 500 são 0,5 s. Mantenha a janela menor que o tempo limite.',
  MESSAGE_DIFF_THRESHOLD_PERCENT:
    'No período protegido, um texto com 8% de diferença é pulado com limite de 10% e pode passar com 5%.',
  RESEND_AFTER_HOURS:
    'Com 48, a sessão verifica mensagens semelhantes das últimas 48 horas. Reduzir a janela permite repetir mais cedo.',
  TEMPLATE_VARIANT_MIN_LENGTH:
    'Com 96, cada alternativa precisa de pelo menos 96 caracteres. Para versões curtas, reduza esse mínimo.',
  TEMPLATE_VARIANT_RANDOMIZATION_ENABLED:
    'Ligado, sorteia a ordem inicial das alternativas. Desligado, começa pela primeira aba. Com uma só aba, nada muda.',
}
function guidance(k) {
  if (explanations[k]) return explanations[k]
  const kind = k.startsWith('MEDIA') ? 'anexos' : 'textos'
  if (k.endsWith('RETRIES'))
    return (
      'Para ' +
      kind +
      ', 1 faz uma única tentativa e 3 permite mais duas em caso de falha. Mais tentativas podem atrasar a fila.'
    )
  if (k.endsWith('MAX_DELAY_MS'))
    return (
      'Teto da pausa para ' + kind + '. Com 10000, nenhuma espera entre tentativas ultrapassa 10 s.'
    )
  return (
    'Pausa inicial para ' +
    kind +
    '. Com 1200, as esperas crescem de 1,2 para 2,4 s e seguem até o teto. Requer pelo menos duas tentativas.'
  )
}
const unit = (k) =>
  ['MIN_DELAY_MS', 'MAX_DELAY_MS', 'RECIPIENT_MESSAGE_DELAY_MS'].includes(k) ? 1000 : 1
function configPanel(scope = 'run') {
  const fields = Object.entries(rules).sort(
    ([k, a], [l, b]) =>
      a.groupOrder - b.groupOrder || (k === 'MIN_DELAY_MS' ? -1 : l === 'MIN_DELAY_MS' ? 1 : 0),
  )
  const cfg = Object.assign(
    Object.fromEntries(Object.entries(rules).map(([k, v]) => [k, v.default])),
    scope === 'global' ? {} : prefs.global,
    scope === 'run' ? active()?.params : {},
  )
  const groups = [
    'Intervalo entre envios',
    'Conversa e alternância',
    'Reenvio inteligente',
    'Modelo',
    'Interface local',
    'Mídia e OGG',
    'Retentativas de texto',
  ]
  const saved = scope === 'session' ? active()?.params : prefs[scope]
  function field([k, f]) {
    if (edition === 'real' && scope === 'run' && k === 'GUI_PORT') return ''
    const v = saved?.[k],
      scale = unit(k)
    const origin =
      scope === 'run' && active()?.params?.[k] != null
        ? 'sessão'
        : scope !== 'global' && prefs.global[k] != null
          ? 'global'
          : 'padrão'
    const label =
      scale === 1
        ? f.label
        : f.label.replace('(ms)', '(segundos)').replace('intraconversa', 'na mesma conversa')
    const input =
      f.type === 'boolean'
        ? `<select data-setting="${k}"><option value="">Herdar (${cfg[k] ? 'sim' : 'não'})</option><option value="true" ${v === true ? 'selected' : ''}>Sim</option><option value="false" ${v === false ? 'selected' : ''}>Não</option></select>`
        : `<input type="number" data-setting="${k}" step="${f.type === 'number' ? 'any' : 1 / scale}" min="${(f.min ?? 0) / scale}" max="${f.max == null ? '' : f.max / scale}" value="${v == null ? '' : v / scale}" placeholder="Herdar · ${cfg[k] / scale}">`
    return `<label>${esc(label)}${input}<small>Herdado de ${origin} · ${guidance(k)}</small></label>`
  }
  dialog(
    'Configurações de envio',
    `<div class="note" id="effective" role="status"></div><p>Valores da execução têm prioridade sobre os da sessão e os globais. Deixe em branco para herdar. Mil milissegundos equivalem a um segundo. ${edition === 'real' ? 'Alterações globais e da sessão ficam salvas no executor.' : 'Na simulação os tempos são reduzidos.'}</p>
 <details><summary>Como combinar as opções</summary>
 <p><strong>Manter a sequência</strong> · Deixe a alternância desligada para concluir as instruções de Marina antes das de Lucas.</p>
 <p><strong>Alternar conversas</strong> · Ative a alternância com 2 pessoas e 1 item por turno. A ordem fica Marina, Lucas, Marina. Para separar itens, ative também o intervalo interno.</p>
 <p><strong>Evitar repetição</strong> · Combine 48 h com diferença mínima de 10%. Ignorar histórico permite repetir mensagens já confirmadas.</p></details>
 <label>Aplicar ajustes em<select id="scope"><option value="run">Esta execução</option><option value="session" ${active() ? '' : 'disabled'}>Sessão · ${esc(active()?.name)}</option><option value="global">Todas as sessões</option></select></label>
 ${groups
   .map(
     (g, i) =>
       `<details ${i === 0 ? 'open' : ''}><summary>${i >= 4 ? 'Avançado · ' + esc(g) : esc(g)}</summary><div class="stack">${fields
         .filter(([, f]) => f.group === g)
         .map(field)
         .join('')}</div></details>`,
   )
   .join('')}
 <details><summary>Histórico e retentativas</summary><label><input type="checkbox" id="force" ${force ? 'checked' : ''}>Ignorar histórico neste envio</label>
 <p>Números inválidos continuam bloqueados.</p></details>` +
    // <real>
    `<details><summary>Apagar histórico da sessão</summary>
     <label><input type="checkbox" id="resetHistory" ${resetHistory ? 'checked' : ''}>Limpar antes do próximo envio</label>
     <p>Apaga o registro de enviados da sessão inteira, inclusive de contatos fora do filtro. Para uma exceção temporária, use Ignorar histórico.</p></details>`,
    // </real>
    // <lab>
    `<p>Limpar remove o histórico simulado desta sessão.</p>${button('clearHistory','Limpar histórico','danger')}
 <details><summary>Cenários de teste do protótipo</summary><label>Próxima execução<select id="fault"><option value="">Fluxo normal</option>${Object.entries(
   faultNames,
 )
   .map(([id, label]) => '<option value="' + id + '">' + label + '</option>')
   .join('')}</select></label></details>`,
    // </lab>
    back + button('applySettings', 'Aplicar ajustes'),
  )
  let dirty = false
  for (const input of all('[data-setting],#fault,#force,#resetHistory'))
    input.oninput = () => {
      dirty = true
      explainDependencies()
    }
  $('#scope').value = scope
  $('#scope').onchange = async (e) => {
    const next = e.target.value
    if (!dirty || (await ask('Descartar os ajustes ainda não aplicados ao mudar de escopo?')))
      configPanel(next)
    else e.target.value = scope
  }
  // <lab>
  $('#fault').value = demoFault
  // </lab>
  function explainDependencies() {
    const effective = (k) => {
      const el = $('[data-setting="' + k + '"]')
      return el.value === ''
        ? cfg[k]
        : el.value === 'true'
          ? true
          : el.value === 'false'
            ? false
            : Number(el.value) * unit(k)
    }
    for (const [key, flag] of Object.entries({
      RECIPIENT_INTERLEAVING_GROUP_SIZE: 'RECIPIENT_INTERLEAVING_ENABLED',
      RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE: 'RECIPIENT_INTERLEAVING_ENABLED',
      RECIPIENT_MESSAGES_PER_TURN: 'RECIPIENT_INTERLEAVING_ENABLED',
      RECIPIENT_MESSAGE_DELAY_MS: 'RECIPIENT_MESSAGE_DELAY_ENABLED',
    })) {
      const input = $('[data-setting="' + key + '"]')
      input.disabled = !effective(flag)
      input.parentElement.querySelector('.dependency')?.remove()
      if (!effective(flag))
        input.parentElement.insertAdjacentHTML(
          'beforeend',
          '<small class="dependency">Sem efeito até ativar “' + esc(rules[flag].label) + '”.</small>',
        )
    }
    const size = effective('RECIPIENT_INTERLEAVING_GROUP_SIZE'),
      alt = effective('RECIPIENT_INTERLEAVING_ENABLED'),
      n = effective('RECIPIENT_MESSAGES_PER_TURN')
    $('[data-setting="RECIPIENT_INTERLEAVING_GROUP_SIZE"]').max = effective(
      'RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE',
    )
    setText(
      'effective',
      (alt ? 'Grupos de ' + size + ' · ' + n + ' por turno' : 'Uma pessoa por vez') +
        ' · ' +
        effective('MIN_DELAY_MS') / 1000 +
        ' a ' +
        effective('MAX_DELAY_MS') / 1000 +
        ' s entre pessoas · ' +
        ($('#force').checked
          ? 'repetições permitidas'
          : 'evitar repetição por ' + effective('RESEND_AFTER_HOURS') + ' h') +
        '. Exemplo com duas pessoas e dois itens · ' +
        (alt && n === 1 ? 'Marina → Lucas → Marina → Lucas' : 'Marina → Marina → Lucas → Lucas') +
        (effective('RECIPIENT_MESSAGE_DELAY_ENABLED')
          ? ' · ' + effective('RECIPIENT_MESSAGE_DELAY_MS') / 1000 + ' s entre itens da mesma pessoa.'
          : '.'),
    )
  }
  for (const el of all('select[data-setting]')) el.onchange = explainDependencies
  explainDependencies()
}

async function applySettings() {
  const scope = $('#scope').value,
    next = {}
  for (const el of all('[data-setting]')) {
    if (el.value === '') continue
    const k = el.dataset.setting,
      f = rules[k]
    if (!el.checkValidity()) {
      el.closest('details').open = true
      el.reportValidity()
      return
    }
    next[k] =
      f.type === 'boolean'
        ? el.value === 'true'
        : unit(k) === 1000
          ? Math.round(Number(el.value) * 1000)
          : Number(el.value)
  }
  const cfg = Object.assign(
    Object.fromEntries(Object.entries(rules).map(([k, v]) => [k, v.default])),
    scope === 'global' ? next : prefs.global,
    scope === 'session' ? next : active()?.params,
    scope === 'run' ? next : prefs.run,
  )
  policy.validateConfig(cfg, rules)
  const defaults = Object.fromEntries(Object.entries(rules).map(([k, v]) => [k, v.default]))
  if (scope === 'global') {
    policy.validateConfig({ ...defaults, ...next }, rules)
    for (const s of sessions) policy.validateConfig({ ...defaults, ...next, ...s.params }, rules)
  }
  if (scope === 'session') policy.validateConfig({ ...defaults, ...prefs.global, ...next }, rules)
  // <real>
  const resetRequested = $('#resetHistory').checked
  if (scope !== 'run') {
    await api('settings', {scope, values: next, sessionId: active().id, replace: true})
  }
  resetHistory = resetRequested
  // </real>
  if (scope === 'session') active().params = next
  else prefs[scope] = next
  force = $('#force').checked
  // <lab>
  demoFault = $('#fault').value
  // </lab>
  invalidate()
  summaries()
  closePanel()
  notify('Configurações aplicadas.')
}
