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
import { PADRAO } from "./regioes"
import { avisarMinas, avisarVigias } from "./avisos"
import { NICHOS } from "./nichos"
import { PLATAFORMAS } from "./classificar"

const PT = ["AO", "BR", "MZ", "PT", "CV", "GW", "ST", "TL"], ES = ["ES", "MX", "AR", "CL", "CO", "PE", "UY", "PY", "BO", "EC", "VE", "CR", "PA", "DO", "GT"]
/** O que se pergunta sozinho, por categoria. Roda todos os dias, para encher as tendências sem gastar o plano. */
const TERMOS: Record<"pt" | "es" | "en", string[]> = {
  pt: ["entrega grátis", "pagamento na entrega", "curso online", "ebook", "baixar aplicativo", "jogo grátis", "compre agora", "oferta limitada", "agende agora", "importação"],
  es: ["envío gratis", "pago contra entrega", "curso online", "ebook", "descargar app", "juego gratis", "compra ahora", "oferta limitada"],
  en: ["free shipping", "cash on delivery", "online course", "ebook", "download app", "play now", "shop now", "limited offer"],
}
const lingua = (p: string): "pt" | "es" | "en" => (PT.includes(p) ? "pt" : ES.includes(p) ? "es" : "en")
async function tendencias(max: number) {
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
/** Os nichos na língua e no mercado de cada um, e os endereços de todas as casas de venda. */
const NICHOS_META: [string, string][] = [...NICHOS.flatMap((n) => [...n.pt.map((t) => ["BR", t]), ...n.es.map((t) => ["MX", t]), ...n.en.map((t) => ["US", t])] as [string, string][]), ...PLATAFORMAS.flatMap((x) => x.dominios.filter((d) => !/^(cdn|js)\.|cdn/.test(d)).map((d) => ["", `"${d}"`] as [string, string]))]
/** Angola em todas as levas: é o que aparece primeiro ao abrir. */
const ANGOLA = ["entrega", "luanda", "angola", "curso", "whatsapp", "kwanzas", "promoção", "encomende", "inscreva-se", "desconto", "loja", "ebook", "aplicativo", "imóveis", "viagem", "emprego", "banco", "internet", "saúde", "beleza"]
const RODA_META = [...VOLTAS_META, ...NICHOS_META].filter((x, i, l) => l.findIndex((y) => y[0] === x[0] && y[1] === x[1]) === i)
/** O alojamento grátis dá quatro horas de processador por mês. A recolha fica com metade e pára de abrir páginas quando se adianta. */
const mes = () => new Date().toISOString().slice(0, 7)
export const usoCpu = async () => { const x = await ler<{ mes: string; s: number }>("cpu", { mes: mes(), s: 0 }); return x.mes === mes() ? x.s : 0 }
const folga = async () => (await usoCpu()) < 7200 * Math.min(1, (new Date().getUTCDate() + 1) / 30)
/** Uma leva grande por hora: até seis mil anúncios da Meta, mais o TikTok, as minas, as páginas seguidas e os avisos. Uma leva por hora, em vez de muitas pequenas, deixa a base dormir e cabe nos planos grátis. */
export async function pulso() {
  const r = await q("insert into tentativas values ('pulso', 1, now() + interval '50 minutes') on conflict (chave) do update set n = 1, ate = excluded.ate where tentativas.ate < now() returning n"); if (!r.length) return false
  const t0 = Date.now(), c0 = process.cpuUsage(), ha = (s: number) => Date.now() - t0 < s * 1000, L = await ligadas(); let abertas = 0
  const emFila = async <T>(l: T[], ao: number, f: (x: T) => Promise<unknown>) => { const k = [...l]; await Promise.all(Array.from({ length: ao }, async () => { for (let x = k.shift(); x !== undefined; x = k.shift()) await f(x).catch(() => null) })) }
  const tiktok = async () => { if (!L.tiktok) return; const n = await ler<number>("roda_pulso", 0); await gravar("roda_pulso", n + 4); await emFila(Array.from({ length: 4 }, (_, i) => VOLTAS[(n + i) % VOLTAS.length]), 2, ([pais, t]) => ha(80) ? uma("tiktok", { q: t, pais, estado: "ativos", paginas: 3, prazo: 15_000 }, true) : Promise.resolve()); await fichas(null, 24, 20_000).catch(() => 0) }
  // A Meta dá 250 de cada vez. Se pedir uma pausa, pára-se até à hora seguinte.
  const meta = async () => { if (!L.meta || L.metaEspera || L.mundial) return; const n = await ler<number>("roda_meta", 0); let chega = false, feitas = 0; await emFila([...Array.from({ length: 2 }, (_, i) => ["AO", ANGOLA[(Math.floor(n / 7) * 2 + i) % ANGOLA.length]] as [string, string]), ...Array.from({ length: 7 }, (_, i) => RODA_META[(n + i) % RODA_META.length])], 2, async ([pais, t]) => { if (chega || !ha(110)) return; feitas++; try { await uma("meta", { q: t, pais, estado: "ativos", paginas: 3, prazo: 40_000 }, true) } catch (e) { if (/^Meta (4|17|32|613):/.test((e as { tecnico?: string }).tecnico ?? "")) chega = true } }); await gravar("roda_meta", n + Math.max(1, feitas - 2)) }
  await Promise.all([tiktok(), meta()])
  // As minas que esperam há mais tempo, e as páginas seguidas que ainda não se viram hoje.
  for (const m of await q("select m.* from minas m join contas c on c.id = m.conta where m.ativa and c.ativa and c.eliminada is null order by m.quando = '', m.visto asc nulls first limit 4")) if (ha(170)) await volta(m as Mina, true).catch(() => null)
  if (ha(190)) await verVigias(8, "", 20).catch(() => null)
  await contarVariacoes(null, 1500).catch(() => 0); await avisarVigias().catch(() => 0); await avisarMinas().catch(() => 0)
  if (ha(215) && (await folga())) { for (let i = 0; i < 4 && ha(230); i++) { const x = await pecas(null, 30, 30_000).catch(() => null); abertas += (x?.feitas ?? 0) + (x?.falhas ?? 0); if (!x?.feitas) break } if (ha(250)) await mapear(9).catch(() => 0) }
  if (ha(265)) await miniaturas((await q("select id from ads where thumb is null and not tentou and ativo order by (inicio <= current_date - 30) desc nulls last, criado desc limit 30")).map((x) => x.id), 30).catch(() => 0)
  await arrumar(); const c = process.cpuUsage(c0); await gravar("cpu", { mes: mes(), s: Math.round((await usoCpu()) + (c.user + c.system) / 1e6 + abertas * 1.5) }); return true
}
/** A base grátis tem 1 GB. Guardam-se os 60 mil anúncios que mais valem e 200 MB de capas; o que alguém guardou ou segue nunca sai. */
async function arrumar(max = 60_000, capas = 200) {
  const livre = "not exists (select 1 from guardados g where g.ad = a.id) and not exists (select 1 from novidades n where n.ad = a.id) and not exists (select 1 from partilhas p where p.ad = a.id)", x = (await q("select count(*)::int as n, coalesce(sum(octet_length(thumb)), 0)::bigint as t from ads"))[0]
  if (Number(x.t) > capas * 1048576) await q("update ads set thumb = null, tentou = true where id in (select a.id from ads a where a.thumb is not null and not exists (select 1 from guardados g where g.ad = a.id) order by a.ativo, a.classe_max, a.visto limit 2000)")
  if (x.n > max) await q(`delete from ads where id in (select a.id from ads a where ${livre} order by a.ativo, a.classe_max, a.visto limit $1)`, [Math.min(8000, x.n - max)])
  await q("delete from historico where dia < current_date - 60 and not exists (select 1 from guardados g where g.ad = historico.ad)"); await q("delete from recados where em < now() - interval '30 days'")
}
const MUNDO = ["US", "BR", "MX", "AR", "CO", "CA", "AE", "ZA", "AU", "SA", "ID", "PH", "JP", "KR", "TR", "TH", "MY", "SG", "VN", "PK"]
/** O TikTok fora da Europa, pela fonte paga. Uma pesquisa traz os 20 melhores de um país. */
async function rondaMundo(max: number) {
  if (max < 1 || !(await ligadas()).mundial) return { feitas: 0, ids: [] as string[] }
  const n = await ler<number>("roda_mundo", 0), ids: string[] = []; let feitas = 0
  for (let i = 0; i < max; i++) try { ids.push(...(await uma("tiktok", { pais: MUNDO[(n + i) % MUNDO.length], ordem: "forca" })).ids); feitas++ } catch { break }
  await gravar("roda_mundo", n + feitas); return { feitas, ids }
}
export async function verVigias(max: number, conta = "", horas = 0) {
  const vs = await q("select v.* from vigias v join contas c on c.id = v.conta where c.ativa and c.eliminada is null and 'alertas' = any(case when c.papel = 'dono' then array['alertas'] else c.permissoes end) and ($2 = '' or v.conta = $2) and (v.visto is null or v.visto < now() - $3::int * interval '1 hour') order by visto asc nulls first limit $1", [max, conta, horas]); let novos = 0; const ids: string[] = []
  for (const v of vs) {
    try {
      const pais = v.pais === "ALL" ? "" : v.pais, r = await uma(v.rede, v.tipo === "anunciante" && v.rede === "meta" ? { pagina_id: v.valor, pais, ordem: "novos", paginas: 4 } : { q: v.tipo === "dominio" ? `"${v.valor}"` : v.valor, pais, ordem: "novos" })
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
  await avisarVigias().catch(() => 0); await medir(400); await mapear(24).catch(() => 0)
  await q("delete from sessoes where expira < now()"); await q("delete from convites where expira < now()"); await q("delete from pedidos where expira < now()"); await q("delete from tentativas where ate < now()"); await q("delete from partilhas where expira < now()"); await q("delete from pesquisas where em < now() - interval '2 days'"); await q("delete from inspecoes where em < now() - interval '30 days'"); await q("delete from recolhas where em < now() - interval '14 days'"); await q("delete from atividade where em < now() - interval '1 year'"); await q("delete from contas where papel = 'membro' and eliminada < now() - interval '30 days'"); await q("delete from gastos where dia < current_date - 90")
  // Um anúncio que ninguém guardou e não se vê há 120 dias sai, para a base gratuita não encher.
  await q("delete from ads where visto < now() - interval '120 days' and not exists (select 1 from guardados g where g.ad = ads.id) and not exists (select 1 from novidades n where n.ad = ads.id) and not exists (select 1 from partilhas p where p.ad = ads.id)")
  await guardian.sweep()
  const r = { em: new Date().toISOString(), pesquisas: t.feitas + v.vistas + k.feitas + k2.feitas, anuncios: t.novos + new Set([...k.ids, ...k2.ids]).size, vigias: v.novos, erro: k.feitas ? k.erro || null : t.erro || null }
  await import("./db").then((d) => d.gravar("ultima_ronda", r)); return r
}
