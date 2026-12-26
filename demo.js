'use strict';
// A demonstração corre só no navegador: nada é enviado. test_site.py confirma que cada linha de T é uma linha que o
// Recaptio envia (localization.py), e test_site.cjs que cada ramo dá uma conversa inteira e um negócio que ele aceita.
const T = {
 "intro": "🤖 {salon}\nOlá! Sou o assistente automático de marcações.\n\n",
 "menu_tap": "📋 Que serviço quer marcar?",
 "menu_open_tap": "📋 Do que precisa?",
 "consultation": " · a equipa fala consigo primeiro",
 "opt_help": "🙋 Falar com a equipa",
 "day_tap": "📅 Para que dia quer marcar?",
 "name": "📅 {day}\n👤 Em que nome fica a marcação?\nEscreva o nome e envie.",
 "name_open": "📅 {day}\n👤 Em que nome fica o pedido?\nEscreva o nome e envie.",
 "service_line": "📋 {service}",
 "service_staff_line": "📋 {service} com {staff}",
 "offers_tap": "Escolheu:\n{services}\n📅 {day}\n💶 Total: {price}\n\n🕐 Horas disponíveis.",
 "at": "Às {start}",
 "opt_more": "Horas mais tarde", "opt_other_day": "Outro dia",
 "held_tap": "Veja se está tudo certo:\n\n👤 {name}\n📅 {day}\n🕐 Às {start}, termina às {end}\n{lines}\n💶 Total: {price}\n\n{pending}\nToque em «Confirmar» para marcar.",
 "pending": "Ainda não ficou marcado.",
 "pending_move": "A sua marcação ainda não mudou.",
 "confirmed": "✅ Marcação confirmada: {salon}.\n\n👤 {name}\n📅 {day}\n🕐 Às {start}, termina às {end}\n{lines}\n💶 Total: {price}\n\n",
 "change_hint_tap": "Para mudar ou desmarcar, toque num dos botões aqui em baixo.\nPode fazê-lo até {hours} horas antes.",
 "moved": "A sua marcação mudou.\nA hora antiga já não está marcada: {day}, às {start}.\n\n",
 "move": "Vamos mudar esta marcação:\n{day}, às {start}\n{lines}\nSó muda quando confirmar a nova hora.\n\n",
 "unbook_tap": "Quer mesmo desmarcar esta marcação?\n\n📅 {day}\n🕐 Às {start}, termina às {end}\n{lines}",
 "unbooked_tap": "Pronto, a sua marcação foi desmarcada.\n📅 {day}\n🕐 Às {start}\n\n",
 "kept": "Não mudei nada. A sua marcação continua como estava.\n📅 {day}\n🕐 Às {start}, termina às {end}",
 "released_tap": "Cancelado. Nada ficou marcado.\n\n",
 "handover": "🙋 Passei a conversa à equipa.\nVão responder-lhe aqui assim que puderem.\nAinda não ficou nada marcado.",
 "opt_confirm": "Confirmar",
 "opt_cancel": "Cancelar",
 "opt_move": "Mudar dia ou hora",
 "opt_unbook": "Desmarcar",
 "opt_unbook_yes": "Sim, desmarcar",
 "opt_keep": "Não, manter"
};
// A versão inglesa das mesmas linhas, para as páginas em inglês.
const T_EN = {
 "intro": "🤖 Hello! I'm the automated booking assistant for {salon}.\n\n",
 "menu_tap": "📋 Which service would you like?",
 "menu_open_tap": "📋 What do you need?",
 "consultation": " · the team talks to you first",
 "opt_help": "🙋 Talk to the team",
 "day_tap": "📅 Which day would you like?",
 "name": "📅 {day}\n👤 What name should the booking be under?\nType the name and send it.",
 "name_open": "📅 {day}\n👤 What name should the request be under?\nType the name and send it.",
 "service_line": "📋 {service}",
 "service_staff_line": "📋 {service} with {staff}",
 "offers_tap": "You chose:\n{services}\n📅 {day}\n💶 Total: {price}\n\n🕐 Available times.",
 "at": "At {start}",
 "opt_more": "Later times", "opt_other_day": "Another day",
 "held_tap": "Please check that everything is right:\n\n👤 {name}\n📅 {day}\n🕐 At {start}, ends at {end}\n{lines}\n💶 Total: {price}\n\n{pending}\nTap “Confirm” to book.",
 "pending": "It isn't booked yet.",
 "pending_move": "Your booking hasn't changed yet.",
 "confirmed": "✅ Booking confirmed at {salon}.\n\n👤 {name}\n📅 {day}\n🕐 At {start}, ends at {end}\n{lines}\n💶 Total: {price}\n\n",
 "change_hint_tap": "To change or cancel it, tap one of the buttons below.\nYou can do this up to {hours} hours before.",
 "moved": "Your booking has changed.\nThe old time is no longer booked: {day} at {start}.\n\n",
 "move": "Let's change this booking:\n{day} at {start}\n{lines}\nIt only changes when you confirm the new time.\n\n",
 "unbook_tap": "Do you really want to cancel this booking?\n\n📅 {day}\n🕐 At {start}, ends at {end}\n{lines}",
 "unbooked_tap": "Done. Your booking has been cancelled.\n📅 {day}\n🕐 At {start}\n\n",
 "kept": "I haven't changed anything. Your booking stays as it was.\n📅 {day}\n🕐 At {start}, ends at {end}",
 "released_tap": "Cancelled. Nothing has been booked.\n\n",
 "handover": "🙋 I've passed this conversation to the team.\nThey'll reply here as soon as they can.\nNothing has been booked yet.",
 "opt_confirm": "Confirm",
 "opt_cancel": "Cancel",
 "opt_move": "Change day or time",
 "opt_unbook": "Cancel booking",
 "opt_unbook_yes": "Yes, cancel it",
 "opt_keep": "No, keep it"
};
// O que cada ramo traz preenchido. Um serviço é [nome, minutos, cêntimos]; sem preço, a equipa fala primeiro.
// Com "requests", o Recaptio só recebe o pedido: minutos maior do que zero quer dizer que pergunta o dia e o nome.
const RAMOS = {
 "barbearia": {"label": "Barbearia", "name": "Barbearia do Largo", "days": "23456", "opens": "10:00", "closes": "19:30", "lunch": ["13:00", "14:00"], "saturday": null, "team": ["Tiago", "André"], "services": [["Corte de cabelo", 30, 1400], ["Barba", 20, 900], ["Corte e barba", 45, 2000], ["Corte de criança", 30, 1100]]},
 "cabeleireiro": {"label": "Cabeleireiro", "name": "Cabeleireiro Central", "days": "23456", "opens": "09:30", "closes": "19:00", "lunch": ["13:00", "14:00"], "saturday": null, "team": ["Sofia", "Marta"], "services": [["Corte e brushing", 60, 3000], ["Brushing", 45, 1500], ["Coloração", 120, 5500], ["Corte de homem", 30, 1400]]},
 "clinica": {"label": "Clínica ou consultório", "name": "Clínica da Praça", "days": "12345", "opens": "09:00", "closes": "19:00", "lunch": ["13:00", "14:00"], "saturday": null, "team": ["Dra. Helena", "Dr. Nuno"], "services": [["Primeira consulta", 45, 6000], ["Consulta seguinte", 30, 4500], ["Pedir uma declaração", 0, null]]},
 "conducao": {"label": "Escola de condução", "name": "Escola Boa Estrada", "days": "123456", "opens": "09:00", "closes": "20:00", "lunch": ["13:00", "14:00"], "saturday": "13:00", "team": ["Vítor", "Ana"], "services": [["Aula de condução", 60, 2500], ["Aula dupla", 120, 4800], ["Preparar o exame", 60, 3000], ["Fazer a inscrição", 0, null]]},
 "estetica": {"label": "Unhas e estética", "name": "Estúdio Avelã", "days": "23456", "opens": "10:00", "closes": "19:00", "lunch": null, "saturday": null, "team": ["Inês"], "services": [["Manicure", 45, 1500], ["Verniz gel", 60, 2500], ["Pedicure", 60, 2500], ["Depilação de pernas", 45, 2000]]},
 "explicacoes": {"label": "Explicações e aulas", "name": "Sala Ponto Final", "days": "12345", "opens": "14:00", "closes": "20:00", "lunch": null, "saturday": null, "team": ["Joana"], "services": [["Aula de Matemática", 60, 1800], ["Aula de Português", 60, 1800], ["Preparar o exame", 90, 2700]]},
 "fisioterapia": {"label": "Fisioterapia e massagem", "name": "Espaço Movimento", "days": "12345", "opens": "09:00", "closes": "20:00", "lunch": ["13:00", "14:00"], "saturday": null, "team": ["Carla"], "services": [["Avaliação", 60, 4500], ["Sessão de fisioterapia", 45, 3500], ["Massagem", 60, 4000]]},
 "florista": {"label": "Florista", "requests": true, "name": "Flores da Esquina", "days": "123456", "opens": "09:00", "closes": "19:00", "lunch": ["13:00", "15:00"], "saturday": "13:00", "team": ["Equipa"], "services": [["Ramo de flores", 30, null], ["Flores para uma festa", 30, null], ["Entrega em casa", 30, null], ["Outra pergunta", 0, null]]},
 "fotografia": {"label": "Fotografia", "name": "Estúdio Luz do Norte", "days": "23456", "opens": "10:00", "closes": "19:00", "lunch": ["13:00", "14:00"], "saturday": null, "team": ["Marta"], "services": [["Fotografia tipo passe", 15, 900], ["Sessão de retrato", 60, 9000], ["Sessão de família", 90, 14000], ["Casamento ou festa", 0, null]]},
 "loja": {"label": "Loja", "requests": true, "name": "Loja do Bairro", "days": "123456", "opens": "10:00", "closes": "19:00", "lunch": null, "saturday": null, "team": ["Equipa"], "services": [["Saber se há um artigo", 0, null], ["Encomendar um artigo", 0, null], ["Levantar uma encomenda", 30, null], ["Trocar ou devolver", 0, null]]},
 "oficina": {"label": "Oficina de automóveis", "name": "Oficina do Canto", "days": "123456", "opens": "09:00", "closes": "18:30", "lunch": ["12:30", "14:00"], "saturday": "13:00", "team": ["Rui", "Paulo"], "services": [["Revisão", 90, 12000], ["Mudança de óleo", 30, 6500], ["Travões", 120, 14000], ["Diagnóstico", 45, 3500], ["Pedir orçamento", 0, null]]},
 "bicicletas": {"label": "Oficina de bicicletas", "name": "Oficina da Rua", "days": "123456", "opens": "09:00", "closes": "19:00", "lunch": ["13:00", "15:00"], "saturday": "13:00", "team": ["Rui"], "services": [["Revisão completa", 60, 4500], ["Afinar travões", 30, 2000], ["Trocar pneu", 15, 1200], ["Montar bicicleta nova", 90, 6000]]},
 "restaurante": {"label": "Restaurante", "requests": true, "openHolidays": true, "name": "Restaurante da Ponte", "days": "234567", "opens": "12:00", "closes": "23:00", "lunch": ["15:00", "19:00"], "saturday": null, "team": ["Equipa"], "services": [["Mesa para 2", 30, null], ["Mesa para 4", 30, null], ["Mesa para 6 ou mais", 30, null], ["Comida para levar", 0, null]]},
 "treino": {"label": "Treino pessoal", "name": "Treino na Praça", "days": "123456", "opens": "07:00", "closes": "21:00", "lunch": ["13:00", "16:00"], "saturday": "13:00", "team": ["Rafael"], "services": [["Treino individual", 60, 3000], ["Treino a dois", 60, 4500], ["Avaliação física", 45, 2500]]},
 "veterinario": {"label": "Veterinário", "name": "Veterinária do Jardim", "days": "123456", "opens": "09:00", "closes": "19:30", "lunch": ["13:00", "14:30"], "saturday": "13:00", "team": ["Dra. Sofia", "Dr. Miguel"], "services": [["Consulta", 30, 3500], ["Vacina", 15, 3000], ["Banho e tosquia", 90, 3500], ["Marcar uma cirurgia", 0, null]]},
 "outro": {"label": "Outro ramo", "name": "O Meu Negócio", "days": "12345", "opens": "09:00", "closes": "18:00", "lunch": ["13:00", "14:00"], "saturday": null, "team": ["Ana"], "services": [["Atendimento", 30, 2000], ["Atendimento longo", 60, 3500], ["Pedir orçamento", 0, null]]}
};
// Em inglês mudam só as palavras: [ramo, nome do negócio, serviços pela mesma ordem].
const RAMOS_EN = {
 "barbearia": ["Barber shop", "The Square Barbers", ["Haircut", "Beard trim", "Haircut and beard", "Child's haircut"]],
 "cabeleireiro": ["Hairdresser", "Central Hairdressers", ["Cut and blow-dry", "Blow-dry", "Colour", "Men's haircut"]],
 "clinica": ["Clinic or practice", "The Square Clinic", ["First appointment", "Follow-up", "Ask for a certificate"]],
 "conducao": ["Driving school", "Good Road Driving School", ["Driving lesson", "Double lesson", "Test preparation", "Sign up"]],
 "estetica": ["Nails and beauty", "Hazel Studio", ["Manicure", "Gel polish", "Pedicure", "Leg waxing"]],
 "explicacoes": ["Tutoring and lessons", "Full Stop Tutoring", ["Maths lesson", "Portuguese lesson", "Exam preparation"]],
 "fisioterapia": ["Physiotherapy and massage", "Movement Space", ["Assessment", "Physiotherapy session", "Massage"]],
 "florista": ["Florist", "Corner Flowers", ["Bunch of flowers", "Flowers for a party", "Home delivery", "Another question"]],
 "fotografia": ["Photography", "North Light Studio", ["Passport photo", "Portrait session", "Family session", "Wedding or party"]],
 "loja": ["Shop", "The Neighbourhood Shop", ["Ask if you have an item", "Order an item", "Collect an order", "Exchange or return"]],
 "oficina": ["Car garage", "The Corner Garage", ["Service", "Oil change", "Brakes", "Diagnosis", "Ask for a quote"]],
 "bicicletas": ["Bicycle workshop", "The Street Workshop", ["Full service", "Adjust brakes", "Change a tyre", "Build a new bicycle"]],
 "restaurante": ["Restaurant", "The Bridge Restaurant", ["Table for 2", "Table for 4", "Table for 6 or more", "Takeaway"]],
 "treino": ["Personal training", "Training in the Square", ["One-to-one training", "Training for two", "Fitness assessment"]],
 "veterinario": ["Vet", "The Garden Vet", ["Appointment", "Vaccine", "Bath and trim", "Arrange an operation"]],
 "outro": ["Another trade", "My Business", ["Appointment", "Long appointment", "Ask for a quote"]]
};
const EN = document.documentElement.lang === 'en', tr = (pt, en) => EN ? en : pt, SAID = tr(T, T_EN);
if (EN) for (const [id, [label, name, services]] of Object.entries(RAMOS_EN)) { const r = RAMOS[id]; Object.assign(r, {label, name}); if (r.requests) r.team = ['Team']; services.forEach((s, i) => { r.services[i][0] = s; }); }
const PEOPLE = ["Rosa", "Amílcar", "Vera", "Luís", "Inês", "Filipe", "Graça", "Nuno", "Carla", "Abel", "Teresa", "Joel"]; // clientes inventados

