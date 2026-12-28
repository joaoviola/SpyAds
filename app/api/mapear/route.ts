import { z } from "zod"
import { rota } from "@/lib/api"
import { mapear, porMapear } from "@/lib/mapear"
import { travar } from "@/lib/sessao"
export const maxDuration = 120
/** Um punhado de cada vez, para a pessoa ver o número a descer. */
export const POST = rota(z.object({}), async (_d, _r, eu) => { await travar(`mapear:${eu.id}`, 60, 60); const feitos = await mapear(6); return { feitos, faltam: await porMapear() } }, { pode: "funil" })
