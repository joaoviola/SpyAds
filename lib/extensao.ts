import "server-only"
import { Aviso } from "./aviso"
import { resumo } from "./cofre"
import { q } from "./db"
import { pode, type Limites } from "./permissoes"
import { guardian } from "./guardiao/meu"
/** Só passa um código vivo de uma conta ativa. */
export async function daExtensao(req: Request): Promise<{ id: string; aparelho: string; nome: string; papel: string; permissoes: string[]; limites: Limites }> {
  const t = /^Bearer (fj_[\w-]{43})$/.exec(req.headers.get("authorization") ?? "")?.[1], r = t ? await q("update aparelhos a set usado = now() from contas c where a.chave = $1 and c.id = a.conta and c.ativa and c.eliminada is null returning a.id as aparelho, c.id, c.nome, c.papel, c.permissoes, c.limites", [resumo(t)]) : []
  if (!r.length) { await guardian.report(req, "chave", 10).catch(() => {}); throw new Aviso("Entre com a sua conta para usar a extensão.", 401) }
  if (!pode(r[0] as any, "extensao")) throw new Aviso("A sua conta não tem a extensão ligada. Fale com o dono.", 403); return r[0]
}
