import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { cifrarSenha, resumo } from "@/lib/cofre"
import { q } from "@/lib/db"
import { abrirSessao, travar } from "@/lib/sessao"
export const POST = rota(z.object({ chave: z.string().max(60), senha: z.string().min(12, "Use pelo menos 12 caracteres.").max(200) }), async (d, req) => {
  await travar("convites", 60, 15); const senha = await cifrarSenha(d.senha)
  const v = (await q("delete from convites where chave = $1 and expira > now() returning conta", [resumo(d.chave)]))[0]; if (!v) throw new Aviso("Este convite já foi usado ou acabou. Peça outro ao dono.", 404)
  const c = (await q("update contas set senha = $2, totp = null where id = $1 and ativa and eliminada is null returning id, papel", [v.conta, senha]))[0]; if (!c) throw new Aviso("Esta conta está suspensa.", 403)
  await q("delete from sessoes where conta = $1", [c.id]); await q("delete from aparelhos where conta = $1", [c.id]); await abrirSessao(req, c)
}, { publica: true })
