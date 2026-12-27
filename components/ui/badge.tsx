import * as React from "react"
import { Chip } from "@mui/material"
type V = "default" | "secondary" | "outline" | "fogo" | "promissor"
/** Selo/etiqueta como Chip do Material, mantendo as variantes usadas no sistema. */
function Badge({ className, variant = "default", children, ...props }: { className?: string; variant?: V; children?: React.ReactNode; title?: string }) {
  const sx = variant === "fogo" ? { bgcolor: "var(--fogo)", color: "#fff", fontWeight: 700 } : variant === "promissor" ? { bgcolor: "var(--verde)", color: "#fff", fontWeight: 700 } : variant === "secondary" ? { bgcolor: "action.selected" } : {}
  return <Chip component="span" size="small" variant={variant === "outline" ? "outlined" : "filled"} color={variant === "default" ? "primary" : "default"} label={<span className="inline-flex items-center gap-1">{children}</span>} className={className} sx={{ fontWeight: 600, maxWidth: "100%", ...sx }} {...props} />
}
export { Badge }
