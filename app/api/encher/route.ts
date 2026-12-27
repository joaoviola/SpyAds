import { after } from "next/server"
import { miniaturas } from "@/lib/imagem"
import { z } from "zod"
import { rondaTikTok } from "@/lib/agenda"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { q } from "@/lib/db"
import { fichas } from "@/lib/fontes/fichas"
import { travar } from "@/lib/sessao"
export const maxDuration = 60
/** Só o dono: gasta o limite diário do TikTok, que é de todos. Enche a biblioteca aos poucos, a partir das fontes grátis, para a pessoa ver o número a subir. */
export const POST = rota(z.object({}), async () => {
  await travar("encher", 12, 60); const r = await rondaTikTok(3); if (!r.feitas && r.erro) throw new Aviso(r.erro, 502)
  await fichas(r.ids, 60, 25_000).catch(() => 0); after(() => miniaturas(r.ids).catch(() => {})); return { total: (await q("select count(*)::int as n from ads"))[0].n }
}, { dono: true })
