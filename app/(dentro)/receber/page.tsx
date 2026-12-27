import { redirect } from "next/navigation"
import { lerPedido } from "@/lib/oferta"
/** O que outra aplicação partilha com esta: apanha o link no meio do texto e leva-o à pesquisa certa. */
export default async function Receber({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams, s = (x: unknown) => (typeof x === "string" ? x.slice(0, 2000) : ""), t = `${s(p.link)} ${s(p.texto)}`, u = /https?:\/\/[^\s"'<>]+/i.exec(t)?.[0] ?? (t.trim() || s(p.titulo)), d = lerPedido(u.slice(0, 400)), x = new URLSearchParams(Object.entries(d)); if (!d.perfil && [...x].length) x.set("vivo", "1")
  redirect(`/explorar?${x}`)
}
