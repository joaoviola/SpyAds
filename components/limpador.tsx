"use client"
import { Download, ImageUp, LoaderCircle, ShieldCheck } from "lucide-react"
import { useState } from "react"
type Pronto = { nome: string; url: string; antes: number; depois: number }
/** Reescreve a imagem num canvas: os pixels ficam, todos os metadados saem. Corre no navegador da pessoa. */
export function Limpador() {
  const [l, setL] = useState<Pronto[]>([]), [a, setA] = useState(false), [e, setE] = useState("")
  async function limpa(fs: FileList) {
    setA(true); setE(""); const feitos: Pronto[] = []
    for (const f of Array.from(fs).slice(0, 20)) {
      if (!f.type.startsWith("image/")) { setE("Por agora só limpo imagens (JPG, PNG, WebP). Para vídeo, diga-me e trato disso."); continue }
      try {
        const img = await createImageBitmap(f), c = document.createElement("canvas"); c.width = img.width; c.height = img.height; c.getContext("2d")!.drawImage(img, 0, 0)
        const tipo = f.type === "image/png" ? "image/png" : "image/jpeg", b: Blob = await new Promise((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error())), tipo, 0.92))
        feitos.push({ nome: f.name.replace(/\.(jpe?g|png|webp)$/i, "") + (tipo === "image/png" ? ".png" : ".jpg"), url: URL.createObjectURL(b), antes: f.size, depois: b.size })
      } catch { setE("Uma das imagens não abriu.") }
    }
    setL((x) => [...feitos, ...x]); setA(false)
  }
  const kb = (n: number) => `${Math.round(n / 1024)} KB`
  return <div className="grid gap-5"><label className="grid cursor-pointer place-items-center gap-2 rounded-2xl border border-dashed border-input bg-card p-10 text-center outline-none hover:border-primary focus-within:ring-[3px] focus-within:ring-ring/50">{a ? <LoaderCircle className="size-8 animate-spin text-primary" /> : <ImageUp className="size-8 text-muted-foreground" />}<b className="text-lg">{a ? "A limpar…" : "Escolher imagens"}</b><span className="text-muted-foreground">Arraste para aqui, ou toque. Até 20 de cada vez.</span><input type="file" accept="image/*" multiple className="sr-only" disabled={a} onChange={(x) => { if (x.target.files?.length) limpa(x.target.files); x.target.value = "" }} /></label>
    {e ? <p role="alert" className="font-medium text-destructive">{e}</p> : null}
    {l.length ? <ul className="grid gap-3">{l.map((x) => <li key={x.url} className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-3"><img src={x.url} alt="" className="size-16 rounded-lg object-cover" /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{x.nome}</p><p className="flex items-center gap-1.5 text-[15px] text-verde"><ShieldCheck className="size-4" />Metadados removidos · {kb(x.antes)} → {kb(x.depois)}</p></div><a href={x.url} download={x.nome} className="flex min-h-10 items-center gap-2 rounded-lg bg-secondary px-3.5 font-semibold hover:bg-primary hover:text-primary-foreground"><Download className="size-[18px]" />Baixar</a></li>)}</ul> : null}
    <p className="max-w-2xl text-[15px] text-muted-foreground">Isto protege a sua privacidade: a foto deixa de dizer onde e com que aparelho foi tirada. Não é um truque para enganar as redes nem para esconder de quem é a oferta — para estudar a concorrência, use o Explorar e o funil de cada anúncio.</p></div>
}
