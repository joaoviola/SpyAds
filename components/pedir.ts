"use client"
export async function pedir<T = any>(rota: string, dados: object = {}): Promise<T> {
  let r: Response; try { r = await fetch(`/api/${rota}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dados) }) } catch { throw new Error("Sem ligação à internet. Tente outra vez.") }
  const j = await r.json().catch(() => ({})); if (r.status === 401 && !["entrar", "seguranca", "convite"].includes(rota)) { location.href = `/entrar?volta=${encodeURIComponent(location.pathname + location.search)}`; throw new Error("A sessão terminou.") }
  if (!r.ok) throw Object.assign(new Error(j.erro ?? "Não foi possível. Tente outra vez."), { status: r.status }); return j
}
