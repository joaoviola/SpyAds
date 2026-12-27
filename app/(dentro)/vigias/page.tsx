import Link from "next/link"
import { RefreshCw } from "lucide-react"
import { Acao } from "@/components/acao"
import { NovaVigia } from "@/components/formularios"
import { Topo, Vazio } from "@/components/pagina"
import { Badge } from "@/components/ui/badge"
import { q } from "@/lib/db"
import { nomePais } from "@/lib/regioes"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Alertas" }
export default async function Vigias() { const eu = await minha();
  const l = await q("select v.*, (select count(*)::int from novidades n where n.vigia = v.id) as todos, (select count(*)::int from novidades n where n.vigia = v.id and not n.lida) as novos from vigias v where v.conta = $1 order by novos desc, em desc", [eu.id])
  return <><Topo t="Alertas" lado={l.length ? <Acao rota="vigias" dados={{ acao: "ver" }} variant="outline" feito="Visto."><RefreshCw />Ver agora</Acao> : null}>Diga quem ou o que quer seguir. O sistema vê todos os dias e avisa quando aparece um anúncio novo.</Topo><NovaVigia />
    {l.length ? <ul>{l.map((v) => <li key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-4"><div><p className="flex flex-wrap items-center gap-2 text-lg font-bold"><Link prefetch={false} href={`/explorar?vigia=${v.id}&ordem=novos`} className="underline">{v.nome}</Link>{v.novos ? <Badge variant="fogo">{v.novos} novos</Badge> : null}</p><p className="text-[15px] text-muted-foreground">{v.tipo === "anunciante" ? "Página" : v.tipo === "dominio" ? "Site" : "Palavra"} · {v.rede === "meta" ? "Facebook e Instagram" : "TikTok"} · {v.pais === "ALL" ? "todos os países" : nomePais(v.pais)} · {v.todos} anúncios{v.visto ? ` · visto a ${new Date(v.visto).toLocaleDateString("pt-PT")}` : " · ainda não visto"}</p>{v.erro ? <p className="text-[15px] font-medium text-destructive">{v.erro}</p> : null}</div><div className="flex flex-wrap gap-2">{v.novos ? <Acao rota="vigias" dados={{ acao: "lidas", id: v.id }} variant="outline" size="sm">Marcar como vistos</Acao> : null}<Acao rota="vigias" dados={{ acao: "apagar", id: v.id }} variant="ghost" size="sm" confirma={`Apagar o alerta de ${v.nome}? Os anúncios continuam na biblioteca.`}>Apagar</Acao></div></li>)}</ul> : <Vazio t="Ainda não tem alertas">Junte uma palavra ou um site aqui em cima. Para seguir uma página, abra um anúncio dela e carregue em Avisar de anúncios novos.</Vazio>}</>
}
