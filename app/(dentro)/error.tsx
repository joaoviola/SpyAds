"use client"
import { Button } from "@/components/ui/button"
export default function Erro({ reset }: { reset: () => void }) { return <div className="grid justify-items-start gap-3"><h1 className="text-2xl font-bold">Esta página não abriu</h1><p>Pode ter sido a ligação à base de dados. Os seus dados continuam guardados.</p><Button onClick={reset}>Tentar outra vez</Button></div> }