const minutes = t => +t.slice(0, 2) * 60 + +t.slice(3), clock = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const price = cents => tr((cents / 100).toFixed(2).replace('.', ',') + ' €', '€' + (cents / 100).toFixed(2));
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
function dayName(d, short) {
 if (EN) return d.toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long'}).replace(',', '');
 const s = d.toLocaleDateString('pt-PT', {weekday: 'long', day: 'numeric', month: 'long'});
 return s[0].toUpperCase() + (short ? s.slice(1).replace('-feira', '') : s.slice(1));
}
const fromTrade = trade => { const r = RAMOS[trade]; return {trade, requests: !!r.requests, name: r.name, days: r.days, opens: r.opens, closes: r.closes, lunch: r.lunch, saturday: r.saturday, holidays: !r.openHolidays, team: [...r.team], services: r.services.map(([name, minutes, cents]) => ({name, minutes, cents, who: -1}))}; };
const askedFirst = (shop, s) => !s.minutes || (s.cents === null && !shop.requests); // a equipa fala com o cliente antes de marcar

// Feriados nacionais, como em negocio.py. O do concelho acrescenta-se à mão.
function holiday(d) {
 const y = d.getFullYear(), a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - (b >> 2) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
 const k = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, n = h + k - 7 * Math.floor((a + 11 * h + 22 * k) / 451) + 114, easter = new Date(y, Math.floor(n / 31) - 1, n % 31 + 1);
 return ['1/1', '25/4', '1/5', '10/6', '15/8', '5/10', '1/11', '1/12', '8/12', '25/12'].includes(d.getDate() + '/' + (d.getMonth() + 1)) || [-2, 0, 60].some(after => +addDays(easter, after) === +addDays(d, 0));
}
function periods(shop, day) { // o horário de um dia da semana; 1 é segunda-feira
 if (!shop.days.includes(day)) return [];
 const closes = day === 6 && shop.saturday ? shop.saturday : shop.closes, [leaves, returns] = shop.lunch || [closes, closes];
 return [[shop.opens, leaves < closes ? leaves : closes], [returns, closes]].filter(([a, b]) => a < b);
}
const openHours = (shop, date) => shop.holidays && holiday(date) ? [] : periods(shop, date.getDay() || 7).map(p => p.map(minutes));

