import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { segredo } from "@/lib/cofre"
import { travar } from "@/lib/sessao"
export const POST = rota(z.object({}), async () => { const u = await segredo("deploy"); if (!u) throw new Aviso("Junte primeiro o Deploy Hook da Vercel, em Ligações."); await travar("publicar", 5, 60); const r = await fetch(u, { method: "POST", signal: AbortSignal.timeout(20_000) }).catch(() => null); if (!r?.ok) throw new Aviso("A Vercel recusou o pedido. Confirme o Deploy Hook.", 502); return { mensagem: "A Vercel está a publicar. Demora um ou dois minutos." } }, { dono: true })
