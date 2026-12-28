# Mapa das portas e fuga de chaves. Abre cada endereço sem conta, como membro sem permissões, como outro membro e como dono. python3 testes/portas.py sessao.json  (depois de semear)
import sys,re,os,json,subprocess
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; ok=0; mau=[]; UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36"
sql=lambda s: subprocess.run(["psql","-h","127.0.0.1","-p","5544","-U","pgt","postgres","-Atc",s],capture_output=True,text=True).stdout.strip()
def ve(n,c,x=""):
    global ok
    if c: ok+=1
    else: mau.append(n); print("FALHOU",n,str(x)[:400])
# Canários: valores que nunca podem sair do servidor.
CAN={"meta":"EAAcanario"+"Z"*40,"meta_secret":"segredometacanario77","tiktok_key":"chavetiktokcanario88","tiktok_secret":"segredotiktokcanario99","ia":"sk-canario-"+"q"*30,"mestra":"chave-mestra-de-teste-com-mais-de-32-letras","cron":"cron-de-teste-123456"}
rotas=[]; 
for d,_,fs in os.walk("app/api"):
    if "route.ts" in fs: s=open(d+"/route.ts").read(); rotas.append((d[3:],[m for m in("GET","POST") if re.search(r"export (const|async function) "+m+r"\b",s)],re.search(r"pode: \"(\w+)\"",s),"dono: true" in s))
