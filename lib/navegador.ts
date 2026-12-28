import "server-only"
import { semChaves } from "./sigilo"
import { existsSync } from "node:fs"
import type { Browser, Page } from "puppeteer-core"
import { Aviso } from "./aviso"
import { CAPTURA } from "./captura"
import { abrirBruto } from "./links"

export interface Lida { titulo: string; url: string; lang: string; html: string; raiz: { class: string; style: string; id: string }; corpo: { class: string; style: string; id: string }; folhas: { css?: string; href?: string; media?: string }[]; erro?: string }
export type Ficheiros = Map<string, { corpo: Buffer; tipo: string }>
const LOCAIS = [process.env.CHROME ?? "", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"]
/** O navegador não tem internet própria: não resolve nomes e o caminho para fora está morto. Só recebe o que passar pela porta segura de links.ts. */
const PRESO = ["--host-resolver-rules=MAP * ~NOTFOUND", "--proxy-server=http://127.0.0.1:9", "--proxy-bypass-list=<-loopback>", "--force-webrtc-ip-handling-policy=disable_non_proxied_udp", "--disable-web-security", "--disable-extensions", "--disable-background-networking", "--no-first-run", "--mute-audio", "--font-render-hinting=none", "--disable-gpu", "--no-sandbox"]
/** Para ver um anúncio na página que a Meta dá: só fala com o facebook.com e com o armazém de imagens dele. */
const SO_META = PRESO.filter((x) => !/^--(host-resolver|proxy|disable-web-security)/.test(x)).concat("--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE *.facebook.com , EXCLUDE *.fbcdn.net")
async function abrir(args = PRESO): Promise<Browser> {
  const p = await import("puppeteer-core"), aqui = process.env.VERCEL ? "" : LOCAIS.find((x) => x && existsSync(x)) ?? ""
  if (aqui) return p.launch({ executablePath: aqui, args, headless: true })
  const c = (await import("@sparticuz/chromium")).default; return p.launch({ executablePath: await c.executablePath(), args: [...c.args.filter((x) => !/^--(proxy|host-resolver|disable-features=.*IsolateOrigins)/.test(x)), ...args], headless: "shell" })
}
const FORA = /(google-analytics|googletagmanager|doubleclick|facebook\.net|facebook\.com\/tr|analytics\.tiktok|hotjar|clarity\.ms|intercom|crisp\.chat|tawk\.to|zdassets|segment\.(io|com)|sentry\.io|onesignal|snap\.licdn|bat\.bing)/i
async function prender(pg: Page, fs: Ficheiros, comum?: Map<string, Awaited<ReturnType<typeof abrirBruto>>>) {
  let n = 0, bytes = 0
  await pg.setBypassServiceWorker(true); await pg.setRequestInterception(true)
  await pg.evaluateOnNewDocument(() => { for (const k of ["WebSocket", "RTCPeerConnection", "webkitRTCPeerConnection", "WebTransport", "EventSource"]) try { Object.defineProperty(window, k, { value: undefined }) } catch { /* já não existe */ } window.open = () => null; window.alert = () => {}; window.confirm = () => false; window.prompt = () => null })
  pg.on("request", async (r) => {
    const u = r.url(), t = r.resourceType(), nav = r.isNavigationRequest() && r.frame() === pg.mainFrame()
    try {
      if (/^(data|blob):/.test(u)) return await r.continue()
      if (r.method() !== "GET" || !/^https?:/.test(u) || ["media", "websocket", "ping", "eventsource", "manifest"].includes(t) || (r.isNavigationRequest() && !nav) || FORA.test(u) || ++n > 260 || bytes > 45_000_000) return await r.abort()
      let a = u, v = comum?.get(u) ?? (await abrirBruto(a, { max: 9_000_000, ua: UA, aceita: r.headers().accept ?? "*/*" })); if (comum && v.estado === 200 && /script|css/.test(v.tipo)) comum.set(u, v)
      for (let i = 0; i < 5 && v.estado >= 300 && v.estado < 400 && v.local; i++) { a = new URL(v.local, a).toString(); if (nav) return await r.respond({ status: 302, headers: { location: a } }); v = await abrirBruto(a, { max: 9_000_000, ua: UA, aceita: "*/*" }) }
      bytes += v.corpo.length; if (/^(image|font)$/.test(t) && !v.cheio && v.estado === 200) fs.set(u, { corpo: v.corpo, tipo: v.tipo })
      await r.respond({ status: v.estado || 502, contentType: v.tipo || "application/octet-stream", body: v.corpo, headers: { "access-control-allow-origin": "*" } })
    } catch { await r.abort().catch(() => {}) }
  })
}
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36 Farejo/1.0", UAM = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36 Farejo/1.0"
export async function lerPaginaViva(url: string, telemovel = false): Promise<{ lida: Lida; ficheiros: Ficheiros }> {
  const b = await abrir().catch((e) => { console.error("navegador", semChaves((e as Error).message)); throw new Aviso("O navegador interno não arrancou. Use a extensão: abra a página e carregue em Modelar esta página.", 503) }), prazo = setTimeout(() => b.close().catch(() => {}), 75_000), fs: Ficheiros = new Map()
  try {
    const pg = await b.newPage(); await pg.setViewport(telemovel ? { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { width: 1280, height: 900 }); await pg.setUserAgent({ userAgent: telemovel ? UAM : UA }); await prender(pg, fs)
    const r = await pg.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 }).catch(() => null); if (!r) throw new Aviso("A página não abriu. Pode ter saído do ar.", 502)
    if (r.status() >= 400) throw new Aviso(`A página recusou a visita (${r.status()}). Abra-a no seu navegador e use Modelar esta página, na extensão.`, 502)
    await pg.waitForNetworkIdle({ idleTime: 700, timeout: 12_000 }).catch(() => {})
    const x = (await pg.evaluate(`(async()=>{${CAPTURA};return await FarejoCaptura()})()`)) as Lida
    return { lida: x, ficheiros: fs }
  } catch (e) { if (e instanceof Aviso) throw e; console.error("captura", semChaves((e as Error).message)); throw new Aviso("Não consegui ler esta página até ao fim. Use a extensão: abra a página e carregue em Modelar esta página.", 502) }
  finally { clearTimeout(prazo); await b.close().catch(() => {}) }
}
/** Fotografa HTML já limpo, sem deixar correr nada nem pedir nada à internet. */
export async function fotografar(html: string, w = 1280, h = 900): Promise<Buffer | null> {
  const b = await abrir().catch(() => null); if (!b) return null; const prazo = setTimeout(() => b.close().catch(() => {}), 30_000)
  try { const pg = await b.newPage(); await pg.setJavaScriptEnabled(false); await pg.setViewport({ width: w, height: h }); await pg.setRequestInterception(true); pg.on("request", (r) => void (/^(data:|about:)/.test(r.url()) ? r.continue() : r.abort()).catch(() => {})); await pg.setContent(html, { waitUntil: "load", timeout: 15_000 }).catch(() => {}); return Buffer.from(await pg.screenshot({ type: "jpeg", quality: 75 })) } catch { return null } finally { clearTimeout(prazo); await b.close().catch(() => {}) }
}
export interface PecaVista { foto: string; videos: { url: string; capa: string }[]; imagens: string[]; links: string[]; cta: string; texto: string }
/** Abre a página que a API da Meta dá para cada anúncio, tal como uma pessoa a veria, e lê o vídeo ou as imagens que lá aparecem. Um só navegador para todos; não entra em contas nem passa por cima de nada: se a página pedir sessão, fica sem peça. */
export async function verPecas(l: { id: string; url: string }[], tempo = 40_000, ao: (id: string, p: PecaVista | null) => Promise<void>) {
  const b = await abrir(process.env.CHROME_META === "preso" ? PRESO : SO_META).catch((e) => { console.error("navegador", semChaves((e as Error).message)); return null }); if (!b) { for (const x of l) await ao(x.id, null); return }
  const fim = Date.now() + tempo, prazo = setTimeout(() => b.close().catch(() => {}), tempo + 8_000), comum = new Map<string, Awaited<ReturnType<typeof abrirBruto>>>(), fila = [...l]
  const um = async () => { for (let x = fila.shift(); x && Date.now() < fim; x = fila.shift()) { let p: PecaVista | null = null, pg: Page | null = null
    try {
      pg = await b.newPage(); await pg.setViewport({ width: 700, height: 1100 }); await pg.setUserAgent({ userAgent: UA }); if (process.env.CHROME_META === "preso") await prender(pg, new Map(), comum); await pg.goto(x.url, { waitUntil: "domcontentloaded", timeout: 15_000 })
      await pg.waitForFunction("[...document.querySelectorAll('video')].some(v=>v.src||v.poster)||[...document.images].some(i=>i.naturalWidth>=200&&i.naturalHeight>=150)", { timeout: Math.max(2_000, Math.min(14_000, fim - Date.now())) }).catch(() => {})
      p = (await pg.evaluate(`(()=>{const v=[...document.querySelectorAll('video')].map(x=>({url:x.currentSrc||x.src||(x.querySelector('source')||{}).src||'',capa:x.poster||''})).filter(x=>x.url||x.capa);const i=[...document.images].filter(x=>x.naturalWidth>=200&&x.naturalHeight>=150).map(x=>x.currentSrc||x.src);const a=[...document.querySelectorAll('a[href]')].map(x=>[x.href,(x.innerText||'').trim()]).filter(x=>/l\\.php|^https?:/.test(x[0])&&!/^https?:\\/\\/(www|business|about)\\.(facebook|meta)\\.com\\/(?!l\\.php)/.test(x[0]));const f=[...document.images].find(x=>x.naturalWidth>=30&&x.naturalWidth<200&&Math.abs(x.naturalWidth-x.naturalHeight)<4&&/fbcdn/.test(x.currentSrc||x.src));return {foto:f?(f.currentSrc||f.src):'',videos:v,imagens:[...new Set(i)],links:a.map(x=>x[0]).slice(0,12),cta:(a.map(x=>x[1].split('\\n').pop()).filter(t=>t&&t.length<30).pop())||'',texto:(document.body.innerText||'').replace(/\\s+/g,' ').slice(0,260)}})()`)) as PecaVista
    } catch (e) { console.warn("peça", semChaves((e as Error).message).slice(0, 120)) }
    await pg?.close().catch(() => {}); await ao(x.id, p).catch(() => {}) } }
  try { await Promise.all([um(), um(), um()]) } finally { clearTimeout(prazo); await b.close().catch(() => {}) }
}
