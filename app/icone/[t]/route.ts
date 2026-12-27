import { icone } from "@/lib/icone"
import { lerMarca } from "@/lib/marca"
const FEITOS: Record<string, [number, "app" | "cheio" | "loja"]> = { "64.png": [64, "app"], "128.png": [128, "app"], "180.png": [180, "cheio"], "192.png": [192, "app"], "512.png": [512, "app"], "cheio-192.png": [192, "cheio"], "cheio-512.png": [512, "cheio"] }
/** Público, para o telemóvel o poder ler. Só estes tamanhos: ninguém obriga o servidor a desenhar outros. */
export async function GET(_: Request, { params }: { params: Promise<{ t: string }> }) {
  const f = FEITOS[(await params).t]; if (!f) return new Response(null, { status: 404 })
  const m = await lerMarca().catch(() => ({ cor: "#1d3bd1", logo: "" }))
  return new Response(new Uint8Array(await icone(m, f[0], f[1])), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600" } })
}
