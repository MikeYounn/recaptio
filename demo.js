'use strict';
// A demonstração corre só no navegador: nada é enviado. test_site.py confirma que os textos, os preços,
// as durações, o horário e a equipa continuam iguais aos do produto (localization.py e salon.json).
const T = {
 "intro": "🤖 Olá! Sou o assistente automático de marcações do {salon}.\n🙋 Para falar com uma pessoa da equipa, escreva AJUDA.",
 "menu_tap": "📋 Que serviço quer marcar?",
 "variant_hair_tap": "📋 {service}: qual é o comprimento do seu cabelo agora?",
 "variant_tap": "📋 {service}: qual prefere?",
 "day_tap": "📅 Para que dia quer marcar?",
 "name": "📅 {day}\n👤 Em que nome fica a marcação?\nEscreva o nome e envie.",
 "offers": "Escolheu:\n{services}\n📅 {day}\n💶 Total: {price}\n\n🕐 Horas disponíveis na agenda de TESTE:",
 "no_slots_tap": "📅 {day}\nNão há horas disponíveis nesse dia para o que escolheu.",
 "held_tap": "Veja se está tudo certo (marcação de TESTE):\n\n👤 {name}\n📅 {day}\n🕐 Às {start}, termina às {end}\n{lines}\n💶 Total: {price}\n\n{pending}\nToque em «Confirmar» para marcar.",
 "pending": "Ainda não ficou marcado.",
 "pending_move": "A sua marcação ainda não mudou.",
 "confirmed": "✅ Marcação de TESTE confirmada no {salon}.\n\n👤 {name}\n📅 {day}\n🕐 Às {start}, termina às {end}\n{lines}\n💶 Total: {price}",
 "change_hint_tap": "Para mudar ou desmarcar, toque num dos botões aqui em baixo.\nPode fazê-lo até {hours} horas antes.",
 "moved": "A sua marcação mudou.\nA hora antiga já não está marcada: {day}, às {start}.",
 "move": "Vamos mudar esta marcação:\n{day}, às {start}\n{lines}\nEla só muda quando confirmar a nova hora.",
 "unbook_tap": "Quer mesmo desmarcar esta marcação?\n\n📅 {day}\n🕐 Às {start}, termina às {end}\n{lines}",
 "unbooked_tap": "Pronto, a sua marcação de TESTE foi desmarcada.\n📅 {day}\n🕐 Às {start}",
 "kept": "Não mudei nada. A sua marcação continua como estava.\n📅 {day}\n🕐 Às {start}, termina às {end}",
 "released_tap": "Cancelado. Nada ficou marcado.",
 "service_staff_line": "📋 {service} com {staff}",
 "opt_other_day": "Outro dia",
 "opt_confirm": "Confirmar",
 "opt_cancel": "Cancelar",
 "opt_move": "Mudar dia ou hora",
 "opt_unbook": "Desmarcar",
 "opt_unbook_yes": "Sim, desmarcar",
 "opt_keep": "Não, manter"
};
const SALON = {
 "name": "Studio Demo", "notice": 12, "open": [["10:00", "13:00"], ["14:00", "19:00"]], "closed": [0, 1],
 "staff": [{"name": "Alex", "skills": ["hair_basic"]}, {"name": "Sofia", "skills": ["hair_basic"]}, {"name": "Bea", "skills": ["nails"]}],
 "services": {
  "cut": {"name": "Corte", "skill": "hair_basic", "variants": {"standard": ["cabelo curto/médio", 30, 2000], "long": ["cabelo comprido", 45, 2500]}},
  "finish": {"name": "Secagem / brushing", "skill": "hair_basic", "variants": {"standard": ["cabelo curto/médio", 20, 1500], "long": ["cabelo comprido", 35, 2000]}},
  "manicure": {"name": "Manicure", "skill": "nails", "variants": {"classic": ["clássica", 30, 1500], "gel": ["gel", 60, 3000]}}
 }
};
// Marcações inventadas: [profissional, início, minutos, nome, serviço]. Deixam espaços livres diferentes em cada dia.
const DAYS = [
 [[0, "10:00", 50, "Rosa", "Corte, secagem"], [0, "11:30", 80, "Vera", "Corte, secagem"], [0, "14:00", 60, "Amílcar", "Corte"], [0, "16:30", 90, "Joana", "Corte, secagem"], [1, "10:00", 120, "Carla", "Coloração"], [1, "14:30", 150, "Marta", "Coloração"], [1, "18:00", 45, "Luís", "Corte"], [2, "10:30", 60, "Inês", "Manicure"], [2, "12:00", 60, "Beatriz", "Manicure"], [2, "15:00", 60, "Teresa", "Manicure"], [2, "17:30", 60, "Ana", "Manicure"]],
 [[0, "10:30", 45, "Rui", "Corte"], [0, "12:00", 60, "Filipa", "Corte"], [0, "15:00", 120, "Dora", "Corte, secagem"], [1, "11:00", 120, "Paula", "Coloração"], [1, "14:00", 90, "Elsa", "Coloração"], [1, "17:00", 80, "Rita", "Corte, secagem"], [2, "10:00", 60, "Lúcia", "Manicure"], [2, "14:00", 30, "Sara", "Manicure"], [2, "16:00", 90, "Helena", "Manicure"]],
 [[0, "10:00", 120, "Nuno", "Corte"], [0, "14:30", 90, "Olga", "Corte, secagem"], [0, "17:00", 45, "Pedro", "Corte"], [1, "10:30", 150, "Alice", "Coloração"], [1, "15:30", 120, "Berta", "Coloração"], [2, "11:00", 60, "Graça", "Manicure"], [2, "14:00", 60, "Irene", "Manicure"], [2, "16:30", 60, "Célia", "Manicure"]]
];

