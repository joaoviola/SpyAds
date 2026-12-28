import { z } from "zod"
import { rota } from "@/lib/api"
import { mapear, porMapear } from "@/lib/mapear"
import { travar } from "@/lib/sessao"
export const maxDuration = 120
/** Um punhado de cada vez, para a pessoa ver o número a descer. */
export const POST = rota(z.object({ ids: z.array(z.string().regex(/^(meta|tiktok):\d{5,25}$/)).max(8).optional() }), async (d, _r, eu) => { await travar(`mapear:${eu.id}`, 240, 60); const feitos = d.ids ? await mapear(8, d.ids) : await mapear(6); return { feitos, faltam: await porMapear() } }, { pode: "funil" })
