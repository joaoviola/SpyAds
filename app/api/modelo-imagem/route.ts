import { exigir, usar } from "@/lib/usar"
import { NextResponse } from "next/server"
import { corpo, erro, mesmaCasa } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { imagemParaHtml } from "@/lib/imagem-html"
import { criarModelo } from "@/lib/modelos"
import { quem } from "@/lib/quem"
import { quemE, travar } from "@/lib/sessao"
export const maxDuration = 300
export async function POST(req: Request) {
  try {
    if (!mesmaCasa(req)) throw new Aviso("Pedido recusado.", 403); const eu = await quemE(req); if (!eu) throw new Aviso("A sessão terminou. Entre outra vez.", 401); exigir(eu, "modelar")
    return await quem.run(eu, async () => { await travar(`imagem-html:${eu.id}`, 15, 60); await usar(eu, "paginas"); const b = await corpo(req, 4_000_000), p = await imagemParaHtml(b), v = { class: "", style: "", id: "" }; return NextResponse.json(await criarModelo(eu.id, { titulo: "", url: "", lang: "pt", html: p.html, raiz: v, corpo: v, folhas: [{ css: p.css }] }, { nome: (new URL(req.url).searchParams.get("nome") ?? "").slice(0, 120) || "Página a partir de imagem" })) })
  } catch (e) { return erro(e) }
}
