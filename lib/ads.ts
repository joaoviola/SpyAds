import "server-only"
import { q } from "./db"
import { CLASSES } from "./classes"
import { ALUGADAS, chaveOferta, eAfiliado } from "./oferta"
import { DE, PARA, algumaFrase, frase, palavrasDoTexto, plano } from "./texto"
import { PLATAFORMAS } from "./classificar"
import { classificar, dominioDe, idiomaDe, ligacao, type Categoria, mencoes } from "./classificar"

export interface Media { tipo: "imagem" | "video"; url: string; capa?: string }
export interface Novo {
  id: string; rede: "meta" | "tiktok"; anunciante_id: string; anunciante: string; perfil?: string; texto?: string; titulo?: string; cta?: string; link?: string; legenda?: string
  plataformas: string[]; paises?: string[]; inicio?: string | null; fim?: string | null; ativo: boolean; alcance?: number | null; versoes?: number; posicao?: number | null; formato?: string; media?: Media[]; links?: string[]; colecao?: string; outros?: string; origem: string; total?: number | null; thumb?: string | null; hash?: string | null; top?: Topo; medidas?: Medidas & Partial<Detalhes>
}
/** O que a rede publica sobre quem viu. Só existe para anúncios mostrados na Europa e no Reino Unido. */
/** O que o Creative Center diz de um anúncio: a posição em cliques (0.09 = nos 9% melhores), gostos e nível de investimento. */
export interface Medidas { impressoes?: string; gasto?: string; alcanceFaixa?: string }
export interface Topo { ctr: number | null; gostos: number | null; comentarios?: number | null; partilhas?: number | null; orcamento: string; objetivo: string; setor: string }
export interface Detalhes extends Medidas { comentarios?: number | null; partilhas?: number | null; ctr?: number | null; orcamento?: string; setor?: string; em: string; alcance: number | null; paises: [string, number][]; idades: [string, number, number][]; publico: string; seguidores: number | null; gostos: number | null; pagador: string; objetivo?: string; locais?: string[]; sistemas?: string; faixas?: string; lista?: string }
export interface Ad {
  id: string; rede: "meta" | "tiktok"; anunciante_id: string; anunciante: string; perfil: string; texto: string; titulo: string; cta: string; link: string; dominio: string; plataformas: string[]; paises: string[]
  inicio: string | null; fim: string | null; ativo: boolean; alcance: number | null; versoes: number; criativos: number; textos: number; formato: string; media: Media[]; links: string[]; biblioteca: string; categoria: Categoria; origem: string; oferta: string; afiliado: boolean; detalhes: Partial<Detalhes>; cobra: string[]; pixels: string[]; tela: string; mapeado: boolean; nota: number
  tem_thumb: boolean; tem_foto: boolean; palavras: string[] | null; classe_max: number; ativo_em: string | null; criado: string; dias: number | null; parado: number | null; pontos: number; total: number | null; guardado: boolean; visto: string
}
const corta = (s: unknown, n: number) => String(s ?? "").replace(/\u0000/g, "").trim().slice(0, n)
const dia = (s: unknown) => { const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(s ?? "")); return m && !Number.isNaN(Date.parse(m[1])) ? m[1] : null }
const conta = (n: unknown, max = 2_000_000_000) => { const x = Math.round(Number(n)); return n == null || !Number.isFinite(x) || x < 0 ? null : Math.min(x, max) }
const bibliotecaDe = (rede: string, id: string) => (rede === "meta" ? `https://www.facebook.com/ads/library/?id=${id}` : id.length > 17 ? `https://ads.tiktok.com/business/creativecenter/topads/${id}/pc/en` : `https://library.tiktok.com/ads/detail/?ad_id=${id}`)

