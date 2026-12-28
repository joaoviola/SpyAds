import { z } from "zod"
import { rota } from "@/lib/api"
import { guardada, raioX } from "@/lib/links"
import { travar } from "@/lib/sessao"
export const maxDuration = 60
export const POST = rota(z.object({ url: z.string().url("Ligação inválida.").max(1500), loja: z.boolean().default(false), novo: z.boolean().default(false) }), async (d, _req, eu) => {
  if (d.loja) { await travar(`raiox:${eu.id}`, 60, 60); return raioX(d.url) }
  await travar(`inspecionar:${eu.id}`, 200, 60); return guardada(d.url, d.novo)
}, { pode: "funil" })
