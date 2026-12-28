import { notFound } from "next/navigation"
import { Editor } from "@/components/editor"
import { documento, lerModelo } from "@/lib/modelos"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Editor" }
export default async function P({ params }: { params: Promise<{ id: string }> }) { const eu = await minha("modelar"), m = await lerModelo((await params).id, eu.id); if (!m) notFound(); return <Editor id={m.id} nome={m.nome} origem={m.origem} modelado={m.modelado} doc={documento(m, { editor: true })} /> }
