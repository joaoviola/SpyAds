import "server-only"
import sharp from "sharp"
import { PLATAFORMAS, dominioDe } from "./classificar"
import { q } from "./db"
import { abrirBruto, percurso, type Destino } from "./links"
import { tratar } from "./imagem"
import { ALUGADAS } from "./oferta"
/** De que casas de pagamento, afiliados ou quiz é um endereço. */
export const casasDe = (urls: string[]) => { const ds = urls.map(dominioDe).filter(Boolean); return PLATAFORMAS.filter((p) => p.dominios.some((c) => ds.some((d) => d === c || d.endsWith("." + c)))).map((p) => p.id) }
export const casasDoFunil = (ds: Destino[]) => [...new Set(ds.flatMap((d) => [...casasDe([...d.entradas, ...d.passos.map((x) => x.url), d.fim, ...d.funil.map((x) => x.url)]), ...(d.casas ?? []), ...d.funil.flatMap((x) => x.casas ?? [])]))]
/** Fica escrito em todos os anúncios que levam à mesma oferta. */
/** O pixel é a impressão digital do vendedor. Nas casas alugadas (Hotmart, Kiwify…) o que lá está pode ser da própria casa: não conta. */
export const pixelsDe = (ds: Destino[]) => [...new Set(ds.filter((d) => !d.erro && !ALUGADAS.test(d.dominio)).flatMap((d) => d.pixels))].slice(0, 12)
/** Todos os sites por onde o cliente passa, e com que foram feitos: um site próprio feito no Lovable ou na Shopify também conta como tal. */
export const sitesDe = (ds: Destino[]) => [...new Set(ds.filter((d) => !d.erro).flatMap((d) => [d.dominio, ...d.passos.map((x) => dominioDe(x.url)), ...d.funil.map((x) => x.dominio), ...d.mapa.map(dominioDe)]).filter(Boolean))].slice(0, 20)
export const feitoCom = (ds: Destino[]) => [...new Set(ds.filter((d) => !d.erro).flatMap((d) => d.tecnologia))].slice(0, 12)
export const apontar = (ids: string[], ds: Destino[]) => q("update ads set cobra = $2, pixels = $3, sites = $4, feito = $5, mapeado = now() where id = any($1) or (oferta <> '' and oferta in (select oferta from ads where id = any($1)))", [ids, casasDoFunil(ds), pixelsDe(ds), sitesDe(ds), feitoCom(ds)])
/** A porta oficial da Meta não envia a imagem do anúncio. Fica a da página de venda, e o cartão diz que é essa. Não entra na comparação de imagens. */
async function capaDaPagina(id: string, u: string) {
  if (!/^https:/.test(u) || !(await q("select 1 from ads where id = $1 and rede = 'meta' and thumb is null and jsonb_array_length(media) = 0", [id])).length) return
  const r = await abrirBruto(u, { max: 4_000_000, aceita: "image/*" }); if (r.estado !== 200 || r.cheio || !/^image\/(jpe?g|png|webp|avif)/.test(r.tipo)) return
  // Um ícone esticado é pior do que o texto do anúncio.
  const m = await sharp(r.corpo).metadata(); if ((m.width ?? 0) < 300 || (m.height ?? 0) < 200) return
  await q("update ads set thumb = $2, capa_pagina = true, tentou = true where id = $1 or (rede = 'meta' and thumb is null and jsonb_array_length(media) = 0 and oferta <> '' and oferta = (select oferta from ads where id = $1))", [id, (await tratar(r.corpo)).thumb])
}
const POR = "a.ativo and (a.link <> '' or a.dominio <> '') and (a.mapeado is null or a.mapeado < now() - interval '10 days') and a.dominio !~* '(^|[.])(wa[.]me|whatsapp[.]com|m[.]me|t[.]me|play[.]google[.]com|apps[.]apple[.]com)$'"
export const porMapear = async () => (await q(`select count(distinct coalesce(nullif(a.oferta, ''), a.id))::int as n from ads a where ${POR}`))[0].n as number
/** Segue os funis que ainda não se viram, dos anúncios mais duplicados para os menos. Não gasta pesquisas pagas: abre as páginas como um cliente faria. */
export async function mapear(max: number, ids?: string[]) {
  const l = await q(`select distinct on (coalesce(nullif(a.oferta, ''), a.id)) a.id, a.link, a.links, a.dominio, a.versoes from ads a where ${POR} ${ids ? "and a.id = any($1)" : ""} order by coalesce(nullif(a.oferta, ''), a.id), a.versoes desc`, ids ? [ids] : []), vez = l.sort((a, b) => b.versoes - a.versoes).slice(0, max); let feitos = 0
  for (let i = 0; i < vez.length; i += 3) await Promise.all(vez.slice(i, i + 3).map(async (a) => { let ds: Destino[] = []; try { ds = (await percurso([{ id: a.id, link: a.link, links: [], dominio: a.dominio }], false)).destinos } catch { /* não abriu: volta a tentar daqui a dez dias */ } await apontar([a.id], ds); await capaDaPagina(a.id, ds[0]?.imagem ?? "").catch(() => {}); feitos++ }))
  return feitos
}
