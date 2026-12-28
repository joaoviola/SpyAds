import { after } from "next/server"
import { z } from "zod"
import { versoesDe } from "@/lib/ads"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { fichas } from "@/lib/fontes/fichas"
import { percurso } from "@/lib/links"
import { apontar } from "@/lib/mapear"
import { usar } from "@/lib/usar"
import { travar } from "@/lib/sessao"
export const maxDuration = 120
export const POST = rota(z.object({ id: z.string().max(40).default(""), url: z.string().url("Cole o endereço completo, com https://").max(1500).optional() }), async (d, _req, eu) => {
  await travar(`percurso:${eu.id}`, 120, 60); await usar(eu, "funis")
  if (d.url) return percurso([{ id: "x", link: d.url, links: [], dominio: "" }])
  if (d.id.startsWith("tiktok:")) await fichas([d.id], 1).catch(() => 0)
  const v = await versoesDe(d.id, eu.id); if (!v.length) throw new Aviso("Este anúncio já não está na biblioteca.", 404); const p = await percurso(v); after(() => apontar(v.map((x) => x.id), p.destinos).catch(() => {})); return p
}, { pode: "funil" })
