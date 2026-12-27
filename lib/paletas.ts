/** Paletas prontas. Cada uma parte de uma cor; os fundos claros e escuros saem dela (ver tons), para o sistema inteiro combinar. */
export interface Paleta { id: string; nome: string; para: string; cor: string }
export const PALETAS: Paleta[] = [
  { id: "cobalto", nome: "Cobalto", para: "A cor de origem. Firme e fácil de ler.", cor: "#1d3bd1" },
  { id: "noite", nome: "Tinta da noite", para: "Séria, para clientes de empresa.", cor: "#1f2f4d" },
  { id: "esmeralda", nome: "Esmeralda", para: "Dinheiro, crescimento e resultados.", cor: "#0b7a55" },
  { id: "petroleo", nome: "Petróleo", para: "Calma e técnica.", cor: "#0e6b7c" },
  { id: "brasa", nome: "Brasa", para: "Quente, combina com o fogo dos vencedores.", cor: "#c2410c" },
  { id: "vinho", nome: "Vinho", para: "Elegante e pouco vista.", cor: "#8f1d3f" },
  { id: "framboesa", nome: "Framboesa", para: "Viva, para moda e beleza.", cor: "#c01b62" },
  { id: "ameixa", nome: "Ameixa", para: "Criativa, para agências.", cor: "#6b2fa0" },
  { id: "oceano", nome: "Oceano", para: "Leve e aberta.", cor: "#0a66b7" },
  { id: "ouro", nome: "Ouro", para: "Prestígio. O texto por cima fica escuro.", cor: "#e0a526" },
  { id: "floresta", nome: "Floresta", para: "Natural e tranquila.", cor: "#3c6b2f" },
  { id: "carvao", nome: "Carvão", para: "Quase sem cor: os anúncios é que brilham.", cor: "#2a2c33" },
]
const c = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), h = (l: number[]) => "#" + l.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")
export const mistura = (a: string, b: string, t: number) => { const x = c(a), y = c(b); return h(x.map((v, i) => v * t + y[i] * (1 - t))) }
/** Texto branco ou escuro, o que se ler melhor por cima da cor. */
export function sobre(cor: string) { const [r, g, b] = c(cor).map((v) => v / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)), l = 0.2126 * r + 0.7152 * g + 0.0722 * b; return 1.05 / (l + 0.05) >= (l + 0.05) / 0.056 ? "#ffffff" : "#15120f" }
export const tons = (cor: string) => ({ claro: { fundo: mistura(cor, "#f8f8f9", 0.025), cartao: "#ffffff", suave: mistura(cor, "#eeeef0", 0.05), linha: mistura(cor, "#e3e3e7", 0.06) }, escuro: { fundo: mistura(cor, "#0c0d10", 0.05), cartao: mistura(cor, "#15161a", 0.06), suave: mistura(cor, "#24262d", 0.08), linha: mistura(cor, "#2a2c34", 0.08), letra: mistura(cor, "#ffffff", 0.42) } })
/** Letras e ícones com a cor da marca sobre fundo claro: cores claras como o ouro escurecem até se lerem. */
export const letraClara = (cor: string) => (sobre(cor) === "#ffffff" ? cor : mistura(cor, "#000000", 0.55))
export const variaveis = (cor: string) => { const t = tons(cor); return { "--marca": cor, "--marca-texto": sobre(cor), "--marca-letra": letraClara(cor), "--marca-claro": t.escuro.letra, "--f-claro": t.claro.fundo, "--s-claro": t.claro.suave, "--l-claro": t.claro.linha, "--f-escuro": t.escuro.fundo, "--c-escuro": t.escuro.cartao, "--s-escuro": t.escuro.suave, "--l-escuro": t.escuro.linha } }
