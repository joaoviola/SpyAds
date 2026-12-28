# Cada número do site tem de ser igual ao da lista que ele abre. Corre depois de tiktok.py, com a sessão de dono.
import re, sys
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; mau=[]; ok=0
N=lambda s:int(re.sub(r"[^\d]","",s) or 0)
def ve(n,c,x=""):
    global ok
    if c: ok+=1
    else: mau.append(n); print("FALHOU",n,str(x)[:200])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); c=b.new_context(storage_state=sys.argv[1],viewport={"width":1400,"height":900},user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36"); g=c.new_page()
    def total(u):
        g.goto(B+u); g.wait_for_timeout(350); m=re.search(r"\n([\d.\s\u00a0]+)\nanúncios?\n|(?:^|\n)([\d.\s\u00a0]+) anúncios?\b",g.inner_text("main")); return N((m.group(1) or m.group(2)) if m else "0")
    for pg in ["/","/?rede=tiktok","/?rede=facebook","/?rede=instagram","/relatorio","/relatorio?rede=tiktok","/relatorio?regiao=latam","/relatorio?rede=facebook"]:
        g.goto(B+pg); g.wait_for_timeout(500)
        l=g.evaluate("[...document.querySelectorAll('main a[href^=\"/explorar\"]')].map(a=>[a.getAttribute('href'),(a.querySelector('b')||{}).textContent||'',a.innerText.split('\\n')[0]]).filter(x=>/^[\\d.\\s\\u00a0]+$/.test(x[1]))")
        ve("há números em "+pg,len(l)>=2,l)
        for h,n,t in l:
            v=total(h); ve(f"{pg} › {t}: {n} e a lista {v}",v==N(n),h)
    # As redes e os países do selector
    g.goto(B+"/explorar"); g.wait_for_timeout(400); redes=g.evaluate("[...document.querySelectorAll('nav[aria-label=\"Redes de anúncios\"] a')].map(a=>[a.getAttribute('href'),a.innerText])")
    for h,t in redes: v=total(h); ve(f"separador {t} e a lista {v}",v==N(re.sub(r"^\D+","",t)),h)
    for r in ["","?rede=tiktok"]:
        g.goto(B+"/explorar"+r); g.wait_for_timeout(400); g.click("button[aria-label='País ou região']"); g.wait_for_timeout(300); op=g.evaluate("[...document.querySelectorAll('[aria-label=\"País ou região\"] a')].map(a=>[a.getAttribute('href'),a.innerText.trim().split('\\n')])"); ve("selector com todos os países",len(op)>60,len(op))
        for h,t in op[:22]: v=total(h); ve(f"{r} {t} e a lista {v}",v==N(t[-1]) or N(t[-1])==0,h)  # Um país vazio vai logo às redes: pode passar de zero a cheio.
    b.close()
print(ok,"certas",len(mau),"falhadas")
