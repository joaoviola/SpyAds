"use client"
import * as React from "react"
import { Close } from "@mui/icons-material"
import { Box, Dialog as MDialog, DialogContent as MContent, Drawer, IconButton } from "@mui/material"
const Ctx = React.createContext<{ open?: boolean; set?: (b: boolean) => void }>({})
export function Dialog({ open, onOpenChange, children }: { open?: boolean; onOpenChange?: (b: boolean) => void; children: React.ReactNode }) { return <Ctx.Provider value={{ open, set: onOpenChange }}>{children}</Ctx.Provider> }
export const DialogTrigger = ({ children }: { children?: React.ReactNode; asChild?: boolean }) => <>{children}</>
export const DialogClose = ({ children }: { children?: React.ReactNode; asChild?: boolean }) => <>{children}</>
/** Diálogo central (Material) ou painel lateral quando `lado` é dado. Mesma API do que havia. */
export function DialogContent({ title, lado, className, children }: { title: string; lado?: boolean | "direita"; className?: string; children: React.ReactNode }) {
  const { open, set } = React.useContext(Ctx), close = () => set?.(false)
  const cabeca = <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 2, px: 3, pt: 2.5, pb: 1 }}><Box component="h2" sx={{ fontSize: 20, fontWeight: 700, lineHeight: 1.2, m: 0 }}>{title}</Box><IconButton onClick={close} aria-label="Fechar" size="small" sx={{ mt: -0.5, mr: -1 }}><Close /></IconButton></Box>
  if (lado) return <Drawer anchor={lado === "direita" ? "right" : "left"} open={!!open} onClose={close} slotProps={{ paper: { role: "dialog", "aria-label": title, sx: { width: { xs: "100%", sm: 440 }, maxWidth: "100%" } } }}>{cabeca}<Box className={className} sx={{ px: 3, pb: 3, overflowY: "auto" }}>{children}</Box></Drawer>
  return <MDialog open={!!open} onClose={close} fullWidth maxWidth="md" slotProps={{ paper: { sx: { borderRadius: 3 } } }}>{cabeca}<MContent className={className} sx={{ pb: 3 }}>{children}</MContent></MDialog>
}
