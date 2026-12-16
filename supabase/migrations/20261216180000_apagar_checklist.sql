-- O botão "Apagar" da Validação não apagava: checklist_submissions não tem policy de DELETE, então o banco apagava
-- zero linhas sem dar erro. A exclusão passa a ser feita por esta função, só para administradores, e guarda antes
-- uma cópia completa (cabeçalho, respostas, fotos, avisos e resoluções) em checklists_apagados, para poder recuperar.
--
-- Administrador aqui = administrador mestre ou papel admin vindo do portal (app_metadata, que só o servidor grava).
-- Não usa profiles.role de propósito: essa coluna hoje pode ser alterada pelo próprio usuário.

create table if not exists public.checklists_apagados (
  id             bigint generated always as identity primary key,
  submission_id  uuid        not null,
  dados          jsonb       not null,
  apagado_por    text,
  apagado_em     timestamptz not null default now()
);
alter table public.checklists_apagados enable row level security;
revoke all on public.checklists_apagados from anon, authenticated;

create or replace function public.apagar_checklist(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub public.checklist_submissions%rowtype;
begin
  if not (
    public.eh_admin_mestre(auth.email())
    or coalesce(auth.jwt() -> 'app_metadata' -> 'portal_roles' ->> 'poc-web', '') = 'admin'
  ) then
    raise exception 'Só um administrador pode apagar checklists.' using errcode = '42501';
  end if;

  select * into v_sub from public.checklist_submissions where id = p_id for update;
  if not found then
    raise exception 'Checklist não encontrado (pode já ter sido apagado).';
  end if;

  insert into public.checklists_apagados (submission_id, apagado_por, dados)
  values (p_id, auth.email(), jsonb_build_object(
    'checklist',  to_jsonb(v_sub),
    'respostas',  coalesce((select jsonb_agg(to_jsonb(r)) from public.checklist_responses r where r.submission_id = p_id), '[]'::jsonb),
    'fotos',      coalesce((select jsonb_agg(to_jsonb(f)) from public.checklist_photos f where f.submission_id = p_id), '[]'::jsonb),
    'avisos',     coalesce((select jsonb_agg(to_jsonb(a)) from public.avisos_reprovacao a where a.submission_id = p_id), '[]'::jsonb),
    'resolucoes', coalesce((select jsonb_agg(to_jsonb(n)) from public.nc_resolucoes n where n.submission_id = p_id), '[]'::jsonb),
    'copia_app',  (select to_jsonb(u) from public.user_observations u where u.id = v_sub.client_id)
  ));

  delete from public.nc_resolucoes where submission_id = p_id;
  if v_sub.client_id is not null then
    delete from public.user_observations where id = v_sub.client_id;
  end if;
  delete from public.checklist_submissions where id = p_id; -- respostas, fotos e avisos saem em cascata
end;
$$;

revoke all on function public.apagar_checklist(uuid) from public, anon;
grant execute on function public.apagar_checklist(uuid) to authenticated;
