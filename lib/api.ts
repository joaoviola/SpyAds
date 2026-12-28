import "server-only"
import { semChaves } from "./sigilo"
import { NextResponse } from "next/server"
import type { z } from "zod"
import { Aviso } from "./aviso"
import { PERMISSOES, pode, type Permissao } from "./permissoes"
import { quem } from "./quem"
import { quemE, type Conta } from "./sessao"

export const mesmaCasa = (req: Request) => { const o = req.headers.get("origin"), s = req.headers.get("sec-fetch-site"); if (s && s !== "same-origin") return false; try { return !!o && new URL(o).host === req.headers.get("host") } catch { return false } }
export async function corpo(req: Request, max: number) {
  if (Number(req.headers.get("content-length") ?? 0) > max) throw new Aviso("Ficheiro ou pedido demasiado grande.", 413)
  const partes: Uint8Array[] = []; let n = 0
  if (req.body) for await (const p of req.body as unknown as AsyncIterable<Uint8Array>) { n += p.length; if (n > max) throw new Aviso("Ficheiro ou pedido demasiado grande.", 413); partes.push(p) }
  return Buffer.concat(partes)
}
export function erro(e: unknown) {
  if (e instanceof Aviso) return NextResponse.json({ erro: e.message }, { status: e.status })
  console.error("api", semChaves(e instanceof Error ? e.message : "erro")); return NextResponse.json({ erro: "Algo falhou do nosso lado. Tente outra vez." }, { status: 500 })
}
/** Todas as rotas privadas passam por aqui: sessão, origem do pedido, tamanho e formato. */
export function rota<S extends z.ZodType>(forma: S, faz: (d: z.infer<S>, req: Request, eu: Conta) => Promise<Response | object | void>, o: { publica?: boolean; dono?: boolean; pode?: Permissao; max?: number } = {}) {
  return async (req: Request) => {
    try {
      const muda = req.method !== "GET"
      if (muda && !mesmaCasa(req)) throw new Aviso("Pedido recusado.", 403)
      const eu = o.publica ? null : await quemE(req)
      if (!o.publica && !eu) throw new Aviso("A sessão terminou. Entre outra vez.", 401)
      if (o.dono && eu?.papel !== "dono") throw new Aviso("Só o dono do sistema pode fazer isto.", 403)
      if (o.pode && eu && !pode(eu, o.pode)) throw new Aviso(`A sua conta não tem esta função: ${PERMISSOES[o.pode][0]}. Fale com o dono.`, 403)
      let d: unknown
      if (muda) { try { d = JSON.parse((await corpo(req, o.max ?? 50_000)).toString("utf8") || "{}") } catch (e) { if (e instanceof Aviso) throw e; throw new Aviso("Pedido mal formado.") } }
      else d = Object.fromEntries(new URL(req.url).searchParams)
      const v = forma.safeParse(d); if (!v.success) throw new Aviso(v.error.issues[0]?.message ?? "Dados inválidos.")
      const r = await quem.run({ id: eu?.id ?? "", papel: eu?.papel ?? "", limites: eu?.limites }, () => faz(v.data, req, eu as Conta))
      return r instanceof Response ? r : NextResponse.json(r ?? { ok: true }, { headers: { "Cache-Control": "no-store" } })
    } catch (e) { return erro(e) }
  }
}
