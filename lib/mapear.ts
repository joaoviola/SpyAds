import "server-only"
import { PLATAFORMAS, dominioDe } from "./classificar"
import { q } from "./db"
import { percurso, type Destino } from "./links"
import { ALUGADAS } from "./oferta"
/** De que casas de pagamento, afiliados ou quiz é um endereço. */
export const casasDe = (urls: string[]) => { const ds = urls.map(dominioDe).filter(Boolean); return PLATAFORMAS.filter((p) => p.dominios.some((c) => ds.some((d) => d === c || d.endsWith("." + c)))).map((p) => p.id) }
export const casasDoFunil = (ds: Destino[]) => [...new Set(ds.flatMap((d) => [...casasDe([...d.entradas, ...d.passos.map((x) => x.url), d.fim, ...d.funil.map((x) => x.url)]), ...(d.casas ?? []), ...d.funil.flatMap((x) => x.casas ?? [])]))]
/** Fica escrito em todos os anúncios que levam à mesma oferta. */
/** O pixel é a impressão digital do vendedor. Nas casas alugadas (Hotmart, Kiwify…) o que lá está pode ser da própria casa: não conta. */
export const pixelsDe = (ds: Destino[]) => [...new Set(ds.filter((d) => !d.erro && !ALUGADAS.test(d.dominio)).flatMap((d) => d.pixels))].slice(0, 12)
export const apontar = (ids: string[], casas: string[], pixels: string[]) => q("update ads set cobra = $2, pixels = $3, mapeado = now() where id = any($1) or (oferta <> '' and oferta in (select oferta from ads where id = any($1)))", [ids, casas, pixels])
const POR = "a.ativo and a.link <> '' and (a.mapeado is null or a.mapeado < now() - interval '10 days') and a.dominio !~* '(^|[.])(wa[.]me|whatsapp[.]com|m[.]me|t[.]me|play[.]google[.]com|apps[.]apple[.]com)$'"
export const porMapear = async () => (await q(`select count(distinct coalesce(nullif(a.oferta, ''), a.id))::int as n from ads a where ${POR}`))[0].n as number
/** Segue os funis que ainda não se viram, dos anúncios mais duplicados para os menos. Não gasta pesquisas pagas: abre as páginas como um cliente faria. */
export async function mapear(max: number, ids?: string[]) {
  const l = await q(`select distinct on (coalesce(nullif(a.oferta, ''), a.id)) a.id, a.link, a.links, a.dominio, a.versoes from ads a where ${POR} ${ids ? "and a.id = any($1)" : ""} order by coalesce(nullif(a.oferta, ''), a.id), a.versoes desc`, ids ? [ids] : []), vez = l.sort((a, b) => b.versoes - a.versoes).slice(0, max); let feitos = 0
  for (let i = 0; i < vez.length; i += 3) await Promise.all(vez.slice(i, i + 3).map(async (a) => { let c: string[] = [], px: string[] = []; try { const ds = (await percurso([{ id: a.id, link: a.link, links: [], dominio: a.dominio }], false)).destinos; c = casasDoFunil(ds); px = pixelsDe(ds) } catch { /* não abriu: volta a tentar daqui a dez dias */ } await apontar([a.id], c, px); feitos++ }))
  return feitos
}
