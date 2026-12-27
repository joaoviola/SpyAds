import { z } from "zod"
import { umAd } from "@/lib/ads"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { abrirMedia } from "@/lib/media"
export const maxDuration = 60
export const GET = rota(z.object({ id: z.string().max(40), n: z.coerce.number().int().min(0).max(20).default(0), baixar: z.string().optional() }), async (d, req) => {
  const a = await umAd(d.id), m = a?.media[d.n]; if (!a || !m) throw new Aviso("Este ficheiro não existe.", 404)
  const r = await abrirMedia(m.url, req.headers.get("range")), tipo = r.headers.get("content-type")!.split(";")[0], h = new Headers({ "Content-Type": tipo, "Cache-Control": "private, max-age=600", "Accept-Ranges": "bytes" })
  for (const k of ["content-length", "content-range"]) { const v = r.headers.get(k); if (v) h.set(k, v) }
  if (d.baixar) h.set("Content-Disposition", `attachment; filename="${a.id.replace(":", "-")}-${d.n + 1}.${({ "video/mp4": "mp4", "image/png": "png", "image/webp": "webp", "image/gif": "gif" } as Record<string, string>)[tipo] ?? "jpg"}"`)
  return new Response(r.body, { status: r.status, headers: h })
})
