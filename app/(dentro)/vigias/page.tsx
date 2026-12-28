import Link from "next/link"
import { RefreshCw } from "lucide-react"
import { Acao } from "@/components/acao"
import { NovaVigia } from "@/components/formularios"
import { Topo, Vazio } from "@/components/pagina"
import { Badge } from "@/components/ui/badge"
import { Capa } from "@/components/anuncio"
import { procurar } from "@/lib/ads"
import { q } from "@/lib/db"
import { nomePais } from "@/lib/regioes"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Alertas" }
export default async function Vigias() { const eu = await minha("alertas");
  const l = await q("select v.*, (select count(*)::int from novidades n where n.vigia = v.id) as todos, (select count(*)::int from novidades n where n.vigia = v.id and not n.lida) as novos from vigias v where v.conta = $1 order by novos desc, em desc", [eu.id])
  const pv = l.length ? await q("select v.id as vigia, x.ad from vigias v cross join lateral (select n.ad from novidades n where n.vigia = v.id order by n.lida, n.em desc limit 6) x where v.conta = $1", [eu.id]) : [], { ads } = pv.length ? await procurar({ ids: pv.map((x) => x.ad), por: 300 }, eu.id) : { ads: [] }, de = new Map(ads.map((a) => [a.id, a]))
  return <><Topo t="Alertas" lado={l.length ? <Acao rota="vigias" dados={{ acao: "ver" }} variant="outline" feito="Visto."><RefreshCw />Ver agora</Acao> : null}>Diga quem ou o que quer seguir. O sistema vê todos os dias e avisa quando aparece um anúncio novo.</Topo><NovaVigia />
    {l.length ? <ul className="mt-6 grid gap-4">{l.map((v) => { const as = pv.filter((x) => x.vigia === v.id).map((x) => de.get(x.ad)!).filter(Boolean); return <li key={v.id} className="grid gap-4 rounded-2xl border bg-card p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="flex flex-wrap items-center gap-2 text-lg font-bold"><Link prefetch={false} href={`/explorar?vigia=${v.id}&ordem=novos`} className="hover:underline">{v.nome}</Link>{v.novos ? <Badge variant="fogo">{v.novos} {v.novos === 1 ? "novo" : "novos"}</Badge> : null}</p><p className="text-[15px] text-muted-foreground">{v.tipo === "anunciante" ? "Página" : v.tipo === "dominio" ? "Site" : "Palavra"} · {v.rede === "meta" ? "Facebook e Instagram" : "TikTok"} · {v.pais === "ALL" ? "todos os países" : nomePais(v.pais)}</p><p className="text-[15px] text-muted-foreground">{v.todos} {v.todos === 1 ? "anúncio encontrado" : "anúncios encontrados"}{v.visto ? `, visto a ${new Date(v.visto).toLocaleString("pt-PT", { timeZone: "Africa/Luanda", dateStyle: "short", timeStyle: "short" })}` : ", ainda por ver"}</p>{v.erro ? <p className="mt-1 text-[15px]">Da última vez não consegui ver tudo. Volto a tentar sozinho.</p> : null}</div><div className="flex flex-wrap gap-2">{v.novos ? <Acao rota="vigias" dados={{ acao: "lidas", id: v.id }} variant="outline" size="sm">Marcar como vistos</Acao> : null}<Acao rota="vigias" dados={{ acao: "apagar", id: v.id }} variant="ghost" size="sm" confirma={`Apagar o alerta de ${v.nome}? Os anúncios continuam na biblioteca.`}>Apagar</Acao></div></div>
      {as.length ? <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">{as.map((a) => <Link key={a.id} prefetch={false} href={`/anuncio/${encodeURIComponent(a.id)}`} aria-label={`Abrir o anúncio de ${a.anunciante}`} className="overflow-hidden rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"><Capa a={a} className="aspect-[4/5] text-[13px]" /></Link>)}</div> : null}</li> })}</ul> : <Vazio t="Ainda não tem alertas">Junte uma palavra ou um site aqui em cima. Para seguir uma página, abra um anúncio dela e carregue em Avisar de anúncios novos.</Vazio>}</>
}
