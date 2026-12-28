import * as React from "react"
import { cn } from "@/lib/utils"
const P = (slot: string, base: string) => function Parte({ className, ...props }: React.ComponentProps<"div">) { return <div data-slot={slot} className={cn(base, className)} {...props} /> }
export const Card = P("card", "flex flex-col gap-4 rounded-xl border bg-card py-5 text-card-foreground"), CardHeader = P("card-header", "grid gap-1 px-5"), CardTitle = P("card-title", "text-lg leading-tight font-bold"), CardContent = P("card-content", "px-5")
