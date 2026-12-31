// FT-044. Adaptadores compartilhados pelo editor e pelo servidor de ensaio.
// A gramática, a avaliação e o plano de mídia continuam nos módulos de src.
function createPolicy(expr, layout, contract, csv) {
  const key = csv.normalizeHeader
  function read(source, start) {
    let depth = 1,
      quote = '',
      i = start + 2
    for (; i < source.length; i++) {
      const c = source[i]
      if (quote) {
        if (c === '\\') i++
        else if (c === quote) quote = ''
        continue
      }
      if (c === '"' || c === "'") {
        quote = c
        continue
      }
      if (c === '{') depth++
      if (c === '}' && !--depth)
        return { closed: true, expression: source.slice(start + 2, i), nextIndex: i + 1 }
    }
    return { closed: false, expression: source.slice(start + 2), nextIndex: source.length }
  }
  function tokens(source) {
    const out = []
    for (let i = 0; (i = source.indexOf('${', i)) >= 0; ) {
      const t = read(source, i)
      out.push({
        ...t,
        start: i,
        end: t.nextIndex,
        text: source.slice(i, t.nextIndex),
        line: source.slice(0, i).split('\n').length,
      })
      i = t.nextIndex
    }
    return out
  }
  function replace(source, callback) {
    let output = '',
      i = 0
    for (const t of tokens(source)) {
      if (!t.closed) break
      output +=
        source.slice(i, t.start) +
        callback(t.expression, { followingText: source.slice(t.end), marker: t.text })
      i = t.end
    }
    return output + source.slice(i)
  }
  const cache = new Map()
  function ast(body) {
    const k = body.trim().replace(/\$\{([^{}]+)\}/g, '($1)')
    if (!cache.has(k)) {
      if (cache.size >= 256) cache.delete(cache.keys().next().value)
      cache.set(k, expr.parseExpression(k))
    }
    return cache.get(k)
  }
  function fields(node, filter = false, refs = new Set(), literal = false) {
    if (!node) return refs
    if (node.type === 'FieldIdentifier' || (node.type === 'Identifier' && !literal))
      refs.add(key(node.name))
    if (node.left) {
      fields(node.left, filter, refs)
      fields(
        node.right,
        filter,
        refs,
        filter && ['=', '!=', '<', '>', '<=', '>='].includes(node.operator),
      )
    }
    for (const arg of node.args || []) fields(arg, filter, refs)
    for (const prop of ['expression', 'argument', 'test', 'consequent', 'alternate'])
      if (node[prop]) fields(node[prop], filter, refs)
    return refs
  }
  // Resolva os dois nomes sem adicionar colunas ao registro exportado.
  function phoneAliases(data) {
    if (Object.hasOwn(data, 'telefone') && !Object.hasOwn(data, 'fone'))
      return { ...data, fone: data.telefone }
    if (Object.hasOwn(data, 'fone') && !Object.hasOwn(data, 'telefone'))
      return { ...data, telefone: data.fone }
    return data
  }
  function filterPlan(source, headers) {
    const tree = ast(source),
      names = new Set(headers.map(key))
    if (names.has('telefone') || names.has('fone')) {
      names.add('telefone')
      names.add('fone')
    }
    for (const col of fields(tree, true))
      if (!names.has(col))
        throw Error('A coluna “' + col + '” não está na lista. Escolha outra coluna ou limpe o filtro.')
    return tree
  }
  function diagnostics(source, data, options = {}) {
    const problems = []
    for (const t of tokens(source)) {
      try {
        if (!t.closed) throw Error('Feche a expressão com }.')
        const tree = ast(t.expression)
        const result = expr.evaluateExpression(tree, phoneAliases(data), {
          identifierMode: 'field',
          reserved: { remetente: 'Sicrano', ultimaconversa: '' },
          ...options,
        })
        for (const name of result.missingFields)
          problems.push({
            ...t,
            missing: name,
            message:
              'A coluna ' +
              name +
              ' não existe nesta lista. Escolha uma coluna disponível. Na execução o campo ausente ficará vazio.',
          })
      } catch (e) {
        const message = /por zero/i.test(e.message)
          ? 'O divisor é zero para ' +
            (data.nome || 'este contato') +
            '. Corrija o valor ou use uma condição.'
          : e.message + ' Confira a função, os argumentos e os tipos.'
        problems.push({ ...t, blocking: true, message })
      }
    }
    return problems
  }
  function postingPlan(text, typeOf) {
    const chunks = layout.splitPostingContent(layout.replaceDayPeriodMarkers(text)),
      items = []
    let waiting = false
    for (const chunk of chunks) {
      const lines = chunk.split('\n')
      const hasPause = lines.some((l) => l.includes('$pause$'))
      let before = false,
        after = false
      if (hasPause) {
        for (let i = 0; i < lines.length; i++) {
          if (!lines[i].includes('$pause$')) continue
          const left = lines.slice(0, i).join('\n').trim(),
            right = lines
              .slice(i + 1)
              .join('\n')
              .trim()
          if (
            lines[i].trim() !== '$pause$' ||
            (left && right) ||
            (!left && !items.length) ||
            waiting ||
            before ||
            after
          )
            throw Error(
              'Use Ceder a vez em linha própria, entre duas mensagens separadas por $postagem$.',
            )
          before = !left
          after = !!left
          lines[i] = ''
        }
      }
      if (before || waiting) {
        if (!items.length) throw Error('Inclua uma mensagem antes da pausa.')
        items.at(-1).pauseAfter = true
        waiting = true
      }
      const clean = layout.normalizeMessagePosting(lines.join('\n'))
      if (clean) {
        const parts = layout.parsePostingParts(clean)
        const planned = layout.planPosting(parts, (p) => typeOf(p) === 'audio')
        for (const p of planned) items.push({ type: p.type === 'text' ? 'text' : typeOf(p) })
        if (planned.length) waiting = false
      }
      if (after) waiting = true
    }
    if (waiting) throw Error('Inclua outra mensagem depois da pausa.')
    if (!items.length) throw Error('Inclua uma mensagem no modelo.')
    return items
  }
  function validateConfig(cfg, rules) {
    for (const [k, f] of Object.entries(rules)) {
      const v = cfg[k]
      if (
        f.type === 'boolean'
          ? typeof v !== 'boolean'
          : !Number.isFinite(v) ||
            (f.type === 'integer' && !Number.isInteger(v)) ||
            v < f.min ||
            v > f.max
      )
        throw Error('Ajuste “' + f.label + '”. O valor está fora do intervalo permitido.')
      if (
        (f.greaterThan &&
          v < cfg[f.greaterThan] + (f.minDifference || 1) &&
          !(f.allowEqualWhenZero && !v && !cfg[f.greaterThan])) ||
        (f.greaterThanOrEqual && v < cfg[f.greaterThanOrEqual])
      )
        throw Error('Ajuste “' + f.label + '”. Confira o mínimo e o máximo em conjunto.')
    }
    if (
      cfg.RECIPIENT_INTERLEAVING_GROUP_SIZE < 2 ||
      cfg.RECIPIENT_INTERLEAVING_GROUP_SIZE > cfg.RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE
    )
      throw Error(
        'O grupo precisa ter de 2 a ' + cfg.RECIPIENT_INTERLEAVING_MAX_GROUP_SIZE + ' pessoas.',
      )
  }
  return {
    phoneAliases,
    read,
    tokens,
    replace,
    ast,
    fields,
    filterPlan,
    diagnostics,
    postingPlan,
    validateConfig,
  }
}
if (typeof module !== 'undefined') module.exports = { createPolicy }
