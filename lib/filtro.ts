import "server-only"
import { modoDe, type Filtro, type Modo } from "./ads"
import { CATEGORIAS } from "./classificar"
import { ler } from "./db"
import { PADRAO, paisesDe } from "./regioes"
export type Procura = Record<string, string | string[] | undefined>
const u = (x: unknown) => (typeof x === "string" ? x.trim().slice(0, 200) : ""), n = (x: unknown) => { const v = parseInt(u(x), 10); return Number.isFinite(v) && v >= 0 && v <= 10_000_000 ? v : undefined }
/** O mesmo endereço dá sempre a mesma pesquisa: página, exportação e partilha usam isto. */
/** O que uma lista mostra quando não se escolhe nada: tudo o que está no ar, de todo o mundo, sem repetidos. Todas as páginas usam isto, para os números baterem certo. */
export async function filtroLista(p: Procura): Promise<Filtro> {
  const dentro = !!(p.anunciante || p.vigia), f = await lerFiltro({ ...p, regiao: p.regiao ?? "todas", estado: p.estado ?? (p.link ? "todos" : "ativos") })
  const r: Filtro = { ...f, estado: f.estado === "todos" ? "" : f.estado, unicos: !dentro && !p.link && !p.multi && !p.pixel, semBloqueados: !dentro && !p.link, comPeca: !dentro && !p.link && !p.pixel && !p.guardados && p.sem !== "1" && !(f.q || f.dominio || f.plataforma) }
  // Numa pesquisa mostra-se tudo o que há: primeiro os que já têm imagem, e os outros vão-na recebendo no ecrã.
  if (f.q || f.dominio || f.plataforma) r.comPrimeiro = true
  if (r.q) r.modo = ["exata", "todas", "ampla"].includes(u(p.modo)) ? (u(p.modo) as Modo) : await modoDe(r); return r
}
export async function lerFiltro(p: Procura): Promise<Filtro> {
  const pais = /^[A-Z]{2}$/.test(u(p.pais)) ? u(p.pais) : "", cat = u(p.categoria)
  // Um só filtro de tempo: novo-7 são os lançados nos últimos 7 dias, mais-30 os que correm há 30 ou mais.
  const [, tn, td] = /^(novo|mais)-(\d{1,4})$/.exec(u(p.tempo)) ?? []
  return { q: u(p.q), rede: u(p.rede) === "tudo" ? "" : u(p.rede), categoria: cat in CATEGORIAS ? cat : "", paises: paisesDe(u(p.regiao), pais, await ler<string[]>("paises_locais", PADRAO)), estado: u(p.estado), formato: u(p.formato), dominio: u(p.dominio), anunciante: u(p.anunciante), minDias: tn === "mais" ? n(td) : n(p.minDias), maxDias: tn === "novo" ? n(td) : n(p.maxDias) ?? n(p.periodo), minPontos: n(p.minPontos), minVersoes: n(p.minVersoes), minTotal: n(p.minTotal), destino: u(p.destino), idioma: u(p.idioma), link: typeof p.link === "string" ? p.link.trim().slice(0, 400) : "", multi: u(p.multi) === "1", pixel: /^[\w -]{4,60}$/.test(u(p.pixel)) ? u(p.pixel) : "", tambem: u(p.so) !== "1", tela: ["vertical", "feed", "horizontal"].includes(u(p.tela)) ? u(p.tela) : "", minAlcance: n(p.minAlcance), nivel: u(p.nivel), plataforma: u(p.plataforma), ordem: u(p.ordem), pasta: u(p.pasta), guardados: u(p.guardados) === "1", vigia: u(p.vigia), pagina: n(p.pagina) || 1 }
}
