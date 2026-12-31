function showSessions() {
  dialog(
    'Sessões do WhatsApp',
    '<p>Simulação local. Escolha uma conta para a campanha.</p>' +
      sessions
        .map(
          (
            s,
            i,
          ) => `<div class="stack note"><strong>${esc(s.name)} ${i === activeSession ? ' · Selecionada' : ''}</strong><small>${s.ready ? 'Conectada · ' + s.phone : 'Autenticação pendente'}</small><div class="line">
 ${i === activeSession && s.ready ? '' : `<button class="secondary" data-act="activate" data-index="${i}">${s.ready ? 'Usar sessão' : 'Conectar'}</button>`}
 <button data-act="rename" data-index="${i}">Renomear</button><button class="danger" data-act="removeSession" data-index="${i}">Remover</button></div></div>`,
        )
        .join(''),
    button('create', '@Plus@ Criar sessão'),
  )
}
function editSession(i) {
  dialog(
    i < 0 ? 'Nova sessão' : 'Renomear sessão',
    `<label>Nome da sessão<input id="newName" value="${esc(sessions[i]?.name)}" placeholder="Exemplo: Atendimento" maxlength="40"></label>`,
    back + `<button class="primary" data-act="saveSession" data-index="${i}">Salvar sessão</button>`,
  )
}
function connect(i) {
  const s = sessions[i]
  if (!s.ready) {
    dialog(
      'Conectar ' + s.name,
      '<p>No WhatsApp, abra Aparelhos conectados e selecione Conectar aparelho. Aqui o acesso é simulado e não existe código real para ler.</p><div class="note">@QrCode@ Aguardando autenticação simulada</div>',
      back + `<button class="primary" data-act="auth" data-index="${i}">Simular conexão</button>`,
    )
  } else {
    activeSession = i
    invalidate()
    summaries()
    closePanel()
    notify('Sessão selecionada. ' + s.name)
  }
}
function updatePanel() {
  dialog(
    'Atualizar',
    `<p>Simulação. Atualizações podem causar incompatibilidade. Salve a edição antes de continuar.</p>
 <div class="note pending" id="versions">Verificando WhatSend e whatsapp-web.js…</div>
 <div class="stack">${['Somente whatsapp-web.js', 'Todas as dependências', 'Software oficial', 'Reverter a última atualização'].map((t, i) => `<label class="choice"><input type="radio" name="upgrade" value="${i}">${t}</label>`).join('')}</div>`,
    back + button('upgrade', 'Confirmar atualização'),
  )
  $('[data-act=upgrade]').disabled = true
  for (const r of all('[name=upgrade]'))
    r.onchange = () => {
      $('[data-act=upgrade]').disabled = false
    }
  const query = setTimeout(() => {
    $('#versions').classList.remove('pending')
    setText(
      'versions',
      'WhatSend · versão de exemplo disponível. whatsapp-web.js · atualizado na simulação.',
    )
  }, 650)
  dialogCleanup = () => clearTimeout(query)
}
