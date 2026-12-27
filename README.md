<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/marca/logo-escuro.png"><img src="docs/marca/logo-claro.png" width="310" alt="Farejo"></picture></p>

<p align="center"><b>Veja que anúncios estão a vender no Facebook, no Instagram e no TikTok, siga o funil até ao pagamento e modele a oferta.</b></p>

<p align="center">
<a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fjoaoviola%2FSpyAds&project-name=spyads&repository-name=spyads&env=CHAVE_MESTRA%2CCRON_SECRET&envDescription=CHAVE_MESTRA%3A+32+caracteres+ou+mais.+CRON_SECRET%3A+16+ou+mais.+Invente+as+duas+e+guarde-as.&products=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22neon%22%2C%22productSlug%22%3A%22neon%22%2C%22protocol%22%3A%22storage%22%7D%5D"><img src="https://vercel.com/button" alt="Publicar na Vercel" height="36"></a>
&nbsp;
<a href="https://deploy.workers.cloudflare.com/?url=https%3A%2F%2Fgithub.com%2Fjoaoviola%2FSpyAds"><img src="https://deploy.workers.cloudflare.com/button" alt="Publicar na Cloudflare" height="36"></a>
</p>

![Explorar anúncios](docs/ecras/explorar.webp)

## O que faz

| | |
|---|---|
| **Explorar** | Cada rede só com o que é dela: Facebook, Instagram, TikTok, Threads, Audience Network e Marketplace. Um toque junta os que correm em várias. |
| **Vencedores** | Marcados com fogo, pelo tempo no ar, versões e tamanho da campanha. É uma estimativa: nenhuma rede publica vendas. |
| **Pesquisa** | Por palavra, página (`@nome` ou endereço), site, link do concorrente, imagem ou pixel. |
| **Pagamento no fim do funil** | Hotmart, Kiwify, Stripe, Dodo Payments, Paddle, lojas de drop e construtores de quiz, mesmo quando o anúncio leva a um `lovable.app`. |
| **Detector de cloaker** | Abre a oferta como quem verifica e como um cliente, e mostra as duas páginas lado a lado. |
| **Mesma oferta, mesmo vendedor** | Junta pelo link e pelo pixel as páginas que são da mesma pessoa. |
| **A estratégia** | Rede, formato, público, idades, abertura, destino e pagamento, explicados, e o que fazer para montar a sua. |
| **Modelar a oferta inteira** | Do guião do anúncio às páginas de venda, no editor de arrastar e largar. |
| **A sua marca** | Doze paletas e o logótipo, num clique, em todo o sistema. |
| **Telemóvel** | Instala-se como aplicação. No Android, partilhe um anúncio do Facebook para aqui e a pesquisa faz-se sozinha. |
| **Extensão** | Para Chrome, Edge e Brave, já com a sua marca. Os textos e as imagens para a loja do Chrome estão prontos. |

## Ecrãs

| | |
|---|---|
| ![Painel](docs/ecras/painel.webp) | ![Anúncio](docs/ecras/anuncio.webp) |
| ![Detector de cloaker](docs/ecras/cloaker.webp) | ![A estratégia](docs/ecras/estrategia.webp) |
| ![Mesmo vendedor, pelo pixel](docs/ecras/pixel.webp) | ![Mesma oferta](docs/ecras/mesma-oferta.webp) |
| ![Editor](docs/ecras/editor.webp) | ![Filtros](docs/ecras/filtros.webp) |
| ![Paletas](docs/ecras/marca.webp) | ![Modo escuro](docs/ecras/escuro.webp) |

<p align="center"><img src="docs/ecras/tel-explorar.webp" width="23%" alt="Explorar no telemóvel"> <img src="docs/ecras/tel-anuncio.webp" width="23%" alt="Anúncio no telemóvel"> <img src="docs/ecras/tel-cloaker.webp" width="23%" alt="Detector no telemóvel"> <img src="docs/ecras/tel-menu.webp" width="23%" alt="Menu no telemóvel"></p>