// Marcações inventadas, sempre as mesmas para o mesmo dia, que ocupam perto de um terço da agenda.
function busy(shop, date) {
 const list = [];
 shop.team.forEach((_, who) => {
  const mine = shop.services.filter(s => !askedFirst(shop, s) && (s.who < 0 || s.who === who));
  let seed = date.getDate() * 971 + date.getMonth() * 3571 + who * 7919 + 1;
  const next = n => (seed = seed * 16807 % 2147483647) % n;
  if (mine.length) for (const [from, to] of openHours(shop, date)) for (let at = from; at < to;) {
   const s = mine[next(mine.length)], person = PEOPLE[next(PEOPLE.length)];
   if (next(100) < 25 && at + s.minutes <= to) { list.push({who, at, length: s.minutes, name: person, service: s.name}); at += Math.ceil(s.minutes / 30) * 30; } else at += 30;
  }
 });
 return list;
}
// Horas de 30 em 30 minutos, dentro do horário, com uma pessoa que faça o serviço e esteja livre.
function freeTimes(shop, date, service) {
 const times = [], taken = busy(shop, date);
 for (const [from, to] of openHours(shop, date)) for (let at = from; at + service.minutes <= to; at += 30) {
  const who = shop.team.findIndex((_, i) => (service.who < 0 || service.who === i) && taken.every(b => b.who !== i || at + service.minutes <= b.at || at >= b.at + b.length));
  if (who >= 0) times.push({at, who});
 }
 return times;
}
function nextDays(shop, service, today) { // os próximos dias com horas livres; num pedido, os próximos dias abertos
 const days = [];
 for (let n = 1; n <= 30 && days.length < 4; n++) { const d = addDays(today, n); if (shop.requests ? openHours(shop, d).length : freeTimes(shop, d, service).length) days.push(d); }
 return days;
}

