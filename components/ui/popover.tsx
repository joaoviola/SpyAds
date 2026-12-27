"use client"
import * as React from "react"
import { Popover as MPopover } from "@mui/material"
import { cn } from "@/lib/utils"
type C = { open: boolean; setOpen: (b: boolean) => void; anchor: HTMLElement | null; setAnchor: (e: HTMLElement | null) => void }
const Ctx = React.createContext<C>({ open: false, setOpen: () => {}, anchor: null, setAnchor: () => {} })
export function Popover({ open: op, onOpenChange, children }: { open?: boolean; onOpenChange?: (b: boolean) => void; children: React.ReactNode }) {
  const [ou, setOu] = React.useState(false), [anchor, setAnchor] = React.useState<HTMLElement | null>(null)
  const open = op ?? ou, setOpen = (v: boolean) => { setOu(v); onOpenChange?.(v); if (!v) setAnchor(null) }
  return <Ctx.Provider value={{ open, setOpen, anchor, setAnchor }}>{children}</Ctx.Provider>
}
export function PopoverTrigger({ asChild, children, className, ...p }: { asChild?: boolean; children: React.ReactElement | React.ReactNode; className?: string } & React.ComponentProps<"button">) {
  const { setOpen, setAnchor } = React.useContext(Ctx)
  const abrir = (e: React.MouseEvent<HTMLElement>) => { setAnchor(e.currentTarget); setOpen(true) }
  if (asChild && React.isValidElement(children)) return React.cloneElement(children as React.ReactElement<any>, { onClick: abrir })
  return <button type="button" className={className} onClick={abrir} {...p}>{children as React.ReactNode}</button>
}
export function PopoverContent({ align = "start", className, children, ...p }: { align?: "start" | "end"; className?: string; children: React.ReactNode } & Record<string, unknown>) {
  const { open, setOpen, anchor } = React.useContext(Ctx), h = align === "end" ? "right" : "left"
  return <MPopover open={open && !!anchor} anchorEl={anchor} onClose={() => setOpen(false)} anchorOrigin={{ vertical: "bottom", horizontal: h }} transformOrigin={{ vertical: "top", horizontal: h }} slotProps={{ paper: { className: cn("!rounded-xl", className), sx: { mt: 0.5, p: 0.75, maxHeight: "min(26rem,70vh)", border: 1, borderColor: "divider" }, ...(p as any) } }}>{children}</MPopover>
}
export function PopoverClose({ asChild, children }: { asChild?: boolean; children: React.ReactElement | React.ReactNode }) {
  const { setOpen } = React.useContext(Ctx)
  if (asChild && React.isValidElement(children)) { const el = children as React.ReactElement<any>; return React.cloneElement(el, { onClick: (e: React.MouseEvent) => { el.props.onClick?.(e); setOpen(false) } }) }
  return <button type="button" onClick={() => setOpen(false)}>{children as React.ReactNode}</button>
}
