/* Telas do app. As regras ficam em logica.js. */
(function () {
  'use strict';
  const L = window.Logica;
  const CHAVE = 'umPorMes';
  const $ = id => document.getElementById(id);
  const elTela = $('tela'), elMenu = $('menu'), elFolha = $('folha'), elPergunta = $('pergunta'), elAviso = $('aviso'), elArquivo = $('arquivo');

  const hoje = () => L.chaveDia(new Date());
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const maiuscula = s => s[0].toUpperCase() + s.slice(1);
  const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
  const dataExtenso = c => { const d = L.diaDe(c); return (d === 1 ? '1º' : d) + ' de ' + L.nomeMes(c); };

  const traco = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const ICONE = {
    hoje: traco('<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.8L16 9.6"/>'),
    banco: traco('<path d="M9 18h6M10 21h4M8.5 15c-1.6-1.1-2.5-2.8-2.5-5a6 6 0 0 1 12 0c0 2.2-.9 3.9-2.5 5z"/>'),
    historico: traco('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 2.8V6M16 2.8V6"/>'),
    backup: traco('<path d="M12 3v11M8 10.5l4 4 4-4M4 16v2.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V16"/>'),
    mais: traco('<path d="M12 4.5v15M4.5 12h15"/>'),
    certo: traco('<path d="m5 12.8 4.6 4.7L19 7.5"/>'),
    avancar: traco('<path d="m9 5 7 7-7 7"/>'),
    voltar: traco('<path d="m15 5-7 7 7 7"/>'),
    fechar: traco('<path d="M6 6l12 12M18 6 6 18"/>')
  };

  /* ---------- Dados no aparelho ---------- */
  let estado, tela = 'hoje', diaNaTela = '', recarregarDepois = false;

  function carregar() {
    let bruto = null;
    try { bruto = localStorage.getItem(CHAVE); } catch (_) { /* sem acesso */ }
    const lido = bruto && L.lerDados(bruto, hoje());
    if (lido) { estado = lido; return; }
    if (bruto) { try { localStorage.setItem(CHAVE + '.copia', bruto); } catch (_) { /* segue */ } }
    estado = L.estadoInicial(hoje());
    salvar();
  }
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); return true; }
    catch (_) { avisar('Não consegui salvar neste aparelho. Exporte um backup.'); return false; }
  }

  let relogioAviso;
  function avisar(t) {
    elAviso.textContent = t;
    elAviso.classList.add('visivel');
    clearTimeout(relogioAviso);
    relogioAviso = setTimeout(() => elAviso.classList.remove('visivel'), 3200);
  }

  /* ---------- Pedaços de tela ---------- */
  function detalhes(h) {
    const partes = [];
    if (h.sai) partes.push('<p>Sai: ' + esc(h.sai) + '</p>');
    if (h.entra && h.entra !== h.nome) partes.push('<p>Entra: ' + esc(h.entra) + '</p>');
    if (h.obs) partes.push('<p>' + esc(h.obs) + '</p>');
    return partes.join('');
  }

  function saiEntra(h) {
    return '<dl class="troca">' +
      (h.sai ? '<dt>Sai</dt><dd class="sai">' + esc(h.sai) + '</dd>' : '') +
      '<dt>Entra</dt><dd class="entra">' + esc(h.entra || h.nome) + '</dd>' +
      (h.obs ? '<dd class="obs">' + esc(h.obs) + '</dd>' : '') + '</dl>';
  }

  function anel(dias, h) {
    const n = dias.length, passo = 360 / n, folga = 3.4;
    const ponto = g => { const r = (g - 90) * Math.PI / 180; return (120 + 114 * Math.cos(r)).toFixed(2) + ' ' + (120 + 114 * Math.sin(r)).toFixed(2); };
    return '<svg viewBox="0 0 240 240" aria-hidden="true">' + dias.map((d, i) =>
      '<path class="' + (d.situacao === 'feito' ? 'feito' : '') + (d.chave === h ? ' hoje' : '') + '" d="M' + ponto(i * passo + folga / 2) + 'A114 114 0 0 1 ' + ponto((i + 1) * passo - folga / 2) + '"/>').join('') + '</svg>';
  }

  function calendario(r, h) {
    const vazios = L.diaDaSemana(r.dias[0].chave);
    const rotulo = { feito: 'feito', folga: 'folga', livre: 'sem marcação', aberto: 'ainda dá para marcar', futuro: '' };
    return '<div class="calendario">' +
      ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map(s => '<span class="sem" aria-hidden="true">' + s + '</span>').join('') +
      r.dias.map((d, i) => {
        const estilo = i === 0 && vazios ? ' style="grid-column-start:' + (vazios + 1) + '"' : '';
        const classe = 'dia ' + d.situacao + (d.chave === h ? ' hoje' : '');
        const nome = 'aria-label="' + [dataExtenso(d.chave), rotulo[d.situacao]].filter(Boolean).join(', ') + '"';
        return L.podeMarcar(estado, h, d.chave)
          ? '<button class="' + classe + '" data-acao="dia" data-dia="' + d.chave + '" ' + nome + estilo + '>' + d.dia + '</button>'
          : '<span role="img" class="' + classe + '" ' + nome + estilo + '>' + d.dia + '</span>';
      }).join('') + '</div>';
  }

  const instalarAntes = () => window.navigator.standalone === false
    ? '<section class="lembrete"><h2>Instale antes de começar</h2><p>Toque em Compartilhar e depois em “Adicionar à Tela de Início”. Use sempre pelo ícone: o que for marcado aqui no Safari não aparece no app instalado.</p></section>' : '';

  function avisoProximoMes(h) {
    const mes = L.mesParaEscolher(estado, h);
    if (!mes || mes === L.mesDe(h)) return '';
    const ja = estado.meses[mes];
    return ja
      ? '<section class="lembrete"><h2>Em ' + L.nomeMes(mes) + ' entra: ' + esc(ja.nome) + '</h2><p>Começa no dia 1º. Até lá, dá para trocar.</p><div class="acoes"><button class="btn leve" data-acao="abrir-escolha">Trocar</button></div></section>'
      : '<section class="lembrete"><h2>' + maiuscula(L.nomeMes(mes)) + ' está em aberto</h2><p>Escolha no banco o hábito que começa no dia 1º.</p><div class="acoes"><button class="btn" data-acao="abrir-escolha">Escolher</button></div></section>';
  }

  const avisoBackup = h => L.precisaBackup(estado, h)
    ? '<section class="lembrete"><h2>Backup do mês</h2><p>Guarde uma cópia no app Arquivos. Leva alguns segundos.</p><div class="acoes"><button class="btn" data-acao="exportar">Exportar</button><button class="btn simples" data-acao="adiar-backup">Lembrar depois</button></div></section>' : '';

  /* ---------- Telas ---------- */
  function telaAntes(h) {
    const m = L.PRIMEIRO_MES, falta = L.diferencaDias(h, m + '-01');
    return '<section class="capa"><div class="capa-data"><h1 tabindex="-1">' + L.nomeMes(m) + '</h1><span>começa no dia 1º</span></div>' +
      saiEntra(estado.meses[m]) +
      '<div class="anel">' + anel(L.resumoMes(estado, m, h).dias, h) +
      '<div class="botao-dia espera"><strong>' + falta + '</strong>' + (falta === 1 ? 'dia para começar' : 'dias para começar') + '</div></div></section>' +
      instalarAntes() +
      '<section class="bloco"><p>Por enquanto, não há nada para marcar. Se surgir uma ideia de hábito, toque no + e ela fica guardada no banco.</p></section>';
  }

  function telaHoje(h) {
    const m = L.mesDe(h), hab = estado.meses[m], r = L.resumoMes(estado, m, h);
    const feito = !!estado.feitos[h], ontem = L.somarDias(h, -1);
    const extra = hab.entra && hab.entra.toLowerCase() !== hab.nome.toLowerCase() && !hab.definido ? '<p class="capa-nome">' + esc(hab.nome) + '</p>' : '';

    let html = '<section class="capa"><div class="capa-data"><h1 tabindex="-1">' + L.nomeMes(m) + '</h1><span>dia ' + L.diaDe(h) + ' de ' + r.total + '</span></div>' + extra + saiEntra(hab) +
      '<div class="anel">' + anel(r.dias, h) + (feito
        ? '<div class="botao-dia feito" role="status">' + ICONE.certo + 'Feito hoje</div></div><button class="desfazer" data-acao="dia" data-dia="' + h + '">Desfazer</button>'
        : '<button class="botao-dia" data-acao="dia" data-dia="' + h + '">Fiz hoje</button></div><div class="vago"></div>') + '</section>';

    html += instalarAntes() + avisoProximoMes(h);

    if (hab.acolher) {
      const f = L.fraseDeHoje(estado, h);
      html += '<section class="bloco frase">' + (f ? '<blockquote>“' + esc(f.texto) + '”</blockquote>' : '<p>Nenhuma frase guardada ainda.</p>') +
        '<button class="btn simples" data-acao="frases">Ver e adicionar frases</button></section>';
    }

    html += avisoBackup(h);

    if (L.podeMarcar(estado, h, ontem)) {
      const fo = !!estado.feitos[ontem], outroMes = L.mesDe(ontem) !== m;
      html += '<section class="bloco ontem"><p>' + (fo ? 'Ontem também foi feito' : 'Fez ontem e não marcou?') + '<small>' + dataExtenso(ontem) + (outroMes ? ': ' + esc(estado.meses[L.mesDe(ontem)].nome) : '') + '</small></p>' +
        '<button class="btn ' + (fo ? 'simples' : 'leve') + '" data-acao="dia" data-dia="' + ontem + '">' + (fo ? 'Desfazer' : 'Marcar ontem') + '</button></section>';
    }

    let bolas = '';
    for (let i = 0; i < L.FOLGAS_POR_MES; i++) bolas += '<i class="' + (i < r.folgasRestantes ? 'livre' : '') + '"></i>';
    html += '<section class="bloco"><div class="placar"><h2><b>' + r.feitos + '</b> ' + (r.feitos === 1 ? 'dia feito' : 'dias feitos') + '</h2>' +
      '<p class="folgas">' + plural(r.folgasRestantes, 'folga', 'folgas') + bolas + '</p></div>' + calendario(r, h) +
      '<p class="nota">' + (r.folgasRestantes
        ? 'Dia sem marcar vira folga sozinho. São ' + L.FOLGAS_POR_MES + ' por mês.'
        : 'As folgas deste mês já foram usadas. Tudo bem: cada dia feito continua contando.') + '</p></section>';

    const manter = L.manter(estado, h);
    if (manter.length) html += '<p class="manter">Manter: ' + manter.map(esc).join(' · ') + '</p>';
    return html;
  }

  function telaEscolha(h, mes) {
    const obrigatoria = mes === L.mesDe(h), rep = L.habitoParaRepetir(estado, mes), ja = estado.meses[mes];
    const lista = estado.banco.slice().sort((a, b) => (b.sugestao === mes) - (a.sugestao === mes));
    return '<section class="pagina">' +
      (obrigatoria ? '' : '<button class="voltar" data-acao="ir" data-tela="hoje">' + ICONE.voltar + 'Hoje</button>') +
      '<h1 tabindex="-1">' + L.nomeMes(mes) + ': qual hábito entra?</h1><p class="intro">' +
      (ja ? 'Por enquanto: ' + esc(ja.nome) + '. ' : '') +
      (obrigatoria ? 'O mês virou. Escolha um só para começar hoje.' : 'Escolha um só. Ele começa no dia 1º.') + '</p>' +
      (rep && !(ja && ja.repetido) ? '<button class="repetir" data-acao="escolher" data-repetir="1"><b>Repetir: ' + esc(rep.nome) + '</b><span>Mais um mês com o mesmo hábito</span></button>' : '') +
      (lista.length
        ? '<ul class="lista">' + lista.map(b => '<li><button class="item" data-acao="escolher" data-id="' + esc(b.id) + '"><div><h2>' + esc(b.nome) + '</h2>' + (b.sugestao === mes ? '<p class="dica">Sugestão para ' + L.nomeMes(mes) + '</p>' : '') + detalhes(b) + '</div>' + ICONE.avancar + '</button></li>').join('') + '</ul>'
        : '<p class="vazio">O banco está vazio. Toque no + para guardar uma ideia e escolha em seguida.</p>') +
      (obrigatoria ? '<div class="secao"><button class="btn simples" data-acao="importar">Já uso o app: importar meu backup</button></div>' : '') + '</section>';
  }

  function telaBanco(h) {
    const m = L.mesDe(h);
    return '<section class="pagina"><h1 tabindex="-1">Banco de hábitos</h1><p class="intro">Ideias guardadas para os próximos meses. Nenhuma começa antes da virada do mês.</p>' +
      (estado.banco.length
        ? '<ul class="lista">' + estado.banco.map(b => '<li><button class="item" data-acao="editar" data-id="' + esc(b.id) + '" aria-label="Editar: ' + esc(b.nome) + '"><div><h2>' + esc(b.nome) + '</h2>' +
          (b.sugestao && b.sugestao > m ? '<p class="dica">Sugestão para ' + L.nomeMes(b.sugestao) + '</p>' : '') + detalhes(b) + '</div>' + ICONE.avancar + '</button>' +
          (b.acolher ? '<button class="sub" data-acao="frases">Frases de acolhimento (' + estado.frases.length + ')</button>' : '') + '</li>').join('') + '</ul>'
        : '<p class="vazio">Nenhuma ideia guardada. Toque no + para adicionar a primeira.</p>') + '</section>';
  }

  function telaHistorico(h) {
    const atual = L.mesDe(h), anos = {};
    const usados = Object.keys(estado.meses).concat(atual < L.PRIMEIRO_MES ? L.PRIMEIRO_MES : atual);
    usados.forEach(m => { anos[m.slice(0, 4)] = true; });
    return '<section class="pagina"><h1 tabindex="-1">Histórico</h1>' + Object.keys(anos).sort().reverse().map(ano => {
      let li = '';
      for (let i = 0; i < 12; i++) {
        const m = L.somarMeses(ano + '-01', i), hab = estado.meses[m];
        let nome = 'Em aberto', det = '', classe = '';
        if (hab) {
          nome = hab.nome + (hab.repetido ? ' (mais um mês)' : '');
          if (m > atual) det = hab.definido ? 'Já definido' : 'Escolhido para começar no dia 1º';
          else { const r = L.resumoMes(estado, m, h); det = plural(r.feitos, 'dia feito', 'dias feitos') + (m === atual ? ' até agora' : ' de ' + r.total); }
        } else { classe = 'aberto'; if (m < atual) nome = 'Sem hábito'; }
        li += '<li class="' + classe + (m === atual ? ' atual' : '') + '"><span class="mes">' + L.nomeMes(m).slice(0, 3) + '</span><div><p class="nome">' + esc(nome) + '</p>' + (det ? '<p class="detalhe">' + det + '</p>' : '') + '</div></li>';
      }
      return '<div class="secao"><h2>' + ano + '</h2><ol class="ano">' + li + '</ol></div>';
    }).join('') + '</section>';
  }

  function telaBackup() {
    const u = estado.ultimoBackup;
    return '<section class="pagina"><h1 tabindex="-1">Backup</h1><p class="intro">Tudo fica só neste iPhone. O backup é a sua cópia de segurança se o app for apagado ou se você trocar de aparelho.</p>' +
      '<div class="secao"><h2>Exportar</h2><p>' + (u ? 'Último backup em ' + dataExtenso(u) + ' de ' + u.slice(0, 4) + '.' : 'Nenhum backup feito ainda.') + ' Escolha “Salvar em Arquivos” e guarde no iCloud Drive.</p><button class="btn largo" data-acao="exportar">Exportar backup</button></div>' +
      '<div class="secao"><h2>Importar</h2><p>Substitui o que está neste aparelho pelo conteúdo do arquivo.</p><button class="btn leve largo" data-acao="importar">Importar backup</button></div></section>';
  }

  /* ---------- Desenho ---------- */
  function desenhar(foco) {
    const h = hoje(), sit = L.situacao(estado, h);
    diaNaTela = h;
    const obrigatoria = sit === 'escolher', mes = L.mesParaEscolher(estado, h);
    if (tela === 'escolha' && !mes) tela = 'hoje';
    if (obrigatoria) elTela.innerHTML = telaEscolha(h, mes);
    else if (tela === 'escolha') elTela.innerHTML = telaEscolha(h, mes);
    else if (tela === 'banco') elTela.innerHTML = telaBanco(h);
    else if (tela === 'historico') elTela.innerHTML = telaHistorico(h);
    else if (tela === 'backup') elTela.innerHTML = telaBackup();
    else elTela.innerHTML = sit === 'antes' ? telaAntes(h) : telaHoje(h);

    const mais = '<button class="mais" data-acao="nova" aria-label="Guardar uma ideia de hábito">' + ICONE.mais + '</button>';
    const aba = (t, nome) => '<button class="aba" data-acao="ir" data-tela="' + t + '"' + (tela === t ? ' aria-current="page"' : '') + '>' + ICONE[t] + nome + '</button>';
    elMenu.className = obrigatoria ? 'so-mais' : '';
    elMenu.innerHTML = obrigatoria ? mais : aba('hoje', 'Hoje') + aba('banco', 'Banco') + mais + aba('historico', 'Histórico') + aba('backup', 'Backup');
    if (foco) { window.scrollTo(0, 0); const t = elTela.querySelector('h1'); if (t) t.focus({ preventScroll: true }); }
  }

  /* ---------- Janelas ---------- */
  function abrir(d, html) {
    d.innerHTML = html;
    if (!d.open) d.showModal();
    d.scrollTop = 0;
    document.body.classList.add('parado');
  }
  function aoFechar() {
    if (elFolha.open || elPergunta.open) return;
    document.body.classList.remove('parado');
    if (recarregarDepois) location.reload();
  }
  elFolha.addEventListener('close', aoFechar);
  elPergunta.addEventListener('close', aoFechar);
  elPergunta.addEventListener('click', ev => { if (ev.target === elPergunta) elPergunta.close(); });

  let aoConfirmar = null;
  function perguntar(titulo, corpo, sim, nao, acao) {
    aoConfirmar = acao;
    abrir(elPergunta, '<h2 id="pergunta-titulo">' + esc(titulo) + '</h2>' + corpo + '<div class="acoes"><button class="btn largo" data-acao="confirmar">' + esc(sim) + '</button><button class="btn simples largo" data-acao="cancelar">' + esc(nao) + '</button></div>');
  }

  function abrirIdeia(id) {
    const b = id ? estado.banco.find(x => x.id === id) : null;
    if (id && !b) return;
    const v = b || { nome: '', sai: '', entra: '', obs: '' };
    abrir(elFolha, '<form id="form-ideia" data-id="' + esc(id || '') + '" novalidate autocomplete="off"><div class="folha-topo"><button type="button" data-acao="fechar">Cancelar</button><h2 id="folha-titulo">' + (b ? 'Editar ideia' : 'Nova ideia') + '</h2><button type="submit">Salvar</button></div><div class="folha-corpo">' +
      '<label class="campo"><span>Nome</span><input name="nome" maxlength="120" enterkeyhint="done" autocapitalize="sentences" value="' + esc(v.nome) + '"></label><p class="erro" role="alert" hidden>Escreva um nome para guardar.</p>' +
      '<label class="campo"><span>Sai <em>(opcional)</em></span><input name="sai" maxlength="200" enterkeyhint="done" value="' + esc(v.sai) + '"></label>' +
      '<label class="campo"><span>Entra <em>(opcional)</em></span><input name="entra" maxlength="200" enterkeyhint="done" value="' + esc(v.entra) + '"></label>' +
      '<label class="campo"><span>Observação <em>(opcional)</em></span><textarea name="obs" maxlength="600">' + esc(v.obs) + '</textarea></label>' +
      (b ? '<button type="button" class="btn leve largo" data-acao="excluir" data-id="' + esc(id) + '">Excluir do banco</button>' : '') + '</div></form>');
    if (!b) elFolha.querySelector('[name=nome]').focus(); else elFolha.querySelector('h2').focus();
  }

  function abrirFrases() {
    abrir(elFolha, '<div class="folha-topo"><span></span><h2 id="folha-titulo">Frases</h2><button type="button" data-acao="fechar">Pronto</button></div><div class="folha-corpo">' +
      '<form id="form-frase" novalidate autocomplete="off"><label class="campo"><span>Nova frase</span><input name="texto" maxlength="300" enterkeyhint="done"></label><button class="btn largo">Adicionar</button></form>' +
      '<ul class="lista">' + estado.frases.map(f => '<li class="linha-frase"><span>' + esc(f.texto) + '</span><button data-acao="excluir-frase" data-id="' + esc(f.id) + '" aria-label="Excluir a frase: ' + esc(f.texto) + '">' + ICONE.fechar + '</button></li>').join('') + '</ul></div>');
  }

  /* ---------- Backup ---------- */
  function backupFeito(h) {
    estado.ultimoBackup = h; estado.lembrarBackupEm = null;
    if (salvar()) avisar('Backup exportado.');
    desenhar();
  }
  function exportar() {
    const h = hoje();
    const texto = JSON.stringify(Object.assign({}, estado, { ultimoBackup: h, lembrarBackupEm: null }), null, 1);
    const nome = 'um-por-mes-' + h + '.json';
    const arq = new File([texto], nome, { type: 'application/json' });
    if (navigator.canShare && navigator.share && navigator.canShare({ files: [arq] })) {
      navigator.share({ files: [arq] }).then(() => backupFeito(h), er => {
        if (!er || er.name !== 'AbortError') baixar(arq, nome, h);
      });
    } else baixar(arq, nome, h);
  }
  function baixar(arq, nome, h) {
    const a = document.createElement('a'), url = URL.createObjectURL(arq);
    a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    backupFeito(h);
  }

  elArquivo.addEventListener('change', () => {
    const f = elArquivo.files[0];
    elArquivo.value = '';
    if (!f) return;
    f.text().then(t => {
      const novo = L.lerDados(t, hoje());
      if (!novo) { avisar('Este arquivo não é um backup deste app. Nada foi alterado.'); return; }
      const dias = Object.keys(novo.feitos).length, agora = Object.keys(estado.feitos).length;
      perguntar('Importar este backup?', '<p>No arquivo: ' + plural(dias, 'dia feito', 'dias feitos') + ' e ' + plural(novo.banco.length, 'ideia', 'ideias') + ' no banco.</p><p>Ele substitui o que está neste aparelho: ' + plural(agora, 'dia feito', 'dias feitos') + ' e ' + plural(estado.banco.length, 'ideia', 'ideias') + '.</p>', 'Importar', 'Cancelar', () => {
        estado = novo; tela = 'hoje';
        if (salvar()) avisar('Backup importado.');
        desenhar(true);
      });
    }, () => avisar('Não consegui abrir o arquivo.'));
  });

  /* ---------- Toques ---------- */
  const acoes = {
    ir: b => { tela = b.dataset.tela; desenhar(true); },
    dia: b => {
      const dia = b.dataset.dia, h = hoje();
      if (!L.alternarDia(estado, h, dia)) return;
      salvar(); desenhar();
      if (dia === h && estado.feitos[h]) elTela.querySelector('.botao-dia').classList.add('surge');
    },
    'abrir-escolha': () => { tela = 'escolha'; desenhar(true); },
    escolher: b => {
      const h = hoje(), mes = L.mesParaEscolher(estado, h);
      if (!mes) return;
      const repetir = !!b.dataset.repetir;
      const hab = repetir ? L.habitoParaRepetir(estado, mes) : estado.banco.find(x => x.id === b.dataset.id);
      if (!hab) return;
      const agora = mes === L.mesDe(h);
      perguntar(hab.nome, '<p>' + (agora ? 'Será o seu único hábito novo em ' + L.nomeMes(mes) + '. Depois de confirmar, ele vale até o fim do mês.' : 'Começa em 1º de ' + L.nomeMes(mes) + '. Até lá, você pode trocar.') + '</p>',
        agora ? 'Começar hoje' : 'Escolher para ' + L.nomeMes(mes), 'Ver outros', () => {
          if (!L.escolher(estado, hoje(), mes, repetir ? { repetir: true } : { id: hab.id })) { desenhar(true); return; }
          tela = 'hoje'; salvar(); desenhar(true);
          avisar(maiuscula(L.nomeMes(mes)) + ' definido.');
        });
    },
    nova: () => abrirIdeia(),
    editar: b => abrirIdeia(b.dataset.id),
    excluir: b => {
      const it = estado.banco.find(x => x.id === b.dataset.id);
      if (!it) return;
      perguntar('Excluir do banco?', '<p>' + esc(it.nome) + '</p>', 'Excluir', 'Manter', () => {
        estado.banco = estado.banco.filter(x => x.id !== it.id);
        salvar(); elFolha.close(); desenhar(); avisar('Ideia excluída.');
      });
    },
    frases: abrirFrases,
    'excluir-frase': b => {
      const f = estado.frases.find(x => x.id === b.dataset.id);
      if (f) perguntar('Excluir esta frase?', '<p>“' + esc(f.texto) + '”</p>', 'Excluir', 'Manter', () => {
        estado.frases = estado.frases.filter(x => x.id !== f.id);
        salvar(); desenhar(); abrirFrases();
      });
    },
    exportar,
    importar: () => elArquivo.click(),
    'adiar-backup': () => { estado.lembrarBackupEm = L.somarDias(hoje(), 7); salvar(); desenhar(); avisar('Lembro de novo em 7 dias.'); },
    fechar: () => elFolha.close(),
    cancelar: () => elPergunta.close(),
    confirmar: () => { const f = aoConfirmar; aoConfirmar = null; elPergunta.close(); if (f) f(); }
  };

  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-acao]');
    if (!b) return;
    /* App aberto durante a meia-noite: atualiza antes de aceitar o toque */
    if (hoje() !== diaNaTela && !elFolha.open && !elPergunta.open) {
      desenhar(true); avisar('O dia virou. A tela foi atualizada.'); return;
    }
    acoes[b.dataset.acao](b);
    if (hoje() !== diaNaTela && !elFolha.open && !elPergunta.open) desenhar(true);
  });

  document.addEventListener('submit', ev => {
    ev.preventDefault();
    const f = ev.target;
    if (f.id === 'form-ideia') {
      const v = { nome: L.texto(f.nome.value, 120), sai: L.texto(f.sai.value, 200), entra: L.texto(f.entra.value, 200), obs: L.texto(f.obs.value, 600) };
      if (!v.nome) { f.querySelector('.erro').hidden = false; f.nome.focus(); return; }
      const b = estado.banco.find(x => x.id === f.dataset.id);
      if (b) Object.assign(b, v); else estado.banco.unshift(Object.assign({ id: L.novoId() }, v));
      const ok = salvar();
      elFolha.close(); desenhar();
      if (ok) avisar(b ? 'Ideia atualizada.' : 'Guardado no banco.');
    } else if (f.id === 'form-frase') {
      const t = L.texto(f.texto.value, 300);
      if (!t) { f.texto.focus(); return; }
      estado.frases.push({ id: L.novoId(), texto: t });
      if (salvar()) avisar('Frase adicionada.');
      desenhar(); abrirFrases();
    }
  });

  /* ---------- Volta ao app e virada do dia ---------- */
  function conferirDia() {
    if (document.visibilityState === 'visible' && hoje() !== diaNaTela && !elFolha.open && !elPergunta.open) desenhar(true);
  }
  document.addEventListener('visibilitychange', conferirDia);
  window.addEventListener('pageshow', conferirDia);
  window.addEventListener('focus', conferirDia);
  setInterval(conferirDia, 20000);
  window.addEventListener('storage', ev => { if (ev.key === CHAVE) { carregar(); if (!elFolha.open && !elPergunta.open) desenhar(); } });

  carregar();
  desenhar();
  salvar();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  if ('serviceWorker' in navigator) {
    const jaTinha = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!jaTinha) return;
      if (elFolha.open || elPergunta.open) recarregarDepois = true; else location.reload();
    });
    navigator.serviceWorker.register('sw.js').then(reg => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
  }
})();
