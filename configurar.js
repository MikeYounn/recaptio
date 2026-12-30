'use strict';
// A configuração que o próprio negócio faz. Fica só neste separador e no link do pedido: esta página não envia nada.
// negocio.py lê esse link e cria o negócio; test_site.cjs confirma que os dois se entendem.
const LENGTHS = [15, 20, 30, 45, 60, 75, 90, 105, 120, 150, 180, 240, 300, 360, 480];
const howLong = m => m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 : '');
const aloud = m => [m > 59 ? Math.floor(m / 60) + (m < 120 ? tr(' hora', ' hour') : tr(' horas', ' hours')) : '', m % 60 ? m % 60 + tr(' minutos', ' minutes') : ''].filter(Boolean).join(tr(' e ', ' ')); // «1 h 30» ouve-se mal
const watch = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const clean = t => t.replace(/[\p{C}\p{Z}]+/gu, ' ').trim();
const isTime = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

function cents(typed) { // «12,50 €» e «12€50» dão 1250; vazio dá null, e a equipa fala primeiro; o resto dá NaN
 const t = typed.trim().replace(/^€\s*|\s*(€|euros?)$/gi, '').replace(/\s*(€|euros?)\s*(e\s*)?(?=\d\d$)/i, ',').replace(/\s(?=\d{3}(\D|$))/g, '');
 return !t ? null : /^\d{1,9}([.,]\d{1,2})?$/.test(t) ? Math.round(parseFloat(t.replace(',', '.')) * 100) : NaN;
}

// O que falta ou está errado, por passo e por campo. As mesmas regras que negocio.read.
function problems(shop) {
 const list = [], say = (step, field, text, row, control = 0) => list.push({step, field, text, row, control}), twin = names => names.findIndex((n, i) => names.findIndex(m => m.toLowerCase() === n.toLowerCase()) < i);
 if (!Object.hasOwn(RAMOS, shop.trade) || shop.requests !== !!RAMOS[shop.trade].requests) say(1, 'ramo', tr('Escolha o ramo mais parecido com o seu.', 'Choose the trade closest to yours.'));
 if (!shop.name || shop.name.length > 40) say(1, 'nome', tr('Escreva o nome do negócio, até 40 letras.', 'Type the business name, up to 40 letters.'));
 if (!shop.days) say(1, 'dias', tr('Escolha pelo menos um dia.', 'Choose at least one day.'));
 if (!isTime(shop.opens) || !isTime(shop.closes) || shop.opens >= shop.closes) say(1, 'horas', tr('A hora de fechar tem de ser depois da hora de abrir. Se fecha depois da meia-noite, escolha 23:59.', 'The closing time must be after the opening time. If you close after midnight, choose 23:59.'));
 else {
  if (shop.lunch && !(shop.lunch.every(isTime) && shop.opens < shop.lunch[0] && shop.lunch[0] < shop.lunch[1] && shop.lunch[1] < shop.closes)) say(1, 'almoco', tr('O almoço tem de ficar entre a hora de abrir e a hora de fechar.', 'Lunch must be between the opening and the closing time.'));
  if (shop.saturday && !(isTime(shop.saturday) && shop.opens < shop.saturday)) say(1, 'sabado', tr('Ao sábado, a hora de fechar tem de ser depois da hora de abrir.', 'On Saturdays, the closing time must be after the opening time.'));
 }
 if (!shop.team.length || shop.team.length > 8 || shop.team.some(p => !p || p.length > 30)) say(1, 'pessoas', tr('Escreva o nome de cada pessoa. Se só houver uma, basta o seu.', 'Type each person\'s name. If there is only one, yours is enough.'), shop.team.findIndex(p => !p || p.length > 30));
 else if (twin(shop.team) > 0) say(1, 'pessoas', tr('Há dois nomes iguais. Junte o apelido a um deles.', 'Two names are the same. Add a surname to one of them.'), twin(shop.team));
 const longest = Math.max(0, ...[1, 2, 3, 4, 5, 6, 7].flatMap(d => periods(shop, d)).map(([a, b]) => minutes(b) - minutes(a)));
 if (!shop.services.length || shop.services.length > 9) say(2, 'servicos', tr('Escreva pelo menos um serviço, e no máximo nove.', 'Type at least one service, and nine at most.'));
 else if (shop.services.some(s => !s.name || s.name.length > 24)) say(2, 'servicos', tr('Cada serviço precisa de um nome, até 24 letras.', 'Each service needs a name, up to 24 letters.'), shop.services.findIndex(s => !s.name || s.name.length > 24));
 else if (twin(shop.services.map(s => s.name)) > 0) say(2, 'servicos', tr('Há dois serviços com o mesmo nome.', 'Two services have the same name.'), twin(shop.services.map(s => s.name)));
 shop.services.forEach((s, i) => {
  if (s.cents > 1e6) say(2, 'servicos', tr(`O preço de «${s.name}» só pode ir até 10 000 €.`, `The price of “${s.name}” can be €10,000 at most.`), i, 2);
  else if (s.cents !== null && !(s.cents >= 0)) say(2, 'servicos', tr(`Escreva o preço de «${s.name}» só com números, por exemplo 12,50.`, `Type the price of “${s.name}” in numbers only, for example 12.50.`), i, 2);
  if (!(s.minutes >= 0 && s.minutes <= 600) || !(s.who >= -1 && s.who < shop.team.length)) say(2, 'servicos', tr(`Escolha a duração de «${s.name}».`, `Choose how long “${s.name}” takes.`), i, 1);
  else if (!shop.requests && s.cents !== null && s.minutes > longest) say(2, 'servicos', tr(`«${s.name}» demora mais do que o tempo que tem aberto de seguida.`, `“${s.name}” takes longer than you are open without a break.`), i, 1);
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
   lunch: lunch === null ? null : [String(lunch[0]), String(lunch[1])], saturday: saturday === null ? null : String(saturday), holidays: !!holidays, team: team.map(p => clean(String(p))),
   services: services.map(([n, m, c, w]) => ({name: clean(String(n)), minutes: Math.trunc(m), cents: c === null ? null : Math.trunc(c), who: Math.trunc(w)}))};
  return saturday !== '' && encode(shop) === code ? shop : null;
 } catch { return null; }
}

