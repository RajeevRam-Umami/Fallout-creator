-- Campaign sync schema (Supabase project "fallout-campaigns").
-- Applied as migration "campaign_sync". Tables have RLS on with no policies:
-- the browser can only reach data through the SECURITY DEFINER functions below.
-- tests/mock-supabase.js mirrors these rules for the automated tests.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.campaigns(
  code text primary key,
  name text not null default 'Campaign',
  gm_hash text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.characters(
  id uuid primary key,
  campaign_code text not null references public.campaigns(code) on delete cascade,
  secret_hash text not null,
  name text not null default '',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists characters_campaign_idx on public.characters(campaign_code);
-- full character save (so a player can open it on another device) and extra per-device secrets
alter table public.characters add column if not exists save jsonb;
alter table public.characters add column if not exists device_hashes text[] not null default '{}';
create table if not exists public.gifts(
  id bigint generated always as identity primary key,
  character_id uuid not null references public.characters(id) on delete cascade,
  payload jsonb not null,
  label text not null default '',
  created_at timestamptz not null default now(),
  claimed_at timestamptz
);
create index if not exists gifts_open_idx on public.gifts(character_id) where claimed_at is null;

alter table public.campaigns enable row level security;
alter table public.characters enable row level security;
alter table public.gifts enable row level security;

create or replace function public._h(t text) returns text language sql immutable set search_path='' as
$$ select encode(extensions.digest(coalesce(t,''),'sha256'),'hex') $$;

create or replace function public._rand(n int) returns text language plpgsql set search_path='' as $$
declare a text:='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; r text:=''; i int;
begin for i in 1..n loop r:=r||substr(a,1+floor(random()*length(a))::int,1); end loop; return r; end $$;

-- a secret proves a device may update a character: the one it joined with, or one issued by open_character
create or replace function public._owns(p_id uuid,p_secret text) returns boolean language sql stable set search_path='' as
$$ select exists(select 1 from public.characters where id=p_id and (secret_hash=public._h(p_secret) or public._h(p_secret)=any(device_hashes))) $$;

create or replace function public.create_campaign(p_name text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c text; g text; nm text:=left(coalesce(nullif(trim(p_name),''),'Campaign'),60);
begin
  loop c:=public._rand(4)||'-'||public._rand(4); exit when not exists(select 1 from public.campaigns where code=c); end loop;
  g:='GM-'||public._rand(4)||'-'||public._rand(4)||'-'||public._rand(4);
  insert into public.campaigns(code,name,gm_hash) values(c,nm,public._h(g));
  return jsonb_build_object('code',c,'gm_code',g,'name',nm);
end $$;

create or replace function public.campaign_info(p_code text) returns jsonb
language sql security definer set search_path='' as $$
  select jsonb_build_object('code',c.code,'name',c.name,'players',
    coalesce((select jsonb_agg(jsonb_build_object('name',ch.name,'level',ch.data->>'level','origin',ch.data->>'origin') order by ch.name) from public.characters ch where ch.campaign_code=c.code),'[]'::jsonb))
  from public.campaigns c where c.code=upper(trim(p_code)) $$;

create or replace function public.save_character(p_code text,p_id uuid,p_secret text,p_name text,p_data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare ex public.characters;
begin
  if length(coalesce(p_secret,''))<16 then raise exception 'bad secret'; end if;
  if pg_column_size(p_data)>500000 then raise exception 'character too large'; end if;
  if not exists(select 1 from public.campaigns where code=upper(trim(p_code))) then raise exception 'unknown campaign'; end if;
  select * into ex from public.characters where id=p_id;
  if found then
    if not public._owns(p_id,p_secret) then raise exception 'not your character'; end if;
    update public.characters set name=left(coalesce(p_name,''),60),data=p_data,campaign_code=upper(trim(p_code)),updated_at=now() where id=p_id;
  else
    insert into public.characters(id,campaign_code,secret_hash,name,data) values(p_id,upper(trim(p_code)),public._h(p_secret),left(coalesce(p_name,''),60),p_data);
  end if;
  return jsonb_build_object('ok',true);
end $$;

-- save_character plus the full character save, so it can be opened on another device
create or replace function public.save_character_v2(p_code text,p_id uuid,p_secret text,p_name text,p_data jsonb,p_save jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if pg_column_size(p_save)>500000 then raise exception 'character too large'; end if;
  perform public.save_character(p_code,p_id,p_secret,p_name,p_data);
  update public.characters set save=p_save where id=p_id;
  return jsonb_build_object('ok',true);
end $$;

-- characters in a campaign, for players who have the player code
create or replace function public.campaign_characters(p_code text) returns jsonb
language sql security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',ch.id,'name',ch.name,'level',ch.data->>'level','origin',ch.data->>'origin',
    'updated_at',ch.updated_at,'can_open',ch.save is not null) order by ch.name),'[]'::jsonb)
  from public.characters ch where ch.campaign_code=upper(trim(p_code)) $$;

-- open a campaign character on this device: returns its save and a new secret for this device
create or replace function public.open_character(p_code text,p_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare ex public.characters; s text:=encode(extensions.gen_random_bytes(18),'hex');
begin
  select * into ex from public.characters where id=p_id and campaign_code=upper(trim(p_code));
  if not found then raise exception 'That character isn’t in this campaign any more.'; end if;
  if ex.save is null then raise exception 'This character hasn’t been saved with the newer version yet. Open it once on its own device first.'; end if;
  update public.characters set device_hashes=(array_append(device_hashes[greatest(1,cardinality(device_hashes)-8):],public._h(s))) where id=p_id;
  return jsonb_build_object('save',ex.save,'secret',s);
end $$;

create or replace function public.leave_campaign(p_id uuid,p_secret text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  if not public._owns(p_id,p_secret) then return false; end if;
  delete from public.characters where id=p_id; return true;
end $$;

create or replace function public.claim_gifts(p_id uuid,p_secret text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r jsonb;
begin
  if not public._owns(p_id,p_secret) then return '[]'::jsonb; end if;
  with g as (update public.gifts set claimed_at=now() where character_id=p_id and claimed_at is null returning id,payload,label)
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'payload',payload,'label',label) order by id),'[]'::jsonb) into r from g;
  return r;
end $$;

create or replace function public.gm_check(p_code text,p_gm text) returns boolean
language sql security definer set search_path='' as $$
  select exists(select 1 from public.campaigns where code=upper(trim(p_code)) and gm_hash=public._h(upper(trim(p_gm)))) $$;

create or replace function public.gm_roster(p_code text,p_gm text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r jsonb;
begin
  if not public.gm_check(p_code,p_gm) then raise exception 'wrong GM code'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',ch.id,'name',ch.name,'data',ch.data,'updated_at',ch.updated_at,
     'pending',(select count(*) from public.gifts g where g.character_id=ch.id and g.claimed_at is null)) order by ch.name),'[]'::jsonb)
  into r from public.characters ch where ch.campaign_code=upper(trim(p_code));
  return r;
