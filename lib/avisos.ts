import "server-only"
import webpush from "web-push"
import { CLASSES } from "./classes"
import { fechar, segredo } from "./cofre"
import { q } from "./db"
import { marcaNome } from "./marca-nome"
import { ofertas, type Mina } from "./minas"
import { posicao } from "./posicao"
/** Avisos no telemóvel e no computador, mesmo com o site fechado. A chave de envio cria-se sozinha e fica no cofre. */
let par: { publicKey: string; privateKey: string } | null = null
export async function chaves() {
  if (par) return par
  const ha = await segredo("avisos"); if (ha) return (par = JSON.parse(ha))
  const n = webpush.generateVAPIDKeys(); await q("insert into segredos (nome, valor) values ('avisos', $1) on conflict (nome) do nothing", [fechar(JSON.stringify(n), "avisos")])
  return (par = JSON.parse(await segredo("avisos")))
}
/** Só se envia para os serviços de avisos dos navegadores: um endereço inventado não passa daqui. */
export const deAvisos = (u: string) => { try { const x = new URL(u); return x.protocol === "https:" && !x.port && !x.username && /^(fcm\.googleapis\.com|jmt17\.google\.com|[\w-]+(\.[\w-]+)*\.push\.services\.mozilla\.com|[\w-]+(\.[\w-]+)*\.push\.apple\.com|[\w-]+(\.[\w-]+)*\.notify\.windows\.com)$/.test(x.hostname) } catch { return false } }
interface Recado { titulo: string; corpo: string; url: string; tag?: string }
/** Envia a todos os aparelhos da conta. O que já não existe sai da lista. Fica sempre apontado no site, mesmo que nenhum aparelho o receba. */
export async function enviar(conta: string, r: Recado, apontar = true): Promise<number> {
  const l = await q("select * from empurra where conta = $1 order by em desc limit 10", [conta]); let foi = 0
  if (l.length) { const k = await chaves(), t = JSON.stringify({ ...r, casa: await marcaNome() }); await Promise.all(l.map(async (x) => {
    if (!deAvisos(x.endereco)) return
    try { await webpush.sendNotification({ endpoint: x.endereco, keys: { p256dh: x.p256dh, auth: x.auth } }, t, { TTL: 86400, urgency: "high", timeout: 10_000, vapidDetails: { subject: "https://farejo-ads.vercel.app", ...k } }); foi++; await q("update empurra set falhas = 0 where id = $1", [x.id]) }
    catch (e) { const s = (e as { statusCode?: number }).statusCode; if (s === 404 || s === 410) await q("delete from empurra where id = $1", [x.id]); else await q("with f as (update empurra set falhas = falhas + 1 where id = $1 returning id, falhas) delete from empurra where id in (select id from f where falhas >= 20)", [x.id]) }
  })) }
  if (apontar) await q("insert into recados (conta, titulo, corpo, url, aparelhos) values ($1, $2, $3, $4, $5)", [conta, r.titulo, r.corpo, r.url, foi]); return foi
}
interface Quando { quando: string; horas: number; hora: number; fuso: string; avisado_em: string | Date | null }
/** Já é altura? Logo que encontrar, de tantas em tantas horas, ou uma vez por dia a partir da hora escolhida, na hora da pessoa. */
export function eAltura(m: Quando, agora = new Date()): boolean {
  const u = m.avisado_em ? new Date(m.avisado_em) : null
  if (m.quando === "logo") return true
  if (m.quando === "horas") return !u || agora.getTime() - u.getTime() >= m.horas * 3600_000 - 5 * 60_000
  if (m.quando !== "dia") return false
  const p = (d: Date) => { const x = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: m.fuso || "Africa/Luanda", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(d).map((y) => [y.type, y.value])); return { dia: `${x.year}-${x.month}-${x.day}`, h: Number(x.hour) } }
  const n = p(agora); return n.h >= m.hora && (!u || p(u).dia < n.dia)
}
const plural = (n: number, um: string, mais: string) => `${n} ${n === 1 ? um : mais}`
/** Cada oferta avisa-se uma só vez por mina. Só conta o que chega à classificação pedida. */
export async function avisarMinas(conta = "") {
  const ms = (await q("select m.* from minas m join contas c on c.id = m.conta where m.quando <> '' and m.ativa and c.ativa and c.eliminada is null and ($1 = '' or m.conta = $1) order by m.avisado_em asc nulls first limit 40", [conta])) as (Mina & Quando & { nivel: number })[]; let foram = 0
  for (const m of ms) {
    if (!eAltura(m)) continue
    const { l } = await ofertas(m, m.conta), boas = l.filter((x) => x.a.pontos >= m.nivel), k = (x: (typeof l)[number]) => (x.a.oferta || x.a.id).slice(0, 400), ja = new Set((await q("select chave from avisadas where mina = $1 and chave = any($2)", [m.id, boas.map(k)])).map((x) => x.chave as string)), novas = boas.filter((x) => !ja.has(k(x)))
    await q("update minas set avisado_em = now() where id = $1", [m.id]); if (!novas.length) continue
    await q("insert into avisadas (mina, chave) select $1, x from unnest($2::text[]) x on conflict do nothing", [m.id, novas.map(k)])
    const t = novas[0], nome = CLASSES[m.nivel - 1]?.nome.toLowerCase(), onde = posicao([t.a]).resumo.replace("Provavelmente ", "").replace(/^Ainda.*/, "")
    await enviar(m.conta, { titulo: `${m.nome}: ${plural(novas.length, "oferta nova", "ofertas novas")}`, corpo: `${t.a.anunciante || "Anunciante"}: ${t.a.dias == null ? "" : `${plural(t.a.dias, "dia", "dias")} no ar, `}${plural(t.a.versoes, "variação", "variações")}, ${t.n} de 6 sinais${onde ? `, ${onde}` : ""}.${novas.length > 1 ? ` E mais ${novas.length - 1}, de “${nome}” para cima.` : ""}`, url: novas.length === 1 ? `/anuncio/${encodeURIComponent(t.a.id)}` : `/minerador?m=${m.id}`, tag: `mina-${m.id}` }); foram++
  }
  return foram
}
/** Anúncios novos das páginas, palavras e sites que se seguem. */
export async function avisarVigias(conta = "") {
  const l = await q("with n as (update novidades x set avisada = true from vigias v where v.id = x.vigia and not x.avisada and ($1 = '' or v.conta = $1) returning x.vigia, x.lida) select v.id, v.conta, v.nome, v.tipo, count(*)::int as n from n join vigias v on v.id = n.vigia where not n.lida group by 1, 2, 3, 4", [conta])
  for (const v of l.slice(0, 40)) await enviar(v.conta, { titulo: `${v.nome}: ${plural(v.n, "anúncio novo", "anúncios novos")}`, corpo: v.tipo === "anunciante" ? "Esta página que segue acabou de lançar." : "Apareceu no que está a seguir.", url: `/explorar?vigia=${v.id}&ordem=novos`, tag: `vigia-${v.id}` }); return l.length
}
