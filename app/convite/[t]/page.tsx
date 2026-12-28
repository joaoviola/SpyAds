import { Entrada } from "@/components/entrada"
import { PainelEntrada } from "@/components/painel-entrada"
import { resumo } from "@/lib/cofre"
import { q } from "@/lib/db"
import { lerMarca } from "@/lib/marca"
export const metadata = { title: "Convite" }
export default async function P({ params }: { params: Promise<{ t: string }> }) {
  const { t } = await params, c = (await q("select c.nome, c.email from convites v join contas c on c.id = v.conta where v.chave = $1 and v.expira > now() and c.ativa and c.eliminada is null", [resumo(t)]))[0], m = await lerMarca()
  return <PainelEntrada m={m}><div className="grid gap-5">{c ? <><div><h2 className="text-2xl font-bold">Olá, {c.nome}</h2><p className="mt-1 text-muted-foreground">A sua conta é {c.email}. Escolha a palavra-passe.</p></div><Entrada modo="convite" chave={t} /></> : <><h2 className="text-2xl font-bold">Este convite já não serve</h2><p>Já foi usado ou passaram três dias. Peça outro a quem lhe mandou.</p></>}</div></PainelEntrada>
}
