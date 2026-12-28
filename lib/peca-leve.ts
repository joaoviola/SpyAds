/** O que a página de um anúncio da Meta já traz escrito no seu código: vídeos, imagens, fotografia da página e destino. Ler isto custa muito menos do que abrir um navegador. */
export interface Leve { foto: string; videos: { url: string; capa: string }[]; imagens: string[]; links: string[]; texto: string }
const limpa = (s: string) => { let x = s.replace(/&quot;/g, '"').replace(/&amp;/g, "&"); for (let i = 0; i < 2; i++) x = x.replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\\//g, "/"); return x }
const url = (s: string) => { const u = limpa(s); return /^https:\/\/[^\s"'<>\\]+$/.test(u) ? u : "" }
export function lerPeca(html: string): Leve | null {
  const h = html.replace(/\\"/g, '"'), todas = (k: string) => [...h.matchAll(new RegExp(`"${k}"\\s*:\\s*"([^"]+)"`, "g"))].map((m) => url(m[1])), so = (l: string[]) => [...new Set(l.filter(Boolean))]
  // Cada vídeo vem com a sua capa ao lado: lê-se o bloco, para não trocar as capas.
  const videos: { url: string; capa: string }[] = []
  for (const m of h.matchAll(/\{[^{}]*"video_(?:hd|sd)_url"[^{}]*\}/g)) { const de = (k: string) => url(new RegExp(`"${k}"\\s*:\\s*"([^"]+)"`).exec(m[0])?.[1] ?? ""), u = de("video_hd_url") || de("video_sd_url"); if (u && !videos.some((v) => v.url === u)) videos.push({ url: u, capa: de("video_preview_image_url") }) }
  const grandes = so(todas("original_image_url")), imagens = grandes.length ? grandes : so(todas("resized_image_url")); if (!videos.length && !imagens.length) return null
  return { foto: so(todas("page_profile_picture_url"))[0] ?? "", videos, imagens, links: so(todas("link_url")).slice(0, 12), texto: "" }
}
/** Só os nomes dos campos que levam a imagens, nunca os endereços: serve para perceber quando a Meta muda a página. */
export const formaDe = (html: string) => { const h = html.replace(/\\"/g, '"'), k = [...new Set([...h.matchAll(/"([a-zA-Z_]{2,40})"\s*:\s*(?:\{\s*"uri"\s*:\s*)?"https?:[^"]{0,40}fbcdn/g)].map((m) => m[1]))].slice(0, 14); return `${Math.round(html.length / 1000)} mil letras, ${(html.match(/<img/g) ?? []).length} imagens, ${(html.match(/<video/g) ?? []).length} vídeos, ${(h.match(/fbcdn/g) ?? []).length} endereços, campos: ${k.join(", ") || "nenhum"}` }
