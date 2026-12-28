import assert from "node:assert/strict"
import { perfilDe } from "@/lib/oferta"
import { readFileSync } from "node:fs"
import test from "node:test"
import vm from "node:vm"
import { publico, abrirPagina, lerPagina } from "../lib/links"
import { classificar, ligacao } from "../lib/classificar"
import { fechar, abrir, novoTotp, totp, totpCerto, cifrarSenha, senhaCerta } from "../lib/cofre"
import { mediaBoa } from "../lib/media"
import { SQL } from "../lib/esquema"
import { paisesDe } from "../lib/regioes"
import { sobre } from "../lib/marca"
const c: any = { URL, Date, Intl, console }; vm.createContext(c); vm.runInContext(readFileSync("extensao/nucleo.js", "utf8"), c); const F = c.Farejo
test("endereços internos nunca se visitam", async () => {
  for (const x of ["127.0.0.1", "10.1.1.1", "169.254.169.254", "172.20.0.1", "192.168.1.1", "100.64.0.1", "0.0.0.0", "::1", "fe80::1", "fd00::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "64:ff9b::7f00:1", "2002:7f00:1::", "2001:db8::1", "224.0.0.1"]) assert.equal(publico(x), false, x)
  for (const x of ["8.8.8.8", "1.1.1.1", "2606:4700::1111", "2001:4860:4860::8888"]) assert.equal(publico(x), true, x)
  for (const u of ["http://127.0.0.1/", "http://[::1]/", "http://localhost/", "http://2130706433/", "http://0x7f.1/", "file:///etc/passwd", "http://a.com:8080/", "http://u:p@a.com/", "http://x.internal/", "gopher://a.com"]) await assert.rejects(abrirPagina(u), undefined, u)
})
test("só ficheiros da Meta e do TikTok", () => { for (const u of ["https://a.fbcdn.net/x.jpg", "https://p16.tiktokcdn-eu.com/a"]) assert.ok(mediaBoa(u)); for (const u of ["http://a.fbcdn.net/x", "https://fbcdn.net.mau.com/x", "https://maufbcdn.net/", "https://a.fbcdn.net:8443/", "https://x@a.fbcdn.net/"]) assert.ok(!mediaBoa(u), u) })
test("cofre, palavra-passe e código do telemóvel", async () => {
  const x = fechar("segredo", "a"); assert.equal(abrir(x, "a"), "segredo"); assert.throws(() => abrir(x, "b")); assert.ok(!x.includes("segredo"))
  const s = await cifrarSenha("uma frase comprida"); assert.ok(await senhaCerta("uma frase comprida", s)); assert.ok(!(await senhaCerta("outra", s)))
  assert.equal(totp("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", 1), "287082"); const k = novoTotp(); assert.ok(totpCerto(k, totp(k))); assert.equal(totpCerto(k, "abcdef"), 0) })
test("datas em várias línguas", () => { const d = (t: string, m = false) => [...F.datas(t, m)]; assert.deepEqual(d("Started running on Nov 25, 2026"), ["2026-11-25"]); assert.deepEqual(d("Veiculação iniciada em 9 de fev de 2026"), ["2026-02-09"]); assert.deepEqual(d("25 de dez. de 2025 - 3 de jan. de 2026"), ["2025-12-25", "2026-01-03"]); assert.deepEqual(d("Começou a 05/11/2026"), ["2026-11-05"]); assert.deepEqual(d("First shown: 11/05/2026", true), ["2026-11-05"]); assert.deepEqual(d("Publicado el 12 ago 2026"), ["2026-08-12"]) })
test("números das páginas", () => { assert.equal(F.numero("~11,000"), 11000); assert.equal(F.numero("1.234"), 1234); assert.equal(F.numero("10K-100K"), 10000); assert.equal(F.numero("2.5M"), 2500000) })
test("ligações limpas e seguras", () => { for (const f of [ligacao, F.ligacao]) { assert.equal(f("https://l.facebook.com/l.php?u=https%3A%2F%2Fa.com%2Fp%3Ffbclid%3D1%26x%3D2&h=z"), "https://a.com/p?x=2"); assert.equal(f("javascript:alert(1)"), ""); assert.equal(f("https://l.facebook.com/l.php?u=javascript%3Aalert(1)"), "") } })
test("categorias", () => { const k = (o: object) => classificar({ texto: "", titulo: "", cta: "", dominio: "", link: "", ...o }); assert.equal(k({ dominio: "play.google.com", cta: "Install now" }), "app"); assert.equal(k({ dominio: "play.google.com", cta: "Play game" }), "jogo"); assert.equal(k({ dominio: "pay.hotmart.com" }), "digital"); assert.equal(k({ dominio: "x.myshopify.com", texto: "frete grátis" }), "dropshipping"); assert.equal(k({ texto: "Roupeiro, entrega em Luanda" }), "fisico"); assert.equal(k({ texto: "Agende a sua consulta na clínica" }), "servico") })
test("leitura de uma página de venda", () => { const p = lerPagina(`<title>Oferta</title><script src="https://cdn.shopify.com/a.js"></script><script>fbq('init','123456789012');ttq.load('CABCDEFGHIJKL1234');</script>Só 15.000 Kz <a href="https://pay.hotmart.com/A">x</a> GTM-ABC123`, "https://a.com/"); assert.ok(p.tecnologia.includes("Shopify") && p.pagamento.includes("Hotmart") && p.pixels.includes("Meta 123456789012") && p.pixels.includes("GTM-ABC123") && p.precos.length === 1); assert.equal(p.saidas[0], "https://pay.hotmart.com/A") })
test("regiões e contraste da marca", () => { assert.deepEqual(paisesDe("locais", ""), ["AO", "BR", "MZ", "PT"]); assert.deepEqual(paisesDe("latam", "MX"), ["MX"]); assert.equal(sobre("#1d3bd1"), "#ffffff"); assert.equal(sobre("#ffe100"), "#15120f") })
test("micro-saas reconhece-se sozinho", () => { const k = (o: object) => classificar({ texto: "", titulo: "", cta: "", dominio: "", link: "", ...o }); assert.equal(k({ texto: "Automatize as suas vendas com o nosso CRM" }), "microsaas"); assert.equal(k({ texto: "7 dias grátis, sem cartão", dominio: "app.fatura.com" }), "microsaas"); assert.equal(k({ texto: "Sistema de gestão para salões", dominio: "play.google.com", cta: "Install now" }), "microsaas"); assert.equal(k({ texto: "Curso online: crie o seu SaaS" }), "digital"); assert.equal(k({ texto: "Frete grátis. Teste grátis em casa", dominio: "x.myshopify.com" }), "dropshipping"); assert.equal(k({ dominio: "play.google.com", cta: "Install now", texto: "Conte as calorias" }), "app") })
test("páginas, escritas de várias maneiras", () => { for (const [a, b] of [["@loja.boa", "loja.boa"], ["facebook.com/lojaboa", "lojaboa"], ["https://m.facebook.com/profile.php?id=61591859365559", "61591859365559"], ["https://www.facebook.com/people/Loja-Boa/61591859365559/", "61591859365559"], ["https://instagram.com/loja_boa/?hl=pt", "loja_boa"], ["https://www.tiktok.com/@loja", "loja"], ["https://facebook.com/marketplace/item/1", ""], ["https://facebook.com/groups/1", ""], ["https://instagram.com/reel/abc", ""], ["loja.com", ""], ["escova alisadora", ""], ["https://mau.com/facebook.com/x", ""]]) assert.equal(perfilDe(a), b, a) })
