import { after } from "next/server"
import { z } from "zod"
import { rota } from "@/lib/api"
import { PLATAFORMAS } from "@/lib/classificar"
import { aoVivo, uma } from "@/lib/fontes"
import { fichas } from "@/lib/fontes/fichas"
import { q } from "@/lib/db"
import { travar } from "@/lib/sessao"
import { miniaturas } from "@/lib/imagem"
import { mapear } from "@/lib/mapear"
export const maxDuration = 60
const s = z.string().max(120).default("")
export const POST = rota(z.object({ q: s, dominio: s, plataforma: s, rede: z.enum(["", "facebook", "instagram", "audience_network", "threads", "marketplace", "tiktok"]).default(""), regiao: s, pais: z.string().regex(/^([A-Z]{2})?$/).default(""), estado: s, formato: s, ordem: s, link: z.string().max(400).default(""), pagina: z.string().regex(/^\d{4,25}$/).optional(), maxDias: z.coerce.number().int().min(0).max(3650).optional() }), async (d, _req, eu) => { await travar(`vivo:${eu.id}`, 90, 60); const r = d.pagina ? { ...(await uma("meta", { pagina_id: d.pagina, estado: d.estado || "ativos" })), avisos: [] as string[] } : await aoVivo({ ...d, dominio: d.dominio || (d.q || d.link ? "" : PLATAFORMAS.find((x) => x.id === d.plataforma)?.dominios[0] ?? "") }); const tt = r.ids.filter((x) => x.startsWith("tiktok:")); if (tt.length) await fichas(tt, 12).catch(() => 0); after(async () => { if (tt.length || d.rede === "tiktok") { await fichas(tt, 30, 20_000).catch(() => 0); await fichas(null, 12, 8_000).catch(() => 0) }  await miniaturas(r.ids); await mapear(6, r.ids).catch(() => 0) }); // Conta só os que são mesmo do país escolhido.
  const quantos = d.pais && r.ids.length ? (await q("select count(*)::int as n from ads where id = any($1) and $2 = any(paises)", [r.ids, d.pais]))[0].n : r.ids.length; return { quantos, total: r.total, avisos: r.avisos } })
