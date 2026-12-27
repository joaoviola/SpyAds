"use client"
import { useState } from "react"
import { Button } from "./ui/button"
import { Input, Label } from "./ui/input"
import { pedir } from "./pedir"
export function Entrada({ modo, local, chave }: { modo: "entrar" | "instalar" | "convite"; local?: boolean; chave?: string }) {
  const [e, setE] = useState(""), [a, setA] = useState(false), [cod, setCod] = useState(false)
  return <form className="grid gap-4" onSubmit={async (ev) => { ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.currentTarget)) as Record<string, string>; if (chave) d.chave = chave; if (modo !== "entrar" && d.senha !== d.outra) return setE("As duas palavras-passe não são iguais."); setA(true); setE(""); try { const r = await pedir(modo, d); if (r.codigo) { setCod(true); setA(false); return } const v = new URLSearchParams(location.search).get("volta") ?? ""; location.href = /^\/(ligar|anuncio|modelar|modelos)\//.test(v) || /^\/modelar\?/.test(v) ? v : modo === "instalar" ? "/ligacoes" : "/" } catch (x) { setE((x as Error).message); setA(false) } }}>
    {modo === "instalar" && !local ? <Label>Chave mestra<Input name="chave" type="password" required autoComplete="off" /><span className="font-normal text-muted-foreground">A que escreveu na Vercel, em CHAVE_MESTRA. Prova que o sistema é seu.</span></Label> : null}
    {modo === "instalar" ? <Label>O seu nome<Input name="nome" required maxLength={60} autoComplete="name" /></Label> : null}{modo !== "convite" ? <Label>E-mail<Input name="email" type="email" required autoComplete="username" autoCapitalize="none" /></Label> : null}
    <Label>{modo !== "entrar" ? "Crie a sua palavra-passe" : "Palavra-passe"}<Input name="senha" type="password" required minLength={modo !== "entrar" ? 12 : 1} autoComplete={modo !== "entrar" ? "new-password" : "current-password"} />{modo !== "entrar" ? <span className="font-normal text-muted-foreground">12 caracteres ou mais. Uma frase é mais fácil de lembrar.</span> : null}</Label>
    {modo !== "entrar" ? <Label>Repita a palavra-passe<Input name="outra" type="password" required autoComplete="new-password" /></Label> : null}
    {cod ? <Label>Código da aplicação autenticadora<Input name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus required /></Label> : null}
    <p role="alert" className="font-medium text-destructive empty:hidden">{e}</p><Button size="lg" disabled={a}>{a ? "Um momento…" : modo === "instalar" ? "Ficar dono do sistema" : modo === "convite" ? "Abrir a minha conta" : "Entrar"}</Button></form>
}
