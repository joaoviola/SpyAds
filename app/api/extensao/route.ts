import { NextResponse } from "next/server"
import { z } from "zod"
import { corpo, erro } from "@/lib/api"
import { aplicarTopo, juntar } from "@/lib/ads"
import { Aviso } from "@/lib/aviso"
import { q } from "@/lib/db"
import { forma as medida, tratar } from "@/lib/imagem"
import { daExtensao } from "@/lib/extensao"
import { lerMarca } from "@/lib/marca"
import { travar } from "@/lib/sessao"
export const maxDuration = 60
const s = (n: number) => z.string().max(n).nullish().transform((x) => x ?? ""), n = z.number().nullish()
const forma = z.object({ guardar: z.boolean().default(false), ads: z.array(z.object({ id: z.string().regex(/^\d{5,25}$/), rede: z.enum(["meta", "tiktok"]), anunciante_id: s(60), anunciante: s(200), perfil: s(1000), texto: s(8000), titulo: s(600), cta: s(80), link: s(3000), legenda: s(400), plataformas: z.array(z.string().max(24)).max(10).default([]), paises: z.array(z.string().max(3)).max(60).default([]), inicio: z.string().max(30).nullish(), fim: z.string().max(30).nullish(), ativo: z.boolean(), alcance: n, versoes: z.number().optional(), formato: s(20), total: n, links: z.array(z.string().max(3000)).max(30).default([]), media: z.array(z.object({ tipo: z.enum(["imagem", "video"]), url: z.string().max(3000), capa: z.string().max(3000).optional() })).max(15).default([]), thumb: z.string().max(400_000).nullish(), top: z.object({ ctr: z.number().min(0).max(1).nullable(), gostos: z.number().min(0).max(1e10).nullable(), orcamento: z.string().max(20), objetivo: z.string().max(60), setor: z.string().max(80) }).optional() })).max(60) })
export async function POST(req: Request) {
  try {
    const eu = await daExtensao(req); await travar(`ext:${eu.aparelho}`, 600, 10)
    let j: unknown; try { j = JSON.parse((await corpo(req, 4_000_000)).toString("utf8")) } catch (e) { if (e instanceof Aviso) throw e; throw new Aviso("Pedido mal formado.") }
    const v = forma.safeParse(j); if (!v.success) throw new Aviso("A extensão mandou dados que não percebi. Atualize-a.")
    const lista = v.data.ads.map((a) => ({ ...a, origem: "extensao" })), ids = await juntar(lista); await aplicarTopo(lista)
    for (const a of v.data.ads) if (a.thumb) try { const t = await tratar(Buffer.from(a.thumb, "base64")); await q("update ads set capa_pagina = false, thumb = $2, hash = $3::bigint, tela = $4 where id = $1", [`${a.rede}:${a.id}`, t.thumb, t.hash, await medida(t.thumb)]) } catch { /* imagem estragada: o anúncio fica sem capa */ }
    if (v.data.guardar) await q("insert into guardados (conta, ad) select $1, x from unnest($2::text[]) x on conflict do nothing", [eu.id, ids])
    return NextResponse.json({ ok: true, guardados: ids.length })
  } catch (e) { return erro(e) }
}
export async function GET(req: Request) { try { const eu = await daExtensao(req); const m = await lerMarca(); return NextResponse.json({ ok: true, nome: eu.nome, marca: m.nome, cor: m.cor }) } catch (e) { return erro(e) } }
export async function DELETE(req: Request) { try { const eu = await daExtensao(req); await q("delete from aparelhos where id = $1", [eu.aparelho]); return NextResponse.json({ ok: true }) } catch (e) { return erro(e) } }
