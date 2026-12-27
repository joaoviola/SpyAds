import { z } from "zod"
import { rota } from "@/lib/api"
import { Aviso } from "@/lib/aviso"
import { acaso, cifrarSenha, iguais, mestra } from "@/lib/cofre"
import { LOCAL, q } from "@/lib/db"
import { abrirSessao, instalado, travar } from "@/lib/sessao"
export const POST = rota(z.object({ chave: z.string().max(300).default(""), nome: z.string().trim().min(2, "Escreva o seu nome.").max(60), email: z.string().trim().toLowerCase().email("Escreva um e-mail válido.").max(200), senha: z.string().min(12, "Use pelo menos 12 caracteres.").max(200) }), async (d, req) => {
  if (await instalado()) throw new Aviso("O sistema já tem dono. Entre com a sua conta.", 409)
  await travar("instalar", 10, 15)
  // No computador não há mais ninguém; na internet, só quem tem a chave do alojamento pode tornar-se dono.
  const aqui = LOCAL && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.get("host") ?? "")
  if (!aqui && !iguais(d.chave.trim(), mestra())) throw new Aviso("A chave mestra não é a que está no alojamento.", 403)
  const r = await q("insert into contas (id, nome, email, senha, papel) values ($1, $2, $3, $4, 'dono') on conflict do nothing returning id, papel", [acaso(9), d.nome, d.email, await cifrarSenha(d.senha)]); if (!r.length) throw new Aviso("O sistema já tem dono.", 409)
  await abrirSessao(req, r[0])
}, { publica: true })
