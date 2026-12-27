import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { q } from "@/lib/db"
export const GET = rota(z.object({ id: z.string().max(40) }), async (d) => { const r = (await q("select thumb from ads where id = $1", [d.id]))[0]; if (!r?.thumb) throw new Aviso("Sem imagem.", 404); return new Response(new Uint8Array(r.thumb), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=86400" } }) })
