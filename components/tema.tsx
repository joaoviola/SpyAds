"use client"
import { DarkMode, LightMode } from "@mui/icons-material"
import { IconButton, Tooltip, useColorScheme } from "@mui/material"
/** Alterna claro/escuro. Antes de o tema montar, não mostra ícone errado. */
export function Tema() {
  const { mode, systemMode, setMode } = useColorScheme()
  const atual = mode === "system" ? systemMode : mode
  if (!atual) return <IconButton aria-label="Modo claro ou escuro" sx={{ width: 44, height: 44 }} />
  return <Tooltip title="Modo claro ou escuro"><IconButton onClick={() => setMode(atual === "dark" ? "light" : "dark")} aria-label="Modo claro ou escuro" sx={{ width: 44, height: 44 }}>{atual === "dark" ? <LightMode /> : <DarkMode />}</IconButton></Tooltip>
}
