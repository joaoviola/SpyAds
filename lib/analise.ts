import type { Ad } from "./ads"
const ANGULOS: [string, RegExp][] = [["Dor ou problema", /\b(cansad[oa]|sofr|dor(es)?|problema|dificuldade|tired|struggl|pain|harto|chega de|cansou)\b/i], ["Curiosidade", /\b(segredo|descubr|descobr|ningu[ée]m|secret|nobody|sab[ií]as|você sabia|this is why|o truque)\b/i], ["Prova social", /(\d[\d.,]*\s?(mil|k|milh)?\+?\s?(clientes|alunos|pessoas|customers|reviews|avalia)|testemunh|depoiment|5 estrelas|★|⭐)/i], ["Urgência", /\b([úu]ltim[oa]s?|s[óo] hoje|hoje|limitad[oa]|acaba|corre|today only|last chance|limited|hurry)\b/i], ["Poupança ou desconto", /(\d{1,2}\s?%|desconto|promo[çc]|oferta|gr[áa]tis|free|sale|rebaja|gratis)/i], ["Garantia e confiança", /\b(garantia|devolu|reembolso|guarantee|refund|seguro|original|certificad)\b/i], ["Pagamento na entrega", /(pagamento na entrega|pague (ao|quando) receber|no acto da entrega|cash on delivery|\bCOD\b|contra ?entrega)/i], ["Transformação", /\b(antes e depois|em \d+ (dias|semanas)|resultado|transform|before and after|in \d+ days)\b/i], ["Novidade", /\b(novo|nova|lan[çc]amento|chegou|new|nuevo|finalmente)\b/i]]
export const gancho = (t: string) => { const l = t.replace(/\s+/g, " ").trim(); return (/^.{12,}?[.!?…:](?=\s|$)/.exec(l)?.[0] ?? l).slice(0, 180) }
export function analisar(a: Ad) {
  const t = `${a.texto}\n${a.titulo}`, angulos = ANGULOS.filter((x) => x[1].test(t)).map((x) => x[0]), precos = [...new Set([...t.matchAll(/(?:R\$|US\$|\$|€|£|Kz)\s?\d[\d.,]*|\d[\d.,]*\s?(?:Kz|€|MT)\b/gi)].map((m) => m[0].trim()))].slice(0, 4), dicas: string[] = []
  const d = a.dias ?? 0
  if (d >= 30 && a.ativo) dicas.push(`Está no ar há ${d} dias seguidos. Ninguém paga tanto tempo por um anúncio que perde dinheiro: estude-o primeiro.`); else if (d <= 7 && a.ativo) dicas.push("É recente. Crie um alerta e veja se ainda corre daqui a duas semanas antes de investir.")
  if (!a.ativo) dicas.push(`Parou${a.parado != null ? ` há ${a.parado} dias` : ""}. Correu ${d} dias: ${d >= 30 ? "resultou durante um tempo, pode ter cansado o público." : "provavelmente não deu resultado."}`)
  if (a.versoes >= 3) dicas.push(`Tem ${a.versoes} versões do mesmo criativo, sinal de que o anunciante está a aumentar o investimento.`)
  if ((a.total ?? 0) >= 20) dicas.push(`A página corre ${a.total} anúncios ao mesmo tempo. Veja-os todos: o que se repete em vários é a oferta que resulta.`)
  if (!angulos.includes("Prova social")) dicas.push("Não mostra prova social. A sua versão pode ganhar aqui, com testemunhos verdadeiros.")
  if (!angulos.includes("Garantia e confiança") && ["fisico", "dropshipping"].includes(a.categoria)) dicas.push("Não fala de garantia. Em Angola e Moçambique, dizer que se paga na entrega ou que há troca tira o maior medo.")
  if (a.formato === "imagem") dicas.push("É uma imagem parada. Teste a mesma ideia em vídeo curto vertical, com o produto a ser usado nos primeiros 3 segundos.")
  if (!a.link) dicas.push("Não tem ligação à vista: deve levar a uma conversa. Mande mensagem para conhecer o guião de venda.")
  return { gancho: gancho(a.texto || a.titulo), angulos, precos, cta: a.cta, dicas }
}
/** Sem IA: um guião em branco bem feito, para preencher com o seu produto. */
export function briefing(a: Ad, produto: string, publico: string) {
  const x = analisar(a), p = produto || "[o seu produto]", u = publico || "[o seu público]"
  return `BRIEFING — ${p}\nPara: ${u}\nInspirado na estrutura de um anúncio que corre há ${a.dias ?? "?"} dias. Use textos, imagens e provas suas.\n\n1. GANCHO (0–3 s)\nO original abre com ${x.angulos[0]?.toLowerCase() ?? "uma afirmação direta"}. Escreva três aberturas suas do mesmo tipo e teste as três.\n\n2. PROBLEMA (3–8 s)\nO que ${u} já tentou e não resultou?\n\n3. SOLUÇÃO (8–18 s)\nMostre ${p} a ser usado, em grande plano. Uma vantagem por cena.\n\n4. PROVA (18–24 s)\nUm testemunho ou resultado verdadeiro, com nome e autorização da pessoa.\n\n5. OFERTA (24–30 s)\nPreço, o que inclui e como se paga.${x.precos.length ? ` O original mostra ${x.precos.join(" e ")}.` : " O original não mostra preço."}\n\n6. CHAMADA\n${x.cta ? `O original usa "${x.cta}".` : ""} Diga um só passo: comprar, ou mandar mensagem.\n\nFORMATOS: vertical 9:16 para Reels, Stories e TikTok; 4:5 para o feed.\nTESTE: três ganchos, o mesmo corpo. Ao fim de três dias fica o melhor.`
}

