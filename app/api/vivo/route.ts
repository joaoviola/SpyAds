import { after } from "next/server"
import { z } from "zod"
import { rota } from "@/lib/api"
import { PLATAFORMAS } from "@/lib/classificar"
import { aoVivo, uma } from "@/lib/fontes"
import { miniaturas } from "@/lib/imagem"
import { mapear } from "@/lib/mapear"
export const maxDuration = 60
const s = z.string().max(120).default("")
export const POST = rota(z.object({ q: s, dominio: s, plataforma: s, rede: z.enum(["", "facebook", "instagram", "audience_network", "threads", "marketplace", "tiktok"]).default(""), regiao: s, pais: z.string().regex(/^([A-Z]{2})?$/).default(""), estado: s, formato: s, ordem: s, link: z.string().max(400).default(""), pagina: z.string().regex(/^\d{4,25}$/).optional(), maxDias: z.coerce.number().int().min(0).max(3650).optional() }), async (d) => { const r = d.pagina ? { ...(await uma("meta", { pagina_id: d.pagina, estado: d.estado || "ativos" })), avisos: [] as string[] } : await aoVivo({ ...d, dominio: d.dominio || (d.q || d.link ? "" : PLATAFORMAS.find((x) => x.id === d.plataforma)?.dominios[0] ?? "") }); after(async () => { await miniaturas(r.ids); await mapear(6, r.ids).catch(() => 0) }); return { quantos: r.ids.length, total: r.total, avisos: r.avisos } })