As marcas, os números e os anúncios dos ecrãs são inventados.

## Publicar

Os botões só funcionam com o repositório público. Se for privado, importe-o por dentro da Vercel ou da Cloudflare.

### Vercel

1. Carregue no botão, ou importe o repositório em [vercel.com/new](https://vercel.com/new).
2. Escreva `CHAVE_MESTRA` (32 caracteres ou mais) e `CRON_SECRET` (16 ou mais). Invente as duas e guarde a primeira: é a que abre o sistema.
3. Junte a base **Neon**, no plano grátis. Se a juntar só depois, publique outra vez.
4. Abra o site e crie a sua conta com a `CHAVE_MESTRA`.

Daí em diante, cada mudança enviada para o ramo `main` publica-se sozinha.

### Cloudflare

O sistema traz um navegador próprio para copiar páginas e trata imagens. Isso não cabe num Worker simples: corre em **Cloudflare Containers**, que pede o plano **Workers Paid** (5 dólares por mês, mais o que gastar acima do incluído).

1. Crie a base grátis em [neon.com](https://neon.com/) e copie o endereço dela.
2. Carregue no botão e preencha `DATABASE_URL`, `CHAVE_MESTRA` e `CRON_SECRET`.
3. No computador, com Docker aberto, também serve `npm run publicar:cloudflare`. Junte antes as três chaves com `npx wrangler secret put NOME`.

O contentor adormece ao fim de 15 minutos sem visitas. A primeira visita depois disso demora mais uns segundos.

### No seu computador

```bash
npm ci
npm run local
```

Abre em http://localhost:3000, sem chaves nem base de dados. Guarda tudo na pasta `.dados`.

## Depois de publicar

Dentro do sistema, em **Conta › Próximos passos**, está tudo por ordem, com as ligações certas:

1. Escolher a paleta e o logótipo.
2. Pôr no telemóvel.
3. Ligar a fonte mundial, a [SearchApi](https://www.searchapi.io/). É a que traz Angola, Brasil e Moçambique.
4. Instalar a extensão e confirmar a conta.
5. Criar a [aplicação da Meta](https://developers.facebook.com/apps), depois de [confirmar a identidade](https://www.facebook.com/ID).
6. Pedir o [acesso do TikTok](https://developers.tiktok.com/products/commercial-content-api).
7. Enviar a extensão para a [loja do Chrome](https://chrome.google.com/webstore/devconsole).

## Segurança

- As chaves ficam cifradas na base de dados e nunca voltam ao ecrã.
- O Guardião vê cada pedido antes das páginas: trava robôs, bloqueia quem ataca e fecha sessões copiadas para outro aparelho.
- As páginas de fora abrem-se num navegador preso, sem acesso à rede interna.
- A extensão nunca pede nem vê a palavra-passe do Facebook.

Nunca envie um ficheiro `.env` para o GitHub. O `.gitignore` já o impede.

## O que as redes não publicam

- **Vendas, gastos, interesses e horários:** nenhuma rede os mostra. O sistema diz isso em vez de inventar.
- **Posicionamento exato (Reels, Stories, feed):** lê-se pela forma da peça, e diz-se que é uma leitura.
- **Público e idades:** só para anúncios vistos na Europa e no Reino Unido.
- **Marketplace:** só aparecem os anúncios que a extensão vir quando você o abre.
- **TikTok:** a porta oficial publica anúncios da Europa, do Reino Unido e da Suíça. Angola e o Brasil não estão incluídos.
- Uma página copiada vem sem programas: contadores e quizzes ficam parados.

## Por dentro

Next.js 16, React 19, Material UI, Tailwind, PostgreSQL. Testes: `npm run teste`, `testes/tudo.py` e `testes/extensao.py`.

Os anúncios são dos seus autores. Estude a estrutura; não copie textos, imagens nem marcas.