// O nome do negócio como negocio.folder_name o escreve: é por ele que um pagamento se liga ao pedido.
const folder = name => name.normalize('NFKD').replace(/[^\x20-\x7e]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-/, '').slice(0, 40).replace(/-$/, '') || 'negocio';

function order(shop, version, seconds, page) {
 const plus = version === 'plus', ready = !problems(shop).length, lines = [tr(`Olá! Quero o Recaptio ${plus ? 'Plus' : 'Inicial'}${shop.name ? ` para o negócio «${shop.name}»` : ''}.`, `Hello! I'd like Recaptio ${plus ? 'Plus' : 'Starter'}${shop.name ? ` for my business, “${shop.name}”` : ''}.`)];
 if (Object.hasOwn(RAMOS, shop.trade)) lines.push(tr('Ramo: ', 'Trade: ') + RAMOS[shop.trade].label);
 if (plus) lines.push(tr('Prefiro que façam a configuração por mim. Mando a tabela de preços a seguir.', "I'd rather you did the setup for me. I'll send my price list next."), ...(shop.name ? [] : [tr('O meu negócio é: ', 'My business is: ')]));
 if (ready) lines.push(...(seconds ? [tr(`Configurado em ${watch(seconds)}.`, `Set up in ${watch(seconds)}.`)] : []), '', tr('A minha configuração:', 'My setup:'), page + '#n=' + encode(shop));
 return lines.join('\n');
}

