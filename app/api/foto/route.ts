import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { q } from "@/lib/db"
/** A fotografia de perfil da página que anuncia. */
export const GET = rota(z.object({ id: z.string().regex(/^(meta|tiktok):[^\s]{1,60}$/) }), async (d) => { const [r, ...i] = d.id.split(":"), x = (await q("select foto from anunciantes where rede = $1 and id = $2", [r, i.join(":")]))[0]; if (!x?.foto) throw new Aviso("Sem fotografia.", 404); return new Response(new Uint8Array(x.foto), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=86400" } }) })
