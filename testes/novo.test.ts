import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import vm from "node:vm"
import { CLASSES, classeDe, nivel } from "../lib/classes"
import { ESTIMATIVA, FALTA, FONTE, leitura, metricas } from "../lib/metricas"
import { Disjuntor, esperaPedida, insistir, medida, novaMedida, recuo } from "../lib/fontes/rede"
import { clicaveis, lerPagina, pisavel, tipoDe } from "../lib/links"
import { lerTopo, lerMeta } from "../lib/fontes/mundial"
import { SQL } from "../lib/esquema"
import { lerPeca } from "../lib/fontes/peca"
import { pode } from "../lib/permissoes"
const c: any = { URL, Date, Intl, console }; vm.createContext(c); vm.runInContext(readFileSync("extensao/nucleo.js", "utf8"), c); const F = c.Farejo
const CERTO: [number, string][] = [[0, "teste"], [1, "teste"], [14, "teste"], [15, "observacao"], [29, "observacao"], [30, "promissor"], [44, "promissor"], [45, "validado"], [89, "validado"], [90, "vencedor"], [179, "vencedor"], [180, "altamente"], [900, "altamente"]]
const dia = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` }
test("classificação: os limites, no site e na extensão", () => {
  for (const [n, k] of CERTO) { assert.equal(nivel(classeDe(n)).id, k, `${n} dias`); const a = { inicio: dia(n), ativo: true }; assert.equal(F.nivel(F.classe(a)), k, `extensão ${n}`); assert.equal(F.nome(F.classe(a)), nivel(classeDe(n)).nome) }
  assert.equal(nivel(classeDe(null)).id, "sem"); assert.equal(F.classe({ inicio: null, ativo: true }), 0); assert.equal(CLASSES.length, 6)
})
test("classificação: uma versão ou cem dá o mesmo", () => { for (const v of [1, 100]) assert.equal(F.nivel(F.classe({ inicio: dia(95), ativo: true, versoes: v })), "vencedor") })
test("a base aceita o esquema duas vezes seguidas", async () => { const { PGlite } = await import("@electric-sql/pglite"), db = new PGlite(); await db.exec(SQL); await db.exec(SQL); const r = await db.query<any>("select permissoes from (insert into contas (id, nome, email) values ('a','A','a@a.co') returning permissoes) x").catch(async () => { await db.query("insert into contas (id, nome, email) values ('a','A','a@a.co')"); return db.query<any>("select permissoes from contas") }); assert.equal(r.rows[0].permissoes.length, 8) })
const A = (o: object = {}) => ({ rede: "meta", origem: "mundial", alcance: null, versoes: 1, criativos: 0, textos: 0, detalhes: {}, nota: 0, ...o }) as any, M = (a: any, id: string) => metricas(a).find((m) => m.id === id)!
test("números: o que falta nunca é zero, e o que há diz de onde vem", () => {
  for (const id of ["gostos", "partilhas", "visualizacoes", "impressoes", "alcance", "investimento"]) { const m = M(A(), id); assert.equal(m.v, null); assert.equal(m.origem, FALTA) }
  assert.equal(M(A({ nota: 78, detalhes: { gostos: 0 } }), "gostos").v, "0")
  assert.equal(M(A({ detalhes: { gostos: 9000 } }), "gostos").v, null, "gostos da página não são do anúncio")
  const t = M(A({ rede: "tiktok", alcance: 1000, detalhes: { alcanceFaixa: "1K-10K" } }), "alcance"); assert.equal(t.v, "1 mil a 10 mil"); assert.equal(t.origem, ESTIMATIVA)
  assert.equal(M(A({ alcance: 5000 }), "alcance").origem, FONTE); assert.equal(M(A({ detalhes: { gasto: "100 a 199 EUR" } }), "investimento").v, "100 a 199 EUR")
  assert.match(leitura({ dias: 200, ativo: true, paises: ["BR", "PT"], plataformas: ["facebook"], pontos: 6, inicio: "2026-01-01" }), /^Este anúncio apresenta longevidade elevada e distribuição consistente\. Os dados disponíveis não permitem confirmar a rentabilidade\.$/)
  assert.equal(lerTopo({ id: "1", likes: 5, comments: 2 }, 0, "US").top!.comentarios, 2); assert.equal(lerTopo({ id: "1" }, 0, "US").top!.partilhas, null)
  assert.equal(lerMeta({ ad_archive_id: "9", is_active: true, spend: "<$100", currency: "USD" }, 0, "US").medidas!.gasto, "<$100 USD")
})
const R = (s: number, h: Record<string, string> = {}, b = "{}") => new Response(b, { status: s, headers: h }), faz = (l: (Response | Error)[]) => { let n = 0; return Object.assign(async () => { const x = l[Math.min(n++, l.length - 1)]; if (x instanceof Error) throw x; return x.clone() }, { vezes: () => n }) as any }
const corre = async (l: (Response | Error)[], o: object = {}) => { const f = faz(l), esperas: number[] = [], m = novaMedida(); let r: Response | null = null, e: Error | null = null; await medida.run(m, async () => { try { r = await insistir("x", { fetch: f, dorme: async (ms) => { esperas.push(ms) }, disjuntor: new Disjuntor(), ...o })("https://a.co") } catch (z) { e = z as Error } }); return { r: r as Response | null, e, esperas, m, n: f.vezes() } }
test("rede: insiste no que passa, não insiste no que é resposta", async () => {
  let x = await corre([R(500), R(503), R(200)]); assert.equal(x.r!.status, 200); assert.equal(x.n, 3); assert.equal(x.m.tentativas, 2); assert.equal(x.m.erros.length, 2)
  x = await corre([R(429, { "retry-after": "2" }), R(200)]); assert.equal(x.r!.status, 200); assert.deepEqual(x.esperas, [2000])
  x = await corre([R(429, { "retry-after": "900" })]); assert.equal(x.r!.status, 429); assert.equal(x.n, 1, "não fica à espera quinze minutos")
  x = await corre([Object.assign(new Error("t"), { name: "TimeoutError" })]); assert.ok(x.e); assert.equal(x.n, 3); assert.match(x.m.erros[0], /sem resposta a tempo/)
  x = await corre([R(401)]); assert.equal(x.n, 1); assert.equal(x.r!.status, 401); x = await corre([R(200, {}, "")]); assert.equal(x.m.recebidas, 1)
  for (let i = 0; i < 200; i++) { const r = recuo(2, 400, 8000); assert.ok(r >= 800 && r <= 1600) } assert.equal(recuo(20, 400, 8000, 1), 8000)
  assert.equal(esperaPedida(null), null); assert.equal(esperaPedida("3"), 3000); assert.equal(esperaPedida(new Date(10_000).toUTCString(), 5000), 5000)
})
test("rede: uma fonte em baixo descansa e volta sozinha", async () => { const d = new Disjuntor(2, 1000); await corre([R(500)], { disjuntor: d }); assert.ok(!d.aberto()); await corre([R(500)], { disjuntor: d }); assert.ok(d.aberto()); const x = await corre([R(200)], { disjuntor: d }); assert.equal(x.n, 0); assert.ok(x.e); assert.ok(!d.aberto(Date.now() + 1500)) })
test("funil: só páginas por onde um cliente passa", () => {
  for (const u of ["https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6/css/all.min.css", "https://cdn.jsdelivr.net/npm/x", "https://fonts.googleapis.com/css2?family=x", "https://claude.ai/code", "https://loja.com/sitemap.xml", "https://loja.com/wp-json/x", "https://loja.com/politica-de-privacidade", "https://loja.com/pages/contact", "https://use.fontawesome.com/a", "https://loja.com/cdn-cgi/l/x", "https://x.com/app.js", "https://static.loja.com/a", "https://help.hotmart.com/pt-br", "https://card-form-element.pci.hotmart.com/x"]) assert.equal(pisavel(u), false, u)
  for (const u of ["https://loja.com/oferta", "https://pay.hotmart.com/A1", "https://pay.kiwify.com.br/x", "https://loja.com/upsell-1", "https://wa.me/244911", "https://sun.eduzz.com/12"]) assert.equal(pisavel(u), true, u)
  const h = `<head><link href="https://cdnjs.cloudflare.com/a.css" rel="stylesheet"><link rel="canonical" href="https://loja.com/x"></head><body><a href="/politica-de-privacidade">Privacidade</a><a href="/sobre">Sobre</a><a class="b" href="https://pay.kiwify.com.br/abc"><span>Quero comprar</span></a><button onclick="location.href='https://loja.com/checkout?x=1'">Comprar</button><a href="https://facebook.com/loja">fb</a><script>const u="https:\\/\\/pay.hotmart.com\\/A1";const j="https://js.stripe.com/v3"</script></body>`
  const l = clicaveis(h, "https://loja.com/oferta").map((x) => x[0]); assert.deepEqual(l.filter((x) => !/facebook/.test(x)).sort(), ["https://loja.com/checkout?x=1", "https://pay.hotmart.com/A1", "https://pay.kiwify.com.br/abc"].sort())
  const p = lerPagina(h, "https://loja.com/oferta"); assert.deepEqual(p.saidas.sort(), ["https://pay.hotmart.com/A1", "https://pay.kiwify.com.br/abc"]); assert.deepEqual([...p.casas].sort(), ["hotmart", "kiwify", "stripe"])
  for (const [u, t] of [["https://a.com/upsell-1", "upsell"], ["https://a.com/oto2", "upsell"], ["https://a.com/downsell", "downsell"], ["https://a.com/obrigado", "fim"], ["https://a.com/cartoon", "pagina"], ["https://a.com/border", "pagina"], ["https://a.com/cart", "pagamento"], ["https://pay.hotmart.com/A", "pagamento"], ["https://a.com/quiz", "quiz"], ["https://api.whatsapp.com/send?phone=1", "conversa"]]) assert.equal(tipoDe(u), t, u)
})
test("permissões: o dono pode tudo, o membro só o que lhe deram", () => { assert.ok(pode({ papel: "dono", permissoes: [] }, "baixar")); assert.ok(!pode({ papel: "membro", permissoes: ["funil"] }, "baixar")); assert.ok(pode({ papel: "membro", permissoes: ["funil"] }, "funil")); assert.ok(!pode({ papel: "membro" }, "funil")) })
test("funil: uma página feita para encravar a leitura não encrava", () => { for (const x of ["<a ", "<script ", "<div onclick='", "<a href='x", "<head", "<", "https:\\/\\/", "<button data-url=\"a"]) { const t = Date.now(); lerPagina(x.repeat(Math.floor(900_000 / x.length)), "https://loja.com/"); assert.ok(Date.now() - t < 4000, `${x}: ${Date.now() - t} ms`) } })
test("página: a imagem com que ela se apresenta", () => { assert.equal(lerPagina('<meta content="/a.jpg?x=1&amp;y=2" property="og:image">', "https://loja.com/p").imagem, "https://loja.com/a.jpg?x=1&y=2"); assert.equal(lerPagina('<img src="/logo.png"><img src="/foto.jpg">', "https://loja.com/p").imagem, "https://loja.com/foto.jpg"); assert.equal(lerPagina("<p>x</p>", "https://loja.com/p").imagem, "") })
test("peça da Meta: tira o vídeo da página do anúncio", () => { const s = lerPeca('x{"snapshot":{"a":"}{\\"","videos":[{"video_hd_url":"https://video.fbcdn.net/v.mp4"}],"b":{"c":1}},"z":1}'); assert.equal(s.videos[0].video_hd_url, "https://video.fbcdn.net/v.mp4"); assert.equal(s.b.c, 1); assert.equal(lerPeca("<html>nada</html>"), null); assert.equal(lerPeca('"snapshot":{"a":'), null) })
test("alcance: tal como a rede o dá, sem acrescentos", () => { const m = (o: object) => M(A({ rede: "tiktok", ...o }), "alcance").v; assert.equal(m({ alcance: 20_000_000 }), "20 milhões"); assert.equal(m({ alcance: 9, detalhes: { alcanceFaixa: "20M" } }), "20 milhões"); assert.equal(m({ alcance: 11_000 }), "11 mil") })
