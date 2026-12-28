import "server-only"
import { uma, ligadas } from "./fontes"
import { medir, miniaturas } from "./imagem"
import { mapear } from "./mapear"
import { contarVariacoes } from "./ads"
import { pecas } from "./fontes/peca"
import { volta, type Mina } from "./minas"
import { fichas } from "./fontes/fichas"
import { gravar, ler, q } from "./db"
import { guardian } from "./guardiao/meu"
import { PADRAO, UE } from "./regioes"

const PT = ["AO", "BR", "MZ", "PT", "CV", "GW", "ST", "TL"], ES = ["ES", "MX", "AR", "CL", "CO", "PE", "UY", "PY", "BO", "EC", "VE", "CR", "PA", "DO", "GT"]
/** O que se pergunta sozinho, por categoria. Roda todos os dias, para encher as tendências sem gastar o plano. */
export const TERMOS: Record<"pt" | "es" | "en", string[]> = {
  pt: ["entrega grátis", "pagamento na entrega", "curso online", "ebook", "baixar aplicativo", "jogo grátis", "compre agora", "oferta limitada", "agende agora", "importação"],
  es: ["envío gratis", "pago contra entrega", "curso online", "ebook", "descargar app", "juego gratis", "compra ahora", "oferta limitada"],
  en: ["free shipping", "cash on delivery", "online course", "ebook", "download app", "play now", "shop now", "limited offer"],
}
const lingua = (p: string): "pt" | "es" | "en" => (PT.includes(p) ? "pt" : ES.includes(p) ? "es" : "en")
export async function tendencias(max: number) {
  const L = await ligadas(); if (!L.mundial && !L.meta) return { feitas: 0, novos: 0, erro: "Sem fonte ligada" }
  let paises = await ler<string[]>("paises_locais", PADRAO); const extra = await ler<string[]>("paises_extra", ["US"]); paises = [...paises, ...extra]; if (!paises.length) paises = ["PT"]
  const n = await ler<number>("roda", 0), desde = new Date(Date.now() - 7 * 86400_000).toISOString().slice(0, 10), ids: string[] = []; let feitas = 0, erro = ""
  for (let i = 0; i < max; i++) {
    const k = n + i, pais = paises[k % paises.length], t = TERMOS[lingua(pais)], termo = t[Math.floor(k / paises.length) % t.length]
    // Uma volta com os lançados nos últimos 7 dias, outra com os que já correm há mais tempo.
    try { ids.push(...(await uma("meta", { q: termo, pais, estado: "ativos", ordem: "forca", ...(k % 2 ? {} : { desde }) })).ids); feitas++ } catch (e) { erro = (e as Error).message; break }
  }
  await import("./db").then((d) => d.gravar("roda", n + feitas))
  return { feitas, novos: ids.length, ids, erro }
}
const TT: [string, string[]][] = [["PT", ["frete grátis", "curso", "promoção", "encomende"]], ["ES", ["envío gratis", "curso", "oferta", "descuento"]], ["IT", ["spedizione gratuita", "corso", "offerta", "sconto"]], ["FR", ["livraison gratuite", "formation", "promo", "offre"]], ["GB", ["free shipping", "course", "shop now", "discount"]], ["DE", ["kostenloser versand", "online kurs", "rabatt", "angebot"]], ["NL", ["gratis verzending", "cursus", "korting", "bestel nu"]], ["PL", ["darmowa dostawa", "kurs online", "promocja", "rabat"]],
  // Sem país: a API não deixa pedir o Brasil, a LATAM nem os Estados Unidos, mas devolve alguns quando a palavra é de lá.
  ["", ["frete grátis para todo o brasil", "parcele em até 12x", "cupom de desconto", "pague com pix"]], ["", ["envíos a todo méxico", "envíos a todo colombia", "pago contraentrega", "compra en línea"]], ["", ["free us shipping", "made in usa", "order today", "save 50%"]]]
