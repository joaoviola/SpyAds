import { NextResponse } from "next/server"
import { corpo, erro, mesmaCasa } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { q } from "@/lib/db"
import { forma, tratar } from "@/lib/imagem"
import { quemE, travar } from "@/lib/sessao"
/** A capa de um vídeo que chegou sem ela, tirada do próprio vídeo no navegador. Nunca troca uma capa que já exista. */
export async function POST(req: Request) {
  try {
    if (!mesmaCasa(req)) throw new Aviso("Pedido recusado.", 403); const eu = await quemE(req); if (!eu) throw new Aviso("A sessão terminou. Entre outra vez.", 401)
    await travar(`capa:${eu.id}`, 600, 60)
    const id = (new URL(req.url).searchParams.get("id") ?? "").slice(0, 40); if (!(await q("select 1 from ads where id = $1 and thumb is null and formato = 'video'", [id])).length) return NextResponse.json({ ok: true })
    const t = await tratar(await corpo(req, 1_000_000)); await q("update ads set thumb = $2, hash = $3::bigint, tentou = true, tela = $4 where id = $1 and thumb is null", [id, t.thumb, t.hash, await forma(t.thumb)]); return NextResponse.json({ ok: true })
  } catch (e) { return erro(e) }
}
