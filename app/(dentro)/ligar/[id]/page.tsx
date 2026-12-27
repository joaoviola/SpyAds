import { AprovarExtensao } from "@/components/formularios"
import { Topo, Vazio } from "@/components/pagina"
import { q } from "@/lib/db"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Ligar a extensão" }
export default async function P({ params }: { params: Promise<{ id: string }> }) { const eu = await minha(), { id } = await params, p = (await q("select id, codigo, nome from pedidos where id = $1 and conta is null and expira > now()", [id]))[0]; return p ? <><Topo t="Ligar a extensão à sua conta">Só continue se foi você que carregou em Entrar, na extensão, agora mesmo.</Topo><AprovarExtensao id={p.id} codigo={p.codigo} nome={p.nome} conta={eu.nome} /></> : <Vazio t="Este pedido já não serve">Abra a extensão e carregue outra vez em Entrar com a minha conta.</Vazio> }
