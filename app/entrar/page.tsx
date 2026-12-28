import { redirect } from "next/navigation"
import { Entrada } from "@/components/entrada"
import { PainelEntrada } from "@/components/painel-entrada"
import { LOCAL } from "@/lib/db"
import { lerMarca } from "@/lib/marca"
import { instalado, quemE } from "@/lib/sessao"
export const metadata = { title: "Entrar" }
export default async function P() {
  const ha = await instalado(); if (!ha) redirect("/instalar"); if (await quemE()) redirect("/")
  const m = await lerMarca()
  return <PainelEntrada m={m}><h2 className="mb-5 text-2xl font-bold">Entrar</h2><Entrada modo="entrar" local={LOCAL} /><p className="mt-5 text-[15px] text-muted-foreground">Esqueceu a palavra-passe? Peça ao dono do sistema uma ligação para criar outra. Só entra quem tem conta aberta por ele.</p></PainelEntrada>
}
