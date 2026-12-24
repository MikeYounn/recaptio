'use strict';
// A configuração que o próprio negócio faz. Fica só neste separador e no link do pedido: esta página não envia nada.
// negocio.py lê esse link e cria o negócio; test_site.cjs confirma que os dois se entendem.
const LENGTHS = [15, 20, 30, 45, 60, 75, 90, 105, 120, 150, 180, 240, 300, 360, 480];
const howLong = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 : '');
const watch = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const clean = t => t.replace(/[\p{C}\p{Z}]+/gu, ' ').trim();
const isTime = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

function cents(typed) { // «12,50 €» dá 1250; vazio dá null, e a equipa fala primeiro; o resto dá NaN
 const t = typed.replace(/[€\s]/g, '');
 return !t ? null : /^\d{1,5}([.,]\d{1,2})?$/.test(t) ? Math.round(parseFloat(t.replace(',', '.')) * 100) : NaN;
}

// O que falta ou está errado, por passo e por campo. As mesmas regras que negocio.read.
function problems(shop) {
 const list = [], say = (step, field, text, row, control = 0) => list.push({step, field, text, row, control}), twin = names => names.findIndex((n, i) => names.findIndex(m => m.toLowerCase() === n.toLowerCase()) < i);
 if (!Object.hasOwn(RAMOS, shop.trade) || shop.requests !== !!RAMOS[shop.trade].requests) say(1, 'ramo', 'Escolha o ramo mais parecido com o seu.');
 if (!shop.name || shop.name.length > 40) say(1, 'nome', 'Escreva o nome do negócio, até 40 letras.');
 if (!shop.days) say(1, 'dias', 'Escolha pelo menos um dia.');
 if (!isTime(shop.opens) || !isTime(shop.closes) || shop.opens >= shop.closes) say(1, 'horas', 'A hora de fechar tem de ser depois da hora de abrir. Se fecha depois da meia-noite, escreva 23:59.');
 else {
  if (shop.lunch && !(shop.lunch.every(isTime) && shop.opens < shop.lunch[0] && shop.lunch[0] < shop.lunch[1] && shop.lunch[1] < shop.closes)) say(1, 'almoco', 'O almoço tem de ficar entre a hora de abrir e a hora de fechar.');
  if (shop.saturday && !(isTime(shop.saturday) && shop.opens < shop.saturday)) say(1, 'sabado', 'Ao sábado, a hora de fechar tem de ser depois da hora de abrir.');
 }
 if (!shop.team.length || shop.team.length > 8 || shop.team.some(p => !p || p.length > 30)) say(1, 'pessoas', 'Escreva o nome de cada pessoa. Se só houver uma, basta o seu.', shop.team.findIndex(p => !p || p.length > 30));
 else if (twin(shop.team) > 0) say(1, 'pessoas', 'Há dois nomes iguais. Junte o apelido a um deles.', twin(shop.team));
 const longest = Math.max(0, ...[1, 2, 3, 4, 5, 6, 7].flatMap(d => periods(shop, d)).map(([a, b]) => minutes(b) - minutes(a)));
 if (!shop.services.length || shop.services.length > 9) say(2, 'servicos', 'Escreva pelo menos um serviço, e no máximo nove.');
 else if (shop.services.some(s => !s.name || s.name.length > 24)) say(2, 'servicos', 'Cada serviço precisa de um nome, até 24 letras.', shop.services.findIndex(s => !s.name || s.name.length > 24));
 else if (twin(shop.services.map(s => s.name)) > 0) say(2, 'servicos', 'Há dois serviços com o mesmo nome.', twin(shop.services.map(s => s.name)));
 shop.services.forEach((s, i) => {
  if (s.cents !== null && !(s.cents >= 0 && s.cents <= 1e6)) say(2, 'servicos', `Escreva o preço de «${s.name}» só com números, por exemplo 12,50.`, i, 2);
  if (!(s.minutes >= 0 && s.minutes <= 600) || !(s.who >= -1 && s.who < shop.team.length)) say(2, 'servicos', `Escolha a duração de «${s.name}».`, i, 1);
  else if (!shop.requests && s.cents !== null && s.minutes > longest) say(2, 'servicos', `«${s.name}» demora mais do que o tempo que tem aberto de seguida.`, i, 1);
 });
 return list;
}

