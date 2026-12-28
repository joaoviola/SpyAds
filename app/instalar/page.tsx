import { redirect } from "next/navigation"
import { Entrada } from "@/components/entrada"
import { PainelEntrada } from "@/components/painel-entrada"
import { LOCAL } from "@/lib/db"
import { lerMarca } from "@/lib/marca"
import { instalado, quemE } from "@/lib/sessao"
export const metadata = { title: "Instalar" }
export default async function P() {
  const ha = await instalado(); if (ha) redirect("/entrar"); if (await quemE()) redirect("/")
  const m = await lerMarca()
  return <PainelEntrada m={m}><h2 className="mb-5 text-2xl font-bold">Primeira vez: torne-se o dono</h2><Entrada modo="instalar" local={LOCAL} /></PainelEntrada>
}
