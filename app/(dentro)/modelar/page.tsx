import { Topo } from "@/components/pagina"
import { FormModelar } from "@/components/versoes"
import { ligacao } from "@/lib/classificar"
import { minha } from "@/lib/sessao"
export const metadata = { title: "Modelar" }
export default async function P({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) { await minha("modelar"); const p = await searchParams, u = ligacao(p.url); return <><Topo t="Modelar uma página">O sistema abre a página por dentro, percorre-a até ao fim e devolve-a no editor.</Topo><div className="max-w-lg"><FormModelar url={u} nome={String(p.nome ?? "").slice(0, 120)} ad={/^(meta|tiktok):\d+$/.test(p.ad ?? "") ? p.ad : undefined} livre /></div></> }
