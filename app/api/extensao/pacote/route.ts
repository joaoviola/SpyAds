import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { NUVEM } from "@/lib/casa"
import { lerMarca } from "@/lib/marca"
import { pacote } from "@/lib/pacote"
export const GET = rota(z.object({ para: z.enum(["computador", "loja"]).default("computador") }), async (d, req) => {
  const h = req.headers.get("host") ?? "", local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(h); if (!/^[a-z0-9.-]+(:\d+)?$/i.test(h)) throw new Aviso("Endereço estranho.")
  if (d.para === "loja" && local) throw new Aviso("Publique primeiro o site: a versão da loja tem de sair ligada ao endereço final.", 409)
  const m = await lerMarca(), b = await pacote(m, `${local && !NUVEM ? "http" : "https"}://${h}`, d.para === "loja"), n = m.nome.normalize("NFD").replace(/[^A-Za-z0-9]+/g, "-").toLowerCase() || "extensao"
  return new Response(new Uint8Array(b), { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${n}-extensao${d.para === "loja" ? "-loja" : ""}.zip"`, "Cache-Control": "no-store" } })
}, { pode: "extensao" })
