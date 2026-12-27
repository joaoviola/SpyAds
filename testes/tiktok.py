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
    g.goto(B+"/ligacoes"); sql("delete from ads where rede='tiktok'"); r=g.evaluate(J,["ligacoes",{"acao":"guardar","fonte":"tiktok","a":"boa","b":"x"}]); ve("liga",r[0]==200 and "30" in r[1],r)
    r=g.evaluate(J,["vivo",{"q":"zapatos","rede":"tiktok","pais":"ES"}]); ve("pesquisa",r[0]==200 and '"quantos":30' in r[1],r)
    r=g.evaluate(J,["vivo",{"q":"zapatos","rede":"tiktok","pais":"BR"}]); ve("Brasil não rebenta",r[0]==200 and "não publica" in r[1],r)
    g.goto(B+"/explorar?rede=tiktok&q=zapatos"); ve("a palavra encontra-os",g.locator("article").count()==24,g.locator("article").count())
    g.wait_for_timeout(6000); ve("capas à vista",g.locator("article img").count()>=3,g.locator("article img").count()); ve("capas guardadas",int(sql("select count(*) from ads where rede='tiktok' and thumb is not null"))>=3)
    ve("sem 'Sem imagem'",g.get_by_text("Sem imagem").count()==0); g.screenshot(path="/tmp/tt.png")
    s=b.new_context().new_page(); s.goto(B+"/entrar"); r=s.evaluate("fetch('/api/capa?id=x',{method:'POST',body:'x'}).then(r=>r.status)"); ve("capa sem conta",r in (401,403),r)
    a=sql("select id from ads where rede='tiktok' and thumb is not null limit 1"); h=sql(f"select md5(thumb) from ads where id='{a}'"); g.evaluate("id=>fetch('/api/capa?id='+encodeURIComponent(id),{method:'POST',body:'lixo'}).then(r=>r.status)",a); ve("capa não se troca",sql(f"select md5(thumb) from ads where id='{a}'")==h)
    ve("sem erros",not er,er); b.close()
print(ok,"certas",len(mau),"falhadas",mau)
