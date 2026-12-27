import { resumo } from "@/lib/cofre"
import { q } from "@/lib/db"
export async function GET(_: Request, { params }: { params: Promise<{ t: string }> }) { const r = (await q("select a.thumb from partilhas p join ads a on a.id = p.ad where p.chave = $1 and p.expira > now()", [resumo((await params).t)]))[0]; return r?.thumb ? new Response(new Uint8Array(r.thumb), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=600" } }) : new Response(null, { status: 404 }) }
