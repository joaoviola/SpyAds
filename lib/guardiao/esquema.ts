export const GUARDIAO_SQL = `
-- Guardião: tabelas próprias, prefixo gd_. Pode correr-se quantas vezes for preciso; não toca em mais nada.
create table if not exists gd_conf (id int primary key check (id = 1), conf jsonb not null default '{}', attack_until timestamptz);
insert into gd_conf (id) values (1) on conflict do nothing;
create table if not exists gd_blocks (mark text primary key, net text not null default '', score int not null default 0, hits int not null default 1, times int not null default 0, until timestamptz, reason text not null default '', agent text not null default '', country text not null default '', city text not null default '', seen_at timestamptz not null default now());
create index if not exists gd_blocks_until on gd_blocks (until) where until is not null;
create index if not exists gd_blocks_net on gd_blocks (net, until);
create table if not exists gd_events (id bigint generated always as identity primary key, at timestamptz not null default now(), mark text not null default '', net text not null default '', kind text not null, points int not null default 0, path text not null default '', agent text not null default '', name text not null default '', country text not null default '', city text not null default '', shut boolean not null default false);
create index if not exists gd_events_at on gd_events (at desc);
create index if not exists gd_events_net on gd_events (net, id desc) where net <> '';
create table if not exists gd_ips (mark text primary key, ip text not null, first_at timestamptz not null default now(), seen_at timestamptz not null default now(), hits bigint not null default 0, country text not null default '', city text not null default '', net text not null default '', name text not null default '', agent text not null default '', mine boolean not null default false, rule text not null default '', auto boolean not null default false, reason text not null default '', rule_at timestamptz, until timestamptz, bans int not null default 0, note text not null default '');
create index if not exists gd_ips_at on gd_ips (seen_at desc);
create index if not exists gd_ips_rule on gd_ips (rule_at desc) where rule <> '';
create table if not exists gd_navs (nav text not null, mark text not null, agent text not null default '', hits bigint not null default 0, login text not null default '', boss boolean not null default false, first_at timestamptz not null default now(), seen_at timestamptz not null default now(), primary key (nav, mark));
create index if not exists gd_navs_mark on gd_navs (mark, seen_at desc);
create table if not exists gd_pages (mark text not null, path text not null, day date not null, n bigint not null default 0, sent bigint not null default 0, at timestamptz not null default now(), primary key (mark, path, day));
create table if not exists gd_nav_rules (nav text primary key, reason text not null default '', auto boolean not null default false, times int not null default 0, at timestamptz not null default now(), until timestamptz);
create table if not exists gd_used (key text primary key, until timestamptz not null);
-- Supabase e outros que publicam as tabelas numa API: com a segurança de linha ligada e sem regras, só o servidor lhes chega.
alter table gd_conf enable row level security; alter table gd_blocks enable row level security; alter table gd_events enable row level security; alter table gd_ips enable row level security; alter table gd_navs enable row level security; alter table gd_pages enable row level security; alter table gd_nav_rules enable row level security; alter table gd_used enable row level security;
`
