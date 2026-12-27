/** Só as casas onde a Meta e o TikTok guardam imagens e vídeos. Nada mais se abre por aqui. */
const CASAS = ["fbcdn.net", "cdninstagram.com", "tiktokcdn.com", "tiktokcdn-us.com", "tiktokcdn-eu.com", "ibyteimg.com", "byteoversea.com", "ttcdn-us.com"]
export const mediaBoa = (u: string) => { try { const x = new URL(u); return x.protocol === "https:" && !x.port && !x.username && CASAS.some((c) => x.hostname === c || x.hostname.endsWith("." + c)) } catch { return false } }
