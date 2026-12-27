import Link from "next/link"
import { Selo, dias } from "@/components/anuncio"
import { Copiar } from "@/components/detalhe"
import { Escolhas, Topo, Vazio, limpo } from "@/components/pagina"
import { procurar } from "@/lib/ads"
import { analisar } from "@/lib/analise"
import { CATEGORIAS } from "@/lib/classificar"
import { lerFiltro, type Procura } from "@/lib/filtro"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Ganchos" }
export default async function Ganchos({ searchParams }: { searchParams: Promise<Procura> }) { const eu = await minha();
  const p = limpo(await searchParams), f = await lerFiltro({ ...p, regiao: p.regiao ?? "todas" }), { ads } = await procurar({ ...f, minPontos: 45, por: 250 }, eu.id), vistos = new Set<string>()
  const l = ads.map((a) => ({ a, x: analisar(a) })).filter(({ x }) => { const k = x.gancho.toLowerCase().slice(0, 60); return x.gancho.length > 14 && !vistos.has(k) && vistos.add(k) }), angulos = [...new Set(l.flatMap((y) => y.x.angulos))].sort(), l2 = p.angulo ? l.filter((y) => y.x.angulos.includes(p.angulo)) : l
  return <><Topo t="Ganchos que seguram a atenção">A primeira frase dos anúncios mais fortes da sua biblioteca. Use a ideia, escreva com as suas palavras.</Topo><div className="mb-6 grid gap-3"><Escolhas rotulo="Categoria" nome="categoria" base="/ganchos" p={p} atual={p.categoria ?? ""} opcoes={[["", "Todas"], ...Object.entries(CATEGORIAS)] as [string, string][]} />{angulos.length ? <Escolhas rotulo="Ângulo" nome="angulo" base="/ganchos" p={p} atual={p.angulo ?? ""} opcoes={[["", "Todos os ângulos"], ...angulos.map((x) => [x, x] as [string, string])]} /> : null}</div>
    {l2.length ? <ul className="grid">{l2.slice(0, 80).map(({ a, x }) => <li key={a.id} className="grid gap-2 border-b py-5"><p className="max-w-3xl text-xl leading-snug font-semibold">{x.gancho}</p><div className="flex flex-wrap items-center gap-3 text-[15px] text-muted-foreground"><Selo p={a.pontos} /><Link prefetch={false} className="font-semibold text-foreground underline" href={`/anuncio/${encodeURIComponent(a.id)}`}>{a.anunciante}</Link><span>{dias(a.dias)}</span><span>{x.angulos.join(", ")}</span><Copiar t={x.gancho} /></div></li>)}</ul> : <Vazio t="Ainda não há ganchos fortes" ir="/explorar" botao="Pesquisar anúncios">Aparecem aqui quando a biblioteca tiver anúncios promissores ou vencedores.</Vazio>}</>
}
