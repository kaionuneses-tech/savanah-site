// Borda do topo ao rolar
const topo = document.querySelector('.topo');
const marcaTopo = () => topo.classList.toggle('rolou', scrollY > 8);
addEventListener('scroll', marcaTopo, { passive: true });
marcaTopo();

// Menu mobile
const menuBtn = document.querySelector('.menu-btn');
const nav = document.getElementById('nav');
menuBtn.addEventListener('click', () => {
  const aberto = nav.classList.toggle('aberto');
  menuBtn.setAttribute('aria-expanded', aberto);
});
// Esc fecha o menu e devolve o foco ao botão
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('aberto')) {
    nav.classList.remove('aberto');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.focus();
  }
});
nav.addEventListener('click', e => {
  if (e.target.closest('a')) { nav.classList.remove('aberto'); menuBtn.setAttribute('aria-expanded', 'false'); }
});

// Filtro de empreendimentos
const botoes = document.querySelectorAll('.filtros button');
const emps = document.querySelectorAll('.emp');
const vazio = document.querySelector('.vazio');
function filtrar(fase) {
  botoes.forEach(b => b.setAttribute('aria-pressed', b.dataset.filtro === fase));
  let visiveis = 0;
  emps.forEach(el => {
    const mostra = fase === 'todos' || el.dataset.fase === fase;
    el.hidden = !mostra;
    if (mostra) visiveis++;
  });
  vazio.hidden = visiveis > 0;
}
document.querySelectorAll('[data-filtro]').forEach(b => b.addEventListener('click', () => filtrar(b.dataset.filtro)));

// "Quero saber mais" já escolhe o empreendimento no formulário
const interesse = document.getElementById('interesse');
document.querySelectorAll('[data-interesse]').forEach(a =>
  a.addEventListener('click', () => { interesse.value = a.dataset.interesse; })
);

// Formulário: valida e envia para financeiro@ pelo servidor do site (functions/api/contato.js)
const form = document.getElementById('form');
const status = form.querySelector('.form__status');
form.addEventListener('submit', async e => {
  e.preventDefault();
  // Nome obrigatório; basta um contato (telefone ou e-mail), e o e-mail, se preenchido, precisa ser válido
  const nome = form.nome, tel = form.tel, email = form.email;
  const semContato = !tel.value.trim() && !email.value.trim();
  const erros = [
    [nome, !nome.value.trim()],
    [tel, semContato],
    [email, semContato || !email.checkValidity()],
  ];
  erros.forEach(([campo, ruim]) => campo.setAttribute('aria-invalid', ruim));
  const primeiro = erros.find(([, ruim]) => ruim);
  if (primeiro) {
    status.className = 'form__status erro';
    status.textContent = !nome.value.trim() ? 'Preencha seu nome para enviarmos sua mensagem.'
      : semContato ? 'Informe um telefone ou um e-mail para retornarmos o contato.'
      : 'Confira o e-mail: ele parece incompleto.';
    primeiro[0].focus();
    return;
  }
  const d = new FormData(form);
  if (d.get('botcheck')) return; // campo escondido: só robôs preenchem
  const botao = form.querySelector('button[type=submit]');
  botao.disabled = true;
  status.className = 'form__status';
  status.textContent = 'Enviando…';
  try {
    const r = await fetch('/api/contato', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(d)),
    });
    if (!r.ok) throw new Error();
    form.reset();
    status.className = 'form__status ok';
    status.textContent = 'Mensagem enviada! Vamos retornar o contato em breve.';
  } catch {
    status.className = 'form__status erro';
    status.innerHTML = 'Não conseguimos enviar agora. Fale com a gente pelo <a href="https://wa.me/5527998117796">WhatsApp</a> ou pelo e-mail <a href="mailto:financeiro@savanahempreendimentos.com.br">financeiro@savanahempreendimentos.com.br</a>.';
  } finally {
    botao.disabled = false;
  }
});
