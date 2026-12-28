import { z } from "zod"
import { rota } from "@/lib/api"
import { acharPaginas } from "@/lib/pagina-fb"
import { travar } from "@/lib/sessao"
export const maxDuration = 60
export const POST = rota(z.object({ t: z.string().trim().min(2, "Escreva o nome da página.").max(120) }), async (d, _r, eu) => { await travar(`perfil:${eu.id}`, 40, 60); return acharPaginas(d.t) }, { pode: "pesquisar" })
