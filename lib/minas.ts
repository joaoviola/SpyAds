import "server-only"
import { procurar, type Ad } from "./ads"
import { CLASSES } from "./classes"
import { PLATAFORMAS } from "./classificar"
import { q } from "./db"
import { aoVivo } from "./fontes"
import { fichas } from "./fontes/fichas"
import { mapear } from "./mapear"
import { nomePais } from "./regioes"
export interface Mina { id: string; conta: string; nome: string; palavras: string[]; rede: string; pais: string; plataforma: string; min_dias: number; tela: string; quando: string; horas: number; hora: number; nivel: number; voltas: number; ativa: boolean; visto: string | null; trazidos: number; erro: string | null }
/** Uma volta: a palavra seguinte, a página seguinte, e depois os funis do que chegou. */
export async function volta(m: Mina, depressa = false) {
  const q1 = m.palavras[m.voltas % m.palavras.length]; let novos = 0, trazidos = 0, erro: string | null = null
  try { const r = await aoVivo({ q: q1, rede: m.rede, pais: m.pais, regiao: "todas", estado: "ativos", mais: true }); novos = r.novos; trazidos = r.ids.length; const tt = r.ids.filter((x) => x.startsWith("tiktok:")); if (tt.length) await fichas(tt.slice(-40), 30, depressa ? 9_000 : 15_000).catch(() => 0); await Promise.race([mapear(depressa ? 9 : 15, r.ids).catch(() => 0), new Promise((x) => setTimeout(x, depressa ? 14_000 : 30_000))]) } catch (e) { erro = (e as Error).message.slice(0, 200) }
  await q("update minas set voltas = voltas + 1, visto = now(), trazidos = trazidos + $2, erro = $3 where id = $1", [m.id, novos, erro]); return { palavra: q1, trazidos, novos, erro }
}
/** Seis sinais, cada um à vista. Nenhum prova lucro: juntos dizem que o anunciante continua a apostar. */
function sinais(a: Ad, paginas: number): { t: string; sim: boolean }[] {
  const casa = PLATAFORMAS.filter((p) => a.cobra.includes(p.id)).map((p) => p.nome)
  return [{ t: a.dias == null ? "sem data" : `${a.dias} dias no ar`, sim: (a.dias ?? 0) >= 30 }, { t: `${a.versoes} variações`, sim: a.versoes >= 3 }, { t: `${paginas} páginas com a mesma oferta`, sim: paginas >= 2 }, { t: `${a.paises.length} países`, sim: a.paises.length >= 2 }, { t: casa.length ? `cobra com ${casa.slice(0, 2).join(" e ")}` : "pagamento por ver", sim: casa.length > 0 }, { t: "alcance acima de 100 mil", sim: (a.alcance ?? 0) >= 100_000 }]
}
/** As ofertas de uma mina: uma por destino, primeiro as que têm mais sinais. */
export async function ofertas(m: Pick<Mina, "palavras" | "rede" | "pais" | "plataforma" | "min_dias"> & { tela?: string; nicho?: string; paises?: string[] }, conta: string) {
  const { ads, total } = await procurar({ palavras: m.palavras.length ? m.palavras : undefined, rede: m.rede, tambem: true, paises: m.paises?.length ? m.paises : m.pais ? [m.pais] : undefined, plataforma: m.plataforma, minDias: m.min_dias || undefined, tela: m.tela || undefined, nicho: m.nicho || undefined, estado: "ativos", unicos: true, semBloqueados: true, comPeca: true, por: 400 }, conta)
  const of = [...new Set(ads.map((a) => a.oferta).filter(Boolean))], n = new Map((of.length ? await q("select oferta, count(distinct rede || anunciante_id)::int as n from ads where oferta = any($1) and ativo and anunciante_id <> '' group by 1", [of]) : []).map((x) => [x.oferta as string, x.n as number])), v = new Set<string>()
  const quem = new Map((ads.length ? await q("select rede || ':' || anunciante_id as k, count(*)::int as n, count(distinct coalesce(hash::text, id))::int as c from ads where ativo and anunciante_id <> '' and rede || ':' || anunciante_id = any($1) group by 1", [[...new Set(ads.map((a) => `${a.rede}:${a.anunciante_id}`))]]) : []).map((x) => [x.k as string, { n: x.n as number, c: x.c as number }]))
  const l = ads.map((a) => { const s = sinais(a, n.get(a.oferta) ?? 1); const d = a.dias ?? -1; return { a, s, n: s.filter((x) => x.sim).length, dono: quem.get(`${a.rede}:${a.anunciante_id}`) ?? { n: 1, c: 1 }, estado: d < 0 ? "Sem data" : d >= 90 ? "Investe há meses" : d >= 30 ? "Continua a investir" : d >= 15 ? "A firmar-se" : "A testar" } }).sort((x, y) => y.n - x.n || (y.a.dias ?? 0) - (x.a.dias ?? 0)).filter(({ a }) => { const k = a.oferta || `${a.rede}:${a.anunciante_id}:${a.titulo}`; return v.has(k) ? false : !!v.add(k) }); return { l, total }
}
const TELAS: Record<string, string> = { vertical: "Stories e Reels", feed: "Feed", horizontal: "Horizontal" }
/** Quando é que esta mina avisa, dito por extenso. */
export const avisaQuando = (m: Mina) => { const c = CLASSES[m.nivel - 1]?.nome.toLowerCase(); return m.quando === "logo" ? `Avisa logo que encontrar, de “${c}” para cima` : m.quando === "horas" ? `Avisa de ${m.horas} em ${m.horas} horas, de “${c}” para cima` : m.quando === "dia" ? `Avisa todos os dias às ${m.hora}h, de “${c}” para cima` : "" }
export const descrever = (m: Mina) => [({ facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok" } as Record<string, string>)[m.rede] ?? "Todas as redes", m.pais ? nomePais(m.pais) : "Todo o mundo", m.plataforma ? PLATAFORMAS.find((x) => x.id === m.plataforma)?.nome : "", m.min_dias ? `${m.min_dias} dias ou mais` : "", m.tela ? TELAS[m.tela] : ""].filter(Boolean).join(" · ")
