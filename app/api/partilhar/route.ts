import { z } from "zod"
import { rota } from "@/lib/api"
import { acaso, resumo } from "@/lib/cofre"
import { q } from "@/lib/db"
export const POST = rota(z.object({ acao: z.enum(["criar", "apagar"]), ad: z.string().max(40).default(""), nota: z.string().trim().max(1000).default(""), dias: z.coerce.number().int().min(1).max(90).default(7), id: z.string().max(40).default("") }), async (d, _req, eu) => {
  if (d.acao === "apagar") { await q("delete from partilhas where id = $1 and conta = $2", [d.id, eu.id]); return }
  const t = acaso(24); await q("insert into partilhas (chave, id, ad, nota, expira, conta) values ($1, $2, $3, $4, now() + $5::int * interval '1 day', $6)", [resumo(t), acaso(9), d.ad, d.nota, d.dias, eu.id]); return { caminho: `/p/${t}` }
}, { pode: "partilhar" })
