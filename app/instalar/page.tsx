import { redirect } from "next/navigation"
import { Entrada } from "@/components/entrada"
import { Logo } from "@/components/marca"
import { LOCAL } from "@/lib/db"
import { lerMarca } from "@/lib/marca"
import { instalado, quemE } from "@/lib/sessao"
export const metadata = { title: "Instalar" }
export default async function P() {
  const ha = await instalado(); if (ha) redirect("/entrar"); if (await quemE()) redirect("/")
  const m = await lerMarca()
  return <main className="grid min-h-dvh lg:grid-cols-2"><div className="flex flex-col justify-between gap-10 bg-primary p-7 text-primary-foreground lg:p-12"><Logo m={m} grande /><p className="max-w-md text-3xl leading-tight font-bold text-balance lg:text-5xl">{m.frase}</p></div><div className="grid place-items-center p-7"><div className="w-full max-w-sm"><h1 className="mb-5 text-2xl font-bold">Primeira vez: torne-se o dono</h1><Entrada modo="instalar" local={LOCAL} /></div></div></main>
}
