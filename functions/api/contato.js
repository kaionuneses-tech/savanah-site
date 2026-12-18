// Recebe o formulário do site e envia para a financeiro@ pelo Resend.
// A chave fica no Cloudflare (variável RESEND_API_KEY), nunca no site.
const DESTINO = 'financeiro@savanahempreendimentos.com.br';
const REMETENTE = 'Site Savanah <site@savanahempreendimentos.com.br>';
const LIMITES = { nome: 120, tel: 40, email: 160, interesse: 80, msg: 3000 };

const resposta = (ok, status = 200) =>
  new Response(JSON.stringify({ ok }), { status, headers: { 'Content-Type': 'application/json' } });

export function validar(d) {
  const campos = {};
  for (const [k, max] of Object.entries(LIMITES)) {
    const v = typeof d[k] === 'string' ? d[k].trim() : '';
    if (v.length > max) return null;
    campos[k] = v;
  }
  if (!campos.nome || (!campos.tel && !campos.email)) return null;
  if (campos.email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(campos.email)) return null;
  return campos;
}

export async function onRequestPost({ request, env }) {
  // Só aceita envios vindos do próprio site
  const origem = request.headers.get('Origin') || '';
  if (!/^https:\/\/(www\.)?savanahempreendimentos\.com\.br$|^https:\/\/[a-z0-9-]+\.savanah-site\.pages\.dev$|^https:\/\/savanah-site\.pages\.dev$/.test(origem)) {
    return resposta(false, 403);
  }
  let d;
  try { d = await request.json(); } catch { return resposta(false, 400); }
  if (d.botcheck) return resposta(true); // campo escondido: robô; finge que deu certo
  const c = validar(d);
  if (!c) return resposta(false, 400);

  const texto = `Nome: ${c.nome}\nTelefone: ${c.tel || '-'}\nE-mail: ${c.email || '-'}\nInteresse: ${c.interesse || '-'}\n\nMensagem:\n${c.msg || '-'}`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: REMETENTE,
      to: [DESTINO],
      subject: `Contato pelo site: ${c.interesse || 'Sem interesse informado'} - ${c.nome}`,
      text: texto,
      ...(c.email ? { reply_to: c.email } : {}),
    }),
  });
  return resposta(r.ok, r.ok ? 200 : 502);
}
