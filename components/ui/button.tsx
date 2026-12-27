import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { Button as MuiButton } from "@mui/material"
import { cn } from "@/lib/utils"
/** Mantido para quem põe aspeto de botão em <a>/<Link>. Agora alinhado ao Material. */
const buttonVariants = cva("inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] text-[15px] font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-55 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]", {
  variants: { variant: { default: "bg-primary text-primary-foreground hover:brightness-110 shadow-sm", destructive: "bg-destructive text-white hover:brightness-110", outline: "border border-input hover:bg-accent", secondary: "bg-secondary text-secondary-foreground hover:brightness-95", ghost: "hover:bg-accent", link: "text-primary underline underline-offset-4" }, size: { default: "min-h-10 px-4 py-2", sm: "min-h-9 px-3 text-sm", lg: "min-h-12 px-6 text-base", icon: "size-11" } }, defaultVariants: { variant: "default", size: "default" } })
const MV: Record<string, ["text" | "outlined" | "contained", "primary" | "error" | "inherit" | "secondary"]> = { default: ["contained", "primary"], destructive: ["contained", "error"], outline: ["outlined", "inherit"], secondary: ["contained", "secondary"], ghost: ["text", "inherit"], link: ["text", "primary"] }
const MS: Record<string, "small" | "medium" | "large"> = { default: "medium", sm: "small", lg: "large", icon: "medium" }
function Button({ className, variant = "default", size = "default", asChild = false, ...props }: Omit<React.ComponentProps<typeof MuiButton>, "variant" | "size" | "color"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  if (asChild) { const Comp = Slot.Root as any; return <Comp className={cn(buttonVariants({ variant, size, className }))} {...(props as any)} /> }
  const [v, color] = MV[variant ?? "default"], tipo = (props as any).type ?? "submit"
  return <MuiButton type={tipo} variant={v} color={color} size={MS[size ?? "default"]} disableElevation className={cn(variant === "link" && "underline", className)} sx={{ gap: 1, whiteSpace: "nowrap", "& svg:not([class*='size-'])": { width: 18, height: 18, flexShrink: 0 }, ...(variant === "outline" ? { borderColor: "divider", color: "text.primary" } : {}), ...(size === "icon" ? { minWidth: 44, width: 44, height: 44, p: 0 } : {}) }} {...(props as any)} />
}
export { Button, buttonVariants }