/** Porque é que está neste nível, com as regras à vista. São os sinais que se conseguem ver de fora: a rede não publica vendas. */
export function porque(a: Ad): { bom: boolean; t: string }[] {
  const d = a.dias ?? 0, n = a.total ?? 0
  const c = a.detalhes.ctr
  if (!a.inicio && a.nota > 0) return [{ bom: c != null && c <= 0.2, t: c != null ? `O TikTok põe-no nos ${Math.max(1, Math.round(c * 100))}% com mais cliques do setor.` : "O TikTok escolheu-o para a lista dos melhores anúncios." }, ...(a.detalhes.gostos ? [{ bom: a.detalhes.gostos >= 1000, t: `${a.detalhes.gostos.toLocaleString("pt-PT")} gostos.` }] : []), ...(a.detalhes.orcamento ? [{ bom: /high/i.test(a.detalhes.orcamento), t: `Investimento ${/high/i.test(a.detalhes.orcamento) ? "alto" : /medium/i.test(a.detalhes.orcamento) ? "médio" : "baixo"}, segundo o TikTok.` }] : []), { bom: false, t: "Esta lista não diz há quantos dias o anúncio corre." }]
  return [
    { bom: a.ativo && d >= 14, t: !a.ativo ? "Está parado. Quem está a vender não desliga." : d >= 30 ? `${d} dias seguidos no ar. Um anúncio que perde dinheiro é desligado muito antes.` : d >= 14 ? `${d} dias no ar: já passou a fase de teste.` : `Só ${d} ${d === 1 ? "dia" : "dias"} no ar. Antes dos 14 dias ainda se está a testar.` },
    { bom: a.versoes >= 3, t: a.versoes >= 3 ? `${a.versoes} versões do mesmo criativo. Só se duplica o que resulta.` : a.versoes === 2 ? "Duas versões: ainda está a comparar." : "Uma só versão: ainda não está a escalar." },
    { bom: n >= 10, t: n >= 10 ? `A página tem ${n.toLocaleString("pt-PT")} anúncios no ar ao mesmo tempo.` : n ? `A página tem ${n} ${n === 1 ? "anúncio" : "anúncios"} no ar: investimento pequeno.` : "Ainda não contei os anúncios desta página." },
    { bom: a.plataformas.length >= 2, t: a.plataformas.length >= 2 ? `Corre em ${a.plataformas.length} redes.` : "Corre numa só rede." },
    ...((a.alcance ?? 0) > 0 ? [{ bom: a.alcance! >= 100000, t: `Alcançou ${a.alcance!.toLocaleString("pt-PT")} pessoas, segundo a rede.` }] : []),
  ]
}

