import { after, NextResponse } from "next/server"
import { z } from "zod"
import { pulso } from "@/lib/agenda"
import { rota } from "@/lib/api"
import { q } from "@/lib/db"
export const maxDuration = 120
/** Chamado de dez em dez minutos por quem estiver de fora (GitHub Actions). Não traz nem recebe dados, e o próprio sistema não deixa passar mais do que uma volta de cada vez: chamá-lo muitas vezes não faz nada. */
let ultima = 0
export async function GET() { if (Date.now() - ultima > 30_000) { ultima = Date.now(); after(() => pulso().catch(() => {})) } return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }) }
/** Com o site aberto: mantém a biblioteca a crescer e diz quantos anúncios entraram desde a última vez. */
export const POST = rota(z.object({ desde: z.string().datetime({ offset: true }).optional() }), async (d) => { after(() => pulso().catch(() => {})); const r = (await q("select now() as agora, count(*)::int as total, count(*) filter (where criado > coalesce($1::timestamptz, now()))::int as novos from ads", [d.desde ?? null]))[0]; return { ...r, agora: new Date(r.agora).toISOString() } })
