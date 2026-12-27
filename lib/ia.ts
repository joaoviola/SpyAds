import "server-only"
import { segredo } from "./cofre"
import { gastou } from "./fontes/mundial"
import { Aviso } from "./aviso"
/** Opcional. Só corre se o dono juntar a sua chave da Anthropic. */
export async function perguntar(sistema: string, conteudo: unknown[], max = 1200, o: { modelo?: string; prazo?: number } = {}): Promise<string> {
  const k = await segredo("ia"); if (!k) throw new Aviso("Falta a chave de IA. É opcional e junta-se em Ligações.", 412)
  await gastou("ia")
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": k, "anthropic-version": "2023-06-01", "content-type": "application/json" }, body: JSON.stringify({ model: o.modelo || process.env.MODELO_IA || "claude-haiku-5-5", max_tokens: max, system: sistema, messages: [{ role: "user", content: conteudo }] }), signal: AbortSignal.timeout(o.prazo ?? 50_000) }).catch(() => null), j: any = await r?.json().catch(() => null)
  if (!r?.ok) throw new Aviso(r?.status === 401 ? "A chave de IA foi recusada." : r?.status === 400 && /credit/i.test(j?.error?.message ?? "") ? "A conta de IA não tem saldo." : "A IA não respondeu. Tente outra vez.", 502)
  return (j?.content ?? []).filter((x: any) => x.type === "text").map((x: any) => x.text).join("\n").trim()
}
