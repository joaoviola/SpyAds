# Pesquisa exata, por página, por link, casas de venda, avisos e recolha. python3 testes/busca.py sessao.json  (depois de semear)
import sys,json,subprocess,re
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; ok=0; mau=[]; UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36"
sql=lambda s: subprocess.run(["psql","-h","127.0.0.1","-p","5544","-U","pgt","postgres","-Atc",s],capture_output=True,text=True).stdout.strip()
def ve(n,c,x=""):
    global ok
    if c: ok+=1
    else: mau.append(n); print("FALHOU",n,str(x)[:500])
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); c=b.new_context(storage_state=sys.argv[1],user_agent=UA,viewport={"width":1300,"height":900},permissions=["notifications"]); g=c.new_page(); g.set_default_timeout(25000); err=[]; g.on("pageerror",lambda e:err.append(g.url+" "+str(e)[:200]))
    J="async([r,d])=>{const x=await fetch('/api/'+r,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});return [x.status,await x.json()]}"; api=lambda r,d: g.evaluate(J,[r,d]); m=lambda: g.inner_text("main")
    # Como no site verdadeiro: só as fontes oficiais, sem a paga.
    g.goto(B+"/calculadora"); s0,_=api("ligacoes",{"acao":"guardar","fonte":"meta","a":"1","b":"s","c":"tok"}); sql("delete from segredos where nome='mundial'"); sql("delete from pesquisas"); ve("fonte oficial ligada",s0==200,_)
    g.goto(B+"/explorar"); g.wait_for_timeout(6000); t=g.locator("nav[aria-label='Redes de anúncios'] [aria-selected=true]").inner_text(); ve("abre em Facebook e Instagram",t.startswith("Facebook e Instagram"),t); ve("abre em Angola",g.locator("button[aria-label='País ou região']").inner_text()=="Angola",g.locator("button[aria-label='País ou região']").inner_text())
    ve("nenhuma plataforma escolhida",g.locator("[aria-label='Mercado das plataformas'] [aria-pressed=true]").inner_text()=="Todas"); g.click("[aria-label='Mercado das plataformas'] >> text=Gringas"); g.click("[aria-label='Mercado das plataformas'] >> text=Todas"); ve("Todas fica Todas",g.locator("[aria-label='Mercado das plataformas'] [aria-pressed=true]").inner_text()=="Todas" and g.locator("text=/Ver as \\d+/").count()==1)
    # frase exata, com um filtro velho posto
    def pesquisa(q): g.fill("input[aria-label='Pesquisar anúncios']",q); g.keyboard.press("Enter"); g.wait_for_timeout(5500)
    pesquisa("roupeiro branco"); u=g.url; ve("pesquisa limpa os filtros velhos","pais=" not in u,u)
    g.goto(B+"/explorar?rede=tudo&q=roupeiro%20branco&sem=1"); g.wait_for_selector("article"); t=m(); n=g.locator("article").count(); ve("só a frase exata",n==2 and "faltava" in t,(n,t[:900])); ve("encontra em textos escondidos","Móveis" in t,t[:900]); ve("diz que é exata",g.locator("nav[aria-label=Correspondência] [aria-current=true]").inner_text()=="Frase exata")
    g.click("nav[aria-label=Correspondência] >> text=Todas as palavras"); g.wait_for_timeout(1500); ve("todas as palavras alarga",g.locator("article").count()>=2,g.locator("article").count())
    g.goto(B+"/explorar?rede=tudo&q=grande%20roupeiro&sem=1"); g.wait_for_timeout(800); t=m(); ve("sem exata passa a todas","Não há nenhum com a frase exata" in t or g.locator("article").count()==0,t[:600])
    for q,x in [("ROUPEIRO  BRÂNCO",2),("oupeiro branc",None)]:
        g.goto(B+"/explorar?rede=tudo&sem=1&q="+q); g.wait_for_timeout(800); n=g.locator("article").count(); modo=g.locator("nav[aria-label=Correspondência] [aria-current=true]").inner_text(); ve("escrita solta: "+q,(n==x and modo=="Frase exata") if x else modo!="Frase exata",(n,modo))
    # página pelo link
    pesquisa("https://www.facebook.com/lojadoviola?locale=pt_PT"); g.wait_for_url("**anunciante=meta*",timeout=40000); g.wait_for_timeout(1500); t=m(); ve("página pelo link do Facebook","Loja do Viola" in t and "Seguir todos os dias" in t,t[:600]); ve("todas as páginas de resultados",sql("select count(*) from ads where anunciante_id='555000111'")=="90",sql("select count(*) from ads where anunciante_id='555000111'")); ve("conta certa","Anúncios no ar\n90" in t,t[:700])
    pesquisa("https://www.instagram.com/lojadoviola/"); g.wait_for_url("**anunciante=meta*",timeout=40000); ve("página pelo link do Instagram",True)
    pesquisa("https://www.facebook.com/ads/library/?view_all_page_id=555000111"); g.wait_for_url("**anunciante=meta*",timeout=40000); ve("página pelo link da biblioteca",True); s,j=api("vigias",{"acao":"criar","tipo":"anunciante","valor":"https://facebook.com/lojadoviola"}); ve("seguir uma página pelo link",s==200 and sql("select valor||nome from vigias where valor='555000111'")=="555000111Loja do Viola",(s,j))
    # casa de venda
    s,j=api("vivo",{"plataforma":"perfectpay","rede":"tudo"}); ve("PerfectPay encontra",s==200 and "perfectpay" in sql("select array_to_string(cobra,',') from ads where id like 'meta:8720%' limit 1"),(s,j)); g.goto(B+"/explorar?plataforma=perfectpay&rede=tudo&sem=1"); g.wait_for_selector("article"); ve("PerfectPay mostra",g.locator("article").count()>=1)
    s,j=api("vivo",{"rede":"meta","pais":"AO"}); ve("Angola sem palavra",s==200 and j["trazidos"]>=1,(s,j)); ve("escolhas do anunciante",sql("select detalhes->>'faixas' from ads where id like 'meta:8730%' limit 1")=="18 a 65+")
    # sem imagem
    a=int(sql("select count(*) from ads where ativo and thumb is null and jsonb_array_length(media)=0")); g.goto(B+"/explorar?rede=tudo"); g.wait_for_selector("article"); ve("esconde os sem imagem e diz quantos",a>0 and "ainda sem imagem nem vídeo" in m() and "A trazer a imagem" not in m(),a)
    # avisos
    sql("update ads set inicio=current_date-120 where id like 'meta:87000000000000%'"); s,j=api("minas",{"acao":"criar","palavras":"peça","rede":"facebook","tela":""}); mina=j["id"]; ve("cria mina",s==200,j); sql("update ads set thumb='\\x00' where anunciante_id='555000111'")
    s,j=api("avisos",{"acao":"mina","id":mina,"quando":"logo","nivel":5}); r=sql("select titulo||' # '||corpo||' # '||url from recados order by id desc limit 1"); ve("avisa logo o que já há",s==200 and "oferta" in r and "/minerador?m=" in r or "/anuncio/" in r,(s,j,r)); n=sql("select count(*) from recados"); api("avisos",{"acao":"mina","id":mina,"quando":"logo","nivel":5}); ve("não repete a mesma oferta",sql("select count(*) from recados")==n)
    ve("mina de outro não se muda",api("avisos",{"acao":"mina","id":"nao-existe","quando":"logo"})[0]==404); ve("endereço inventado recusado",api("avisos",{"acao":"ligar","endereco":"https://mau.com/x","p256dh":"a"*20,"auth":"b"*20})[0]==400); ve("teste sem aparelho explica",api("avisos",{"acao":"testar"})[0]==400); s,j=api("avisos",{"acao":"chave"}); ve("chave de avisos",s==200 and len(j["chave"])>80 and "privateKey" not in json.dumps(j)); ve("chave privada cifrada","privateKey" not in sql("select valor from segredos where nome='avisos'"))
    s,j=api("avisos",{"acao":"ligar","endereco":"https://fcm.googleapis.com/fcm/send/abc","p256dh":"B"*86,"auth":"b"*22}); ve("liga um aparelho",s==200 and sql("select count(*) from empurra")=="1",j); api("avisos",{"acao":"desligar","endereco":"https://fcm.googleapis.com/fcm/send/abc"}); ve("desliga",sql("select count(*) from empurra")=="0")
    # o aviso aparece com a página fechada e abre a oferta
    g.goto(B+"/vigias"); ve("últimos avisos no site","Últimos avisos" in m() and "oferta" in m(),m()[:500]); g.evaluate("navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(()=>1)"); d=c.new_cdp_session(g); reg=[]; d.on("ServiceWorker.workerRegistrationUpdated",lambda e:reg.extend(e["registrations"])); d.send("ServiceWorker.enable"); g.wait_for_timeout(800); d.send("ServiceWorker.deliverPushMessage",{"origin":B,"registrationId":reg[0]["registrationId"],"data":json.dumps({"titulo":"Cursos: 3 ofertas novas","corpo":"Teste","url":"/minerador","tag":"m"})}); g.wait_for_timeout(1000); nt=g.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(l=>l.map(n=>[n.title,n.body,n.data.url]))"); ve("o aviso chega ao aparelho",nt==[["Cursos: 3 ofertas novas","Teste","/minerador"]],nt)
    # formulário da mina
    g.goto(B+"/minerador"); g.select_option("[name=quando]","dia"); ve("escolhe a hora",g.locator("[name=hora]").count()==1 and g.locator("[name=nivel]").count()==1); g.select_option("[name=quando]","horas"); ve("escolhe o intervalo",g.locator("[name=horas]").count()==1); g.goto(B+"/minerador?m="+mina); ve("avisos na página da mina",g.locator("text=Avisos desta mina").count()==1 and g.locator("[name=quando]").input_value()=="logo"); g.goto(B+"/minerador"); ve("resumo na lista","Avisa logo que encontrar, de “vencedor” para cima" in m())
    # leva por hora
    sql("delete from tentativas where chave='pulso'"); import urllib.request; urllib.request.urlopen(B+"/api/pulso").read(); 
    for _ in range(60):
        g.wait_for_timeout(2000)
        if sql("select valor->>'s' from definicoes where nome='cpu'"): break
    ve("leva completa",sql("select valor->>'s' from definicoes where nome='cpu'")!="",sql("select nome,valor from definicoes")); ve("rodas da Meta avançam",int(sql("select valor from definicoes where nome='roda_meta'") or 0)>=5); g.goto(B+"/diagnostico"); ve("diagnóstico da hora","Última hora" in m() and "240 minutos" in m()); ve("sem erros",not err,err)
    for n,u in [("exp","/explorar?rede=tudo"),("pag","/explorar?anunciante=meta:555000111&estado=todos"),("ale","/vigias"),("min","/minerador?m="+mina),("q","/explorar?rede=tudo&q=roupeiro%20branco&sem=1")]: g.goto(B+u); g.wait_for_timeout(1500); g.screenshot(path=f"/tmp/b-{n}.png")
    b.close()
print(ok,"certas",len(mau),"falhadas",mau)
