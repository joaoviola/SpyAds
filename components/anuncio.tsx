import type { Ad } from "@/lib/ads"
import { nivel } from "@/lib/classificar"
import { CATEGORIAS } from "@/lib/classificar"
import { nomePais } from "@/lib/regioes"
import { mediaBoa } from "@/lib/media-boa"
import { Baixar, Guardar, Imagens, Mais, Tocar, VerFunil } from "./cartao"
import { Ic } from "./icones"
import Link from "next/link"
import { posicao, type Certeza } from "@/lib/posicao"
import { CalendarDays, ChartNoAxesCombined, CircleCheck, CircleMinus, Eye, Globe, Layers, PanelsTopLeft, Share2, ThumbsUp, Users, Wallet } from "lucide-react"
import { FALTA, metricas, type IdMetrica } from "@/lib/metricas"
export { mediaBoa }
const REDES: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", messenger: "Messenger", audience_network: "Audience Network", marketplace: "Marketplace", whatsapp: "WhatsApp", threads: "Threads", tiktok: "TikTok" }
export const redes = (l: string[]) => l.map((x) => REDES[x] ?? x)
export const num = (n: number) => n.toLocaleString("pt-PT")
export const dias = (n: number | null) => (n == null ? "data desconhecida" : n === 0 ? "começou hoje" : n === 1 ? "1 dia" : `${num(n)} dias`)
const SINAL: Record<string, [string, string]> = { facebook: ["Facebook", "Facebook"], instagram: ["Instagram", "Instagram"], tiktok: ["MusicNote", "TikTok"], messenger: ["Send", "Messenger"], whatsapp: ["Message", "WhatsApp"], threads: ["AlternateEmail", "Threads"], audience_network: ["Hub", "Audience Network"], marketplace: ["Storefront", "Marketplace"] }
/** A classificação pelo tempo no ar. Só os vencedores têm contorno a brilhar, e só o contorno mexe. */
export function Selo({ p, grande }: { p: number; grande?: boolean }) { const n = nivel(p); return <span title={n.dias} className={`selo selo-${n.id} ${grande ? "h-8 px-3 text-[15px]" : "h-6 px-2 text-[13px]"}`}>{p >= 5 ? <Ic n="LocalFireDepartment" className="size-4" /> : null}{n.nome}</span> }
export const bordo = (p: number) => (p >= 5 ? `cor-${nivel(p).id}` : "")
export const ICONES: Record<IdMetrica, any> = { gostos: ThumbsUp, partilhas: Share2, visualizacoes: Eye, impressoes: ChartNoAxesCombined, alcance: Users, investimento: Wallet, variacoes: Layers }
/** Só os números que a fonte deu. O que ela não publica não ocupa lugar. */
function Numeros({ a }: { a: Ad }) {
  const l = metricas(a).filter((m) => m.v && m.id !== "variacoes"), N = (I: any, v: string, t: string, falta = false, k = t) => <li key={k} title={t} className={`flex items-center gap-1 whitespace-nowrap ${falta ? "text-muted-foreground" : ""}`}><I className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /><b className={falta ? "font-normal" : ""}>{v}</b><span className="sr-only">{t}</span></li>
  return <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]">{N(CalendarDays, a.dias == null ? "n/d" : a.dias === 0 ? "hoje" : `${num(a.dias)} d`, a.dias == null ? `Dias no ar: ${FALTA}` : a.ativo ? "dias no ar" : "dias que correu", a.dias == null)}{l.map((m) => N(ICONES[m.id], m.curto ?? "n/d", `${m.nome}: ${m.v ? `${m.v} (${m.origem})` : FALTA}`, !m.v, m.id))}{(a.total ?? 0) > 1 ? N(PanelsTopLeft, num(a.total!), "anúncios desta página") : null}</ul>
}
/** A fotografia de perfil verdadeira. Quando a rede não a dá, fica o símbolo da rede: nunca uma letra inventada. */
export const Perfil = ({ a, className = "size-10" }: { a: Pick<Ad, "tem_foto" | "rede" | "anunciante_id" | "plataformas">; className?: string }) => a.tem_foto ? <img src={`/api/foto?id=${encodeURIComponent(`${a.rede}:${a.anunciante_id}`)}`} alt="" loading="lazy" className={`${className} shrink-0 rounded-full border object-cover`} /> : <span className={`${className} grid shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground`} aria-hidden="true"><Ic n={SINAL[a.rede === "tiktok" ? "tiktok" : a.plataformas[0] ?? "facebook"]?.[0] ?? "Facebook"} className="size-5" /></span>
export const Sinais = ({ a, rede }: { a: Pick<Ad, "plataformas" | "rede">; rede?: string }) => <ul aria-label="Plataformas" className="flex items-center gap-1.5">{[...(a.plataformas.length ? a.plataformas : a.rede === "tiktok" ? ["tiktok"] : [])].sort((x, y) => Number(y === rede) - Number(x === rede)).map((x) => SINAL[x] ? <li key={x} title={SINAL[x][1]}><Ic n={SINAL[x][0]} className="size-[18px]" /><span className="sr-only">{SINAL[x][1]}</span></li> : null)}</ul>
export const diaCerto = (s: string) => s.slice(0, 10).split("-").reverse().join("/")
export const idBiblioteca = (a: Pick<Ad, "id">) => a.id.slice(a.id.indexOf(":") + 1)
export const Estado = ({ ativo }: { ativo: boolean }) => <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-bold ${ativo ? "bg-verde/15 text-verde-letra" : "bg-secondary text-muted-foreground"}`}>{ativo ? <CircleCheck className="size-4" aria-hidden="true" /> : <CircleMinus className="size-4" aria-hidden="true" />}{ativo ? "Ativo" : "Parado"}</span>
/** O mesmo que a biblioteca oficial mostra: quem anuncia, estado, plataformas, data e identificação. */
function Cabeca({ a, h, n, rede }: { a: Ad; h: string; n?: number; rede?: string }) {
  return <header className="grid grid-cols-[minmax(0,1fr)] gap-2 border-b p-3.5"><div className="flex items-center gap-2.5"><Perfil a={a} /><div className="min-w-0 flex-1"><h3 className="truncate text-base leading-tight font-bold"><Link prefetch={false} href={h} className="hover:text-primary">{n ? <span className="font-semibold text-muted-foreground tabular-nums">{n}. </span> : null}{a.anunciante || "Anunciante"}</Link></h3><p className="text-sm font-medium text-muted-foreground">Patrocinado</p></div><Mais id={a.id} nome={a.anunciante} /></div>
    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5"><Estado ativo={a.ativo} /><Sinais a={a} rede={rede} /></div>
    <p className="text-sm">{a.inicio ? <>{a.ativo ? "Publicado desde" : "Publicado a"} <b className="tabular-nums">{diaCerto(a.inicio)}</b></> : <span className="text-muted-foreground">Data não disponibilizada</span>}</p>
    <p className="flex min-w-0 gap-1 text-sm text-muted-foreground" title="Identificação da biblioteca"><span>ID</span><a href={a.biblioteca} target="_blank" rel="noreferrer noopener" className="truncate tabular-nums hover:underline" aria-label={`Identificação da biblioteca ${idBiblioteca(a)}, abrir na biblioteca oficial`}>{idBiblioteca(a)}</a></p></header>
}
/** Onde o anúncio passa: a rede é confirmada, o sítio dentro dela é provável e diz-se. */
export function Posicionamento({ l }: { l: Ad[] }) {
  const p = posicao(l), T: Record<Certeza, [string, string]> = { confirmado: ["Confirmado", "bg-verde/15 text-verde-letra"], provavel: ["Provável", "bg-primary/12 text-primary-letra"], menos: ["Menos provável", "text-muted-foreground"], sem: ["Por ver", "text-muted-foreground"] }
  return <section className="grid gap-4" aria-label="Posicionamento"><div><h3 className="text-lg font-bold">Onde está a rodar</h3>{p.resumo ? <p className="mt-1 text-xl font-bold">{p.resumo}</p> : null}{p.prova ? <p className="text-[15px] text-muted-foreground">Lido em {p.prova}.</p> : null}</div>
    <ul className="grid gap-3 sm:grid-cols-2">{p.redes.map((r) => <li key={r.rede} className="rounded-xl border p-4"><p className="flex items-center gap-2 font-bold"><Ic n={SINAL[r.rede][0]} className="size-5" />{SINAL[r.rede][1]}</p><ul className="mt-2 grid gap-1.5">{r.lugares.map((x) => <li key={x.nome} className="flex items-center justify-between gap-3"><span className={x.c === "menos" ? "text-muted-foreground" : "font-semibold"}>{x.nome}</span><span className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${T[x.c][1]}`}>{T[x.c][0]}</span></li>)}</ul></li>)}</ul>
    <p className="max-w-2xl text-[15px] text-muted-foreground">As redes são confirmadas pela biblioteca oficial. Nenhuma rede publica se o anúncio passa no feed, nos Stories ou nos Reels: “provável” é a leitura do Farejo pela forma das peças.</p></section>
}
/** Quantas vezes roda e com quantos criativos: o sinal que mais conta, por isso tem cor própria. */
export const VARIA = "bg-[#ffb020] text-[#1f1500]", VARIA1 = "bg-[#ffb020]/20 text-foreground"
/** A Meta não envia a imagem por esta porta: mostra-se o anúncio tal como foi escrito, em vez de um quadrado vazio. */
const Escrito = ({ a }: { a: Ad }) => { const t = a.texto || (/^[\w.-]+\.\w{2,}$/.test(a.titulo) ? "" : a.titulo), falta = a.rede === "meta" && !a.media?.length; return <div className="flex size-full min-w-0 flex-col bg-card p-4 pt-14 text-left"><p className="line-clamp-[8] min-h-0 text-[15px] leading-snug break-words whitespace-pre-line">{t || "Este anúncio não tem texto."}</p>{a.texto && a.titulo && a.titulo !== a.texto ? <div className="mt-auto shrink-0 rounded-lg bg-secondary px-2.5 py-2"><p className="line-clamp-2 text-[15px] leading-snug font-bold">{a.titulo}</p></div> : null}{falta ? <p className={`${a.texto && a.titulo ? "mt-2" : "mt-auto"} shrink-0 text-[13px] text-muted-foreground`}>A trazer a imagem ou o vídeo</p> : null}</div> }
export function Capa({ a, className = "", src, limpa }: { a: Pick<Ad, "id" | "tem_thumb" | "texto" | "titulo" | "formato" | "anunciante">; className?: string; src?: string; limpa?: boolean }) {
  return <div className={`relative grid place-items-center overflow-hidden bg-secondary ${className}`}>{a.tem_thumb ? <img src={src ?? `/api/miniatura?id=${encodeURIComponent(a.id)}`} alt={`Imagem do anúncio de ${a.anunciante}`} loading="lazy" decoding="async" className="size-full object-cover" /> : limpa ? null : <Escrito a={a as Ad} />}{a.formato === "video" && a.tem_thumb && !limpa ? <span className="absolute grid size-12 place-items-center rounded-full bg-black/60 text-white"><Ic n="PlayArrow" className="size-6" /></span> : null}</div>
}
export const baixavel = (a: Ad) => a.media.findIndex((m) => mediaBoa(m.url))
/** Só os países que a rede confirmou. Quando não se sabe, diz-se. */
export const vistoEm = (a: Pick<Ad, "paises" | "rede">) => a.paises.length ? `Visto em ${a.paises.slice(0, 2).map(nomePais).join(", ")}${a.paises.length > 2 ? ` e mais ${a.paises.length - 2}` : ""}` : a.rede === "tiktok" ? "Visto na Europa, país por confirmar" : "País por confirmar"
const PILULA = "inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 text-[15px] font-semibold", SO = "grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground", ETIQUETA = "absolute right-2.5 bottom-2.5 rounded-full px-2.5 py-0.5 text-[13px] font-bold"
const onde = (a: Ad) => a.rede === "tiktok" ? "" : /^Provavelmente (só )?(.+)$/.exec(posicao([a]).resumo)?.[2]?.replace(/^./, (c) => c.toUpperCase()) ?? ""
export function Anuncio({ a, extra, lugar, n, rede }: { a: Ad; extra?: string; lugar?: number; n?: number; rede?: string }) {
  const m = baixavel(a), v = a.media.findIndex((x) => x.tipo === "video" && mediaBoa(x.url)), destino = a.link || (a.dominio ? `https://${a.dominio}` : ""), h = `/anuncio/${encodeURIComponent(a.id)}`
  return <article className={`cartao flex flex-col overflow-hidden rounded-2xl border bg-card ${bordo(a.pontos)}`}>
    <Cabeca a={a} h={h} n={n} rede={rede} />
    <div className="relative"><Capa a={a.tem_thumb || v >= 0 || m < 0 ? a : { ...a, tem_thumb: true }} src={a.tem_thumb || v >= 0 || m < 0 ? undefined : `/api/media?id=${encodeURIComponent(a.id)}&n=${m}`} limpa={v >= 0} className="aspecto" />{v < 0 ? <Link prefetch={false} href={h} tabIndex={-1} aria-hidden="true" className="absolute inset-0" /> : null}{v >= 0 ? <Tocar src={`/api/media?id=${encodeURIComponent(a.id)}&n=${v}`} nome={a.anunciante} capa={a.tem_thumb ? undefined : a.id} /> : null}
      <div className="absolute top-2.5 right-2.5"><Selo p={a.pontos} /></div>
      {lugar ? <span className="absolute -bottom-1.5 left-2.5 text-7xl leading-[.95] font-extrabold text-white tabular-nums [text-shadow:0_2px_10px_rgba(0,0,0,.75)]">{lugar}</span> : null}
      {a.ativo && a.dias != null && a.dias <= 7 ? <span className={`${ETIQUETA} bg-white text-[#14151a]`}>Novo</span> : null}</div>
    <Link prefetch={false} href={`${h}#versoes`} title="O mesmo anúncio com criativos diferentes, ou o mesmo criativo com textos diferentes" className={`flex min-h-11 items-center gap-2 border-b px-3.5 text-[15px] font-bold outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-inset ${a.versoes > 1 ? VARIA : VARIA1}`}><Layers className="size-[18px] shrink-0" aria-hidden="true" />{a.versoes > 1 ? `A rodar ${num(a.versoes)} vezes` : "A rodar 1 vez"}{a.versoes > 1 && a.criativos > 1 ? <span className="ml-auto truncate font-bold">{num(a.criativos)} criativos</span> : a.versoes > 1 && a.textos > 1 ? <span className="ml-auto truncate font-bold">{num(a.textos)} textos</span> : null}</Link>
    <div className="flex flex-1 flex-col gap-2.5 p-3.5">
      <p className="line-clamp-2 min-h-[2.75rem] text-[15px] leading-snug font-semibold">{a.titulo || a.texto || a.dominio || "Sem texto"}</p>
      {extra ? <p className="text-[15px] font-semibold text-primary">{extra}</p> : null}
      <p className="flex min-w-0 items-center gap-1.5 text-[15px] text-muted-foreground" title={a.paises.map(nomePais).join(", ")}><Globe className="size-4 shrink-0" aria-hidden="true" /><span className="truncate">{vistoEm(a)}</span></p>
      <Numeros a={a} />
      <p className="flex min-w-0 flex-wrap gap-1.5 text-[13px]"><span className="rounded-md bg-secondary px-2 py-0.5 font-semibold">{CATEGORIAS[a.categoria]}</span>{onde(a) ? <span title="Posicionamento provável, lido pela forma da peça" className="rounded-md bg-primary/10 px-2 py-0.5 font-semibold">{onde(a)}</span> : null}{(a.palavras ?? []).slice(0, 2).map((k) => <span key={k} title="Palavra que o encontrou" className="max-w-full truncate rounded-md border px-2 py-0.5">{k}</span>)}</p>
      <div className="mt-auto grid gap-2"><VerFunil id={a.id} nome={a.anunciante} link={a.link} />
        <div className="flex items-center gap-1"><Baixar id={a.id} n={m} original={a.biblioteca} className={`${PILULA} mr-auto bg-secondary hover:bg-primary hover:text-primary-foreground`} />{destino ? <><a href={destino} target="_blank" rel="noreferrer noopener" title="Visitar a página" aria-label="Visitar a página" className={SO}><Ic n="OpenInNew" className="size-5" /></a><a href={`/modelar?${new URLSearchParams({ url: destino, nome: (a.titulo || a.anunciante).slice(0, 120), ad: a.id })}`} data-pode="modelar" title="Modelar a página" aria-label="Modelar a página" className={SO}><Ic n="DesignServices" className="size-5" /></a></> : null}<Guardar id={a.id} ja={a.guardado} /></div></div>
    </div>
  </article>
}
export const Grelha = ({ ads, extra, lugares, desde, rede }: { ads: Ad[]; extra?: (a: Ad) => string; lugares?: boolean; desde?: number; rede?: string }) => <><Imagens ids={ads.filter((a) => a.rede === "meta" && (!a.media.length || !a.tem_foto)).map((a) => a.id)} /><div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-5">{ads.map((a, i) => <Anuncio key={a.id} a={a} rede={rede} extra={extra?.(a)} lugar={lugares ? (desde ?? 1) + i : undefined} n={desde && !lugares ? desde + i : undefined} />)}</div></>
