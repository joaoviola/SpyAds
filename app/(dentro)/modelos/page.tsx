import Link from "next/link"
import { Acao } from "@/components/acao"
import { NovaPagina } from "@/components/nova-pagina"
import { Topo, Vazio } from "@/components/pagina"
import { Badge } from "@/components/ui/badge"
import { q } from "@/lib/db"
import { ligadas } from "@/lib/fontes"
import { minha } from "@/lib/sessao"
export const metadata = { title: "As minhas páginas" }
export default async function P() {
  const eu = await minha("modelar"), { ia } = await ligadas(), l = await q("select id, nome, origem, modelado, mudado, atributos->>'capa' as capa from modelos where conta = $1 order by mudado desc", [eu.id])
  return <><Topo t="As minhas páginas" lado={<NovaPagina ia={ia} />}>Páginas de ofertas que capturou para refazer à sua maneira.</Topo>{l.length ? <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-5">{l.map((m) => <li key={m.id} className="flex flex-col overflow-hidden rounded-xl border"><Link prefetch={false} href={`/modelos/${m.id}`} className="block outline-none focus-visible:ring-[3px] focus-visible:ring-inset">{m.capa ? <img src={m.capa} alt={`Página ${m.nome}`} className="aspect-[4/3] w-full bg-secondary object-cover object-top" /> : <span className="block aspect-[4/3] bg-secondary" />}</Link><div className="grid flex-1 content-between gap-3 p-4"><div><p className="flex flex-wrap items-center gap-2 text-lg leading-tight font-bold"><Link prefetch={false} href={`/modelos/${m.id}`} className="hover:underline">{m.nome}</Link>{m.modelado ? <Badge>Modelado</Badge> : <Badge variant="outline">Por acabar</Badge>}</p><p className="mt-1 truncate text-[15px] text-muted-foreground">{m.origem.replace(/^https?:\/\//, "") || "A partir de uma imagem"}</p><p className="text-[15px] text-muted-foreground">Mexida a {new Date(m.mudado).toLocaleDateString("pt-PT")}</p></div><div className="flex flex-wrap gap-1"><Acao rota="modelos" dados={{ acao: "duplicar", id: m.id }} variant="outline" size="sm">Duplicar</Acao><Acao rota="modelos" dados={{ acao: "apagar", id: m.id }} variant="ghost" size="sm" confirma={`Apagar "${m.nome}"? Não se pode voltar atrás.`}>Apagar</Acao></div></div></li>)}</ul> : <Vazio t="Ainda não capturou nenhuma página" ir="/explorar" botao="Ver tendências">Abra um anúncio e carregue em Modelar esta página. Também pode começar aqui em cima, por uma ligação ou por uma imagem.</Vazio>}</>
}
