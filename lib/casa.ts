/** Onde o site está alojado. Na Vercel e na Cloudflare, quem está à frente escreve o endereço do visitante; fora delas não há nada em que se possa confiar. */
export const NUVEM = !!process.env.VERCEL || process.env.CASA === "cloudflare"
export const endereco = (h: Headers) => (NUVEM ? h.get("x-real-ip") ?? "" : "")
const cidade = (s: string) => { try { return decodeURIComponent(s) } catch { return "" } }
export const lugar = (h: Headers) => { const v = !!process.env.VERCEL; return NUVEM ? { country: h.get(v ? "x-vercel-ip-country" : "x-casa-pais") ?? "", city: cidade(h.get(v ? "x-vercel-ip-city" : "x-casa-cidade") ?? "") } : { country: "", city: "" } }
