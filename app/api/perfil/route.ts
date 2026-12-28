import { z } from "zod"
import { rota } from "@/lib/api"
import { q } from "@/lib/db"
import { ligadas } from "@/lib/fontes"
import { paginasMundial, type PaginaFb } from "@/lib/fontes/mundial"
export const maxDuration = 60
const so = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "")
/** De um nome, @nome ou número para a página certa. A mesma procura não se paga duas vezes numa semana. */
export const POST = rota(z.object({ t: z.string().trim().min(2, "Escreva o nome da página.").max(120) }), async (d) => {
  const t = d.t.replace(/^@/, ""), numero = /^\d{5,25}$/.test(t), L = await ligadas()
  const aqui = await q("select d.id, d.nome, (select count(*)::int from ads a where a.rede = 'meta' and a.anunciante_id = d.id) as vistos from anunciantes d where d.rede = 'meta' and (d.id = $1 or d.nome ilike $2 or regexp_replace(lower(d.nome), '[^a-z0-9]', '', 'g') = $3) order by 3 desc limit 8", [t, `%${t.replace(/[\\%_]/g, "\\$&")}%`, so(t)])
  if (numero) return { fonte: L.mundial, certo: t, paginas: aqui.map((x) => ({ ...x, gostos: null, tipo: "", alias: "", instagram: "" })) }
  let fora: PaginaFb[] = []
  if (L.mundial) { const k = `pagina:${so(t)}`, g = (await q("select dados from inspecoes where url = $1 and em > now() - interval '7 days'", [k]))[0]; if (g) fora = g.dados.l; else { fora = await paginasMundial(t); await q("insert into inspecoes (url, dados) values ($1, $2) on conflict (url) do update set dados = excluded.dados, em = now()", [k, JSON.stringify({ l: fora })]) } }
  const m = new Map<string, PaginaFb>(); for (const x of fora) m.set(x.id, { ...x, vistos: aqui.find((y) => y.id === x.id)?.vistos ?? 0 }); for (const x of aqui) if (!m.has(x.id)) m.set(x.id, { id: x.id, nome: x.nome, vistos: x.vistos, gostos: null, tipo: "", alias: "", instagram: "" })
  const l = [...m.values()], iguais = l.filter((x) => [x.alias, x.instagram, x.nome].some((y) => y && so(y) === so(t)))
  return { fonte: L.mundial, certo: iguais.length === 1 ? iguais[0].id : null, paginas: l }
}, { pode: "pesquisar" })
