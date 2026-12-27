import { z } from "zod"
import { rota } from "@/lib/api"
import { acaso } from "@/lib/cofre"
import { q } from "@/lib/db"
export const POST = rota(z.object({ acao: z.enum(["criar", "apagar"]), nome: z.string().trim().max(60).default(""), id: z.string().max(40).default("") }), async (d, _req, eu) => {
  if (d.acao === "apagar") { await q("delete from pastas where id = $1 and conta = $2", [d.id, eu.id]); return }
  const id = acaso(9); await q("insert into pastas (id, conta, nome) values ($1, $3, $2)", [id, d.nome || "Sem nome", eu.id]); return { id }
})