/** Intervalos que a fonte publica (alcance, impressões, investimento), tal como vieram. */
export async function aplicarMedidas(l: Novo[]) { const t = l.filter((a) => a.medidas && Object.keys(a.medidas).length).map((a) => ({ id: `${a.rede}:${a.id}`, d: a.medidas })); if (t.length) await q("update ads set detalhes = ads.detalhes || x.d from jsonb_to_recordset(($1::text)::jsonb) as x(id text, d jsonb) where ads.id = x.id", [JSON.stringify(t)]) }
/** Guarda a observação de hoje. A classe mais alta nunca desce: uma falha de ligação não apaga o que já se provou. */
async function registar(ids: string[]) {
  await q("with x as (select id from ads where id = any($1) order by id for update) update ads set ativo_em = current_date from x where ads.id = x.id and ads.ativo and ads.ativo_em is distinct from current_date", [ids]); await q(`with x as (select id from ads where id = any($1) order by id for update) update ads a set classe_max = ${CLASSE} from x where a.id = x.id and ${CLASSE} > a.classe_max`, [ids])
  await q(`insert into historico (ad, ativo, versoes, alcance, classe) select a.id, a.ativo, a.versoes, a.alcance, ${CLASSE} from ads a where a.id = any($1) order by a.id on conflict (ad, dia) do update set ativo = excluded.ativo, versoes = excluded.versoes, alcance = coalesce(excluded.alcance, historico.alcance), classe = excluded.classe`, [ids])
  await contarVariacoes(ids)
}
/** Variações: o mesmo anúncio com criativos diferentes, ou o mesmo criativo com textos diferentes, sempre da mesma página. Conta também quantos criativos e quantos textos são. */
export async function contarVariacoes(ids: string[] | null, max = 400) {
  const l = ids ?? (await q("select id from ads where variacoes = 0 or (visto > now() - interval '1 day' and hash is not null and criativos = 0) order by variacoes, visto desc limit $1", [max])).map((x) => x.id as string); if (!l.length) return
  await q(`with eu as (select id, rede, anunciante_id, colecao, texto, titulo, hash, oferta from ads where id = any($1) order by id for update), c as (select e.id, count(distinct z.id)::int as n, count(distinct coalesce(z.hash::text, z.id))::int as cr, count(distinct md5(lower(z.texto || '|' || z.titulo)))::int as tx from eu e join ads z on z.id = e.id or (e.anunciante_id <> '' and z.rede = e.rede and z.anunciante_id = e.anunciante_id and ((e.colecao <> '' and z.colecao = e.colecao) or (length(e.texto) > 20 and z.texto = e.texto) or (e.texto = '' and length(e.titulo) > 12 and z.titulo = e.titulo) or (e.hash is not null and z.hash = e.hash) or (e.oferta <> '' and z.oferta = e.oferta))) group by e.id)
    update ads set variacoes = c.n, criativos = c.cr, textos = c.tx from c where ads.id = c.id and (ads.variacoes, ads.criativos, ads.textos) is distinct from (c.n, c.cr, c.tx)`, [l])
}
/** Anúncios do Creative Center: o TikTok já os escolheu pelo desempenho, mas não diz desde quando correm. A nota vem da posição em cliques. */
export async function aplicarTopo(l: Novo[]) {
  const t = l.filter((a) => a.top).map((a) => { const c = a.top!.ctr; return { id: `${a.rede}:${a.id}`, nota: c == null ? 46 : c <= 0.1 ? 78 : c <= 0.2 ? 68 : c <= 0.5 ? 56 : 46, d: { em: new Date().toISOString().slice(0, 10), alcance: null, paises: [], idades: [], publico: "", seguidores: null, pagador: "", ...a.top } } })
  if (t.length) await q("update ads set nota = x.nota, detalhes = x.d from jsonb_to_recordset(($1::text)::jsonb) as x(id text, nota int, d jsonb) where ads.id = x.id", [JSON.stringify(t)])
}
/** Junta anúncios à biblioteca. Nunca apaga o que já se sabia só porque uma fonte veio mais pobre. */
export async function juntar(lista: Novo[]): Promise<string[]> {
  if (lista.length > 250) { const ids: string[] = []; for (let i = 0; i < lista.length; i += 250) ids.push(...(await juntar(lista.slice(i, i + 250)))); return [...new Set(ids)] }
  const uns = new Map<string, any>(), donos = new Map<string, any>()
  for (const a of lista.slice(0, 300)) {
    if (!/^\d{5,25}$/.test(a.id)) continue
    const link = ligacao(a.link), texto = corta(a.texto, 6000), titulo = corta(a.titulo, 400), cta = corta(a.cta, 60), dominio = dominioDe(link || corta(a.legenda, 300)), dentro = /(^|\.)(facebook|instagram|fb)\.(com|me)$/.test(dominio) ? "" : dominio.includes(".") ? dominio : ""
    const links = [...new Set([link, ...(a.links ?? []).map(ligacao), ...(texto.match(/https?:\/\/[^\s)"']+/g) ?? []).map(ligacao)].filter(Boolean))].slice(0, 20)
    uns.set(`${a.rede}:${a.id}`, { id: `${a.rede}:${a.id}`, rede: a.rede, anunciante_id: corta(a.anunciante_id, 60), anunciante: corta(a.anunciante, 200), perfil: ligacao(a.perfil), texto, titulo, cta, link, dominio: dentro,
      plataformas: [...new Set(a.plataformas.map((x) => corta(x, 24).toLowerCase()))].slice(0, 8), paises: [...new Set((a.paises ?? []).filter((x) => /^[A-Z]{2}$/.test(x)))], inicio: dia(a.inicio), fim: dia(a.fim), ativo: !!a.ativo, alcance: conta(a.alcance), versoes: Math.max(1, conta(a.versoes, 9999) ?? 1), posicao: conta(a.posicao, 9999), formato: corta(a.formato, 20),
      media: (a.media ?? []).filter((m) => /^https:\/\//.test(m.url)).slice(0, 12), links, biblioteca: a.plataformas.length === 1 && a.plataformas[0] === "marketplace" ? `https://www.facebook.com/ads/library/?${new URLSearchParams({ active_status: "active", ad_type: "all", country: "ALL", media_type: "all", q: corta(a.anunciante, 80) })}` : bibliotecaDe(a.rede, a.id), categoria: classificar({ texto, titulo, cta, dominio: dentro, link }), colecao: corta(a.colecao, 60), outros: corta(a.outros, 4000), idioma: idiomaDe(`${titulo} ${texto}`), oferta: chaveOferta(link), afiliado: eAfiliado(link), origem: corta(a.origem, 20) })
    if (a.anunciante_id) { const k = `${a.rede}:${a.anunciante_id}`; donos.set(k, { rede: a.rede, id: corta(a.anunciante_id, 60), nome: corta(a.anunciante, 200), total: conta(a.total) ?? donos.get(k)?.total ?? null }) }
  }
  if (!uns.size) return []
  await q(`insert into ads (id, rede, anunciante_id, anunciante, perfil, texto, titulo, cta, link, dominio, plataformas, paises, inicio, fim, ativo, alcance, versoes, posicao, formato, media, links, biblioteca, categoria, colecao, idioma, oferta, afiliado, origem, outros)
    select r.id, r.rede, r.anunciante_id, r.anunciante, r.perfil, r.texto, r.titulo, r.cta, r.link, r.dominio, r.plataformas, r.paises, r.inicio, r.fim, r.ativo, r.alcance, r.versoes, r.posicao, r.formato, r.media, r.links, r.biblioteca, r.categoria, r.colecao, r.idioma, r.oferta, r.afiliado, r.origem, coalesce(r.outros, '')
    from jsonb_to_recordset(($1::text)::jsonb) as r(id text, rede text, anunciante_id text, anunciante text, perfil text, texto text, titulo text, cta text, link text, dominio text, plataformas text[], paises text[], inicio date, fim date, ativo boolean, alcance int, versoes int, posicao int, formato text, media jsonb, links jsonb, biblioteca text, categoria text, colecao text, idioma text, oferta text, afiliado boolean, origem text, outros text) order by r.id
    on conflict (id) do update set anunciante_id = coalesce(nullif(excluded.anunciante_id, ''), ads.anunciante_id), anunciante = coalesce(nullif(excluded.anunciante, ''), ads.anunciante), perfil = coalesce(nullif(excluded.perfil, ''), ads.perfil),
      texto = case when length(excluded.texto) >= length(ads.texto) then excluded.texto else ads.texto end, titulo = coalesce(nullif(excluded.titulo, ''), ads.titulo), cta = coalesce(nullif(excluded.cta, ''), ads.cta), link = coalesce(nullif(excluded.link, ''), ads.link), dominio = coalesce(nullif(excluded.dominio, ''), ads.dominio),
      plataformas = (select coalesce(array_agg(distinct x), '{}') from unnest(ads.plataformas || excluded.plataformas) x), paises = (select coalesce(array_agg(distinct x), '{}') from unnest(ads.paises || excluded.paises) x),
      inicio = coalesce(excluded.inicio, ads.inicio), fim = coalesce(excluded.fim, ads.fim), ativo = excluded.ativo, alcance = greatest(excluded.alcance, ads.alcance), versoes = greatest(excluded.versoes, ads.versoes), posicao = coalesce(excluded.posicao, ads.posicao), formato = coalesce(nullif(excluded.formato, ''), ads.formato),
      media = case when jsonb_array_length(excluded.media) > 0 then excluded.media else ads.media end, links = case when jsonb_array_length(excluded.links) >= jsonb_array_length(ads.links) then excluded.links else ads.links end,
      oferta = coalesce(nullif(excluded.oferta, ''), ads.oferta), afiliado = excluded.afiliado or ads.afiliado, idioma = coalesce(nullif(excluded.idioma, ''), ads.idioma), colecao = coalesce(nullif(excluded.colecao, ''), ads.colecao), outros = case when length(excluded.outros) >= length(ads.outros) then excluded.outros else ads.outros end, categoria = case when ads.categoria = 'outro' then excluded.categoria else ads.categoria end, visto = now()`, [JSON.stringify([...uns.values()])])
  if (donos.size) await q(`insert into anunciantes (rede, id, nome, total) select r.rede, r.id, r.nome, r.total from jsonb_to_recordset(($1::text)::jsonb) as r(rede text, id text, nome text, total int) order by r.rede, r.id on conflict (rede, id) do update set nome = coalesce(nullif(excluded.nome, ''), anunciantes.nome), total = coalesce(excluded.total, anunciantes.total), em = now()`, [JSON.stringify([...donos.values()])])
  const ditos = [...uns.values()].map((a) => ({ id: a.id, ...mencoes(`${a.texto} ${a.titulo} ${a.outros}`) })).filter((x) => x.casas.length || x.sitios.length)
  if (ditos.length) await q("update ads set cobra = (select coalesce(array_agg(distinct z), '{}') from unnest(ads.cobra || x.casas) z), sites = (select coalesce(array_agg(distinct z), '{}') from unnest(ads.sites || x.sitios) z) from jsonb_to_recordset(($1::text)::jsonb) as x(id text, casas text[], sitios text[]) where ads.id = x.id and not (ads.cobra @> x.casas and ads.sites @> x.sitios)", [JSON.stringify(ditos)])
  const ids = [...uns.keys()]
  await registar(ids)
  return ids
}

// Quantos anúncios ativos tem a página: o número da rede, ou, sem ele, os que já vimos.
const VISTA = `from (select ads.*, coalesce(d.total, (select count(*)::int from ads x where x.rede = ads.rede and x.anunciante_id = ads.anunciante_id and x.ativo and x.anunciante_id <> '')) as total, d.foto is not null as tem_foto from ads left join anunciantes d on d.rede = ads.rede and d.id = ads.anunciante_id) a`
// Conta até ao último dia em que se confirmou que estava no ar. Um anúncio que deixámos de ver não continua a somar dias.
const FIM = "(case when a.ativo and coalesce(a.ativo_em, a.visto::date) >= current_date - 3 then current_date when a.ativo then coalesce(a.ativo_em, a.visto::date) else coalesce(a.fim, a.ativo_em, a.visto::date) end)"
const DIAS = `greatest(0, ${FIM} - a.inicio)`
const CLASSE = `(case when a.inicio is null then 0 ${CLASSES.slice(0, 5).map((c, i) => `when ${DIAS} <= ${c.max} then ${i + 1}`).join(" ")} else 6 end)`
/** Os que interessam ver primeiro: Promissor para cima, ou nos 50% com mais cliques segundo o TikTok. */
const FORTES = `(${CLASSE} >= 3 or a.nota >= 56)`
const COLUNAS = `a.id, a.rede, a.anunciante_id, a.anunciante, a.perfil, a.texto, a.titulo, a.cta, a.link, a.dominio, a.plataformas, a.paises, a.inicio::text, a.fim::text, a.ativo, a.alcance, greatest(a.versoes, a.variacoes, 1) as versoes, a.criativos, a.textos, a.formato, a.media, a.links, a.biblioteca, a.categoria, a.origem, a.cobra, a.tela, a.pixels, a.mapeado is not null as mapeado, a.oferta, a.afiliado, a.detalhes, a.nota, a.thumb is not null as tem_thumb, a.tem_foto, (select array_agg(k order by k) from (select distinct trim(k) as k from unnest(string_to_array(a.achado, '|')) k where trim(k) <> '' limit 4) z) as palavras,
  (case when a.inicio is null then null else ${DIAS} end)::int as dias, (case when a.ativo then null else current_date - a.fim end)::int as parado, ${CLASSE} as pontos, greatest(a.classe_max, ${CLASSE}) as classe_max, a.ativo_em::text, a.criado::date::text as criado, a.total, a.visto::text`

/** exata: a frase tal e qual. todas: todas as palavras, em qualquer ordem. ampla: pelo menos uma, primeiro os que têm mais. */
export type Modo = "exata" | "todas" | "ampla"
const ACHADO = `translate(lower(a.achado), '${DE}', '${PARA}')`
export interface Filtro { palavras?: string[]; q?: string; rede?: string; categoria?: string; paises?: string[]; estado?: string; formato?: string; dominio?: string; anunciante?: string; minDias?: number; maxDias?: number; minPontos?: number; minVersoes?: number; ordem?: string; ids?: string[]; pasta?: string; guardados?: boolean; vigia?: string; vistoDias?: number; unicos?: boolean; minTotal?: number; destino?: string; idioma?: string; site?: string; link?: string; multi?: boolean; tambem?: boolean; pixel?: string; tela?: string; minAlcance?: number; nivel?: string; plataforma?: string; semBloqueados?: boolean; modo?: Modo; nicho?: string; comPeca?: boolean; semPeca?: boolean; pagina?: number; por?: number; espia?: number; montra?: boolean; comPrimeiro?: boolean }
const COLOCACOES: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", threads: "Threads", audience_network: "Audience Network", marketplace: "Marketplace" }
const eCasa = (l: string[]) => `(${l.map((d) => `a.dominio = '${d}' or a.dominio like '%.${d}'`).join(" or ")})`
// Texto fixo, nunca vindo de fora.
// Para onde vai quem carrega no botão. Não confundir com a rede onde o anúncio aparece.
const DESTINO: Record<string, string> = { whatsapp: `(${eCasa(["wa.me", "whatsapp.com"])} or a.cta ~* 'whatsapp')`, messenger: `(${eCasa(["m.me", "messenger.com"])} or (a.cta ~* 'send message|enviar mensagem|enviar mensaje|messenger' and a.cta !~* 'whatsapp'))`, telegram: eCasa(["t.me", "telegram.me"]), instagram: "(a.link ~* 'instagram[.]com' or a.cta ~* 'instagram')", formulario: "(a.dominio = '' and a.cta ~* 'sign ?up|inscr|cadastr|regist|get quote|or[çc]amento')", loja: `(${eCasa(["myshopify.com", "nuvemshop.com.br", "lojaintegrada.com.br", "shopee.com.br", "mercadolivre.com.br", "aliexpress.com", "amazon.com"])} or a.link ~* '/products?/')`, app: eCasa(["play.google.com", "apps.apple.com", "itunes.apple.com"]), pagamento: `(${eCasa(["hotmart.com", "kiwify.com.br", "eduzz.com", "monetizze.com.br", "braip.com", "ticto.com.br", "ticto.app", "cakto.com.br", "kirvano.com", "clickbank.net", "gumroad.com"])} or a.link ~* '(checkout|/pay)')`, site: `(a.dominio <> '' and not ${eCasa(["wa.me", "whatsapp.com", "m.me", "t.me", "play.google.com", "apps.apple.com"])})`, nenhum: "a.link = '' and a.dominio = ''" }
/** Quem usa estes construtores com domínio próprio reconhece-se pelo código da página. */
const CONSTRUTOR: Record<string, string> = { "lovable.app": "Lovable", "vercel.app": "Vercel", "netlify.app": "Netlify", "myshopify.com": "Shopify", "wixsite.com": "Wix", "webflow.io": "Webflow", "framer.website": "Framer", "framer.app": "Framer", "greatpages.com.br": "GreatPages", "clickfunnels.com": "ClickFunnels", "systeme.io": "Systeme", "inlead.digital": "InLead", "typeform.com": "Typeform", "wordpress.com": "WordPress" }
const ORDEM: Record<string, string> = { forca: `(case when ${CLASSE} > 0 then ${CLASSE} when a.nota >= 68 then 3.5 when a.nota > 0 then 2 else 0 end) desc, a.alcance desc nulls last, a.inicio asc nulls last`, novos: "a.inicio desc nulls last", antigos: "a.inicio asc nulls last", versoes: "greatest(a.versoes, a.variacoes) desc", alcance: "a.alcance desc nulls last", pagina: "a.total desc nulls last" }
/** Lojas onde quase todo o dropshipping vive. Um produto físico vendido numa delas conta como drop, mesmo com site próprio. */
const DROP = PLATAFORMAS.filter((x) => x.grupo === "drop" && !["shopee", "temu", "aliexpress"].includes(x.id)).map((x) => x.id)
/** Só nesta rede. O Messenger e o Marketplace são do Facebook: não contam como outra. */
const soEm = (r: string) => `a.plataformas <@ ${r === "facebook" ? "array['facebook','messenger','marketplace']" : `array['${Object.hasOwn(COLOCACOES, r) ? r : ""}']`}::text[]`
/** A mesma página com o mesmo texto conta uma só vez. A escolha faz-se depois dos filtros: assim nenhum filtro esconde o grupo inteiro, e as contas batem certo com as listas. */
const UM = "a.um"
const naRede = (r: string, junto = false) => r === "meta" ? "a.rede = 'meta'" : r === "tiktok" ? "a.rede = 'tiktok'" : r === "marketplace" ? "a.rede = 'meta' and ('marketplace' = any(a.plataformas) or a.link ~* 'facebook[.]com/marketplace')" : Object.hasOwn(COLOCACOES, r) ? `a.rede = 'meta' and '${r}' = any(a.plataformas)${junto ? "" : ` and ${soEm(r)}`}` : "true"
/** Leva a este site: no link do anúncio, nalgum passo do funil, ou feito com este construtor. */
function doSite(site: string, v: (x: unknown) => string) { const x = site.toLowerCase(), k = v(x), s = v(`%.${x.replace(/[\\%_]/g, "\\$&")}`), com = CONSTRUTOR[x]; return `(a.dominio = ${k} or a.dominio like ${s} or exists (select 1 from unnest(a.sites) z where z = ${k} or z like ${s})${com ? ` or ${v(com)} = any(a.feito)` : ""})` }
/** Cobra ou vende por esta casa: no link, ou no fim do funil. */
function daCasa(id: string, v: (x: unknown) => string) { return `a.cobra @> array[${v(id)}]::text[]` }
/** Palavras que estão em quase todos os anúncios: sozinhas não fazem um anúncio parecido com o que se procurou. */
const COMUNS = new Set("online curso cursos loja lojas oferta ofertas gratis frete entrega comprar compre venda vendas vender para com por uma dos das como mais que produto produtos site internet digital the and for with your free shop shipping course store new buy sale los las del envio tienda angola brasil portugal".split(" "))
const raras = (ps: string[]) => { const l = ps.filter((p) => p.length > 2 && !COMUNS.has(p)); return l.length ? l : ps.filter((p) => p.length > 2 || ps.length === 1) }
function monta(f: Filtro, conta: string) {
  const p: unknown[] = [], onde: string[] = [], v = (x: unknown) => `$${p.push(x)}`
  const ps = palavrasDoTexto(f.q ?? "")
  if (f.q && !ps.length) onde.push(`a.busca like ${v(`%${plano(f.q).replace(/[\\%_]/g, "\\$&")}%`)}`)
  else if (ps.length) {
    // Cada valor só entra na lista quando é mesmo usado: a base recusa os que sobram.
    const m = f.modo ?? "todas", fr = m === "ampla" ? "" : v(frase(f.q!))
    // A rede confirmou a frase exata quando a procurou, mesmo que esteja num texto que ela não mostra.
    const exata = m === "ampla" ? "" : `((a.busca like ${v(`%${ps.join("%")}%`)} and a.busca ~ ${fr}) or ${ACHADO} like ${v(`%"${ps.join(" ")}"%`)})`
    if (m === "exata") onde.push(exata)
    else if (m === "todas") onde.push(`(${exata} or ${ACHADO} ~ ${fr} or (${ps.map((p) => `(a.busca like ${v(`%${p}%`)} and a.busca ~ ${v(frase(p))})`).join(" and ")}))`)
    else onde.push(`(${raras(ps).map((p) => { const k = v(`%${p}%`); return `a.busca like ${k} or ${ACHADO} like ${k}` }).join(" or ") || "false"})`)
  }
  if (f.nicho) onde.push(`a.nichos @> array[${v(f.nicho)}]::text[]`)
  if (f.palavras?.length) { const e = algumaFrase(f.palavras); if (e) { const k = v(e); onde.push(`(a.busca ~ ${k} or ${ACHADO} ~ ${k})`) } }
  if (f.comPeca) onde.push("(a.thumb is not null or jsonb_array_length(a.media) > 0)"); if (f.semPeca) onde.push("a.thumb is null and jsonb_array_length(a.media) = 0")
  if (f.rede) onde.push(naRede(f.rede, f.tambem))
  if (f.categoria === "dropshipping") onde.push(`(a.categoria = 'dropshipping' or (a.categoria in ('fisico', 'outro') and a.cobra && ${v(DROP)}::text[]))`); else if (f.categoria) onde.push(`a.categoria = ${v(f.categoria)}`)
  if (f.paises?.length) onde.push(`a.paises && ${v(f.paises)}::text[]`)
  if (f.estado === "ativos") onde.push("a.ativo"); if (f.estado === "parados") onde.push("not a.ativo")
  if (f.formato) onde.push(`a.formato = ${v(f.formato)}`)
  if (f.dominio) onde.push(doSite(f.dominio, v))
  if (f.anunciante) { const [r, ...i] = f.anunciante.split(":"); onde.push(`a.rede = ${v(r)} and a.anunciante_id = ${v(i.join(":"))}`) }
  if (f.minDias) onde.push(`a.inicio is not null and ${DIAS} >= ${v(f.minDias)}::int`)
  if (f.maxDias != null) onde.push(`a.inicio >= current_date - ${v(f.maxDias)}::int`)
  if (f.vistoDias) onde.push(`a.visto > now() - ${v(f.vistoDias)}::int * interval '1 day'`)
  if (f.minVersoes) onde.push(`greatest(a.versoes, a.variacoes) >= ${v(f.minVersoes)}::int`)
  if (f.plataforma) onde.push(daCasa(f.plataforma, v))
  if (f.pixel) onde.push(`a.pixels @> array[${v(f.pixel)}]::text[]`)
  if (f.tela) onde.push(f.tela === "feed" ? "a.tela in ('retrato', 'quadrado')" : `a.tela = ${v(f.tela)}`)
  if (f.minAlcance) onde.push(`a.alcance >= ${v(f.minAlcance)}::int`)
  if (f.link) { const k = chaveOferta(f.link), d = dominioDe(f.link), e = (s: string) => s.replace(/[\\%_]/g, "\\$&"); onde.push(`(${[...(k ? [`a.oferta = ${v(k)}`, `a.oferta like ${v(e(k) + "/%")}`] : []), ...(d && !ALUGADAS.test(d) ? [`a.dominio = ${v(d)}`, `a.dominio like ${v(`%.${e(d)}`)}`] : []), "false"].join(" or ")})`) }
  if (f.multi) onde.push("a.oferta <> '' and not a.afiliado and exists(select 1 from ads z where z.oferta = a.oferta and z.ativo and (z.rede, z.anunciante_id) <> (a.rede, a.anunciante_id) and z.anunciante_id <> '')")
  if (f.nivel) { const n = f.nivel.split(",").map((x) => (x === "sem" ? 0 : CLASSES.findIndex((c) => c.id === x) + 1 || -1)); onde.push(`${CLASSE} = any(${v(n)}::int[])`) }
  if (f.semBloqueados) onde.push(`not exists(select 1 from bloqueados b where b.conta = ${v(conta)} and b.rede = a.rede and b.anunciante_id = a.anunciante_id)`)
  if (f.minTotal) onde.push(`coalesce(a.total, 0) >= ${v(f.minTotal)}::int`)
  if (f.idioma) onde.push(`a.idioma = ${v(f.idioma)}`)
  if (f.destino && DESTINO[f.destino]) onde.push(DESTINO[f.destino])
  if (f.minPontos) onde.push(FORTES)
  if (f.ids) onde.push(`a.id = any(${v(f.ids)}::text[])`)
  if (f.guardados) onde.push(`exists(select 1 from guardados g where g.ad = a.id and g.conta = ${v(conta)}${f.pasta ? ` and g.pasta = ${v(f.pasta)}` : ""})`)
  if (f.vigia) onde.push(`exists(select 1 from novidades n join vigias w on w.id = n.vigia where n.ad = a.id and n.vigia = ${v(f.vigia)} and w.conta = ${v(conta)})`)
  return { p, v, w: onde.length ? `where ${onde.join(" and ")}` : "", chave: f.unicos ? UM : "a.id" }
}
const DIMENSOES = { tela: "array[case when a.tela in ('retrato', 'quadrado') then 'feed' when a.tela in ('vertical', 'horizontal') then a.tela else '' end]", plataforma: "a.cobra", feito: "a.feito", pais: "a.paises", formato: "array[a.formato]", dominio: "array(select distinct z from unnest(a.dominio || a.sites) z)", anunciante: "array[a.rede || ':' || a.anunciante_id]", categoria: `array[a.categoria] || case when a.categoria in ('fisico', 'outro') and a.cobra && '{${DROP.join(",")}}'::text[] then array['dropshipping'] else '{}'::text[] end` }
/** Conta na base, com a mesma regra da lista que cada linha abre. */
export async function contarPor(f: Filtro, conta: string, d: keyof typeof DIMENSOES, max = 6): Promise<{ k: string; n: number; nome: string }[]> {
  const { p, v, w, chave } = monta(d === "anunciante" ? { ...f, unicos: false } : f, conta)
  const l = await q<{ k: string; n: number; nome: string }>(`select k, count(distinct ${chave})::int as n, max(a.anunciante) as nome ${VISTA} cross join lateral unnest(${DIMENSOES[d]}) k ${w ? `${w} and` : "where"} k <> '' and k !~ ':$' group by k order by n desc, k limit ${v(max)}::int`, p)
  // O filtro por site e por casa de venda conta também os passos do funil: os números daqui contam da mesma maneira.
  if (d !== "dominio" && d !== "plataforma") return l
  const c = await contarVenda(f, conta, d === "dominio" ? { sites: l.map((x) => x.k) } : { casas: l.map((x) => x.k) }); return l.map((x) => ({ ...x, n: c[x.k] ?? x.n })).sort((a, b) => b.n - a.n)
}
/** Quantos anúncios há em cada nicho, com os outros filtros. */
export async function contarNichos(f: Filtro, conta: string, l: { id: string; palavras: string[] }[]): Promise<Record<string, number>> {
  const { p, w, chave } = monta({ ...f, palavras: undefined, nicho: undefined }, conta), m = new Map((await q<{ c: string; n: number }>(`select c, count(distinct ${chave})::int as n ${VISTA} cross join unnest(a.nichos) c ${w} group by c`, p)).map((x) => [x.c, x.n])); return Object.fromEntries(l.map((x) => [x.id, m.get(x.id) ?? 0]))
}
/** Primeiro a frase exata. Só se não houver nenhuma se passa a todas as palavras, e só depois às parecidas. */
export async function modoDe(f: Filtro): Promise<Modo> {
  for (const m of ["exata", "todas"] as Modo[]) { const { p, w } = monta({ ...f, modo: m }, ""); if ((await q(`select exists(select 1 ${VISTA} ${w}) as x`, p))[0].x) return m } return "ampla"
}
/** Quantos anúncios há em cada casa de venda ou em cada site, com os outros filtros. A mesma regra da lista. */
export async function contarVenda(f: Filtro, conta: string, o: { casas?: string[]; sites?: string[] }): Promise<Record<string, number>> {
  const { p, v, w, chave } = monta({ ...f, ...(o.casas ? { plataforma: "" } : { dominio: "" }) }, conta), l = o.casas ?? o.sites ?? []; if (!l.length) return {}
  if (o.casas) { const r = await q<{ c: string; n: number }>(`select c, count(distinct ${chave})::int as n ${VISTA} cross join unnest(a.cobra) c ${w} group by c`, p), m = new Map(r.map((x) => [x.c, x.n])); return Object.fromEntries(l.map((x) => [x, m.get(x) ?? 0])) }
  const r = (await q(`select ${l.map((x, i) => `count(distinct ${chave}) filter (where ${o.casas ? daCasa(x, v) : doSite(x, v)})::int as c${i}`).join(", ")} ${VISTA} ${w}`, p))[0]; return Object.fromEntries(l.map((x, i) => [x, r[`c${i}`] as number]))
}
/** Os números grandes do Painel e do Relatório, numa só pergunta. */
export async function resumir(f: Filtro, conta: string) {
  const { p, w, chave } = monta({ ...f, estado: "" }, conta), c = (s: string, n: string) => `count(distinct ${chave}) filter (where ${s})::int as "${n}"`
  return (await q(`select ${[["true", "tudo"], ["a.ativo", "ativos"], ["not a.ativo", "parados"], ...CLASSES.map((c, i) => [`a.ativo and ${CLASSE} = ${i + 1}`, c.id]), [`a.ativo and ${CLASSE} = 0`, "sem"], [`a.ativo and ${CLASSE} >= 5`, "vencedores"], ["a.ativo and a.inicio >= current_date - 7", "novo-7"], ["a.ativo and a.inicio >= current_date - 30", "novo-30"], [`a.ativo and a.inicio is not null and ${DIAS} >= 30`, "mais-30"], [`a.ativo and a.inicio is not null and ${DIAS} >= 90`, "mais-90"]].map(([s, n]) => c(s, n)).join(", ")} ${VISTA} ${w}`, p))[0] as Record<string, number>
}
/** Quantos há em cada país e em cada região, com os outros filtros aplicados. Evita escolher às cegas. */
export async function contarPaises(f: Filtro, conta: string, regioes: { id: string; paises: string[] }[]): Promise<{ paises: Record<string, number>; regioes: Record<string, number> }> {
  const { p, v, w, chave } = monta({ ...f, paises: undefined }, conta), rs = regioes.filter((r) => r.paises.length)
  const [a, b] = await Promise.all([q<{ c: string; n: number }>(`select c, count(distinct ${chave})::int as n ${VISTA} cross join unnest(a.paises) c ${w} group by c`, [...p]), (() => { const s = `select count(distinct ${chave})::int as r_todas${rs.map((r, i) => `, count(distinct ${chave}) filter (where a.paises && ${v(r.paises)}::text[])::int as r${i}`).join("")} ${VISTA} ${w}`; return q(s, p) })()])
  return { paises: Object.fromEntries(a.map((x) => [x.c, x.n])), regioes: { todas: b[0].r_todas, ...Object.fromEntries(rs.map((r, i) => [r.id, b[0][`r${i}`]])) } }
}
/** Quantos há em cada rede, com os mesmos filtros. Uma só pergunta à base, em vez de uma por rede. */
export async function contarRedes(f: Filtro, conta: string, redes: string[]): Promise<{ so: Record<string, number>; junto: Record<string, number> }> {
  const { p, w, chave } = monta({ ...f, rede: "" }, conta), r = (await q(`select ${redes.flatMap((x, i) => [`count(distinct ${chave}) filter (where ${naRede(x)})::int as s${i}`, `count(distinct ${chave}) filter (where ${naRede(x, true)})::int as j${i}`]).join(", ")} ${VISTA} ${w}`, p))[0]
  return { so: Object.fromEntries(redes.map((x, i) => [x, r[`s${i}`]])), junto: Object.fromEntries(redes.map((x, i) => [x, r[`j${i}`]])) }
}
/** Com uma pesquisa, sobe primeiro a página com esse nome, depois quem tem a frase no título. Na pesquisa ampla, quem tem mais palavras. */
function perto(f: Filtro, v: (x: unknown) => string) {
  // Ao abrir: vencedores que vendem alguma coisa, nas línguas que se leem por cá. O resto continua na lista, mais abaixo.
  if (f.montra) return `(${CLASSE} >= 5 or a.nota >= 68) desc, (case when a.cobra <> '{}' then 2 else 0 end + case when a.categoria <> 'outro' then 2 else 0 end + case when a.idioma in ('pt', 'en', 'es') then 3 else 0 end) desc, a.alcance desc nulls last, `
  const ps = palavrasDoTexto(f.q ?? ""); if (!ps.length || (f.ordem && f.ordem !== "forca")) return ""
  const t = (c: string) => `translate(lower(${c}), '${DE}', '${PARA}')`, k = v(frase(f.q!)); return `(${t("a.anunciante")} = ${v(plano(f.q!.trim()))}) desc, ${f.modo === "ampla" ? `(${raras(ps).map((p) => `(a.busca ~ ${v(frase(p))})::int`).join(" + ")}) desc, ` : ""}(${t("a.anunciante")} ~ ${k} or ${t("a.titulo")} ~ ${k}) desc, `
}
/** Pesquisa na biblioteca própria. Tudo o que vem de fora entra como parâmetro. */
export async function procurar(f: Filtro, conta = "", contado?: Promise<number>): Promise<{ ads: Ad[]; total: number }> {
  const { p, v, w, chave } = monta(f, conta), por = Math.min(f.por ?? 24, 2000), antes = [...p]
  const soma = contado ?? q(`select count(distinct ${chave})::int as n ${VISTA} ${w}`, antes).then((r) => r[0].n as number)
  // Primeiro escolhem-se as linhas só com o que faz falta para ordenar; os textos e as contagens vêm depois, só para as que se mostram.
  const eu = v(conta), chama = f.ordem ?? "forca", ordem = `${f.comPrimeiro ? "(a.thumb is not null or jsonb_array_length(a.media) > 0) desc, " : ""}${perto(f, v)}${ORDEM[chama] ?? ORDEM.forca}, a.id`, leve = `a.id, a.rede, a.inicio, a.fim, a.ativo, a.ativo_em, a.visto, a.nota, a.alcance, a.versoes, a.variacoes, a.anunciante, a.titulo, a.cobra, a.categoria, a.idioma${f.comPrimeiro ? ", a.thumb, a.media" : ""}${f.q ? ", a.busca" : ""}${chama === "pagina" ? ", a.total" : ""}`
  const lista = q<Ad>(`with z as materialized (select a.id, row_number() over (order by ${ordem}) as pos ${f.unicos ? `from (select ${leve}, row_number() over (partition by ${chave} order by a.ativo desc, a.versoes desc, a.id) as vez ${VISTA} ${w}) a where a.vez = 1` : `${VISTA} ${w}`} order by pos limit ${v(por + (f.espia ?? 0))}::int offset ${v(Math.max(0, (f.pagina ?? 1) - 1) * por)}::int)
    select ${COLUNAS}, exists(select 1 from guardados g where g.ad = a.id and g.conta = ${eu}) as guardado ${VISTA} join z on z.id = a.id where a.id in (select id from z) order by z.pos`, p)
  const [ads, total] = await Promise.all([lista, soma]); return { ads, total }
}
export const umAd = async (id: string, conta = "") => (await procurar({ ids: [id], por: 1 }, conta)).ads[0] as Ad | undefined
/** Imagens parecidas: quantos dos 64 pontos da impressão digital são diferentes. */
export async function parecidos(hash: string, max = 10, menos = "") { const r = await q<{ id: string; dif: number }>("select id, dif from (select id, bit_count((hash # $1::bigint)::bit(64))::int as dif from ads where hash is not null and id <> $3) t where dif <= $2::int order by dif limit 60", [hash, max, menos]); const { ads } = await procurar({ ids: r.map((x) => x.id), por: 60 }); const d = new Map(r.map((x) => [x.id, x.dif])); return ads.map((a) => ({ ...a, igual: Math.round(100 - (d.get(a.id)! / 64) * 100) })).sort((a, b) => b.igual - a.igual) }
/** Todas as versões do mesmo anúncio: a mesma coleção, o mesmo texto, a mesma imagem ou o mesmo destino, sempre da mesma página. */
export async function versoesDe(id: string, conta = ""): Promise<Ad[]> {
  const r = await q("select b.id from ads a join ads b on b.rede = a.rede and b.anunciante_id = a.anunciante_id and a.anunciante_id <> '' where a.id = $1 and (b.id = a.id or (a.colecao <> '' and b.colecao = a.colecao) or (length(a.texto) > 20 and b.texto = a.texto) or (a.link <> '' and split_part(b.link, '?', 1) = split_part(a.link, '?', 1)) or (a.hash is not null and b.hash is not null and bit_count((a.hash # b.hash)::bit(64)) <= 6)) order by (b.id = a.id) desc, b.inicio desc nulls last limit 60", [id])
  const ids = r.length ? r.map((x) => x.id as string) : [id], { ads } = await procurar({ ids, por: 60 }, conta); return ids.map((x) => ads.find((a) => a.id === x)).filter((a): a is Ad => !!a)
}

interface Operacao { oferta: string; anuncios: number; paginas: number; pontos: number; dias: number | null; nomes: string[]; redes: string[]; paises: string[]; ids: string[] }
/** O mesmo destino anunciado por páginas diferentes: é a mesma operação a escalar com várias contas. Ligações de afiliado não contam. */
export async function operacoes(o: { paises?: string[]; rede?: string; max?: number; mesma?: boolean } = {}): Promise<Operacao[]> {
  const p: unknown[] = [], v = (x: unknown) => `$${p.push(x)}`, onde = ["a.oferta <> ''", "not a.afiliado", "a.ativo", "a.anunciante_id <> ''"]
  if (o.paises?.length) onde.push(`a.paises && ${v(o.paises)}::text[]`); if (o.rede === "tiktok" || o.rede === "meta") onde.push(`a.rede = '${o.rede}'`); else if (o.rede && Object.hasOwn(COLOCACOES, o.rede)) onde.push(`${v(o.rede)} = any(a.plataformas) and ${soEm(o.rede)}`)
  return q<Operacao>(`select a.oferta, count(*)::int as anuncios, count(distinct a.rede || a.anunciante_id)::int as paginas, max(${CLASSE})::int as pontos, max(${DIAS})::int as dias, (array_agg(distinct a.anunciante))[1:6] as nomes, (select array_agg(distinct r) from ads y, unnest(y.plataformas) r where y.oferta = a.oferta) as redes, (select array_agg(distinct c) from ads y, unnest(y.paises) c where y.oferta = a.oferta) as paises, (array_agg(a.id order by ${CLASSE} desc))[1:4] as ids ${VISTA} where ${onde.join(" and ")} group by a.oferta having ${o.mesma ? "count(distinct a.rede || a.anunciante_id) = 1 and count(*) > 1" : "count(distinct a.rede || a.anunciante_id) > 1"} order by pontos desc, paginas desc, a.oferta limit ${v(o.max ?? 40)}::int`, p)
}
interface Vendedor { pixel: string; anuncios: number; paginas: number; ofertas: string[]; pontos: number; dias: number | null; nomes: string[]; redes: string[]; paises: string[]; ids: string[] }
/** O mesmo pixel em sites ou páginas diferentes: é o mesmo vendedor, ainda que mude de nome, de domínio e de produto. */
export async function vendedores(rede = ""): Promise<Vendedor[]> {
  const p: unknown[] = [], v = (x: unknown) => `$${p.push(x)}`, onde = ["a.ativo", "a.anunciante_id <> ''"]; if (rede === "tiktok" || rede === "meta") onde.push(`a.rede = '${rede}'`); else if (rede && Object.hasOwn(COLOCACOES, rede)) onde.push(`${v(rede)} = any(a.plataformas) and ${soEm(rede)}`)
  const l = await q<Vendedor>(`select px as pixel, count(*)::int as anuncios, count(distinct a.rede || a.anunciante_id)::int as paginas, (array_agg(distinct a.oferta) filter (where a.oferta <> ''))[1:6] as ofertas, max(${CLASSE})::int as pontos, max(${DIAS})::int as dias, (array_agg(distinct a.anunciante))[1:6] as nomes, (select array_agg(distinct r) from ads y, unnest(y.plataformas) r where px = any(y.pixels)) as redes, (select array_agg(distinct c) from ads y, unnest(y.paises) c where px = any(y.pixels)) as paises, (array_agg(a.id order by ${CLASSE} desc))[1:4] as ids ${VISTA} cross join unnest(a.pixels) px where ${onde.join(" and ")} group by px having count(distinct a.rede || a.anunciante_id) > 1 or count(distinct nullif(a.oferta, '')) > 1 order by pontos desc, paginas desc, px limit 80`, p)
  // O mesmo vendedor costuma ter o pixel da Meta, o do TikTok e o do Google nas mesmas páginas: mostra-se uma vez.
  const visto = new Set<string>(); return l.sort((a, b) => Number(b.pixel.startsWith("Meta")) - Number(a.pixel.startsWith("Meta"))).filter((x) => { const k = [...x.ids].sort().join(); return visto.has(k) ? false : !!visto.add(k) }).sort((a, b) => b.pontos - a.pontos || b.paginas - a.paginas).slice(0, 40)
}
/** Outras páginas com a mesma oferta: o mesmo destino, a mesma imagem, ou o mesmo pixel nas duas páginas de venda. */
export async function irmaos(id: string, conta = ""): Promise<(Ad & { razao: string })[]> {
  const r = await q<{ id: string; razao: string; o: number }>(`with eu as (select * from ads where id = $1), px as (select x from eu join inspecoes i on i.url in (eu.link, 'tel:' || eu.link), jsonb_array_elements_text(case when jsonb_typeof(i.dados->'pixels') = 'array' then i.dados->'pixels' else '[]' end) x)
    select z.id, 'O mesmo link' as razao, 1 as o from eu join ads z on z.oferta = eu.oferta and eu.oferta <> '' where (z.rede, z.anunciante_id) <> (eu.rede, eu.anunciante_id)
    union all select z.id, 'A mesma imagem', 2 from eu join ads z on z.hash is not null and bit_count((z.hash # eu.hash)::bit(64)) <= 6 where (z.rede, z.anunciante_id) <> (eu.rede, eu.anunciante_id)
    union all select z.id, 'O mesmo pixel', 3 from eu, ads z join inspecoes j on j.url in (z.link, 'tel:' || z.link) where z.link <> '' and (z.rede, z.anunciante_id) <> (eu.rede, eu.anunciante_id) and jsonb_typeof(j.dados->'pixels') = 'array' and exists(select 1 from px where j.dados->'pixels' ? px.x) limit 60`, [id])
  const m = new Map<string, string>(); for (const x of r.sort((a, b) => a.o - b.o)) if (!m.has(x.id)) m.set(x.id, x.razao); if (!m.size) return []
  return (await procurar({ ids: [...m.keys()], por: 24 }, conta)).ads.map((a) => ({ ...a, razao: m.get(a.id)! }))
}
export const evolucao = (id: string) => q<{ dia: string; versoes: number; alcance: number | null; ativo: boolean; classe: number | null }>("select dia::text, versoes, alcance, ativo, classe from historico where ad = $1 order by dia", [id])
