import "server-only"
import { createHmac } from "node:crypto"
import { segredo } from "./cofre"
import { q } from "./db"
import { ligadas, uma } from "./fontes"
import { paginasMundial, type PaginaFb } from "./fontes/mundial"
type Pagina = PaginaFb & { vistos: number; foto?: boolean }
const so = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "")
const daqui = (t: string) => q("select d.id, d.nome, d.foto is not null as foto, (select count(*)::int from ads a where a.rede = 'meta' and a.anunciante_id = d.id) as vistos from anunciantes d where d.rede = 'meta' and (d.id = $1 or d.nome ilike $2 or regexp_replace(lower(d.nome), '[^a-z0-9]', '', 'g') = $3 or (length($3) > 5 and regexp_replace(lower(d.nome), '[^a-z0-9]', '', 'g') like $3 || '%')) order by 4 desc limit 12", [t, `%${t.replace(/[\\%_]/g, "\\$&")}%`, so(t)])
/** A Meta responde pelo nome curto de algumas páginas. Quando não deixa, segue-se pelo nome. */
async function pelaMeta(t: string): Promise<{ id: string; nome: string } | null> {
  if (!/^[\w.]{3,80}$/.test(t)) return null; const k = await segredo("meta"), s = await segredo("meta_secret"); if (!k) return null
  try { const r = await fetch(`https://graph.facebook.com/v26.0/${encodeURIComponent(t)}?${new URLSearchParams({ fields: "id,name", ...(s ? { appsecret_proof: createHmac("sha256", s).update(k).digest("hex") } : {}) })}`, { headers: { Authorization: `Bearer ${k}` }, signal: AbortSignal.timeout(8_000), cache: "no-store" }), j = await r.json(); return r.ok && /^\d{5,25}$/.test(j?.id) && typeof j.name === "string" ? { id: j.id, nome: j.name.slice(0, 200) } : null } catch { return null }
}
/** De um nome, @nome, número ou ligação para a página certa. Pergunta à Meta pelos anúncios com esse nome quando ainda não a conhece. */
export async function acharPaginas(t0: string): Promise<{ fonte: boolean; certo: string | null; paginas: Pagina[] }> {
  const t = t0.replace(/^@/, "").trim(), L = await ligadas(), fonte = L.mundial || (L.meta && !L.metaEspera), vazia = { gostos: null, tipo: "", alias: "", instagram: "" }
  if (/^\d{5,25}$/.test(t)) return { fonte, certo: t, paginas: (await daqui(t)).filter((x) => x.id === t).map((x) => ({ ...vazia, ...x })) as Pagina[] }
  let fora: PaginaFb[] = [], aqui = await daqui(t)
  if (L.mundial) { const k = `pagina:${so(t)}`, g = (await q("select dados from inspecoes where url = $1 and em > now() - interval '7 days'", [k]))[0]; if (g) fora = g.dados.l; else { fora = await paginasMundial(t); await q("insert into inspecoes (url, dados) values ($1, $2) on conflict (url) do update set dados = excluded.dados, em = now()", [k, JSON.stringify({ l: fora })]) } }
  else if (fonte && !aqui.some((x) => so(x.nome) === so(t))) {
    const d = await pelaMeta(t); if (d) fora = [{ ...vazia, id: d.id, nome: d.nome, alias: t, vistos: 0 }]
    else { const p = t.replace(/[._-]+/g, " ").replace(/(oficial|official|store|loja|br|pt)$/i, " $1").replace(/\s+/g, " ").trim(); for (const x of [...new Set([p, t])]) { await uma("meta", { q: x, estado: "todos" }).catch(() => null); aqui = await daqui(t); if (!aqui.length && p !== t) aqui = await daqui(p); if (aqui.length) break } }
  }
  const m = new Map<string, Pagina>(); for (const x of fora) m.set(x.id, { ...x, vistos: aqui.find((y) => y.id === x.id)?.vistos ?? 0 }); for (const x of aqui) if (!m.has(x.id)) m.set(x.id, { ...vazia, ...x } as Pagina)
  const l = [...m.values()], iguais = l.filter((x) => [x.alias, x.instagram, x.nome].some((y) => y && so(y) === so(t))); return { fonte, certo: iguais.length === 1 ? iguais[0].id : null, paginas: l }
}
