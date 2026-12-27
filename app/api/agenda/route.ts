import { NextResponse } from "next/server"
import { z } from "zod"
import { diaria } from "@/lib/agenda"
import { rota } from "@/lib/api"
import { iguais } from "@/lib/cofre"
import { travar } from "@/lib/sessao"
export const maxDuration = 300
/** Chamada uma vez por dia pela Vercel, com CRON_SECRET. */
export async function GET(req: Request) { const k = process.env.CRON_SECRET ?? ""; if (k.length < 16 || !iguais(req.headers.get("authorization") ?? "", `Bearer ${k}`)) return new NextResponse(null, { status: 404 }); return NextResponse.json(await diaria()) }
/** Ou pelo dono, no botão Atualizar agora. */
export const POST = rota(z.object({}), async () => { await travar("agenda", 6, 60); return diaria() }, { dono: true })
