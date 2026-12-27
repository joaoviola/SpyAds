import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { abrir, cifrarSenha, fechar, novoTotp, senhaCerta, totpCerto } from "@/lib/cofre"
import { gravar, ler, q } from "@/lib/db"
import { abrirSessao, travar } from "@/lib/sessao"
export const POST = rota(z.object({ acao: z.enum(["senha", "novo", "ligar", "desligar", "fechar"]), senha: z.string().max(200).default(""), nova: z.string().max(200).default(""), codigo: z.string().max(10).default("") }), async (d, req, eu) => {
  const u = (await q("select senha from contas where id = $1", [eu.id]))[0], k0 = `totp_novo:${eu.id}`
  if (d.acao !== "ligar") { await travar(`confirmar:${eu.id}`, 10, 15); if (!(await senhaCerta(d.senha, u.senha))) throw new Aviso("A palavra-passe atual está errada.", 401) }
  if (d.acao === "senha") { if (d.nova.length < 12) throw new Aviso("A nova palavra-passe precisa de 12 caracteres ou mais."); await q("update contas set senha = $2 where id = $1", [eu.id, await cifrarSenha(d.nova)]); await q("delete from aparelhos where conta = $1", [eu.id]) }
  if (d.acao === "novo") { const k = novoTotp(); await gravar(k0, fechar(k, "totp")); return { chave: k } }
  if (d.acao === "ligar") { await travar(`ligar-totp:${eu.id}`, 10, 15); const k = await ler<string>(k0, ""); if (!k || !totpCerto(abrir(k, "totp"), d.codigo.replace(/\D/g, ""))) throw new Aviso("Código errado. Confirme a hora do telemóvel e tente de novo."); await q("update contas set totp = $2 where id = $1", [eu.id, k]); await q("delete from definicoes where nome = $1", [k0]) }
  if (d.acao === "desligar") await q("update contas set totp = null where id = $1", [eu.id])
  // Qualquer mudança destas fecha as outras sessões.
  await q("delete from sessoes where conta = $1", [eu.id]); await abrirSessao(req, eu)
})
