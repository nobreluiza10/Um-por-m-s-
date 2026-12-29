/* Regras do app: datas, meses, folgas, banco e backup. Sem nada de tela aqui. */
(function (raiz) {
  'use strict';

  const VERSAO_DADOS = 1;
  const FOLGAS_POR_MES = 3;
  const DIA_DO_AVISO = 25;
  const DIAS_ENTRE_BACKUPS = 30;
  const NOMES_MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
    'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  /* Meses já definidos */
  const PLANO = {
    '2027-01': { id: 'plano-01', nome: 'Ler no Kindle', sai: 'Celular nos 30 minutos antes de dormir', entra: 'Ler no Kindle', obs: 'Celular carregando longe da cama.' },
    '2027-02': { id: 'plano-02', nome: 'Meditação curta ao acordar', sai: 'Celular nos 30 minutos depois de acordar', entra: 'Uma meditação curta', obs: '' },
    '2027-03': { id: 'plano-03', nome: 'Anotar na wishlist', sai: 'Comprar por impulso', entra: 'Anotar na wishlist', obs: 'Compras, só farmácia e comida.' },
    '2027-04': { id: 'plano-04', nome: 'Máximo de R$\u00a0300 no mês', sai: '', entra: 'Gastar no máximo R$\u00a0300 no mês', obs: 'Só com itens da wishlist. Parcelas contam no limite de cada mês.' }
  };
  const PRIMEIRO_MES = '2027-01';

  const BANCO_INICIAL = [
    { id: 'banco-1', nome: 'Anotar gratidões', sai: 'Reclamar', entra: 'Anotar de 1 a 3 gratidões', obs: '', sugestao: '2027-05' },
    { id: 'banco-2', nome: 'Ouvir e acolher', sai: '', entra: '', obs: 'Não interromper, não dar conselho sem pedirem, não puxar o assunto para mim.', acolher: true },
    { id: 'banco-3', nome: 'Um elogio por dia', sai: '', entra: '', obs: '' },
    { id: 'banco-4', nome: 'Arrumar o guarda-roupa por partes', sai: '', entra: '', obs: 'Calças, blusas etc.' },
    { id: 'banco-5', nome: 'Separar na véspera a roupa do trabalho e do treino', sai: '', entra: '', obs: '' },
    { id: 'banco-6', nome: 'Uma foto bonita por dia', sai: '', entra: '', obs: '' }
  ];

  const FRASES_INICIAIS = [
    'Nossa, que difícil. Como você está?',
    'Imagino como isso está pesando.',
    'Quer me contar mais?',
    'Você quer uma opinião ou só desabafar?',
    'Estou aqui, pode falar.'
  ];

  /* ---------- Datas (sempre no horário do aparelho) ---------- */
  const dois = n => String(n).padStart(2, '0');
  const chaveDia = d => d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate());
  const lerDia = c => { const [a, m, d] = c.split('-').map(Number); return new Date(a, m - 1, d, 12); };
  const somarDias = (c, n) => { const d = lerDia(c); d.setDate(d.getDate() + n); return chaveDia(d); };
  const mesDe = c => c.slice(0, 7);
  const diaDe = c => Number(c.slice(8, 10));
  const somarMeses = (m, n) => {
    const [a, mm] = m.split('-').map(Number);
    const t = a * 12 + (mm - 1) + n;
    return Math.floor(t / 12) + '-' + dois(t % 12 + 1);
  };
  const diasNoMes = m => { const [a, mm] = m.split('-').map(Number); return new Date(a, mm, 0).getDate(); };
  const diaDaSemana = c => lerDia(c).getDay();
  const nomeMes = m => NOMES_MESES[Number(m.slice(5, 7)) - 1];
  const diferencaDias = (de, ate) => Math.round((lerDia(ate) - lerDia(de)) / 86400000);
  const dataValida = c => typeof c === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c) && chaveDia(lerDia(c)) === c;
  const mesValido = m => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);

  let conta = 0;
  const novoId = () => 'i' + Date.now().toString(36) + (conta++).toString(36) + Math.random().toString(36).slice(2, 6);
  const copia = o => JSON.parse(JSON.stringify(o));

  /* ---------- Estado ---------- */
  function estadoInicial(hoje) {
    const meses = {};
    for (const m in PLANO) meses[m] = Object.assign({}, PLANO[m], { definido: true });
    return {
      app: 'um-por-mes', versao: VERSAO_DADOS, inicio: hoje,
      meses, banco: copia(BANCO_INICIAL), feitos: {},
      frases: FRASES_INICIAIS.map((texto, i) => ({ id: 'frase-' + (i + 1), texto })),
      fraseDoDia: null, ultimoBackup: null, lembrarBackupEm: null
    };
  }

  /* ---------- Mês ---------- */
  /* Situação do dia: 'antes' (ainda não é 2027), 'escolher' (mês virou sem escolha) ou 'ativo' */
  function situacao(e, hoje) {
    const m = mesDe(hoje);
    if (m < PRIMEIRO_MES) return 'antes';
    return e.meses[m] ? 'ativo' : 'escolher';
  }

  /* Mês que pode receber uma escolha agora, ou null. É a trava do app. */
  function mesParaEscolher(e, hoje) {
    const m = mesDe(hoje);
    if (m >= PRIMEIRO_MES && !e.meses[m]) return m;
    const prox = somarMeses(m, 1);
    if (diaDe(hoje) >= DIA_DO_AVISO && prox >= PRIMEIRO_MES && !(e.meses[prox] && e.meses[prox].definido)) return prox;
    return null;
  }

  /* Hábito mais recente antes do mês indicado: é o que pode ser repetido */
  function habitoParaRepetir(e, mes) {
    const anteriores = Object.keys(e.meses).filter(m => m < mes).sort();
    return anteriores.length ? e.meses[anteriores[anteriores.length - 1]] : null;
  }

  /* escolha: { id } do banco ou { repetir: true } */
  function escolher(e, hoje, mes, escolha) {
    if (mesParaEscolher(e, hoje) !== mes) return false;
    let novo;
    if (escolha.repetir) {
      const base = habitoParaRepetir(e, mes);
      if (!base) return false;
      novo = Object.assign({}, base, { repetido: true });
      delete novo.definido;
    } else {
      const i = e.banco.findIndex(b => b.id === escolha.id);
      if (i < 0) return false;
      novo = Object.assign({}, e.banco[i]);
      e.banco.splice(i, 1);
    }
    /* trocando a escolha antes da virada: a anterior volta para o banco */
    const antiga = e.meses[mes];
    if (antiga && !antiga.repetido) {
      const volta = Object.assign({}, antiga);
      delete volta.escolhidoEm;
      e.banco.unshift(volta);
    }
    novo.escolhidoEm = hoje;
    e.meses[mes] = novo;
    return true;
  }

  function podeMarcar(e, hoje, dia) {
    if (dia !== hoje && dia !== somarDias(hoje, -1)) return false;
    return mesDe(dia) >= PRIMEIRO_MES && !!e.meses[mesDe(dia)];
  }

  function alternarDia(e, hoje, dia) {
    if (!podeMarcar(e, hoje, dia)) return false;
    if (e.feitos[dia]) delete e.feitos[dia]; else e.feitos[dia] = true;
    return true;
  }

  /* Calendário: cada dia é 'feito', 'folga', 'livre', 'aberto' (hoje e ontem) ou 'futuro' */
  function resumoMes(e, mes, hoje) {
    const n = diasNoMes(mes), dias = [];
    const h = e.meses[mes];
    let comeco = mes + '-01';
    if (e.inicio > comeco) comeco = e.inicio;
    if (h && h.escolhidoEm && h.escolhidoEm > comeco) comeco = h.escolhidoEm;
    const ontem = somarDias(hoje, -1);
    let feitos = 0, folgas = 0;
    for (let d = 1; d <= n; d++) {
      const c = mes + '-' + dois(d);
      let s;
      if (e.feitos[c]) { s = 'feito'; feitos++; }
      else if (c > hoje) s = 'futuro';
      else if (c === hoje || c === ontem) s = 'aberto';
      else if (c >= comeco && folgas < FOLGAS_POR_MES) { s = 'folga'; folgas++; }
      else s = 'livre';
      dias.push({ dia: d, chave: c, situacao: s });
    }
    return { dias, feitos, folgas, folgasRestantes: FOLGAS_POR_MES - folgas, total: n };
  }

  /* Hábitos dos meses anteriores, sem repetir nome e sem o hábito atual */
  function manter(e, hoje) {
    const atual = mesDe(hoje), ativo = e.meses[atual], vistos = {}, lista = [];
    if (ativo) vistos[ativo.id] = true;
    Object.keys(e.meses).sort().forEach(m => {
      const h = e.meses[m];
      if (m < atual && !vistos[h.id]) { vistos[h.id] = true; lista.push(h.nome); }
    });
    return lista;
  }

  /* ---------- Frases ---------- */
  function fraseDeHoje(e, hoje) {
    if (!e.frases.length) return null;
    const f = e.fraseDoDia;
    let i = f ? e.frases.findIndex(x => x.id === f.id) : -1;
    if (f && f.dia === hoje && i >= 0) return e.frases[i];
    i = i >= 0 ? (i + 1) % e.frases.length : (f ? f.pos % e.frases.length : 0);
    e.fraseDoDia = { dia: hoje, id: e.frases[i].id, pos: i };
    return e.frases[i];
  }

  /* ---------- Backup ---------- */
  function precisaBackup(e, hoje) {
    if (e.lembrarBackupEm && hoje < e.lembrarBackupEm) return false;
    return diferencaDias(e.ultimoBackup || e.inicio, hoje) >= DIAS_ENTRE_BACKUPS;
  }

  const texto = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';

  function limparHabito(h) {
    if (!h || typeof h !== 'object' || !texto(h.nome, 120)) return null;
    const r = { id: texto(h.id, 60) || novoId(), nome: texto(h.nome, 120), sai: texto(h.sai, 200), entra: texto(h.entra, 200), obs: texto(h.obs, 600) };
    if (h.acolher === true) r.acolher = true;
    if (mesValido(h.sugestao)) r.sugestao = h.sugestao;
    if (h.definido === true) r.definido = true;
    if (h.repetido === true) r.repetido = true;
    if (dataValida(h.escolhidoEm)) r.escolhidoEm = h.escolhidoEm;
    return r;
  }

  /* Confere um backup (ou os dados salvos). Devolve o estado limpo ou null se não servir. */
  function lerDados(bruto, hoje) {
    let b;
    try { b = typeof bruto === 'string' ? JSON.parse(bruto) : bruto; } catch (_) { return null; }
    if (!b || typeof b !== 'object' || b.app !== 'um-por-mes' || !(b.versao <= VERSAO_DADOS)) return null;
    if (!b.meses || typeof b.meses !== 'object' || !Array.isArray(b.banco) || !b.feitos || typeof b.feitos !== 'object') return null;
    const e = estadoInicial(hoje);
    if (dataValida(b.inicio)) e.inicio = b.inicio;
    for (const m of Object.keys(b.meses)) {
      const h = mesValido(m) && limparHabito(b.meses[m]);
      if (h) e.meses[m] = h;
    }
    e.banco = b.banco.map(limparHabito).filter(Boolean);
    e.feitos = {};
    for (const d of Object.keys(b.feitos)) if (dataValida(d) && b.feitos[d] === true) e.feitos[d] = true;
    if (Array.isArray(b.frases)) {
      e.frases = b.frases.map(f => f && texto(f.texto, 300) ? { id: texto(f.id, 60) || novoId(), texto: texto(f.texto, 300) } : null).filter(Boolean);
    }
    const f = b.fraseDoDia;
    if (f && dataValida(f.dia) && typeof f.id === 'string') e.fraseDoDia = { dia: f.dia, id: f.id, pos: f.pos >>> 0 };
    if (dataValida(b.ultimoBackup)) e.ultimoBackup = b.ultimoBackup;
    if (dataValida(b.lembrarBackupEm)) e.lembrarBackupEm = b.lembrarBackupEm;
    return e;
  }

  raiz.Logica = {
    FOLGAS_POR_MES, PRIMEIRO_MES, chaveDia, lerDia, somarDias, mesDe, diaDe, somarMeses, diasNoMes, diaDaSemana,
    nomeMes, diferencaDias, novoId, texto, estadoInicial, situacao, mesParaEscolher, habitoParaRepetir, escolher,
    podeMarcar, alternarDia, resumoMes, manter, fraseDeHoje, precisaBackup, lerDados
  };
})(typeof window !== 'undefined' ? window : globalThis);
