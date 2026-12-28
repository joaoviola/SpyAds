/** Palavras com que cada nicho costuma anunciar, por língua. Servem de ponto de partida: a pessoa pode mudá-las. */
export const NICHOS: { id: string; nome: string; pt: string[]; es: string[]; en: string[] }[] = [
  { id: "emagrecer", nome: "Emagrecimento e fitness", pt: ["emagrecer", "queima gordura", "treino em casa", "receita fit"], es: ["bajar de peso", "quemar grasa", "rutina en casa"], en: ["weight loss", "belly fat", "home workout"] },
  { id: "beleza", nome: "Beleza e cabelo", pt: ["escova alisadora", "sérum facial", "cabelo", "maquiagem"], es: ["cepillo alisador", "suero facial", "cabello"], en: ["hair brush", "face serum", "skincare"] },
  { id: "renda", nome: "Renda extra", pt: ["renda extra", "ganhar dinheiro online", "trabalhar em casa", "afiliado"], es: ["ingresos extra", "ganar dinero online", "trabajar desde casa"], en: ["side hustle", "make money online", "work from home"] },
  { id: "cursos", nome: "Cursos e ebooks", pt: ["curso online", "ebook", "aula grátis", "método"], es: ["curso online", "ebook", "clase gratis"], en: ["online course", "ebook", "free training"] },
  { id: "relacao", nome: "Relacionamentos", pt: ["reconquistar", "relacionamento", "casamento"], es: ["recuperar a tu ex", "relación de pareja"], en: ["relationship", "get your ex back"] },
  { id: "casa", nome: "Casa e cozinha", pt: ["cozinha", "organizador", "limpeza", "airfryer"], es: ["cocina", "organizador", "limpieza"], en: ["kitchen gadget", "organizer", "cleaning"] },
  { id: "pets", nome: "Animais", pt: ["cachorro", "gato", "ração"], es: ["perro", "gato", "mascota"], en: ["dog", "cat", "pet"] },
  { id: "moda", nome: "Moda e calçado", pt: ["tênis", "vestido", "moda feminina"], es: ["zapatillas", "vestido", "moda mujer"], en: ["sneakers", "dress", "fashion"] },
  { id: "apps", nome: "Aplicativos e SaaS", pt: ["baixe o aplicativo", "sistema de gestão", "teste grátis"], es: ["descarga la app", "software", "prueba gratis"], en: ["download the app", "software", "free trial", "ai tool"] },
  { id: "criancas", nome: "Bebés e crianças", pt: ["bebê", "atividades infantis", "brinquedo"], es: ["bebé", "actividades para niños", "juguete"], en: ["baby", "kids activities", "toy"] },
  { id: "fe", nome: "Fé e espiritualidade", pt: ["bíblia", "oração", "devocional"], es: ["biblia", "oración", "devocional"], en: ["bible", "prayer", "devotional"] },
  { id: "entrega", nome: "Pagamento na entrega", pt: ["pagamento na entrega", "pague ao receber", "frete grátis"], es: ["pago contra entrega", "pago contra reembolso", "envío gratis"], en: ["cash on delivery", "free shipping"] },
]
const PT = ["AO", "BR", "MZ", "PT", "CV", "GW", "ST", "TL"], ES = ["ES", "MX", "AR", "CL", "CO", "PE", "UY", "PY", "BO", "EC", "VE", "CR", "PA", "DO", "GT"]
export const palavrasDe = (id: string, pais: string) => { const n = NICHOS.find((x) => x.id === id); if (!n) return []; return pais ? n[PT.includes(pais) ? "pt" : ES.includes(pais) ? "es" : "en"] : [...n.pt, ...n.es.slice(0, 1), ...n.en.slice(0, 2)] }
