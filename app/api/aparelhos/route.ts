import { exigir } from "@/lib/usar"
import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { q } from "@/lib/db"
/** Aprovar um navegador (com a sessão aberta), ou desligá-lo. */
export const POST = rota(z.object({ acao: z.enum(["aprovar", "recusar", "apagar"]), id: z.string().max(40) }), async (d, _r, eu) => {
  if (d.acao === "apagar") { await q("delete from aparelhos where id = $1 and conta = $2", [d.id, eu.id]); return }
  if (d.acao === "recusar") { await q("delete from pedidos where id = $1 and conta is null", [d.id]); return }
  exigir(eu, "extensao")
  if ((await q("select count(*)::int as n from aparelhos where conta = $1", [eu.id]))[0].n >= 10) throw new Aviso("Já tem 10 navegadores ligados. Desligue um primeiro.")
  if (!(await q("update pedidos set conta = $2 where id = $1 and conta is null and expira > now() returning id", [d.id, eu.id])).length) throw new Aviso("Este pedido acabou. Carregue outra vez em Entrar, na extensão.", 404)
})
