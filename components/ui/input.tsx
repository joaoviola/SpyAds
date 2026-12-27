import * as React from "react"
import { cn } from "@/lib/utils"
const base = "w-full min-w-0 rounded-md border border-input bg-background px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-55"
export function Input({ className, ...p }: React.ComponentProps<"input">) { return <input data-slot="input" className={cn(base, "h-11", className)} {...p} /> }
export function Textarea({ className, ...p }: React.ComponentProps<"textarea">) { return <textarea data-slot="textarea" className={cn(base, "min-h-24 py-2", className)} {...p} /> }
export function NativeSelect({ className, ...p }: React.ComponentProps<"select">) { return <select data-slot="native-select" className={cn(base, "h-11 pr-8", className)} {...p} /> }
export function Label({ className, ...p }: React.ComponentProps<"label">) { return <label data-slot="label" className={cn("grid gap-1.5 text-[15px] font-semibold", className)} {...p} /> }
