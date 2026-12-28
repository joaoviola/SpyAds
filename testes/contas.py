# Contas: tudo o que o dono faz, e tudo o que um membro não pode fazer. Corre depois de inst.py. python3 testes/contas.py sessao.json
import json, sys
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; ok=0; mau=[]; UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36"
J="async([r,d])=>{const x=await fetch('/api/'+r,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)});let j={};try{j=await x.json()}catch{}return [x.status,j]}"
def ve(n,c,x=""):
    global ok
    if c: ok+=1
    else: mau.append(n); print("FALHOU",n,str(x)[:400])
def pede(w,r,x):
    # Uma sessão fechada leva a página para Entrar: espera-se por ela e pergunta-se outra vez.
    for i in range(3):
        try: return w.evaluate(J,[r,x])
        except Exception as e:
            if i==2: raise
            w.wait_for_timeout(700)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"]); D=b.new_context(storage_state=sys.argv[1],user_agent=UA,viewport={"width":1300,"height":900}); g=D.new_page(); g.set_default_timeout(15000); g.goto(B+"/contas")
    # Abrir pela janela, com duas funções e um limite
    g.click("button:has-text('Abrir conta')"); d=g.locator("[role=dialog]"); d.locator("[name=nome]").fill("Beto Limites"); d.locator("[name=email]").fill("beto@exemplo.com"); d.locator("button:has-text('Tirar tudo')").click(); d.locator("label:has-text('Pesquisar nas redes')").click(); d.locator("label:has-text('Funil e cloaker')").click(); d.locator("[name=l_funis]").fill("1"); d.locator("[name=l_descargas]").fill("0"); g.screenshot(path="/tmp/c-form.png"); d.locator("button:has-text('Abrir conta e criar')").click(); lig=d.locator("code").inner_text(); ve("a ligação aparece uma vez","/convite/" in lig,lig); d.locator("button:has-text('Já copiei')").click(); g.wait_for_selector("text=beto@exemplo.com"); t=g.inner_text("main"); ve("lista mostra funções","Pesquisar nas redes, Funil e cloaker" in t,t[:600])
    M=b.new_context(user_agent=UA,viewport={"width":1300,"height":900}); m=M.new_page(); m.set_default_timeout(15000); m.goto(lig); m.fill("[name=senha]","a frase do beto 1"); m.fill("[name=outra]","a frase do beto 1"); m.click("form button"); m.wait_for_url(B+"/"); eu=lambda r,x: pede(m,r,x); do=lambda r,x: g.evaluate(J,[r,x])
    menu=m.inner_text("aside"); ve("menu só com o que pode","Funil e cloaker" in menu and "As minhas páginas" not in menu and "Alertas" not in menu and "Relatório" not in menu and "Extensão" not in menu,menu)
    for u in ["/modelos","/vigias","/relatorio","/operacoes","/extensao","/modelar"]: m.goto(B+u); m.wait_for_timeout(700); ve("página fechada "+u,"/sem-acesso" in m.url,m.url)
    for u in ["/contas","/ligacoes","/diagnostico","/guardiao"]: r=M.request.get(B+u); ve("só do dono "+u,r.status==404 or "Não encontrei" in r.text(),r.status)
    for r,x in [("vigias",{"acao":"ver"}),("modelos",{"acao":"apagar","id":"x"}),("partilhar",{"acao":"criar","ad":"meta:1"}),("modelar",{"id":"meta:1"})]: s,j=eu(r,x); ve("servidor recusa "+r,s==403 and "não tem esta função" in j.get("erro",""),(s,j))
    ve("nem baixar",M.request.get(B+"/api/exportar").status==403 and M.request.get(B+"/api/media?id=meta:1&baixar=1").status==403); ve("nem a extensão",M.request.get(B+"/api/extensao/pacote").status==403)
    for a in ["criar","editar","convite","recuperar","apagar"]: s,j=eu("contas",{"acao":a,"nome":"Mau Mau","email":"m@m.co","permissoes":["baixar"]}); ve("membro não mexe em contas: "+a,s==403,(s,j))
    m.goto(B+"/explorar"); m.wait_for_timeout(500); ve("botões que não pode não aparecem",m.locator("[data-pode=baixar]:visible,[data-pode=modelar]:visible").count()==0)
    s,j=eu("percurso",{"url":"https://brilholiso-exemplo.com/oferta"}); ve("primeiro funil passa",s==200,(s,j)); s,j=eu("percurso",{"url":"https://brilholiso-exemplo.com/oferta"}); ve("segundo bate no limite",s==429 and "limite de hoje" in j["erro"],(s,j))
    # Editar: mais funções, sem limite, e o efeito é imediato
    g.goto(B+"/contas"); c=g.locator("li:has-text('beto@exemplo.com') >> nth=0"); ve("uso à vista","funis seguidos 1 de 1" in c.inner_text(),c.inner_text()); c.locator("button:has-text('Editar')").click(); d=g.locator("[role=dialog]"); ve("traz o que estava",d.locator("[name=l_funis]").input_value()=="1"); d.locator("button:has-text('Dar tudo')").click(); d.locator("[name=l_funis]").fill(""); d.locator("button:text-is('Guardar')").click(); g.wait_for_selector("text=fazer tudo"); s,j=eu("percurso",{"url":"https://brilholiso-exemplo.com/oferta"}); ve("limite tirado",s==200,(s,j)); s,j=eu("vigias",{"acao":"ver"}); ve("função dada",s==200,(s,j)); r=M.request.get(B+"/api/exportar"); ve("limite zero fecha",r.status==429,r.status)
    ident=g.evaluate("()=>0"); ids=json.loads(json.dumps(do("contas",{"acao":"criar","nome":"Outra Conta","email":"beto@exemplo.com"}))); ve("e-mail repetido recusado",ids[0]==409,ids)
    # Recuperar a palavra-passe
    c=g.locator("li:has-text('beto@exemplo.com') >> nth=0"); c.locator("button:has-text('Recuperar palavra-passe')").click(); d=g.locator("[role=dialog]"); d.locator("button:has-text('Criar ligação')").click(); l2=d.locator("code").inner_text(); g.keyboard.press("Escape"); ve("a antiga ainda serve até trocar",M.request.get(B+"/explorar").status==200)
    N=b.new_context(user_agent=UA); n=N.new_page(); n.set_default_timeout(15000); n.goto(l2); n.fill("[name=senha]","outra frase do beto"); n.fill("[name=outra]","outra frase do beto"); n.click("form button"); n.wait_for_url(B+"/"); s,j=eu("vigias",{"acao":"ver"}); ve("trocar fecha as outras sessões",s==401,(s,j))
    # Desativar, voltar, eliminar, recuperar, apagar
    nn=lambda: pede(n,"vigias",{"acao":"ver"})[0]
    def carrega(t,conf=True):
        g.goto(B+"/contas"); g.locator("li:has-text('beto@exemplo.com') >> nth=0").first.locator(f"button:text-is('{t}')").click()
        if conf: g.click("[role=dialog] button:has-text('Sim, continuar')")
        g.wait_for_timeout(900)
    carrega("Desativar"); ve("desativada sai logo",nn()==401); n.goto(B+"/entrar"); n.fill("[name=email]","beto@exemplo.com"); n.fill("[name=senha]","outra frase do beto"); n.click("form button"); n.wait_for_selector("[role=alert]:has-text('suspensa')"); carrega("Voltar a ativar",False); n.click("form button"); n.wait_for_url(B+"/"); ve("volta a entrar",nn()==200)
    carrega("Eliminar"); ve("eliminada sai logo",nn()==401); g.goto(B+"/contas"); ve("fica nas eliminadas","Eliminadas" in g.inner_text("main") and "Apaga-se de vez a" in g.inner_text("main")); s,j=do("contas",{"acao":"criar","nome":"Beto Outra","email":"beto@exemplo.com"}); ve("avisa que está eliminada",s==409 and "eliminada" in j["erro"],(s,j)); n.goto(B+"/entrar"); n.fill("[name=email]","beto@exemplo.com"); n.fill("[name=senha]","outra frase do beto"); n.click("form button"); n.wait_for_selector("[role=alert]:has-text('suspensa')")
    carrega("Recuperar",False); n.click("form button"); n.wait_for_url(B+"/"); ve("recuperada entra com o que tinha",nn()==200)
    carrega("Eliminar"); carrega("Apagar de vez"); g.goto(B+"/contas"); ve("apagada de vez",g.locator("li:has-text('beto@exemplo.com') button").count()==0); t=g.inner_text("main"); ve("fica escrito quem fez o quê",all(x in t for x in ["Abriu a conta","Mudou a conta","Suspendeu a conta","Eliminou a conta","Recuperou a conta","Apagou a conta de vez"]),t[-1500:])
    g.screenshot(path="/tmp/c-lista.png"); b.close()
print(ok,"certas",len(mau),"falhadas",mau)
