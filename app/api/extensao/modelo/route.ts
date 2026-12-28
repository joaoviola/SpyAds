import { exigir, usar } from "@/lib/usar"
import { NextResponse } from "next/server"
import { z } from "zod"
import { corpo, erro } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { daExtensao } from "@/lib/extensao"
import { criarModelo } from "@/lib/modelos"
import { quem } from "@/lib/quem"
import { travar } from "@/lib/sessao"
export const maxDuration = 120
const p = z.object({ class: z.string().max(5000).default(""), style: z.string().max(20_000).default(""), id: z.string().max(200).default("") })
const forma = z.object({ titulo: z.string().max(300), url: z.string().regex(/^https?:\/\//).max(3000), lang: z.string().max(20), html: z.string().max(4_000_000), raiz: p, corpo: p, folhas: z.array(z.object({ css: z.string().optional(), href: z.string().max(3000).optional(), media: z.string().max(300).optional() })).max(80), nome: z.string().max(120).default("") })
/** A página que a pessoa tem aberta, lida pela extensão. É limpa como qualquer outra: não se confia no que chega. */
export async function POST(req: Request) {
  try { const eu = await daExtensao(req); exigir(eu, "modelar"); await travar(`capturar:${eu.id}`, 30, 60); await usar(eu, "paginas"); let j: unknown; try { j = JSON.parse((await corpo(req, 4_300_000)).toString("utf8")) } catch (e) { if (e instanceof Aviso) throw new Aviso("Esta página é grande demais para mandar pela extensão. Use Modelar pela ligação, no site.", 413); throw new Aviso("Pedido mal formado.") }
    const v = forma.safeParse(j); if (!v.success) throw new Aviso("A extensão mandou dados que não percebi. Atualize-a."); return NextResponse.json(await quem.run(eu, () => criarModelo(eu.id, v.data, { nome: v.data.nome }))) } catch (e) { return erro(e) }
}
