import { NUVEM, endereco } from "@/lib/casa"
import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { abrir, cifrarSenha, resumo, senhaCerta, totpCerto } from "@/lib/cofre"
import { q } from "@/lib/db"
import { guardian } from "@/lib/guardiao/meu"
import { abrirSessao, travar } from "@/lib/sessao"
let falsa = ""
export const POST = rota(z.object({ email: z.string().trim().toLowerCase().min(1, "Escreva o seu e-mail.").max(200), senha: z.string().min(1, "Escreva a palavra-passe.").max(200), codigo: z.string().max(10).default("") }), async (d, req) => {
  const quem = NUVEM ? endereco(req.headers) || "?" : "local", chave = `entrar:${resumo(`${quem}|${d.email}`)}`
  await travar(chave, 8, 15); await travar(`entrar:${resumo(quem)}`, 40, 15); await travar(`conta:${resumo(d.email)}`, 60, 15)
  const u = (await q("select id, senha, totp, papel, ativa and eliminada is null as ativa from contas where email = $1", [d.email]))[0]
  // A mesma demora e a mesma resposta, exista a conta ou não.
  const certa = await senhaCerta(d.senha, u?.senha || (falsa ||= await cifrarSenha("nada")))
  if (!u?.senha || !certa) { await guardian.report(req, "entrada", 5, u?.id ?? "").catch(() => {}); throw new Aviso("E-mail ou palavra-passe errados.", 401) }
  if (!u.ativa) throw new Aviso("Esta conta está suspensa. Fale com o dono do sistema.", 403)
  if (u.totp) {
    const c = d.codigo.replace(/\D/g, ""); if (!c) return { codigo: true }
    const p = c.length === 6 ? totpCerto(abrir(u.totp, "totp"), c) : 0
    if (!p) throw new Aviso("Código errado. Use o que aparece agora na sua aplicação.", 401)
    if (!(await q("insert into tentativas values ($1, 1, now() + interval '3 minutes') on conflict do nothing returning chave", [`totp:${u.id}:${p}`])).length) throw new Aviso("Esse código já foi usado. Espere pelo próximo.", 401)
  }
  await abrirSessao(req, u); await q("delete from tentativas where chave = $1", [chave])
}, { publica: true })