PUBLICAS={"/api/pulso":"GET","/api/entrar":"POST","/api/convite":"POST","/api/instalar":"POST","/api/extensao/entrar":"POST","/api/sair":"POST"}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); dono=b.new_context(storage_state=sys.argv[1],user_agent=UA); g=dono.new_page(); g.goto(B+"/calculadora")
    J="async([r,d])=>{const x=await fetch(r,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});return [x.status,await x.text()]}"; api=lambda pg,r,d: pg.evaluate(J,[r,d])
    s1=api(g,"/api/ligacoes",{"acao":"guardar","fonte":"tiktok","a":CAN["tiktok_key"],"b":CAN["tiktok_secret"]}); s2=api(g,"/api/ligacoes",{"acao":"guardar","fonte":"meta","a":"1","b":CAN["meta_secret"],"c":CAN["meta"]}); s3=api(g,"/api/ligacoes",{"acao":"guardar","fonte":"ia","a":CAN["ia"]}); api(g,"/api/avisos",{"acao":"chave"}); ve("guarda as chaves de prova",int(sql("select count(*) from segredos where nome in ('meta_secret','tiktok_key','tiktok_secret','ia','avisos')"))==5,sql("select nome from segredos"))
    # Dois membros: um sem permissões, outro com todas.
    def membro(n,perm):
        s,t=api(g,"/api/contas",{"acao":"criar","nome":n,"email":n+"@exemplo.com","permissoes":perm}); u=re.search(r"/convite[^\"\\ ]*",t); assert u,(s,t[:200]); chave=u.group(0).split("/")[-1].split("=")[-1].strip("#"); c=b.new_context(user_agent=UA); q=c.new_page(); q.goto(B+u.group(0)); q.fill("[name=senha]","frase comprida do "+n); 
        if q.locator("[name=outra]").count(): q.fill("[name=outra]","frase comprida do "+n)
        q.click("form button"); q.wait_for_timeout(2500); return c,q
    ALL=["pesquisar","funil","modelar","baixar","alertas","relatorio","partilhar","extensao"]
    _,nada=membro("nada",[]); _,outro=membro("outro",ALL); ve("membros entram",api(nada,"/api/pulso",{})[0]==200 and api(outro,"/api/pulso",{})[0]==200)
    # Sem conta
    fora=b.new_context(user_agent=UA); f=fora.new_page(); f.goto(B+"/entrar"); abertas=[]
    for r,ms,_,_ in rotas:
        for m in ms:
            if PUBLICAS.get(r)==m: continue
            st=api(f,r,{})[0] if m=="POST" else fora.request.get(B+r).status; 
            if st not in (400,401,403,404,405,429): abertas.append((m,r,st))
            if st==400: # com 400 não chegou a perguntar quem é? tem de recusar também com dados certos
                abertas.append((m,r,"400 antes da sessão"))
    ve(f"sem conta, {len(rotas)} portas fechadas",not abertas,abertas)
    ve("origem de fora recusada",fora.request.post(B+"/api/pulso",headers={"Origin":"https://mau.com","Content-Type":"application/json"},data="{}").status in(401,403)); ve("a ronda diária pede chave",fora.request.get(B+"/api/agenda").status==404)
    # Membro sem permissões
    passa=[(r,x[0]) for r,ms,pode,do in rotas if "POST" in ms and (pode or do) and r not in PUBLICAS for x in [api(nada,r,{"acao":"x"})] if x[0]!=403]; ve("sem permissão, sem acesso",not passa,passa)
    # Um membro não mexe no que é de outro, nem do dono
    mina=json.loads(api(g,"/api/minas",{"acao":"criar","palavras":"canario"})[1])["id"]; vig=json.loads(api(g,"/api/vigias",{"acao":"criar","tipo":"termo","valor":"canario"})[1])["id"]
    for a in ("apagar","parar","minerar"): ve("mina alheia: "+a,api(outro,"/api/minas",{"acao":a,"id":mina})[0]==404)
    ve("avisos alheios",api(outro,"/api/avisos",{"acao":"mina","id":mina,"quando":"logo"})[0]==404); api(outro,"/api/vigias",{"acao":"apagar","id":vig}); ve("alerta alheio não se apaga",sql(f"select count(*) from vigias where id='{vig}'")=="1"); sql(f"insert into recados (conta,titulo,corpo,url) select id,'RECADOPRIVADO','x','/' from contas where papel='dono'"); outro.goto(B+"/vigias"); ve("avisos dos outros não se veem","RECADOPRIVADO" not in outro.content()); outro.goto(B+"/minerador?m="+mina); ve("mina alheia não abre","canario" not in outro.inner_text("main"))
    for u in ("/ligacoes","/contas","/diagnostico","/marca","/passos"): outro.goto(B+u); ve("só o dono abre "+u,not re.search(r"Guardar chave|token|Últim[ao]s? 24|convite",outro.inner_text("main"),re.I) or "sem-acesso" in outro.url,outro.url)
    # Fuga de chaves: páginas, respostas, ficheiros enviados ao navegador
    priv=json.loads(subprocess.run(["node","-e","const c=require('crypto');const[k,v]=process.argv.slice(1);const d=c.createHmac('sha256',k).update('cofre').digest(),b=Buffer.from(v,'base64'),x=c.createDecipheriv('aes-256-gcm',d,b.subarray(0,12));x.setAAD(Buffer.from('avisos'));x.setAuthTag(b.subarray(-16));console.log(Buffer.concat([x.update(b.subarray(12,-16)),x.final()]).toString())",CAN["mestra"],sql("select valor from segredos where nome='avisos'")],capture_output=True,text=True).stdout)["privateKey"]
    PROIBIDO={**CAN,"avisos":priv,"senha do dono":sql("select senha from contas where papel='dono'")[:40]}; vistas=0; fugas=[]
    def olha(onde,t):
        global vistas; vistas+=1
        for k,v in PROIBIDO.items():
            if v and v in t: fugas.append((onde,k))
        if re.search(r"graph\.facebook\.com[^\"'\s]*access_token|BEGIN [A-Z ]*PRIVATE|postgres(ql)?://[^\s\"']+:[^\s\"']+@",t): fugas.append((onde,"forma de chave"))
    for q,quem in((g,"dono"),(outro,"membro")):
        q.on("response",lambda r,quem=quem: "text" in r.headers.get("content-type","")+"" and None)
        for u in ["/","/explorar","/explorar?rede=tudo&sem=1","/minerador","/minerador?m="+mina,"/top","/operacoes","/funil","/modelos","/guardados","/vigias","/relatorio","/extensao","/telemovel","/sites","/limpar","/ganchos","/calculadora","/passos","/contas","/ligacoes","/diagnostico","/marca","/seguranca","/anuncio/"+sql("select id from ads limit 1").replace(":","%3A")]:
            r=q.context.request.get(B+u); olha(quem+" "+u,r.text())
            r=q.context.request.get(B+u,headers={"RSC":"1"}); olha(quem+" RSC "+u,r.text())
    for d in ({"acao":"testar","fonte":"meta"},{"acao":"testar","fonte":"tiktok"},{"acao":"testar","fonte":"ia"}): olha("ligacoes "+d["fonte"],api(g,"/api/ligacoes",d)[1])
    for r,d in (("/api/pecas",{"ids":["meta:870000000000001"]}),("/api/perfil",{"t":"canario"}),("/api/vivo",{"q":"canario"})): olha(r,api(g,r,d)[1])
    for u in ("/api/exportar?rede=tudo","/api/extensao/pacote","/sw.js","/manifest.webmanifest"): olha(u,dono.request.get(B+u).body().decode("latin1"))
    for d,_,fs in os.walk(".next/static"):
        for x in fs: olha("pacote "+x,open(os.path.join(d,x),encoding="latin1").read())
    olha("registos do servidor",open("/tmp/srv.log",encoding="utf8",errors="ignore").read()); olha("base: recolhas",sql("select erros,parametros from recolhas")); olha("base: anúncios",sql("select links,media,biblioteca from ads"))
    n=len(fugas); olha("prova","x "+CAN["meta"]+" y"); ve("a prova apanha uma fuga quando a há",len(fugas)==n+1); fugas=fugas[:n]
    print("respostas vistas:",vistas); ve(f"nenhuma chave em {vistas} respostas e ficheiros",not fugas,fugas); ve("chaves cifradas na base",not any(v in sql("select valor,info from segredos") for v in CAN.values()))
    b.close()
print(ok,"certas",len(mau),"falhadas",mau)
