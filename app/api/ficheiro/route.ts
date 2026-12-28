import { exigir } from "@/lib/usar"
import { NextResponse } from "next/server"
import { corpo, erro, mesmaCasa } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { q } from "@/lib/db"
import { guardarImagem, lerModelo } from "@/lib/modelos"
import { quemE } from "@/lib/sessao"
export async function GET(req: Request) {
  try { const eu = await quemE(req); if (!eu) return new Response(null, { status: 401 }); const id = new URL(req.url).searchParams.get("id") ?? "", f = (await q("select f.tipo, f.dados from ficheiros f join modelos m on m.id = f.modelo where f.id = $1 and m.conta = $2", [id.slice(0, 20), eu.id]))[0]; if (!f) return new Response(null, { status: 404 }); return new Response(new Uint8Array(f.dados), { headers: { "Content-Type": f.tipo, "Cache-Control": "private, max-age=604800, immutable", "Content-Security-Policy": "default-src 'none'; sandbox" } }) } catch (e) { return erro(e) }
}
export async function POST(req: Request) {
  try { if (!mesmaCasa(req)) throw new Aviso("Pedido recusado.", 403); const eu = await quemE(req); if (!eu) throw new Aviso("A sessão terminou. Entre outra vez.", 401); exigir(eu, "modelar"); const m = await lerModelo((new URL(req.url).searchParams.get("modelo") ?? "").slice(0, 40), eu.id); if (!m) throw new Aviso("Esta página não existe na sua conta.", 404)
    if ((await q("select count(*)::int as n from ficheiros where modelo = $1", [m.id]))[0].n >= 300) throw new Aviso("Esta página já tem 300 imagens."); const u = await guardarImagem(m.id, await corpo(req, 4_000_000), false); if (!u) throw new Aviso("Não consegui ler esta imagem. Use JPG, PNG ou WebP."); return NextResponse.json({ url: u })
  } catch (e) { return erro(e) }
}
