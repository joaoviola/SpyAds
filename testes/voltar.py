# Voltar ao sítio de onde se veio: página, filtros e altura. python3 testes/voltar.py sessao.json  (depois de semear)
import sys
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; ok=0; mau=[]; UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36"
def ve(n,c,x=""):
    global ok
    if c: ok+=1
    else: mau.append(n); print("FALHOU",n,str(x)[:300])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); c=b.new_context(storage_state=sys.argv[1],user_agent=UA,viewport={"width":1300,"height":900}); g=c.new_page(); g.set_default_timeout(20000); err=[]; g.on("pageerror",lambda e:err.append(str(e)[:200]))
    V=g.locator("main > .sticky button:has-text(\"Voltar\")"); y=lambda: g.evaluate("scrollY")
    g.goto(B+"/explorar"); g.wait_for_selector("article"); g.wait_for_timeout(500); ve("sem anterior, sem botão",V.count()==0)
    for u in ["/explorar?rede=tiktok&pagina=2","/minerador","/top?rede=tiktok","/minerador?rede=tiktok&onde=europa"]:
        for alvo in ["h3 a","a[href*='#versoes']"]:
            g.goto(B+u); g.wait_for_selector("article"); g.wait_for_timeout(600); k=g.locator("article").nth(min(9,g.locator("article").count()-1)); z=k.locator(alvo).first; z.evaluate("e=>e.scrollIntoView({block:\"center\"})"); g.wait_for_timeout(500); h=y(); z.click(); g.wait_for_url("**/anuncio/**"); g.wait_for_selector("h1"); g.wait_for_timeout(700); ve(f"botão à vista {u} {alvo}",V.count()==1 and V.is_visible())
            if alvo=="h3 a": g.locator("a[href='#versoes']").first.click(); g.wait_for_timeout(500)
            V.click(); g.wait_for_url(B+u); g.wait_for_selector("article"); g.wait_for_timeout(1500); ve(f"mesma altura {u} {alvo}",abs(y()-h)<=60,(h,y()))
    x=g.locator("article h3 a").first.get_attribute("href"); g2=c.new_page(); g2.goto(B+x); g2.wait_for_timeout(900); w=g2.get_by_role("button",name="Voltar a Explorar"); ve("aberto direto, volta a Explorar",w.count()==1); w.click(); g2.wait_for_url("**/explorar"); ve("chega a Explorar",True); g2.close()
    g.goto(B+"/explorar"); g.wait_for_selector("article"); t=g.locator("article").first.inner_text(); ve("cabeçalho completo",all(z in t for z in ["Patrocinado","ID"]) and ("Ativo" in t or "Parado" in t) and ("Publicado" in t or "Data não" in t),t); ve("plataformas em todos",g.locator("article ul[aria-label=Plataformas] li").count()>=g.locator("article").count())
    for u in ["/guardados","/vigias","/relatorio","/operacoes","/funil","/modelos","/contas","/ligacoes"]:
        g.locator(f"aside a[href='{u}']").first.click() if g.locator(f"aside a[href='{u}']").count() else g.goto(B+u); g.wait_for_url("**"+u); g.wait_for_timeout(700); ve("botão em "+u,V.count()==1)
    ve("sem erros",not err,err)
    for n,u,d in [("exp","/explorar",0),("det",x,0),("min","/minerador",500)]: g.goto(B+u); g.wait_for_timeout(1500); g.evaluate(f"scrollTo(0,{d})"); g.wait_for_timeout(300); g.screenshot(path=f"/tmp/v-{n}.png")
    f=b.new_context(storage_state=sys.argv[1],user_agent=UA,viewport={"width":390,"height":844}); m=f.new_page(); m.goto(B+"/explorar"); m.wait_for_timeout(1200); m.evaluate("document.querySelector('article')?.scrollIntoView()"); m.screenshot(path="/tmp/v-tel.png"); b.close()
print(ok,"certas",len(mau),"falhadas",mau)
