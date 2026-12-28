/** Texto sem acentos nem maiúsculas, para "promoção" e "PROMOCAO" serem a mesma palavra. A base usa a mesma tabela. */
export const DE = "áàâãäåéèêëíìîïóòôõöúùûüçñ", PARA = "aaaaaaeeeeiiiiooooouuuucn"
export const plano = (s: string) => [...s.toLowerCase()].map((c) => { const i = DE.indexOf(c); return i < 0 ? c : PARA[i] }).join("")
/** As palavras do que se escreveu, sem pontuação. Só letras e números: nada do que a pessoa escreve chega à base como expressão. */
export const palavrasDoTexto = (s: string) => (plano(s).match(/[\p{L}\p{N}]+/gu) ?? []).slice(0, 12)
const FORA = "[^[:alnum:]]"
/** A frase tal e qual, como palavras inteiras: "gato" não encontra "obrigatório". */
export const frase = (s: string) => { const l = palavrasDoTexto(s); return l.length ? `(^|${FORA})${l.join(`${FORA}+`)}($|${FORA})` : "" }
export const algumaFrase = (l: string[]) => { const f = l.map((s) => palavrasDoTexto(s).join(`${FORA}+`)).filter(Boolean); return f.length ? `(^|${FORA})(${f.join("|")})($|${FORA})` : "" }

/** "kikoloonline.com" dá "kikolo online". A Meta procura no texto e no nome da página, e quase nunca pelo endereço. */
export function marcaDoSite(site: string) { const r = site.toLowerCase().replace(/^www\./, "").split(".")[0].replace(/[-_]+/g, " ").trim(), m = /^(online|loja|shop|store|tienda|get|use|try|my)?(.+?)(online|loja|shop|store|oficial|official|angola|brasil|app|digital|express)?$/.exec(r.replace(/ /g, "")); if (r.includes(" ")) return r; const p = m && m[2].length > 3 ? [m[1], m[2], m[3]].filter(Boolean).join(" ") : r; return p.length > 3 ? p : "" }