(() => {
 const $ = id => document.getElementById(id), form = $('ficha');
 if (!form) return;
 let shop = {...fromTrade('outro'), trade: '', name: '', team: ['']}, step = 1, reached = 1, version = 'inicial', seconds = 0, clockState = 'parado', kept = {hours: false, services: false, who: false};
 const linked = location.hash.startsWith('#n='), onSite = !('codigo' in document.body.dataset); // o painel usa esta página para as definições, e aí o endereço é dele
 const page = location.protocol === 'file:' ? 'https://recaptio.app/' + tr('configurar.html', 'setup.html') : location.origin + location.pathname;
 // Enquanto se escreve, a demonstração usa o que já está certo e um nome de empréstimo para o resto.
 const shown = () => ({...shop, name: shop.name || tr('O seu negócio', 'Your business'), team: shop.team.map((p, i) => p || tr('Pessoa ', 'Person ') + (i + 1)), services: shop.services.filter(s => s.name).map(s => ({...s, cents: Number.isNaN(s.cents) ? null : s.cents}))});

 function input(value, label, more) { const i = Object.assign(el('input'), {type: 'text', value, autocomplete: 'off'}, more); i.setAttribute('aria-label', label); return i; }
 function choice(options, value, label) {
  const s = el('select'); s.setAttribute('aria-label', label);
  for (const [v, text] of options) s.append(new Option(text, v, false, v === value));
  return s;
 }
 const saysPlus = $('diz-plus').textContent;
 let removed = -600;
 const home = field => $(field).after($('erro-' + field)); // o aviso volta para baixo da lista antes de as linhas mudarem
 function removable(row, what, remove) {
  const b = el('button', tr('Tirar', 'Remove'), 'tirar'); b.type = 'button'; b.setAttribute('aria-label', tr('Tirar ', 'Remove ') + what); b.onclick = e => { if (e.timeStamp - removed < 600) return; removed = e.timeStamp; showProblems([]); remove(); }; row.append(b); // o segundo toque de um duplo clique cai na linha que subiu
 }
 function paintPeople() {
  home('pessoas');
  $('pessoas').replaceChildren(...shop.team.map((name, i) => {
   const row = el('div', undefined, 'pessoa');
   row.append(input(name, tr('Nome da pessoa ', 'Name of person ') + (i + 1), {maxLength: 30, placeholder: i ? tr('Nome', 'Name') : tr('O seu nome', 'Your name')}));
   if (shop.team.length > 1) removable(row, name || tr('a pessoa ', 'person ') + (i + 1), () => { shop.team.splice(i, 1); for (const s of shop.services) s.who = s.who === i ? -1 : s.who > i ? s.who - 1 : s.who; paintPeople(); paintServices(); changed(); $('pessoas').querySelector('input').focus(); });
   return row;
  }));
  $('juntar-pessoa').hidden = shop.team.length > 7;
 }
 function paintServices() {
  home('servicos');
  const team = !shop.requests && shop.team.length > 1, people = team && kept.who;
  $('linha-quem').hidden = !team; $('quem').checked = kept.who;
  $('servicos').className = 'servicos' + (shop.requests ? ' pedidos' : people ? ' com-equipa' : '');
  $('cabecalho').replaceChildren(...[tr('Serviço', 'Service'), ...(shop.requests ? [tr('O que o Recaptio faz', 'What Recaptio does')] : [tr('Demora', 'Takes'), tr('Preço', 'Price')])].map(t => el('span', t)));
  $('servicos').replaceChildren(...shop.services.map((s, i) => {
   const row = el('div', undefined, 'servico'), of = s.name || tr('serviço ', 'service ') + (i + 1);
   row.append(input(s.name, tr('Serviço ', 'Service ') + (i + 1), {maxLength: 24}));
   if (shop.requests) row.append(choice([[30, tr('Pergunta o dia e o nome', 'Asks for the day and name')], [0, tr('Passa logo à equipa', 'Goes straight to the team')]], s.minutes, tr('O que o Recaptio faz com ', 'What Recaptio does with ') + of));
   else {
    row.append(choice([...new Set([...LENGTHS, s.minutes || 30])].sort((a, b) => a - b).map(m => [m, howLong(m)]), s.minutes || 30, tr('Duração de ', 'Length of ') + of)); for (const o of row.lastElementChild.options) o.setAttribute('aria-label', aloud(+o.value));
    const cost = el('label', undefined, 'preco'); cost.append(input(Number.isNaN(s.cents) ? s.typed || '' : s.cents === null ? '' : (s.cents / 100).toFixed(s.cents % 100 ? 2 : 0).replace('.', tr(',', '.')), tr('Preço de ', 'Price of ') + of + tr(', em euros', ', in euros'), {inputMode: 'decimal', maxLength: 12}), el('span', '€')); row.append(cost);
    if (people) row.append(choice([[-1, tr('Toda a equipa', 'The whole team')], ...shop.team.map((p, n) => [n, tr('Só ', 'Only ') + (p || tr('a pessoa ', 'person ') + (n + 1))])], s.who, tr('Quem faz ', 'Who does ') + of));
   }
   if (shop.services.length > 1) removable(row, of, () => { shop.services.splice(i, 1); kept.services = true; paintServices(); changed(); $('servicos').querySelector('input').focus(); });
   return row;
  }));
  $('juntar-servico').hidden = shop.services.length > 8; if ($('convite')) $('convite').hidden = shop.requests; // demonstracoes.py só faz conversas que marcam hora; uma página antiga, guardada no navegador, não tem convite
 }
 // Uma lista em vez do campo de hora do navegador, que em alguns computadores mostra AM e PM.
 function setTime(id, value) {
  const times = new Set([...Array(96).keys()].map(n => clock(n * 15))); times.add('23:59').add(value);
  $(id).replaceChildren(...[...times].sort().map(t => new Option(t, t, false, t === value)));
 }
 function paintForm() {
  const trade = RAMOS[shop.trade];
  $('ramo').value = shop.trade; $('nome').value = shop.name; $('nome').placeholder = trade ? tr('Por exemplo: ', 'For example: ') + trade.name : '';
  for (const day of $('dias').querySelectorAll('input')) day.checked = shop.days.includes(day.value);
  setTime('abre', shop.opens); setTime('fecha', shop.closes); $('almoco').checked = !!shop.lunch; $('sabado').checked = !!shop.saturday; $('feriados').checked = shop.holidays;
  const [leaves, returns] = shop.lunch || ['13:00', '14:00']; setTime('sai', leaves); setTime('volta', returns); setTime('sabado-fecha', shop.saturday || '13:00');
  $('equipa').hidden = $('sobre-agenda').hidden = shop.requests;
  $('titulo-experimentar').textContent = shop.requests ? tr('Experimente. O\u00a0pedido aparece aqui.', 'Try it. The\u00a0request shows up here.') : tr('Experimente. A\u00a0marcação entra aqui.', 'Try it. Your\u00a0booking lands here.');
  $('titulo-servicos').textContent = shop.requests ? tr('O que lhe pedem os clientes?', 'What do customers ask you for?') : tr('O que faz e quanto custa?', 'What do you do and what does it cost?');
  $('sobre-servicos').textContent = (trade && shop.trade !== 'outro' && !kept.services ? tr('Estes serviços e preços são só um exemplo. Troque-os pelos seus. ', 'These services and prices are only an example. Replace them with yours. ') : '') + (shop.requests ? tr('O Recaptio recebe o pedido e a equipa responde. Não marca nem promete nada sozinho.', 'Recaptio takes the request and the team replies. It never books or promises anything by itself.') : tr('Se deixar um preço vazio, a equipa fala com o cliente antes de marcar.', 'If you leave a price empty, the team talks to the customer before booking.')) + tr(' Se também tiver clientes que escrevem em inglês, eles veem estes nomes tal como os escrever.', ' Customers see these names just as you type them, whichever language they use.');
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
   return {name: clean(name.value), minutes: +length.value, cents: price ? cents(price.value) : null, typed: price?.value, who: who ? +who.value : -1};
  });
 }

 function agenda(state) {
  const view = shown(), first = view.services.find(s => !askedFirst(view, s)), date = (state.held || state.booked || {}).date || (first && !view.requests && nextDays(view, first, new Date())[0]);
  $('agenda').hidden = !date || shop.requests;
  outcome($('ficou'), view, state, shop.requests ? tr('Toque nas respostas da conversa. O pedido aparece aqui, como a equipa o recebe.', 'Tap the replies in the conversation. The request shows up here, as your team gets it.') : tr('Toque nas respostas da conversa. A marcação aparece aqui e na agenda.', 'Tap the replies in the conversation. The booking shows up here and in the calendar.'));
  if (!$('agenda').hidden) sheet($('agenda'), view, date, state);
 }
 function changed() { chat($('conversa'), shown(), agenda); agenda({}); save(); paintOrder(); }
 function save() { try { sessionStorage.setItem('recaptio', JSON.stringify({code: encode(shop), step, reached, version, seconds, clockState, kept, typed: shop.services.map(s => Number.isNaN(s.cents) ? s.typed : '')})); } catch { /* sem memória do navegador, a página funciona na mesma */ } }

 function tick() { if (clockState === 'a contar' && step < 3 && !document.hidden) { seconds++; paintClock(); save(); } }
 function paintClock() {
  $('relogio').textContent = watch(seconds);
  $('desde').textContent = clockState === 'parado' ? tr('O relógio começa na primeira resposta.', 'The clock starts with your first answer.') : clockState === 'feito' ? tr('O relógio parou: já preencheu tudo.', 'The clock has stopped: you have filled it all in.') : tr('desde que começou', 'since you started');
 }
 function start() { $('aviso').textContent = ''; if (clockState !== 'parado') return; clockState = 'a contar'; paintClock(); }

 function paintOrder() {
  const text = order(shop, version, clockState === 'feito' ? seconds : 0, page), missing = version === 'inicial' && problems(shop).length > 0, {number, mail, painel, pagar = {}} = typeof CONTACTOS === 'undefined' ? {} : CONTACTOS;
  if (text !== $('pedido').dataset.texto) $('estado').textContent = ''; // «Texto copiado» falava do texto de antes
  $('pedido').replaceChildren(...text.split('\n').map(line => el('span', line || '\u00a0', line.includes('#n=') ? 'link' : undefined))); $('pedido').dataset.texto = text; $('pedido').querySelectorAll('.link').forEach(l => { l.setAttribute('role', 'img'); l.setAttribute('aria-label', tr('Link com a sua configuração', 'Link with your setup')); }); $('falta').hidden = !missing; $('enviar').hidden = missing;
  $('por-whatsapp').hidden = !number; $('por-email').hidden = !mail;
  $('ja').hidden = !painel || version === 'plus'; $('por-painel').href = painel + tr('/entrar#n=', '/entrar?en#n=') + encode(shop);
  $('titulo-pedido').textContent = $('ja').hidden ? tr('O pedido que vai enviar', 'The order you will send') : tr('Ou envie-nos só o pedido', 'Or just send us the order'); $('por-whatsapp').classList.toggle('claro', !$('ja').hidden);
  $('depois-plus').hidden = version !== 'plus';
  if (shop.requests) $('diz-plus').textContent = tr('Fazemos a configuração por si, com o que os clientes lhe costumam pedir. Ensinamos a equipa, fazemos o letreiro com o código do seu WhatsApp e corrigimos consigo o que for preciso no primeiro mês.', 'We do the setup for you, with what customers usually ask you for. We teach your team, make the sign with your WhatsApp code and fix what needs fixing with you in the first month.'); else $('diz-plus').textContent = saysPlus;
  $('pagar-ja').textContent = pagar[version] ? tr('Pagar agora, na página da Stripe.', "Pay now, on Stripe's page.") : ''; $('pagar').hidden = !pagar[version]; $('pagar-ja').href = pagar[version] + '?client_reference_id=' + folder(shop.name);
  $('por-whatsapp').href = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  $('por-email').href = `mailto:${mail}?subject=${encodeURIComponent('Recaptio' + (shop.name ? tr(' para ', ' for ') + shop.name : ''))}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`;
 }
 function showProblems(list) {
  home('pessoas'); home('servicos');
  for (const p of form.querySelectorAll('.campo .erro')) p.textContent = '';
  for (const i of form.querySelectorAll('[aria-invalid]')) { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); }
  for (const {field, text} of list) { const p = $('erro-' + field); if (!p.textContent) p.textContent = text; }
  if (!list.length) return;
  const {field, row, control} = list[0], wrong = (row === undefined ? $('erro-' + field).closest('.campo') : $(field).children[row]).querySelectorAll('input, select')[control];
  wrong.setAttribute('aria-invalid', true); wrong.setAttribute('aria-describedby', 'erro-' + field); if (row !== undefined) $(field).children[row].append($('erro-' + field)); wrong.focus(); // junto da linha errada, para se ver num telemóvel
 }
 function go(to, focus = true) {
  const wrong = to === 4 && version === 'plus' ? [] : problems(shop).filter(p => p.step < to);
  if (step !== (wrong.length ? wrong[0].step : to)) justChanged();
  step = wrong.length ? wrong[0].step : to; reached = Math.max(reached, step);
  if (step > 2 && clockState === 'a contar' && !problems(shop).length) clockState = 'feito';
  document.body.dataset.passo = step; $('conversa').setAttribute('aria-live', step === 3 ? 'polite' : 'off'); // antes, um leitor de ecrã lia-a a cada letra escrita
  for (const s of form.querySelectorAll('section')) s.hidden = +s.dataset.passo !== step;
  for (const b of $('passos').querySelectorAll('button')) {
   const n = +b.dataset.ir;
   if (n === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
   b.querySelector('small').textContent = n === step ? tr('está aqui', 'you are here') : n < 3 && n < reached && !problems(shop).some(p => p.step <= n) ? tr('feito', 'done') : tr(['', 'por fazer', 'por fazer', shop.requests ? 'uma conversa' : 'uma conversa e a sua agenda', 'sem pagar já'], ['', 'to do', 'to do', shop.requests ? 'a conversation' : 'a conversation and your calendar', 'nothing to pay yet'])[n];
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
   if (!next.requests) next.team = shop.requests ? [''] : shop.team;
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
 form.addEventListener('change', e => { if (e.target.name === 'versao') { version = e.target.value; paintOrder(); save(); } });
 $('juntar-pessoa').onclick = () => { shop.team.push(''); paintPeople(); paintServices(); changed(); $('pessoas').lastElementChild.querySelector('input').focus(); };
 $('juntar-servico').onclick = () => { shop.services.push({name: '', minutes: 30, cents: null, who: -1}); kept.services = true; paintServices(); changed(); $('servicos').lastElementChild.querySelector('input').focus(); };
 document.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) go(+b.dataset.ir); });
 for (const b of document.querySelectorAll('#plus, [data-plus]')) b.onclick = () => { version = 'plus'; $('versao-plus').checked = true; go(4); };
 const where = () => ['+' + CONTACTOS.number, CONTACTOS.mail].filter(t => t.length > 1).join(tr(' ou ', ' or '));
 $('copiar').onclick = async () => {
  try { await navigator.clipboard.writeText($('pedido').dataset.texto); $('estado').textContent = tr(`Texto copiado. Cole-o numa mensagem para ${where()}.`, `Text copied. Paste it in a message to ${where()}.`); }
  catch { getSelection().selectAllChildren($('pedido')); $('estado').textContent = tr('O texto está escolhido. No telemóvel, toque nele sem largar e escolha Copiar. No computador, carregue em Ctrl e C.', 'The text is selected. On a phone, press and hold it and choose Copy. On a computer, press Ctrl and C.'); }
 };
 for (const id of ['por-whatsapp', 'por-email']) $(id).addEventListener('click', () => { $('estado').textContent = version === 'plus' ? tr('O pedido está escrito. Falta carregar em enviar. A seguir, mande a tabela de preços na mesma conversa.', 'The order is written. You still have to press send. Then send your price list in the same conversation.') : tr('O pedido está escrito. Falta carregar em enviar. Depois respondemos e ligamos o WhatsApp consigo.', 'The order is written. You still have to press send. Then we reply and connect WhatsApp with you.'); });
 addEventListener('hashchange', () => { if (location.hash.startsWith('#n=')) location.reload(); });

 let first = 1;
 const opened = linked && decode(location.hash.slice(3)), plus = location.hash === '#plus', starter = location.hash === '#inicial';
 if (linked && !(opened && !problems(opened).length)) $('aviso').textContent = tr('Este link está incompleto ou foi alterado. Pode começar de novo aqui.', 'This link is incomplete or was changed. You can start again here.');
 if (opened && !problems(opened).length) {
  shop = opened; kept = {hours: true, services: true, who: opened.services.some(s => s.who >= 0)}; clockState = 'feito'; first = 3;
 } else try {
  const saved = JSON.parse(sessionStorage.getItem('recaptio')), draft = saved && decode(saved.code);
  if (draft) { if (linked) $('aviso').textContent = tr('Este link está incompleto ou foi alterado. Deixámos o que já tinha escrito aqui.', 'This link is incomplete or was changed. We kept what you had already typed here.'); shop = draft; ({reached, version, seconds, clockState, kept} = saved); first = saved.step; shop.services.forEach((s, i) => { if (saved.typed?.[i]) Object.assign(s, {cents: NaN, typed: saved.typed[i]}); }); }
  if (draft && !kept.services && Object.hasOwn(RAMOS, shop.trade)) { const usual = fromTrade(shop.trade); shop.services = usual.services; if (shop.requests) shop.team = usual.team; } // quem mudou de língua a meio vê os serviços na nova
 } catch { /* rascunho ilegível: começa de novo */ }
 if (plus) { version = 'plus'; first = 4; }
 if (starter && version === 'plus') { version = 'inicial'; first = Math.min(first, problems(shop)[0]?.step ?? 4); } // quem foi ver o Plus e voltou atrás
 document.body.classList.toggle('de-um-link', clockState === 'feito' && !seconds);
 if (onSite && (linked || plus || starter)) history.replaceState(null, '', location.pathname + location.search); // recarregar volta ao que se corrigiu, e não ao link
 if (onSite) addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); // o «voltar» do navegador mostrava a página como estava antes da outra língua
 $('versao-' + version).checked = true;
 for (const [id, r] of Object.entries(RAMOS)) $('ramo').append(new Option(r.label, id));
 if (!shop.name) shop.name = clean($('nome').value); // escrito enquanto a página ainda carregava
 paintForm(); chat($('conversa'), shown(), agenda); agenda({}); go(first, false);
 setInterval(tick, 1000);
})();
