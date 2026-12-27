import { ShieldCheck } from "lucide-react"
import { Form, Totp } from "@/components/formularios"
import { Topo } from "@/components/pagina"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input, Label } from "@/components/ui/input"
import { q } from "@/lib/db"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Segurança" }
export default async function P() { const eu = await minha();
  const u = (await q("select totp is not null as t from contas where id = $1", [eu.id]))[0], n = (await q("select count(*)::int as n from sessoes where expira > now() and conta = $1", [eu.id]))[0].n
  return <><Topo t="Segurança" lado={eu.papel === "dono" ? <a href="/guardiao" className={buttonVariants({ variant: "outline" })}><ShieldCheck />Abrir o Guardião</a> : null}>Só o dono abre contas. O Guardião vê cada pedido antes das páginas e fecha a porta a quem ataca.</Topo><div className="grid gap-6"><Card><CardHeader><CardTitle>Código no telemóvel</CardTitle></CardHeader><CardContent><Totp ligado={u.t} /></CardContent></Card><Card><CardHeader><CardTitle>Mudar a palavra-passe</CardTitle></CardHeader><CardContent><Form rota="seguranca" extra={{ acao: "senha" }} botao="Mudar" feito="Mudada. As outras sessões foram fechadas." limpa className="grid max-w-md gap-4"><Label>Atual<Input name="senha" type="password" required autoComplete="current-password" /></Label><Label>Nova, com 12 caracteres ou mais<Input name="nova" type="password" required minLength={12} autoComplete="new-password" /></Label></Form></CardContent></Card><Card><CardHeader><CardTitle>Sessões abertas: {n}</CardTitle></CardHeader><CardContent><Form rota="seguranca" extra={{ acao: "fechar" }} botao="Fechar todas menos esta" feito="Fechadas." limpa className="grid max-w-md gap-4"><Label>Palavra-passe atual<Input name="senha" type="password" required autoComplete="current-password" /></Label></Form></CardContent></Card></div></>
}
