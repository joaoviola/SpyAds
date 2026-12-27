import { FormMarca } from "@/components/marca-editor"
import { Topo } from "@/components/pagina"
import { resumo } from "@/lib/cofre"
import { lerMarca } from "@/lib/marca"
import { minha } from "@/lib/sessao"
export const metadata = { title: "A minha marca" }
export default async function P() { await minha(true); const m = await lerMarca(); return <><Topo t="A minha marca">Carregue numa paleta ou troque o logótipo, e muda tudo ao mesmo tempo: site, telemóvel, extensão e ligações partilhadas.</Topo><FormMarca m={m} v={resumo(m.cor + m.logo).slice(0, 8)} /></> }
