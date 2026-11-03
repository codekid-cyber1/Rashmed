-- Rashmed CMS. Apply once in the Supabase SQL editor as project owner.
create extension if not exists pgcrypto with schema extensions;
create table public.admin_users (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admin_users enable row level security;
create function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.admin_users where user_id=auth.uid()); $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon,authenticated;
create table public.content_state(id text primary key check(id in ('draft','published')), data jsonb not null, updated_at timestamptz not null default now());
create table public.content_revisions(id uuid primary key default gen_random_uuid(),data jsonb not null,created_at timestamptz not null default now(),actor uuid references auth.users(id));
create table public.audit_log(id bigint generated always as identity primary key,actor uuid,action text not null,created_at timestamptz not null default now(),record_id text);
create table public.inquiries(id uuid primary key default gen_random_uuid(),reference text unique not null,created_at timestamptz not null default now(),status text not null default 'Inquiry' check(status in ('Inquiry','Reviewing','Quoted','Confirmed','Declined')),snapshot jsonb not null,total numeric(14,2) not null check(total>=0),token_hash text not null,expires_at timestamptz not null default now()+interval '30 days');
alter table public.content_state enable row level security;
alter table public.content_revisions enable row level security;
alter table public.inquiries enable row level security;
alter table public.audit_log enable row level security;
create policy published_read on public.content_state for select using(id='published' or public.is_admin());
create policy revisions_admin on public.content_revisions for select to authenticated using(public.is_admin());
create policy inquiries_admin on public.inquiries for select to authenticated using(public.is_admin());
create policy audit_admin on public.audit_log for select to authenticated using(public.is_admin());
grant select on public.content_state to anon,authenticated;
grant select on public.content_revisions,public.inquiries,public.audit_log to authenticated;
revoke insert,update,delete on public.content_state,public.content_revisions,public.inquiries,public.audit_log,public.admin_users from anon,authenticated;

