/** O que uma conta pode fazer. O dono pode tudo; aos membros, só o que estiver escrito na conta deles. */
export const PERMISSOES = {
  pesquisar: ["Pesquisar nas redes", "Ir buscar anúncios novos ao Facebook, Instagram e TikTok"],
  funil: ["Funil e cloaker", "Seguir a ligação de um anúncio até ao pagamento"],
  modelar: ["Modelar páginas", "Trazer páginas para o editor e guardá-las"],
  baixar: ["Baixar", "Descarregar vídeos, imagens e tabelas"],
  alertas: ["Alertas", "Seguir palavras, sites e páginas"],
  relatorio: ["Relatório e mesma oferta", "Ver os números da biblioteca"],
  partilhar: ["Partilhar", "Criar ligações públicas para um anúncio"],
  extensao: ["Extensão do navegador", "Ligar o Chrome à conta"],
} as const
export type Permissao = keyof typeof PERMISSOES
export const TODAS = Object.keys(PERMISSOES) as Permissao[]
/** Limites por dia. Vazio: sem limite próprio. Zero: nenhuma. */
export const LIMITES = { pesquisas: ["Pesquisas nas redes", "Cada vez que se vai às redes buscar anúncios"], pagas: ["Pesquisas pagas", "As que gastam o plano da fonte mundial"], funis: ["Funis seguidos", "Cada link seguido até ao fim"], paginas: ["Páginas modeladas", "Cada página trazida para o editor"], descargas: ["Descargas", "Vídeos, imagens e tabelas"] } as const
export type Limite = keyof typeof LIMITES
export type Limites = Partial<Record<Limite, number>>
export const pode = (c: { papel: string; permissoes?: readonly string[] }, p: Permissao) => c.papel === "dono" || !!c.permissoes?.includes(p)
