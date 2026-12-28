import { z } from "zod"
import { rota } from "@/lib/api"
import { q } from "@/lib/db"
import { pecas } from "@/lib/fontes/peca"
import { travar } from "@/lib/sessao"
export const maxDuration = 60
/** Traz o criativo verdadeiro dos anúncios que a pessoa tem à frente. */
export const POST = rota(z.object({ ids: z.array(z.string().regex(/^meta:\d{5,25}$/)).min(1).max(8) }), async (d, _r, eu) => { await travar(`pecas:${eu.id}`, 400, 60); const r = await pecas(d.ids, 8, 40_000); return { feitas: r.feitas, falhas: r.falhas, ...(eu.papel === "dono" && r.porque ? { porque: r.porque } : {}), tem: (await q("select id from ads where id = any($1) and jsonb_array_length(media) > 0", [d.ids])).map((x) => x.id) } })
