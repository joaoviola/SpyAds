import "server-only"
import { semChaves } from "../sigilo"
import { Aviso } from "../aviso"
import { classificar, dominioDe, idiomaDe, ligacao } from "../classificar"
import { q } from "../db"
import { chaveOferta, eAfiliado } from "../oferta"
import { segredo } from "../cofre"
import { irFicha, tokenTikTok } from "./oficial"
import { explicar, fichaTikTok, type Falha } from "./tiktok"
const POR_DIA = 3000
/** Vai buscar ao TikTok a legenda, a página de venda e os países de cada anúncio. Grátis, uma vez por anúncio. */
export async function fichas(ids: string[] | null, max = 12, tempo = 8_000): Promise<{ feitas: number; falha?: Falha }> {
  if (!(await segredo("tiktok_key"))) return { feitas: 0 }
  const l = (await q("select id from ads where rede = 'tiktok' and length(id) < 25 and detalhes->>'em' is null and ($1::text[] is null or id = any($1)) order by visto desc, id limit $2", [ids, max])).map((x) => x.id as string); if (!l.length) return { feitas: 0 }
  const n = (await q("insert into tentativas values ('fichas-tiktok', $1, now() + interval '1 day') on conflict (chave) do update set n = case when tentativas.ate < now() then excluded.n else tentativas.n + excluded.n end, ate = case when tentativas.ate < now() then excluded.ate else tentativas.ate end returning n", [l.length]))[0].n
  if (n > POR_DIA && l.length > 1) return { feitas: 0 }
  const t = await tokenTikTok(), fim = Date.now() + tempo; let feitas = 0, falha: Falha | undefined
  const um = async () => { for (let id = l.shift(); id && !falha && Date.now() < fim; id = l.shift()) { const r = await fichaTikTok(t, id.slice(7), irFicha); if (r.falha) { if (r.falha.http === 429 || r.falha.http === 401 || r.falha.codigo.includes("limit") || l.length === 0) falha = r.falha; continue } const x = r.ficha!, u = ligacao(x.link)
    await q("update ads set detalhes = detalhes || $2, titulo = coalesce(nullif($3, ''), titulo), cta = coalesce(nullif($4, ''), cta), link = coalesce(nullif($5, ''), link), dominio = coalesce(nullif($6, ''), dominio), oferta = coalesce(nullif($7, ''), oferta), afiliado = $8, alcance = coalesce($9, alcance), paises = case when cardinality($10::text[]) > 0 then $10::text[] else paises end, categoria = case when categoria = 'outro' then $11 else categoria end, idioma = coalesce(nullif($12, ''), idioma), media = case when jsonb_array_length($13::jsonb) > 0 then $13::jsonb else media end, formato = case when jsonb_array_length($13::jsonb) = 0 and jsonb_array_length(media) = 0 then 'texto' else formato end where id = $1", [id, JSON.stringify({ em: new Date().toISOString().slice(0, 10), alcance: x.alcance, alcanceFaixa: x.alcanceFaixa, paises: x.vistos, idades: x.idades, publico: x.publico, seguidores: null, gostos: null, pagador: x.pagador, objetivo: x.objetivo, faixas: x.faixas }), x.titulo, x.cta, u, u ? dominioDe(u) : "", u ? chaveOferta(u) : "", u ? eAfiliado(u) : false, x.alcance, x.paises, classificar({ texto: "", titulo: x.titulo, cta: x.cta, dominio: u ? dominioDe(u) : "", link: u }), idiomaDe(x.titulo), JSON.stringify(x.media)]); feitas++ } }
  await Promise.all(Array.from({ length: 6 }, um)); if (falha) console.warn("tiktok ficha", falha.codigo, falha.http, falha.registo, semChaves(falha.texto))
  return { feitas, falha }
}
/** Os endereços dos vídeos do TikTok caducam. Quando um deixa de abrir, pede-se outro e guarda-se. */
export async function renovar(id: string): Promise<{ tipo: string; url: string }[] | null> {
  if (!id.startsWith("tiktok:") || id.length > 24 || !(await segredo("tiktok_key"))) return null
  // Um pedido repetido não pode gastar o limite do TikTok: três tentativas por anúncio e por hora.
  const n = (await q("insert into tentativas values ($1, 1, now() + interval '1 hour') on conflict (chave) do update set n = case when tentativas.ate < now() then 1 else tentativas.n + 1 end, ate = case when tentativas.ate < now() then excluded.ate else tentativas.ate end returning n", [`renovar:${id}`]))[0].n; if (n > 3) return null
  const m = (await fichaTikTok(await tokenTikTok(), id.slice(7), irFicha)).ficha?.media; if (!m?.length) return null
  await q("update ads set media = $2 where id = $1", [id, JSON.stringify(m)]); return m
}
export async function umaFicha(id: string) { const r = await fichas([id], 1); if (r.falha) throw new Aviso(explicar(r.falha), 502); return r }
