import type { Marca } from "./marca"
/** Os textos que a loja do Chrome pede, pela ordem em que aparecem no painel dela. */
export const textosDaLoja = (m: Marca, casa: string): [string, string, string][] => [
  ["Descrição", "Separador Store listing", `${m.nome} ajuda quem estuda publicidade a perceber que anúncios estão mesmo a resultar.

Na Biblioteca de Anúncios da Meta e na do TikTok, que são públicas, a extensão mostra em cada anúncio há quantos dias corre, quantas versões tem e um sinal de vencedor ou promissor. Com um toque guarda o anúncio na sua conta, descarrega o ficheiro ou abre a página da oferta no editor.

O que faz:
• Marca os anúncios que correm há mais tempo e têm mais versões
• Guarda anúncios na sua conta ${m.nome}
• Mostra só os anúncios no seu próprio feed do Facebook, quando você o pede
• Aponta os anúncios que lhe aparecem no Marketplace
• Leva para o editor a página que você tiver aberta

Precisa de uma conta ${m.nome}. Sem conta não faz nada.

O sinal de vencedor é uma estimativa feita com dados públicos. Nenhuma rede publica vendas. Esta extensão não pertence à Meta nem ao TikTok.`],
  ["Single purpose", "Separador Privacy", `Help advertisers study publicly visible ads: it annotates ads the user is viewing in the Meta Ad Library, the TikTok ad library and on Facebook, and saves the ones the user chooses to their own ${m.nome} account.`],
  ["Justificação: storage", "Separador Privacy", "Stores the account connection code and the user's settings (country, options) on this device."],
  ["Justificação: downloads", "Separador Privacy", "Saves the image or video of an ad when the user clicks the download button on that ad."],
  ["Justificação: activeTab", "Separador Privacy", "Reads the page the user has open only when they click \"Trazer para o editor\" in the popup."],
  ["Justificação: scripting", "Separador Privacy", "Used together with activeTab to run the bundled page reader (captura.js) on the open tab after that click. No remote code is executed."],
  ["Justificação: tabs (opcional)", "Separador Privacy", "Optional, asked for only when the user turns on \"Seguir ligações\". It lets the extension list the redirects of an ad link the user chose to follow."],
  ["Justificação: host permissions", "Separador Privacy", `fbcdn.net, tiktokcdn and ibyteimg are the servers where ad images and videos live; they are read to create the thumbnail or the download the user asked for. ${casa} is the user's own ${m.nome} account, where ads are saved. The content scripts run on facebook.com, library.tiktok.com and the TikTok Creative Center because that is where the ads are shown.`],
  ["Remote code", "Separador Privacy", "No, I am not using remote code."],
  ["Dados recolhidos", "Separador Privacy", "Marque Authentication information (o código que liga a extensão à conta) e Website content (o texto, a imagem e a ligação dos anúncios guardados). Não marque mais nada. Marque as três declarações de que os dados não se vendem nem se usam para outra coisa."],
  ["Privacy policy", "Separador Privacy", `${casa}/privacidade`],
  ["Instruções para quem aprova", "Separador Test instructions", `1. Open ${casa}/entrar and sign in with the test account below.\n2. Install the extension. It opens a page on the same site: confirm the number and click "ligar".\n3. Open https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=PT&q=sofa and see the labels on each ad.\nTest account: (create one in Contas, only for the reviewers, and write it here)`],
]