const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };

// A conversa. changed() recebe {held}, {booked}, {request} ou nada, para a página mostrar a agenda ao lado.
// O segundo toque de um duplo clique cai no que apareceu entretanto: escolhia o Plus, ou mudava o dia. O teclado traz detail 0 e não espera.
let changedAt = -1000;
const justChanged = () => { changedAt = performance.now(); };
document.addEventListener('click', e => { if (e.detail && performance.now() - changedAt < 500) { e.preventDefault(); e.stopPropagation(); } }, true);

function chat(box, shop, changed = () => {}) {
 let wish = null, booked = null, moving = false, tapped = false;
 box.replaceChildren();
 const fill = (key, values) => SAID[key].replace(/\{(\w+)\}/g, (_, k) => values[k]);
 const facts = b => ({salon: shop.name, hours: 12, name: b.name, day: b.date && dayName(b.date), start: clock(b.at), end: clock(b.at + b.service.minutes), price: price(b.service.cents),
  services: fill('service_line', {service: b.service.name}), lines: fill('service_staff_line', {service: b.service.name, staff: shop.team[b.who]}), pending: SAID[moving ? 'pending_move' : 'pending']});
 const say = (text, customer) => box.append(el('p', text.trim(), customer ? 'msg cliente' : 'msg'));
 function settle(control) { if (!tapped) { box.scrollTop = 0; return; } box.scrollTop = box.scrollHeight; control.focus({preventScroll: true}); }
 // Cada passo mostra as suas opções; tocar numa escreve-a como mensagem do cliente e tira as outras.
 function offer(list) {
  const options = el('div', undefined, 'opcoes');
  for (const [title, act, detail] of list) {
   const b = el('button', title); b.type = 'button'; if (detail) b.append(el('span', detail));
   b.onclick = () => { tapped = true; justChanged(); options.remove(); say(title, true); act(); };
   options.append(b);
  }
  box.append(options); settle(options.firstElementChild);
 }
 function start(text) {
  wish = null; say(text + SAID[shop.requests ? 'menu_open_tap' : 'menu_tap']);
  offer([...shop.services.map(s => [s.name, () => pick(s), s.cents !== null ? price(s.cents) : shop.requests ? '' : SAID.consultation.replace(' · ', '')]), [SAID.opt_help, () => team({})]]);
 }
 const pick = service => { wish = {service, name: ''}; if (askedFirst(shop, service)) team(wish); else askDay(''); };
 function team(request) { // daqui em diante responde uma pessoa: a demonstração acaba
  say(SAID.handover); changed({request});
  const again = el('button', tr('Começar outra vez', 'Start again'), 'outra'); again.type = 'button';
  again.onclick = () => { box.replaceChildren(); changed({}); start(fill('intro', {salon: shop.name})); };
  box.append(again); settle(again);
 }
 function askDay(text) {
  const days = nextDays(shop, wish.service, new Date());
  if (!days.length) return team(wish);
  say(text + SAID.day_tap); offer(days.map(d => [dayName(d, true), () => { wish.date = d; wish.name ? times() : askName(); }]));
 }
 function askName() {
  say(fill(shop.requests ? 'name_open' : 'name', facts(wish)));
  const form = el('form', undefined, 'opcoes'), name = el('input'), send = el('button', tr('Enviar', 'Send'));
  name.setAttribute('aria-label', tr('Nome para a marcação', 'Name for the booking')); name.placeholder = tr('O seu nome', 'Your name'); name.required = true; name.maxLength = 30; name.autocomplete = 'off';
  form.append(name, send); box.append(form); settle(name);
  form.onsubmit = e => { e.preventDefault(); const text = name.value.trim(); if (!text) return; form.remove(); say(text, true); wish.name = text; shop.requests ? team(wish) : times(); };
 }
 function times(after = 0) { const free = freeTimes(shop, wish.date, wish.service).filter(f => f.at >= after), more = free[6];
  say(fill('offers_tap', facts(wish)));
  offer([...free.slice(0, 6).map(f => [fill('at', {start: clock(f.at)}), () => { Object.assign(wish, f); check(); }]), ...(more ? [[SAID.opt_more, () => times(more.at)]] : []), [SAID.opt_other_day, () => askDay('')]]);
 }
 function check() {
  say(fill('held_tap', facts(wish))); changed({held: wish, booked});
  offer([[SAID.opt_confirm, () => {
   const old = moving && booked; booked = wish; wish = null; moving = false; changed({booked});
   done((old ? fill('moved', facts(old)) : '') + fill('confirmed', facts(booked)) + fill('change_hint_tap', facts(booked)));
  }], [moving ? SAID.opt_keep : SAID.opt_cancel, () => {
   const kept = moving; wish = null; moving = false; changed({booked});
   kept ? done(fill('kept', facts(booked))) : start(SAID.released_tap);
  }]]);
 }
 function done(text) {
  say(text);
  offer([[SAID.opt_move, () => { moving = true; wish = {service: booked.service, name: booked.name}; askDay(fill('move', facts(booked))); }],
   [SAID.opt_unbook, () => { say(fill('unbook_tap', facts(booked))); offer([[SAID.opt_unbook_yes, () => { const was = facts(booked); booked = null; changed({}); start(fill('unbooked_tap', was)); }], [SAID.opt_keep, () => done(fill('kept', facts(booked)))]]); }]]);
 }
 start(fill('intro', {salon: shop.name}));
}

