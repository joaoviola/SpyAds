import { Entrada } from "@/components/entrada"
import { Logo } from "@/components/marca"
import { resumo } from "@/lib/cofre"
import { q } from "@/lib/db"
import { lerMarca } from "@/lib/marca"
export const metadata = { title: "Convite" }
export default async function P({ params }: { params: Promise<{ t: string }> }) {
  const { t } = await params, c = (await q("select c.nome, c.email from convites v join contas c on c.id = v.conta where v.chave = $1 and v.expira > now() and c.ativa", [resumo(t)]))[0], m = await lerMarca()
  return <main className="grid min-h-dvh lg:grid-cols-2"><div className="flex flex-col justify-between gap-10 bg-primary p-7 text-primary-foreground lg:p-12"><Logo m={m} grande /><p className="max-w-md text-3xl leading-tight font-bold text-balance lg:text-5xl">{m.frase}</p></div><div className="grid place-items-center p-7"><div className="grid w-full max-w-sm gap-5">{c ? <><div><h1 className="text-2xl font-bold">Olá, {c.nome}</h1><p className="mt-1 text-muted-foreground">A sua conta é {c.email}. Escolha a palavra-passe.</p></div><Entrada modo="convite" chave={t} /></> : <><h1 className="text-2xl font-bold">Este convite já não serve</h1><p>Já foi usado ou passaram três dias. Peça outro a quem lhe mandou.</p></>}</div></div></main>
}
