import "server-only"
import { NUVEM } from "./casa"
import { cookies } from "next/headers"
import { notFound, redirect } from "next/navigation"
import { acaso, resumo } from "./cofre"
import { q } from "./db"
import { Aviso } from "./aviso"
import { pode, type Limites, type Permissao } from "./permissoes"
import { guardian } from "./guardiao/meu"

const DIAS = 7
export const COOKIE = process.env.NODE_ENV === "production" && NUVEM ? "__Host-farejo" : "farejo"
export interface Conta { id: string; nome: string; email: string; papel: "dono" | "membro"; permissoes: string[]; limites: Limites }
export async function abrirSessao(req: Request, c: { id: string; papel: string }) {
  const t = acaso(), onde = await guardian.signedIn(req, c.id, c.papel === "dono")
  await q("insert into sessoes (chave, conta, onde, expira) values ($1, $2, $3, now() + $4 * interval '1 day')", [resumo(t), c.id, JSON.stringify(onde), DIAS]); await q("update contas set visto = now() where id = $1", [c.id])
  ;(await cookies()).set(COOKIE, t, { httpOnly: true, sameSite: "lax", secure: COOKIE.startsWith("__Host"), path: "/", maxAge: DIAS * 86400 })
}
export async function fecharSessao() { const c = await cookies(), t = c.get(COOKIE)?.value; if (t) await q("delete from sessoes where chave = $1", [resumo(t)]); c.set(COOKIE, "", { path: "/", maxAge: 0, httpOnly: true, sameSite: "lax", secure: COOKIE.startsWith("__Host") }) }
/** Quem tem a sessão aberta. Uma conta suspensa deixa de contar no mesmo instante. */
export async function quemE(req?: Request): Promise<Conta | null> {
  const t = (await cookies()).get(COOKIE)?.value; if (!t) return null
  const r = (await q("select c.id, c.nome, c.email, c.papel, c.permissoes, c.limites, s.onde from sessoes s join contas c on c.id = s.conta where s.chave = $1 and s.expira > now() and c.ativa and c.eliminada is null", [resumo(t)]))[0]; if (!r) return null
  if (req && (await guardian.sessionOk(req, r.onde, r.id, r.papel === "dono")) !== "ok") { await q("delete from sessoes where chave = $1", [resumo(t)]); return null }
  return { id: r.id, nome: r.nome, email: r.email, papel: r.papel, permissoes: r.permissoes, limites: r.limites }
}
export const instalado = async () => (await q("select 1 from contas where papel = 'dono'")).length > 0
/** Primeira linha de todas as páginas privadas. Com true, só o dono; com o nome de uma permissão, só quem a tem. */
export async function minha(o: boolean | Permissao = false): Promise<Conta> { if (!(await instalado())) redirect("/instalar"); const c = await quemE(); if (!c) redirect("/entrar"); if (o === true && c.papel !== "dono") notFound(); if (typeof o === "string" && !pode(c, o)) redirect(`/sem-acesso?a=${o}`); return c }

/** Trava muitas tentativas seguidas, sem fechar o dono para sempre. */
export async function travar(chave: string, max: number, minutos: number) {
  const r = (await q("insert into tentativas values ($1, 1, now() + $2 * interval '1 minute') on conflict (chave) do update set n = case when tentativas.ate < now() then 1 else tentativas.n + 1 end, ate = case when tentativas.ate < now() then excluded.ate else tentativas.ate end returning n", [chave, minutos]))[0]
  if (r.n > max) throw new Aviso(`Demasiadas tentativas. Espere ${minutos} minutos.`, 429)
}