/** A roda do pulso: todas as palavras de todos os países, misturadas, mais as que levam às casas de pagamento. */
const VOLTAS: [string, string][] = Array.from({ length: 4 }, (_, i) => TT.map(([p, t]) => [p, t[i]] as [string, string])).flat().concat([["", "acesso imediato"], ["", "ebook"], ["", "método"], ["PT", "curso online"], ["", "pagamento na entrega"], ["", "baixe o aplicativo"], ["", "mentoria"], ["", "supplement"], ["", "take the quiz"], ["", "instant access"], ["", "faça o quiz"], ["ES", "pago contra reembolso"], ["GB", "free trial"], ["", "envío gratis"], ["", "50% off"], ["", "ai tool"]])
/** A mesma roda para o Facebook e o Instagram. A Meta procura no texto do anúncio, por isso as casas de venda também servem de palavra. */
const VOLTAS_META: [string, string][] = [...["hotmart", "kiwify", "digistore24", "lovable.app", "frete grátis", "curso online", "ebook", "clickbank", "pague com pix", "acesso imediato", "eduzz", "myshopify.com", "vercel.app", "mentoria", "pagamento na entrega", "buy.stripe.com"].map((t) => ["", t] as [string, string]), ...TT.filter((x) => x[0]).flatMap(([p, t]) => t.map((y) => [p, y] as [string, string])), ...([["US", "free shipping"], ["BR", "frete grátis"], ["US", "shop now"], ["BR", "curso"], ["MX", "envío gratis"], ["AO", "entrega"], ["US", "course"], ["CA", "free shipping"], ["CO", "pago contra entrega"], ["MZ", "entrega"], ["AR", "curso"]] as [string, string][])]
/** O mesmo para o TikTok: um país e uma palavra de cada vez, na língua de lá. É grátis. */
export async function rondaTikTok(max: number) {
  if (!(await ligadas()).tiktok) return { feitas: 0, ids: [] as string[], erro: "" }
  const n = await ler<number>("roda_tiktok", 0), ids: string[] = []; let feitas = 0, erro = ""
  const fila = Array.from({ length: max }, (_, i) => i), um = async () => { for (let i = fila.shift(); i != null; i = fila.shift()) { const [pais, t] = TT[(n + i) % TT.length]; try { ids.push(...(await uma("tiktok", { q: t[Math.floor((n + i) / TT.length) % t.length], pais, estado: "ativos", formato: "video" })).ids); feitas++ } catch (e) { erro = (e as Error).message } } }
  await Promise.all([um(), um(), um(), um()])
  if (feitas) await gravar("roda_tiktok", n + max); return { feitas, ids: [...new Set(ids)], erro }
}
/** Deixa anúncios prontos antes de alguém os pedir. No máximo uma vez a cada duas horas, e nunca faz a pessoa esperar. */
export async function reabastecer() {
  const r = await q("insert into tentativas values ('reabastecer', 1, now() + interval '2 hours') on conflict (chave) do update set n = 1, ate = excluded.ate where tentativas.ate < now() returning n"); if (!r.length) return
  const k = await rondaTikTok(TT.length); await fichas(k.ids, 200, 90_000); await miniaturas(k.ids, 80)
}
/** Uma volta pequena, no máximo de quatro em quatro minutos: páginas seguintes das pesquisas que ficaram a meio, uma pesquisa nova, fichas, funis e capas. É assim que a biblioteca cresce sem ninguém esperar. */
export async function pulso() {
  const r = await q("insert into tentativas values ('pulso', 1, now() + interval '4 minutes') on conflict (chave) do update set n = 1, ate = excluded.ate where tentativas.ate < now() returning n"); if (!r.length) return false
  const L = await ligadas(); if (L.tiktok) {
    const n = await ler<number>("roda_pulso", 0), vez = VOLTAS[n % VOLTAS.length]; await gravar("roda_pulso", n + 1)
    // Cada palavra continua de onde tinha ficado; quando acaba, passa seis horas a descansar.
    const x = await uma("tiktok", { q: vez[1], pais: vez[0], estado: "ativos", paginas: 3, prazo: 15_000 }, true).catch(() => null); await fichas(x?.ids.slice(-40) ?? null, 40, 20_000).catch(() => 0)
  }
  // A porta oficial da Meta é grátis e traz 50 de cada vez.
  if (L.meta && !L.metaEspera && !L.mundial) { const n = await ler<number>("roda_meta", 0), [pais, t] = VOLTAS_META[n % VOLTAS_META.length]; await gravar("roda_meta", n + 1); await uma("meta", { q: t, pais, estado: "ativos" }, true).catch(() => null) }
  // Uma mina de cada vez, a que espera há mais tempo.
  const m = (await q("select m.* from minas m join contas c on c.id = m.conta where m.ativa and c.ativa and c.eliminada is null order by m.visto asc nulls first limit 1"))[0]; if (m) await volta(m as Mina).catch(() => null)
  await pecas(null, 24, 25_000).catch(() => 0); await contarVariacoes(null, 400).catch(() => 0); await fichas(null, 24, 10_000).catch(() => 0); await mapear(18).catch(() => 0); await miniaturas((await q("select id from ads where thumb is null and not tentou and ativo order by criado desc limit 24")).map((x) => x.id), 24).catch(() => 0); await arrumar(); return true
}
/** A base grátis tem pouco espaço. As capas dos menos vistos saem primeiro: refazem-se quando alguém os abre. Os registos ficam. */
export async function arrumar() { const n = (await q("select pg_database_size(current_database())::bigint as n"))[0].n; if (Number(n) > 380 * 1024 * 1024) await q("update ads set thumb = null, tentou = true where id in (select a.id from ads a where a.thumb is not null and not exists (select 1 from guardados g where g.ad = a.id) order by a.ativo, a.visto limit 1500)") }
const MUNDO = ["US", "BR", "MX", "AR", "CO", "CA", "AE", "ZA", "AU", "SA", "ID", "PH", "JP", "KR", "TR", "TH", "MY", "SG", "VN", "PK"]
/** O TikTok fora da Europa, pela fonte paga. Uma pesquisa traz os 20 melhores de um país. */
export async function rondaMundo(max: number) {
  if (max < 1 || !(await ligadas()).mundial) return { feitas: 0, ids: [] as string[] }
  const n = await ler<number>("roda_mundo", 0), ids: string[] = []; let feitas = 0
  for (let i = 0; i < max; i++) try { ids.push(...(await uma("tiktok", { pais: MUNDO[(n + i) % MUNDO.length], ordem: "forca" })).ids); feitas++ } catch { break }
  await gravar("roda_mundo", n + feitas); return { feitas, ids }
}
export async function verVigias(max: number, conta = "") {
  const vs = await q("select v.* from vigias v join contas c on c.id = v.conta where c.ativa and c.eliminada is null and 'alertas' = any(case when c.papel = 'dono' then array['alertas'] else c.permissoes end) and ($2 = '' or v.conta = $2) order by visto asc nulls first limit $1", [max, conta]); let novos = 0; const ids: string[] = []
  for (const v of vs) {
    try {
      const pais = v.pais === "ALL" ? "" : v.pais, r = await uma(v.rede, v.tipo === "anunciante" && v.rede === "meta" ? { pagina_id: v.valor, pais, ordem: "novos" } : { q: v.tipo === "dominio" ? `"${v.valor}"` : v.valor, pais, ordem: "novos" })
      const primeira = !v.visto, s = await q("insert into novidades (vigia, ad, lida) select $1, x, $3 from unnest($2::text[]) x on conflict do nothing returning ad", [v.id, r.ids, primeira]); if (!primeira) novos += s.length; ids.push(...r.ids)
      await q("update vigias set visto = now(), erro = null where id = $1", [v.id])
    } catch (e) { await q("update vigias set erro = $2 where id = $1", [v.id, (e as Error).message.slice(0, 200)]) }
  }
  return { vistas: vs.length, novos, ids }
}
/** Uma vez por dia. */
export async function diaria() {
  const plano = await ler<number>("automaticas", 6), v = await verVigias(Math.ceil(plano / 2)), t = await tendencias(Math.floor(plano / 2)), k = await rondaTikTok(TT.length), k2 = await rondaMundo(Math.ceil(plano / 2))
  for (let i = 0; i < 5; i++) if (!(await fichas(null, 48, 20_000).catch(() => ({ feitas: 0 }))).feitas) break
  await miniaturas([...new Set([...(t.ids ?? []), ...v.ids])], 90)
  await medir(400); await mapear(24).catch(() => 0)
  await q("delete from sessoes where expira < now()"); await q("delete from convites where expira < now()"); await q("delete from pedidos where expira < now()"); await q("delete from tentativas where ate < now()"); await q("delete from partilhas where expira < now()"); await q("delete from pesquisas where em < now() - interval '2 days'"); await q("delete from inspecoes where em < now() - interval '30 days'"); await q("delete from recolhas where em < now() - interval '14 days'"); await q("delete from atividade where em < now() - interval '1 year'"); await q("delete from contas where papel = 'membro' and eliminada < now() - interval '30 days'"); await q("delete from gastos where dia < current_date - 90")
  // Um anúncio que ninguém guardou e não se vê há 120 dias sai, para a base gratuita não encher.
  await q("delete from ads where visto < now() - interval '120 days' and not exists (select 1 from guardados g where g.ad = ads.id) and not exists (select 1 from novidades n where n.ad = ads.id) and not exists (select 1 from partilhas p where p.ad = ads.id)")
  await guardian.sweep()
  const r = { em: new Date().toISOString(), pesquisas: t.feitas + v.vistas + k.feitas + k2.feitas, anuncios: t.novos + new Set([...k.ids, ...k2.ids]).size, vigias: v.novos, erro: k.feitas ? k.erro || null : t.erro || null }
  await import("./db").then((d) => d.gravar("ultima_ronda", r)); return r
}
