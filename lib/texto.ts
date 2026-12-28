/** Texto sem acentos nem maiúsculas, para "promoção" e "PROMOCAO" serem a mesma palavra. A base usa a mesma tabela. */
export const DE = "áàâãäåéèêëíìîïóòôõöúùûüçñ", PARA = "aaaaaaeeeeiiiiooooouuuucn"
export const plano = (s: string) => [...s.toLowerCase()].map((c) => { const i = DE.indexOf(c); return i < 0 ? c : PARA[i] }).join("")
/** As palavras do que se escreveu, sem pontuação. Só letras e números: nada do que a pessoa escreve chega à base como expressão. */
export const palavrasDoTexto = (s: string) => (plano(s).match(/[\p{L}\p{N}]+/gu) ?? []).slice(0, 12)
const FORA = "[^[:alnum:]]"
/** A frase tal e qual, como palavras inteiras: "gato" não encontra "obrigatório". */
export const frase = (s: string) => { const l = palavrasDoTexto(s); return l.length ? `(^|${FORA})${l.join(`${FORA}+`)}($|${FORA})` : "" }
export const algumaFrase = (l: string[]) => { const f = l.map((s) => palavrasDoTexto(s).join(`${FORA}+`)).filter(Boolean); return f.length ? `(^|${FORA})(${f.join("|")})($|${FORA})` : "" }
