import { Download } from "lucide-react"
import Link from "next/link"
import { Barras, Vistas, contar } from "@/components/barras"
import { Vazio, limpo } from "@/components/pagina"
import { num, redes } from "@/components/anuncio"
import { buttonVariants } from "@/components/ui/button"
import { procurar } from "@/lib/ads"
import { CATEGORIAS, nivel, type Categoria } from "@/lib/classificar"
import { lerFiltro, type Procura } from "@/lib/filtro"
import { REGIOES, nomePais } from "@/lib/regioes"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Relatório" }
/** Nenhum número solto: cada um abre a lista dos anúncios que o fazem. */
export default async function Relatorio({ searchParams }: { searchParams: Promise<Procura> }) {
  const eu = await minha(), p = limpo(await searchParams), x = { ...p, regiao: p.regiao ?? "todas" }, { ads, total } = await procurar({ ...(await lerFiltro(x)), pagina: 1, por: 2000 }, eu.id)
  const ir = (o: Record<string, string>) => `/explorar?${new URLSearchParams(Object.entries({ regiao: x.regiao, rede: p.rede ?? "", categoria: p.categoria ?? "", ...o }).filter((y) => y[1]))}`, eu2 = (o: Record<string, string>) => `/relatorio?${new URLSearchParams(Object.entries({ ...p, ...o }).filter((y) => y[1]))}`
  const cabeca = <><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Relatório</h1>{total ? <a className={buttonVariants({ variant: "outline" }) + " sem-papel"} href={`/api/exportar?${new URLSearchParams(x)}`} download><Download />Baixar tabela</a> : null}</div><div className="sem-papel flex flex-wrap gap-3"><Vistas rotulo="Rede" atual={p.rede ?? ""} l={([["", "Tudo"], ["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"]] as [string, string][]).map(([k, t]) => [k, t, eu2({ rede: k })])} /><Vistas rotulo="Região" atual={x.regiao} l={["todas", "locais", "internacional", "latam", "europa"].map((k) => [k, REGIOES.find((r) => r.id === k)!.nome, eu2({ regiao: k })])} /></div></>
  if (!total) return <div className="grid gap-5">{cabeca}<Vazio t="Sem anúncios para medir" ir="/explorar" botao="Explorar anúncios">O relatório faz-se com o que estiver na sua biblioteca.</Vazio></div>
  const at = ads.filter((a) => a.ativo), v = at.filter((a) => nivel(a.pontos).id === "vencedor"), pr = at.filter((a) => nivel(a.pontos).id === "promissor"), novos = at.filter((a) => (a.dias ?? 99) <= 7), pag = new Map(at.map((a) => [`${a.rede}:${a.anunciante_id}`, a.anunciante])), entre = (a: number, b: number) => at.filter((y) => (y.dias ?? 0) >= a && (y.dias ?? 0) <= b).length
  const N: [string, number, string][] = [["Vencedores", v.length, ir({ nivel: "vencedor" })], ["Promissores", pr.length, ir({ nivel: "promissor" })], ["Lançados em 7 dias", novos.length, ir({ tempo: "novo-7" })], ["Parados", ads.length - at.length, ir({ estado: "parados" })]]
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-5">{cabeca}<div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{N.map(([t, n, h]) => <Link key={t} prefetch={false} href={h} className="rounded-2xl border bg-card p-5 outline-none hover:border-input focus-visible:ring-[3px] focus-visible:ring-ring/50"><span className="text-[15px] text-muted-foreground">{t}</span><b className="mt-1 block text-4xl leading-none tracking-tight tabular-nums">{num(n)}</b><span className="mt-2 block text-[15px] text-muted-foreground">{Math.round((n / ads.length) * 100)}% de {num(ads.length)}</span></Link>)}</div>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><Barras t="Há quanto tempo estão no ar" l={[["novo-7", "Até 7 dias", entre(0, 7)], ["novo-30", "Até 30 dias", entre(0, 30)], ["mais-30", "Mais de 30 dias", entre(30, 1e5)], ["mais-90", "Mais de 90 dias", entre(90, 1e5)]].map(([k, nome, n]) => ({ k: String(k), nome: String(nome), n: Number(n) }))} ir={(k) => ir({ tempo: k })} todos={ir({ ordem: "antigos" })} />
      <Barras t="Tipo de oferta" l={contar(at, (a) => [a.categoria], (k) => CATEGORIAS[k as Categoria], 7)} ir={(k) => ir({ categoria: k })} todos={ir({})} /><Barras t="Tipo de oferta dos vencedores" l={contar(v, (a) => [a.categoria], (k) => CATEGORIAS[k as Categoria], 7)} ir={(k) => ir({ categoria: k, nivel: "vencedor" })} todos={ir({ nivel: "vencedor" })} />
      <Barras t="Redes" l={contar(at, (a) => a.plataformas, (k) => redes([k])[0])} ir={(k) => ir({ rede: k, ...(k === "tiktok" ? {} : { tambem: "1" }) })} /><Barras t="Países" l={contar(at, (a) => a.paises, nomePais, 8)} ir={(k) => ir({ regiao: "", pais: k })} /><Barras t="Sites que mais recebem" l={contar(at, (a) => [a.dominio], (k) => k, 8)} ir={(k) => ir({ dominio: k })} todos="/operacoes" />
      <Barras t="Páginas com mais anúncios aqui" l={contar(at, (a) => (a.anunciante_id ? [`${a.rede}:${a.anunciante_id}`] : []), (k) => pag.get(k) ?? k, 8)} ir={(k) => `/explorar?anunciante=${encodeURIComponent(k)}`} /><Barras t="Formato" l={contar(at, (a) => [a.formato], (k) => ({ video: "Vídeo", imagem: "Imagem", carrossel: "Carrossel" })[k] ?? k)} ir={(k) => ir({ formato: k })} /></div>
    <p className="text-[15px] text-muted-foreground">{total > ads.length ? `Contas feitas com os 2.000 mais fortes, de ${num(total)}. ` : ""}Só conta o que já entrou na sua biblioteca, não o mercado inteiro. Toque em qualquer linha para ver os anúncios.</p></div>
}