// A agenda de um dia, uma coluna por pessoa, com a marcação do visitante a amarelo.
function sheet(box, shop, date, {held, booked}) {
 const hours = openHours(shop, date), from = Math.floor(hours[0][0] / 60) * 60, to = Math.ceil(hours.at(-1)[1] / 60) * 60;
 box.replaceChildren(); box.style.setProperty('--pessoas', shop.team.length); box.style.setProperty('--minutos', to - from);
 box.append(el('h2', dayName(date)), el('b')); shop.team.forEach(name => box.append(el('b', name)));
 const place = (e, at, length) => { e.style.setProperty('--em', at - from); if (length) e.style.setProperty('--dura', length); return e; };
 const lines = el('div', undefined, 'horas'); box.append(lines);
 for (let at = from; at < to; at += 60) lines.append(place(el('span', clock(at)), at));
 shop.team.forEach((_, who) => {
  const lane = el('div', undefined, 'coluna'); lane.style.gridColumn = who + 2; box.append(lane);
  let shut = from; for (const [a, b] of [...hours, [to, to]]) { if (a > shut) lane.append(place(el('div', undefined, 'fechado'), shut, a - shut)); shut = b; }
  for (const b of busy(shop, date).filter(b => b.who === who)) lane.append(place(el('div', b.length < 60 ? b.name : b.name + '\n' + b.service, 'marca'), b.at, b.length));
  for (const [b, cls] of [[booked, 'sua'], [held, 'talvez']]) if (b && b.who === who && +b.date === +date) lane.append(place(el('div', clock(b.at) + ' ' + b.name, 'marca ' + cls), b.at, b.service.minutes));
 });
}

