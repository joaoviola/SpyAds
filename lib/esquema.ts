import { PLATAFORMAS } from "./classificar"
import { NICHOS } from "./nichos"
import { algumaFrase } from "./texto"
import { GUARDIAO_SQL } from "./guardiao/esquema"
export const VERSAO = "23"
/** Pode correr-se quantas vezes for preciso. */
// Texto fixo, tirado das listas do próprio sistema.
const par = (l: [string, string][]) => `array[${l.map(([a, b]) => `['${a}', '${b}']`).join(", ")}]::text[]`
const CASAS_SQL = par(PLATAFORMAS.flatMap((p) => p.dominios.map((d) => [p.id, d] as [string, string]))), NICHOS_SQL = par(NICHOS.map((n) => [n.id, algumaFrase([...n.pt, ...n.es, ...n.en])]))
export const SQL = `
create table if not exists definicoes (nome text primary key, valor jsonb not null);
create table if not exists segredos (nome text primary key, valor text not null, info jsonb not null default '{}', em timestamptz not null default now());
create table if not exists contas (id text primary key, nome text not null, email text not null unique, senha text not null default '', totp text, papel text not null default 'membro' check (papel in ('dono','membro')), ativa boolean not null default true, em timestamptz not null default now(), visto timestamptz);
create unique index if not exists contas_um_dono on contas (papel) where papel = 'dono';
alter table contas add column if not exists permissoes text[] not null default '{pesquisar,funil,modelar,baixar,alertas,relatorio,partilhar,extensao}';
alter table contas add column if not exists limites jsonb not null default '{}';
alter table contas add column if not exists eliminada timestamptz;
-- Quem fez o quê às contas. Não guarda palavras-passe nem ligações de convite.
create table if not exists atividade (id bigint generated always as identity primary key, em timestamptz not null default now(), autor text not null, conta text not null, acao text not null, detalhe text not null default '');
create table if not exists convites (chave text primary key, conta text not null references contas(id) on delete cascade, expira timestamptz not null);
create table if not exists sessoes (chave text primary key, conta text not null references contas(id) on delete cascade, onde jsonb not null default '{}', em timestamptz not null default now(), expira timestamptz not null);
create table if not exists tentativas (chave text primary key, n int not null default 0, ate timestamptz not null);
create table if not exists aparelhos (id text primary key, conta text not null references contas(id) on delete cascade, chave text not null unique, nome text not null, em timestamptz not null default now(), usado timestamptz);
create table if not exists pedidos (id text primary key, segredo text not null, codigo text not null, nome text not null, conta text references contas(id) on delete cascade, expira timestamptz not null);
create table if not exists ads (
  id text primary key, rede text not null check (rede in ('meta','tiktok')), anunciante_id text not null default '', anunciante text not null default '', perfil text not null default '',
  texto text not null default '', titulo text not null default '', cta text not null default '', link text not null default '', dominio text not null default '',
  plataformas text[] not null default '{}', paises text[] not null default '{}', inicio date, fim date, ativo boolean not null default true,
  alcance int, versoes int not null default 1, posicao int, formato text not null default '', media jsonb not null default '[]', links jsonb not null default '[]',
  biblioteca text not null default '', categoria text not null default 'outro', colecao text not null default '', origem text not null default '',
  thumb bytea, hash bigint, tentou boolean not null default false, criado timestamptz not null default now(), visto timestamptz not null default now());
alter table ads add column if not exists idioma text not null default '';
alter table ads add column if not exists oferta text not null default '';
alter table ads add column if not exists afiliado boolean not null default false;
alter table ads add column if not exists detalhes jsonb not null default '{}';
update ads set oferta = rtrim(lower(regexp_replace(regexp_replace(link, '^https?://(www\\.)?', ''), '[?#].*$', '')), '/') where oferta = '' and link <> '' and link !~* '(facebook|instagram|google|youtube)\\.com';
alter table ads add column if not exists cobra text[] not null default '{}';
alter table ads add column if not exists mapeado timestamptz;
alter table ads add column if not exists pixels text[] not null default '{}';
create index if not exists ads_pixels on ads using gin (pixels);
alter table ads add column if not exists tela text not null default '';
alter table ads add column if not exists ativo_em date;
alter table ads add column if not exists classe_max smallint not null default 0;
alter table ads add column if not exists sites text[] not null default '{}';
alter table ads add column if not exists feito text[] not null default '{}';
alter table ads add column if not exists capa_pagina boolean not null default false;
-- As capas tiradas dos sites voltam a ser vistas com a regra nova.
update ads set thumb = null, capa_pagina = false where capa_pagina;
alter table ads add column if not exists peca_em timestamptz;
alter table ads add column if not exists variacoes int not null default 0;
alter table ads add column if not exists criativos int not null default 0;
alter table ads add column if not exists textos int not null default 0;
alter table ads add column if not exists nota int not null default 0;
alter table ads add column if not exists achado text not null default '';
alter table ads add column if not exists outros text not null default '';
alter table ads add column if not exists um bigint generated always as (hashtextextended((case when anunciante_id <> '' and coalesce(nullif(texto, ''), titulo) <> '' then rede || '|' || anunciante_id || '|' || md5(coalesce(nullif(texto, ''), titulo)) else id end), 0)) stored;
alter table ads add column if not exists nichos text[];
alter table ads add column if not exists busca text generated always as (translate(lower(anunciante || ' | ' || titulo || ' | ' || texto || ' | ' || outros || ' | ' || dominio || ' | ' || link || ' | ' || cta), 'áàâãäåéèêëíìîïóòôõöúùûüçñ', 'aaaaaaeeeeiiiiooooouuuucn')) stored;
-- Capas pretas, tiradas antes de se procurar um momento com imagem: voltam a ser tiradas.
update ads set thumb = null, hash = null, tentou = false where rede = 'tiktok' and formato = 'video' and octet_length(thumb) < 2000;
create index if not exists ads_cobra on ads using gin (cobra);
update ads set categoria = 'microsaas' where categoria in ('app', 'outro', 'servico') and (titulo || ' ' || texto) ~* '\\m(micro-?\\s?saas|saas|crm|erp|chatbot|software (online|de|para)|sistema de gest[ãa]o|plataforma de gest[ãa]o|ai tool)\\M';
create index if not exists ads_oferta on ads (oferta) where oferta <> '';
create table if not exists bloqueados (conta text not null references contas(id) on delete cascade, rede text not null, anunciante_id text not null, nome text not null default '', em timestamptz not null default now(), primary key (conta, rede, anunciante_id));
create table if not exists palavras (conta text not null references contas(id) on delete cascade, termo text not null, em timestamptz not null default now(), primary key (conta, termo));
create or replace function ads_marcar() returns trigger language plpgsql set search_path from current as $f$ declare t text; x text[]; begin
  -- Que casa de venda e que nichos são: calcula-se quando o anúncio chega, para as listas e os números não terem de o fazer a cada visita.
  if new.dominio <> '' then foreach x slice 1 in array ${CASAS_SQL} loop if (new.dominio = x[2] or right(new.dominio, length(x[2]) + 1) = '.' || x[2]) and not x[1] = any(new.cobra) then new.cobra := new.cobra || x[1]; end if; end loop; end if;
  t := translate(lower(new.titulo || ' | ' || new.texto || ' | ' || new.outros || ' | ' || new.achado), 'áàâãäåéèêëíìîïóòôõöúùûüçñ', 'aaaaaaeeeeiiiiooooouuuucn'); new.nichos := '{}';
  foreach x slice 1 in array ${NICHOS_SQL} loop if t ~ x[2] then new.nichos := new.nichos || x[1]; end if; end loop; return new; end $f$;
drop trigger if exists ads_marcar on ads;
create trigger ads_marcar before insert or update of dominio, titulo, texto, outros, achado, nichos on ads for each row execute function ads_marcar();
update ads set nichos = '{}' where nichos is null;
create index if not exists ads_inicio on ads (inicio desc);
create index if not exists ads_anunciante on ads (rede, anunciante_id);
drop index if exists ads_dominio;
create index if not exists ads_paises on ads using gin (paises);
create index if not exists ads_visto on ads (visto desc);
create table if not exists anunciantes (rede text not null, id text not null, nome text not null default '', total int, em timestamptz not null default now(), primary key (rede, id));
alter table anunciantes add column if not exists foto bytea;
update ads set peca_em = null where peca_em is not null and rede = 'meta' and (jsonb_array_length(media) = 0 or not exists (select 1 from anunciantes d where d.rede = 'meta' and d.id = ads.anunciante_id and d.foto is not null));
create table if not exists historico (ad text not null references ads(id) on delete cascade, dia date not null default current_date, ativo boolean not null, versoes int, alcance int, primary key (ad, dia));
alter table historico add column if not exists classe smallint;
create table if not exists pastas (id text primary key, conta text not null references contas(id) on delete cascade, nome text not null, em timestamptz not null default now());
create table if not exists guardados (conta text not null references contas(id) on delete cascade, ad text not null references ads(id) on delete cascade, pasta text references pastas(id) on delete set null, nota text not null default '', em timestamptz not null default now(), primary key (conta, ad));
create table if not exists vigias (id text primary key, conta text not null references contas(id) on delete cascade, tipo text not null check (tipo in ('anunciante','termo','dominio')), rede text not null default 'meta', valor text not null, nome text not null, pais text not null default 'ALL', em timestamptz not null default now(), visto timestamptz, erro text);
create table if not exists novidades (vigia text not null references vigias(id) on delete cascade, ad text not null references ads(id) on delete cascade, em timestamptz not null default now(), lida boolean not null default false, primary key (vigia, ad));
create table if not exists pesquisas (chave text primary key, ids text[] not null, total int, seguinte text, em timestamptz not null default now());
alter table pesquisas add column if not exists estado text not null default 'COMPLETED';
alter table pesquisas add column if not exists aviso text not null default '';
-- O registo de cada recolha, para se saber o que chegou, o que faltou e porquê.
create table if not exists minas (id text primary key, conta text not null references contas(id) on delete cascade, nome text not null, palavras text[] not null, rede text not null default '', pais text not null default '', plataforma text not null default '', min_dias int not null default 0, voltas int not null default 0, trazidos int not null default 0, ativa boolean not null default true, em timestamptz not null default now(), visto timestamptz, erro text);
alter table minas add column if not exists tela text not null default '';
alter table minas add column if not exists quando text not null default '';
alter table minas add column if not exists horas int not null default 6;
alter table minas add column if not exists hora int not null default 8;
alter table minas add column if not exists nivel smallint not null default 4;
alter table minas add column if not exists fuso text not null default 'Africa/Luanda';
alter table minas add column if not exists avisado_em timestamptz;
create table if not exists avisadas (mina text not null references minas(id) on delete cascade, chave text not null, em timestamptz not null default now(), primary key (mina, chave));
create table if not exists empurra (id text primary key, conta text not null references contas(id) on delete cascade, endereco text not null unique, p256dh text not null, auth text not null, nome text not null default '', falhas int not null default 0, em timestamptz not null default now());
create table if not exists recados (id bigint generated always as identity primary key, conta text not null references contas(id) on delete cascade, titulo text not null, corpo text not null, url text not null, aparelhos int not null default 0, em timestamptz not null default now());
create index if not exists recados_conta on recados (conta, em desc);
do $r$ begin if not exists (select 1 from information_schema.columns where table_schema = current_schema() and table_name = 'novidades' and column_name = 'avisada') then alter table novidades add column avisada boolean not null default false; update novidades set avisada = true; end if; end $r$;
create table if not exists recolhas (id text primary key, plataforma text not null, fonte text not null default '', pais text not null default '', parametros jsonb not null default '{}', estado text not null default 'PENDING' check (estado in ('PENDING','RUNNING','COMPLETED','PARTIAL','FAILED')), em timestamptz not null default now(), fim timestamptz, http int, pedidas int not null default 0, paginas int not null default 0, recebidos int not null default 0, processados int not null default 0, duplicados int not null default 0, rejeitados int not null default 0, guardados int not null default 0, novos int not null default 0, mostrados int, tentativas int not null default 0, erros text[] not null default '{}', conta text not null default '');
create index if not exists recolhas_em on recolhas (em desc);
create table if not exists gastos (dia date not null default current_date, fonte text not null, conta text not null default '', n int not null default 0, primary key (dia, fonte, conta));
create table if not exists partilhas (chave text primary key, id text not null unique, conta text not null references contas(id) on delete cascade, ad text not null references ads(id) on delete cascade, nota text not null default '', em timestamptz not null default now(), expira timestamptz not null);
create table if not exists inspecoes (url text primary key, dados jsonb not null, em timestamptz not null default now());
-- Páginas lidas antes de se saber distinguir um botão de uma peça do site: voltam a ser lidas.
delete from inspecoes where dados ? 'saidas' and not dados ? 'imagem';
update ads set mapeado = null where mapeado is not null and rede = 'meta' and thumb is null;
-- Vieram só por o nome de uma casa de venda ser também uma palavra comum noutra língua, e não levam a essa casa.
delete from ads a where btrim(a.achado, ' |') in ('"temu"', '"stripe"', '"paddle"', '"polar"', '"interact"', '"outgrow"', '"skool"', '"whop"') and a.cobra = '{}' and not exists (select 1 from guardados g where g.ad = a.id) and not exists (select 1 from novidades n where n.ad = a.id) and not exists (select 1 from partilhas p where p.ad = a.id);
-- Páginas capturadas e editáveis. Cada uma é só da conta que a fez.
create table if not exists modelos (id text primary key, conta text not null references contas(id) on delete cascade, nome text not null, origem text not null default '', ad text references ads(id) on delete set null, marca text not null default '', html text not null, css text not null default '', atributos jsonb not null default '{}', inicial text not null, modelado boolean not null default false, em timestamptz not null default now(), mudado timestamptz not null default now());
create index if not exists modelos_conta on modelos (conta, mudado desc);
create table if not exists ficheiros (id text primary key, modelo text not null references modelos(id) on delete cascade, tipo text not null, original boolean not null default true, dados bytea not null);
create index if not exists ficheiros_modelo on ficheiros (modelo);
do $r$ declare t text; begin foreach t in array array['bloqueados','palavras','definicoes','segredos','contas','convites','pedidos','modelos','ficheiros','sessoes','tentativas','aparelhos','ads','anunciantes','historico','pastas','guardados','vigias','novidades','pesquisas','recolhas','minas','atividade','gastos','partilhas','inspecoes','avisadas','empurra','recados'] loop execute format('alter table %I enable row level security', t); end loop; end $r$;
${GUARDIAO_SQL}
`
