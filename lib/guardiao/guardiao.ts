import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto"
import { fakeOf, netOf } from "./redes"
import { browserOf, classify, cleanAllow, HONEY, probeOf, sameDevice, systemOf, type Kind, type Probe } from "./regras"
import { panelPage, shutPage, wallPage } from "./paginas"

// Guardião. Fica à porta de cada pedido, antes das páginas. Só precisa de PostgreSQL e das classes Request e Response.
// Se falhar, deixa passar: a proteção nunca pode deitar o site abaixo.
export type Q = <T = any>(sql: string, params?: unknown[]) => Promise<T[]>
export type Rule = "" | "bloqueado" | "vigiado" | "livre"
export type EventKind = Probe["what"] | "ferramenta" | "inundacao" | "formulario" | "codigo" | "entrada" | "chave" | "sessao" | "aparelho" | "outropais" | "canario"
export interface Options {
  q: Q
  /** 32 caracteres ou mais, ao acaso, só no servidor. Mudá-lo faz esquecer todas as marcas. */
  secret: string
  /** De onde vem o endereço verdadeiro. Um cabeçalho que o alojamento não escreva por cima deixa qualquer pessoa inventar o seu. */
  ip: (req: Request) => string
  /** O pedido traz a sessão aberta do dono? Só ele vê o painel e só ele passa por cima dos bloqueios. */
  isOwner: (req: Request) => Promise<boolean>
  place?: (req: Request) => { country: string; city: string }
  /** Páginas que um endereço bloqueado ainda abre, porque servem muita gente na mesma rede (bilhetes, convites, avisos de pagamento). */
  open?: RegExp
  /** Rotas com chave própria, onde quem fala é outro sistema: avisos de pagamento, API. */
  keyed?: RegExp
  /** Entradas para dentro: em modo de ataque, e a partir de servidores alugados, prova-se primeiro que é uma pessoa. */
  doors?: RegExp
  /** Primeira parte dos endereços cujo resto é uma chave (/c/abc): o resto não se guarda. */
  secretPaths?: string[]
  panel?: string
  name?: string
  timezone?: string
  production?: boolean
  notify?: (kind: "ataque" | "canario" | "sessao" | "outropais", detail: string) => Promise<void> | void
}
interface Conf { on: boolean; log: boolean; auto: boolean; days: number; allow: string[]; friend: string }
interface State { at: number; conf: Conf; attack: number; blocks: Map<string, number>; ips: Map<string, Rule>; navs: Set<string> }
export type Later = (p: Promise<unknown>) => void
export interface SessionAt { net: string; agent: string; country?: string }
interface Facts { ip: string; ua: string; net: string; nav: string; country: string; city: string; path: string }
interface Row { mark: string; ip: string; nav: string; path: string; sent: number; agent: string; name: string; country: string; city: string; net: string; n: number }