function encode(s) {
 const parts = [1, s.trade, +s.requests, s.name, s.days, s.opens, s.closes, s.lunch, s.saturday, +s.holidays, s.team, s.services.map(x => [x.name, x.minutes, x.cents, x.who])];
 return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(parts)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decode(code) { // um link pode vir de um estranho: só vale se esta página o escrevesse igual, letra por letra
 try {
  const [, trade, requests, name, days, opens, closes, lunch, saturday, holidays, team, services] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
  const shop = {trade: String(trade), requests: !!requests, name: clean(String(name)), days: [...'1234567'].filter(d => String(days).includes(d)).join(''), opens: String(opens), closes: String(closes),
   lunch: lunch && [String(lunch[0]), String(lunch[1])], saturday: saturday && String(saturday), holidays: !!holidays, team: team.map(p => clean(String(p))),
   services: services.map(([n, m, c, w]) => ({name: clean(String(n)), minutes: Math.trunc(m), cents: c === null ? null : Math.trunc(c), who: Math.trunc(w)}))};
  return encode(shop) === code ? shop : null;
 } catch { return null; }
}

// O nome do negócio como negocio.folder_name o escreve: é por ele que um pagamento se liga ao pedido.
const folder = name => name.normalize('NFKD').replace(/[^\x20-\x7e]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-/, '').slice(0, 40).replace(/-$/, '') || 'negocio';

function order(shop, version, seconds, page) {
 const plus = version === 'plus', ready = !problems(shop).length, lines = [`Olá! Quero o Recaptio ${plus ? 'Plus' : 'Inicial'}${shop.name ? ` para o negócio «${shop.name}»` : ''}.`];
 if (Object.hasOwn(RAMOS, shop.trade)) lines.push('Ramo: ' + RAMOS[shop.trade].label);
 if (plus) lines.push('Prefiro que façam a configuração por mim.');
 if (ready) lines.push(...(seconds ? [`Configurado em ${watch(seconds)}.`] : []), '', 'A minha configuração:', page + '#n=' + encode(shop));
 return lines.join('\n');
}

(() => {
 const $ = id => document.getElementById(id), form = $('ficha');
 if (!form) return;
 let shop = {...fromTrade('outro'), trade: '', name: '', team: ['']}, step = 1, reached = 1, version = 'inicial', seconds = 0, clockState = 'parado', kept = {hours: false, services: false, who: false};
 const linked = location.hash.startsWith('#n=');
 const page = location.protocol === 'file:' ? 'https://recaptio.app/configurar.html' : location.origin + location.pathname;
 // Enquanto se escreve, a demonstração usa o que já está certo e um nome de empréstimo para o resto.
 const shown = () => ({...shop, name: shop.name || 'O seu negócio', team: shop.team.map((p, i) => p || 'Pessoa ' + (i + 1)), services: shop.services.filter(s => s.name).map(s => ({...s, cents: Number.isNaN(s.cents) ? null : s.cents}))});

 function input(value, label, more) { const i = Object.assign(el('input'), {type: 'text', value, autocomplete: 'off'}, more); i.setAttribute('aria-label', label); return i; }
 function choice(options, value, label) {
  const s = el('select'); s.setAttribute('aria-label', label);
  for (const [v, text] of options) s.append(new Option(text, v, false, v === value));
  return s;
 }
 function removable(row, what, remove) {
  const b = el('button', 'Tirar', 'tirar'); b.type = 'button'; b.setAttribute('aria-label', 'Tirar ' + what); b.onclick = remove; row.append(b);
 }
 function paintPeople() {
  $('pessoas').replaceChildren(...shop.team.map((name, i) => {
   const row = el('div', undefined, 'pessoa');
   row.append(input(name, 'Nome da pessoa ' + (i + 1), {maxLength: 30, placeholder: i ? 'Nome' : 'O seu nome'}));
   if (shop.team.length > 1) removable(row, name || 'a pessoa ' + (i + 1), () => { shop.team.splice(i, 1); for (const s of shop.services) s.who = s.who === i ? -1 : s.who > i ? s.who - 1 : s.who; paintPeople(); paintServices(); changed(); $('pessoas').querySelector('input').focus(); });
   return row;
  }));
  $('juntar-pessoa').hidden = shop.team.length > 7;
 }
 function paintServices() {
  const team = !shop.requests && shop.team.length > 1, people = team && kept.who;
  $('linha-quem').hidden = !team; $('quem').checked = kept.who;
  $('servicos').className = 'servicos' + (shop.requests ? ' pedidos' : people ? ' com-equipa' : '');
  $('cabecalho').replaceChildren(...['Serviço', ...(shop.requests ? ['O que o Recaptio faz'] : ['Demora', 'Preço'])].map(t => el('span', t)));
  $('servicos').replaceChildren(...shop.services.map((s, i) => {
   const row = el('div', undefined, 'servico'), of = s.name || 'serviço ' + (i + 1);
   row.append(input(s.name, 'Serviço ' + (i + 1), {maxLength: 24}));
   if (shop.requests) row.append(choice([[30, 'Pergunta o dia e o nome'], [0, 'Passa logo à equipa']], s.minutes, 'O que o Recaptio faz com ' + of));
   else {
    row.append(choice([...new Set([...LENGTHS, s.minutes || 30])].sort((a, b) => a - b).map(m => [m, howLong(m)]), s.minutes || 30, 'Duração de ' + of));
    const cost = el('label', undefined, 'preco'); cost.append(input(s.cents === null || Number.isNaN(s.cents) ? '' : (s.cents / 100).toFixed(s.cents % 100 ? 2 : 0).replace('.', ','), 'Preço de ' + of + ', em euros', {inputMode: 'decimal', maxLength: 9}), el('span', '€')); row.append(cost);
    if (people) row.append(choice([[-1, 'Toda a equipa'], ...shop.team.map((p, n) => [n, 'Só ' + (p || 'a pessoa ' + (n + 1))])], s.who, 'Quem faz ' + of));
   }
   if (shop.services.length > 1) removable(row, of, () => { shop.services.splice(i, 1); kept.services = true; paintServices(); changed(); $('servicos').querySelector('input').focus(); });
   return row;
  }));
  $('juntar-servico').hidden = shop.services.length > 8;
 }
 // Uma lista em vez do campo de hora do navegador, que em alguns computadores mostra AM e PM.
 function setTime(id, value) {
  const times = new Set([...Array(96).keys()].map(n => clock(n * 15))); times.add('23:59').add(value);
  $(id).replaceChildren(...[...times].sort().map(t => new Option(t, t, false, t === value)));
 }
 function paintForm() {
  const trade = RAMOS[shop.trade];
  $('ramo').value = shop.trade; $('nome').value = shop.name; $('nome').placeholder = trade ? 'Por exemplo: ' + trade.name : '';
  for (const day of $('dias').querySelectorAll('input')) day.checked = shop.days.includes(day.value);
  setTime('abre', shop.opens); setTime('fecha', shop.closes); $('almoco').checked = !!shop.lunch; $('sabado').checked = !!shop.saturday; $('feriados').checked = shop.holidays;
  const [leaves, returns] = shop.lunch || ['13:00', '14:00']; setTime('sai', leaves); setTime('volta', returns); setTime('sabado-fecha', shop.saturday || '13:00');
  $('equipa').hidden = shop.requests;
  $('titulo-servicos').textContent = shop.requests ? 'O que lhe pedem os clientes?' : 'O que faz e quanto custa?';
  $('sobre-servicos').textContent = (trade && shop.trade !== 'outro' && !kept.services ? 'Já escrevemos o mais comum neste ramo. Corrija o que for diferente no seu. ' : '') + (shop.requests ? 'O Recaptio recebe o pedido e a equipa responde. Não marca nem promete nada sozinho.' : 'Se deixar um preço vazio, a equipa fala com o cliente antes de marcar.');
  paintPeople(); paintServices(); toggles();
 }
 function toggles() { $('almoco-horas').hidden = !$('almoco').checked; $('linha-sabado').hidden = !shop.days.includes('6'); $('sabado-horas').hidden = !$('sabado').checked; }
 function readForm() {
  shop.name = clean($('nome').value); shop.days = [...$('dias').querySelectorAll('input:checked')].map(d => d.value).join('');
  shop.opens = $('abre').value; shop.closes = $('fecha').value; shop.holidays = $('feriados').checked;
  shop.lunch = $('almoco').checked ? [$('sai').value, $('volta').value] : null; shop.saturday = $('sabado').checked && shop.days.includes('6') ? $('sabado-fecha').value : null;
  if (!shop.requests) shop.team = [...$('pessoas').querySelectorAll('input')].map(i => clean(i.value));
  shop.services = [...$('servicos').children].map((row, i) => {
   const [name, price] = row.querySelectorAll('input'), [length, who] = row.querySelectorAll('select');
   return {name: clean(name.value), minutes: +length.value, cents: price ? cents(price.value) : null, who: who ? +who.value : -1};
  });
 }

 function agenda(state) {
  const view = shown(), first = view.services.find(s => !askedFirst(view, s)), date = (state.held || state.booked || {}).date || (first && !view.requests && nextDays(view, first, new Date())[0]);
  $('agenda').hidden = !date || shop.requests;
  outcome($('ficou'), view, state, shop.requests ? 'Toque nas respostas da conversa. O pedido aparece aqui, como a equipa o recebe.' : 'Toque nas respostas da conversa. A marcação aparece aqui e na agenda.');
  if (!$('agenda').hidden) sheet($('agenda'), view, date, state);
 }
 function changed() { chat($('conversa'), shown(), agenda); agenda({}); save(); paintOrder(); }
 function save() { try { sessionStorage.setItem('recaptio', JSON.stringify({code: encode(shop), step, reached, version, seconds, clockState, kept})); } catch { /* sem memória do navegador, a página funciona na mesma */ } }

 function tick() { if (clockState === 'a contar' && step < 3 && !document.hidden) { seconds++; paintClock(); save(); } }
 function paintClock() {
  $('relogio').textContent = watch(seconds);
  $('desde').textContent = clockState === 'parado' ? 'O relógio começa na primeira resposta.' : clockState === 'feito' ? 'O relógio parou: já preencheu tudo.' : 'desde que começou';
 }
 function start() { if (clockState !== 'parado') return; clockState = 'a contar'; $('aviso').textContent = ''; paintClock(); }

 function paintOrder() {
  const text = order(shop, version, clockState === 'feito' ? seconds : 0, page), missing = version === 'inicial' && problems(shop).length > 0, {number, mail, painel, pagar = {}} = typeof CONTACTOS === 'undefined' ? {} : CONTACTOS;
  $('pedido').replaceChildren(...text.split('\n').map(line => el('span', line || '\u00a0'))); $('pedido').dataset.texto = text; $('falta').hidden = !missing; $('enviar').hidden = missing;
  $('por-whatsapp').hidden = !number; $('por-email').hidden = !mail;
  $('ja').hidden = !painel || version === 'plus'; $('por-painel').href = painel + '/entrar#n=' + encode(shop);
  $('titulo-pedido').textContent = $('ja').hidden ? 'O pedido que vai enviar' : 'Ou envie-nos só o pedido'; $('por-whatsapp').classList.toggle('claro', !$('ja').hidden);
  $('pagar').hidden = !pagar[version]; $('pagar-ja').href = pagar[version] + '?client_reference_id=' + folder(shop.name);
  $('por-whatsapp').href = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  $('por-email').href = `mailto:${mail}?subject=${encodeURIComponent('Recaptio' + (shop.name ? ' para ' + shop.name : ''))}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`;
 }
 function showProblems(list) {
  for (const p of form.querySelectorAll('.campo .erro')) p.textContent = '';
  for (const i of form.querySelectorAll('[aria-invalid]')) { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); }
  for (const {field, text} of list) { const p = $('erro-' + field); if (!p.textContent) p.textContent = text; }
  if (!list.length) return;
  const {field, row, control} = list[0], wrong = (row === undefined ? $('erro-' + field).closest('.campo') : $(field).children[row]).querySelectorAll('input, select')[control];
  wrong.setAttribute('aria-invalid', true); wrong.setAttribute('aria-describedby', 'erro-' + field); wrong.focus();
 }
 function go(to, focus = true) {
  const wrong = to === 4 && version === 'plus' ? [] : problems(shop).filter(p => p.step < to);
  step = wrong.length ? wrong[0].step : to; reached = Math.max(reached, step);
  if (step === 3 && clockState === 'a contar') clockState = 'feito';
  document.body.dataset.passo = step;
  for (const s of form.querySelectorAll('section')) s.hidden = +s.dataset.passo !== step;
  for (const b of $('passos').querySelectorAll('button')) {
   const n = +b.dataset.ir;
   if (n === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
   b.querySelector('small').textContent = n === step ? 'está aqui' : n < 3 && n < reached && !problems(shop).some(p => p.step === n) ? 'feito' : ['', 'por fazer', 'por fazer', 'uma conversa e a sua agenda', 'sem pagar já'][n];
  }
  if ((step === 3) !== (form.previousElementSibling === $('prova'))) form[step === 3 ? 'before' : 'after']($('prova')); // ao experimentar, a conversa vem primeiro
  showProblems(wrong.filter(p => p.step === step)); paintClock(); paintOrder(); save();
  if (focus && !wrong.length) { scrollTo(0, 0); (step === 3 ? $('titulo-conversa') : form.querySelector(`section[data-passo="${step}"] h1`)).focus(); }
 }

 form.addEventListener('input', e => {
  if (e.target.name === 'versao') return;
  start(); showProblems([]);
  if (e.target.id === 'ramo') {
   const next = fromTrade(e.target.value || 'outro'), other = next.requests !== shop.requests;
   next.trade = e.target.value; next.name = shop.name;
   if (kept.hours) for (const k of ['days', 'opens', 'closes', 'lunch', 'saturday', 'holidays']) next[k] = shop[k];
   next.team = next.requests ? ['Equipa'] : shop.requests ? [''] : shop.team;
   if (kept.services && !other) next.services = shop.services; else kept.services = false;
   shop = next; paintForm();
  } else {
   const people = e.target.closest('#pessoas') || e.target.id === 'quem';
   if (e.target.id === 'quem') kept.who = e.target.checked;
   if (e.target.closest('#horario')) kept.hours = true;
   if (e.target.closest('#servicos')) kept.services = true;
   readForm(); if (!kept.who) for (const s of shop.services) s.who = -1;
   toggles(); if (people) paintServices();
  }
  changed();
 });
 form.addEventListener('submit', e => { e.preventDefault(); go(Math.min(step + 1, 4)); });
 form.addEventListener('change', e => { if (e.target.name === 'versao') { version = e.target.value; go(4, false); } });
 $('juntar-pessoa').onclick = () => { shop.team.push(''); paintPeople(); paintServices(); changed(); $('pessoas').lastElementChild.querySelector('input').focus(); };
 $('juntar-servico').onclick = () => { shop.services.push({name: '', minutes: 30, cents: null, who: -1}); kept.services = true; paintServices(); changed(); $('servicos').lastElementChild.querySelector('input').focus(); };
 document.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) go(+b.dataset.ir); });
 $('plus').onclick = () => { version = 'plus'; $('versao-plus').checked = true; go(4); };
 $('copiar').onclick = async () => {
  try { await navigator.clipboard.writeText($('pedido').dataset.texto); $('estado').textContent = 'Texto copiado.'; }
  catch { getSelection().selectAllChildren($('pedido')); $('estado').textContent = 'Carregue em Ctrl e C para copiar o texto escolhido.'; }
 };
 for (const id of ['por-whatsapp', 'por-email']) $(id).addEventListener('click', () => { $('estado').textContent = 'O pedido está escrito. Falta carregar em enviar. Depois respondemos e ligamos o WhatsApp consigo.'; });
 addEventListener('hashchange', () => { if (location.hash.startsWith('#n=')) location.reload(); });

 let first = 1;
 if (linked) {
  const opened = decode(location.hash.slice(3));
  if (opened && !problems(opened).length) { shop = opened; kept = {hours: true, services: true, who: opened.services.some(s => s.who >= 0)}; clockState = 'feito'; first = 3; document.body.classList.add('de-um-link'); }
  else $('aviso').textContent = 'Este link está incompleto ou foi alterado. Pode começar de novo aqui.';
 } else try {
  const saved = JSON.parse(sessionStorage.getItem('recaptio')), draft = saved && decode(saved.code);
  if (draft) { shop = draft; ({reached, version, seconds, clockState, kept} = saved); first = saved.step; }
 } catch { /* rascunho ilegível: começa de novo */ }
 if (location.hash === '#plus') { version = 'plus'; first = 4; }
 $('versao-' + version).checked = true;
 for (const [id, r] of Object.entries(RAMOS)) $('ramo').append(new Option(r.label, id));
 paintForm(); chat($('conversa'), shown(), agenda); agenda({}); go(first, false);
 setInterval(tick, 1000);
})();
