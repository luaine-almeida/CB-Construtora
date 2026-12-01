/**
 * CB Construtora · Ponto e Jornada — servidor na planilha Google
 *
 * COMO USAR (resumo — o passo a passo completo está no README do repositório):
 * 1. Troque a SENHA_GESTOR abaixo por uma senha sua.
 * 2. Salve, escolha a função "configurar" no menu de cima e clique em Executar (autorize).
 * 3. Implantar > Nova implantação > App da Web > Executar como: Eu > Quem pode acessar: Qualquer pessoa.
 * 4. Copie a URL do app da Web e cole no arquivo config.js do site.
 */

const SENHA_GESTOR = 'troque-esta-senha';   // <- TROQUE AQUI
const FUSO = 'America/Bahia';
const REPETIDO_MIN = 2;  // toques repetidos dentro de 2 minutos não geram nova marcação

const TABELAS = {
  obras:  { aba: 'Obras',  cols: ['id','nome','endereco','status','lat','lng','raio','criadoEm'] },
  equipe: { aba: 'Equipe', cols: ['id','nome','funcao','obraId','pagamento','valor','telefone','ativo','criadoEm'] },
  pontos: { aba: 'Pontos', cols: ['id','data','funcId','obraId','ent','alm','vol','sai','status','obs','gps_ent','gps_alm','gps_vol','gps_sai','atualizadoEm'] },
  config: { aba: 'Config', cols: ['chave','valor'] },
  log:    { aba: 'Registros', cols: ['quando','data','hora','nome','obra','marcacao','distancia_m','precisao_m','lat','lng','sem_internet','funcId','obraId','aparelho'] }
};
const NOMES_MARC = { ent: 'Entrada', alm: 'Saída p/ almoço', vol: 'Volta do almoço', sai: 'Saída' };

/* ---------------- configuração inicial ---------------- */
function configurar() {
  const ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone(FUSO);
  Object.keys(TABELAS).forEach(function (k) {
    const t = TABELAS[k];
    let sh = ss.getSheetByName(t.aba);
    if (!sh) sh = ss.insertSheet(t.aba);
    sh.getRange(1, 1, sh.getMaxRows(), t.cols.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, t.cols.length).setValues([t.cols]).setFontWeight('bold').setBackground('#F7BD11');
    sh.setFrozenRows(1);
  });
  const pad = ss.getSheetByName('Página1') || ss.getSheetByName('Sheet1');
  if (pad && ss.getSheets().length > 1 && pad.getLastRow() === 0) ss.deleteSheet(pad);

  if (lerTabela('obras').length === 0 && lerTabela('equipe').length === 0) {
    const agora = new Date().toISOString();
    salvar('obras', { id: 'o-exemplo1', nome: 'Residencial Mutá (exemplo)', endereco: 'Ponta do Mutá, Maraú', status: 'andamento', lat: '', lng: '', raio: '300', criadoEm: agora });
    salvar('obras', { id: 'o-exemplo2', nome: 'Pousada Taipu (exemplo)', endereco: 'Taipu de Fora, Maraú', status: 'andamento', lat: '', lng: '', raio: '300', criadoEm: agora });
    [['f-ex1','José (exemplo)','Mestre de obras','o-exemplo1','mensal','4400'],
     ['f-ex2','Antônio (exemplo)','Pedreiro','o-exemplo1','diaria','180'],
     ['f-ex3','Carlos (exemplo)','Servente','o-exemplo1','diaria','120'],
     ['f-ex4','Marcos (exemplo)','Pedreiro','o-exemplo2','diaria','180'],
     ['f-ex5','Paulo (exemplo)','Eletricista','o-exemplo2','hora','28']].forEach(function (r) {
      salvar('equipe', { id: r[0], nome: r[1], funcao: r[2], obraId: r[3], pagamento: r[4], valor: r[5], telefone: '', ativo: 'true', criadoEm: agora });
    });
  }
  Logger.log('Pronto! Agora vá em Implantar > Nova implantação > App da Web.');
}

