import { z } from "zod"
import { procurar } from "@/lib/ads"
import { nivel } from "@/lib/classes"
import { usar } from "@/lib/usar"
import { rota } from "@/lib/api"
import { filtroLista } from "@/lib/filtro"
/** Um campo que comece por = + - @ seria uma fórmula no Excel. */
const c = (x: unknown) => { const s = String(x ?? "").replace(/\r?\n/g, " "); return `"${(/^[=+\-@\t]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"` }
export const GET = rota(z.record(z.string(), z.string().max(300)), async (d, _req, eu) => {
  await usar(eu, "descargas")
  const { ads } = await procurar({ ...(await filtroLista(d)), pagina: 1, por: 2000 }, eu.id)
  const l = [["Classificação", "Rede", "Anunciante", "Anúncios da página", "Categoria", "Dias no ar", "Início", "Fim", "Ativo", "Versões", "Alcance", "Países", "Site", "Ligação", "Título", "Texto", "Biblioteca"], ...ads.map((a) => [nivel(a.pontos).nome, a.plataformas.join(" "), a.anunciante, a.total, a.categoria, a.dias, a.inicio, a.fim, a.ativo ? "sim" : "não", a.versoes, a.alcance ?? "Não disponibilizado pela fonte", a.paises.join(" "), a.dominio, a.link, a.titulo, a.texto, a.biblioteca])]
  return new Response("\ufeff" + l.map((x) => x.map(c).join(";")).join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="anuncios.csv"', "Cache-Control": "no-store" } })
}, { pode: "baixar" })