end $$;

create or replace function public.gm_send(p_code text,p_gm text,p_char uuid,p_payload jsonb,p_label text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  if not public.gm_check(p_code,p_gm) then raise exception 'wrong GM code'; end if;
  if not exists(select 1 from public.characters where id=p_char and campaign_code=upper(trim(p_code))) then raise exception 'not in campaign'; end if;
  insert into public.gifts(character_id,payload,label) values(p_char,p_payload,left(coalesce(p_label,''),200));
  return true;
end $$;

create or replace function public.gm_remove(p_code text,p_gm text,p_char uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  if not public.gm_check(p_code,p_gm) then raise exception 'wrong GM code'; end if;
  delete from public.characters where id=p_char and campaign_code=upper(trim(p_code));
  return true;
end $$;

-- GM changes the player code (or gets a random one). Every device's character secret is reset, so players are
-- signed out and must join again with the new code; their characters stay in the campaign.
alter table public.characters drop constraint if exists characters_campaign_code_fkey;
alter table public.characters add constraint characters_campaign_code_fkey foreign key (campaign_code)
  references public.campaigns(code) on update cascade on delete cascade;

create or replace function public.gm_change_code(p_code text,p_gm text,p_new text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare old text:=upper(trim(p_code)); c text:=upper(trim(coalesce(p_new,'')));
begin
  if not public.gm_check(old,p_gm) then raise exception 'wrong GM code'; end if;
  if c='' then
    loop c:=public._rand(4)||'-'||public._rand(4); exit when not exists(select 1 from public.campaigns where code=c); end loop;
  elsif c !~ '^[A-Z0-9][A-Z0-9-]{3,19}$' then raise exception 'Codes are 4–20 letters, numbers and dashes.';
  elsif c=old then raise exception 'That’s already the code. Pick a different one.';
  elsif exists(select 1 from public.campaigns where code=c) then raise exception 'That code is taken. Try another.';
  end if;
  update public.campaigns set code=c where code=old;
  update public.characters set secret_hash=public._h(encode(extensions.gen_random_bytes(18),'hex')), device_hashes='{}' where campaign_code=c;
  return jsonb_build_object('code',c);
end $$;

revoke all on function public._h(text), public._rand(int), public._owns(uuid,text) from public, anon, authenticated;
revoke all on function public.create_campaign(text), public.campaign_info(text), public.save_character(text,uuid,text,text,jsonb), public.leave_campaign(uuid,text), public.claim_gifts(uuid,text), public.gm_check(text,text), public.gm_roster(text,text), public.gm_send(text,text,uuid,jsonb,text), public.gm_remove(text,text,uuid), public.save_character_v2(text,uuid,text,text,jsonb,jsonb), public.campaign_characters(text), public.open_character(text,uuid), public.gm_change_code(text,text,text) from public;
grant execute on function public.create_campaign(text), public.campaign_info(text), public.save_character(text,uuid,text,text,jsonb), public.leave_campaign(uuid,text), public.claim_gifts(uuid,text), public.gm_check(text,text), public.gm_roster(text,text), public.gm_send(text,text,uuid,jsonb,text), public.gm_remove(text,text,uuid), public.save_character_v2(text,uuid,text,text,jsonb,jsonb), public.campaign_characters(text), public.open_character(text,uuid), public.gm_change_code(text,text,text) to anon, authenticated;