/* ---------------- entrada HTTP ---------------- */
function doGet(e) {
  return responder(rotear((e && e.parameter) || {}));
}
function doPost(e) {
  let corpo = {};
  try { corpo = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return responder({ ok: false, erro: 'Pedido inválido.' }); }
  return responder(rotear(corpo));
}
function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function rotear(p) {
  try {
    switch (p.action) {
      case 'inicio':  return inicio();
      case 'status':  return statusHoje(p);
      case 'checkin': return checkin(p);
    }
    if (String(p.senha || '') !== SENHA_GESTOR) return { ok: false, erro: 'Senha do gestor incorreta.', senha: true };
    switch (p.action) {
      case 'gLogin':   return { ok: true };
      case 'gCarregar':return gCarregar(p);
      case 'gSalvar':  return gSalvar(p);
      case 'gPonto':   return gPonto(p);
      case 'gApagar':  return gApagar(p);
      case 'gRegras':  return gRegras(p);
    }
    return { ok: false, erro: 'Ação desconhecida.' };
  } catch (err) {
    return { ok: false, erro: 'Erro no servidor: ' + err.message };
  }
}

/* ---------------- planilha ---------------- */
function aba(nome) {
  const t = TABELAS[nome];
  const sh = SpreadsheetApp.getActive().getSheetByName(t.aba);
  if (!sh) throw new Error('A aba "' + t.aba + '" não existe. Rode a função configurar.');
  return sh;
}
function norm(v) {
  if (v instanceof Date) {
    return v.getFullYear() < 1901 ? Utilities.formatDate(v, FUSO, 'HH:mm') : Utilities.formatDate(v, FUSO, 'yyyy-MM-dd');
  }
  return v == null ? '' : String(v);
}
function lerTabela(nome) {
  const sh = aba(nome), cols = TABELAS[nome].cols;
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, cols.length).getValues()
    .filter(function (r) { return String(r[0]) !== ''; })
    .map(function (r) { const o = {}; cols.forEach(function (c, i) { o[c] = norm(r[i]); }); return o; });
}
function linhaDe(nome, id) {
  const sh = aba(nome);
  const n = sh.getLastRow() - 1;
  if (n < 1) return -1;
  const ids = sh.getRange(2, 1, n, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (norm(ids[i][0]) === id) return i + 2;
  return -1;
}
function salvar(nome, obj) {
  const sh = aba(nome), cols = TABELAS[nome].cols;
  const linha = cols.map(function (c) { return obj[c] == null ? '' : String(obj[c]); });
  let r = linhaDe(nome, String(obj[cols[0]]));
  if (r < 0) r = sh.getLastRow() + 1;
  const rg = sh.getRange(r, 1, 1, cols.length);
  rg.setNumberFormat('@');
  rg.setValues([linha]);
}
function lerUm(nome, id) {
  const r = linhaDe(nome, id);
  if (r < 0) return null;
  const cols = TABELAS[nome].cols;
  const v = aba(nome).getRange(r, 1, 1, cols.length).getValues()[0];
  const o = {}; cols.forEach(function (c, i) { o[c] = norm(v[i]); });
  return o;
}
function registrarLog(o) {
  const sh = aba('log'), cols = TABELAS.log.cols;
  const r = sh.getLastRow() + 1;
  const rg = sh.getRange(r, 1, 1, cols.length);
  rg.setNumberFormat('@');
  rg.setValues([cols.map(function (c) { return o[c] == null ? '' : String(o[c]); })]);
}
function hojeStr() { return Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd'); }
function horaStr() { return Utilities.formatDate(new Date(), FUSO, 'HH:mm'); }
function minutos(t) { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; }
function distancia(a1, o1, a2, o2) {
  const R = 6371000, rad = Math.PI / 180;
  const dA = (a2 - a1) * rad, dO = (o2 - o1) * rad;
  const x = Math.sin(dA / 2) * Math.sin(dA / 2) + Math.cos(a1 * rad) * Math.cos(a2 * rad) * Math.sin(dO / 2) * Math.sin(dO / 2);
  return Math.round(2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)));
}

