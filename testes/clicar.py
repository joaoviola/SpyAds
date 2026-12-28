# Percorre o sistema como uma pessoa: abre todas as páginas que os links alcançam e carrega em todos os botões que não apagam nada. python3 testes/clicar.py sessao.json [telemovel]
import re, sys
from collections import deque
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; tel=len(sys.argv)>2; UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36"; TEL="Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36"
forma=lambda u: re.sub(r"=[^&]*","=",re.sub(r"/(anuncio|modelos)/[^/?]+",r"/\1/X",u)); NAO=re.compile(r"apagar|sair|sim, continuar|desligar|esconder|cancelar|terminar|eliminar|desativar|publicar|instalar|remover|tirar|suspender|capturar",re.I); mau=[]; pg=bt=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); c=b.new_context(storage_state=None if tel else sys.argv[1],user_agent=TEL if tel else UA,viewport={"width":390,"height":844} if tel else {"width":1366,"height":900}); g=c.new_page(); g.set_default_timeout(15000); er=[]
    # Uma sessão copiada para outro aparelho é fechada pelo Guardião: no telemóvel entra-se de novo.
    if tel: g.goto(B+"/entrar"); g.fill("[name=email]","joao@exemplo.com"); g.fill("[name=senha]","uma frase bem comprida"); g.click("form button"); g.wait_for_url(B+"/")
    g.set_default_timeout(4000)
    g.on("pageerror",lambda e: er.append("código: "+str(e)[:200])); g.on("response",lambda r: er.append(f"{r.status} {r.url[len(B):][:120]}") if r.url.startswith(B) and r.status>=500 else None); g.on("console",lambda m: er.append("consola: "+m.text[:200]) if m.type=="error" and not re.search("Failed to load resource|429|404|403|ERR_",m.text) else None)
    fila=deque(["/"]); feitas={forma("/")}; quem={"/":""}
    while fila and pg<(45 if tel else 170):
        u=fila.popleft(); er.clear()
        try: r=g.goto(B+u,wait_until="load",timeout=40000)
        except Exception as e: mau.append((u,"não abriu",str(e)[:120])); continue
        g.wait_for_timeout(250); pg+=1; t=g.inner_text("body")
        if r.status>=400 or "Não encontrei esta página" in t or "Algo falhou" in t: mau.append((u,"estado",r.status,"vem de "+quem.get(u,"")))
        if re.search(r"\bundefined\b|\bNaN\b|\[object",t): mau.append((u,"texto estragado",re.search(r".{30}(undefined|NaN|\[object).{20}",t.replace("\n"," "))))
        w=g.evaluate("document.documentElement.scrollWidth"); l=g.viewport_size["width"]
        if w>l+1: mau.append((u,"transborda",w))
        if er: mau.append((u,"erros",list(er)[:3]))
        for h in g.evaluate("[...document.querySelectorAll('a[href^=\"/\"]')].filter(a=>!a.hasAttribute('download')&&!a.getAttribute('href').startsWith('/api/')).map(a=>a.getAttribute('href'))"):
            k=forma(h)
            if k not in feitas: feitas.add(k); fila.append(h); quem[h]=u
        # Botões: um de cada nome, com a página fresca se ele a mudou
        nomes=g.evaluate("[...new Set([...document.querySelectorAll('button:not([disabled]),summary')].filter(x=>x.offsetParent).map(x=>(x.getAttribute('aria-label')||x.innerText||'').trim().split('\\n')[0]).filter(Boolean))]")
        for n in nomes[:26]:
            if NAO.search(n) or (n,forma(u).split("?")[0]) in feitas: continue
            feitas.add((n,forma(u).split("?")[0])); er.clear()
            try:
                x=g.locator("button:not([disabled]),summary").filter(has_text=n) if g.locator("button:not([disabled]),summary").filter(has_text=n).count() else g.locator(f"button[aria-label=\"{n}\"]")
                if not x.first.is_visible(): continue
                x.first.click(timeout=2500); bt+=1; g.wait_for_timeout(220)
            except Exception as e:
                if "Timeout" not in str(e): mau.append((u,"botão "+n,str(e)[:100]))
            if er: mau.append((u,"botão "+n,list(er)[:2]))
            if g.url!=B+u or g.locator("[role=dialog],[role=menu]").count():
                try: g.goto(B+u,timeout=30000); g.wait_for_timeout(150)
                except Exception as e: mau.append((u,"não voltou",str(e)[:100]))
    b.close()
for m in mau: print("FALHOU",m,flush=True)
print(pg,"páginas",bt,"botões",len(mau),"problemas")
