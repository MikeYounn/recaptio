// Escreva o seu número e o seu e-mail entre as aspas e guarde. Ficam públicos quando o site for publicado.
// Exemplo: whatsapp: "+351 900 000 000"
const CONTACTO = {
 whatsapp: "+351915864119",
 email: "recaptiocontact@proton.me",
 // O seu nome, para a página de privacidade: aparece como responsável pelo site.
 responsavel: "Mike Marques"
};

// Daqui para baixo não é preciso mudar nada.
(() => {
 const digits = CONTACTO.whatsapp.replace(/\D/g, '').replace(/^00/, ''), mail = CONTACTO.email.trim();
 const number = digits.length === 9 ? '351' + digits : digits; // um número português sem indicativo
 const show = (id, text, link) => { const a = document.createElement('a'); a.href = link; a.textContent = text; document.getElementById(id)?.replaceChildren(a); };
 if (/^\d{10,15}$/.test(number)) show('whatsapp', 'WhatsApp: ' + CONTACTO.whatsapp.trim(), 'https://wa.me/' + number);
 if (/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(mail)) show('email', 'E-mail: ' + mail, 'mailto:' + mail);
 const who = document.getElementById('responsavel'), name = (CONTACTO.responsavel || '').trim();
 if (who && name) who.textContent = name;
})();