/** O que só faz quem ataca. Uma palavra-passe errada ou pressa a mais não chegam para fechar um endereço. */
const CRIMES: EventKind[] = ["ferramenta", "segredo", "injecao", "isco", "caminho", "canario", "sessao"], RULES: Rule[] = ["", "bloqueado", "vigiado", "livre"]
const PASS_LIFE = 12 * 3600, FRIEND_LIFE = 180 * 86400, NAV_LIFE = 365 * 86400, FRESH = 10_000, ATTACK_AT = 60
export const BITS = 17
const sha = (s: string) => createHash("sha256").update(s).digest("hex"), same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }
const flat = (s: string | null | undefined, n: number) => (s ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n)
const slow = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))])
const readConf = (r: any): Conf => ({ on: r?.on !== false, log: r?.log !== false, auto: r?.auto !== false, days: [7, 30, 90].includes(Number(r?.days)) ? Number(r.days) : 30, allow: Array.isArray(r?.allow) ? r.allow.filter((x: unknown) => typeof x === "string").slice(0, 30) : [], friend: typeof r?.friend === "string" ? r.friend : "" })
/** Em IPv6 cada casa recebe um bloco inteiro: conta o bloco, senão bastava trocar o fim para escapar. */
export function netKey(ip: string) {
  const v = ip.toLowerCase().replace(/^::ffff:(?=\d+\.)/, ""); if (!v.includes(":")) return v
  const [a, b = ""] = v.split("::"), l = a ? a.split(":") : [], r = b ? b.split(":") : [], all = v.includes("::") ? [...l, ...Array(Math.max(0, 8 - l.length - r.length)).fill("0"), ...r] : l
  return `${all.slice(0, 4).map((x) => (parseInt(x, 16) || 0).toString(16)).join(":")}::/64`
}
export function ipOk(ip: string) { if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return ip.split(".").every((x) => Number(x) < 256); return ip.includes(":") && ip.length < 46 && /^[0-9a-f:]+$/i.test(ip) && ip.split("::").length < 3 && ip.split(":").every((x) => x.length < 5) && (ip.includes("::") || ip.split(":").length === 8) }
export const readIps = (s: string) => [...new Set(s.split(/[\s,;"]+/).map((x) => x.trim().replace(/::\/64$/, "::")).filter(ipOk))].slice(0, 1000)
const cookiesOf = (req: Request) => new Map((req.headers.get("cookie") ?? "").split(/;\s*/).map((c) => { const i = c.indexOf("="); return [c.slice(0, i), c.slice(i + 1)] as [string, string] }))
export const isBait = (login: string) => /^gestor-[0-9a-f]{8}$/.test(login)

export function createGuardian(o: Options) {
  if (!o.secret || o.secret.length < 32) throw new Error("Guardião: o segredo precisa de 32 caracteres ou mais")
  const { q } = o, prod = o.production ?? process.env.NODE_ENV === "production", pre = prod ? "__Host-" : "", PASS = `${pre}gd-passe`, NAV = `${pre}gd-nav`, FRIEND = `${pre}gd-amigo`, PANEL = o.panel ?? "/guardiao", TZ = o.timezone ?? "UTC"
  const keys = new Set(o.secretPaths ?? []), none = /^(?!)/, open = o.open ?? none, keyed = o.keyed ?? none, doors = o.doors ?? /^\/(login|entrar|signin|signup|registar|register|admin|checkout)(\/|$)/
  let state: State | null = null
  const mac = (s: string) => createHmac("sha256", o.secret).update(`guardiao.${s}`).digest("base64url")
  const netMark = (ip: string) => `n.${mac(`rede.${netKey(ip)}`).slice(0, 22)}`, roughMark = (ip: string, ua: string) => `r.${mac(`${netKey(ip)}|${ua}`).slice(0, 22)}`
  const signNav = (id = randomBytes(12).toString("base64url")) => `${id}.${mac(`nav.${id}`).slice(0, 22)}`, readNav = (v?: string) => { const [id, sig] = (v ?? "").split("."); return id && sig && /^[\w-]{16}$/.test(id) && same(sig, mac(`nav.${id}`).slice(0, 22)) ? id : "" }
  const signPass = (ua: string) => { const id = randomBytes(9).toString("base64url"), at = Math.floor(Date.now() / 1000); return `${id}.${at}.${mac(`passe.${id}.${at}.${sha(ua)}`)}` }
  const readPass = (v: string | undefined, ua: string) => { const [id, at, sig] = (v ?? "").split("."), t = Date.now() / 1000; return id && sig && t - Number(at) < PASS_LIFE && Number(at) - t < 60 && same(sig, mac(`passe.${id}.${at}.${sha(ua)}`)) ? `p.${id}` : "" }
  const signFriend = (key: string) => { const at = Math.floor(Date.now() / 1000); return `${at}.${mac(`amigo.${key}.${at}`)}` }, readFriend = (key: string, v?: string) => { const [at, sig] = (v ?? "").split("."); return !!key && !!sig && Date.now() / 1000 - Number(at) < FRIEND_LIFE && same(sig, mac(`amigo.${key}.${at}`)) }
  const riddle = (mark: string) => { const b = `${Math.floor(Date.now() / 1000)}.${randomBytes(6).toString("base64url")}`; return `${b}.${mac(`conta.${b}.${mark}`)}` }
  const solved = (mark: string, r: string, n: string) => { const [at, x, sig] = r.split("."); return !!sig && /^\d{1,12}$/.test(n) && Date.now() / 1000 - Number(at) < 600 && same(sig, mac(`conta.${at}.${x}.${mark}`)) && parseInt(sha(`${r}.${n}`).slice(0, 8), 16) >>> (32 - BITS) === 0 }
  const cookie = (name: string, v: string, age: number) => `${name}=${v}; Path=/; Max-Age=${age}; HttpOnly; SameSite=Lax${prod ? "; Secure" : ""}`
  const tell = async (k: "ataque" | "canario" | "sessao" | "outropais", d = "") => { try { await o.notify?.(k, d) } catch (e) { console.error("Aviso do guardião:", (e as Error)?.message) } }
  const owner = async (req: Request) => (await slow(o.isOwner(req), 2500).catch(() => false)) === true

  // ---------- o que esta instância sabe: até dez segundos de idade ----------
  async function load(): Promise<State> {
    const [c] = await q<{ conf: unknown; attack: Date | null; hot: number }>("select conf, attack_until as attack, (select count(*) from gd_events where at > now() - interval '5 minutes' and points > 0 and kind <> 'entrada' and (select count(distinct net) from gd_events where at > now() - interval '5 minutes' and points > 0 and kind <> 'entrada') >= 5)::int as hot from gd_conf where id = 1")
    let attack = c?.attack ? +new Date(c.attack) : 0
    // Muitos ataques de cinco redes ou mais: meia hora em que quem é novo prova que é uma pessoa antes de entrar.
    if (c && c.hot >= ATTACK_AT && attack < Date.now() + 60_000) { attack = Date.now() + 30 * 60_000; await q("update gd_conf set attack_until = now() + interval '30 minutes' where id = 1"); await tell("ataque", String(c.hot)) }
    const [a, b, n] = await Promise.all([q<{ mark: string; until: Date }>("select mark, until from gd_blocks where until > now() order by until desc limit 5000"), q<{ mark: string; rule: Rule }>("select mark, rule from gd_ips where rule <> '' and (until is null or until > now()) order by rule_at desc limit 20000"), q<{ nav: string }>("select nav from gd_nav_rules where until is null or until > now() order by at desc limit 20000")])
    return (state = { at: Date.now(), conf: readConf(c?.conf), attack, blocks: new Map(a.map((r) => [r.mark, +new Date(r.until)])), ips: new Map(b.map((r) => [r.mark, r.rule])), navs: new Set(n.map((r) => r.nav)) })
  }
  async function now(later: Later) {
    const age = Date.now() - (state?.at ?? 0); if (state && age < FRESH) return state
    if (state && age < 60_000) { state.at = Date.now(); later(load().catch(() => null)); return state }
    return slow(load().catch((e) => { console.error("Guardião:", e?.message); return null }), 2500)
  }
  const forget = () => { state = null }

  // ---------- registo de endereços ----------
  function cleanPath(path: string) {
    let v = path; try { v = decodeURIComponent(path) } catch { /* mal escrito */ }
    const s = v.replace(/[\u0000-\u001f<>"]/g, "").split("/").slice(1, 7), at = s[0] === "api" ? 1 : 0
    return "/" + s.map((x, i) => (x && ((i > at && keys.has(s[at])) || x.length > 28 || /^[0-9a-f]{8}-/i.test(x)) ? "…" : x.slice(0, 40))).join("/")
  }
  const wait = new Map<string, Row>(); let writing = false
  /** Junta dois segundos antes de escrever, para uma avalanche não virar milhares de escritas. */
  function note(s: Omit<Row, "n" | "sent">, sent: boolean, later: Later) {
    const k = `${s.mark}|${s.nav}|${s.path}`, r = wait.get(k); if (r) { r.n++; if (sent) r.sent++ } else if (wait.size < 3000) wait.set(k, { ...s, sent: sent ? 1 : 0, n: 1 })
    if (writing) return
    writing = true; later(new Promise((ok) => setTimeout(ok, 2000)).then(() => { const rows = [...wait.values()]; wait.clear(); writing = false; return save(rows) }).catch((e) => { writing = false; console.error("Registo de endereços:", e?.message) }))
  }
  async function save(rows: Row[]) {
    if (!rows.length) return
    const j = JSON.stringify(rows), X = "with x as (select * from jsonb_to_recordset(($1::text)::jsonb) as r(mark text, ip text, nav text, path text, sent int, agent text, name text, country text, city text, net text, n int))"
    await q(`${X} insert into gd_ips as s (mark, ip, hits, agent, name, country, city, net) select mark, max(ip), sum(n), max(agent), max(name), max(country), max(city), max(net) from x group by mark order by mark on conflict (mark) do update set ip = excluded.ip, hits = s.hits + excluded.hits, seen_at = now(), agent = excluded.agent, name = excluded.name, country = coalesce(nullif(excluded.country, ''), s.country), city = coalesce(nullif(excluded.city, ''), s.city), net = excluded.net`, [j])
    await q(`${X} insert into gd_pages as p (mark, path, day, n, sent) select mark, path, (now() at time zone '${TZ.replace(/[^\w/+-]/g, "")}')::date, sum(n), sum(sent) from x group by mark, path order by mark, path on conflict (mark, path, day) do update set n = p.n + excluded.n, sent = p.sent + excluded.sent, at = now()`, [j])
    await q(`${X} insert into gd_navs as v (nav, mark, agent, hits) select nav, mark, max(agent), sum(n) from x where nav <> '' group by nav, mark order by nav, mark on conflict (nav, mark) do update set hits = v.hits + excluded.hits, agent = excluded.agent, seen_at = now()`, [j])
  }

  // ---------- castigos ----------
  /** Pontos. Aos 100 numa hora, trava: uma hora, um dia, uma semana. Quem fez algo que só um atacante faz perde também o endereço. */
  async function strike(f: Facts, mark: string, kind: EventKind, points: number, name = "") {
    const S = "(case when b.seen_at > now() - interval '1 hour' then b.score else 0 end) + $3::int"
    const [r] = await q<{ until: Date | null; hits: number; fresh: boolean }>(`insert into gd_blocks as b (mark, net, score, hits, times, until, reason, agent, country, city) values ($1,$2,case when $3::int >= 100 then 0 else $3::int end,1,case when $3::int >= 100 then 1 else 0 end,case when $3::int >= 100 then now() + interval '1 hour' end,$4,$5,$6,$7)
      on conflict (mark) do update set hits = b.hits + 1, seen_at = now(), reason = excluded.reason, agent = excluded.agent, country = excluded.country, city = excluded.city, times = b.times + case when ${S} >= 100 then 1 else 0 end,
        until = case when ${S} >= 100 then greatest(coalesce(b.until, now()), now() + case b.times when 0 then interval '1 hour' when 1 then interval '1 day' else interval '7 days' end) else b.until end, score = case when ${S} >= 100 then 0 else ${S} end
      returning until, hits, (score = 0 and $3::int > 0) as fresh`, [mark, f.net, points, kind, f.ua.slice(0, 200), f.country, f.city])
    const until = r.until ? +new Date(r.until) : 0, shut = r.fresh && until > Date.now(); if (until > Date.now()) state?.blocks.set(mark, until)
    if (r.hits <= 20 || r.fresh) await event(f, mark, kind, points, name, shut)
    if (shut) await sentence(f, kind)
    if (kind === "canario") await tell("canario", [f.city, f.country].filter(Boolean).join(", "))
    return shut
  }
  const event = (f: Facts, mark: string, kind: EventKind, points: number, name: string, shut: boolean) => q("insert into gd_events (mark, net, kind, points, path, agent, name, country, city, shut) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)", [mark, f.net, kind, points, cleanPath(f.path).slice(0, 160), f.ua.slice(0, 200), flat(name, 120), f.country, f.city, shut])
  async function sentence(f: Facts, kind: EventKind, soft = false, nav = f.nav) {
    if (!CRIMES.includes(kind)) return
    const [c] = await q<{ conf: unknown }>("select conf from gd_conf where id = 1"); if (!readConf(c?.conf).auto) return
    const did = await punish(f, nav, kind, soft); if (did) state?.ips.set(f.net, did)
  }
  /** 7 dias, 30, para sempre. Com três ou mais outros navegadores na mesma rede no último dia, fecha só o do atacante e a rede passa a pedir prova. */
  async function punish(f: Facts, nav: string, reason: string, soft = false): Promise<Rule> {
    const [r] = await q<{ mine: boolean; rule: Rule; net: string }>("select mine, rule, net from gd_ips where mark = $1", [f.net]); if (r?.mine || r?.rule === "livre" || r?.net === "meta" || r?.net === "google") return ""
    const [n] = await q<{ n: number; boss: boolean }>("select count(*) filter (where mark = $1 and nav <> $2 and hits >= 2 and seen_at > now() - interval '1 day')::int as n, coalesce(bool_or(boss) filter (where nav = $2), false) as boss from gd_navs where mark = $1 or nav = $2", [f.net, nav])
    if (nav && !n.boss) { await banNav(nav, reason, true); state?.navs.add(nav) }
    const rule: Rule = n.n >= 3 || soft ? "vigiado" : "bloqueado"
    await q(`insert into gd_ips as s (mark, ip, agent, country, city, rule, auto, reason, rule_at, bans, until) values ($1,$2,$3,$4,$5,$6,true,$7,now(),1,now() + interval '7 days') on conflict (mark) do update set ip = excluded.ip, rule = case when s.rule = 'bloqueado' and (s.until is null or s.until > now()) then s.rule else excluded.rule end, auto = case when s.rule = 'bloqueado' and s.until is null then s.auto else true end, reason = excluded.reason, rule_at = now(), bans = s.bans + 1,
      until = case when s.rule = 'bloqueado' and s.until is null then null when s.bans = 0 then now() + interval '7 days' when s.bans = 1 then now() + interval '30 days' when excluded.rule = 'bloqueado' then null else now() + interval '30 days' end`, [f.net, netKey(f.ip), f.ua.slice(0, 200), f.country, f.city, rule, reason])
    return rule
  }
  const banNav = (nav: string, reason: string, auto: boolean) => q("insert into gd_nav_rules as n (nav, reason, auto, times, until) values ($1,$2,$3,1,case when $3::boolean then now() + interval '30 days' end) on conflict (nav) do update set reason = excluded.reason, at = now(), times = n.times + 1, auto = n.auto and excluded.auto, until = case when not $3::boolean or n.until is null or n.times >= 2 then null else now() + interval '90 days' end", [nav, reason, auto])
  const speed = new Map<string, [number, number]>()
  function flood(mark: string, limit: number, w: number) { const t = Math.floor(Date.now() / 60_000), r = speed.get(mark); if (!r || r[0] !== t) { if (speed.size > 5000) speed.clear(); speed.set(mark, [t, w]); return false } const was = r[1]; r[1] += w; return was < limit && r[1] >= limit }

  function factsOf(req: Request): Facts {
    const h = req.headers, ip = flat(o.ip(req), 60) || "desconhecido", p = o.place?.(req) ?? { country: h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry") ?? "", city: h.get("x-vercel-ip-city") ?? h.get("cf-ipcity") ?? "" }; let city = p.city; try { city = decodeURIComponent(city) } catch { /* mal escrita */ }
    return { ip, ua: h.get("user-agent") ?? "", net: netMark(ip), nav: readNav(cookiesOf(req).get(NAV)), country: /^[A-Z]{2}$/.test(p.country) && !["XX", "T1"].includes(p.country) ? p.country : "", city: flat(city, 60), path: new URL(req.url).pathname }
  }
  const plain = (status: number, body: string | null = null, h: Record<string, string> = {}) => new Response(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer", ...h } })
  const html = (status: number, body: string, script = "'none'", more = "", h: Record<string, string> = {}) => plain(status, body, { "Content-Type": "text/html; charset=utf-8", "X-Frame-Options": "DENY", "Content-Security-Policy": `default-src 'none'; script-src ${script}; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'${more}`, ...h })

  /** Devolve uma resposta quando o pedido não deve chegar às páginas; senão, nada. */
  async function handle(req: Request, later: Later = (p) => { void p }): Promise<Response | null> {
    try { return await check(req, later) } catch (e) { console.error("Guardião:", (e as Error)?.message); return null }
  }
  async function check(req: Request, later: Later): Promise<Response | null> {
    const url = new URL(req.url), h = req.headers, m = req.method, path = url.pathname, jar = cookiesOf(req), f = factsOf(req), en = /^en/i.test(h.get("accept-language") ?? ""), inPanel = path === PANEL || path.startsWith(`${PANEL}/`)
    if (path === `${PANEL}/prova` && m === "POST") return prove(req, f, jar)
    const s = await now(later), amigo = path.startsWith(`${PANEL}/amigo/`) ? path.slice(PANEL.length + 7) : ""
    if (!s) return inPanel ? plain(503) : null
    if (amigo) { if (!s.conf.friend || !same(amigo, s.conf.friend)) return plain(404); return plain(302, null, { Location: "/", "Set-Cookie": cookie(FRIEND, signFriend(s.conf.friend), FRIEND_LIFE) }) }
    if (inPanel) return (await owner(req)) ? panel(req, url, f) : plain(404)
    if (!s.conf.on) return null
    const page = m === "GET" && (h.get("sec-fetch-dest") === "document" || (h.get("accept") ?? "").includes("text/html")) && !h.get("rsc"), asset = /\.(png|jpe?g|webp|avif|svg|ico|webmanifest|js|css|woff2?|mp3|mp4|json|txt|xml|map)$/.test(path) && !path.startsWith("/api/")
    const friend = readFriend(s.conf.friend, jar.get(FRIEND)) || (!!h.get("x-amigo") && !!s.conf.friend && same(h.get("x-amigo")!, s.conf.friend)), from = netOf(f.ip), said = classify(f.ua, s.conf.allow), fake = said?.kind === "amigo" && fakeOf(said.name, f.ua, from, f.ip), who = fake ? { kind: "raspador" as Kind, name: `${said.name} falso` } : said, good = friend || who?.kind === "amigo", probe = probeOf(path, url.search)
    const own = readPass(jar.get(PASS), f.ua), mark = own || roughMark(f.ip, f.ua), rule = s.ips.get(f.net) ?? "", navShut = !!f.nav && s.navs.has(f.nav), t = Date.now(), ahead = !!(h.get("next-router-prefetch") || h.get("purpose") === "prefetch" || h.get("sec-purpose")?.includes("prefetch"))
    if (s.conf.log && !ahead && (page || probe || (m !== "GET" && m !== "HEAD" && m !== "OPTIONS")) && f.ip !== "desconhecido") note({ mark: f.net, ip: netKey(f.ip), nav: f.nav, path: cleanPath(path), agent: f.ua.slice(0, 200), name: friend ? "" : who?.name ?? "", country: f.country, city: f.city, net: from }, m !== "GET", later)
    // Decisões do dono. Um endereço fechado ainda abre o que serve muita gente; um navegador fechado não abre nada.
    if (!friend && (navShut || (rule === "bloqueado" && !open.test(path) && !keyed.test(path)))) {
      if (await owner(req)) return null
      if (navShut && !rule && s.conf.auto) { s.ips.set(f.net, "vigiado"); later(punish(f, "", "mesmonavegador").then((d) => { s.ips.set(f.net, d) }).catch(() => {})) }
      return page ? html(403, shutPage(en, f.net.slice(-6))) : plain(403)
    }
    const hit = (kind: EventKind, points: number, name = "") => slow(strike(f, mark, kind, points, name), 3000).catch(() => false)
    if (good && probe) return plain(404)
    if (probe) { const burn = await hit(probe.what, probe.points, who?.name); if (probe.what === "segredo" && /\.env(\.|$)/.test(path)) return plain(200, bait(mark), { "Content-Type": "text/plain; charset=utf-8" }); return plain(404, null, burn ? { "Clear-Site-Data": '"cookies"' } : {}) }
    if (!friend && who?.kind === "ferramenta") { await hit("ferramenta", 100, who.name); return plain(403) }
    if (keyed.test(path) || asset) return null
    // O Facebook e o Google também abrem os links com um navegador normal, para aprovar anúncios.
    if (good || from === "meta" || from === "google") return null
    if (who?.kind === "raspador") return plain(403, "Automated access is not allowed here. If you act for the site owner, ask them for an agent link.\n", { "Content-Type": "text/plain; charset=utf-8" })
    if (open.test(path)) return flood(mark, 1500, 1) ? (await hit("inundacao", 100), plain(429)) : null
    // Pedidos a mais num minuto: trava quem os faz, não o endereço inteiro.
    if (flood(mark, own ? 700 : 400, ahead ? 0.1 : 1)) await hit("inundacao", 100)
    const held = (s.blocks.get(mark) ?? 0) > t || (!own && (rule === "vigiado" || (doors.test(path) && (s.attack > t || from === "nuvem"))))
    if (!held) return null
    if (!page) return (await owner(req)) ? null : plain(403)
    if (await owner(req)) return null
    const nonce = randomBytes(16).toString("base64")
    return html(403, wallPage(riddle(own && (s.blocks.get(own) ?? 0) > t ? roughMark(f.ip, f.ua) : mark), nonce, en, mark.slice(-6), path + url.search, `${PANEL}/prova`, o.name ?? "", BITS), `'nonce-${nonce}'`, "; connect-src 'self'", own ? { "Set-Cookie": cookie(PASS, "", 0) } : {})
  }
  const bodyOf = async (req: Request, max: number) => { if (!/^application\/json/.test(req.headers.get("content-type") ?? "") || Number(req.headers.get("content-length") ?? 0) > max) return null; const raw = await req.text(); try { return raw.length <= max ? JSON.parse(raw) : null } catch { return null } }
  /** Só pedidos feitos pelas nossas páginas. */
  const ours = (req: Request) => { const from = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host; return !!from && URL.canParse(from) && new URL(from).host === host }
  /** Quem resolve a conta recebe um passe de 12 horas, só para aquele navegador. */
  async function prove(req: Request, f: Facts, jar: Map<string, string>) {
    if (!ours(req)) return plain(403)
    const b = await bodyOf(req, 3000), mark = readPass(jar.get(PASS), f.ua) || roughMark(f.ip, f.ua); if (!b || b.w === true || typeof b.r !== "string" || !solved(mark, b.r, String(b.n))) return plain(403)
    // Cada conta serve uma vez, e cada rede tem um limite por hora.
    const once = await q("insert into gd_used (key, until) values ($1, now() + interval '1 hour') on conflict do nothing returning key", [`${f.net}|${sha(b.r).slice(0, 32)}`]); if (!once.length) return plain(403)
    const [n] = await q<{ n: number }>("select count(*)::int as n from gd_used where key like $1 and until > now()", [`${f.net.replace(/[\\%_]/g, "\\$&")}|%`]); if (n.n > 400) return plain(429)
    return plain(204, null, { "Set-Cookie": cookie(PASS, signPass(f.ua), PASS_LIFE) })
  }
  /** Credenciais falsas para quem procura ficheiros secretos. Quem as usar na entrada fica apanhado: ver isBait. */
  const bait = (mark: string) => { const x = createHmac("sha256", o.secret).update(`isco.${mark}`).digest("hex"); return `APP_ENV=production\nADMIN_LOGIN=gestor-${x.slice(0, 8)}\nADMIN_PASSWORD=${x.slice(8, 26)}\nDATABASE_URL=postgres://leitura:${x.slice(26, 44)}@10.0.0.9:5432/arquivo\n` }
  /** O número do navegador, para juntar à resposta das páginas. Vazio se ele já o tiver. */
  const setCookie = (req: Request) => { const h = req.headers; return req.method === "GET" && (h.get("accept") ?? "").includes("text/html") && !h.get("rsc") && state?.conf.on !== false && state?.conf.log !== false && !readNav(cookiesOf(req).get(NAV)) ? cookie(NAV, signNav(), NAV_LIFE) : "" }

  // ---------- o que a aplicação conta ao guardião ----------
  /** Entrada falhada ("entrada", 5), armadilha de formulário ("formulario", 40), código num campo ("codigo", 30), credenciais falsas ("canario", 100). */
  async function report(req: Request, kind: EventKind, points: number, name = "") { try { const s = await now(() => {}); if (!s?.conf.on) return false; const f = factsOf(req); return await strike(f, readPass(cookiesOf(req).get(PASS), f.ua) || roughMark(f.ip, f.ua), kind, points, name) } catch { return false } }
  /** Ao abrir uma sessão: guarde o que isto devolve junto dela. O endereço do dono fica marcado e nunca se fecha sozinho. */
  async function signedIn(req: Request, login: string, boss = false): Promise<SessionAt> {
    const f = factsOf(req)
    try {
      if (f.nav) await q("insert into gd_navs (nav, mark, agent, login, boss, hits) values ($1,$2,$3,$4,$5,1) on conflict (nav, mark) do update set login = excluded.login, boss = excluded.boss", [f.nav, f.net, f.ua.slice(0, 200), login, boss])
      if (boss) await q("insert into gd_ips (mark, ip, mine) values ($1,$2,true) on conflict (mark) do update set mine = true, ip = excluded.ip", [f.net, netKey(f.ip)])
    } catch (e) { console.error("Guardião:", (e as Error)?.message) }
    return { net: f.net, agent: f.ua.slice(0, 200), country: f.country }
  }
  /** Em cada pedido com sessão. "roubo" e "aparelho": termine a sessão. Mudar só de rede é normal, sobretudo no telemóvel. */
  async function sessionOk(req: Request, was: SessionAt, login: string, boss = false): Promise<"ok" | "aparelho" | "roubo"> {
    const f = factsOf(req); if (!was.agent || sameDevice(was.agent, f.ua)) return "ok"
    const label = (a: string) => [browserOf(a), systemOf(a)].filter(Boolean).join(" ") || "?", near = !!was.net && was.net === f.net
    try {
      await event(f, "", near ? "aparelho" : "sessao", near ? 0 : 1, `${login}, ${label(was.agent)} → ${label(f.ua)}`, false)
      if (!near) {
        // Os cookies todos juntos podem ser a própria pessoa: vigia-se. Nunca se fecha o navegador da vítima.
        const soft = !was.net || !!f.nav && (await q("select 1 from gd_navs where nav = $1 and login = $2 limit 1", [f.nav, login])).length > 0
        await sentence(f, "sessao", soft, ""); if (boss) await tell("sessao", [label(f.ua), f.city, f.country].filter(Boolean).join(", "))
      }
    } catch (e) { console.error("Guardião:", (e as Error)?.message) }
    return near ? "aparelho" : "roubo"
  }
  /** Uma vez por hora, ou por dia, num agendamento. */
  async function sweep() {
    const [c] = await q<{ conf: unknown }>("select conf from gd_conf where id = 1"), d = readConf(c?.conf).days
    await q("delete from gd_pages where day < current_date - $1::int", [d]); await q("delete from gd_navs where seen_at < now() - make_interval(days => $1::int)", [d]); await q("delete from gd_nav_rules where until < now()"); await q("update gd_ips set rule = '', auto = false where rule <> '' and until < now()")
    await q("delete from gd_ips where rule = '' and seen_at < now() - make_interval(days => $1::int)", [d]); await q("delete from gd_events where at < now() - make_interval(days => $1::int)", [d]); await q("delete from gd_blocks where seen_at < now() - interval '14 days' and (until is null or until < now())"); await q("delete from gd_used where until < now()")
  }

  // ---------- painel do dono ----------
  const SEE: Record<string, string> = { todos: "true", pessoas: "s.name = '' and s.net = '' and exists (select 1 from gd_navs l where l.mark = s.mark and l.hits >= 2)", robos: "(s.name <> '' or s.net <> '')", ataques: "exists (select 1 from gd_events e where e.net = s.mark and e.kind not in ('entrada', 'outropais', 'aparelho'))", bloqueados: "s.rule = 'bloqueado'", vigiados: "s.rule = 'vigiado'", livres: "s.rule = 'livre'" }
  const FIND = "($1 = '%%' or lower(s.ip) like $1 or lower(s.city) like $1 or lower(s.mark) like $1 or lower(s.name) like $1 or lower(s.country) = trim(both '%' from $1) or exists (select 1 from gd_navs v where v.mark = s.mark and lower(v.login) like $1) or exists (select 1 from gd_pages p where p.mark = s.mark and lower(p.path) like $1))"
  async function list(see: string, find: string, most: boolean, page: number, per: number) {
    const w = Object.hasOwn(SEE, see) ? SEE[see] : SEE.todos, like = `%${find.trim().toLowerCase().replace(/[\\%_]/g, "\\$&").slice(0, 60)}%`
    const [rows, [count]] = await Promise.all([
      q(`select s.mark, s.ip, s.country, s.city, s.hits::int, s.first_at, s.seen_at, s.net, s.name, s.agent, s.mine, s.rule, s.auto, s.reason, s.until, (select count(distinct p.path) from gd_pages p where p.mark = s.mark)::int as pages, (select count(*) from gd_navs v where v.mark = s.mark)::int as navs, array(select distinct v.login from gd_navs v where v.mark = s.mark and v.login <> '' limit 5) as logins, (select count(*) from gd_events e where e.net = s.mark and e.kind not in ('entrada', 'outropais', 'aparelho'))::int as attacks from gd_ips s where ${w} and ${FIND} order by ${most ? "s.hits desc" : "s.seen_at desc"}, s.mark limit $2 offset $3`, [like, per, (page - 1) * per]),
      q<Record<string, number>>(`select ${Object.entries(SEE).map(([k, v]) => `count(*) filter (where ${v})::int as ${k}`).join(", ")} from gd_ips s where ${FIND}`, [like])])
    return { rows, count }
  }
  const more = async (mark: string) => { const [pages, days, navs, events, [s]] = await Promise.all([q("select path, sum(n)::int as n, sum(sent)::int as sent, max(at) as at from gd_pages where mark = $1 group by path order by 2 desc, 1 limit 60", [mark]), q("select to_char(day, 'YYYY-MM-DD') as day, sum(n)::int as n from gd_pages where mark = $1 group by day order by day desc limit 30", [mark]), q("select v.nav, v.agent, v.login, v.hits::int, v.seen_at, v.boss, exists (select 1 from gd_nav_rules r where r.nav = v.nav and (r.until is null or r.until > now())) as shut, array(select s.ip from gd_navs o join gd_ips s on s.mark = o.mark where o.nav = v.nav and o.mark <> v.mark limit 6) as also from gd_navs v where v.mark = $1 order by v.seen_at desc limit 40", [mark]), q("select at, kind, path, name from gd_events where net = $1 order by id desc limit 30", [mark]), q("select note from gd_ips where mark = $1", [mark])]); return { pages, days, navs, events, note: s?.note ?? "" } }
  async function panel(req: Request, url: URL, f: Facts): Promise<Response> {
    const json = (x: unknown, st = 200) => plain(st, JSON.stringify(x), { "Content-Type": "application/json; charset=utf-8" }), p = url.searchParams, at = url.pathname.slice(PANEL.length)
    // Só páginas nossas podem pedir estes dados, mesmo com a sessão do dono aberta.
    if (["cross-site", "same-site"].includes(req.headers.get("sec-fetch-site") ?? "") && at !== "" && at !== "/") return plain(403)
    if (req.method === "GET") {
      if (at === "" || at === "/") { const nonce = randomBytes(16).toString("base64"); await q("insert into gd_ips (mark, ip, mine) values ($1,$2,true) on conflict (mark) do update set mine = true", [f.net, netKey(f.ip)]); return html(200, panelPage(nonce, PANEL, o.name ?? ""), `'nonce-${nonce}'`, "; connect-src 'self'; img-src 'self'") }
      const see = p.get("quem") ?? "todos", find = p.get("q") ?? "", most = p.get("ordem") === "visitas"
      if (at === "/dados") { const page = Math.min(2000, Math.max(1, Math.floor(Number(p.get("pag"))) || 1)), [l, events, bans, [c]] = await Promise.all([list(see, find, most, page, 50), q("select e.at, e.kind, e.path, e.name, e.country, e.city, e.shut, i.ip from gd_events e left join gd_ips i on i.mark = nullif(e.net, '') order by e.id desc limit 40"), q("select r.nav, r.reason, r.auto, r.until, coalesce((select v.agent from gd_navs v where v.nav = r.nav order by v.seen_at desc limit 1), '') as agent, array(select s.ip from gd_navs v join gd_ips s on s.mark = v.mark where v.nav = r.nav limit 8) as ips from gd_nav_rules r where r.until is null or r.until > now() order by r.at desc limit 200"), q("select conf, attack_until > now() as attack from gd_conf where id = 1")]), k = readConf(c?.conf); return json({ ...l, page, events, bans, conf: { ...k, friend: !!k.friend }, attack: !!c?.attack }) }
      if (at === "/ver") return json(await more(p.get("mark") ?? ""))
      if (at === "/lista.csv") { const { rows } = await list(see, find, most, 1, 20_000), cell = (x: unknown) => { const v = x instanceof Date ? x.toISOString() : Array.isArray(x) ? x.join(", ") : String(x ?? ""); return `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"` }, C = ["ip", "country", "city", "hits", "pages", "navs", "logins", "first_at", "seen_at", "name", "attacks", "rule", "reason", "until"]; return plain(200, "\uFEFF" + [["Endereço", "País", "Cidade", "Pedidos", "Páginas", "Navegadores", "Contas", "Primeira vez", "Última vez", "Programa", "Alertas", "Regra", "Motivo", "Até"], ...rows.map((r: any) => C.map((k) => r[k]))].map((r) => r.map(cell).join(";")).join("\r\n"), { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="enderecos.csv"' }) }
      return plain(404)
    }
    if (req.method !== "POST" || at !== "/fazer" || !ours(req)) return plain(403)
    const b = await bodyOf(req, 100_000), days = [1, 7, 30].includes(Number(b?.days)) ? Number(b.days) : 0, marks = Array.isArray(b?.marks) ? [...new Set(b.marks.filter((x: unknown) => typeof x === "string" && /^n\.[\w-]{22}$/.test(x)))].slice(0, 500) : [], nav = typeof b?.nav === "string" && /^[\w-]{16}$/.test(b.nav) ? b.nav : ""; let own = false, link = ""
    if (b?.do === "regra" && marks.length && RULES.includes(b.rule)) { const r = await q("update gd_ips set rule = $2, auto = false, reason = case when $2 = '' then '' else 'dono' end, rule_at = now(), until = case when $2 <> '' and $3::int > 0 then now() + make_interval(days => $3::int) end, bans = case when $2 in ('', 'livre') then 0 else bans end where mark = any($1) and not (mine and $2 = 'bloqueado') returning mark", [marks, b.rule, days]); own = r.length < marks.length; if (b.rule === "" || b.rule === "livre") await q("delete from gd_blocks where net = any($1)", [marks]) }
    else if (b?.do === "navegadores" && marks.length) await q("insert into gd_nav_rules (nav, reason, times, until) select distinct v.nav, 'dono', 1, case when $2::int > 0 then now() + make_interval(days => $2::int) end from gd_navs v where v.mark = any($1) and not exists (select 1 from gd_navs o where o.nav = v.nav and o.boss) on conflict (nav) do update set reason = 'dono', auto = false, at = now(), until = excluded.until", [marks, days])
    else if (b?.do === "navegador" && nav) { if (b.shut !== true) await q("delete from gd_nav_rules where nav = $1", [nav]); else if ((await q("select 1 from gd_navs where nav = $1 and boss limit 1", [nav])).length) own = true; else await banNav(nav, "dono", false) }
    else if (b?.do === "colar") { const ips = readIps(String(b.text ?? "").slice(0, 60_000)); if (!ips.length) return json({ error: "vazio" }, 400); const rows = [...new Map(ips.map((x) => [netMark(x), netKey(x)]))].map(([mark, ip]) => ({ mark, ip })), r = await q("insert into gd_ips (mark, ip, rule, reason, rule_at, until) select x.mark, x.ip, 'bloqueado', 'dono', now(), case when $2::int > 0 then now() + make_interval(days => $2::int) end from jsonb_to_recordset(($1::text)::jsonb) as x(mark text, ip text) on conflict (mark) do update set rule = 'bloqueado', auto = false, reason = 'dono', rule_at = now(), until = excluded.until where not gd_ips.mine returning mark", [JSON.stringify(rows), days]); own = r.length < rows.length }
    else if (b?.do === "nota" && marks.length === 1) await q("update gd_ips set note = $2 where mark = $1", [marks[0], flat(String(b.text ?? ""), 200)])
    else if (b?.do === "conf") { const c = readConf(b.conf); await q("update gd_conf set conf = conf || ($1::text)::jsonb where id = 1", [JSON.stringify({ on: c.on, log: c.log, auto: c.auto, days: c.days, allow: cleanAllow(String(b.conf?.allow ?? "").slice(0, 2000)) })]) }
    else if (b?.do === "ataque") await q("update gd_conf set attack_until = case when $1::boolean then now() + interval '2 hours' end where id = 1", [b.on === true])
    else if (b?.do === "amigo") { const k = b.on === true ? randomBytes(24).toString("base64url") : ""; await q("update gd_conf set conf = conf || ($1::text)::jsonb where id = 1", [JSON.stringify({ friend: k })]); link = k && `${PANEL}/amigo/${k}` }
    else return json({ error: "pedido" }, 400)
    forget(); return json({ ok: true, own, link })
  }
  return { handle, setCookie, report, signedIn, sessionOk, sweep, forget, HONEY, PANEL }
}
export type Guardian = ReturnType<typeof createGuardian>
