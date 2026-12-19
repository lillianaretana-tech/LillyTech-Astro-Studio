create schema astro_studio_private;
revoke all on schema astro_studio_private from public;
grant usage on schema astro_studio_private to authenticated;

create table astro_studio_private.licenses (
  id uuid primary key default gen_random_uuid(),
  code_hash bytea unique,
  kind text not null check (kind in ('regalo','comercial','cortesia')),
  target_email text,
  redeem_before timestamptz,
  valid_days integer check (valid_days between 1 and 3650),
  issued_at timestamptz not null default now(),
  account_id uuid,
  activated_at timestamptz,
  valid_until timestamptz,
  revoked_at timestamptz,
  check ((account_id is null) = (activated_at is null))
);
create index astro_license_account on astro_studio_private.licenses(account_id);
alter table astro_studio_private.licenses enable row level security;
revoke all on astro_studio_private.licenses from public, anon, authenticated;

create table astro_studio_private.owner_account (
  singleton boolean primary key default true check (singleton),
  account_id uuid not null
);
alter table astro_studio_private.owner_account enable row level security;
revoke all on astro_studio_private.owner_account from public, anon, authenticated;

create function astro_studio_private.has_license() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from astro_studio_private.licenses
     where account_id = auth.uid() and revoked_at is null
       and (valid_until is null or valid_until > now())
  )
$$;

create function astro_studio_private.is_owner() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from astro_studio_private.owner_account o
    join auth.users u on u.id = o.account_id
    where u.id = auth.uid() and u.email_confirmed_at is not null
  )
$$;

create function astro_studio_private.redeem(p_code text) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_account uuid := auth.uid();
  v_email text;
begin
  if v_account is null or p_code is null or p_code !~ '^[0-9a-fA-F]{48}$' then return false; end if;
  select lower(email) into v_email from auth.users
    where id = v_account and email_confirmed_at is not null;
  if v_email is null then return false; end if;

  update astro_studio_private.licenses
     set account_id = v_account, activated_at = now(),
         valid_until = now() + make_interval(days => valid_days)
   where code_hash = extensions.digest(lower(p_code), 'sha256')
     and account_id is null and revoked_at is null
     and (redeem_before is null or redeem_before > now())
     and (target_email is null or target_email = v_email);
  if found then return true; end if;

  return exists (
    select from astro_studio_private.licenses
    where code_hash = extensions.digest(lower(p_code), 'sha256')
      and account_id = v_account and revoked_at is null
      and (valid_until is null or valid_until > now())
  );
end
$$;

create function astro_studio_private.issue(
  p_kind text, p_emails text[], p_redeem_before timestamptz, p_valid_days integer
) returns table (id uuid, email text, code text)
language plpgsql security definer set search_path = ''
as $$
declare v_email text;
begin
  if not astro_studio_private.is_owner() then raise insufficient_privilege; end if;
  if coalesce(cardinality(p_emails),0) not between 1 and 100
    or (p_redeem_before is not null and p_redeem_before <= now())
    or (p_valid_days is not null and p_valid_days not between 1 and 3650)
    then raise exception 'Parámetros de emisión inválidos'; end if;

  foreach v_email in array p_emails loop
    email := nullif(lower(btrim(v_email)), '');
    if email is not null and (length(email) > 254 or email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
      then raise exception 'Hay un correo de invitación inválido'; end if;
    code := encode(extensions.gen_random_bytes(24), 'hex');
    insert into astro_studio_private.licenses as l (code_hash,kind,target_email,redeem_before,valid_days)
    values (extensions.digest(code,'sha256'),p_kind,email,p_redeem_before,p_valid_days)
    returning l.id into id;
    return next;
  end loop;
end
$$;

create function astro_studio_private.list_licenses() returns table (
  id uuid, kind text, email text, issued_at timestamptz, redeem_before timestamptz,
  activated_at timestamptz, valid_until timestamptz, state text
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not astro_studio_private.is_owner() then raise insufficient_privilege; end if;
  return query select l.id,l.kind,coalesce(l.target_email,u.email),l.issued_at,l.redeem_before,
    l.activated_at,l.valid_until,
    case when l.revoked_at is not null then 'Revocada'
         when l.valid_until <= now() or (l.account_id is null and l.redeem_before <= now()) then 'Vencida'
         when l.account_id is not null then 'Activada' else 'Pendiente' end
    from astro_studio_private.licenses l left join auth.users u on u.id=l.account_id
    order by l.issued_at desc,l.id;
end
$$;

create function astro_studio_private.revoke_license(p_id uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not astro_studio_private.is_owner() then raise insufficient_privilege; end if;
  update astro_studio_private.licenses set revoked_at=now() where id=p_id and revoked_at is null;
  return found;
end
$$;

create function public.astro_studio_access() returns jsonb
language sql stable security invoker set search_path = ''
as $$ select jsonb_build_object('licensed', astro_studio_private.has_license(), 'owner', astro_studio_private.is_owner()) $$;
create function public.astro_studio_redeem(p_code text) returns boolean
language sql security invoker set search_path = ''
as $$ select astro_studio_private.redeem(p_code) $$;
create function public.astro_studio_issue(p_kind text,p_emails text[],p_redeem_before timestamptz,p_valid_days integer)
returns table (id uuid,email text,code text)
language sql security invoker set search_path = ''
as $$ select * from astro_studio_private.issue(p_kind,p_emails,p_redeem_before,p_valid_days) $$;
create function public.astro_studio_license_list()
returns table (id uuid,kind text,email text,issued_at timestamptz,redeem_before timestamptz,
activated_at timestamptz,valid_until timestamptz,state text)
language sql stable security invoker set search_path = ''
as $$ select * from astro_studio_private.list_licenses() $$;
create function public.astro_studio_revoke(p_id uuid) returns boolean
language sql security invoker set search_path = ''
as $$ select astro_studio_private.revoke_license(p_id) $$;

revoke execute on all functions in schema astro_studio_private from public, anon, authenticated;
grant execute on all functions in schema astro_studio_private to authenticated;
revoke execute on function public.astro_studio_access(), public.astro_studio_redeem(text),
  public.astro_studio_issue(text,text[],timestamptz,integer), public.astro_studio_license_list(),
  public.astro_studio_revoke(uuid) from public, anon, authenticated;
grant execute on function public.astro_studio_access(), public.astro_studio_redeem(text),
  public.astro_studio_issue(text,text[],timestamptz,integer), public.astro_studio_license_list(),
  public.astro_studio_revoke(uuid) to authenticated;