// O que a conversa deixou feito, numa frase para a equipa.
function outcome(box, shop, {held, booked, request}, empty) {
 const b = held || booked || request;
 if (!b) return box.replaceChildren(empty);
 const when = b.date ? dayName(b.date, true) + (b.who === undefined ? '' : ', ' + clock(b.at)) + ', ' + b.name : b.service ? b.service.name : tr('Quer falar com uma pessoa', 'Wants to talk to a person');
 const what = b.who !== undefined ? `${b.service.name} ${tr('com', 'with')} ${shop.team[b.who]}, ${b.service.minutes} ${tr('minutos', 'minutes')}` : b.date ? b.service.name : '';
 box.replaceChildren(held ? tr('Guardada na agenda até confirmar', 'Held in the calendar until confirmed') : booked ? tr('Marcada na agenda', 'Booked in the calendar') : tr('Pedido entregue à equipa', 'Request handed to the team'), el('b', when), what);
}

// Página principal: cada ramo abre a sua conversa.
for (const row of document.querySelectorAll('details[data-ramo]')) {
 const open = () => {
  if (!row.open || row.dataset.ready) return;
  row.dataset.ready = 1;
  const shop = fromTrade(row.dataset.ramo), note = row.querySelector('.ficou'), empty = note.textContent;
  chat(row.querySelector('.conversa'), shop, state => outcome(note, shop, state, empty));
 };
 row.addEventListener('toggle', open); open();
}
