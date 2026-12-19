-- Authorize the existing trial account by its verified agenda record.
insert into astro_studio_private.licenses (kind,account_id,activated_at)
select 'cortesia',user_id,now()
from public.astro_studio_agendas
where user_id='a38115d4-592c-4c4b-a65c-66be46834cff'
  and not exists (select from astro_studio_private.licenses l where l.account_id=user_id);

-- Restrictive policy combines with the existing per-user policies.
create policy astro_active_license on public.astro_studio_agendas
as restrictive for all to authenticated
using ((select astro_studio_private.has_license()))
with check ((select astro_studio_private.has_license()));
revoke all on public.astro_studio_agendas from anon;
revoke truncate, references, trigger on public.astro_studio_agendas from authenticated;
