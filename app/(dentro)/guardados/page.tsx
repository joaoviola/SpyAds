import { Download } from "lucide-react"
import { Acao } from "@/components/acao"
import { Grelha } from "@/components/anuncio"
import { Escolhas, Paginas, Topo, Vazio, limpo } from "@/components/pagina"
import { buttonVariants } from "@/components/ui/button"
import { procurar } from "@/lib/ads"
import { q } from "@/lib/db"
import { lerFiltro, type Procura } from "@/lib/filtro"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Guardados" }
export default async function Guardados({ searchParams }: { searchParams: Promise<Procura> }) { const eu = await minha();
  const p = limpo(await searchParams), f = await lerFiltro(p), { ads, total } = await procurar({ por: 20, ...f, guardados: true }, eu.id), pastas = await q("select p.id, p.nome, (select count(*)::int from guardados g where g.pasta = p.id) as n from pastas p where p.conta = $1 order by nome", [eu.id]), links = await q("select s.id, s.em, s.expira, a.anunciante from partilhas s join ads a on a.id = s.ad where s.expira > now() and s.conta = $1 order by s.em desc", [eu.id])
  return <><Topo t="Guardados" lado={total ? <a className={buttonVariants({ variant: "outline" })} href={`/api/exportar?${new URLSearchParams({ ...p, guardados: "1" })}`} download><Download />Descarregar tabela</a> : null} />{pastas.length ? <div className="mb-6 flex flex-wrap items-center gap-3"><Escolhas rotulo="Pasta" nome="pasta" base="/guardados" p={p} atual={p.pasta ?? ""} opcoes={[["", "Todas as pastas"], ...pastas.map((x) => [x.id, `${x.nome} (${x.n})`] as [string, string])]} />{p.pasta ? <Acao rota="pastas" dados={{ acao: "apagar", id: p.pasta }} variant="ghost" size="sm" ir="/guardados" confirma="A pasta sai, mas os anúncios continuam guardados.">Apagar pasta</Acao> : null}</div> : null}
    {ads.length ? <><Grelha ads={ads} /><Paginas total={total} por={20} atual={f.pagina ?? 1} base="/guardados" p={p} /></> : <Vazio t="Nada guardado aqui" ir="/" botao="Ver tendências">Abra um anúncio e carregue em Guardar para o juntar a uma pasta.</Vazio>}
    {links.length ? <section className="mt-10"><h2 className="mb-2 text-xl font-bold">Ligações partilhadas</h2><ul>{links.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3"><span><b>{x.anunciante}</b> até {new Date(x.expira).toLocaleDateString("pt-PT")}</span><Acao rota="partilhar" dados={{ acao: "apagar", id: x.id }} variant="outline" size="sm">Cancelar ligação</Acao></li>)}</ul></section> : null}</>
}
