import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"
import type { ReactNode } from "react"
import { Capa } from "@/components/anuncio"
import { Modelar as Briefing } from "@/components/detalhe"
import { PaginasDaOferta } from "@/components/modelar-oferta"
import { umAd } from "@/lib/ads"
import { estrategia } from "@/lib/analise"
import { PLATAFORMAS } from "@/lib/classificar"
import { ligadas } from "@/lib/fontes"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Modelar a oferta" }
const Passo = ({ n, t, d, children }: { n: number; t: string; d: string; children: ReactNode }) => <section className="grid gap-4 rounded-2xl border bg-card p-5 sm:p-6"><div className="flex gap-4"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-bold text-primary-foreground">{n}</span><div><h2 className="text-xl font-bold">{t}</h2><p className="text-muted-foreground">{d}</p></div></div>{children}</section>
/** Da estrutura do anúncio às páginas de venda, num só sítio. */
export default async function P({ params }: { params: Promise<{ id: string }> }) {
  const eu = await minha("modelar"), id = decodeURIComponent((await params).id), a = await umAd(id, eu.id); if (!a) notFound()
  const L = await ligadas(), es = estrategia(a, PLATAFORMAS.filter((z) => a.cobra.includes(z.id)).map((z) => z.nome), a.anunciante), nome = a.titulo || a.anunciante
  return <div className="grid grid-cols-[minmax(0,1fr)] gap-5"><div><Link prefetch={false} href={`/anuncio/${encodeURIComponent(id)}`} className="inline-flex min-h-10 items-center gap-2 font-semibold text-primary hover:underline"><ArrowLeft className="size-4" />Voltar ao anúncio</Link><div className="mt-2 flex items-center gap-4"><Capa a={a} className="size-20 shrink-0 rounded-xl" /><div className="min-w-0"><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Modelar a oferta inteira</h1><p className="text-muted-foreground">{nome}</p></div></div></div>
    <Passo n={1} t="A campanha" d="O que ele escolheu, e como montar a sua."><ol className="grid list-decimal gap-2 pl-5">{es.seu.map((t) => <li key={t}>{t}</li>)}</ol></Passo>
    <Passo n={2} t="O anúncio" d="Um guião com a mesma estrutura, para o seu produto."><Briefing id={id} ia={L.ia} /></Passo>
    <Passo n={3} t="As páginas" d="Vêm para o editor com o mesmo desenho e a mesma qualidade. Lá muda os textos, as fotos, a marca e os preços."><PaginasDaOferta id={id} nome={nome} /></Passo>
    <Passo n={4} t="Antes de publicar" d="O editor confere isto quando carregar em Descarregar."><ul className="grid list-disc gap-2 pl-5"><li>Troque o nome, o logótipo, as fotografias e os testemunhos dele pelos seus. A estrutura aprende-se, a marca não se copia.</li><li>Ponha o seu pixel e o seu link de pagamento.</li><li>Abra a página no telemóvel e faça uma compra de ensaio.</li></ul></Passo></div>
}
