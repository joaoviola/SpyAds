import { Vazio } from "@/components/pagina"
import { PERMISSOES, type Permissao } from "@/lib/permissoes"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Sem acesso" }
export default async function P({ searchParams }: { searchParams: Promise<{ a?: string }> }) { await minha(); const { a } = await searchParams, n = Object.hasOwn(PERMISSOES, a ?? "") ? PERMISSOES[a as Permissao] : null; return <Vazio t={n ? `A sua conta não tem: ${n[0]}` : "Sem acesso"} ir="/explorar" botao="Explorar anúncios">Quem abriu a sua conta pode ligar esta função em Contas.</Vazio> }
