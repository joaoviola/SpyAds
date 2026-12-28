import Link from "next/link"
import { num } from "@/components/anuncio"
import { Topo } from "@/components/pagina"
import { SITES } from "@/lib/classificar"
import { contarVenda } from "@/lib/ads"
import { q } from "@/lib/db"
import { filtroLista } from "@/lib/filtro"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Sites e domínios" }
export default async function Sites() { const eu = await minha();
  const todos = SITES.flatMap((s) => s.itens.map((i) => i[0])), c = await contarVenda(await filtroLista({}), eu.id, { sites: todos }), n = new Map(Object.entries(c))
  const top = await q("select a.dominio, count(*)::int as n, count(distinct a.anunciante_id)::int as paginas from ads a where a.ativo and a.dominio <> '' group by 1 order by 2 desc limit 20")
  return <><Topo t="Sites e domínios">Escolha onde a oferta está alojada para ver todos os anúncios que levam para lá.</Topo>
    <div className="grid gap-8">{SITES.map((s) => <section key={s.grupo}><h2 className="mb-3 text-xl font-bold">{s.grupo}</h2><ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-3">{[...s.itens].sort((a, b) => (n.get(b[0]) ?? 0) - (n.get(a[0]) ?? 0)).map(([d, nome]) => <li key={d}><Link prefetch={false} href={`/explorar?dominio=${d}`} className="grid rounded-lg border bg-card p-3.5 outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"><b className="truncate">{d}</b><span className="truncate text-sm text-muted-foreground">{nome}</span><span className="mt-1 text-[15px]">{n.get(d) ? `${num(n.get(d)!)} ${n.get(d) === 1 ? "anúncio" : "anúncios"}` : "Pesquisar"}</span></Link></li>)}</ul></section>)}
    {top.length ? <section><h2 className="mb-3 text-xl font-bold">Os sites com mais anúncios na sua biblioteca</h2><ol className="grid gap-x-8 md:grid-cols-2">{top.map((x) => <li key={x.dominio} className="border-b"><Link prefetch={false} href={`/explorar?dominio=${encodeURIComponent(x.dominio)}`} className="flex min-h-12 items-center justify-between gap-4 hover:underline"><span className="truncate font-medium">{x.dominio}</span><span className="shrink-0 text-[15px] text-muted-foreground">{x.n} anúncios · {x.paginas} {x.paginas === 1 ? "página" : "páginas"}</span></Link></li>)}</ol></section> : null}</div></>
}
