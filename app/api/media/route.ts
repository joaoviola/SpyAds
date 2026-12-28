import { exigir, usar } from "@/lib/usar"
import { z } from "zod"
import { umAd } from "@/lib/ads"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { renovar } from "@/lib/fontes/fichas"
import { pecas } from "@/lib/fontes/peca"
import { abrirMedia } from "@/lib/media"
export const maxDuration = 60
export const GET = rota(z.object({ id: z.string().max(40), n: z.coerce.number().int().min(0).max(20).default(0), baixar: z.string().optional() }), async (d, req, eu) => {
  if (d.baixar) { exigir(eu, "baixar"); if (!req.headers.get("range")) await usar(eu, "descargas") }
  const a = await umAd(d.id), m = a?.media[d.n]; if (!a || !m) throw new Aviso("Este ficheiro não existe.", 404)
  const faixa = req.headers.get("range"), r = await abrirMedia(m.url, faixa).catch(async (e) => { const novo = (a.rede === "meta" ? (await pecas([a.id], 1, 15_000, true).then(() => umAd(a.id)).catch(() => null))?.media : await renovar(a.id).catch(() => null))?.[d.n]; if (!novo) throw e; return abrirMedia(novo.url, faixa) }), tipo = r.headers.get("content-type")!.split(";")[0], h = new Headers({ "Content-Type": tipo, "Cache-Control": "private, max-age=600", "Accept-Ranges": "bytes" })
  for (const k of ["content-length", "content-range"]) { const v = r.headers.get(k); if (v) h.set(k, v) }
  if (d.baixar) h.set("Content-Disposition", `attachment; filename="${a.id.replace(":", "-")}-${d.n + 1}.${({ "video/mp4": "mp4", "image/png": "png", "image/webp": "webp", "image/gif": "gif" } as Record<string, string>)[tipo] ?? "jpg"}"`)
  return new Response(r.body, { status: r.status, headers: h })
})
