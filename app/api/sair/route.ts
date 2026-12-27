import { z } from "zod"
import { rota } from "@/lib/api"
import { fecharSessao } from "@/lib/sessao"
export const POST = rota(z.object({}), async () => { await fecharSessao() })
