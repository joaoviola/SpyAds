import { Download } from "lucide-react"
import Link from "next/link"
import { Barras, Vistas } from "@/components/barras"
import { Vazio, limpo } from "@/components/pagina"
import { num, redes } from "@/components/anuncio"
import { buttonVariants } from "@/components/ui/button"
import { contarPor, contarRedes, resumir } from "@/lib/ads"
import { CATEGORIAS, type Categoria } from "@/lib/classificar"
import { filtroLista, type Procura } from "@/lib/filtro"
import { REGIOES, nomePais } from "@/lib/regioes"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Relatório" }
/** Nenhum número solto: cada um abre a lista dos anúncios que o fazem. */
export default async function Relatorio({ searchParams }: { searchParams: Promise<Procura> }) {
  const eu = await minha(), p = limpo(await searchParams), x = { ...p, regiao: p.regiao ?? "todas" }, f = await filtroLista({ ...x, estado: "ativos" }), res = await resumir(f, eu.id), total = res.tudo
  const ir = (o: Record<string, string>) => `/explorar?${new URLSearchParams(Object.entries({ regiao: x.regiao, rede: p.rede ?? "", categoria: p.categoria ?? "", ...o }).filter((y) => y[1]))}`, eu2 = (o: Record<string, string>) => `/relatorio?${new URLSearchParams(Object.entries({ ...p, ...o }).filter((y) => y[1]))}`
  const cabeca = <><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Relatório</h1>{total ? <a className={buttonVariants({ variant: "outline" }) + " sem-papel"} href={`/api/exportar?${new URLSearchParams({ ...x, estado: "todos" })}`} download><Download />Baixar tabela</a> : null}</div><div className="sem-papel flex flex-wrap gap-3"><Vistas rotulo="Rede" atual={p.rede ?? ""} l={([["", "Tudo"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"]] as [string, string][]).map(([k, t]) => [k, t, eu2({ rede: k })])} /><Vistas rotulo="Região" atual={x.regiao} l={["todas", "locais", "norte", "latam", "europa", "africa", "medio-oriente", "asia"].map((k) => [k, REGIOES.find((r) => r.id === k)!.nome, eu2({ regiao: k })])} /></div></>
  if (!total) return <div className="grid gap-5">{cabeca}<Vazio t="Sem anúncios para medir" ir="/explorar" botao="Explorar anúncios">O relatório faz-se com o que estiver na sua biblioteca.</Vazio></div>
  const venc = { ...f, nivel: "vencedor" }, [cat, catV, red, pai, dom, pag, fmt] = await Promise.all([contarPor(f, eu.id, "categoria", 7), contarPor(venc, eu.id, "categoria", 7), contarRedes(f, eu.id, ["facebook", "instagram", "tiktok", "threads", "audience_network", "marketplace"]), contarPor(f, eu.id, "pais", 10), contarPor(f, eu.id, "dominio", 8), contarPor(f, eu.id, "anunciante", 8), contarPor(f, eu.id, "formato")]), C = (l: { k: string; n: number }[], nome: (k: string) => string) => l.map((y) => ({ k: y.k, n: y.n, nome: nome(y.k) }))
  const N: [string, number, string][] = [["Vencedores", res.vencedor, ir({ nivel: "vencedor" })], ["Promissores", res.promissor, ir({ nivel: "promissor" })], ["Lançados em 7 dias", res["novo-7"], ir({ tempo: "novo-7" })], ["Parados", res.parados, ir({ estado: "parados" })]]
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-5">{cabeca}<div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{N.map(([t, n, h]) => <Link key={t} prefetch={false} href={h} className="rounded-2xl border bg-card p-5 outline-none hover:border-input focus-visible:ring-[3px] focus-visible:ring-ring/50"><span className="text-[15px] text-muted-foreground">{t}</span><b className="mt-1 block text-4xl leading-none tracking-tight tabular-nums">{num(n)}</b><span className="mt-2 block text-[15px] text-muted-foreground">{Math.round((n / total) * 100)}% de {num(total)}</span></Link>)}</div>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><Barras t="Há quanto tempo estão no ar" l={[["novo-7", "Até 7 dias"], ["novo-30", "Até 30 dias"], ["mais-30", "Mais de 30 dias"], ["mais-90", "Mais de 90 dias"]].map(([k, nome]) => ({ k, nome, n: res[k] }))} ir={(k) => ir({ tempo: k })} todos={ir({ ordem: "antigos" })} />
      <Barras t="Tipo de oferta" l={C(cat, (k) => CATEGORIAS[k as Categoria])} ir={(k) => ir({ categoria: k })} todos={ir({})} /><Barras t="Tipo de oferta dos vencedores" l={C(catV, (k) => CATEGORIAS[k as Categoria])} ir={(k) => ir({ categoria: k, nivel: "vencedor" })} todos={ir({ nivel: "vencedor" })} />
      <Barras t="Redes" l={Object.entries(red.junto).filter((y) => y[1]).sort((y, z) => z[1] - y[1]).map(([k, n]) => ({ k, n, nome: redes([k])[0] }))} ir={(k) => ir({ rede: k, ...(["tiktok", "marketplace"].includes(k) ? {} : { tambem: "1" }) })} /><Barras t="Países" l={C(pai, nomePais)} ir={(k) => ir({ regiao: "", pais: k })} /><Barras t="Sites que mais recebem" l={C(dom, (k) => k)} ir={(k) => ir({ dominio: k })} todos="/operacoes" />
      <Barras t="Páginas com mais anúncios aqui" l={pag} ir={(k) => ir({ anunciante: k })} /><Barras t="Formato" l={C(fmt, (k) => ({ video: "Vídeo", imagem: "Imagem", carrossel: "Carrossel", texto: "Só texto" })[k] ?? k)} ir={(k) => ir({ formato: k })} /></div>
    <p className="text-[15px] text-muted-foreground">Só conta o que já entrou na sua biblioteca, não o mercado inteiro. Toque em qualquer linha para ver os anúncios.</p></div>
}
