"use client"
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter"
import { CssBaseline, GlobalStyles, ThemeProvider, createTheme } from "@mui/material"
import { ptBR } from "@mui/material/locale"
import type { ReactNode } from "react"
import { sobre, tons } from "@/lib/paletas"
/** O tema do Material UI, com a cor da marca e modo claro/escuro. Feito uma vez, no cliente. */
export function Provedor({ cor, nonce, children }: { cor: string; nonce?: string; children: ReactNode }) {
  const t = tons(cor), tema = createTheme({
    cssVariables: { colorSchemeSelector: "class" },
    colorSchemes: {
      light: { palette: { primary: { main: cor, contrastText: sobre(cor) }, divider: t.claro.linha, background: { default: t.claro.fundo, paper: "#ffffff" }, secondary: { main: "#5b5f6b" } } },
      dark: { palette: { primary: { main: t.escuro.letra, contrastText: "#14151a" }, divider: t.escuro.linha, background: { default: t.escuro.fundo, paper: t.escuro.cartao }, secondary: { main: "#b9bdc8" } } },
    },
    shape: { borderRadius: 12 },
    typography: { fontFamily: '"Onest Variable", system-ui, sans-serif', button: { textTransform: "none", fontWeight: 600 }, h1: { fontWeight: 800, letterSpacing: "-0.02em" }, h2: { fontWeight: 800 }, h3: { fontWeight: 700 }, h4: { fontWeight: 700 }, h5: { fontWeight: 700 }, h6: { fontWeight: 700 } },
    components: {
      MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { borderRadius: 10 } } },
      MuiCard: { defaultProps: { variant: "outlined" }, styleOverrides: { root: { borderRadius: 16 } } },
      MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
      MuiTextField: { defaultProps: { size: "small" } },
      MuiAppBar: { defaultProps: { elevation: 0, color: "default" }, styleOverrides: { root: { backgroundImage: "none" } } },
    },
  }, ptBR)
  return <AppRouterCacheProvider options={{ key: "mui", nonce }}><ThemeProvider theme={tema} defaultMode="system"><CssBaseline enableColorScheme /><GlobalStyles styles={{ "::selection": { background: cor, color: sobre(cor) } }} />{children}</ThemeProvider></AppRouterCacheProvider>
}
