import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"
import InitColorSchemeScript from "@mui/material/InitColorSchemeScript"
import { headers } from "next/headers"
import { Instalavel } from "@/components/telemovel"
import { resumo } from "@/lib/cofre"
import { tons, variaveis } from "@/lib/paletas"
import { connection } from "next/server"
import { Provedor } from "@/components/provedor"
import { lerMarca } from "@/lib/marca"
import "@fontsource-variable/onest"
import "./globals.css"
export async function generateMetadata(): Promise<Metadata> { await connection(); const m = await lerMarca().catch(() => null), n = m?.nome ?? "Farejo", v = resumo((m?.cor ?? "") + (m?.logo ?? "") + n).slice(0, 8); return { title: { default: n, template: `%s · ${n}` }, icons: { icon: `/icone/64.png?v=${v}`, apple: `/icone/180.png?v=${v}` }, manifest: `/manifest.webmanifest?v=${v}`, appleWebApp: { capable: true, title: n, statusBarStyle: "default" }, formatDetection: { telephone: false }, robots: { index: false, follow: false } } }
export async function generateViewport(): Promise<Viewport> { await connection(); const m = await lerMarca().catch(() => null), t = tons(m?.cor ?? "#1d3bd1"); return { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: [{ media: "(prefers-color-scheme: light)", color: t.claro.fundo }, { media: "(prefers-color-scheme: dark)", color: t.escuro.fundo }] } }
export default async function Raiz({ children }: { children: ReactNode }) {
  await connection(); const m = await lerMarca().catch(() => null), cor = m?.cor ?? "#1d3bd1", nonce = (await headers()).get("x-nonce") ?? undefined
  return <html lang="pt" suppressHydrationWarning style={variaveis(cor) as React.CSSProperties}><body><InitColorSchemeScript attribute="class" nonce={nonce} />{<Provedor cor={cor} nonce={nonce}>{children}<Instalavel /></Provedor>}</body></html>
}
