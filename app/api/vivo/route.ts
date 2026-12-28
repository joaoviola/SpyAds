import { after } from "next/server"
import { z } from "zod"
import { rota } from "@/lib/api"
import { aoVivo, uma } from "@/lib/fontes"
import { fichas } from "@/lib/fontes/fichas"
import { procurar } from "@/lib/ads"
import { filtroLista } from "@/lib/filtro"
import { usar } from "@/lib/usar"
import { travar } from "@/lib/sessao"
import { miniaturas } from "@/lib/imagem"
import { mapear } from "@/lib/mapear"
export const maxDuration = 60
const s = z.string().max(120).default("")
export const POST = rota(z.object({ q: s, dominio: s, plataforma: s, rede: z.enum(["", "tudo", "meta", "facebook", "instagram", "audience_network", "threads", "marketplace", "tiktok"]).default(""), regiao: s, pais: z.string().regex(/^([A-Z]{2})?$/).default(""), estado: s, formato: s, ordem: s, link: z.string().max(400).default(""), pagina: z.string().regex(/^\d{4,25}$/).optional(), mais: z.boolean().default(false), maxDias: z.coerce.number().int().min(0).max(3650).optional() }), async (d, _req, eu) => {
  await travar(`vivo:${eu.id}`, 90, 60); await usar(eu, "pesquisas")
  const venda = !!(d.plataforma || d.dominio), r = d.pagina ? await uma("meta", { pagina_id: d.pagina, estado: d.estado || "ativos", paginas: 8, prazo: 35_000 }, true).then((x) => ({ ...x, avisos: x.aviso ? [x.aviso] : [] })) : await aoVivo(d), tt = r.ids.filter((x) => x.startsWith("tiktok:"))
  if (tt.length) await fichas(tt, venda || d.pais ? 50 : 12, venda || d.pais ? 14_000 : 8_000).catch(() => 0)
  // Com um site ou uma casa de pagamento escolhida, seguem-se já os funis: é a única maneira de saber quem lá chega.
  if (venda) await Promise.race([mapear(12, r.ids).catch(() => 0), new Promise((x) => setTimeout(x, 18_000))])
  after(async () => { if (tt.length) { await fichas(tt, 60, 20_000).catch(() => 0); await fichas(null, 12, 8_000).catch(() => 0) } await miniaturas(r.ids); await mapear(venda ? 24 : 9, r.ids).catch(() => 0) })
  // Conta só os que são mesmo do que se pediu.
  const f = await filtroLista({ pais: d.pais, plataforma: d.plataforma, dominio: d.dominio, estado: "todos" }), quantos = r.ids.length ? (await procurar({ ...f, ids: r.ids, unicos: false, por: 1 }, eu.id)).total : 0
  return { quantos, trazidos: r.ids.length, novos: r.novos, total: r.total, avisos: r.avisos, estado: r.estado, cache: r.cache, ha_mais: !!r.seguinte }
}, { pode: "pesquisar" })
