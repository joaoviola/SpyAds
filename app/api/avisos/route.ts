import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { avisarMinas, chaves, deAvisos, enviar } from "@/lib/avisos"
import { acaso } from "@/lib/cofre"
import { q } from "@/lib/db"
import { travar } from "@/lib/sessao"
export const maxDuration = 60
const b64 = z.string().regex(/^[\w-]{10,200}={0,2}$/), fuso = z.string().max(60).default("Africa/Luanda")
/** Aparelhos que recebem avisos, e quando cada mina avisa. Cada conta só mexe no que é seu. */
export const POST = rota(z.discriminatedUnion("acao", [z.object({ acao: z.literal("chave") }), z.object({ acao: z.literal("ligar"), endereco: z.string().max(800), p256dh: b64, auth: b64, nome: z.string().max(60).default("") }), z.object({ acao: z.literal("desligar"), endereco: z.string().max(800) }), z.object({ acao: z.literal("testar") }),
  z.object({ acao: z.literal("mina"), id: z.string().max(40), quando: z.enum(["", "logo", "horas", "dia"]), horas: z.coerce.number().int().min(1).max(168).default(6), hora: z.coerce.number().int().min(0).max(23).default(8), nivel: z.coerce.number().int().min(1).max(6).default(4), fuso })]), async (d, _r, eu) => {
  if (d.acao === "chave") return { chave: (await chaves()).publicKey }
  if (d.acao === "desligar") { await q("delete from empurra where conta = $1 and endereco = $2", [eu.id, d.endereco]); return }
  if (d.acao === "ligar") {
    if (!deAvisos(d.endereco)) throw new Aviso("Este navegador usa um serviço de avisos que não conheço. Use o Chrome, o Edge, o Firefox ou o Safari.")
    await q("insert into empurra (id, conta, endereco, p256dh, auth, nome) values ($1, $2, $3, $4, $5, $6) on conflict (endereco) do update set conta = excluded.conta, p256dh = excluded.p256dh, auth = excluded.auth, nome = excluded.nome, falhas = 0, em = now()", [acaso(9), eu.id, d.endereco, d.p256dh, d.auth, d.nome])
    await q("delete from empurra where conta = $1 and id not in (select id from empurra where conta = $1 order by em desc limit 10)", [eu.id]); return
  }
  if (d.acao === "testar") { await travar(`avisos:${eu.id}`, 10, 60); const n = await enviar(eu.id, { titulo: "Os avisos estão a funcionar", corpo: "É assim que chegam as ofertas, mesmo com o site fechado.", url: "/minerador", tag: "teste" }, false); if (!n) throw new Aviso("Nenhum aparelho recebeu. Ligue primeiro os avisos neste aparelho."); return { aparelhos: n } }
  try { new Intl.DateTimeFormat("pt", { timeZone: d.fuso }) } catch { throw new Aviso("O fuso horário não existe.") }
  const r = await q("update minas set quando = $3, horas = $4, hora = $5, nivel = $6, fuso = $7, avisado_em = null where id = $1 and conta = $2 returning id", [d.id, eu.id, d.quando, d.horas, d.hora, d.nivel, d.fuso]); if (!r.length) throw new Aviso("Essa mina não existe.", 404)
  if (d.quando === "logo") await avisarMinas(eu.id); return
}, { pode: "alertas" })
