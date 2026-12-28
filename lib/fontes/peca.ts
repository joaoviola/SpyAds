import "server-only"
import { semChaves } from "../sigilo"
import sharp from "sharp"
import { contarVariacoes, type Media } from "../ads"
import { dominioDe, ligacao } from "../classificar"
import { segredo } from "../cofre"
import { q } from "../db"
import { UA } from "../navegador"
import { miniaturas } from "../imagem"
import { abrirMedia } from "../media"
import { mediaBoa } from "../media-boa"
import { abrirBruto } from "../links"
import { formaDe, lerPeca, type Leve } from "../peca-leve"
import { gravar, ler } from "../db"
import { chaveOferta, eAfiliado } from "../oferta"
/** A imagem ou o vídeo de um anúncio da Meta. A API não os manda na lista: dá um endereço para ver cada anúncio, que se abre com o acesso do dono. O acesso nunca fica guardado nem aparece em erros. Se a Meta não mostrar, não se insiste. */
export async function pecas(ids: string[] | null, max = 8, tempo = 25_000, forca = false, maxAbertas = max): Promise<{ abertas: number; feitas: number; falhas: number; porque?: string }> {
  const l = (await q("select id from ads where rede = 'meta' and origem = 'oficial' and ($3 or ((jsonb_array_length(media) = 0 or (anunciante_id <> '' and not exists (select 1 from anunciantes d where d.rede = 'meta' and d.id = ads.anunciante_id and d.foto is not null))) and (peca_em is null or peca_em < now() - interval '3 days'))) and ($1::text[] is null or id = any($1)) order by ativo desc, (jsonb_array_length(media) = 0) desc, (cobra <> '{}') desc, (idioma in ('pt', 'en', 'es')) desc, (categoria <> 'outro') desc, ('AO' = any(paises)) desc, (inicio <= current_date - 30) desc, criado desc limit $2", [ids, max, forca])).map((x) => x.id as string), t = l.length ? await segredo("meta") : null; if (!t) return { abertas: 0, feitas: 0, falhas: 0 }
  const n = (await q("insert into tentativas values ('pecas-meta', $1, now() + interval '1 day') on conflict (chave) do update set n = case when tentativas.ate < now() then excluded.n else tentativas.n + excluded.n end, ate = case when tentativas.ate < now() then excluded.ate else tentativas.ate end returning n", [l.length]))[0].n; if (n > 6000) return { abertas: 0, feitas: 0, falhas: 0 }
  const boas: string[] = []; let falhas = 0, porque = ""
  const ver = (id: string) => `https://www.facebook.com/ads/archive/render_ad/?${new URLSearchParams({ id: id.slice(5), access_token: t })}`
  const guarda = async (id: string, p: Leve | null) => {
    const vs: Media[] = (p?.videos ?? []).filter((v) => mediaBoa(v.url)).map((v) => ({ tipo: "video", url: v.url, ...(mediaBoa(v.capa) ? { capa: v.capa } : {}) })), is: Media[] = [...(p?.imagens ?? []), ...(vs.length ? [] : (p?.videos ?? []).map((v) => v.capa))].filter(mediaBoa).map((url) => ({ tipo: "imagem", url })), m = (vs.length ? vs : is).slice(0, 12)
    // A fotografia verdadeira da página, tirada do cabeçalho do próprio anúncio.
    if (p?.foto && mediaBoa(p.foto)) await (async () => { const r = await abrirMedia(p.foto), b = await sharp(Buffer.from(await r.arrayBuffer())).resize(96, 96, { fit: "cover" }).webp({ quality: 80 }).toBuffer(); await q("insert into anunciantes (rede, id, nome, foto) select 'meta', anunciante_id, anunciante, $2 from ads where id = $1 and anunciante_id <> '' on conflict (rede, id) do update set foto = excluded.foto", [id, b]) })().catch(() => {})
    if (!m.length) { falhas++; porque = p ? `a página mostrou: ${semChaves(p.texto).slice(0, 200)}` : "a página não abriu"; await q("update ads set peca_em = now() where id = $1", [id]); return }
    const u = p!.links.map(ligacao).find((x) => x && !/(^|\.)(facebook|instagram|fb|meta)\.com$/.test(dominioDe(x))) ?? ""
    await q("update ads set peca_em = now(), media = $2::jsonb, formato = $3, link = coalesce(nullif($4, ''), link), dominio = coalesce(nullif($5, ''), dominio), oferta = coalesce(nullif($6, ''), oferta), afiliado = afiliado or $7, tentou = false, mapeado = case when $4 <> '' and link = '' then null else mapeado end where id = $1", [id, JSON.stringify(m), vs.length ? "video" : m.length > 1 ? "carrossel" : "imagem", u, u ? dominioDe(u) : "", u ? chaveOferta(u) : "", u ? eAfiliado(u) : false]); boas.push(id)
  }
  // Primeiro lê-se só o código da página, que é rápido. O navegador fica para os que não o trazem escrito.
  const fim = Date.now() + tempo, fila = [...l], resto: string[] = []; let lidas = 0, vazias = 0, estado = 0, forma = ""
  await Promise.all(Array.from({ length: 5 }, async () => { for (let id = fila.shift(); id; id = fila.shift()) {
    if (Date.now() > fim) return; if (vazias >= 6 && !lidas) { resto.push(id); continue }
    const r = await abrirBruto(ver(id), { max: 3_000_000, ua: UA, aceita: "text/html" }).catch(() => null), p = r?.estado === 200 ? lerPeca(r.corpo.toString("utf8")) : null; estado = r?.estado ?? 0
    if (p) { lidas++; await guarda(id, p).catch(() => {}) } else { vazias++; if (r) forma ||= formaDe(r.corpo.toString("utf8")); resto.push(id) }
  } }))
  const abrir = resto.slice(0, maxAbertas)
  if (abrir.length && fim - Date.now() > 4_000) { const { verPecas } = await import("../navegador"); await verPecas(abrir.map((id) => ({ id, url: ver(id) })), fim - Date.now(), guarda) }
  const hoje = new Date().toISOString().slice(0, 10), c = await ler<{ dia: string; lidas: number; abertas: number }>("pecas_modo", { dia: hoje, lidas: 0, abertas: 0 }), z = c.dia === hoje ? c : { dia: hoje, lidas: 0, abertas: 0 }
  await gravar("pecas_modo", { dia: hoje, lidas: z.lidas + lidas, abertas: z.abertas + abrir.length, estado, forma })
  if (boas.length) { await miniaturas(boas, boas.length); await contarVariacoes(boas) } return { abertas: abrir.length, feitas: boas.length, falhas, porque }
}
