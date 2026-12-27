import { connection } from "next/server"
import { resumo } from "@/lib/cofre"
import { lerMarca } from "@/lib/marca"
import { tons } from "@/lib/paletas"
export async function GET() {
  await connection(); const m = await lerMarca().catch(() => ({ nome: "Farejo", frase: "", cor: "#1d3bd1", logo: "" })), v = resumo(m.cor + m.logo).slice(0, 8), i = (n: string, s: number, purpose: string) => ({ src: `/icone/${n}.png?v=${v}`, sizes: `${s}x${s}`, type: "image/png", purpose })
  return new Response(JSON.stringify({ id: "/", name: m.nome, short_name: m.nome.slice(0, 12), description: "Biblioteca de anúncios que estão a vender no Facebook, Instagram e TikTok.", lang: "pt", start_url: "/?origem=telemovel", scope: "/", display: "standalone", orientation: "any", background_color: tons(m.cor).claro.fundo, theme_color: m.cor, categories: ["business", "productivity"], icons: [i("192", 192, "any"), i("512", 512, "any"), i("cheio-192", 192, "maskable"), i("cheio-512", 512, "maskable")],
    shortcuts: [{ name: "Explorar anúncios", url: "/explorar" }, { name: "Top da semana", url: "/top" }, { name: "Guardados", url: "/guardados" }],
    // Partilhar um link ou uma página do Facebook para esta aplicação faz logo a pesquisa.
    share_target: { action: "/receber", method: "GET", params: { title: "titulo", text: "texto", url: "link" } } }), { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=300" } })
}
