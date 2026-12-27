import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
export default function N() { return <div className="grid justify-items-start gap-3"><h1 className="text-2xl font-bold">Não encontrei esta página</h1><p>O anúncio pode ter sido apagado.</p><Link href="/" className={buttonVariants()}>Ver tendências</Link></div> }