const minutes = t => +t.slice(0, 2) * 60 + +t.slice(3), clock = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const price = cents => (cents / 100).toFixed(2).replace('.', ',') + ' €';
const FROM = minutes(SALON.open[0][0]), TO = minutes(SALON.open.at(-1)[1]);

function nextDays(today) { // os próximos três dias em que o salão de exemplo abre
 const found = [], d = new Date(today);
 while (found.length < 3) { d.setDate(d.getDate() + 1); if (!SALON.closed.includes(d.getDay())) found.push(new Date(d)); }
 return found;
}
const dayName = d => { const s = d.toLocaleDateString('pt-PT', {weekday: 'long', day: 'numeric', month: 'long'}); return s[0].toUpperCase() + s.slice(1); };

// Horas livres de 30 em 30 minutos: dentro do horário, com um profissional que faz o serviço e não está ocupado.
function freeTimes(day, skill, length, taken = DAYS[day]) {
 const times = [];
 for (let at = FROM; at < TO; at += 30) {
  if (!SALON.open.some(([a, b]) => at >= minutes(a) && at + length <= minutes(b))) continue;
  const staff = SALON.staff.findIndex((p, i) => p.skills.includes(skill) && taken.every(([who, start, long]) => who !== i || at + length <= minutes(start) || at >= minutes(start) + long));
  if (staff >= 0) times.push({at, staff});
 }
 return times;
}

