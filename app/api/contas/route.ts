import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { acaso, resumo } from "@/lib/cofre"
import { q } from "@/lib/db"
async function convite(id: string) { const t = acaso(24); await q("delete from convites where conta = $1", [id]); await q("insert into convites values ($1, $2, now() + interval '3 days')", [resumo(t), id]); return { caminho: `/convite/${t}` } }
/** Não há registo aberto: só o dono abre contas. */
export const POST = rota(z.object({ acao: z.enum(["criar", "convite", "suspender", "ativar", "apagar"]), id: z.string().max(40).default(""), nome: z.string().trim().max(60).default(""), email: z.string().trim().toLowerCase().max(200).default("") }), async (d) => {
  if (d.acao === "criar") {
    if (d.nome.length < 2 || !z.string().email().safeParse(d.email).success) throw new Aviso("Escreva o nome e um e-mail válido.")
    const id = acaso(9), r = await q("insert into contas (id, nome, email) values ($1, $2, $3) on conflict do nothing returning id", [id, d.nome, d.email]); if (!r.length) throw new Aviso("Já existe uma conta com esse e-mail."); return convite(id)
  }
  const c = (await q("select id from contas where id = $1 and papel = 'membro'", [d.id]))[0]; if (!c) throw new Aviso("Essa conta não existe.", 404)
  if (d.acao === "convite") return convite(c.id)
  if (d.acao === "apagar") { await q("delete from contas where id = $1", [c.id]); return }
  await q("update contas set ativa = $2 where id = $1", [c.id, d.acao === "ativar"])
  // Suspender fecha tudo no mesmo instante: site e extensão.
  if (d.acao === "suspender") { await q("delete from sessoes where conta = $1", [c.id]); await q("delete from aparelhos where conta = $1", [c.id]); await q("delete from convites where conta = $1", [c.id]) }
}, { dono: true })
