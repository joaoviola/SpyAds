// Regras do guarda, sem base de dados nem pedidos: quem é quem, o que é uma armadilha e em que aparelho vem a pessoa.
export type Kind = "amigo" | "raspador" | "ferramenta" | "automatico"
export interface Who { kind: Kind; name: string }

/** Agentes do bem: pesquisa, pré-visualização de links e assistentes a pedido de uma pessoa. Identificam-se e nunca são bloqueados. */
const GOOD: [RegExp, string][] = [
  [/claude-(user|searchbot|web|code)|claudebot|anthropic-ai|claude\//i, "Claude"], [/chatgpt-user|oai-searchbot|gptbot/i, "ChatGPT"], [/perplexity(bot|-user)/i, "Perplexity"], [/googlebot|google-inspectiontool|googleother|adsbot-google|mediapartners-google|apis-google|google-extended|gemini/i, "Google"], [/bingbot|bingpreview|msnbot|copilot/i, "Bing"], [/duckduckbot|duckassistbot/i, "DuckDuckGo"], [/applebot/i, "Apple"],
  [/whatsapp\//i, "WhatsApp"], [/facebookexternalhit|facebot|meta-external(agent|fetcher)|instagram-bot/i, "Facebook"], [/telegrambot/i, "Telegram"], [/twitterbot/i, "X"], [/linkedinbot/i, "LinkedIn"], [/slackbot|slack-imgproxy/i, "Slack"], [/discordbot/i, "Discord"], [/skypeuripreview|microsoftpreview/i, "Microsoft"], [/pinterestbot/i, "Pinterest"], [/tiktokspider|bytedance-preview/i, "TikTok"],
  [/uptimerobot|betteruptime|pingdom|statuscake|cron-job\.org/i, "Monitor"], [/vercel-(cron|screenshot|favicon)|vercelbot/i, "Vercel"], [/mistralai-user|mistral/i, "Mistral"], [/ccbot/i, "Common Crawl"], [/amazonbot/i, "Amazon"], [/youbot/i, "You.com"], [/yandexbot/i, "Yandex"], [/cohere-ai/i, "Cohere"], [/indexnow/i, "IndexNow"], [/manus-user/i, "Manus"],
]
/** Programas de ataque e de varrimento: não há razão boa para aparecerem aqui. */
const TOOLS = /sqlmap|nikto|nmap|masscan|zgrab|zmap|nuclei|dirbuster|gobuster|ffuf|feroxbuster|wfuzz|wpscan|acunetix|netsparker|nessus|openvas|hydra|medusa|havij|jndi|libredtail|l9(explore|tcpid|scan)|leakix|censys|shodan|expanse|internet-measurement|commix|arachni|w3af|burp|zaproxy|jaeles|xray|whatweb|joomscan|morfeus|muieblackcat|paros|slowloris/i
/** Robôs que copiam o site, medem a concorrência ou não dizem quem são. */
const SCRAPERS: [RegExp, string][] = [
  [/ahrefs/i, "Ahrefs"], [/semrush/i, "Semrush"], [/mj12bot|majestic/i, "Majestic"], [/dotbot|rogerbot/i, "Moz"], [/bytespider/i, "Bytespider"], [/petalbot/i, "PetalBot"], [/dataforseo/i, "DataForSeo"], [/blexbot/i, "BLEXBot"], [/scrapy/i, "Scrapy"], [/httrack|webcopier|teleport|sitesucker|webzip/i, "Cópia de sites"], [/diffbot|omgili|img2dataset|imagesiftbot|timpibot|turnitin/i, "Recolha de dados"],
  [/headlesschrome|phantomjs|puppeteer|playwright|selenium|electron\/.*headless|slimerjs/i, "Navegador sem ecrã"],
  [/python|aiohttp|httpx|urllib/i, "Python"], [/^curl|libcurl/i, "curl"], [/wget/i, "Wget"], [/go-http-client|^go\b/i, "Go"], [/okhttp|java\/|apache-httpclient|jakarta/i, "Java"], [/node-fetch|axios|undici|^node$|got \(|superagent/i, "Node.js"], [/libwww-perl|lwp|mechanize/i, "Perl"], [/ruby|faraday/i, "Ruby"], [/guzzle|^php/i, "PHP"], [/postman|insomnia/i, "Postman"], [/(?<!cu)bot\b|crawler|spider|slurp|scraper|scanner/i, "Outro robô"],
]
/** Quem está a pedir, pelo que diz de si. Devolve nada quando parece um navegador de uma pessoa. */
export function classify(ua: string, allow: string[] = []): Who | null {
  if (allow.some((w) => w.length >= 3 && ua.toLowerCase().includes(w.toLowerCase()))) return { kind: "amigo", name: allow.find((w) => ua.toLowerCase().includes(w.toLowerCase()))! }
  if (TOOLS.test(ua)) return { kind: "ferramenta", name: TOOLS.exec(ua)![0].toLowerCase() }
  const good = GOOD.find(([r]) => r.test(ua)); if (good) return { kind: "amigo", name: good[1] }
  if (!ua.trim()) return { kind: "raspador", name: "Sem identificação" }
  const s = SCRAPERS.find(([r]) => r.test(ua)); return s ? { kind: "raspador", name: s[1] } : null
}

// ---------- armadilhas ----------
export const HONEY = "/arquivo-interno"
const PATHS = /^\/(wp-|wordpress|xmlrpc|phpmyadmin|pma\b|myadmin|adminer|administrator|cgi-bin|vendor\/|actuator|solr\/|jenkins|telescope|_ignition|laravel|owa\/|boaform|hnap1|manager\/html|struts|druid\/|geoserver|autodiscover|remote\/|sdk\b|debug\/default|server-status|console\/|api\/v1\/pods|\.(?!well-known(\/|$)))/i
const FILES = /\.(php\d?|phtml|aspx?|jspx?|cgi|env(\.\w+)?|git|svn|sql|sqlite|bak|old|ini|pem|key|ya?ml|log|swp|tar|gz|rar|7z|htaccess|htpasswd|ds_store)(\/|$)/i
const SECRETS = /\/(\.env|\.git\/|\.aws|\.ssh|id_rsa|wp-config|credentials|backup|dump|database)[^/]*/i
const PAYLOAD = /(\.\.[\\/]){2}|<\s*(script|iframe|svg|img)\b|javascript:|union[\s+/*]+(all[\s+/*]+)?select|\bor\s+1\s*=\s*1\b|sleep\s*\(\s*\d|benchmark\s*\(|waitfor\s+delay|information_schema|pg_sleep|\/etc\/(passwd|shadow)|\$\{\s*(jndi|env|lower|upper):|php:\/\/|data:text\/html|base64_decode|\bxp_cmdshell|;\s*(cat|wget|curl|bash|sh)\s|%00|\0/i
export interface Probe { what: "isco" | "segredo" | "caminho" | "injecao"; points: number }
/** O pedido é de quem anda à procura de falhas? Nenhum endereço verdadeiro do sistema cai aqui. */
export function probeOf(path: string, query = ""): Probe | null {
  let p = path, s = query; try { p = decodeURIComponent(path) } catch { /* endereço mal escrito */ } try { s = decodeURIComponent(query.replace(/\+/g, " ")) } catch { /* idem */ }
  if (p === HONEY || p.startsWith(HONEY + "/")) return { what: "isco", points: 100 }
  if (PAYLOAD.test(p) || PAYLOAD.test(s)) return { what: "injecao", points: 60 }
  if (SECRETS.test(p) && (FILES.test(p) || /\/\./.test(p))) return { what: "segredo", points: 60 }
  return PATHS.test(p) || FILES.test(p) ? { what: "caminho", points: 40 } : null
}

// ---------- aparelhos ----------
export const systemOf = (a: string) => (/iPad|iPhone|iPod/.test(a) ? "iOS" : /Android/.test(a) ? "Android" : /Windows/.test(a) ? "Windows" : /CrOS/.test(a) ? "ChromeOS" : /Mac OS|Macintosh/.test(a) ? "macOS" : /Linux/.test(a) ? "Linux" : "")
export const browserOf = (a: string) => (/Instagram/.test(a) ? "Instagram" : /FBAN|FBAV|FB_IAB/.test(a) ? "Facebook" : /musical_ly|BytedanceWebview|TikTok/i.test(a) ? "TikTok" : /WhatsApp/.test(a) ? "WhatsApp" : /SamsungBrowser/.test(a) ? "Samsung Internet" : /OPR\/|Opera|OPX\//.test(a) ? "Opera" : /EdgA?\/|EdgiOS/.test(a) ? "Edge" : /Firefox|FxiOS/.test(a) ? "Firefox" : /Chrome|CriOS/.test(a) ? "Chrome" : /Safari/.test(a) ? "Safari" : "")
/** Uma sessão só anda no mesmo tipo de aparelho. "Ver como no computador" troca Android por Linux e iPhone por Mac, e isso não é roubo. */
const family = (a: string) => { const s = systemOf(a); return s === "Android" || s === "Linux" || s === "ChromeOS" ? "a" : s === "iOS" || s === "macOS" ? "m" : s === "Windows" ? "w" : "" }
const engine = (a: string) => (/FxiOS|CriOS|EdgiOS/.test(a) ? "w" : /Firefox/.test(a) ? "f" : /Chrome|Chromium/.test(a) ? "c" : /Safari/.test(a) ? "w" : "")
export const sameDevice = (then: string, now: string) => { const f = [family(then), family(now)], e = [engine(then), engine(now)]; return !f[0] || !f[1] || (f[0] === f[1] && (!e[0] || !e[1] || e[0] === e[1])) }

/** Só as palavras que servem: três letras ou mais, e nunca uma que também esteja num navegador normal. */
export const cleanAllow = (s: string) => [...new Set(s.split(/[\n,;]+/).map((x) => x.replace(/[^\w .:/-]/g, "").trim().slice(0, 40)).filter((x) => x.length >= 3 && !/^(mozilla|chrome|safari|mobile|android|windows|linux|gecko|applewebkit|iphone|version)/i.test(x)))].slice(0, 30)
