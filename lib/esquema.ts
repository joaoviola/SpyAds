import { GUARDIAO_SQL } from "./guardiao/esquema"
export const VERSAO = "9"
/** Pode correr-se quantas vezes for preciso. */
export const SQL = `
create table if not exists definicoes (nome text primary key, valor jsonb not null);
create table if not exists segredos (nome text primary key, valor text not null, info jsonb not null default '{}', em timestamptz not null default now());
create table if not exists contas (id text primary key, nome text not null, email text not null unique, senha text not null default '', totp text, papel text not null default 'membro' check (papel in ('dono','membro')), ativa boolean not null default true, em timestamptz not null default now(), visto timestamptz);
create unique index if not exists contas_um_dono on contas (papel) where papel = 'dono';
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
alter table ads add column if not exists nota int not null default 0;
alter table ads add column if not exists achado text not null default '';
-- Capas pretas, tiradas antes de se procurar um momento com imagem: voltam a ser tiradas.
update ads set thumb = null, hash = null, tentou = false where rede = 'tiktok' and formato = 'video' and octet_length(thumb) < 2000;
create index if not exists ads_cobra on ads using gin (cobra);
update ads set categoria = 'microsaas' where categoria in ('app', 'outro', 'servico') and (titulo || ' ' || texto) ~* '\\m(micro-?\\s?saas|saas|crm|erp|chatbot|software (online|de|para)|sistema de gest[ãa]o|plataforma de gest[ãa]o|ai tool)\\M';
create index if not exists ads_oferta on ads (oferta) where oferta <> '';
create table if not exists bloqueados (conta text not null references contas(id) on delete cascade, rede text not null, anunciante_id text not null, nome text not null default '', em timestamptz not null default now(), primary key (conta, rede, anunciante_id));
create table if not exists palavras (conta text not null references contas(id) on delete cascade, termo text not null, em timestamptz not null default now(), primary key (conta, termo));
create index if not exists ads_inicio on ads (inicio desc);
create index if not exists ads_anunciante on ads (rede, anunciante_id);
create index if not exists ads_dominio on ads (dominio);
create index if not exists ads_paises on ads using gin (paises);
create index if not exists ads_visto on ads (visto desc);
create table if not exists anunciantes (rede text not null, id text not null, nome text not null default '', total int, em timestamptz not null default now(), primary key (rede, id));
create table if not exists historico (ad text not null references ads(id) on delete cascade, dia date not null default current_date, ativo boolean not null, versoes int, alcance int, primary key (ad, dia));
create table if not exists pastas (id text primary key, conta text not null references contas(id) on delete cascade, nome text not null, em timestamptz not null default now());
create table if not exists guardados (conta text not null references contas(id) on delete cascade, ad text not null references ads(id) on delete cascade, pasta text references pastas(id) on delete set null, nota text not null default '', em timestamptz not null default now(), primary key (conta, ad));
create table if not exists vigias (id text primary key, conta text not null references contas(id) on delete cascade, tipo text not null check (tipo in ('anunciante','termo','dominio')), rede text not null default 'meta', valor text not null, nome text not null, pais text not null default 'ALL', em timestamptz not null default now(), visto timestamptz, erro text);
create table if not exists novidades (vigia text not null references vigias(id) on delete cascade, ad text not null references ads(id) on delete cascade, em timestamptz not null default now(), lida boolean not null default false, primary key (vigia, ad));
create table if not exists pesquisas (chave text primary key, ids text[] not null, total int, seguinte text, em timestamptz not null default now());
create table if not exists gastos (dia date not null default current_date, fonte text not null, conta text not null default '', n int not null default 0, primary key (dia, fonte, conta));
create table if not exists partilhas (chave text primary key, id text not null unique, conta text not null references contas(id) on delete cascade, ad text not null references ads(id) on delete cascade, nota text not null default '', em timestamptz not null default now(), expira timestamptz not null);
create table if not exists inspecoes (url text primary key, dados jsonb not null, em timestamptz not null default now());
-- Páginas capturadas e editáveis. Cada uma é só da conta que a fez.
create table if not exists modelos (id text primary key, conta text not null references contas(id) on delete cascade, nome text not null, origem text not null default '', ad text references ads(id) on delete set null, marca text not null default '', html text not null, css text not null default '', atributos jsonb not null default '{}', inicial text not null, modelado boolean not null default false, em timestamptz not null default now(), mudado timestamptz not null default now());
create index if not exists modelos_conta on modelos (conta, mudado desc);
create table if not exists ficheiros (id text primary key, modelo text not null references modelos(id) on delete cascade, tipo text not null, original boolean not null default true, dados bytea not null);
create index if not exists ficheiros_modelo on ficheiros (modelo);
-- Força do anúncio, de 0 a 100. É uma estimativa: nenhuma rede publica vendas. A extensão usa a mesma conta (extensao/nucleo.js).
create or replace function forca(inicio date, fim date, ativo boolean, versoes int, total int, redes int, alcance int, posicao int) returns int language sql stable as $f$
  -- Só o tempo não chega para vencedor: falta um segundo sinal (três versões, dez anúncios da página ou cem mil pessoas).
  -- Parado nunca é vencedor. Com menos de 14 dias ainda não se provou nada.
  select least(case when not ativo then 44 when coalesce(current_date - inicio, 0) < 14 then 64 when coalesce(versoes, 1) < 3 and coalesce(total, 0) < 10 and coalesce(alcance, 0) < 100000 then 64 else 100 end, (case when ativo then 10 else 0 end)
    + least(45, round(45 * ln(1 + greatest(0, coalesce(case when ativo then current_date else fim end, current_date) - coalesce(inicio, current_date))) / ln(91)))
    + least(25, round(8 * ln(greatest(1, versoes)) / ln(2)))
    + least(15, round(6 * log(1 + greatest(0, coalesce(total, 0)))))
    + least(5, redes * 2)
    + least(10, round(2 * log(1 + greatest(0, coalesce(alcance, 0)))))
    + (case when posicao <= 5 then 8 when posicao <= 15 then 5 when posicao <= 30 then 2 else 0 end))::int $f$;
do $r$ declare t text; begin foreach t in array array['bloqueados','palavras','definicoes','segredos','contas','convites','pedidos','modelos','ficheiros','sessoes','tentativas','aparelhos','ads','anunciantes','historico','pastas','guardados','vigias','novidades','pesquisas','gastos','partilhas','inspecoes'] loop execute format('alter table %I enable row level security', t); end loop; end $r$;
${GUARDIAO_SQL}
`
