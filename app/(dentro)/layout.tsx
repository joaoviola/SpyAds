import { cookies } from "next/headers"
import type { ReactNode } from "react"
import { Logo } from "@/components/marca"
import { Moldura } from "@/components/menu"
import { q } from "@/lib/db"
import { lerMarca } from "@/lib/marca"
import { TODAS, pode } from "@/lib/permissoes"
import { minha } from "@/lib/sessao"
export default async function Dentro({ children }: { children: ReactNode }) {
  const eu = await minha(), n = (await q("select count(*)::int as n from novidades n join vigias v on v.id = n.vigia where not n.lida and v.conta = $1", [eu.id]))[0].n
  return <Moldura logo={<Logo m={await lerMarca()} />} novas={n} dono={eu.papel === "dono"} sem={TODAS.filter((p) => !pode(eu, p))} nome={eu.nome} curto={(await cookies()).get("menu")?.value === "curto"}>{children}</Moldura>
}