if (typeof document !== 'undefined') {
 const $ = id => document.getElementById(id), days = nextDays(new Date());
 let day = 0, wish = null, booked = null, moving = false;
 const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
 const fill = (key, values = {}) => T[key].replace(/\{(\w+)\}/g, (_, k) => values[k]);
 const facts = b => ({salon: SALON.name, hours: SALON.notice, name: b.name, day: dayName(days[b.day]), start: clock(b.at), end: clock(b.at + b.length), price: price(b.cents),
  services: label(b), lines: fill('service_staff_line', {service: label(b), staff: SALON.staff[b.staff]?.name}), pending: T[moving ? 'pending_move' : 'pending']});
 const label = b => SALON.services[b.service].name + ' (' + SALON.services[b.service].variants[b.variant][0] + ')';

 function drawSheet(enter) {
  const root = $('sheet'); root.replaceChildren();
  root.style.setProperty('--people', SALON.staff.length); root.style.setProperty('--span', TO - FROM);
  root.append(el('h3', dayName(days[day])), el('b'));
  SALON.staff.forEach(p => root.append(el('b', p.name)));
  const place = (e, at, length) => { e.style.top = `calc(${at - FROM}*var(--minute,.82px))`; if (length) e.style.height = `calc(${length}*var(--minute,.82px) - 2px)`; return e; };
  const lines = el('div', undefined, 'lines'); root.append(lines);
  for (let at = FROM; at <= TO; at += 60) lines.append(place(el('span', at < TO ? clock(at) : ''), at));
  SALON.staff.forEach((p, i) => {
   const lane = el('div', undefined, 'lane'); lane.style.gridColumn = i + 2; root.append(lane);
   SALON.open.slice(1).forEach(([from], k) => { const end = minutes(SALON.open[k][1]); lane.append(place(el('div', undefined, 'pause'), end, minutes(from) - end)); });
   DAYS[day].filter(b => b[0] === i).forEach(([, start, length, who, what]) => lane.append(place(el('div', length < 60 ? who : `${who}\n${what}`, 'busy'), minutes(start), length)));
   for (const [b, cls] of [[booked, 'mine'], [wish?.at && wish, 'maybe']])
    if (b && b.day === day && b.staff === i) lane.append(place(el('div', `${clock(b.at)} ${b.name}`, 'busy ' + cls + (enter && cls === 'mine' ? ' enter' : '')), b.at, b.length));
  });
 }

 const talk = $('talk');
 function say(text, who) { talk.append(el('p', text, 'msg' + (who ? ' me' : ''))); }
 // Cada passo mostra as suas opções; escolher uma escreve-a como mensagem do cliente e tira as restantes.
 function offer(list) {
  const box = el('div', undefined, 'options'), first = talk.querySelectorAll('.me').length === 1;
  list.forEach(([text, act]) => { const b = el('button', text); b.type = 'button'; b.onclick = () => { box.remove(); say(text, true); act(); }; box.append(b); });
  talk.append(box); show(box.querySelector('button'), !first);
  return box;
 }
 function show(control, focus) { talk.scrollTop = talk.scrollHeight; if (focus) control.focus({preventScroll: true}); }

 const start = text => { if (text) say(text); offer(Object.entries(SALON.services).map(([id, s]) => [s.name, () => variant(id)])); };
 function variant(service) {
  const s = SALON.services[service];
  say(fill(s.skill === 'nails' ? 'variant_tap' : 'variant_hair_tap', {service: s.name}));
  offer(Object.entries(s.variants).map(([id, [name, length, cents]]) => [`${name[0].toUpperCase() + name.slice(1)}, ${price(cents)}`, () => { wish = {service, variant: id, length, cents, name: ''}; askDay(); }]));
 }
 function askDay(text) { say((text ? text + '\n\n' : '') + T.day_tap); offer(days.map((d, i) => [dayName(d), () => { wish.day = day = i; drawSheet(); wish.name ? times() : askName(); }])); }
 function askName() {
  say(fill('name', {day: dayName(days[wish.day])}));
  const box = el('div', undefined, 'options'), form = el('form'), name = el('input'), send = el('button', 'Enviar', 'go');
  name.setAttribute('aria-label', 'Nome para a marcação'); name.placeholder = 'O seu nome'; name.required = true; name.maxLength = 30; name.autocomplete = 'off';
  form.append(name, send); box.append(form); talk.append(box); show(name, true);
  form.onsubmit = e => { e.preventDefault(); const text = name.value.trim(); if (!text) return; box.remove(); say(text, true); wish.name = text; times(); };
 }
 function times() {
  const found = freeTimes(wish.day, SALON.services[wish.service].skill, wish.length), other = [T.opt_other_day, () => askDay()];
  if (!found.length) { say(fill('no_slots_tap', facts(wish))); return offer([other]); }
  say(fill('offers', facts({...wish, at: 0, staff: 0})));
  offer([...found.slice(0, 8).map(f => [clock(f.at), () => { Object.assign(wish, f); drawSheet(); check(); }]), other]);
 }
 function check() {
  say(fill('held_tap', facts(wish)));
  offer([[T.opt_confirm, () => {
   const old = moving && booked; booked = wish; wish = null; moving = false; drawSheet(true);
   done((old ? fill('moved', facts(old)) + '\n\n' : '') + fill('confirmed', facts(booked)) + '\n\n' + fill('change_hint_tap', facts(booked)));
  }], [T.opt_cancel, () => {
   const kept = moving; wish = null; moving = false; if (kept) day = booked.day; drawSheet();
   kept ? done(fill('kept', facts(booked))) : start(T.released_tap + '\n\n' + T.menu_tap);
  }]]);
 }
 function done(text) {
  say(text);
  offer([[T.opt_move, () => { moving = true; wish = {...booked, at: null}; askDay(fill('move', facts(booked))); }],
   [T.opt_unbook, () => { say(fill('unbook_tap', facts(booked))); offer([[T.opt_unbook_yes, () => { const was = facts(booked); booked = null; drawSheet(); start(fill('unbooked_tap', was) + '\n\n' + T.menu_tap); }], [T.opt_keep, () => done(fill('kept', facts(booked)))]]); }]]);
 }
 drawSheet(); say('Olá, queria marcar', true); start(fill('intro', {salon: SALON.name}) + '\n\n' + T.menu_tap);
 talk.scrollTop = 0;
}
if (typeof module !== 'undefined') module.exports = {freeTimes, nextDays, DAYS, SALON};