const TELA: Record<string, [string, string]> = { vertical: ["Reels e Stories", "A peça é ao alto, enche o ecrã do telemóvel."], retrato: ["Feed do telemóvel", "A peça é um pouco mais alta do que larga, a forma que ocupa mais feed."], quadrado: ["Feed", "A peça é quadrada, serve o feed e o Marketplace."], horizontal: ["Feed do computador e vídeos", "A peça é larga."] }
const NREDE: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", messenger: "Messenger", threads: "Threads", audience_network: "Audience Network", marketplace: "Marketplace", tiktok: "TikTok" }
export interface Linha { t: string; v: string; nota?: string; falta?: boolean }
/** A estratégia do concorrente, linha a linha, como um professor a explicaria. O que a rede não publica diz-se que não se sabe. */
export function estrategia(a: Ad, casas: string[], loja: string): { linhas: Linha[]; seu: string[] } {
  const x = analisar(a), d = a.detalhes, eu = !!d.em, redes = a.plataformas.map((r) => NREDE[r] ?? r), tela = TELA[a.tela], idades = d.faixas || "", mulheres = (d.idades ?? []).reduce((s, i) => s + i[1], 0), homens = (d.idades ?? []).reduce((s, i) => s + i[2], 0), topo = [...(d.idades ?? [])].sort((p, q) => q[1] + q[2] - p[1] - p[2])[0], quem = mulheres + homens ? `${Math.round((Math.max(mulheres, homens) / (mulheres + homens)) * 100)}% de quem viu são ${mulheres >= homens ? "mulheres" : "homens"}` : ""
  const longe = "Só se publica para anúncios vistos na Europa e no Reino Unido."
  const linhas: Linha[] = [
    { t: "Onde corre", v: redes.length === 1 ? `Só no ${redes[0]}` : redes.slice(0, -1).join(", ") + (redes.length > 1 ? ` e ${redes.at(-1)}` : ""), nota: redes.length === 1 ? "Escolheu uma rede à mão: sabe onde está o cliente dele." : "Deixa a rede distribuir. É o que se usa quando ainda se procura o melhor sítio, ou quando o orçamento é grande." },
    tela ? { t: "Feito para", v: tela[0], nota: `${tela[1]} Lê-se pela forma da peça: a rede não publica o posicionamento exato.` } : { t: "Feito para", v: "Por ver", nota: "Ainda não tenho a imagem deste anúncio.", falta: true },
    d.publico ? { t: "Público", v: d.publico[0].toUpperCase() + d.publico.slice(1), nota: quem ? `${quem}.` : undefined } : { t: "Público", v: eu ? "A rede não publicou" : "Por ver", nota: eu ? longe : `Ainda não foi pedido à rede. ${longe}`, falta: true },
    ...(idades ? [{ t: "Idades escolhidas", v: idades }] : topo ? [{ t: "Quem mais viu", v: `${topo[0]} anos`, nota: "A idade que a rede acabou por preferir. Costuma ser a que mais compra." }] : []),
    { t: "Interesses", v: d.lista ? "Usa uma lista própria de clientes" : "Não são publicados", nota: d.lista ? "Está a falar com quem já o conhece, ou com pessoas parecidas." : "Nem a Meta nem o TikTok mostram os interesses escolhidos. Comece com público aberto e deixe o texto e a imagem escolherem as pessoas.", falta: !d.lista },
    ...(d.objetivo ? [{ t: "Objetivo da campanha", v: d.objetivo }] : []),
    { t: "Como abre", v: x.gancho ? `"${x.gancho}"` : "Sem texto", nota: x.angulos.length ? `Vende por: ${x.angulos.join(", ").toLowerCase()}.` : undefined },
    { t: "O que pede", v: a.cta || "Nenhum botão", nota: !a.link ? "Sem ligação à vista: deve levar a uma conversa." : undefined },
    { t: "Para onde leva", v: a.dominio || (a.link ? loja : "Uma conversa") },
    casas.length ? { t: "Cobra com", v: casas.join(", "), nota: "Visto no fim do funil." } : { t: "Cobra com", v: a.mapeado ? "Nenhuma casa conhecida" : "Por ver", nota: a.mapeado ? "Segui o funil e não encontrei página de pagamento conhecida. Pode cobrar na entrega, por mensagem, ou num sistema próprio." : "Vê-se quando o funil, mais abaixo, acabar de abrir.", falta: true },
  ]
  const seu = [
    `Grave ou desenhe ${a.tela === "vertical" || a.tela === "horizontal" ? "ao alto (9:16), para Reels e Stories" : "em 4:5 para o feed, e uma versão ao alto (9:16) para Reels e Stories"}. ${a.formato === "video" ? "O dele é vídeo: mostre o produto a ser usado nos primeiros 3 segundos." : "O dele é imagem parada: um vídeo curto com a mesma ideia já o distingue."}`,
    x.angulos[0] ? `Abra com ${x.angulos[0].toLowerCase()}, como ele, mas com uma frase sua. Escreva três e teste as três.` : "Escreva três aberturas diferentes e teste as três.",
    d.publico ? `Comece pelo público dele (${d.publico}${idades ? `, ${idades}` : ""}) e, ao lado, um público aberto. Fica o que vender mais barato.` : "Comece com público aberto no seu país, sem interesses. Só aperte se, ao fim de três ou quatro dias, vierem pessoas erradas.",
    !x.angulos.includes("Garantia e confiança") ? "Ele não fala de garantia nem de troca. Fale: é aí que pode ganhar." : "Ele promete garantia. Iguale-a, e acrescente uma prova sua, com cliente e nome verdadeiros.",
    a.versoes >= 3 ? `Quando uma peça resultar, faça como ele, que já vai em ${a.versoes} versões: mude só a abertura e mantenha o resto.` : "Não duplique já. Espere que uma peça venda alguns dias seguidos.",
  ]
  return { linhas, seu }
}
