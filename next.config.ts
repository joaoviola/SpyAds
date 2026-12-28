import type { NextConfig } from "next"
const c: NextConfig = {
  experimental: { staleTimes: { dynamic: 30, static: 180 } },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } } }, devIndicators: false, outputFileTracingIncludes: { "/api/pecas": ["./node_modules/@sparticuz/chromium/bin/**"], "/api/pulso": ["./node_modules/@sparticuz/chromium/bin/**"], "/api/media": ["./node_modules/@sparticuz/chromium/bin/**"], "/api/modelos": ["./node_modules/@sparticuz/chromium/bin/**"], "/api/modelo-imagem": ["./node_modules/@sparticuz/chromium/bin/**"], "/api/extensao/modelo": ["./node_modules/@sparticuz/chromium/bin/**"] }, outputFileTracingExcludes: { "/*": ["node_modules/@electric-sql/**", ".dados/**", "testes/**", "extensao/**"] }, poweredByHeader: false, serverExternalPackages: ["puppeteer-core", "@sparticuz/chromium", "@electric-sql/pglite", "pg", "sharp"],
  redirects: async () => [{ source: "/pesquisa", destination: "/explorar", permanent: false }, { source: "/tendencias/tudo", destination: "/explorar", permanent: false }, { source: "/tendencias/:rede", destination: "/explorar?rede=:rede", permanent: false }],
  headers: async () => [{ source: "/(.*)", headers: [
    { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "no-referrer" }, { key: "X-Frame-Options", value: "DENY" },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] }],
}
export default c
