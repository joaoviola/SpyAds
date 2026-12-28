# O minerador do princípio ao fim. python3 testes/minas.py sessao.json  (depois de semear)
import sys
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; ok=0; mau=[]; UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36"
def ve(n,c,x=""):
    global ok
    if c: ok+=1
    else: mau.append(n); print("FALHOU",n,str(x)[:400])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); c=b.new_context(storage_state=sys.argv[1],user_agent=UA,viewport={"width":1300,"height":900}); g=c.new_page(); g.set_default_timeout(20000)
    g.goto(B+"/"); g.click("aside a:has-text('Minerador')"); g.wait_for_url("**/minerador"); g.click("button:has-text('Cursos e ebooks')"); g.fill("[name=palavras]","escova, sapatos"); g.screenshot(path="/tmp/mina1.png"); g.click("main button:text-is('Minerar')"); g.wait_for_url("**/minerador?m=*"); g.wait_for_selector("text=Procurei",timeout=60000); ve("diz o que está a procurar",True); g.wait_for_selector("text=Pronto.",timeout=180000); n=g.locator("article").count(); ve("mostra ofertas",n>0,n); t=g.inner_text("main"); ve("sinais à vista","de 6" in t and "não provam lucro" in t,t[:500]); g.locator("main ol summary").first.click(); ve("abre os sinais","dias no ar" in g.locator("main ol details").first.inner_text()); u=g.url; g.screenshot(path="/tmp/mina2.png")
    g.goto(B+"/minerador"); ve("fica na lista",g.locator("text=escova, sapatos").count()>=1); g.click("button:text-is('Parar')"); g.wait_for_selector("button:text-is('Ligar')"); ve("pára e liga",True)
    J="async([r,d])=>{const x=await fetch('/api/'+r,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});return [x.status,await x.text()]}"; r=g.evaluate(J,["minas",{"acao":"minerar","id":"outra-conta"}]); ve("mina de outro não existe",r[0]==404,r); r=g.evaluate(J,["minas",{"acao":"criar"}]); ve("sem nicho nem palavra, explica",r[0]==400,r)
    g.click("button:text-is('Apagar')"); g.click("[role=dialog] button:has-text('Sim, continuar')"); g.wait_for_timeout(900); ve("apaga",g.locator("text=escova, sapatos").count()==0); b.close()
print(ok,"certas",len(mau),"falhadas",mau)
