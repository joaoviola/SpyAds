import { NUVEM, endereco } from "@/lib/casa"
import { NextResponse } from "next/server"
import { z } from "zod"
import { corpo, erro } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { acaso, resumo } from "@/lib/cofre"
import { q } from "@/lib/db"
import { travar } from "@/lib/sessao"
const forma = z.union([z.object({ segredo: z.string().regex(/^[\w-]{43}$/), nome: z.string().max(60) }), z.object({ id: z.string().max(40), segredo: z.string().regex(/^[\w-]{43}$/) })])
/** A extensão nunca vê a palavra-passe: pede para entrar, a pessoa confirma no site com a sessão dela, e a extensão levanta o seu código uma só vez. */
export async function POST(req: Request) {
  try {
    const quem = NUVEM ? endereco(req.headers) || "?" : "local", v = forma.safeParse(JSON.parse((await corpo(req, 2000)).toString("utf8") || "{}")); if (!v.success) throw new Aviso("Pedido mal formado."); const d = v.data
    if (!("id" in d)) { await travar(`pedido:${resumo(quem)}`, 20, 15); const id = acaso(12), codigo = String(100000 + (parseInt(resumo(id).slice(0, 8), 16) % 900000)); await q("insert into pedidos (id, segredo, codigo, nome, expira) values ($1, $2, $3, $4, now() + interval '10 minutes')", [id, resumo(d.segredo), codigo, d.nome.replace(/[<>]/g, "") || "Navegador"]); return NextResponse.json({ id, codigo }) }
    await travar(`troca:${resumo(quem)}`, 900, 15)
    const p = (await q("delete from pedidos where id = $1 and segredo = $2 and conta is not null and expira > now() returning conta, nome", [d.id, resumo(d.segredo)]))[0]
    if (!p) { const ha = (await q("select 1 from pedidos where id = $1 and segredo = $2 and expira > now()", [d.id, resumo(d.segredo)])).length; if (!ha) throw new Aviso("O pedido acabou ou foi recusado. Tente entrar outra vez.", 404); return NextResponse.json({ espera: true }) }
    const c = (await q("select nome from contas where id = $1 and ativa", [p.conta]))[0]; if (!c) throw new Aviso("Esta conta está suspensa.", 403)
    const t = `fj_${acaso(32)}`; await q("insert into aparelhos (id, conta, chave, nome) values ($1, $2, $3, $4)", [acaso(9), p.conta, resumo(t), p.nome]); return NextResponse.json({ codigo: t, nome: c.nome })
  } catch (e) { return erro(e instanceof SyntaxError ? new Aviso("Pedido mal formado.") : e) }
}
