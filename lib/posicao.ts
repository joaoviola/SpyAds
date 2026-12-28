/** Onde o anúncio passa. As redes são confirmadas; o sítio dentro de cada rede (feed, Stories, Reels) não é publicado por nenhuma, por isso lê-se pela forma das peças e diz-se que é provável. */
export type Certeza = "confirmado" | "provavel" | "menos" | "sem"
export interface Lugar { nome: string; c: Certeza }
export interface Posicao { redes: { rede: string; lugares: Lugar[] }[]; resumo: string; prova: string }
interface Peca { plataformas: string[]; rede: string; tela: string; formato: string }
export function posicao(l: Peca[]): Posicao {
  const n = (f: (p: Peca) => boolean) => l.filter(f).length, alto = n((p) => p.tela === "vertical"), feed = n((p) => p.tela === "retrato" || p.tela === "quadrado"), deitado = n((p) => p.tela === "horizontal"), video = l.some((p) => p.formato === "video" && p.tela === "vertical"), ha = alto + feed + deitado > 0
  const c = (sim: boolean): Certeza => (!ha ? "sem" : sim ? "provavel" : "menos"), noFeed = feed + deitado > 0
  const redes = [...new Set(l.flatMap((p) => (p.plataformas.length ? p.plataformas : p.rede === "tiktok" ? ["tiktok"] : [])))]
  const LUGARES: Record<string, Lugar[]> = {
    facebook: [{ nome: "Feed", c: c(noFeed) }, { nome: "Stories", c: c(alto > 0) }, { nome: "Reels", c: c(video) }], instagram: [{ nome: "Feed", c: c(noFeed) }, { nome: "Stories", c: c(alto > 0) }, { nome: "Reels", c: c(video) }],
    messenger: [{ nome: "Dentro do Messenger", c: "confirmado" }], whatsapp: [{ nome: "Dentro do WhatsApp", c: "confirmado" }], threads: [{ nome: "Feed do Threads", c: "confirmado" }], audience_network: [{ nome: "Dentro de outras aplicações", c: "confirmado" }], marketplace: [{ nome: "Marketplace", c: "confirmado" }], tiktok: [{ nome: "Dentro do TikTok", c: "confirmado" }] }
  const meta = redes.some((r) => r === "facebook" || r === "instagram"), cima = video ? "Stories e Reels" : "Stories"
  const resumo = !meta ? "" : !ha ? "Ainda não tenho a imagem ou o vídeo para ler o posicionamento." : alto && noFeed ? (video ? "Provavelmente feed, Stories e Reels" : "Provavelmente feed e Stories") : alto ? `Provavelmente só ${cima}` : "Provavelmente só feed"
  const parte = (k: number, um: string, mais: string) => (k ? `${k} ${k === 1 ? um : mais}` : ""), prova = [parte(alto, "peça ao alto (9:16)", "peças ao alto (9:16)"), parte(feed, "peça quadrada ou 4:5", "peças quadradas ou 4:5"), parte(deitado, "peça deitada", "peças deitadas")].filter(Boolean).join(", ")
  return { redes: redes.filter((r) => LUGARES[r]).map((r) => ({ rede: r, lugares: LUGARES[r] })), resumo, prova }
}