/* ---------------- rotas da equipe (sem senha) ---------------- */
function inicio() {
  const obras = lerTabela('obras').filter(function (o) { return o.status !== 'concluida'; })
    .map(function (o) { return { id: o.id, nome: o.nome, endereco: o.endereco }; });
  const equipe = lerTabela('equipe').filter(function (f) { return f.ativo !== 'false'; })
    .map(function (f) { return { id: f.id, nome: f.nome, funcao: f.funcao, obraId: f.obraId }; });
  return { ok: true, obras: obras, equipe: equipe, hoje: hojeStr(), hora: horaStr() };
}
function statusHoje(p) {
  const f = lerUm('equipe', String(p.funcId || ''));
  if (!f || f.ativo === 'false') return { ok: false, erro: 'Pessoa não encontrada.', naoEncontrado: true };
  const d = hojeStr();
  const pt = lerUm('pontos', d + '_' + f.id);
  return { ok: true, hoje: d, hora: horaStr(), pessoa: { id: f.id, nome: f.nome, funcao: f.funcao, obraId: f.obraId },
           ponto: pt ? { ent: pt.ent, alm: pt.alm, vol: pt.vol, sai: pt.sai, status: pt.status, obraId: pt.obraId } : null };
}
function checkin(p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const f = lerUm('equipe', String(p.funcId || ''));
    if (!f || f.ativo === 'false') return { ok: false, erro: 'Seu nome não está mais na lista. Fale com o gestor.' };
    const offline = !!(p.offline && /^\d{4}-\d{2}-\d{2}$/.test(p.dataCliente || '') && minutos(p.horaCliente) != null);
    const data = offline ? p.dataCliente : hojeStr();
    const hora = offline ? p.horaCliente : horaStr();
    const id = data + '_' + f.id;
    const obraId = String(p.obraId || f.obraId || '');
    let pt = lerUm('pontos', id) || { id: id, data: data, funcId: f.id, obraId: obraId, ent: '', alm: '', vol: '', sai: '', status: 'presente', obs: '' };
    if (pt.status && pt.status !== 'presente') { pt.status = 'presente'; }

    const ordem = ['ent', 'alm', 'vol', 'sai'];
    let tipo = ordem.filter(function (k) { return !pt[k]; })[0];
    if (p.tipo === 'sai' && pt.ent && !pt.sai) tipo = 'sai';
    if (!tipo) return { ok: false, erro: 'Seu dia já foi encerrado. Se tiver algum erro, fale com o gestor.', encerrado: true };

    // toque repetido
    const ultimo = ordem.filter(function (k) { return pt[k]; }).pop();
    if (!offline && ultimo && Math.abs(minutos(hora) - minutos(pt[ultimo])) < REPETIDO_MIN && p.tipo !== 'sai') {
      return { ok: true, repetido: true, tipo: ultimo, rotulo: NOMES_MARC[ultimo], hora: pt[ultimo], nome: f.nome, ponto: pt };
    }

    const obra = lerUm('obras', obraId);
    let dist = '', lat = Number(p.lat), lng = Number(p.lng), acc = Number(p.acc);
    const temGps = isFinite(lat) && isFinite(lng) && p.lat !== '' && p.lat != null;
    if (temGps && obra && obra.lat !== '' && obra.lng !== '' && isFinite(Number(obra.lat))) {
      dist = distancia(lat, lng, Number(obra.lat), Number(obra.lng));
    }
    const raio = obra && Number(obra.raio) > 0 ? Number(obra.raio) : 300;

    pt[tipo] = hora;
    if (tipo === 'sai' && !pt.alm) { /* saiu sem almoço */ }
    if (!pt.obraId) pt.obraId = obraId;
    pt['gps_' + tipo] = JSON.stringify(temGps ? { lat: lat, lng: lng, acc: isFinite(acc) ? Math.round(acc) : '', dist: dist, raio: raio, off: offline ? 1 : 0 } : { sem: 1, off: offline ? 1 : 0 });
    pt.atualizadoEm = new Date().toISOString();
    salvar('pontos', pt);

    registrarLog({
      quando: Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd HH:mm:ss'), data: data, hora: hora, nome: f.nome,
      obra: obra ? obra.nome : '', marcacao: NOMES_MARC[tipo], distancia_m: dist, precisao_m: isFinite(acc) ? Math.round(acc) : '',
      lat: temGps ? lat : '', lng: temGps ? lng : '', sem_internet: offline ? 'sim' : '', funcId: f.id, obraId: obraId,
      aparelho: String(p.ua || '').slice(0, 120)
    });
    return { ok: true, tipo: tipo, rotulo: NOMES_MARC[tipo], hora: hora, data: data, nome: f.nome,
             longe: dist !== '' && dist > raio, distancia: dist, semGps: !temGps, ponto: pt };
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- rotas do gestor (com senha) ---------------- */
function gCarregar(p) {
  const ini = String(p.ini || ''), fim = String(p.fim || '');
  const pontos = lerTabela('pontos').filter(function (x) { return (!ini || x.data >= ini) && (!fim || x.data <= fim); });
  const cfgRow = lerTabela('config').filter(function (r) { return r.chave === 'regras'; })[0];
  let regras = null;
  try { regras = cfgRow ? JSON.parse(cfgRow.valor) : null; } catch (e) { regras = null; }
  return { ok: true, obras: lerTabela('obras'), equipe: lerTabela('equipe'), pontos: pontos, regras: regras, hoje: hojeStr(), hora: horaStr() };
}
function gSalvar(p) {
  if (['obras', 'equipe'].indexOf(p.tabela) < 0 || !p.item || !p.item.id) return { ok: false, erro: 'Dados inválidos.' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { salvar(p.tabela, p.item); } finally { lock.releaseLock(); }
  return { ok: true };
}
function gPonto(p) {
  // mescla só os campos enviados, para não apagar uma marcação feita pela equipe ao mesmo tempo
  const id = String(p.id || '');
  if (!/^\d{4}-\d{2}-\d{2}_/.test(id) || !p.patch) return { ok: false, erro: 'Dados inválidos.' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const partes = id.split('_');
    const atual = lerUm('pontos', id) || { id: id, data: partes[0], funcId: partes.slice(1).join('_'), obraId: '', ent: '', alm: '', vol: '', sai: '', status: 'presente', obs: '' };
    Object.keys(p.patch).forEach(function (k) {
      if (['obraId', 'ent', 'alm', 'vol', 'sai', 'status', 'obs'].indexOf(k) >= 0) atual[k] = p.patch[k];
      if (['ent', 'alm', 'vol', 'sai'].indexOf(k) >= 0) atual['gps_' + k] = JSON.stringify({ gestor: 1 });
    });
    atual.atualizadoEm = new Date().toISOString();
    salvar('pontos', atual);
    return { ok: true, ponto: atual };
  } finally { lock.releaseLock(); }
}
function gApagar(p) {
  if (['obras', 'equipe', 'pontos'].indexOf(p.tabela) < 0) return { ok: false, erro: 'Tabela inválida.' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const r = linhaDe(p.tabela, String(p.id || ''));
    if (r > 0) aba(p.tabela).deleteRow(r);
  } finally { lock.releaseLock(); }
  return { ok: true };
}
function gRegras(p) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { salvar('config', { chave: 'regras', valor: JSON.stringify(p.regras || {}) }); } finally { lock.releaseLock(); }
  return { ok: true };
}
