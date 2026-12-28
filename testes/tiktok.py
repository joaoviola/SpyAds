# A porta oficial do TikTok, com um TikTok falso que recusa o mesmo que o verdadeiro. Corre depois de tudo.py, com a mesma sessão de dono.
import subprocess, sys
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; mau=[]; ok=0
sql=lambda x: subprocess.run(["psql","-h","127.0.0.1","-p","5544","-U","pgt","postgres","-Atc",x],capture_output=True,text=True).stdout.strip()
def ve(n,c,x=""):
    global ok
    if c: ok+=1
    else: mau.append(n); print("FALHOU",n,str(x)[:300])
J="async([r,d])=>{const x=await fetch('/api/'+r,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});return [x.status,await x.text()]}"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); c=b.new_context(storage_state=sys.argv[1],viewport={"width":1280,"height":900},user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36"); g=c.new_page(); er=[]
    g.on("pageerror",lambda e: er.append(str(e))); g.on("console",lambda m: er.append(m.text) if m.type=="error" else None)
    g.goto(B+"/ligacoes"); sql("delete from ads where rede='tiktok'"); r=g.evaluate(J,["ligacoes",{"acao":"guardar","fonte":"tiktok","a":"boa","b":"x"}]); ve("liga",r[0]==200 and "10 an" in r[1] or "30 an" in r[1],r)
    r=g.evaluate(J,["vivo",{"q":"zapatos","rede":"tiktok","pais":"ES"}]); ve("pesquisa",r[0]==200 and '"trazidos":50' in r[1] and "COMPLETED" in r[1],r)
    r=g.evaluate(J,["vivo",{"q":"zapatos","rede":"tiktok","pais":"BR"}]); ve("Brasil pelo Creative Center",'"quantos":20' in r[1] and r[0]==200,r); sql("delete from segredos where nome='mundial'"); r=g.evaluate(J,["vivo",{"rede":"tiktok","pais":"MX"}]); ve("sem fonte mundial, explica",r[0]==200 and "não deixa escolher México" in r[1],r)
    g.goto(B+"/explorar?rede=tiktok&q=zapatos"); ve("a palavra encontra-os",g.locator("article").count()==20,g.locator("article").count())
    g.wait_for_timeout(6000); ve("capas à vista",g.locator("article img").count()>=3,g.locator("article img").count()); ve("capas guardadas",int(sql("select count(*) from ads where rede='tiktok' and thumb is not null"))>=3)
    ve("sem 'Sem imagem'",g.get_by_text("Sem imagem").count()==0); g.screenshot(path="/tmp/tt.png")
    s=b.new_context().new_page(); s.goto(B+"/entrar"); r=s.evaluate("fetch('/api/capa?id=x',{method:'POST',body:'x'}).then(r=>r.status)"); ve("capa sem conta",r in (401,403),r)
    a=sql("select id from ads where rede='tiktok' and thumb is not null limit 1"); h=sql(f"select md5(thumb) from ads where id='{a}'"); g.evaluate("id=>fetch('/api/capa?id='+encodeURIComponent(id),{method:'POST',body:'lixo'}).then(r=>r.status)",a); ve("capa não se troca",sql(f"select md5(thumb) from ads where id='{a}'")==h)
    ve("fichas trazidas",int(sql("select count(*) from ads where rede='tiktok' and titulo like 'Sapatos%'"))>=12)
    ve("países verdadeiros",sql("select count(*) from ads where rede='tiktok' and detalhes->>'em' is not null and nota=0 and not paises @> '{ES,IT}'")=="0",sql("select distinct paises from ads where rede='tiktok'"))
    g.goto(B+"/explorar?rede=tiktok&pais=IT"); ve("Itália só mostra os de Itália",g.locator("article").count()>=12 and g.locator("article").count()==min(20,int(sql("select count(*) from ads where 'IT'=any(paises)"))),g.locator("article").count()); ve("país no cartão",g.get_by_text("Visto em").count()>=12)
    g.goto(B+"/explorar?rede=tiktok&pais=US"); g.wait_for_selector("text=Já perguntei ao TikTok",timeout=20000); ve("Estados Unidos: pergunta e diz como",g.get_by_text("Abrir com a extensão, grátis").count()==1)
    i=sql("select id from ads where rede='tiktok' and link<>'' limit 1"); g.goto(B+"/explorar?rede=tiktok&q=sapatos"); g.screenshot(path="/tmp/tt1.png"); g.get_by_role("button",name="Funil e cloaker").nth(1).click(); g.get_by_role("dialog").wait_for(); g.wait_for_timeout(5000); d=g.get_by_role("dialog").inner_text(); ve("funil num clique","O link do anúncio" in d or "Nenhuma versão" in d,d); g.screenshot(path="/tmp/tt2.png")
    g.keyboard.press("Escape"); g.wait_for_timeout(400); g.get_by_role("button",name="Funil e cloaker").first.click(); d=g.get_by_role("dialog"); d.get_by_label("Link da oferta").fill("disfarce-exemplo.com"); d.get_by_role("button",name="Seguir o link").click(); g.wait_for_timeout(5000); ve("cloaker apanhado na lista","oficial-exemplo.com" in d.inner_text(),d.inner_text()[:300]); g.screenshot(path="/tmp/tt3.png"); g.keyboard.press("Escape")
    ve("botão do menu está no menu",g.locator("aside").get_by_label("Recolher o menu").count()==1 and g.locator("header").get_by_label("Recolher o menu").count()==0); g.get_by_label("Recolher o menu").click(); g.wait_for_timeout(300); g.screenshot(path="/tmp/tt4.png"); g.get_by_label("Expandir o menu").click()
    g.goto(B+"/anuncio/"+i.replace(":","%3A")); g.wait_for_timeout(6000); t=g.inner_text("main"); ve("funil na página do anúncio","brilholiso" in t and "Mulheres" in t,t[:400])
    sql("delete from ads"); g.goto(B+"/"); ve("painel diz que está a encher",g.get_by_text("A trazer anúncios verdadeiros").count()==1); g.wait_for_timeout(9000); ve("painel enche-se, sem repetir a marca",g.locator("article").count()==3,g.locator("article").count()); g.screenshot(path="/tmp/tt5.png")
    g.goto(B+"/top"); ve("top de todos os mercados",g.locator("article").count()>=1,g.locator("article").count()); g.goto(B+"/top?rede=tiktok"); ve("top do TikTok",g.locator("article").count()>=1); g.goto(B+"/relatorio"); ve("relatório com países","Espanha" in g.inner_text("main")); g.goto(B+"/explorar?rede=facebook"); g.wait_for_timeout(500); g.goto(B+"/explorar?rede=tiktok"); g.wait_for_timeout(500); g.get_by_role("link",name="Próximo").first.click(); g.wait_for_url("**pagina=2**"); g.wait_for_timeout(1500); ve("próximo leva à página 2",g.get_by_text("A mostrar do 21 ao").count()==1 and g.get_by_role("link",name="Anterior").count()==2); g.goto(B+"/explorar?rede=tiktok"); g.wait_for_timeout(500); ve("numerados",g.get_by_text("A mostrar do 1 ao").count()==1 and g.locator("article h3").first.inner_text().startswith("1."))
    sql("delete from ads where rede='tiktok'"); sql("delete from pesquisas"); g.goto(B+"/explorar?rede=tiktok&pais=ES"); g.wait_for_timeout(5000); ve("enche-se sozinho",g.locator("article").count()>=20,g.locator("article").count()); print("KB",len(c.request.get(B+"/explorar?rede=tiktok").text())//1024)
    ve("sem erros",not er,er); b.close()
print(ok,"certas",len(mau),"falhadas",mau)
