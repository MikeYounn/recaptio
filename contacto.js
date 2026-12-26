// O número, o e-mail, o nome, o NIF, a morada e os preços estão também escritos nas páginas, para quem as lê sem correr este ficheiro. test_site.py diz onde falta mudar.
// Escreva o seu número e o seu e-mail entre as aspas e guarde. Ficam públicos quando o site for publicado.
// Exemplo: whatsapp: "+351 900 000 000"
const CONTACTO = {
 whatsapp: "+351915864119",
 email: "mike@recaptio.app",
 // O seu nome, para a página de privacidade: aparece como responsável pelo site.
 responsavel: "Mike Marques",
 // A lei pede o NIF e a morada a quem vende pela internet. Aparecem só na página de privacidade. Vazios, não aparecem.
 nif: "299944875",
 morada: "Rua Cintura do Porto B 4 D, 1950-323 Lisboa"
};

// Os preços que o site mostra, em euros. Entre aspas vazias, aparece «a combinar».
const PRECOS = {
 mes: "29", // por mês, nas duas versões
 plus: "199" // uma só vez, pela configuração feita por si
};

// O endereço do servidor dos painéis, sem nada depois. Exemplo: https://painel.recaptio.app
// Com ele, quem acaba a configuração abre logo o seu painel. Vazio, os pedidos chegam por mensagem.
const PAINEL = "https://painel.recaptio.app";

// Os links de pagamento que criar na Stripe (começam por https://buy.stripe.com/). Vazios, o site não fala em pagar.
const PAGAMENTO = {
 inicial: "",
 plus: ""
};

// As formas de pagamento que o site anuncia, só depois de haver links. Apague as que a Stripe ainda não lhe tiver ligado.
const FORMAS = {
 sozinhas: "cartão ou Apple Pay", // cobram-se sozinhas todos os meses
 pedidas: "", // o cliente paga cada conta quando a recebe
 // As mesmas, para as páginas em inglês.
 sozinhasEn: "card or Apple Pay",
 pedidasEn: ""
};

// Daqui para baixo não é preciso mudar nada.
const CONTACTOS = (() => {
 const en = document.documentElement.lang === 'en', agreed = en ? 'to be agreed' : 'a combinar';
 const digits = CONTACTO.whatsapp.replace(/\D/g, '').replace(/^00/, ''), number = digits.length === 9 ? '351' + digits : digits; // um número português sem indicativo
 const good = {painel: /^https:\/\/[\w.-]+$/.test(PAINEL) ? PAINEL : '', pagar: Object.fromEntries(Object.entries(PAGAMENTO).filter(([, link]) => /^https:\/\/buy\.stripe\.com\/\w+$/.test(link))), number: /^\d{10,15}$/.test(number) ? number : '', mail: /^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(CONTACTO.email.trim()) ? CONTACTO.email.trim() : ''};
 const show = (id, text, link) => { const a = document.createElement('a'); a.href = link; a.textContent = text; document.querySelector('span#' + id)?.replaceChildren(a); }; // na página legal, #whatsapp é um título
 if (good.number) show('whatsapp', 'WhatsApp: ' + CONTACTO.whatsapp.trim(), 'https://wa.me/' + good.number);
 if (good.mail) show('email', (en ? 'Email: ' : 'E-mail: ') + good.mail, 'mailto:' + good.mail);
 const who = document.getElementById('responsavel'), rest = document.getElementById('identificacao'), name = (CONTACTO.responsavel || '').trim();
 if (who && name) who.textContent = name;
 if (rest) rest.textContent = [CONTACTO.nif && 'NIF ' + CONTACTO.nif, CONTACTO.morada].filter(Boolean).map(part => ', ' + part).join('');
 for (const p of document.querySelectorAll('[data-preco]')) p.textContent = !PRECOS[p.dataset.preco] ? agreed : en ? '€' + PRECOS[p.dataset.preco] : PRECOS[p.dataset.preco] + ' €';
 for (const p of document.querySelectorAll('[data-se]')) p.hidden = !(p.dataset.se === 'painel' ? good.painel : Object.keys(good.pagar).length); // só se diz o que está ligado
 for (const p of document.querySelectorAll('[data-formas]')) p.textContent = en ? `By ${FORMAS.sozinhasEn || 'card'}, the monthly price is charged by itself.` + (FORMAS.pedidasEn ? ` If you prefer ${FORMAS.pedidasEn}, tell us in the order: you get a bill every month.` : '')
  : `Por ${FORMAS.sozinhas || 'cartão'}, a mensalidade cobra-se sozinha.` + (FORMAS.pedidas ? ` Se preferir ${FORMAS.pedidas}, diga-nos no pedido: recebe a conta todos os meses.` : '');
 return good;
})();

// Se um ficheiro não chegar, a página ficava muda: diz-se o que fazer.
addEventListener('load', () => {
 const empty = document.querySelector('#ramo option:only-child') ? document.getElementById('aviso') : document.querySelector('details[open] .conversa:empty');
 if (empty) empty.textContent = document.documentElement.lang === 'en' ? 'This page did not finish loading. Reload it, or write to us on WhatsApp: ' + CONTACTO.whatsapp + '.' : 'Esta página não acabou de carregar. Recarregue-a, ou escreva-nos por WhatsApp: ' + CONTACTO.whatsapp + '.';
});