create function public.check_content(document jsonb) returns void language plpgsql set search_path=public as $$
declare key text; item jsonb;
begin
 if pg_column_size(document)>10000000 then raise exception 'Content exceeds 10 MB'; end if;
 foreach key in array array['foods','drinks','services','cakes','cuisines','categories','sections','gallery','pages','navigation','blockedDates'] loop
  if jsonb_typeof(document->key) is distinct from 'array' then raise exception 'Invalid collection: %',key; end if;
 end loop;
 if document#>>'{settings,currency}' not in ('NGN','USD','GBP','EUR') then raise exception 'Unsupported currency'; end if;
 if not (document#>>'{settings,whatsapp}' ~ '^[0-9]{8,15}$') then raise exception 'Invalid WhatsApp number'; end if;
 if (document->>'leadDays')::integer not between 0 and 365 then raise exception 'Invalid notice'; end if;
 foreach key in array array['foods','drinks','services','cakes'] loop
  for item in select value from jsonb_array_elements(document->key) loop
   if (item->>'price')::numeric<0 or (item->>'price')::numeric>100000000 or length(item->>'name')=0 then raise exception 'Invalid product'; end if;
   if key<>'cakes' and (item->>'minimum')::integer not between 1 and 10000 then raise exception 'Invalid minimum'; end if;
  end loop;
 end loop;
end; $$;
revoke all on function public.check_content(jsonb) from public,anon,authenticated;
create function public.save_draft(document jsonb) returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 perform public.check_content(document);
 insert into public.content_state(id,data) values('draft',document) on conflict(id) do update set data=excluded.data,updated_at=now();
 insert into public.audit_log(actor,action) values(auth.uid(),'save_draft');
end; $$;
create function public.publish_content(document jsonb) returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 perform public.check_content(document);
 perform pg_advisory_xact_lock(831491);
 insert into public.content_revisions(data,actor) select data,auth.uid() from public.content_state where id='published';
 insert into public.content_state(id,data) values('published',document),('draft',document) on conflict(id) do update set data=excluded.data,updated_at=now();
 insert into public.audit_log(actor,action) values(auth.uid(),'publish_content');
end; $$;
create function public.set_inquiry_status(inquiry_id uuid,new_status text) returns void language plpgsql security definer set search_path=public as $$
begin
 if not public.is_admin() then raise exception 'Administrator access required'; end if;
 if new_status not in ('Inquiry','Reviewing','Quoted','Confirmed','Declined') then raise exception 'Invalid status'; end if;
 update public.inquiries set status=new_status where id=inquiry_id;
 if not found then raise exception 'Inquiry not found'; end if;
 insert into public.audit_log(actor,action,record_id) values(auth.uid(),'status:'||new_status,inquiry_id::text);
end; $$;

create function public.submit_inquiry(selection jsonb) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare c jsonb; details jsonb:=selection->'details'; products jsonb; pair record; p jsonb; amount integer; total_price numeric:=0; cake jsonb:=selection->'cake'; group_name text; o jsonb; min_days integer; event_date date; result public.inquiries; secret text; item_snapshot jsonb:='[]'; cake_snapshot jsonb:='[]'; image_path text;
begin
 if pg_column_size(selection)>100000 then raise exception 'Inquiry is too large'; end if;
 select data into c from public.content_state where id='published';
 if c is null then raise exception 'Bookings are not configured yet'; end if;
 if jsonb_typeof(selection->'items') is distinct from 'object' or jsonb_typeof(details) is distinct from 'object' then raise exception 'Invalid inquiry'; end if;
 if length(trim(coalesce(details->>'name','')))<1 or length(details->>'name')>150 or not(coalesce(details->>'phone','') ~ '^\+?[0-9 ()-]{8,20}$') or length(trim(coalesce(details->>'location','')))<1 then raise exception 'Enter name, phone and location'; end if;
 if coalesce((details->>'guests')::integer,0) not between 1 and 10000 then raise exception 'Invalid guest count'; end if;
 perform pg_advisory_xact_lock(hashtext(regexp_replace(details->>'phone','[^0-9]','','g')));
 if (select count(*) from public.inquiries where regexp_replace(snapshot#>>'{details,phone}','[^0-9]','','g')=regexp_replace(details->>'phone','[^0-9]','','g') and created_at>now()-interval '1 hour')>=5 then raise exception 'Please wait before sending more inquiries'; end if;
 event_date:=(details->>'date')::date;
 if event_date is null then raise exception 'Event date required'; end if;
 min_days:=(c->>'leadDays')::integer;
 if cake is not null and cake<>'null'::jsonb then min_days:=greatest(min_days,(c#>>'{settings,cakeNotice}')::integer); end if;
 if event_date < (now() at time zone 'Africa/Lagos')::date + min_days or (c->'blockedDates') ? event_date::text then raise exception 'Date unavailable or insufficient notice'; end if;
 if (select count(*) from jsonb_object_keys(selection->'items'))>200 then raise exception 'Too many items'; end if;
 if selection->'items'='{}'::jsonb and (cake is null or cake='null'::jsonb) then raise exception 'Choose a menu or cake'; end if;
 products:=(c->'foods')||(c->'drinks')||(c->'services');
 for pair in select * from jsonb_each_text(selection->'items') loop
  amount:=pair.value::integer;
  select value into p from jsonb_array_elements(products) where value->>'id'=pair.key and (value->>'active')::boolean;
  if p is null or amount<greatest(1,(p->>'minimum')::integer) or amount>10000 then raise exception 'Item unavailable or quantity invalid'; end if;
  total_price:=total_price+(p->>'price')::numeric*amount;
  item_snapshot:=item_snapshot||jsonb_build_array(jsonb_build_object('id',pair.key,'name',p->>'name','quantity',amount,'unit_price',p->'price','allergens',p->>'allergens'));
 end loop;
 if cake is not null and cake<>'null'::jsonb then
  if c#>>'{settings,cakeAvailable}'<>'true' then raise exception 'Cake service unavailable'; end if;
  foreach group_name in array array['Shape','Size','Tiers','Flavour','Filling','Frosting'] loop
   select value into o from jsonb_array_elements(c->'cakes') where value->>'id'=cake->>group_name and value->>'group'=group_name and (value->>'active')::boolean;
   if o is null then raise exception 'A cake option is unavailable'; end if;
   total_price:=total_price+(o->>'price')::numeric;
   cake_snapshot:=cake_snapshot||jsonb_build_array(o);
  end loop;
  image_path:=cake->>'inspiration';
  if image_path is not null and image_path<>'' and (auth.uid() is null or split_part(image_path,'/',1)<>auth.uid()::text) then raise exception 'Invalid private inspiration image'; end if;
 end if;
 secret:=encode(extensions.gen_random_bytes(32),'hex');
 insert into public.inquiries(reference,snapshot,total,token_hash) values('RYL-'||upper(encode(extensions.gen_random_bytes(6),'hex')),selection||jsonb_build_object('priced_items',item_snapshot,'priced_cake',cake_snapshot,'currency',c#>>'{settings,currency}'),total_price,encode(extensions.digest(secret,'sha256'),'hex')) returning * into result;
 return (to_jsonb(result)-'token_hash'-'expires_at')||jsonb_build_object('token',secret);
end; $$;
create function public.get_summary(booking_reference text,secret text) returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare result public.inquiries;
begin
 if length(secret)<>64 then raise exception 'Summary unavailable'; end if;
 select * into result from public.inquiries where reference=booking_reference and token_hash=encode(extensions.digest(secret,'sha256'),'hex') and expires_at>now();
 if not found then raise exception 'Summary unavailable or expired'; end if;
 return to_jsonb(result)-'token_hash'-'expires_at';
end; $$;
revoke all on function public.save_draft(jsonb),public.publish_content(jsonb),public.set_inquiry_status(uuid,text),public.submit_inquiry(jsonb),public.get_summary(text,text) from public;
grant execute on function public.save_draft(jsonb),public.publish_content(jsonb),public.set_inquiry_status(uuid,text) to authenticated;
grant execute on function public.submit_inquiry(jsonb),public.get_summary(text,text) to anon,authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('royal-media','royal-media',true,5242880,array['image/jpeg','image/png','image/webp']),('royal-inspiration','royal-inspiration',false,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
create policy public_media_read on storage.objects for select using(bucket_id='royal-media');
create policy admin_media_insert on storage.objects for insert to authenticated with check(bucket_id='royal-media' and public.is_admin());
create policy admin_media_update on storage.objects for update to authenticated using(bucket_id='royal-media' and public.is_admin()) with check(bucket_id='royal-media' and public.is_admin());
create policy inspiration_insert on storage.objects for insert to authenticated with check(bucket_id='royal-inspiration' and (storage.foldername(name))[1]=auth.uid()::text);
create policy inspiration_read on storage.objects for select to authenticated using(bucket_id='royal-inspiration' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_admin()));
-- No public writes, no direct inquiry inserts/updates, no object deletion policies.
-- Provision your own Supabase Auth account, then add its user UUID:
-- insert into public.admin_users(user_id) values ('YOUR-AUTH-USER-UUID');
