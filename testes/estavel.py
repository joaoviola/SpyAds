# A mesma pesquisa dá sempre o mesmo, mesmo com muitas ao mesmo tempo. python3 testes/estavel.py sessao.json
import sys
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; mau=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); g=b.new_context(storage_state=sys.argv[1],user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36").new_page(); g.goto(B+"/diagnostico")
    J="async(l)=>Promise.all(l.map(async d=>{const x=await fetch('/api/vivo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});const j=await x.json();return [x.status,j.trazidos,j.estado]}))"
    r=g.evaluate(J,[{"q":f"palavra {i}","rede":"tiktok","pais":p} for i in range(5) for p in ["PT","ES","FR","DE"]]); print(r[:4],len(r))
    if any(x!=[200,50,"COMPLETED"] for x in r): mau.append(("vinte ao mesmo tempo",[x for x in r if x!=[200,50,"COMPLETED"]]))
    r=[g.evaluate(J,[{"q":"palavra 1","rede":"tiktok","pais":"PT"}])[0][1] for _ in range(4)]
    if len(set(r))!=1: mau.append(("a mesma quatro vezes",r))
    g.reload(); t=g.inner_text("main")
    if ", 0 falhadas" not in t.split("TikTok, últimas")[1][:200]: mau.append(("falhadas no diagnóstico",t[:600]))
print("problemas",mau)
